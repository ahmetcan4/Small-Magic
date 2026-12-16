// What goes with the friend's hand as they cast, in the meadow two share (sandbox-far.js): the circle written on the
// ground where they aim, and the thread of light from their staff to what they hold on it (a Tornado led, a Singularity
// held open, a Gather). Every spell has these, so they are not said spell by spell: they come with the word of where
// the friend is, many times a second (sandbox-friend.js, sb:s `se` and `ld`), and are only drawn here.
// (A friend who pours has a seal and a stream of their own: pour.js.)
import * as THREE from 'three';
import { createBeam } from '../beam.js';
import { drawLead, LEADS } from '../spells.js';

export default {
  name: 'cast',
  spells: [],
  create(ctx) {
    const seal = { x: 0, z: 0, r: 1, power: 0, sides: 3, written: 1, col: new THREE.Vector3() }, tip = new THREE.Vector3(), to = new THREE.Vector3();
    let beam = null, warming = 0, kind = null, strength = 0, drawn = false;
    function make() {
      if (beam) return;
      beam = createBeam(ctx.scene.air); ctx.scene.scene.add(beam.mesh);
      // (drawn once unseen, behind the eye: so the first does not stall this page)
      const eye = ctx.camera.position, back = ctx.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(-6).add(eye);
      beam.warm(back, back.clone().setY(back.y - 0.6)); warming = 4;
    }
    const none = () => { if (beam && drawn) { beam.set(to, to, 0, 0, 0, [0, 0, 0], [0, 0, 0], 0); drawn = false; } };
    return {
      /** (for the checks) how strong their circle is here, and where; what thread is drawn. */
      get state() { return { seal: Math.round(seal.power * 100) / 100, x: seal.x, z: seal.z, lead: strength > 0.02 ? kind : null }; },
      update(dt, realDt) {
        const friend = ctx.friend(), S = ctx.mods.spells;
        if (!friend || !S || !beam) return;
        const c = friend.casting, ease = (k) => 1 - Math.exp(-realDt * k);
        // the circle: to where they aim it, as strong as it is there
        const s = c.seal;
        if (s) {
          if (seal.power < 0.02) { seal.x = s.x; seal.z = s.z; seal.r = s.r; }
          const k = ease(14); seal.x += (s.x - seal.x) * k; seal.z += (s.z - seal.z) * k; seal.r += (s.r - seal.r) * k;
          seal.sides = s.sides; seal.written = s.written; seal.col.copy(s.col);
        }
        seal.power += ((s?.power ?? 0) - seal.power) * ease(s ? 12 : 6);
        if (seal.power > 0.004) S.farSeal = seal;
        // the thread
        if (warming > 0) { warming--; drawn = true; none(); return; }
        const lead = c.lead && LEADS[c.lead.kind] ? c.lead : null;
        if (lead) { if (strength < 0.02 || kind !== lead.kind) to.copy(lead.to); kind = lead.kind; to.lerp(lead.to, ease(14)); }
        strength += ((lead ? 1 : 0) - strength) * ease(lead ? 10 : 7);
        if (strength < 0.01) { none(); return; }
        friend.friendTip(tip); drawLead(beam, kind, tip, to, strength); drawn = true;
      },
      join() { make(); },
      clear() { seal.power = 0; strength = 0; kind = null; none(); },
    };
  },
};
