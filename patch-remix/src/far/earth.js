// Earth, as the friend casts it, in the meadow two share (sandbox-far.js): each seal written on the ground where theirs
// was written, as it is written; let go, out of each in turn a course of stone, arching after what theirs went after
// (goal.js), or the place they looked, and striking it; standing its five seconds, its bed drawn out of the ground
// here as there. A second Earth of this page's (earth.js, written by `circleAt` and `loose`), its stone this page's
// own, harming no one here (what it does to whoever is here is judged on the friend's page).
// This page's own is watched by its hooks: each circle written, its letting go, and what was written lost.
//   sb:far { s: 'earth', e: 'write', at }                 a circle written there
//   sb:far { s: 'earth', e: 'goal', you | g, h }          what the courses go after (goal.js), said as they go, and as it changes
//   sb:far { s: 'earth', e: 'loose', at }                 let go: each circle opens, in turn; with no one to go after, they go to `at`
//   sb:far { s: 'earth', e: 'drop' }                      what was written, lost (struck while writing)
import * as THREE from 'three';
import { createEarth } from '../earth.js';
import { createGoal, createGoalSay } from './goal.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
/** How long after it is let go its courses may still be going after their mark (s): 192 m at 34 m/s, and their turns. */
const UNDER_WAY = 6.5;

export default {
  name: 'earth',
  spells: ['earth'],
  create(ctx) {
    const E = () => ctx.mods.earth ?? null;
    // ---- sending ----
    const goalSay = createGoalSay(ctx);
    let hooked = null, going = 0;
    function hook(e) {
      if (hooked === e) return;
      hooked = e;
      e.wrote = (at) => ctx.say('write', at);
      e.loosed = () => { goalSay.say(0, true); ctx.say('loose', e.mark); going = UNDER_WAY; };
      e.dropped = () => ctx.say('drop');
    }
    // ---- receiving ----
    const goal = createGoal(ctx), mark = new THREE.Vector3(), feet = new THREE.Vector3();
    let copy = null, warming = 0, muted = false, used = false, written = 0, loosed = 0, last = null;
    function make() {
      if (copy) return copy;
      copy = ctx.make(createEarth, { heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      // (what they go after: whom theirs go after, as it is said; or the place they looked)
      copy.rival = { present: true, get feet() { return goal.at(0) ?? feet.set(mark.x, mark.y - 1.1, mark.z); } };
      // (drawn once, unseen: so the first the friend writes does not stall this page)
      muted = true; copy.warm(); copy.update(0.016, 0.016); warming = 3;
      return copy;
    }
    const endWarm = () => { if (warming > 0) { warming = 0; copy.clear(); muted = false; } };
    return {
      /** (for the checks) circles written here, volleys let go; its pillars here (where each head is, whether it struck); where the last circle was written; what they go after. */
      get state() {
        const P = copy?.pillars ?? [];
        return { written, loosed, last, goal: goal.kind, pillars: P.length, struck: P.filter((p) => p.done).length, heads: P.map((p) => p3(p.head)) };
      },
      watch(dt) {
        const e = E();
        if (!e) return;
        hook(e);
        // (while its courses may still be going after them: whom, as it changes, and where they are)
        if (going > 0) { going -= dt; goalSay.say(dt); }
      },
      hear(m) {
        if (m.e === 'goal') { goal.hear(m); return; }
        const c = make();
        endWarm();
        used = true;
        if (m.e === 'write' && m.at) {
          // (with the motes and grit it is written in, as this page's own is: earth.js `write`)
          c.circleAt(m.at); written++; last = p3(m.at);
        } else if (m.e === 'loose') { if (m.at) mark.copy(m.at); c.loose(); loosed++; }
        else if (m.e === 'drop') c.drop();
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { copy.update(dt, realDt); if (--warming === 0) { copy.clear(); muted = false; } return; }
        // (once theirs has been cast here: its courses stand their five seconds, and are looked at for that)
        if (!used) return;
        goal.update(realDt);
        copy.update(dt, realDt);
        if (copy.shake > 0.01) see({ shake: copy.shake, at: goal.at(0) ?? mark });
      },
      join() { make(); goalSay.reset(); going = 0; },
      clear() { goal.clear(); if (copy) { muted = true; copy.clear(); muted = false; } },
    };
  },
};
