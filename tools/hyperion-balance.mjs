// Hyperion's balance, played, as tools/boss-balance.mjs plays Orvane and Varuun: one fight in real time in the built page
// (dist/), by a bot, through the game's own inputs, at one of his levels. Says how it ended: the time, the result, the
// grade and its parts, and how much of him was left.
//   CHROME=... node tools/hyperion-balance.mjs --level easy|normal|hard --bot skilled|naive|spam [--most 390] [--port 5677]
// skilled: keeps 25-45 m off; dashes aside as a blow or a plant locks on (he stops turning to them just before it falls),
//          jumps and dashes in the air as his clap's or supernova's wave sets out; casts the first ready of Zeus's Spear,
//          Explosion, Zenith, then Vermilion and Constellation. Its dodging is rough: read its losses as a floor.
// naive:   strafes left/right (turning every 1.5 s), dashes every 4 s whatever comes, and casts Vermilion and Constellation.
// spam:    walks in to 20 m and casts Explosion, Zenith and Zeus's Spear on cooldown, nothing else; no dodging.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const repo = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const level = flag('level', 'normal'), bot = flag('bot', 'skilled'), most = Number(flag('most', 390)), port = Number(flag('port', 5677));
const root = join(repo, 'dist');
const types = { '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu', '--force_high_performance_gpu'] });
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.setDefaultTimeout(240000);
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await p.goto(`http://127.0.0.1:${port}/?boss=hyperion&level=${level}&nopad&nomusic`);
  await p.waitForFunction(() => window.lab?.ready);
  await p.waitForTimeout(800);
  await p.mouse.click(640, 360);
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 120000 });
  await p.evaluate(({ bot }) => {
    const L = window.lab, T = L.THREE, F = L.bossFight, H = L.hyperion, TF = H.titanFight, TI = H.titan;
    const inp = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', dash: false };
    L.setInput(() => { const o = { ...inp, move: { ...inp.move }, look: { ...inp.look } }; inp.dash = false; inp.jump = false; return o; });
    const B = window.BOT = { t: 0, cast: null, cool: 1.5, i: 0, side: 1, sideT: 0, dashAt: -9, log: {}, casts: 0, refused: 0, was: 'walk', air: 0 };
    const can = (k) => F.status(k).ok;
    const cast = (k, hold) => { if (!can(k)) { B.refused++; return false; } if (B.cast) L.spells.release(); L.spells.select(L.keyIndex(k)); L.spells.press(); B.cast = { k, t: 0, hold }; B.casts++; B.log[k] = (B.log[k] ?? 0) + 1; return true; };
    const dash = (x, y) => { if (B.t - B.dashAt < 0.45) return; inp.dash = true; inp.move.x = x; inp.move.y = y; B.release = B.t + 0.2; B.dashAt = B.t; };
    const HOLD = { smite: 1.6, explosion: 4.6, zenith: 1.4, vermilion: 0, constellation: 0 };
    function next() {
      if (bot === 'naive') { B.i++; return cast(B.i % 2 ? 'vermilion' : 'constellation', 0) ? 0.6 : 0.4; }
      const order = bot === 'spam' ? ['explosion', 'zenith', 'smite'] : ['smite', 'explosion', 'zenith', 'vermilion', 'constellation'];
      for (const k of order) if (cast(k, HOLD[k])) return 0.5;
      return 0.6;
    }
    let last = performance.now();
    const frame = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; B.t += dt;
      const alive = H.bossHud.boss > 0 && H.bossHud.you > 0;
      const c = L.camera.position, dv = new T.Vector3(); L.camera.getWorldDirection(dv);
      const aim = TI.chest ?? { x: TI.at.x, y: (TI.tall ?? 20) * 0.6, z: TI.at.z };
      const tx = aim.x - c.x, ty = aim.y - c.y, tz = aim.z - c.z, h = Math.hypot(tx, tz);
      const drawing = B.cast?.k === 'constellation';
      if (alive && !drawing) {
        let dy = Math.atan2(tx, tz) - Math.atan2(dv.x, dv.z); dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
        L.walker.yaw += 0.5 * dy;
        if (L.walker.pitch != null) L.walker.pitch = Math.max(-0.9, Math.min(0.9, L.walker.pitch + 0.5 * (Math.atan2(-ty, h) + Math.asin(Math.max(-1, Math.min(1, dv.y))))));
      }
      const d = Math.hypot(TI.at.x - L.walker.feet.x, TI.at.z - L.walker.feet.z);
      if (B.release && B.t > B.release) { inp.move.x = inp.move.y = 0; B.release = 0; }
      if (alive && bot === 'skilled') {
        const s = TF.state;
        if (s !== B.was && ['blow', 'plant', 'clap', 'throw', 'nova'].includes(s)) B.log['seen:' + s] = (B.log['seen:' + s] ?? 0) + 1;
        // (a blow or a plant: he stops turning to you just before it falls; that is when to go)
        if ((s === 'blow' || s === 'plant') && B.watch && !TI.watch) dash(B.side, -0.4);
        // (his clap and his supernova: up and over, as their wave sets out)
        const wave = Boolean(TF.wave?.on) || TF.stage === 'burst';
        if ((s === 'clap' || s === 'nova') && wave && !B.wave) { B.air = 0.4; inp.jump = true; }
        B.wave = wave; B.watch = TI.watch; B.was = s;
        if (B.air > 0) { B.air -= dt; if (B.air <= 0.25 && B.air + dt > 0.25) { inp.dash = true; inp.move.x = 0; inp.move.y = -1; B.release = B.t + 0.2; B.dashAt = B.t; } }
        if (!B.release) { B.sideT -= dt; if (B.sideT <= 0) { B.side = -B.side; B.sideT = 2.5 + Math.random() * 2; } inp.move.y = d < 25 ? -1 : d > 45 ? 1 : 0; inp.move.x = 0.5 * B.side; }
      } else if (alive && bot === 'naive') {
        B.sideT -= dt; if (B.sideT <= 0) { B.side = -B.side; B.sideT = 1.5; }
        if (B.t - B.dashAt > 4) dash(B.side, 0);
        if (!B.release) { inp.move.x = B.side; inp.move.y = 0; }
      } else if (alive) { inp.move.x = 0; inp.move.y = d > 20 ? 1 : 0; }
      B.cool -= dt; inp.look.x = 0; inp.look.y = 0;
      if (B.cast) {
        B.cast.t += dt; const C = B.cast;
        if (C.k === 'constellation') { C.f = (C.f ?? 0) + 1; inp.look.x = (Math.floor(C.f / 4) % 2 ? 1 : -1) * 0.02; inp.look.y = (Math.floor((C.f + 2) / 4) % 2 ? 1 : -1) * 0.02; if (C.f >= 40) { L.spells.release(); B.cast = null; } }
        else if (C.k === 'vermilion') { C.n = C.n ?? 0; C.next = C.next ?? 0; C.down = C.down ?? true; if (C.t >= C.next) { if (C.down) { L.spells.release(); C.down = false; C.n++; C.next = C.t + 0.045; } else { L.spells.press(); C.down = true; C.next = C.t + 0.045; } } if (C.n >= 7) { if (C.down) L.spells.release(); B.cast = null; } }
        else if (C.t >= C.hold) { L.spells.release(); B.cast = null; }
      } else if (alive && B.cool <= 0) B.cool = next();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, { bot });
  const t0 = Date.now(); let r = null;
  while ((Date.now() - t0) / 1000 < most + 30) {
    await p.waitForTimeout(5000);
    const s = await p.evaluate(() => { const L = window.lab, F = L.bossFight, H = L.hyperion; return { phase: F.phase, clock: +F.clock.toFixed(1), boss: +(H.bossHud.boss / 1000).toFixed(3), you: +(H.bossHud.you / 100).toFixed(2), page: document.getElementById('lobby').dataset.page, shown: !document.getElementById('lobby').hidden }; });
    if (s.page === 'result' && s.shown) { r = await p.evaluate(() => window.lab.bossUi.last); break; }
    if (s.phase === 'fight' && s.clock > most) break;
  }
  const bl = await p.evaluate(() => ({ ...window.BOT.log, bossLeft: Math.round(window.lab.hyperion.bossHud.boss / 10) + '%' }));
  if (r) {
    console.log(`RESULT hyperion ${level} ${bot}: ${r.won ? 'WON' : 'LOST'} in ${r.time.toFixed(1)} s, falls ${r.falls ?? 0}, grade ${r.grade ?? '-'} score ${r.score ?? '-'} answers ${r.answers}; damage ${Math.round(r.damage)}, hits ${r.hits}, evaded ${r.evaded}, sunCuts ${r.sunCuts}, novaUnhurt ${r.novaUnhurt}; parts ${JSON.stringify(r.parts ?? null)}`);
    console.log(`  bot ${JSON.stringify(bl)}`);
    console.log(`JSON ${JSON.stringify({ boss: 'hyperion', level, bot, won: r.won, time: +r.time.toFixed(1), grade: r.grade, score: r.score, answers: r.answers, damage: Math.round(r.damage), hits: r.hits, evaded: r.evaded, sunCuts: r.sunCuts, novaUnhurt: r.novaUnhurt, falls: r.falls, parts: r.parts })}`);
  } else {
    const s = await p.evaluate(() => { const L = window.lab, H = L.hyperion; return { clock: L.bossFight.clock, boss: H.bossHud.boss / 1000, you: H.bossHud.you, tally: L.bossFight.tally }; });
    console.log(`RESULT hyperion ${level} ${bot}: NO CLEAR in ${s.clock.toFixed(1)} s (boss at ${(s.boss * 100).toFixed(0)}%); bot ${JSON.stringify(bl)}`);
    console.log(`JSON ${JSON.stringify({ boss: 'hyperion', level, bot, won: null, time: +s.clock.toFixed(1), left: +s.boss.toFixed(3) })}`);
  }
  if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 5));
} finally { await browser.close(); server.close(); }
