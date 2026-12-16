// Earth, cast for real in the built page (dist/), headless: what one volley of it does to Orvane and to the General in
// their Boss Mode (his life, the hits that reach him, Orvane's posture), what a frame of it costs at q=low while its
// stone is in flight, how deep a bed it leaves in the sandbox, and stills of it rising, struck home and of the bed it
// leaves (shots/work/earth-*.png). The look is swept over the ground between whoever plays and him as a player writes.
//   CHROME=... node tools/with-chrome-lock.mjs node tools/earth-check.mjs [--only orvane,mahoraga,sandbox] [--tries 3]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { openLab } from './king-harness.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const only = flag('only', 'orvane,mahoraga,sandbox').split(','), tries = Number(flag('tries', 3));
const out = resolve(process.cwd(), 'shots/work'); mkdirSync(out, { recursive: true });
let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };

// (put on the page: the look's pitch for each distance along the ground, found by halves; and a volley written by sweeping it)
const SWEEP = () => {
  const L = window.lab, T = L.THREE, d = new T.Vector3();
  const pitchFor = (far) => {
    let lo = -0.2, hi = 1.2;
    for (let i = 0; i < 12; i++) {
      L.follow.pitch = (lo + hi) / 2; L.step(1 / 60, 1);
      const c = L.camera.position; L.camera.getWorldDirection(d);
      const h = L.world.aim(c, d, 90), at = h.none ? 999 : Math.hypot(h.point.x - c.x, h.point.z - c.z);
      if (at > far) lo = L.follow.pitch; else hi = L.follow.pitch;
    }
    return L.follow.pitch;
  };
  /** Earth held for `hold` s, the look going out from `near` to `far` m and swinging across as it goes; let go. */
  window.volley = (yaw, near = 4, far = 14, hold = 1.8) => {
    L.spells.select(L.keyIndex('earth')); L.step(1 / 60, 10);
    L.follow.yaw = yaw;
    const table = []; for (let k = 0; k <= 4; k++) table.push(pitchFor(near + (far - near) * k / 4));
    L.spells.press();
    const n = Math.round(hold * 60);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), f = u * 4, k = Math.min(3, Math.floor(f));
      L.follow.yaw = yaw + 0.55 * Math.sin(u * Math.PI * 4);
      L.follow.pitch = table[k] + (table[k + 1] - table[k]) * (f - k);
      L.step(1 / 60);
    }
    const written = Math.round((L.earth.charge ?? 0) * 8);
    L.spells.release(); L.step(1 / 60);
    L.follow.yaw = yaw;
    return written;
  };
  /** What a frame costs, drawn and waited for (ms): the mean over n. */
  window.frameCost = (n = 30) => {
    const gl = L.renderer.getContext(), px = new Uint8Array(4), t0 = performance.now();
    for (let i = 0; i < n; i++) { L.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return (performance.now() - t0) / n;
  };
};

