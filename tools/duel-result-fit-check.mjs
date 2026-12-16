// The duel's result page fits, and shows no scrollbar, at the sizes it is played at (a browser window under Patch's
// bar, a laptop, a phone on its side): Victory, the score, the numbers, the three choices and the note all seen, and
// its middle part never shows a bar (a pixel's rounding in vh once put one up there).
//   node tools/duel-result-fit-check.mjs [--dist dist] [--shots dir]
// Serves dist/ itself on a free port (npm run build first), headless and muted (CHROME names the browser).
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const root = resolve(here, flag('dist', 'dist')), shots = flag('shots', null);
if (shots) mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
let bad = 0;
const check = (ok, what, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? `: ${detail}` : ''}`); if (!ok) bad++; };
const summary = { won: true, online: true, rival: 'Guest 4639', score: { you: 3, foe: 0 }, rounds: ['you', 'you', 'you'], kits: { you: 'Crimson Blade', foe: 'Classic Mage' }, dealt: 310, taken: 90, biggest: 29, time: 93, combos: 2, parries: 1, slips: 0 };
try {
  for (const [w, h, dpr] of [[1000, 551, 2], [1366, 657, 1], [1920, 969, 1], [1280, 720, 1], [844, 390, 3]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const said = [];
    p.on('pageerror', (e) => said.push(e.message.slice(0, 200)));
    await p.goto(`http://127.0.0.1:${server.address().port}/?duel&then=practise&nomusic`);
    await p.waitForFunction(() => window.lab?.ready && window.lab.duel?.game?.phase === 'fight' && window.lab.duel.onMatchEnd, null, { timeout: 180000 });
    await p.evaluate((s) => window.lab.duel.onMatchEnd(s), summary);
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => {
      const sc = document.querySelector('#duelres .dr-scroll'), el = document.getElementById('duelres');
      const seen = (q) => { const e = document.querySelector(q); if (!e) return false; const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight + 1; };
      return { bar: sc ? sc.offsetWidth - sc.clientWidth : -1, over: sc ? sc.scrollHeight - sc.clientHeight : -1, shown: el && !el.hidden, verdict: seen('#duelres .dr-verdict'), nums: seen('#duelres .dr-nums'), foot: seen('#duelres .dr-foot'), note: seen('#duelres .dr-note') };
    });
    check(r.shown && r.bar === 0, `${w}x${h}: no scrollbar on the result`, JSON.stringify(r));
    check(r.verdict && r.nums && r.foot && r.note, `${w}x${h}: all of it on the screen`, JSON.stringify(r));
    // (made to overflow, as a pixel's rounding did on a player's screen: still no bar, and it still scrolls)
    const f = await p.evaluate(() => { const sc = document.querySelector('#duelres .dr-scroll'); sc.style.maxHeight = '120px'; const o = { bar: sc.offsetWidth - sc.clientWidth, over: sc.scrollHeight - sc.clientHeight }; sc.scrollTop = 40; o.scrolled = sc.scrollTop; sc.style.maxHeight = ''; sc.scrollTop = 0; return o; });
    check(f.over > 0 && f.bar === 0 && f.scrolled > 0, `${w}x${h}: made to overflow, no bar shows and it still scrolls`, JSON.stringify(f));
    check(said.length === 0, `${w}x${h}: no page errors`, said.join(' | '));
    if (shots) await p.screenshot({ path: join(shots, `duel-result-${w}x${h}.png`) });
    await p.close();
  }
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
