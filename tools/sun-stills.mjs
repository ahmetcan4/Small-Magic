// Stills of Hyperion's two pages that the checks do not take (hyperion-summon H-W2): his study in the Spellbook, and his
// Boss Mode fight fought again with Retry (no page load). To SHOTS (default: the sprint's H-W2 folder). Under the
// machine-wide Chrome lock:
//   node tools/with-chrome-lock.mjs node tools/sun-stills.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const SHOTS = process.env.SHOTS ?? 'C:/Users/Oddava/Projects/wizard-game-design/sprint2/shots/H-W2';
mkdirSync(SHOTS, { recursive: true });
const port = 5569;
const server = spawn(process.execPath, ['tools/serve.mjs', process.env.DIST ?? 'dist', String(port)]);
let browser;
const errors = [];
try {
  await once(server.stdout, 'data');
  browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--enable-unsafe-webgpu'] });
  const open = async (query) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(`${query}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU|powerPreference/i.test(m.text())) errors.push(`${query}: ${m.text().slice(0, 300)}`); });
    await page.goto(`http://127.0.0.1:${port}/?capture&nopad&nomusic&q=low&${query}`);
    await page.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
    return page;
  };
  // ---- his study in the book ----
  {
    const page = await open('sandbox');
    const at = await page.evaluate(async () => {
      const L = window.lab; L.begin?.(); L.third = true;
      const i = L.keyIndex('hyperion');
      L.book.open(L.spells.selected); L.book.show(i);
      for (let k = 0; k < 90; k++) { L.step(1 / 60); await new Promise((r) => requestAnimationFrame(r)); }
      return { at: L.book.at, i, shown: L.book.shown, name: document.querySelector('#book')?.textContent?.includes('Hyperion') };
    });
    console.log('book', JSON.stringify(at));
    assert.ok(at.shown && at.at === at.i && at.name, `the book shows his study: ${JSON.stringify(at)}`);
    await page.screenshot({ path: join(SHOTS, 'book-hyperion-study.png') });
    console.log(`still ${join(SHOTS, 'book-hyperion-study.png')}`);
    await page.close();
  }
  // ---- Boss Mode: lost, then Retry, fought again here ----
  {
    const page = await open('boss=hyperion&level=normal');
    const r = await page.evaluate(() => {
      const L = window.lab, H = L.hyperion, B = L.bossFight, step = (n) => L.step(1 / 30, n);
      window.__mark = 'this page';
      if (B.phase === 'idle') B.enter('hyperion', 'normal');
      for (let i = 0; i < 30 && B.phase !== 'fight'; i++) step(1);
      H.bossHud.hit(300, 'test', H.titan.chest); H.bossHud.hurt(400, L.walker.feet); step(2);
      const lost = H.outcome;
      for (let i = 0; i < 400 && B.phase !== 'done'; i++) step(1);
      L.retryHyperion(); step(4);
      const { x, z, yaw } = H.titan.at; L.teleport(x + Math.sin(yaw) * 45, z + Math.cos(yaw) * 45, x, z); L.walker.pitch = 0.05;
      step(60);
      return { lost, phase: B.phase, outcome: H.outcome, you: H.bossHud.you, boss: H.bossHud.boss, mark: window.__mark };
    });
    console.log('retry', JSON.stringify(r));
    assert.ok(r.lost === 'lost' && r.phase === 'fight' && !r.outcome && r.mark === 'this page', JSON.stringify(r));
    await page.evaluate(() => window.lab.step(1 / 60));
    await page.screenshot({ path: join(SHOTS, 'boss-hyperion-retry.png') });
    console.log(`still ${join(SHOTS, 'boss-hyperion-retry.png')}`);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('all pass');
} finally {
  if (errors.length) console.log('errors', errors);
  await browser?.close();
  server.kill();
}
