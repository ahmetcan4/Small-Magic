// The Ward, as the friend draws it, in the meadow two share (sandbox-far.js): its cells laid in the air before them as
// they lay them, each where theirs is in the comb, going with them as they move; let go, set where it was drawn, flashing,
// and standing as long as theirs stands. (The shield round them is a file of its own: shield.js here.) A second
// Ward of this page's (ward.js), drawn for another (`layAt`, as its own brush would lay them), stopping nothing here
// (what it stops of what is cast at them is judged on the friend's page).
// This page's own is watched: what it lays (its `onLay` hook), and its letting go.
//   sb:far { s: 'ward', e: 'draw', at, q }        begun: from their eye `at`, the look q (the comb's middle laid there)
//   sb:far { s: 'ward', e: 'c', h: [q, r, ...] }  laid at these places in the comb
//   sb:far { s: 'ward', e: 'set', at }            let go: set where it was drawn, from their eye `at` as it was
import * as THREE from 'three';
import { createWard } from '../ward.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const q4 = (q) => [q.x, q.y, q.z, q.w].map((n) => Math.round(n * 1e4) / 1e4);

export default {
  name: 'ward',
  spells: ['ward'],
  create(ctx) {
    const W = () => ctx.mods.ward ?? null;
    const eyeOf = (feet, out) => out.set(feet.x, feet.y + 1.66, feet.z);
    // ---- sending ----
    let hooked = null, was = 'idle';
    const lays = [], eye = new THREE.Vector3();
    function hook(w) {
      if (hooked === w) return;
      hooked = w;
      w.onLay = (q, r) => lays.push(q, r);
    }
    // ---- receiving ----
    const frame = { eye: new THREE.Vector3(), quat: new THREE.Quaternion() };
    let copy = null, drawing = false, left = 0;
    let drawn = 0, laid = 0, sets = 0, eyeAt = null, setAt = null;
    const theirs = () => ctx.friend()?.friendPos ?? null;
    function make() {
      if (copy) return copy;
      // (its cells are one mesh, drawn always, put out of the view while there are none: nothing to warm)
      copy = ctx.make(createWard, { brushDot: false, heard: (what, o) => ctx.cue(what, o) });
      copy.passive = true;
      return copy;
    }
    return {
      /** (for the checks) whether it is drawn here; how many begun, cells laid, set; their eye as it began and as it was set; how many cells stand. */
      get state() { return { phase: copy?.phase ?? null, drawn, laid, sets, eye: eyeAt, setAt, standing: copy?.standing ?? 0 }; },
      /** (for the checks) the first of its cells standing between a and b here, or -1. */
      probe(a, b) { return copy ? copy.between(new THREE.Vector3(...a), new THREE.Vector3(...b), 0) : -1; },
      watch() {
        const w = W();
        if (!w) return;
        hook(w);
        const now = w.phase, feet = ctx.mods.walker.feet;
        if (now === 'draw' && was !== 'draw') ctx.say('draw', eyeOf(feet, eye), { q: q4(ctx.camera.quaternion) });
        if (lays.length) { if (now === 'draw' || was === 'draw') ctx.say('c', null, { h: lays.slice() }); lays.length = 0; }
        if (was === 'draw' && now !== 'draw') ctx.say('set', eyeOf(feet, eye));
        was = now;
      },
      hear(m) {
        const c = make();
        if (m.e === 'draw' && Array.isArray(m.q)) {
          if (c.phase === 'draw') c.set();
          frame.quat.fromArray(m.q.map(Number)).normalize();
          if (m.at) frame.eye.copy(m.at); else { const f = theirs(); if (f) eyeOf(f, frame.eye); }
          c.hold(true, 0, frame);
          drawing = c.phase === 'draw'; drawn++; laid += c.laid; left = 4; eyeAt = m.at ? p3(m.at) : null;
        } else if (m.e === 'c' && Array.isArray(m.h)) {
          if (!drawing) return;
          const was = c.laid;
          for (let i = 0; i + 1 < m.h.length; i += 2) c.layAt(Math.round(Number(m.h[i]) || 0), Math.round(Number(m.h[i + 1]) || 0));
          laid += c.laid - was;
        } else if (m.e === 'set') {
          if (!drawing) return;
          drawing = false;
          // (set from their eye as it was as they let go: where theirs stands)
          if (m.at) frame.eye.copy(m.at);
          c.hold(false, 0, frame); sets++; left = 5.5; setAt = m.at ? p3(m.at) : null;
        }
      },
      update(dt, realDt) {
        if (!copy) return;
        // (only while any of it is drawn or stands, and as its last cells go out)
        if (drawing) left = Math.max(left, 4);
        if (left <= 0) return;
        left -= realDt;
        const f = theirs();
        // (what is drawn goes with them as they move)
        if (drawing) { if (f) eyeOf(f, frame.eye); copy.hold(true, realDt, frame); }
        copy.update(dt, realDt);
      },
      join() { make(); was = 'idle'; lays.length = 0; },
      clear() { drawing = false; left = 0; copy?.clear(); },
    };
  },
};
