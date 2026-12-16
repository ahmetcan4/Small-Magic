// Erebus in the sandbox (erebus-meadow.js, blendi's night-boss.js on the meadow):
//   1 the plain sandbox fetches nothing of him (his body, his fight, his meadow), nor makes him;
//   2 his seal in the book: taken up, he is fetched (and only then); held until it breaks, the night comes down and he
//     comes; his band is up; cast again, refused in the hand ("Erebus is already here."); he fights whoever plays
//     through player.takes; spells hurt him; beaten, he falls and the day comes back; R after a second call puts
//     everything back at once (no night left, nothing of him listed);
//   3 Erebus and Varuun (wild), the player far off: they fight each other, and both lose life;
//   4 Erebus and Orvane, the player far off: likewise;
//   5 all four at once (Hyperion, Orvane, Varuun, Erebus): each takes harm, and the frame time is noted.
// No console errors anywhere. Stills go to SHOTS.
//   npm run build && node tools/with-chrome-lock.mjs node tools/erebus-sandbox-check.mjs [only: 1,2,3,4,5]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openLab } from './serve-lab.mjs';

const SHOTS = resolve(process.env.SHOTS ?? 'shots/work/erebus-sandbox'); mkdirSync(SHOTS, { recursive: true });
const only = process.argv[2]?.split(',') ?? null, want = (n) => !only || only.includes(String(n));
const errors = [], measures = {};
const INPUT = () => { const L = window.lab; L.begin?.(); L.setInput?.(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' })); L.third = true; };
const open = async (query) => {
  const lab = await openLab(`?capture&nopad&nomusic&q=low&${query}`);
  await lab.page.evaluate(INPUT);
  lab.fetched = []; lab.page.on('request', (r) => lab.fetched.push(r.url()));
  return lab;
};
const done = async (lab, what) => { errors.push(...lab.errors.filter((e) => !/404|WebGPU|powerPreference/i.test(e)).map((e) => `${what}: ${e}`)); await lab.close(); };
const shot = async (page, name) => { const p = join(SHOTS, `${name}.png`); await page.screenshot({ path: p }); console.log(`still ${p}`); return p; };
const his = (urls) => urls.filter((u) => /\/erebus\/|erebus-meadow-|night-boss-/.test(u));
// (whoever plays, kept up: struck as ever, and what strikes them counted, but never felled, so that he goes on)
const KEEP = () => { const L = window.lab, P = L.summoner, orig = P.takes.bind(P); window.__toYou = []; P.takes = (h) => { const r = orig(h); if (h?.from === L.nights?.entity) window.__toYou.push({ kind: h.kind, a: +(h.amount ?? 0).toFixed(1), move: h.move, r }); if (P.life < 60 || P.felled) P.clear(); return r; }; };
// (the player well out of it, to one side of two that fight, looking on)
const ASIDE = (far) => { const L = window.lab, a = L.nights.entity.pos, b = window.__other().pos, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1; L.teleport(mx - (dz / d) * far, mz + (dx / d) * far, mx, mz); L.follow.pitch = 0.1; };

try {
  // ---- 1 the plain sandbox: nothing of him ----
  if (want(1)) {
    const lab = await open('sandbox');
    await lab.page.evaluate(() => window.lab.step(1 / 30, 60));
    assert.equal(his(lab.fetched).length, 0, `the plain sandbox fetched him: ${his(lab.fetched).join(', ')}`);
    assert.equal(await lab.page.evaluate(() => window.lab.nights), null, 'no Erebus until his seal is taken up');
    await done(lab, '1');
    console.log('ok   1 the plain sandbox fetches nothing of him');
  }

  // ---- 2 his seal; the fight; beaten, the day back; R ----
  if (want(2)) {
    const lab = await open('sandbox&x=seal'), { page } = lab;
    await page.evaluate(() => window.lab.step(1 / 30, 20));
    assert.equal(his(lab.fetched).length, 0, 'nothing of him before his seal is taken up');
    const t0 = Date.now();
    await page.evaluate(() => { const L = window.lab, i = L.keyIndex('erebus'); if (!L.spells.bar.includes(i)) L.spells.carry(L.spells.bar.length - 1, i); L.spells.select(i); L.step(1 / 30, 2); });
    await page.waitForFunction(() => window.lab.nights?.ready, null, { timeout: 120000 });
    measures.sealFetchMs = Date.now() - t0;
    assert.ok(his(lab.fetched).length > 0, 'he is fetched once his seal is taken up');
    await page.evaluate(KEEP);
    // (the book open on his page, for its still)
    await page.evaluate(() => { const L = window.lab; L.book?.open?.(L.keyIndex('erebus'), false); L.book?.show?.(L.keyIndex('erebus'), true); L.step(1 / 30, 20); });
    if (await page.evaluate(() => Boolean(window.lab.book?.shown))) { await shot(page, 'erebus-01-book'); await page.evaluate(() => { const L = window.lab; L.book.close?.(); L.step(1 / 30, 20); }); }
    const held = await page.evaluate(() => {
      const L = window.lab, N = L.nights, s = L.world.start;
      L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw)); L.follow.pitch = 0.08;
      const k = []; L.spells.press();
      for (let i = 0; i < 60; i++) { L.step(1 / 30, 1); if (i % 10 === 9) k.push(+L.spells.nightSeal.toFixed(2)); }
      return { k, phase: N.phase, warmed: N.warmed };
    });
    await shot(page, 'erebus-02-seal-held');
    const came = await page.evaluate(() => {
      const L = window.lab, N = L.nights;
      for (let i = 0; i < 40 && N.phase === 'idle'; i++) L.step(1 / 30, 1);
      L.spells.release(); L.step(1 / 30, 3);
      L.spells.press(); L.step(1 / 30, 8);
      const tip = document.querySelector('#spells .label .tip')?.textContent ?? '';
      L.spells.release(); L.step(1 / 30, 2);
      return { phase: N.phase, owed: L.spells.nightOwed, inList: L.entities.list.includes(N.entity), tip };
    });
    console.log('seal', JSON.stringify({ held, came }));
    assert.ok(held.k.every((v, i) => i === 0 || v >= held.k[i - 1]) && held.warmed, `the seal breaks as it is held: ${JSON.stringify(held)}`);
    assert.deepEqual(came, { phase: 'fight', owed: false, inList: true, tip: 'Erebus is already here.' });
    // (his coming: the night falls, and he is there)
    const arrival = [];
    for (let i = 0; i < 30; i++) {
      const s = await page.evaluate(() => { const L = window.lab, N = L.nights, n = N.night; L.step(1 / 30, 15); const at = n.at, f = L.walker.feet; return { st: n.state, met: n.met, k: +n.k.toFixed(2), alive: N.entity.alive, far: Math.round(Math.hypot(at.x - f.x, at.z - f.z)) }; });
      arrival.push(s);
      if (i === 4) { await page.evaluate(() => { const L = window.lab, n = L.nights.night; L.teleport(L.walker.feet.x, L.walker.feet.z, n.at.x, n.at.z); L.follow.pitch = 0.18; }); await shot(page, 'erebus-03-night-falls'); }
      if (s.met && s.alive && i > 6) break;
    }
    console.log('arrival', JSON.stringify(arrival.filter((_, i) => i % 3 === 0)));
    assert.ok(arrival.some((s) => s.met && s.alive), 'he comes, and can be struck');
    assert.ok(arrival[arrival.length - 1].k > 0.3, 'his night has come down');
    const band = await page.evaluate(() => [...document.querySelectorAll('#cb .band')].map((b) => ({ name: b.querySelector('.nm .w > em')?.textContent, shown: b.dataset.shown === '1' })));
    assert.ok(band.some((b) => b.name === 'Erebus' && b.shown), `his band is up: ${JSON.stringify(band)}`);
    // (the fight: he comes for whoever plays, animated (never T-posed), and his blows land through player.takes)
    const poseCheck = await page.evaluate(() => {
      const L = window.lab, b = L.nights.figure?.bones;
      if (!b) return null;
      const snapQ = () => ['Spine2', 'LeftArm', 'RightArm', 'LeftForeArm', 'Head'].map((k) => b[k] ? [b[k].quaternion.x, b[k].quaternion.y, b[k].quaternion.z, b[k].quaternion.w] : null);
      const q0 = snapQ();
      L.step(1 / 30, 20);
      const q1 = snapQ();
      const moved = q0.some((a, i) => a && q1[i] && Math.hypot(a[0] - q1[i][0], a[1] - q1[i][1], a[2] - q1[i][2], a[3] - q1[i][3]) > 0.01);
      const warped = (b.LeftArm?.scale.y ?? 1) > 1.02 || (b.Spine2?.scale.x ?? 1) > 1.01;
      return { moved, warped, leftArmY: +(b.LeftArm?.scale.y ?? 1).toFixed(3) };
    });
    console.log('pose', JSON.stringify(poseCheck));
    assert.ok(poseCheck?.moved && poseCheck?.warped, `Erebus must animate and warp (no T-pose): ${JSON.stringify(poseCheck)}`);
    let struck = [];
    for (let i = 0; i < 12 && struck.length < 2; i++) {
      struck = await page.evaluate(() => { const L = window.lab, n = L.nights.night, f = L.walker.feet; L.teleport(f.x, f.z, n.at.x, n.at.z); L.follow.pitch = 0.15; L.step(1 / 30, 90); return window.__toYou; });
      if (i === 0) await shot(page, 'erebus-04-fight');
    }
    console.log('struck', JSON.stringify(struck.slice(0, 6)));
    assert.ok(struck.length >= 1, 'he struck the player');
    assert.ok(struck.every((h) => h.kind === 'blow' && h.a <= 60), 'as blows, at a wizard\'s weight');
    measures.playerHits = struck.length;
    // (spells hurt him: a blast on his capsule, through the meadow's own harm)
    const took = await page.evaluate(() => { const L = window.lab, N = L.nights, e = N.entity, l0 = N.life; const n = L.entities.harm({ kind: 'blast', at: e.aim(), r: 2, amount: 300, from: L.summoner, falloff: false }).length; L.step(1 / 30, 2); return { reached: n, l0: +l0.toFixed(4), l1: +N.life.toFixed(4) }; });
    console.log('took', JSON.stringify(took));
    assert.ok(took.reached >= 1 && took.l1 < took.l0, `a spell hurts him: ${JSON.stringify(took)}`);
    // (and a real Explosion of the player's, thrown at him)
    const real = await page.evaluate(() => {
      const L = window.lab, N = L.nights, l0 = N.life;
      L.spells.select(L.keyIndex('explosion')); L.step(1 / 30, 2);
      for (let i = 0; i < 6; i++) { const c = N.entity.aim(), f = L.walker.feet, d = Math.hypot(c.x - f.x, c.z - f.z); if (d > 30) L.teleport(c.x + (f.x - c.x) * (22 / d), c.z + (f.z - c.z) * (22 / d), c.x, c.z); { const g = L.walker.feet, dx = c.x - g.x, dz = c.z - g.z; L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = -Math.atan2(c.y - (g.y + 1.6), Math.hypot(dx, dz)); } L.spells.press(); L.step(1 / 30, 25); L.spells.release(); L.step(1 / 30, 30); }
      return { l0: +l0.toFixed(4), l1: +N.life.toFixed(4) };
    });
    console.log('explosion', JSON.stringify(real));
    // ---- beaten: he goes through Nightfall, Midnight/Moonfall, False Death/Frenzy, then falls and the day comes back ----
    const beaten = [];
    for (let i = 0; i < 260; i++) {
      const s = await page.evaluate(() => { const L = window.lab, N = L.nights, e = N.entity; if (e.alive) e.takes({ kind: 'blast', amount: 600, from: L.summoner }); L.step(1 / 30, 6); return { phase: N.phase, st: N.night.state, part: N.night.part, life: +N.life.toFixed(3), k: +N.night.k.toFixed(2), how: N.how }; });
      beaten.push(s);
      if (s.st === 'fall' && !beaten.some((x, idx) => idx < beaten.length - 1 && x.st === 'fall')) {
        await page.evaluate(() => { const L = window.lab, n = L.nights.night, f = L.walker.feet; L.teleport(f.x, f.z, n.at.x, n.at.z); L.follow.pitch = 0.25; });
        await shot(page, 'erebus-04b-moonfall');
      }
      if (s.phase !== 'fight') break;
    }
    console.log('beaten', JSON.stringify(beaten.filter((_, i) => i % 15 === 0).concat(beaten.slice(-1))));
    assert.ok(beaten.some((s) => s.part === 2), 'reached Nightfall (part 2)');
    assert.ok(beaten.some((s) => s.part === 3) && beaten.some((s) => s.st === 'fall'), 'reached Midnight & Moonfall (part 3)');
    assert.ok(beaten.some((s) => s.st === 'dead' || s.st === 'final'), 'reached False Death / Frenzy');
    assert.equal(beaten[beaten.length - 1].phase, 'end', 'he falls');
    assert.equal(beaten[beaten.length - 1].how, 'you');
    await page.evaluate(() => window.lab.step(1 / 30, 30));
    await shot(page, 'erebus-05-falls');
    const dawn = await page.evaluate(() => { const L = window.lab, N = L.nights; for (let i = 0; i < 600 && N.phase !== 'idle'; i++) L.step(1 / 30, 1); L.step(1 / 30, 4); return { phase: N.phase, k: N.night.k, inList: L.entities.list.includes(N.entity), band: [...document.querySelectorAll('#cb .band')].filter((b) => b.dataset.shown === '1').length }; });
    console.log('dawn', JSON.stringify(dawn));
    assert.deepEqual(dawn, { phase: 'idle', k: 0, inList: false, band: 0 });
    await page.evaluate(() => { const L = window.lab; L.follow.pitch = 0.05; L.step(1 / 30, 2); });
    await shot(page, 'erebus-06-day-back');
    // ---- called again, and R: everything back at once ----
    const again = await page.evaluate(() => {
      const L = window.lab, N = L.nights; L.spells.select(L.keyIndex('erebus')); L.step(1 / 30, 2);
      L.spells.press(); for (let i = 0; i < 120 && N.phase === 'idle'; i++) L.step(1 / 30, 1); L.spells.release();
      L.step(1 / 30, 200);
      const up = { phase: N.phase, k: +N.night.k.toFixed(2) };
      L.resetMeadow(); L.step(1 / 30, 3);
      return { up, phase: N.phase, k: N.night.k, inList: L.entities.list.includes(N.entity), band: [...document.querySelectorAll('#cb .band')].filter((b) => b.dataset.shown === '1').length, seal: L.spells.nightSeal };
    });
    console.log('reset', JSON.stringify(again));
    assert.ok(again.up.phase === 'fight' && again.up.k > 0.1, 'called again, he comes again');
    assert.deepEqual({ phase: again.phase, k: again.k, inList: again.inList, band: again.band, seal: again.seal }, { phase: 'idle', k: 0, inList: false, band: 0, seal: 0 });
    await shot(page, 'erebus-07-after-reset');
    await done(lab, '2');
    console.log('ok   2 his seal, his coming, his fight, his fall and the day back; refused while here; R');
  }

  // ---- 3 and 4: Erebus and another boss, the player far off ----
  const versus = async (n, who, query, setup, name) => {
    const lab = await open(query), { page } = lab;
    await page.evaluate(async () => { const L = window.lab; await L.wakeNights(); });
    await page.waitForFunction(() => window.lab.nights?.ready, null, { timeout: 120000 });
    await page.evaluate(setup);
    await page.evaluate(() => { const L = window.lab, P = L.summoner, orig = P.takes.bind(P); P.takes = (h) => { orig(h); P.clear(); }; });
    const start = await page.evaluate(() => { const L = window.lab; return { erebus: L.nights.life, other: window.__otherLife() }; });
    const tally = [];
    for (let i = 0; i < 24; i++) {
      const s = await page.evaluate(() => { const L = window.lab, N = L.nights, o = window.__other(); L.step(1 / 30, 90); return { erebus: +N.life.toFixed(4), other: +window.__otherLife().toFixed(4), prey: N.prey === o ? 'it' : N.prey ? N.prey.name : 'you', st: N.night.state, doing: N.night.doing, phase: N.phase }; });
      tally.push(s);
      if (i === 2) await page.evaluate(ASIDE, 70);
      if (i === 5) await shot(page, `erebus-${name}-a`);
      if (i === 10) { await page.evaluate(ASIDE, 55); await shot(page, `erebus-${name}-b`); }
      if (s.erebus < start.erebus && s.other < start.other && s.prey === 'it' && i >= 8) break;
      if (s.phase !== 'fight') break;
    }
    console.log(name, JSON.stringify(tally.filter((_, i) => i % 3 === 0).concat(tally.slice(-1))));
    const last = tally[tally.length - 1];
    measures[name] = { from: start, to: last, steps: tally.length };
    assert.ok(tally.some((s) => s.prey === 'it'), `Erebus hunted ${who}`);
    assert.ok(last.erebus < start.erebus, `Erebus lost life to ${who} (${start.erebus} -> ${last.erebus})`);
    assert.ok(last.other < start.other, `${who} lost life to Erebus (${start.other} -> ${last.other})`);
    await done(lab, String(n));
    console.log(`ok   ${n} Erebus and ${who} fight each other, and both lose life`);
  };
  if (want(3)) await versus(3, 'Varuun', 'sandbox&x=varuun', async () => {
    const L = window.lab, M = L.mahoraga; await M.whenReady;
    const s = L.world.start, f = { x: s.x, z: s.z }, y = s.yaw;
    L.teleport(f.x, f.z, f.x + Math.sin(y), f.z + Math.cos(y));
    L.nights.call(L.walker.feet, L.walker.yaw);
    for (let i = 0; i < 300 && !L.nights.entity.alive; i++) L.step(1 / 30, 1);
    const e = L.nights.entity.pos;
    M.wild.trial(new L.THREE.Vector3(e.x - Math.sin(y) * 16, 0, e.z - Math.cos(y) * 16), y);
    for (let i = 0; i < 300 && M.wild.phase !== 'fight'; i++) L.step(1 / 30, 1);
    window.__other = () => M.wild.entity; window.__otherLife = () => M.wild.life;
    { const a = e, b = M.wild.entity.pos, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; L.teleport(mx + 200, mz + 200, mx, mz); }
  }, 'vs-varuun');
  if (want(4)) await versus(4, 'Orvane', 'sandbox&x=orvane', async () => {
    const L = window.lab, K = L.kings; await K.whenReady;
    const s = L.world.start, y = s.yaw;
    L.teleport(s.x, s.z, s.x + Math.sin(y), s.z + Math.cos(y));
    L.nights.call(L.walker.feet, L.walker.yaw);
    for (let i = 0; i < 300 && !L.nights.entity.alive; i++) L.step(1 / 30, 1);
    const e = L.nights.entity.pos;
    K.summon({ x: e.x - Math.sin(y) * 20, y: 0, z: e.z - Math.cos(y) * 20 }, y, { skip: true, mood: 0.6 });
    for (let i = 0; i < 60; i++) L.step(1 / 30, 1);
    window.__other = () => K.first.entity; window.__otherLife = () => K.first.life;
    { const a = e, b = K.first.entity.pos, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; L.teleport(mx + 200, mz + 200, mx, mz); }
  }, 'vs-orvane');

  // ---- 5 all four at once ----
  if (want(5)) {
    const lab = await open('sandbox&x=four'), { page } = lab;
    await page.evaluate(async () => { const L = window.lab; await Promise.all([L.wakeNights(), L.wakeSuns(), L.kings.whenReady, L.mahoraga.whenReady]); });
    await page.waitForFunction(() => window.lab.nights?.ready && window.lab.suns?.ready, null, { timeout: 150000 });
    const set = await page.evaluate(() => {
      const L = window.lab, s = L.world.start, y = s.yaw, fx = Math.sin(y), fz = Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
      L.teleport(s.x, s.z, s.x + fx, s.z + fz);
      L.nights.call(L.walker.feet, y);
      for (let i = 0; i < 300 && !L.nights.entity.alive; i++) L.step(1 / 30, 1);
      const e = L.nights.entity.pos;
      L.kings.summon({ x: e.x + rx * 22, y: 0, z: e.z + rz * 22 }, y, { skip: true, mood: 0.6 });
      L.mahoraga.wild.trial(new L.THREE.Vector3(e.x - rx * 18, 0, e.z - rz * 18), y);
      L.suns.summon({ x: e.x + fx * 45, z: e.z + fz * 45 }, y + Math.PI);
      for (let i = 0; i < 120; i++) L.step(1 / 30, 1);
      L.teleport(e.x - fx * 95 + rx * 40, e.z - fz * 95 + rz * 40, e.x + fx * 15, e.z + fz * 15); L.follow.pitch = 0.2;
      const P = L.summoner, orig = P.takes.bind(P); P.takes = (h) => { orig(h); P.clear(); };
      const lives = () => ({ erebus: L.nights.life, orvane: L.kings.first.life, varuun: L.mahoraga.wild.life, hyperion: L.suns.life / L.suns.entity.most });
      window.__lives = lives; window.__on = new Map();
      for (const [k, e] of [['erebus', L.nights.entity], ['orvane', L.kings.first.entity], ['varuun', L.mahoraga.wild.entity], ['hyperion', L.suns.entity]]) { const t = e.takes; e.takes = (h) => { if ((h?.amount ?? 0) > 0 && h.from && h.from !== P) window.__on.set(k, (window.__on.get(k) ?? 0) + 1); return t(h); }; }
      return { lives: lives(), up: { erebus: L.nights.phase, orvane: L.kings.first.phase, varuun: L.mahoraga.wild.phase, hyperion: L.suns.phase } };
    });
    console.log('four', JSON.stringify(set));
    const tally = [];
    for (let i = 0; i < 16; i++) {
      const s = await page.evaluate(() => { const L = window.lab; L.step(1 / 30, 90); const l = window.__lives(); return { ...Object.fromEntries(Object.entries(l).map(([k, v]) => [k, +v.toFixed(3)])), on: Object.fromEntries(window.__on), prey: L.nights.prey?.name ?? 'you' }; });
      tally.push(s);
      if (i === 3) await shot(page, 'erebus-four-a');
      if (i === 8) await shot(page, 'erebus-four-b');
      if (i >= 6 && ['erebus', 'orvane', 'varuun', 'hyperion'].every((k) => (s.on[k] ?? 0) > 0)) break;
    }
    console.log('four-way', JSON.stringify(tally.filter((_, i) => i % 3 === 0).concat(tally.slice(-1))));
    // (the frame time with all four up and drawn, the page rendering: rendered frames, at the low grade)
    const fps = await page.evaluate(async () => {
      const L = window.lab, ms = []; L.step(1 / 60, 10);
      for (let i = 0; i < 120; i++) { const t = performance.now(); L.step(1 / 60, 1); await new Promise((r) => requestAnimationFrame(r)); ms.push(performance.now() - t); }
      ms.sort((a, b) => a - b); return { median: +ms[60].toFixed(1), p90: +ms[108].toFixed(1), fps: +(1000 / ms[60]).toFixed(1) };
    });
    console.log('four fps', JSON.stringify(fps));
    measures.four = { set, last: tally[tally.length - 1], fps };
    const last = tally[tally.length - 1];
    assert.ok(['erebus', 'orvane', 'varuun', 'hyperion'].every((k) => (last.on[k] ?? 0) > 0), `each was struck by another: ${JSON.stringify(last.on)}`);
    assert.ok(last.erebus < set.lives.erebus, 'Erebus lost life');
    await done(lab, '5');
    console.log('ok   5 all four up at once: each strikes and is struck');
  }
  assert.deepEqual(errors, []);
  console.log('measures', JSON.stringify(measures));
  console.log('all pass');
} catch (e) {
  console.log('FAIL', e.message);
  if (errors.length) console.log('errors', errors);
  console.log('measures', JSON.stringify(measures));
  process.exit(1);
}
