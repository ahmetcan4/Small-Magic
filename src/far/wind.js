// Wind, as the friend throws it, in the meadow two share (sandbox-far.js): gathered at their staff while they hold it,
// and the gust itself, from where theirs began and the way it went, as wide and as long: the grass laid flat, the
// leaves stripped, fire driven on. Drawn as this page's own are (spells.js `far`), harming nothing here.
//   sb:far { s: 'wind', e: 'hold' }                            the button held with Wind in hand: it gathers at their staff
//   sb:far { s: 'wind', e: 'drop' }                            let go of, with nothing thrown
//   sb:far { s: 'wind', e: 'gust', at, d: [dx, dz], wide, life }  thrown: from `at` over the ground, the way d
import * as THREE from 'three';

const r2 = (n) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
const clamp = (x, a, b) => Math.max(a, Math.min(b, Number(x) || 0));

export default {
  name: 'wind',
  spells: ['wind'],
  create(ctx) {
    const S = () => ctx.mods.spells ?? null;
    // ---- sending ----
    let holding = false;
    const seen = new WeakSet(), from = new THREE.Vector3();
    // ---- receiving ----
    const tip = new THREE.Vector3();
    let held = -1, blown = 0, last = null;
    const tipOf = () => ctx.friend()?.friendTip?.(tip) ?? null;
    return {
      /** (for the checks) whether theirs gathers at their staff; how many of theirs blow here, have been thrown; and where the last is. */
      get state() { const g = S()?.far.gusts.at(-1); return { held: held >= 0, blowing: S()?.far.gusts.length ?? 0, blown, from: last, at: g ? [r2(g.x), r2(g.z)] : null }; },
      watch() {
        const sp = S();
        if (!sp) return;
        let threw = false;
        for (const g of sp.gusts) {
          if (seen.has(g)) continue;
          seen.add(g); threw = true;
          // (from where it began: it has gone on a frame since)
          from.set(g.x - g.dx * g.speed * g.t, 0, g.z - g.dz * g.speed * g.t);
          from.y = ctx.scene.world.ground(from.x, from.z);
          ctx.say('gust', from, { d: [Math.round(g.dx * 1e4) / 1e4, Math.round(g.dz * 1e4) / 1e4], wide: r2(g.wide), life: r2(g.life) });
        }
        const h = sp.cast.key === 'wind' && sp.cast.holding;
        if (h !== holding) { if (h) ctx.say('hold'); else if (!threw) ctx.say('drop'); holding = h; }
      },
      hear(m) {
        const sp = S();
        if (!sp) return;
        if (m.e === 'hold') held = 0;
        else if (m.e === 'drop') held = -1;
        else if (m.e === 'gust' && m.at && Array.isArray(m.d)) {
          held = -1; blown++;
          const dx = Number(m.d[0]) || 0, dz = Number(m.d[1]) || 0, l = Math.hypot(dx, dz) || 1;
          sp.far.gust(m.at.x, m.at.z, dx / l, dz / l, clamp(m.wide, 3, 10), clamp(m.life, 0.5, 2.2), tipOf());
          last = [r2(m.at.x), r2(m.at.z)];
        }
      },
      update(dt, realDt) {
        const sp = S();
        if (!sp) return;
        if (held >= 0) { held += realDt; const at = tipOf(); if (at) sp.far.charge('wind', at, clamp((held - 0.25) / 1.1, 0, 1), dt, realDt); }
        if (sp.far.gusts.length) sp.far.blow(dt, realDt);
      },
      join() { holding = false; },
      clear() { held = -1; S()?.far.clear(); },
    };
  },
};
