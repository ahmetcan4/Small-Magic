// A boss in a meadow shared with a friend (src/sandbox-boss-sync.js), against Patch's own rooms: the host calls Orvane; the
// friend's page draws him where he is, moving and fighting; the friend's spell hurts him, counted once on the host's page;
// his blow hurts the friend in Co-op; his defeat, and his being sent away, clear both pages; the friend who comes in while
// he is up gets him, and the host gone, he goes from the friend's page too. No page errors.
// npm run build, then `pch dev oddava/small-magic dist --port 5693 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/sandbox-boss-check.mjs [http://localhost:5693/] [outdir]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5693/', out = resolve(process.argv[3] ?? 'shots/work/friend-boss'); mkdirSync(out, { recursive: true });
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
const errors = [], browsers = [];
const open = async (n, more = '') => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 200)}`); });
  await p.goto(`${base}?nopad&nomusic&q=low&test=${n}${more}`); await p.waitForFunction(() => window.lab?.ready);
  return p;
};
const shot = async (p, name) => { await p.screenshot({ path: join(out, `${name}.png`) }); return join(out, `${name}.png`); };
const wait = (p, ms) => p.waitForTimeout(ms);
// (the King on a page: the first's phase, life, where; whether it is drawn from the other page)
const king = (p) => p.evaluate(() => { const K = window.lab.kings.first, e = K.entity; return { phase: K.phase, life: +K.life.toFixed(4), puppet: K.puppeted, alive: e.alive, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), yaw: 0, move: K.snap?.().mv?.[0] ?? null, listed: window.lab.entities.list.includes(e), shown: Boolean(K.figure?.visible) }; });
// (the eye turned on him, from a little way off)
const look = (p) => p.evaluate(() => { const L = window.lab, e = L.kings.first.entity; L.walker.yaw = Math.atan2(e.pos.x - L.walker.feet.x, e.pos.z - L.walker.feet.z); L.walker.pitch = -0.12; });
const join2 = async (p) => p.waitForFunction(() => window.lab.sandboxNet?.connected && window.lab.kings?.first?.ready, null, { timeout: 90000 }).then(() => true, () => false);
try {
  const a = await open(1);
  await choose(a, 'sbfriend'); await wait(a, 300); await choose(a, 'sb-host');
  const code = await (await a.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue();
  const b = await open(2, `&room=${code}`);
  ok(await join2(b) && await join2(a), `the friend comes in by the link (${code}), and the King is ready on both pages`);
  for (const p of [a, b]) if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP');
  console.log('     host page:', await a.evaluate(() => `${document.body.className} lobby ${document.getElementById('lobby').hidden ? 'shut' : 'open'}`));
  for (const p of [a, b]) await p.evaluate(() => { if (document.getElementById('lobby').hidden) document.body.classList.remove('blurred', 'menued'); });
  // (the friend stands near the host: a little to the side)
  await b.evaluate(() => { const L = window.lab, f = L.sandboxFriend; f.teleportToFriend(); });
  await wait(a, 800);

  // --- the host calls him (his entrance and all) ---
  await a.evaluate(() => { const L = window.lab; L.kings.summon(L.walker.feet, L.walker.yaw); });
  await b.waitForFunction(() => window.lab.kings.first.puppeted, null, { timeout: 15000 }).catch(() => {});
  let A = await king(a), B = await king(b);
  ok(B.puppet && B.shown, 'the friend\'s page draws him as soon as he is called', JSON.stringify({ host: A.phase, friend: B.phase }));
  await a.waitForFunction(() => window.lab.kings.first.phase === 'fight', null, { timeout: 30000 });
  await wait(a, 1500);
  A = await king(a); B = await king(b);
  ok(B.phase === 'fight' && B.alive && B.listed, 'his fight on the host\'s page is his fight on the friend\'s', JSON.stringify(B));
  const gap = Math.hypot(A.x - B.x, A.z - B.z);
  ok(gap < 3, 'he stands at the same place on both pages', `${gap.toFixed(2)} m apart`);
  await look(a); await look(b); await wait(a, 300);
  console.log('     ', await shot(a, 'host-1-called'), await shot(b, 'friend-1-called'));

  // --- moving and fighting, as the host's page has him ---
  const seen = { moves: new Set(), went: 0, gaps: [] };
  let last = null;
  for (let i = 0; i < 24; i++) {
    const [ka, kb] = await Promise.all([king(a), king(b)]);
    if (kb.move) seen.moves.add(kb.move);
    if (last) seen.went += Math.hypot(kb.x - last.x, kb.z - last.z);
    seen.gaps.push(Math.hypot(ka.x - kb.x, ka.z - kb.z)); last = kb;
    if (i === 12) { await look(a); await look(b); console.log('     ', await shot(a, 'host-2-fight'), await shot(b, 'friend-2-fight')); }
    await wait(a, 350);
  }
  const pct = (l, q) => { const x = [...l].sort((m, n) => m - n); return x[Math.min(x.length - 1, Math.floor(q * x.length))]; };
  const mid = pct(seen.gaps, 0.5), p90 = pct(seen.gaps, 0.9);
  ok(seen.went > 1 && seen.moves.size >= 1, 'on the friend\'s page he moves, and his body plays his moves', `went ${seen.went.toFixed(1)} m; moves ${[...seen.moves].join(' ')}`);
  ok(mid < 1.5 && p90 < 6, "and keeps to where he is on the host's page (what a page hears of him is 300-400 ms old through Patch's room: in a blink or a dive that is metres)", `median ${mid.toFixed(2)} m, 90% ${p90.toFixed(2)} m, worst ${Math.max(...seen.gaps).toFixed(2)} m`);

  // --- the friend's spell hurts him, once ---
  await a.evaluate(() => { const L = window.lab, e = L.kings.first.entity, t = e.takes; window.__hits = 0; window.__took = 0; e.takes = (h) => { if (h.from === L.sandboxFriend.entity) { window.__hits++; window.__took += h.amount; } t(h); }; });
  const lifeA0 = (await king(a)).life;
  const reached = await b.evaluate(() => { const L = window.lab, e = L.kings.first.entity; return L.entities.harm({ kind: 'blast', at: e.pos.clone().setY(e.pos.y + 1.5), r: 1, amount: 260, from: 'player', falloff: false }).length; });
  await wait(a, 1200);
  let hits = await a.evaluate(() => [window.__hits, window.__took]);
  const lifeA1 = (await king(a)).life, lifeB1 = (await king(b)).life;
  ok(reached === 1 && hits[0] === 1 && lifeA1 < lifeA0, 'a blow of the friend\'s on him is counted on the host\'s page, once', `${hits[0]} hit of ${hits[1]}; life ${lifeA0} to ${lifeA1}`);
  ok(Math.abs(lifeB1 - lifeA1) < 0.02, 'and the friend\'s page shows the life the host\'s has', `${lifeB1} / ${lifeA1}`);
  // (and real fire, thrown at him by the friend)
  const lifeA2 = (await king(a)).life;
  for (let i = 0; i < 8; i++) {
    await b.evaluate(() => { const L = window.lab, e = L.kings.first.entity; const dx = e.pos.x - L.walker.feet.x, dz = e.pos.z - L.walker.feet.z; L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = -Math.atan2(e.pos.y + 2.4 - (L.walker.feet.y + 1.6), Math.hypot(dx, dz)) * 0.6; L.spells.select(L.keyIndex('fire')); L.spells.press(); });
    await wait(b, 250); await b.evaluate(() => window.lab.spells.release()); await wait(b, 450);
  }
  await wait(a, 800);
  hits = await a.evaluate(() => [window.__hits, window.__took]);
  const lifeA3 = (await king(a)).life;
  console.log('     ', await shot(b, 'friend-3-fire'), await shot(a, 'host-3-fire'));
  ok(hits[0] > 1 && lifeA3 < lifeA2, 'the friend\'s fire hurts him on the host\'s page', `${hits[0] - 1} more hits; life ${lifeA2} to ${lifeA3}`);

  // --- his blow hurts the friend, in Co-op ---
  const co = await a.evaluate(() => !window.lab.sandboxFriend.pvp);
  const fl0 = await b.evaluate(() => window.lab.summoner.life);
  await b.evaluate(() => { window.lab.summoner.clear?.(); });
  await wait(b, 700);
  const fl1 = await b.evaluate(() => window.lab.summoner.life);
  await a.evaluate(() => { const L = window.lab; L.kings.test.strike(L.sandboxFriend.entity, 'kick', [12, 140, 80], { push: 6, lift: 2 }); });
  await wait(b, 1200);
  const fl2 = await b.evaluate(() => window.lab.summoner.life);
  ok(co && fl2 < fl1, 'his blow on the friend\'s wizard hurts them, in Co-op', `life ${fl0} -> ${fl1} -> ${fl2}`);
  // (and left to it: he fights whoever is there; a minute of it at most, and the friend struck by him on their own page)
  await b.evaluate(() => { const L = window.lab, e = L.kings.first.entity; L.walker.place(e.pos.x + 3, e.pos.z + 3, Math.atan2(-3, -3)); window.__hurtN = L.summoner.hits; });
  await a.evaluate(() => { const L = window.lab, e = L.kings.first.entity; L.walker.place(e.pos.x - 26, e.pos.z - 26, Math.atan2(26, 26)); });
  const hurtNow = await b.waitForFunction(() => window.lab.summoner.hits > window.__hurtN, null, { timeout: 40000 }).then(() => true, () => false);
  await look(b); await look(a);
  console.log('     ', await shot(b, 'friend-4-struck'), await shot(a, 'host-4-struck'));
  ok(hurtNow, 'left to it, he goes for the friend and his blows land on their page', await b.evaluate(() => `${window.lab.summoner.hits - window.__hurtN} hits, life ${window.lab.summoner.life.toFixed(0)}`));

  // --- defeated: gone from both pages ---
  await a.evaluate(() => { window.lab.kings.life = 0.01; window.lab.kings.test.take({ kind: 'blast', amount: 9999, from: 'player' }); });
  await wait(a, 1500);
  console.log('     ', await shot(b, 'friend-5-defeat'), await shot(a, 'host-5-defeat'));
  await a.waitForFunction(() => window.lab.kings.first.phase === 'idle', null, { timeout: 30000 }).catch(() => {});
  await wait(b, 1500);
  A = await king(a); B = await king(b);
  const bossUiB = await b.evaluate(() => [...document.querySelectorAll('[class*="boss"],[id*="boss"]')].filter((el) => el.offsetParent && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).opacity !== '0' && el.getBoundingClientRect().height > 2).map((el) => el.id || el.className).slice(0, 4));
  ok(A.phase === 'idle' && B.phase === 'idle' && !B.puppet && !B.shown && !B.listed, 'defeated, he is gone from both pages', JSON.stringify({ host: A.phase, friend: B }));
  ok(bossUiB.length === 0, 'and nothing of his is left up on the friend\'s page', JSON.stringify(bossUiB));
  console.log('     ', await shot(b, 'friend-6-after'), await shot(a, 'host-6-after'));

  // --- called again, then sent away (the meadow put back): gone from both ---
  await a.evaluate(() => { const L = window.lab; L.kings.summon(L.walker.feet, L.walker.yaw, { skip: true }); });
  await b.waitForFunction(() => window.lab.kings.first.puppeted && window.lab.kings.first.phase === 'fight', null, { timeout: 15000 }).catch(() => {});
  ok((await king(b)).puppet, 'called again (at once), he is on the friend\'s page again');
  await a.evaluate(() => window.lab.resetMeadow());
  await wait(b, 1500);
  B = await king(b);
  ok(!B.puppet && B.phase === 'idle' && !B.shown, 'sent away on the host\'s page, he is gone from the friend\'s', JSON.stringify(B));

  // --- Varuun: called on the host's page, drawn on the friend's, struck there and counted here, his blows landing there ---
  const varuun = (p) => p.evaluate(() => { const M = window.lab.mahoraga.wild, e = M.entity; return { phase: M.phase, life: +M.life.toFixed(4), puppet: M.puppeted, alive: e.alive, faction: e.faction, x: +e.pos.x.toFixed(2), z: +e.pos.z.toFixed(2), listed: window.lab.entities.list.includes(e) }; });
  await a.evaluate(() => { const L = window.lab, f = L.walker.feet, y = L.walker.yaw; L.mahoraga.wild.trial(new L.THREE.Vector3(f.x + Math.sin(y) * 14, 0, f.z + Math.cos(y) * 14), y + Math.PI); });
  const vGot = await b.waitForFunction(() => window.lab.mahoraga.wild.puppeted && window.lab.mahoraga.wild.entity.alive, null, { timeout: 15000 }).then(() => true, () => false);
  await wait(a, 1500);
  let VA = await varuun(a), VB = await varuun(b);
  ok(vGot && VB.phase === 'fight' && VB.faction === 'wild' && VB.listed, "Varuun called on the host's page is on the friend's", JSON.stringify(VB));
  await b.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.place(e.pos.x + 5, e.pos.z + 5, Math.atan2(-5, -5)); });
  await a.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.place(e.pos.x - 30, e.pos.z - 30, Math.atan2(30, 30)); });
  const vSeen = { went: 0, gaps: [] }; let vLast = null;
  for (let i = 0; i < 16; i++) { const [x, y] = await Promise.all([varuun(a), varuun(b)]); if (vLast) vSeen.went += Math.hypot(y.x - vLast.x, y.z - vLast.z); vSeen.gaps.push(Math.hypot(x.x - y.x, x.z - y.z)); vLast = y; await wait(a, 300); }
  ok(vSeen.went > 1 && pct(vSeen.gaps, 0.5) < 1.5 && pct(vSeen.gaps, 0.9) < 6, "he moves on the friend's page as on the host's", `went ${vSeen.went.toFixed(1)} m; median ${pct(vSeen.gaps, 0.5).toFixed(2)} m, 90% ${pct(vSeen.gaps, 0.9).toFixed(2)} m, worst ${Math.max(...vSeen.gaps).toFixed(2)} m apart`);
  await look(b).catch(() => {}); await b.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.yaw = Math.atan2(e.pos.x - L.walker.feet.x, e.pos.z - L.walker.feet.z); L.walker.pitch = -0.15; });
  await a.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.yaw = Math.atan2(e.pos.x - L.walker.feet.x, e.pos.z - L.walker.feet.z); L.walker.pitch = -0.05; });
  console.log('     ', await shot(a, 'host-7-varuun'), await shot(b, 'friend-7-varuun'));
  await a.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity, t = e.takes; window.__vh = 0; e.takes = (h) => { if (h.from === L.sandboxFriend.entity) window.__vh++; t(h); }; });
  const vl0 = (await varuun(a)).life;
  await b.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.entities.harm({ kind: 'blow', at: e.pos.clone().setY(e.pos.y + 2), r: 1.5, amount: 60, push: 3, from: 'player', falloff: false }); });
  await wait(a, 1200);
  const vh = await a.evaluate(() => window.__vh), vl1 = (await varuun(a)).life, vlB = (await varuun(b)).life;
  ok(vh === 1 && vl1 < vl0 && Math.abs(vlB - vl1) < 0.02, "a blow of the friend's on Varuun is counted on the host's page, once, and shown on both", `${vh} hit; life ${vl0} to ${vl1} (friend shows ${vlB})`);
  await b.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.summoner.clear?.(); window.__vHurt = L.summoner.hits; L.walker.place(e.pos.x + 4, e.pos.z + 4, Math.atan2(-4, -4)); });
  await a.evaluate(() => { const L = window.lab, e = L.mahoraga.wild.entity; L.walker.place(e.pos.x - 30, e.pos.z - 30, Math.atan2(30, 30)); });
  const vHurt = await b.waitForFunction(() => window.lab.summoner.hits > window.__vHurt, null, { timeout: 40000 }).then(() => true, () => false);
  console.log('     ', await shot(b, 'friend-8-varuun-struck'));
  console.log('      (host: he hunts', await a.evaluate(() => { const d = window.lab.mahoraga.wild.debug; return `${d.prey} · ${d.state} · act ${d.act} · life ${d.life.toFixed(2)})`; }));
  ok(vHurt, 'he goes for the friend, and his blows land on their page', await b.evaluate(() => `life ${window.lab.summoner.life.toFixed(0)}`));
  await a.evaluate(() => window.lab.resetMeadow());
  await wait(b, 1500);
  VB = await varuun(b);
  ok(!VB.puppet && VB.phase === 'idle' && !VB.listed, "sent away, he is gone from the friend's page", JSON.stringify(VB));
  void VA;

  // --- the friend leaves; another comes in while he is up, and gets him; the host leaves, and he goes ---
  await a.evaluate(() => { const L = window.lab; L.kings.summon(L.walker.feet, L.walker.yaw, { skip: true }); });
  await wait(a, 800);
  await b.close(); await wait(a, 4000);
  A = await king(a);
  ok(A.phase === 'fight' && !A.puppet, 'the friend gone, the host\'s King fights on', JSON.stringify(A));
  const c = await open(2, `&room=${code}`);
  ok(await join2(c), 'a friend comes in while he is up');
  for (const p of [c]) if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP');
  const got = await c.waitForFunction(() => window.lab.kings.first.puppeted && window.lab.kings.first.phase === 'fight', null, { timeout: 20000 }).then(() => true, () => false);
  await c.evaluate(() => window.lab.sandboxFriend.teleportToFriend()); await wait(c, 1000); await look(c);
  console.log('     ', await shot(c, 'late-1-joined'));
  ok(got, 'and gets him, where he is', JSON.stringify(await king(c)));
  await a.close(); await wait(c, 6000);
  const C = await king(c);
  ok(!C.puppet && C.phase === 'idle' && !C.shown && !C.listed, 'the host gone, he is gone from the friend\'s page', JSON.stringify(C));
  console.log('     ', await shot(c, 'late-2-host-gone'));
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
} catch (e) { ok(false, 'the check ran to its end', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close().catch(() => {}); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
