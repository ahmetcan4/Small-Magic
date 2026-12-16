// The same stills of two builds, to see that a change to how the game loads changed nothing of how it looks:
//   menu       the plain load's main menu, as it first comes up, and its Controls page (the game's own type)
//   sandbox    ?capture&sandbox, the clock stepped 3 s from the start
//   orvane     ?capture: Orvane called before the start and stepped 9 s into his arrival (the eclipse, the column)
//   hyperion   ?capture&boss=hyperion, begun and stepped 4 s
// Each in a fresh browser, at 1280×720, written to <out>/<tag>-<name>.png.
//   node tools/looks-ab.mjs <dist folder> <out folder> <tag> [--only menu,sandbox,orvane,hyperion]
// Take the machine-wide Chrome lock first (sprint1 BRIEF rule 4). Uses tools/no-pointer-lock.mjs.
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const [dist, out, tag] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const root = resolve(dist);
const only = flag('only', 'menu,sandbox,orvane,hyperion').split(',');
mkdirSync(out, { recursive: true });
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = (q) => `http://127.0.0.1:${server.address().port}/?nopad${q ? `&${q}` : ''}`;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

async function still(name, fn) {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--enable-unsafe-webgpu'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
    await fn(page, (n) => page.screenshot({ path: join(out, `${tag}-${n}.png`) }));
    console.log(JSON.stringify({ name, errors }));
  } finally {
    await browser.close();
  }
}

const ready = (page) => page.waitForFunction(() => window.lab?.ready, null, { timeout: 240000, polling: 100 });
try {
  if (only.includes('menu')) await still('menu', async (page, shot) => {
    await page.goto(url(''));
    await page.waitForFunction(() => { const l = document.getElementById('lobby'); return l && !l.hidden && !l.classList.contains('gone') && l.querySelector('button'); }, null, { timeout: 240000, polling: 100 });
    await page.waitForTimeout(1500);
    await shot('menu');
    await page.evaluate(() => [...document.querySelectorAll('#lobby button')].find((b) => /controls/i.test(b.textContent))?.click());
    await page.waitForTimeout(1200);
    await shot('menu-controls');
  });
  if (only.includes('sandbox')) await still('sandbox', async (page, shot) => {
    await page.goto(url('capture&sandbox'));
    await ready(page);
    await page.evaluate(() => { window.lab.begin(); window.lab.step(1 / 60, 180); });
    await page.waitForTimeout(300);
    await shot('sandbox');
  });
  if (only.includes('orvane')) await still('orvane', async (page, shot) => {
    await page.goto(url('capture&sandbox'));
    await ready(page);
    await page.evaluate(async () => { const L = window.lab; L.begin(); await L.kings.whenReady; L.step(1 / 60, 30); L.kings.summon(L.player.feet, L.player.yaw); L.step(1 / 60, 9 * 60); });
    await page.waitForTimeout(300);
    await shot('orvane-arrival');
  });
  if (only.includes('hyperion')) await still('hyperion', async (page, shot) => {
    await page.goto(url('capture&boss=hyperion'));
    await ready(page);
    await page.evaluate(() => { window.lab.begin(); window.lab.step(1 / 60, 240); });
    await page.waitForTimeout(300);
    await shot('hyperion');
  });
} finally {
  server.close();
}
