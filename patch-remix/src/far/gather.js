// Gather, as the friend casts it, in the meadow two share (sandbox-far.js): the bead leaving their staff and climbing to
// stand before the sun from where they stand (and keeping there as they move), its beam let down, the meadow under it
// going up to it (dust and turf, slabs of the land, the stones of what is built) and the ball growing by what it is
// given; let go, the stillness, and it falls, there, and breaks the meadow where it lands. A second Gather of this page's
// (gather.js), driven from their eye (a camera standing where theirs stands, looking as this page's does), harming no one
// here (what it does to whoever is here is judged on the friend's page). What it tears out of the land and lifts off
// the walls is this page's own, of the same places (each page breaks its own meadow, as the friend's does theirs).
//   sb:far { s: 'gather', e: 'begin', at, eye }    begun: the bead leaves their staff at `at`; they look from `eye`
//   sb:far { s: 'gather', e: 'eye', at }           (a few times a second, while it climbs and gathers) their eye is there now
//   sb:far { s: 'gather', e: 'release' }           let go: it stills, and falls
//   sb:far { s: 'gather', e: 'clear' }             gone at once (the meadow put back)
import * as THREE from 'three';
import { createGather } from '../gather.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const GOLD = [0.3, 0.23, 0.13, 0.55];

export default {
  name: 'gather',
  spells: ['gather'],
  create(ctx) {
    const M = () => ctx.mods.gather ?? null;
    // ---- sending ----
    let was = 'idle', since = 0;
    const eyeSaid = new THREE.Vector3();
    // ---- receiving ----
    // (their eye: what it climbs to stand before the sun from, and keeps before it; a camera of this page's, but standing there)
    const eye = new THREE.Vector3(), eyeTo = new THREE.Vector3();
    let copy = null, cam = null, warming = 0, begun = 0, released = 0, fell = 0, landed = 0, at = null, wasPhase = 'idle';
    function make() {
      if (copy) return copy;
      copy = ctx.make(createGather, { heard: (what, o) => ctx.cue(what, o) });
      cam = Object.create(ctx.camera);
      Object.defineProperty(cam, 'position', { value: eye });
      // (the bead, its ball and a slab drawn once, small, before the eye: so the first the friend calls does not stall this page)
      copy.warm(ctx.camera.position.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), 6));
      warming = 3;
      return copy;
    }
    return {
      /** (for the checks) its phase here; how many begun, let go, fallen and landed; where the last bead left the staff; where it is, the place under it, how big; what it holds. */
      get state() {
        const on = copy && copy.phase !== 'idle';
        return { phase: copy?.phase ?? null, begun, released, fell, landed, at, centre: on ? p3(copy.centre) : null, ground: on ? p3(copy.ground) : null, R: on ? r2(copy.radius) : 0, counts: on ? copy.counts : null, eye: p3(eye) };
      },
      watch(dt) {
        const g = M();
        if (!g) return;
        const now = g.phase, cam0 = ctx.camera.position;
        if (now === 'rise' && was !== 'rise') { ctx.say('begin', g.centre, { eye: p3(cam0) }); eyeSaid.copy(cam0); since = 0; }
        if (now === 'rise' || now === 'gather') {
          since += dt;
          if (since > 0.1 && eyeSaid.distanceToSquared(cam0) > 0.09) { since = 0; eyeSaid.copy(cam0); ctx.say('eye', cam0, {}, false); }
        }
        if ((was === 'rise' && now === 'fade') || (was === 'gather' && now === 'hush')) ctx.say('release');
        // (gone otherwise than by going out, or by its landing being over: put away)
        else if (now === 'idle' && (was === 'rise' || was === 'gather' || was === 'hush' || was === 'fall')) ctx.say('clear');
        was = now;
      },
      hear(m) {
        const c = make();
        while (warming > 0) { warming--; c.update(0, 0, cam); }
        if (m.e === 'begin' && m.at && Array.isArray(m.eye)) {
          if (c.phase !== 'idle' && c.phase !== 'after') c.clear();
          eyeTo.copy(V(m.eye)); eye.copy(eyeTo);
          c.begin(m.at, eye);
          begun++; at = p3(m.at); wasPhase = c.phase;
        } else if (m.e === 'eye' && m.at) eyeTo.copy(m.at);
        else if (m.e === 'release') { if (c.phase === 'rise' || c.phase === 'gather') { c.release(); released++; } }
        else if (m.e === 'clear') { if (c.phase !== 'idle') c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { warming--; copy.update(0, 0, cam); return; }
        // (only while it is under way: idle, it would put back the day this page's own darkens)
        if (copy.phase === 'idle') return;
        eye.lerp(eyeTo, 1 - Math.exp(-realDt * 10));
        if (copy.phase === 'rise' || copy.phase === 'gather') copy.hold(dt);
        copy.update(dt, realDt, cam);
        const p = copy.phase;
        if (p === 'fall' && wasPhase !== 'fall') fell++;
        if (p === 'after' && wasPhase !== 'after') landed++;
        wasPhase = p;
        const shock = copy.shockP > 0;
        see({ dark: copy.dark, tint: GOLD, white: copy.white, shake: copy.shake, at: shock ? copy.shockAt : p === 'after' ? copy.ground : copy.centre, shockP: copy.shockP, shockR: copy.shockR });
      },
      join() { make(); was = 'idle'; },
      clear() { if (copy && copy.phase !== 'idle') copy.clear(); },
    };
  },
};
