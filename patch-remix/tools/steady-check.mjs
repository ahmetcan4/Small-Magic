// Settings' Screen shake and Flashes (from blendi's Small Magic 2.9.8): for each of full, less and off, a full Explosion
// and the Abyss (Unlimited Void) opened are played with the eye held still (lab.view), and what is done to the whole
// view is measured: how far the eye is turned from where it was put (the shake, in degrees), the white and blaze given
// the page and the share of the ink it is let have (uWhite, uBlaze, uFlashMix), and how far the picture's brightness
// strays from the frame before the cast (mean of a 5x5 grid of points, 0 to 255). Off: no shake, no flash; less:
// less; full: as made. Headless, the clock stepped by hand; `?shake=` and `?flashes=` choose, as Settings does.
//   node tools/steady-check.mjs [--dist dist] [--only full,less,off] [--plain]
// `--plain`: the page is given no `?shake=`/`?flashes=` (a build from before them, to set beside full).
// Serves dist/ itself on a free port (npm run build first), headless and muted (CHROME names the browser).
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const root = resolve(here, flag('dist', 'dist')), plain = args.includes('--plain');
const levels = flag('only', 'full,less,off').split(',');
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
const got = {};
try {
  for (const level of levels) {
    const p = await b.newPage({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 1 });
    const said = [];
    p.on('pageerror', (e) => said.push(e.message.slice(0, 300)));
    await p.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad${plain ? '' : `&shake=${level}&flashes=${level}`}`);
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 240000 });
    await p.evaluate(() => {
      const L = window.lab, S = L.spells, G = (window.G = {}), gl = L.renderer.getContext(), px = new Uint8Array(4), U = L.post.uniforms;
      L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0 }));
      G.step = (s) => L.step(1 / 60, Math.max(1, Math.round(s * 60)));
      // (each finished frame: a 5x5 grid of its points)
      G.grid = null;
      const draw = L.renderer.render.bind(L.renderer);
      L.renderer.render = (s, c) => {
        draw(s, c);
        if (L.renderer.getRenderTarget() !== null) return;
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, g = [];
        for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) { gl.readPixels(Math.floor(w * i / 6), Math.floor(h * j / 6), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); g.push((px[0] + px[1] + px[2]) / 3); }
        G.grid = g;
      };
      // (the eye held where it is put; what it is turned from that is the shake)
      G.hold = () => {
        const f = L.player.feet, eye = [f.x, f.y + 7, f.z + 26], at = [f.x, f.y, f.z - 24];
        L.view(eye, at);
        const o = new L.THREE.PerspectiveCamera(); o.position.set(...eye); o.lookAt(...at); G.q0 = o.quaternion.clone();
      };
      G.fresh = () => { L.view(); if (L.time.stopped) L.time.toggle(); L.reset(); G.step(2); G.hold(); G.step(0.5); };
      // (one event: `go(run)` plays it, `run(s)` stepping the clock and measuring each frame; the most of each measure)
      G.watch = (go) => {
        G.fresh();
        const base = G.grid.slice(), m = { shakeDeg: 0, white: 0, blaze: 0, inkFrames: 0, flashMix: U.uFlashMix?.value ?? 1, stray: 0, strayInk: 0 };
        const q = L.camera.quaternion;
        const run = (secs) => {
          for (let fr = 0; fr < Math.round(secs * 60); fr++) {
            L.step(1 / 60);
            const d = Math.min(1, Math.abs(q.dot(G.q0)));
            m.shakeDeg = Math.max(m.shakeDeg, 2 * Math.acos(d) * 180 / Math.PI);
            m.white = Math.max(m.white, U.uWhite.value); m.blaze = Math.max(m.blaze, U.uBlaze.value);
            const s = G.grid.reduce((a, v, i) => a + Math.abs(v - base[i]), 0) / base.length;
            m.stray = Math.max(m.stray, s);
            if (U.uInk.value !== 0) { m.inkFrames++; m.strayInk = Math.max(m.strayInk, s); }
          }
        };
        go(run);
        for (const k of Object.keys(m)) m[k] = +m[k].toFixed(3);
        return m;
      };
      G.explosion = () => G.watch((run) => { S.select(L.keyIndex('explosion')); run(0.2); S.press(); run(3.4); S.release(); run(3); });
      G.domain = () => { const r = G.watch((run) => { S.select(L.keyIndex('domain')); run(0.2); S.press(); run(1.6); S.release(); run(3); }); L.domain.clear(); G.step(0.3); return r; };
    });
    got[level] = { explosion: await p.evaluate(() => G.explosion()), domain: await p.evaluate(() => G.domain()) };
    console.log(`${plain ? 'plain' : level}:`, JSON.stringify(got[level]));
    check(said.length === 0, `${level}: no page errors`, said.join(' | '));
    await p.close();
  }
  const F = got.full, Le = got.less, O = got.off;
  for (const ev of ['explosion', 'domain']) {
    if (F && O) {
      check(F[ev].shakeDeg > 0.2 && O[ev].shakeDeg < 0.01, `${ev}: the eye shaken at full, not at all at off`, `${F[ev].shakeDeg}° / ${O[ev].shakeDeg}°`);
      check(O[ev].white === 0 && O[ev].blaze === 0 && O[ev].flashMix === 0, `${ev}: no white, no blaze, no ink laid over at off`, JSON.stringify(O[ev]));
      // (the Abyss puts the whole view in the dark either way, and its white, at full, lifts that a little: so the picture
      // strays as far, or a hair further, at off; what is asked of it is only that it is no brighter for the setting)
      if (ev === 'domain') check(O[ev].stray <= F[ev].stray * 1.1, `${ev}: the picture strays no further at off than at full (it goes dark either way)`, `${O[ev].stray} <= ${F[ev].stray} x 1.1`);
      else check(O[ev].stray < F[ev].stray, `${ev}: the picture strays less from itself at off than at full`, `${O[ev].stray} < ${F[ev].stray}`);
    }
    if (F && Le) {
      check(Le[ev].shakeDeg < F[ev].shakeDeg && Le[ev].shakeDeg > 0, `${ev}: less shake at less`, `${Le[ev].shakeDeg}° of ${F[ev].shakeDeg}°`);
      check(Le[ev].white <= F[ev].white * 0.31 + 1e-3 && Le[ev].stray < F[ev].stray, `${ev}: less flash at less`, `white ${Le[ev].white} of ${F[ev].white}, stray ${Le[ev].stray} of ${F[ev].stray}`);
    }
  }
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
