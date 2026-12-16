// The Abyss (Unlimited Void, domain.js) is only opened by holding it through the words: let go before, and the sign
// comes to nothing, and the player is told to hold it. Headless, the clock stepped by hand.
//   node tools/abyss-hold-check.mjs [--dist dist]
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
  const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  const said = [];
  p.on('pageerror', (e) => said.push(e.message.slice(0, 300)));
  await p.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
  await p.evaluate(() => {
    const L = window.lab, S = L.spells, G = (window.G = {});
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0 }));
    G.step = (s) => L.step(1 / 60, Math.max(1, Math.round(s * 60)));
    G.until = (f, most) => { let t = 0; while (!f() && t < most) { L.step(1 / 60); t += 1 / 60; } return f() ? +t.toFixed(2) : null; };
    G.fresh = () => { L.view(); if (L.time.stopped) L.time.toggle(); L.reset(); G.step(2.5); };
    G.cast = (held) => { S.select(L.keyIndex('domain')); G.step(0.2); S.press(); G.step(held); S.release(); };
    // (the player is told to hold it by the hint line, after the game has begun: here, only that it is asked for)
    G.fizz = []; S.onFizzle = (k, why = 'fizzle') => G.fizz.push(`${k}:${why}`);
    G.told = () => G.fizz.includes('domain:fizzle');
  });
  for (const held of [0.1, 0.25, 0.7, 1.2]) {
    const r = await p.evaluate((held) => { G.fresh(); G.fizz.length = 0; G.cast(held); G.step(0.1); const after = window.lab.domain.phase, told = G.told(); const opened = G.until(() => ['burst', 'open'].includes(window.lab.domain.phase), 3); return { after, told, opened }; }, held);
    check(r.after === 'idle' && r.opened === null, `held ${held}s and let go: it comes to nothing`, JSON.stringify(r));
    check(r.told, `held ${held}s: the player is told to hold it`, JSON.stringify(r));
  }
  const full = await p.evaluate(() => { G.fresh(); G.cast(1.6); const open = G.until(() => window.lab.domain.phase === 'open', 4); const r = { open, full: window.lab.domain.full }; window.lab.domain.clear(); G.step(0.5); return r; });
  check(full.open !== null && full.full === true, 'held through the words: it opens, and stays', JSON.stringify(full));
  const again = await p.evaluate(() => { G.fresh(); G.cast(0.3); G.step(0.4); G.cast(1.6); return G.until(() => window.lab.domain.phase === 'open', 4); });
  check(again !== null, 'a short press, then a held one: the held one still opens it', String(again));
  check(said.length === 0, 'no page errors', said.join(' | '));
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
