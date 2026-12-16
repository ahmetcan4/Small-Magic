// The friend's great spells, as they are seen here, in the meadow two share (sandbox-net.js, sandbox-friend.js).
//
// Each page runs its own meadow, so what one player casts has to be played again on the other's. sandbox-friend.js
// draws a few sparks for most spells; for these, the real ones are played instead:
//   Time Stop    the friend stops time: it stops here too, gold and still, from where they stand, and only they let it
//                go (time.js `far`). Whoever is here moves in it, as they do.
//   Nova Within  drawn in at their feet and let go: the dome, the pillar and the crater (atomic.js `far`).
//   Explosion, Singularity, Tornado   the same spells (blast.js, hole.js, twister.js), begun and ended where theirs are.
//
// Both halves are here. Sending: this page's own spells are watched, frame by frame, and what changes in them is said
// (so a spell let go by any way at all, a key, a timeout, another spell taken up, is said the same). Receiving: second
// copies of the spells, made when a friend first joins, are driven by what the friend says. Damage is not theirs: it
// is still judged on the caster's page and sent as `sb:hit` (sandbox-friend.js).
//
//   sb:far { k: 'sb:far', s: 'hi' }                                   this page says its spells so (and plays the friend's)
//   sb:far { k: 'sb:far', s: 'time', e: 'call' | 'go' | 'back' | 'still', at, by }   (wound back; and let stand, `by` s before)
//   sb:far { k: 'sb:far', s: 'atomic', e: 'gather' | 'boom' | 'fizzle', at, all }
//   sb:far { k: 'sb:far', s: 'blast', e: 'begin' | 'fire' | 'cancel', at }
//   sb:far { k: 'sb:far', s: 'hole', e: 'begin' | 'release', at }
//   sb:far { k: 'sb:far', s: 'twister', e: 'begin' | 'at' | 'release', at }
//
// Every other spell is played by its own small file in src/far/ (found by Vite, so each stands alone). One exports:
//   export default {
//     name: 'purple',                 its sb:far `s` (messages { k: 'sb:far', s: name, e, at?, ...more } come to its hear)
//     spells: ['purple'],             the sb:cast spells it plays as they are (and are not drawn as sparks once hi is said)
//     create(ctx) {                   once, as this page starts; ctx below. Returns:
//       return {
//         watch(dt, feet),            sending: this page's own spell (ctx.mods.<spell>) looked at, its changes said (ctx.say)
//         hear(m),                    receiving: m as sent, with m.at already a THREE.Vector3 (or null)
//         update(dt, realDt, see),    receiving: its copy driven; what it puts on the screen given to see({ dark, tint,
//                                     white, shake, at, shockP, shockR }) (all but `at` optional), less the further off
//         join(), clear(),            the friend come (warm the copy, unseen) and gone (end whatever of theirs is under way)
//       };
//     },
//   };
//   ctx: { say(e, at?, more?, certain = true), net, mods (main.js: every spell module of this page, the walker, the
//          player, the entities), friend() (sandbox-friend.js: friendPos, the friend's feet), make(create, opts) (a copy of a spell made
//          from this page's own scene: create(ctx.scene + opts)), scene: { air, world, fx, fire, ruin, scene, camera,
//          heard }, cue(what, o), camera, eye }
// A copy is updated only while it is under way, and after this page's own: idle, most of them put back the uniforms
// (air.uniforms) this page's own is drawing with.
import * as THREE from 'three';
import { createAtomic } from './atomic.js';
import { createBlast } from './blast.js';
import { createHole } from './hole.js';
import { createTwister } from './twister.js';

