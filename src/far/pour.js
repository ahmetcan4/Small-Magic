// Frost and Growth, as the friend pours them, in the meadow two share (sandbox-far.js): the stream from their staff
// to where it lands (or as far as it reaches into the air), its beam, and where it lands the cold or the meadow coming
// back, spreading for as long as it is poured; with its seal on the ground and its light. Drawn as this page's own are
// (spells.js `far`), harming nothing here. (What sandbox-friend.js drew of it, a few sparks, is not drawn once this is.)
//   sb:far { s: 'pour', e: 'pour', at, w: 'frost' | 'growth', l }   begun: its stream goes to `at`, landing there if l
//   sb:far { s: 'pour', e: 'to', at, l }                             (a few times a second while it moves) it goes there now
//   sb:far { s: 'pour', e: 'stop' }                                  let go of, or put down
import * as THREE from 'three';
import { createBeam } from '../beam.js';

const KINDS = new Set(['frost', 'growth']);

export default {
  name: 'pour',
  spells: ['frost', 'growth'],
  create(ctx) {
    const S = () => ctx.mods.spells ?? null;
    // ---- sending ----
    let was = null, lands = false, since = 0;
    const said = new THREE.Vector3();
    // ---- receiving ----
    let beam = null, warming = 0, kind = null, landing = false, hold = 0, on = false;
    const goal = new THREE.Vector3(), to = new THREE.Vector3(), tip = new THREE.Vector3();
    const tipOf = () => ctx.friend()?.friendTip?.(tip) ?? null;
    // (their own stream, made as the friend comes, and drawn once unseen: so the first pour does not stall this page)
    function make() {
      if (beam) return;
      beam = createBeam(ctx.scene.air); ctx.scene.scene.add(beam.mesh);
      const eye = ctx.camera.position, back = ctx.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(-6).add(eye);
      beam.warm(back, back.clone().setY(back.y - 0.6)); warming = 4;
    }
    return {
      /** (for the checks) what of theirs is poured here, where it lands (and whether), how long; and whether its stream is drawn. */
      get state() { return { kind, lands: landing, to: kind ? [Math.round(to.x * 100) / 100, Math.round(to.y * 100) / 100, Math.round(to.z * 100) / 100] : null, hold, beam: Boolean(beam?.mesh.visible) }; },
      watch(dt) {
        const sp = S();
        if (!sp) return;
        const c = sp.cast, key = KINDS.has(c.pour) ? c.pour : null, l = Boolean(c.target);
        if (key !== was) {
          if (was) ctx.say('stop');
          if (key) { ctx.say('pour', c.to, { w: key, l: l ? 1 : 0 }); said.copy(c.to); lands = l; since = 0; }
          was = key;
          return;
        }
        if (!key) return;
        // (where it goes now, as it is moved: a few times a second, and not when it has not)
        since += dt;
        if (since > 0.1 && (l !== lands || said.distanceToSquared(c.to) > 0.09)) { since = 0; lands = l; said.copy(c.to); ctx.say('to', c.to, { l: l ? 1 : 0 }, false); }
      },
      hear(m) {
        if (m.e === 'pour' && m.at && KINDS.has(m.w)) { make(); kind = m.w; landing = Boolean(m.l); goal.copy(m.at); to.copy(m.at); hold = 0; on = true; }
        else if (m.e === 'to' && m.at && kind) { goal.copy(m.at); landing = Boolean(m.l); }
        else if (m.e === 'stop') kind = null;
      },
      update(dt, realDt) {
        const sp = S();
        if (!sp || !beam) return;
        if (warming > 0) { warming--; beam.set(to, goal, 0, 0.02, 0.5, [0, 0, 0], [0, 0, 0], 0); return; }
        if (!on) return;
        const from = tipOf();
        if (!from) return;
        if (kind) { hold += realDt; to.lerp(goal, 1 - Math.exp(-realDt * 14)); }
        on = sp.far.pour(kind, from, to, landing, hold, dt, realDt, beam);
      },
      join() { make(); was = null; },
      clear() { kind = null; if (beam) { on = false; beam.set(to, to, 0, 0, 0, [0, 0, 0], [0, 0, 0], 0); } },
    };
  },
};
