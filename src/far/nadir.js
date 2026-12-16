// Nadir (blendi's spell, nadir.js), as the friend casts it, in the meadow two share (sandbox-far.js): power drawn in
// about them, their leap, the circles written under them in the sky, the fall through them, and the place they come
// down broken, burnt and hollowed out. A second Nadir of this page's, carrying no one here: it is given a stand-in for
// them (where they stand, which way they look; their body is seen where their page says it is, sandbox-friend.js), it
// never takes this page's eye, and it harms no one (what it does to whoever is here is judged on the friend's page).
// Only what is heard from far off is heard of it here: not the hush before they land, nor what is in their head.
//   sb:far { s: 'nadir', e: 'begin', at, y, p }        taken up: they stand at `at`, looking so (yaw y, pitch p)
//   sb:far { s: 'nadir', e: 'look', y, p }             (a few times a second while it is theirs) they look so now
//   sb:far { s: 'nadir', e: 'rise', at, t, g }         they leave the ground from `at`, after `t` s gathered; g 1: held to the full
//   sb:far { s: 'nadir', e: 'dive', at }               they come down, toward `at`
//   sb:far { s: 'nadir', e: 'out' }                    gone before it was anything, or put away
import * as THREE from 'three';
import { createNadir } from '../nadir.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const r3 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
/** While it is theirs: gathered, going up, up there, coming down. */
const LIVE = new Set(['form', 'rise', 'aloft', 'dive']);
/** What of it is heard from far off. */
const HEARD = new Set(['nadirRise', 'nadirPierce', 'nadirImpact', 'nadirShock', 'nadirStrike', 'nadirRumble']);
const turn = (a, b, k) => { let d = b - a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; return a + d * k; };

export default {
  name: 'nadir',
  spells: ['nadir'],
  create(ctx) {
    const N = () => ctx.mods.nadir ?? null;
    // ---- sending ----
    let was = 'idle', since = 0, yawSaid = 0, pitchSaid = 0;
    // ---- receiving ----
    const who = { feet: new THREE.Vector3(), yaw: 0, pitch: 0, aloft: null, ghost: false, vel: new THREE.Vector3(), grounded: true, landed: 0 };
    let copy = null, warming = 0, yawTo = 0, pitchTo = 0, begun = 0, rose = 0, dove = 0, landed = 0, wasPhase = 'idle', at = null;
    function make() {
      if (copy) return copy;
      copy = ctx.make(createNadir, { cuts: 0, quality: () => 0.6, heard: (what, o) => { if (HEARD.has(what)) ctx.cue(what, o); } });
      // (all it draws drawn once, very small, before the eye: so the first the friend casts does not stall this page)
      copy.warm(ctx.camera.position.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), 6));
      warming = 3;
      return copy;
    }
    return {
      /** (for the checks) its phase here; how many begun, risen, dived and landed; where the last came down; how high it carries them here. */
      get state() { return { phase: copy?.phase ?? null, begun, rose, dove, landed, at, aloft: who.aloft == null ? null : r2(who.aloft), feet: p3(who.feet) }; },
      /** (for the checks) the copy itself */
      get copy() { return copy; },
      watch(dt) {
        const n = N();
        if (!n) return;
        const now = n.phase, w = ctx.mods.walker;
        if (now === 'form' && was !== 'form') { ctx.say('begin', w.feet, { y: r3(w.yaw), p: r3(w.pitch) }); yawSaid = w.yaw; pitchSaid = w.pitch; since = 0; }
        if (LIVE.has(now)) {
          since += dt;
          if (since > 0.1 && (Math.abs(w.yaw - yawSaid) > 0.02 || Math.abs(w.pitch - pitchSaid) > 0.02)) { since = 0; yawSaid = w.yaw; pitchSaid = w.pitch; ctx.say('look', null, { y: r3(w.yaw), p: r3(w.pitch) }, false); }
        }
        if (was === 'form' && now === 'rise') ctx.say('rise', n.under, { t: r2(n.state.t), g: n.grand ? 1 : 0 });
        if ((was === 'rise' || was === 'aloft') && now === 'dive') ctx.say('dive', n.aim);
        else if (LIVE.has(was) && now === 'idle') ctx.say('out');
        was = now;
      },
      hear(m) {
        const c = make();
        if (m.e === 'begin' && m.at) {
          if (c.phase !== 'idle') c.clear();
          who.feet.copy(m.at); who.yaw = yawTo = Number(m.y) || 0; who.pitch = pitchTo = Number(m.p) || 0; who.aloft = null; who.ghost = false; who.grounded = true;
          c.begin(who); begun++; wasPhase = c.phase;
        } else if (m.e === 'look') { yawTo = Number(m.y) || 0; pitchTo = Number(m.p) || 0; }
        else if (m.e === 'rise') {
          if (c.phase !== 'form') return;
          // (gathered as long as theirs was; held to the full, it goes up by itself as theirs did; let go sooner, it is a leap)
          const behind = (Number(m.t) || 0) - c.clock;
          if (behind > 0) c.update(Math.min(behind, 3.2), 0, ctx.camera);
          if (!m.g && c.phase === 'form') c.release();
          rose++;
        } else if (m.e === 'dive') {
          if (m.at) at = p3(m.at);
          // (where they meant to land: their look here is a little behind theirs, so the place is taken as said)
          if (m.at && c.aim) c.aim.copy(m.at);
          if (c.phase === 'aloft' || c.phase === 'rise') { c.release(); dove++; }
        } else if (m.e === 'out') { if (c.phase !== 'idle' && c.phase !== 'after') c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { warming--; copy.update(dt, realDt, ctx.camera); if (!warming) copy.unwarm(); return; }
        // (only while it is under way: idle, it would put out what this page's own is laying on the grass)
        if (copy.phase === 'idle') return;
        // (where their body is, as it is gathered: once it has them, they are where it has them)
        const f = ctx.friend()?.friendPos;
        if (f && copy.phase === 'form') who.feet.copy(f);
        const k = 1 - Math.exp(-realDt * 12);
        who.yaw = turn(who.yaw, yawTo, k); who.pitch += (pitchTo - who.pitch) * k;
        // (held up, their feet are where it holds them, as the walker's are on their page, player.js: it looks and falls from there)
        if (who.aloft != null) who.feet.y = who.aloft;
        copy.update(dt, realDt, ctx.camera, null);
        if (who.aloft != null) who.feet.y = who.aloft;
        const p = copy.phase;
        if (p === 'after' && wasPhase !== 'after') landed++;
        wasPhase = p;
        // (what is seen of it from here: its flashes, a shake as it lands, and the ring that goes out from where it did)
        see({ dark: copy.dark * 0.5, tint: [0.06, 0.12, 0.5, 0.2], white: copy.white * 0.6, shake: copy.shake * (p === 'after' ? 1 : 0.3), at: p === 'after' ? copy.ground : who.feet, shockP: copy.shockP, shockR: copy.shockR });
      },
      join() { make(); was = 'idle'; },
      clear() { if (copy && copy.phase !== 'idle') copy.clear(); },
    };
  },
};