const V = (a) => new THREE.Vector3(a?.[0] ?? 0, a?.[1] ?? 0, a?.[2] ?? 0);
const p3 = (v) => [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** The sb:cast spells (sandbox-friend.js) that are played here as they are, and not as sparks. */
const PLAYED = new Set(['time', 'atomic', 'explosion', 'singularity', 'tornado']);

const FILES = import.meta.glob('./far/*.js', { eager: true });

export function createSandboxFar({ net, air, world, fx, fire, ruin, scene, camera, sound, time, atomic, blast, hole, twister, mods = {}, friend = () => null }) {
  const cue = (what, o) => sound?.cue?.(what, o);
  let theyPlay = false, made = null, warming = 0, joined = false;
  // (the others, each in its own file)
  const spellScene = { air, world, fx, fire, ruin, scene, camera, heard: (what, o) => cue(what, o) };
  const others = [];
  for (const [file, mod] of Object.entries(FILES)) {
    const def = mod.default;
    if (!def?.name || typeof def.create !== 'function') continue;
    const ctx = {
      net, mods, friend, scene: spellScene, cue, camera, get eye() { return camera.position; },
      say: (e, at, more = {}, certain = true) => net.connected && net.send({ k: 'sb:far', s: def.name, e, ...(at ? { at: p3(at) } : {}), ...more }, certain),
      make: (create, opts = {}) => create({ ...spellScene, ...opts }),
    };
    try { const h = def.create(ctx); if (h) others.push({ def, h }); } catch (e) { console.warn(`sandbox-far ${file}:`, e?.message ?? e); }
  }
  const otherNamed = new Map(others.map((o) => [o.def.name, o]));
  const otherSpells = new Set(others.flatMap((o) => o.def.spells ?? []));
  const safe = (o, what, ...a) => { try { return o.h[what]?.(...a); } catch (e) { console.warn(`sandbox-far ${o.def.name}.${what}:`, e?.message ?? e); } };

  // ---- sending: this page's own spells, watched ----
  const was = { time: 'idle', back: false, atomic: 'idle', blast: 'idle', hole: 'idle', twister: 'idle' };
  let twSaid = 0;
  const twLast = new THREE.Vector3();
  const say = (s, e, at, more = {}, certain = true) => net.send({ k: 'sb:far', s, e, ...(at ? { at: p3(at) } : {}), ...more }, certain);
  const timeState = () => (time.farOn ? 'far' : time.phase === 'idle' && time.called < 0 ? 'idle' : time.going > 0 ? 'going' : 'stopped');
  function watch(dt, feet) {
    const on = net.connected;
    // time: called and let go (one stopped by the friend is theirs, and not said back)
    const t = timeState();
    if (on && t !== was.time) { if (t === 'stopped' && was.time === 'idle') say('time', 'call', feet); else if (was.time === 'stopped' && (t === 'going' || t === 'idle')) say('time', 'go'); }
    was.time = t;
    // (wound back, and let stand again: so much of the world's time before it was stopped)
    const back = t === 'stopped' && time.phase === 'back';
    if (on && back !== was.back) { if (back) say('time', 'back'); else if (t === 'stopped') say('time', 'still', null, { by: Math.round(time.gone * 100) / 100 }); }
    was.back = back;
    if (atomic) {
      const a = atomic.phase;
      if (on && a !== was.atomic) {
        if (a === 'gather') say('atomic', 'gather', atomic.centre);
        else if (a === 'boom') say('atomic', 'boom', atomic.centre, { all: atomic.all ? 1 : 0 });
        else if (a === 'fizzle') say('atomic', 'fizzle');
      }
      was.atomic = a;
    }
    const b = blast.phase;
    if (on && b !== was.blast) { if (b === 'gather') say('blast', 'begin', blast.centre); else if (b === 'fall' && was.blast === 'gather') say('blast', 'fire', blast.centre); else if (b === 'fade' && was.blast === 'gather') say('blast', 'cancel'); }
    was.blast = b;
    const h = hole.phase;
    if (on && h !== was.hole) { if (h === 'open') say('hole', 'begin', hole.ground); else if (h === 'shut' && was.hole === 'open') say('hole', 'release'); }
    was.hole = h;
    const w = twister.phase;
    if (on && w !== was.twister) { if (w === 'gather' && was.twister === 'idle') { say('twister', 'begin', twister.base); twLast.copy(twister.base); twSaid = 0; } else if (w === 'lift') say('twister', 'release'); }
    // (led over the ground: where it is led to, a few times a second, while that moves; theirs is led to the same, and goes as it does)
    if (on && w !== 'idle' && w !== 'lift' && (twSaid += dt) > 0.12 && twLast.distanceToSquared(twister.aim) > 0.25) { twSaid = 0; twLast.copy(twister.aim); say('twister', 'at', twister.aim, {}, false); }
    was.twister = w;
    if (on) for (const o of others) safe(o, 'watch', dt, feet);
  }

  // ---- receiving: the friend's, played here ----
  function make() {
    if (made) return made;
    const heard = (what, o) => cue(what, o);
    made = {
      atomic: atomic ? createAtomic({ air, world, ruin, fx, fire, scene, camera, heard }) : null,
      blast: createBlast({ air, world, fx, fire, ruin, scene }),
      hole: createHole({ air, world, fx, fire, ruin, scene }),
      twister: createTwister({ air, world, fx, fire, ruin, scene }),
      twTo: new THREE.Vector3(), held: 0,
    };
    // (drawn once, unseen, ahead of the eye: so the first the friend casts does not stall this page as it is built)
    const ahead = camera.position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 6);
    made.atomic?.warm(ahead); made.blast.warm(ahead); made.hole.warm(ahead); made.twister.warm(ahead);
    warming = 4;
    return made;
  }
  function hear(m) {
    if (m.s === 'hi') { theyPlay = true; return; }
    const other = otherNamed.get(m.s);
    if (other) { safe(other, 'hear', { ...m, at: Array.isArray(m.at) ? V(m.at) : null }); return; }
    const M = make(), at = Array.isArray(m.at) ? V(m.at) : null;
    if (m.s === 'time') { if (m.e === 'call' && at) time.far(at); else if (m.e === 'go') time.farGo(); else if (m.e === 'back') time.farBack(); else if (m.e === 'still') time.farStill(Number(m.by) || 0); }
    else if (m.s === 'atomic' && M.atomic) { if (m.e === 'fizzle' || at) M.atomic.far(m.e, at, Boolean(m.all)); }
    else if (m.s === 'blast') {
      if (m.e === 'begin' && at) { if (M.blast.phase !== 'idle') M.blast.clear(); M.blast.begin(at); M.held = 0; }
      else if (m.e === 'fire') { M.blast.fire(); if (at) cue('fireBurst', { p: at, big: 1, water: false }); }
      else if (m.e === 'cancel') M.blast.cancel();
    } else if (m.s === 'hole') {
      if (m.e === 'begin' && at) { if (M.hole.phase !== 'idle') M.hole.clear(); M.hole.begin(at, camera.position); }
      else if (m.e === 'release') M.hole.release();
    } else if (m.s === 'twister') {
      if (m.e === 'begin' && at) { if (M.twister.phase !== 'idle') M.twister.clear(); M.twister.begin(at); M.twTo.copy(at); cue('windThrow', { charge: 1 }); }
      else if (m.e === 'at' && at) M.twTo.copy(at);
      else if (m.e === 'release') M.twister.release();
    }
  }

  // what of theirs is seen on this page's own picture: the most of their darks, a flash, a shake, a ring through the
  // air; less, the further off it is
  const look = { dark: 0, tint: [0, 0, 0, 0], white: 0, shake: 0, shockP: 0, shockR: 0, shockAt: new THREE.Vector3() };
  const near = (c, from, to) => clamp(1 - (camera.position.distanceTo(c) - from) / (to - from), 0, 1);
  function see(dark, tint, white, shake, c) {
    const k = 0.3 + 0.7 * near(c, 50, 260), s = near(c, 15, 140);
    if (dark * k > look.dark) { look.dark = dark * k; look.tint = tint; }
    look.white = Math.max(look.white, white * k); look.shake += shake * s * s;
  }

  /** Each frame, after this page's own spells: `dt` the world's (time stopped here stops theirs), `realDt` the clock's. */
  const seeOther = (o) => {
    const at = o.at ?? camera.position;
    see(o.dark ?? 0, o.tint ?? [0, 0, 0, 0], o.white ?? 0, o.shake ?? 0, at);
    if ((o.shockP ?? 0) > look.shockP) { look.shockP = o.shockP; look.shockR = o.shockR ?? 0; look.shockAt.copy(at); }
  };
  function update(dt, realDt, feet) {
    watch(realDt, feet);
    deaf = Math.max(0, deaf - realDt);
    look.dark = look.white = look.shake = look.shockP = 0;
    if (joined) for (const o of others) safe(o, 'update', dt, realDt, seeOther);
    if (!made) return;
    const M = made, eye = camera.position;
    // (each only while it is under way: idle, it would put out what this page's own of it is drawing in the grass)
    if (warming > 0) { warming--; M.atomic?.update(dt, realDt); M.blast.update(dt, realDt, eye); M.hole.update(dt, realDt, eye); M.twister.update(dt, realDt, eye); return; }
    const A = M.atomic;
    if (A && A.phase !== 'idle') { A.update(dt, realDt); see(A.dark, A.tint, A.white, A.shake, A.centre); if (A.shockP > look.shockP) { look.shockP = A.shockP; look.shockR = A.shockR; look.shockAt.copy(A.centre); } }
    const B = M.blast;
    if (B.phase !== 'idle') {
      // (gathered until they say it falls; if that is never said, it is let go)
      if (B.phase === 'gather' && B.gather(dt) && (M.held += dt) > 3) B.cancel();
      B.update(dt, realDt, eye); see(B.dark, [0.5, 0.06, 0.05, 0.25], B.white, B.shake, B.centre);
      if (B.shockP > look.shockP) { look.shockP = B.shockP; look.shockR = B.shockR; look.shockAt.copy(B.centre).setY(B.centre.y + 3); }
    }
    const H = M.hole;
    if (H.phase !== 'idle') {
      if (H.phase === 'open' && H.hold(dt)) H.release();
      H.update(dt, realDt, eye); see(H.dark, [0.07, 0.035, 0.3, 0.22], H.white, H.shake, H.centre);
      if (H.shockP > look.shockP) { look.shockP = H.shockP; look.shockR = H.shockR; look.shockAt.copy(H.centre); }
    }
    const T = M.twister;
    if (T.phase !== 'idle') {
      if (T.phase !== 'lift' && T.steer(M.twTo, dt)) T.release();
      T.update(dt, realDt, eye); see(T.dark, [0.2, 0.25, 0.34, 0.3], T.white, T.shake * 0.5, T.base);
    }
  }

  // What of the friend's is under way here ended at once: they are gone, or the meadow is put back.
  function clear() {
    for (const o of others) safe(o, 'clear');
    if (made) { made.atomic?.clear(); made.blast.clear(); made.hole.clear(); made.twister.clear(); }
  }
  // (the meadow put back on this page first: what the friend cast before they had heard of it would land in it here and
  // not there, so until they say theirs is put back too, or for so long (s), their spells are not played)
  const DEAF = 2.5;
  let deaf = 0;

  /** The friend is here, or gone: said once to them that theirs are played here as they are; and gone, theirs end. */
  function onNet() {
    if (net.connected) { if (!joined) { joined = true; make(); for (const o of others) safe(o, 'join'); net.send({ k: 'sb:far', s: 'hi' }, true); } return; }
    if (!joined) return;
    joined = false; theyPlay = false;
    if (time.farOn) time.farGo();
    deaf = 0;
    clear();
  }

  return {
    update, onNet, look,
    /** (for the checks: the friend's copies, made once they joined; and whether the friend says theirs so) */
    get made() { return made; }, get theyPlay() { return theyPlay; },
    /** (for the checks: each other file's handler, by its name) */
    other(name) { return otherNamed.get(name)?.h ?? null; },
    /** (Doom: src/far/doom.js) this page's player's figure, while a spell has it away from their feet; else null */ body() { for (const o of others) { const b = safe(o, 'body'); if (b) return b; } return null; },
    /** A message from the friend: true if it was one of these. */
    onMessage(m) { if (m?.k !== 'sb:far') return false; if (deaf <= 0 || m.s === 'hi') hear(m); return true; },
    /** The meadow is put back: theirs end here. `wait`: until they say it is there too (`heard`), nothing more of theirs is played. */
    putBack(wait = false) { clear(); if (wait) deaf = DEAF; },
    heard() { deaf = 0; },
    /** The friend still holds time stopped. */
    timeHeld() { time.farHeld(); },
    /** Whether the friend's sb:cast of this spell is played here as it is (and so is not drawn as sparks). */
    takes(spell) { return theyPlay && (PLAYED.has(spell) || otherSpells.has(spell)); },
  };
}
