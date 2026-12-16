// The player's profile in the built page (dist/), headless and muted: what it must do, tried, with stills to look at.
//   - as a guest with no Patch: the face at the top right of the title, Profile in the menu, its three tabs by the keys, the
//     feats shown by whether they are won, nothing past the view or under 13 px, new or well played, and nothing left moving
//     where less movement is asked for; a spell cast counted, the banner up and gone, and held back in a fight; a new Wizard
//     Rank said once, after a lull, put away by a click that does nothing else, and said next time if it could not be;
//   - a fight's result beside what came before (a first clear, a better one, a worse, a defeat), and the way to the profile from it;
//   - signed in on Patch (stood in for): the bests Patch kept joined in, a crown worn; and a Patch whose every call fails.
//   CHROME=... node tools/profile-check.mjs [outdir] [--port 5683]
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), args = process.argv.slice(2);
const port = Number(args.includes('--port') ? args[args.indexOf('--port') + 1] : 5683);
const out = resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--port') ?? resolve(here, 'shots/work/profile')); mkdirSync(out, { recursive: true });
const root = resolve(here, 'dist');
const types = { '.webp': 'image/webp', '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ogg': 'audio/ogg', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = createServer((req, res) => {
  let file = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(port, '127.0.0.1', r));
const base = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
let bad = 0;
const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; };
const errors = [];
const open = async ({ path = '', patch = null, kept = null, size = [1280, 720], touch = false, calm = false } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(`${path || 'title'}: pageerror ${e.message.slice(0, 220)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`${path || 'title'}: ${m.text().slice(0, 220)}`); });
  await p.addInitScript(({ kept, patch }) => {
    if (kept && !localStorage.getItem('small-magic.profile.v1')) for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v);
    if (patch === 'on') window.patch = { ready() {}, getPlayer: async () => ({ id: 'p1', name: '<b>Tester</b>', handle: 'tester_wiz', picture: 'ui/15.webp' }), score: async () => true, stats: async () => ({ 'boss-hyperion-normal': 842, 'boss-erebus-normal': 888, 'boss-varuun': 911 }), leaderboard: async (s) => [{ rank: 1, player: { id: 'x', name: 'Eclipse Rival', handle: 'rival99', picture: 'ui/erebus.webp' }, value: 990 }, { rank: s === 'boss-varuun' ? 2 : 9, player: { id: 'p1', name: '<b>Tester</b>', handle: 'tester_wiz', picture: 'ui/15.webp' }, value: 911 }] };
    if (patch === 'broken') { const no = async () => { throw new Error('down'); }; window.patch = { ready() {}, getPlayer: no, score: no, stats: no, leaderboard: no }; }
    if (patch === 'guest') window.patch = { ready() {}, getPlayer: async (o) => (o?.signIn ? { id: 'p1', name: 'Tester' } : null), score: async () => true, stats: async () => ({}), leaderboard: async () => [] };
  }, { kept, patch });
  await p.goto(`${base}${path}`);
  await p.waitForFunction(() => window.lab?.profile && document.getElementById('lobby'), null, { timeout: 240000 });
  return p;
};
const still = (p, name) => p.screenshot({ path: join(out, `${name}.png`) });
const tab = (p) => p.evaluate(() => document.querySelector('#profile [role=tab][aria-selected="true"]')?.dataset.tab ?? null);
/** Whether anything read is under 13 px, or anything stands past the view sideways. */
const tidy = (p) => p.evaluate(() => {
  const small = [], wide = [];
  for (const e of document.querySelectorAll('#profile *')) {
    if (e.closest('.cut, .dusk, .bar')) continue;
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12.99) small.push(e.textContent.trim().slice(0, 30));
    if (r.right > innerWidth + 1 || r.left < -1) wide.push(e.className || e.tagName);
  }
  const s = document.querySelector('.pf-scroll'); if (s.scrollWidth > s.clientWidth + 1) wide.push('scroll');
  return { small, wide };
});
const MASTER = JSON.stringify({ v: 1, bosses: { 'hyperion-easy': { n: 4, w: 2, grade: 'A', score: 801, time: 188.4 }, 'hyperion-hard': { n: 3 }, 'erebus-normal': { n: 3, w: 2, grade: 'A', score: 834, time: 142.5 }, 'orvane-2': { n: 9, w: 5, clean: 1, streak: 2, best: 4, grade: 'S', score: 912, time: 121.3 }, 'mahoraga-2-easy': { n: 2, w: 1, grade: 'B', score: 640, time: 166 } }, streak: { now: 2, best: 4 }, skills: { perfect: 61, parries: 14, counters: 22, breaks: 18, thermal: 9, deflects: 4, jams: 3, eclipses: 2, clashes: 1 }, duels: { n: 11, w: 6, best: 2, now: 1 }, casts: { fire: 412, frost: 61, earth: 34, explosion: 33, vermilion: 431, purple: 78, gaze: 26, time: 12, domain: 7, king: 2, wind: 6, tornado: 3 }, feats: { sunfall: '2026-11-02', nightfall: '2026-11-06', crownless: '2026-11-09', 'perfect-form': '2026-11-20' }, unseen: ['perfect-form'] });
// (what is settled on a tab a while after it is opened: every bar run, every number up)
const SETTLED = 1900;

try {
  { // ---- a guest, and no Patch ----
    const p = await open();
    await p.waitForFunction(() => lab && document.querySelector('#lobby[data-page="main"]'), null, { timeout: 240000 }); await p.waitForTimeout(1500);
    ok(await p.locator('#me').isVisible(), 'a guest has a face at the top right of the title');
    ok(/Apprentice I/.test(await p.locator('#lobby .list').innerText()), 'Profile is in the menu, with the rank');
    await still(p, '1-title-guest');
    await p.click('#me'); await p.waitForTimeout(SETTLED);
    ok(await tab(p) === 'you', 'the face opens the profile');
    ok(!(await p.locator('#me').isVisible()), 'the face is put away under it');
    ok(!/Sign in/.test(await p.locator('#profile').innerText()), 'no sign-in is offered where there is no Patch');
    await still(p, '2-you-new');
    for (const t of ['feats', 'spells']) { await p.click(`#profile [data-tab=${t}]`); await p.waitForTimeout(SETTLED); await still(p, `2-${t}-new`); }
    await p.click('#profile [data-tab=you]');
    const seen = []; for (let i = 0; i < 3; i++) { await p.keyboard.press(i === 1 ? 'Tab' : 'ArrowRight'); seen.push(await tab(p)); }
    ok(seen.join() === 'feats,spells,you', 'the keys turn the tabs', seen.join());
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.getElementById('lobby').dataset.page) === 'main', 'Esc goes back to the title');
    await p.context().close();
  }
  for (const [name, size, touch] of [['desktop', [1280, 720]], ['wide', [1920, 1080]], ['phone', [844, 390], true], ['upright', [390, 844], true]]) {
    const p = await open({ size, touch, kept: { 'small-magic.profile.v1': MASTER } });
    await p.waitForFunction(() => document.querySelector('#lobby[data-page="main"]'), null, { timeout: 240000 }); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelector('#rotate-guard.on .rg-skip')?.click()); await p.waitForTimeout(500);
    await still(p, `3-${name}-title`);
    ok(await p.locator('#me .new').count() === 1, `${name}: a light for a feat not looked at`);
    await p.evaluate(() => document.getElementById('me').click()); await p.waitForTimeout(600);
    ok(await tab(p) === 'feats' && await p.locator('#profile h4 .new').count() >= 1, `${name}: it opens at the feats, the new ones marked`);
    for (const t of ['feats', 'spells', 'you']) {
      await p.click(`#profile [data-tab=${t}]`); await p.waitForTimeout(SETTLED);
      const d = await tidy(p); ok(!d.small.length && !d.wide.length, `${name}, ${t}: all of it readable and in the view`, JSON.stringify(d).slice(0, 200));
      await still(p, `4-${name}-${t}`);
    }
    if (name === 'desktop') {
      const n = () => p.evaluate(() => [document.querySelectorAll('#profile .card.won').length, document.querySelectorAll('#profile .card.lock').length].join());
      await p.click('#profile [data-tab=feats]'); const all = await n(); await p.keyboard.press('Enter'); const won = await n(); await p.keyboard.press('Enter'); const lock = await n(); await p.waitForTimeout(SETTLED); await still(p, '4-desktop-locked'); await p.click('#profile [data-show=all]');
      ok(all === await n() && won === `${all.split(',')[0]},0` && lock === `0,${all.split(',')[1]}`, 'Enter goes round what feats are shown', `${all} / ${won} / ${lock}`);
      for (const t of ['you', 'spells']) { await p.click(`#profile [data-tab=${t}]`); await p.waitForTimeout(SETTLED); await p.evaluate(() => { document.querySelector('.pf-scroll').scrollTop = 1e5; }); await p.waitForTimeout(200); await still(p, `4-desktop-${t}-end`); }
    }
    ok(await p.evaluate(() => lab.profile.unseen) === 0, `${name}: the light is out once they are looked at`);
    await p.context().close();
  }
  { // ---- the sandbox: a spell counted, the banner ----
    const p = await open({ path: '?sandbox&nopad&nomusic' });
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 240000 });
    await p.mouse.click(640, 360); await p.waitForTimeout(1500);
    const at = await p.evaluate(() => { lab.spells.select?.(lab.keyIndex('fire')); return lab.profile.ledger.casts.fire; });
    await p.waitForTimeout(400); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => lab.profile.ledger.casts.fire) === at + 1, 'a spell cast in the sandbox is counted once', JSON.stringify(await p.evaluate(() => lab.profile.ledger.casts)).slice(0, 80));
    await p.evaluate(() => { document.body.classList.add('hud-hush'); lab.profile.duel({ won: true, online: true, dealt: 200, score: { you: 3, foe: 1 } }); }); await p.waitForTimeout(700);
    ok(await p.evaluate(() => lab.toast.waiting === 1 && !lab.toast.up), 'the banner waits while the HUD is hushed');
    await p.evaluate(() => document.body.classList.remove('hud-hush')); await p.waitForTimeout(1500);
    ok(await p.locator('#feat-toast.on').count() === 1, 'and comes after'); await still(p, '5-banner');
    await p.waitForTimeout(5600); ok(!(await p.locator('#feat-toast').isVisible()), 'and goes by itself');
    // a new rank, in play: not while spells are being cast; then over the meadow; put away by a press that casts nothing
    const casts = () => p.evaluate(() => Object.values(lab.profile.ledger.casts).reduce((a, n) => a + n, 0));
    await p.evaluate(() => { for (let i = 0; i < 12; i++) lab.profile.duel({ won: true, online: true, dealt: 50, score: { you: 3, foe: 1 } }); });
    const shot = async () => { await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(700); };
    for (let i = 0; i < 6; i++) await shot();
    ok(await p.evaluate(() => !lab.toast.rising && lab.profile.ledger.told === 0 && lab.profile.rank.i > 0), 'a new rank waits while spells are being cast');
    await p.waitForFunction(() => lab.toast.rising, null, { timeout: 8000 }); await p.waitForTimeout(2300); await still(p, '5-rank-up-in-play');
    const n = await casts(); await p.mouse.click(640, 360); await p.waitForTimeout(700);
    ok(await casts() === n && await p.evaluate(() => !lab.toast.rising && lab.profile.ledger.told === lab.profile.rank.i), 'a click puts it away, and casts nothing');
    // (and Space, over a game, puts it away and is the jump it always is: twice flies)
    await p.evaluate(() => { for (let i = 0; i < 40; i++) lab.profile.duel({ won: true, online: true, dealt: 50, score: { you: 3, foe: 1 } }); });
    await p.waitForFunction(() => lab.toast.rising, null, { timeout: 30000 }); await p.waitForTimeout(1000);
    await p.keyboard.press('Space'); await p.waitForTimeout(110); await p.keyboard.press('Space'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !lab.toast.rising && lab.walker.flying), 'Space puts it away and is still the jump: twice flies');
    await p.context().close();
  }
  { // ---- a fight's result ----
    const p = await open({ path: '?boss=mahoraga&nopad&nomusic', patch: 'guest' });
    await p.waitForFunction(() => window.lab?.ready && lab.bossUi, null, { timeout: 240000 });
    await p.mouse.click(640, 360); await p.waitForTimeout(1200);
    const r = { boss: 'mahoraga', level: 'normal', set: 2, won: true, time: 150.6, hits: 3, damage: 40, perfect: 4, slips: 4, counters: 1, breaks: 0, verdictBroken: 0, thermal: 1, deflects: 0, cuts: 1, jams: 2, adaptations: 20, answers: 6, casts: {}, loadout: [], parts: { won: 150, answers: 225, unhurt: 167, time: 120 }, score: 784, grade: 'A' };
    const text = () => p.evaluate(() => document.getElementById('bosses').innerText.replace(/\s+/g, ' '));
    ok(await p.evaluate(() => lab.profile.totals.attempts) === 1, 'the fight begun is an attempt');
    const rose = [];
    for (const [name, x, want] of [['first', r, /First clear!.*XP/], ['better', { ...r, score: 866, time: 138.2 }, /\+82 pts New best!.*12\.4s faster.*2-win streak/], ['worse', { ...r, score: 640, grade: 'B', time: 190 }, /226 short of your best, 866/], ['firstS', { ...r, score: 930, grade: 'S', time: 120, damage: 0 }, /First S-Rank!.*New best!/], ['lost', { ...r, won: false, score: 0, grade: null, most: { name: 'Shockwave', n: 4 }, tip: 'Next time: dash through it' }, /Defeat/]]) {
      await p.evaluate((x) => lab.bossUi.ended(x), x); await p.waitForTimeout(2000);
      const t = await text(); ok(want.test(t), `result, ${name}`, t.slice(0, 210)); await still(p, `6-result-${name}`);
      // (a new rank comes once the result has had its say. Enter puts it away, and is not the Retry under it)
      await p.waitForTimeout(1200); if (!(await p.evaluate(() => lab.toast.rising))) continue;
      rose.push(name); await p.waitForTimeout(1900); if (rose.length === 1) await still(p, '6-rank-up');
      await p.keyboard.press('Enter'); await p.waitForTimeout(600);
      ok(await p.evaluate(() => !document.getElementById('rank-up') && document.getElementById('lobby').dataset.page === 'result' && !lab.toast.rising), `the new rank after ${name} is put away by Enter, with the result left as it was`);
    }
    ok(rose[0] === 'first' && await p.evaluate(() => lab.profile.ledger.told === lab.profile.rank.i), 'each new rank is said once', rose.join());
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => lab.profile.totals.attempts) === 5, 'each of them one attempt, no more');
    await p.locator('#bosses [data-do=profile], #bosses button:has-text("Profile")').first().click(); await p.waitForTimeout(400);
    ok(await tab(p) === 'feats', 'the profile opens from a result, at the feats it won');
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(SETTLED); await still(p, '7-you-sign-in');
    await p.keyboard.press('Enter'); await p.waitForTimeout(900);
    ok(/Tester/.test(await p.locator('#profile .name').innerText()), 'Enter signs in, and it is theirs');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(/Defeat/.test(await text()), 'and Back is the result again');
    await p.context().close();
  }
  { // ---- less movement asked for; and a rank reached as the page was left, said when it is next up ----
    const p = await open({ calm: true, kept: { 'small-magic.profile.v1': MASTER.replace('{"v":1', '{"v":1,"told":1') } });
    await p.waitForFunction(() => lab.toast?.rising, null, { timeout: 240000 }); await p.waitForTimeout(300); await still(p, '10-calm-rank-up');
    ok(await p.evaluate(() => !document.querySelector('#rank-up').getAnimations({ subtree: true }).some((a) => a.effect.getTiming().duration > 600)), 'a rank left unsaid is said next time, and still, where that is asked for');
    await p.waitForTimeout(700); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    for (const t of ['you', 'feats', 'spells']) { await p.evaluate((t) => { if (!document.querySelector('#profile:not([hidden])')) document.getElementById('me').click(); document.querySelector(`#profile [data-tab=${t}]`).click(); }, t); await p.waitForTimeout(150); ok(await p.evaluate(() => document.getElementById('profile').getAnimations({ subtree: true }).length) === 0, `${t}: nothing moves`); }
    await p.context().close();
  }
  { // ---- on Patch ----
    const p = await open({ patch: 'on' });
    await p.waitForFunction(() => lab.profile.crowns.length, null, { timeout: 60000 });
    ok(await p.locator('#me .worn').count() === 1, 'on a podium, the face wears its crown');
    ok(await p.evaluate(() => document.querySelector('#lobby [data-do=profile] small').textContent === `${lab.profile.rank.name} ${lab.profile.rank.numeral}`), 'the title says the rank that Patch\'s record makes it'); await still(p, '8-title-patch');
    ok(await p.evaluate(() => lab.profile.unseen === 0 && !lab.toast.up), 'what Patch already had of them is joined without a banner');
    await p.evaluate(() => document.getElementById('me').click()); await p.waitForTimeout(SETTLED); await still(p, '9-you-patch');
    const t = await p.locator('#profile').innerText(); ok(/<b>Tester<\/b>/.test(t) && /@tester_wiz/.test(t) && /Erebus/.test(t) && /842/.test(t) && /888/.test(t) && /911/.test(t) && /Silver/.test(t), 'their name (as text), @handle, 4 bosses, bests and place are on the page');
    ok(await p.locator('#profile .crest .face img').count() === 1, 'their Patch pfp is drawn in the crest');
    // (the Bosses page's inline leaderboard: every row carries a pfp, and clicking a player opens their dossier)
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.click('#lobby [data-do=bosses]'); await p.waitForTimeout(900); await still(p, '9b-leaderboard-pfps');
    ok(await p.locator('#bosses .lb .face img').count() >= 2 && await p.locator('#bosses .lb .lb-click').count() >= 2, 'leaderboard rows show pfps and are clickable');
    await p.locator('#bosses .lb .lb-click[data-lb-who="0"]').click(); await p.waitForTimeout(SETTLED); await still(p, '9c-inspect-rival');
    const rt = await p.locator('#profile').innerText();
    ok(/Eclipse Rival/.test(rt) && /@rival99/.test(rt) && /990/.test(rt) && /Erebus/.test(rt) && await p.locator('#profile .crest .face img').count() === 1, 'clicking a rival opens their dossier with pfp, @handle and boss standings');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await p.locator('#bosses .lb').count() === 1, 'and Esc goes back to the Bosses page leaderboard');
    await p.context().close();
    const q = await open({ patch: 'broken', kept: { 'small-magic.profile.v1': MASTER } }); await q.waitForTimeout(2500);
    ok(await q.evaluate(() => lab.profile.totals.clears) === 10 && await q.locator('#me').isVisible(), 'with Patch failing, all of it is as it was');
    await q.context().close();
  }
} finally { await browser.close(); server.close(); }
ok(!errors.length, 'no errors on any page', errors.join('\n     '));
console.log(bad ? `\n${bad} failed; stills in ${out}` : `\nall well; stills in ${out}`);
process.exit(bad ? 1 : 0);
