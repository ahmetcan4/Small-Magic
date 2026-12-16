// Constellation, as the friend casts it, in the meadow two share (sandbox-far.js): its circles written in the air before
// their eye, where they write them on the brush, going with them as they move; let go, a shot from each, turning
// after what theirs turned after (goal.js), or where they looked; and the great one, its three circles before them
// and its beam along the way theirs went, from where it went, through what is built, to its crater. A second
// Constellation of this page's (constellation.js, drawn for another as versus.js does: `frame`, `writeAt`,
// `looseGreat`), harming nothing here.
// This page's own is watched: its writing (its `wrote` hook), its letting go, and its great one (its `loosed` hook).
//   sb:far { s: 'constellation', e: 'draw', at, q, m }      begun: from their eye `at`, the look q, toward m; one circle written at its middle
//   sb:far { s: 'constellation', e: 'w', b: [x, y, ...] }   written at these places on the brush (turns from the middle of the look)
//   sb:far { s: 'constellation', e: 'fire' | 'drop' }       let go (each looses its shot) or lost
//   sb:far { s: 'constellation', e: 'goal', you | g, h }    what the shots go after (goal.js); or, with no one,
//   sb:far { s: 'constellation', e: 'mark', at }            where they go, the middle of their look (a few times a second)
//   sb:far { s: 'constellation', e: 'great', at, q }        the great one begun, its circles before their eye
//   sb:far { s: 'constellation', e: 'beam', at, d }         its beam, from `at` along d
//   sb:far { s: 'constellation', e: 'cancel' }              the great one put away
import * as THREE from 'three';
import { createConstellation } from '../constellation.js';
import { createGoal, createGoalSay } from './goal.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const d4 = (v) => [Math.round(v.x * 1e4) / 1e4, Math.round(v.y * 1e4) / 1e4, Math.round(v.z * 1e4) / 1e4];
const q4 = (q) => [q.x, q.y, q.z, q.w].map((n) => Math.round(n * 1e4) / 1e4);
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const FWD = new THREE.Vector3(0, 0, -1);

