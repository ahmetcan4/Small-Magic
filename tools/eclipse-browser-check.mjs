// Focused browser integration check for the hidden spell codex, GEAR5 unlock, and Eclipse Sovereign.
// Build first, then run through tools/with-chrome-lock.mjs because this opens Chrome.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(fileURLToPath(import.meta.url), '..', '..'), dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) throw new Error('Build the game first.');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = createServer((req, res) => { let file = normalize(join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname))); if (!file.startsWith(dist)) return res.writeHead(403).end(); if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html'); if (!existsSync(file)) return res.writeHead(404).end('not found'); res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); createReadStream(file).pipe(res); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const errors = [], page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/powerPreference/i.test(m.text())) errors.push(m.text()); }); page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
const base = `http://127.0.0.1:${server.address().port}/?patch-test=1&bare&eclipse-test=1`;
try {
  await page.goto(base); await page.waitForFunction(() => window.lab?.ready && window.lab.eclipseContent?.test, undefined, { timeout: 120000 });
  await page.waitForFunction(() => document.getElementById('title')?.hidden || document.getElementById('title')?.classList.contains('gone'), undefined, { timeout: 60000 });
  const first = await page.evaluate(() => ({ pages: window.lab.spells.bar.map((i) => window.lab.keyIndex), startingIndex: window.lab.keyIndex('spiral-seed'), hero: Boolean(window.lab.eclipseContent.hero) }));
  if (first.startingIndex !== -1) throw new Error(`Secret spell leaked before its shrine: ${first.startingIndex}`);
  for (let i = 0; i < 5; i++) await page.evaluate((n) => window.lab.eclipseContent.test.discover(n), i);
  const pageKeys = await page.evaluate(() => ['spiral-seed', 'soul-crescent', 'shade-caller', 'river-arc', 'sealed-garden'].map((k) => [k, window.lab.keyIndex(k)]));
  if (pageKeys.some(([, i]) => i < 0)) throw new Error(`A seal did not add its spellbook pages: ${JSON.stringify(pageKeys)}`);
  const casts = await page.evaluate(() => {
    const L = window.lab, keys = ['spiral-seed', 'world-seed', 'storm-edge', 'echo-company', 'cinder-dark', 'astral-ward', 'soul-crescent', 'black-court', 'pressure-bell', 'quiet-step', 'spirit-pillar', 'red-rend', 'shade-caller', 'shade-volley', 'shade-knives', 'monarch-aegis', 'night-hook', 'wraith-drake', 'river-arc', 'ember-vow', 'thunder-road', 'daybreak-arc', 'briar-bloom', 'stillglass', 'azure-knot', 'crimson-recoil', 'null-lance', 'impact-star', 'sealed-garden'];
    const result = [];
    for (const key of keys) { const i = L.keyIndex(key); if (i < 0) throw new Error(`Missing reward spell ${key}`); L.spells.select(i); L.spells.press(); L.step(1 / 60, 1); L.spells.release(); L.step(1 / 60, 1); result.push([key, L.spells.cast.key]); }
    return result;
  });
  if (casts.some(([want, got]) => want !== got)) throw new Error(`Reward cast selection mismatch: ${JSON.stringify(casts)}`);
  await page.evaluate(() => window.lab.eclipseContent.test.discover(5));
  await page.waitForFunction(() => window.lab.eclipseContent.boss?.phase === 1, undefined, { timeout: 5000 });
  await page.screenshot({ path: join(root, 'work', 'eclipse-sovereign-phase1.png') });
  await page.evaluate(() => { const L = window.lab, B = L.eclipseContent.boss, at = B.pos.clone(); for (let i = 0; i < 8; i++) L.entities.harm({ kind: 'blow', at, r: 2, amount: 220, from: 'player', spell: 'gear5-rift' }); L.step(1 / 60, 1); });
  const phase2 = await page.evaluate(() => window.lab.eclipseContent.boss?.phase);
  if (phase2 !== 2) throw new Error(`Boss failed to change to phase 2: ${phase2}`);
  for (let i = 0; i < 20; i++) {
    const alive = await page.evaluate(() => { const L = window.lab, B = L.eclipseContent.boss; if (!B) return false; L.entities.harm({ kind: 'blow', at: B.pos.clone(), r: 2, amount: 220, from: 'player', spell: 'gear5-rift' }); L.step(1 / 60, 1); return Boolean(L.eclipseContent.boss); });
    if (!alive) break;
  }
  const won = await page.evaluate(() => ({ boss: Boolean(window.lab.eclipseContent.boss), hero: Boolean(window.lab.eclipseContent.hero?.visible), reward: localStorage.getItem('small-magic.gear5-awakened'), spells: ['gear5-ultimate', 'gear5-rift', 'gear5-dominion', 'gear5-awakening', 'gear5-final-judgment'].map((k) => window.lab.keyIndex(k)) }));
  if (won.boss || won.reward !== '1' || !won.hero || won.spells.some((i) => i < 0)) throw new Error(`Victory reward incomplete: ${JSON.stringify(won)}`);
  const signatureCasts = await page.evaluate(() => {
    const L = window.lab, keys = ['gear5-ultimate', 'gear5-rift', 'gear5-dominion', 'gear5-awakening', 'gear5-final-judgment'], result = [];
    for (const key of keys) { const i = L.keyIndex(key); L.spells.select(i); L.spells.press(); L.step(1 / 60, 1); L.spells.release(); L.step(1 / 60, 1); result.push([key, L.spells.cast.key]); }
    return result;
  });
  if (signatureCasts.some(([want, got]) => want !== got)) throw new Error(`GEAR5 signature spell selection mismatch: ${JSON.stringify(signatureCasts)}`);
  await page.screenshot({ path: join(root, 'work', 'eclipse-gear5-awakened.png') });
  if (errors.length) throw new Error(`Browser errors: ${errors.slice(0, 8).join(' | ')}`);
  console.log(`PASS: five seals unlocked their spell pages; 29 new spell entries selected/cast; Sovereign entered phase 2; victory unlocked GEAR5 and five signature spells, all selected/cast; no browser errors.\n${JSON.stringify({ pageKeys, casts, phase2, won, signatureCasts })}`);
} finally { await browser.close(); await new Promise((r) => server.close(r)); }
