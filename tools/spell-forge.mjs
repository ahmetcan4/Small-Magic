// Spell Forge's proof (.agents/skills/spell-forge): one spell cast in the built page (dist/), headless, and everything a
// council needs to judge it from where a player stands. It writes to shots/forge/<key>/<label>/:
//   film.mp4 (with its sound), keyframes key-NN.png and keyframes.jpg, impact-*.png (frames round the loudest blow,
//   found from the sound), strip.jpg (four frames a second), sound.wav, sound-spectrum.png, sound-wave.png,
//   report.json and report.md (every gate, and the highest score the evidence allows: `ceiling`).
//
//   CHROME=... node tools/with-chrome-lock.mjs node tools/spell-forge.mjs --spell <key> [options]
//
// Passes (--passes, all by default):
//   film    the clock stepped at 60 Hz from the gameplay camera (third person, as a player sees it): frames piped to
//           ffmpeg, keyframes at --marks, the sound worked out offline and laid on the film, the CPU time of each
//           frame, and any shader linked after the first press (a hitch a player would feel)
//   parity  the same cast stepped at each rate in --hz (60 is the reference; `jitter` is uneven frames between 1/240
//           and 1/30 s): when each state changes, how every number the spell exposes moves, and when its loudest blow
//           is heard, compared with 60 Hz. A spell written against `dt` gives the same answer at every rate
//   perf    in real time, frames not held to the screen (headless, vsync off, no frame limit; --headed for a real window
//           at the monitor's rate), quality pinned high and the picture at full size: frame times before, during and
//           after the cast, the CPU per frame, the card's time, long tasks, shaders linked, memory taken
//   leak    cast and let finish, twice; R (lab.reset) in the gathering and just after release; another spell taken up
//           mid-cast: after each, nothing of it is left drawn, sounding, darkening the picture or bending the view
//
// Options:
//   --spell key            the spell's key (ALL_SPELLS in src/spells.js)
//   --hold s               how long the button is held (2)
//   --casts "k,hold,at;…"  several presses (key, seconds held, start s): a spell cast in stages. Overrides --hold
//   --seconds s            how long from the first press to film and measure (10)
//   --settle s             leak pass: how long to wait after `seconds` for the aftermath to end (8)
//   --marks "t:name,…"     keyframes at these times (s after the first press). Default: eight, evenly
//   --at "x,z,fx,fz"       stand at (x, z) facing (fx, fz)          --pitch p   the look's pitch (0.2)
//   --setup "js"           run once in the page before the cast (`L` is window.lab; may be async)
//   --each "js"            run in the page before every frame (`L`)
//   --probe "js"           an expression of `L` giving {name: number|string} to sample besides the defaults
//   --module name          the lab handle holding the spell's state (default: by key; explosion→blast, singularity→hole,
//                          tornado→twister, king→kings, colossus→giant)
//   --ignore a,b           probe fields left out of the parity verdict (deliberately random ones: a shake, a flicker)
//   --hz 60,144,240,jitter  parity rates (each at most 360: the offline sound is suspended a quantum at a time)
//   --passes film,parity,perf,leak      --size 1280x720 (film)      --fps 60|30 (film)
//   --query "a&b"          more address flags (boss=orvane, q=low, ...)            --clean   no HUD (?shot)
//   --label name           the output folder (a timestamp)                         --headed  perf in a real window
// Exit: 0 every gate passed, 2 a gate failed (see report.md), 1 the run itself failed.
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { extname, join, normalize, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const has = (name) => args.includes(`--${name}`);
const key = flag('spell');
if (!key) { console.log('usage: node tools/spell-forge.mjs --spell <key> [--hold s] [--seconds s] [--marks "t:name,..."] (see the head of this file)'); process.exit(1); }

// ---------------------------------------------------------------- what is asked
const ALIAS = { explosion: 'blast', singularity: 'hole', tornado: 'twister', king: 'kings', colossus: 'giant' };
const seconds = Number(flag('seconds', 10)), settle = Number(flag('settle', 8)), fps = Number(flag('fps', 60));
const casts = flag('casts') ? flag('casts').split(';').filter(Boolean).map((c) => { const [k, h, a] = c.split(','); return [k.trim(), Number(h), Number(a ?? 0)]; }) : [[key, Number(flag('hold', 2)), 0]];
const firstHold = casts[0][1];
const marks = flag('marks') ? flag('marks').split(',').filter(Boolean).map((m) => { const [t, n] = m.split(':'); return [Number(t), (n ?? `t${t}`).trim()]; }) : Array.from({ length: 8 }, (_, i) => [+(((i + 0.5) * seconds) / 8).toFixed(2), `t${(((i + 0.5) * seconds) / 8).toFixed(2)}`]);
marks.sort((a, b) => a[0] - b[0]);
const at = flag('at') ? flag('at').split(',').map(Number) : null;
const pitch = flag('pitch') != null ? Number(flag('pitch')) : 0.2;
const passes = new Set(flag('passes', 'film,parity,perf,leak').split(','));
const rates = flag('hz', '60,144,240,jitter').split(',').map((r) => (r === 'jitter' ? r : Number(r))).filter((r) => r === 'jitter' || (r >= 20 && r <= 360));
if (!rates.includes(60)) rates.unshift(60);
const ignore = new Set((flag('ignore', '') || '').split(',').filter(Boolean));
const [width, height] = flag('size', '1280x720').split('x').map(Number);
const query = flag('query', '');
const label = flag('label', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'));
const out = resolve(here, 'shots/forge', key, label);
mkdirSync(out, { recursive: true });
const init = { at, pitch, module: flag('module', ALIAS[key] ?? key), probe: flag('probe', null), each: flag('each', null), casts };
const setup = flag('setup', null);
const rel = (p) => relative(here, p).replace(/\\/g, '/');
const r2 = (v, d = 2) => (Number.isFinite(v) ? +(+v).toFixed(d) : v);

// (a film of an old build is not evidence: say so loudly)
{
  const built = existsSync(join(here, 'dist/index.html')) ? statSync(join(here, 'dist/index.html')).mtimeMs : 0;
  let newest = 0;
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else newest = Math.max(newest, statSync(p).mtimeMs); } };
  walk(join(here, 'src'));
  if (!built) { console.log('no dist/: run `npm run build` first'); process.exit(1); }
  if (newest > built) console.log(`WARNING: src/ changed after dist/ was built (${((newest - built) / 60000).toFixed(1)} min): run \`npm run build\`, or this is evidence about old code`);
}

