// Blue (blendi's Lodestar), as the friend casts it, in the meadow two share (sandbox-far.js): the air winding round
// their staff, the star leaving it and led about where they lead theirs, the ground breaking into plates that go up to
// it, the ball it makes; let go, crushed, and burst. A second Blue of this page's (lodestar.js), led where theirs is
// led (so the two go alike, and only the message's own delay is between them), harming no one here (what it does to whoever is here is judged on the friend's page). What it breaks out of the
// meadow is this page's own, of the same places (each page breaks its own meadow, as the friend's does theirs).
//   sb:far { s: 'lodestar', e: 'begin', at, feet }    begun: the air winds round their staff's head at `at`; they stand at `feet`
//   sb:far { s: 'lodestar', e: 'lead', at, feet }     (a few times a second, while it winds and is out) their star is led there now
//   sb:far { s: 'lodestar', e: 'release' }            let go: it is crushed, and bursts
//   sb:far { s: 'lodestar', e: 'clear' }              gone at once (let go while it still wound, or the meadow put back)
import * as THREE from 'three';
import { createLodestar } from '../lodestar.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const DEEP = [0.006, 0.035, 0.22, 0.03];
const LED = new Set(['wind', 'out']);

export default {
  name: 'lodestar',
  spells: ['lodestar'],
  create(ctx) {
    const M = () => ctx.mods.lodestar ?? null;
    // ---- sending ----
    let was = 'idle', since = 0;
    const said = new THREE.Vector3();
    const feetOf = () => p3(ctx.mods.walker?.feet ?? ctx.camera.position);
    // ---- receiving ----
    // (where theirs is led, and so this one; where they stand, which it keeps its distance from; the staff's head it left)
    const goal = new THREE.Vector3(), feet = new THREE.Vector3(), tip = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), struck = { dist: 0 };
    let copy = null, warming = 0, begun = 0, released = 0, burst = 0, at = null, wasPhase = 'idle';
    function make() {
      if (copy) return copy;
      copy = ctx.make(createLodestar, { heard: (what, o) => ctx.cue(what, o) });
      // (its star, its ball and a plate drawn once, small, before the eye: so the first the friend calls does not stall this page)
      copy.warm(ctx.camera.position.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), 6));
      warming = 3;
      return copy;
    }
    return {
      /** (for the checks) its phase here; how many begun, let go and burst; where the last one left the staff; where it is, how big; what it holds. */
      get state() {
        const on = copy && copy.phase !== 'idle';
        return { phase: copy?.phase ?? null, begun, released, burst, at, centre: on ? p3(copy.centre) : null, R: on ? r2(copy.radius) : 0, counts: on ? copy.counts : null, goal: p3(goal) };
      },
      watch(dt) {
        const L = M();
        if (!L) return;
        const now = L.phase;
        if (now === 'wind' && !LED.has(was)) { ctx.say('begin', L.centre, { feet: feetOf() }); said.copy(L.centre); since = 0; }
        if (LED.has(now)) {
          since += dt;
          if (since > 0.1 && said.distanceToSquared(L.goal) > 0.09) { since = 0; said.copy(L.goal); ctx.say('lead', L.goal, { feet: feetOf() }, false); }
        }
        if (was === 'out' && now === 'crush') ctx.say('release');
        // (gone otherwise than by bursting: let go while it still wound, or put away)
        else if (now === 'idle' && (LED.has(was) || was === 'crush')) ctx.say('clear');
        was = now;
      },
      hear(m) {
        const c = make();
        while (warming > 0) { warming--; c.update(0, 0, ctx.camera); }
        if (m.e === 'begin' && m.at) {
          if (c.phase !== 'idle' && c.phase !== 'after') c.clear();
          tip.copy(m.at); goal.copy(m.at); feet.copy(Array.isArray(m.feet) ? V(m.feet) : m.at);
          c.begin(tip, feet);
          begun++; at = p3(m.at); wasPhase = c.phase;
        } else if (m.e === 'lead' && m.at) { goal.copy(m.at); if (Array.isArray(m.feet)) feet.copy(V(m.feet)); }
        else if (m.e === 'release') { if (c.phase === 'out') { c.release(); released++; } else if (c.phase === 'wind') c.clear(); }
        else if (m.e === 'clear') { if (c.phase !== 'idle') c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { warming--; copy.update(0, 0, ctx.camera); return; }
        // (only while it is under way: idle, it would put back the day this page's own darkens)
        if (copy.phase === 'idle') return;
        if (LED.has(copy.phase)) {
          // (led where theirs was last said to be led: from there, looking nowhere further, that is where it goes)
          const f = ctx.friend?.()?.friendPos; if (f) tip.set(f.x, f.y + 1.6, f.z);
          copy.lead(tip, goal, down, struck, feet);
          if (copy.hold(dt)) { copy.release(); released++; }
        }
        copy.update(dt, realDt, ctx.camera);
        const p = copy.phase;
        if (p === 'after' && wasPhase !== 'after') burst++;
        wasPhase = p;
        see({ dark: copy.dark, tint: DEEP, shake: copy.shake, at: copy.centre });
      },
      join() { make(); was = 'idle'; },
      clear() { if (copy && copy.phase !== 'idle') copy.clear(); },
    };
  },
};
