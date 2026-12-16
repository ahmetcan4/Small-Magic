// The Ward (ward.js), headless, the clock stepped by hand: how many cells one stroke of the brush lays, and how long a
// drawn ward stands once set. Feedback #47 found it gone too soon and slow to draw: it stands 5 s (was 2, then 3.5), and a
// stroke lays a band two or three cells wide. (The shield, on the right button: shield-check.mjs.)
//   node tools/ward-check.mjs [--dist dist]   (serves dist/; npm run build first; CHROME names the browser)
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const root = resolve(here, flag('dist', 'dist'));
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
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const said = []; p.on('pageerror', (e) => said.push(e.message.slice(0, 200)));
  await p.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad&nomusic`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.ward, null, { timeout: 180000 });
  const r = await p.evaluate(() => {
    const L = window.lab, W = L.ward, S = L.spells, o = {};
    L.reset(); L.step(1 / 60, 120);
    // a drawn ward: one stroke across the view in 0.8 s, then let go
    S.select(L.keyIndex('ward')); L.step(1 / 60, 12); S.press(); L.step(1 / 60, 10);
    o.drawing = W.phase;
    for (let i = 0; i <= 48; i++) { W.brushTo(-0.5 + i / 48, 0.05 * Math.sin(i / 6)); L.step(1 / 60); }
    o.laid = W.laid; S.release(); L.step(1 / 60, 2);
    o.setCells = W.standing;
    t = 0; while (W.standing > 0 && t < 12) { L.step(1 / 60); t += 1 / 60; }
    o.drawnStood = +t.toFixed(2);
    // (feedback #69) drawn by the look itself: the view turns as it is drawn, and the ward is where it went
    L.step(1 / 60, 300); let stood = null; W.onSet = (s) => { stood = s; };
    const C = L.camera, fwd = () => new L.THREE.Vector3(0, 0, -1).applyQuaternion(C.quaternion);
    S.press(); L.step(1 / 60, 2); const f0 = fwd(), eye = C.position.clone();
    for (let i = 0; i < 48; i++) { L.walker.yaw -= 0.8 / 48; L.walker.pitch += 0.15 / 48; L.step(1 / 60); }
    const f1 = fwd(), eye1 = C.position.clone(); S.release(); L.step(1 / 60, 2);
    o.turned = +f0.angleTo(f1).toFixed(2);
    // (of the cells set, the one nearest the way the view ended looking, and the one nearest the way it began)
    // (each as seen from where the camera was then: behind them, it goes round them as the view turns)
    const ang = (f, e) => Math.min(...(stood ?? []).map(([c]) => new L.THREE.Vector3(...c).sub(e).normalize().angleTo(f)));
    o.toEnd = stood ? +ang(f1, eye1).toFixed(2) : null; o.toStart = stood ? +ang(f0, eye).toFixed(2) : null; o.looked = stood?.length ?? 0;
    return o;
  });
  console.log(JSON.stringify(r));
  check(r.drawing === 'draw' && r.laid >= 20, 'one stroke across the view lays a band of cells (13 with the old brush)', `${r.laid} cells in 0.8 s`);
  check(r.setCells > 0 && r.drawnStood >= 4.8 && r.drawnStood < 6, 'a drawn ward stands about 5 s once set', `${r.drawnStood} s`);
  check(r.turned > 0.6, 'the view turns while it is drawn (it was held)', `${r.turned} rad`);
  check(r.looked > 0 && r.toEnd < 0.12 && r.toStart < 0.12, 'the ward runs from where the look began to where it ended', `${r.looked} cells; nearest ${r.toStart} rad from the first look, ${r.toEnd} from the last`);
  check(said.length === 0, 'no page errors', said.join(' | '));
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
