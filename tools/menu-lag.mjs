// How smooth the main menu is while the meadow is built behind it, and after: every frame the page misses from the
// moment the menu is shown, and what held it up. One browser profile, two visits: the first with nothing cached (a new
// player), the second with the card's shaders kept (anyone coming back).
//   worst     the longest gap between two frames, ms      stalled   ms spent in gaps over 50 ms
//   over50    how many gaps there were over 50 ms         ready     when the meadow was done (s after the menu)
//   after     the same, from ready on: the menu with nothing left to build behind it
//   node tools/with-chrome-lock.mjs node tools/menu-lag.mjs [dist folder] [--idle 12] [--runs 1] [--profile out.cpuprofile] [--max ms]
// With --max it fails if any gap on the second visit is longer than that.
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { fakePointerLock } from './no-pointer-lock.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const root = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(resolve(fileURLToPath(import.meta.url), '..', '..'), 'dist'));
const idle = Number(flag('idle', 12)), runs = Number(flag('runs', 1)), profile = flag('profile', null), max = Number(flag('max', 0));
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let bad = 0;
async function visit(context, name, save) {
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  await page.addInitScript(() => {
    const m = (window.__lag = { menuAt: 0, readyAt: 0, gaps: [], held: [], frames: 0 });
    let last = 0;
    const frame = (now) => {
      const lobby = document.getElementById('lobby');
      if (!m.menuAt && lobby && !lobby.hidden && lobby.querySelector('button')) m.menuAt = now;
      if (!m.readyAt && window.__block?.ready) m.readyAt = now;
      if (m.menuAt && last) { m.frames++; if (now - last > 25) m.gaps.push([Math.round(now), Math.round(now - last)]); }
      last = now; requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    new PerformanceObserver((l) => { for (const e of l.getEntries()) m.held.push([Math.round(e.startTime), Math.round(e.duration), Math.round(e.startTime + e.duration - (e.renderStart || e.startTime + e.duration)), e.scripts.map((s) => `${Math.round(s.duration)} ${s.invoker}`).slice(0, 4)]); }).observe({ type: 'long-animation-frame', buffered: true });
  });
  const cdp = save ? await context.newCDPSession(page) : null;
  await page.goto(`http://127.0.0.1:${server.address().port}/?nopad`);
  await page.waitForFunction(() => window.__lag.menuAt > 0, null, { timeout: 180000, polling: 50 });
  if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  // (the mouse goes up and down the choices all the while, as someone choosing does)
  let stop = false;
  const hover = (async () => { for (let i = 0; !stop; i++) { await page.mouse.move(200 + (i % 7) * 9, 260 + 140 * (1 + Math.sin(i / 6))); await new Promise((r) => setTimeout(r, 40)); } })().catch(() => {});
  await page.waitForFunction(() => window.__lag.readyAt > 0, null, { timeout: 180000, polling: 100 });
  await page.waitForTimeout(idle * 1000);
  stop = true; await hover;
  if (cdp) writeFileSync(save, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  const r = await page.evaluate(() => ({ ...window.__lag, timings: window.__block.timings, grade: localStorage.getItem('small-magic.grade'), card: (() => { const g = document.createElement('canvas').getContext('webgl'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); })() }));
  const sum = (from, to) => { const g = r.gaps.filter(([t, d]) => t - d >= from - 20 && t <= to), over = g.filter(([, d]) => d > 50); return { worst: Math.max(0, ...g.map(([, d]) => d)), over50: over.length, stalled: over.reduce((s, [, d]) => s + d, 0) }; };
  const building = sum(r.menuAt, r.readyAt), after = sum(r.readyAt, Infinity);
  console.log(`\n${name}: menu at ${(r.menuAt / 1000).toFixed(1)} s, ready ${((r.readyAt - r.menuAt) / 1000).toFixed(1)} s later, grade ${r.grade}, ${r.card}`);
  console.log(`  building  ${JSON.stringify(building)}\n  after     ${JSON.stringify(after)}\n  timings   ${JSON.stringify(r.timings)}`);
  for (const [t, d, paint, by] of r.held.filter(([t, d]) => t + d > r.menuAt && d > 50).sort((a, b) => b[1] - a[1]).slice(0, 14).sort((a, b) => a[0] - b[0])) console.log(`  +${((t - r.menuAt) / 1000).toFixed(2)} s held ${d} ms (painting ${paint})  ${by.join(' | ')}`);
  if (errors.length) { bad++; console.log('  errors', errors.slice(0, 5)); }
  await page.close();
  return Math.max(building.worst, after.worst);
}
try {
  for (let run = 1; run <= runs; run++) {
    const dir = mkdtempSync(join(tmpdir(), 'menu-lag-'));
    const context = await chromium.launchPersistentContext(dir, { executablePath: CHROME, headless: true, viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--enable-unsafe-webgpu'] });
    try {
      await context.addInitScript(fakePointerLock);
      await visit(context, `run ${run}, first visit`, profile && run === 1 ? profile.replace(/(\.cpuprofile)?$/, '-first.cpuprofile') : null);
      const worst = await visit(context, `run ${run}, second visit`, profile && run === 1 ? profile.replace(/(\.cpuprofile)?$/, '-second.cpuprofile') : null);
      if (max && worst > max) { bad++; console.log(`  FAIL: ${worst} ms is longer than ${max}`); }
    } finally { await context.close(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* still let go of */ } }
  }
} finally { server.close(); }
process.exit(bad ? 1 : 0);
