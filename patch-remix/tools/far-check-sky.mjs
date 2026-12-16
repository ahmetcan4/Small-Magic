// The friend sees the host's Gaze, Ward, shield, Zenith, Gather and Blue as they are (src/far/gaze.js, ward.js, shield.js, zenith.js, gather.js, lodestar.js):
// two players in one sandbox, against Patch's own rooms. The host casts each; on the friend's page each is the real
// spell, where the host's is, going as the host's goes.
// npm run build, then `pch dev oddava/small-magic dist --port 5721 --no-push`, then
//   node tools/far-check-sky.mjs [http://localhost:5721/] [outdir] [gaze,ward,shield,zenith,gather,lodestar]
import { pair } from './far-harness.mjs';

const base = process.argv[2] ?? 'http://localhost:5721/', out = process.argv[3] ?? 'shots/work/far-sky';
const only = process.argv[4]?.split(',') ?? null, want = (k) => !only || only.includes(k);
const t = await pair({ base, out });
const { a, b, ok, other, until, shot } = t;
const take = async (p, key) => { await t.take(p, key); return until(p, (k) => window.lab.spells.cast.key === k, key, 4000); };
const look = (p, pitch, turn = 0) => p.evaluate(([v, d]) => { window.lab.walker.pitch = v; window.lab.walker.yaw += d; }, [pitch, turn]);
const near = (p, q) => (!p || !q ? Infinity : Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
const r2 = (v) => v && v.map((n) => Math.round(n * 100) / 100);
const down = async (p, y = 330) => { await p.mouse.move(640, y); await p.mouse.down(); };
const host = (fn, arg) => a.evaluate(fn, arg);
/** The friend turned to look at a place (or, with none, at the host as the friend's page has them); what they looked at before. */
const friendLooks = (at = null) => b.evaluate((q) => {
  const L = window.lab, w = L.walker, f = L.sandboxFriend.friendPos, p = q ?? [f.x, f.y + 1.2, f.z], was = [w.yaw, w.pitch];
  const dx = p[0] - w.feet.x, dz = p[2] - w.feet.z, dy = p[1] - (w.feet.y + 1.66);
  w.yaw = Math.atan2(dx, dz); w.pitch = Math.max(-1.3, Math.min(1.3, -Math.atan2(dy, Math.hypot(dx, dz))));
  return was;
}, at);
const lookBack = (was) => b.evaluate((v) => { window.lab.walker.yaw = v[0]; window.lab.walker.pitch = v[1]; }, was);
try {
  if (want('gaze')) {
    // ---- Gaze: the eyes over the place the host called them to, the weight on it, and shut; a tap, one blow ----
    ok(await take(a, 'gaze'), 'the host takes the Gaze');
    await look(a, 0.15);
    await down(a);
    ok(await until(b, () => window.lab.sbFar.other('gaze').state.phase === 'open'), 'the friend sees the eyes open');
    await a.waitForTimeout(1700);
    const [Gz, hostG] = await Promise.all([other('gaze'), host(() => { const g = window.lab.gaze; return { centre: [g.centre.x, g.centre.y, g.centre.z], ground: [g.ground.x, g.ground.y, g.ground.z], beats: g.beats, strength: g.strength }; })]);
    await shot('gaze-open');
    ok(near(Gz.centre, hostG.centre) < 0.05 && near(Gz.ground, hostG.ground) < 0.05, 'over the place the host called them to', JSON.stringify({ friend: Gz.centre, host: r2(hostG.centre) }));
    ok(Gz.beats >= 1 && Math.abs(Gz.beats - hostG.beats) <= 1 && Gz.strength > 0.15, 'the weight coming on, beat for beat with the host\'s', JSON.stringify({ friend: [Gz.beats, Gz.strength], host: [hostG.beats, Math.round(hostG.strength * 100) / 100] }));
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('gaze').state.shut >= 1), 'let go, they shut on the friend\'s page');
    await b.waitForTimeout(120); await shot('gaze-shut');
    ok(await until(b, () => window.lab.sbFar.other('gaze').state.phase === 'idle', null, 4000), 'and are gone');
    await a.waitForTimeout(1900);
    // (a tap: one blow, and they shut)
    await t.click(a);
    ok(await until(b, () => { const s = window.lab.sbFar.other('gaze').state; return s.begun >= 2 && s.taps >= 1; }), 'a tap is a tap on the friend\'s page', JSON.stringify(await other('gaze')));
    ok(await until(b, () => window.lab.sbFar.other('gaze').state.stomped, null, 3000), 'and its one blow falls', JSON.stringify({ friend: (await other('gaze')).stomped, host: await host(() => window.lab.gaze.stomped) }));
    await b.waitForTimeout(80); await shot('gaze-tap');
    await until(b, () => window.lab.sbFar.other('gaze').state.phase === 'idle', null, 4000);
  }

  if (want('ward')) {
    // ---- Ward: its cells laid as the host lays them, set where the host's is set ----
    await a.waitForTimeout(1200);
    ok(await take(a, 'ward'), 'the host takes the Ward');
    await look(a, 0.05);
    await down(a);
    for (let i = 0; i < 26; i++) { await a.evaluate((k) => { const W = window.lab.walker; W.yaw -= k < 13 ? 0.07 : -0.07; W.pitch -= 0.06 * Math.sin(k * 0.45); }, i); await a.waitForTimeout(40); }
    ok(await until(b, () => window.lab.sbFar.other('ward').state.laid >= 8), 'the friend sees the host\'s cells laid in the air', JSON.stringify(await other('ward')));
    await shot('ward-draw');
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('ward').state.sets >= 1, null, 3000), 'let go, it is set on the friend\'s page');
    // (looked through from the host's eye, a fan of ways: wherever the host's stops one, the friend's does, and nowhere else)
    const fan = await host(() => {
      const L = window.lab, T = L.THREE, e = L.walker.feet.clone(); e.y += 1.66;
      const q = L.camera.quaternion, ways = [], hit = [];
      for (let i = -12; i <= 12; i++) for (let j = -6; j <= 6; j++) {
        const d = new T.Vector3(Math.sin(i * 0.035) * Math.cos(j * 0.04), Math.sin(j * 0.04), -Math.cos(i * 0.035) * Math.cos(j * 0.04)).applyQuaternion(q);
        const to = e.clone().addScaledVector(d, 9);
        ways.push([[e.x, e.y, e.z], [to.x, to.y, to.z]]); hit.push(L.ward.between(to, e, 0) >= 0); // (asked from out there in: the host's own stops only what comes at them)
      }
      return { ways, hit, standing: L.ward.standing };
    });
    const theirs = await b.evaluate((w) => w.map(([p, q]) => window.lab.sbFar.other('ward').probe(p, q) >= 0), fan.ways);
    const W = await other('ward');
    await shot('ward-set');
    const both = fan.hit.filter((h, i) => h && theirs[i]).length, hostOnly = fan.hit.filter((h, i) => h && !theirs[i]).length, friendOnly = theirs.filter((h, i) => h && !fan.hit[i]).length;
    ok(W.standing === fan.standing && W.laid === fan.standing, 'as many cells as the host\'s', JSON.stringify({ friend: [W.laid, W.standing], host: fan.standing }));
    ok(both >= 20 && hostOnly + friendOnly <= Math.max(2, both * 0.05), 'and each where the host\'s is (a fan of ways from the host\'s eye: stopped by both, or by neither)', JSON.stringify({ both, hostOnly, friendOnly, of: fan.hit.length }));
  }

  if (want('shield')) {
    // ---- The shield (src/far/shield.js): round the host on the friend's page, struck, and broken, as the host's is ----
    ok(await take(a, 'fire'), 'the host has Fire in hand');
    await a.mouse.move(640, 330); await a.mouse.down({ button: 'right' });
    ok(await until(b, () => window.lab.sbFar.other('shield').state.up && window.lab.sbFar.other('shield').state.shown, null, 3000), 'the host\'s shield goes up on the friend\'s page');
    await a.waitForTimeout(300); await shot('shield-up');
    // (the friend's blow, in 1v1, as the friend's page sends it: judged on the host's)
    await host(() => { window.lab.sbFriend.setPvp(true); window.was = 100; });
    ok(await until(b, () => window.lab.sbFriend.pvp, null, 4000), '1v1 is on for both'); await a.mouse.up({ button: 'right' }); await a.waitForTimeout(4200); await a.mouse.down({ button: 'right' }); await a.waitForTimeout(450);
    const n0 = (await other('shield')).struck;
    const send = (n) => b.evaluate((amount) => { const L = window.lab, e = L.entities.list.find((x) => x.faction === 'rival'); e.takes({ kind: 'blow', amount, at: L.walker.feet.clone(), dir: e.pos.clone().sub(L.walker.feet).setY(0).normalize(), push: 4, lift: 0, from: L.summoner }); }, n);
    const tell = () => host(() => { const L = window.lab; return { lost: +(window.was - L.summoner.life).toFixed(1), left: +L.shield.k.toFixed(2), up: L.shield.up }; });
    await send(45); // (a blow is scaled down for 1v1: sandbox-friend.js)
    const seen = await until(b, () => window.lab.sbFar.other('shield').state.struck > 0, null, 3000), one = await tell();
    ok(seen && one.lost === 0 && one.up && one.left < 0.5, 'the friend\'s blow costs the host nothing, and is seen to strike the shield', JSON.stringify(one));
    ok(await until(b, () => /Blocked/.test(document.body.innerText), null, 2000), 'and the friend is told it was blocked');
    await a.waitForTimeout(200);
    await send(60);
    const broke = await until(b, () => { const s = window.lab.sbFar.other('shield').state; return s.breaks >= 1 && !s.up; }, null, 3000), two = await tell();
    ok(broke && two.lost > 0 && two.lost < 33 && !two.up, 'the next breaks it there as here, and the rest goes through', JSON.stringify(two));
    await a.mouse.up({ button: 'right' }); await a.waitForTimeout(4500);
    await a.mouse.down({ button: 'right' }); await until(b, () => window.lab.sbFar.other('shield').state.up, null, 3000); await a.waitForTimeout(300); await send(30); await shot('shield-struck'); await a.mouse.up({ button: 'right' });
    ok(await until(b, () => { const s = window.lab.sbFar.other('shield').state; return s.ups >= 3 && !s.up && !s.shown; }, null, 3000), 'let go, it is gone there too', JSON.stringify(await other('shield')));
  }

  if (want('zenith')) {
    // ---- Zenith: the sun over the host's staff, carried up with them, thrown where the host threw it, and its landing ----
    await a.waitForTimeout(1500);
    ok(await take(a, 'zenith'), 'the host takes Zenith');
    await look(a, 0.1);
    await down(a);
    ok(await until(b, () => window.lab.sbFar.other('zenith').state.phase === 'form'), 'the friend sees the sun grow over the host\'s staff');
    const was = await friendLooks();
    await a.waitForTimeout(2000);
    const [Zf, hostZf] = await Promise.all([other('zenith'), host(() => ((v) => [v.x, v.y, v.z])(window.lab.zenith.centre))]);
    await shot('zenith-form');
    ok(near(Zf.centre, hostZf) < 0.6, 'over the host\'s staff', JSON.stringify({ friend: Zf.centre, host: r2(hostZf) }));
    ok(await until(b, () => window.lab.sbFar.other('zenith').state.phase === 'aloft', null, 5000), 'held on, it carries them up');
    await b.waitForTimeout(1300);
    await friendLooks();
    const [Za, hostZa, puppet] = await Promise.all([other('zenith'), host(() => ({ c: ((v) => [v.x, v.y, v.z])(window.lab.zenith.centre), feet: ((v) => [v.x, v.y, v.z])(window.lab.walker.feet) })), b.evaluate(() => { const f = window.lab.sandboxFriend.friendPos; return [f.x, f.y, f.z]; })]);
    await shot('zenith-aloft');
    ok(puppet[1] - hostZa.feet[1] > -1 && near(puppet, hostZa.feet) < 1.5, 'the host is seen up there on the friend\'s page', JSON.stringify({ friend: r2(puppet), host: r2(hostZa.feet) }));
    ok(near(Za.centre, hostZa.c) < 1.5 && Za.centre[1] - puppet[1] > 1.5, 'and the sun over them, where the host\'s is', JSON.stringify({ friend: Za.centre, host: r2(hostZa.c), R: Za.R }));
    await look(a, 0.45);
    await a.waitForTimeout(500);
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('zenith').state.thrown >= 1, null, 3000), 'let go, it is thrown on the friend\'s page');
    const [Zt, hostZt] = await Promise.all([other('zenith'), host(() => ((v) => [v.x, v.y, v.z])(window.lab.zenith.ground))]);
    ok(near(Zt.at, hostZt) < 0.05, 'at the place the host threw it at', JSON.stringify({ friend: Zt.at, host: r2(hostZt) }));
    await friendLooks(Zt.at);
    await b.waitForTimeout(250); await shot('zenith-flight');
    ok(await until(b, () => window.lab.sbFar.other('zenith').state.landed >= 1, null, 5000), 'and it lands there');
    await b.waitForTimeout(350); await shot('zenith-land');
    await b.waitForTimeout(1200); await shot('zenith-after');
    await lookBack(was);
  }

  if (want('gather')) {
    // ---- Gather: the bead before the sun, the meadow lifted to it; let go, it falls, and lands where the host's does ----
    await a.waitForTimeout(3500);
    ok(await take(a, 'gather'), 'the host takes Gather');
    await look(a, 0);
    await down(a);
    ok(await until(b, () => window.lab.sbFar.other('gather').state.phase === 'rise'), 'the friend sees the bead leave the host\'s staff');
    ok(await until(b, () => window.lab.sbFar.other('gather').state.phase === 'gather', null, 5000), 'and come before the sun');
    ok(await until(b, () => { const c = window.lab.sbFar.other('gather').state.counts; return c && c.slabs >= 6; }, null, 9000), 'the meadow goes up to it on the friend\'s page', JSON.stringify((await other('gather')).counts));
    await a.waitForTimeout(2500);
    const [Gl, hostGl] = await Promise.all([other('gather'), host(() => { const g = window.lab.gather; return { c: ((v) => [v.x, v.y, v.z])(g.centre), g: ((v) => [v.x, v.y, v.z])(g.ground), R: g.radius, n: g.counts }; })]);
    const was = await friendLooks(Gl.centre);
    await shot('gather-lift');
    ok(near(Gl.centre, hostGl.c) < 2 && near(Gl.ground, hostGl.g) < 2, 'where the host\'s stands before the sun', JSON.stringify({ friend: Gl.centre, host: r2(hostGl.c) }));
    ok(Gl.R > 1.5 && Math.abs(Gl.R - hostGl.R) < Math.max(1.2, hostGl.R * 0.35), 'grown about as the host\'s has', JSON.stringify({ friend: [Gl.R, Gl.counts], host: [Math.round(hostGl.R * 100) / 100, hostGl.n] }));
    // (what it lifts, seen from under it)
    await friendLooks([(Gl.centre[0] + Gl.ground[0]) / 2, Gl.ground[1] + 14, (Gl.centre[2] + Gl.ground[2]) / 2]);
    await b.waitForTimeout(60); await shot('gather-under');
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('gather').state.released >= 1, null, 3000), 'let go, it stills on the friend\'s page');
    ok(await until(b, () => window.lab.sbFar.other('gather').state.fell >= 1, null, 5000), 'and falls');
    await friendLooks(Gl.centre); await b.waitForTimeout(700);
    const Gf = await other('gather');
    await friendLooks([Gf.centre[0], (Gf.centre[1] + Gf.ground[1]) / 2, Gf.centre[2]]);
    await b.waitForTimeout(30); await shot('gather-fall');
    ok(await until(b, () => window.lab.sbFar.other('gather').state.landed >= 1, null, 8000), 'and lands');
    const [Gd, hostGd] = await Promise.all([other('gather'), host(() => ((v) => [v.x, v.y, v.z])(window.lab.gather.ground))]);
    ok(near(Gd.ground, hostGd) < 2, 'where the host\'s lands', JSON.stringify({ friend: Gd.ground, host: r2(hostGd) }));
    await friendLooks([Gd.ground[0], Gd.ground[1] + 6, Gd.ground[2]]);
    await b.waitForTimeout(400); await shot('gather-land');
    await b.waitForTimeout(1800); await shot('gather-after');
    await lookBack(was);
  }
  if (want('lodestar')) {
    // ---- Blue: the star led about where the host leads theirs, the ground going up to it; let go, crushed, and burst ----
    await a.waitForTimeout(3500);
    ok(await take(a, 'lodestar'), 'the host takes Blue');
    await look(a, -0.12);
    await down(a, 360);
    ok(await until(b, () => ['wind', 'out'].includes(window.lab.sbFar.other('lodestar').state.phase)), 'the friend sees the air wind round the host\'s staff');
    ok(await until(b, () => window.lab.sbFar.other('lodestar').state.phase === 'out', null, 4000), 'and the star leave it');
    ok(await until(b, () => { const c = window.lab.sbFar.other('lodestar').state.counts; return c && c.slabs >= 20; }, null, 6000), 'the ground goes up to it on the friend\'s page', JSON.stringify((await other('lodestar')).counts));
    // (led: the host sweeps their aim across, and the friend's goes with it)
    // (then held still while it settles: led fast, the friend's is the relay's delay behind, ~0.4 s, which at its speed is metres)
    await a.mouse.move(800, 360, { steps: 20 }); await a.waitForTimeout(900); await a.mouse.move(480, 380, { steps: 30 }); await a.waitForTimeout(3000);
    const [Bl, hostBl] = await Promise.all([other('lodestar'), host(() => { const L = window.lab.lodestar; return { c: ((v) => [v.x, v.y, v.z])(L.centre), R: L.radius, n: L.counts }; })]);
    const was = await friendLooks(Bl.centre);
    await shot('blue-led');
    ok(near(Bl.centre, hostBl.c) < Math.max(3, 0.6 * hostBl.R), 'where the host\'s is, well inside its ball', JSON.stringify({ friend: Bl.centre, host: r2(hostBl.c) }));
    ok(Bl.R > 1.5 && Math.abs(Bl.R - hostBl.R) < Math.max(1.5, hostBl.R * 0.4), 'grown about as the host\'s has', JSON.stringify({ friend: [Bl.R, Bl.counts], host: [Math.round(hostBl.R * 100) / 100, hostBl.n] }));
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('lodestar').state.released >= 1, null, 3000), 'let go, it is crushed on the friend\'s page');
    ok(await until(b, () => window.lab.sbFar.other('lodestar').state.burst >= 1, null, 3000), 'and bursts');
    await b.waitForTimeout(200); await shot('blue-burst');
    await b.waitForTimeout(2200); await shot('blue-after');
    await lookBack(was);
  }
} catch (e) { await t.fail(e); }
await t.done();
