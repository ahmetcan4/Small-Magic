// Casts Release Recollection (src/rose.js) in the built page (dist/), headless and muted, with the clock stepped by hand:
// stills of its beats, or a film of all of it.
//   node tools/rose.mjs [--name rose] [--foe king|general|sun|none] [--dist 9] [--at "x,z,fx,fz"] [--wait 3]
//                       [--a "0.4,1.0,1.7"]  stills, seconds after the first is let go
//                       [--s "1.0"]          ... after the garden stands, before the second is drawn
//                       [--r "0.9,2,3.5"]    ... after the second is let go
//                       [--film shots/work/rose.mp4] [--sound] [--size 1280x720] [--query ""] [--js "run once before"] [--first] (seen from within)
// Waits its turn for the one headless Chrome this machine runs at a time (../.chrome-lock).
import { mkdirSync, rmSync, writeFileSync, createReadStream, existsSync, statSync, rmdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; }, has = (n) => args.includes(`--${n}`);
const list = (n) => (flag(n, '') || '').split(',').filter(Boolean).map(Number);
const out = resolve(here, 'shots/work'), root = resolve(here, 'dist'), name = flag('name', 'rose'), [width, height] = flag('size', '1280x720').split('x').map(Number);
mkdirSync(out, { recursive: true });
const lock = process.env.CHROME_LOCK ?? 'C:/Users/Oddava/Projects/.chrome-lock';
for (let i = 0; ; i++) {
  try { mkdirSync(lock); break; } catch { if (existsSync(lock) && Date.now() - statSync(lock).mtimeMs > 15 * 60e3) { try { rmdirSync(lock); } catch { /* another took it */ } } if (!i) console.log('waiting for Chrome'); await new Promise((r) => setTimeout(r, 2000)); }
}
const types = { '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.ogg': 'audio/ogg' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }), problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text().slice(0, 1600)}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}\n${(e.stack ?? '').slice(0, 900)}`));
  const film = flag('film'), sound = has('sound');
  await page.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad&${sound ? 'sound=50&' : ''}${flag('query', '')}`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  const at = flag('at', '4,-6,4,20').split(',').map(Number), dist = Number(flag('dist', 9)), foe = flag('foe', 'king');
  const step = (n = 1, dt = 1 / 60) => page.evaluate(async ([n, dt, s]) => { for (let i = 0; i < n; i++) if (s) await window.lab.stepSound(dt); else window.lab.step(dt, 1); }, [n, dt, sound]);
  await page.evaluate(([at, third]) => {
    const L = window.lab; L.teleport(...at); L.third = third;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' }));
  }, [at, !has('first')]);
  await step(20);
  if (foe !== 'none') {
    await page.evaluate(async ([foe, dist]) => {
      const L = window.lab, f = L.walker.feet, y = L.walker.yaw, x = f.x + Math.sin(y) * dist, z = f.z + Math.cos(y) * dist;
      if (foe === 'king' || foe === 'both') { await L.kings.whenReady; const K = L.kings.first ?? L.kings; L.kings.summon(f, y, { skip: true }); K.passive = true; K.show?.(new L.THREE.Vector3(x, L.ground(x, z), z), y + Math.PI); }
      if (foe === 'sun') { const s = await L.wakeSuns(); await (L.suns.whenReady ?? s?.whenReady); L.suns.call(f, y); }
      if (foe === 'general' || foe === 'both') { await L.mahoraga.whenReady; L.spells.select(L.keyIndex('mahoraga')); L.spells.press(); }
    }, [foe, dist]);
    if (foe === 'general' || foe === 'both') { await step(260); await page.evaluate(() => window.lab.spells.release()); for (let i = 0; i < 40; i++) { await step(30); if (await page.evaluate(() => window.lab.mahoraga.wild.phase === 'fight')) break; }
      await page.evaluate(([dist]) => { const L = window.lab, f = L.walker.feet, y = L.walker.yaw; L.mahoraga.wild.still = true; L.mahoraga.wild.place(f.x + Math.sin(y + 0.15) * dist, f.z + Math.cos(y + 0.15) * dist); }, [dist]); }
    if (foe === 'sun') for (let i = 0; i < 40; i++) { await step(30); if (await page.evaluate(() => window.lab.suns.entity?.alive)) break; }
    await step(40);
  }
  if (flag('js')) await page.evaluate(`(async () => { ${flag('js')} })()`);
  let n = 0, frame = 0; const frames = join(out, `${name}-frames`), made = [];
  if (film) { rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true }); }
  // --cam "g:az,up,dist" (or c:, h:): every still taken from there instead, round the great rose, the caster, whoever is held
  const cam = flag('cam')?.split(':');
  const aim = (on) => page.evaluate(([cam, on]) => {
    const L = window.lab, R = L.rose; if (!on) return L.view(null); const [az, up, d] = cam[1].split(',').map(Number), p = cam[0] === 'g' ? R.heart : cam[0] === 'c' ? R.centre : L.entities.list.find((e) => e.boss || e.titan || e.name)?.pos ?? R.heart, y = cam[0] === 'g' ? 0 : cam[0] === 'h' ? 1.4 : 0.8;
    const a = Math.atan2(R.centre.x - R.heart.x, R.centre.z - R.heart.z) + az; L.view([p.x + Math.sin(a) * d, p.y + y + up, p.z + Math.cos(a) * d], [p.x, p.y + y, p.z]);
  }, [cam, on]);
  const still = async (tag) => {
    if (cam) { await aim(true); await step(1, 1e-4); } const p = join(out, `${name}-${String(++n).padStart(2, '0')}-${tag}.png`); await page.screenshot({ path: p }); made.push(p);
    // --alone: and again with nothing drawn but what grows, to be cut out (tools/rose-ink.py)
    if (has('alone')) {
      await page.evaluate(() => { const R = window.lab.rose, keep = new Set(R.growth); let s = R.meshes[0]; while (s.parent) s = s.parent; window.__put = []; s.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !keep.has(o)) { window.__put.push([o, o.layers.mask]); o.layers.disableAll(); } }); });
      await step(1, 1e-4); await page.screenshot({ path: p.replace('.png', '-alone.png') });
      await page.evaluate(() => { for (const [o, m] of window.__put) o.layers.mask = m; }); }
    if (cam) await aim(false); };
  // a stretch of it: so long (s), or until something is so, with stills at the times given
  const run = async (seconds, tag, times = [], until = null) => {
    const t = times.slice().sort((a, b) => a - b);
    for (let f = 0; f <= Math.round(seconds * 60); f++) {
      while (t.length && t[0] <= f / 60 + 1e-6) await still(`${tag}${t.shift().toFixed(2)}`);
      if (until && !t.length && (await page.evaluate(until))) return;
      if (film && frame++ % 2 === 0) await page.screenshot({ path: join(frames, `f${String(Math.floor(frame / 2)).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 });
      await step();
    }
  };
  if (film) await run(0.8, 'b');
  await page.evaluate(() => { const L = window.lab; L.spells.select(L.keyIndex('rose')); L.spells.press(); });
  await run(0.95, 'g', list('g')); await page.evaluate(() => window.lab.spells.release());
  const a = list('a'), s = list('s'), r = list('r');
  await run(Math.max(2.35, ...a), 'a', a, () => window.lab.rose.phase === 'stand');
  await run(Number(flag('wait', 1.2)), 's', s);
  if (r.length || film) {
    await page.evaluate(() => window.lab.spells.press()); await run(1.25, 'd', list('d')); await page.evaluate(() => window.lab.spells.release());
    const t0 = Date.now(); await run(film ? Number(flag('seconds', 18)) : Math.max(...r) + 0.02, 'r', r); void t0;
  }
  console.log(JSON.stringify(await page.evaluate(() => { const R = window.lab.rose, i = window.lab.renderer.info; return { phase: R.phase, t: +R.t.toFixed(2), counts: R.counts, hosts: R.hosts, centre: R.centre.toArray().map((x) => +x.toFixed(1)), heart: R.heart.toArray().map((x) => +x.toFixed(1)), calls: i.render.calls, tris: i.render.triangles }; })));
  let wav = null;
  if (sound) { const w = await page.evaluate(() => window.lab.sound.finish()); wav = join(out, `${name}.wav`); writeFileSync(wav, Buffer.from(w.wav, 'base64')); console.log('peak', w.peak.toFixed(3)); }
  if (film) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(frames, 'f%04d.jpg'), ...(wav ? ['-i', wav, '-c:a', 'aac', '-b:a', '256k', '-shortest'] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', resolve(here, film)]); console.log('wrote', film); }
  for (const m of made) console.log(m);
  if (problems.length) { console.log('problems:\n' + [...new Set(problems)].slice(0, 8).join('\n')); }
} catch (e) { failed = true; console.log('FAILED:', e.message.slice(0, 900)); } finally { await browser.close(); server.close(); try { rmdirSync(lock); } catch { /* gone */ } }
process.exit(failed ? 1 : 0);
