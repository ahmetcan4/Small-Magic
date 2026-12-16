// Release Recollection (src/rose.js), in every way it can go: cast through, let go too soon, held on, left to wither, held
// past its time; reset with R, wound back by Time or met by the Abyss in the middle of it; cast from a roof, in the air, in
// stopped time; with the caster struck, seized or felled; on Orvane, on Varuun, on both, and on no one. After each, the
// meadow is checked to be the meadow: its light, its grass, its water, the view, and what is drawn.
//   node tools/rose-check.mjs [--only 3,7] [--query ""]
// Serves dist/ itself on a free port, headless and muted, with the clock stepped by hand (?capture).
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, rmdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), root = resolve(here, 'dist'), args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const only = flag('only', '').split(',').filter(Boolean).map(Number);
const lock = process.env.CHROME_LOCK ?? 'C:/Users/Oddava/Projects/.chrome-lock';
if (existsSync(resolve(lock, '..'))) for (let i = 0; ; i++) {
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
let bad = 0, n = 0; const errors = [];
const check = (ok, what, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail !== '' ? `: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); if (!ok) bad++; };
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(240000);
  page.on('pageerror', (e) => errors.push(`${e.message}\n${(e.stack ?? '').slice(0, 500)}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/?capture&nopad&${flag('query', '')}`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
  await page.evaluate(async () => {
    const L = window.lab, S = L.spells, R = L.rose;
    const idle = () => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0 });
    const g = (window.G = { input: {}, said: [] });
    L.setInput(() => ({ ...idle(), ...g.input }));
    g.me = L.entities.list.find((e) => e.name === 'you');
    g.step = (s, each) => { for (let i = Math.max(1, Math.round(s * 60)); i > 0; i--) { L.step(1 / 60, 1); each?.(); } };
    g.until = (fn, most, each) => { let t = 0; while (!fn() && t < most) { L.step(1 / 60, 1); each?.(); t += 1 / 60; } return fn() ? +t.toFixed(2) : -1; };
    // (the meadow's light and all it blows by, read with the garden's own light off)
    g.light = () => { R.lift(); const U = L.air.uniforms, o = {}; for (const k in U) { const v = U[k].value; if (v?.isColor) o[k] = v.toArray(); else if (k === 'uAirK') o[k] = v; } o.wind = U.uWind.value.z; return o; };
    g.same = (a, b) => Object.keys(a).filter((k) => [a[k]].flat().some((x, i) => Math.abs(x - [b[k]].flat()[i]) > 0.02 * Math.max(0.2, Math.abs(x))));
    g.rest = () => { const U = L.air.uniforms; return { phase: R.phase, day: +R.day.toFixed(3), hoar: U.uHoar.value.w, land: U.uLandRose.value.w, shock: +U.uShock.value.w.toFixed(3), safe: g.me.safe, locked: R.locked, view: R.view.k, fov: +(L.camera.fov - L.world.fov).toFixed(2), drawn: R.meshes.filter((m) => m.visible).length, css: document.body.classList.contains('garden'), pace: R.pace }; };
    g.pick = () => { S.select(L.keyIndex('rose')); g.step(0.2); };
    g.first = (hold = 0.95) => { g.pick(); S.press(); g.step(hold); S.release(); g.step(0.05); };
    g.second = (hold = 1.3) => { S.press(); g.step(hold); S.release(); g.step(0.05); };
    g.stand = () => { g.first(); return g.until(() => R.phase === 'stand', 5); };
    g.king = async (d = 9) => { await L.kings.whenReady; const K = L.kings.first ?? L.kings, f = L.walker.feet, y = L.walker.yaw, x = f.x + Math.sin(y) * d, z = f.z + Math.cos(y) * d; L.kings.summon(f, y, { skip: true }); K.passive = true; K.show?.(new L.THREE.Vector3(x, L.ground(x, z), z), y + Math.PI); g.step(0.6); g.K = K; g.k = L.entities.list.find((e) => e.king); return Boolean(g.k?.alive); };
    g.general = async (d = 9) => { await L.mahoraga.whenReady; const W = L.mahoraga.wild; S.select(L.keyIndex('mahoraga')); S.press(); g.step(4.3); S.release(); g.until(() => W.phase === 'fight', 20); const f = L.walker.feet, y = L.walker.yaw; W.still = true; W.place(f.x + Math.sin(y + 0.15) * d, f.z + Math.cos(y + 0.15) * d); g.step(0.5); g.m = W.entity ?? L.entities.list.find((e) => /varuun|mahoraga/i.test(e.name)); return Boolean(g.m?.alive); };
    g.key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, key: code.slice(-1), bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1), bubbles: true })); };
    g.anew = (x = 4, z = -6, fx = 4, fz = 20) => { S.release(); L.reset(); g.input = {}; g.step(0.4); L.teleport(x, z, fx, fz); L.player.pitch = 0; g.step(0.6); };
    const was = document.body.textContent; void was;
    g.words = () => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.textContent && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length && +getComputedStyle(e).opacity > 0.05).map((e) => e.textContent.trim()).filter(Boolean);
    L.third = true; g.anew(); R.ready(); g.step(1); g.was = g.light();
  });
  const run = (fn, arg) => page.evaluate(fn, arg);
  const settled = async (what, wait = 3) => {
    const r = await run((w) => { G.step(w); const l = G.light(); return { ...G.rest(), light: G.same(G.was, l) }; }, wait);
    check(r.phase === 'idle' && r.day === 0 && r.hoar === 0 && r.land === 0 && r.shock === 0 && !r.safe && !r.locked && r.view === 0 && Math.abs(r.fov) < 0.1 && r.drawn === 0 && !r.css && r.pace === 1 && r.light.length === 0, `  and ${what}`, r);
  };
  const part = async (title, fn) => { n++; if (only.length && !only.includes(n)) return; console.log(`\n${n}. ${title}`); await run(() => { G.anew(); G.was = G.light(); }); try { await fn(); } catch (e) { check(false, `${title}: threw`, e.message.slice(0, 600)); } };

  await part('on no one, all of it', async () => {
    const r = await run(() => {
      const L = window.lab, R = L.rose, o = { seq: [], safe: true, black: 0 }; const see = () => { if (o.seq.at(-1) !== R.phase) o.seq.push(R.phase); };
      o.stand = G.stand(); G.second(); see(); G.until(() => R.phase === 'after', 14, () => { see(); if (R.phase === 'release' && R.t < 10.8 && !G.me.safe) o.safe = false; }); o.after = G.until(() => R.phase === 'idle', 20, see); return o;
    });
    check(r.stand > 0 && r.seq.join() === 'release,after,idle' && r.safe, 'both casts go through, and nothing reaches the caster meanwhile', r);
    await settled('all of it is gone after');
  });
  await part('let go too soon, both times; held on through the first', async () => {
    const r = await run(() => { const L = window.lab, S = L.spells, R = L.rose, o = {}; G.first(0.4); o.a = R.phase; G.step(1); o.b = R.phase;
      S.press(); G.step(1); S.release(); G.step(0.03); S.press(); o.arm = R.phase; G.until(() => R.phase === 'stand', 5); G.step(1.2); o.heldOn = R.phase; S.release(); G.step(0.1); S.press(); G.step(0.4); o.c = R.phase; S.release(); G.step(0.1); o.d = R.phase; return o; });
    check(r.a === 'fizzle' && r.b === 'idle', 'the first, let go too soon, comes to nothing', r);
    check(r.heldOn === 'stand' && r.c === 'draw' && r.d === 'stand', 'a press held on from the first does not run on into the second; that one, let go too soon, leaves the garden standing', r);
  });
  await part('left to wither, with Orvane in it', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, o = {}; o.king = await G.king(); const l0 = G.k.life, p0 = G.k.pos.clone(); G.stand(); o.hosts = R.hosts; G.K.passive = false; G.step(3); o.held = R.hosts[0]?.bound; o.moved = +G.k.pos.distanceTo(p0).toFixed(2); o.wither = G.until(() => R.phase === 'wither', 14); o.took = +((l0 - G.k.life) / G.k.most).toFixed(3); G.step(1.5); const p1 = G.k.pos.clone(); G.step(3); o.free = +G.k.pos.distanceTo(p1).toFixed(2); o.idle = G.until(() => R.phase === 'idle', 8); return o; });
    check(r.king && r.hosts?.[0]?.bound && r.held && r.moved < 0.3, 'it holds him, and he does nothing', r);
    check(r.wither > 0 && r.took > 0.08 && r.took < 0.4 && r.free > 0.3, 'it withers by itself, has drunk a little, and he is free', r);
  });
  await part('held past its time', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose; G.stand(); G.step(12); L.spells.press(); const t = G.until(() => R.phase === 'release', 6); L.spells.release(); return { t, phase: R.phase }; });
    check(r.t > 0, 'it is spoken, ready or not', r);
  });
  await part('Orvane: hit hard while bound; and killed', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, o = {}; await G.king(); G.me.takes({ kind: 'blow', amount: 60, push: 0, lift: 0, dir: new L.THREE.Vector3(0, 0, 1), from: G.k }); o.me0 = Math.round(G.me.life); G.stand(); const l0 = G.k.life; o.most = G.k.most;
      for (let i = 0; i < 6; i++) { G.k.takes({ kind: 'blast', amount: 120, push: 20, lift: 12, dir: new L.THREE.Vector3(0, 0, 1), spell: 'explosion', phenomenon: 'explosion', p: G.k.pos.clone(), from: G.me }); G.step(0.2); } o.stillBound = R.hosts[0].bound; o.hit = Math.round(l0 - G.k.life);
      o.before = +(G.k.life / G.k.most).toFixed(2); G.second(); let ink = 0; G.until(() => R.phase === 'after', 14, () => { if (R.phase === 'release') ink += L.director.ink ? 1 : 0; }); o.me1 = Math.round(G.me.life); o.life = +(G.k.life / G.k.most).toFixed(2); o.ink = ink; G.until(() => R.phase === 'idle', 20); o.gone = G.until(() => !G.k.alive, 20); return o; });
    check(r.stillBound && r.hit > 100, 'what strikes him in the briars strikes him, and does not free him', r);
    check(r.life === 0 && r.gone >= 0 && r.me1 === 100 && r.ink === 0, 'the garden is the end of him, and its drinking goes to the caster', r);
  });
  await part('Orvane, whole, hunting: the first blow of it to the last', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, o = {}; await G.king(12); G.K.passive = false; G.step(0.5); G.stand(); o.stand = R.phase; o.bound = R.hosts[0]?.bound; o.l0 = +(G.k.life / G.k.most).toFixed(2); if (R.phase === 'stand') G.second(); G.until(() => R.phase === 'after' || R.phase === 'idle', 14); o.life = +(G.k.life / G.k.most).toFixed(2); o.me = Math.round(G.me.life); return o; });
    check(r.bound && r.life === 0, 'cast at him whole and awake, it kills him', r);
  });
  await part('Varuun: struck while bound, and drunk from', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, o = {}; o.up = await G.general(); G.stand(); o.hosts = R.hosts; const y0 = G.m.pos.y, l0 = G.m.life; let high = 0; G.m.takes({ kind: 'blast', amount: 200, push: 40, lift: 20, dir: new L.THREE.Vector3(0, 0, 1), spell: 'explosion', phenomenon: 'explosion', p: G.m.pos.clone(), from: G.me }); G.step(0.8, () => { high = Math.max(high, G.m.pos.y - y0); }); o.high = +high.toFixed(2); o.bound = R.hosts[0]?.bound; o.l0 = l0; o.l1 = G.m.life; G.second(); G.until(() => R.phase === 'after', 14); o.end = G.m.life; o.alive = G.m.alive; G.until(() => R.phase === 'idle', 20); return o; });
    check(r.up && r.hosts?.[0]?.bound && r.bound && r.high < 0.5, 'he is held, and is not thrown out of it', r);
    check(!r.alive || r.end < r.l0 * 0.35, 'the garden takes all but the last of him, or that too', r);
  });
  await part('one of them dead before it blooms', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, o = {}; await G.king(); G.stand(); G.step(0.5); G.k.takes({ kind: 'blast', amount: 1e6, push: 0, lift: 0, dir: new L.THREE.Vector3(0, 0, 1), spell: 'explosion', phenomenon: 'explosion', p: G.k.pos.clone(), from: G.me }); G.step(0.3); o.dead = G.k.life <= 0; G.until(() => !L.director.busy, 6); o.phase = R.phase; if (R.phase === 'stand') { G.second(); o.hosts = R.hosts.length; } o.end = G.until(() => R.phase === 'after', 14); return o; });
    check(r.dead && r.end > 0 && r.hosts === 0, 'it blooms all the same', r);
  });
  await part('anything else pressed while it has them', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose, S = L.spells, o = {}; G.stand(); G.second(); G.step(3); const s0 = S.selected, f0 = L.walker.feet.clone(); G.key('Digit2'); G.step(0.1); o.sel = S.selected === s0; S.press(); G.input = { move: { x: 0, y: 1 }, jump: true, spell: 1, strafe: true, sprint: true }; G.step(1); S.release(); G.input = {}; o.phase = R.phase; o.sel2 = S.selected === s0; o.moved = +L.walker.feet.distanceTo(f0).toFixed(2); o.after = G.until(() => R.phase === 'after', 14); G.step(0.5); G.key('Digit2'); G.step(0.2); o.free = S.selected !== s0; return o; });
    check(r.sel && r.sel2 && r.moved < 0.1 && r.phase === 'release' && r.after > 0, 'nothing is cast, called or walked away with until it is done', r);
    check(r.free, 'and then their hands are their own', r);
  });
  for (const [what, at] of [['as the briars run', 'G.first(); G.step(0.8);'], ['as it stands', 'G.stand(); G.step(1);'], ['as it blooms', 'G.stand(); G.second(); G.step(4.4);'], ['in the instant it breaks', 'G.stand(); G.second(); G.step(8.6);'], ['as the petals come down', 'G.stand(); G.second(); G.step(13);']]) await part(`reset with R ${what}`, async () => {
    const r = await run(async (at) => { await G.king(); await new (Object.getPrototypeOf(async () => {}).constructor)(at)(); const p = window.lab.rose.phase; window.lab.reset(); G.step(0.1); return { p, now: window.lab.rose.phase, safe: G.me.safe }; }, at);
    check(r.p !== 'idle' && r.now === 'idle' && !r.safe, `from '${r.p}'`, r); await settled('the meadow is the meadow', 5);
  });
  await part('Time stopped while the garden stands; and wound back (alone: with Orvane by, a rewind leaves the light changed without it too)', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, S = L.spells, o = {}; G.stand(); S.select(L.keyIndex('time')); G.step(0.1); S.press(); G.step(0.05); S.release(); G.until(() => L.time.stopped, 4); G.step(0.3); o.stopped = L.time.stopped; const left = R.left; G.pick(); S.press(); G.step(1.4); S.release(); o.draws = R.phase; G.step(0.5); o.waits = +(left - R.left).toFixed(3);
      S.select(L.keyIndex('time')); G.step(0.1); S.press(); G.step(0.05); S.release(); G.until(() => !L.time.stopped, 4); G.step(0.4); for (let i = 0; i < 6; i++) { const f = L.walker.feet; L.world.mark?.(f.x + 3 + i, f.z + 3, 1.4, 0, 0.35); G.step(0.2); } G.step(0.6); o.stood = R.phase; o.marked = Boolean(L.world.mark); S.press(); G.until(() => L.time.phase === 'back', 6); G.step(1); o.time = L.time.phase; o.rose = R.phase; S.release(); G.step(0.3); if (L.time.stopped) { S.press(); G.step(0.05); S.release(); } G.until(() => L.time.phase === 'idle', 12); o.iced = Boolean(L.world.iced); return o; });
    check(r.stopped && r.draws === 'stand' && Math.abs(r.waits) < 0.03, 'in stopped time the garden waits, and cannot be told to bloom', r);
    check(r.stood === 'stand' && r.rose === 'idle', 'wound back, it is unmade', r); await settled('the meadow is the meadow', 4);
  });
  await part('the Abyss opened while it stands, and as the petals come down', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose, S = L.spells, o = {}; const abyss = () => { S.select(L.keyIndex('domain')); G.step(0.2); S.press(); G.step(1.6); S.release(); }; G.stand(); abyss(); o.a = R.phase; G.until(() => L.domain.phase === 'open', 5); o.open = L.domain.phase; G.until(() => R.phase === 'idle', 8); o.b = R.phase; G.anew();
      o.dom0 = L.domain.phase; o.st = G.stand(); o.ph = R.phase; G.second(); o.ph2 = R.phase; o.aft = G.until(() => R.phase === 'after', 14); o.at = R.phase; abyss(); o.dom = G.until(() => L.domain.inside, 6); o.domPhase = L.domain.phase; o.within = L.domain.within; G.step(0.2); o.inside = Boolean(L.domain.inside); o.drawn = R.meshes.filter((m) => m.visible).length; G.until(() => R.phase === 'idle', 25); L.domain.clear(); G.step(0.5); return o; });
    check(r.a === 'wither' && r.b === 'idle', 'the garden withers as it opens', r); check(r.inside && r.drawn === 0, 'nothing of it is seen inside', r); await settled('the meadow is the meadow', 6);
  });
  await part('the Shrine called while it stands', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose, S = L.spells, o = {}; G.stand(); S.select(L.keyIndex('shrine')); G.step(0.2); S.press(); G.step(0.15); L.shrine.vow(24 - L.shrine.size); L.shrine.choose(1); G.step(0.1); S.release(); G.until(() => L.shrine.phase === 'live', 5); o.shrine = L.shrine.phase; o.rose = R.phase; G.pick(); S.press(); G.step(1.2); S.release(); G.step(0.1); o.barred = R.phase; G.until(() => L.shrine.phase === 'idle', 30); G.until(() => R.phase === 'idle', 10); return o; });
    check(r.shrine === 'live' && r.rose !== 'stand' && ['idle', 'wither'].includes(r.barred), 'it withers, and cannot be begun under the Shrine', r); await settled('the meadow is the meadow', 6);
  });
  await part('struck, seized and felled in the middle', async () => {
    const r = await run(async () => { const L = window.lab, R = L.rose, S = L.spells, o = {}; await G.king(20); const blow = (a) => G.me.takes({ kind: 'blow', amount: a, push: 6, lift: 4, dir: new L.THREE.Vector3(0, 0, 1), from: G.k });
      G.pick(); S.press(); G.step(1); blow(500); o.felled = G.me.felled; G.step(0.2); S.release(); G.step(0.6); o.a = R.phase; G.until(() => !G.me.felled, 6); G.step(3); G.stand(); G.second(); G.step(3); const l = G.me.life; blow(500); o.safe = G.me.life >= l && !G.me.felled; o.hold = G.me.hold(G.k); G.until(() => R.phase === 'after', 14); G.step(0.1); o.l0 = G.me.life; blow(10); o.l1 = G.me.life; return o; });
    check(r.felled && r.a === 'idle', 'felled with the palm still up, it comes to nothing', r); check(r.safe && !r.hold, 'nothing strikes or seizes them while the land is stopped', r); check(r.l1 < r.l0, 'and after it, things do again', r);
  });
  await part('from a roof; from the air; over water', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose, S = L.spells, o = {}; G.pick(); L.walker.fly(true); L.walker.feet.y += 8; G.step(0.3); o.flying = L.walker.flying; S.press(); o.down = G.until(() => R.phase === 'gather', 8); G.step(1); S.release(); G.step(0.05); o.phase = R.phase; G.until(() => R.phase === 'stand', 5); o.y = +(L.walker.feet.y - L.ground(L.walker.feet.x, L.walker.feet.z)).toFixed(2); return o; });
    check(r.flying && r.down >= 0 && r.phase === 'arm' && r.y < 0.4, 'cast in the air, they come down to the ground for it', r);
    const w = await run(() => { // (the nearest water: how it is stood on while it is ice, and when it is not)
      const L = window.lab, R = L.rose, W = L.world, o = {}; L.reset(); G.step(0.4); let at = null, deep = W.water - 0.25; for (let r = 4; r < 60; r += 1.5) for (let a = 0; a < 6.28; a += 0.05) { const x = 4 + Math.sin(a) * r, z = -6 + Math.cos(a) * r, g = L.ground(x, z); if (g < deep) { deep = g; at = [x, z]; } }
      if (!at) return { none: true }; o.deep = +(W.water - deep).toFixed(2); o.at = at.map((v) => +v.toFixed(1)); L.reset(); G.step(0.4); let x = at[0], z = at[1]; const d = Math.hypot(4 - x, -6 - z), ux = (4 - x) / d, uz = (-6 - z) / d; while (L.ground(x, z) < W.water + 0.15) { x += ux * 0.5; z += uz * 0.5; } L.teleport(x + ux, z + uz, at[0], at[1]); G.step(0.5);
      G.stand(); G.second(); G.until(() => R.phase === 'after', 14); L.teleport(at[0], at[1], at[0] + 1, at[1]); G.step(0.4); o.onIce = +(L.walker.feet.y - W.water).toFixed(2); G.until(() => R.phase === 'idle', 20); G.step(2); o.after = +(L.walker.feet.y - W.water).toFixed(2); return o; });
    check(w.none || (w.onIce > -0.1 && w.after < w.onIce + 0.05), 'on water it has frozen they stand; thawed, it is water', w); await settled('the meadow is the meadow', 3);
  });
  await part('put down for another spell; the book; first person', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose, S = L.spells, o = {}; G.pick(); S.press(); G.step(0.6); S.select(0); S.release(); G.step(0.8); o.a = R.phase; L.third = false; G.stand(); S.select(0); G.step(0.3); S.press(); G.step(0.4); S.release(); G.step(0.5); o.b = R.phase; G.pick(); G.second(); o.c = R.phase; G.until(() => R.phase === 'idle', 40); L.third = true; return o; });
    check(r.a === 'idle' && r.b === 'stand' && r.c === 'release', 'put down half drawn it is nothing; other spells are cast while the garden stands; and it is told to bloom through their own eyes', r); await settled('the meadow is the meadow', 4);
  });
  await part('five times over', async () => {
    const r = await run(() => { const L = window.lab, R = L.rose, o = { mem: [], counts: [] }; for (let i = 0; i < 5; i++) { G.stand(); G.second(); G.until(() => R.phase === 'after', 14); o.counts.push(Object.values(R.counts).join()); G.until(() => R.phase === 'idle', 20); G.step(0.2); o.mem.push(`${L.renderer.info.memory.geometries}g ${L.renderer.info.memory.textures}t`); } return o; });
    check(new Set(r.mem).size === 1, 'nothing more is kept each time', r); await settled('the meadow is the meadow', 4);
  });
  await part('without it: Orvane called, and the meadow made again', async () => {
    const r = await run(async () => { const o = {}; o.king = await G.king(); G.step(2); o.wind = [G.was.wind, window.lab.air.uniforms.uWind.value.z]; window.lab.reset(); G.step(0.1); o.windAfter = window.lab.air.uniforms.uWind.value.z; return o; });
    check(r.king, 'he came', r); await settled('the meadow is the meadow', 5);
  });
  check(errors.length === 0, 'nothing went wrong in the page', errors.slice(0, 4).join(' | '));
} finally { await browser.close(); server.close(); try { rmdirSync(lock); } catch { /* not ours, or gone */ } }
console.log(bad ? `\n${bad} failed` : '\nall well');
process.exit(bad ? 1 : 0);
