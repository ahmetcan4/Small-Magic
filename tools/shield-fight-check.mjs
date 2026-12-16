// The shield (src/shield.js) against Orvane himself, in his fight and called up in the meadow: the same stretch of him
// fought by one who stands there, and by one who holds the right button each time it is ready. How much reaches each is
// written down; and his own blows (not a check's) are seen to be blocked.
//   node tools/with-chrome-lock.mjs node tools/shield-fight-check.mjs [outdir]   (npm run build first)
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openLab } from './king-harness.mjs';

const out = resolve(process.argv[2] ?? 'shots/work/shield'); mkdirSync(out, { recursive: true });
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
for (const query of ['boss=orvane&q=low', 'king&q=low']) {
  const { page, errors, close } = await openLab({ query });
  try {
    const fight = (how) => page.evaluate((how) => {
      const L = window.lab, H = window.H, P = L.summoner, S = L.shield, o = { taken: 0, hits: 0, blocked: 0, perfect: 0, through: {} };
      let right = false;
      L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: right, guard: right, other: false, jump: false, look: { x: H.look ?? 0, y: 0 }, zoom: 0, device: 'keyboard' }));
      S.clear(); P.clear(); H.place(8); L.step(1 / 60, 60);
      const b0 = { ...S.tally }, t0 = P.takes;
      P.takes = (h) => { const was = P.life, r = t0(h), lost = was - P.life; if (lost > 0) { o.taken += lost; o.hits++; const k = `${h.move ?? h.phenomenon}${h.peril ? '!' : ''}`; o.through[k] = (o.through[k] ?? 0) + Math.round(lost); } if (r === 'blocked') o.blocked++; if (P.life < 45 && P.life > 0) P.mend(100); return r; };
      for (let i = 0; i < 60 * 45; i++) { right = how === 'shield' && (S.up || S.wait <= 0) && (i % 2 === 0 || S.up); L.step(1 / 60); L.bossFight?.rail?.clear?.(); if (!window.shown && how === 'shield' && S.up && S.k < 1 && i > 120) { window.shown = true; break; } }
      P.takes = t0; o.taken = Math.round(o.taken); for (const k in b0) o[`s_${k}`] = +(S.tally[k] - b0[k]).toFixed(1);
      return o;
    }, how);
    const bare = await fight('stand');
    await fight('shield'); await page.screenshot({ path: join(out, `fight-${query.split('&')[0].replace('=', '-')}.png`) });
    const with_ = await fight('shield');
    console.log('     stood there:', JSON.stringify(bare)); console.log('     shielded:   ', JSON.stringify(with_));
    ok(bare.hits > 3, `${query}: he strikes one who stands there`);
    ok(with_.s_blocked + with_.s_perfect > 2 && with_.taken < bare.taken, `${query}: his own blows are blocked, and less reaches them`, `${with_.taken} against ${bare.taken}`);
    ok(errors.length === 0, `${query}: no errors in the page`, errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
