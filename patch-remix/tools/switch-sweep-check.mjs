// Another spell taken up while one is being cast (feedback #52: "while using a spell, switching to another bugs out:
// the spell is stuck"), for every spell of the sandbox, in the built page (dist/), headless, the clock stepped by hand.
// For each spell A, held 0.3 s, 1.2 s and 3 s:
//   - control: let go as it would be, and left to settle (what is still under way after 20 s is A's own)
//   - held: another spell B taken up (spells.select, as a number key does) with the button still down, then let go
//   - released: let go, then B taken up at once
// and after each: whatever is left of A once it has settled, against the control (its phase, the walker aloft or a
// ghost, time stopped, the view taken, still casting); then B cast, and A taken up again and cast.
//   CHROME=... node tools/with-chrome-lock.mjs node tools/switch-sweep-check.mjs [--only nadir,ward] [--holds 0.3,1.2,3] [--all-b]
import { openLab } from './king-harness.mjs';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const only = arg('--only', '').split(',').filter(Boolean);
const holds = arg('--holds', '0.3,1.2,3').split(',').map(Number);
const allB = args.includes('--all-b');

// (put on the page as window.SW)
const KIT = () => {
  const L = window.lab, sp = L.spells, SW = window.SW = {};
  L.skipDraw = true;
  const M = { blast: L.blast, hole: L.hole, twister: L.twister, time: L.time, cleave: L.cleave, purple: L.purple, atomic: L.atomic, mahoraga: L.mahoraga, domain: L.domain, shrine: L.shrine, kings: L.kings, rose: L.rose, gather: L.gather, zenith: L.zenith, nadir: L.nadir, doom: L.doom, gaze: L.gaze, smite: L.smite, ward: L.ward, constellation: L.constellation, earth: L.earth, giant: L.giant, suns: L.suns };
  const step = (s) => { for (let i = 0, n = Math.max(1, Math.round(s * 60)); i < n; i++) L.step(1 / 60); };
  /** Everything a spell could leave behind it, as it is now. */
  SW.snap = () => {
    const o = {};
    for (const [k, m] of Object.entries(M)) { if (!m) continue; o[k] = m.phase ?? null; if ('busy' in m && m.busy) o[k] = `${o[k]}*`; if (m.locked) o[k] = `${o[k]}!`; }
    const w = L.walker;
    o.aloft = w.aloft == null ? null : 'aloft'; o.ghost = Boolean(w.ghost); o.flying = Boolean(w.flying);
    o.stopped = Boolean(L.time.stopped);
    o.casting = Boolean(sp.casting); o.holding = Boolean(sp.cast.holding); o.pour = sp.cast.pour;
    for (const k of ['nadir', 'smite', 'kings', 'mahoraga', 'rose']) { const v = M[k]?.view?.k; if (v > 0.02) o[`${k}View`] = true; }
    return o;
  };
  SW.diff = (a, b) => Object.keys({ ...a, ...b }).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => `${k}:${b[k]}`);
  /** Whether spell `key` is under way, just begun by a press. */
  const vl = () => L.vermilion?.left ?? 0;
  const ACTIVE = {
    fire: () => sp.cast.holding, wind: () => sp.cast.holding, frost: () => Boolean(sp.cast.pour), growth: () => Boolean(sp.cast.pour),
    explosion: () => L.blast.phase === 'gather', singularity: () => L.hole.busy, tornado: () => L.twister.busy, time: () => L.time.phase !== 'idle',
    cleave: () => L.cleave.phase !== 'idle', purple: () => L.purple.phase === 'form', atomic: () => L.atomic.phase === 'gather', mahoraga: () => L.mahoraga.phase !== 'idle',
    domain: () => L.domain.phase !== 'idle', shrine: () => L.shrine.phase !== 'idle', king: () => L.kings.phase !== 'idle', hyperion: () => sp.sunSeal > 0 || sp.sunOwed,
    gather: () => L.gather.busy, zenith: () => L.zenith.busy, doom: () => L.doom.busy, gaze: () => L.gaze.busy, smite: () => L.smite.busy, nadir: () => L.nadir.phase !== 'idle',
    ward: () => L.ward.phase === 'draw', constellation: () => L.constellation.phase === 'draw', earth: () => L.earth.drawing, vermilion: () => vl() < SW.vl0, colossus: () => L.giant.busy, rose: () => L.rose.phase !== 'idle',
  };
  const until = (f, most) => { let t = 0; while (!f() && t < most) { step(0.1); t += 0.1; } return f() ? +t.toFixed(1) : null; };
  // (settled: as it was before, and still so 1.5 s on; what comes a moment after the button, as time's stop does, is not missed)
  const calm = (base, most) => { let t = 0, since = 0; while (t < most) { if (SW.diff(base, SW.snap()).length === 0) { if ((since += 0.1) >= 1.5) return +(t - 1.4).toFixed(1); } else since = 0; step(0.1); t += 0.1; } return null; };
  const fresh = () => {
    sp.release(); L.resetMeadow(); L.kings.clear(); L.mahoraga?.clear?.(); L.suns?.clear?.(); L.doom?.clear?.();
    // (Doom gone into its dark is not cleared: it puts the meadow back itself, and is waited for)
    until(() => !L.doom?.busy, 45); if (L.doom?.busy) L.resetMeadow();
    const s = L.world.start; L.teleport(s.x, s.z, s.x + Math.sin(s.yaw), s.z + Math.cos(s.yaw)); L.follow.pitch = 0.18; step(20 / 60);
  };
  /** Whether a press of the spell in hand begins it (held up to 2.5 s), and what is left once it is let go and settled. */
  const tryCast = (key, base) => {
    SW.vl0 = vl();
    // (the staff's own wait after a great spell, gather's 5 s and the like, is waited out first: that is not being stuck)
    const wait = +sp.waitOf(key).toFixed(2);
    until(() => sp.waitOf(key) <= 0, 12);
    sp.press(); const t = until(ACTIVE[key] ?? (() => false), 2.5); sp.release();
    // (time stopped by its own press stays so, as it is meant to: pressed again, it moves)
    if (key === 'time' && L.time.stopped) { step(0.3); sp.press(); step(0.1); sp.release(); }
    const settle = calm(base, key === 'doom' ? 45 : 25);
    return { ok: t !== null, t, wait, settle };
  };
  /** One case: A held `h` s; then (mode) 'control', 'held' (B taken up under the button) or 'released' (let go, then B). */
  SW.run = (A, B, h, mode) => {
    const iA = L.keyIndex(A), iB = B ? L.keyIndex(B) : -1;
    fresh(); sp.select(iA); step(0.6);
    const base = SW.snap();
    SW.vl0 = vl();
    const l0 = sp.loosed[A] ?? 0;
    sp.press(); step(h);
    const mid = SW.diff(base, SW.snap()), began = (ACTIVE[A] ?? (() => true))() || mid.length > 0;
    let switched = null;
    if (mode === 'control') sp.release();
    else if (mode === 'held') { sp.select(iB); switched = sp.selected === iB; step(1 / 60); sp.release(); }
    else { sp.release(); step(1 / 60); sp.select(iB); switched = sp.selected === iB; }
    // (refused, as Nadir refuses while it carries them: taken up again once it lets them)
    let late = null;
    if (switched === false) { late = until(() => { sp.select(iB); return sp.selected === iB; }, 25); switched = late !== null; }
    const settle = calm(base, A === 'doom' ? 45 : 20);
    const left = SW.diff(base, SW.snap());
    const out = { A, B, h, mode, began, mid, switched, late, settle, left };
    // (how many times A has been let go, counted (Boss Mode's limits go by it): once taken up again, before it is cast)
    out.looses = (sp.loosed[A] ?? 0) - l0;
    if (mode !== 'control') {
      out.b = sp.selected === iB ? tryCast(B, base) : { ok: false, why: 'not in hand' };
      sp.select(iA); step(0.3);
      out.looses = (sp.loosed[A] ?? 0) - l0; out.waitBack = +sp.waitOf(A).toFixed(2);
      out.a = sp.selected === iA ? tryCast(A, base) : { ok: false, why: 'not in hand' };
      out.after = SW.diff(base, SW.snap());
    }
    sp.release();
    return out;
  };
};

