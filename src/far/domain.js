// Unlimited Void, as the friend opens it, in the meadow two share (sandbox-far.js): the sign made where they stand, the
// ink thrown out behind them, and the black barrier shut over the place, there and as wide as theirs; let fall when
// theirs falls, cracking and coming down. Whoever plays here and stands in it is in it: the barrier all round them, the
// void underfoot, the day gone out. It is this page's own Unlimited Void (domain.js `far`), not a second one: it holds
// nobody here and takes nothing from whoever plays (what it does to them is judged on the friend's page, `sb:hit`).
//   sb:far { s: 'domain', e: 'sign', at, y }           the sign begun: they stand at `at`, facing yaw `y`
//   sb:far { s: 'domain', e: 'go', at, y, full }       let out (held through the words, or a fifth of a second), from there
//   sb:far { s: 'domain', e: 'fall', w? }              let fall (broken: `w`, the way from its middle it was broken from)
//   sb:far { s: 'domain', e: 'fizzle' }                the sign let go of before it was made
//   sb:far { s: 'domain', e: 'clear' }                 gone at once (unmade, or put away)
// One page, one domain: if this page's own is under way when theirs comes, theirs is not seen here (this page's comes
// first; `missed` counts it). If whoever plays here makes the sign while theirs stands here, theirs is put away here and
// this page's begins (domain.js `hold`). Theirs is not met by this page's Shrine (clash.js): only on the page that judges.
import * as THREE from 'three';
import { RADIUS } from '../domain.js';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const r3 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 1000) / 1000;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const live = (p) => p === 'burst' || p === 'open';

export default {
  name: 'domain',
  spells: ['domain'],
  create(ctx) {
    const D = () => ctx.mods.domain ?? null;
    // ---- sending ----
    let was = 'idle';
    const at = new THREE.Vector3(), from = new THREE.Vector3();
    // ---- receiving ----
    let signs = 0, begun = 0, opened = 0, fell = 0, missed = 0, wasPhase = 'idle', full = null;
    return {
      /** (for the checks) its phase here (while it is theirs); how many signs, let out, opened, fallen, and not seen for this page's own; where its middle is; whether the eye here is in it. */
      get state() { const d = D(), on = Boolean(d?.farOn); return { phase: on ? d.phase : 'idle', farOn: on, signs, begun, opened, fell, missed, full, centre: on && d.phase !== 'sign' ? p3(d.centre) : null, inside: Boolean(d?.inside), radius: RADIUS }; },
      watch() {
        const d = D();
        if (!d) return;
        // (the friend's, played here, is not said back to them)
        if (d.farOn) { was = 'far'; return; }
        const now = d.phase, w = ctx.mods.walker;
        if (now === 'sign' && was !== 'sign') ctx.say('sign', w.feet, { y: r3(w.yaw) });
        if (live(now) && !live(was)) ctx.say('go', at.copy(d.centre).setY(d.centre.y - 1), { y: r3(Math.atan2(d.own.uH.value.x, d.own.uH.value.z)), full: d.full ? 1 : 0 });
        if (now === 'fall' && was === 'open') {
          // (broken: from where; let fall, from nowhere)
          const broke = d.own.uFlash.value > 0.3, u = d.own.uFrom.value;
          ctx.say('fall', null, broke ? { w: [r3(u.x), r3(u.y), r3(u.z)] } : {});
        }
        if (now === 'idle' && was === 'sign') ctx.say('fizzle');
        else if (now === 'idle' && live(was)) ctx.say('clear');
        was = now;
      },
      hear(m) {
        const d = D();
        if (!d) return;
        const y = Number(m.y) || 0;
        if (m.e === 'sign' && m.at) { if (d.far('sign', m.at, y)) signs++; else if (!d.farOn) missed++; }
        else if (m.e === 'go' && m.at) { full = Boolean(m.full); if (d.far('go', m.at, y, full)) begun++; else if (!d.farOn) missed++; }
        else if (m.e === 'fall') { const w = Array.isArray(m.w) ? from.set(Number(m.w[0]) || 0, Number(m.w[1]) || 0, Number(m.w[2]) || 0) : null; if (w) w.normalize().multiplyScalar(RADIUS).add(d.centre); d.far('fall', null, 0, true, w); }
        else if (m.e === 'fizzle') d.far('fizzle');
        else if (m.e === 'clear') d.far('clear');
      },
      update() {
        const d = D();
        if (!d) return;
        // (this page's own goes on by itself, in spells.js: here, only where they stand while the sign is made, and what it has come to)
        const p = d.farOn ? d.phase : 'idle';
        if (p === 'sign') { const f = ctx.friend()?.friendPos; if (f) d.farAt(f); }
        if (p === 'open' && wasPhase !== 'open') opened++;
        if (p === 'fall' && wasPhase !== 'fall') fell++;
        wasPhase = p;
      },
      join() { was = 'idle'; },
      clear() { const d = D(); if (d?.farOn) d.far('clear'); },
    };
  },
};