// ---------------------------------------------------------------- the page, served
const root = resolve(here, 'dist');
const types = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const GPU_ARGS = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu', '--force_high_performance_gpu'];
const SEED = () => { let s = 20261209; Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// what runs in the page: the plan of presses, the input held still, and the probe
const HELPERS = `(() => {
  const L = window.lab;
  const still = () => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, sink: false, dash: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0 });
  const POST = ['uDoom', 'uGloom', 'uWhite', 'uInk', 'uAberr', 'uBlaze', 'uHeat'];
  const F = window.__forge = {
    plan: [], cur: { i: 0 }, mod: null, probeFn: null, eachFn: null, o: null,
    init(o) {
      F.o = o;
      L.setInput(() => still());
      L.third = true;
      if (o.at) L.teleport(...o.at);
      if (o.pitch != null) L.follow.pitch = o.pitch;
      F.mod = L[o.module] ?? null;
      F.probeFn = o.probe ? new Function('L', 'return (' + o.probe + ');') : null;
      F.eachFn = o.each ? new Function('L', o.each) : null;
      F.plan = [];
      for (const [k, hold, at] of o.casts) {
        const i = L.keyIndex(k);
        if (i < 0) throw new Error('spell "' + k + '" is not in this load (SPELLS in src/spells.js; a Boss Mode load carries fewer)');
        F.plan.push([at, 'down', i], [at + hold, 'up', i]);
      }
      F.plan.sort((a, b) => a[0] - b[0]);
      F.cur = { i: 0 };
    },
    /** Presses and releases due by time t (s after the first press). */
    due(t) { while (F.cur.i < F.plan.length && F.plan[F.cur.i][0] <= t + 1e-6) { const [, what, i] = F.plan[F.cur.i++]; if (what === 'down') { L.spells.select(i); L.spells.press(); } else L.spells.release(); } },
    /** Every number, flag and short string the spell's own handle exposes, the post pass's channels, and the eye. */
    probe() {
      const o = {}, m = F.mod;
      if (m && typeof m === 'object') {
        let n = 0;
        for (const k of Object.keys(m)) {
          if (++n > 80) break;
          let v; try { v = m[k]; } catch { continue; }
          if (typeof v === 'number') o[k] = Number.isFinite(v) ? v : 'NaN';
          else if (typeof v === 'string' && v.length < 40) o[k] = v;
          else if (typeof v === 'boolean') o[k] = v ? 1 : 0;
        }
      }
      const U = L.post.uniforms;
      for (const u of POST) if (U[u] && typeof U[u].value === 'number') o['post.' + u.slice(1).toLowerCase()] = U[u].value;
      o['camera.fov'] = L.camera.fov; o['camera.y'] = L.camera.position.y;
      if (F.probeFn) { try { Object.assign(o, F.probeFn(L)); } catch (e) { o['probe.error'] = String(e.message).slice(0, 38); } }
      return o;
    },
    /** What is drawn, sounding and laid over the picture now (for the leak pass). */
    snap() {
      const shown = new Set();
      L.scene.traverse((o) => { if (o.visible && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { let v = true; for (let p = o.parent; p; p = p.parent) if (!p.visible) { v = false; break; } if (v) shown.add(o); } });
      const m = L.renderer.info.memory, U = L.post.uniforms, post = {};
      for (const u of POST) if (U[u] && typeof U[u].value === 'number') post[u] = U[u].value;
      const nan = [];
      for (const [k, u] of Object.entries(L.air.uniforms)) { const v = u.value; if (typeof v === 'number' && !Number.isFinite(v)) nan.push(k); else if (v && typeof v === 'object' && 'x' in v) for (const c of ['x', 'y', 'z', 'w']) if (c in v && !Number.isFinite(v[c])) nan.push(k + '.' + c); }
      let objects = 0; L.scene.traverse(() => objects++);
      const st = L.sound?.stats ?? {};
      return { shown, objects, geometries: m.geometries, textures: m.textures, programs: L.renderer.info.programs?.length ?? 0, fx: L.fx?.count ?? 0, voices: st.voices ?? 0, lanes: st.lanes ?? 0, post, fov: L.camera.fov, busy: L.spells.busy ?? 0, nan, probe: F.probe() };
    },
  };
})()`;

async function openPage(browser, q, { viewport = { width, height } } = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const problems = [];
  page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && /WebGL|shader|GL_|program|THREE/i.test(t))) problems.push(`${m.type()}: ${t.slice(0, 500)}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}\n${(e.stack ?? '').split('\n').slice(1, 4).join('\n')}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url().replace(base, '')}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url().replace(base, '')}`); });
  await page.addInitScript(SEED);
  await page.goto(`${base}?${q}`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
  await page.evaluate(HELPERS);
  return { page, problems };
}
const runSetup = async (page) => { if (setup) await page.evaluate(`(async (L) => { ${setup} })(window.lab)`); };
const ff = (a, opts = {}) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'error', ...a], { encoding: 'utf8', ...opts }); if (r.status !== 0) throw new Error(`ffmpeg ${a.join(' ').slice(0, 200)}: ${(r.stderr || '').slice(0, 400)}`); return r; };
const ffTry = (a) => { try { ff(a); return true; } catch (e) { console.log(`  (${e.message.split('\n')[0].slice(0, 160)})`); return false; } };

