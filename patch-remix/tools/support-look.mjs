// The ask for support (src/support.js), looked at and tried: the title's Support line, the card and its way back, the line
// under a boss win (and none under a duel), that it comes once a day, never under a defeat, and that the QR code is read as the address.
//   node tools/with-chrome-lock.mjs node tools/support-look.mjs [outdir]        (npm run build first)
// Serves dist/ itself, in a window that opens no tabs, as Patch's does (an iframe). Reads the code with jsQR and pngjs
// if QR names a folder that has them in its node_modules; else that one check is left out.
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), root = join(here, 'dist'), out = resolve(process.argv[2] ?? join(here, 'shots/work/support')); mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/frame') return void res.writeHead(200, { 'Content-Type': 'text/html' }).end(`<body style="margin:0"><iframe name="game" sandbox="allow-scripts allow-same-origin allow-pointer-lock" allow="clipboard-write" style="border:0;width:100vw;height:100vh;display:block" src="/${u.search}"></iframe>`);
  let file = normalize(join(root, decodeURIComponent(u.pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
let bad = 0, part = ''; const errors = [];
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
// (focus-without-user-activation: ?then=practise begins by itself, and main.js's takeFocus has not been let in by a click yet)
const open = async (q, size = { width: 1280, height: 720 }) => {
  part = q || 'title';
  const c = await b.newContext({ viewport: size, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(); p.setDefaultTimeout(180000);
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU|focus-without-user-activation/i.test(m.text())) errors.push(`${part}: ${m.text().slice(0, 200)}`); });
  await p.goto(`${base}/frame?nomusic&nopad${q}`);
  const f = p.frame({ name: 'game' }); return { p, f, shot: (n) => p.screenshot({ path: join(out, `${n}.png`) }) };
};
const at = (f) => f.evaluate(() => document.getElementById('lobby').dataset.page);
const inView = (f, q) => f.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(), foot = document.querySelector('#lobby .foot').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), foot: Math.round(foot.top), in: r.height > 0 && r.top >= 0 && r.bottom <= foot.top + 1 && r.right <= innerWidth }; }, q);
try {
  { // the title, and the card
    const { p, f, shot } = await open('');
    await f.waitForFunction(() => !document.getElementById('lobby').hidden && document.querySelector('#lobby button[data-do="support"]')); await p.waitForTimeout(2500);
    ok(!(await f.$('#lobby .links a.sup')), 'no Support in the corner: it is the menu\'s last line');
    ok(await f.evaluate(() => { const b = [...document.querySelectorAll('#lobby .list button')]; return b.at(-1)?.dataset.do === 'support'; }), 'Support is the last choice on the title');
    await f.hover('#lobby button[data-do="support"]'); await p.waitForTimeout(400); await shot('1-title');
    for (const [w, h] of [[1920, 1080], [850, 450]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const v = await inView(f, '#lobby p.say'); ok(v?.in, `the menu and its line fit at ${w}x${h}`, JSON.stringify(v)); await shot(`1-title-${w}`); }
    await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(300);
    await f.click('#lobby button[data-do="support"]'); await p.waitForTimeout(900);
    ok(await at(f) === 'support', 'the title\'s Support opens the card'); await shot('2-card');
    for (const [w, h] of [[1920, 1080], [1280, 720], [960, 540], [850, 450]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300); const t = await f.evaluate(() => { const t = document.querySelector('#lobby .text'); return t.scrollHeight - t.clientHeight; }); ok(t <= 2, `the card is whole at ${w}x${h}`, `(over by ${t}px)`); if (w !== 1280) await shot(`2-card-${w}`); }
    await p.setViewportSize({ width: 1280, height: 720 }); await p.waitForTimeout(300);
    if (process.env.QR) { const need = createRequire(join(resolve(process.env.QR), 'x.js')), { PNG } = need('pngjs'), jsQR = need('jsqr'), png = PNG.sync.read(await p.screenshot()); ok((jsQR.default ?? jsQR)(new Uint8ClampedArray(png.data), png.width, png.height)?.data === 'https://oddava.gumroad.com/l/tip', 'the code on the screen is read as the address'); }
    await f.click('#lobby button[data-do="support-link"]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => navigator.clipboard.readText()) === 'https://oddava.gumroad.com/l/tip', 'Copy link copies it'); ok(/Link copied/.test(await f.innerText('#lobby .list')), 'and says so'); await shot('3-copied');
    await p.evaluate(() => navigator.clipboard.writeText('')); await f.evaluate(() => document.querySelector('#lobby .sup-copy').click()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => navigator.clipboard.readText()) === 'https://oddava.gumroad.com/l/tip', 'a click on the address copies it too');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(await at(f) === 'main', 'Esc is the title again');
    await p.context().close();
  }
  const win = { v: 1, boss: 'king', name: 'Orvane', level: 'normal', won: true, time: 150.6, hits: 15, damage: 200, most: null, perfect: 2, slips: 4, counters: 1, breaks: 1, verdictBroken: 0, thermal: 0, deflects: 0, cuts: 0, jams: 0, answers: 4, falls: 0, grade: 'B', score: 661, tip: '' };
  { // a boss beaten
    const { p, f, shot } = await open('&boss=orvane');
    await f.waitForFunction(() => window.lab?.ready && window.lab.bossUi); await p.mouse.click(640, 360); await p.waitForTimeout(1500);
    const id = await f.evaluate(() => window.lab.bossFight?.id ?? null);
    const end = async (r) => { await f.evaluate((r) => window.lab.bossUi.ended(r), { ...win, boss: id ?? win.boss, ...r }); await p.waitForTimeout(1300); };
    await end({ won: false, grade: null }); ok(!(await f.$('#bosses .ask')), 'nothing is asked under a defeat');
    await end({}); ok(Boolean(await f.$('#bosses .ask')), 'a win asks'); await shot('4-boss-win');
    for (const [w, h] of [[1920, 1080], [850, 450]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const v = await inView(f, '#bosses .ask'), over = await f.evaluate(() => { const s = document.querySelector('#bosses .bs-scroll'); return s.scrollHeight - s.clientHeight; }); ok(v?.in && over <= 2, `it fits at ${w}x${h}`, JSON.stringify({ ...v, over })); await shot(`4-boss-win-${w}`); }
    await p.setViewportSize({ width: 1280, height: 720 });
    ok(await f.evaluate(() => document.querySelector('#bosses button.at')?.dataset.do) === 'retry', 'Retry is still the choice in hand');
    await p.keyboard.press('ArrowDown'); await p.waitForTimeout(500); await shot('4-boss-win-chosen'); await p.keyboard.press('Enter'); await p.waitForTimeout(900); ok(await at(f) === 'support', 'Down and Enter open the card'); await shot('5-card-from-win');
    await p.keyboard.press('KeyP'); await p.waitForTimeout(300); ok(await at(f) === 'support', 'P does not put it away');
    await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(await at(f) === 'result', 'Back is the result');
    await end({}); ok(!(await f.$('#bosses .ask')), 'a second win the same day does not ask');
    await p.context().close();
  }
  { // a duel won: never asked there
    const { p, f } = await open('&duel&then=practise');
    await f.waitForFunction(() => window.lab?.ready && window.lab.duel?.game?.phase === 'fight' && window.lab.duel.onMatchEnd);
    await f.evaluate(() => { localStorage.removeItem('small-magic.asked'); window.lab.duel.onMatchEnd({ won: true, online: false, rival: 'Rival', score: { you: 3, foe: 1 }, rounds: ['you', 'foe', 'you', 'you'], kits: { you: 'Crimson Blade', foe: 'Classic Mage' }, dealt: 310, taken: 190, biggest: 29, time: 93, combos: 2, parries: 1, slips: 0 }); });
    await p.waitForTimeout(1300); ok(await at(f) === 'duel-result' && !(await f.$('#duelres .ask')), 'a won duel does not ask');
    await p.context().close();
  }
  ok(!errors.length, 'no errors', errors.join(' | '));
} finally { await b.close(); server.close(); }
console.log(bad ? `${bad} FAILED` : 'all pass'); process.exit(bad ? 1 : 0);
