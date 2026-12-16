// The friend sees the host's great spells as they are (sandbox-far.js): two players in one sandbox, against Patch's own
// rooms; the host casts Time Stop, Nova Within, Explosion, Singularity and Tornado, and on the friend's page each is
// the real spell, where the host cast it (and Time Stop stops the friend's world too, and is let go when the host does).
// npm run build, then `pch dev oddava/small-magic dist --port 5691 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/sandbox-far-check.mjs [http://localhost:5691/] [outdir]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5691/', out = resolve(process.argv[3] ?? 'shots/work/far'); mkdirSync(out, { recursive: true });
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
const shut = async (p) => { if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP'); await p.waitForFunction(() => document.getElementById('lobby').hidden); };
const shot = async (a, b, name) => { await a.screenshot({ path: join(out, `host-${name}.png`) }); await b.screenshot({ path: join(out, `friend-${name}.png`) }); };
// (the friend's page: what of the host's it is playing)
const theirs = (b) => b.evaluate(() => { const F = window.lab.sbFar, M = F?.made; return { says: F?.theyPlay, time: window.lab.time.phase, farOn: window.lab.time.farOn, atomic: M?.atomic?.phase, blast: M?.blast?.phase, hole: M?.hole?.phase, twister: M?.twister?.phase }; });
const hold = async (p, ms) => { await p.mouse.move(640, 330); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); };
const pick = async (p, key) => { const n = ['fire', 'frost', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic'].indexOf(key) + 1; await p.keyboard.press(`Digit${n}`); await p.waitForTimeout(300); return p.evaluate(() => window.lab.spells.cast?.key); };
try {
  const a = await open(1);
  await choose(a, 'sbfriend'); await a.waitForTimeout(300); await choose(a, 'sb-host');
  const code = await (await a.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue();
  const b = await open(2, `&room=${code}`);
  const here = await b.waitForFunction(() => !document.body.classList.contains('covered') && !window.lab.duel, null, { timeout: 60000 }).then(() => true, () => false);
  ok(here, `the friend comes in by the link (${code})`);
  await a.waitForTimeout(3000); await shut(a); await shut(b);
  // (the friend a little off to the side of the host, and both looking out the same way, over where the host casts)
  await b.evaluate(() => { const L = window.lab, F = L.sbFar; void F; });
  const hostAt = await a.evaluate(() => { const w = window.lab.walker; return { x: w.feet.x, z: w.feet.z, yaw: w.yaw }; });
  await b.evaluate((h) => { const w = window.lab.walker, x = h.x - Math.cos(h.yaw) * 6 - Math.sin(h.yaw) * 6, z = h.z + Math.sin(h.yaw) * 6 - Math.cos(h.yaw) * 6; w.place(x, z, h.yaw); }, hostAt);
  await a.mouse.click(640, 360); await b.mouse.click(640, 360); await a.waitForTimeout(1500);
  const said = await theirs(b);
  ok(said.says === true, 'the host says its spells so (sb:far hi)', JSON.stringify(said));

  // ---- Time Stop ----
  ok(await pick(a, 'time') === 'time', 'the host takes Time Stop');
  await a.mouse.down(); await a.waitForTimeout(100); await a.mouse.up(); await a.waitForTimeout(2200);
  // (the friend's own is called in over the same seconds, counted in its own frames: waited for, not timed)
  await b.waitForFunction(() => window.lab.time.phase !== 'idle', null, { timeout: 8000 }).catch(() => {});
  const t1 = await theirs(b), mine = await a.evaluate(() => ({ phase: window.lab.time.phase, farOn: window.lab.time.farOn }));
  ok(mine.phase !== 'idle' && !mine.farOn, "the host's time is stopped, by the host", JSON.stringify(mine));
  ok(t1.time !== 'idle' && t1.farOn, "the friend's is stopped too, by the host", JSON.stringify(t1));
  await shot(a, b, 'time');
  // (the friend's own press does not let it go)
  await b.keyboard.press('Digit6'); await b.waitForTimeout(200); await b.mouse.down(); await b.waitForTimeout(100); await b.mouse.up(); await b.waitForTimeout(600);
  ok((await theirs(b)).time !== 'idle', "the friend's own press does not let the host's stop go");
  await a.mouse.down(); await a.waitForTimeout(100); await a.mouse.up(); await a.waitForTimeout(2500);
  const t2 = await theirs(b);
  ok(t2.time === 'idle' && !t2.farOn, 'let go by the host, it goes on for the friend too', JSON.stringify(t2));
  ok((await a.evaluate(() => window.lab.time.phase)) === 'idle', "the host's own goes on (not said back to it)");
  await b.keyboard.press('Digit1'); await b.waitForTimeout(300);

  // ---- Nova Within ----
  ok(await pick(a, 'atomic') === 'atomic', 'the host takes Nova Within');
  await a.mouse.move(640, 330); await a.mouse.down(); await a.waitForTimeout(1500);
  ok((await theirs(b)).atomic === 'gather', "the friend sees it drawn in", JSON.stringify(await theirs(b)));
  await a.waitForTimeout(2000); await a.mouse.up(); await a.waitForTimeout(1500);
  const n1 = await theirs(b);
  ok(n1.atomic === 'boom', 'and let go: the dome, on the friend’s page', JSON.stringify(n1));
  await shot(a, b, 'nova'); await a.waitForTimeout(7000);

  // ---- Explosion ----
  ok(await pick(a, 'explosion') === 'explosion', 'the host takes Explosion');
  await a.mouse.move(640, 330); await a.mouse.down(); await a.waitForTimeout(1500);
  ok((await theirs(b)).blast === 'gather', 'the friend sees its circles gather', JSON.stringify(await theirs(b)));
  await a.waitForTimeout(3700); await a.mouse.up(); await a.waitForTimeout(1300);
  const e1 = await theirs(b);
  ok(e1.blast === 'fall' || e1.blast === 'boom', 'and fall', JSON.stringify(e1));
  await a.waitForTimeout(600); await shot(a, b, 'explosion'); await a.waitForTimeout(3000);

  // ---- Singularity ----
  ok(await pick(a, 'singularity') === 'singularity', 'the host takes Singularity');
  await a.mouse.move(640, 330); await a.mouse.down(); await a.waitForTimeout(1600);
  const s1 = await theirs(b);
  ok(s1.hole === 'open', 'the friend sees the black hole open', JSON.stringify(s1));
  await shot(a, b, 'singularity'); await a.mouse.up(); await a.waitForTimeout(800);
  ok((await theirs(b)).hole !== 'open', 'and let go when the host does', JSON.stringify(await theirs(b)));
  await a.waitForTimeout(3000);

  // ---- Tornado ----
  ok(await pick(a, 'tornado') === 'tornado', 'the host takes Tornado');
  await a.mouse.move(640, 330); await a.mouse.down(); await a.waitForTimeout(1200); await a.mouse.move(760, 330, { steps: 10 }); await a.waitForTimeout(1600);
  const w1 = await theirs(b), far = await Promise.all([a, b].map((p) => p.evaluate(() => null)));
  void far;
  const bases = await Promise.all([a.evaluate(() => { const t = window.lab.twister ?? null; return t ? [t.base.x, t.base.z] : null; }), b.evaluate(() => { const t = window.lab.sbFar.made.twister; return [t.base.x, t.base.z]; })]);
  ok(w1.twister && w1.twister !== 'idle', 'the friend sees the whirlwind', JSON.stringify(w1));
  if (bases[0]) ok(Math.hypot(bases[0][0] - bases[1][0], bases[0][1] - bases[1][1]) < 4, 'where the host leads it', JSON.stringify(bases));
  await shot(a, b, 'tornado'); await a.mouse.up(); await a.waitForTimeout(2500);
  ok(['lift', 'idle'].includes((await theirs(b)).twister), 'and let go when the host does', JSON.stringify(await theirs(b)));

  ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
} catch (e) { ok(false, 'the check ran to its end', e.message.slice(0, 400)); } finally { for (const b of browsers) await b.close(); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
