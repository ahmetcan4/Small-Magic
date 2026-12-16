// Stills of the Settings page, from the title and from a paused game, at a few sizes: each of its tabs (or, in a build from
// before it had them, the one page). For a before and after.
//   node tools/with-chrome-lock.mjs node tools/settings-shots.mjs <outdir> [--dist dist] [--sizes 1920x1080,2000x926]
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2), flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const out = resolve(args[0]), root = resolve(flag('dist', 'dist')), sizes = flag('sizes', '1920x1080').split(',').map((s) => s.split('x').map(Number)); mkdirSync(out, { recursive: true });
const types = { '.webp': 'image/webp', '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu'] });
try {
  const [w0, h0] = sizes[0], p = await (await browser.newContext({ viewport: { width: w0, height: h0 } })).newPage(); p.setDefaultTimeout(240000);
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto(`http://127.0.0.1:${server.address().port}/?nopad`);
  await p.waitForFunction(() => window.lab?.ready && !document.getElementById('lobby').hidden);
  const all = async (where) => {
    await p.locator('#lobby button[data-do="settings"]').click(); await p.waitForTimeout(600);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('#settings [data-tab]')].map((b) => b.dataset.tab));
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
      for (const t of tabs.length ? tabs : [null]) { if (t) await p.locator(`#settings [data-tab="${t}"]`).click(); await p.waitForTimeout(350); await p.screenshot({ path: join(out, `${where}${t ? `-${t}` : ''}-${w}x${h}.png`) }); }
    }
    await p.setViewportSize({ width: w0, height: h0 }); await p.locator('#lobby button[data-do="back"]').click(); await p.waitForTimeout(400);
  };
  await p.waitForTimeout(1500); await all('title');
  await p.locator('#lobby button[data-do="sandbox"]').click(); await p.waitForFunction(() => document.getElementById('lobby').hidden); await p.waitForTimeout(4000);
  await p.keyboard.press('KeyP'); await p.waitForSelector('#lobby button[data-do="settings"]'); await p.waitForTimeout(500); await all('paused');
} finally { await browser.close(); server.close(); }
