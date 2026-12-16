// Two-player Sandbox networking on Patch: lets a player host an open meadow, share an invite link or room code,
// join a friend's meadow directly (without reloading into Duel), and stream movement, spells, chat and optional 1v1 PvP.
//
// Protocol messages:
//   sb:hi    { k: 'sb:hi', name, pvp, scores }    handshake on join / host state sync
//   sb:s     { k: 'sb:s', ... }                   unreliable 15–30 Hz avatar, casting (stance, throws, seal, lead) & pour state
//   sb:reset { k: 'sb:reset', done? }             the meadow put back on both pages (`done`: it is here too, said back)
//   sb:dash  { k: 'sb:dash', at, way, up }        dash step-ring & afterimage burst
//   sb:cast  { k: 'sb:cast', spell, ... }         reliable spell visual/audio event
//   sb:hit   { k: 'sb:hit', amount, ... }         reliable 1v1 PvP hit dealt to the friend
//   sb:evade { k: 'sb:evade', b? }                friend slipped an incoming hit with a dash (b: blocked it, shield or ward)
//   sb:ko    { k: 'sb:ko', by }                   player felled in 1v1 PvP
//   sb:pvp   { k: 'sb:pvp', on, by, reset }       optional 1v1 PvP toggle / score reset
//   sb:chat  { k: 'sb:chat', text }               in-sandbox friend chat

import { beenIn, leaveWithPage } from './net.js';

const PEEK_MS = 420;

function otherOf(room) {
  return room?.players?.find((p) => p.id !== room.me?.id) ?? null;
}

/**
 * Peeks a Patch room code from an invite launch to decide whether it is a Sandbox room or a Duel room.
 * If it is a Sandbox room, keeps the room open and returns `{ kind: 'sandbox', room }`.
 * Otherwise leaves cleanly (without tripping a waiting Duel host) and returns `{ kind: 'duel' }` or `{ kind: 'error', why }`.
 */
export async function probeSandboxInvite(code) {
  const patch = typeof window !== 'undefined' && window.patch?.rooms ? window.patch : null;
  if (!patch || !code) return { kind: 'duel' };
  let room;
  try {
    room = await patch.rooms.join(code);
  } catch (e) {
    return { kind: 'error', why: e?.code ?? 'failed' };
  }
  if (room?.data?.mode === 'sandbox') return { kind: 'sandbox', room };
  if (room?.data?.mode === 'duel') {
    try { room.leave(); } catch { /* already closed */ }
    return { kind: 'duel' };
  }
  // Wait briefly for room.data or host's sb:hi handshake in case data arrives right after join
  const kind = await new Promise((resolve) => {
    let done = false;
    const finish = (k) => { if (!done) { done = true; clearTimeout(timer); resolve(k); } };
    const timer = setTimeout(() => finish(room?.data?.mode === 'sandbox' ? 'sandbox' : 'duel'), PEEK_MS);
    try {
      room.on('data', (d) => {
        if (d?.mode === 'sandbox') finish('sandbox');
        else if (d?.mode === 'duel') finish('duel');
      });
      room.on('message', (m) => {
        if (m?.k === 'sb:hi') finish('sandbox');
        else if (m?.k === 'go') finish('duel');
      });
    } catch { finish('duel'); }
  });
  if (kind === 'sandbox') return { kind: 'sandbox', room };
  try { room.leave(); } catch { /* already closed */ }
  return { kind: 'duel' };
}

