// Hand casting turned on, timed: what it costs the game's own thread from the moment it is asked for until ten
// seconds after it is on. Headless Chrome with its fake camera, the processor slowed (CDP) and the quality low, as a
// weak machine has it; served with COOP/COEP as Patch serves the game (require-corp).
//   node tools/hands-perf.mjs [--dist dist] [--throttle 6] [--cpu | --gpu] [--secs 10] [--q low]
// Says: how long until it is on, the longest task on the main thread, the frames over 100 ms (all of it, and only
// while on), the longest gaps between frames and when they were, and the same for the moments before it was asked
// for. --cpu, --gpu: the tracker on the processor (?handscpu) or the card (?handsgpu); without either, where the game
// puts it (the processor at quality low). The tracker's own numbers are its stats (hands.js); on a build from before
// it had a thread of its own (v2.19.1 and earlier), warmHands' costs.
// The CPU slowing is of the page's own thread only: the tracker's thread runs at the machine's own pace.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const root = resolve(here, flag('dist', 'dist')), rate = Number(flag('throttle', 6)), secs = Number(flag('secs', 10)), cpu = args.includes('--cpu'), gpu = args.includes('--gpu'), grade = flag('q', 'low');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
try {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  // (every task over 50 ms, and every frame, from the page's start: the window wanted is cut from them afterwards)
  await ctx.addInitScript(() => {
    const P = (window.__perf = { long: [], frames: [] });
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch { /* not here */ }
    const f = (t) => { P.frames.push(t); requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  p.on('console', (m) => { if (/hands/i.test(m.text())) errs.push(`console ${m.type()}: ${m.text().slice(0, 200)}`); });
  await p.goto(`${base}?sandbox&nopad&nomusic&q=${grade}${cpu ? '&handscpu' : gpu ? '&handsgpu' : ''}`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 240000 });
  await p.mouse.click(640, 360); await p.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await p.waitForTimeout(4000);
  // (and once it is on, what its own work on the page's thread takes each frame: hands.update and hands.late, timed)
  const t0 = await p.evaluate(() => {
    window.__t0 = performance.now(); window.__on = null;
    window.lab.handSwitch.on().then((w) => {
      window.__on = [performance.now(), w];
      const h = window.lab.hands, H = (window.__hw = { ms: 0, frames: 0, most: 0 });
      if (h) for (const k of ['update', 'late']) { const f = h[k]; h[k] = (...a) => { const t = performance.now(); try { return f(...a); } finally { const d = performance.now() - t; H.ms += d; H.most = Math.max(H.most, d); if (k === 'update') H.frames++; } }; }
    });
    return window.__t0;
  });
  // (waited for by the clock outside the page: a page that has stopped cannot be asked)
  const wall = Date.now();
  let on = null;
  while (Date.now() - wall < 120000) { on = await Promise.race([p.evaluate(() => window.__on), new Promise((r) => setTimeout(() => r(undefined), 5000))]); if (on) break; await p.waitForTimeout(250); }
  if (on) await p.waitForTimeout(secs * 1000);
  const warm = await p.evaluate(async () => { const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /assets\/hands-[\w-]+\.js$/.test(n)); const m = u && await import(u); return m?.warmHands ? (await m.warmHands()).cost : null; });
  const r = await p.evaluate(({ t0, secs }) => {
    const P = window.__perf, end = (window.__on?.[0] ?? performance.now()) + secs * 1000;
    const cut = (a, z) => {
      const long = P.long.filter(([s, d]) => s + d > a && s < z), fr = P.frames.filter((t) => t >= a && t <= z), gaps = fr.slice(1).map((t, i) => t - fr[i]);
      return { ms: Math.round(z - a), longest: Math.round(Math.max(0, ...long.map(([, d]) => d))), longTotal: Math.round(long.reduce((s, [, d]) => s + d, 0)), longN: long.length, frames: fr.length, fps: +(fr.length / ((z - a) / 1000)).toFixed(1), over100: gaps.filter((g) => g > 100).length, worstFrame: Math.round(Math.max(0, ...gaps)) };
    };
    const h = window.lab.hands;
    const hw = window.__hw?.frames ? { perFrame: +(window.__hw.ms / window.__hw.frames).toFixed(2), most: Math.round(window.__hw.most), frames: window.__hw.frames } : null;
    const gl = document.createElement('canvas').getContext('webgl2'), dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    return { card: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null, before: cut(t0 - 3000, t0), after: cut(t0, Math.min(end, performance.now())), whileOn: window.__on ? cut(window.__on[0], Math.min(end, performance.now())) : null, handsWork: hw, toOn: window.__on ? Math.round(window.__on[0] - t0) : null, result: window.__on?.[1] ?? 'none', value: window.lab.handSwitch.value, gpu: h?.gpu ?? null, cost: h ? +h.hand.cost.toFixed(1) : null, runs: h?.hand.runs ?? null, top: P.long.filter(([s]) => s >= t0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, d]) => [Math.round(s - t0), Math.round(d)]), gaps: P.frames.filter((t) => t >= t0).map((t, i, a) => [Math.round(a[i - 1] - t0), Math.round(t - a[i - 1])]).slice(1).sort((a, b) => b[1] - a[1]).slice(0, 6), extra: h?.stats ?? null };
  }, { t0, secs });
  console.log(JSON.stringify({ dist: flag('dist', 'dist'), throttle: rate, q: grade, asked: cpu ? 'cpu' : gpu ? 'gpu' : 'game', ...r, warm, errs }, null, 1));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await p.evaluate(() => window.lab.handSwitch.off());
  await ctx.close();
} finally { await b.close(); server.close(); }
