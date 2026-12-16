// A first visit's first minute of play, cold: a NEW browser (empty shader cache) for each part, and every frame over
// 50 ms logged with what was being done.
//   sandbox   the nine spells carried as made (fire, frost, explosion, singularity, tornado, time, cleave, Void Lance,
//             Nova Within), each cast once, in real time, from the plain sandbox link (?sandbox)
//   orvane    ?boss=orvane, a click to begin, and his arrival watched for 20 s
//   mahoraga  ?boss=mahoraga, the same
//
//   node tools/first-play.mjs [dist folder] [--parts sandbox,orvane,mahoraga] [--shots folder] [--tag name]
//
// --shots: stills of the sandbox after its first cast, and of each boss as he stands, named <tag>-<part>.png.
// Take the machine-wide Chrome lock first (sprint1 BRIEF rule 4). Uses tools/no-pointer-lock.mjs.
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const root = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(here, 'dist'));
const parts = flag('parts', 'sandbox,orvane,mahoraga').split(',');
const shots = flag('shots', null), tag = flag('tag', 'run');
if (shots) mkdirSync(shots, { recursive: true });
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = (q) => `http://127.0.0.1:${server.address().port}/?nopad&${q}`;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

// how each is cast: [spell, ms held, ms after]. Time is tapped, and tapped again to let it go; the Cleave is drawn.
const CASTS = [['fire', 700, 2500], ['frost', 1500, 2000], ['explosion', 3600, 5000], ['singularity', 2500, 4000], ['tornado', 3000, 4000], ['time', 0, 0], ['cleave', 0, 3000], ['purple', 3000, 4500], ['atomic', 3500, 5000]];

async function part(name) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    await page.addInitScript(() => {
      const f = (window.__f = { doing: '', long: [], n: 0, worst: 0, last: 0 });
      const frame = (now) => { if (f.doing) { const d = now - f.last; if (f.last) { f.n++; f.worst = Math.max(f.worst, d); if (d > 50) f.long.push([f.doing, Math.round(d)]); } } f.last = now; requestAnimationFrame(frame); };
      requestAnimationFrame(frame);
    });
    const doing = (what) => page.evaluate((w) => { window.__f.doing = w; }, what);
    const wait = (ms) => page.waitForTimeout(ms);
    const q = name === 'sandbox' ? 'sandbox' : `boss=${name}`;
    await page.goto(url(q));
    await page.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 240000, polling: 100 });
    const grade = await page.evaluate(() => window.lab.grade.name);
    // (a click begins it, as a player's does)
    await page.mouse.click(640, 360);
    await doing('begun');
    await wait(2500);
    if (name === 'sandbox') {
      await page.evaluate(() => { const L = window.lab, g = (window.G = { look: [0, 0] }); L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: g.look[0], y: g.look[1] }, zoom: 0, device: 'keyboard', cast: null, spell: 0 })); L.follow.pitch = 0.14; });
      let first = true;
      for (const [k, hold, after] of CASTS) {
        await doing(`select ${k}`);
        await page.evaluate((key) => window.lab.spells.select(window.lab.keyIndex(key)), k);
        await wait(400);
        await doing(`cast ${k}`);
        const S = (js) => page.evaluate(js);
        if (k === 'time') {
          await S(() => window.lab.spells.press()); await wait(60); await S(() => window.lab.spells.release()); await wait(2500);
          await doing('time let go'); await S(() => window.lab.spells.press()); await wait(60); await S(() => window.lab.spells.release()); await wait(1500);
        } else if (k === 'cleave') {
          await S(() => window.lab.spells.press()); await wait(60); await S(() => window.lab.spells.release()); await wait(300);
          await S(() => { window.G.look = [-0.02, 0]; }); await wait(200); await S(() => { window.G.look = [0, 0]; window.lab.spells.press(); }); await wait(60);
          await S(() => { window.G.look = [0.02, 0]; }); await wait(400); await S(() => { window.G.look = [0, 0]; window.lab.spells.release(); });
          await wait(after);
        } else {
          await S(() => window.lab.spells.press()); await wait(hold);
          await doing(`release ${k}`); await S(() => window.lab.spells.release()); await wait(after);
        }
        if (first && shots) { await page.screenshot({ path: join(shots, `${tag}-sandbox.png`) }); first = false; }
      }
      await doing('');
    } else {
      // (his arrival: watched until he has stood a while)
      await doing('arrival');
      await wait(12000);
      if (shots) await page.screenshot({ path: join(shots, `${tag}-${name}.png`) });
      await wait(8000);
      await doing('');
    }
    const r = await page.evaluate(() => ({ long: window.__f.long, frames: window.__f.n, worst: Math.round(window.__f.worst), timings: window.__block.timings, sound: window.lab.sound?.decoded ?? null }));
    return { part: name, grade, ...r, errors: errors.slice(0, 5) };
  } finally {
    await browser.close();
  }
}

try {
  for (const p of parts) console.log(JSON.stringify(await part(p)));
} finally {
  server.close();
}
