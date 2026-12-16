// The friend sees the host's Unlimited Void, Shrine, Release Recollection and Doom as they are (src/far/domain.js,
// shrine.js, rose.js, doom.js): two players in one sandbox, against Patch's own rooms. The host casts each; on the
// friend's page each is the real spell (this page's own, driven from the host's), where the host's is, going as the
// host's goes: from inside it if the friend stands in it. Doom never takes the friend's eye, feet or hands, and their
// page plays on after it; and if the host goes mid-way, it ends cleanly.
// npm run build, then `pch dev oddava/small-magic dist --port 5731 --no-push`, then
//   node tools/far-check-domains.mjs [http://localhost:5731/] [outdir] [domain,shrine,rose,doom,gone]
import { pair } from './far-harness.mjs';

const base = process.argv[2] ?? 'http://localhost:5731/', out = process.argv[3] ?? 'shots/work/far-domains';
const only = process.argv[4]?.split(',') ?? null, want = (k) => !only || only.includes(k);
const t = await pair({ base, out });
const { a, b, ok, other, until, shot } = t;
const take = async (p, key) => { await t.take(p, key); return until(p, (k) => window.lab.spells.cast.key === k, key, 4000); };
const near = (p, q) => (!p || !q ? Infinity : Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
const flat = (p, q) => (!p || !q ? Infinity : Math.hypot(p[0] - q[0], p[2] - q[2]));
const r2 = (v) => v && v.map((n) => Math.round(n * 100) / 100);
const host = (fn, arg) => a.evaluate(fn, arg);
const down = async (p, y = 330) => { await p.mouse.move(640, y); await p.mouse.down(); };
/** The friend turned to look at a place (or, with none, at the host as the friend's page has them); what they looked at before. */
const friendLooks = (at = null) => b.evaluate((q) => {
  const L = window.lab, w = L.walker, f = L.sandboxFriend.friendPos, p = q ?? [f.x, f.y + 1.2, f.z], was = [w.yaw, w.pitch];
  const dx = p[0] - w.feet.x, dz = p[2] - w.feet.z, dy = p[1] - (w.feet.y + 1.66);
  w.yaw = Math.atan2(dx, dz); w.pitch = Math.max(-1.3, Math.min(1.3, -Math.atan2(dy, Math.hypot(dx, dz))));
  return was;
}, at);
/** The friend put back beside the host (six back, six to the left, looking the way the host looks), or `back` metres behind them. */
const besideHost = async (back = 6, side = 6) => {
  const h = await host(() => { const w = window.lab.walker; return { x: w.feet.x, z: w.feet.z, yaw: w.yaw }; });
  await b.evaluate(([h, bk, sd]) => { const w = window.lab.walker, x = h.x - Math.sin(h.yaw) * bk - Math.cos(h.yaw) * sd, z = h.z - Math.cos(h.yaw) * bk + Math.sin(h.yaw) * sd; w.place(x, z, h.yaw); w.pitch = 0.05; }, [h, back, side]);
  await b.waitForTimeout(400);
};
/** Can the friend walk (W held) and cast (Fire thrown)? */
const friendPlays = async (what) => {
  const f0 = await b.evaluate(() => { const f = window.lab.walker.feet; return [f.x, f.y, f.z]; });
  await b.mouse.click(640, 360);
  await b.keyboard.down('KeyW'); await b.waitForTimeout(900); await b.keyboard.up('KeyW');
  const f1 = await b.evaluate(() => { const f = window.lab.walker.feet; return [f.x, f.y, f.z]; });
  ok(flat(f0, f1) > 1.5, `${what}: the friend walks`, JSON.stringify({ from: r2(f0), to: r2(f1) }));
  const n0 = await b.evaluate(() => window.lab.spells.threw);
  await take(b, 'fire'); await b.waitForTimeout(300); await t.click(b, 640, 300);
  ok(await until(b, (n) => window.lab.spells.threw > n, n0, 3000), `${what}: and casts (Fire thrown)`);
  await b.waitForTimeout(600);
};

try {
  if (want('domain')) {
    // ---- Unlimited Void: held through the words, the friend stands in it; let fall; and a tap, from far outside ----
    await besideHost();
    ok(await take(a, 'domain'), 'the host takes Unlimited Void');
    await down(a);
    ok(await until(b, () => window.lab.sbFar.other('domain').state.phase === 'sign'), 'the friend sees the sign made');
    ok(await until(b, () => window.lab.sbFar.other('domain').state.phase === 'burst', null, 4000), 'and the void let out');
    await b.waitForTimeout(450); await shot('domain-burst');
    await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('domain').state.phase === 'open', null, 4000), 'and shut over the place on the friend\'s page');
    await b.waitForTimeout(1500);
    const [Df, hostD, view] = await Promise.all([other('domain'), host(() => ({ c: ((v) => [v.x, v.y, v.z])(window.lab.domain.centre), full: window.lab.domain.full })), b.evaluate(() => ({ k: window.lab.domain.view.k, locked: window.lab.domain.locked, stance: window.lab.domain.stance }))]);
    await shot('domain-inside');
    ok(near(Df.centre, hostD.c) < 0.3 && Df.full === hostD.full && hostD.full, 'where the host\'s stands, held through the words as the host\'s is', JSON.stringify({ friend: Df.centre, host: r2(hostD.c), full: [Df.full, hostD.full] }));
    ok(Df.inside, 'the friend stands in it: the barrier round them, the void underfoot');
    ok(view.k === 0 && !view.locked && !view.stance, 'and their eye, feet and body are their own', JSON.stringify(view));
    await friendLooks([hostD.c[0], hostD.c[1] + 12, hostD.c[2]]); await b.waitForTimeout(200); await shot('domain-inside-up');
    await friendLooks();
    // (let fall: a press of the host's)
    await t.click(a);
    ok(await until(b, () => window.lab.sbFar.other('domain').state.fell >= 1, null, 4000), 'let fall, it cracks and falls on the friend\'s page');
    await b.waitForTimeout(900); await shot('domain-fall');
    ok(await until(b, () => window.lab.sbFar.other('domain').state.phase === 'idle' && !window.lab.domain.busy, null, 6000), 'and is gone, the meadow back');
    ok(await b.evaluate(() => window.lab.world.group.visible && window.lab.air.uniforms.uVoid.value === 0), 'the meadow is seen again on the friend\'s page');
    // (a short click: it is only opened by holding it through the words, so it comes to nothing there as here)
    await a.waitForTimeout(1200);
    await take(a, 'domain');
    await t.click(a);
    ok(await until(b, () => window.lab.sbFar.other('domain').state.signs >= 2, null, 4000), 'a short click: the sign is made on the friend\'s page too');
    ok(await until(b, () => window.lab.sbFar.other('domain').state.phase === 'idle', null, 4000), 'and comes to nothing there');
    const Do = await other('domain');
    ok(Do.begun < 2 && !(await host(() => window.lab.domain.busy)), 'nothing opened, on either page', JSON.stringify(Do));
  }

  if (want('shrine')) {
    // ---- the Shrine: the fast one, the friend in it; its width the host's; the friend's own width kept ----
    await a.waitForTimeout(1600);
    const size0 = await b.evaluate(() => window.lab.shrine.size);
    ok(await take(a, 'shrine'), 'the host takes the Shrine');
    await host(() => { window.lab.shrine.size = 30; });
    await down(a);
    // (held, and told which: the second, the fast one; as the 2 key tells it)
    ok(await until(a, () => window.lab.shrine.phase === 'choose', null, 3000), '(the host holds it, and it waits to be told which)');
    await host(() => window.lab.shrine.choose(1)); await a.waitForTimeout(200); await a.mouse.up();
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.phase === 'hush', null, 4000), 'the friend sees the world go out about the host');
    await b.waitForTimeout(500); await shot('shrine-hush');
    ok(await until(b, () => ['rise', 'live'].includes(window.lab.sbFar.other('shrine').state.phase), null, 3000), 'and the dome rise');
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.phase === 'live', null, 3000), 'and shut');
    await b.waitForTimeout(1400);
    const [Sf, hostS] = await Promise.all([other('shrine'), host(() => { const s = window.lab.shrine; return { c: [s.centre.x, s.centre.y, s.centre.z], R: s.radius, kind: s.kind, phase: s.phase }; })]);
    await shot('shrine-inside');
    ok(near(Sf.centre, hostS.c) < 0.3 && Math.abs(Sf.R - hostS.R) < 0.01 && Sf.kind === hostS.kind && hostS.kind === 'shrine', 'where the host\'s stands, as wide, the fast one', JSON.stringify({ friend: [Sf.centre, Sf.R, Sf.kind], host: [r2(hostS.c), hostS.R, hostS.kind] }));
    ok(Sf.grade > 0.5, 'the friend is in it: the day put out about them', JSON.stringify({ grade: Sf.grade }));
    ok(await b.evaluate(() => window.lab.shrine.made > 200), 'and it cuts all through it', String(await b.evaluate(() => window.lab.shrine.made)));
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.finale >= 1, null, 8000), 'its end, the fan of Cleaves');
    await b.waitForTimeout(500); await shot('shrine-finale');
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.fell >= 1, null, 4000), 'and it breaks');
    await b.waitForTimeout(400); await shot('shrine-fall');
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.phase === 'idle' && !window.lab.shrine.busy, null, 5000), 'and is gone');
    const size1 = await b.evaluate(() => window.lab.shrine.size);
    ok(size1 === size0, 'the friend\'s own Shrine is as wide as it was', JSON.stringify({ before: size0, after: size1 }));
    // (the slow one, seen from outside)
    await besideHost(70, 0);
    await a.waitForTimeout(1800);
    await down(a); await until(a, () => window.lab.shrine.phase === 'choose', null, 3000); await host(() => window.lab.shrine.choose(0)); await a.waitForTimeout(150); await a.mouse.up();
    ok(await until(b, () => { const s = window.lab.sbFar.other('shrine').state; return s.begun >= 2 && s.kind === 'classic'; }, null, 4000), 'the slow one too');
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.phase === 'live', null, 4000), 'risen');
    await friendLooks(await host(() => ((v) => [v.x, v.y + 6, v.z])(window.lab.shrine.centre)));
    await b.waitForTimeout(800); await shot('shrine-outside');
    const So = await other('shrine');
    ok(So.grade < 0.1, 'seen from outside: a dark dome over the place, the day about the friend as it was', JSON.stringify({ grade: So.grade }));
    ok(await until(b, () => window.lab.sbFar.other('shrine').state.phase === 'idle', null, 15000), 'and gone');
    await besideHost();
  }

  if (want('rose')) {
    // ---- Release Recollection: made ready ahead; the briars; the garden; its bloom over where the host's is; its end ----
    await a.waitForTimeout(1500);
    ok(await take(a, 'rose'), 'the host takes Release Recollection');
    ok(await until(b, () => window.lab.sbFar.other('rose').state.warmed && window.lab.rose.made, null, 5000), 'the friend\'s page makes it ready ahead (warmRose)');
    await a.waitForTimeout(1500);
    await t.hold(a, 1150);
    ok(await until(b, () => window.lab.sbFar.other('rose').state.phase === 'arm', null, 3000), 'the friend sees the ice run out from the host\'s palm');
    await b.waitForTimeout(900); await shot('rose-arm');
    const view = await b.evaluate(() => ({ k: window.lab.rose.view.k, locked: window.lab.rose.locked, taken: window.lab.rose.taken, stance: window.lab.rose.stance }));
    ok(view.k === 0 && !view.locked && !view.taken && !view.stance, 'the friend keeps their eye, feet and hands', JSON.stringify(view));
    ok(await until(b, () => window.lab.sbFar.other('rose').state.phase === 'stand', null, 5000), 'and the garden stands');
    await until(a, () => window.lab.rose.phase === 'stand', null, 5000);
    await a.waitForTimeout(600);
    await t.hold(a, 1500);
    ok(await until(b, () => window.lab.sbFar.other('rose').state.phase === 'release', null, 3000), 'held again: the land freezes on the friend\'s page');
    const [Rf, hostR] = await Promise.all([other('rose'), host(() => { const r = window.lab.rose; return { c: [r.centre.x, r.centre.y, r.centre.z], h: [r.heart.x, r.heart.y, r.heart.z] }; })]);
    ok(flat(Rf.centre, hostR.c) < 0.3 && flat(Rf.heart, hostR.h) < 0.3, 'from where the host kneels, the great rose over where the host\'s is', JSON.stringify({ friend: [Rf.centre, Rf.heart], host: [r2(hostR.c), r2(hostR.h)] }));
    await b.waitForTimeout(2400); await shot('rose-frozen');
    await friendLooks([hostR.h[0], hostR.h[1] - 1, hostR.h[2]]);
    await until(b, () => { const r = window.lab.rose; return r.phase === 'release' && r.t > 5.2; }, null, 6000);
    const Rb = await other('rose');
    await shot('rose-bloom');
    ok(Rb.counts && Rb.counts.roses > 50, 'the garden in bloom on the friend\'s page', JSON.stringify(Rb.counts));
    ok(await until(b, () => window.lab.rose.t > 9.9 || window.lab.rose.phase === 'after', null, 6000), 'and it breaks');
    await b.waitForTimeout(150); await shot('rose-break');
    ok(await until(b, () => window.lab.sbFar.other('rose').state.broke >= 1, null, 4000), 'and the petals come down');
    await friendLooks();
    // (no need to wait out the petals: put away by a reset of the host's meadow; the friend's ends as the host's does)
  }

  if (want('doom')) {
    // ---- Doom: said; the hole opens and takes everything, the host with it; the dark, the meadow back, the light; and the friend's page plays on ----
    await host(() => window.lab.resetMeadow());
    await until(b, () => window.lab.sbFar.other('rose').state.phase === 'idle', null, 4000);
    await besideHost(10, 4);
    await a.waitForTimeout(1500);
    ok(await take(a, 'doom'), 'the host takes Doom');
    // (all through it, on the friend's page: their eye, their feet and their hands, and how high the host is seen)
    await b.evaluate(() => { const L = window.lab, w = { view: 0, locked: false, lean: false, body: false, y0: L.sandboxFriend.friendPos.y, top: -1e9 }; window.__doomWatch = w; w.id = setInterval(() => { const d = L.doom; w.view = Math.max(w.view, d.view.k); w.locked ||= d.locked; w.body ||= Boolean(d.body); w.lean ||= d.busy && d.lean !== undefined; w.top = Math.max(w.top, L.sandboxFriend.friendPos.y); }, 30); });
    await t.click(a);
    ok(await until(b, () => window.lab.sbFar.other('doom').state.phase === 'say', null, 3000), 'the friend sees the word said');
    await b.waitForTimeout(700);
    const said = await b.evaluate(() => { const l = window.lab.doom.lines.me, e = document.querySelector('.said.me'); return { k: l.k, text: l.text, shown: Boolean(e && !e.hidden && e.textContent) }; });
    await shot('doom-say');
    ok(said.k > 0.5 && said.shown, 'the word stands over the host on the friend\'s page', JSON.stringify(said));
    ok(await until(b, () => window.lab.sbFar.other('doom').state.phase === 'ask', null, 4000), 'and the red at the host\'s staff go up');
    const hole = (await other('doom')).hole, hostHole = await host(() => ((v) => [v.x, v.y, v.z])(window.lab.doom.aim.C));
    ok(near(hole, hostHole) < 0.3, 'the hole where the host\'s is', JSON.stringify({ friend: hole, host: r2(hostHole) }));
    ok(await until(b, () => window.lab.sbFar.other('doom').state.phase === 'pull', null, 9000), 'it opens on the friend\'s page');
    const was = await friendLooks([hole[0], hole[1] - 20, hole[2]]);
    await b.waitForTimeout(1600); await shot('doom-open');
    await until(b, () => (window.lab.doom.state.s ?? 0) > 0.5, null, 6000);
    await shot('doom-pull');
    ok(await until(a, () => window.lab.doom.state.mine === 'going', null, 9000), '(the host loses their footing)');
    ok(await until(b, () => window.lab.sandboxFriend.friendPos.y - window.__doomWatch.y0 > 4, null, 6000), 'the friend sees the host carried up into it', JSON.stringify(await b.evaluate(() => ({ y: window.lab.sandboxFriend.friendPos.y, y0: window.__doomWatch.y0 }))));
    await friendLooks(); await b.waitForTimeout(120); await shot('doom-taken');
    ok(await until(b, () => window.lab.sbFar.other('doom').state.dark >= 1, null, 12000), 'they are in it: the dark, on the friend\'s page too');
    await shot('doom-dark');
    ok(await until(b, () => window.lab.sbFar.other('doom').state.back >= 1, null, 12000), 'and the light again: it is over on the friend\'s page');
    await lookBack(was);
    const w = await b.evaluate(() => { const w = window.__doomWatch; clearInterval(w.id); return w; });
    ok(w.view === 0 && !w.locked && !w.body && !w.lean, 'never was the friend\'s eye, feet or body taken', JSON.stringify(w));
    const after = await b.evaluate(() => { const L = window.lab; return { black: L.doom.black, iris: L.doom.iris, busy: L.doom.busy, far: L.doom.farOn, fov: L.doom.fov, pace: L.doom.pace, dark: document.getElementById('doom-dark')?.hidden }; });
    ok(after.black === 0 && after.iris === 0 && !after.busy && !after.far && after.dark !== false, 'nothing of it is left on the friend\'s page', JSON.stringify(after));
    await until(a, () => !window.lab.doom.busy, null, 8000);
    await b.waitForTimeout(400); await shot('doom-after');
    await friendPlays('after Doom');
  }

  if (want('gone')) {
    // ---- the host says Doom, and goes before it is over: it ends at once on the friend's page, and the meadow is put back ----
    await a.waitForTimeout(2800);
    ok(await take(a, 'doom'), 'the host takes Doom again');
    await t.click(a);
    ok(await until(b, () => window.lab.sbFar.other('doom').state.phase === 'pull' && window.lab.doom.state.to > 2, null, 14000), 'it opens on the friend\'s page');
    await a.close();
    ok(await until(b, () => !window.lab.doom.busy && window.lab.doom.black === 0, null, 20000), 'the host gone, it ends on the friend\'s page', JSON.stringify(await b.evaluate(() => window.lab.doom.state)));
    await b.waitForTimeout(600); await b.screenshot({ path: `${t.out}/friend-doom-gone.png` });
    await friendPlays('after the host went');
  }
} catch (e) { await t.fail(e); }
await t.done();

async function lookBack(was) { await b.evaluate((v) => { window.lab.walker.yaw = v[0]; window.lab.walker.pitch = v[1]; }, was); }
