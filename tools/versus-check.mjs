// Choosing spells before a match, with two players in Patch's own rooms: they find each other, the loadout comes up on both
// with the same seconds left, what each chooses is what the other is told, and the round begins on both at the same moment
// with the page gone. Then both ready, which begins it sooner; a friend's room, by its link; a rival who leaves while it is
// up; and one found while the wait is spent practising.
// npm run build, then `pch dev oddava/small-magic dist --port 5674 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/versus-check.mjs [http://localhost:5674/] [outdir]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5674/', out = resolve(process.argv[3] ?? 'shots/work/versus'); mkdirSync(out, { recursive: true });
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
const errors = [], browsers = [];
const open = async (n, size = { width: 1280, height: 720 }) => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const p = await (await b.newContext({ viewport: size })).newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 200)}`); });
  await p.goto(`${base}?duel&nopad&nomusic&q=low&test=${n}`);
  await p.waitForFunction(() => window.lab?.ready && document.querySelector('#lobby button[data-do="duel"]'));
  return p;
};
const up = (p) => p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'versus' && !document.getElementById('duelkit')?.hidden, null, { timeout: 150000 }).then(() => true, () => false);
const tell = (p) => p.evaluate(() => { const L = window.lab, D = L.duel, k = document.getElementById('duelkit'); return { page: k && !k.hidden ? k.querySelector('h2').textContent : null, left: k && !k.hidden ? k.querySelector('.dk-left')?.textContent : null, phase: D.game.phase, net: L.net.state.phase, you: D.you.kit, foe: D.foe.kit, due: D.net ? Math.round(D.net.fightAt - D.net.now()) : null, menued: document.body.classList.contains('menued') }; });
// (when the round began, by this PC's clock; and whether the page was still up)
const begins = (p) => p.evaluate(() => new Promise((yes) => { const f = () => { if (window.lab.duel.game.phase === 'fight') yes({ at: Date.now(), up: !document.getElementById('duelkit').hidden }); else requestAnimationFrame(f); }; f(); }));
try {
  let [a, b] = [await open(1), await open(2)];
  await choose(a, 'quick'); await a.waitForFunction(() => window.lab.net.state.phase === 'waiting'); await choose(b, 'quick');
  ok((await Promise.all([up(a), up(b)])).every(Boolean), 'they find each other: the loadout comes up on both');
  const [ta, tb] = await Promise.all([tell(a), tell(b)]);
  console.log('     ', JSON.stringify([ta, tb]));
  ok(/^Against /.test(ta.page) && Number(ta.left) >= 8 && Math.abs(ta.left - tb.left) <= 1 && ta.phase === 'ready', 'with who it is against, and the same seconds left', `${ta.page}, ${ta.left} | ${tb.page}, ${tb.left}`);
  const on = Promise.all([begins(a), begins(b)]);
  await a.screenshot({ path: join(out, 'versus.png') });
  await a.click('#duelkit button[data-preset="storm"]'); await b.click('#duelkit button[data-preset="crimson"]');
  await b.keyboard.press('KeyP');
  await b.waitForTimeout(1000);
  const [ua, ub] = await Promise.all([tell(a), tell(b)]);
  ok(ub.page !== null, 'P does not put it away');
  ok(ua.you.heavy === 'spear' && ub.foe.heavy === 'spear' && ub.you.heavy === 'cleave' && ua.foe.heavy === 'cleave', 'what each chooses, they have, and the other is told', JSON.stringify([ua.you, ub.foe, ub.you, ua.foe]));
  const [ga, gb] = await on;
  ok(!ga.up && !gb.up && Math.abs(ga.at - gb.at) < 400, 'the round begins on both together, the page gone', `${Math.abs(ga.at - gb.at)} ms apart`);
  const [va, vb] = await Promise.all([tell(a), tell(b)]);
  ok(!va.menued && !vb.menued && va.you.heavy === 'spear' && vb.foe.heavy === 'spear' && vb.you.heavy === 'cleave' && va.foe.heavy === 'cleave', 'and it is fought with what was chosen, as both pages have it', JSON.stringify([va.foe, vb.foe]));
  await a.screenshot({ path: join(out, 'fight.png') });
  await Promise.all([a, b].map((p) => p.context().browser().close()));

  // --- both ready: it begins without the rest of the time
  const note = (p) => p.evaluate(() => document.querySelector('#duelkit .dk-note').textContent);
  const ready = (p) => p.click('#duelkit button[data-act="ready"]');
  [a, b] = [await open(1, { width: 1920, height: 1080 }), await open(2, { width: 900, height: 600 })];
  await choose(a, 'quick'); await a.waitForFunction(() => window.lab.net.state.phase === 'waiting'); await choose(b, 'quick');
  await Promise.all([up(a), up(b)]);
  await a.keyboard.press('Escape'); await ready(b); await b.waitForTimeout(700);
  const [na, nb, ra] = [await note(a), await note(b), await tell(a)];
  ok(ra.page !== null && na === 'Test 2 is ready.' && nb === 'Waiting for Test 1.', 'one ready: each is told, and it waits for the other; Esc does not put it away', JSON.stringify([na, nb, ra.due]));
  await a.screenshot({ path: join(out, 'ready-1080.png') }); await b.screenshot({ path: join(out, 'ready-900.png') });
  const due = (await tell(a)).due, t0 = Date.now(), both = Promise.all([begins(a), begins(b)]);
  await ready(a);
  const [ya, yb] = await both;
  ok(!ya.up && !yb.up && Math.abs(ya.at - yb.at) < 400 && ya.at - t0 < 4000 && ya.at - t0 < due - 1000, 'both ready: it begins at once, on both together', `${ya.at - t0} ms, where ${due} were left; ${Math.abs(ya.at - yb.at)} ms apart`);
  await b.context().browser().close();
  await a.waitForFunction(() => document.body.classList.contains('titled') && window.lab.net.state.phase === 'idle');

  // --- a friend's room, by its link; and the friend leaves while the page is up
  await choose(a, 'friend'); await a.waitForFunction(() => window.lab.net.state.phase === 'waiting');
  const code = await a.evaluate(() => window.lab.net.state.code);
  { const x = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(x); b = await (await x.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); b.setDefaultTimeout(120000); await b.goto(`${base}?nopad&nomusic&q=low&test=2&room=${code}`); }
  ok((await Promise.all([up(a), b.waitForFunction(() => document.getElementById('lobby')?.dataset.page === 'versus', null, { timeout: 120000 }).then(() => true, () => false)])).every(Boolean), `a friend who comes by the link (${code}): it comes up on both`);
  await b.context().browser().close();
  const back = await a.waitForFunction(() => document.body.classList.contains('titled') && window.lab.net.state.phase === 'idle', null, { timeout: 30000 }).then(() => true, () => false);
  await a.waitForTimeout(12000);
  const la = await a.evaluate(() => ({ page: document.getElementById('lobby').dataset.page, kit: document.getElementById('duelkit').hidden, why: document.getElementById('lobby').innerText.match(/Your rival left|connection was lost/i)?.[0] ?? null }));
  ok(back && la.page === 'main' && la.kit && la.why, 'a rival who leaves while it is up: back at the title, which says so, and stays there', JSON.stringify(la));

  // --- one found while the wait is spent practising, with the loadout already up
  await choose(a, 'quick'); await a.waitForSelector('#lobby button[data-do="warmup"]'); await choose(a, 'warmup');
  await a.waitForFunction(() => window.lab.duel.game.phase === 'fight');
  await a.keyboard.press('KeyP'); await a.waitForSelector('#lobby button[data-do="loadout"]'); await choose(a, 'loadout');
  b = await open(2); await choose(b, 'quick');
  ok((await Promise.all([up(a), up(b)])).every(Boolean), 'one found while practising: it comes up there too');
  const wa = await tell(a);
  ok(/^Against /.test(wa.page) && wa.left !== undefined, 'over the menu that was up, with the seconds left', JSON.stringify([wa.page, wa.left]));
  const [xa, xb] = await Promise.all([begins(a), begins(b)]);
  ok(!xa.up && !xb.up, 'and the round begins on both');
  ok(errors.length === 0, 'no errors', errors.slice(0, 3).join(' | '));
} finally { for (const b of browsers) await b.close().catch(() => {}); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
