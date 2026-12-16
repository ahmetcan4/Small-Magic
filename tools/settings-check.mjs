// Settings, in the built page: its tabs, its choices and its Restore defaults, by the keys and the mouse; and its sliders,
// sound effects, music and sensitivity, moved by the keys and by dragging. Each does
// what it says (the buses' own gains, the music's, how far the view turns), is kept over a reload, and settings kept by an
// older version still hold (music off stays off). And in stopped time the key that starts it again is said, whatever is in
// hand, in the sandbox and in a boss fight.
//   CHROME=... node tools/settings-check.mjs [outdir] [--dist dist]
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const root = resolve(here, flag('dist', 'dist')), out = resolve(args[0] && !args[0].startsWith('--') ? args[0] : join(here, 'shots/work/settings')); mkdirSync(out, { recursive: true });
const types = { '.webp': 'image/webp', '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu'] });
let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'}  ${what}${more ? `: ${more}` : ''}`); if (!cond) bad++; };
const errors = [];
async function open(query, { w = 1280, h = 720, kept = null, menu = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  if (kept) await ctx.addInitScript((k) => { if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('small-magic.settings', JSON.stringify(k)); } }, kept);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU|leaderboard/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
  await p.goto(base + query);
  if (menu) await ready(p); else await p.waitForFunction(() => window.lab?.ready, null, { timeout: 240000 });
  return p;
}
const ready = (p) => p.waitForFunction(() => window.lab?.ready && document.getElementById('lobby') && !document.getElementById('lobby').hidden, null, { timeout: 240000 });
const kept = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.settings') ?? '{}'));
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#settings [data-tab]')].flatMap((t) => { if (!t.classList.contains('on')) return []; return [...document.querySelectorAll('#settings .slide')]; }).map((b) => ({ name: b.querySelector('.st-name').textContent, now: Number(b.getAttribute('aria-valuenow')), said: b.querySelector('small').textContent, off: b.classList.contains('off'), at: b.classList.contains('at') })));
const row = async (p, name) => (await rows(p)).find((r) => r.name === name);
const settings = async (p) => { await p.locator('#lobby button[data-do="settings"]').click(); await p.waitForSelector('#settings .st-row'); };
const tab = (p, id) => p.locator(`#settings [data-tab="${id}"]`).click();
// (a choice: which is in force, and pressing one)
const on = (p, id) => p.evaluate((id) => document.querySelector(`#settings [data-do="${id}"] [data-v].on`)?.textContent ?? null, id);
const press = (p, id, v) => p.locator(`#settings [data-do="${id}"] [data-v="${v}"]`).click();
const marked = (p) => p.evaluate(() => document.querySelector('#settings .at')?.dataset.do ?? null);
const drag = async (p, name, to) => {
  const t = await p.locator('#settings .slide', { hasText: name }).locator('.track').boundingBox();
  await p.mouse.move(t.x + t.width * 0.9, t.y + t.height / 2); await p.mouse.down();
  // (down past the row under it, as a hand does: it is still this one that is dragged)
  await p.mouse.move(t.x + t.width * 0.6, t.y + t.height * 2.2, { steps: 4 }); await p.mouse.move(t.x + t.width * to, t.y + t.height * 1.5, { steps: 6 }); await p.mouse.up();
};
const fits = (p) => p.evaluate(() => { const b = [...document.querySelectorAll('#settings :is([data-tab], .st-row, .st-ctl > *, .st-foot button)')].map((x) => x.getBoundingClientRect()), f = document.querySelector('#lobby .foot').getBoundingClientRect(); return { last: Math.round(Math.max(...b.map((r) => r.bottom))), foot: Math.round(f.top), wide: Math.round(Math.max(...b.map((r) => r.right))), w: innerWidth,
  // (a name written over its own choices: by its letters, not its box)
  over: [...document.querySelectorAll('#settings .st-row')].filter((r) => { const g = document.createRange(); g.selectNodeContents(r.querySelector('.st-name')); return g.getBoundingClientRect().right > r.querySelector('.st-ctl').getBoundingClientRect().left; }).map((r) => r.dataset.do) }; });