const { page, errors, close } = await openLab({ query: 'sandbox&q=low', width: 640, height: 360 });
let bad = 0;
const rows = [];
try {
  await page.evaluate(KIT);
  const keys = await page.evaluate(() => { const L = window.lab, out = []; for (const k of ['fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'purple', 'atomic', 'mahoraga', 'domain', 'shrine', 'king', 'gather', 'zenith', 'doom', 'gaze', 'smite', 'ward', 'constellation', 'earth', 'vermilion', 'nadir', 'colossus', 'hyperion', 'rose']) if (L.keyIndex(k) >= 0) out.push(k); return out; });
  console.log(`spells: ${keys.join(' ')}`);
  const As = only.length ? keys.filter((k) => only.includes(k)) : keys;
  const t0 = Date.now();
  for (const A of As) {
    const B1 = A === 'fire' ? 'frost' : 'fire', B2 = keys[(keys.indexOf(A) + 1) % keys.length];
    for (const h of holds) {
      const control = await page.evaluate(([A, h]) => window.SW.run(A, null, h, 'control'), [A, h]);
      const cases = [[B1, 'held'], [B1, 'released']];
      if (h === holds[Math.floor(holds.length / 2)]) {
        if (allB) for (const b of keys) { if (b !== A && b !== B1) cases.push([b, 'held']); }
        else if (B2 !== B1) cases.push([B2, 'held']);
      }
      for (const [B, mode] of cases) {
        const r = await page.evaluate(([A, B, h, mode]) => window.SW.run(A, B, h, mode), [A, B, h, mode]);
        // (stuck: something of it is left that its own cast does not leave; or B, or A again, cannot be cast)
        const extra = r.left.filter((x) => !control.left.includes(x));
        const stuck = [];
        if (extra.length) stuck.push(`left ${extra.join(' ')}`);
        if (!r.switched) stuck.push('B never in hand');
        if (r.looses > control.looses) stuck.push(`let go ${r.looses} times (its own cast: ${control.looses}); its wait on coming back ${r.waitBack} s`);
        if (r.b && !r.b.ok) stuck.push(`B won't cast ${JSON.stringify(r.b)}`);
        if (r.a && !r.a.ok) stuck.push(`A won't cast again ${JSON.stringify(r.a)}`);
        { const after = (r.after ?? []).filter((x) => !control.left.includes(x)); if (r.a && r.a.settle === null && after.length) stuck.push(`A again never settles: ${after.join(' ')}`); }
        rows.push({ A, h, mode, B, stuck, control: control.left, r });
        console.log(`${stuck.length ? 'STUCK' : 'ok   '} ${A.padEnd(13)} ${String(h).padEnd(4)} ${mode.padEnd(8)} -> ${B.padEnd(13)} ${stuck.join('; ') || ''}${r.late ? `  (B in hand after ${r.late} s)` : ''}  [control left: ${control.left.join(' ') || 'nothing'}; settle ${r.settle ?? '>20'}]`);
        if (stuck.length) bad++;
      }
    }
    console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)} s so far)`);
  }
  const own = errors.filter((e) => !/status of 404/.test(e));
  if (own.length) { console.log(`page errors: ${own.slice(0, 5).join(' | ')}`); bad++; }
} finally { await close(); }
console.log(`\n${rows.length} cases; ${rows.filter((r) => r.stuck.length).length} stuck`);
for (const r of rows.filter((r) => r.stuck.length)) console.log(`  ${r.A} held ${r.h} s, ${r.mode}, to ${r.B}: ${r.stuck.join('; ')}`);
process.exit(bad ? 1 : 0);
