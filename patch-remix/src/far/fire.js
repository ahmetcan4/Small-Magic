// Fire, as the friend throws it, in the meadow two share (sandbox-far.js): gathered at their staff while they hold it,
// thrown from it, and burst where theirs burst. Drawn as this page's own are (spells.js `far`), harming nothing here.
// This page's own bolts are watched, and each is said: thrown, struck out of its way, burst, or unmade.
//   sb:far { s: 'fire', e: 'hold' }                       the button held with Fire in hand: it gathers at their staff
//   sb:far { s: 'fire', e: 'drop' }                       let go of, with nothing thrown
//   sb:far { s: 'fire', e: 'throw', at, v, big, id }      thrown from `at` (their staff's head) at v, so big (0 to 1)
//   sb:far { s: 'fire', e: 'turn', at, v, id }            struck out of its way there (a boss turns it aside)
//   sb:far { s: 'fire', e: 'land', at, id }               burst there
//   sb:far { s: 'fire', e: 'gone', id }                   unmade, unburst (the world put back, time wound back)
import * as THREE from 'three';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const p3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
const V = (a) => new THREE.Vector3(a?.[0] ?? 0, a?.[1] ?? 0, a?.[2] ?? 0);
const clamp01 = (x) => Math.max(0, Math.min(1, Number(x) || 0));

export default {
  name: 'fire',
  spells: ['fire'],
  create(ctx) {
    const S = () => ctx.mods.spells ?? null;
    // ---- sending ----
    let holding = false, next = 1;
    const mine = new Map();
    // ---- receiving ----
    const theirs = new Map(), tip = new THREE.Vector3();
    let held = -1, thrown = 0, burst = 0, at = null, said = null;
    const tipOf = () => ctx.friend()?.friendTip?.(tip) ?? null;
    const noted = (b) => { if (b.burst && !b.noted) { b.noted = true; burst++; at = p3(b.p); } };
    return {
      /** (for the checks) whether theirs gathers at their staff; how many of theirs are in the air, thrown, and burst here; where the last burst here, and where it burst there. */
      get state() { return { held: held >= 0, flying: S()?.far.bolts.length ?? 0, thrown, burst, at, said }; },
      watch() {
        const sp = S();
        if (!sp) return;
        // (each thrown since last looked at, even one that burst as it left)
        let threw = false;
        for (const b of sp.far.thrown) {
          const id = next++;
          mine.set(b, { id, vx: b.v.x, vz: b.v.z });
          ctx.say('throw', b.p0 ?? b.p, { v: p3(b.v0 ?? b.v), big: r2(b.big), id });
          threw = true;
        }
        sp.far.thrown.length = 0;
        const now = sp.bolts;
        for (const [b, m] of mine) {
          if (now.includes(b)) {
            // (struck out of its way: its way across the ground is other than it was; only its fall changes by itself)
            if (Math.abs(b.v.x - m.vx) + Math.abs(b.v.z - m.vz) > 0.05) ctx.say('turn', b.p, { v: p3(b.v), id: m.id });
            m.vx = b.v.x; m.vz = b.v.z;
            continue;
          }
          mine.delete(b);
          if (b.burst) ctx.say('land', b.p, { id: m.id }); else ctx.say('gone', null, { id: m.id });
        }
        const h = sp.cast.key === 'fire' && sp.cast.holding;
        if (h !== holding) { if (h) ctx.say('hold'); else if (!threw) ctx.say('drop'); holding = h; }
      },
      hear(m) {
        const sp = S();
        if (!sp) return;
        if (m.e === 'hold') held = 0;
        else if (m.e === 'drop') held = -1;
        else if (m.e === 'throw' && m.at) {
          held = -1; thrown++;
          theirs.set(m.id, sp.far.bolt(m.at, V(m.v), clamp01(m.big), tipOf()));
          // (one whose end was never heard of is let go of)
          if (theirs.size > 48) theirs.delete(theirs.keys().next().value);
        } else if (m.e === 'turn' && m.at) { const b = theirs.get(m.id); if (b) sp.far.turn(b, m.at, V(m.v)); }
        else if (m.e === 'land' && m.at) { said = m.at.toArray().map(r2); const b = theirs.get(m.id); theirs.delete(m.id); if (b) { sp.far.land(b, m.at); noted(b); } }
        else if (m.e === 'gone') { const b = theirs.get(m.id); theirs.delete(m.id); if (b) sp.far.drop(b); }
      },
      update(dt, realDt) {
        const sp = S();
        if (!sp) return;
        // (gathered at their staff for as long as it is held, as it is in their hand: bigger, the longer)
        if (held >= 0) { held += realDt; const at = tipOf(); if (at) sp.far.charge('fire', at, clamp01((held - 0.25) / 1.1), dt, realDt); }
        if (sp.far.bolts.length) { sp.far.fly(dt, realDt); for (const b of theirs.values()) noted(b); }
      },
      join() { const sp = S(); if (sp) sp.far.thrown.length = 0; mine.clear(); holding = false; },
      clear() { held = -1; theirs.clear(); S()?.far.clear(); },
    };
  },
};
