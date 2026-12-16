// Stills of the set 2 loadouts in their fights (boss-loadouts DESIGN Step 8): the spell hand with Earth's own medallion,
// and the rests laid over it (boss-limits-hud.js), the fight's or the spell's own wait, whichever is longer. Real time,
// in the built page (dist/), headless and muted; they are kept from falling. Checks what can be checked: each face is
// known by its spell's key, Earth's face is its own painting (ui/earth.webp), and a cast spell shows its rest. And the
// funnel's telemetry (telemetry.js, window.patch.track stood in for): menu_ready, mode_entered, boss_started, boss_ended.
//   CHROME=... node tools/loadouts-hud-shots.mjs [--out dir] [--port 5677]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const out = resolve(flag('out', resolve(here, 'shots/work/loadouts'))); mkdirSync(out, { recursive: true });
const port = Number(flag('port', 5677));
const root = resolve(here, 'dist');
const types = { '.webp': 'image/webp', '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu'] });
let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };
const errors = [];
try {
  for (const boss of ['orvane', 'mahoraga']) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.setDefaultTimeout(180000);
    p.on('pageerror', (e) => errors.push(`${boss}: ${e.message.slice(0, 200)}`));
    // (Patch's track, stood in for: every event written down; its boards not there, so they read as failed, harmlessly)
    await p.addInitScript(() => { window.__tracked = []; window.patch = { track: (name, props) => window.__tracked.push([name, props]) }; });
    await p.goto(`http://127.0.0.1:${port}/?boss=${boss}&nopad&nomusic`);
    await p.waitForFunction(() => window.lab?.ready);
    await p.waitForTimeout(800);
    await p.mouse.click(640, 360);
    await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 120000 });
    // (kept standing, and turned to face him, through the stills)
    await p.evaluate((boss) => {
      const L = window.lab, P = L.summoner, take = P.takes.bind(P);
      P.takes = (h) => { take(h); if (P.life < 40) P.clear(); };
      const foe = () => (boss === 'orvane' ? L.kings.first.entity : L.mahoraga.wild.entity);
      (function face() { const f = foe(), w = L.walker.feet; if (f) L.walker.yaw = Math.atan2(f.pos.x - w.x, f.pos.z - w.z); requestAnimationFrame(face); })();
    }, boss);
    const faces = await p.evaluate(() => [...document.querySelectorAll('#spells .slot.fan')].map((s) => ({ key: s.dataset.key, src: s.querySelector('img.art')?.getAttribute('src') ?? '' })));
    const earth = faces.find((f) => f.key === 'earth');
    ok(faces.length === 9 && faces.every((f) => f.key), `${boss}: every face on the hand is known by its spell's key`, faces.map((f) => f.key).join(' '));
    ok(earth && /earth\.webp$/.test(earth.src), `${boss}: Earth wears its own medallion`, earth?.src);
    // (pressed, held, let go; again, up to three times, until the fight has counted it: the Gaze opens only where the look meets the ground)
    const cast = (k, ms) => p.evaluate(async ([k, ms]) => {
      const L = window.lab, n0 = L.bossFight.tally.casts[k] ?? 0;
      for (let i = 0; i < 3 && (L.bossFight.tally.casts[k] ?? 0) === n0; i++) {
        L.walker.pitch = 0.18; L.spells.select(L.keyIndex(k)); await new Promise((r) => setTimeout(r, 120)); L.spells.press(); await new Promise((r) => setTimeout(r, ms)); L.spells.release(); await new Promise((r) => setTimeout(r, 300));
      }
    }, [k, ms]);
    const marks = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#spells .slot.fan')].map((s) => { const b = s.querySelector(':scope > .bl'); return [s.dataset.key, b ? `${b.dataset.state}${b.children[1]?.textContent ? ` ${b.children[1].textContent}` : ''}` : '-']; })));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: resolve(out, `hud-${boss}-start.png`) });
    if (boss === 'orvane') {
      await cast('earth', 1200); await cast('gaze', 2200);
      await p.evaluate(() => { const L = window.lab; L.spells.select(L.keyIndex('ward')); });
      await p.waitForTimeout(150);
      // (the other button: F is the right button's stand-in without the pointer held, input.js `strafe`)
      await p.keyboard.down('KeyF'); await p.waitForTimeout(100); await p.keyboard.up('KeyF'); await p.waitForTimeout(150);
      await cast('constellation', 900);
    } else {
      await cast('earth', 1200); await cast('smite', 1600);
      await p.evaluate(async () => { const L = window.lab; L.spells.select(L.keyIndex('vermilion')); await new Promise((r) => setTimeout(r, 150)); for (let i = 0; i < 11; i++) { L.spells.press(); await new Promise((r) => setTimeout(r, 60)); L.spells.release(); await new Promise((r) => setTimeout(r, 60)); } });
    }
    await p.evaluate(() => { const L = window.lab; L.spells.select(L.keyIndex('fire')); });
    await p.waitForTimeout(400);
    const m = await marks();
    console.log(`     ${boss} rests: ${JSON.stringify(m)}`);
    const rested = boss === 'orvane' ? ['earth', 'gaze', 'ward', 'constellation'] : ['earth', 'smite', 'vermilion'];
    ok(rested.every((k) => /^cool \d+$/.test(m[k])), `${boss}: each spell cast shows its rest on its face`, rested.map((k) => `${k}:${m[k]}`).join(' '));
    await p.screenshot({ path: resolve(out, `hud-${boss}-rests.png`) });
    await p.screenshot({ path: resolve(out, `hud-${boss}-hand.png`), clip: { x: 960, y: 420, width: 320, height: 300 } });
    // (Vermilion: its clip's own wait, under the fight's rest of 3 s once the clip is out, is the longer at first)
    if (boss === 'mahoraga') {
      const v = await p.evaluate(() => ({ own: window.lab.spells.waitOf('vermilion'), fight: window.lab.bossFight.status('vermilion') }));
      console.log(`     vermilion: own wait ${v.own.toFixed(2)} s, fight ${JSON.stringify(v.fight)}`);
    }
    // (the funnel: the menu ready, the fight entered and begun, and its end, each once)
    await p.evaluate(() => window.lab.bossFight.finish(true));
    await p.waitForFunction(() => window.__tracked.some(([n]) => n === 'boss_ended'), null, { timeout: 20000 }).catch(() => {});
    const tr = await p.evaluate(() => window.__tracked);
    const one = (n) => tr.filter(([x]) => x === n);
    console.log(`     ${boss} tracked: ${JSON.stringify(tr)}`);
    ok(one('menu_ready').length === 1 && one('mode_entered').length === 1 && one('mode_entered')[0][1].mode === 'boss', `${boss}: menu_ready and mode_entered (boss), once each`);
    ok(one('boss_started').length === 1 && one('boss_started')[0][1].boss === boss && one('boss_started')[0][1].set === 2, `${boss}: boss_started, his set 2`, JSON.stringify(one('boss_started')));
    ok(one('boss_ended').length === 1 && one('boss_ended')[0][1].won === true && one('boss_ended')[0][1].set === 2, `${boss}: boss_ended, won, set 2`, JSON.stringify(one('boss_ended')));
    await p.close();
  }
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '));
} finally { await browser.close(); server.close(); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
