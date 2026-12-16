// The shield (src/shield.js) as a player uses it: the real right button, whatever is in hand, in the meadow and in Orvane's
// fight. What strikes them stops at it, in part as it breaks, and not at all where it must be got out of; casting brings it
// down; a drawn ward stops a blow too, and lets their own fire out. Pictures of it go to the folder named.
//   node tools/with-chrome-lock.mjs node tools/shield-check.mjs [--dist dist] [--out shots/work/shield]   (npm run build first)
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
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
const out = resolve(here, flag('out', 'shots/work/shield')); mkdirSync(out, { recursive: true });
try {
  for (const mode of ['', '&boss=orvane']) {
    const at = mode ? 'Orvane' : 'meadow', shot = (n) => p.screenshot({ path: join(out, `${mode ? 'orvane' : 'meadow'}-${n}.png`) });
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(240000);
    const said = []; p.on('pageerror', (e) => said.push(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) said.push(m.text().slice(0, 300)); });
    await p.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad&nomusic${mode}`);
    await p.waitForFunction(() => window.lab?.ready && window.lab.shield);
    await p.evaluate(() => {
      const L = window.lab, P = L.summoner, V = L.walker.feet.constructor;
      if (!new URLSearchParams(location.search).has('boss')) L.reset();
      L.step(1 / 60, 90);
      window.S = {
        step: (s) => L.step(1 / 60, Math.round(s * 60)),
        hit: (amount, o = {}) => { const was = P.life, from = L.walker.feet.clone().add(new V(Math.sin(L.walker.yaw) * 6, 0, Math.cos(L.walker.yaw) * 6)), dir = L.walker.feet.clone().sub(from).normalize(); P.takes({ kind: 'blow', amount, at: from, dir, push: 0, lift: 0, from: { name: 'probe', faction: 'wild', pos: from }, ...o }); return +(was - P.life).toFixed(2); },
        fresh: (k) => { P.clear(); L.shield.clear(); L.ward.clear(); if (k) L.spells.select(L.keyIndex(k)); L.step(1 / 60, 20); P.clear(); },
      };
    });
    await p.mouse.click(640, 360); await p.evaluate(() => S.step(1));
    const press = () => p.mouse.down({ button: 'right' }), let_ = async () => { await p.mouse.up({ button: 'right' }); await p.evaluate(() => S.step(0.1)); };
    const run = (f, a) => p.evaluate(f, a);

    await run(() => S.fresh('fire'));
    const bare = await run(() => S.hit(30)); await run(() => S.fresh('fire'));
    await press(); const up = await run(() => { S.step(0.05); return lab.shield.up; }); await shot('1-raise');
    await run(() => S.step(0.45)); await shot('2-up');
    const held = await run(() => [S.hit(30), lab.shield.k]); await run(() => S.step(0.06)); await shot('3-struck');
    await run(() => S.step(0.5)); await shot('4-cracked');
    const rest = await run(() => [S.hit(30), lab.shield.up]); await run(() => S.step(0.1)); await shot('5-broken');
    const after = await run(() => { S.step(0.8); return [lab.shield.up, +lab.shield.wait.toFixed(1)]; }); await shot('6-resting'); await let_();
    check(bare === 30 && up && held[0] === 0 && Math.abs(held[1] - 0.25) < 1e-6, `${at}: right button with Fire in hand, a blow of 30 costs nothing (30 without it)`, JSON.stringify({ bare, up, held }));
    check(rest[0] === 20 && !rest[1] && !after[0], `${at}: the next breaks it, the rest goes through, and the button still held does not bring it back`, JSON.stringify({ rest, after }));

    await run(() => S.fresh('fire')); await press(); const perfect = await run(() => { S.step(0.1); const r = [S.hit(60), lab.shield.k]; S.step(0.05); return r; }); await shot('7-perfect'); await let_();
    const again = await run(() => +lab.shield.wait.toFixed(2));
    check(perfect[0] === 0 && perfect[1] === 1 && again <= 0.3, `${at}: raised just as it lands, a blow of 60 costs nothing, and it is ready again`, JSON.stringify({ perfect, again }));
    await run(() => { S.fresh('fire'); lab.third = false; }); await press(); await run(() => { S.step(0.45); S.hit(12); S.step(0.08); }); await shot('9-first-person'); await let_(); await run(() => { lab.third = true; });
    await run(() => S.fresh('fire')); await press(); const peril = await run(() => { S.step(0.1); return S.hit(20, { peril: true }); }); await let_();
    check(peril === 20, `${at}: what must be got out of goes through`, String(peril));
    await run(() => S.fresh('fire')); await press(); const cast = await run(() => { S.step(0.4); const was = lab.shield.up; lab.spells.press(); S.step(0.05); const now = lab.shield.up; S.step(0.1); const n = lab.spells.threw; lab.spells.release(); S.step(0.2); return { was, now, threw: lab.spells.threw - n }; }); await let_();
    check(cast.was && !cast.now && cast.threw === 1, `${at}: a cast brings it down, and is thrown`, JSON.stringify(cast));

    const wall = await run(() => {
      S.fresh('ward'); S.step(5); const L = lab, W = L.ward, o = {};
      L.spells.press(); S.step(0.1); for (let i = 0; i <= 40; i++) { W.brushTo(-0.3 + 0.015 * i, 0.12 + 0.1 * Math.sin(i / 2)); L.step(1 / 60); } L.spells.release(); S.step(0.1);
      o.cells = W.standing; o.blow = S.hit(20, { at: L.walker.feet.clone().add(new (L.walker.feet.constructor)(Math.sin(L.walker.yaw) * 9, 0, Math.cos(L.walker.yaw) * 9)) });
      L.spells.select(L.keyIndex('fire')); S.step(0.7); const b0 = W.standing; L.spells.press(); S.step(0.1); L.spells.release(); let far = 0; for (let i = 0; i < 40; i++) { L.step(1 / 60); for (const q of L.spells.bolts) far = Math.max(far, q.p.distanceTo(L.walker.feet)); }
      o.far = +far.toFixed(1); o.lost = b0 - W.standing; return o;
    });
    await shot('8-wall');
    check(wall.cells >= 15 && wall.blow === 0 && wall.far > 8 && wall.lost === 0, `${at}: a drawn ward stops a blow, and their own fire goes out through it`, JSON.stringify(wall));
    if (!mode) {
      await run(() => { S.fresh('cleave'); lab.spells.press(); S.step(0.1); lab.spells.release(); S.step(0.5); });
      const locked = await run(() => lab.cleave.locked); await press(); const c = await run(() => { S.step(0.3); return [lab.cleave.locked, lab.shield.up]; }); await let_();
      check(locked && !c[0] && !c[1], 'the Cleave\'s brush out, the right button still puts it away, and raises nothing', JSON.stringify({ locked, c }));
      await run(() => { S.fresh('constellation'); S.step(1); }); await p.keyboard.down('KeyF'); const beam = await run(() => { S.step(0.1); return [lab.constellation.phase, lab.shield.up]; }); await p.keyboard.up('KeyF');
      check(beam[0] === 'great' && !beam[1], 'F fires the great beam', JSON.stringify(beam));
      await run(() => S.step(5));
    }
    check(said.length === 0, `${at}: no page errors`, said.slice(0, 3).join(' | '));
    await p.close();
  }
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
