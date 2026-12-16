// Playing another player, on Patch: its rooms bring two players together (by an invite link, or a quick match of
// strangers) and pass their messages on, and a direct link between the two, where there is one, carries what is said
// many times a second without waiting on anything. Nothing here knows the duel's rules: it finds the other player,
// says when the first round begins, and carries what the duel has to say (duel.js: `online`, `told`).
//
// `window.patch` is only there when the game is played on Patch (or on a test link): anywhere else there is no
// online play, and the game is played against the rival it makes itself.
const PICK = 10000;       // how long the two have to choose their spells, once they have found each other (ms: main.js `choosing`)
const SOON = 600;         // and how long is left of it once both have said they are ready (ms)
export const STAND = 1400; // and then how long they stand before the first round begins, as before every round (ms)
const GO_IN = 3000;       // how long until a match begun again by other rules begins (ms)

// Patch says a page was opened with a room for an invite link, and also where this tab was in a room before a reload and
// had not left it. Only the first is anywhere to go: so a room is left as the page goes (leaveWithPage), and the rooms this
// tab has been in are kept, and never taken for an invite (beenIn), or opening the game again goes into an old room by itself.
const INVITED = 'small-magic.invited', LAUNCHED = 'small-magic.duel-launched';
const kept = (key) => { const was = JSON.parse(sessionStorage.getItem(key) ?? '[]'); return Array.isArray(was) ? was : []; };
const keep = (key, code) => { const was = kept(key); if (!was.includes(code)) sessionStorage.setItem(key, JSON.stringify([...was, code].slice(-24))); };

/** A room this tab has gone into: not an invite, if Patch says it again. */
export function beenIn(code) {
  if (!code) return;
  try { keep(INVITED, code); keep(LAUNCHED, code); } catch { /* nowhere to keep it */ }
}
/** Leaves the room there is (`leave`) as the page goes: closed, reloaded, or gone from. */
export function leaveWithPage(leave) {
  if (typeof window !== 'undefined') window.addEventListener?.('pagehide', () => { try { leave(); } catch { /* gone already */ } });
}

async function launchRoomOnce(storageKey) {
  const patch = window.patch?.rooms ? window.patch : null;
  let code = null;
  try {
    const raw = patch ? (await patch.getLaunch())?.room : null;
    code = typeof raw === 'string' ? raw.trim() : '';
  } catch { return null; }
  if (!code) return null;
  try {
    if (kept(storageKey).includes(code)) return null;
    keep(storageKey, code);
  } catch { /* nowhere to keep it: said each time */ }
  return code;
}

/** The room an invite link opened the game with, where the page is the sandbox (as the game opens): the duel is to be
 *  loaded, and it goes into the room. Said once for each room in a tab, so that the sandbox can still be gone to. */
export async function invited() {
  return launchRoomOnce(INVITED);
}

