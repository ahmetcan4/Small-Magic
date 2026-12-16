// Who wins duels, by what they carry: thousands of rounds between two players of the same skill, on the game's own rules
// over a link that is so late (tools/duel-sim.mjs). The players are made up: they see late, aim a little off, answer what
// comes at them only so often, and are the same whatever they carry, so what differs between two is their spells. They
// are not people: read it for what stands out, not to the last percent.
//   node tools/duel-balance.mjs [--rounds 4000] [--skill mid|low|high] [--lag 0.04] [--seed 1] [--only presets|spells|fair]
import { createPair, still, seed, rand, DT, RULES } from './duel-sim.mjs';
import { DUEL_PRESETS, PRESET_IDS, PVP_SPELLS, SLOT_OPTIONS } from '../src/duel-kits.js';

const args = process.argv[1]?.endsWith("duel-balance.mjs") ? process.argv.slice(2) : [], flag = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const ROUNDS = Number(flag('rounds', 4000)), LAG = Number(flag('lag', 0.04)), only = flag('only', '');
// react: how long after a thing is seen it is answered (s); answer: how often it is; aim: how far off (radians); lead: how
// much of where the other will be is judged
export const SKILL = { low: { react: 0.36, answer: 0.4, aim: 0.06, lead: 0.4 }, mid: { react: 0.27, answer: 0.65, aim: 0.035, lead: 0.7 }, high: { react: 0.2, answer: 0.88, aim: 0.018, lead: 0.95 } };
const skill = SKILL[flag('skill', 'mid')];
const gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.2, ARENA = 15, MID = { x: 0, z: 11 };

