// Hyperion in the sandbox, as an entity (sun.js, hyperion-summon DESIGN):
//   1 the plain sandbox fetches nothing of him (no titan.glb, none of his moves), nor does it make him;
//   2 ?sun=fight: he stands 55 m ahead and fights whoever plays, through player.takes, every blow one that must be got
//     out of (peril); R clears him, and he is called again on the same body, with no bench panel left behind;
//   3 ?sun=fight&king=fight, the player far off: he and Orvane fight each other, and both lose life;
//   4 his seal in the book: taken up, he is fetched (and only then); held until it breaks, he comes down as a second sun
//     50-60 m along the look and rises; his band is up; cast again, it is refused in the hand ("... is already here.");
//     R puts everything back;
//   5 Time Stop holds him (what is done to him in it given after); the Abyss overruns him and dazes him; the Cleave
//     cuts him; the Gaze weighs on him;
//   6 Orvane, Hyperion and a tamed Varuun, the player far off: each fights the others (Orvane reads his blows, Varuun
//     strikes him), and all three lose life.
// No console errors anywhere. Stills go to SHOTS (default: the sprint's H-W2 folder).
// Under the machine-wide Chrome lock: node tools/with-chrome-lock.mjs node tools/sun-sandbox-check.mjs
//   npm run build && CHROME=... node tools/sun-sandbox-check.mjs   (under the machine-wide Chrome lock)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const SHOTS = process.env.SHOTS ?? 'C:/Users/Oddava/Projects/wizard-game-design/sprint2/shots/H-W2';
mkdirSync(SHOTS, { recursive: true });
const port = 5561, base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['tools/serve.mjs', process.env.DIST ?? 'dist', String(port)]);
let browser;
const errors = [], fetched = [];
const measures = {};
try {
  await once(server.stdout, 'data');
  browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'] });
  const open = async (query) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU|powerPreference/i.test(m.text())) errors.push(`${query}: ${m.text().slice(0, 300)}`); });
    page.on('response', (r) => { if (r.status() >= 400 && !/\/(favicon.ico|people\/portrait.webp)$/.test(r.url())) errors.push(`${query}: ${r.status()} ${r.url()}`); });
    page.on('request', (r) => fetched.push({ query, url: r.url() }));
    await page.goto(`${base}/?capture&nopad&nomusic&q=low&${query}`);
    await page.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
    await page.evaluate(() => {
      const L = window.lab;
      L.begin?.();
      L.setInput?.(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' }));
      L.third = true;
      window.__render = L.post.render; L.post.render = () => {};
    });
    return page;
  };
  const shot = async (page, name) => {
    await page.evaluate(() => { const L = window.lab; L.post.render = window.__render; L.step(1 / 60, 1); });
    await page.screenshot({ path: join(SHOTS, `${name}.png`) });
    await page.evaluate(() => { window.lab.post.render = () => {}; });
    console.log(`still ${join(SHOTS, `${name}.png`)}`);
  };
  const his = (q) => fetched.filter((f) => f.query === q && /titan\.glb|\/boss\/own\//.test(f.url));

  // ---- 1 the plain sandbox: nothing of him is fetched ----
  {
    const page = await open('sandbox');
    const t0 = Date.now();
    await page.evaluate(() => window.lab.step(1 / 30, 90));
    measures.plainStepMs = Date.now() - t0;
    assert.equal(his('sandbox').length, 0, `the plain sandbox fetched him: ${his('sandbox').map((f) => f.url).join(', ')}`);
    assert.equal(await page.evaluate(() => window.lab.suns), null, 'no Hyperion until his seal is taken up');
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => /\/sun-[\w-]+\.js$/.test(r.name)).length), 0, 'sun.js not fetched at the load');
    console.log('ok   the plain sandbox fetches no titan.glb and none of his moves');
    await page.close();
  }

  // ---- 2 ?sun=fight: he fights whoever plays ----
  {
    const page = await open('sun=fight');
    const t0 = Date.now();
    await page.waitForFunction(() => window.lab.suns?.phase === 'fight', null, { timeout: 120000 });
    measures.sunReadyMs = Date.now() - t0;
    assert.ok(his('sun=fight').some((f) => /titan\.glb/.test(f.url)), 'he is fetched when asked for');
    const first = await page.evaluate(() => {
      const L = window.lab, S = L.suns, P = L.summoner;
      window.__struck = [];
      const orig = P.takes.bind(P);
      // (whoever plays is struck as ever, and what strikes them counted; kept from falling, so that he goes on)
      P.takes = (h) => { if (h.from === S.entity) window.__struck.push({ kind: h.kind, phenomenon: h.phenomenon, amount: Math.round(h.amount * 100) / 100, peril: h.peril, move: h.move }); orig(h); if (P.life < 40) P.clear(); };
      L.step(1 / 30, 2);
      const at = S.titan.at, f = L.walker.feet;
      return { inList: L.entities.list.includes(S.entity), faction: S.entity.faction, boss: S.entity.boss, solid: S.entity.solid, life: S.life, far: Math.hypot(at.x - f.x, at.z - f.z), prey: S.prey === P, twalk: document.querySelectorAll('#twalk').length };
    });
    assert.deepEqual({ ...first, far: Math.round(first.far) }, { inList: true, faction: 'wild', boss: true, solid: true, life: 6000, far: 55, prey: true, twalk: 0 });
    // (the player walks to him, and stands; he comes, and strikes)
    await page.evaluate(() => { const L = window.lab, at = L.suns.titan.at, f = L.walker.feet, d = Math.hypot(at.x - f.x, at.z - f.z); L.teleport(f.x + (at.x - f.x) * (20 / d), f.z + (at.z - f.z) * (20 / d), at.x, at.z); });
    await shot(page, 'sun-1-arrives');
    let struck = [];
    for (let i = 0; i < 8 && struck.length < 2; i++) {
      await page.evaluate(() => { const L = window.lab, at = L.suns.titan.at, f = L.walker.feet; L.teleport(f.x, f.z, at.x, at.z); L.step(1 / 30, 150); });
      struck = await page.evaluate(() => window.__struck);
      if (i === 1) await shot(page, 'sun-2-fights-player');
    }
    console.log('struck', JSON.stringify(struck.slice(0, 6)));
    assert.ok(struck.length >= 1, 'he struck the player');
    assert.ok(struck.every((h) => h.kind === 'blow' && h.peril === true), 'every blow of his must be got out of (peril)');
    assert.ok(struck.every((h) => h.amount <= 60 * 0.6 + 1e-6), 'at the sandbox weight (×0.6 of Boss Mode)');
    measures.playerHits = struck.length;
    // (a spell of the player's reaches him: fire hardly, frost more)
    const took = await page.evaluate(() => { const S = window.lab.suns, e = S.entity, l0 = S.life; e.takes({ kind: 'fire', amount: 100 }); const l1 = S.life; e.takes({ kind: 'cold', amount: 100 }); return [l0 - l1, l1 - S.life]; });
    assert.deepEqual(took.map((x) => Math.round(x)), [25, 140]);
    // ---- R: he is gone; called again, it is the same body ----
    const again = await page.evaluate(() => {
      const L = window.lab, S = L.suns, body = S.titan.body;
      L.resetMeadow();
      L.step(1 / 30, 2);
      const gone = { phase: S.phase, inList: L.entities.list.includes(S.entity), parked: S.titan.parked, y: Math.round(body.position.y), star: L.world.skyU.uStarSky.value.w };
      const f = L.walker.feet;
      const ok = S.summon({ x: f.x + Math.sin(L.walker.yaw) * 55, z: f.z + Math.cos(L.walker.yaw) * 55 }, L.walker.yaw + Math.PI);
      L.step(1 / 30, 60);
      return { gone, ok, same: S.titan.body === body, phase: S.phase, life: S.life, inList: L.entities.list.includes(S.entity), state: S.fight.state, twalk: document.querySelectorAll('#twalk').length, glb: performance.getEntriesByType('resource').filter((r) => /titan\.glb/.test(r.name)).length };
    });
    console.log('again', JSON.stringify(again));
    assert.deepEqual(again.gone, { phase: 'idle', inList: false, parked: true, y: -500, star: 0 });
    assert.ok(again.ok && again.same && again.phase === 'fight' && again.life === 6000 && again.inList && again.twalk === 0, JSON.stringify(again));
    assert.equal(again.glb, 1, 'his model was fetched once, not again');
    await page.close();
    console.log('ok   ?sun=fight: he fights the player through player.takes (peril, ×0.6); R clears him; called again on the same body');
  }

  // ---- 3 ?sun=fight&king=fight: he and Orvane fight each other ----
  {
    const page = await open('sun=fight&king=fight');
    await page.waitForFunction(() => window.lab.suns?.phase === 'fight' && window.lab.kings?.first?.phase && window.lab.kings.first.phase !== 'idle', null, { timeout: 180000 });
    const start = await page.evaluate(() => {
      const L = window.lab, S = L.suns, K = L.kings.first, at = S.titan.at, k = K.entity.pos;
      // (the player well out of it, to one side, looking on: neither has them in reach)
      const mx = (at.x + k.x) / 2, mz = (at.z + k.z) / 2, dx = at.x - k.x, dz = at.z - k.z, d = Math.hypot(dx, dz) || 1;
      const px = mx - (dz / d) * 150, pz = mz + (dx / d) * 150;
      L.teleport(px, pz, mx, mz);
      window.__toPlayer = 0; const P = L.summoner, orig = P.takes.bind(P); P.takes = (h) => { if (h.amount > 0) window.__toPlayer++; orig(h); P.clear(); };
      return { sun: S.life, king: K.life, apart: d };
    });
    const tally = [];
    for (let i = 0; i < 12; i++) {
      const s = await page.evaluate(() => { const L = window.lab, S = L.suns, K = L.kings.first; L.step(1 / 30, 150); return { t: (L.suns ? 0 : 0), sun: Math.round(S.life), king: +K.life.toFixed(3), prey: S.prey === K.entity ? 'orvane' : S.prey?.name ?? null, state: S.fight.state, kingPhase: K.phase }; });
      tally.push(s);
      if (i === 3) await page.evaluate(() => { const L = window.lab, S = L.suns, K = L.kings.first, at = S.titan.at, k = K.entity.pos, mx = (at.x + k.x) / 2, mz = (at.z + k.z) / 2, dx = at.x - k.x, dz = at.z - k.z, d = Math.hypot(dx, dz) || 1; L.teleport(mx - (dz / d) * 70, mz + (dx / d) * 70, mx, mz); });
      if (i === 4 || i === 8) await shot(page, `sun-${i === 4 ? 3 : 4}-vs-orvane`);
      if (s.sun < start.sun && s.king < start.king && i >= 5) break;
    }
    console.log('brawl', JSON.stringify(tally));
    const last = tally[tally.length - 1];
    measures.brawl = { from: start, to: last, steps: tally.length };
    assert.ok(last.sun < start.sun, `Hyperion lost life to Orvane (${start.sun} -> ${last.sun})`);
    assert.ok(last.king < start.king, `Orvane lost life to Hyperion (${start.king} -> ${last.king})`);
    assert.ok(tally.some((s) => s.prey === 'orvane'), 'Hyperion fought Orvane');
    await page.close();
    console.log('ok   ?sun=fight&king=fight: he and Orvane fight each other, and both lose life');
  }
  // ---- 4 his seal in the book: fetched when taken up; held, he comes down and rises; refused while he is here; R ----
  {
    const Q = 'sandbox&x=seal';
    const page = await open(Q);
    await page.evaluate(() => window.lab.step(1 / 30, 30));
    assert.equal(his(Q).length, 0, 'nothing of him before his seal is taken up');
    const t0 = Date.now();
    // (watch the scene while he loads: his figure must never flash visible on the meadow before he lands)
    await page.evaluate(() => {
      const L = window.lab, before = new Set(L.scene.children);
      window.__ghostFrames = 0;
      const poll = () => {
        if (window.lab.suns?.phase && window.lab.suns.phase !== 'idle') return;
        for (const o of L.scene.children) {
          if (before.has(o) || !o.visible) continue;
          let skinned = false;
          o.traverse((c) => { if (c.isSkinnedMesh) skinned = true; });
          if (skinned) window.__ghostFrames++;
        }
        if (!window.lab.suns?.ready) requestAnimationFrame(poll);
      };
      requestAnimationFrame(poll);
      const i = L.keyIndex('hyperion');
      if (!L.spells.bar.includes(i)) L.spells.carry(L.spells.bar.length - 1, i);
      L.spells.select(i);
      L.step(1 / 30, 2);
    });
    await page.waitForFunction(() => window.lab.suns?.ready, null, { timeout: 120000 });
    const ghostFrames = await page.evaluate(() => window.__ghostFrames);
    assert.equal(ghostFrames, 0, `his figure flashed visible on ${ghostFrames} frames while loading`);
    measures.sealFetchMs = Date.now() - t0;
    assert.ok(his(Q).some((f) => /titan\.glb/.test(f.url)), 'he is fetched once his seal is taken up');
    // (facing open ground: the look along the meadow's way in)
    const held = await page.evaluate(() => {
      const L = window.lab, S = L.suns, s = L.world.start;
      L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw)); L.follow.pitch = 0.05;
      const k = []; L.spells.press();
      for (let i = 0; i < 54; i++) { L.step(1 / 30, 1); if (i % 9 === 8) k.push(+S.sealK.toFixed(2)); }
      return { k, phase: S.phase };
    });
    await shot(page, 'sun-5-seal-held');
    const fell = await page.evaluate(() => {
      const L = window.lab, S = L.suns;
      for (let i = 0; i < 40 && S.phase === 'idle'; i++) L.step(1 / 30, 1);
      // (still holding past the break must not begin a second cast during his arrival)
      L.step(1 / 30, 12);
      const heldAfterBreak = { seal: L.spells.sunSeal, owed: L.spells.sunOwed };
      L.spells.release();
      L.step(1 / 30, 2);
      // (clicking again while he is falling must be refused, not cast again)
      L.spells.press();
      L.step(1 / 30, 10);
      const duringFall = { phase: S.phase, seal: L.spells.sunSeal, owed: L.spells.sunOwed, tip: document.querySelector('#spells .label .tip')?.textContent ?? '' };
      L.spells.release();
      return { phase: S.phase, warmed: S.warmed, owed: L.spells.sunOwed, heldAfterBreak, duringFall };
    });
    console.log('seal', JSON.stringify({ held, fell }));
    assert.ok(held.phase === 'idle' && held.k.every((v, i) => i === 0 || v > held.k[i - 1]) && held.k[held.k.length - 1] > 0.6, `the seal breaks as it is held: ${JSON.stringify(held)}`);
    assert.deepEqual(fell, { phase: 'fall', warmed: true, owed: false, heldAfterBreak: { seal: 0, owed: false }, duringFall: { phase: 'fall', seal: 0, owed: false, tip: 'Hyperion is already here.' } });
    await page.evaluate(() => window.lab.step(1 / 30, 6));
    await shot(page, 'sun-6-arrival-fall');
    const landed = await page.evaluate(() => {
      const L = window.lab, S = L.suns;
      for (let i = 0; i < 60 && S.phase === 'fall'; i++) L.step(1 / 30, 1);
      L.step(1 / 30, 15);
      // (clicking again while he is rising must also be refused)
      L.spells.press(); L.step(1 / 30, 15);
      const duringRise = { phase: S.phase, seal: L.spells.sunSeal, owed: L.spells.sunOwed };
      L.spells.release();
      const at = S.titan.at, f = L.walker.feet;
      return { phase: S.phase, far: Math.round(Math.hypot(at.x - f.x, at.z - f.z)), duringRise };
    });
    assert.deepEqual(landed.duringRise, { phase: 'rise', seal: 0, owed: false });
    await shot(page, 'sun-7-arrival-rise');
    const fights = await page.evaluate(() => { const L = window.lab, S = L.suns; for (let i = 0; i < 120 && S.phase !== 'fight'; i++) L.step(1 / 30, 1); L.step(1 / 30, 10); const band = S.band?.el ?? null; return { phase: S.phase, inList: L.entities.list.includes(S.entity), prey: S.prey === L.summoner, band: [...document.querySelectorAll('#cb .band')].map((b) => ({ name: b.querySelector('.nm .w > em')?.textContent, shown: b.dataset.shown === '1' })) }; });
    console.log('arrival', JSON.stringify({ landed, fights }));
    assert.equal(landed.phase, 'rise');
    assert.ok(landed.far >= 48 && landed.far <= 62, `he came down 50-60 m along the look (${landed.far} m)`);
    assert.ok(fights.phase === 'fight' && fights.inList && fights.prey, JSON.stringify(fights));
    assert.ok(fights.band.some((b) => b.name === 'Hyperion' && b.shown), `his band is up: ${JSON.stringify(fights.band)}`);
    await page.evaluate(() => { const L = window.lab, at = L.suns.titan.at, f = L.walker.feet, d = Math.hypot(at.x - f.x, at.z - f.z); L.teleport(f.x + (at.x - f.x) * (1 - 38 / d), f.z + (at.z - f.z) * (1 - 38 / d), at.x, at.z); L.follow.pitch = 0.12; L.step(1 / 30, 20); });
    await shot(page, 'sun-8-band');
    // (cast again while he stands: refused, in the hand, and nothing comes)
    const refused = await page.evaluate(() => { const L = window.lab, S = L.suns; L.spells.press(); L.step(1 / 30, 6); const tip = document.querySelector('#spells .label .tip')?.textContent ?? ''; L.step(1 / 30, 80); L.spells.release(); L.step(1 / 30, 2); return { tip, phase: S.phase, owed: L.spells.sunOwed, seal: L.spells.sunSeal }; });
    console.log('refused', JSON.stringify(refused));
    assert.deepEqual(refused, { tip: 'Hyperion is already here.', phase: 'fight', owed: false, seal: 0 });
    // ---- R: all of it put back ----
    const reset = await page.evaluate(() => { const L = window.lab, S = L.suns; L.resetMeadow(); L.step(1 / 30, 4); return { phase: S.phase, inList: L.entities.list.includes(S.entity), parked: S.titan.parked, star: L.world.skyU.uStarSky.value.w, bands: [...document.querySelectorAll('#cb .band')].filter((b) => b.dataset.shown === '1').length, seal: L.spells.sunSeal, pulls: L.entities.pulls.length }; });
    console.log('reset', JSON.stringify(reset));
    assert.deepEqual(reset, { phase: 'idle', inList: false, parked: true, star: 0, bands: 0, seal: 0, pulls: 0 });
    // (and he can be called again at once)
    const again = await page.evaluate(() => { const L = window.lab, S = L.suns; L.spells.press(); for (let i = 0; i < 90 && S.phase === 'idle'; i++) L.step(1 / 30, 1); L.spells.release(); return S.phase; });
    assert.equal(again, 'fall');
    await page.close();
    console.log('ok   his seal: fetched when taken up, held until it breaks, he falls 50-60 m off and rises, band up; refused while here; R puts it all back');
  }

  // ---- 5 the great spells on him ----
  {
    const Q = 'sun=fight&x=spells';
    const page = await open(Q);
    await page.waitForFunction(() => window.lab.suns?.phase === 'fight', null, { timeout: 120000 });
    await page.evaluate(() => { const P = window.lab.summoner, orig = P.takes.bind(P); P.takes = (h) => { orig(h); if (P.life < 60) P.clear(); }; });
    const near = (m, pitch = 0.1) => page.evaluate(([m, pitch]) => { const L = window.lab, at = L.suns.titan.at, f = L.walker.feet, d = Math.hypot(at.x - f.x, at.z - f.z) || 1; L.teleport(at.x + (f.x - at.x) * (m / d), at.z + (f.z - at.z) * (m / d), at.x, at.z); L.follow.pitch = pitch; }, [m, pitch]);
    // Time Stop: he is held; what is done to him in it is given as time moves again
    await near(30);
    const stop = await page.evaluate(() => {
      const L = window.lab, S = L.suns, step = (n) => L.step(1 / 30, n);
      L.spells.select(L.keyIndex('time')); L.spells.press(); step(2); L.spells.release();
      for (let i = 0; i < 150 && !L.time.stopped; i++) step(1);
      step(4);
      const stopped = L.time.stopped, at0 = { ...S.titan.at }, l0 = S.life;
      S.entity.takes({ kind: 'cold', amount: 100, from: L.summoner });
      step(30);
      const held = Math.hypot(S.titan.at.x - at0.x, S.titan.at.z - at0.z), lifeIn = l0 - S.life;
      // (the sandbox's stop lasts until it is let go: toggled, as the key does)
      if (L.time.stopped) L.time.toggle();
      for (let i = 0; i < 300 && (L.time.stopped || L.time.phase !== 'idle'); i++) step(1);
      step(4);
      return { stopped, held: +held.toFixed(3), lifeIn, given: Math.round(l0 - S.life), going: !L.time.stopped };
    });
    console.log('time', JSON.stringify(stop));
    assert.ok(stop.stopped && stop.held < 0.01 && stop.lifeIn === 0 && stop.going, `held in stopped time: ${JSON.stringify(stop)}`);
    assert.ok(stop.given >= 140, `what was done in it is given after (${stop.given})`);
    // The Abyss: it overruns him, then lets him go dazed
    await near(14, 0);
    const abyss = await page.evaluate(() => {
      const L = window.lab, S = L.suns, step = (n) => L.step(1 / 30, n), l0 = S.life, seen = { overrun: false, dazed: false, phases: new Set() };
      L.spells.select(L.keyIndex('domain')); L.spells.press(); step(4); L.spells.release();
      for (let i = 0; i < 1500; i++) { step(1); seen.phases.add(L.domain.phase); seen.overrun ||= S.overrun; seen.dazed ||= seen.overrun && S.dazed && !S.overrun; if (seen.dazed && L.domain.phase === 'idle') break; if (i === 120) window.__abyssShot = true; }
      return { overrun: seen.overrun, dazed: seen.dazed, took: Math.round(l0 - S.life), phases: [...seen.phases] };
    });
    console.log('abyss', JSON.stringify(abyss));
    assert.ok(abyss.overrun && abyss.took > 0, `the Abyss overruns him: ${JSON.stringify(abyss)}`);
    assert.ok(abyss.dazed, 'let out of it, he reels');
    // The Cleave: a stroke across him, cut into him
    // (a level stroke across him at about the height of his hips: tried at a few looks, as a player would try again)
    await near(26, 0);
    const cut = await page.evaluate(() => {
      const L = window.lab, S = L.suns, C = L.cleave, step = (n) => L.step(1 / 30, n), l0 = S.life, c0 = S.cuts;
      L.spells.select(L.keyIndex('cleave')); step(1);
      for (const pitch of [0, -0.12, 0.08, -0.25]) {
        const at = S.titan.at, f = L.walker.feet; L.teleport(f.x, f.z, at.x, at.z); L.follow.pitch = pitch;
        for (let i = 0; i < 60 && L.spells.wait > 0; i++) step(1);
        L.spells.press(); step(2); L.spells.release(); step(2);
        C.steer(-0.25, 0); L.spells.press(); step(2);
        for (let i = 0; i < 10; i++) { C.steer(0.05, 0); step(1); }
        L.spells.release();
        for (let i = 0; i < 90 && C.phase !== 'idle'; i++) step(1);
        step(4);
        if (S.cuts > c0) break;
      }
      return { took: Math.round(l0 - S.life), cuts: S.cuts - c0, phase: C.phase, seen: S.seenCut, last: C.lastCut?.id ?? null, sun: S.phase, timePhase: L.time.phase };
    });
    console.log('cleave', JSON.stringify(cut));
    assert.ok(cut.took > 0 && cut.cuts >= 1, `the Cleave cuts him: ${JSON.stringify(cut)}`);
    await shot(page, 'sun-9-cut');
    // The Gaze: its eyes over him weigh on him, and its beats strike him
    await near(24, 0.35);
    const gazed = await page.evaluate(() => {
      const L = window.lab, S = L.suns, G = L.gaze, step = (n) => L.step(1 / 30, n), l0 = S.life;
      // (its mark lies where the staff points, on him (his body is what it is cast at, spells.js `foeBody`); pressed and
      // held, the eyes open over it)
      L.spells.select(L.keyIndex('gaze')); step(3);
      for (let i = 0; i < 60 && L.spells.wait > 0; i++) step(1);
      L.spells.press(); let weight = 0, open = false;
      for (let i = 0; i < 120; i++) { step(1); open ||= G.phase === 'open'; weight = Math.max(weight, S.fight.weight); }
      L.spells.release(); step(30);
      return { open, weight: +weight.toFixed(2), took: Math.round(l0 - S.life) };
    });
    console.log('gaze', JSON.stringify(gazed));
    assert.ok(gazed.open && gazed.weight > 0.2, `the Gaze weighs on him: ${JSON.stringify(gazed)}`);
    measures.spells = { stop, abyss, cut, gazed };
    await page.close();
    console.log('ok   Time Stop holds him; the Abyss overruns and dazes him; the Cleave cuts him; the Gaze weighs on him');
  }

  // ---- 6 Orvane, Hyperion and a tamed Varuun, the player far off ----
  {
    const Q = 'sun=fight&king=fight&x=three';
    const page = await open(Q);
    await page.waitForFunction(() => window.lab.suns?.phase === 'fight' && window.lab.kings?.first?.phase && window.lab.kings.first.phase !== 'idle' && window.lab.mahoraga, null, { timeout: 180000 });
    const set = await page.evaluate(async () => {
      const L = window.lab, S = L.suns, K = L.kings.first, M = L.mahoraga, step = (n) => L.step(1 / 30, n);
      await M.whenReady;
      // (Varuun called to the player's side, tamed, and sent at what is against them; called well away from Orvane, who
      // breaks a cast he sees)
      { const at = S.titan.at, k = K.entity.pos, mx = (at.x + k.x) / 2, mz = (at.z + k.z) / 2, dx = at.x - k.x, dz = at.z - k.z, d = Math.hypot(dx, dz) || 1; L.teleport(mx - (dz / d) * 150, mz + (dx / d) * 150, mx, mz); }
      M.tamed = true; M.ritual = false;
      L.spells.select(L.keyIndex('mahoraga')); step(2); L.spells.press();
      for (let i = 0; i < 90; i++) step(1);
      L.spells.release();
      for (let i = 0; i < 300 && M.ally.phase !== 'ally'; i++) step(1);
      const at = S.titan.at, k = K.entity.pos;
      M.ally.place(at.x + (k.x - at.x) * 0.5 + 6, at.z + (k.z - at.z) * 0.5);
      M.command('attack');
      const mx = (at.x + k.x) / 2, mz = (at.z + k.z) / 2, dx = at.x - k.x, dz = at.z - k.z, d = Math.hypot(dx, dz) || 1;
      L.teleport(mx - (dz / d) * 150, mz + (dx / d) * 150, mx, mz);
      const P = L.summoner, orig = P.takes.bind(P); P.takes = (h) => { orig(h); P.clear(); };
      window.__on = { orvane: 0, varuun: 0, player: 0, other: 0 }, window.__threats = 0;
      const t = S.entity.takes; S.entity.takes = (h) => { const w = h.from === K.entity ? 'orvane' : h.from === M.ally.entity ? 'varuun' : h.from === P || h.from === 'player' ? 'player' : 'other'; if ((h.amount ?? 0) > 0) window.__on[w]++; return t(h); };
      return { ally: M.ally.phase, sun: S.life, king: K.life, varuun: M.ally.entity?.life ?? null };
    });
    console.log('three', JSON.stringify(set));
    assert.equal(set.ally, 'ally', 'Varuun is at their side');
    const tally = [];
    for (let i = 0; i < 14; i++) {
      const s = await page.evaluate(() => { const L = window.lab, S = L.suns, K = L.kings.first, M = L.mahoraga; let th = 0; for (let j = 0; j < 150; j++) { L.step(1 / 30, 1); th += S.entity.threats.length; } window.__threats += th; return { sun: Math.round(S.life), king: +K.life.toFixed(3), varuun: M.ally.entity ? +(M.ally.entity.life ?? 0).toFixed(1) : null, prey: S.prey === K.entity ? 'orvane' : S.prey === M.ally.entity ? 'varuun' : S.prey ? 'other' : null, thrifty: S.thrifty, on: { ...window.__on }, threats: window.__threats, act: L.kings.debug?.act ?? null }; });
      tally.push(s);
      if (i === 2) await page.evaluate(() => { const L = window.lab, S = L.suns, K = L.kings.first, at = S.titan.at, k = K.entity.pos, mx = (at.x + k.x) / 2, mz = (at.z + k.z) / 2, dx = at.x - k.x, dz = at.z - k.z, d = Math.hypot(dx, dz) || 1; L.teleport(mx - (dz / d) * 75, mz + (dx / d) * 75, mx, mz); L.follow.pitch = 0.12; });
      if (i === 3 || i === 7) await shot(page, `sun-${i === 3 ? 10 : 11}-three-bosses`);
      if (i >= 6 && s.on.orvane > 0 && s.on.varuun > 0 && s.king < set.king) break;
    }
    console.log('three-way', JSON.stringify(tally));
    const last = tally[tally.length - 1];
    measures.three = { from: set, to: last, steps: tally.length };
    assert.ok(tally.every((s) => s.thrifty), 'his thrift is on with another boss up');
    assert.ok(last.sun < set.sun, 'Hyperion lost life');
    assert.ok(last.king < set.king, 'Orvane lost life to him');
    assert.ok(last.on.orvane > 0, 'Orvane struck Hyperion');
    assert.ok(last.on.varuun > 0, 'the tamed Varuun struck Hyperion');
    assert.ok(last.threats > 0, 'his blows were published for Orvane (threats)');
    await page.close();
    console.log('ok   Orvane, Hyperion and a tamed Varuun: each fights the others; his blows are read; his thrift is on');
  }
  assert.deepEqual(errors, []);
  console.log('measures', JSON.stringify(measures));
  console.log('all pass');
} finally {
  if (errors.length) console.log('errors', errors);
  await browser?.close();
  server.kill();
}
