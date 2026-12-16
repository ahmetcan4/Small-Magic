// Hand casting (src/hands.js, blendi's; src/hand-switch.js), in the built page, headless:
//   1. off (the plain load, and the sandbox): no camera asked for, and nothing of it fetched (public/hands, MediaPipe, hands.js)
//   2. Settings' Hand casting turned on with Chrome's fake camera: hands.js, its tracker's thread (hands-worker.js,
//      MediaPipe) and the models fetched then, and the page never held still while it starts (no task over 250 ms on
//      its own thread); the tracker sends back what it found; the camera's picture in the corner; turned off: the
//      camera's tracks stopped, the tracker's thread ended, and nothing of it left on the page
//   2b. turned off again while it starts: off at once, the camera let go and the thread ended
//   2c. a tracker that never comes ready (its model held back): Settings says "could not start" after 20 s
//   3. ?hands=fake (no camera): the classifier given made-up joints says what each is; each move begins its spell
//      (point and pinch: the Cleave; fist up: Zeus's Spear; fist low: the Explosion; open hand up: Zenith; a flick:
//      Vermilion; two fingers: the Gaze), and the keys the player chose are left as they were
//   node tools/hands-check.mjs [outdir] [--dist dist]
// Serves dist/ itself on a free port (npm run build first), headless and muted (CHROME names the browser).
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const root = resolve(here, flag('dist', 'dist')), out = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(here, 'shots/work/hands'));
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let bad = 0;
const check = (ok, what, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? `: ${detail}` : ''}`); if (!ok) bad++; };
const HANDS = /\/hands\/|\/assets\/hands-[\w-]+\.js|vision_bundle|tasks-vision/;
// (every page: getUserMedia counted, and the streams it gave kept, to see their tracks stopped; the threads made, and
// whether each was ended; and every task over 50 ms on the page's own thread)
const counted = () => {
  const md = navigator.mediaDevices, real = md?.getUserMedia?.bind(md);
  window.__gum = { asked: 0, streams: [] };
  if (real) md.getUserMedia = async (c) => { window.__gum.asked++; const s = await real(c); window.__gum.streams.push(s); return s; };
  const W = window.Worker; window.__workers = [];
  window.Worker = class extends W { constructor(...a) { super(...a); const me = { url: String(a[0]), ended: false }; window.__workers.push(me); const end = this.terminate.bind(this); this.terminate = () => { me.ended = true; end(); }; } };
  window.__long = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch { /* not here */ }
};
/** The hand tracker's threads, made and ended. */
const threads = (p) => p.evaluate(() => window.__workers.filter((w) => /hands-worker/.test(w.url)).map((w) => (w.ended ? 'ended' : 'running')));
async function open(query, w = 1280, h = 720, route = null) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await ctx.addInitScript(counted);
  if (route) await ctx.route(...route);
  const p = await ctx.newPage(), errs = [], asked = [];
  p.on('pageerror', (e) => errs.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU|leaderboard|AudioContext|GPU stall/i.test(m.text())) errs.push(`console: ${m.text().slice(0, 300)}`); });
  p.on('request', (r) => asked.push(r.url()));
  await p.goto(base + query);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 240000 });
  return { p, errs, asked, ctx };
}
const begin = async (p) => { await p.mouse.click(640, 360); await p.waitForFunction(() => { const t = document.getElementById('title'); return !t || t.hidden || t.classList.contains('gone'); }, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); };

try {
  // ---- 1. off ----
  {
    const { p, errs, asked, ctx } = await open('?sandbox&nopad&nomusic');
    await begin(p);
    const s = await p.evaluate(() => ({ asked: window.__gum.asked, hands: window.lab.hands, value: window.lab.handSwitch?.value, box: Boolean(document.getElementById('hands')), byHand: window.lab.spells.byHand }));
    const fetched = asked.filter((u) => HANDS.test(u));
    check(s.asked === 0, 'off: the camera is never asked for', JSON.stringify(s));
    check(fetched.length === 0, 'off: nothing of Hand casting is fetched (public/hands, hands.js, MediaPipe)', fetched.join(' ') || 'none');
    check(s.hands === null && s.value === 'off' && !s.box && !s.byHand, 'off: no hands, nothing on the page, Settings says off', JSON.stringify(s));
    check(errs.length === 0, 'off: no page errors', errs.join(' | '));
    await ctx.close();
  }

  // ---- 2. on from Settings, with Chrome's fake camera; then off ----
  {
    const { p, errs, asked, ctx } = await open('?nopad&nomusic');
    await p.waitForFunction(() => document.getElementById('lobby') && !document.getElementById('lobby').hidden, null, { timeout: 120000 });
    await p.locator('#lobby button[data-do="settings"]').click();
    await p.locator('#settings [data-tab="controls"]').click();
    await p.waitForSelector('#settings [data-do="hands"]');
    const row = () => p.evaluate(() => document.querySelector('#settings [data-do="hands"] [data-v].on')?.textContent);
    check(await row() === 'Off', 'Settings has Hand casting, off', await row());
    await p.locator('#settings [data-do="hands"] .st-name').hover(); await p.waitForTimeout(400);
    await p.screenshot({ path: join(out, 'settings-off.png') });
    const before = asked.filter((u) => HANDS.test(u)).length, t0 = await p.evaluate(() => performance.now());
    await p.locator('#settings [data-do="hands"] [data-v="true"]').click();
    await p.waitForTimeout(300);
    const mid = await row();
    await p.waitForFunction(() => window.lab.hands || /camera|could/.test(window.lab.handSwitch.value), null, { timeout: 180000 });
    const on = await p.evaluate((t0) => ({ held: Math.round(Math.max(0, ...window.__long.filter(([s, d]) => s + d > t0).map(([, d]) => d))), took: Math.round(performance.now() - t0), value: window.lab.handSwitch.value, asked: window.__gum.asked, live: window.__gum.streams.flatMap((s) => s.getTracks().map((t) => t.readyState)), gpu: window.lab.hands?.gpu, byHand: window.lab.spells.byHand }), t0);
    const got = asked.filter((u) => HANDS.test(u)).map((u) => u.replace(base, ''));
    check(before === 0 && on.value === 'on', 'turned on: it comes on', JSON.stringify({ before, mid, ...on }));
    check(on.asked === 1 && on.live.length > 0 && on.live.every((t) => t === 'live'), 'turned on: the camera is asked for once, and is live', JSON.stringify(on.live));
    check(on.held < 250, 'turned on: the page is never held still while it starts (its longest task)', `${on.held} ms; on in ${on.took} ms, ${on.gpu ? 'on the card' : 'on the processor'}`);
    for (const want of [/assets\/hands-[\w-]+\.js/, /assets\/hands-worker-[\w-]+\.js/, /hands\/hand_landmarker\.task/, /hands\/wasm\/vision_wasm/, /hands\/warm\.webp/]) check(got.some((u) => want.test(u)), `turned on: fetched ${want.source}`, got.filter((u) => want.test(u)).join(' '));
    check(got.every((u) => u.startsWith('assets/') || u.startsWith('hands/')), 'turned on: every file from the page\'s own folder, by a relative path', got.join(' '));
    await p.waitForTimeout(300); await p.screenshot({ path: join(out, 'settings-on.png') });
    // (into the sandbox from the title, with it on: its picture in the corner)
    await p.locator('#lobby button[data-do="back"]').click(); await p.waitForTimeout(400);
    await p.locator('#lobby button[data-do="sandbox"]').click(); await p.waitForTimeout(2000);
    await begin(p);
    await p.waitForTimeout(2500);
    const shown = await p.evaluate(() => { const e = document.getElementById('hands'), r = e?.getBoundingClientRect(); return { here: Boolean(e), seen: e ? getComputedStyle(e).visibility : null, box: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null, word: e?.querySelector('p')?.textContent, prompt: getComputedStyle(document.getElementById('prompt')).visibility }; });
    check(shown.here && shown.seen === 'visible' && shown.prompt === 'hidden', 'in play: the camera\'s picture is in the corner, with its line, and the game\'s prompt waits', JSON.stringify(shown));
    await p.screenshot({ path: join(out, 'overlay.png') });
    const stats = await p.evaluate(() => window.lab.hands?.stats);
    check(stats?.runs > 10 && (await threads(p)).join() === 'running', 'in play: the tracker, on its own thread, sends back what it found', JSON.stringify(stats));
    // (the controls page has the moves, with their drawings)
    const ways = await p.evaluate(() => window.lab.handSwitch.guide());
    check((ways.match(/<img /g) ?? []).length === 12 && /Two fingers up/.test(ways), 'its page of controls: twelve drawings, and the Gaze\'s moves in words', `${(ways.match(/<img /g) ?? []).length} drawings`);
    await p.evaluate(() => window.lab.handSwitch.off());
    await p.waitForTimeout(500);
    const offd = await p.evaluate(() => ({ value: window.lab.handSwitch.value, hands: window.lab.hands, tracks: window.__gum.streams.flatMap((s) => s.getTracks().map((t) => t.readyState)), box: Boolean(document.getElementById('hands')), cls: document.body.classList.contains('hands'), byHand: window.lab.spells.byHand }));
    check(offd.tracks.length > 0 && offd.tracks.every((t) => t === 'ended'), 'turned off: the camera\'s tracks are stopped', JSON.stringify(offd.tracks));
    check((await threads(p)).join() === 'ended', 'turned off: the tracker\'s thread is ended', (await threads(p)).join());
    check(offd.value === 'off' && !offd.hands && !offd.box && !offd.cls && !offd.byHand, 'turned off: nothing of it is left, and the mouse casts again', JSON.stringify(offd));
    check(errs.length === 0, 'on and off: no page errors', errs.join(' | '));
    await ctx.close();
  }

  // ---- 2b. turned off again while it starts ----
  {
    const { p, errs, ctx } = await open('?sandbox&nopad&nomusic');
    await begin(p);
    const r = await p.evaluate(async () => {
      const S = window.lab.handSwitch, wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const was = S.on(); await wait(150); const mid = S.value;
      S.off(); const at = performance.now(); const said = await was; const off = Math.round(performance.now() - at);
      await wait(3000);
      return { mid, said, off, value: S.value, hands: Boolean(window.lab.hands), box: Boolean(document.getElementById('hands')), byHand: window.lab.spells.byHand, tracks: window.__gum.streams.flatMap((s) => s.getTracks().map((t) => t.readyState)) };
    });
    const th = await threads(p);
    check(r.mid === 'starting' && r.said === null && r.off < 500 && r.value === 'off' && !r.hands && !r.box && !r.byHand, 'off while it starts: off at once, nothing of it on the page', JSON.stringify(r));
    check(r.tracks.every((t) => t === 'ended') && th.length === 1 && th[0] === 'ended', 'off while it starts: the camera let go and the tracker\'s thread ended', JSON.stringify({ tracks: r.tracks, threads: th }));
    check(errs.length === 0, 'off while it starts: no page errors', errs.join(' | '));
    await ctx.close();
  }

  // ---- 2c. a tracker that never comes ready: its model held back ----
  {
    const { p, errs, ctx } = await open('?sandbox&nopad&nomusic', 1280, 720, [/hand_landmarker\.task/, () => { /* never answered */ }]);
    await begin(p);
    const r = await p.evaluate(async () => {
      const S = window.lab.handSwitch, at = performance.now();
      const said = await S.on();
      return { said, secs: Math.round((performance.now() - at) / 100) / 10, value: S.value, hands: Boolean(window.lab.hands), box: Boolean(document.getElementById('hands')), tracks: window.__gum.streams.flatMap((s) => s.getTracks().map((t) => t.readyState)) };
    });
    const th = await threads(p);
    check(r.said === 'timeout' && r.value === 'could not start' && r.secs >= 19 && r.secs < 30 && !r.hands && !r.box, 'a tracker never ready: "could not start" after 20 s, not "starting" for ever', JSON.stringify(r));
    check(r.tracks.every((t) => t === 'ended') && th.length === 1 && th[0] === 'ended', 'a tracker never ready: the camera let go and the thread ended', JSON.stringify({ tracks: r.tracks, threads: th }));
    check(errs.length === 0, 'a tracker never ready: no page errors', errs.join(' | '));
    await ctx.close();
  }

  // ---- 3. the moves, with no camera ----
  {
    const { p, errs, ctx } = await open('?sandbox&hands=fake&nopad&nomusic');
    await p.waitForFunction(() => window.lab.hands, null, { timeout: 120000 });
    await begin(p);
    await p.evaluate(() => {
      const L = window.lab, G = (window.G = {});
      G.bar = [...L.spells.bar];
      G.wait = (ms) => new Promise((r) => setTimeout(r, ms));
      G.frame = () => new Promise((r) => requestAnimationFrame(() => r()));
      // (a hand held so, here; `more`: what else the tracker would say of it)
      G.hold = async (doing, x, y, ms, more = null, gap) => { L.hands.force(doing, x, y, gap, y, 0.1, 0, 0, more); await G.wait(ms); };
      G.none = async (ms = 700) => { L.hands.force(null); await G.wait(ms); };
      G.key = () => window.lab.spells.cast?.key ?? null;
    });
    // (the classifier, given made-up joints: a hand upright, wrist low, each finger straight up or curled into the palm)
    const read = await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /assets\/hands-[\w-]+\.js$/.test(n));
      const { read } = await import(url);
      const P = (x, y, z = 0) => ({ x, y, z });
      const hand = (fingers, thumbTip) => {
        const j = [P(0.5, 0.8), P(0.45, 0.75), P(0.42, 0.7), P(0.41, 0.66), thumbTip];
        fingers.forEach((up, f) => { const x = 0.44 + 0.04 * f, k = P(x, 0.6); j.push(k, ...(up ? [P(x, 0.55), P(x, 0.5), P(x, 0.45)] : [P(x, 0.56), P(x, 0.56, 0.04), P(x, 0.6, 0.04)])); });
        return j;
      };
      const tucked = P(0.47, 0.6, 0.02);
      const says = (j) => { const r = read(j, 'rest'); return r.two ? 'two' : r.doing; };
      return { point: says(hand([1, 0, 0, 0], tucked)), fist: says(hand([0, 0, 0, 0], P(0.46, 0.62, 0.03))), open: says(hand([1, 1, 1, 1], P(0.3, 0.62))), pinch: says(hand([1, 0, 0, 0], P(0.44, 0.46))), two: says(hand([1, 1, 0, 0], tucked)) };
    });
    check(read.point === 'point' && read.fist === 'fist' && read.open === 'open' && read.pinch === 'pinch' && read.two === 'two', 'the classifier: point, fist, open, pinch and two fingers, from made-up joints', JSON.stringify(read));

    // the Cleave: pointed at, the brush is out; pinched and drawn, a line; let go, it cuts
    const cut = await p.evaluate(async () => {
      const L = window.lab, h = L.hands; await G.none();
      await G.hold('point', 0.5, 0.6, 600); const aim = [L.cleave.phase, G.key()];
      await G.hold('pinch', 0.42, 0.55, 300, null, 0); const draw = L.cleave.phase;
      for (let i = 1; i <= 12; i++) await G.hold('pinch', 0.42 + i * 0.02, 0.55 - i * 0.008, 40, null, 0);
      await G.hold('open', 0.66, 0.45, 300, null, 1.4); const after = L.cleave.phase;
      await G.wait(2500); return { aim, draw, after, tally: h.tally.cleave };
    });
    check(cut.aim[0] === 'aim' && cut.aim[1] === 'cleave' && cut.draw === 'draw' && cut.tally === 1, 'point: the Cleave\'s brush; pinch and draw; let go: it cuts', JSON.stringify(cut));
    await p.screenshot({ path: join(out, 'fake-cleave.png') });

    // the Explosion: a still fist low, held until the circles close, and the hand opened
    const boom = await p.evaluate(async () => {
      const L = window.lab, h = L.hands; await G.none();
      await G.hold('fist', 0.5, 0.7, 900); const held = [h.burst.held, G.key(), L.blast.phase];
      let full = 0; for (let i = 0; i < 80 && L.blast.charge < 1; i++) { await G.hold('fist', 0.5, 0.7, 100); full = L.blast.charge; }
      await G.hold('open', 0.5, 0.7, 400); const after = L.blast.phase;
      await G.none(4000); return { held, full: +full.toFixed(2), after, tally: h.tally.explosion };
    });
    check(boom.held[0] && boom.held[1] === 'explosion' && boom.full >= 1 && boom.tally === 1 && boom.after !== 'gather' && boom.after !== 'fade', 'fist low: the Explosion gathers, waits whole, and goes when the hand opens', JSON.stringify(boom));

    // Zeus's Spear: a fist raised by the head, then thrown down
    const spear = await p.evaluate(async () => {
      const L = window.lab, h = L.hands; await G.none();
      await G.hold('open', 0.5, 0.7, 250); await G.hold('fist', 0.5, 0.42, 900); const held = [h.spear.held, G.key(), L.smite.phase];
      for (let i = 1; i <= 5; i++) { L.hands.force('fist', 0.5, 0.42 + i * 0.1); await G.frame(); }
      await G.hold('open', 0.5, 0.8, 400); const after = [h.spear.held, h.spear.why, L.smite.phase];
      await G.none(4000); return { held, after, tally: h.tally.smite };
    });
    check(spear.held[0] && spear.held[1] === 'smite' && spear.tally === 1, 'fist up: Zeus\'s Spear, grown and thrown', JSON.stringify(spear));

    // Zenith: an open hand held still by the head, then thrown
    const sun = await p.evaluate(async () => {
      const L = window.lab, h = L.hands; await G.none(1200);
      await G.hold('fist', 0.5, 0.7, 150); await G.hold('open', 0.5, 0.42, 1100); const held = [h.spear.held && h.spear.sun, G.key(), L.zenith.phase];
      await G.hold('open', 0.5, 0.42, 1200);
      for (let i = 1; i <= 5; i++) { L.hands.force('open', 0.5, 0.42 + i * 0.1); await G.frame(); }
      await G.none(300); const after = L.zenith.phase;
      await G.wait(5000); return { held, after, tally: h.tally.zenith };
    });
    check(sun.held[0] && sun.held[1] === 'zenith' && sun.tally === 1, 'open hand up: Zenith, held over the head and thrown', JSON.stringify(sun));

    // Vermilion: the middle finger held under the thumb, and flicked
    const red = await p.evaluate(async () => {
      const L = window.lab, h = L.hands; await G.none(1500);
      const was = L.vermilion.count;
      await G.hold('rest', 0.5, 0.6, 200, { mid: 0.3, straight: [0.92, 0.5, 0.92, 0.92] }, 0.4);
      await G.hold('open', 0.5, 0.6, 300, { mid: 1.1, straight: [0.95, 0.95, 0.95, 0.95] }, 1.2);
      return { key: G.key(), shots: L.vermilion.count - was, left: L.vermilion.left, tally: h.tally.vermilion };
    });
    check(red.key === 'vermilion' && red.tally === 1 && (red.shots > 0 || red.left < 11), 'a flick: one of Vermilion\'s lights', JSON.stringify(red));

    // the Gaze: two fingers held up lift them and bring its mark out; a fist bears down; the hand gone, they come down
    const gaze = await p.evaluate(async () => {
      const L = window.lab, h = L.hands; await G.none(1500);
      const y0 = L.walker.feet.y;
      await G.hold('rest', 0.5, 0.7, 2200, { two: true }); const aim = [h.stare.step, G.key(), L.gaze.marking, +(L.walker.feet.y - y0).toFixed(1), L.third];
      await G.hold('fist', 0.5, 0.71, 1200); const crush = [h.stare.step, L.gaze.phase];
      await G.none(4000); return { aim, crush, after: h.stare.step, tally: h.tally.gaze };
    });
    check(gaze.aim[0] === 'aim' && gaze.aim[1] === 'gaze' && gaze.aim[2] && gaze.aim[3] > 5 && gaze.crush[0] === 'crush' && gaze.crush[1] === 'open' && gaze.after === 'idle' && gaze.tally === 1, 'two fingers: the Gaze, lifted and aimed; a fist: the eyes open', JSON.stringify(gaze));

    const left = await p.evaluate(() => ({ same: JSON.stringify(window.lab.spells.bar) === JSON.stringify(G.bar), bar: window.lab.spells.bar }));
    check(left.same, 'the keys the player chose are left as they were', JSON.stringify(left.bar));
    // (its page of controls, from the pause menu)
    await p.keyboard.press('KeyP'); await p.waitForTimeout(600);
    await p.locator('#lobby button[data-do="controls"]').click(); await p.waitForTimeout(800);
    check(await p.locator('#lobby .ways img').count() === 12, 'paused, Controls shows the moves with their drawings');
    await p.screenshot({ path: join(out, 'controls.png') });
    check(errs.length === 0, 'the moves: no page errors', errs.join(' | '));
    await ctx.close();
  }

  // ---- 4. Boss Mode (Training): it comes on, and a point takes the Cleave's brush out there too ----
  {
    const { p, errs, ctx } = await open('?boss=training&hands=fake&nopad&nomusic');
    await p.waitForFunction(() => window.lab.hands, null, { timeout: 120000 });
    await begin(p); await p.waitForTimeout(3000);
    const r = await p.evaluate(async () => {
      const L = window.lab, wait = (ms) => new Promise((res) => setTimeout(res, ms));
      L.hands.force(null); await wait(700); L.hands.force('point', 0.5, 0.6); await wait(700);
      const s = { phase: L.cleave.phase, key: L.spells.cast?.key, byHand: L.spells.byHand };
      L.hands.force(null); await wait(1500); return s;
    });
    check(r.byHand && r.key === 'cleave' && r.phase === 'aim', 'Boss Mode: a point takes the Cleave\'s brush out', JSON.stringify(r));
    check(errs.length === 0, 'Boss Mode: no page errors', errs.join(' | '));
    await ctx.close();
  }
} finally { await b.close(); server.close(); }
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
