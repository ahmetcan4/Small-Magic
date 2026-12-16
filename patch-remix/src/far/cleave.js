// The Cleave, as the friend draws it, in the meadow two share (sandbox-far.js): its seam of light drawn in the air
// before their eye as they draw it, from where they draw it; let go, the same cut made here as there (what is built
// and the trees come apart along it, the ground is gashed, its seam glows on what it cut, its wind goes out over the
// meadow), and its instant seen here as a blink of indigo and light. A second Cleave of this page's (cleave.js `far`),
// laid before their eye and not this page's; this page's world is not stopped for it, and nothing here is harmed by it
// (what it does to whoever is here is judged on the friend's page).
//   sb:far { s: 'cleave', e: 'draw', at, a, b }    begun, from their eye `at`, from the way a to the way b
//   sb:far { s: 'cleave', e: 'at', b }             (a few times a second while it is drawn) drawn on to the way b
//   sb:far { s: 'cleave', e: 'cut', at, a, b }     let go: the cut, from their eye, from a to b
//   sb:far { s: 'cleave', e: 'cancel' }            put away, or too short a stroke
import * as THREE from 'three';
import { createCleave } from '../cleave.js';

const d4 = (v) => [Math.round(v.x * 1e4) / 1e4, Math.round(v.y * 1e4) / 1e4, Math.round(v.z * 1e4) / 1e4];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const INDIGO = [0.1, 0.06, 0.42, 0.3];

export default {
  name: 'cleave',
  spells: ['cleave'],
  create(ctx) {
    const C = () => ctx.mods.cleave ?? null;
    // ---- sending ----
    let was = 'idle', since = 0;
    const saidTo = new THREE.Vector3();
    // ---- receiving ----
    let copy = null, warming = 0, muted = false, cuts = 0, drawn = 0;
    const eyeAt = new THREE.Vector3();
    // (made as the friend comes, from this page's own scene; what is cut hangs by this page's own Cleave's clock, not twice over)
    function make() {
      if (copy) return copy;
      const { ruin } = ctx.scene;
      copy = ctx.make(createCleave, { ruin: ruin ? Object.create(ruin, { hang: { value: () => 0 } }) : null, heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      // (its seam drawn once, unseen, behind the eye: so the first the friend draws does not stall this page)
      const eye = ctx.camera.position, back = ctx.camera.getWorldDirection(new THREE.Vector3()).negate();
      const side = new THREE.Vector3(-back.z, 0, back.x).normalize().multiplyScalar(0.3);
      muted = true; copy.far('draw', eye, back.clone().sub(side), back.clone().add(side)); warming = 3;
      return copy;
    }
    return {
      /** (for the checks) what of theirs is under way here: its phase, how many strokes and cuts; and its eye and the middle of its cut. */
      get state() { return { phase: copy?.phase ?? null, going: Boolean(copy?.going), drawn, cuts, eye: d4(eyeAt), mid: copy?.lastCut ? d4(copy.post.C) : null }; },
      watch(dt) {
        const cl = C();
        if (!cl) return;
        const now = cl.phase, s = cl.stroke;
        if (now === 'draw' && was !== 'draw') { ctx.say('draw', s.eye, { a: d4(s.from), b: d4(s.to) }); saidTo.copy(s.to); since = 0; }
        else if (now === 'draw') { since += dt; if (since > 0.06 && saidTo.angleTo(s.to) > 0.004) { since = 0; saidTo.copy(s.to); ctx.say('at', null, { b: d4(s.to) }, false); } }
        else if (was === 'draw' && now === 'strike') ctx.say('cut', s.eye, { a: d4(s.from), b: d4(s.to) });
        else if (was === 'draw') ctx.say('cancel');
        was = now;
      },
      hear(m) {
        const cl = make();
        if (warming > 0) { warming = 0; cl.clear(); muted = false; }
        if (m.e === 'draw' && m.at) { eyeAt.copy(m.at); cl.far('draw', m.at, V(m.a), V(m.b)); drawn++; }
        else if (m.e === 'at') cl.far('at', null, null, V(m.b));
        else if (m.e === 'cut' && m.at) { eyeAt.copy(m.at); cl.far('cut', m.at, V(m.a), V(m.b)); cuts++; }
        else if (m.e === 'cancel') cl.far('cancel');
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { copy.update(realDt); if (--warming === 0) { copy.clear(); muted = false; } return; }
        // (only while it is under way: idle, it would put out the seam this page's own is drawing)
        if (!copy.going) return;
        copy.update(realDt);
        // its instant, seen from here: the day to indigo and gold, the blinks of light, the dark; less, the further off
        const P = copy.post, mode = P.mode;
        see({ dark: mode === 1 ? 0.35 : mode === 3 ? 0.6 : 0, tint: INDIGO, white: mode === 2 ? 0.5 : mode === 4 ? 0.18 : 0, shake: copy.shake * 0.8, at: copy.lastCut ? P.C : eyeAt });
      },
      join() { make(); was = 'idle'; },
      clear() { if (copy) { muted = true; copy.clear(); muted = false; } },
    };
  },
};