// ---------------------------------------------------------------- the sound, read
function readWav(buf) {
  let p = 12, fmt = null, data = null;
  while (p + 8 <= buf.length) { const id = buf.toString('ascii', p, p + 4), n = buf.readUInt32LE(p + 4); if (id === 'fmt ') fmt = { ch: buf.readUInt16LE(p + 10), rate: buf.readUInt32LE(p + 12) }; if (id === 'data') { data = buf.subarray(p + 8, p + 8 + n); break; } p += 8 + n + (n & 1); }
  const ch = fmt.ch, n = Math.floor(data.length / (2 * ch)), L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { L[i] = data.readInt16LE(i * 2 * ch) / 32768; R[i] = ch > 1 ? data.readInt16LE(i * 2 * ch + 2) / 32768 : L[i]; }
  return { rate: fmt.rate, L, R, n };
}
const dB = (p) => 10 * Math.log10(p + 1e-12);
/** Mean power in windows of `win` s, both channels. */
function envelope(w, win = 0.01) {
  const k = Math.max(1, Math.round(w.rate * win)), m = Math.floor(w.n / k), e = new Float64Array(m);
  for (let j = 0; j < m; j++) { let s = 0; for (let i = j * k; i < (j + 1) * k; i++) s += (w.L[i] * w.L[i] + w.R[i] * w.R[i]) / 2; e[j] = s / k; }
  return e;
}
/** A 4th-order low-pass (two RBJ biquads), mono. */
function lowpass(w, f = 90) {
  const out = new Float32Array(w.n), Q = 0.7071, w0 = (2 * Math.PI * f) / w.rate, al = Math.sin(w0) / (2 * Q), c = Math.cos(w0), a0 = 1 + al;
  const b0 = (1 - c) / 2 / a0, b1 = (1 - c) / a0, b2 = b0, a1 = (-2 * c) / a0, a2 = (1 - al) / a0;
  for (let i = 0; i < w.n; i++) out[i] = (w.L[i] + w.R[i]) / 2;
  for (let pass = 0; pass < 2; pass++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < w.n; i++) { const x = out[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; } }
  return out;
}
/** Where sound jumps up (10 ms windows): rises of 9 dB over the 50 ms before, above -38 dBFS; and the blow, the onset with the most power after it. */
function onsets(e, win = 0.01) {
  const list = [];
  for (let i = 6; i < e.length - 1; i++) {
    let b = 0; for (let j = i - 6; j < i - 1; j++) b += e[j]; b /= 5;
    const rise = dB(e[i]) - dB(b);
    if (rise > 9 && dB(e[i]) > -38 && (!list.length || i - list[list.length - 1].i > 8)) { let p = 0; for (let j = i; j < Math.min(e.length, i + 15); j++) p += e[j]; list.push({ i, t: r2(i * win, 3), rise: r2(rise, 1), level: r2(dB(p / 15), 1) }); }
  }
  const blow = list.reduce((m, o) => (!m || o.level > m.level ? o : m), null);
  return { list, blow };
}
function analyseSound(file, until) {
  const w = readWav(readFileSync(file)), win = 0.01, e = envelope(w, win), n = Math.min(e.length, Math.round(until / win));
  let clipped = 0, peak = 0;
  for (let i = 0; i < w.n; i++) { const a = Math.max(Math.abs(w.L[i]), Math.abs(w.R[i])); peak = Math.max(peak, a); if (a >= 0.9993) clipped++; }
  let quiet = 0; for (let i = 0; i < n; i++) if (dB(e[i]) < -60) quiet++;
  const { list, blow } = onsets(e.subarray(0, n), win);
  const res = { seconds: r2(w.n / w.rate), peakDb: r2(dB(peak * peak), 2), clipped, silentShare: r2(quiet / Math.max(1, n)), onsets: list.slice(0, 24), blow: blow ? { t: blow.t, level: blow.level } : null };
  const mean = (a, b) => { let s = 0, c = 0; for (let i = Math.max(0, a); i < Math.min(e.length, b); i++) { s += e[i]; c++; } return c ? s / c : 0; };
  if (blow) {
    const i = blow.i;
    // the vacuum: the quietest 60 ms in the half second before the blow, against the second before that
    let vac = Infinity, vacT = null;
    // (levels floored at -90 dBFS: digital silence is as deep a vacuum as there is, not "111 dB")
    for (let j = i - 50; j <= i - 9; j++) { if (j < 0) continue; const m = Math.max(-90, dB(mean(j, j + 6))); if (m < vac) { vac = m; vacT = j * win; } }
    const ctx = Math.max(-90, dB(mean(i - 150, i - 50)));
    res.vacuum = { depthDb: Number.isFinite(vac) ? r2(ctx - vac, 1) : null, at: r2(vacT, 3), before: r2(ctx, 1), quietest: r2(vac, 1), silent: vac <= -89.9, buildUp: ctx > -45 };
    // the weight under it: sub (under 90 Hz) against all of it, in the 400 ms from the blow
    const sub = lowpass(w), k = Math.round(w.rate * win);
    let s = 0, f = 0; for (let j = i * k; j < Math.min(w.n, (i + 40) * k); j++) { s += sub[j] * sub[j]; f += (w.L[j] * w.L[j] + w.R[j] * w.R[j]) / 2; }
    res.subShareDb = r2(dB(s) - dB(f), 1);
    // the tail: how long until the level (smoothed over 300 ms) is 30 dB under the blow's
    const top = dB(mean(i, i + 15));
    let tail = null; for (let j = i + 15; j < e.length; j += 5) if (dB(mean(j, j + 30)) < top - 30) { tail = r2((j - i) * win, 2); break; }
    res.tailS = tail ?? r2((e.length - i) * win, 2);
    res.tailOpen = tail == null;
  }
  // loudness and true peak (EBU R128)
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const sum = (r.stderr || '').split('Summary:').pop();
  const num = (re) => { const m = sum.match(re); return m ? Number(m[1]) : null; };
  res.lufs = num(/I:\s+(-?[\d.]+|-inf) LUFS/); res.lra = num(/LRA:\s+(-?[\d.]+) LU/); res.truePeakDb = num(/True peak:\s+Peak:\s+(-?[\d.]+|-inf) dBFS/);
  // loudness second by second (dB, mean power)
  res.perSecond = Array.from({ length: Math.ceil(until) }, (_, s) => r2(dB(mean(s * 100, (s + 1) * 100)), 1));
  return { res, env: e };
}

// ---------------------------------------------------------------- the passes
const report = { spell: key, label, when: new Date().toISOString(), casts, seconds, marks, problems: {}, caps: [] };
report.warnings = [];
const cap = (score, why) => report.caps.push({ score, why });
const warn = (why) => report.warnings.push(why);
const allProblems = (name, list) => { const u = [...new Set(list)]; report.problems[name] = u.slice(0, 20); if (u.some((p) => /^(pageerror|error)/.test(p))) cap(5, `console/page errors in the ${name} pass`); };

