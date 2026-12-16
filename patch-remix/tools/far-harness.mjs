// Two players in one sandbox, for the checks of what the friend sees of the host's spells (src/sandbox-far.js, src/far/).
//   const t = await pair({ base, out });     // host `t.a` makes a room, friend `t.b` comes in by its link, beside it
//   await t.take(t.a, 'gaze');               // any spell in hand (it is put on a key)
//   await t.hold(t.a, 1500);                 // the cast button held, at the middle of the view
//   await t.shot('gaze');                    // host-gaze.png and friend-gaze.png in `out`
//   t.ok(cond, 'what', more); ... ; await t.done();   // prints, closes, exits 1 if anything failed (or a page erred)
// `pch dev oddava/small-magic dist --port <port> --no-push` must be serving the build. CHROME must name Chrome.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { choose } from './menu-go.mjs';

guard(chromium);
const args = ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];

export async function pair({ base = 'http://localhost:5691/', out = 'shots/work/far' } = {}) {
  out = resolve(out); mkdirSync(out, { recursive: true });
  let bad = 0;
  const errors = [], browsers = [];
  const ok = (c, what, more = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!c) bad++; return c; };
  const open = async (n, more = '') => {
    const br = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args }); browsers.push(br);
    const p = await (await br.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', (e) => errors.push(`${n}: ${e.message.slice(0, 200)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|WebGPU/i.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 200)}`); if (m.type() === 'warning' && /sandbox-far/.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 200)}`); });
    await p.goto(`${base}?nopad&nomusic&q=low&test=${n}${more}`); await p.waitForFunction(() => window.lab?.ready);
    return p;
  };
  const shut = async (p) => { if (!(await p.evaluate(() => document.getElementById('lobby').hidden))) await p.keyboard.press('KeyP'); await p.waitForFunction(() => document.getElementById('lobby').hidden); };
  const a = await open(1);
  await choose(a, 'sbfriend'); await a.waitForTimeout(300); await choose(a, 'sb-host');
  const code = await (await a.waitForFunction(() => document.querySelector('#lobby')?.textContent.match(/code\s*([A-Z0-9]{6})/)?.[1])).jsonValue();
  const b = await open(2, `&room=${code}`);
  ok(await b.waitForFunction(() => !document.body.classList.contains('covered') && !window.lab.duel, null, { timeout: 60000 }).then(() => true, () => false), `the friend comes in by the link (${code})`);
  await a.waitForTimeout(3000); await shut(a); await shut(b);
  // (the friend six metres back and six to the left of the host, looking the same way: over where the host casts)
  const hostAt = await a.evaluate(() => { const w = window.lab.walker; return { x: w.feet.x, z: w.feet.z, yaw: w.yaw }; });
  await b.evaluate((h) => { const w = window.lab.walker, x = h.x - Math.cos(h.yaw) * 6 - Math.sin(h.yaw) * 6, z = h.z + Math.sin(h.yaw) * 6 - Math.cos(h.yaw) * 6; w.place(x, z, h.yaw); }, hostAt);
  await a.mouse.click(640, 360); await b.mouse.click(640, 360); await a.waitForTimeout(1500);
  ok(await b.evaluate(() => window.lab.sbFar?.theyPlay === true), 'the host says its spells so (sb:far hi)');

  const t = {
    a, b, ok, errors, out,
    /** A spell in hand on page `p`, by its key ('gaze'): true if it is. */
    async take(p, key) {
      if (!(await p.evaluate((k) => { const L = window.lab, i = L.keyIndex(k); if (i < 0) return false; L.spells.select(i); return true; }, key))) return false;
      // (cast.key follows the spell in hand only on the next frame)
      return p.waitForFunction((k) => window.lab.spells.cast?.key === k, key, { timeout: 5000 }).then(() => true, () => false);
    },
    /** The cast button held `ms`, at (x, y) of the view (the middle a little up, as default). */
    async hold(p, ms, x = 640, y = 330) { await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); },
    async click(p, x = 640, y = 330) { await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); },
    /** Both pages' screens, as host-<name>.png and friend-<name>.png. */
    async shot(name) { await a.screenshot({ path: join(out, `host-${name}.png`) }); await b.screenshot({ path: join(out, `friend-${name}.png`) }); },
    /** On the friend's page: what sandbox-far's file `name` has to show for itself (its handler's own `state`, if it has one). */
    other: (name) => b.evaluate((n) => { const h = window.lab.sbFar?.other(n); return h ? (h.state ?? true) : null; }, name),
    /** Waits on page `p` for fn(arg) to be truthy, up to `ms`: true if it was. */
    until: (p, fn, arg, ms = 8000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false),
    async done() {
      ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
      for (const br of browsers) await br.close().catch(() => {});
      console.log(bad ? `${bad} FAILED` : 'all pass');
      process.exit(bad ? 1 : 0);
    },
    async fail(e) { ok(false, 'the check ran to its end', String(e?.message ?? e).slice(0, 400)); await t.done(); },
  };
  return t;
}
