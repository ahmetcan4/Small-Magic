// A boss in a meadow shared with a friend (sandbox-net.js, sandbox-friend.js): called by one of the two, seen and fought
// by both.
//
// Whoever called him owns him: his mind, his life and his blows are on their page only. The other page draws a puppet
// of him, the same body, from what the owner's page says of him some 15 times a second (each boss's own `snap()`: where
// he is, which way he faces, the state his body is posed from, his life; not his bones). What strikes the puppet is sent
// to the owner's page and counted there, once; his blows that reach the friend's wizard there are sent to the friend's
// page and land on them, in Co-op as in 1v1.
//
// Only made where there is a friend's meadow at all (`sbNet`), so Boss Mode and the duel never see it; and nothing of a
// boss is made on the friend's page until one is called.
//
// Messages (all `sb:boss*`, routed here ahead of sandbox-friend.js):
//   sb:boss      { b, i, on, s?, at? }  reliable: a boss of kind `b` (slot `i` on its owner's page) is up (with its first state) or gone
//   sb:boss-s    { b, i, s, at? }   unreliable, ~15 Hz: its state; `at`: when it left, by its page's clock (ms)
//   sb:boss-t    { q, r? }          unreliable, every few seconds each way: the clocks set side by side (`q` asked, by the
//                                   asker's clock; `r` answered, by the answerer's)
//   sb:boss-hit  { b, i, h }        reliable: the friend's spell struck the puppet (owner applies it to the real one; `h.pr`:
//                                   scored precisely, on a titan's own hooks: sun.js PRECISE)
//   sb:boss-hurt { b, a, ... }      reliable: the boss struck the friend's wizard (their page applies it to them)
//
// What is heard of a boss is old as it comes: through Patch's room some 300-400 ms (tools/sandbox-lag-probe.mjs: nearly all
// of it the way through Patch's servers, almost none of it on either page). So each word of him says when it left, the two
// pages keep each other's clock (`sb:boss-t`), and the puppet is drawn as he is by now, `late` seconds on from what was said
// (each boss's `puppet(s, late)`: his going run on, his move or clip that much further into it). A word without `at` (from
// an older page), or one heard before the other's clock is known, is drawn as it always was.
import * as THREE from 'three';

const RATE = 15;
/** No word of a boss for so long (s), and the puppet of it is let go (its going was lost). */
const STALE = 5;
const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
/** How often the clocks are set side by side (s): quickly at first, then now and then. */
const TICK_SOON = 0.3, TICK = 3;
/** How many of the last settings are kept; and the oldest a word of a boss is taken to be (s). */
const KEEP_T = 16, LATE_MOST = 1;
/** This page's clock (ms): steady, not put back or on by the machine's. */
const wall = () => performance.timeOrigin + performance.now();