async function filmPass(browser) {
  console.log(`film: ${seconds} s at 60 Hz, ${fps} fps, ${width}x${height}, gameplay camera`);
  const { page, problems } = await openPage(browser, `capture&nopad&sound=${seconds + 2}${has('clean') ? '&shot' : ''}&${query}`);
  await page.evaluate((o) => { window.__forge.init(o); window.lab.step(1 / 60, 20); }, init);
  await runSetup(page);
  const silent = join(out, 'film-silent.mp4');
  const enc = spawn('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', silent], { stdio: ['pipe', 'ignore', 'inherit'] });
  const encoded = new Promise((r) => enc.on('exit', (c) => r(c)));
  const write = (buf) => new Promise((r) => (enc.stdin.write(buf) ? r() : enc.stdin.once('drain', r)));
  const N = Math.round(seconds * 60), every = Math.max(1, Math.round(60 / fps)), timeline = [], frames = [], keys = [];
  let m = 0;
  for (let f = 0; f < N; f++) {
    const r = await page.evaluate(async ([t, dt]) => {
      const F = window.__forge, L = window.lab;
      F.due(t); F.eachFn?.(L);
      const p0 = L.renderer.info.programs?.length ?? 0, s = performance.now();
      L.step(dt, 1);
      const ms = performance.now() - s;
      if (L.sound) await L.sound.advance(dt);
      return { ms, linked: (L.renderer.info.programs?.length ?? 0) - p0, p: F.probe() };
    }, [f / 60, 1 / 60]);
    const t = (f + 1) / 60;
    frames.push({ t, ms: r.ms, linked: r.linked });
    timeline.push([t, r.p]);
    if ((f + 1) % every === 0) await write(await page.screenshot({ type: 'jpeg', quality: 92 }));
    while (m < marks.length && marks[m][0] <= t + 1e-6) { const file = join(out, `key-${String(m + 1).padStart(2, '0')}.png`); await page.screenshot({ path: file }); keys.push({ n: m + 1, t: r2(t, 3), name: marks[m][1], file: rel(file) }); m++; }
    if (f % 120 === 0) process.stdout.write(`  ${t.toFixed(1)} s\r`);
  }
  enc.stdin.end();
  if ((await encoded) !== 0) throw new Error('ffmpeg could not write the film');
  const snd = await page.evaluate(async () => (window.lab.sound ? window.lab.sound.finish() : null));
  const wav = join(out, 'sound.wav');
  if (snd) writeFileSync(wav, Buffer.from(snd.wav, 'base64'));
  await page.close();
  const film = join(out, 'film.mp4');
  if (snd) ff(['-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', film]); else ff(['-i', silent, '-c', 'copy', film]);
  rmSync(silent, { force: true });
  // contact sheets: the keyframes, and four frames a second of the whole
  if (keys.length) ffTry(['-i', join(out, 'key-%02d.png'), '-vf', `scale=480:-2,tile=4x${Math.ceil(keys.length / 4)}:padding=4:color=black`, '-frames:v', '1', '-update', '1', join(out, 'keyframes.jpg')]);
  ffTry(['-i', film, '-vf', `fps=4,scale=320:-2,tile=8x${Math.ceil((seconds * 4) / 8)}:padding=2:color=black`, '-frames:v', '1', '-update', '1', join(out, 'strip.jpg')]);
  // the frames' own cost (CPU, stepped: the card's time is the perf pass's)
  const ms = frames.map((x) => x.ms).sort((a, b) => a - b), q = (p) => ms[Math.min(ms.length - 1, Math.floor(p * (ms.length - 1)))];
  const linkedAt = frames.filter((x) => x.linked > 0).map((x) => ({ t: r2(x.t, 3), programs: x.linked }));
  report.film = { file: rel(film), fps, size: `${width}x${height}`, keyframes: keys, stepCpuMs: { p50: r2(q(0.5)), p95: r2(q(0.95)), max: r2(ms[ms.length - 1]) }, shadersLinkedMidCast: linkedAt, timeline: summarise(timeline) };
  // (?capture does not warm the card as a played load does, so links here are only a hint: the perf pass is the judge)
  if (linkedAt.length) warn(`stepped capture linked ${linkedAt.reduce((s, x) => s + x.programs, 0)} shader(s) after the first press (first at ${linkedAt[0].t} s). ?capture skips the warm-up, so this is a hint; the perf pass's count in real time is the verdict`);
  // the sound
  if (snd) {
    console.log('sound: analysing');
    const { res } = analyseSound(wav, seconds);
    res.file = rel(wav); res.finishPeak = r2(snd.peak, 3);
    ffTry(['-i', wav, '-lavfi', 'showspectrumpic=s=1600x600:legend=1:scale=log:fscale=log:stop=16000', join(out, 'sound-spectrum.png')]) || ffTry(['-i', wav, '-lavfi', 'showspectrumpic=s=1600x600:legend=1', join(out, 'sound-spectrum.png')]);
    ffTry(['-i', wav, '-lavfi', 'showwavespic=s=1600x240:split_channels=1:colors=#e8c070|#70b0e8', join(out, 'sound-wave.png')]);
    report.sound = res;
    if (res.silentShare > 0.9 || res.lufs == null || res.lufs < -50) cap(4, `the cast is all but silent (integrated ${res.lufs} LUFS, ${Math.round(res.silentShare * 100)}% under -60 dBFS)`);
    if (res.clipped > 0 || (res.truePeakDb != null && res.truePeakDb > -0.3) || snd.peak > 1.001) cap(7, `the sound clips (${res.clipped} samples at full scale, true peak ${res.truePeakDb} dBTP, mix peak ${r2(snd.peak, 3)})`);
    if (res.blow && res.vacuum?.buildUp && res.vacuum.depthDb < 6) cap(8.5, `no vacuum before the blow at ${res.blow.t} s (the quietest 60 ms before it is only ${res.vacuum.depthDb} dB under the build-up)`);
    if (res.blow && res.subShareDb < -20) cap(8.5, `the blow at ${res.blow.t} s has no weight under it (sub under 90 Hz is ${res.subShareDb} dB of the whole)`);
    if (res.blow && res.tailS < 1.2) cap(8.5, `the aftermath dies in ${res.tailS} s (30 dB down): no lingering tail`);
    if (res.truePeakDb != null && res.truePeakDb > -1 && res.truePeakDb <= -0.3) warn(`true peak ${res.truePeakDb} dBTP is above the -1 dBTP target (audio-score.md)`);
    if (res.lufs != null && res.lufs > -12) warn(`integrated ${res.lufs} LUFS is hotter than the -16..-12 target: size should come from contrast, not level`);
    if (res.blow && res.vacuum && !res.vacuum.buildUp) warn('there is little sound before the blow to fall silent out of: the build-up is missing or very quiet');
    // the frames round the blow, from the film (the picture's frame k is at (k+1)/fps; the sound's lead is ~6 ms)
    if (res.blow) {
      const pick = [[-6, 'pre6'], [-2, 'pre2'], [0, 'hit'], [2, 'post2'], [6, 'post6'], [15, 'post15']];
      report.film.impactFrames = [];
      for (const [d, name] of pick) {
        const tt = Math.max(0, res.blow.t + d / fps - 1 / fps), file = join(out, `impact-${name}.png`);
        if (ffTry(['-ss', tt.toFixed(4), '-i', film, '-frames:v', '1', '-update', '1', file])) report.film.impactFrames.push({ name, t: r2(tt + 1 / fps, 3), file: rel(file) });
      }
    }
  }
  allProblems('film', problems);
}

/** States as they changed, and each number's range and when it peaked (60 Hz reference, for the blueprint). */
function summarise(timeline) {
  const changes = {}, nums = {};
  let prev = {};
  for (const [t, p] of timeline) {
    for (const [k, v] of Object.entries(p)) {
      if (typeof v === 'string') { if (prev[k] !== v) (changes[k] ??= []).push([r2(t, 3), v]); }
      else { const n = (nums[k] ??= { min: v, max: v, maxAt: t, first: v }); if (v < n.min) n.min = v; if (v > n.max) { n.max = v; n.maxAt = t; } n.last = v; }
    }
    prev = p;
  }
  const moved = Object.fromEntries(Object.entries(nums).filter(([, n]) => Math.abs(n.max - n.min) > 1e-4).map(([k, n]) => [k, { min: r2(n.min, 3), max: r2(n.max, 3), peakAt: r2(n.maxAt, 3), first: r2(n.first, 3), last: r2(n.last, 3) }]));
  return { states: changes, moved };
}

async function parityRun(browser, rate) {
  const { page, problems } = await openPage(browser, `capture&nopad&shot&sound=${seconds + 2}&${query}`, { viewport: { width: 640, height: 360 } });
  await page.evaluate((o) => { window.__forge.init(o); window.lab.step(1 / 60, 20); }, init);
  await runSetup(page);
  const r = await page.evaluate(async ([rate, seconds]) => {
    const F = window.__forge, L = window.lab;
    L.skipDraw = true;
    let s = 99; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const changes = {}, samples = [], DT = 1 / 60;
    let t = 0, prev = F.probe(), next = DT, frames = 0, longest = 0;
    while (t < seconds - 1e-9) {
      const dt = rate === 'jitter' ? 1 / 240 + rnd() * (1 / 30 - 1 / 240) : 1 / rate;
      F.due(t); F.eachFn?.(L);
      L.step(dt, 1);
      if (L.sound) await L.sound.advance(dt);
      const t1 = t + dt, p = F.probe();
      frames++; longest = Math.max(longest, dt);
      for (const k in p) if (typeof p[k] === 'string' && p[k] !== prev[k]) (changes[k] ??= []).push([t1, prev[k] ?? null, p[k]]);
      // (numbers sampled every 1/60 s, between this frame and the last in a straight line)
      while (next <= t1 + 1e-9) {
        const u = (next - t) / dt, row = { t: next };
        for (const k in p) if (typeof p[k] === 'number') row[k] = typeof prev[k] === 'number' ? prev[k] + (p[k] - prev[k]) * u : p[k];
        samples.push(row); next += DT;
      }
      prev = p; t = t1;
    }
    L.skipDraw = false;
    const snd = L.sound ? await L.sound.finish() : null;
    return { changes, samples, frames, longest, wav: snd?.wav ?? null };
  }, [rate, seconds]);
  await page.close();
  return { ...r, problems };
}

