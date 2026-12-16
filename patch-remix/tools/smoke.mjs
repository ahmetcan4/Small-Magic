// The smoke run: does the built game load and play without a single error? About a minute, headless and muted.
//   1 the plain page, loaded from nothing: the main menu comes up; Sandbox; each of the 9 spells it starts with, cast;
//     and Blue (lodestar), taken up from off the bar, held, let go, and the meadow put back (R)
//   2 ?boss=orvane: Boss Mode loads, the fight begins and he arrives
//   2b ?boss=erebus&level=easy: his own load, his own body (the mesh 'Erebus', not blendi's people/brute.glb), and he arrives
//   3 ?duel&then=practise: the duel loads and the practice fight starts
//   4 ?sandbox&tickfail: an error thrown in every frame shows the "Something went wrong" message; R takes it away
// Fails on any console error, page error, or request answered 404 (the known warning that WebGPU's powerPreference
// is ignored on Windows is a warning, and let be). Serves dist/ itself (`npm run build` first).
// Takes the machine-wide Chrome lock (C:\Users\Oddava\Projects\.chrome-lock, a folder: mkdir is atomic): waits for it,
// trying every 5 s for up to 10 minutes; one older than 15 minutes is stale and taken. Let go of however this ends.
//   node tools/smoke.mjs [--shots <dir>] [--fresh] [--headed]
//   --fresh: a new browser profile (no shader cache: a first visit's load, ~40 s to the menu on this laptop). By
//            default the profile in the temp folder is kept between runs, so shaders are compiled once (~12 s).
import { createReadStream, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const shots = arg('--shots'), fresh = process.argv.includes('--fresh'), headed = process.argv.includes('--headed');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const LOCK = process.env.CHROME_LOCK ?? 'C:/Users/Oddava/Projects/.chrome-lock';
const T0 = Date.now(), secs = () => ((Date.now() - T0) / 1000).toFixed(1);
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'}  [${secs()} s] ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; return c; };

const dist = resolve(here, 'dist');
if (!existsSync(join(dist, 'index.html'))) { console.log('FAIL  no dist/index.html: npm run build first'); process.exit(1); }

// ---- the lock
let held = false;
const letGo = () => { if (held) { held = false; try { rmSync(LOCK, { recursive: true, force: true }); } catch { /* gone already */ } } };
process.on('exit', letGo);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => { letGo(); process.exit(130); });
async function takeLock() {
  const until = Date.now() + 10 * 60e3;
  for (let said = false; ;) {
    try { mkdirSync(LOCK); held = true; writeFileSync(join(LOCK, 'owner.txt'), `tools/smoke.mjs pid ${process.pid} ${new Date().toISOString()} ${here}\n`); return; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    try { if (Date.now() - statSync(LOCK).mtimeMs > 15 * 60e3) { console.log('the Chrome lock is over 15 minutes old: stale, taken'); rmSync(LOCK, { recursive: true, force: true }); continue; } } catch { continue; }
    if (Date.now() > until) throw new Error('waited 10 minutes for the Chrome lock; someone still holds it');
    if (!said) { console.log(`waiting for the Chrome lock (${LOCK}), every 5 s for up to 10 minutes`); said = true; }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

// ---- dist/, served (no caching), with every 404 noted
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream', '.bin': 'application/octet-stream' };
const missing = [];
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = normalize(join(dist, path));
  if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { missing.push(path); res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// ---- what the page says
const IGNORED = [/powerPreference/i];
const said = [];
let expect = null; // (in part 4, the test's own errors are expected)
function listen(p, part) {
  p.on('pageerror', (e) => said.push(`${part}: pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (IGNORED.some((r) => r.test(t)) || (expect && expect.test(t))) return;
    said.push(`${part}: console.error: ${t.slice(0, 300)}`);
  });
  p.on('response', (r) => { if (r.status() >= 400) said.push(`${part}: ${r.status()} ${r.url()}`); });
  p.on('requestfailed', (r) => { const why = r.failure()?.errorText ?? ''; if (!/ERR_ABORTED/.test(why)) said.push(`${part}: request failed: ${r.url()} ${why}`); });
}
const errorsSince = (n) => said.slice(n);
const poll = async (p, fn, arg, ms, what) => {
  const until = Date.now() + ms;
  for (;;) {
    try { const v = await p.evaluate(fn, arg); if (v) return v; } catch { /* (a navigation in between) */ }
    if (Date.now() > until) throw new Error(`timed out after ${ms / 1000} s: ${what}`);
    await p.waitForTimeout(250);
  }
};
const shot = async (p, name) => { if (shots) { mkdirSync(shots, { recursive: true }); await p.screenshot({ path: join(shots, `${name}.png`) }); } };

await takeLock();
console.log(`[${secs()} s] the Chrome lock taken; dist/ at ${base}`);
const profile = fresh ? join(tmpdir(), `small-magic-smoke-${process.pid}`) : join(tmpdir(), 'small-magic-smoke-profile');
let ctx = null;
// (a hard stop: whatever hangs, the lock is let go well inside the 10 minutes a run may hold it)
const watchdog = setTimeout(() => { console.log(`FAIL  [${secs()} s] the smoke run took over 5 minutes: stopped`); ctx?.close().catch(() => {}); letGo(); process.exit(1); }, 5 * 60e3);
try {
  ctx = await chromium.launchPersistentContext(profile, {
    executablePath: CHROME, headless: !headed, viewport: { width: 1280, height: 720 },
    args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--enable-unsafe-webgpu'],
  });
  // (the profile is kept for its shader cache, not its memory: every page starts as a first visit's would)
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('smoke')) { sessionStorage.setItem('smoke', '1'); for (const k of Object.keys(localStorage)) if (k.startsWith('small-magic')) localStorage.removeItem(k); } });
  const page = async (part) => { const p = await ctx.newPage(); listen(p, part); p.setDefaultTimeout(90000); return p; };

  // ---- 1 the plain page; the menu; Sandbox; the nine spells
  let n = said.length;
  let p = await page('menu+sandbox');
  const t1 = Date.now();
  await p.goto(base);
  await poll(p, () => { const L = document.getElementById('lobby'); return window.lab?.ready && L && !L.hidden && !L.classList.contains('gone') && L.dataset.page === 'main' && Boolean(document.querySelector('#lobby button[data-do="sandbox"]')); }, null, 120000, 'the main menu');
  ok(true, `the plain page's main menu is up in ${((Date.now() - t1) / 1000).toFixed(1)} s${fresh ? ' (a fresh profile)' : ''}`);
  await shot(p, 'smoke-1-menu');
  await p.waitForTimeout(500);
  await p.click('#lobby button[data-do="sandbox"]');
  await poll(p, () => { const L = window.lab, t = document.getElementById('title'); return L?.ready && L.spells && (t.hidden || t.classList.contains('gone')); }, null, 60000, 'the sandbox begun');
  // (a click into it, as a player's first; then the bar it starts with)
  await p.mouse.click(640, 360); await p.waitForTimeout(600);
  const bar = await p.evaluate(() => { const L = window.lab; return L.spells.bar.map((i) => L.spellsList?.[i]?.key ?? null); }).catch(() => null);
  const AS_MADE = ['fire', 'frost', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic'];
  // how each is cast: held this long (ms), then this long to let it play out; 'tap' twice for time; a drag for Cleave
  const HOW = { fire: [700, 900], frost: [900, 500], explosion: [5200, 2500], singularity: [1500, 1200], tornado: [1500, 1200], time: ['tap', 0], cleave: ['drag', 1200], purple: [1500, 1800], atomic: [3500, 2500] };
  for (const [i, key] of AS_MADE.entries()) {
    const before = said.length;
    await p.keyboard.press(`Digit${i + 1}`); await p.waitForTimeout(250);
    const chosen = await p.evaluate(() => window.lab.spells.cast?.key ?? null);
    const [hold, after] = HOW[key];
    await p.mouse.move(640, 330);
    if (hold === 'tap') { await p.mouse.down(); await p.waitForTimeout(100); await p.mouse.up(); await p.waitForTimeout(900); await p.mouse.down(); await p.waitForTimeout(100); await p.mouse.up(); await p.waitForTimeout(600); }
    else if (hold === 'drag') { await p.mouse.move(420, 330); await p.mouse.down(); await p.waitForTimeout(300); await p.mouse.move(860, 400, { steps: 12 }); await p.waitForTimeout(200); await p.mouse.up(); }
    else { await p.mouse.down(); await p.waitForTimeout(hold); await p.mouse.up(); }
    await p.waitForTimeout(after);
    if (['explosion', 'singularity', 'tornado', 'atomic'].includes(key)) { await p.keyboard.press('KeyR'); await p.waitForTimeout(700); }
    ok(chosen === key && said.length === before, `${i + 1} casts ${key}`, chosen !== key ? `(key ${i + 1} chose ${chosen}; bar ${bar})` : errorsSince(before).slice(0, 2).join(' ; '));
  }
  // (Blue, blendi's: not on the bar it starts with, so taken up by its key; held and led a while, let go to burst, then R)
  {
    const before = said.length;
    const blue = await p.evaluate(() => { const L = window.lab, i = L.keyIndex('lodestar'); if (i < 0) return { i }; L.spells.select(i); return { i, key: L.spells.cast?.key ?? null }; });
    await p.waitForTimeout(250);
    const chosen = await p.evaluate(() => window.lab.spells.cast?.key ?? null);
    await p.mouse.move(640, 330); await p.mouse.down(); await p.waitForTimeout(1800);
    await p.mouse.move(700, 320, { steps: 8 }); await p.waitForTimeout(400); await p.mouse.up();
    await p.waitForTimeout(2500);
    await p.keyboard.press('KeyR'); await p.waitForTimeout(900);
    ok(blue.i >= 0 && chosen === 'lodestar' && said.length === before, 'Blue (lodestar): taken up, held, let go, and R', blue.i < 0 ? '(no lodestar in SPELLS)' : chosen !== 'lodestar' ? `(chose ${chosen})` : errorsSince(before).slice(0, 2).join(' ; '));
  }
  await shot(p, 'smoke-1-sandbox');
  ok(said.length === n, 'menu and sandbox: no errors', errorsSince(n).slice(0, 4).join(' ; '));
  await p.close();

  // ---- 2 Boss Mode: Orvane
  n = said.length;
  p = await page('boss=orvane');
  await p.goto(`${base}?boss=orvane`);
  await poll(p, () => window.lab?.ready && Boolean(window.lab.bossFight), null, 120000, 'Boss Mode ready');
  await p.waitForTimeout(800); await p.mouse.click(640, 360);
  await poll(p, () => ['arrive', 'fight'].includes(window.lab.bossFight.phase), null, 60000, 'his arrival');
  await p.waitForTimeout(6000);
  await shot(p, 'smoke-2-orvane');
  ok(said.length === n, '?boss=orvane loads and he arrives, with no errors', errorsSince(n).slice(0, 4).join(' ; '));
  await p.close();

  // ---- 2b Erebus, in his own load, at Easy: his own body, no missing file (blendi's people/brute.glb is asked for only with &body=brute)
  n = said.length;
  const missingBefore = missing.length;
  p = await page('boss=erebus&level=easy');
  await p.goto(`${base}?boss=erebus&level=easy`);
  await poll(p, () => window.lab?.ready && Boolean(window.lab.bossFight), null, 120000, 'Erebus\'s load ready');
  await p.waitForTimeout(800); await p.mouse.click(640, 360);
  await poll(p, () => ['arrive', 'fight'].includes(window.lab.bossFight.phase), null, 60000, 'his arrival');
  const body = await poll(p, () => { const L = window.lab, o = L.erebus && L.scene?.getObjectByName('Erebus'); return o ? { id: L.bossFight.id, level: L.bossFight.level, skinned: Boolean(o.isSkinnedMesh || o.getObjectByProperty?.('isSkinnedMesh', true)) } : null; }, null, 30000, 'his body, the mesh Erebus').catch(() => null);
  await p.waitForTimeout(5000);
  await shot(p, 'smoke-2b-erebus');
  const lost = missing.slice(missingBefore);
  ok(Boolean(body) && body.id === 'erebus' && body.level === 'easy' && body.skinned, '?boss=erebus&level=easy: Erebus in his own body', JSON.stringify(body));
  ok(!lost.length && !errorsSince(n).some((s) => /brute\.glb|\b404\b/.test(s)), 'and no file asked for is missing (no people/brute.glb)', [...new Set(lost)].join(' '));
  ok(said.length === n, '?boss=erebus&level=easy loads and he arrives, with no errors', errorsSince(n).slice(0, 4).join(' ; '));
  await p.close();

  // ---- 3 the duel, practice
  n = said.length;
  p = await page('duel&then=practise');
  await p.goto(`${base}?duel&then=practise`);
  await poll(p, () => window.lab?.ready && window.lab.duel?.game?.phase === 'fight', null, 120000, 'the practice fight');
  await p.waitForTimeout(4000);
  await shot(p, 'smoke-3-duel');
  ok(said.length === n, '?duel&then=practise loads and the fight starts, with no errors', errorsSince(n).slice(0, 4).join(' ; '));
  await p.close();

  // ---- 4 tick()'s guard
  n = said.length;
  p = await page('tickfail');
  const seen = [];
  p.on('console', (m) => { if (m.type() === 'error' && /tickfail/.test(m.text())) seen.push(m.text()); });
  expect = /tick\(\) failed|\?tickfail/;
  await p.goto(`${base}?sandbox&tickfail`);
  await poll(p, () => window.lab?.ready && window.lab.spells, null, 120000, 'the sandbox (tickfail)');
  await p.waitForTimeout(500); await p.mouse.click(640, 360);
  const up = await poll(p, () => { const e = document.getElementById('tick-error'); return e ? { text: e.textContent, errors: Number(e.dataset.errors), size: getComputedStyle(e).fontSize } : null; }, null, 15000, 'the message').catch(() => null);
  await shot(p, 'smoke-4-tick-error');
  ok(Boolean(up) && /Something went wrong\. Press R to reset, or reload\./.test(up.text), 'an error in every frame shows the message', JSON.stringify(up));
  ok(seen.length === 1, 'and the error is in the console, once', `${seen.length} logged: ${seen[0]?.slice(0, 120) ?? ''}`);
  await p.keyboard.press('KeyR');
  const gone = await poll(p, () => !document.getElementById('tick-error'), null, 8000, 'the message gone').then(() => true).catch(() => false);
  const t0 = await p.evaluate(() => window.lab.air.uniforms.uNow.value); await p.waitForTimeout(500);
  const t1b = await p.evaluate(() => window.lab.air.uniforms.uNow.value);
  await shot(p, 'smoke-4-after-r');
  ok(gone && t1b > t0, 'R: the message goes and the game runs on', `uNow ${t0.toFixed(2)} → ${t1b.toFixed(2)}`);
  expect = null;
  ok(said.length === n, 'and nothing else went wrong', errorsSince(n).slice(0, 4).join(' ; '));
  await p.close();
} catch (e) {
  ok(false, 'the run', String(e?.message ?? e).split('\n')[0]);
} finally {
  clearTimeout(watchdog);
  await ctx?.close().catch(() => {});
  letGo();
  server.close();
  if (fresh) rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
if (missing.length) ok(false, 'every file asked for is there', [...new Set(missing)].join(' '));
console.log(`[${secs()} s] ${bad ? `${bad} FAILED` : 'all pass'}${said.length ? `\n  ${[...new Set(said)].slice(0, 12).join('\n  ')}` : ''}`);
process.exit(bad ? 1 : 0);
