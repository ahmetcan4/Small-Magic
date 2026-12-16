// The friend sees the host's Fire, Wind, Frost, Growth and Cleave as they are (src/far/fire.js, wind.js, pour.js,
// cleave.js): two players in one sandbox, against Patch's own rooms. The host casts each; on the friend's page each is
// the real spell, from the host's staff, where the host cast it, and when.
// npm run build, then `pch dev oddava/small-magic dist --port 5701 --no-push`, then
//   node tools/far-check-basic.mjs [http://localhost:5701/] [outdir]
import { pair } from './far-harness.mjs';

const base = process.argv[2] ?? 'http://localhost:5701/', out = process.argv[3] ?? 'shots/work/far-basic';
const t = await pair({ base, out });
const { a, b, ok, other, until, shot } = t;
// (a spell in hand: the hand says which once the next frame has been drawn)
const take = async (p, key) => { await t.take(p, key); return until(p, (k) => window.lab.spells.cast.key === k, key, 4000); };
// (where the host looks: a pour lands only within its reach, and it goes where the eye does)
const pitch = (p, by) => p.evaluate((v) => { window.lab.walker.pitch = v; }, by);
// (how far apart two places are: [x, y, z] both, or else over the ground, [x, z] or [x, y, z])
const near = (p, q) => (!p || !q ? Infinity : p.length === 3 && q.length === 3 ? Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) : Math.hypot(p[0] - q[0], p.at(-1) - q.at(-1)));
const down = async (p, y = 330) => { await p.mouse.move(640, y); await p.mouse.down(); };
try {
  // ---- Fire: gathered at the host's staff, thrown from it, burst where the host's did ----
  ok(await take(a, 'fire'), 'the host takes Fire');
  await down(a, 300);
  ok(await until(b, () => window.lab.sbFar.other('fire').state.held), 'the friend sees it gather at the host\'s staff while it is held');
  await a.waitForTimeout(900); await shot('fire-held');
  await a.mouse.up();
  ok(await until(b, () => window.lab.sbFar.other('fire').state.flying > 0), 'and thrown: the bolt is in the air on the friend\'s page');
  await shot('fire-flying');
  ok(await until(b, () => window.lab.sbFar.other('fire').state.burst > 0 && window.lab.sbFar.other('fire').state.said), 'and it bursts there');
  await shot('fire-burst');
  const F = await other('fire');
  ok(near(F.at, F.said) < 2.5, 'where the host\'s burst', JSON.stringify({ friend: F.at, host: F.said }));
  await a.waitForTimeout(1200);

  // ---- Wind: gathered, and the gust from where the host's began, the way it went ----
  ok(await take(a, 'wind'), 'the host takes Wind');
  await down(a);
  ok(await until(b, () => window.lab.sbFar.other('wind').state.held), 'the friend sees it gather at the host\'s staff');
  await a.waitForTimeout(700); await a.mouse.up();
  const hostGust = await a.evaluate(() => { const g = window.lab.spells.gusts.at(-1); return g ? [g.x - g.dx * g.speed * g.t, g.z - g.dz * g.speed * g.t] : null; });
  ok(await until(b, () => window.lab.sbFar.other('wind').state.blowing > 0), 'and the gust blows over the friend\'s meadow');
  await b.waitForTimeout(350); await shot('wind');
  const W = await other('wind');
  ok(near(W.from, hostGust) < 0.5, 'from where the host\'s began', JSON.stringify({ friend: W.from, host: hostGust }));
  await a.waitForTimeout(1500);

  // ---- Frost and Growth: the stream, its beam, and where it lands, for as long as the host pours ----
  for (const [key, y] of [['frost', 0.45], ['growth', 0.3]]) {
    ok(await take(a, key), `the host takes ${key}`);
    await pitch(a, y); await a.waitForTimeout(200);
    await down(a);
    ok(await until(b, (k) => window.lab.sbFar.other('pour').state.kind === k, key), `the friend sees the host pour ${key}`);
    await a.waitForTimeout(1400);
    const [P, host] = await Promise.all([other('pour'), a.evaluate(() => { const c = window.lab.spells.cast; return { lands: Boolean(c.target), to: [c.to.x, c.to.y, c.to.z] }; })]);
    await shot(key);
    ok(P.beam, `its stream drawn from the host's staff on the friend's page`, JSON.stringify(P));
    ok(P.lands && host.lands && near(P.to, host.to) < 1.2, 'to where the host\'s goes', JSON.stringify({ friend: P.to, host: host.to.map((n) => Math.round(n * 100) / 100), lands: [P.lands, host.lands] }));
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('pour').state.kind === null), 'and it stops when the host lets go');
    await a.waitForTimeout(800);
  }
  await pitch(a, 0.04);

  // ---- Cleave: drawn in the air before the host's eye as it is drawn, and the cut, there ----
  ok(await take(a, 'cleave'), 'the host takes Cleave');
  await t.click(a); await a.waitForTimeout(400);
  await a.evaluate(() => window.lab.cleave.steer(-0.25, 0.02));
  await down(a);
  for (let i = 0; i < 14; i++) { await a.evaluate(() => window.lab.cleave.steer(0.035, -0.006)); await a.waitForTimeout(40); }
  ok(await until(b, () => window.lab.sbFar.other('cleave').state.phase === 'draw'), 'the friend sees the host draw its seam');
  await shot('cleave-draw');
  const hostEye = await a.evaluate(() => { const e = window.lab.cleave.stroke.eye; return [e.x, e.y, e.z]; });
  await a.mouse.up();
  ok(await until(b, () => window.lab.sbFar.other('cleave').state.cuts > 0), 'and let go, the cut is made on the friend\'s page');
  await b.waitForTimeout(120); await shot('cleave-cut');
  const C = await other('cleave');
  ok(near(C.eye, hostEye) < 0.05, 'from the host\'s eye', JSON.stringify({ friend: C.eye, host: hostEye.map((n) => Math.round(n * 1e4) / 1e4) }));
  await b.waitForTimeout(500); await shot('cleave-after');
  ok(await until(b, () => !window.lab.sbFar.other('cleave').state.going, null, 12000), 'and it all goes by, and stops being drawn');
} catch (e) { await t.fail(e); }
await t.done();