async function parityPass(browser) {
  const runs = {};
  for (const rate of rates) { console.log(`parity: ${rate === 'jitter' ? 'uneven frames' : rate + ' Hz'}`); runs[rate] = await parityRun(browser, rate); }
  const ref = runs[60], refEnv = ref.wav ? envelope(readWav(Buffer.from(ref.wav, 'base64'))) : null, refBlow = refEnv ? onsets(refEnv.subarray(0, Math.round(seconds / 0.01))).blow : null;
  const result = {};
  let worst = 'ok';
  for (const rate of rates) {
    if (rate === 60) continue;
    const run = runs[rate], step = rate === 'jitter' ? 1 / 30 : 1 / rate, tol = 1 / 60 + step + 0.002, rep = { states: [], numbers: [], sound: null, frames: run.frames };
    // the states: the same ones, in the same order, at the same times
    for (const k of new Set([...Object.keys(ref.changes), ...Object.keys(run.changes)])) {
      if (ignore.has(k)) continue;
      const a = ref.changes[k] ?? [], b = run.changes[k] ?? [], seqA = a.map((c) => c[2]).join('>'), seqB = b.map((c) => c[2]).join('>');
      if (seqA !== seqB) { rep.states.push({ field: k, bad: true, why: `went ${seqB || '(nowhere)'} where 60 Hz went ${seqA || '(nowhere)'}` }); continue; }
      const drift = a.map((c, i) => ({ to: c[2], at60: r2(c[0], 3), here: r2(b[i][0], 3), off: r2(b[i][0] - c[0], 4) }));
      const bad = drift.filter((d) => Math.abs(d.off) > tol);
      if (bad.length) rep.states.push({ field: k, bad: true, why: `${bad.length} change(s) late or early by more than ${r2(tol * 1000, 1)} ms`, drift: bad.slice(0, 6) });
    }
    // the numbers: how far each wanders from the 60 Hz curve, as a share of how far that curve moves
    const n = Math.min(ref.samples.length, run.samples.length);
    for (const k of Object.keys(ref.samples[0] ?? {})) {
      if (k === 't' || ignore.has(k)) continue;
      let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const v = ref.samples[i][k]; if (v < lo) lo = v; if (v > hi) hi = v; }
      const range = hi - lo; if (!(range > 1e-5)) continue;
      const errs = []; for (let i = 0; i < n; i++) { const a = ref.samples[i][k], b = run.samples[i][k]; if (typeof a === 'number' && typeof b === 'number') errs.push(Math.abs(a - b) / range); }
      errs.sort((x, y) => x - y);
      const p90 = errs[Math.floor(0.9 * (errs.length - 1))] ?? 0, max = errs[errs.length - 1] ?? 0;
      if (p90 > 0.05) rep.numbers.push({ field: k, bad: p90 > 0.08, p90: r2(p90, 3), max: r2(max, 3), range: r2(range, 3) });
    }
    rep.numbers.sort((a, b) => b.p90 - a.p90);
    // the sound: its blow heard at the same moment, and its shape over time alike
    if (run.wav && refEnv) {
      const env = envelope(readWav(Buffer.from(run.wav, 'base64'))), m = Math.min(env.length, refEnv.length, Math.round(seconds / 0.01));
      const blow = onsets(env.subarray(0, m)).blow;
      const xa = [], xb = []; for (let i = 0; i < m; i++) { xa.push(Math.max(-70, dB(refEnv[i]))); xb.push(Math.max(-70, dB(env[i]))); }
      const mu = (a) => a.reduce((s, v) => s + v, 0) / a.length, ma = mu(xa), mb = mu(xb);
      let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < m; i++) { sab += (xa[i] - ma) * (xb[i] - mb); saa += (xa[i] - ma) ** 2; sbb += (xb[i] - mb) ** 2; }
      const corr = sab / Math.sqrt(saa * sbb + 1e-12), off = refBlow && blow ? blow.t - refBlow.t : null;
      rep.sound = { blowAt60: refBlow?.t ?? null, blowHere: blow?.t ?? null, offMs: off == null ? null : r2(off * 1000, 1), envelopeCorr: r2(corr, 3), bad: (off != null && Math.abs(off) > tol + 0.005) || corr < 0.85 || (Boolean(refBlow) !== Boolean(blow)) };
    }
    const bad = rep.states.some((s) => s.bad) || rep.sound?.bad, soft = rep.numbers.some((x) => x.bad);
    rep.verdict = bad ? 'FAIL' : soft ? 'DRIFT' : 'ok';
    if (rep.verdict === 'FAIL') worst = 'FAIL'; else if (rep.verdict === 'DRIFT' && worst === 'ok') worst = 'DRIFT';
    result[rate] = rep;
  }
  for (const rate of rates) allProblems(`parity ${rate}`, runs[rate].problems);
  report.parity = { reference: 60, rates, ignore: [...ignore], verdict: worst, byRate: result, statesAt60: Object.fromEntries(Object.entries(ref.changes).map(([k, v]) => [k, v.map((c) => [r2(c[0], 3), c[2]])])) };
  if (worst === 'FAIL') cap(6, 'timing depends on the frame rate (states or the blow land at different times, or in a different order: parity in report.md)');
  else if (worst === 'DRIFT') cap(7.5, 'numbers the spell drives drift with the frame rate (parity in report.md; --ignore a field only if it is meant to be random)');
}

