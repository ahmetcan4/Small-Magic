// Where a cold load's time goes: a NEW browser (empty shader cache), the plain page, and every WebGL program linked
// (when, and which three.js program it was), the main thread's waits on the card (synchronous WebGL calls over 4 ms),
// and the loading line's phases, on one timeline in ms from navigation.
//   node tools/boot-probe.mjs [dist folder] [--query ""]
// Take the machine-wide Chrome lock first (sprint1 BRIEF rule 4).
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const root = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(here, 'dist'));
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--enable-unsafe-webgpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(() => {
    const p = (window.__probe = { links: [], waits: [], phases: [], menuAt: 0 });
    const G = WebGL2RenderingContext.prototype;
    const link = G.linkProgram, pending = [], srcOf = new WeakMap(), typeOf = new WeakMap(), shadersOf = new WeakMap();
    p.progs = [];
    // (sources kept as they are given, so nothing need be asked of the card)
    const cs = G.createShader; G.createShader = function (type) { const sh = cs.call(this, type); if (sh) typeOf.set(sh, type); return sh; };
    const ss = G.shaderSource; G.shaderSource = function (sh, src) { srcOf.set(sh, src); return ss.call(this, sh, src); };
    const at = G.attachShader; G.attachShader = function (prog, sh) { (shadersOf.get(prog) ?? shadersOf.set(prog, []).get(prog)).push(sh); return at.call(this, prog, sh); };
    G.linkProgram = function (prog) {
      const t = Math.round(performance.now());
      p.links.push(t);
      let name = '?', len = 0, defs = '';
      for (const sh of shadersOf.get(prog) ?? []) {
        const src = srcOf.get(sh) ?? ''; len += src.length;
        const m = /#define SHADER_TYPE (\S+)/.exec(src); if (m) name = m[1];
        if (typeOf.get(sh) === this.FRAGMENT_SHADER) defs = (src.match(/#define (USE_\w+|DEPTH_PACKING \d+|SHADOWMAP_TYPE_\w+|INSTANCING\w*)/g) ?? []).map((d) => d.slice(8)).join(' ');
        if (typeOf.get(sh) === this.VERTEX_SHADER && /INSTANCING/.test(src.slice(0, 4000))) defs += ' inst';
        // (its own uniforms, by which a made material is known when three has let go of the program)
        if (typeOf.get(sh) === this.FRAGMENT_SHADER) defs += ' ' + [...new Set((src.match(/uniform \w+ (u[A-Z]\w*)/g) ?? []).map((u) => u.split(' ')[2]))].slice(0, 5).join(',');
      }
      const row = { t, name, len, defs, done: 0 }; p.progs.push(row); (p.rowOf ??= new WeakMap()).set(prog, row);
      const r = link.call(this, prog);
      const ext = this.getExtension('KHR_parallel_shader_compile');
      if (ext) pending.push([this, prog, row, ext]);
      return r;
    };
    // (when each program is ready, without waiting on it)
    // (and three's own name for each, read while it still has it: a program let go of later is not in its list then)
    const named = new Set(); p.seen = [];
    setInterval(() => { for (const g of window.lab?.renderer?.info?.programs ?? []) if (!named.has(g)) { named.add(g); const row = p.rowOf?.get(g.program); p.seen.push([row?.t ?? -1, row?.len ?? 0, String(g.cacheKey ?? '').split(',').slice(-1)[0], g.name]); } }, 25);
    setInterval(() => { for (let i = pending.length - 1; i >= 0; i--) { const [gl, prog, row, ext] = pending[i]; let ok = false; try { ok = gl.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR); } catch { ok = true; } if (ok) { row.done = Math.round(performance.now()); pending.splice(i, 1); } } }, 25);
    for (const name of ['getProgramInfoLog', 'getUniformLocation', 'getActiveUniform', 'getAttribLocation', 'getActiveAttrib', 'readPixels', 'getError', 'clientWaitSync', 'getParameter', 'getUniformBlockIndex', 'texImage2D', 'texImage3D', 'texSubImage2D', 'texSubImage3D', 'bufferData', 'generateMipmap', 'drawElementsInstanced', 'drawArraysInstanced', 'drawElements', 'drawArrays', 'useProgram']) {
      const f = G[name]; if (!f) continue;
      G[name] = function (...a) { const t = performance.now(); const r = f.apply(this, a); const d = performance.now() - t; if (d > 4) p.waits.push([Math.round(t), Math.round(d), name]); return r; };
    }
    const watch = setInterval(() => {
      const l = document.getElementById('loading');
      if (l) { const text = l.textContent; if (p.phases.at(-1)?.[1] !== text) p.phases.push([Math.round(performance.now()), text]); }
      const lobby = document.getElementById('lobby');
      if (lobby && !lobby.hidden && !lobby.classList.contains('gone') && !p.menuAt) p.menuAt = Math.round(performance.now());
      if (p.menuAt && window.__block?.ready) clearInterval(watch);
    }, 20);
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?nopad${flag('query', '') ? `&${flag('query', '')}` : ''}`);
  await page.waitForFunction(() => window.__block?.ready && window.__probe.menuAt, null, { timeout: 240000, polling: 200 });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const p = window.__probe, progs = (window.lab?.renderer?.info?.programs ?? []).slice().sort((a, b) => a.id - b.id);
    // (the i-th link is the i-th program three made, give or take one of the page's own: book.js)
    const named = p.links.map((t, i) => [t, progs[i]?.name ?? '?']);
    // (three's own key for each program: what made it differ from another)
    const keys = progs.map((g) => { const row = p.rowOf?.get(g.program); return { t: row?.t ?? -1, len: row?.len ?? 0, key: String(g.cacheKey ?? ''), name: g.name, type: g.type }; });
    return { phases: p.phases, menuAt: p.menuAt, timings: window.__block.timings, programs: progs.length, links: p.links.length, named, waits: p.waits, progs: p.progs, keys };
  });
  console.log(JSON.stringify({ phases: r.phases, menuAt: r.menuAt, timings: r.timings, programs: r.programs, links: r.links, errors }));
  // links in 1-second buckets, and the waits over 50 ms
  const buckets = {};
  for (const [t] of r.named) buckets[Math.floor(t / 1000)] = (buckets[Math.floor(t / 1000)] ?? 0) + 1;
  console.log('links per second:', JSON.stringify(buckets));
  console.log('named as made:', JSON.stringify(await page.evaluate(() => window.__probe.seen.filter((x) => x[0] > 15000))));
  console.log('long waits:', JSON.stringify(r.waits.filter((w) => w[1] > 50)));
  const byName = {};
  for (const w of r.waits) byName[w[2]] = (byName[w[2]] ?? 0) + w[1];
  console.log('wait totals by call (>4 ms each):', JSON.stringify(byName));
  // each program: when linked, how long until ready (an upper bound: polled every 25 ms, and blocked frames hold the poll), its name, size and switches
  for (const g of r.progs) console.log([g.t, g.done ? g.done - g.t : -1, g.name, g.len, g.defs].join('	'));
  if (flag('keys', null)) { const { writeFileSync } = await import('node:fs'); writeFileSync(flag('keys'), JSON.stringify(r.keys)); }
} finally {
  await browser.close();
  server.close();
}
