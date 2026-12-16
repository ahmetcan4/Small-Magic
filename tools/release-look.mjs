// A look before a release, at what the checks do not see: Settings at small sizes (every line on the screen, Back
// too), and Nadir as it is gathered, from the usual eye behind the wizard (stills, to be looked at).
//   node tools/release-look.mjs <outdir>   (serves dist/; npm run build first)
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), root = resolve(here, 'dist'), out = resolve(process.argv[2] ?? 'shots/work/release-look');
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
let bad = 0;
const check = (ok, what, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? `: ${detail}` : ''}`); if (!ok) bad++; };
try {
  for (const [w, h] of [[1000, 551], [1280, 720], [1366, 657], [844, 390]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(`${base}?nomusic`);
    await p.waitForSelector('#lobby button[data-do="settings"]', { timeout: 180000 });
    await p.locator('#lobby button[data-do="settings"]').click();
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => {
      const off = [], names = [];
      for (const t of [...document.querySelectorAll('#settings [data-tab]')].map((b) => b.dataset.tab)) {
        document.querySelector(`#settings [data-tab="${t}"]`).click();
        for (const e of document.querySelectorAll('#settings .st-row, #settings .st-foot button')) {
          const b = e.getBoundingClientRect(), name = (e.querySelector('.st-name') ?? e).textContent.trim();
          names.push(name); if (b.bottom > innerHeight + 1 || b.top < 0) off.push(name);
        }
      }
      return { rows: names.filter((n) => n !== 'Back' && n !== 'Restore defaults').length, off, back: names.includes('Back'), names };
    });
    check(r.rows >= 13 && r.off.length === 0 && r.back, `${w}x${h}: Settings, every line on the screen, in all its tabs (${r.rows})`, JSON.stringify(r.off.length ? r : { rows: r.rows, has: r.names.filter((n) => /Hand|shake|Flash|Back/.test(n)) }));
    await p.screenshot({ path: join(out, `settings-${w}x${h}.png`) });
    await p.close();
  }
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const said = []; p.on('pageerror', (e) => said.push(e.message.slice(0, 200)));
  await p.goto(`${base}?sandbox&nomusic&capture`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.nadir, null, { timeout: 180000 });
  await p.evaluate(() => { const L = window.lab; L.reset(); L.step(1 / 60, 150); L.spells.select(L.keyIndex('nadir')); L.step(1 / 60, 12); L.spells.press(); });
  for (const [t, name] of [[0.3, 'gather-0.3'], [0.8, 'gather-0.8'], [1.6, 'gather-1.6']]) {
    await p.evaluate((t) => { const L = window.lab; L.step(1 / 60, Math.round(t * 60)); }, t === 0.3 ? 0.3 : t === 0.8 ? 0.5 : 0.8);
    const s = await p.evaluate(() => { const L = window.lab, w = L.walker; return { phase: L.nadir.phase, grounded: w.grounded, y: +(w.feet.y - L.ground(w.feet.x, w.feet.z)).toFixed(2), eye: L.camera.position.toArray().map((v) => +v.toFixed(1)), pitch: +(L.player?.pitch ?? 0).toFixed(2) }; });
    console.log(`     ${name}: ${JSON.stringify(s)}`);
    await p.screenshot({ path: join(out, `nadir-${name}.png`) });
  }
  check(said.length === 0, 'Nadir gathered: no page errors', said.join(' | '));
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