async function perfPass() {
  const headed = has('headed');
  console.log(`perf: real time, ${headed ? 'a real window (vsync, the monitor\'s rate)' : 'headless, frames not held (vsync off, no frame limit)'}`);
  const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: !headed, args: [...GPU_ARGS, '--js-flags=--expose-gc', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', ...(headed ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const problems = [];
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`error: ${m.text().slice(0, 400)}`); });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    await page.addInitScript(SEED);
    await page.addInitScript(() => {
      // every frame's callbacks timed together; long tasks watched
      const P = (window.__pf = { on: false, frames: [], long: [], ts: -1, cpu: 0, gpu: [] });
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((ts) => {
        if (ts !== P.ts) { if (P.on && P.ts >= 0) P.frames.push({ ts: P.ts, cpu: P.cpu, heap: performance.memory?.usedJSHeapSize ?? 0, prog: window.lab?.renderer?.info.programs?.length ?? 0 }); P.ts = ts; P.cpu = 0; }
        const s = performance.now();
        try { cb(ts); } finally { P.cpu += performance.now() - s; }
      });
      try { new PerformanceObserver((l) => { if (P.on) for (const e of l.getEntries()) P.long.push({ at: e.startTime, ms: e.duration }); }).observe({ type: 'longtask', buffered: false }); } catch { /* not here */ }
      try { localStorage.setItem('small-magic.settings', JSON.stringify({ quality: 'high' })); } catch { /* none */ }
    });
    await page.goto(`${base}?nopad&q=high&sharp=1&${query}`);
    await page.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
    await page.evaluate(HELPERS);
    await page.evaluate(async (o) => {
      const L = window.lab; L.begin?.(); L.sound?.wake?.(); window.__forge.init(o);
      // the card's own time for the picture, where it can say
      const gl = L.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      if (ext) {
        const open = [], P = window.__pf, inner = L.post.render;
        L.post.render = function (...a) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); try { return inner.apply(this, a); } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push([q, P.ts]); while (open.length && gl.getQueryParameter(open[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [qq, ts] = open.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT) && P.on) P.gpu.push({ ts, ms: gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6 }); gl.deleteQuery(qq); } } };
      }
      await new Promise((r) => setTimeout(r, 5000)); // (the meadow settles: recordings decoded, the first frames built)
    }, init);
    await runSetup(page);
    const raw = await page.evaluate(async ([seconds, before, after]) => {
      const F = window.__forge, P = window.__pf, L = window.lab;
      window.gc?.(); window.gc?.();
      P.frames = []; P.long = []; P.gpu = []; P.on = true;
      const t0 = performance.now() + before * 1000;
      await new Promise((done) => { const go = () => { const t = (performance.now() - t0) / 1000; if (t >= 0) { F.due(t); F.eachFn?.(L); } if (t > seconds + after) return done(); requestAnimationFrame(go); }; requestAnimationFrame(go); });
      P.on = false;
      return { t0, frames: P.frames, long: P.long, gpu: P.gpu, card: (() => { const gl = L.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })(), size: [L.renderer.domElement.width, L.renderer.domElement.height] };
    }, [seconds, 3, 3]);
    await page.close();
    const fr = raw.frames.map((f, i, a) => (i ? { t: (f.ts - raw.t0) / 1000, ms: f.ts - a[i - 1].ts, cpu: f.cpu, heap: f.heap, prog: f.prog } : null)).filter(Boolean);
    const gpuBy = new Map(raw.gpu.map((g) => [g.ts, g.ms]));
    raw.frames.forEach((f) => { const x = fr.find((y) => Math.abs(y.t - (f.ts - raw.t0) / 1000) < 1e-6); if (x && gpuBy.has(f.ts)) x.gpu = gpuBy.get(f.ts); });
    const win = (a, b) => fr.filter((f) => f.t >= a && f.t < b);
    const stats = (F) => {
      if (!F.length) return null;
      const ms = F.map((f) => f.ms).sort((x, y) => x - y), q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * (a.length - 1)))], mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
      const worst = ms.slice(Math.floor(ms.length * 0.99)), cpu = F.map((f) => f.cpu).sort((x, y) => x - y), gpu = F.filter((f) => f.gpu != null).map((f) => f.gpu).sort((x, y) => x - y);
      let alloc = 0, gcs = 0; for (let i = 1; i < F.length; i++) { const d = F[i].heap - F[i - 1].heap; if (d < -262144) gcs++; else if (d > 0) alloc += d; }
      const secs = F.reduce((s, f) => s + f.ms, 0) / 1000;
      return { frames: F.length, fps: r2(1000 / mean(ms), 1), low1: r2(1000 / mean(worst), 1), p50: r2(q(ms, 0.5)), p95: r2(q(ms, 0.95)), p99: r2(q(ms, 0.99)), max: r2(ms[ms.length - 1]), cpu50: r2(q(cpu, 0.5)), cpu95: r2(q(cpu, 0.95)), cpuMax: r2(cpu[cpu.length - 1]), gpu50: gpu.length ? r2(q(gpu, 0.5)) : null, gpu95: gpu.length ? r2(q(gpu, 0.95)) : null, gpuMax: gpu.length ? r2(gpu[gpu.length - 1]) : null, allocMBs: r2(alloc / 1048576 / Math.max(0.001, secs)), gcs, programs: F[F.length - 1].prog - F[0].prog };
    };
    const before = stats(win(-3, 0)), during = stats(win(0, seconds)), after = stats(win(seconds, seconds + 3));
    const spikeAt = Math.max(2 * (before?.p50 ?? 16), 1.5 * (before?.p99 ?? 16));
    const spikes = win(0, seconds).filter((f) => f.ms > spikeAt).map((f) => ({ t: r2(f.t, 3), ms: r2(f.ms), cpu: r2(f.cpu), gpu: f.gpu != null ? r2(f.gpu) : null })).slice(0, 12);
    const long = raw.long.map((l) => ({ t: r2((l.at - raw.t0) / 1000, 3), ms: r2(l.ms) })).filter((l) => l.t >= 0 && l.t < seconds);
    report.perf = { mode: headed ? 'headed (vsync)' : 'headless, uncapped', card: raw.card, size: raw.size.join('x'), before, during, after, spikeThresholdMs: r2(spikeAt), spikes, longTasks: long };
    if (during && before) {
      if (spikes.length) cap(7, `${spikes.length} frame-time spike(s) during the cast (over ${r2(spikeAt)} ms: 2x the idle median or 1.5x its p99), the worst ${Math.max(...spikes.map((s) => s.ms))} ms at ${spikes[0].t} s`);
      if (during.programs > 0) cap(7, `${during.programs} shader program(s) linked during the cast in real time`);
      const floor = Math.min(180, 0.75 * before.low1);
      if (during.low1 < floor) cap(7.5, `1% low during the cast is ${during.low1} fps, under ${r2(floor, 1)} (180, or 75% of the idle 1% low of ${before.low1})`);
      if (during.fps < 0.8 * before.fps) cap(8, `average fps fell ${Math.round(100 * (1 - during.fps / before.fps))}% during the cast (${before.fps} -> ${during.fps})`);
      if (after && after.p50 > 1.15 * before.p50 + 0.3) cap(7, `frames stay slower after the cast (median ${before.p50} -> ${after.p50} ms): something is still being drawn or worked`);
    }
    allProblems('perf', problems);
  } finally { await browser.close(); }
}