export function createSandboxNet({ onChange = () => {}, onMessage = () => {} } = {}) {
  const patch = typeof window !== 'undefined' && window.patch?.rooms ? window.patch : null;
  // phase: 'off' | 'idle' | 'joining' | 'waiting' | 'connected'
  const state = {
    phase: patch ? 'idle' : 'off',
    code: null,
    friend: null,
    why: null,
    direct: false,
    host: false,
    pvp: false,
  };

  let room = null;
  let link = null;
  let asking = 0;

  const emit = (next = {}) => { Object.assign(state, next); onChange(state); };

  function send(message, certain = true) {
    if (!room) return;
    const to = otherOf(room);
    if (!to) return;
    try {
      if (link) link.send(message, { reliable: certain });
      else room.send(message, { to: to.id });
    } catch { /* link congested or closing */ }
  }

  function useLink(l) {
    link = l;
    emit({ direct: true });
    l.on('message', (m) => { if (m && typeof m.k === 'string') onMessage(m); });
    l.on('close', () => { if (link === l) { link = null; emit({ direct: false }); } });
  }

  function closeRoom(why = null) {
    asking++;
    const r = room;
    room = null;
    link = null;
    try { r?.leave(); } catch { /* gone */ }
    emit({ phase: patch ? 'idle' : 'off', code: null, friend: null, why, direct: false, host: false, pvp: false });
  }

  function attach(joined, { asHost = false } = {}) {
    room = joined;
    link = null;
    beenIn(room.code);
    const host = Boolean(asHost || room.isHost);
    if (host) {
      try { room.setData({ mode: 'sandbox', pvp: state.pvp }); } catch { /* ignore */ }
    }
    const existing = otherOf(room);
    room.on('message', (m) => {
      if (!m || typeof m.k !== 'string') return;
      if (m.k === 'sb:hi') {
        const who = m.name || otherOf(room)?.name || 'Friend';
        emit({ phase: 'connected', friend: who, why: null, host: Boolean(room.isHost), pvp: Boolean(m.pvp) });
      }
      onMessage(m);
    });
    room.on('join', (player) => {
      if (!room || player?.id === room.me?.id) return;
      emit({ phase: 'connected', friend: player?.name || 'Friend', why: null, host: Boolean(room.isHost) });
      send({ k: 'sb:hi', name: room.me?.name || 'Wizard', pvp: state.pvp }, true);
      room.link?.(player.id)?.then(useLink, () => {});
    });
    room.on('link', useLink);
    room.on('host', () => {
      if (!room) return;
      emit({ host: Boolean(room.isHost) });
      if (room.isHost) { try { room.setData({ mode: 'sandbox', pvp: state.pvp }); } catch { /* ignore */ } }
    });
    room.on('leave', (player) => {
      if (!room || player?.id === room.me?.id) return;
      link = null;
      // Stay open in waiting state so the friend can reconnect or another link can be shared
      emit({ phase: 'waiting', friend: null, direct: false, pvp: false, why: 'left', host: Boolean(room.isHost) });
      if (room.isHost) { try { room.setData({ mode: 'sandbox', pvp: false }); } catch { /* ignore */ } }
    });
    room.on('close', (why) => {
      if (room === joined) closeRoom(why?.code === 'left' ? null : 'lost');
    });

    if (existing) {
      const initialPvp = Boolean(room.data?.pvp);
      emit({ phase: 'connected', code: room.code, friend: existing.name || 'Friend', why: null, host, pvp: initialPvp });
      send({ k: 'sb:hi', name: room.me?.name || 'Wizard', pvp: initialPvp }, true);
      room.link?.(existing.id)?.then(useLink, () => {});
    } else {
      emit({ phase: 'waiting', code: room.code, friend: null, why: null, host, pvp: false });
    }
  }

  async function attempt(make, { asHost = false } = {}) {
    if (!patch) return false;
    if (room) closeRoom(null);
    const mine = ++asking;
    emit({ phase: 'joining', why: null });
    let got;
    try {
      got = await make();
    } catch (e) {
      if (mine === asking) emit({ phase: 'idle', why: e?.code ?? 'failed' });
      return false;
    }
    if (mine !== asking) { try { got?.leave(); } catch { /* gone */ } return false; }
    // Guard: if joining by code landed in a Duel room, leave cleanly and tell the user
    if (!asHost && got?.data?.mode === 'duel') {
      try { got.leave(); } catch { /* gone */ }
      emit({ phase: 'idle', why: 'duel_room' });
      return false;
    }
    attach(got, { asHost });
    return true;
  }
  leaveWithPage(() => room?.leave());

  return {
    state,
    get available() { return Boolean(patch); },
    get active() { return Boolean(room); },
    get connected() { return state.phase === 'connected'; },
    get waiting() { return state.phase === 'waiting'; },
    get rate() { return link ? 30 : 15; },
    get meName() { return room?.me?.name || 'You'; },
    host: () => attempt(() => patch.rooms.create({ max: 2, listed: false }), { asHost: true }),
    join: (code) => {
      const clean = String(code ?? '').trim().toUpperCase();
      if (!clean) return Promise.resolve(false);
      return attempt(() => patch.rooms.join(clean), { asHost: false });
    },
    attach,
    invite: async () => { try { return room ? await room.invite() : null; } catch { return null; } },
    setPvp(on) {
      const next = Boolean(on);
      emit({ pvp: next });
      if (room?.isHost) { try { room.setData({ mode: 'sandbox', pvp: next }); } catch { /* ignore */ } }
    },
    send,
    leave: () => closeRoom(null),
  };
}
