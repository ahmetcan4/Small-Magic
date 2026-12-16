// Boss Mode's pages, looked at and tried (sprint 1, role D): the Bosses page, a fight's result, the leaderboards, in
// the built page (dist/), headless and muted. Writes stills, and checks what can be checked:
//   - the Bosses page: a name a boss, each difficulty a choice under it, Hyperion · Easy chosen at first and said to be
//     where to start; the keys move along the difficulties (Left, Right) and between the bosses (Up, Down); the mouse moves
//     to what it is over, a name too (a still of each); the one in hand is on the stage (drawn in WebGL, and not once the
//     page is left), and nothing moves as the choice does; no separate Hyperion page;
//   - results (fed as a fight's end feeds them, lab.bossUi.ended): win S, A, B, a win held to C, and a defeat, for each
//     boss, graded by the game's own gradeOf; Retry chosen at first; a line of what raises the grade;
//   - the leaderboards on the Bosses page, with Patch stood in for: the board follows the difficulty in hand and moves
//     nothing; a failed read offers Try again, by mouse and by keys; on touch, its own difficulties show a board without a fight;
//   - nothing read under 13 px at 1280x720; nothing of the page past the view.
//   CHROME=... node tools/boss-pages-look.mjs [outdir] [--port 5681]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { NAMES } from '../src/names.js';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const out = resolve(args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--port') ?? resolve(here, 'shots/work/pages')); mkdirSync(out, { recursive: true });
const root = resolve(here, 'dist');
const types = { '.webp': 'image/webp', '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
const port = Number(flag('port', 5681));
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const base = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu'] });
let bad = 0;
const ok = (cond, what, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!cond) bad++; };
const errors = [];
const SIZES = [[1280, 720], [1920, 1080], [1024, 768]];
// (set 2, the loadouts fought since Sprint 2: boss-loadouts DESIGN §1)
const LOADOUT = { orvane: ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain'], mahoraga: ['fire', 'frost', 'smite', 'earth', 'singularity', 'vermilion', 'time', 'cleave', 'shrine'], hyperion: ['cleave', 'constellation', 'vermilion', 'smite', 'zenith', 'shrine', 'gaze', 'explosion', 'time'] };
const MOST = { orvane: { move: 'verdict', name: 'The Verdict', n: 3 }, mahoraga: { move: 'shock', name: 'Shockwave', n: 5 }, hyperion: { move: 'clap', name: 'Sun Clap', n: 4 } };
const PAR = { orvane: [150, 480, 300], mahoraga: [120, 420, 600], hyperion: [120, 330, 100] };
// (a fight of a given skill q, 0..1: more answers, less damage and quicker as q rises; graded by the game itself.
// Installed in the page, with its tables, as window.__fightOf)
const installFights = (T) => {
  window.__fightOf = (boss, q) => {
    const [fast, slow, D] = T.PAR[boss], n = Math.round(q * 14);
    const a = boss === 'orvane' ? { perfect: Math.ceil(n * 0.45), counters: Math.floor(n * 0.3), breaks: Math.floor(n * 0.15), thermal: Math.floor(n * 0.1), verdictBroken: q > 0.85 ? 1 : 0 }
      : boss === 'mahoraga' ? { slips: Math.round(n * 1.4), jams: Math.floor(n * 0.3), cuts: Math.ceil(n * 0.2) }
        : { evaded: Math.round(n * 0.9), sunCuts: q > 0.5 ? 1 : 0, novaUnhurt: q > 0.75 ? 1 : 0 };
    return { v: 3, set: boss === 'hyperion' ? undefined : 2, boss, level: 'normal', name: boss, won: true, time: Math.round((slow - q * (slow - fast) + 10) * 10) / 10, hits: Math.round((1 - q) * 18), damage: Math.round((1 - q) * D * 0.9), most: T.MOST[boss], perfect: 0, slips: 0, counters: 0, breaks: 0, verdictBroken: 0, thermal: 0, deflects: 0, cuts: 0, jams: 0, adaptations: 0, evaded: 0, sunCuts: 0, novaUnhurt: 0, casts: { fire: 12 }, loadout: T.LOADOUT[boss], ...a };
  };
};
async function openPage(query, { w = 1280, h = 720, patch = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU|leaderboard/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
  if (patch) await p.addInitScript(patch);
  await p.goto(`${base}${query}`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.bossUi, null, { timeout: 240000 });
  return p;
}
const lobby = (p) => p.evaluate(() => { const L = document.getElementById('lobby'), at = document.querySelector('#bosses button.at'); return { page: L.dataset.page, text: L.innerText, at: at ? { do: at.dataset.do, boss: at.dataset.boss, level: at.dataset.level, board: at.dataset.board, text: at.innerText.replace(/\s+/g, ' ') } : null }; });
// (every piece of text shown in the pages, at its computed size)
const smallest = (p) => p.evaluate(() => {
  let min = Infinity, what = '';
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3 && c.textContent.trim()) { const e = c.parentElement, s = parseFloat(getComputedStyle(e).fontSize), r = e.getBoundingClientRect(); if (r.width && s < min) { min = s; what = c.textContent.trim().slice(0, 40); } } else if (c.nodeType === 1) walk(c); } };
  walk(document.getElementById('bosses')); const f = document.querySelector('#lobby .foot'); if (f) { const s = parseFloat(getComputedStyle(f).fontSize); if (s < min) { min = s; what = 'foot'; } }
  return { min, what };
});
// (what is said of the boss and the difficulty in hand; who is on the stage, and whether it is drawn)
const said = (p) => p.evaluate(() => document.querySelector('#bosses .bp-say')?.innerText.replace(/\s+/g, ' '));
const onStage = (p) => p.evaluate(() => { const s = document.getElementById('boss-stage'); return { shown: Boolean(s && !s.hidden), drawn: Boolean(s?.querySelector('canvas')), who: document.querySelector('#bosses .bp-b.on')?.dataset.boss }; });
// (a boss's name grows where it stands, so the place it is given is what is measured)
const places = (p) => p.evaluate(() => JSON.stringify([...document.querySelectorAll('#bosses h2, #bosses .bp-b, #bosses button')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round); })));
const inView = (p) => p.evaluate(() => { const r = document.querySelector('#bosses').getBoundingClientRect(), s = document.querySelector('#bosses .bs-scroll'); return { fits: r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.left >= -1, scroll: s ? s.scrollHeight - s.clientHeight : 0 }; });

