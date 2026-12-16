// A still of every page and screen of the game, for looking them all over at once: the title's menu and what is under it, the
// duel's (two players), the sandbox's and a boss fight's. (The Bosses pages, the results and the boards: boss-pages-look.mjs.)
// npm run build, then `pch dev oddava/small-magic dist --port 5674 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/pages-look.mjs [http://localhost:5674/] [outdir] [1920x1080] [title,sandbox,duel,boss]
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const base = process.argv[2] ?? 'http://localhost:5674/', out = resolve(process.argv[3] ?? 'shots/work/all-pages'); mkdirSync(out, { recursive: true });
const [w, h] = (process.argv[4] ?? '1920x1080').split('x').map(Number);
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
// (only some of them: title, sandbox, duel, boss)
const only = process.argv[5]?.split(','), want = (what) => !only || only.includes(what);
const errors = [], browsers = [];
const open = async (n, more = '') => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(b);
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.setDefaultTimeout(180000);
  p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
  await p.goto(`${base}?nopad&nomusic&test=${n}${more}`);
  return p;
};
const ready = (p) => p.waitForFunction(() => window.lab?.ready);
const shot = async (p, name, wait = 900) => { await p.waitForTimeout(wait); await p.screenshot({ path: join(out, `${name}.png`) }); console.log('shot', name); };
// (one that does not come is said, and the rest are still taken)
const part = async (what, f) => { try { await f(); } catch (e) { console.log(`MISSED ${what}: ${e.message.split('\n')[0]}`); } };
const back = async (p) => { await choose(p, 'back'); await p.waitForTimeout(300); };
try {
  if (want('title')) {
  const p = await open(1);
  await part('title', async () => {
    await p.waitForTimeout(2500); await shot(p, '00-loading', 0);
    await ready(p); await shot(p, '01-title');
    await choose(p, 'duel'); await shot(p, '02-duel'); await choose(p, 'loadout'); await shot(p, '03-loadout'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); await back(p);
    await choose(p, 'with'); await shot(p, '04-play-with-a-friend');
    await choose(p, 'sbfriend'); await shot(p, '05-sandbox-friend'); await choose(p, 'sbjoin'); await shot(p, '06-sandbox-join-code'); await choose(p, 'sbfriend'); await p.waitForTimeout(300);
    await choose(p, 'sb-host'); await p.waitForFunction(() => /code\s*[A-Z0-9]{6}/.test(document.getElementById('lobby').textContent)); await shot(p, '07-sandbox-hosting'); await choose(p, 'sb-leave'); await p.waitForTimeout(500); await back(p);
    await choose(p, 'settings'); await shot(p, '08-settings'); await choose(p, 'binds'); await shot(p, '09-keybinds'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await choose(p, 'controls'); await shot(p, '10-controls'); await back(p); await choose(p, 'credits'); await shot(p, '11-credits'); await back(p); await back(p);
    await choose(p, 'feedback'); await shot(p, '12-feedback'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  });
  await p.context().browser().close();
  }
  if (want('sandbox')) {
  const p = await open(1);
  await part('sandbox', async () => {
    await ready(p); await choose(p, 'sandbox'); await p.waitForFunction(() => document.getElementById('lobby').hidden); await shot(p, '20-sandbox', 5000);
    await p.keyboard.press('Tab'); await shot(p, '21-spellbook', 1800); await p.keyboard.press('Tab'); await p.waitForTimeout(900);
    await p.keyboard.press('KeyP'); await shot(p, '22-sandbox-pause'); await choose(p, 'settings'); await shot(p, '23-ingame-settings'); await choose(p, 'credits'); await shot(p, '25-ingame-credits'); await back(p); await back(p); await choose(p, 'controls'); await shot(p, '24-sandbox-controls'); await back(p); await choose(p, 'sbfriend'); await shot(p, '26-ingame-invite'); await choose(p, 'sb-host'); await p.waitForFunction(() => /code\s*[A-Z0-9]{6}/.test(document.getElementById('lobby').textContent)); await shot(p, '27-ingame-hosting'); await back(p); await shot(p, '28-pause-while-hosting');
  });
  await p.context().browser().close();
  }
  if (want('duel')) {
  const a = await open(1, '&duel'), b = await open(2, '&duel');
  await part('duel', async () => {
    await ready(a); await ready(b);
    await choose(a, 'friend'); await a.waitForFunction(() => window.lab.net.state.phase === 'waiting'); await shot(a, '30-duel-a-friend'); await back(a);
    await choose(a, 'quick'); await a.waitForFunction(() => window.lab.net.state.phase === 'waiting'); await shot(a, '31-quick-match'); await choose(b, 'quick');
    await a.waitForFunction(() => document.getElementById('lobby').dataset.page === 'versus'); await shot(a, '32-before-the-match', 700);
    await b.click('#duelkit button[data-act="ready"]'); await shot(a, '33-rival-is-ready', 600); await a.click('#duelkit button[data-act="ready"]');
    await a.waitForFunction(() => window.lab.duel.game.phase === 'fight'); await shot(a, '34-duel', 1500);
    await a.keyboard.press('KeyP'); await shot(a, '35-duel-pause'); await choose(a, 'controls'); await shot(a, '36-duel-controls');
  });
  await b.context().browser().close(); await a.context().browser().close();
  const c = await open(1, '&duel');
  await part('duel result', async () => {
    await ready(c); await choose(c, 'practise'); await c.waitForFunction(() => window.lab.duel.game.phase === 'fight');
    await c.evaluate(() => { const D = window.lab.duel; D.game.won.foe = 2; const t = setInterval(() => { if (D.game.phase === 'fight') D.you.hp = 1; if (D.game.phase === 'done') clearInterval(t); }, 100); });
    await c.waitForFunction(() => window.lab.duel.game.phase === 'done', null, { timeout: 120000 }); await shot(c, '37-duel-result', 1500);
  });
  await c.context().browser().close();
  }
  if (want('boss')) {
  const d = await open(1, '&boss=orvane');
  await part('boss', async () => {
    await ready(d); await d.waitForTimeout(800); await d.mouse.click(w / 2, h / 2);
    await d.waitForFunction(() => window.lab.bossFight.phase === 'fight', null, { timeout: 90000 }); await shot(d, '40-boss-fight', 2500);
    await d.keyboard.press('KeyP'); await shot(d, '41-boss-pause'); await choose(d, 'controls'); await shot(d, '42-boss-controls');
  });
  }
} finally { for (const b of browsers) await b.close().catch(() => {}); }
console.log(errors.length ? `errors: ${errors.slice(0, 5).join(' | ')}` : 'no errors');
