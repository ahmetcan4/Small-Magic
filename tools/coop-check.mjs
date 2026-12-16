// Two in one sandbox: that Time Stop is the caster's own and only seen by the friend, that the friend sees how the
// caster holds themselves and what goes with their hand, and that the meadow is put back for both.
// npm run build, then `pch dev oddava/small-magic dist --port 5721 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/coop-check.mjs http://localhost:5721/ [outdir]
import { pair } from './far-harness.mjs';

const t = await pair({ base: process.argv[2] ?? 'http://localhost:5721/', out: process.argv[3] ?? 'shots/work/coop-check' });
const { a, b, ok, until } = t;
const js = (o) => JSON.stringify(o);
// (how much of the meadow is other than it first was: ground burnt, and pieces of the buildings broken off)
const hurt = (p) => p.evaluate(() => { const L = window.lab, d = L.world.state.data; let n = 0; const z = window.__first ?? (window.__first = d.slice()); for (let i = 0; i < d.length; i++) if (Math.abs(d[i] - z[i]) > 2) n++; return { all: n + (L.ruin?.memory?.breaks.length ?? 0), ground: n, breaks: L.ruin?.memory?.breaks.length ?? 0 }; });
const eye = (p) => p.evaluate(() => { const c = window.lab.camera, w = window.lab.walker, v = c.position; return { x: v.x - w.feet.x, y: v.y - w.feet.y, z: v.z - w.feet.z, fov: c.fov }; });
const apart = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
const mine = (p) => p.evaluate(() => { const L = window.lab, g = L.me.got, f = L.sandboxFriend.avatar.got; return { me: g.world, them: f.world, sign: f.sign, stand: L.stand.phase, farStand: L.farStand.phase, cine: L.cine.view.k, stopped: L.time.stopped, far: L.time.farOn, word: document.body.innerText.includes('Time Stop') }; });
// (an Explosion brought down on the cottage, by whoever plays on page `p`)
const ruinIt = async (p) => {
  await t.take(p, 'explosion');
  await p.evaluate(() => { const L = window.lab, w = L.walker, h = window.__house; w.yaw = Math.atan2(h.x - w.feet.x, h.z - w.feet.z); w.pitch = -0.12; });
  await p.waitForTimeout(500); await t.hold(p, 5200); await p.waitForTimeout(5000); await t.shot('ruin');
};
try {
  for (const p of [a, b]) await p.evaluate(() => { const R = window.lab.ruin.memory, w = window.lab.walker.feet; let best = null, d0 = 1e9; for (let k = 0; k < R.count; k++) { const x = R.pos[k * 3], z = R.pos[k * 3 + 2], e = Math.hypot(x - w.x, z - w.z); if (e > 9 && e < d0) { d0 = e; best = { x, z }; } } window.__house = best; });
  await b.evaluate((h) => { window.__house = h; }, await a.evaluate(() => window.__house));
  await hurt(a); await hurt(b);
  await b.evaluate(() => { const L = window.lab, f = L.sandboxFriend.friendPos, w = L.walker; const y = w.yaw, x = f.x - Math.cos(y) * 7 + Math.sin(y) * 3, z = f.z + Math.sin(y) * 7 + Math.cos(y) * 3; w.place(x, z, Math.atan2(f.x - x, f.z - z) + 0.12); });
  await b.waitForTimeout(900);

  // ---- time, stopped by the host ----
  await t.take(a, 'time');
  const e0 = await eye(b);
  await t.click(a);
  ok(await until(b, () => window.lab.time.farOn && window.lab.farStand.phase === 'rise'), 'the friend sees the host call time: the gold is on the host');
  await b.waitForTimeout(600);
  const s1 = await mine(b), e1 = await eye(b);
  await t.shot('time-call');
  ok(s1.them > 0.6 && s1.me === 0, 'the stance is the host\'s, and not the friend\'s own', js(s1));
  ok(s1.stand === 'gone' && s1.cine === 0 && !s1.word, 'nor the gold, the turned view, or its name written');
  ok(apart(e0, e1) < 0.15 && Math.abs(e0.fov - e1.fov) < 0.6, 'and the friend\'s view stays where it was', js({ moved: apart(e0, e1), fov: [e0.fov, e1.fov] }));
  const h1 = await mine(a);
  ok(h1.farStand === 'gone' && h1.me > 0.6, 'the host has all of it, as before', js(h1));
  ok(await until(b, () => window.lab.time.stopped), 'and time stands still for the friend');
  await b.waitForTimeout(300); await t.shot('time-ring');
  const e2 = await eye(b);
  ok(Math.abs(e0.fov - e2.fov) < 0.6, 'as the ring goes out the friend\'s view is not drawn in', js([e0.fov, e2.fov]));
  // (longer than the twenty seconds it was once let go after by itself)
  await b.waitForTimeout(22000);
  ok(await b.evaluate(() => window.lab.time.stopped && !window.lab.time.going), 'it stands for as long as the host holds it');
  await a.evaluate(() => window.lab.time.resume());
  ok(await until(b, () => !window.lab.time.stopped && !window.lab.time.farOn), 'and goes on as the host lets it');

  // ---- what is burst, wound back ----
  await ruinIt(a);
  const w0 = [await hurt(a), await hurt(b)];
  ok(w0[0].all > 60 && w0[1].all > 60, 'the host\'s Explosion ruins the same place on both pages', js(w0));
  await t.take(a, 'time'); await t.click(a); await until(b, () => window.lab.time.stopped); await a.waitForTimeout(1800);
  await a.mouse.down();
  ok(await until(b, () => window.lab.time.back > 0, null, 5000), 'time wound back by the host is wound back for the friend');
  await t.shot('time-back');
  await until(a, () => window.lab.time.left === 0, null, 12000); await a.mouse.up(); await a.waitForTimeout(800);
  const g = [await a.evaluate(() => window.lab.time.gone), await b.evaluate(() => window.lab.time.gone)], w1 = [await hurt(a), await hurt(b)];
  ok(w1[0].all < w0[0].all * 0.2 && w1[1].all < w0[1].all * 0.2, 'and it is whole again on both', js({ host: w1[0], friend: w1[1], gone: g }));
  await a.evaluate(() => window.lab.time.resume()); await until(b, () => !window.lab.time.stopped);

  // ---- how they hold themselves ----
  await a.evaluate(() => window.lab.walker.pitch = -0.1);
  await t.take(a, 'vermilion');
  const n0 = await b.evaluate(() => { window.__kicks = 0; const f = window.lab.sandboxFriend.avatar, d = f.drive; let last = 0; f.drive = (o) => { if (o.kick > last + 0.25) window.__kicks++; last = o.kick; return d(o); }; return 0; });
  for (let i = 0; i < 5; i++) { await t.click(a); await a.waitForTimeout(330); }
  await b.waitForTimeout(700);
  const thrown = await b.evaluate(() => window.__kicks) - n0;
  ok(thrown >= 4, 'each shot the host throws is thrown by their figure', `${thrown} of 5`);
  await t.take(a, 'frost'); await a.evaluate(() => window.lab.walker.pitch = 0.5);
  await a.mouse.down(); await a.waitForTimeout(900);
  ok(await b.evaluate(() => window.lab.sandboxFriend.avatar.got.aim > 0.8), 'poured into the air, they pour (and do not gather)');
  await a.mouse.up(); await a.evaluate(() => window.lab.walker.pitch = -0.1);
  await t.take(a, 'singularity'); await a.mouse.down(); await a.waitForTimeout(1200);
  const c1 = await t.other('cast'), hp = await a.evaluate(() => { const s = window.lab.spells.seal; return { x: s.x, z: s.z, power: s.power }; });
  ok(c1.lead === 'singularity', 'the thread from their staff to what they hold open', js(c1));
  ok(c1.seal > 0.2 && Math.hypot(c1.x - hp.x, c1.z - hp.z) < 1.5, 'and the circle on the ground, where theirs is', js({ friend: c1, host: hp }));
  await t.shot('lead'); await a.mouse.up();
  ok(await until(b, () => { const s = window.lab.sbFar.other('cast').state; return !s.lead && s.seal < 0.02; }, null, 12000), 'both gone as it is let go');
  await a.waitForTimeout(3500); await t.take(a, 'mahoraga'); await a.mouse.down(); await a.waitForTimeout(900);
  ok((await mine(b)).sign > 0.5, 'the summoning\'s sign is made by their figure');
  await t.shot('sign'); await a.mouse.up();
  await a.waitForTimeout(400); await a.keyboard.down('KeyD'); await a.keyboard.press('ShiftLeft');
  ok(await until(b, () => window.lab.sandboxFriend.avatar.got.dash > 0.4, null, 3000), 'and a dash is seen to take them');
  await a.keyboard.up('KeyD');

  // ---- the meadow put back ----
  for (const [who, p, q] of [['the host', a, b], ['the friend', b, a]]) {
    await ruinIt(p);
    const h0 = [await hurt(a), await hurt(b)];
    ok(h0[0].all > 60 && h0[1].all > 60, `ruined on both pages by ${who}`, js(h0));
    // (one more on its way as it is put back)
    await t.take(q, 'fire'); await t.click(q); await p.keyboard.press('KeyR');
    ok(await until(q, () => /reset the meadow/.test(document.querySelector('#sb-hud .sb-banner.on')?.textContent ?? '')), `R, pressed by ${who}: the other is told`);
    if (p === a) await t.shot('reset');
    await p.waitForTimeout(1500);
    const h1 = [await hurt(a), await hurt(b)];
    ok(h1[0].all < 10 && h1[1].all < 10, 'and the meadow is whole on both', js(h1));
  }
  // (and their spells are heard again after)
  await t.take(a, 'fire'); await t.click(a);
  const n = await b.evaluate(() => window.lab.sbFar.other('fire').state.thrown); await t.click(a); await a.waitForTimeout(900);
  ok(await b.evaluate(() => window.lab.sbFar.other('fire').state.thrown) > 0 && n >= 0, 'what is cast afterwards is seen as before');
  await t.done();
} catch (e) { await t.fail(e); }