try {
  // --- the title: every slider, by the keys and by dragging
  const p = await open('');
  await settings(p);
  let r = await rows(p);
  ok(r.map((x) => x.name).join() === 'Sound effects,Music' && r.every((x) => x.now === 100 && x.said === '100%'), 'Sound: two sliders, each at 100%', JSON.stringify(r));
  await p.screenshot({ path: join(out, 'title.png') });
  for (const [w, h] of [[1280, 720], [1024, 768], [1920, 1080], [844, 390], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); for (const t of ['sound', 'display', 'controls', 'game']) { await tab(p, t); const f = await fits(p); ok(f.last <= f.foot && f.wide <= f.w && !f.over.length, `Settings, ${t}, fits at ${w}x${h}`, JSON.stringify(f)); await p.screenshot({ path: join(out, `title-${w}-${t}.png`) }); } }
  await tab(p, 'sound');
  await p.setViewportSize({ width: 1280, height: 720 });
  await drag(p, 'Music', 0.5);
  r = await row(p, 'Music'); ok(r.now === 50 && (await kept(p)).musicVol === 50, 'Music dragged to the middle', JSON.stringify(r));
  await drag(p, 'Sound effects', 0.2);
  r = await row(p, 'Sound effects');
  const vol = await p.evaluate(() => window.lab.sound?.volume); ok(r.now === 20 && Math.abs(vol - 0.04) < 1e-6, 'Sound effects dragged to a fifth, and the sound is that much down', `${r.now}, gain ${vol}`);
  // (after a drag the keys still move the menu)
  await p.mouse.move(1200, 60);
  await p.keyboard.press('ArrowRight'); r = await row(p, 'Sound effects'); ok(r.at && r.now === 25, 'Right, after a drag, is one step up', JSON.stringify(r));
  await p.keyboard.press('KeyA'); await p.keyboard.press('ArrowLeft'); ok((await row(p, 'Sound effects')).now === 15, 'A and Left are steps down');
  await p.keyboard.press('Enter'); ok((await row(p, 'Sound effects')).now === 15, 'Enter on a slider does nothing');
  await p.keyboard.press('ArrowDown'); ok((await row(p, 'Music')).at, 'Down goes on to the next');
  for (let i = 0; i < 14; i++) await p.keyboard.press('ArrowLeft'); r = await row(p, 'Music'); ok(r.now === 0 && r.said === '0%', 'Music down to nothing, and no further', JSON.stringify(r));
  ok(await p.evaluate(() => document.querySelector('#settings [data-do="piece"]')?.classList.contains('off')), 'and the menu music, with no music to choose, is dimmed as it gets there');
  const playing = await p.evaluate(() => window.lab.music?.state); ok(!playing || playing.volume < 0.01, 'the title music is silent at 0%', JSON.stringify(playing));
  for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(2500);
  const back = await p.evaluate(() => window.lab.music?.state); ok(!back || back.paused || Math.abs(back.volume - 0.5 * 0.09) < 0.01, 'and back at 30%, as loud as that', JSON.stringify(back));
  await press(p, 'sound', false); ok((await rows(p)).filter((x) => x.off).length === 2, 'sound off: the two volumes are dimmed'); await p.screenshot({ path: join(out, 'title-muted.png') });
  await press(p, 'sound', true);
  // (the choices: pressed, or stepped along by the keys, and no further than their ends; what is marked is said)
  await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.querySelector('#settings [data-tab].on').dataset.tab) === 'display' && await marked(p) === 'quality', 'Tab is the next tab, at its first row');
  await press(p, 'shake', 'less'); ok(await on(p, 'shake') === 'Less' && (await kept(p)).shake === 'less', 'Screen shake pressed to Less, and kept');
  await p.mouse.move(1200, 60);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); ok(await on(p, 'shake') === 'Off', 'Right goes to Off, and no further');
  await p.keyboard.press('Enter'); ok(await on(p, 'shake') === 'Full', 'Enter goes round to Full again');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); ok(await on(p, 'flashes') === 'Less' && /flashes/.test(await p.locator('#settings .st-say').textContent()), 'Flashes, by the keys, with its line under the list');
  await press(p, 'fps', true); await press(p, 'quality', 'low'); ok(await p.evaluate(() => !document.getElementById('fps').hidden) && (await kept(p)).quality === 'low', 'Show FPS and Quality are in force at once');
  await p.locator('#settings [data-do="reset"]').click(); { const k = await kept(p); ok(k.shake === 'full' && k.flashes === 'full' && k.fps === false && k.quality === 'auto' && k.effects === 15 && k.musicVol === 30, 'Restore defaults: this tab as made, the others as they were', JSON.stringify(k)); }
  ok(await p.locator('#settings [data-do="reset"]').isDisabled() && await marked(p) === 'back', 'and then there is nothing to restore');
  await p.keyboard.press('KeyE'); await p.keyboard.press('KeyE'); await p.keyboard.press('ArrowRight'); ok(await on(p, 'view') === 'First person', 'E twice is Game; Right is first person'); await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); ok(await p.evaluate(() => document.getElementById('lobby').dataset.page) === 'credits', 'Enter on Credits opens it'); await p.keyboard.press('Escape'); ok(await marked(p) === 'credits', 'and Esc is back on it');
  await p.keyboard.press('KeyQ');
  await p.locator('#settings [data-do="binds"]').click(); ok(await p.evaluate(() => document.getElementById('lobby').dataset.page) === 'binds', 'Keybinds opens its page'); await p.keyboard.press('Escape');
  await drag(p, 'Sensitivity', 1.4); r = await row(p, 'Sensitivity'); ok(r.now === 300, 'Sensitivity dragged past its end stops at it', JSON.stringify(r));
  await p.reload(); await ready(p); await settings(p); r = await rows(p); await tab(p, 'controls'); r.push(...await rows(p));
  ok(r.map((x) => x.now).join() === '15,30,300', 'kept over a reload', r.map((x) => x.now).join());
  ok(Math.abs(await p.evaluate(() => window.lab.sound?.volume) - 0.0225) < 1e-6, 'and in force from the start');
  await p.context().close();

  // --- by a controller: its shoulders turn the tabs, its d-pad moves and sets, and its marks are at the foot
  {
    const c = await open('?nomusic'); await settings(c);
    await c.evaluate(() => { const pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; window.pretend = pad; navigator.getGamepads = () => [pad, null, null, null]; });
    const hit = async (i) => { for (const down of [true, false]) { await c.evaluate(([i, down]) => Object.assign(window.pretend.buttons[i], { pressed: down, value: down ? 1 : 0 }), [i, down]); await c.waitForTimeout(120); } };
    const shown = () => c.evaluate(() => document.querySelector('#settings [data-tab].on')?.dataset.tab);
    await hit(5); ok(await shown() === 'display', 'a controller: the right shoulder is the next tab', await shown());
    await hit(13); await hit(15); ok(await on(c, 'shake') === 'Less', 'down, then right, sets Screen shake to Less', String(await on(c, 'shake')));
    ok(await c.evaluate(() => /LB/.test(document.querySelector('#lobby .foot').textContent)), 'and the foot has its marks'); await c.screenshot({ path: join(out, 'title-pad.png') });
    await hit(4); ok(await shown() === 'sound', 'the left shoulder is the one before');
    await hit(1); ok(await c.evaluate(() => document.getElementById('lobby').dataset.page) === 'main', 'its right button goes back');
    await c.context().close();
  }

  // --- what an older version kept
  const o = await open('', { kept: { sound: true, music: false, look: 4, piece: 'valley', quality: 'low' } });
  await settings(o); r = await rows(o); await tab(o, 'controls'); r.push(...await rows(o)); const k = await kept(o);
  ok(r.map((x) => x.now).join() === '100,0,100' && k.piece === 'valley' && k.quality === 'low' && !('music' in k), 'older settings: music off stays off, the rest as it was', JSON.stringify([r.map((x) => x.now), k]));
  await o.context().close();

  // --- in the game: the pause menu's, the view turned by as much, and time stopped
  const turned = async (q) => q.evaluate(async () => {
    const L = window.lab, c = document.querySelector('canvas'), a = L.player.yaw;
    c.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true }));
    for (let i = 0; i < 10; i++) window.dispatchEvent(Object.assign(new MouseEvent('mousemove', { movementX: 12, movementY: 0, bubbles: true })));
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(f))));
    window.dispatchEvent(new MouseEvent('mouseup', { button: 2 }));
    return Math.abs(L.player.yaw - a);
  });
  const play = async (sens) => { const g = await open('', { kept: { sens } }); await g.locator('#lobby button[data-do="sandbox"]').click(); await g.waitForFunction(() => document.getElementById('lobby').hidden, null, { timeout: 60000 }); await g.waitForTimeout(800); return g; };
  // (one after the other: two games open at once is more than a busy machine has the memory for)
  const g2 = await play(200), fast = await turned(g2); await g2.context().close();
  const g = await play(50), slow = await turned(g);
  ok(slow > 0 && Math.abs(fast / slow - 4) < 0.2, 'at 200% the view turns four times as far as at 50%', `${slow.toFixed(3)} and ${fast.toFixed(3)} rad`);
  await g.keyboard.press('KeyP'); await g.waitForSelector('#lobby button[data-do="settings"]'); await settings(g); await g.waitForTimeout(400);
  { const f = await fits(g); ok(f.last <= f.foot, 'Settings fits from the pause menu', JSON.stringify(f)); } await g.screenshot({ path: join(out, 'paused.png') });
  await g.keyboard.press('KeyP'); await g.waitForFunction(() => document.getElementById('lobby').hidden, null, { timeout: 10000 });
  const stopped = async (q, name) => {
    const say = () => q.evaluate(() => { const e = document.getElementById('prompt'); return e.classList.contains('on') ? e.innerText.trim() : ''; });
    await q.evaluate(() => { const L = window.lab; L.spells.select(L.keyIndex('time')); L.time.toggle(); });
    await q.waitForFunction(() => window.lab.time.stillFor > 2, null, { timeout: 60000 });
    ok((await say()) === 'T Start time again', `${name}: stopped, the key that starts it is said`, await say());
    await q.evaluate(() => { const L = window.lab; L.spells.select(L.keyIndex('fire')); }); await q.waitForTimeout(700);
    ok((await say()) === 'T Start time again', `${name}: and with another spell in hand`); await q.screenshot({ path: join(out, `stopped-${name}.png`) });
    await q.keyboard.press('KeyT'); await q.waitForFunction(() => !window.lab.time.stopped, null, { timeout: 60000 }); await q.waitForTimeout(400);
    ok(!(await say()).includes('Start time'), `${name}: T starts it, and the line goes`, await say());
  };
  await stopped(g, 'sandbox'); await g.context().close();
  const b = await open('?boss=orvane', { menu: false });
  await b.waitForTimeout(1500); await b.mouse.click(640, 300); await b.waitForFunction(() => window.lab.bossFight?.phase === 'fight', null, { timeout: 90000 });
  await stopped(b, 'boss'); await b.context().close();
} catch (e) { ok(false, 'ran to its end', String(e.stack ?? e).slice(0, 600)); } finally { ok(!errors.length, 'no errors on the page', errors.slice(0, 4).join(' | ')); await browser.close(); server.close(); }
console.log(bad ? `${bad} failed` : 'all well');
process.exit(bad ? 1 : 0);
