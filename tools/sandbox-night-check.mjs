// Erebus in a meadow shared with a friend (src/erebus-meadow.js `snap`/`puppet`, src/sandbox-boss-sync.js `night`),
// against Patch's own rooms: the host calls him; the friend's page, which had nothing of him, wakes him and draws him
// where he is, the night over their meadow too, his band up; the friend's spell hurts him, counted once on the host's
// page; his blows hurt the friend, on their page; beaten, he falls on both pages and the day comes back on both; called
// again and sent away with R, gone from both, no night left; a friend who comes in while he is up gets him, and the host
// gone, he goes. No page errors. (as tools/sandbox-sun-check.mjs, Hyperion's)
// npm run build, then `pch dev oddava/small-magic dist --port <free> --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/sandbox-night-check.mjs http://localhost:<port>/ [outdir]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5695/', out = resolve(process.argv[3] ?? 'shots/work/friend-night'); mkdirSync(out, { recursive: true });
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
  return p;
};
const shot = async (p, name) => { await p.screenshot({ path: join(out, `${name}.png`) }); return join(out, `${name}.png`); };
const wait = (p, ms) => p.waitForTimeout(ms);
// (Erebus on a page: whether he is made, his phase, life, where, how far his night has come; whether drawn from the other page)
const night = (p) => p.evaluate(() => {
  const N = window.lab.nights; if (!N) return { made: false };
  const e = N.entity, n = N.night, band = [...document.querySelectorAll('#cb .band')].find((b) => b.querySelector('.nm .w > em')?.textContent === e.name);
  return { made: true, ready: N.ready, phase: N.phase, life: +N.life.toFixed(4), puppet: N.puppeted, alive: e.alive, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), k: +(n?.k ?? 0).toFixed(2),
    st: n?.state ?? null, listed: window.lab.entities.list.includes(e), band: band ? band.dataset.shown === '1' : false };
});
const look = (p) => p.evaluate(() => { const L = window.lab, e = L.nights?.entity; if (!e) return; L.walker.yaw = Math.atan2(e.pos.x - L.walker.feet.x, e.pos.z - L.walker.feet.z); L.walker.pitch = 0.12; });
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
  ok(!(await night(b)).made, "nothing of him is made on the friend's page before he is called");
  await b.evaluate(() => window.lab.sandboxFriend.teleportToFriend());
  await wait(a, 800);

  // --- the host calls him: the friend's page wakes him, and draws him, and the night with him ---
  await a.evaluate(async () => { const L = window.lab; await L.wakeNights(); L.nights.call(L.walker.feet, L.walker.yaw); });
  const t0 = Date.now();
  const drawnB = await b.waitForFunction(() => window.lab.nights?.puppeted, null, { timeout: 150000 }).then(() => true, () => false);
  ok(drawnB, "the friend's page wakes him and draws him", `${((Date.now() - t0) / 1000).toFixed(1)} s after the call`);
  await a.waitForFunction(() => window.lab.nights.entity.alive, null, { timeout: 60000 }).catch(() => {});
  await b.waitForFunction(() => window.lab.nights.entity.alive, null, { timeout: 20000 }).catch(() => {});
  await wait(a, 1500);
  let A = await night(a), B = await night(b);
  ok(B.phase === 'fight' && B.alive && B.listed && B.band, "his fight on the host's page is his fight on the friend's: among its entities, his band up", JSON.stringify(B));
  ok(B.k > 0.3 && Math.abs(B.k - A.k) < 0.25, "and the night is down over the friend's meadow as over the host's", `host ${A.k}, friend ${B.k}`);
  await look(a); await look(b); await wait(a, 300);
  console.log('     ', await shot(a, 'host-1-called'), await shot(b, 'friend-1-called'));

  // --- moving, as the host's page has him ---
  const gaps = []; let went = 0, last = null;
  for (let i = 0; i < 20; i++) { const [x, y] = await Promise.all([night(a), night(b)]); if (last) went += Math.hypot(y.x - last.x, y.z - last.z); gaps.push(Math.hypot(x.x - y.x, x.z - y.z)); last = y; await wait(a, 300); }
  ok(went > 1 && pct(gaps, 0.5) < 2 && pct(gaps, 0.9) < 8, "he moves on the friend's page as on the host's", `went ${went.toFixed(1)} m; median ${pct(gaps, 0.5).toFixed(2)} m, 90% ${pct(gaps, 0.9).toFixed(2)} m apart`);

  // --- the friend's spell hurts him, once ---
  await a.evaluate(() => { const L = window.lab, e = L.nights.entity, t = e.takes; window.__hits = []; e.takes = (h) => { if (h.from === L.sandboxFriend.entity) window.__hits.push({ kind: h.kind, a: Math.round(h.amount), precise: Boolean(h.precise) }); t(h); }; });
  const lifeA0 = (await night(a)).life;
  const reached = await b.evaluate(() => { const L = window.lab, e = L.nights.entity; return L.entities.harm({ kind: 'blast', at: e.aim(), r: 2, amount: 300, from: 'player', falloff: false }).length; });
  await wait(a, 1500);
  const hits = await a.evaluate(() => window.__hits);
  const lifeA1 = (await night(a)).life, lifeB1 = (await night(b)).life;
  ok(reached === 1 && hits.length === 1 && lifeA1 < lifeA0, "a blow of the friend's on him is counted on the host's page, once", `${JSON.stringify(hits)}; life ${lifeA0} to ${lifeA1}`);
  ok(Math.abs(lifeB1 - lifeA1) < 0.01, "and the friend's page shows the life the host's has", `${lifeB1} / ${lifeA1}`);

  // --- his blows hurt the friend, on their page ---
  await a.evaluate(() => { const L = window.lab, fe = L.sandboxFriend.entity, t = fe.takes; window.__toFriend = []; fe.takes = (h) => { if (h?.from === L.nights.entity) window.__toFriend.push({ kind: h.kind, a: +(h.amount ?? 0).toFixed(1), move: h.move }); return t(h); }; });
  await b.evaluate(() => { const L = window.lab, e = L.nights.entity; L.summoner.clear?.(); window.__hurtN = L.summoner.hits; window.__life0 = L.summoner.life; L.walker.place(e.pos.x + 5, e.pos.z + 2, Math.atan2(-5, -2)); });
  await a.evaluate(() => { const L = window.lab, e = L.nights.entity; L.walker.place(e.pos.x - 150, e.pos.z - 150, Math.atan2(150, 150)); });
  const hurt = await b.waitForFunction(() => window.lab.summoner.hits > window.__hurtN, null, { timeout: 60000 }).then(() => true, () => false);
  await look(b); await look(a);
  console.log('     ', await shot(b, 'friend-2-struck'), await shot(a, 'host-2-struck'));
  const toFriend = await a.evaluate(() => window.__toFriend);
  const fl = await b.evaluate(() => ({ hits: window.lab.summoner.hits - window.__hurtN, lost: +(window.__life0 - window.lab.summoner.life).toFixed(1) }));
  ok(hurt && toFriend.length > 0, 'he goes for the friend, and his blows land on their page', `${JSON.stringify(toFriend.slice(0, 3))}; friend: ${JSON.stringify(fl)}`);

  // --- beaten: he falls on both pages, and the day comes back on both ---
  await a.evaluate(() => { const L = window.lab; for (let i = 0; i < 30 && L.nights.phase === 'fight'; i++) { if (L.nights.entity.alive) L.nights.entity.takes({ kind: 'blast', amount: 2000, from: L.summoner }); } });
  await a.waitForFunction(() => window.lab.nights.phase !== 'fight', null, { timeout: 30000 }).catch(() => {});
  await wait(b, 2500); await look(b);
  console.log('     ', await shot(b, 'friend-3-falls'), await shot(a, 'host-3-falls'));
  await a.waitForFunction(() => window.lab.nights.phase === 'idle', null, { timeout: 40000 }).catch(() => {});
  await wait(b, 2000);
  A = await night(a); B = await night(b);
  ok(A.phase === 'idle' && B.phase === 'idle' && !B.puppet && !B.listed && !B.band && A.k === 0 && B.k === 0, 'beaten, he is gone from both pages, and the day is back on both', JSON.stringify({ host: A, friend: B }));
  console.log('     ', await shot(b, 'friend-4-day'), await shot(a, 'host-4-day'));

  // --- called again, then sent away (R): gone from both, no night left ---
  await b.evaluate(() => window.lab.sandboxFriend.teleportToFriend()); await wait(b, 600);
  await a.evaluate(() => { const L = window.lab; L.nights.call(L.walker.feet, L.walker.yaw); });
  const again = await b.waitForFunction(() => window.lab.nights.puppeted && window.lab.nights.night.k > 0.2, null, { timeout: 30000 }).then(() => true, () => false);
  ok(again, "called again, he and his night are on the friend's page again");
  await a.evaluate(() => window.lab.resetMeadow());
  await wait(b, 2000);
  B = await night(b); A = await night(a);
  ok(!B.puppet && B.phase === 'idle' && !B.listed && B.k === 0 && A.k === 0, "sent away on the host's page (R), he and his night are gone from the friend's", JSON.stringify(B));

  // --- the friend leaves; another comes in while he is up, and gets him; the host leaves, and he goes ---
  await a.evaluate(() => { const L = window.lab; L.nights.call(L.walker.feet, L.walker.yaw); });
  await wait(a, 1500);
  await b.close(); await wait(a, 4000);
  A = await night(a);
  ok(A.phase === 'fight' && !A.puppet, "the friend gone, the host's Erebus fights on", JSON.stringify(A));
  const c = await open(3, `&room=${code}`);
  ok(await joined(c), 'a friend comes in while he is up');
  if (!(await c.evaluate(() => document.getElementById('lobby').hidden))) await c.keyboard.press('KeyP');
  const got = await c.waitForFunction(() => window.lab.nights?.puppeted, null, { timeout: 150000 }).then(() => true, () => false);
  await c.evaluate(() => window.lab.sandboxFriend.teleportToFriend()); await wait(c, 1500); await look(c);
  console.log('     ', await shot(c, 'late-1-joined'));
  ok(got, 'and gets him, where he is', JSON.stringify(await night(c)));
  await a.close(); await wait(c, 7000);
  const C = await night(c);
  ok(!C.puppet && C.phase === 'idle' && !C.listed && C.k === 0, "the host gone, he and his night are gone from the friend's page", JSON.stringify(C));
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
} catch (e) { ok(false, 'the check ran to its end', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close().catch(() => {}); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