export function createBrain(page, sk) {
  const D = page.duel, Y = D.you, F = D.foe, seen = new Map(), inp = still();
  let side = 1, sideFor = 0, offX = 0, offY = 0, plan = null, next = {}, wardTill = 0, foeDashed = -9, foeWas = 0, jumpAt = 0;
  /** Seen first now, and answered (or not) after a while: whether it is time. */
  const ready = (key, t) => { let v = seen.get(key); if (!v) { v = { at: t + sk.react * (0.8 + 0.4 * rand()), will: rand() < sk.answer }; seen.set(key, v); } return v.will && t >= v.at; };
  const zones = (t) => {
    const out = [];
    if (F.gather >= 0) { const spear = F.kit.heavy === 'spear'; if (ready(`g${Math.round(F.circle.x * 9)},${Math.round(F.circle.z * 9)}`, t)) out.push({ x: F.circle.x, z: F.circle.z, r: spear ? PVP_SPELLS.spear.radius : RULES.blast.radius, left: spear ? (1 - F.gather) * PVP_SPELLS.spear.windup + PVP_SPELLS.spear.fly + PVP_SPELLS.spear.fuse : (1 - F.gather) * RULES.blast.gather }); }
    for (const h of D.hazards) {
      if (h.by !== F || h.erupted || !ready(h, t)) continue;
      if (h.kind === 'cleave') out.push({ line: h, left: h.fuse - h.t });
      else out.push({ x: h.at.x, z: h.at.z, r: h.r, left: h.kind === 'spearFly' ? h.fly - h.t + h.fuse : h.fuse - h.t, pulls: h.kind === 'singularity' });
    }
    if (F.frost >= 0) { if (ready('frost', t)) out.push({ x: F.cold.x, z: F.cold.z, r: RULES.frost.wide, left: 0.3 }); } else seen.delete('frost');
    return out;
  };
  const inside = (z, x, zz, more = 0.35) => { if (!z.line) return Math.hypot(x - z.x, zz - z.z) < z.r + more; const h = z.line, rx = x - h.at.x, rz = zz - h.at.z, a = rx * h.dir.x + rz * h.dir.z; return a > 0 && a < h.reach && Math.abs(-rx * h.dir.z + rz * h.dir.x) < h.halfW + more; };
  return {
    step(t) {
      inp.move.x = inp.move.y = 0; inp.jump = false; inp.jumpHeld = t < jumpAt + 0.3;
      if (D.game.phase !== 'fight' || Y.dead) { for (const k of ['bolt', 'ward', 'frost']) D.press(k, false); plan = null; seen.clear(); next = { bolt: t + 0.2 * rand(), heavy: t + 1 + 3 * rand(), control: t + 1 + 3 * rand(), util: t + 2 + 3 * rand() }; return inp; }
      const dx = F.feet.x - Y.feet.x, dz = F.feet.z - Y.feet.z, d = Math.hypot(dx, dz) || 1, K = Y.kit;
      const sp = Math.hypot(F.feet.x - (foeWas.x ?? F.feet.x), F.feet.z - (foeWas.z ?? F.feet.z)) / DT; foeWas = { x: F.feet.x, z: F.feet.z }; if (sp > 9 && F.grounded) foeDashed = t;
      const caught = F.chilled > 0 || t - foeDashed < 1.3 || D.hazards.some((h) => h.by === Y && h.kind === 'singularity' && Math.hypot(F.feet.x - h.at.x, F.feet.z - h.at.z) < h.r);
      // ---- what comes at him ----
      const bad = zones(t), hit = bad.filter((z) => inside(z, Y.feet.x, Y.feet.z));
      let goX = 0, goZ = 0, dash = false;
      sideFor -= DT; if (sideFor <= 0) { side = rand() < 0.5 ? -1 : 1; sideFor = 0.35 + 0.9 * rand(); }
      const want = K.control === 'frost' ? 9 : K.heavy === 'cleave' || K.utility === 'wind' ? 10 : 12, closer = d > want + 2 ? 0.8 : d < want - 2 ? -0.8 : 0;
      goX = -dz / d * side + dx / d * closer; goZ = dx / d * side + dz / d * closer;
      // (at the ring's edge: back in)
      { const ex = Y.feet.x - MID.x, ez = Y.feet.z - MID.z, e = Math.hypot(ex, ez); if (e > ARENA - 2) { goX -= ex / e * 1.2; goZ -= ez / e * 1.2; if ((-dz * side * ex + dx * side * ez) > 0 && rand() < 0.1) side = -side; } }
      if (hit.length) {
        // (the way out: of sixteen, the one that leaves least over him, on foot if there is time, else by a dash)
        const left = Math.min(...hit.map((z) => z.left)), foot = 4.2 * Math.max(0, left), pulled = hit.some((z) => z.pulls);
        let best = null;
        for (let i = 0; i < 16; i++) for (const far of [foot, 7.5]) {
          if (far === foot && pulled) continue; if (far === 7.5 && !Y.dashes) continue;
          const a = i / 16 * 6.283, x = Y.feet.x + Math.sin(a) * far, z = Y.feet.z + Math.cos(a) * far, over = bad.filter((q) => inside(q, x, z, 0.15)).length, out = Math.max(0, Math.hypot(x - MID.x, z - MID.z) - ARENA);
          const cost = over * 10 + out * 2 + (far === 7.5 ? 2 : 0) + rand() * 0.5; if (!best || cost < best.cost) best = { cost, a, dash: far === 7.5 };
        }
        if (Y.grounded && hit.every((z) => z.line) && left < 0.3 && rand() < 0.5) { inp.jump = inp.jumpHeld = true; jumpAt = t; best = null; }
        if (best) { goX = Math.sin(best.a); goZ = Math.cos(best.a); dash = best.dash; }
        if (K.utility === 'wind' && F.gather >= 0 && d < PVP_SPELLS.wind.reach && Y.wait.wall <= 0) D.press('wall');
      }
      const inAir = D.bolts.filter((b) => b.by === F);
      for (const b of inAir) {
        const eta = b.p.distanceTo(Y.chest) / b.v.length(), kind = b.kind ?? 'fire', key = kind === 'fire' ? b : kind;
        seen.get(key) && (seen.get(key).last = t);
        if (!ready(key, t) || eta > 0.3) continue;
        if (Y.ward >= 0 || t < wardTill) { wardTill = Math.max(wardTill, t + 0.12); continue; }
        if (Y.wait.ward <= 0 && Y.gather < 0) { if (eta < 0.16) wardTill = t + 0.3; } else if (K.utility === 'wind' && Y.wait.wall <= 0) D.press('wall'); else if (Y.dashes && (kind !== 'fire' || b.big > 0.4)) { dash = true; goX = -dz / d * side; goZ = dx / d * side; }
      }
      for (const [k, v] of seen) if ((k === 'vermilion' || k === 'star') && t - (v.last ?? v.at) > 0.5) seen.delete(k);
      if (F.frost >= 0 && hit.length && Y.wait.ward <= 0 && !Y.dashes) wardTill = t + 0.5;
      D.press('ward', t < wardTill);
      // ---- what he does ----
      const tired = Y.gather >= 0 || Y.ward >= 0 || t < wardTill, shut = Boolean(D.walls.cross(Y.chest, F.chest));
      offX += (gauss() * sk.aim - offX) * 0.06 * 3; offY += (gauss() * sk.aim * 0.6 - offY) * 0.06 * 3;
      let speed = 60, at = 1.1;
      if (plan?.k === 'bolt') { if (K.primary === 'fire' && plan.till - plan.from > 0.25) { speed = 30; at = 0.5; } else speed = K.primary === 'vermilion' ? 38 : K.primary === 'constellation' ? 44 : 1e9; }
      if (plan?.k === 'heavy') { speed = K.heavy === 'cleave' ? d / 0.38 : d / 0.6; at = 0; }
      if (plan?.k === 'control') { speed = K.control === 'earth' ? d / 0.5 : d / 0.3; at = 0; }
      const lead = (caught ? 0.3 : 1) * sk.lead * d / speed, ax = F.feet.x + F.vel.x * lead - Y.feet.x, az = F.feet.z + F.vel.z * lead - Y.feet.z, ad = Math.hypot(ax, az);
      page.walker.yaw = Math.atan2(ax, az) + offX * 2; page.walker.pitch = Math.atan2(Y.feet.y + 1.66 - F.feet.y - at, ad) + offY;
      if (plan && (t >= plan.till || tired)) { D.press('bolt', false); if (plan.k === 'control') D.press('frost', false); plan = null; }
      if (!plan && !tired && Y.hold < 0) {
        const danger = hit.length > 0 || inAir.length > 0;
        if (t >= next.util && Y.wait.wall <= 0 && (K.utility === 'wind' ? d < PVP_SPELLS.wind.reach - 1 && (F.gather >= 0 || F.hold > 0.3 || caught || rand() < 0.02) : d > 5 && !shut && (F.hold > 0.4 || Y.hp < F.hp - 15 || rand() < 0.01))) { D.press('wall'); next.util = t + 1 + 2 * rand(); }
        else if (t >= next.heavy && Y.wait.blast <= 0 && !shut && (caught || rand() < 0.02) && (K.heavy !== 'blast' || !danger) && d < 22) { plan = { k: 'heavy', from: t, till: t + 0.1, go: t + 0.07 }; next.heavy = t + 1.5 * rand(); }
        else if (t >= next.control && Y.wait.frost <= 0 && !shut && d < (K.control === 'frost' ? 12 : 18) && (t - foeDashed < 1.5 || rand() < 0.03)) { plan = { k: 'control', from: t, till: t + (K.control === 'frost' ? 1 + 1.3 * rand() : 0.12), go: t + 0.07 }; next.control = t + 1.5 * rand(); }
        else if (t >= next.bolt && Y.wait.bolt <= 0 && !shut) {
          const quick = F.gather >= 0 || F.hold > 0.3 || danger;
          const held = K.primary === 'fire' ? (quick || rand() < 0.4 ? 0.05 : 0.5 + 0.85 * rand()) : K.primary === 'constellation' ? (quick || rand() < 0.35 ? 0.05 : 0.6 + 0.35 * rand()) : 1.3;
          plan = { k: 'bolt', from: t, till: t + held }; next.bolt = t + held + 0.05 + 0.2 * rand();
        }
      }
      if (plan?.k === 'bolt') D.press('bolt', true);
      if (plan?.go && t >= plan.go) { if (plan.k === 'heavy') { D.press('blast'); plan.go = 0; } else { D.press('frost'); if (K.control !== 'frost') plan.go = 0; } }
      // ---- his feet ----
      const l = Math.hypot(goX, goZ) || 1, sy = Math.sin(page.walker.yaw), cy = Math.cos(page.walker.yaw); goX /= l; goZ /= l;
      inp.move.y = goX * sy + goZ * cy; inp.move.x = -goX * cy + goZ * sy;
      if (dash && Y.dashes && Y.dash <= 0) D.press('dash');
      return inp;
    },
  };
}

