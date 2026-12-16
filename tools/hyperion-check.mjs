import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const port = 5557;
const base = `http://127.0.0.1:${port}`;
// (DIST: another build to check, e.g. v2.13.1's, to compare the forced clap's damage with)
const server = spawn(process.execPath, ['tools/serve.mjs', process.env.DIST ?? 'dist', String(port)]);
let browser;
try {
  await once(server.stdout, 'data');
  browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('404')) errors.push(msg.text()); });
  page.on('response', response => { if (response.status() >= 400 && !/\/(favicon.ico|people\/portrait.webp)$/.test(response.url())) errors.push(`${response.status()} ${response.url()}`); });

  await page.goto(`${base}/?duel&q=low&nosound&nopad`);
  await page.getByRole('button', { name: 'Bosses', exact: true }).click({ timeout: 90000 });
  // (his difficulty is chosen on his card on the Bosses page)
  await page.locator('#bosses button[data-do="fight"][data-boss="hyperion"][data-level="hard"]').click();
  await page.waitForURL(/boss.*level=hard/);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  assert.ok(await page.evaluate(() => window.lab.hyperion), `Ready through the title screen. ${errors.join(', ')}`);

  console.log('Title entry and Hard difficulty passed');
  await page.goto(`${base}/?boss=hyperion&level=hard&capture&q=low&sound=60&nomusic`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  const fight = await page.evaluate(() => {
    const L = window.lab, H = L.hyperion;
    if (!H) throw new Error('The boss did not load in capture mode');
    const render = L.renderer.render;
    L.renderer.render = () => {};
    const start = { hp: H.bossHud.boss, you: H.bossHud.you, keys: L.spells.bar.length };
    const step = n => L.step(1 / 30, n);
    const key = L.keyIndex('time');
    L.spells.select(key);
    L.spells.press(); step(2); L.spells.release(); step(45);
    const stopped = L.time.stopped && L.time.stopLeft > 0;
    step(150);
    if (!stopped || L.time.stopped) throw new Error('Boss time stop did not start and expire');
    const { x, z } = H.titan.at;
    L.teleport(x, z + 15, x, z);
    L.walker.pitch = 0.23;
    H.titanFight.again('clap');
    let clapped = false;
    for (let i = 0; i < 240; i++) { step(1); clapped ||= H.titanFight.state === 'clap'; }
    const hurt = H.bossHud.you < start.you, took = start.you - H.bossHud.you;
    const aim = H.titan.at;
    L.blast.onImpact(new L.THREE.Vector3(aim.x, 0, aim.z));
    step(2);
    const struck = H.bossHud.boss < start.hp;
    H.bossHud.hurt(200, L.walker.feet);
    step(2);
    L.renderer.render = render;
    L.step();
    return { start, clapped, hurt, took, struck, hp: H.bossHud.boss, outcome: H.outcome };
  });
  assert.deepEqual(fight.start, { hp: 1000, you: 100, keys: 9 });
  assert.ok(fight.clapped);
  assert.ok(fight.hurt);
  assert.ok(fight.struck);
  assert.equal(fight.outcome, 'lost');
  console.log('Combat and defeat passed', fight);
  // (Boss Mode is unchanged by the target port: the same forced clap takes the same from you as v2.13.1's. CLAP_TOOK
  //  is that number, measured on 40aabd2's build with DIST; the check fails if it moves.)
  console.log(`FORCED_CLAP took=${fight.took} hp=${fight.hp}`);
  if (process.env.CLAP_TOOK) assert.equal(fight.took, Number(process.env.CLAP_TOOK));
  // ---- A longer probe of the same: a clap from further off and a crack, each taking less than all of itself, and
  // where he stands after. Printed as one line; PROBE (that line from v2.13.1's build) must match it exactly. ----
  await page.goto(`${base}/?boss=hyperion&level=normal&capture&q=low&nosound`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  const probe = await page.evaluate(() => {
    const L = window.lab, H = L.hyperion, F = H.titanFight, T = H.titan;
    const render = L.renderer.render;
    L.renderer.render = () => {};
    const step = (n) => L.step(1 / 30, n), took = [];
    // (his fight entered as the title's Begin enters it, main.js `start`: since H-W2 it is run by boss-mode.js, and a
    // capture load is not begun; on an older build there is no fight to enter, and he fights from the load)
    if (L.bossFight?.phase === 'idle') { L.bossFight.enter('hyperion', 'normal'); for (let i = 0; i < 30 && L.bossFight.phase !== 'fight'; i++) step(1); }
    const at = (m) => { const { x, z, yaw } = T.at; L.teleport(x + Math.sin(yaw) * m, z + Math.cos(yaw) * m, x, z); };
    for (const [m, what] of [[48, 'clap'], [60, 'crack'], [30, 'swipe']]) {
      const was = H.bossHud.you;
      at(m); F.again(what);
      for (let i = 0; i < 300; i++) step(1);
      took.push(Math.round((was - H.bossHud.you) * 1000) / 1000);
    }
    L.renderer.render = render;
    return `took=${took.join(',')} you=${H.bossHud.you.toFixed(3)} at=${T.at.x.toFixed(3)},${T.at.z.toFixed(3)},${T.at.yaw.toFixed(4)}`;
  });
  console.log(`PROBE ${probe}`);
  if (process.env.PROBE) assert.equal(probe, process.env.PROBE);
  if (!process.env.DIST) {
    // ---- Reset: he is put back without a reload, and fights again as he did ----
    await page.goto(`${base}/?boss=hyperion&level=normal&capture&q=low&nosound`);
    await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
    const reset = await page.evaluate(() => {
      const L = window.lab, H = L.hyperion, F = H.titanFight, T = H.titan, V = L.THREE.Vector3, sky = L.world.skyU;
      const render = L.renderer.render;
      L.renderer.render = () => {};
      const step = (n) => L.step(1 / 30, n);
      const near = () => { const { x, z } = T.at; L.teleport(x, z + 15, x, z); };
      const far = (m) => { const { x, z, yaw } = T.at; L.teleport(x + Math.sin(yaw) * m, z + Math.cos(yaw) * m, x, z); };
      const seen = { twalk0: document.querySelectorAll('#twalk').length };
      // (a clap, near)
      near(); F.again('clap');
      for (let i = 0; i < 240; i++) { step(1); seen.clap ||= F.wave.on; }
      // (a throw, far off, cut out of the air as it flies)
      far(70); F.again('throw');
      for (let i = 0; i < 400 && F.sun.mode !== 'fly'; i++) step(1);
      seen.fly = F.sun.mode === 'fly';
      if (seen.fly) { const C = F.sun.at; seen.cut = F.cutSun({ eye: new V(C.x - 10, C.y, C.z), n: new V(0, 0, 1), e1: new V(1, 0, 0), e2: new V(0, 1, 0), theta: 0.5, reach: 30 }); }
      step(6);
      seen.cutOn = F.sun.mode === 'cut';
      // (a wound, painted into him)
      L.renderer.render = render;
      { const c = T.chest; T.wounds.cut(L.renderer, { eye: new V(c.x - 15, c.y, c.z), n: new V(0, 1, 0), e1: new V(1, 0, 0), e2: new V(0, 0, 1), theta: 0.6, reach: 40 }); }
      L.renderer.render = () => {};
      seen.wounds = T.wounds.count;
      // (his supernova, to its black hole: the sky taken, he is off the ground)
      F.again('nova');
      for (let i = 0; i < 900 && F.stage !== 'black'; i++) step(1);
      step(20);
      Object.assign(seen, { black: F.stage === 'black', lens: F.lens.power, star: sky.uStarSky.value.w + sky.uStarB.value.w, lift: T.lift, eclipse: T.eclipse });
      // ---- put back ----
      H.reset(); step(2);
      const after = { state: F.state, sun: F.sun.mode, size: T.sunSize, wounds: T.wounds.count, star: sky.uStarSky.value.w, night: sky.uStarB.value.w, lens: F.lens.power, wave: F.wave.on, ring: F.ring.on, crack: Boolean(F.crack?.on), frames: H.titanSlam.nova.on, shock: H.titanShock.on, lift: T.lift, risen: T.risen, eclipse: T.eclipse, ending: F.ending, twalk: document.querySelectorAll('#twalk').length };
      // ---- and he fights again: a clap that reaches you, then 30 s more ----
      const you0 = H.bossHud.you;
      near(); F.again('clap');
      let clapped = false;
      for (let i = 0; i < 240; i++) { step(1); clapped ||= F.wave.on; }
      const hurtAgain = H.bossHud.you < you0;
      H.bossHud.heal?.();
      step(900);
      L.renderer.render = render;
      L.step();
      return { seen, after, clapped, hurtAgain, state: F.state };
    });
    console.log('Reset', JSON.stringify(reset));
    const { seen, after } = reset;
    assert.ok(seen.clap && seen.fly && seen.cut && seen.cutOn, `clap, throw and cut were forced: ${JSON.stringify(seen)}`);
    assert.ok(seen.wounds > 0 && seen.black && seen.lens > 0 && seen.star > 0 && seen.lift > 0, `wound and supernova were forced: ${JSON.stringify(seen)}`);
    assert.deepEqual(after, { state: 'walk', sun: 'on', size: 1, wounds: 0, star: 0, night: 0, lens: 0, wave: false, ring: false, crack: false, frames: false, shock: false, lift: 0, risen: 0, eclipse: false, ending: -1, twalk: 0 });
    assert.equal(seen.twalk0, 0, 'the bench panel is never built for a player');
    assert.ok(reset.clapped, 'he claps again after the reset');
    assert.deepEqual(errors, []);
    console.log('Reset and 30 s more passed');
  }
  // ---- Retry (H-W2: his fight run by boss-mode.js createBossFight): lost, then fought again at once, here, with no
  // page load; the result handed on as the others' are ----
  await page.goto(`${base}/?boss=hyperion&level=hard&capture&q=low&nosound`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  const retry = await page.evaluate(() => {
    const L = window.lab, H = L.hyperion, B = L.bossFight;
    window.__mark = 'this page';
    const render = L.renderer.render;
    L.renderer.render = () => {};
    const step = (n) => L.step(1 / 30, n);
    // (as the title's Begin enters it: main.js `start`; capture loads are not begun)
    if (B.phase === 'idle') B.enter('hyperion', 'hard');
    for (let i = 0; i < 30 && B.phase !== 'fight'; i++) step(1);
    const before = { id: B.id, level: B.level, phase: B.phase };
    H.bossHud.hit(120, 'test', H.titan.chest); step(1);
    H.bossHud.hurt(200, L.walker.feet); step(2);
    const lost = H.outcome;
    for (let i = 0; i < 400 && B.phase !== 'done'; i++) step(1);
    const result = B.result ? { boss: B.result.boss, level: B.result.level, won: B.result.won, damage: B.result.damage } : null;
    const done = B.phase;
    L.retryHyperion();
    step(3);
    const after = { phase: B.phase, level: B.level, outcome: Boolean(H.outcome), you: H.bossHud.you, boss: H.bossHud.boss, mark: window.__mark, loads: performance.getEntriesByType('navigation').length };
    // (and the new fight is fought: a blow of his reaches you again)
    const { x, z } = H.titan.at; L.teleport(x, z + 15, x, z); H.titanFight.again('clap');
    for (let i = 0; i < 240; i++) step(1);
    after.hurtAgain = H.bossHud.you < 100;
    L.renderer.render = render; L.step();
    return { before, lost, done, result, after };
  });
  console.log('Retry', JSON.stringify(retry));
  assert.deepEqual(retry.before, { id: 'hyperion', level: 'hard', phase: 'fight' });
  assert.equal(retry.lost, 'lost');
  assert.equal(retry.done, 'done');
  assert.equal(retry.result?.boss, 'hyperion'); assert.equal(retry.result?.level, 'hard'); assert.equal(retry.result?.won, false);
  assert.ok(retry.result.damage > 0, 'the damage done to him is in the result');
  assert.deepEqual({ ...retry.after, hurtAgain: undefined }, { phase: 'fight', level: 'hard', outcome: false, you: 100, boss: 1000, mark: 'this page', loads: 1, hurtAgain: undefined });
  assert.ok(retry.after.hurtAgain, 'he fights again after Retry');
  assert.deepEqual(errors, []);
  console.log('Retry without a page load passed');
  // ---- Easy: two falls (boss-mode.js EASY.falls): the first is spared (knocked down, then up whole and safe a while),
  // the second ends the fight ----
  await page.goto(`${base}/?boss=hyperion&level=easy&capture&q=low&nosound`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  const falls = await page.evaluate(() => {
    const L = window.lab, H = L.hyperion, B = L.bossFight;
    const render = L.renderer.render;
    L.renderer.render = () => {};
    const step = (n) => L.step(1 / 30, n);
    if (B.phase === 'idle') B.enter('hyperion', 'easy');
    for (let i = 0; i < 30 && B.phase !== 'fight'; i++) step(1);
    const out = { level: B.level, left0: B.fallsLeft };
    H.bossHud.hurt(1000, L.walker.feet); step(1);
    Object.assign(out, { first: Boolean(H.outcome), knocked: H.knocked, you1: H.bossHud.you, left1: B.fallsLeft });
    H.bossHud.hurt(1000, L.walker.feet); step(1);
    out.safe = !H.outcome && H.bossHud.you === 100;
    step(30 * 5);
    out.up = !H.knocked;
    H.bossHud.hurt(1000, L.walker.feet); step(1);
    out.second = H.outcome;
    L.renderer.render = render; L.step();
    return out;
  });
  console.log('Easy falls', JSON.stringify(falls));
  assert.deepEqual(falls, { level: 'easy', left0: 1, first: false, knocked: true, you1: 100, left1: 0, safe: true, up: true, second: 'lost' });
  assert.deepEqual(errors, []);
  console.log('Easy two falls passed');
  await page.goto(`${base}/?boss=hyperion&level=easy&capture&q=low&nosound`);
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  assert.ok(await page.evaluate(() => window.lab.hyperion), `Easy instance loaded. ${errors.join(', ')}`);
  const win = await page.evaluate(() => {
    const L = window.lab, H = L.hyperion;
    H.bossHud.hit(1000, 'test', H.titan.chest);
    L.step();
    return H.outcome;
  });
  assert.equal(win, 'won');
  assert.deepEqual(errors, []);
  console.log('Hyperion title entry, difficulty, attack, spell damage, defeat and victory passed', fight);
} finally {
  await browser?.close();
  server.kill();
}
