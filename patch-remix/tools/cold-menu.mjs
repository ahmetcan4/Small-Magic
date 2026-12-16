// A first visit, as Patch's players get it: a NEW browser each run (a fresh temp profile, so the shader cache is
// empty), the plain page (the main menu first), at 1280×720. Prints, per run and as medians:
//   menu      seconds from navigation to a clickable main menu (#lobby shown, and the page answering a timer)
//   ready     seconds to window.__block.ready (the boot's end; the menu may come before it)
//   timings   window.__block.timings (the boot's own laps)
//   grade     the quality auto chose, once the menu has idled `--idle` seconds (localStorage small-magic.grade)
//   programs  renderer.info.programs.length then
//   audio     MB of PCM decoded by then (every decodeAudioData counted: Float32 × channels × frames), and at the menu
//   long      frames over 50 ms after the menu was shown, while it idled
//
//   node tools/cold-menu.mjs [dist folder, default dist] [--runs 3] [--idle 12] [--query ""] [--shot path.png]
//
// Take the machine-wide Chrome lock first (sprint1 BRIEF rule 4). Uses tools/no-pointer-lock.mjs.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const root = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(here, 'dist'));
const runs = Number(flag('runs', 3)), idle = Number(flag('idle', 12)), query = flag('query', ''), shot = flag('shot', null);
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const median = (xs) => { const s = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const out = [];
try {
  for (let run = 1; run <= runs; run++) {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required'] });
    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
      await page.addInitScript(() => {
        const m = (window.__measure = { menuAt: 0, decoded: 0, decodes: 0, long: [], last: 0 });
        const was = AudioContext.prototype.decodeAudioData;
        const count = (b) => { m.decoded += b.length * b.numberOfChannels * 4; m.decodes++; return b; };
        // (counts what is decoded, whichever context: the game's own, the music's)
        for (const C of [window.AudioContext, window.OfflineAudioContext, window.BaseAudioContext]) {
          if (!C?.prototype || !Object.hasOwn(C.prototype, 'decodeAudioData')) continue;
          const own = C.prototype.decodeAudioData;
          C.prototype.decodeAudioData = function (data, ok, bad) { return own.call(this, data, ok && ((b) => ok(count(b))), bad).then((b) => (ok ? b : count(b))); };
        }
        void was;
        // (the menu is clickable once it is shown and the page answers: this timer runs only when the page is free)
        const look = setInterval(() => {
          const lobby = document.getElementById('lobby');
          if (lobby && !lobby.hidden && !lobby.classList.contains('gone') && lobby.querySelector('button')) { m.menuAt = performance.now(); m.decodedAtMenu = m.decoded; clearInterval(look); }
        }, 25);
        const frame = (now) => { if (m.menuAt && m.last && now - m.last > 50) m.long.push([Math.round(now - m.menuAt), Math.round(now - m.last)]); m.last = now; requestAnimationFrame(frame); };
        requestAnimationFrame(frame);
      });
      await page.goto(`http://127.0.0.1:${server.address().port}/?nopad${query ? `&${query}` : ''}`);
      await page.waitForFunction(() => window.__measure.menuAt > 0, null, { timeout: 180000, polling: 100 });
      const menu = await page.evaluate(() => window.__measure.menuAt);
      await page.waitForFunction(() => window.__block?.ready, null, { timeout: 180000, polling: 100 });
      const ready = await page.evaluate(() => performance.now());
      const atMenu = await page.evaluate(() => ({ grade: localStorage.getItem('small-magic.grade'), decoded: window.__measure.decodedAtMenu }));
      await page.waitForTimeout(idle * 1000);
      const r = await page.evaluate(() => ({
        timings: window.__block.timings,
        grade: localStorage.getItem('small-magic.grade'),
        programs: window.lab?.renderer?.info?.programs?.length ?? null,
        decoded: window.__measure.decoded, decodes: window.__measure.decodes,
        long: window.__measure.long.slice(0, 20),
      }));
      if (shot && run === 1) await page.screenshot({ path: shot });
      const row = { run, menu: +(menu / 1000).toFixed(1), ready: +(ready / 1000).toFixed(1), gradeAtMenu: atMenu.grade, grade: r.grade, programs: r.programs, audioAtMenuMB: +((atMenu.decoded ?? 0) / 1048576).toFixed(1), audioMB: +(r.decoded / 1048576).toFixed(1), decodes: r.decodes, long: r.long, timings: r.timings, errors: errors.slice(0, 5) };
      out.push(row);
      console.log(JSON.stringify(row));
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
console.log(JSON.stringify({ root, runs, median: { menu: median(out.map((r) => r.menu)), ready: median(out.map((r) => r.ready)), audioAtMenuMB: median(out.map((r) => r.audioAtMenuMB)), audioMB: median(out.map((r) => r.audioMB)), programs: median(out.map((r) => r.programs)) }, grades: out.map((r) => r.grade) }));