export default {
  name: 'constellation',
  spells: ['constellation'],
  create(ctx) {
    const C = () => ctx.mods.constellation ?? null;
    const eyeOf = (feet, out) => out.set(feet.x, feet.y + 1.66, feet.z);
    // ---- sending ----
    let hooked = null, was = 'idle', since = 0, loosed = null;
    const writes = [], goalSay = createGoalSay(ctx), eye = new THREE.Vector3(), markSaid = new THREE.Vector3();
    function hook(c) {
      if (hooked === c) return;
      hooked = c;
      c.wrote = (at, x, y) => writes.push(Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4);
      c.loosed = (from, d) => { loosed = [from.clone(), d.clone()]; };
    }
    // ---- receiving ----
    const frame = { eye: new THREE.Vector3(), quat: new THREE.Quaternion() }, goal = createGoal(ctx);
    const mark = new THREE.Vector3(), markTo = new THREE.Vector3();
    let copy = null, warming = 0, muted = false, drawing = false, beamed = false, after = 0, greatFor = 0;
    let drawn = 0, written = 0, fired = 0, beams = 0, beamFrom = null, eyeAt = null;
    const theirEye = () => { const f = ctx.friend()?.friendPos; if (f) eyeOf(f, frame.eye); return frame.eye; };
    function make() {
      if (copy) return copy;
      copy = ctx.make(createConstellation, { brushDot: false, heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      copy.target = () => goal.at(0.5);
      // (a circle written once, unseen, behind the eye: so the first the friend writes does not stall this page)
      muted = true;
      const behind = { eye: ctx.camera.position.clone(), quat: ctx.camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)) };
      copy.hold(true, 0, behind, behind.eye.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), -20));
      copy.update(0.016, 0); warming = 3;
      return copy;
    }
    const endWarm = () => { if (warming > 0) { warming = 0; copy.clear(); muted = false; } };
    return {
      /** (for the checks) its phase here; how many strokes begun, circles written, volleys let go, great beams; the shots in the air; their eye as it began, and where the last beam went from; what the shots go after. */
      get state() { return { phase: copy?.phase ?? null, drawn, written, fired, beams, flying: copy?.flying ?? 0, eye: eyeAt, beamFrom, goal: goal.kind }; },
      watch(dt) {
        const c = C();
        if (!c) return;
        hook(c);
        const now = c.phase;
        if (now === 'draw' && was !== 'draw') {
          ctx.say('draw', eyeOf(ctx.mods.walker.feet, eye), { q: q4(ctx.camera.quaternion), m: p3(c.mark) });
          // (its first circle, at the middle of the brush, is written there as it begins)
          writes.splice(0, 2); goalSay.say(dt, true); markSaid.copy(c.mark); since = 0;
        }
        if (now === 'draw' && writes.length) ctx.say('w', null, { b: writes.slice() });
        writes.length = 0;
        if (was === 'draw' && now !== 'draw') ctx.say(now === 'fire' ? 'fire' : 'drop');
        if (now === 'great' && was !== 'great') ctx.say('great', eyeOf(ctx.mods.walker.feet, eye), { q: q4(ctx.camera.quaternion) });
        if (loosed) { ctx.say('beam', loosed[0], { d: d4(loosed[1]) }); loosed = null; } else if (was === 'great' && now !== 'great') ctx.say('cancel');
        // (what the shots go after, while they are written, fired and in the air; with no one, the middle of the look, as it moves)
        if (now === 'draw' || now === 'fire' || c.flying > 0) {
          goalSay.say(dt);
          since += dt;
          if (since > 0.1 && markSaid.distanceToSquared(c.mark) > 0.25) { since = 0; markSaid.copy(c.mark); ctx.say('mark', c.mark, {}, false); }
        }
        was = now;
      },
      hear(m) {
        if (m.e === 'goal') { goal.hear(m); return; }
        if (m.e === 'mark') { if (m.at) markTo.copy(m.at); return; }
        const c = make();
        endWarm();
        if (m.e === 'draw' && Array.isArray(m.q)) {
          if (c.phase === 'draw' || c.phase === 'great') c.cancel();
          frame.quat.fromArray(m.q.map(Number)).normalize(); theirEye(); beamed = false;
          markTo.copy(V(m.m)); mark.copy(markTo);
          c.hold(true, 0, frame, mark);
          drawing = c.phase === 'draw'; drawn++; written++; after = 1.5;
          eyeAt = p3(m.at ?? frame.eye);
        } else if (m.e === 'w' && Array.isArray(m.b)) { for (let i = 0; i + 1 < m.b.length; i += 2) { c.writeAt(Number(m.b[i]) || 0, Number(m.b[i + 1]) || 0); written++; } }
        else if (m.e === 'fire') { if (drawing) { drawing = false; c.hold(false, 0, frame, null); fired++; } }
        else if (m.e === 'drop') { drawing = false; c.drop(); }
        else if (m.e === 'great' && Array.isArray(m.q)) {
          if (c.phase === 'draw') c.drop();
          frame.quat.fromArray(m.q.map(Number)).normalize(); theirEye(); beamed = false; greatFor = 0; after = 1.5;
          c.great(frame, true);
        } else if (m.e === 'beam' && m.at) {
          // (from their eye as it went, along its way exactly)
          frame.eye.copy(m.at); frame.quat.setFromUnitVectors(FWD, V(m.d).normalize()); beamed = true; beams++; beamFrom = p3(m.at);
          if (c.phase !== 'great') c.great(frame, true);
          c.looseGreat(frame);
        } else if (m.e === 'cancel') { if (c.phase === 'great') c.cancel(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { copy.update(realDt, 0); if (--warming === 0) { copy.clear(); muted = false; } return; }
        goal.update(realDt);
        mark.lerp(markTo, 1 - Math.exp(-realDt * 12));
        const busy = copy.phase !== 'idle' || copy.flying > 0;
        // (only while it is under way, and a little after, as its trails and circles go out)
        if (busy) after = 1.5; else if ((after -= realDt) <= 0) return;
        // (what is before them goes with them; the beam, once it goes, from where it went)
        if (!beamed) theirEye();
        if (drawing) copy.hold(true, realDt, frame, null);
        // (a great one whose beam was never heard of is put away)
        if (copy.phase === 'great' && !beamed && (greatFor += realDt) > 3) copy.cancel();
        if (!goal.kind) copy.aim(mark);
        copy.update(realDt, dt);
        see({ white: copy.white, shake: copy.shake, at: copy.struck });
      },
      join() { make(); was = 'idle'; writes.length = 0; loosed = null; goalSay.reset(); },
      clear() { drawing = false; goal.clear(); if (copy) { muted = true; copy.clear(); muted = false; } },
    };
  },
};