async function boss(id) {
  const { page, errors, close } = await openLab({ query: `boss=${id}&q=low`, width: 960, height: 540 });
  const shot = (name) => page.screenshot({ path: resolve(out, `earth-${id}-${name}.png`) });
  try {
    await page.evaluate(SWEEP);
    const rows = [];
    for (let t = 0; t < tries; t++) {
      const written = await page.evaluate(async ({ id, t }) => {
        const L = window.lab, F = L.bossFight;
        L.summoner.takes = () => {};
        if (t === 0) { F.enter(id, 'normal', { ceremony: false }); for (let i = 0; i < 900 && F.phase !== 'fight'; i++) L.step(1 / 60); }
        const orv = id === 'orvane', K = orv ? L.kings.first : L.mahoraga.wild, E = K.entity;
        const S = window.__S = { hits: [], orv, K, E, most: 0 };
        S.t0 = E.takes.bind(E); E.takes = (h) => { if (h.spell === 'earth' || h.phenomenon === 'stone') S.hits.push(Math.round(h.amount)); S.t0(h); };
        // (he is set 15 m before them, and looked at; his own way of fighting goes on)
        const f = L.walker.feet, a = L.walker.yaw;
        E.pos.set(f.x + Math.sin(a) * 15, E.pos.y, f.z + Math.cos(a) * 15);
        if (orv) K.test.set({ posture: 0 });
        L.step(1 / 60, 30);
        S.life0 = K.life; S.breaks0 = F.tally.breaks ?? 0; S.p0 = S.most = orv ? K.posture : 0;
        window.track = (n) => { for (let i = 0; i < n; i++) { L.step(1 / 60); if (S.orv) S.most = Math.max(S.most, S.K.posture); } };
        return window.volley(Math.atan2(E.pos.x - f.x, E.pos.z - f.z));
      }, { id, t });
      // (the first volley at Orvane is pictured: its courses rising, struck home, and the bed they leave, from above)
      const pictured = t === 0 && id === 'orvane';
      await page.evaluate(() => window.track(20));
      if (pictured) await shot('rise');
      const cost = await page.evaluate(() => window.frameCost(30));
      if (pictured) await shot('struck');
      await page.evaluate(() => window.track(6 * 60 - 50));
      const r = await page.evaluate(() => {
        const L = window.lab, F = L.bossFight, S = window.__S;
        S.E.takes = S.t0;
        return { hits: S.hits.length, each: S.hits, life: +(S.life0 - S.K.life).toFixed(4), posture: S.orv ? +(S.most - S.p0).toFixed(3) : null, breaks: (F.tally.breaks ?? 0) - S.breaks0, casts: F.tally.casts.earth ?? 0 };
      });
      if (pictured) {
        // (the bed, once the courses have gone to dust: from above and behind whoever plays)
        await page.evaluate(() => window.lab.step(1 / 60, 4 * 60));
        await page.evaluate(() => { const L = window.lab, f = L.walker.feet, a = L.walker.yaw; L.view([f.x - Math.sin(a) * 6, f.y + 15, f.z - Math.cos(a) * 6], [f.x + Math.sin(a) * 9, f.y, f.z + Math.cos(a) * 9]); L.step(1 / 60, 2); });
        await shot('bed');
        await page.evaluate(() => { window.lab.view(); window.lab.step(1 / 60); });
      }
      rows.push({ written, ...r, cost: +cost.toFixed(1) });
      console.log(`${id} volley ${t + 1}: ${JSON.stringify(rows.at(-1))}`);
      await page.evaluate(() => { const L = window.lab; L.step(1 / 60, 12 * 60); });
    }
    const mean = (k) => rows.reduce((s, r) => s + r[k], 0) / rows.length;
    console.log(`${id} mean: written ${mean('written').toFixed(1)}  hits ${mean('hits').toFixed(1)}  life ${mean('life').toFixed(4)}${id === 'orvane' ? `  posture ${mean('posture').toFixed(3)}` : ''}  frame ${mean('cost').toFixed(1)} ms`);
    ok(rows.every((r) => r.written >= 3), `${id}: each volley writes three circles or more`, rows.map((r) => r.written).join(' '));
    ok(rows.every((r) => r.hits > 0), `${id}: Earth reaches him every volley`, rows.map((r) => `${r.hits}/${r.written}`).join(' '));
    ok(errors.length === 0, `${id}: no page errors`, errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}

async function sandbox() {
  const { page, errors, close } = await openLab({ query: 'sandbox&q=low', width: 960, height: 540 });
  try {
    await page.evaluate(SWEEP);
    const r = await page.evaluate(() => {
      const L = window.lab, s = L.world.start;
      L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw));
      L.step(1 / 60, 20);
      const idle = window.frameCost(30);
      // (where each seal was written, and the ground there before)
      const seals = window.__seals = [];
      L.earth.wrote = (p) => seals.push({ x: p.x, z: p.z, y: L.world.ground(p.x, p.z) });
      const written = window.volley(L.walker.yaw, 6, 18, 1.8);
      return { idle: +idle.toFixed(1), written };
    });
    const shot = (name) => page.screenshot({ path: resolve(out, `earth-${name}.png`) });
    await page.evaluate(() => window.lab.step(1 / 60, 24)); await shot('rise');
    const flying = await page.evaluate(() => window.frameCost(30));
    await page.evaluate(() => window.lab.step(1 / 60, 40)); await shot('struck');
    await page.evaluate(() => window.lab.step(1 / 60, 6 * 60)); await shot('dust');
    await page.evaluate(() => window.lab.step(1 / 60, 4 * 60));
    const after = await page.evaluate(() => {
      const L = window.lab, f = L.walker.feet, a = L.walker.yaw;
      const deep = window.__seals.map((c) => +(c.y - L.world.ground(c.x, c.z)).toFixed(2));
      L.view([f.x - Math.sin(a) * 5, f.y + 16, f.z - Math.cos(a) * 5], [f.x + Math.sin(a) * 12, f.y, f.z + Math.cos(a) * 12]); L.step(1 / 60, 2);
      return { state: L.earth.state ?? null, deep };
    });
    await shot('bed');
    await page.evaluate(() => { window.lab.view(); window.lab.step(1 / 60); });
    console.log(`sandbox: ${JSON.stringify({ ...r, flying: +flying.toFixed(1), after })}`);
    ok(r.written >= 6, 'sandbox: a volley writes six circles or more', r.written);
    ok(after.deep.length > 0 && Math.max(...after.deep) > 0.5, 'sandbox: the courses leave a bed in the ground', after.deep.join(' '));
    ok(!after.state || (after.state.tines.length === 0 && after.state.dying === 0), 'sandbox: the courses are gone to dust ten seconds on', JSON.stringify(after.state));
    ok(errors.length === 0, 'sandbox: no page errors', errors.slice(0, 3).join(' | '));
  } finally { await close(); }
}

for (const id of ['orvane', 'mahoraga']) if (only.includes(id)) await boss(id);
if (only.includes('sandbox')) await sandbox();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
