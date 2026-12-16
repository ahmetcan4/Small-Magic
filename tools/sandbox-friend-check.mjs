// Two players in one sandbox, against Patch's own rooms: one hosts, the other comes by the link; each sees the other; 1v1
// turned on by one is on for both; a fire bolt hurts only then; and the one left behind when the other goes plays on.
// npm run build, then `pch dev oddava/small-magic dist --port 5674 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/sandbox-friend-check.mjs [http://localhost:5674/] [outdir]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5674/', out = resolve(process.argv[3] ?? 'shots/work/friend'); mkdirSync(out, { recursive: true });
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
const errors = [], browsers = [];
const open = async (n, more = '') => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 200)}`); });
  await p.goto(`${base}?nopad&nomusic&q=low&test=${n}${more}`); await p.waitForFunction(() => window.lab?.ready);
  return p;
};
const said = (p) => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const menu = async (p) => { if (await p.evaluate(() => document.getElementById('lobby').hidden)) { await p.keyboard.press('KeyP'); } await p.waitForSelector('#lobby button[data-do="sb-pvp"]'); };
const shut = async (p) => { if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP'); await p.waitForFunction(() => document.getElementById('lobby').hidden); };
const pvpRow = (p) => p.evaluate(() => document.querySelector('#lobby button[data-do="sb-pvp"]')?.innerText.replace(/\s+/g, ' '));
try {
  const a = await open(1);
  await choose(a, 'sbfriend'); await a.waitForTimeout(300); await choose(a, 'sb-host');
  const code = await (await a.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue();
  const b = await open(2, `&room=${code}`);
  const here = await b.waitForFunction(() => !document.body.classList.contains('covered') && !window.lab.duel, null, { timeout: 60000 }).then(() => true, () => false);
  ok(here, `the friend comes in by the link (${code})`);
  await a.waitForTimeout(4000);
  await a.screenshot({ path: join(out, 'host-1.png') }); await b.screenshot({ path: join(out, 'friend-1.png') });
  for (const p of [a, b]) { const on = await p.evaluate(() => document.getElementById('lobby').hidden); if (!on) { const go = await p.evaluate(() => { const l = [...document.querySelectorAll('#lobby button')].map((x) => x.dataset.do); return l; }); console.log('     menu up:', go.join(' ')); } }
  await menu(a); await choose(a, 'sb-tp'); await a.waitForTimeout(1500);
  const foe = (p) => p.evaluate(() => { const L = window.lab, E = L.entities, l = [...(E?.list ?? E?.all ?? [])]; return l.map((e) => ({ name: e.name, f: e.faction, alive: e.alive, d: +Math.hypot(e.pos.x - L.player.feet.x, e.pos.z - L.player.feet.z).toFixed(1) })); });
  console.log('     near the host:', JSON.stringify(await foe(a)));
  await a.screenshot({ path: join(out, 'host-2.png') });
  await menu(a); const was = await pvpRow(a); await choose(a, 'sb-pvp'); await a.waitForTimeout(1200); await menu(b);
  ok(/off/.test(was) && /on/.test(await pvpRow(a)) && /on/.test(await pvpRow(b)), '1v1 turned on by one is on for both', [was, await pvpRow(a), await pvpRow(b)].join(' | '));
  await shut(a); await shut(b);
  // (the host turned to them, and fire thrown until it tells)
  const life = (p) => p.evaluate(() => window.lab.summoner?.life ?? window.lab.summoner?.hp ?? null);
  const before = await life(b); let after = before;
  for (let i = 0; i < 12; i++) {
    await a.evaluate(() => { const L = window.lab, e = [...(L.entities?.list ?? L.entities?.all ?? [])].find((x) => x.faction === 'rival' || x.name === 'Friend'); if (e) { L.player.yaw = Math.atan2(e.pos.x - L.player.feet.x, e.pos.z - L.player.feet.z); L.player.pitch = 0; } L.spells.select(L.keyIndex('fire')); L.spells.press(); });
    await a.waitForTimeout(300); await a.evaluate(() => window.lab.spells.release()); await a.waitForTimeout(500); after = Math.min(after, await life(b)); // (knocked out, they stand up again with all of it)
  }
  await a.screenshot({ path: join(out, 'host-3.png') }); await b.screenshot({ path: join(out, 'friend-3.png') });
  const clear = await a.evaluate(() => { const c = document.getElementById('duel-chat').getBoundingClientRect(), p = document.getElementById('prompt').getBoundingClientRect(); return { chat: Math.round(c.bottom), prompt: Math.round(p.top) }; });
  ok(clear.chat <= clear.prompt, 'the chat stands above their life and the prompt', JSON.stringify(clear));
  ok(before !== null && after < before, 'fire hurts them in 1v1', `${before} to ${after}`);
  await b.close(); await a.waitForTimeout(4000);
  const n0 = await a.evaluate(() => window.lab.air.uniforms.uNow.value); await a.waitForTimeout(1000);
  ok(await a.evaluate((n) => window.lab.air.uniforms.uNow.value > n, n0), 'the friend gone, the host plays on', (await said(a)).slice(0, 160));
  await a.screenshot({ path: join(out, 'host-4.png') });
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '));
} catch (e) { ok(false, 'the check ran to its end', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close(); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
