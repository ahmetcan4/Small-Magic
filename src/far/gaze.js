// The Gaze, as the friend casts it, in the meadow two share (sandbox-far.js): the great eyes opened over the place they
// called them to, standing where theirs stand (behind that place from where they stood, high over it), the well on the
// ground under them, what is built there borne down a storey to a beat; the look turned, which way down is in it; let
// go, they shut, and the last blow. A tap is one blow, as theirs is. A second Gaze of this page's (gaze.js), harming
// no one here (what it does to whoever is here is judged on the friend's page, `sb:hit`).
//   sb:far { s: 'gaze', e: 'begin', at, eye, d }    opened over `at`, by them standing at `eye` looking along d
//   sb:far { s: 'gaze', e: 'aim', d }               (a few times a second while they are open) the look turned so
//   sb:far { s: 'gaze', e: 'tap' }                  let go within its instant: one blow, and they shut
//   sb:far { s: 'gaze', e: 'shut' }                 let go: they shut
//   sb:far { s: 'gaze', e: 'clear' }                gone at once (the meadow put back)
import * as THREE from 'three';
import { createGaze } from '../gaze.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const d4 = (v) => [Math.round(v.x * 1e4) / 1e4, Math.round(v.y * 1e4) / 1e4, Math.round(v.z * 1e4) / 1e4];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const RED = [0.7, 0.02, 0.05, 0.1];

export default {
  name: 'gaze',
  spells: ['gaze'],
  create(ctx) {
    const G = () => ctx.mods.gaze ?? null;
    // ---- sending ----
    let was = 'idle', since = 0, tapSaid = false;
    const look = new THREE.Vector3(), lookSaid = new THREE.Vector3();
    // ---- receiving ----
    const dir = new THREE.Vector3(0, 0, -1), dirTo = new THREE.Vector3(0, 0, -1);
    let copy = null, warming = 0, muted = false, after = 0, over = 0;
    let begun = 0, shut = 0, taps = 0, at = null, eye = null;
    function make() {
      if (copy) return copy;
      copy = ctx.make(createGaze, { heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      // (its eyes, its rings and its ball drawn once, small and all but dark, before the eye: so the first the friend opens does not stall this page)
      copy.warm(ctx.camera.position.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), 6));
      warming = 2;
      return copy;
    }
    return {
      /** (for the checks) its phase here; how many opened, shut and tapped; where the last was opened, its middle and its foot on the ground now; who opened it, from where; how strong, and how many beats. */
      get state() { return { phase: copy?.phase ?? null, begun, shut, taps, at, eye, centre: copy && copy.busy ? p3(copy.centre) : null, ground: copy && copy.busy ? p3(copy.ground) : null, strength: copy ? r2(copy.strength) : 0, beats: copy?.beats ?? 0, stomped: copy?.stomped ?? false }; },
      watch(dt) {
        const g = G();
        if (!g) return;
        const now = g.phase;
        if (now === 'open' && was !== 'open') {
          ctx.camera.getWorldDirection(look);
          ctx.say('begin', g.centre, { eye: p3(ctx.camera.position), d: d4(look) });
          lookSaid.copy(look); since = 0; tapSaid = false;
        }
        if (now === 'open') {
          if (g.tapped && !tapSaid) { tapSaid = true; ctx.say('tap'); }
          // (the look turned: which way down is in it)
          since += dt; ctx.camera.getWorldDirection(look);
          if (since > 0.1 && lookSaid.angleTo(look) > 0.02) { since = 0; lookSaid.copy(look); ctx.say('aim', null, { d: d4(look) }, false); }
        }
        if (was === 'open' && now === 'shut' && !tapSaid) ctx.say('shut');
        else if (was === 'open' && now === 'idle') ctx.say('clear');
        was = now;
      },
      hear(m) {
        const c = make();
        if (m.e === 'begin' && m.at && Array.isArray(m.eye)) {
          if (c.phase !== 'idle') { muted = true; c.clear(); muted = false; }
          dirTo.copy(V(m.d)).normalize(); dir.copy(dirTo);
          c.begin(m.at, V(m.eye), dir);
          begun++; over = 0; after = 0.5; at = p3(m.at); eye = m.eye.map(Number);
        } else if (m.e === 'aim' && Array.isArray(m.d)) dirTo.copy(V(m.d)).normalize();
        // (let go within its instant here too, it is a tap: the blow as the instant ends, and they shut)
        else if (m.e === 'tap') { if (c.phase === 'open' && !c.tapped) { c.release(); taps++; } }
        else if (m.e === 'shut') { if (c.phase === 'open' && !c.tapped) { c.release(); shut++; } }
        else if (m.e === 'clear') { if (c.phase !== 'idle') c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0 && copy.phase === 'idle') { warming--; copy.update(realDt, realDt, ctx.camera); return; }
        warming = 0;
        // (only while it is under way, and a moment after, as its last rings go out; not then if this page's own is open:
        // idle, it would put out the rings this page's own is drawing on the ground)
        if (copy.phase !== 'idle') after = 0.5;
        else if ((after -= realDt) <= 0 || G()?.busy) return;
        // (time all but stops for them in its instant, and the weight is borne as it goes for them: as theirs is)
        const k = copy.pace, wdt = dt * k;
        if (copy.phase === 'open') {
          dir.lerp(dirTo, 1 - Math.exp(-realDt * 12)).normalize();
          copy.aim(dir);
          // (held as long as it can be, and their letting it go not heard: let go here)
          if (copy.hold(wdt) && (over += realDt) > 1.5) copy.release();
        }
        copy.update(wdt, realDt, ctx.camera);
        see({ dark: copy.dark, tint: RED, white: copy.white, shake: copy.shake, at: copy.ground, shockP: copy.shockP, shockR: copy.shockR });
      },
      join() { make(); was = 'idle'; tapSaid = false; },
      clear() { if (copy && copy.phase !== 'idle') { muted = true; copy.clear(); muted = false; } },
    };
  },
};
