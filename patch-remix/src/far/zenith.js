// Zenith, as the friend casts it, in the meadow two share (sandbox-far.js): the small sun growing over their staff;
// held on, carried up with them into the sky (their body is seen to rise as it does on their page: its pose is sent as
// it is, sandbox-friend.js) and swelling over their head as they hang there; let go, thrown to where they threw it,
// faster and faster, and the place it lands burnt, broken and hollowed out. A second Zenith of this page's (zenith.js),
// carrying no one here: it is given a stand-in for them (where they stand, which way they look, and how high it has
// them), and harms no one (what it does to whoever is here is judged on the friend's page).
//   sb:far { s: 'zenith', e: 'begin', at, y, p }      taken up: they stand at `at`, looking so (yaw y, pitch p)
//   sb:far { s: 'zenith', e: 'look', y, p }           (a few times a second while it is held) they look so now
//   sb:far { s: 'zenith', e: 'throw', at, g }         let go: thrown at `at`, so grown (g: [radius, how far past its first size])
//   sb:far { s: 'zenith', e: 'out' }                  gone before it was thrown (let go too soon, or put away), or put away
import * as THREE from 'three';
import { createZenith } from '../zenith.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const r3 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const HELD = new Set(['form', 'rise', 'aloft']);
const turn = (a, b, k) => { let d = b - a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; return a + d * k; };

export default {
  name: 'zenith',
  spells: ['zenith'],
  create(ctx) {
    const Z = () => ctx.mods.zenith ?? null;
    // ---- sending ----
    let was = 'idle', since = 0, yawSaid = 0, pitchSaid = 0;
    // ---- receiving ----
    // (who it carries here: a stand-in for them, where their body is, looking as they look; it lifts the stand-in, not anyone of this page's)
    const who = { feet: new THREE.Vector3(), yaw: 0, pitch: 0, aloft: null, vel: new THREE.Vector3(), grounded: true };
    const kept = [];
    let copy = null, warming = 0, yawTo = 0, pitchTo = 0, begun = 0, thrown = 0, landed = 0, at = null, wasPhase = 'idle';
    function make() {
      if (copy) return copy;
      copy = ctx.make(createZenith, { heard: (what, o) => ctx.cue(what, o) });
      // (its sun, fire, tail and light drawn once, very small, before the eye: so the first the friend makes does not stall this page)
      const ahead = ctx.camera.position.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), 6);
      for (const m of Object.values(copy.parts)) { if (!m) continue; kept.push([m, m.position.clone(), m.scale.clone(), m.visible, m.frustumCulled]); m.position.copy(ahead); m.scale.setScalar(0.001); m.visible = true; m.frustumCulled = false; }
      warming = 2;
      return copy;
    }
    const endWarm = () => { if (warming > 0) { warming = 0; for (const [m, p, s, v, fc] of kept) { m.position.copy(p); m.scale.copy(s); m.visible = v; m.frustumCulled = fc; } kept.length = 0; } };
    return {
      /** (for the checks) its phase here; how many begun, thrown and landed; where the last was thrown at; the sun's middle, how big; and how high it carries them here. */
      get state() { const s = copy?.state; return { phase: copy?.phase ?? null, begun, thrown, landed, at, centre: s && s.phase !== 'idle' ? p3(copy.centre) : null, ground: s && s.phase !== 'idle' ? p3(copy.ground) : null, R: s?.R ?? 0, aloft: who.aloft == null ? null : r2(who.aloft) }; },
      watch(dt) {
        const z = Z();
        if (!z) return;
        const now = z.phase, w = ctx.mods.walker;
        if (now === 'form' && was !== 'form') { ctx.say('begin', w.feet, { y: r3(w.yaw), p: r3(w.pitch) }); yawSaid = w.yaw; pitchSaid = w.pitch; since = 0; }
        if (HELD.has(now)) {
          since += dt;
          if (since > 0.1 && (Math.abs(w.yaw - yawSaid) > 0.02 || Math.abs(w.pitch - pitchSaid) > 0.02)) { since = 0; yawSaid = w.yaw; pitchSaid = w.pitch; ctx.say('look', null, { y: r3(w.yaw), p: r3(w.pitch) }, false); }
        }
        if (HELD.has(was) && now === 'flight') { const [R, big] = z.grown; ctx.say('throw', z.ground, { g: [r3(R), r3(big)] }); }
        else if ((HELD.has(was) || was === 'flight') && now === 'idle') ctx.say('out');
        was = now;
      },
      hear(m) {
        const c = make();
        endWarm();
        if (m.e === 'begin' && m.at) {
          if (c.phase !== 'idle') c.clear();
          who.feet.copy(m.at); who.yaw = yawTo = Number(m.y) || 0; who.pitch = pitchTo = Number(m.p) || 0; who.aloft = null; who.grounded = true;
          c.begin(who); begun++; wasPhase = c.phase;
        } else if (m.e === 'look') { yawTo = Number(m.y) || 0; pitchTo = Number(m.p) || 0; }
        else if (m.e === 'throw' && m.at && Array.isArray(m.g)) {
          if (!HELD.has(c.phase)) return;
          // (theirs was held long enough to be thrown: this one is too, if it has not yet been here)
          const st = c.state;
          if (st.phase === 'form' && st.t < 0.46) c.update(0.46 - st.t, 0, ctx.camera);
          // (as grown as theirs, and thrown where theirs was)
          c.grown = [Number(m.g[0]) || 0, Number(m.g[1]) || 0];
          c.aim.copy(m.at);
          c.release(); thrown++; at = p3(m.at);
        } else if (m.e === 'out') { if (HELD.has(c.phase)) c.drop(); else if (c.phase === 'flight') c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { if (warming === 1) endWarm(); else warming--; return; }
        // (only while it is under way)
        if (copy.phase === 'idle') return;
        // (where their body is: on the ground as it grows; once it has them, they are where it has them, over where they stood)
        const f = ctx.friend()?.friendPos;
        if (f) { who.feet.x = f.x; who.feet.z = f.z; if (copy.phase === 'form') who.feet.y = f.y; }
        const k = 1 - Math.exp(-realDt * 12);
        who.yaw = turn(who.yaw, yawTo, k); who.pitch += (pitchTo - who.pitch) * k;
        copy.hold(dt);
        copy.update(dt, realDt, ctx.camera);
        const p = copy.phase;
        if (p === 'after' && wasPhase !== 'after') landed++;
        wasPhase = p;
        // (their shaking is theirs, as they carry it: what is seen of it from here is less, until it lands)
        see({ white: copy.white, shake: copy.shake * (p === 'after' ? 1 : 0.5), at: p === 'after' ? copy.ground : copy.centre, shockP: copy.shockP, shockR: copy.shockR });
      },
      join() { make(); was = 'idle'; },
      clear() { if (copy && copy.phase !== 'idle') copy.clear(); },
    };
  },
};
