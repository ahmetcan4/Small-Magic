// Zeus's Spear, as the friend throws it, in the meadow two share (sandbox-far.js): grown over their head as they hold
// it, pointed at the place they aim at, its lightning crawling over them and the day going dark about them; let go,
// thrown at that place, so great, planted there, burning; and then the sky comes down it, there. A second Zeus's Spear
// of this page's (smite.js), cast from where they stand, harming no one here (what it does to whoever is here is
// judged on the friend's page).
//   sb:far { s: 'smite', e: 'begin', at }           it gathers on them, aimed at `at`
//   sb:far { s: 'smite', e: 'at', at }              (a few times a second while it gathers) aimed there now
//   sb:far { s: 'smite', e: 'throw', at, might }    let go: thrown at `at`, so great (0.2 to 1)
//   sb:far { s: 'smite', e: 'clear' }               unmade (the meadow put back)
import * as THREE from 'three';
import { createSmite, FULL } from '../smite.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const BLUE = [0.04, 0.16, 0.9, 0.12];

export default {
  name: 'smite',
  spells: ['smite'],
  create(ctx) {
    const S = () => ctx.mods.smite ?? null;
    // ---- sending ----
    let was = 'idle', since = 0;
    const said = new THREE.Vector3();
    // ---- receiving ----
    const aim = new THREE.Vector3(), aimTo = new THREE.Vector3(), feet = new THREE.Vector3();
    let copy = null, warming = 0, muted = false, charging = false, after = 0, begun = 0, thrown = 0, struck = 0, at = null, wasPhase = 'idle';
    function make() {
      if (copy) return copy;
      copy = ctx.make(createSmite, { heard: (what, o) => { if (!muted) ctx.cue(what, o); } });
      // (a spear grown once, unseen, behind the eye: so the first the friend calls does not stall this page)
      const back = ctx.camera.getWorldDirection(new THREE.Vector3()).negate(), p = ctx.camera.position.clone().addScaledVector(back, 6);
      muted = true; copy.begin(); copy.who(p, null, null); copy.hold(0.05, p.clone().addScaledVector(back, 6)); copy.update(0.016, 0.016); warming = 3;
      return copy;
    }
    const endWarm = () => { if (warming > 0) { warming = 0; copy.clear(); muted = false; } };
    return {
      /** (for the checks) its phase here (the last begun); how many begun, thrown, and answered by the sky here; where the last was thrown at; its lightning drawn, and where its spear lies. */
      get state() { return { phase: copy?.phase ?? null, begun, thrown, struck, at, centre: copy && copy.busy ? p3(copy.centre) : null, strokes: copy?.strokes ?? 0, lies: copy && copy.busy ? copy.lies : null }; },
      watch(dt) {
        const s = S();
        if (!s) return;
        const now = s.phase;
        if (now === 'charge' && was !== 'charge') { ctx.say('begin', s.centre); said.copy(s.centre); since = 0; }
        else if (now === 'charge') { since += dt; if (since > 0.1 && said.distanceToSquared(s.centre) > 0.25) { since = 0; said.copy(s.centre); ctx.say('at', s.centre, {}, false); } }
        if (was === 'charge' && now === 'throw') ctx.say('throw', s.centre, { might: r2(s.might) });
        // (gone otherwise than by going out after the sky's answer: unmade)
        else if (now === 'idle' && was !== 'idle' && was !== 'after') ctx.say('clear');
        was = now;
      },
      hear(m) {
        const c = make();
        endWarm();
        if (m.e === 'begin' && m.at) { c.begin(); aim.copy(m.at); aimTo.copy(m.at); c.hold(0, aim); charging = true; begun++; after = 2; }
        else if (m.e === 'at' && m.at) aimTo.copy(m.at);
        else if (m.e === 'throw' && m.at) {
          charging = false; thrown++; at = p3(m.at);
          if (c.phase !== 'charge') return;
          // (as great as theirs: held here as long as theirs was, if it was held longer than it has been here)
          const want = FULL * Math.pow(Math.max(0, (Number(m.might) - 0.2) / 0.8), 1 / 1.2), have = c.heat * FULL;
          if (want > have + 0.01) c.hold(want - have, m.at);
          c.release(m.at, null, null);
        } else if (m.e === 'clear') { charging = false; c.clear(); }
      },
      update(dt, realDt, see) {
        if (!copy) return;
        if (warming > 0) { copy.update(dt, realDt); if (--warming === 0) { copy.clear(); muted = false; } return; }
        // (only while it is under way, and a little after, as its last lightning goes out)
        if (copy.busy) after = 1.5; else if ((after -= realDt) <= 0) return;
        const f = ctx.friend()?.friendPos;
        if (f) copy.who(feet.copy(f), null, null);
        if (charging) { aim.lerp(aimTo, 1 - Math.exp(-realDt * 14)); copy.hold(realDt, aim); }
        copy.update(dt, realDt);
        if (copy.phase === 'after' && wasPhase !== 'after') struck++;
        wasPhase = copy.phase;
        see({ dark: copy.dark, tint: BLUE, white: copy.white, shake: copy.shake, at: copy.centre, shockP: copy.shockP, shockR: copy.shockR });
      },
      join() { make(); was = 'idle'; },
      clear() { charging = false; if (copy) { muted = true; copy.clear(); muted = false; } },
    };
  },
};
