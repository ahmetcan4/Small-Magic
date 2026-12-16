// The friend sees the host's Void Lance, Earth, Vermilion, Constellation and Zeus's Spear as they are (src/far/purple.js,
// earth.js, vermilion.js, constellation.js, smite.js): two players in one sandbox, against Patch's own rooms. The host
// casts each; on the friend's page each is the real spell, from where the host cast it, going where the host's went.
// npm run build, then `pch dev oddava/small-magic dist --port 5711 --no-push`, then
//   node tools/far-check-shots.mjs [http://localhost:5711/] [outdir]
import { pair } from './far-harness.mjs';

const base = process.argv[2] ?? 'http://localhost:5711/', out = process.argv[3] ?? 'shots/work/far-shots';
const only = process.argv[4]?.split(',') ?? null, want = (k) => !only || only.includes(k);
const t = await pair({ base, out });
const { a, b, ok, other, until, shot } = t;
const take = async (p, key) => { await t.take(p, key); return until(p, (k) => window.lab.spells.cast.key === k, key, 4000); };
const look = (p, pitch, turn = 0) => p.evaluate(([v, d]) => { window.lab.walker.pitch = v; window.lab.walker.yaw += d; }, [pitch, turn]);
const near = (p, q) => (!p || !q ? Infinity : Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
const r2 = (v) => v.map((n) => Math.round(n * 100) / 100);
const down = async (p, y = 330) => { await p.mouse.move(640, y); await p.mouse.down(); };
const host = (fn, arg) => a.evaluate(fn, arg);
try {
  if (want('purple')) {
    // ---- Void Lance: made before the host, thrown from where the host's was, the way it went ----
    ok(await take(a, 'purple'), 'the host takes the Void Lance');
    await look(a, 0.02);
    await down(a);
    ok(await until(b, () => window.lab.sbFar.other('purple').state.phase === 'form'), 'the friend sees it made before the host');
    await a.waitForTimeout(2300); await shot('purple-form');
    ok((await other('purple')).phase === 'form', 'Draw and Spurn made one, still held, on the friend\'s page');
    await a.waitForTimeout(700); await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('purple').state.phase === 'fly'), 'and thrown: it flies on the friend\'s page');
    await b.waitForTimeout(250); await shot('purple-fly');
    const [P, hostP] = await Promise.all([other('purple'), host(() => { const p = window.lab.purple; return { from: [p.from.x, p.from.y, p.from.z], way: [p.way.x, p.way.y, p.way.z], at: [p.centre.x, p.centre.y, p.centre.z], r: p.radius }; })]);
    ok(near(P.from, hostP.from) < 0.05, 'from where the host\'s was thrown', JSON.stringify({ friend: P.from, host: r2(hostP.from) }));
    ok(near(P.way, hostP.way) < 0.01, 'the way it went', JSON.stringify({ friend: P.way, host: r2(hostP.way) }));
    ok(near(P.at, hostP.at) < 30, 'and it is near where the host\'s is now (one frame of the network behind)', JSON.stringify({ friend: P.at, host: r2(hostP.at), r: [P.r, Math.round(hostP.r * 100) / 100] }));
    await b.waitForTimeout(700); await shot('purple-far');
    ok(await until(b, () => window.lab.sbFar.other('purple').state.phase === 'idle', null, 12000), 'and it goes out at the end of its way');
    await shot('purple-trench');
  }

  if (want('vermilion')) {
    // ---- Vermilion: each seen leaving the host's staff, the way it went, and burst where it did ----
    await a.waitForTimeout(500);
    ok(await take(a, 'vermilion'), 'the host takes Vermilion');
    await look(a, 0.12);
    for (let i = 0; i < 5; i++) { await t.click(a); await a.waitForTimeout(110); if (i === 1) await shot('vermilion'); }
    ok(await until(b, () => window.lab.sbFar.other('vermilion').state.shot >= 5), 'the friend sees each the host looses', JSON.stringify(await other('vermilion')));
    ok(await until(b, () => { const s = window.lab.sbFar.other('vermilion').state; return s.burst >= 5 && s.flying === 0; }), 'and each bursts');
    const R1 = await other('vermilion');
    const met = R1.offs.filter((n) => n < 1).length;
    ok(R1.offs.length >= 4 && met >= R1.offs.length - 1, 'where the host\'s burst', JSON.stringify({ apart: R1.offs, last: { friend: R1.at, host: R1.said } }));
    // (in a fight: turned on the friend, they go after the friend, and burst on them, there as here)
    await host(() => window.lab.sandboxFriend.setPvp(true, { broadcast: true }));
    await until(b, () => window.lab.sandboxFriend.pvp);
    const turn = await host(() => { const L = window.lab, f = L.sandboxFriend.friendPos, w = L.walker; return Math.atan2(f.x - w.feet.x, f.z - w.feet.z) - w.yaw; });
    await a.evaluate((d) => { window.lab.walker.yaw += d; window.lab.walker.pitch = 0.02; }, turn); await a.waitForTimeout(2600);
    for (let i = 0; i < 4; i++) { await t.click(a); await a.waitForTimeout(110); if (i === 2) await shot('vermilion-you'); }
    ok(await until(b, () => { const s = window.lab.sbFar.other('vermilion').state; return s.shot >= 9 && s.burst >= 9 && s.flying === 0; }), 'turned on the friend, theirs go too', JSON.stringify(await other('vermilion')));
    const R2 = await other('vermilion');
    ok(R2.goal === 'you', 'and go after the friend themselves', R2.goal);
    const seen = await Promise.all([host(() => { const f = window.lab.sandboxFriend.friendPos; return [f.x, f.y, f.z]; }), b.evaluate(() => { const f = window.lab.walker.feet; return [f.x, f.y, f.z]; })]);
    ok(R2.toldYou >= 1 && R2.onYou >= R2.toldYou, 'and those that burst on them there burst on them here, where they are', JSON.stringify({ ...R2, friendThere: r2(seen[0]), friendHere: r2(seen[1]) }));
    await host(() => window.lab.sandboxFriend.setPvp(false, { broadcast: true }));
    await a.evaluate((d) => { window.lab.walker.yaw -= d; }, turn);
  }

  if (want('constellation')) {
    // ---- Constellation: circles before the host, written as the host writes them; a shot from each; the great beam ----
    await a.waitForTimeout(800);
    ok(await take(a, 'constellation'), 'the host takes Constellation');
    await look(a, 0.12);
    await down(a);
    for (let i = 0; i < 18; i++) { await a.evaluate((k) => window.lab.constellation.steer(0.06, 0.03 * Math.cos(k * 0.6)), i); await a.waitForTimeout(45); }
    ok(await until(b, () => window.lab.sbFar.other('constellation').state.written >= 5), 'the friend sees the host\'s circles written in the air');
    await shot('constellation-draw');
    const hostW = await host(() => window.lab.constellation.written);
    await a.mouse.up();
    ok(await until(b, () => { const s = window.lab.sbFar.other('constellation').state; return s.fired > 0 && s.flying > 0; }), 'and let go, they fire on the friend\'s page');
    await b.waitForTimeout(150); await shot('constellation-fire');
    ok(await until(b, (n) => { const s = window.lab.sbFar.other('constellation').state; return s.written >= n && s.phase === 'idle' && s.flying === 0; }, hostW, 10000), 'as many as the host wrote, all fired and landed', JSON.stringify({ friend: (await other('constellation')).written, host: hostW }));
    await a.waitForTimeout(600);
    const hostEye = await host(() => { const f = window.lab.walker.feet; return [f.x, f.y + 1.66, f.z]; });
    await a.mouse.move(640, 330); await a.keyboard.down('KeyF'); await a.waitForTimeout(120); await a.keyboard.up('KeyF');
    ok(await until(b, () => window.lab.sbFar.other('constellation').state.phase === 'great'), 'the great one: its circles before the host on the friend\'s page');
    await shot('constellation-gather');
    ok(await until(b, () => window.lab.sbFar.other('constellation').state.beams > 0), 'and its beam');
    await b.waitForTimeout(60); await shot('constellation-great');
    const K = await other('constellation');
    ok(near(K.beamFrom, hostEye) < 0.3, 'from the host\'s eye', JSON.stringify({ friend: K.beamFrom, host: r2(hostEye) }));
  }

  if (want('earth')) {
    // ---- Earth: circles where the host writes them; pillars out of each, going where the host's go ----
    await a.waitForTimeout(800);
    ok(await take(a, 'earth'), 'the host takes Earth');
    await look(a, 0.2, -0.3);
    await down(a);
    for (let i = 0; i < 20; i++) { await look(a, 0.2, 0.04); await a.waitForTimeout(60); }
    ok(await until(b, () => window.lab.sbFar.other('earth').state.written >= 3), 'the friend sees the host\'s circles written on the ground');
    await shot('earth-circles');
    const hostC = await host(() => Math.round(window.lab.earth.charge * 8));
    // (every head of every pillar, each frame for three seconds, on each page: the ways they go)
    const sample = (p, friend) => p.evaluate((fr) => new Promise((res) => {
      const pts = [], t0 = performance.now();
      let most = 0;
      const tick = () => {
        const H = fr ? window.lab.sbFar.other('earth').state.heads : window.lab.earth.pillars.map((q) => [q.head.x, q.head.y, q.head.z]);
        most = Math.max(most, H.length); pts.push(...H);
        if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else res({ pts, most });
      };
      tick();
    }), friend);
    const ways = Promise.all([sample(a, false), sample(b, true)]);
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('earth').state.pillars > 0), 'and let go, pillars rise out of them on the friend\'s page');
    await b.waitForTimeout(200); await shot('earth-rise');
    await b.waitForTimeout(250); await shot('earth-on');
    const [H, F] = await ways, E = await other('earth');
    ok(E.written === hostC && F.most === H.most && H.most === hostC, 'as many as the host\'s', JSON.stringify({ written: E.written, pillars: F.most, host: [hostC, H.most] }));
    // (each place a head of theirs was here, as near as it comes to where one of the host's was there)
    const off = F.pts.map((q) => Math.min(...H.pts.map((h) => near(q, h)))).sort((x, y) => x - y), at = (u) => Math.round((off[Math.floor(u * (off.length - 1))] ?? Infinity) * 100) / 100;
    ok(off.length > 20 && at(0.5) < 0.75 && at(0.9) < 2.5, 'and they go the ways the host\'s went', JSON.stringify({ samples: [F.pts.length, H.pts.length], median: at(0.5), p90: at(0.9), most: at(1) }));
    await look(a, 0.04, 0.3 - 20 * 0.04);
  }

  if (want('smite')) {
    // ---- Zeus's Spear: grown over the host, thrown where the host threw it, and the sky's answer there ----
    await a.waitForTimeout(1200);
    ok(await take(a, 'smite'), 'the host takes Zeus\'s Spear');
    await look(a, 0.3);
    await down(a);
    ok(await until(b, () => window.lab.sbFar.other('smite').state.phase === 'charge'), 'the friend sees it gather over the host');
    // (the friend looks up at the host for it: it lifts whoever calls it high off the ground; and how it lies, there and here)
    const was = await b.evaluate(() => { const L = window.lab, w = L.walker, f = L.sandboxFriend.friendPos, y = w.yaw, p = w.pitch; w.yaw = Math.atan2(f.x - w.feet.x, f.z - w.feet.z); w.pitch = -0.5; return [y, p]; });
    await a.waitForTimeout(1300); await shot('smite-charge');
    const [Zs, hostZs] = await Promise.all([other('smite'), host(() => window.lab.smite.lies)]);
    ok(Zs.lies && near(Zs.lies.head, Zs.lies.feet) < 8 && near(Zs.lies.to, hostZs.to) < 1, 'over the host, aimed where the host aims it', JSON.stringify({ friend: Zs.lies, host: hostZs }));
    await b.evaluate((v) => { window.lab.walker.yaw = v[0]; window.lab.walker.pitch = v[1]; }, was);
    await a.mouse.up();
    ok(await until(b, () => ['planted', 'after'].includes(window.lab.sbFar.other('smite').state.phase), null, 6000), 'thrown, and planted on the friend\'s page');
    await shot('smite-planted');
    const [Z, hostZ] = await Promise.all([other('smite'), host(() => { const s = window.lab.smite; return { at: [s.centre.x, s.centre.y, s.centre.z], might: s.might }; })]);
    ok(near(Z.centre, hostZ.at) < 0.5, 'where the host\'s is planted', JSON.stringify({ friend: Z.centre, host: r2(hostZ.at) }));
    ok(await until(b, () => window.lab.sbFar.other('smite').state.struck > 0, null, 6000), 'and the sky comes down it');
    await b.waitForTimeout(80); await shot('smite-strike');
    await b.waitForTimeout(700); await shot('smite-after');
    ok(await until(b, () => window.lab.sbFar.other('smite').state.phase === 'idle', null, 8000), 'and it is over');
  }
} catch (e) { await t.fail(e); }
await t.done();
