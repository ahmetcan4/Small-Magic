// Hyperion in a meadow shared with a friend (src/sun.js `snap`/`puppet`, src/sandbox-boss-sync.js `sun`), against Patch's
// own rooms: the host calls him; the friend's page, which had nothing of him, wakes him and draws him where he is, moving
// and fighting, his band up; called again, his coming down and his rising are played on the friend's page too; the
// friend's spell and their Zenith (on its own hook, scored precisely) hurt him, counted once on the host's page; his
// blows hurt the friend, at the weight of whoever plays; his last draws the friend in on their own page; killed, he
// goes from both pages; called again and sent away with R, gone from both; a friend who comes in while he is up gets
// him, and the host gone, he goes. No page errors.
// npm run build, then `pch dev oddava/small-magic dist --port 5694 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/sandbox-sun-check.mjs [http://localhost:5694/] [outdir]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5694/', out = resolve(process.argv[3] ?? 'shots/work/friend-sun'); mkdirSync(out, { recursive: true });
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
const errors = [], browsers = [];
const open = async (n, more = '') => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(180000);
  p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 200)}`); });
  await p.goto(`${base}?nopad&nomusic&q=low&test=${n}${more}`); await p.waitForFunction(() => window.lab?.ready);
  // (every phase he is in on this page, frame by frame, and whether he is drawn from the other's)
  await p.evaluate(() => { window.__ph = new Set(); const f = () => { const S = window.lab.suns; if (S) window.__ph.add(`${S.puppeted ? 'p:' : ''}${S.phase}`); requestAnimationFrame(f); }; f(); });
  return p;
};
const shot = async (p, name) => { await p.screenshot({ path: join(out, `${name}.png`) }); return join(out, `${name}.png`); };
const wait = (p, ms) => p.waitForTimeout(ms);
// (Hyperion on a page: whether he is made, his phase, life, where; whether drawn from the other page; what his body plays)
const sun = (p) => p.evaluate(() => {
  const S = window.lab.suns; if (!S) return { made: false };
  const e = S.entity, M = S.rig?.moves, band = [...document.querySelectorAll('#cb .band')].find((b) => b.querySelector('.nm .w > em')?.textContent === e.name);
  return { made: true, ready: S.ready, phase: S.phase, life: +(S.life / e.most).toFixed(4), puppet: S.puppeted, alive: e.alive, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2),
    move: M?.now?.id ?? (M?.gait.on ? `walk ${M.gait.speed.toFixed(1)}` : null), listed: window.lab.entities.list.includes(e), shown: Boolean(S.titan && !S.titan.parked && S.titan.body.visible), band: band ? band.dataset.shown === '1' : false };
});
// (the eye turned on him, from where it is)
const look = (p) => p.evaluate(() => { const L = window.lab, e = L.suns?.entity; if (!e) return; L.walker.yaw = Math.atan2(e.pos.x - L.walker.feet.x, e.pos.z - L.walker.feet.z); L.walker.pitch = 0.08; });
const joined = async (p) => p.waitForFunction(() => window.lab.sandboxNet?.connected, null, { timeout: 90000 }).then(() => true, () => false);
const pct = (l, q) => { const x = [...l].sort((m, n) => m - n); return x[Math.min(x.length - 1, Math.floor(q * x.length))]; };
try {
  const a = await open(1);
  await choose(a, 'sbfriend'); await wait(a, 300); await choose(a, 'sb-host');
  const code = await (await a.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue();
  const b = await open(2, `&room=${code}`);
  ok(await joined(b) && await joined(a), `the friend comes in by the link (${code})`);
  for (const p of [a, b]) if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP');
  for (const p of [a, b]) await p.evaluate(() => { if (document.getElementById('lobby').hidden) document.body.classList.remove('blurred', 'menued'); });
  ok(!(await sun(b)).made, "nothing of him is made on the friend's page before he is called");
  await b.evaluate(() => window.lab.sandboxFriend.teleportToFriend());
  await wait(a, 800);

  // --- the host calls him: the friend's page wakes him, and draws him ---
  await a.evaluate(async () => { const L = window.lab; await L.wakeSuns(); L.suns.call(L.walker.feet, L.walker.yaw); });
  const t0 = Date.now();
  const drawnB = await b.waitForFunction(() => window.lab.suns?.puppeted && window.lab.suns.phase !== 'idle', null, { timeout: 150000 }).then(() => true, () => false);
  ok(drawnB, "the friend's page wakes him and draws him", `${((Date.now() - t0) / 1000).toFixed(1)} s after the call; host ${(await sun(a)).phase}, friend ${(await sun(b)).phase}`);
  await a.waitForFunction(() => window.lab.suns.phase === 'fight', null, { timeout: 30000 });
  await b.waitForFunction(() => window.lab.suns.phase === 'fight', null, { timeout: 15000 }).catch(() => {});
  await wait(a, 1500);
  let A = await sun(a), B = await sun(b);
  ok(B.phase === 'fight' && B.alive && B.listed && B.shown, "his fight on the host's page is his fight on the friend's: there, among the meadow's entities", JSON.stringify(B));
  ok(B.band, "and his band is up on the friend's page");
  await look(a); await look(b); await wait(a, 300);
  console.log('     ', await shot(a, 'host-1-called'), await shot(b, 'friend-1-called'));

  // --- moving and fighting, as the host's page has him ---
  // (each page keeps where it has him, frame by frame, by the clock on the wall: the two are set side by side at the same
  // moments, so that how far apart the pages are asked is not counted as how far apart they draw him)
  const track = (p) => p.evaluate(() => { window.__tr = []; const f = () => { const S = window.lab.suns, e = S?.entity; if (e && S.phase === 'fight') { const M = S.rig.moves; window.__tr.push([Date.now(), e.pos.x, e.pos.z, M.now?.id ?? (M.gait.on ? 'walk' : '')]); } if (!window.__trOff) requestAnimationFrame(f); }; f(); });
  await track(a); await track(b);
  // (and how old each word of him is when it comes to the friend's page: stamped as it leaves, by the same clock)
  await a.evaluate(() => { const N = window.lab.sandboxNet, send = N.send.bind(N); N.send = (m, r) => send(m?.k === 'sb:boss-s' ? { ...m, w: Date.now() } : m, r); });
  await b.evaluate(() => { const B = window.lab.sandboxBoss, on = B.onMessage.bind(B); window.__age = []; B.onMessage = (m) => { if (m?.w) window.__age.push(Date.now() - m.w); on(m); }; });
  await wait(a, 4200); await look(a); await look(b); console.log('     ', await shot(a, 'host-2-fight'), await shot(b, 'friend-2-fight'));
  await wait(a, 4200);
  const [TA, TB] = await Promise.all([a, b].map((p) => p.evaluate(() => { window.__trOff = true; return window.__tr; })));
  const ages = await b.evaluate(() => window.__age), age = pct(ages, 0.5);
  const at = (T, t) => { let i = 1; while (i < T.length - 1 && T[i][0] < t) i++; const p = T[i - 1], q = T[i], k = Math.min(1, Math.max(0, (t - p[0]) / Math.max(1, q[0] - p[0]))); return [p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
  const seen = { moves: new Set(TB.map((r) => r[3]).filter(Boolean)), went: 0, gaps: [], lag: [] };
  for (let i = 1; i < TB.length; i++) seen.went += Math.hypot(TB[i][1] - TB[i - 1][1], TB[i][2] - TB[i - 1][2]);
  seen.raw = [];
  for (const r of TB) {
    if (r[0] - age < TA[0][0] || r[0] > TA[TA.length - 1][0]) continue;
    // (where the host's page had him as the word now heard left it: what the friend's page can know of him)
    const [x, z] = at(TA, r[0] - age); seen.gaps.push(Math.hypot(x - r[1], z - r[2]));
    const [x0, z0] = at(TA, r[0]); seen.raw.push(Math.hypot(x0 - r[1], z0 - r[2]));
    // (and how long ago the host's page had him where the friend's has him now: the lag, in time; less than none, ahead)
    let best = 0, bd = Infinity; for (let ms = -300; ms <= 400; ms += 10) { const [hx, hz] = at(TA, r[0] - ms), d = Math.hypot(hx - r[1], hz - r[2]); if (d < bd) { bd = d; best = ms; } } seen.lag.push(best);
  }
  // (the friend's page draws him where he is by now, run on from what it heard by how old that was: so it is kept to where
  // the host's page has him at the same moment; where he was as the word left it is told, not judged)
  const mid = pct(seen.raw, 0.5), p90 = pct(seen.raw, 0.9);
  ok(seen.went > 1 && seen.moves.size >= 1, "on the friend's page he moves, and his body plays his walk and his moves", `went ${seen.went.toFixed(1)} m in ${((TB[TB.length - 1][0] - TB[0][0]) / 1000).toFixed(1)} s; ${[...seen.moves].join(', ')}`);
  ok(seen.raw.length > 20 && mid < 1.5 && p90 < 4, "and keeps to where the host's page has him at the same moment", `median ${mid.toFixed(2)} m, 90% ${p90.toFixed(2)} m, worst ${Math.max(...seen.raw).toFixed(2)} m over ${seen.raw.length} frames`);
  console.log(`      (the word of him is ${age} ms old as it comes, 90% ${pct(ages, 0.9)} ms, over ${ages.length} words; the friend's clock is set ${JSON.stringify(await b.evaluate(() => window.lab.sandboxBoss.clock))}; from where he was as the word left the host's page, ${pct(seen.gaps, 0.5).toFixed(2)} m, 90% ${pct(seen.gaps, 0.9).toFixed(2)} m; the friend's page trails by ${pct(seen.lag, 0.5)} ms, 90% ${pct(seen.lag, 0.9)} ms; frames ${TA.length} host / ${TB.length} friend)`);

  // --- the friend's spell hurts him, once; and their Zenith, scored on his own hook ---
  await a.evaluate(() => { const L = window.lab, e = L.suns.entity, t = e.takes; window.__hits = []; e.takes = (h) => { if (h.from === L.sandboxFriend.entity) window.__hits.push({ kind: h.kind, a: Math.round(h.amount), spell: h.spell ?? null, precise: Boolean(h.precise) }); t(h); }; });
  const lifeA0 = (await sun(a)).life;
  const reached = await b.evaluate(() => { const L = window.lab, e = L.suns.entity; return L.entities.harm({ kind: 'blast', at: e.aim(), r: 2, amount: 300, from: 'player', falloff: false }).length; });
  await wait(a, 1200);
  let hits = await a.evaluate(() => window.__hits);
  const lifeA1 = (await sun(a)).life, lifeB1 = (await sun(b)).life;
  ok(reached === 1 && hits.length === 1 && lifeA1 < lifeA0, "a blow of the friend's on him is counted on the host's page, once", `${JSON.stringify(hits)}; life ${lifeA0} to ${lifeA1}`);
  ok(Math.abs(lifeB1 - lifeA1) < 0.01, "and the friend's page shows the life the host's has", `${lifeB1} / ${lifeA1}`);
  await b.evaluate(() => { const L = window.lab, e = L.suns.entity; L.zenith.onLand({ at: e.pos.clone(), might: 3, reach: 12 }); L.entities.harm({ kind: 'fire', at: e.aim(), r: 2, amount: 200, from: 'player', spell: 'zenith', falloff: false }); });
  await wait(a, 1200);
  hits = await a.evaluate(() => window.__hits);
  const zen = hits.filter((h) => h.spell === 'zenith');
  ok(zen.length === 1 && zen[0].precise, "the friend's Zenith on him is counted there once, from his own hook, not again from his capsule", JSON.stringify(zen));

  // --- his blows hurt the friend, at the weight of whoever plays ---
  await a.evaluate(() => { const L = window.lab, fe = L.sandboxFriend.entity, t = fe.takes; window.__toFriend = []; fe.takes = (h) => { if (h?.from === L.suns.entity) window.__toFriend.push({ kind: h.kind, a: +(h.amount ?? 0).toFixed(1), peril: Boolean(h.peril), move: h.move }); t(h); }; });
  await b.evaluate(() => { const L = window.lab, e = L.suns.entity; L.summoner.clear?.(); window.__hurtN = L.summoner.hits; window.__life0 = L.summoner.life; const d = 0.14 * L.suns.titan.tall + 4; L.walker.place(e.pos.x + d, e.pos.z + d * 0.3, Math.atan2(-d, -d * 0.3)); });
  await a.evaluate(() => { const L = window.lab, e = L.suns.entity; L.walker.place(e.pos.x - 110, e.pos.z - 110, Math.atan2(110, 110)); });
  const hurt = await b.waitForFunction(() => window.lab.summoner.hits > window.__hurtN, null, { timeout: 60000 }).then(() => true, () => false);
  await look(b); await look(a);
  console.log('     ', await shot(b, 'friend-3-struck'), await shot(a, 'host-3-struck'));
  const toFriend = await a.evaluate(() => window.__toFriend);
  const fl = await b.evaluate(() => ({ hits: window.lab.summoner.hits - window.__hurtN, lost: +(window.__life0 - window.lab.summoner.life).toFixed(1) }));
  ok(hurt && toFriend.length > 0 && toFriend.every((h) => h.kind === 'blow' && h.peril), "he goes for the friend, and his blows land on their page as blows to be got out of", `${JSON.stringify(toFriend.slice(0, 3))}; friend: ${JSON.stringify(fl)}`);
  ok(toFriend.length > 0 && toFriend.every((h) => h.a <= 60 * 0.6 + 0.01), 'each at the weight of whoever plays (SUN.toYou of his Boss Mode measure)', toFriend.map((h) => h.a).join(' '));

  // --- his last: the black hole draws the friend in, on their own page ---
  await a.evaluate(() => { const L = window.lab; L.suns.life = 0.2 * L.suns.entity.most; L.suns.fight.again('nova'); });
  await b.evaluate(() => { const L = window.lab; window.__pull = { most: 0, d0: null, d1: null }; const f = () => { const S = L.suns; if (!S?.puppeted) return; const P = L.entities.pulls?.find((q) => q.strength > 0 && q.at); const dd = Math.hypot(L.walker.feet.x - S.entity.pos.x, L.walker.feet.z - S.entity.pos.z); if (P) { window.__pull.most = Math.max(window.__pull.most, P.strength); window.__pull.d0 ??= dd; window.__pull.d1 = dd; } requestAnimationFrame(f); }; f(); });
  await b.evaluate(() => { const L = window.lab, e = L.suns.entity; L.walker.place(e.pos.x + 45, e.pos.z, Math.atan2(-45, 0)); });
  const pulled = await b.waitForFunction(() => window.__pull.most > 0 && window.__pull.d0 - window.__pull.d1 > 1, null, { timeout: 60000 }).then(() => true, () => false);
  await look(b); await look(a); await wait(b, 200);
  console.log('     ', await shot(b, 'friend-4-blackhole'), await shot(a, 'host-4-blackhole'));
  const pull = await b.evaluate(() => window.__pull);
  ok(pulled, "his last's black hole draws the friend in on their page", `strength ${pull.most.toFixed(1)}; ${pull.d0?.toFixed(1)} m to ${pull.d1?.toFixed(1)} m from him`);
  await wait(b, 2500);
  console.log('     ', await shot(b, 'friend-5-nova'));

  // --- killed: gone from both pages ---
  await a.evaluate(() => { const L = window.lab; L.suns.entity.takes({ kind: 'blast', amount: 99999, from: L.summoner }); });
  await b.waitForFunction(() => !window.lab.suns.entity.alive, null, { timeout: 5000 }).catch(() => {});
  await wait(b, 3000); await look(b);
  console.log('     ', await shot(b, 'friend-6-dust'), await shot(a, 'host-6-dust'));
  await a.waitForFunction(() => window.lab.suns.phase === 'idle', null, { timeout: 30000 }).catch(() => {});
  await wait(b, 1500);
  A = await sun(a); B = await sun(b);
  ok(A.phase === 'idle' && B.phase === 'idle' && !B.puppet && !B.shown && !B.listed && !B.band, 'killed, he is gone from both pages, his band too', JSON.stringify({ host: A.phase, friend: B }));

  // --- called again: his coming down and rising, seen on the friend's page; then sent away (R): gone from both ---
  await b.evaluate(() => { window.__ph.clear(); window.lab.sandboxFriend.teleportToFriend(); });
  await wait(b, 800);
  await a.evaluate(() => { const L = window.lab; L.suns.call(L.walker.feet, L.walker.yaw); });
  await b.waitForFunction(() => window.lab.suns.puppeted && window.lab.suns.phase === 'rise', null, { timeout: 15000 }).catch(() => {});
  await wait(b, 1200); await look(b); await look(a); await b.evaluate(() => { window.lab.walker.pitch = 0.16; }); await wait(b, 300);
  console.log('     ', await shot(b, 'friend-7-rising'), await shot(a, 'host-7-rising'));
  await b.waitForFunction(() => window.lab.suns.phase === 'fight', null, { timeout: 20000 }).catch(() => {});
  const phases = await b.evaluate(() => [...window.__ph]);
  ok(['p:fall', 'p:rise', 'p:fight'].every((q) => phases.includes(q)), "called again, his coming down and his rising are played on the friend's page", phases.join(' '));
  await a.evaluate(() => window.lab.resetMeadow());
  await wait(b, 1500);
  B = await sun(b);
  ok(!B.puppet && B.phase === 'idle' && !B.shown && !B.listed, "sent away on the host's page (R), he is gone from the friend's", JSON.stringify(B));

  // --- the friend leaves; another comes in while he is up, and gets him; the host leaves, and he goes ---
  await a.evaluate(() => { const L = window.lab; L.walker.place(L.walker.feet.x, L.walker.feet.z, L.walker.yaw); L.suns.summon({ x: L.walker.feet.x + Math.sin(L.walker.yaw) * 55, z: L.walker.feet.z + Math.cos(L.walker.yaw) * 55 }, L.walker.yaw + Math.PI); });
  await wait(a, 800);
  await b.close(); await wait(a, 4000);
  A = await sun(a);
  ok(A.phase === 'fight' && !A.puppet, "the friend gone, the host's Hyperion fights on", JSON.stringify(A));
  const c = await open(3, `&room=${code}`);
  ok(await joined(c), 'a friend comes in while he is up');
  if (!(await c.evaluate(() => document.getElementById('lobby').hidden))) await c.keyboard.press('KeyP');
  const got = await c.waitForFunction(() => window.lab.suns?.puppeted && window.lab.suns.phase === 'fight', null, { timeout: 150000 }).then(() => true, () => false);
  await c.evaluate(() => window.lab.sandboxFriend.teleportToFriend()); await wait(c, 1000); await look(c);
  console.log('     ', await shot(c, 'late-1-joined'));
  ok(got, 'and gets him, where he is', JSON.stringify(await sun(c)));
  await a.close(); await wait(c, 7000);
  const C = await sun(c);
  ok(!C.puppet && C.phase === 'idle' && !C.shown && !C.listed, "the host gone, he is gone from the friend's page", JSON.stringify(C));
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
} catch (e) { ok(false, 'the check ran to its end', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close().catch(() => {}); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
