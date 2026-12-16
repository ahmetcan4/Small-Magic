// What is written over a shared meadow, looked at: the co-op label (words spaced, no ring between them, out of the way
// of a boss's band), and the friend with no teal about them (ally-mark.js `unmarked`).
//   node tools/sandbox-look-check.mjs [http://localhost:5691/] [outdir]
import { pair } from './far-harness.mjs';

const t = await pair({ base: process.argv[2], out: process.argv[3] ?? 'shots/work/sandbox-look' });
const { a, b, ok } = t;
try {
  const pill = (p) => p.evaluate(() => { const e = document.querySelector('#sb-hud .sb-pill'); return { text: e.innerText.replace(/\s+/g, ' ').trim(), dot: Boolean(e.querySelector('.dot, .sep')) || [e, ...e.querySelectorAll('*')].some((c) => ['::before', '::after'].some((w) => !['none', 'normal'].includes(getComputedStyle(c, w).content))), op: getComputedStyle(e).opacity, hidden: e.hidden }; });
  const s1 = await pill(b);
  ok(!s1.hidden && /Co-op/i.test(s1.text) && !s1.dot && !/[·○]/.test(s1.text), 'the label: name, Co-op, /pvp for 1v1, and nothing between them', JSON.stringify(s1));
  // (the friend before the host's eye, not marked)
  const marked = await a.evaluate(() => ({ marks: window.lab.allyMark.count, ally: window.lab.sandboxFriend.entity.faction }));
  ok(marked.ally === 'ally' && marked.marks === 0, 'no teal ring or ribbons about the friend, an ally', JSON.stringify(marked));
  await a.evaluate(() => { const L = window.lab, F = L.sandboxFriend.friendPos, w = L.walker, dx = F.x - w.feet.x, dz = F.z - w.feet.z; w.yaw = Math.atan2(-dx, -dz); });
  await a.waitForTimeout(800); await t.shot('coop');
  // (a boss's band up: the label goes)
  const banded = await b.evaluate(() => { window.__band = window.lab.combat.boss(0); window.__band.show(true); return Boolean(document.querySelector('#cb .band')); });
  await b.waitForFunction(() => document.querySelector('#cb .band.on'), null, { timeout: 5000 }).catch(() => {});
  await b.waitForTimeout(600); await b.screenshot({ path: `${t.out}/friend-band.png` });
  ok(banded, 'a band is up', String(banded));
  const s2 = await pill(b);
  ok(Number(s2.op) < 0.05, "a boss's band up: the label is out of its way", JSON.stringify(s2));
  await b.evaluate(() => window.__band.show(false)); await b.waitForTimeout(600);
  ok(Number((await pill(b)).op) > 0.95, 'and back when it goes');
  // (the menu's own subtitle keeps its eclipsed sun: index.html .eclipse)
  await a.keyboard.press('KeyP'); await a.waitForTimeout(900);
  ok(await a.evaluate(() => { const e = document.querySelector('#lobby .eclipse'); return Boolean(e) && getComputedStyle(e, '::before').content !== 'none'; }), "the menu's Eclipse, with its sun");
  await a.screenshot({ path: `${t.out}/host-menu.png` });
} catch (e) { await t.fail(e); }
await t.done();
