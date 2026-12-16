// Boss Mode, played through as a player goes, in real time, in the built page (dist/), headless and muted:
//   the title's Bosses page (a card each: medallion, name, its difficulties, the best of each) and its leaderboard (with no
//   Patch here: "Leaderboards appear when playing on Patch"); Orvane chosen: Boss Mode is loaded, his nine carried, the
//   feel director on, his authored body; his arrival, and his band within 3 s of his standing; Tab says the book is
//   sealed; a scripted player fights him (dashing on his glint, a counter after a perfect slip, fire now and then),
//   kept from falling, and he is finished off; the result: won, graded, its numbers the why log's, the best kept and
//   "New best!"; Retry is the fight again, at once; then left to beat them: Felled, no grade; Back to Bosses; Mahoraga:
//   the ritual, the fight, a Cleave through him, his fall, the result; P, Leave the fight is the Bosses page; Leave to
//   the title; and the sandbox, after all of it, is as it was: the player's own spells, no director, no boss.
// Sprint 1 (C): a scored moment named as it happens, and the opening it earns said once, its seconds on slot 9, the HUD
//   up through the break; Retry is the fight within 3 s, his arrival skipped; Easy (?level=easy): the first fall a
//   knock-down and a safe get-up, "1 fall left", the second the end, its result on its own board and best; Mahoraga on
//   Easy, his Retry skipping the ritual; Training (?boss=training): the drills with plain hints, no development keys,
//   N for the next, the pause menu's drills and its way out to the Bosses page.
// Stills in shots/work/bm-*.png.
//   CHROME=... node tools/boss-mode-check.mjs [--port 5671] [--fast]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { NAMES } from '../src/names.js';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const out = resolve(here, 'shots/work'); mkdirSync(out, { recursive: true });
const root = resolve(here, 'dist');
const types = { '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
const port = Number(flag('port', 5671));
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const base = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu', '--force_high_performance_gpu'] });
let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };
const errors = [], glb = [];
const CUSTOM = ['wind', 'growth', 'fire', 'frost', 'tornado', 'shrine', 'purple', 'king', 'mahoraga'];
// (set 2, the loadouts fought since Sprint 2: boss-loadouts DESIGN §1)
const LOADOUT = { orvane: ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain'], mahoraga: ['fire', 'frost', 'smite', 'earth', 'singularity', 'vermilion', 'time', 'cleave', 'shrine'] };
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  ctx.setDefaultTimeout(240000);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
  p.on('request', (r) => { if (/\.glb$/.test(r.url())) glb.push(r.url().replace(base, '')); });
  const shot = (name) => p.screenshot({ path: resolve(out, `bm-${name}.png`) });
  const wait = (ms) => p.waitForTimeout(ms);
  // (a boss is chosen by his card's Normal: `choose('fight', 'Orvane')`)
  const choose = (what, text = null) => p.evaluate(([what, text]) => { const b = [...document.querySelectorAll(`#lobby button[data-do="${what}"]`)].find((x) => !text || (x.dataset.boss ? x.dataset.boss === text.toLowerCase() && x.dataset.level === 'normal' : x.textContent.includes(text))); b?.click(); return Boolean(b); }, [what, text]);
  // (Boss Mode's pages draw themselves, in #bosses: the whole of the menu's text is read)
  const menu = () => p.evaluate(() => ({ page: document.getElementById('lobby').dataset.page, shown: !document.getElementById('lobby').hidden && !document.getElementById('lobby').classList.contains('gone'), buttons: [...document.querySelectorAll('#lobby button')].map((b) => b.dataset.do), text: document.getElementById('lobby').innerText ?? '' }));

  // ---- a plain load (what Patch launches): the main menu over the title's picture, once loaded; and its Bosses ----
  await p.goto(`${base}?nopad&nomusic`);
  await p.waitForFunction(() => window.lab?.ready && document.body.classList.contains('covered'));
  await p.evaluate((c) => { localStorage.setItem('small-magic.bar', JSON.stringify(c)); localStorage.removeItem('small-magic.boss-best'); }, CUSTOM);
  await wait(1500);
  let m = await menu();
  const cover = await p.evaluate(() => ({ title: !document.getElementById('title').hidden && !document.getElementById('title').classList.contains('gone'), begin: !document.getElementById('begin').hidden, begun: Boolean(window.lab.bossUi) && document.body.classList.contains('covered'), url: location.search }));
  ok(m.shown && m.page === 'main' && cover.title && !cover.begin, 'a plain load: the main menu over the title picture, no "Click to begin"', JSON.stringify(cover));
  ok(m.buttons.slice(0, 2).join(' ') === 'sandbox bosses', 'Bosses second, under Sandbox', m.buttons.join(' '));
  ok(!/duel|boss|sandbox/.test(cover.url), 'the address is the plain one', cover.url);
  await shot('menu-plain');
  // (the medallions were the loading's: gone under the menu; the main menu's foot has no Esc, there being nothing to go back to)
  const look = await p.evaluate(() => ({ medallions: Number(getComputedStyle(document.getElementById('foot')).opacity), foot: document.querySelector('#lobby .foot')?.textContent }));
  ok(look.medallions < 0.05 && !/Esc/.test(look.foot ?? ''), 'the medallions are gone under the menu, and its foot says no Esc', JSON.stringify(look));
  await p.keyboard.press('Escape'); await wait(300);
  ok((await menu()).page === 'main' && (await menu()).shown, 'Esc on the main menu does nothing');
  // (and at 4:3 and 21:9, nothing of the menu over the picture's painted name: x 32-75%, y 58-95% of it, set at 35% 88%)
  for (const [w, h] of [[1024, 768], [2520, 1080], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h }); await wait(500);
    const over = await p.evaluate(() => {
      const W = innerWidth, H = innerHeight, k = Math.max(W / 2560, H / 1440), pw = 2560 * k, ph = 1440 * k, ox = (W - pw) * 0.35, oy = (H - ph) * 0.88;
      const name = { l: ox + 0.32 * pw, t: oy + 0.58 * ph, r: ox + 0.75 * pw, b: oy + 0.95 * ph };
      return [...document.querySelectorAll('#lobby button, #lobby .foot, #lobby p')].map((e) => e.getBoundingClientRect()).filter((q) => q.width && q.right > name.l && q.left < name.r && q.bottom > name.t && q.top < name.b).length;
    });
    ok(over === 0, `${w}x${h}: the menu is clear of the painted name`, `${over} over it`);
    await shot(`menu-${w}x${h}`);
  }
  // (a refresh on the main menu is the main menu)
  await p.reload(); await p.waitForFunction(() => window.lab?.ready && document.body.classList.contains('covered'));
  ok((await menu()).page === 'main', 'a refresh on it is the main menu again');
  await choose('bosses'); await wait(1200);
  m = await menu();
  // (the three names, his difficulties a row of choices under each; the one in hand on the stage, boss-stage.js)
  const cards = await p.evaluate(() => [...document.querySelectorAll('#bosses .bp-b')].map((c) => ({ name: c.querySelector('.bp-n')?.firstChild?.textContent, levels: [...c.querySelectorAll('button[data-do="fight"]')].map((b) => b.dataset.level).join('/'), on: c.classList.contains('on') })));
  ok(m.page === 'bosses' && cards.length === 4 && cards.map((c) => `${c.name}:${c.levels}`).join(' ') === `Hyperion:easy/normal/hard Erebus:easy/normal/hard Orvane:easy/normal ${NAMES.mahoraga.name}:easy/normal` && cards.map((c) => c.on).join() === 'true,false,false,false' && await p.evaluate(() => !document.getElementById('boss-stage').hidden), 'the Bosses page: a name each, and his difficulties; Hyperion on the stage', JSON.stringify(cards));
  await shot('bosses');
  // (with the keys: down steps from one card to the next, from Hyperion · Easy, where it begins)
  const at0 = await p.evaluate(() => document.querySelector('#bosses button.at')?.dataset);
  await p.keyboard.press('ArrowDown'); await wait(200);
  const at = await p.evaluate(() => document.querySelector('#bosses button.at')?.dataset.boss);
  ok(at0?.boss === 'hyperion' && at0?.level === 'easy' && at === 'erebus', 'the keys move between the cards', `${at0?.boss}/${at0?.level} -> ${at}`);
  await p.keyboard.press('ArrowUp');
  await wait(200); m = await menu();
  ok(m.page === 'bosses' && /Leaderboards appear when playing on Patch/.test(m.text), 'the leaderboard beside them, with no Patch here, says where it is', m.text.slice(0, 120));

  // ---- Orvane: Boss Mode loaded ----
  await Promise.all([p.waitForNavigation(), choose('fight', 'Orvane')]);
  await p.waitForFunction(() => window.lab?.ready);
  let s = await p.evaluate(() => { const L = window.lab; return { search: location.search, fight: Boolean(L.bossFight), vfx: Boolean(L.vfx), intercept: Boolean(L.intercept), owns: L.feelBus.owns('break'), kept: localStorage.getItem('small-magic.bar') }; });
  const names = await p.evaluate(() => { const L = window.lab; const all = ['fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic', 'mahoraga', 'domain', 'shrine', 'king', 'earth', 'ward', 'gaze', 'constellation', 'smite', 'vermilion']; return L.spells.bar.map((i) => all.find((k) => L.keyIndex(k) === i)); });
  ok(/boss=orvane/.test(s.search) && !/duel/.test(s.search), 'Bosses > Orvane loads Boss Mode for him', s.search);
  ok(JSON.stringify(names) === JSON.stringify(LOADOUT.orvane), 'his nine spells on keys 1 to 9', names.join(' '));
  ok(s.fight && s.vfx && s.intercept && s.owns, 'the feel director on, its vfx and answers made', JSON.stringify({ vfx: s.vfx, intercept: s.intercept, owns: s.owns }));
  ok(s.kept === JSON.stringify(CUSTOM), 'what they carry otherwise is left as it was kept');
  await wait(800);
  await p.mouse.click(640, 360);
  await p.waitForFunction(() => window.lab.bossFight.phase === 'arrive', null, { timeout: 120000 });
  const opening = (async () => { await wait(5600); await shot('orvane-opening'); await wait(3200); await shot('orvane-risen'); })();
  ok(glb.some((u) => /orvane_model\.glb/.test(u)), 'his authored body is loaded', glb.join(' '));
  // the arrival: when he has risen (8.3 s into it), and when his band is on
  const arrival = await p.evaluate(() => new Promise((done) => {
    // (his arrival is 9.8 s of his own clock, which is the frame's time held to 1/20 s at most, as the game holds it:
    // he has risen 8.3 s into it, king.js enterTick. Counted here the same way, so a slow headless frame is fair)
    const K = window.lab.kings.first; let t = null, band = null, last = performance.now();
    const frame = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (t === null && K.seq === 'enter') t = 0; else if (t !== null) t += dt;
      const b = document.querySelector('#cb .band');
      if (t !== null && band === null && b?.classList.contains('on') && Number(getComputedStyle(b).opacity) > 0.5) band = t;
      if (band !== null || (t ?? 0) > 30) return done({ risen: 8.3, band, phase: K.phase });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }));
  ok(arrival.risen !== null && arrival.band !== null && arrival.band - arrival.risen <= 3.0, 'his band shows within 3 s of his standing', JSON.stringify(arrival));
  await opening;
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 60000 });
  await shot('orvane-fight');
  // Tab: the book is sealed
  await p.keyboard.press('Tab'); await wait(300);
  s = await p.evaluate(() => ({ book: window.lab.book.shown, prompt: document.getElementById('prompt').classList.contains('on'), say: document.querySelector('#prompt .say')?.textContent }));
  ok(!s.book && s.prompt && /sealed/.test(s.say), 'Tab: the book stays shut, and says it is sealed', JSON.stringify(s));
  await shot('orvane-sealed');
  // no flying: Space twice, quickly, and they do not go up
  await p.keyboard.press('Space'); await wait(110); await p.keyboard.press('Space');
  let flew = false, high = 0;
  for (let i = 0; i < 16; i++) { const f = await p.evaluate(() => { const L = window.lab, w = L.walker; return { fly: w.flying, up: w.feet.y - L.ground(w.feet.x, w.feet.z) }; }); flew = flew || f.fly; high = Math.max(high, f.up); await wait(100); }
  ok(!flew && high < 1.6, 'in a boss fight, Space twice does not fly: a jump at most', JSON.stringify({ flew, high: +high.toFixed(2) }));

  // the limits: Unlimited Void waits for an opening, and the spell hand says so with a lock
  // (at the fight's start, before anything has opened him)
  let lim = await p.evaluate(() => ({ void: window.lab.bossFight.status('domain'), marks: [...document.querySelectorAll('#spells .slot > .bl')].map((e) => e.dataset.state) }));
  ok(lim.void.why === 'opening' && lim.marks.length >= 6 && lim.marks.includes('opening'), 'Unlimited Void waits for an opening, and the hand shows its lock and the resting spells', JSON.stringify(lim));
  await p.evaluate(() => { const L = window.lab; L.spells.select(L.keyIndex('domain')); L.spells.press(); L.spells.release(); L.spells.select(L.keyIndex('fire')); });
  await wait(300);
  const said = await p.evaluate(() => document.querySelector('#prompt .say')?.textContent);
  ok(/locked until an opening: break his posture/.test(said ?? ''), 'pressed without one, it is not cast, and says what opens it', said);
  // the scripted player: dashes on his glint (perfect), a counter after, fire now and then; kept from falling
  await p.evaluate(() => {
    const L = window.lab, T = L.THREE, inp = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', dash: false };
    L.setInput(() => { const o = { ...inp, move: { ...inp.move }, look: { ...inp.look } }; inp.dash = false; return o; });
    const B = window.BOT = { t: 0, plan: [], cast: null, cool: 1, counterAt: 0, guard: true, on: true, events: {} };
    const P = L.summoner, take = P.takes.bind(P);
    P.takes = (h) => { take(h); if (B.guard && P.life < 35) P.clear(); };
    L.feelBus.on('*', (_, type) => { B.events[type] = (B.events[type] ?? 0) + 1; });
    L.feelBus.on('tell', (e) => { if (!B.on) return; const eta = e.eta ?? 0.5; B.plan.push({ t: B.t + Math.max(0, eta - (e.kind === 'peril' ? 0.3 : 0.09)), what: 'dash' }); B.plan.sort((a, b) => a.t - b.t); });
    L.feelBus.on('perfectSlip', () => { B.counterAt = B.t + 0.12; });
    const press = (key, hold) => { const i = L.keyIndex(key); L.spells.select(i); L.spells.press(); B.cast = { t: 0, hold }; };
    let last = performance.now();
    const frame = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; B.t += dt;
      if (B.on) {
        const foe = L.kings.first.phase === 'fight' ? L.kings.first.entity : L.mahoraga.wild.entity.alive ? L.mahoraga.wild.entity : null;
        if (foe) {
          const c = L.camera.position, dv = new T.Vector3(); L.camera.getWorldDirection(dv);
          const tx = foe.pos.x - c.x, tz = foe.pos.z - c.z; let dy = Math.atan2(tx, tz) - Math.atan2(dv.x, dv.z); dy -= Math.round(dy / (Math.PI * 2)) * Math.PI * 2;
          L.walker.yaw += 0.5 * dy;
        }
        while (B.plan.length && B.plan[0].t <= B.t) { B.plan.shift(); inp.dash = true; inp.move.x = Math.random() < 0.5 ? 1 : -1; inp.move.y = -0.6; B.release = B.t + 0.15; }
        if (B.release && B.t > B.release) { inp.move.x = inp.move.y = 0; B.release = 0; }
        B.cool -= dt;
        if (B.cast) { B.cast.t += dt; if (B.cast.t >= B.cast.hold) { L.spells.release(); B.cast = null; } }
        else if (foe) { if (B.counterAt && B.t >= B.counterAt) { B.counterAt = 0; press('fire', 0.12); B.cool = 1.2; } else if (B.cool <= 0) { press('fire', 0.35); B.cool = 1.6; } }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await wait(12000);
  await shot('orvane-midfight');
  // (a posture break: his balance nearly gone, and struck. The scripted player is held first and any opening it earned
  // let run out, so the break is a fresh one and nothing of the player's is called over it in the moment it is read)
  await p.evaluate(() => { window.BOT.on = false; window.lab.spells.release(); });
  await p.waitForFunction(() => !(window.lab.bossFight.opening > 0), null, { timeout: 15000 }).catch(() => {});
  await p.evaluate(() => { const L = window.lab, K = L.kings.first; window.__calls = []; L.feelBus.on('hud:call', (e) => window.__calls.push(`${e?.text ?? ''}${e?.sub ? ` | ${e.sub}` : ''}`)); K.test.set({ posture: 0.97 }); K.test.take({ kind: 'fire', amount: 60, from: L.summoner, dir: new L.THREE.Vector3(0, 0, 1) }); });
  await wait(300);
  // (what was called of it: every call since the blow, and what the HUD shows now; it is up for 2.6 s)
  const breakCall = await p.evaluate(() => [...window.__calls, window.lab.combat.called].join(' / '));
  await p.evaluate(() => { window.BOT.on = true; });
  await wait(400);
  await shot('orvane-break');
  lim = await p.evaluate(() => ({ void: window.lab.bossFight.status('domain'), opening: +window.lab.bossFight.opening.toFixed(1), marks: [...document.querySelectorAll('#spells .slot > .bl')].map((e) => e.dataset.state), secs: document.querySelector('#spells .slot > .bl[data-state="open"] .bl-t')?.textContent, called: window.lab.combat.called, hushed: document.body.classList.contains('hud-hush') }));
  ok(lim.void.ok && lim.opening > 0, 'the break opens him: Unlimited Void may be cast', JSON.stringify(lim));
  ok(/Posture broken/.test(breakCall) && breakCall.includes(`Opening: 9 ${NAMES.domain.name} ready, 8 s`), 'the break is named as it happens, and the opening said under it', breakCall);
  ok(/^[1-8]$/.test(lim.secs ?? '') && !lim.hushed, "slot 9 shows the opening's seconds, and the HUD stays up through the break", JSON.stringify({ secs: lim.secs, hushed: lim.hushed }));
  await shot('orvane-opening-unlocked');
  // (helpers for the limits: a spell taken up and the button pressed and let go, as a player does, the scripted player
  // paused; what a spell's limit says now; and the rim on the foe while their time stop holds)
  // (chosen, then pressed a moment later, as a hand does: a press in the same instant as the choice goes to the spell before it)
  const tap = (key, ms = 150) => p.evaluate(async ([key, ms]) => { const L = window.lab; L.spells.select(L.keyIndex(key)); await new Promise((r) => setTimeout(r, 100)); L.spells.press(); await new Promise((r) => setTimeout(r, ms)); L.spells.release(); }, [key, ms]);
  const pick = (key) => p.evaluate((key) => { const L = window.lab; L.spells.select(L.keyIndex(key)); }, key);
  const st = (key) => p.evaluate((key) => window.lab.bossFight.status(key), key);
  const rim = (who) => p.evaluate((who) => { const L = window.lab, m = who === 'orvane' ? L.kings.first.bodyMesh : L.mahoraga.wild.bodyMesh; return Boolean(m?.children.some((c) => c.isSkinnedMesh && c.visible)); }, who);
  // the Void's one charge, cast in the opening: spent, and still spent after switching away and back
  await p.evaluate(() => { window.BOT.on = false; window.lab.spells.release(); });
  // (the staff's own breath after the scripted player's last bolt: a press inside it does nothing, as for anyone)
  await wait(1500);
  // (his opening may have run out while the stills were taken: opened again if so, as a break would)
  // (or about to: under 3 s left, it could close between this and the press)
  const opened0 = await p.evaluate(() => { const F = window.lab.bossFight, was = +F.opening.toFixed(2); if (!F.status('domain').ok || F.opening < 3) F.test.open(); return was; });
  console.log(`     (opening left before the Void: ${opened0} s)`);
  await wait(200);
  // (held through the words: a short press of it comes to nothing, domain.js)
  await tap('domain', 1600);
  // (its charge is spent as the Void opens, once its few words are said)
  await p.waitForFunction(() => window.lab.bossFight.status('domain').why === 'spent', null, { timeout: 8000 }).catch(() => {});
  let v0 = await st('domain');
  for (let i = 0; i < 3; i++) { await pick('fire'); await wait(250); await pick('domain'); await wait(250); }
  const v1 = await st('domain');
  ok(v0.why === 'spent' && v1.why === 'spent' && v1.charges === 0, 'Unlimited Void cast: its charge is spent, and stays spent across switching away and back', JSON.stringify({ v0, v1 }));
  await pick('fire'); await wait(4000);
  // (held, it stands its 6 s in a boss fight: gone before The World)
  await p.waitForFunction(() => window.lab.domain.phase === 'idle', null, { timeout: 12000 }).catch(() => {});
  // The World: cast, then ended by pressing it again; its rest begins only as time moves
  await p.evaluate(() => { window.lab.walker.place(window.lab.walker.feet.x, window.lab.walker.feet.z, window.lab.walker.yaw); });
  // (The World is called for 1.3 s before time stops: time.js CALL)
  await tap('time', 120); await wait(2200);
  const w0 = await p.evaluate(() => ({ stopped: window.lab.time.stopped, st: window.lab.bossFight.status('time') }));
  const rim0 = await rim('orvane');
  await shot('orvane-world-rim');
  await tap('time', 120); await wait(700);
  const w1 = await p.evaluate(() => ({ stopped: window.lab.time.stopped, st: window.lab.bossFight.status('time') }));
  ok(w0.stopped && !w1.stopped, 'The World, pressed again in a boss fight: the time stop ends', JSON.stringify({ w0, w1 }));
  ok(w0.st.ok && w1.st.why === 'cool', 'and its rest begins only as time moves', JSON.stringify({ during: w0.st, after: w1.st }));
  ok(rim0, 'while it held, he wore his rim of light');
  await wait(600);
  ok(!(await rim('orvane')), 'and it is gone as time moves');
  await pick('fire'); await p.evaluate(() => { window.BOT.on = true; });
  // the guard on what reaches him: no blow over 12% of his life; no falling past a phase while it turns
  const rail = await p.evaluate(async () => {
    const L = window.lab, K = L.kings.first, T = L.THREE, hit = (a) => K.test.take({ kind: 'fire', amount: a, from: L.summoner, dir: new T.Vector3(0, 0, 1) });
    // (one blow measured alone: the scripted player's bolts that landed in the last moments are no part of it)
    L.bossFight.rail.clear();
    // (from near-full life, well clear of a phase's floor, which would hold the blow short of 12% by itself)
    K.life = 0.95; const a0 = K.life; hit(2000); const a1 = K.life;
    await new Promise((r) => setTimeout(r, 3300));
    K.life = 0.7; const b0 = K.life; hit(300); const b1 = K.life; hit(300); const b2 = K.life;
    return { big: +(a0 - a1).toFixed(3), floor: [b0, b1, b2].map((v) => +v.toFixed(3)) };
  });
  ok(rail.big <= 0.1205 && rail.big > 0.05, 'a 2000 blow takes no more than 12% of his life', JSON.stringify(rail));
  ok(rail.floor[1] >= 0.666 && rail.floor[2] >= 0.666, 'and damage past two thirds of his life waits there while his phase turns', JSON.stringify(rail.floor));
  await wait(10000);
  // finished off
  // (his life set nearly to nothing by hand, and a last blow: the rail would rightly hold off a scripted kill)
  await p.evaluate(() => { const L = window.lab, K = L.kings.first; window.BOT.on = false; L.spells.release(); K.life = 0.004; for (let i = 0; i < 4 && K.life > 0; i++) K.test.take({ kind: 'fire', amount: 60, from: L.summoner, dir: new L.THREE.Vector3(0, 0, 1) }); });
  await p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'result' && !document.getElementById('lobby').hidden, null, { timeout: 30000 });
  await wait(1200);
  const won = await p.evaluate(() => {
    const L = window.lab, r = L.bossUi.last, E = L.why.entries, cut = E.findIndex((e) => e.type === 'note' && /boss mode:/.test(e.text));
    const before = E.slice(0, cut < 0 ? E.length : cut), hits = before.filter((e) => e.type === 'hit');
    const by = {}; for (const h of hits) by[h.move || h.by] = (by[h.move || h.by] ?? 0) + 1;
    return { r: { v: r.v, set: r.set, won: r.won, grade: r.grade, score: r.score, time: +r.time.toFixed(1), hits: r.hits, damage: r.damage, perfect: r.perfect, counters: r.counters, breaks: r.breaks, verdictBroken: r.verdictBroken, most: r.most, casts: r.casts, best: r.best, parts: r.parts }, why: { hits: hits.length, damage: Math.round(hits.reduce((a, h) => a + h.amount, 0)), perfect: before.filter((e) => e.type === 'met' && e.result === 'perfectDodge').length, by }, events: window.BOT.events, text: document.getElementById('lobby').innerText, kept: localStorage.getItem('small-magic.boss-best') };
  });
  console.log('     orvane result:', JSON.stringify(won.r));
  console.log('     why log:', JSON.stringify(won.why), 'bus:', JSON.stringify(won.events));
  ok(won.r.won && /^[SABCD]$/.test(won.r.grade) && won.r.score >= 0, 'the result: won, and graded', `${won.r.grade} ${won.r.score}`);
  ok(won.r.hits === won.why.hits && won.r.damage === won.why.damage && won.r.perfect === won.why.perfect, 'its hits, damage and perfect dodges are the why log\'s', JSON.stringify({ r: [won.r.hits, won.r.damage, won.r.perfect], why: [won.why.hits, won.why.damage, won.why.perfect] }));
  ok(!won.r.most || won.why.by[won.r.most.move] === won.r.most.n, 'what struck them most is the why log\'s', JSON.stringify(won.r.most));
  ok(won.r.breaks >= 1, 'the posture break is counted', won.r.breaks);
  ok((won.r.casts.fire ?? 0) >= 3, 'the spells cast are counted', JSON.stringify(won.r.casts));
  ok(won.r.best && /New best!|First clear!/.test(won.text) && /"orvane-2"/.test(won.kept ?? '') && !/"orvane"/.test(won.kept ?? '') && won.r.set === 2 && won.r.v === 3, 'the best is kept on his set 2 board (orvane-2), and said; the result is v3, set 2', won.kept);
  ok(/Leaderboards appear when playing on Patch/.test(won.text), 'with no Patch, the result says where leaderboards are');
  await shot('orvane-result-win');

  // Retry: the fight again, at once, his arrival skipped: live within 3 s
  const retry0 = Date.now();
  await choose('retry');
  const retryLive = await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 15000 }).then(() => (Date.now() - retry0) / 1000).catch(() => null);
  s = await p.evaluate(() => ({ phase: window.lab.bossFight.phase, menu: !document.getElementById('lobby').hidden && !document.getElementById('lobby').classList.contains('gone'), king: window.lab.kings.first.phase, skipped: window.lab.bossFight.skipped }));
  ok(retryLive !== null && retryLive <= 3 && s.skipped && !s.menu, 'Retry: he is there again at once, his arrival skipped, the fight live within 3 s', JSON.stringify({ ...s, seconds: retryLive }));
  await shot('orvane-retry');
  // (Retry is a new fight: every limit as it was at the start, The World's rest and the Void's spent charge too)
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 60000 });
  const reset = await p.evaluate(() => ({ time: window.lab.bossFight.status('time'), void: window.lab.bossFight.status('domain') }));
  ok(reset.time.ok && reset.void.charges === 1, 'Retry resets every limit', JSON.stringify(reset));
  // then left to beat them: no guard, and he in earnest
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 60000 });
  await p.evaluate(() => { const B = window.BOT; B.guard = false; B.on = false; window.lab.kings.first.test.setMood?.(0.95); });
  const fell = await p.waitForFunction(() => window.lab.summoner.felled, null, { timeout: 45000 }).then(() => true).catch(() => false);
  // (else his blows, by hand, each outside the 0.6 s of grace after the one before)
  if (!fell) await p.evaluate(async () => { const L = window.lab, K = L.kings.first; for (let i = 0; i < 12 && !L.summoner.felled; i++) { L.summoner.takes({ kind: 'blow', amount: 45, move: 'hammer', from: K.entity, dir: new L.THREE.Vector3(0, 0, 1), push: 0 }); await new Promise((r) => setTimeout(r, 800)); } });
  console.log(`     he felled them himself: ${fell}`);
  await wait(1100); await shot('orvane-felled');
  await p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'result' && !document.getElementById('lobby').hidden, null, { timeout: 30000 });
  await wait(1000);
  const lost = await p.evaluate(() => ({ r: window.lab.bossUi.last, none: !document.querySelector('#bosses .rp-grade'), at: document.querySelector('#bosses button.at')?.dataset.do, text: document.getElementById('lobby').innerText }));
  ok(!lost.r.won && lost.r.grade === null && lost.none && /Orvane · Normal\s+Defeat\s+Time\s+\d:\d\d/.test(lost.text) && lost.at === 'retry', 'a fall: "Orvane · Normal", "Defeat", its time, no grade, Retry chosen', `${lost.r.hits} hits, ${lost.r.damage} damage, most ${lost.r.most?.name}`);
  await shot('orvane-result-loss');

  // ---- Back to Bosses, and Mahoraga, here ----
  await choose('tobosses'); await wait(800);
  m = await menu();
  ok(m.page === 'bosses' && m.buttons.includes('title'), 'Back to Bosses: the Bosses page, here', m.buttons.join(' '));
  ok(!/boss/.test(await p.evaluate(() => location.search)), 'and the address is the plain one again', await p.evaluate(() => location.search));
  const pbCard = await p.evaluate(() => { document.querySelector('#bosses button[data-boss="orvane"][data-level="normal"]').dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); return document.querySelector('#bosses .bp-say').innerText.replace(/\s+/g, ' '); });
  ok(/[SABCD] \d+ · \d+:\d\d/.test(pbCard ?? ''), 'with his Normal in hand, the best on it is said: grade, score and time', pbCard);
  await shot('bosses-best');
  await choose('fight', 'mahoraga'); // (the button's data-boss, the id) await wait(300);
  s = await p.evaluate(() => { const L = window.lab, all = ['fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic', 'mahoraga', 'domain', 'shrine', 'king', 'earth', 'ward', 'gaze', 'constellation', 'smite', 'vermilion']; return { search: location.search, names: L.spells.bar.map((i) => all.find((k) => L.keyIndex(k) === i)), phase: L.bossFight.phase }; });
  ok(/boss=mahoraga/.test(s.search), 'Mahoraga is fought here, nothing loaded again, the address his', s.search);
  await p.waitForFunction(() => window.lab.mahoraga.wild.phase === 'ritual', null, { timeout: 30000 });
  await wait(1800); await shot('mahoraga-ritual');
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 60000 });
  ok(true, 'the ritual said, and he comes: the fight');
  await p.evaluate(() => { const B = window.BOT; B.guard = true; B.on = true; });
  await wait(9000); await shot('mahoraga-midfight');
  lim = await p.evaluate(() => window.lab.bossFight.status('shrine'));
  ok(lim.why === 'opening' && lim.charges === 1, 'the Shrine: one charge, waiting for an opening', JSON.stringify(lim));
  // (a Cleave through him, as the staff strikes one)
  await p.evaluate(() => {
    const L = window.lab, M = L.mahoraga.wild, t = M.trace, g = L.ground(t.x, t.z), T = L.THREE, f = L.walker.feet;
    const way = new T.Vector3(t.x - f.x, 0, t.z - f.z).normalize(), side = new T.Vector3(-way.z, 0, way.x);
    const eye = new T.Vector3(t.x, g + 3.4, t.z).addScaledVector(way, -16);
    const to = (dx, dy) => new T.Vector3(t.x, g + 3.4 + dy, t.z).addScaledVector(side, dx).sub(eye);
    L.spells.cleave.strike(eye, to(-7, 0.9), to(7, -0.9), { circle: false });
  });
  await wait(2500); await shot('mahoraga-cut');
  lim = await p.evaluate(() => ({ cleave: window.lab.bossFight.status('cleave'), shrine: window.lab.bossFight.status('shrine'), cut: window.lab.bossFight.tally.cuts }));
  ok(lim.cleave.why === 'cool' && lim.cleave.left > 3, 'the Cleave rests after it is cast', JSON.stringify(lim.cleave));
  ok(lim.cut === 0 || lim.shrine.ok, 'cut apart, he is open: the Shrine may be cast', JSON.stringify(lim));
  await p.evaluate(() => { const L = window.lab; window.BOT.on = false; L.spells.release(); L.spells.select(L.keyIndex('cleave')); L.spells.press(); });
  await wait(250);
  const said2 = await p.evaluate(() => ({ say: document.querySelector('#prompt .say')?.textContent, phase: window.lab.spells.cleave.phase }));
  await p.evaluate(() => { const L = window.lab; L.spells.release(); L.spells.select(L.keyIndex('fire')); window.BOT.on = true; });
  ok(/ready in/.test(said2.say ?? '') && said2.phase !== 'aim', 'pressed again while it rests: not cast, and it says when', JSON.stringify(said2));
  await shot('mahoraga-limits');
  // the Cleave's rest, switched away from and back to three times: it goes on falling, and it is refused until it is over
  const rests = [];
  for (let i = 0; i < 3; i++) { await pick('fire'); await wait(300); await pick('cleave'); await wait(200); rests.push(+(await st('cleave')).left?.toFixed(2)); }
  await p.evaluate(() => { const L = window.lab; L.spells.press(); }); await wait(250);
  const still = await p.evaluate(() => ({ phase: window.lab.spells.cleave.phase, st: window.lab.bossFight.status('cleave') }));
  await p.evaluate(() => window.lab.spells.release());
  ok(rests.every((r, i) => r > 0 && (i === 0 || r < rests[i - 1])) && still.phase === 'idle', 'switching away from the Cleave and back never resets its rest: it falls on, and it is refused', JSON.stringify({ rests, still }));
  // (and a held button, switched from a free spell to a resting one, casts nothing)
  await p.evaluate(async () => { const L = window.lab; L.spells.select(L.keyIndex('fire')); L.spells.press(); await new Promise((r) => setTimeout(r, 60)); L.spells.select(L.keyIndex('cleave')); await new Promise((r) => setTimeout(r, 400)); });
  const held = await p.evaluate(() => window.lab.spells.cleave.phase);
  await p.evaluate(() => { window.lab.spells.release(); window.lab.spells.select(window.lab.keyIndex('fire')); });
  ok(held === 'idle', 'a button held from Fire onto the resting Cleave does not cast it', held);
  // (a bolt let go, and The World taken up before the next frame: the bolt is Fire's, and The World does not rest for it.
  // The selection is made between frames, as a key pressed then is: boss-mode.js `castWatch` sees the throw a frame late)
  await p.evaluate(() => { window.BOT.on = false; window.lab.spells.release(); });
  await wait(1500);
  const quick = await p.evaluate(async () => {
    // (The World taken up at the very start of the frame after the throw, before Boss Mode looks: as a key pressed then is)
    const L = window.lab, B = L.bossFight, update = B.update, n = L.spells.threw;
    let thrown = false;
    B.update = function (...a) { if (!thrown && L.spells.threw > n) { thrown = true; L.spells.select(L.keyIndex('time')); } return update.apply(this, a); };
    for (let tries = 0; !thrown && tries < 4; tries++) {
      // (wait if Varuun has the player pinned, which drops spell input)
      const wait0 = performance.now();
      while (L.mahoraga?.locked && performance.now() - wait0 < 2500) await new Promise((r) => setTimeout(r, 40));
      L.spells.select(L.keyIndex('fire')); L.spells.press(); await new Promise((r) => setTimeout(r, 260)); L.spells.release();
      const t0 = performance.now();
      while (!thrown && performance.now() - t0 < 800) await new Promise((r) => setTimeout(r, 20));
    }
    await new Promise((r) => setTimeout(r, 300));
    B.update = update;
    const out = { thrown, time: B.status('time'), casts: { ...B.tally?.casts } };
    L.spells.select(L.keyIndex('fire'));
    return out;
  });
  ok(quick.thrown && quick.time.ok, 'a bolt let go just as The World is taken up does not rest The World', JSON.stringify(quick));
  // The World in his fight: his rim; and T ends it
  await p.evaluate(() => { window.BOT.on = false; window.lab.spells.release(); });
  // (waited for, not timed: the first time stop over him can stall a frame for seconds while its look is built)
  const tStop = Date.now();
  console.log(`     (before the time stop: ${JSON.stringify(await p.evaluate(() => { const L = window.lab; return { threw: L.spells.threw, st: L.bossFight.status('time'), phase: L.bossFight.phase, id: L.bossFight.id, sel: L.spells.current?.key ?? L.spells.selected, t: { stopped: L.time.stopped, phase: L.time.phase, state: L.time.state }, paused: L.paused, menu: document.getElementById('lobby')?.hidden === false }; }))})`);
  await tap('time', 120);
  console.log(`     (just after: ${JSON.stringify(await p.evaluate(() => { const L = window.lab; return { threw: L.spells.threw, casts: L.bossFight.tally?.casts, st: L.bossFight.status('time'), sel: L.spells.current?.key, t: { stopped: L.time.stopped, phase: L.time.phase, state: L.time.state }, say: document.querySelector('#prompt .say')?.textContent }; }))})`);
  await p.waitForFunction(() => window.lab.time.stopped, null, { timeout: 8000 }).catch(() => {});
  console.log(`     (time stopped over Mahoraga after ${((Date.now() - tStop) / 1000).toFixed(1)} s)`); await wait(600);
  const mrim = await rim('mahoraga'), m0 = await p.evaluate(() => window.lab.time.stopped);
  await shot('mahoraga-world-rim');
  await p.evaluate(() => { window.__ov = window.lab.input.override; window.lab.setInput(null); });
  // (time is let move with a short ring, 0.62 s: time.js RESUME)
  await p.keyboard.press('KeyT'); await wait(1500);
  const m1 = await p.evaluate(() => window.lab.time.stopped);
  await p.evaluate(() => { window.lab.setInput(window.__ov); window.lab.spells.select(window.lab.keyIndex('fire')); window.BOT.on = true; });
  ok(m0 && mrim && !m1, 'The World in his fight: he wears his rim, and T ends the time stop', JSON.stringify({ m0, mrim, m1 }));
  await wait(3000);
  // finished off
  await p.evaluate(async () => { const L = window.lab, M = L.mahoraga.wild; window.BOT.on = false; L.spells.release(); for (let i = 0; i < 4; i++) { M.harm(['fire', 'blast', 'frost', 'slash'][i % 4], 400); await new Promise((r) => setTimeout(r, 400)); } M.life = 0.004; for (let i = 0; i < 30 && M.phase === 'fight'; i++) { M.harm(['blast', 'cold', 'impact', 'gravity', 'slash', 'fire'][i % 6], 200); await new Promise((r) => setTimeout(r, 150)); } });
  await p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'result' && !document.getElementById('lobby').hidden, null, { timeout: 40000 });
  await wait(1200);
  const mw = await p.evaluate(() => ({ r: window.lab.bossUi.last, text: document.getElementById('lobby').innerText }));
  console.log('     mahoraga result:', JSON.stringify({ won: mw.r.won, grade: mw.r.grade, score: mw.r.score, time: +mw.r.time.toFixed(1), hits: mw.r.hits, damage: mw.r.damage, slips: mw.r.slips, cuts: mw.r.cuts, adaptations: mw.r.adaptations, jams: mw.r.jams, casts: mw.r.casts }));
  ok(mw.r.won && mw.r.boss === 'mahoraga' && mw.r.cuts >= 1 && mw.text.includes(`${NAMES.mahoraga.name} · Normal`) && mw.r.answers >= 1 && mw.text.replace(/[^a-z0-9]+/gi, ' ').includes(`Skill moves ${mw.r.answers} `) && /Damage taken/.test(mw.text), 'Mahoraga\'s result: won, his cut counted, the skill moves said', `${mw.r.grade} ${mw.r.score}, cuts ${mw.r.cuts}, adaptations ${mw.r.adaptations}`);
  ok((mw.r.casts.cleave ?? 0) >= 1, 'the Cleave is among the spells cast', JSON.stringify(mw.r.casts));
  await shot('mahoraga-result-win');

  // ---- P, Leave the fight ----
  await choose('retry');
  await p.waitForFunction(() => window.lab.bossFight.phase === 'arrive' || window.lab.bossFight.phase === 'fight', null, { timeout: 30000 });
  await wait(600);
  await p.keyboard.press('KeyP'); await wait(500);
  m = await menu();
  ok(m.page === 'pause' && m.buttons.includes('unfight') && m.buttons.includes('retry'), 'P: Paused, with Retry and Leave the fight', m.buttons.join(' '));
  await shot('pause');
  await choose('unfight'); await wait(800);
  m = await menu();
  s = await p.evaluate(() => ({ phase: window.lab.bossFight.phase, wild: window.lab.mahoraga.wild.phase, king: window.lab.kings.first.phase }));
  ok(m.page === 'bosses' && s.phase === 'idle' && s.wild === 'idle' && s.king === 'idle', 'Leave the fight: the Bosses page, and no one left in the meadow', JSON.stringify(s));
  await p.keyboard.press('KeyP'); await wait(300);
  m = await menu();
  ok(m.page === 'bosses', 'and P does not take them back into a fight that is not there', m.page);

  // ---- Leave to the title: the main menu of a plain load; Sandbox there, in place, as it was ----
  await Promise.all([p.waitForNavigation(), choose('title')]);
  await p.waitForFunction(() => window.lab?.ready && document.body.classList.contains('covered'));
  ok(!/boss|duel/.test(await p.evaluate(() => location.search)) && (await menu()).page === 'main', 'Leave to the title: the main menu, at the plain address', await p.evaluate(() => location.search));
  s = await p.evaluate(() => { const L = window.lab, all = ['fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic', 'mahoraga', 'domain', 'shrine', 'king', 'earth', 'ward', 'gaze', 'constellation', 'smite', 'vermilion']; return { names: L.spells.bar.map((i) => all.find((k) => L.keyIndex(k) === i)), fight: Boolean(L.bossFight), vfx: L.director.on, owns: L.feelBus.owns('break'), kept: localStorage.getItem('small-magic.bar') }; });
  ok(JSON.stringify(s.names) === JSON.stringify(CUSTOM) && s.kept === JSON.stringify(CUSTOM), 'the sandbox: their own nine spells, as they were', s.names.join(' '));
  // (the director is made in the sandbox too, for a fight with Orvane there, but on only while he is fought)
  ok(!s.fight && !s.vfx && !s.owns, 'the sandbox: the director off, no boss fight', JSON.stringify(s));
  const href0 = await p.evaluate(() => location.href);
  await choose('sandbox'); await wait(1600);
  s = await p.evaluate(() => ({ covered: document.body.classList.contains('covered'), menu: !document.getElementById('lobby').hidden && !document.getElementById('lobby').classList.contains('gone'), href: location.href, locked: Boolean(document.pointerLockElement) }));
  ok(!s.covered && !s.menu && s.href === href0, 'Sandbox: the sandbox, here, nothing loaded again', JSON.stringify(s));
  await shot('sandbox');
  // (it flies, as ever)
  await p.keyboard.press('Space'); await wait(110); await p.keyboard.press('Space'); await wait(700);
  const flies = await p.evaluate(() => window.lab.walker.flying);
  ok(flies, 'in the sandbox, Space twice flies, as ever');
  await p.keyboard.press('Space'); await wait(110); await p.keyboard.press('Space'); await wait(400);
  await p.keyboard.press('KeyP'); await wait(500);
  m = await menu();
  ok(m.page === 'pause' && m.buttons.includes('bosses') && m.buttons.includes('leave'), 'its pause menu has Bosses, and Leave to the title', m.buttons.join(' '));
  await shot('sandbox-pause');
  await choose('bosses'); await wait(500);
  ok((await menu()).page === 'bosses', 'Bosses there is the Bosses page');
  await choose('back'); await wait(400);
  ok((await menu()).page === 'pause', 'whose Back is the pause menu again');
  await choose('leave'); await wait(1600);
  s = await p.evaluate(() => ({ covered: document.body.classList.contains('covered'), page: document.getElementById('lobby').dataset.page, href: location.href }));
  ok(s.covered && s.page === 'main' && s.href === href0, 'Leave to the title: the main menu again, over the picture, nothing loaded', JSON.stringify(s));
  await shot('menu-again');
  // the grade: the owner's clear of Mahoraga in 15 s by the Shrine (no hits, cut apart once, nothing else) is a C at best
  const cheese = await p.evaluate(() => window.lab.bossGrade({ boss: 'mahoraga', won: true, time: 15, damage: 0, hits: 0, slips: 0, cuts: 1, jams: 0, adaptations: 0 }));
  ok(['C', 'D'].includes(cheese.grade), 'a clear with one answer is a C at best', JSON.stringify(cheese));
  const skilled = await p.evaluate(() => window.lab.bossGrade({ boss: 'orvane', won: true, time: 200, damage: 40, hits: 3, perfect: 8, counters: 5, breaks: 3, verdictBroken: 1, thermal: 2, deflects: 1 }));
  ok(skilled.grade === 'S', 'a clean, answered clear in 3:20 is an S', JSON.stringify(skilled));
  // (the owner's own first clear of Mahoraga: 3:26.8, 231 damage, 11 slips, one cut, no jams. A hard-won win is not a fail)
  const owner = await p.evaluate(() => window.lab.bossGrade({ boss: 'mahoraga', won: true, time: 206.8, damage: 231, hits: 16, slips: 11, cuts: 1, jams: 0, adaptations: 25, most: { name: 'Shockwave' } }));
  ok(['B', 'C'].includes(owner.grade) && /switch element/.test(owner.tip), "the owner's first clear of Mahoraga is a B or C, with a tip on what next", JSON.stringify(owner));

  // ---- Easy: Orvane, two falls ----
  // (a set 2 best on Normal, and a Classic best from before: neither is touched by an Easy clear)
  await p.evaluate(() => { localStorage.setItem('small-magic.boss-best', JSON.stringify({ 'orvane-2': { v: 1, score: 700, grade: 'B', time: 300, at: 1 }, orvane: { v: 1, score: 650, grade: 'B', time: 320, at: 1 } })); });
  await p.goto(`${base}?boss=orvane&level=easy&nopad&nomusic`);
  await p.waitForFunction(() => window.lab?.ready); await wait(800);
  await p.mouse.click(640, 360);
  await p.waitForFunction(() => window.lab.bossFight.phase === 'arrive', null, { timeout: 120000 });
  ok(!(await p.evaluate(() => window.lab.bossFight.skipped)), 'Easy, first entry: his arrival is played in full');
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 60000 });
  s = await p.evaluate(() => ({ level: window.lab.bossFight.level, left: window.lab.bossFight.fallsLeft, hurtK: window.lab.summoner.hurtK, takes: window.lab.bossFight.rail.takes }));
  ok(s.level === 'easy' && s.left === 1 && s.hurtK < 1, 'Easy: one fall to spare, and what strikes them is less', JSON.stringify(s));
  // (the pause's Retry, before any result has been shown: the same fight at the same level, Easy, not Normal)
  await p.keyboard.press('KeyP'); await wait(500);
  const pr = await p.evaluate(() => { const b = document.querySelector('#lobby:not([hidden]) button[data-do="retry"]'); b?.click(); return Boolean(b); });
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 30000 }).catch(() => {}); await wait(300);
  s = await p.evaluate(() => ({ level: window.lab.bossFight.level, left: window.lab.bossFight.fallsLeft, search: location.search }));
  ok(pr && s.level === 'easy' && s.left === 1 && /level=easy/.test(s.search), "the pause's Retry on Easy, before any result: Easy again", JSON.stringify({ pr, ...s }));
  // (the first fall: his blows by hand, each outside the grace after the one before)
  const blows = (until) => p.evaluate(async (until) => { const L = window.lab, K = L.kings.first; for (let i = 0; i < 16 && !L.summoner[until]; i++) { L.summoner.takes({ kind: 'blow', amount: 45, move: 'hammer', from: K.entity, dir: new L.THREE.Vector3(0, 0, 1), push: 0 }); await new Promise((r) => setTimeout(r, 700)); } }, until);
  await blows('knocked');
  await wait(250);
  s = await p.evaluate(() => { const P = window.lab.summoner, F = window.lab.bossFight; const life = P.life; P.takes({ kind: 'blow', amount: 45, move: 'hammer', from: window.lab.kings.first.entity, dir: new window.lab.THREE.Vector3(0, 0, 1), push: 0 }); return { knocked: P.knocked, felled: P.felled, locked: P.locked, struck: P.life < life, phase: F.phase, left: F.fallsLeft, king: window.lab.kings.first.phase, called: window.lab.combat.called }; });
  ok(s.knocked && !s.felled && s.locked && !s.struck && s.phase === 'fight' && s.left === 0, 'Easy: the first fall is a knock-down: down, struck by nothing, the fight goes on', JSON.stringify(s));
  ok(/Knocked down \| 1 fall left/.test(s.called), 'and it says so, plainly: Knocked down, 1 fall left', s.called);
  await shot('easy-knocked');
  await p.waitForFunction(() => !window.lab.summoner.knocked, null, { timeout: 5000 });
  s = await p.evaluate(() => { const P = window.lab.summoner, life = P.life; P.takes({ kind: 'blow', amount: 45, move: 'hammer', from: window.lab.kings.first.entity, dir: new window.lab.THREE.Vector3(0, 0, 1), push: 0 }); return { life, after: P.life, locked: P.locked }; });
  ok(s.life === 100 && s.after === 100 && !s.locked, 'they get up whole, free to move, and safe a moment', JSON.stringify(s));
  await wait(400); await shot('easy-getup');
  await wait(2500);
  await blows('felled');
  await p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'result' && !document.getElementById('lobby').hidden, null, { timeout: 30000 });
  s = await p.evaluate(() => { const r = window.lab.bossUi.last; return { won: r.won, level: r.level, falls: r.falls }; });
  ok(!s.won && s.level === 'easy' && s.falls === 1, "the second fall ends it: the result is Easy's, with its fall", JSON.stringify(s));
  // Retry on Easy: Easy again, at once
  await wait(1000); // (a result takes no press for its first 0.9 s: boss-ui.js `early`)
  const er0 = Date.now();
  await choose('retry');
  const erLive = await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 15000 }).then(() => (Date.now() - er0) / 1000).catch(() => null);
  s = await p.evaluate(() => ({ level: window.lab.bossFight.level, search: location.search, skipped: window.lab.bossFight.skipped, left: window.lab.bossFight.fallsLeft }));
  ok(erLive !== null && erLive <= 3 && s.level === 'easy' && s.left === 1 && /level=easy/.test(s.search), 'Retry on Easy: Easy again, its spare fall back, live within 3 s', JSON.stringify({ ...s, seconds: erLive }));
  // (a win on Easy: its own board and best, Normal's best untouched)
  await wait(1000);
  await p.evaluate(() => { const L = window.lab, K = L.kings.first; K.life = 0.004; for (let i = 0; i < 4 && K.life > 0; i++) K.test.take({ kind: 'fire', amount: 60, from: L.summoner, dir: new L.THREE.Vector3(0, 0, 1) }); });
  await p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'result' && !document.getElementById('lobby').hidden && window.lab.bossUi.last?.won, null, { timeout: 30000 });
  s = await p.evaluate(() => ({ r: window.lab.bossUi.last, kept: JSON.parse(localStorage.getItem('small-magic.boss-best') ?? '{}') }));
  ok(s.r.won && s.r.level === 'easy' && s.kept['orvane-2-easy']?.score === s.r.score && s.kept['orvane-2']?.score === 700 && s.kept.orvane?.score === 650 && !s.kept['orvane-easy'], "an Easy clear: its best kept as orvane-2-easy, Normal's and the Classic best left as they were", JSON.stringify({ level: s.r.level, grade: s.r.grade, score: s.r.score, kept: Object.keys(s.kept) }));

  // ---- Easy: Mahoraga, his ritual the first time, not on Retry ----
  await p.goto(`${base}?boss=mahoraga&level=easy&nopad&nomusic`);
  await p.waitForFunction(() => window.lab?.ready); await wait(800);
  await p.mouse.click(640, 360);
  await p.waitForFunction(() => window.lab.mahoraga.wild.phase === 'ritual', null, { timeout: 120000 });
  await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 60000 });
  s = await p.evaluate(() => ({ level: window.lab.bossFight.level, hurtK: window.lab.summoner.hurtK, takes: window.lab.bossFight.rail.takes, left: window.lab.bossFight.fallsLeft }));
  ok(s.level === 'easy' && s.left === 1 && s.takes > 1.6, 'Mahoraga on Easy: after his ritual, one fall to spare, and he takes more', JSON.stringify(s));
  await p.evaluate(() => window.lab.bossFight.finish(false));
  await p.waitForFunction(() => document.getElementById('lobby').dataset.page === 'result' && !document.getElementById('lobby').hidden, null, { timeout: 30000 });
  await wait(1000); // (a result takes no press for its first 0.9 s: boss-ui.js `early`)
  const mr0 = Date.now();
  await choose('retry');
  const mrLive = await p.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 15000 }).then(() => (Date.now() - mr0) / 1000).catch(() => null);
  s = await p.evaluate(() => ({ level: window.lab.bossFight.level, skipped: window.lab.bossFight.skipped, wild: window.lab.mahoraga.wild.phase }));
  ok(mrLive !== null && mrLive <= 3 && s.skipped && s.wild === 'fight', "Mahoraga's Retry: no ritual, the fight live within 3 s", JSON.stringify({ ...s, seconds: mrLive }));
  await wait(1200); await shot('mahoraga-retry');

  // ---- Training ----
  await p.goto(`${base}?boss=training&nopad&nomusic`);
  await p.waitForFunction(() => window.lab?.ready); await wait(800);
  const barBefore = await p.evaluate(() => localStorage.getItem('small-magic.bar'));
  await p.mouse.click(640, 360);
  await p.waitForFunction(() => window.lab.gym?.ready, null, { timeout: 120000 });
  await wait(1500);
  s = await p.evaluate(() => ({ panel: document.getElementById('training')?.innerText ?? '', training: window.lab.gym.training, drill: window.lab.gym.drill.label, king: window.lab.kings.first.phase, menu: !document.getElementById('lobby').hidden && !document.getElementById('lobby').classList.contains('gone') }));
  ok(s.training && /Dodge/.test(s.panel) && /Shift/.test(s.panel) && /N next drill/.test(s.panel) && !/\[|FEEL GYM/.test(s.panel) && !s.menu && s.king === 'fight', 'Training: the first drill, a plain hint with the real key, and N for the next; no development keys', JSON.stringify(s));
  await shot('training');
  await p.keyboard.press('KeyN'); await wait(1500);
  s = await p.evaluate(() => ({ drill: window.lab.gym.drill.label, panel: document.getElementById('training')?.innerText ?? '' }));
  ok(s.drill === 'Perfect dodge' && /flashes gold/.test(s.panel), 'N: the next drill', s.drill);
  // (a goal counted: a perfect dodge, as the bus says it)
  await p.evaluate(() => window.lab.feelBus.emit('perfectSlip', {}));
  await wait(200);
  s = await p.evaluate(() => ({ got: window.lab.gym.got, panel: document.getElementById('training')?.innerText ?? '' }));
  ok(s.got === 1 && /1 of 3/.test(s.panel), 'each one done is counted on the panel', JSON.stringify(s));
  ok((await p.evaluate(() => localStorage.getItem('small-magic.bar'))) === barBefore, 'Training leaves the spells they carry as they were');
  s = await p.evaluate(() => { const L = window.lab, all = ['fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic', 'mahoraga', 'domain', 'shrine', 'king', 'earth', 'ward', 'gaze', 'constellation', 'smite', 'vermilion']; return L.spells.bar.map((i) => all.find((k) => L.keyIndex(k) === i)); });
  ok(JSON.stringify(s) === JSON.stringify(LOADOUT.orvane), "Training carries Orvane's set 2 nine, on his fight's keys", s.join(' '));
  await p.evaluate(() => window.lab.gym.go(4)); await wait(1500);
  s = await p.evaluate(() => { const L = window.lab, all = ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain']; return { drill: L.gym.drill.label, panel: document.getElementById('training')?.innerText ?? '', held: all.find((k) => L.keyIndex(k) === L.spells.selected), bar: L.spells.bar.length }; });
  // (since 2.20 the shield on the right button turns his throws, whatever is in hand: the drill keeps Fire in hand)
  ok(s.drill === 'Shield his throws' && /Right click just as they reach you: your shield sends them back/.test(s.panel) && s.held === 'fire', 'the shield drill: "Shield his throws", Right click as they reach you, and Fire kept in hand', JSON.stringify(s));
  await shot('training-ward');
  await p.evaluate(() => window.lab.gym.go(5)); await wait(1500);
  s = await p.evaluate(() => ({ drill: window.lab.gym.drill.label, panel: document.getElementById('training')?.innerText ?? '' }));
  ok(/Gaze \(5\)/.test(s.panel) && /Earth \(3\)/.test(s.panel), 'the break drill names Gaze (5) and Earth (3)', s.panel.slice(0, 160));
  await p.evaluate(() => window.lab.gym.go(1)); await wait(800);
  await p.keyboard.press('KeyP'); await wait(500);
  m = await menu();
  ok(m.page === 'pause' && m.buttons.includes('drill-next') && m.buttons.includes('drill-prev') && m.buttons.includes('bosses'), 'its pause menu: Next drill, Previous drill, Leave training', m.buttons.join(' '));
  await shot('training-pause');
  await choose('bosses'); await wait(600);
  ok((await menu()).page === 'bosses', 'Leave training: the Bosses page');

  ok(errors.length === 0, 'no errors', errors.slice(0, 4).join(' | '));
} finally {
  await browser.close(); server.close();
}
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
