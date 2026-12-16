// The shield (shield.js), as the friend raises it, in the meadow two share (sandbox-far.js): round their chest, going
// with them, lit where they are struck, and down or broken as theirs is. Seen here, and no more: what it stops of what
// is cast at them is judged on the friend's page.
//   sb:far { s: 'shield', e: 'up', at, d }            raised, facing d
//   sb:far { s: 'shield', e: 'hit', d, left, p }      struck from d; `left` of it (0 to 1); p: met just in time
//   sb:far { s: 'shield', e: 'down' | 'break' }
import * as THREE from 'three';
import { createShieldFx } from '../shield-fx.js';
import { SHIELD } from '../shield.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;

export default {
  name: 'shield',
  create(ctx) {
    const queue = [], chest = new THREE.Vector3(), way = new THREE.Vector3();
    let copy = null, up = false, age = 0, k = 1, hooked = null, ups = 0, struck = 0, breaks = 0;
    const theirs = () => ctx.friend()?.friendPos ?? null;
    const make = () => (copy ??= ctx.make(createShieldFx, {}));
    const dirOf = (d) => { way.set(Number(d?.[0]) || 0, Number(d?.[1]) || 0, Number(d?.[2]) || 0); return way.lengthSq() > 1e-4 ? way.normalize() : way.set(0, 0, 1); };
    const unit = (v) => (v ? [r2(v.x), r2(v.y), r2(v.z)] : [0, 0, 1]);
    return {
      /** (for the checks) whether it stands here; how many raised, struck, broken. */
      get state() { return { up, shown: Boolean(copy?.shown), ups, struck, breaks, k }; },
      watch() {
        const s = ctx.mods.shieldSeen;
        if (!s) return;
        if (hooked !== s) { hooked = s; s.far = (what, o) => queue.push([what, o]); }
        for (const [what, o] of queue) {
          if (what === 'raise') ctx.say('up', s.centre, { d: unit(o.way) });
          else if (what === 'block' || what === 'perfect') ctx.say('hit', null, { d: unit(o.way), left: r2(o.k), p: what === 'perfect' ? 1 : 0 });
          else if (what === 'break') ctx.say('break');
          else if (what === 'lower') ctx.say('down');
        }
        queue.length = 0;
      },
      hear(m) {
        const c = make();
        if (m.e === 'up') { const f = theirs(); if (f) c.at(chest.set(f.x, f.y + 1.1, f.z)); else if (m.at) c.at(m.at); c.raise(dirOf(m.d)); up = true; age = 0; k = 1; ups++; }
        else if (!up) return;
        else if (m.e === 'hit') { k = Math.max(0, Math.min(1, Number(m.left) || 0)); c.struck(dirOf(m.d), Boolean(m.p)); struck++; }
        else if (m.e === 'break') { c.shatter(); up = false; breaks++; }
        else if (m.e === 'down') { c.lower(); up = false; }
      },
      update(dt) {
        if (!copy) return;
        age += dt;
        // (its coming down lost on the way: it never stands longer here than theirs can)
        if (up && age > SHIELD.lasts + 1) { copy.lower(); up = false; }
        const f = theirs(); if (f) copy.at(chest.set(f.x, f.y + 1.1, f.z));
        copy.update(dt, k, up ? age : undefined);
      },
      join() { make().warm(); queue.length = 0; },
      clear() { up = false; copy?.clear(); },
    };
  },
};