async function leakPass(browser) {
  console.log('leak: cast and finished twice, R mid-gathering and just after release, another spell taken up mid-cast');
  const total = 3 * (seconds + settle + 40) + 3 * (firstHold + 1.5 + settle + 20) + 12 * 2 + 20;
  const { page, problems } = await openPage(browser, `capture&nopad&shot&sound=${Math.ceil(total + 10)}&${query}`, { viewport: { width: 640, height: 360 } });
  const res = await page.evaluate(async ([o, seconds, settle, hold, setupSrc]) => {
    const F = window.__forge, L = window.lab;
    // (`cast`: the plan of presses runs; otherwise the world only goes on)
    const run = async (s, { act = null, cast = true } = {}) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { const t = i / 60; act?.(t); if (cast) F.due(t); F.eachFn?.(L); L.step(1 / 60, 1); if (L.sound) await L.sound.advance(1 / 60); } };
    const fresh = async () => { L.spells.release(); L.reset(); await run(1.5, { cast: false }); F.init(o); if (setupSrc) await (new Function('L', 'return (async () => {' + setupSrc + '})()'))(L); await run(0.5, { cast: false }); F.cur = { i: 0 }; };
    // (the fire a spell sets in the meadow burns on by its own rules: its glare, uHeat, is the world's, not the spell's)
    const WORLD = new Set(['uHeat']);
    const diff = (a, b, label) => {
      const extra = [...b.shown].filter((x) => !a.shown.has(x)).map((x) => (x.name || x.material?.type || x.type) + (x.geometry ? '/' + x.geometry.type : ''));
      const post = Object.keys(b.post).filter((k) => !WORLD.has(k) && Math.abs(b.post[k] - a.post[k]) > 0.02).map((k) => `${k} ${a.post[k].toFixed(3)} -> ${b.post[k].toFixed(3)}`);
      const states = Object.keys(b.probe).filter((k) => typeof b.probe[k] === 'string' && b.probe[k] !== a.probe[k]).map((k) => `${k} '${a.probe[k]}' -> '${b.probe[k]}'`);
      const out = { label, extra: [...new Set(extra)].slice(0, 12), extraCount: extra.length, post, states, fov: Math.abs(b.fov - a.fov) > 0.05 ? `${a.fov.toFixed(2)} -> ${b.fov.toFixed(2)}` : null, voices: b.voices - a.voices, fx: b.fx - a.fx, busy: b.busy, nan: b.nan, geometries: b.geometries - a.geometries, textures: b.textures - a.textures, objects: b.objects - a.objects, world: Object.fromEntries([...WORLD].filter((k) => k in b.post).map((k) => [k, +b.post[k].toFixed(3)])) };
      // (the meadow's own voices come and go, birds coming back after anything violent among them: a spell's are judged
      // against how far they drift with nothing cast at all, `drift`, measured first)
      out.voicesBad = out.voices > Math.max(6, drift + 6);
      out.bad = out.extraCount > 0 || post.length > 0 || states.length > 0 || Boolean(out.fov) || out.voicesBad || out.busy > 0 || b.nan.length > 0;
      return out;
    };
    // (at rest: every state the spell exposes is back to what it was before it was cast)
    const atRest = (a) => { const p = F.probe(); return Object.keys(a.probe).every((k) => typeof a.probe[k] !== 'string' || p[k] === a.probe[k]); };
    const finish = async (base, most = 40) => { let waited = 0; while (!atRest(base) && waited < most) { await run(1, { cast: false }); waited++; } return waited; };
    const snapDrawn = () => { L.skipDraw = false; L.step(1 / 60, 1); L.skipDraw = true; return F.snap(); };
    L.skipDraw = true;
    const outs = [];
    // the control: R, and the meadow left alone as long as a cast is watched, nothing cast
    let drift = 0;
    { await fresh(); const a = snapDrawn(); let most = 0; for (let s = 0; s < seconds + settle; s += 2) { await run(2, { cast: false }); most = Math.max(most, F.snap().voices - a.voices); } drift = most; }
    // finished, twice: what the second leaves that the first did not is kept for good. (A spell still going after
    // `seconds + settle` is given up to 40 s more to come to rest; how long it took is said.)
    await fresh(); const base = snapDrawn();
    await run(seconds + settle); const extra1 = await finish(base); const after1 = snapDrawn(); outs.push({ ...diff(base, after1, 'cast and let finish'), restAfter: +(seconds + settle + extra1).toFixed(1) });
    await fresh(); const base2 = snapDrawn();
    await run(seconds + settle); const extra2 = await finish(base2); const after2 = snapDrawn();
    const growth = { geometries: after2.geometries - after1.geometries, textures: after2.textures - after1.textures, objects: after2.objects - after1.objects, programs: after2.programs - after1.programs };
    const d2 = diff(base2, after2, 'cast again and let finish');
    outs.push({ ...d2, restAfter: +(seconds + settle + extra2).toFixed(1), growth, bad: d2.bad || growth.geometries > 0 || growth.textures > 0 || growth.objects > 0 });
    // interrupted
    const other = L.keyIndex(o.casts[0][0] === 'fire' ? 'frost' : 'fire');
    for (const [label, when, act] of [['R while gathering', hold * 0.5, 'reset'], ['R just after release', hold + 0.4, 'reset'], ['another spell taken up mid-cast', hold * 0.5, 'switch']]) {
      await fresh(); const b = snapDrawn(); let done = false;
      await run(when + 0.02, { act: (t) => { if (!done && t >= when) { done = true; if (act === 'reset') { L.spells.release(); L.reset(); } else { L.spells.select(other); L.spells.release(); } F.plan = []; } } });
      await run(1 + settle, { cast: false }); const extra = await finish(b, 20);
      outs.push({ ...diff(b, snapDrawn(), label), restAfter: +(when + 1 + settle + extra).toFixed(1) });
    }
    L.skipDraw = false;
    outs.forEach((x) => { x.voiceDrift = drift; });
    return outs;
  }, [init, seconds, settle, firstHold, setup]);
  await page.close();
  report.leak = res;
  const bad = res.filter((r) => r.bad);
  if (bad.length) cap(6.5, `something is left after: ${bad.map((b) => b.label).join('; ')} (leak in report.md)`);
  allProblems('leak', problems);
}

// ---------------------------------------------------------------- run, and write it down
let failed = false;
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: GPU_ARGS });
try {
  if (passes.has('film')) await filmPass(browser);
  if (passes.has('parity')) await parityPass(browser);
  if (passes.has('leak')) await leakPass(browser);
} catch (e) {
  failed = true; console.log('FAILED:', e.stack?.slice(0, 900) ?? e);
  report.crashed = String(e.message ?? e).slice(0, 900);
} finally { await browser.close(); }
try { if (!failed && passes.has('perf')) await perfPass(); } catch (e) { failed = true; console.log('FAILED (perf):', e.stack?.slice(0, 900) ?? e); report.crashed = String(e.message ?? e).slice(0, 900); }
server.close();

report.ceiling = report.caps.length ? Math.min(...report.caps.map((c) => c.score)) : 10;
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
writeFileSync(join(out, 'report.md'), markdown(report));
if (report.warnings.length) console.log(`\nwarnings:\n${report.warnings.map((w) => `  - ${w}`).join('\n')}`);
console.log(`\n${rel(join(out, 'report.md'))}\nceiling ${report.ceiling}/10${report.caps.length ? ':\n' + report.caps.map((c) => `  <= ${c.score}  ${c.why}`).join('\n') : ' (no gate failed)'}`);
process.exit(failed ? 1 : report.caps.length ? 2 : 0);

