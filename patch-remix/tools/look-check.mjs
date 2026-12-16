// The look can always be brought back down (feedback #51, "MOUSE IS STUCK AT THE TOP"): the sandbox played as it runs
// (the clock live), the mouse's moves sent as the browser sends them while it holds the mouse, one a frame, and the view
// looked up as far as it goes and then brought down again:
//   - looked up hard, as it is
//   - after each spell that has the look to itself for a while, or turns it (Nadir a tap and a full cast, Zenith,
//     Gather, Doom, Gaze, Smite, the Cleave, the Ward, the Constellation, Time, ...), once it is over
//   - after the game stopped (the mouse let go) and begun again, after the book opened and shut, after the window resized
//   - with a pad plugged in: one at rest, and one with an axis that rests at an end (a trigger, a throttle, a pedal, as a
//     pad the browser does not know the layout of reports one): the mouse must still win
// Served from dist/ (npm run build first), headless and muted.
//   CHROME=... node tools/with-chrome-lock.mjs node tools/look-check.mjs [--only pads]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const root = resolve(fileURLToPath(import.meta.url), '..', '..', 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.ttf': 'font/ttf', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall|AudioContext/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  // (the pads the page sees are ours: none, until a case puts one in; this PC's own pad is never seen)
  await page.addInitScript(() => { window.__pads = []; navigator.getGamepads = () => window.__pads; });
  await page.goto(`http://127.0.0.1:${server.address().port}/?sandbox&q=low&nomusic&nosound`);
  await page.waitForFunction(() => window.lab?.ready && window.lab.spells, null, { timeout: 180000 });
  await page.waitForTimeout(800);
  await page.mouse.click(640, 320); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => document.pointerLockElement === window.lab.renderer.domElement), 'a click begins it and takes the mouse');

  await page.evaluate(() => {
    const L = window.lab, frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const LC = window.LC = { frame };
    LC.wait = async (s) => { const t0 = performance.now(); while (performance.now() - t0 < s * 1000) await frame(); };
    LC.move = async (dx, dy, n) => { for (let i = 0; i < n; i++) { window.dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dy })); await frame(); } await frame(); await frame(); };
    // (looked up as far as it goes, then 500 px down, a slow pull of 20 a frame: 1.1 rad at the usual sensitivity)
    LC.upDown = async () => {
      await LC.move(0, -150, 25);
      const top = L.walker.pitch;
      await LC.move(0, 20, 25);
      const down = L.walker.pitch;
      // (and back to looking ahead, for whatever comes next)
      await LC.move(0, Math.round((0.04 - L.walker.pitch) / L.input.sensitivity / 10), 10);
      return { top: +top.toFixed(3), down: +down.toFixed(3), came: +(down - top).toFixed(3), locked: document.pointerLockElement === L.renderer.domElement };
    };
    const busy = () => ['cleave', 'zenith', 'nadir', 'doom', 'gaze', 'smite', 'ward', 'constellation', 'rose', 'domain', 'mahoraga', 'gather'].filter((k) => L[k]?.locked || L[k]?.busy);
    LC.busy = busy;
    LC.idle = async (most) => { const t0 = performance.now(); while ((busy().length || L.spells.casting || L.book?.shown) && performance.now() - t0 < most * 1000) await frame(); return busy(); };
    LC.cast = async (key, hold) => {
      const i = L.keyIndex(key); if (i < 0) return { none: true };
      L.spells.select(i); await LC.wait(0.3);
      L.spells.press(); await LC.wait(hold); L.spells.release();
      await LC.wait(0.5);
      const left = await LC.idle(25);
      await LC.wait(0.6);
      return { left };
    };
    // (Nadir held through: up past the clouds, then let go up there)
    LC.nadirFull = async () => {
      const i = L.keyIndex('nadir'); if (i < 0) return { none: true };
      L.spells.select(i); await LC.wait(0.3);
      L.spells.press(); const t0 = performance.now();
      while (L.nadir.phase !== 'aloft' && performance.now() - t0 < 20000) await frame();
      const up = L.nadir.phase;
      await LC.wait(1); L.spells.release();
      await LC.wait(0.5);
      const left = await LC.idle(40);
      await LC.wait(0.6);
      return { up, left };
    };
  });
  const check = async (what) => {
    const r = await page.evaluate(() => window.LC.upDown());
    ok(r.top < -1.3 && r.came > 0.9 && r.locked, `${what}: looked up hard, the mouse brings it back down`, JSON.stringify(r));
    return r;
  };
  const reset = () => page.evaluate(async () => { const L = window.lab; L.spells.release(); L.resetMeadow?.(); await window.LC.wait(0.8); });

  if (!only || only === 'mouse') {
    await check('as it is');

    // ---- spells that have the look to themselves for a while, or turn it ----
    for (const [key, hold] of [['nadir', 0.4], ['nadir', 1.2], ['zenith', 0.3], ['zenith', 3.5], ['gather', 3], ['doom', 3], ['gaze', 3], ['smite', 2], ['cleave', 0.2], ['ward', 1.5], ['constellation', 1.5], ['time', 0.2], ['explosion', 1], ['singularity', 1], ['purple', 1.5], ['atomic', 2], ['earth', 1.5], ['vermilion', 1.5], ['domain', 2], ['rose', 2], ['shrine', 1.5]]) {
      const r = await page.evaluate(([k, h]) => window.LC.cast(k, h), [key, hold]);
      if (r.none) { console.log(`  (${key}: not in the sandbox)`); continue; }
      if (r.left?.length) console.log(`  (${key} still busy: ${r.left.join(', ')})`);
      // (the Cleave tapped waits, aimed, for its line to be drawn: the look moves its brush and the view holds, as made,
      // until it is drawn or put away (the right button). Put away here, as a player would.)
      if (key === 'cleave') { const was = await page.evaluate(() => { const L = window.lab, p = L.cleave.phase; L.cleave.cancel(); return p; }); console.log(`  (cleave was ${was}: put away)`); await page.evaluate(() => window.LC.wait(0.4)); }
      await check(`after ${key} held ${hold} s`);
      await reset();
    }
    const nf = await page.evaluate(() => window.LC.nadirFull());
    console.log(`  (nadir full: ${JSON.stringify(nf)})`);
    await check('after Nadir\'s full cast');
    await reset();

    // ---- stopped and begun again, the book, the window ----
    await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(800);
    const stopped = await page.evaluate(() => !document.getElementById('lobby').hidden);
    await page.mouse.click(640, 320); await page.waitForTimeout(800);
    // (Resume, or a click into the view, whichever the menu wants)
    if (await page.evaluate(() => document.pointerLockElement !== window.lab.renderer.domElement)) { await page.keyboard.press('KeyP'); await page.waitForTimeout(500); await page.mouse.click(640, 320); await page.waitForTimeout(800); }
    console.log(`  (stopped: ${stopped})`);
    await check('stopped and begun again');
    await page.keyboard.press('Tab'); await page.waitForTimeout(700);
    await page.evaluate(() => window.LC.move(0, -40, 10));
    await page.keyboard.press('Tab'); await page.waitForTimeout(700);
    await check('after the book opened, pointed with, and shut');
    await page.setViewportSize({ width: 900, height: 700 }); await page.waitForTimeout(800);
    await check('after the window resized');
    await page.setViewportSize({ width: 1280, height: 640 }); await page.waitForTimeout(600);
  }

  // ---- pads ----
  if (!only || only === 'pads') {
    const pad = (mapping, axes, id) => page.evaluate(([mapping, axes, id]) => {
      window.__pads = [{ id, index: 0, connected: true, mapping, timestamp: performance.now(), axes, buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }];
    }, [mapping, axes, id]);
    await pad('standard', [0, 0, 0, 0], 'Xbox 360 Controller (XInput STANDARD GAMEPAD)');
    await page.evaluate(() => window.LC.wait(0.5));
    await check('a pad plugged in, at rest');
    // (a pad whose layout the browser does not know: what it reports fourth is a trigger, resting at its end; as a
    // DualShock 4's copies report L2 in Firefox, or a stick's throttle, or a wheel's pedal)
    await pad('', [0, 0, 0, -1, -1, 0], 'Wireless Controller (STANDARD GAMEPAD Vendor: 7545 Product: 0104)');
    await page.evaluate(() => window.LC.wait(1));
    // (looking ahead, put there by the mouse; then left alone a second)
    const drift = await page.evaluate(async () => { const L = window.lab; await window.LC.move(0, Math.round((0.04 - L.walker.pitch) / L.input.sensitivity / 10), 10); const p0 = L.walker.pitch; await window.LC.wait(1); return { from: +p0.toFixed(3), to: +L.walker.pitch.toFixed(3) }; });
    ok(Math.abs(drift.to - drift.from) < 0.05, 'a pad with an axis resting at its end, untouched: the view stays where it was put', JSON.stringify(drift));
    await check('a pad with an axis resting at its end');
    // (and its sticks still look, once they have been at rest: the fourth axis, pushed, and let go to its middle)
    await pad('', [0, 0, 0, 0, -1, 0], 'Wireless Controller (STANDARD GAMEPAD Vendor: 7545 Product: 0104)');
    await page.evaluate(() => window.LC.wait(0.3));
    await pad('', [0, 0, 0, 0.9, -1, 0], 'Wireless Controller (STANDARD GAMEPAD Vendor: 7545 Product: 0104)');
    const looked = await page.evaluate(async () => { const L = window.lab, p0 = L.walker.pitch; await window.LC.wait(0.4); return +(L.walker.pitch - p0).toFixed(3); });
    ok(looked > 0.1, 'and once that axis has been at its middle, it looks as a stick does', `${looked} rad in 0.4 s`);
    await pad('standard', [0, 0, 0, 0], 'Xbox 360 Controller (XInput STANDARD GAMEPAD)');
    await pad('standard', [0, 0, 0, -0.9], 'Xbox 360 Controller (XInput STANDARD GAMEPAD)');
    const stick = await page.evaluate(async () => { const L = window.lab, p0 = L.walker.pitch; await window.LC.wait(0.4); return +(L.walker.pitch - p0).toFixed(3); });
    ok(stick < -0.1, 'a pad\'s right stick pushed up looks up', `${stick} rad in 0.4 s`);
    await page.evaluate(() => { window.__pads = []; });
  }
  ok(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '));
} finally {
  await browser.close(); server.close();
}
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
