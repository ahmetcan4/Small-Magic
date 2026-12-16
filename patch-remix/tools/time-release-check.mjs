// The World can always be let go of. Time is stopped, and then let move again the ways players do it: a click of every
// length, the spell's own key, T, and all of that with every other spell cast in the stopped time first. After each, the
// world's own clock has to be running. (Player report #23: a second click held a quarter of a second wound time back a
// little instead, and left it stopped, every time.) A long hold still winds back, and still leaves it stopped.
//   node tools/time-release-check.mjs [--dist dist]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const root = resolve(here, flag('dist', 'dist'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu', '--force_high_performance_gpu'] });
let bad = 0;
const check = (ok, what, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? `: ${detail}` : ''}`); if (!ok) bad++; };
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await page.evaluate(() => {
    const L = window.lab, g = (window.G = { look: [0, 0], t: false });
    L.setInput(() => { const k = g.t; g.t = false; return { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: g.look[0], y: g.look[1] }, zoom: 0, device: 'keyboard', cast: null, spell: 0, timeKey: k }; });
    g.step = (s) => L.step(1 / 60, Math.max(1, Math.round(s * 60)));
    g.press = (s) => { L.spells.press(); g.step(s); L.spells.release(); g.step(1 / 60); };
    g.take = (k) => { L.spells.select(L.keyIndex(k)); g.step(0.2); };
    // (something has happened first, so that there is something to wind back: as in any real game)
    g.fresh = () => { L.reset(); g.step(3); L.teleport(-4.6, 16, -8, 27.5); L.player.pitch = 0; g.take('fire'); g.press(0.8); g.step(1.2); };
    g.stop = () => { g.take('time'); g.press(0.08); g.step(3); return L.time.stopped; };
    // how fast the world's own clock runs now, over half a second
    g.runs = () => { const a = L.air.uniforms.uNow.value; g.step(0.5); return (L.air.uniforms.uNow.value - a) / 0.5; };
    g.cast = (key, hold) => {
      g.take(key);
      if (key === 'cleave') { g.press(0.05); g.step(0.2); g.look = [-0.02, 0]; g.step(0.2); g.look = [0, 0]; L.spells.press(); g.step(0.05); g.look = [0.02, 0]; g.step(0.4); g.look = [0, 0]; L.spells.release(); g.step(0.05); return; }
      g.press(hold);
    };
  });
  const run = (fn, arg) => page.evaluate(fn, arg);

  for (const held of [0.05, 0.15, 0.24, 0.3, 0.4, 0.5]) {
    const r = await run((h) => { const L = window.lab; G.fresh(); const s = G.stop(); G.press(h); G.step(2); return { s, still: L.time.stopped, entries: L.time.entries, runs: G.runs() }; }, held);
    check(r.s && !r.still && r.runs > 0.9, `a click of ${held} s lets time go`, JSON.stringify(r));
  }
  { const r = await run(() => { const L = window.lab; G.fresh(); const s = G.stop(); L.spells.press(); G.step(1.1); const phase = L.time.phase; G.step(0.4); L.spells.release(); G.step(1); const after = L.time.phase; G.press(0.1); G.step(2); return { s, phase, after, still: L.time.stopped }; });
    check(r.s && r.phase !== 'idle' && r.after === 'still' && !r.still, 'held on, it winds back and stays stopped; then a click lets it go', JSON.stringify(r)); }
  // every other spell, cast in the stopped time, then T; and then The World taken up again and clicked
  const KEYS = [['fire', 0.7], ['wind', 0.6], ['frost', 1], ['growth', 1], ['explosion', 3.2], ['singularity', 3], ['tornado', 2], ['cleave', 0], ['purple', 2.4], ['atomic', 2.9], ['rose', 1.6], ['domain', 1.6], ['shrine', 1.6], ['gaze', 1.2], ['smite', 1.2], ['zenith', 1.5], ['gather', 1.5], ['earth', 0.8], ['ward', 0.6], ['constellation', 1.2], ['vermilion', 0.4], ['doom', 2], ['colossus', 2], ['king', 1.5], ['mahoraga', 2]];
  for (const via of ['T', 'click']) for (const [key, hold] of KEYS) {
    const r = await run(([k, h, v]) => {
      const L = window.lab;
      if (L.keyIndex(k) < 0) return null;
      G.fresh(); const s = G.stop(); G.cast(k, h); G.step(0.6);
      if (v === 'T') { G.t = true; G.step(1 / 60); } else { G.take('time'); G.press(0.12); }
      let waited = 0; while (L.time.stopped && waited < 12) { G.step(0.5); waited += 0.5; }
      const still = L.time.stopped;
      // (a spell may slow the world for its own moment after: it has to be over in the end)
      let runs = 0, after = 0; while (runs < 0.9 && after < 25) { runs = G.runs(); after += 0.5; }
      return { s, still, waited, runs: +runs.toFixed(2), after };
    }, [key, hold, via]);
    if (r) check(r.s && !r.still && r.waited <= 1 && r.runs > 0.9, `${key} cast in stopped time, let go by ${via}`, JSON.stringify(r));
  }
  check(!errors.length, 'no errors on the page', errors.slice(0, 4).join(' | '));
} finally {
  await browser.close();
  server.close();
}
console.log(bad ? `${bad} failed` : 'all well');
process.exit(bad ? 1 : 0);
