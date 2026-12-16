// What a friend sees of the host casting, spell by spell, from close by: pictures of both pages, and the host's and the
// friend's account of the host's body (how far gathered, thrown, its stance). Pictures to look at, and nothing judged.
// npm run build, then `pch dev oddava/small-magic dist --port 5721 --no-push`, then
//   node tools/with-chrome-lock.mjs node tools/coop-look.mjs http://localhost:5721/ <outdir> [fire,time,...]
import { pair } from './far-harness.mjs';

const base = process.argv[2] ?? 'http://localhost:5721/', out = process.argv[3] ?? 'shots/work/coop-look';
const list = (process.argv[4] ?? 'fire,wind,frost,purple,cleave,earth,vermilion,constellation,smite,gaze,gather,zenith,explosion,singularity,tornado,atomic,ward,mahoraga,time').split(',');
// [what is held for (ms), when the pictures are taken from the press (ms)]
const PLAN = { fire: [1400, [700, 1500, 1750]], wind: [900, [500, 1100]], frost: [1600, [900]], purple: [2200, [1200, 2400]], cleave: [1100, [700, 1300]], earth: [1200, [700, 1500]], vermilion: [80, [150, 400]], constellation: [1200, [700, 1400]], smite: [1200, [800, 1500]], gaze: [1600, [900, 1800]], gather: [1800, [1200]], zenith: [1800, [1200]], explosion: [1800, [1200]], singularity: [1500, [1000]], tornado: [1500, [1000]], atomic: [1800, [1000]], ward: [900, [500, 1200]], mahoraga: [1500, [900]], time: [80, [500, 1100, 1650, 2100, 3000]] };
const t = await pair({ base, out });
const { a, b } = t;
const body = (p, who) => p.evaluate((w) => { const m = w === 'me' ? window.lab.me : window.lab.sbFriend?.avatar ?? window.lab.sandboxFriend?.avatar; if (!m) return null; const g = m.got, i = m.is, r = (n) => Math.round(n * 100) / 100; return { spell: g.spell, share: r(g.share), aim: r(g.aim), world: r(g.world), void: r(g.void), palm: r(g.palm), sign: r(g.sign), ward: r(g.ward), circle: r(i.circle), power: r(i.power) }; }, who);
try {
  // (the friend nine metres to the host's side and a little ahead, looking at them)
  const place = async () => {
    await b.evaluate(() => { const L = window.lab, f = (L.sbFriend ?? L.sandboxFriend).friendPos, y = window.__hy ?? L.walker.yaw; const x = f.x - Math.cos(y) * 6 + Math.sin(y) * 3, z = f.z + Math.sin(y) * 6 + Math.cos(y) * 3; L.walker.place(x, z, Math.atan2(f.x - x, f.z - z) + 0.12); L.walker.pitch = 0.02; });
    await b.waitForTimeout(500);
  };
  for (const key of list) {
    await a.evaluate(() => window.lab.reset()); await b.evaluate(() => window.lab.reset()); await a.waitForTimeout(500);
    await b.evaluate((y) => { window.__hy = y; }, await a.evaluate(() => window.lab.walker.yaw)); await place();
    if (!(await t.take(a, key))) { console.log('--', key, 'not here'); continue; }
    await a.evaluate(() => { window.lab.walker.pitch = 0.02; }); await a.waitForTimeout(700);
    const [held, at] = PLAN[key] ?? [1200, [700, 1400]], t0 = Date.now();
    await a.mouse.move(640, 330); await a.mouse.down(); let up = false;
    for (const [i, when] of at.entries()) {
      if (!up && when > held) { await a.waitForTimeout(Math.max(0, held - (Date.now() - t0))); await a.mouse.up(); up = true; }
      await a.waitForTimeout(Math.max(0, when - (Date.now() - t0)));
      const [m, f] = await Promise.all([body(a, 'me'), body(b, 'friend')]);
      console.log(key, when, 'host', JSON.stringify(m), '\n      friend', JSON.stringify(f));
      await t.shot(`${key}-${i}`);
    }
    if (!up) await a.mouse.up();
    if (key === 'time') { await a.evaluate(() => window.lab.time.resume()); await a.waitForTimeout(350); await t.shot('time-resume'); }
    await a.waitForTimeout(1500);
  }
  await t.done();
} catch (e) { await t.fail(e); }
