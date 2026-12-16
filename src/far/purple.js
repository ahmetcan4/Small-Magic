// The Void Lance, as the friend makes it, in the meadow two share (sandbox-far.js): Draw and Spurn made before them as
// they hold it, brought together into the violet, its incantation said; let go, thrown from where theirs was, the way
// theirs went, so great, and whatever it passes through is not there any more here either: the same round trench to
// the edge of the land. Let go too soon, it comes to nothing. A second Void Lance of this page's (purple.js `far`),
// harming no one here (what it does to whoever is here is judged on the friend's page).
//   sb:far { s: 'purple', e: 'form', d }              begun: held before them, as they look along d
//   sb:far { s: 'purple', e: 'd', d }                 (a few times a second while it is held) they look along d now
//   sb:far { s: 'purple', e: 'fizzle' }               let go too soon, or put away: nothing comes of it
//   sb:far { s: 'purple', e: 'fire', at, d, more }    thrown: from `at` along d, so great (0 to 1: how far its words were said)
//   sb:far { s: 'purple', e: 'end', at }              stopped where it is, by what it cannot pass: it goes out
//   sb:far { s: 'purple', e: 'gone' }                 unmade (time wound back, the meadow put back)
import * as THREE from 'three';
import { createPurple } from '../purple.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const d4 = (v) => [Math.round(v.x * 1e4) / 1e4, Math.round(v.y * 1e4) / 1e4, Math.round(v.z * 1e4) / 1e4];
const V = (a) => new THREE.Vector3(Number(a?.[0]) || 0, Number(a?.[1]) || 0, Number(a?.[2]) || 0);
const VIOLET = [0.2, 0.05, 0.42, 0.3];

export default {
  name: 'purple',
  spells: ['purple'],
  create(ctx) {
    const P = () => ctx.mods.purple ?? null;
    // ---- sending ----
    let was = 'idle', since = 0;
    const look = new THREE.Vector3(), lookSaid = new THREE.Vector3();
    // ---- receiving ----
    const dir = new THREE.Vector3(0, 0, -1), dirTo = new THREE.Vector3(0, 0, -1), tip = new THREE.Vector3();
    let copy = null, warming = 0, muted = false, forming = false, after = 0, formed = 0, thrown = 0, from = null, way = null;
    const tipOf = () => ctx.friend()?.friendTip?.(tip) ?? null;
    function make() {
      if (copy) return copy;
      copy = ctx.make(createPurple, { heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      // (every part of it drawn once, small and faint, behind the eye: so the first the friend makes does not stall this page)
      copy.warm(ctx.camera.position.clone().addScaledVector(ctx.camera.getWorldDirection(new THREE.Vector3()), -3)); warming = 3;
      return copy;
    }
    return {
      /** (for the checks) its phase here; how many begun and thrown; where the last was thrown from and the way it went; where it is now, and how big. */
      get state() { return { phase: copy?.phase ?? null, formed, thrown, from, way, at: copy && copy.phase !== 'idle' ? p3(copy.centre) : null, r: r2(copy?.radius ?? 0) }; },
      watch(dt) {
        const p = P();
        if (!p) return;
        const now = p.phase;
        ctx.camera.getWorldDirection(look);
        if (now === 'form' && was !== 'form') { ctx.say('form', null, { d: d4(look) }); lookSaid.copy(look); since = 0; }
        else if (now === 'form') { since += dt; if (since > 0.1 && lookSaid.angleTo(look) > 0.02) { since = 0; lookSaid.copy(look); ctx.say('d', null, { d: d4(look) }, false); } }
        if (was === 'form' && now === 'fizzle') ctx.say('fizzle');
        if (now === 'fly' && was !== 'fly') ctx.say('fire', p.from, { d: d4(p.way), more: r2(p.chanted) });
        else if (was === 'fly' && now === 'fade') ctx.say('end', p.centre);
        else if ((was === 'fly' || was === 'form') && now === 'idle') ctx.say('gone');
        was = now;
      },
      hear(m) {
        const c = make();
        while (warming > 0) { warming--; c.update(0, 0); }
        if (m.e === 'form' && m.d) {
          if (c.phase === 'form' || c.phase === 'fizzle') c.clear();
          dir.copy(V(m.d)).normalize(); dirTo.copy(dir); forming = true; formed++; after = 4;
        } else if (m.e === 'd' && m.d) dirTo.copy(V(m.d)).normalize();
        else if (m.e === 'fizzle') { forming = false; c.cancel(); }
        else if (m.e === 'fire' && m.at && m.d) {
          forming = false; thrown++; after = 4; from = p3(m.at); way = m.d.map(Number);
          muted = true; c.clear(); muted = false;
          c.far(m.at, V(m.d), Number(m.more) || 0);
        } else if (m.e === 'end') c.stop();
        else if (m.e === 'gone') { forming = false; c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { warming--; copy.update(0, realDt); return; }
        // (only while it is under way, and a while after, as its trench gives up its light: idle, it would lay this page's own grass back up)
        if (forming) {
          dir.lerp(dirTo, 1 - Math.exp(-realDt * 12)).normalize();
          // (held before them as this page sees them: from the head of their staff)
          copy.hold(true, dt, realDt, ctx.camera.position, dir, tipOf());
        }
        const busy = forming || copy.phase !== 'idle';
        if (busy) after = 4; else if ((after -= realDt) <= 0) return;
        const forms = copy.phase === 'form' || copy.phase === 'fizzle';
        copy.update(forms ? realDt : dt, realDt);
        see({ dark: copy.dark, tint: VIOLET, white: copy.white, shake: copy.shake * 0.7, at: copy.centre });
      },
      join() { make(); was = 'idle'; },
      clear() { forming = false; if (copy) { muted = true; copy.clear(); muted = false; } },
    };
  },
};