export function createRing({ lag = LAG, sk = [skill, skill] } = {}) {
  const pair = createPair({ lag }), [A, B] = pair.pages;
  return {
    pair,
    round(a, b, most = 90) {
      const minds = [createBrain(A, sk[0]), createBrain(B, sk[1])];
      for (const p of pair.pages) p.duel.forget();
      pair.begin(a, b);
      const t0 = pair.t; let over = 0;
      while (pair.t - t0 < most) { pair.step((p, i) => minds[i].step(pair.t)); if (A.duel.game.phase === 'over' || B.duel.game.phase === 'over') { over += DT; if (over > 0.5) break; } }
      const da = A.duel.you.dead, db = B.duel.you.dead;
      const agree = A.duel.foe.dead === db && B.duel.foe.dead === da;
      return { won: da && db ? 0.5 : da ? 0 : db ? 1 : null, t: pair.t - t0, agree, taken: pair.taken };
    },
  };
}

const pct = (x) => `${(100 * x).toFixed(0)}%`;
export const kitsAll = () => { const o = SLOT_OPTIONS, out = []; for (const primary of o.primary) for (const utility of o.utility) for (const heavy of o.heavy) for (const control of o.control) out.push({ primary, utility, heavy, control }); return out; };

if (process.argv[1]?.endsWith('duel-balance.mjs')) {
  seed(Number(flag('seed', 1)));
  const ring = createRing();
  console.log(`skill ${flag('skill', 'mid')}, ${LAG * 1000} ms each way\n`);
  if (!only || only === 'fair') {
    let first = 0, n = 0, draws = 0, odd = 0, long = 0; const times = [];
    for (let i = 0; i < ROUNDS / 4; i++) { const ks = kitsAll(), k = ks[Math.floor(rand() * ks.length)], r = ring.round(k, k); if (!r.agree) odd++; if (r.won === null) { long++; continue; } if (r.won === 0.5) draws++; first += r.won; n++; times.push(r.t); }
    times.sort((a, b) => a - b);
    console.log(`the same kit on both sides, ${n} rounds: the room's maker wins ${pct(first / n)}; both fall ${draws}; unfinished in 90 s ${long}; the two pages disagree ${odd}`);
    console.log(`a round lasts ${times[Math.floor(n * 0.1)].toFixed(0)} / ${times[n >> 1].toFixed(0)} / ${times[Math.floor(n * 0.9)].toFixed(0)} s (a tenth, half, nine tenths are over)\n`);
  }
  if (!only || only === 'presets') {
    const N = Math.round(ROUNDS / 12), win = {};
    for (const a of PRESET_IDS) for (const b of PRESET_IDS) { if (PRESET_IDS.indexOf(a) >= PRESET_IDS.indexOf(b)) continue; let w = 0, n = 0; for (let i = 0; i < N; i++) { const flip = i % 2, r = ring.round(DUEL_PRESETS[flip ? b : a].kit, DUEL_PRESETS[flip ? a : b].kit); if (r.won === null) continue; w += flip ? 1 - r.won : r.won; n++; } (win[a] ??= {})[b] = w / n; (win[b] ??= {})[a] = 1 - w / n; }
    console.log(`archetypes, ${N} rounds a pair: how often the row beats the column`);
    console.log(''.padEnd(15) + PRESET_IDS.map((p) => DUEL_PRESETS[p].short.padStart(13)).join('') + 'all'.padStart(8));
    for (const a of PRESET_IDS) { const v = PRESET_IDS.filter((b) => b !== a).map((b) => win[a][b]); console.log(DUEL_PRESETS[a].name.padEnd(15) + PRESET_IDS.map((b) => (a === b ? '-' : pct(win[a][b])).padStart(13)).join('') + pct(v.reduce((x, y) => x + y) / 3).padStart(8)); }
    console.log('');
  }
  if (!only || only === 'spells') {
    // (kits by chance, against each other: what each spell adds, with the others it is carried with evened out)
    const ks = kitsAll(), rows = [], dealt = {}, rounds = {};
    for (let i = 0; i < ROUNDS; i++) {
      const a = ks[Math.floor(rand() * ks.length)], b = ks[Math.floor(rand() * ks.length)], r = ring.round(a, b);
      if (r.won === null) continue; rows.push([a, b, r.won]);
      for (const [k, t] of [[a, r.taken[1]], [b, r.taken[0]]]) { for (const id of Object.values(k)) rounds[id] = (rounds[id] ?? 0) + 1; for (const h of t) if (h.mine) dealt[h.kind] = (dealt[h.kind] ?? 0) + h.a; }
    }
    const w = {}; for (const id of Object.keys(PVP_SPELLS)) w[id] = 0;
    for (let e = 0; e < 400; e++) { const g = {}; for (const [a, b, won] of rows) { let x = 0; for (const s of Object.keys(a)) x += w[a[s]] - w[b[s]]; const err = won - 1 / (1 + Math.exp(-x)); for (const s of Object.keys(a)) { g[a[s]] = (g[a[s]] ?? 0) + err; g[b[s]] = (g[b[s]] ?? 0) - err; } } for (const id of Object.keys(w)) w[id] += 4 * (g[id] ?? 0) / rows.length; }
    const KIND = { fire: ['fire', 'spark'], vermilion: ['red'], constellation: ['constellation'], wind: ['wind'], blast: ['blast'], spear: ['spear'], cleave: ['cleave'], frost: ['frost'], earth: ['earth'], singularity: ['singularity'] };
    console.log(`spells, ${rows.length} rounds of kits by chance: how often a kit with it wins, all else even (50% is fair), and what it deals in a round`);
    for (const [slot, ids] of Object.entries(SLOT_OPTIONS)) { const mean = ids.reduce((x, id) => x + w[id], 0) / ids.length; for (const id of ids) console.log(`  ${slot.padEnd(9)}${PVP_SPELLS[id].name.padEnd(18)}${pct(1 / (1 + Math.exp(-(w[id] - mean)))).padStart(5)}${KIND[id] ? `${(KIND[id].reduce((x, k) => x + (dealt[k] ?? 0), 0) / rounds[id]).toFixed(0)} damage`.padStart(14) : ''}`); }
  }
  process.exit(0);
}