export function createNet({ duel, onChange = () => {} }) {
  const patch = window.patch?.rooms ? window.patch : null;
  // what the page is told of it: off (no Patch), idle, joining, waiting (for the other player), playing
  const state = { phase: patch ? 'idle' : 'off', mode: null, code: null, rival: null, why: null, direct: false, maker: false, ready: { you: false, foe: false } };
  // (`rules`: which of the duel's rule sets a room made here is fought by; whoever was in the room first says)
  let room = null, link = null, going = false, rules = 'duel';
  // (`asking`: which asking for a room is the one still wanted; a room got by one given up on is left at once)
  let asking = 0;
  const change = (next) => { Object.assign(state, next); onChange(state); };
  const other = () => room?.players.find((p) => p.id !== room.me.id) ?? null;

  /** Says a thing to the other player: certainly and in order, or (`certain` false) at once or not at all. */
  function send(message, certain = true) {
    if (!room || !going) return;
    try {
      if (link) link.send(message, { reliable: certain });
      else { const to = other(); if (to) room.send(message, { to: to.id }); }
    } catch { /* more than the way to them can carry: this one is let go */ }
  }
  function use(l) {
    link = l; change({ direct: true });
    l.on('message', (m) => duel.told(m));
    l.on('close', () => { if (link === l) { link = null; change({ direct: false }); } });
  }
  /** The round begins: both pages are told the same moment of the room's clock. */
  function begin(at, set, maker = false) {
    // (begun again, by the room's maker: the same match from its first round, by other rules perhaps)
    if (going && room) { duel.again(set ?? duel.set, at); onChange(state); return; }
    if (going || !room) return;
    const them = other();
    if (!them) return;
    going = true;
    // (whoever was in the room first has the nearer end)
    const side = room.players.findIndex((p) => p.id === room.me.id) === 0 ? 0 : 1;
    duel.online({ side, send, now: () => room.now(), rate: () => (link ? 30 : 15), fightAt: at, rival: them.name, set });
    if (room.isHost) try { room.setListed(false); } catch { /* not the host's any more */ }
    change({ phase: 'playing', rival: them.name, why: null, maker });
  }
  /** Both have said they are ready: the room's maker brings the first round nearer, for both (never further off). */
  function bothReady() {
    const { you, foe } = state.ready, them = other(), at = room ? room.now() + SOON + STAND : 0;
    if (!you || !foe || !state.maker || !them || !duel.net || duel.game.phase !== 'ready' || at >= duel.net.fightAt) return;
    room.send({ k: 'go', at, set: rules }, { to: them.id });
    begin(at, rules);
  }
  function end(why) {
    asking++;
    const r = room;
    room = null; link = null;
    const was = going; going = false;
    try { r?.leave(); } catch { /* gone already */ }
    if (was) duel.offline();
    change({ phase: patch ? 'idle' : 'off', mode: null, code: null, rival: null, why, direct: false, maker: false, ready: { you: false, foe: false } });
  }
  function enter(joined, mode) {
    room = joined; going = false;
    beenIn(room.code);
    if (room.isHost) { try { room.setData({ mode: 'duel' }); } catch { /* ignore */ } }
    const startWith = (playerId) => {
      if (going || !room || room.players.length < 2) return;
      const at = room.now() + PICK + STAND;
      room.send({ k: 'go', at, set: rules }, { to: playerId });
      begin(at, rules, true);
      room.link(playerId).then(use, () => {});
    };
    room.on('message', (m, from) => {
      if (m?.k === 'go') begin(m.at, m.set);
      else if (m?.k === 'duel_ready') startWith(from ?? other()?.id);
      else if (m?.k === 'chosen') { change({ ready: { ...state.ready, foe: true } }); bothReady(); }
      else duel.told(m);
    });
    // (the second player has come: wait for their duel_ready ping so a sandbox invite-peek never trips the host)
    room.on('join', (player) => {
      if (going || !room || room.players.length < 2) return;
      // Quick match rooms only have duel players, so start immediately; friend rooms wait for duel_ready
      if (mode === 'quick') startWith(player.id);
    });
    // If we joined an existing friend room from ?duel, signal duel_ready immediately
    const existing = other();
    if (existing && !room.isHost) {
      try { room.send({ k: 'duel_ready' }, { to: existing.id }); } catch { /* ignore */ }
    }
    room.on('link', use);
    room.on('leave', () => { if (going) end('left'); });
    room.on('close', (why) => { if (room === joined) end(why?.code === 'left' ? null : 'lost'); });
    change({ phase: 'waiting', mode, code: room.code, why: null, ready: { you: false, foe: false } });
  }
  const attempt = async (mode, make) => {
    if (!patch || room || state.phase === 'joining') return;
    const mine = ++asking;
    change({ phase: 'joining', mode, why: null });
    let got;
    try { got = await make(); } catch (e) { if (mine === asking) change({ phase: 'idle', mode: null, why: e?.code ?? 'failed' }); return; }
    // (left while it was being asked for: the room is let go as soon as it comes)
    if (mine !== asking) { try { got?.leave(); } catch { /* gone already */ } return; }
    enter(got, mode);
  };
  leaveWithPage(() => room?.leave());

  return {
    state,
    get available() { return Boolean(patch); },
    get playing() { return going; },
    get room() { return room; },
    /** The room an invite link opened the game with, if any (consumed once per tab so later Duel entries never auto-join a stale room). */
    launched: () => launchRoomOnce(LAUNCHED),
    /** A room of your own, for a friend to be sent the link to. */
    friend: () => attempt('friend', () => patch.rooms.create({ max: 2 })),
    /** Whoever else is looking for a duel, or a room to wait in until someone is. */
    quick: () => attempt('quick', () => patch.rooms.quickMatch({ max: 2 })),
    join: (code) => attempt('friend', () => patch.rooms.join(code)),
    /** The link to send a friend (Patch copies it, where it can): { link, copied }. */
    invite: async () => { try { return room ? await room.invite() : null; } catch { return null; } },
    leave: () => end(null),
    /** Ready, before the match's time to choose is up: once both are, it begins without waiting for the rest of it. */
    ready() {
      const them = other();
      if (!going || !them || state.ready.you) return;
      change({ ready: { ...state.ready, you: true } });
      try { room.send({ k: 'chosen' }, { to: them.id }); } catch { /* not told: the time runs out instead */ }
      bothReady();
    },
    /** Which rules: for the next room made here; and, said by the maker of the room being played in, the match
     *  begins again by them for both. */
    get rules() { return rules; },
    setRules(key) {
      rules = key;
      const them = other();
      if (!going || !state.maker || !them) return;
      const at = room.now() + GO_IN;
      room.send({ k: 'go', at, set: key }, { to: them.id });
      begin(at, key);
    },
  };
}
