// What the game does with the room Patch says it was opened with (patch.getLaunch()): an invite link's, or the room this
// tab was in before a reload. Only a live invite may move the player anywhere; anything else is the main menu, left
// alone. Against Patch's own rooms: npm run build, then `pch dev oddava/small-magic dist --port 5674 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/launch-room-check.mjs [http://localhost:5674/]
// (each player has a browser of their own: two WebGPU pages in one headless Chrome can stop each other)
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5674/';
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
const errors = [], browsers = [];
const player = async (n) => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }); ctx.setDefaultTimeout(120000);
  const tab = async () => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
    return p;
  };
  const open = (p, more = '') => p.goto(`${base}?nopad&nomusic&q=low&test=${n}${more}`);
  return { tab, open };
};
const ready = (p) => p.waitForFunction(() => window.lab?.ready);
const now = (p) => p.evaluate(async () => ({ search: location.search, launch: (await window.patch.getLaunch())?.room ?? null, duel: Boolean(window.lab?.duel), phase: window.lab?.net?.state.phase ?? null, covered: document.body.classList.contains('covered'), menu: document.querySelector('#lobby h2, #lobby .t')?.textContent ?? document.querySelector('#lobby')?.textContent?.slice(0, 40) }));
// (left alone some seconds after it is ready: it must still be the main menu, and never have gone anywhere)
const atRest = async (p, what) => {
  let went = 0; const count = (f) => { if (f === p.mainFrame()) went++; }; p.on('framenavigated', count);
  await ready(p); await p.waitForTimeout(7000); p.off('framenavigated', count);
  await ready(p); const s = await now(p);
  ok(!s.duel && s.covered && went <= 1 && !['joining', 'waiting', 'playing'].includes(s.phase), what, JSON.stringify({ ...s, went }));
};
const hostDuel = async (p) => { await choose(p, 'friend'); await p.waitForFunction(() => window.lab?.net?.state.phase === 'waiting'); return p.evaluate(() => window.lab.net.state.code); };
const hostMeadow = async (p) => { await choose(p, 'sbfriend'); await p.waitForTimeout(300); await choose(p, 'sb-host'); return (await p.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue(); };
try {
  const A = await player(1), B = await player(2);
  let a = await A.tab();
  await A.open(a); await atRest(a, 'a plain open stays at the main menu');
  // the tab made a duel room and was reloaded, or the game was opened again in it
  const c1 = await hostDuel(a);
  await a.reload(); await atRest(a, `reloaded while waiting in a room of its own (${c1}): the main menu`);
  const c2 = await hostDuel(a);
  await A.open(a); await atRest(a, `the game opened again in a tab that had a room (${c2}): the main menu`);
  // and from quick match
  await choose(a, 'quick'); await a.waitForFunction(() => window.lab?.net?.state.phase === 'waiting');
  await a.reload(); await atRest(a, 'reloaded while looking for a quick match: the main menu');
  // a real invite to a duel
  const c3 = await hostDuel(a), b = await B.tab();
  await B.open(b, `&room=${c3}`);
  const met = await Promise.all([a, b].map((p) => p.waitForFunction(() => window.lab?.net?.state.phase === 'playing', null, { timeout: 90000 }).then(() => true, () => false)));
  ok(met.every(Boolean), `a live duel invite (${c3}) puts the two in a duel`, JSON.stringify([await now(a), await now(b)]));
  await b.reload(); await atRest(b, 'the invited player reloads during the duel: the main menu');
  // the same old link in a new tab, its room over
  await a.close(); a = await A.tab();
  const b2 = await B.tab(); await B.open(b2, '&room=ZZZZZZ'); await atRest(b2, 'an invite to a room that is over: the main menu');
  await b2.close(); await b.close();
  // a real invite to a meadow
  await A.open(a); await ready(a);
  const c4 = await hostMeadow(a), b3 = await B.tab();
  await B.open(b3, `&room=${c4}`); await ready(b3);
  const shared = await b3.waitForFunction(() => !document.body.classList.contains('covered') && !window.lab.duel, null, { timeout: 60000 }).then(() => true, () => false);
  ok(shared, `a live Sandbox invite (${c4}) goes into the friend's meadow`, JSON.stringify(await now(b3)));
  await a.reload(); await atRest(a, 'the meadow\'s host reloads: the main menu');
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '));
} catch (e) { ok(false, 'the check ran to its end', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close(); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