try {
  // ---- the Bosses page, from the main menu of a plain load ----
  for (const [w, h] of SIZES) {
    const p = await openPage('?nopad&nomusic', { w, h });
    await p.waitForFunction(() => document.body.classList.contains('covered'));
    await p.evaluate(() => localStorage.removeItem('small-magic.boss-best'));
    await p.evaluate(() => document.querySelector('#lobby button[data-do="bosses"]').click());
    await p.waitForTimeout(700);
    let m = await lobby(p);
    const tag = `${w}x${h}`;
    if (w === 1280) {
      const cards = await p.evaluate(() => [...document.querySelectorAll('#bosses .bp-b')].map((c) => ({ name: c.querySelector('.bp-n')?.firstChild?.textContent, levels: [...c.querySelectorAll('button[data-do="fight"]')].map((b) => b.dataset.level).join('/') })));
      ok(m.page === 'bosses' && JSON.stringify(cards) === JSON.stringify([{ name: 'Hyperion', levels: 'easy/normal/hard' }, { name: 'Erebus', levels: 'easy/normal/hard' }, { name: 'Orvane', levels: 'easy/normal' }, { name: NAMES.mahoraga.name, levels: 'easy/normal' }]), 'the Bosses page: a name a boss, his difficulties under it', JSON.stringify(cards));
      ok(m.at?.boss === 'hyperion' && m.at.level === 'easy' && /Start here/.test(await said(p)), 'Hyperion · Easy is chosen at first, and is said to be where to start', JSON.stringify(m.at));
      ok(await p.evaluate(() => !document.querySelector('#bosses .card, #bosses .tilt, #bosses .flare') && !/hyperion/.test([...document.querySelectorAll('#lobby button')].map((b) => b.dataset.do).join(' '))), 'no separate Hyperion page: no picker, no line to it');
      const walk = [];
      for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'KeyW', 'KeyD']) { await p.keyboard.press(k); await p.waitForTimeout(60); const a = (await lobby(p)).at; walk.push(`${k}:${a.do}${a.boss ? `/${a.boss}/${a.level}` : ''}`); }
      console.log('     keys:', walk.join(' '));
      ok(walk.join(' ') === 'ArrowRight:fight/hyperion/normal ArrowRight:fight/hyperion/hard ArrowRight:fight/hyperion/hard ArrowDown:fight/erebus/hard ArrowDown:fight/orvane/normal ArrowLeft:fight/orvane/easy ArrowDown:fight/mahoraga/easy ArrowDown:training ArrowRight:back ArrowUp:fight/mahoraga/normal KeyW:fight/orvane/normal KeyD:fight/orvane/normal', 'keys: Left/Right along a card\'s difficulties, Up/Down between cards, then Training and the row under them', walk.join(' '));
      const s = await smallest(p);
      ok(s.min >= 13, `${tag}: nothing read under 13 px`, JSON.stringify(s));
      await p.waitForTimeout(500);
      const still = await places(p);
      for (const id of ['hyperion', 'mahoraga', 'erebus', 'orvane']) {
        await p.locator(`#bosses .bp-b[data-boss="${id}"] .bp-n`).hover(); await p.waitForTimeout(120);
        const S = await onStage(p), a = (await lobby(p)).at;
        ok(S.shown && S.drawn && S.who === id && a.boss === id, `the mouse over the name ${id}: he is in hand, and on the stage`, JSON.stringify({ ...S, at: a.boss }));
      }
      await p.waitForTimeout(500);
      ok(still === await places(p), 'the choice back where it was, so is everything on the page (only the boss in hand keeps room for what is said of him)');
      // (the mouse over each difficulty, and the row under them)
      const spots = await p.evaluate(() => [...document.querySelectorAll('#bosses button[data-row]')].map((b) => ({ do: b.dataset.do, boss: b.dataset.boss ?? '', level: b.dataset.level ?? '', off: b.disabled })));
      for (const [i, s2] of spots.entries()) {
        if (s2.off) continue;
        const box = await p.locator('#bosses button[data-row]').nth(i).boundingBox();
        await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(150);
        const a = (await lobby(p)).at;
        ok(a.do === s2.do && (a.boss ?? '') === s2.boss && (a.level ?? '') === s2.level, `the mouse over ${s2.do} ${s2.boss} ${s2.level}: chosen`);
        await p.screenshot({ path: resolve(out, `bosses-${tag}-mouse-${s2.boss || s2.do}${s2.level ? `-${s2.level}` : ''}.png`) });
      }
      // (with bests: a graded best per difficulty, and Hyperion's best time from before he was graded)
      await p.evaluate(() => localStorage.setItem('small-magic.boss.sun.normal', '201.4'));
      await p.evaluate(() => localStorage.setItem('small-magic.boss-best', JSON.stringify({ 'hyperion-easy': { v: 1, score: 742, grade: 'A', time: 131.2 }, 'orvane-2': { v: 1, score: 588, grade: 'B', time: 263.9 }, 'orvane-2-easy': { v: 1, score: 903, grade: 'S', time: 150.2 }, orvane: { v: 1, score: 999, grade: 'S', time: 99 }, 'mahoraga-easy': { v: 1, score: 611, grade: 'B', time: 300 } })));
      await p.reload(); await p.waitForFunction(() => window.lab?.ready && document.body.classList.contains('covered'));
      await p.evaluate(() => document.querySelector('#lobby button[data-do="bosses"]').click()); await p.waitForTimeout(600);
      const bestText = await p.evaluate(() => [...document.querySelectorAll('#bosses button[data-do="fight"]')].map((b) => { b.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); return `${b.dataset.boss}-${b.dataset.level}: ${b.innerText.replace(/\s+/g, ' ')} | ${document.querySelector('#bosses .bp-say p + p').innerText}`; }));
      console.log('     bests:', bestText.join(' || '));
      ok(/hyperion-easy: Easy A \| Your best: A 742 · 2:11/.test(bestText.join('|')) && /hyperion-normal: Normal \| Cleared · 3:21/.test(bestText.join('|')) && /orvane-normal: Normal B \| Your best: B 588 · 4:23/.test(bestText.join('|')) && /orvane-easy: Easy S \| Your best: S 903/.test(bestText.join('|')) && !/999|611/.test(bestText.join('|')) && /mahoraga-easy: Easy \| You can fall once/.test(bestText.join('|')), 'each difficulty shows its own set 2 best, grade and time alike; no Classic best among them', '');
      await p.screenshot({ path: resolve(out, `bosses-${tag}-bests.png`) });
      await p.evaluate(() => localStorage.removeItem('small-magic.boss-best'));
    } else {
      const s = await smallest(p);
      console.log(`     ${tag} smallest text: ${s.min}px (${s.what})`);
      await p.screenshot({ path: resolve(out, `bosses-${tag}.png`) });
      const box = await p.locator('#bosses button[data-boss="orvane"][data-level="normal"]').boundingBox();
      await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(150);
      await p.screenshot({ path: resolve(out, `bosses-${tag}-mouse-orvane-normal.png`) });
    }
    const v = await inView(p);
    ok(v.fits && v.scroll <= 2, `${tag}: the Bosses page fits, nothing scrolls`, JSON.stringify(v));
    // (the leaderboard, here with no Patch, says where it is; Esc goes back to the main menu)
    if (w === 1280) {
      m = await lobby(p);
      ok(m.page === 'bosses' && /Leaderboards appear when playing on Patch/.test(m.text), 'the leaderboard with no Patch says where it is');
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      ok((await lobby(p)).page === 'main' && !(await onStage(p)).shown, 'Esc: from Bosses to the main menu; the stage put away');
    }
    await p.context().close();
  }

  // ---- results, as a fight's end hands them in, graded by the game ----
  for (const [w, h] of SIZES) {
    const p = await openPage('?boss=orvane&nopad&nomusic', { w, h });
    await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(800);
    const tag = `${w}x${h}`;
    const bosses = w === 1280 ? ['orvane', 'mahoraga', 'hyperion'] : ['orvane', 'hyperion'];
    for (const boss of bosses) {
      // (the fights, found by skill, for each grade; a win held to C by too few answers; a defeat)
      await p.evaluate(installFights, { MOST, PAR, LOADOUT });
      const results = await p.evaluate((boss) => {
        const G = window.lab.bossGrade, want = { S: null, A: null, B: null };
        for (let q = 1; q >= 0; q -= 0.005) { const r = window.__fightOf(boss, q); const g = G(r); if (g.grade in want && want[g.grade] === null && !g.capped) want[g.grade] = Object.assign(r, g); }
        const c = window.__fightOf(boss, 0.9); for (const k of ['perfect', 'counters', 'breaks', 'thermal', 'verdictBroken', 'slips', 'jams', 'cuts', 'evaded', 'sunCuts', 'novaUnhurt']) c[k] = 0; if (boss === 'orvane') c.breaks = 2; else if (boss === 'mahoraga') c.jams = 2; else { c.sunCuts = 1; c.novaUnhurt = 1; }
        c.time = boss === 'hyperion' ? 70 : 95; c.damage = 0; Object.assign(c, G(c));
        const lost = Object.assign(window.__fightOf(boss, 0.15), { won: false, time: boss === 'orvane' ? 23.9 : boss === 'mahoraga' ? 41.2 : 27.4 }); Object.assign(lost, G(lost));
        return { ...want, heldC: c, lost };
      }, boss);
      for (const [name, r] of Object.entries(results)) {
        if (!r) { ok(false, `${boss}: a ${name} found`); continue; }
        if (w !== 1280 && !['B', 'heldC', 'lost'].includes(name) && !(boss === 'hyperion' && name === 'A')) continue;
        await p.evaluate((x) => window.lab.bossUi.ended(x), r);
        await p.waitForTimeout(350);
        const m = await lobby(p), next = await p.evaluate(() => document.querySelector('#bosses .rp-next')?.innerText);
        const label = `${tag} ${boss} ${name}`;
        console.log(`     ${label}: ${r.won ? `${r.grade} ${r.score}${r.capped ? ' (held)' : ''}` : 'lost'} · answers ${r.answers} · next: ${next}`);
        ok(m.page === 'result' && m.at?.do === 'retry', `${label}: the result, Retry chosen at first`);
        if (name === 'heldC') ok(r.grade === 'C' && r.capped && /Held to C/.test(next ?? ''), `${label}: held to C, and says why`, next);
        if (name === 'lost') ok(/Defeat\s+Time\s+\d:\d\d\s+Hit most by/.test(m.text), `${label}: "Defeat", how long it was, and what hit most`);
        if (r.won && r.grade !== 'S' && name !== 'heldC') ok(/= [SABC]$/.test(next ?? ''), `${label}: one line of what raises the grade`, next);
        const v = await inView(p);
        ok(v.fits && v.scroll <= 2, `${label}: fits, nothing scrolls`, JSON.stringify(v));
        if (w === 1280) { const s = await smallest(p); ok(s.min >= 13, `${label}: nothing read under 13 px`, JSON.stringify(s)); }
        await p.screenshot({ path: resolve(out, `result-${tag}-${boss}-${name}.png`) });
      }
    }
    // (an Easy result: its own board and difficulty said)
    if (w === 1280) {
      await p.evaluate(() => { const r = window.__fightOf('orvane', 0.6); r.level = 'easy'; Object.assign(r, window.lab.bossGrade(r)); window.lab.bossUi.ended(r); });
      await p.waitForTimeout(300);
      ok(/Orvane · Easy/.test((await lobby(p)).text), 'an Easy result says Easy');
      await p.screenshot({ path: resolve(out, `result-${tag}-orvane-easy.png`) });
    }
    await p.context().close();
  }

  // ---- the leaderboards, with Patch stood in for: rows, your own; a board that fails to read; a post that fails ----
  const fakePatch = () => {
    const me = { id: 'p2', name: 'You' };
    const rows = [{ rank: 1, player: { id: 'p1', name: 'Ashwalker' }, value: 931 }, { rank: 2, player: { id: 'p3', name: 'Mirelle' }, value: 802 }, { rank: 3, player: me, value: 655 }, { rank: 4, player: { id: 'p4', name: 'Tobin of the Reeds' }, value: 512 }];
    window.__fail = new Set();
    window.patch = { ready() {}, getPlayer: async () => me, score: async (stat) => { if (window.__fail.has('post')) { const e = new Error('server_error'); e.code = 'server_error'; throw e; } window.__posted.push(stat); return true; }, leaderboard: async (stat) => { if (window.__fail.has(stat)) { const e = new Error('unavailable'); e.code = 'unavailable'; throw e; } return ['boss-mahoraga-easy', 'boss-varuun-easy'].includes(stat) ? [] : rows; } };
    window.__posted = [];
    // (this browser's own bests: one on a set 2 board, one on a Classic board)
    try { localStorage.setItem('small-magic.boss-best', JSON.stringify({ 'orvane-2': { v: 1, score: 784, grade: 'A', time: 117.4 }, mahoraga: { v: 1, score: 512, grade: 'C', time: 388 } })); } catch { /* none */ }
  };
  for (const [w, h] of SIZES) {
    const p = await openPage('?boss=orvane&nopad&nomusic', { w, h, patch: fakePatch });
    await p.mouse.click(w / 2, h / 2); await p.waitForTimeout(800);
    const tag = `${w}x${h}`;
    await p.evaluate(() => { window.lab.bossFight.leave(); });
    await p.evaluate(() => { window.__fail.add('boss-orvane-2-easy'); });
    await p.evaluate(() => window.lab.bossUi.act({ do: 'bosses' })); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !document.querySelector('#lobby button[data-do="boards"]')), `${tag}: no separate Leaderboards page`);
    // (a difficulty taken in hand, as the mouse does)
    const take = (boss, level) => p.evaluate(([b, l]) => document.querySelector(`#bosses button[data-boss="${b}"][data-level="${l}"]`).dispatchEvent(new MouseEvent('mousemove', { bubbles: true })), [boss, level]);
    const board = () => p.evaluate(() => document.querySelector('#bosses .lp-board')?.innerText.replace(/\s+/g, ' '));
    const picks = await p.evaluate(() => [...document.querySelectorAll('#bosses button[data-do="fight"]')].map((b) => [b.dataset.boss, b.dataset.level]));
    // (the headings, Training and Back stay where they are, whichever board is shown: full, empty, failed)
    const where = () => p.evaluate(() => [...document.querySelectorAll('#bosses .lp h2, #bosses .bs-foot button')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top].map((x) => Math.round(x * 2) / 2); }));
    let ref = null; const moved = [], seen = [];
    for (const [boss, level] of picks) {
      await take(boss, level); await p.waitForTimeout(500);
      const at = await where(), t = await board(), id = `${boss}-${level}`;
      if (!ref) ref = at; else if (JSON.stringify(at) !== JSON.stringify(ref)) moved.push(id);
      const name = boss === 'mahoraga' ? NAMES.mahoraga.name : boss;
      seen.push(`${id}: ${new RegExp(`^Leaderboard ${name} · ${level}`, 'i').test(t) ? '' : 'WRONG BOARD '}${/Ashwalker/.test(t) ? 'rows' : /No clears yet/.test(t) ? 'empty' : /couldn.t be loaded/.test(t) ? 'failed' : t}`);
      await p.screenshot({ path: resolve(out, `boards-${tag}-${id}.png`) });
      const v = await inView(p); if (!v.fits || v.scroll > 2) ok(false, `${tag} ${id}: fits, nothing scrolls`, JSON.stringify(v));
    }
    console.log('     boards:', seen.join(' | '));
    ok(seen.length === 10 && !seen.some((s) => /WRONG/.test(s)) && seen.filter((s) => /: rows$/.test(s)).length === 8 && seen.includes('orvane-easy: failed') && seen.includes('mahoraga-easy: empty'), `${tag}: the board is the difficulty in hand's, all 10; the empty one says so; the failed one says it could not be loaded`);
    ok(moved.length === 0, `${tag}: going through all 10 boards moves neither the headings nor Back`, moved.join(' '));
    if (w === 1280) {
      const s = await smallest(p); ok(s.min >= 13, `${tag} boards: nothing read under 13 px`, JSON.stringify(s));
      await take('orvane', 'normal'); await p.waitForTimeout(250);
      ok(await p.evaluate(() => document.querySelectorAll('#bosses .lb .me').length === 1 && /^3 You/.test(document.querySelector('#bosses .lb .me').innerText.replace(/\s+/g, ' '))), 'your own place is marked, once');
      // (Try again, with the keys: at the end of his row; read, the choice is back on the difficulty, and no fight begun)
      await take('orvane', 'easy'); await p.waitForTimeout(250);
      await p.evaluate(() => window.__fail.delete('boss-orvane-2-easy'));
      ok(await p.evaluate(() => Boolean(document.querySelector('#bosses button[data-do="reread"]'))), 'a failed read offers Try again');
      await p.locator('#bosses button[data-do="reread"]').hover(); await p.waitForTimeout(100);
      ok((await lobby(p)).at?.do === 'reread', 'the mouse over Try again: chosen, the board still his');
      await p.keyboard.press('Enter'); await p.waitForTimeout(500);
      const after = await lobby(p);
      ok(/^Leaderboard Orvane · Easy .*Ashwalker/.test(await board()) && after.page === 'bosses' && after.at?.boss === 'orvane' && after.at.level === 'easy', 'Try again reads it, and the choice is back on the difficulty', JSON.stringify(after.at));
      // (posting: a set 2 clear goes to its own stat; a Classic one (no set) is never posted)
      await p.evaluate(() => { const r = { v: 2, boss: 'orvane', level: 'normal', won: true, time: 212.4, hits: 4, damage: 61, most: null, perfect: 6, slips: 2, counters: 3, breaks: 2, verdictBroken: 1, thermal: 0, deflects: 0, cuts: 0, jams: 0, adaptations: 0, casts: {}, loadout: ['fire', 'frost', 'wind', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'domain'] }; Object.assign(r, window.lab.bossGrade(r)); window.lab.bossUi.ended(r); });
      await p.waitForTimeout(700);
      const classicPost = await p.evaluate(() => ({ posted: [...window.__posted], text: document.getElementById('lobby').innerText }));
      ok(classicPost.posted.length === 0 && /This clear cannot be posted/.test(classicPost.text), 'a Classic result (no set) is never posted', JSON.stringify(classicPost.posted));
      for (const [lv, want] of [['normal', 'boss-orvane-2'], ['easy', 'boss-orvane-2-easy']]) {
        await p.evaluate((lv) => { const r = { v: 3, set: 2, boss: 'orvane', level: lv, won: true, time: 212.4, hits: 4, damage: 61, most: null, perfect: 6, slips: 2, counters: 3, breaks: 2, verdictBroken: 1, thermal: 0, deflects: 1, cuts: 0, jams: 0, adaptations: 0, casts: {}, loadout: ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain'] }; Object.assign(r, window.lab.bossGrade(r)); window.lab.bossUi.ended(r); }, lv);
        await p.waitForTimeout(700);
        const got = await p.evaluate(() => window.__posted.slice(-1)[0]);
        ok(got === want, `a set 2 ${lv} clear is posted to ${want}`, got);
      }
      await p.evaluate(() => { const r = { v: 3, set: 2, boss: 'mahoraga', level: 'normal', won: true, time: 250, hits: 6, damage: 140, most: null, perfect: 0, slips: 9, counters: 0, breaks: 0, verdictBroken: 0, thermal: 0, deflects: 0, cuts: 2, jams: 3, adaptations: 9, casts: {}, loadout: ['fire', 'frost', 'smite', 'earth', 'singularity', 'vermilion', 'time', 'cleave', 'shrine'] }; Object.assign(r, window.lab.bossGrade(r)); window.lab.bossUi.ended(r); });
      await p.waitForTimeout(700);
      const vp = await p.evaluate(() => [...window.__posted]);
      ok(vp.slice(-1)[0] === 'boss-varuun' && !vp.some((x) => /^boss-(orvane|mahoraga)(-easy)?$/.test(x)), 'his set 2 clear is posted to boss-varuun; nothing ever to a Classic stat', vp.join(' '));
      // a post that fails: Try posting again
      await p.evaluate(() => { window.__fail.add('post'); });
      await p.evaluate(() => { const r = { v: 3, set: 2, boss: 'orvane', level: 'normal', won: true, time: 212.4, hits: 4, damage: 61, most: { move: 'rend', name: 'Rend', n: 2 }, perfect: 6, slips: 2, counters: 3, breaks: 2, verdictBroken: 1, thermal: 0, deflects: 0, cuts: 0, jams: 0, adaptations: 0, casts: {}, loadout: ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain'] }; Object.assign(r, window.lab.bossGrade(r)); window.lab.bossUi.ended(r); });
      await p.waitForTimeout(700);
      const failedPost = await lobby(p), buttons = await p.evaluate(() => [...document.querySelectorAll('#bosses button')].map((b) => b.dataset.do));
      ok(/couldn.t be posted/.test(failedPost.text) && buttons.includes('repost'), 'a failed post offers Try posting again', buttons.join(' '));
      await p.screenshot({ path: resolve(out, `result-${tag}-post-failed.png`) });
      await p.evaluate(() => { window.__fail.delete('post'); document.querySelector('#bosses button[data-do="repost"]').click(); }); await p.waitForTimeout(800);
      ok(/Posted to the leaderboard: #3/.test((await lobby(p)).text), 'and trying again posts it');
      await p.screenshot({ path: resolve(out, `result-${tag}-posted.png`) });
    }
    await p.context().close();
  }
  // ---- on touch: a phone on its side; the board's own difficulties show another board, and begin nothing ----
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 300)}`));
    await p.addInitScript(fakePatch); await p.goto(`${base}?nopad&nomusic`);
    await p.waitForFunction(() => window.lab?.ready && document.body.classList.contains('covered'), null, { timeout: 240000 });
    await p.evaluate(() => document.querySelector('#lobby button[data-do="bosses"]').click()); await p.waitForTimeout(1500);
    const url = p.url(), board = () => p.evaluate(() => document.querySelector('#bosses .lp-tabs [aria-pressed="true"]')?.innerText);
    await p.locator('#bosses .lp-tabs [data-look="hard"]').tap(); await p.waitForTimeout(300);
    const a = await lobby(p);
    ok(a.page === 'bosses' && a.at?.boss === 'hyperion' && a.at.level === 'hard' && await board() === 'Hard' && p.url() === url, 'touch: Hard over the board shows its board, and begins no fight', JSON.stringify(a.at));
    await p.locator('#bosses .bp-b[data-boss="orvane"] .bp-n').tap(); await p.waitForTimeout(300);
    ok((await lobby(p)).at?.boss === 'orvane' && p.url() === url, 'touch: a tap on a name takes him in hand, and his board');
    // (the names are more than the view is tall: they scroll, the board stays, whole and in the view)
    for (const id of ['erebus', 'mahoraga']) {
      await p.locator(`#bosses .bp-b[data-boss="${id}"] .bp-n`).tap(); await p.waitForTimeout(700);
      const b = await p.evaluate(() => { const r = document.querySelector('#bosses .lp-board').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
      ok(b[0] > 422 && b[1] >= 0 && b[2] <= 844 && b[3] <= 390 && (await lobby(p)).at?.boss === id, `touch: ${id} in hand, the whole board in view`, b.join(' '));
    }
    await p.screenshot({ path: resolve(out, 'boards-844x390-touch.png') });
    await ctx.close();
  }
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
} finally { await browser.close(); server.close(); }
console.log(bad ? `${bad} FAILED` : 'all pass');
process.exit(bad ? 1 : 0);