function markdown(R) {
  const L = [], j = (v) => '`' + JSON.stringify(v) + '`';
  L.push(`# Spell Forge proof: ${R.spell} (${R.label})`, '', `${R.when}. Casts ${j(R.casts)} over ${R.seconds} s.`, '');
  L.push(`## Ceiling: ${R.ceiling}/10`, '', R.caps.length ? 'No score above the lowest cap until each is fixed and re-proven:' : 'No gate failed. The score is the council\'s to give.', '');
  for (const c of [...R.caps].sort((a, b) => a.score - b.score)) L.push(`- **<= ${c.score}**: ${c.why}`);
  if (R.warnings?.length) { L.push('', 'Warnings (no cap, but a reviewer will see them):'); for (const w of R.warnings) L.push(`- ${w}`); }
  if (R.crashed) L.push('', `**The run failed:** ${R.crashed}`);
  if (R.film) {
    const f = R.film;
    L.push('', '## Film (gameplay camera, stepped at 60 Hz)', '', `- Film: \`${f.file}\` (${f.size}, ${f.fps} fps, with sound). Strip: \`strip.jpg\`. Keyframes: \`keyframes.jpg\`.`);
    for (const k of f.keyframes) L.push(`  - key ${k.n} at ${k.t} s, **${k.name}**: \`${k.file}\``);
    if (f.impactFrames?.length) L.push(`- Frames round the blow: ${f.impactFrames.map((x) => `${x.name} ${x.t} s`).join(', ')} (\`impact-*.png\`)`);
    L.push(`- CPU per stepped frame: p50 ${f.stepCpuMs.p50} ms, p95 ${f.stepCpuMs.p95}, max ${f.stepCpuMs.max}. Shaders linked mid-cast: ${f.shadersLinkedMidCast.length ? j(f.shadersLinkedMidCast) : 'none'}.`);
    L.push('', '### What the spell did, at 60 Hz', '');
    for (const [k, v] of Object.entries(f.timeline.states)) L.push(`- \`${k}\`: ${v.map(([t, s]) => `${s} @${t}`).join(' → ')}`);
    const moved = Object.entries(f.timeline.moved);
    if (moved.length) { L.push('', '| channel | from | min | max | peak at (s) | ends |', '| --- | --- | --- | --- | --- | --- |'); for (const [k, v] of moved.slice(0, 40)) L.push(`| ${k} | ${v.first} | ${v.min} | ${v.max} | ${v.peakAt} | ${v.last} |`); }
  }
  if (R.sound) {
    const s = R.sound;
    L.push('', '## Sound (worked out offline, as heard)', '', `- \`${s.file}\`, \`sound-spectrum.png\`, \`sound-wave.png\``);
    L.push(`- Integrated ${s.lufs} LUFS, LRA ${s.lra} LU, true peak ${s.truePeakDb} dBTP, sample peak ${s.peakDb} dBFS, mix peak before the WAV ${s.finishPeak}, clipped samples ${s.clipped}, ${Math.round(s.silentShare * 100)}% of the cast under -60 dBFS.`);
    if (s.blow) {
      L.push(`- The blow (loudest onset): **${s.blow.t} s** at ${s.blow.level} dB.`);
      if (s.vacuum) L.push(`- Vacuum before it: quietest 60 ms at ${s.vacuum.at} s is **${s.vacuum.depthDb} dB** under the build-up (${s.vacuum.before} dB)${s.vacuum.silent ? ', digital silence' : ''}${s.vacuum.buildUp ? '' : ': there was little build-up to drop out of'}.`);
      L.push(`- Sub under 90 Hz in the 400 ms after: **${s.subShareDb} dB** of the whole. Tail to -30 dB: **${s.tailS} s**${s.tailOpen ? ' (still sounding at the end of the film)' : ''}.`);
    } else L.push('- No clear blow was found in the sound.');
    L.push(`- Onsets: ${s.onsets.map((o) => `${o.t}s (+${o.rise} dB)`).join(', ') || 'none'}`, `- Loudness by second (dB): ${s.perSecond.join(', ')}`);
  }
  if (R.parity) {
    const P = R.parity;
    L.push('', `## Frame-rate parity: ${P.verdict}`, '', `Reference 60 Hz; compared ${P.rates.filter((r) => r !== 60).join(', ')}.${P.ignore.length ? ` Ignored: ${P.ignore.join(', ')}.` : ''}`);
    for (const [rate, r] of Object.entries(P.byRate)) {
      L.push('', `### ${rate === 'jitter' ? 'uneven frames (1/240 to 1/30 s)' : rate + ' Hz'}: ${r.verdict} (${r.frames} frames)`);
      for (const s of r.states) L.push(`- state \`${s.field}\`: ${s.why}${s.drift ? ' ' + j(s.drift) : ''}`);
      for (const x of r.numbers.slice(0, 12)) L.push(`- ${x.bad ? '**' : ''}\`${x.field}\` wanders p90 ${Math.round(x.p90 * 100)}% / max ${Math.round(x.max * 100)}% of its range (${x.range})${x.bad ? '**' : ''}`);
      if (r.sound) L.push(`- sound: blow at ${r.sound.blowHere} s vs ${r.sound.blowAt60} s at 60 Hz (${r.sound.offMs} ms), envelope correlation ${r.sound.envelopeCorr}${r.sound.bad ? ' **(bad)**' : ''}`);
      if (!r.states.length && !r.numbers.length && !r.sound?.bad) L.push('- identical within tolerance');
    }
  }
  if (R.perf) {
    const p = R.perf, row = (n, s) => (s ? `| ${n} | ${s.fps} | ${s.low1} | ${s.p50} | ${s.p95} | ${s.p99} | ${s.max} | ${s.cpu50} / ${s.cpu95} | ${s.gpu50 ?? '-'} / ${s.gpu95 ?? '-'} | ${s.allocMBs} | ${s.programs} |` : `| ${n} | - |`);
    L.push('', `## Real-time frames (${p.mode}, ${p.size}, ${p.card})`, '', '| window | fps | 1% low | p50 ms | p95 | p99 | max | cpu p50/p95 | gpu p50/p95 | alloc MB/s | shaders linked |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |', row('idle, 3 s before', p.before), row('the cast', p.during), row('3 s after', p.after));
    L.push('', `Spikes over ${p.spikeThresholdMs} ms: ${p.spikes.length ? j(p.spikes) : 'none'}. Long tasks: ${p.longTasks.length ? j(p.longTasks) : 'none'}.`);
    L.push('', 'Headless numbers compare one window against another on this machine. They are not a player\'s frame rate: confirm with `--headed` on the real monitor.');
  }
  if (R.leak) {
    L.push('', '## Cleanup', '', `(Live voices are judged against the meadow's own drift with nothing cast: up to +${R.leak[0]?.voiceDrift ?? 0} here, so a cast may leave at most +${Math.max(6, (R.leak[0]?.voiceDrift ?? 0) + 6)}.)`, '');
    for (const r of R.leak) L.push(`- ${r.bad ? '**LEFT BEHIND**' : 'clean'}: ${r.label}, checked ${r.restAfter} s after the press${r.bad ? ' ' + j({ extra: r.extra, post: r.post, states: r.states, fov: r.fov, voices: r.voices, busy: r.busy, nan: r.nan, growth: r.growth }) : ` (voices ${r.voices >= 0 ? '+' : ''}${r.voices}, geometries ${r.geometries >= 0 ? '+' : ''}${r.geometries}, textures ${r.textures >= 0 ? '+' : ''}${r.textures}${r.growth ? `, growth over the first cast ${j(r.growth)}` : ''})`}${Object.keys(r.world ?? {}).length ? `; the world's own after it: ${j(r.world)}` : ''}`);
  }
  const probs = Object.entries(R.problems).filter(([, v]) => v.length);
  if (probs.length) { L.push('', '## Console', ''); for (const [k, v] of probs) { L.push(`- ${k}:`); for (const p of v) L.push(`  - \`${p.replace(/`/g, "'").split('\n')[0].slice(0, 300)}\``); } }
  return L.join('\n') + '\n';
}