export function createSandboxBossSync({ net, friend, kings = null, mahoraga = null, suns = null, wakeSuns = null, nights = null, wakeNights = null, entities, player }) {
  // ---- the bosses this can carry: each a kind, its instances on this page, and how one is told and drawn ----
  const kinds = {
    king: kings && {
      /** The Kings on this page: the first, and the second if one was made. */
      all: () => kings.all(),
      /** One on this page free to be drawn as another page's (made only if the first is this page's own). */
      spare: () => {
        for (const k of kings.all()) if (k.phase === 'idle' && !k.puppeted && !taken.has(k)) return k;
        return kings.second ? null : kings.rival();
      },
      owned: (k) => k.phase !== 'idle' && k.phase !== 'invite' && k.phase !== 'look' && !k.puppeted,
      snap: (k) => k.snap(),
      draw: (k, s, late) => k.puppet(s, late),
      drop: (k) => k.unpuppet(),
      entity: (k) => k.entity,
    },
    // (Varuun: the wild one, called to be fought; and the tamed one, at the side of whoever called him)
    mahoraga: mahoraga && {
      all: () => [mahoraga.wild, mahoraga.ally],
      spare: (i) => {
        const free = (m) => m.phase === 'idle' && !m.puppeted && !taken.has(m);
        const mine = [mahoraga.wild, mahoraga.ally];
        return free(mine[i]) ? mine[i] : free(mine[1 - i]) ? mine[1 - i] : null;
      },
      owned: (m) => !['idle', 'ritual', 'fizzle'].includes(m.phase) && !m.puppeted,
      snap: (m) => m.snap(),
      draw: (m, s, late) => m.puppet(s, late),
      drop: (m) => m.unpuppet(),
      entity: (m) => m.entity,
    },
    // (Hyperion: made on a page only once he is wanted there, `suns()` until then null; the friend's called, he is woken
    // here, and drawn from the first word of him heard once he is loaded. One at a time: not while this page's own is up)
    sun: suns && {
      all: () => { const s = suns(); return s ? [s] : []; },
      spare: () => { const s = suns(); if (!s) { wakeSuns?.(); return null; } return s.ready && s.phase === 'idle' && !s.puppeted && !taken.has(s) ? s : null; },
      owned: (s) => s.phase !== 'idle' && !s.puppeted,
      snap: (s) => s.snap(),
      draw: (s, o, late) => s.puppet(o, late),
      drop: (s) => s.unpuppet(),
      entity: (s) => s.entity,
    },
    // (Erebus, as Hyperion: made on a page only once he is wanted there (erebus-meadow.js). Told while he fights and while
    // the day comes back after him, so the friend's night lifts with the owner's; one of him: not while this page's is up)
    night: nights && {
      all: () => { const n = nights(); return n ? [n] : []; },
      spare: () => { const n = nights(); if (!n) { wakeNights?.(); return null; } return n.ready && n.phase === 'idle' && !n.puppeted && !taken.has(n) ? n : null; },
      owned: (n) => n.phase !== 'idle' && !n.puppeted,
      snap: (n) => n.snap(),
      draw: (n, o, late) => n.puppet(o, late),
      drop: (n) => n.unpuppet(),
      entity: (n) => n.entity,
    },
  };

  /** What this page has told of its own: `${b}:${i}` → { on, acc }. */
  const told = new Map();
  /** What this page draws of the other's: `${b}:${i}` → { inst, b, age }. */
  const drawn = new Map();
  const taken = new Set();
  let wasConnected = false;
  const dirTmp = new THREE.Vector3();

  // ---- the other page's clock beside this one's: asked, and answered at once. Of the last few, the quickest round trips
  // say best how far apart the clocks are (a slow one was held up one way or the other, and how much each way is not known) ----
  const clock = { off: null, rtt: null, next: 0, got: [] };
  function heardClock(m) {
    const q = Number(m.q);
    if (!Number.isFinite(q)) return;
    if (m.r == null) { net.send({ k: 'sb:boss-t', q, r: Math.round(wall()) }, false); return; }
    const r = Number(m.r), rtt = wall() - q;
    if (!Number.isFinite(r) || rtt < 0 || rtt > 5000) return;
    clock.got.push({ rtt, off: r - (q + rtt / 2) });
    if (clock.got.length > KEEP_T) clock.got.shift();
    const by = [...clock.got].sort((a, b) => a.rtt - b.rtt), best = by.slice(0, Math.ceil(by.length / 3)).map((g) => g.off).sort((a, b) => a - b);
    clock.off = best[best.length >> 1]; clock.rtt = by[by.length >> 1].rtt;
  }
  /** How old (s) a word stamped `at` by the other page's clock is now; null where that is not known. */
  function lateOf(at) {
    if (clock.off == null || !Number.isFinite(at)) return null;
    return Math.min(LATE_MOST, Math.max(0, (wall() - (at - clock.off)) / 1000));
  }

  // ---- the friend's wizard, struck by a boss on this page: the blow goes to their page (Co-op and 1v1 alike) ----
  const fe = friend.entity, feTakes = fe.takes;
  const bossOf = (h) => { const f = h?.from; return f && typeof f === 'object' && f !== fe && (f.boss || f.king || f.titan || f.adaptation) ? f : null; };
  const pushAt = new Map();
  fe.asPlayer = true; // (king.js `strike`: a blow of his on them is measured as on whoever plays, not as on a General)
  fe.takes = (h) => {
    const by = bossOf(h);
    if (!by) return feTakes.call(fe, h);
    if (!net.connected || !fe.alive || !h) return;
    // (what of his is measured for a General, not for a wizard: the King's, other than his body's own blows, cut down to a
    // wizard's size. Varuun's and the titan's are measured for whoever it reaches)
    const raw = Math.max(0, h.amount ?? 0), amount = by.king && !h.asPlayer ? Math.min(60, raw / 12) : raw;
    const d = h.dir ?? dirTmp.set(fe.pos.x - by.pos.x, 0, fe.pos.z - by.pos.z).normalize();
    // (only blows and shocks take life, there as here: what else reaches them only throws them, a few times a second)
    const blow = h.kind === 'blow' || h.kind === 'shock' || h.asPlayer;
    const push = Math.min(24, h.push ?? 0), lift = Math.min(12, h.lift ?? 0);
    if (!blow) {
      if (push <= 0.5 && lift <= 0.5) return;
      const now = performance.now(), key = `${by.name}:${h.kind}`;
      if (now - (pushAt.get(key) ?? 0) < 200) return;
      pushAt.set(key, now);
    } else if (amount <= 0 && push <= 0 && lift <= 0) return;
    net.send({ k: 'sb:boss-hurt', b: by.name, kind: blow ? (h.kind === 'shock' ? 'shock' : 'blow') : 'push', a: blow ? r2(amount) : 0, push: r2(push), lift: r2(lift), dx: r2(d.x), dz: r2(d.z), pe: h.peril ? 1 : 0, mv: h.move ?? h.phenomenon ?? 'blow' }, true);
  };

  // ---- the puppet struck here: sent to be counted there ----
  const hitOwed = new Map();
  function onPuppetHit(b, i, h) {
    if (!net.connected || !h) return;
    const amount = Math.max(0, h.amount ?? 0);
    const d = h.dir ?? null;
    const msg = { kind: h.kind, ph: h.phenomenon ?? null, a: r2(amount), push: r2(h.push ?? 0), lift: r2(h.lift ?? 0), dx: r2(d?.x ?? 0), dz: r2(d?.z ?? 0), sp: h.spell ?? null, te: h.technique ? 1 : 0, pr: h.precise ? 1 : 0 };
    // (a pour or a storm strikes every frame: what is small is gathered, by kind, and sent a few times a second)
    if (amount < 12 && !(h.push > 2) && !(h.lift > 1)) {
      const key = `${b}:${i}:${h.kind}:${h.phenomenon ?? ''}:${h.spell ?? ''}`, o = hitOwed.get(key);
      if (o) { o.h.a = r2(o.h.a + amount); o.h.dx = msg.dx; o.h.dz = msg.dz; } else hitOwed.set(key, { b, i, h: { ...msg, dot: 1 }, t: 0 });
      return;
    }
    net.send({ k: 'sb:boss-hit', b, i, h: msg }, true);
  }

  function drawOf(b, i, s, late = null) {
    const kind = kinds[b];
    if (!kind) return;
    const key = `${b}:${i}`;
    let d = drawn.get(key);
    if (!d) {
      const inst = kind.spare(i);
      if (!inst) return;
      d = { inst, b, i, age: 0, on: false };
      drawn.set(key, d); taken.add(inst);
      inst.onPuppetHit = (h) => onPuppetHit(b, i, h);
    }
    d.age = 0;
    // (not before its body is made here: the next word of it tries again)
    if (s) d.on = kind.draw(d.inst, s, late ?? undefined) || d.on;
  }
  function dropOf(key) {
    const d = drawn.get(key);
    if (!d) return;
    drawn.delete(key); taken.delete(d.inst);
    d.inst.onPuppetHit = null;
    kinds[d.b]?.drop(d.inst);
  }
  function dropAll() { for (const key of [...drawn.keys()]) dropOf(key); }

  function ownedBy(b, i) {
    const kind = kinds[b];
    const inst = kind?.all()[i];
    return inst && kind.owned(inst) ? inst : null;
  }

  function onMessage(m) {
    if (!m || typeof m.k !== 'string') return;
    if (m.k === 'sb:boss-t') { heardClock(m); return; }
    if (m.k === 'sb:boss' || m.k === 'sb:boss-s') {
      if (typeof m.b !== 'string' || !Number.isInteger(m.i)) return;
      if (m.k === 'sb:boss' && !m.on) { dropOf(`${m.b}:${m.i}`); return; }
      drawOf(m.b, m.i, m.s, lateOf(Number(m.at)));
      return;
    }
    if (m.k === 'sb:boss-hit') {
      const inst = ownedBy(m.b, m.i), h = m.h;
      const e = inst && kinds[m.b].entity(inst);
      if (!e?.alive || !h) return;
      const amount = Math.max(0, Math.min(5000, Number(h.a) || 0));
      const dir = new THREE.Vector3(Number(h.dx) || 0, 0, Number(h.dz) || 0);
      if (dir.lengthSq() > 1e-4) dir.normalize(); else dir.set(e.pos.x - fe.pos.x, 0, e.pos.z - fe.pos.z).normalize();
      e.takes({ kind: h.kind, ...(h.ph ? { phenomenon: h.ph } : {}), amount, at: fe.pos.clone(), dir, push: Math.min(30, Number(h.push) || 0), lift: Math.min(14, Number(h.lift) || 0), from: fe, near: 1, ...(h.sp ? { spell: h.sp } : {}), ...(h.te ? { technique: true } : {}), ...(h.pr ? { precise: true } : {}), ...(h.dot ? { dot: true } : {}) });
      return;
    }
    if (m.k === 'sb:boss-hurt') {
      const amount = Math.max(0, Math.min(90, Number(m.a) || 0));
      const by = [...drawn.values()].map((d) => kinds[d.b].entity(d.inst)).find((e) => e?.name === m.b) ?? null;
      const dir = new THREE.Vector3(Number(m.dx) || 0, 0, Number(m.dz) || 0);
      if (dir.lengthSq() < 1e-4 && by) dir.set(player.pos.x - by.pos.x, 0, player.pos.z - by.pos.z);
      if (dir.lengthSq() > 1e-4) dir.normalize();
      player.takes({ kind: m.kind === 'shock' ? 'shock' : m.kind === 'push' ? 'push' : 'blow', amount, at: by ? by.pos.clone() : player.pos.clone(), dir, push: Math.min(26, Number(m.push) || 0), lift: Math.min(12, Number(m.lift) || 0), from: by ?? { name: m.b || 'Boss', faction: 'wild' }, move: m.mv, peril: Boolean(m.pe) });
    }
  }

  function update(dt) {
    const connected = net.connected;
    if (!connected) {
      if (wasConnected) { dropAll(); told.clear(); hitOwed.clear(); clock.off = clock.rtt = null; clock.got.length = 0; clock.next = 0; }
      wasConnected = false;
      return;
    }
    // (a friend come in, or come back: whatever is up here is told them afresh)
    if (!wasConnected) told.clear();
    wasConnected = true;
    // the clocks set side by side
    clock.next -= dt;
    if (clock.next <= 0) { clock.next = clock.got.length < 5 ? TICK_SOON : TICK; net.send({ k: 'sb:boss-t', q: Math.round(wall()) }, false); }
    // what is this page's own: told as it comes and goes, and how it stands, some 15 times a second
    for (const [b, kind] of Object.entries(kinds)) {
      if (!kind) continue;
      const list = kind.all();
      for (let i = 0; i < list.length; i++) {
        const inst = list[i], key = `${b}:${i}`;
        let t = told.get(key);
        if (!t) told.set(key, (t = { on: false, acc: 0 }));
        if (kind.owned(inst)) {
          if (!t.on) { t.on = true; t.acc = 0; net.send({ k: 'sb:boss', b, i, on: 1, s: kind.snap(inst), at: Math.round(wall()) }, true); continue; }
          t.acc += dt;
          if (t.acc >= 1 / RATE) { t.acc = 0; net.send({ k: 'sb:boss-s', b, i, s: kind.snap(inst), at: Math.round(wall()) }, false); }
        } else if (t.on) { t.on = false; net.send({ k: 'sb:boss', b, i, on: 0 }, true); }
      }
    }
    // what is the other's: let go if nothing has been heard of it for a while
    for (const [key, d] of drawn) { d.age += dt; if (d.age > STALE) dropOf(key); }
    // what was gathered, sent
    for (const [key, o] of hitOwed) { o.t += dt; if (o.t >= 0.15) { hitOwed.delete(key); if (o.h.a > 0) net.send({ k: 'sb:boss-hit', b: o.b, i: o.i, h: o.h }, true); } }
  }

  return {
    onMessage,
    update,
    /** (for the checks) what this page draws of the other's, and what it tells of its own */
    get drawn() { return [...drawn.values()].map((d) => ({ b: d.b, i: d.i, on: d.on })); },
    get told() { return [...told.entries()].filter(([, t]) => t.on).map(([k]) => k); },
    /** (for the checks) how far the other page's clock is ahead of this one's, and the round trip between them (ms): null until known */
    get clock() { return { off: clock.off, rtt: clock.rtt, n: clock.got.length }; },
    clear: dropAll,
  };
}
