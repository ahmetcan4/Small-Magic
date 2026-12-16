// Release Recollection: forbidden magic, in two parts. Nothing in it is thrown. The caster kneels, and puts a bare palm to
// the ground. (What it is meant to be, and why: docs/release-recollection.md.)
//
//   Enhance Armament      held and let go: ice runs out through the grass, and briars of it come up and bind whoever is
//                         against them. The garden stands a while, and drinks a little.
//   Release Recollection  held again while it stands: the whole land freezes, and stops. Then it blooms, out of the life
//                         of whoever it holds, and what it drinks goes to the caster; and then all of it breaks.
//
//   hold(down, realDt, feet, dir, at)    each frame while it is in hand
//   update(dt, realDt)                   each frame, whatever is in hand
//   lay(), lift()                        the light of the day: on just before the frame is drawn, off before anything else
//   view, pace, shake, fov, white, shock what it does to the eye
//   stance, locked                       what it does to the caster
import * as THREE from 'three';
import { createPlants, HOSTS, WAVE } from './rose-plants.js';
import { createRoseAir } from './rose-air.js';
import { hostile } from './entities.js';
import { SITES } from './structures.js';

/** When each is full (s held), how long the garden stands (s), and how far each of the two goes (m). */
export const ARM = 0.85, RELEASE = 1.15, STANDS = 13, REACH = 24, LAND = 84;
/** The first: when the palm comes down, when the caster has their feet again. */
const PALM = 0.42, UP0 = 1.6;
/** The second, beat by beat (s): the palm down, all of it frozen, the word, the whole garden, all of it seen from over it, the second silence, the end; and when the eye is given back, and when there is nothing left of it. */
export const BEAT = { palm: 0.95, lock: 2.75, bloom: 3.55, garden: 5.55, over: 25, sweep: 6.85, hush: 8.55, end: 9.85, back: 12.2 };
/** What it takes, as shares of all the life there was: as the briars close, each second they hold, as the ice locks, all
 *  the while it blooms, and as it breaks; and how little must be left for that to be the end of them. */
export const TAKES = { bind: 0.03, hold: 0.011, lock: 0.04, bloom: 0.5, end: 0.3, last: 0.3 };
const LIVES = 2800;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const soft = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };

export function createRose({ air, world, fx, ruin, fire, scene, camera, entities, player, heard, thrift = () => false }) {
  const U = air.uniforms, R = Math.random, rnd = (k) => (R() - 0.5) * 2 * k;
  let plants = null, sky = null;
  // C: where the palm is. F: the way they face. H: where whoever is held stands. G: the heart of the great rose
  const C = V(), F = V(0, 0, 1), G = V(), H = V(), tmp = V(), tmp2 = V(), tmp3 = V();
  const view = { k: 0, eye: V(), target: V() }, light = { x: 0, y: -999, z: 0, r: 1, c: [0.5, 0.9, 1.6], power: 0 }, shock = { at: V(), R: 0, P: 0 };
  const stance = { key: 'palm', t: 0, k: 0 };
  // (phase: idle; gather, while the first is held; arm, the palm down and the briars running; stand, the garden, the caster
  // free; draw, the second held; release, all of it; after, petals; wither, a garden given back unbloomed; fizzle)
  let phase = 'idle', t = 0, held = 0, clock = 0, stood = 0, front = 0, front0 = 0, cold0 = 0, cool = 0, shake = 0, white = 0, fov = 0, step = 0, yaw = 0, scale = 1, saidFull = false;
  let hosts = [], hostN = 0, great = null, field = null, surveying = null, want = null;
  // (`far`: the friend's, in the meadow two share (src/far/rose.js): grown where they kneel, the way they face, and the
  // great rose over where theirs stands; going as theirs goes. It holds and drinks from nobody here, gives nothing to
  // whoever plays, and neither takes their eye nor bends them to the ground: all that is judged on their page.)
  let farOn = false;

  // ===================================================================================== what it grows on
  const top = (x, z) => Math.max(world.ground(x, z), world.water + 0.02);
  const noise1 = (x, s) => { const i = Math.floor(x), f = x - i, h = (n) => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }; return lerp(h(i), h(i + 1), f * f * (3 - 2 * f)) * 2 - 1; };
  // (a place on masonry, and the way it faces, looked for along a ray: null where there is none)
  const far = V(), side = V(), up = V();
  function wallAt(o, d, most) {
    const a = ruin?.ray(o, d, most); if (a === null || a === undefined) return null;
    side.set(-d.z, 0, d.x); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(side, d).normalize();
    const b = ruin.ray(far.copy(o).addScaledVector(side, 0.14), d, most + 1), c = ruin.ray(far.copy(o).addScaledVector(up, 0.14), d, most + 1);
    const p = o.clone().addScaledVector(d, a), n = d.clone().negate();
    if (b !== null && c !== null && Math.abs(b - a) < 0.4 && Math.abs(c - a) < 0.4) { const e1 = side.clone().multiplyScalar(0.14).addScaledVector(d, b - a), e2 = up.clone().multiplyScalar(0.14).addScaledVector(d, c - a); n.crossVectors(e1, e2).normalize(); if (n.dot(d) > 0) n.negate(); }
    return { p, n };
  }

  /** A briar along the ground: from (x, z) the way `a`, so long. It goes in surges, and here and there it leaves the ground and
   *  comes over in a loop. `to`: a place it makes for. Gives back its points and when it is done. */
  function runner(x, z, a, len, { r = 0.07, t0 = 0, speed = 13, loop = 0.6, wander = 1, to = null, tail = 0.15 } = {}) {
    const s = R() * 99, pts = [], STEP = 0.36, n = Math.max(5, Math.round(len / STEP)); let when = t0, hop = 0, hopLen = 1, hopAt = 0.8 + R() * 1.8, high = 0;
    for (let i = 0; i <= n; i++) {
      const d = i * STEP, u = i / n;
      if (hop <= 0 && d > hopAt && u < 0.86) { hopLen = hop = 2 + (2.2 + 1.3 * loop) * R(); high = hopLen * (0.13 + 0.2 * R()) * Math.min(1.5, 0.55 + 0.5 * loop); }
      let y = i < 2 ? lerp(-0.18, r * 0.3, i / 2) : r * 0.32;
      if (hop > 0) { const k = 1 - hop / hopLen; y += high * Math.sin(Math.PI * k) ** 0.8; hop -= STEP; if (hop <= 0) hopAt = d + 0.6 + 2 * R(); } else if (i >= 2) y -= r * 0.5 * Math.max(0, noise1(d * 0.8, s + 3));
      pts.push([x, top(x, z) + y, z, r * (1 - (1 - tail) * u * u) * (0.85 + 0.3 * R()), when]);
      if (to) { let e = Math.atan2(to.x - x, to.z - z) - a; e -= Math.round(e / TAU) * TAU; a += clamp(e, -0.5, 0.5) * smooth(u, 0, 0.7); }
      a += noise1(d * 0.42, s) * 0.28 * wander * (to ? 1 - 0.8 * u : 1);
      x += Math.sin(a) * STEP; z += Math.cos(a) * STEP;
      when += STEP / (speed * (0.55 + 0.9 * Math.abs(noise1(d * 0.35, s + 7))));
    }
    return { pts, t: when };
  }
  /** Thinner ones wound round a briar, as it goes: so many of them. */
  function twine(v, m, { r = 0.45, host = -1, life = 0, turns = 0.9 } = {}) {
    if (!v) return;
    for (let j = 0; j < m; j++) {
      const pts = [], a0 = R() * TAU, spin = (R() < 0.5 ? -1 : 1) * turns * (0.8 + 0.5 * R()), from = 0.05 * R(), to = 0.7 + 0.3 * R(), K = 40;
      for (let k = 0; k <= K; k++) {
        const s = lerp(from, to, k / K), p = v.at(s, V()), w = v.way(s, tmp), th = v.thick(s), e1 = tmp2.set(-w.z, 0, w.x); if (e1.lengthSq() < 0.01) e1.set(1, 0, 0); e1.normalize(); const e2 = tmp3.crossVectors(w, e1), a = a0 + spin * s * v.length, o = th * (1.15 + 1.1 * (0.5 + 0.5 * Math.sin(s * 23 + j * 2)) ** 3);
        p.addScaledVector(e1, Math.cos(a) * o).addScaledVector(e2, Math.sin(a) * o); pts.push([p.x, p.y, p.z, Math.max(0.012, th * r * (1 - 0.5 * (k / K))), v.when(s) + 0.12 + 0.1 * j]);
      }
      plants.vine(pts, { host, life });
    }
  }
  /** Roses set along a briar: so many, between two parts of it. */
  function dress(v, n, { from = 0.2, to = 0.97, size = 0.3, opens = () => 0, host = -1, stalk = 0.12 } = {}) {
    if (!v) return;
    for (let i = 0; i < n; i++) {
      const s = lerp(from, to, (i + R() * 0.9) / n), p = v.at(s, V()), w = v.way(s, tmp2), out = V(rnd(1), 0.75 + 0.5 * R(), rnd(1)); out.addScaledVector(w, -out.dot(w) * 0.8).normalize();
      p.addScaledVector(out, v.thick(s) * 0.7);
      plants.rose(p, out, { size: size * (0.75 + 0.75 * R() * R()), bud: v.when(s) + 0.35 + 0.5 * R(), opens: opens(p) + 0.4 * R(), stalk: stalk * (0.6 + R()), host });
    }
  }

  // ===================================================================================== the first: those it binds
  function hostOf(e, i) { return { e, i, at: e.pos.clone(), bound: false, first: true, shut: 0, strain: 0, snap: 2.6 + 1.5 * R(), most: e.most ?? LIVES, tall: e.height, wide: e.radius }; }
  function bindAll(reach = REACH) {
    if (farOn) return [];
    const list = entities.list.filter((e) => e.alive && !(e.life <= 0) && e.faction !== 'debris' && e !== player && hostile(player, e) && !hosts.some((h) => h.e === e) && Math.hypot(e.pos.x - C.x, e.pos.z - C.z) - e.radius < reach && e.pos.y - top(e.pos.x, e.pos.z) < 14).sort((a, b) => a.pos.distanceToSquared(C) - b.pos.distanceToSquared(C)), got = [];
    for (const e of list) { if (hostN >= HOSTS) break; const h = hostOf(e, hostN++); hosts.push(h); got.push(h); }
    return got;
  }
  /** Where the middle of it is: at whoever is biggest of those it holds; with no one, where they look. */
  function middle() {
    if (hosts.length === 0) { H.copy(want ?? tmp.copy(C).addScaledVector(F, 9)); H.y = top(H.x, H.z); scale = 1; return; }
    const b = hosts.reduce((m, h) => (h.tall > m.tall ? h : m), hosts[0]); H.copy(b.at).setY(top(b.at.x, b.at.z)); scale = clamp(b.tall / 2.6, 0.9, 5.5);
  }
  function briars() {
    const T = PALM, dirs = thrift() ? 8 : 11;
    // straight out from the palm, more of them the way they look
    for (let i = 0; i < dirs; i++) {
      const q = (i / dirs) * 2 - 1, a = yaw + q * Math.PI * (0.35 + 0.65 * Math.abs(q)) + rnd(0.15), L = 7 + (REACH - 9) * R() * (0.6 + 0.4 * Math.cos(a - yaw));
      const g = runner(C.x + F.x * 0.55 + Math.sin(a) * 0.25, C.z + F.z * 0.55 + Math.cos(a) * 0.25, a, L, { r: 0.07 + 0.06 * R(), t0: T + 0.02 * i, speed: 17, loop: 1 });
      const v = plants.vine(g.pts); twine(v, 1); dress(v, 3 + Math.floor(L / 2.5), { opens: spread, size: 0.36 });
      if (R() < 0.45) { const p = g.pts[Math.max(1, 4 + Math.floor(R() * (g.pts.length - 8)))], b = runner(p[0], p[2], a + (R() < 0.5 ? 1 : -1) * (0.6 + 0.5 * R()), 3 + 5 * R(), { r: 0.04, t0: p[4], speed: 14, loop: 1.1 }); dress(plants.vine(b.pts), 2, { opens: spread, size: 0.26 }); }
    }
    for (const h of hosts) { coil(h, T); atFeet(h); }
    // (crystal along the way it ran: few, small, in knots of three or four and never in a line)
    for (let i = 0; i < (thrift() ? 7 : 16); i++) {
      const a = yaw + rnd(1.3), d = 4 + R() * (REACH - 6), x = C.x + Math.sin(a) * d, z = C.z + Math.cos(a) * d; if (hosts.some((h) => Math.hypot(x - h.at.x, z - h.at.z) < h.wide + 0.6)) continue;
      for (let k = 0, m = 2 + Math.floor(R() * 3); k < m; k++) { const b = R() * TAU, l = (0.25 + 0.7 * R()) * (k ? 0.7 : 1); shard(x + Math.sin(b) * 0.2 * k, z + Math.cos(b) * 0.2 * k, 0.5 * R(), a + rnd(0.8), l, l * (0.13 + 0.08 * R()), T + d / 17 + 0.15 * R()); }
    }
  }
  const shard = (x, z, lean, a, len, w, when) => plants.crystal(tmp2.set(x, top(x, z) - len * 0.12, z), tmp.set(Math.sin(a) * lean, 1, Math.cos(a) * lean).normalize().multiplyScalar(len), w, when);
  function atFeet(h) {
    // (cathedral ice monoliths encasing their legs: tall sculpted prisms behind and beside them, low toward the camera so the frozen victim stays clear)
    const sc = clamp(h.tall / 2.6, 0.85, 6), n = thrift() ? 7 : 11, toC = Math.atan2(C.x - h.at.x, C.z - h.at.z);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(0.24), front_ = Math.max(0, Math.cos(a - toC)), near = R();
      const d = h.wide * 0.58 + (0.08 + 0.52 * near) * sc;
      const l = (0.55 + 1.15 * (1 - near) * (0.45 + 0.55 * R())) * sc * (1 - 0.52 * front_);
      shard(h.at.x + Math.sin(a) * d, h.at.z + Math.cos(a) * d, 0.16 + 0.28 * R(), a + Math.PI, l, l * (0.22 + 0.1 * R()), h.shut + 0.08 + 0.35 * R());
    }
  }
  /** Whoever it is for: sleek crystalline briars coil up them and bloom with iconic blue roses across their shoulders and chest. */
  function coil(h, T) {
    const e = h.e, rad = Math.max(0.28, h.wide * (e.titan ? 0.95 : h.wide > 1 ? 0.72 : 0.66)), tall = h.tall, sc = clamp(tall / 2.6, 0.85, 6), base = h.at, y0 = Math.max(top(base.x, base.z), base.y), n = thrift() ? 4 : 5, way = Math.atan2(base.x - C.x, base.z - C.z), D = Math.hypot(base.x - C.x, base.z - C.z);
    for (let i = 0; i < n; i++) {
      // the first three come from the caster; the rest come up out of the ground round them
      const mine = i < 3 && D < REACH, a0 = mine ? way + (i - 1) * 0.52 : R() * TAU, out = rad + 2.2 * sc + R() * 2, from = mine ? { x: C.x + F.x * 0.65 + Math.sin(a0) * 0.35, z: C.z + F.z * 0.65 + Math.cos(a0) * 0.35 } : { x: base.x + Math.sin(a0) * out, z: base.z + Math.cos(a0) * out };
      const thick = (mine ? 0.068 : 0.042 + 0.025 * R()) * Math.sqrt(sc), gap = Math.hypot(base.x - from.x, base.z - from.z);
      const g = runner(from.x, from.z, Math.atan2(base.x - from.x, base.z - from.z) + rnd(0.28), Math.max(1.2, gap - rad * 1.1), { r: thick, t0: mine ? T + 0.03 * i : T + D / 20 + 0.12 + 0.11 * i, speed: 19, loop: 0.62 * Math.sqrt(sc), wander: 0.65, to: base, tail: 1 });
      const pts = g.pts, end = pts[pts.length - 1], spin = i % 2 ? 1 : -1, turns = 1.45 + 1.0 * R(), reach = lerp(0.46, mine ? 0.78 : 0.68, (i * 0.37) % 1), K = 22, d0 = Math.hypot(end[0] - base.x, end[2] - base.z); let when = g.t, an = Math.atan2(end[0] - base.x, end[2] - base.z);
      // up and round: wide at the feet, tight across the torso, leaving the frozen face & crown unobstructed
      for (let k = 1; k <= K; k++) {
        const u = k / K, y = y0 + tall * reach * u ** 0.85 + 0.05, body = rad * (u < 0.25 ? 1.12 - 0.5 * u : 0.94 + 0.12 * Math.sin(u * 5 + i)) * (u > 0.86 ? 1 - 1.3 * (u - 0.86) : 1);
        an += (spin * turns * TAU) / K; const rr = lerp(d0, body, smooth(u, 0, 0.18)) + thick * 0.55;
        when += (u > 0.55 && u < 0.64 ? 0.075 : u > 0.64 ? 0.011 : 0.018) * (0.8 + 0.4 * R());
        pts.push([base.x + Math.sin(an) * rr, y + 0.04 * sc * Math.sin(an * 2 + i), base.z + Math.cos(an) * rr, thick * (1 - 0.55 * u), when]);
      }
      const cv = plants.vine(pts, { host: h.i, life: -1 }); if (mine) twine(cv, 1, { host: h.i, life: -1, r: 0.45 }); dress(cv, 10, { from: 0.38, to: 0.96, size: 0.29 * sc ** 0.8, opens: (p) => 0.12 + 0.24 * Math.abs(p.y - y0 - tall * 0.62) / sc, host: h.i, stalk: 0.07 * sc });
    }
    h.shut = T + D / 17 + 0.35;
  }

  // ===================================================================================== the second: the garden
  // when, after the word, a rose at a place opens: in a ring going out from the great one, ragged
  const spread = (p) => BEAT.garden - BEAT.bloom - 0.55 + Math.hypot(p.x - H.x, p.z - H.z) / 17 + 0.6 * R() ** 2;
  /** Worked out while the garden stands, a little each frame: where on the masonry and the trees there is to climb, and where a rose can stand. */
  const petalled = (a, r) => { let m = 0; for (let i = 0; i < 8; i++) { const Ri = 2.6 + i * (3.1 + 0.2 * i), lip = Ri * (0.8 + 0.24 * Math.abs(Math.cos(a * (3 + i) * 0.5 + i * 2.4))), w = 0.5 + 0.035 * Ri; m = Math.max(m, Math.exp(-(((r - lip) / w) ** 2))); } return m; };
  function* survey() {
    const out = { climbs: [], trees: [], stems: [], at: H.clone() }, o = V(), d = V();
    const n0 = thrift() ? 900 : 3900, near = Object.values(SITES);
    for (let i = 0; i < n0 * 5 && out.stems.length < n0; i++) {
      // (thickest along the lips of the petals of one rose, as wide as the land: nobody on the ground could know it, and then the eye goes up)
      const a = R() * TAU, r = 1.1 + 37 * R() ** 0.62, x = H.x + Math.sin(a) * r, z = H.z + Math.cos(a) * r, thickly = 0.07 + 0.1 * Math.max(0, noise1(x * 0.16 + 3, 5) + noise1(z * 0.16 + 9, 8)) + petalled(a, r);
      if (i % 120 === 0) yield;
      if (R() > thickly) continue;
      if (ruin && near.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 22) && ruin.touches(tmp.set(x, top(x, z) + 0.5, z), 0.35)) continue;
      out.stems.push([x, z]);
    }
    for (let i = 1; i < world.trees.length; i++) { const tr = world.trees[i]; if (tr.down || tr.gone || tr.burnt > 0.6 || Math.hypot(tr.x - C.x, tr.z - C.z) > 46) continue; out.trees.push(tr); }
    if (ruin) for (const [sx, sz] of Object.values(SITES)) {
      if (Math.hypot(sx - C.x, sz - C.z) > 60) continue;
      for (let i = 0; i < 26; i++) {
        const a = R() * TAU; o.set(sx + Math.sin(a) * 15, 0, sz + Math.cos(a) * 15); o.y = top(o.x, o.z) + 0.8; d.set(sx + rnd(4) - o.x, 0, sz + rnd(4) - o.z).normalize();
        const w = wallAt(o, d, 18); yield; if (!w || Math.abs(w.n.y) > 0.6) continue;
        // up the face of it, feeling for the wall at each step; over the top, it hangs down the other side
        const pts = [], drift = rnd(0.5), s = R() * 99, n = w.n.clone().setY(0).normalize(), high = 5 + 8 * R() * R(), foot = V(w.p.x + n.x * 0.35, 0, w.p.z + n.z * 0.35), x0 = foot.x + n.x * 1.6 + rnd(0.6), z0 = foot.z + n.z * 1.6 + rnd(0.6); let p = w.p.clone(), lost = 0;
        foot.y = top(foot.x, foot.z); pts.push([x0, top(x0, z0) - 0.05, z0], [foot.x, foot.y + 0.1, foot.z]);
        for (let y = foot.y + 0.45; y < foot.y + high; y += 0.42) {
          const lat = (drift + noise1(y * 0.7, s) * 1.1) * 0.42; o.set(p.x - n.z * lat + n.x * 0.9, y, p.z + n.x * lat + n.z * 0.9); d.copy(n).negate();
          const h = wallAt(o, d, 2.4); yield;
          if (!h) { if (++lost > 1) { const l = pts[pts.length - 1]; for (let k = 1; k <= 5; k++) pts.push([l[0] - n.x * 0.32 * k + rnd(0.1), l[1] + 0.28 * Math.sin(k * 0.7) - 0.05 * k * k, l[2] - n.z * 0.32 * k + rnd(0.1)]); break; } continue; }
          p = h.p; if (Math.abs(h.n.y) < 0.5) n.lerp(h.n.setY(0).normalize(), 0.5).normalize(); pts.push([p.x + n.x * 0.07, p.y, p.z + n.z * 0.07]);
        }
        if (pts.length > 6) out.climbs.push({ pts, n: n.clone() });
      }
    }
    return out;
  }
  function surveyOn(ms) { if (!surveying) return; const t0 = performance.now(); do { const r = surveying.next(); if (r.done) { field = r.value; surveying = null; } } while (surveying && performance.now() - t0 < ms); }

  // how far the cold has got, so long after the palm came down; and when it gets so far
  const START = () => Math.min(front0, REACH), RUN = BEAT.lock - BEAT.palm;
  const frontAt = (s) => lerp(START(), LAND, clamp(s / RUN) ** 1.35), frontWhen = (d) => RUN * clamp((d - START()) / (LAND - START())) ** (1 / 1.35);

  function gardenGrows() {
    const T = clock + BEAT.palm, low = thrift(), away = (x, z) => Math.hypot(x - C.x, z - C.z), when = (d) => T + frontWhen(d), sc = scale, big = hosts.length ? hosts.reduce((m, h) => (h.tall > m.tall ? h : m)) : null;
    // ---- the great rose: briars as thick as a thigh come up behind whoever is held, twist into one, and go up over them
    const back = big ? Math.atan2(H.x - C.x, H.z - C.z) : yaw, wide = big ? big.wide : 0.2, bx = H.x + Math.sin(back) * (wide + 0.9 * sc), bz = H.z + Math.cos(back) * (wide + 0.9 * sc), by = top(bx, bz), tall = big ? Math.max(big.tall * 1.55 + 1.2, 5.6) : 5.4, n = low ? 4 : 5, t0 = when(away(H.x, H.z));
    // (where its head is: over them, a little toward the caster, and looking down at both)
    G.set(H.x - Math.sin(back) * 0.15 * sc, by + tall, H.z - Math.cos(back) * 0.15 * sc);
    const face = V(C.x - G.x, 0, C.z - G.z).normalize().multiplyScalar(0.95).setY(0.5).normalize();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, pts = [], K = 22, r0 = (1.1 + 0.9 * R()) * sc; let w = t0 + 0.06 * i;
      for (let k = 0; k <= K; k++) {
        const u = k / K, tw = a + u * 5.2, rr = lerp(r0, 0.17 * sc * (1 - 0.45 * u), smooth(u, 0, 0.4)) + 0.05 * sc * Math.sin(u * 9 + i), over = smooth(u, 0.5, 1) ** 1.6, bow = Math.sin(u * Math.PI) * 0.42 * sc;
        pts.push([lerp(bx, G.x, over) + Math.sin(back) * bow + Math.sin(tw) * rr, by + (u < 0.14 ? -0.3 * (1 - u / 0.14) : 0) + (tall - 0.12 * sc) * Math.sin(Math.min(1, u * 1.06) * Math.PI * 0.5), lerp(bz, G.z, over) + Math.cos(back) * bow + Math.cos(tw) * rr, (0.13 - 0.075 * u) * Math.sqrt(sc) * (i === 0 ? 1.55 : i % 2 ? 0.7 : 1.05), w]); w += 0.055;
      }
      dress(plants.vine(pts, { life: 1 }), low ? 3 : 5, { from: 0.16, to: 0.86, size: 0.36 * Math.sqrt(sc), opens: (p) => 0.75 + ((tall - (p.y - by)) * 0.16) / sc, stalk: 0.16 });
      // (and two that leave it, and come down again in long curves)
      if (i % 2 === 1) {
        const p = pts[7 + Math.floor(R() * 8)], b = back + Math.PI * (0.5 + R()), L = (2.4 + 2.2 * R()) * sc, arc = [];
        for (let k = 0; k <= 12; k++) { const u = k / 12, x = p[0] + Math.sin(b + u * 0.7) * L * u, z = p[2] + Math.cos(b + u * 0.7) * L * u; arc.push([x, lerp(p[1], top(x, z) - 0.05, u * u) + 0.72 * sc * Math.sin(u * Math.PI), z, 0.05 * Math.sqrt(sc) * (1 - 0.6 * u), p[4] + 0.2 + u * 0.6]); }
        dress(plants.vine(arc, { life: 1 }), 4, { from: 0.2, size: 0.33 * Math.sqrt(sc), opens: spread });
      }
    }
    great = { size: 2.15 * sc ** 0.8, face }; plants.rose(G, face, { size: great.size, bud: t0 + 1.0, opens: 0.12, stalk: 0.1 * sc, great: true, seed: 0.37 });

    // ---- up the walls, and round the trees
    const { climbs, trees, stems } = field ?? { climbs: [], trees: [], stems: [] };
    for (const c of climbs.sort(() => R() - 0.5).slice(0, low ? 16 : 40)) {
      let w = when(away(c.pts[0][0], c.pts[0][2])) + 0.1; const m = c.pts.length, r = 0.05 + 0.04 * R();
      const v = plants.vine(c.pts.map((p, i) => [p[0], p[1], p[2], r * (1 - 0.7 * (i / m) ** 2), (w += 0.05 + 0.05 * R())])); if (!v) break;
      for (let i = 0, k = Math.round(v.length * 1.15); i < k; i++) { const s = 0.15 + 0.83 * ((i + R()) / k), p = v.at(s, V()), o = c.n.clone().multiplyScalar(0.9).add(tmp.set(rnd(0.5), 0.15 + 0.5 * R(), rnd(0.5))).normalize(); plants.rose(p, o, { size: 0.22 + 0.26 * R(), bud: v.when(s) + 0.3, opens: spread(p), stalk: 0.08 + 0.1 * R() }); }
    }
    for (const tr of trees.slice(0, low ? 6 : 14)) {
      const w0 = when(away(tr.x, tr.z)), rr = 0.1 + tr.h * 0.034, y0 = top(tr.x, tr.z);
      for (let j = 0; j < 2; j++) {
        const a0 = R() * TAU, pts = [], K = 20, h = tr.h * (0.4 + 0.2 * R());
        for (let k = 0; k <= K; k++) { const u = k / K, a = a0 + (j ? 1 : -1) * u * 7.5, r = u < 0.1 ? lerp(rr * 5, rr * 1.5, u / 0.1) : rr * (1.35 - 0.5 * u) + 0.04; pts.push([tr.x + Math.sin(a) * r, y0 + h * u, tr.z + Math.cos(a) * r, 0.055 * (1 - 0.6 * u), w0 + 0.1 * j + 0.05 * k]); }
        dress(plants.vine(pts), 7, { from: 0.12, size: 0.32, opens: spread, stalk: 0.14 });
      }
    }
    // ---- over the ground: more runners, going on from the first, with loops one could walk under
    // (fewer, so that each is seen; and none stands up in a loop between them and whoever it has)
    const who = hosts[0]?.at, lane = (x, z) => { if (!who) return 99; const ax = who.x - C.x, az = who.z - C.z, l2 = ax * ax + az * az || 1, k = clamp(((x - C.x) * ax + (z - C.z) * az) / l2); return Math.hypot(x - C.x - ax * k, z - C.z - az * k); };
    for (let i = 0, m = low ? 16 : 40; i < m; i++) {
      const a = (i / m) * TAU + rnd(0.1), d = 5 + 17 * R(), x = C.x + Math.sin(a) * d, z = C.z + Math.cos(a) * d; if (ruin?.touches(tmp.set(x, top(x, z) + 0.4, z), 0.3)) continue;
      const v = plants.vine(runner(x, z, a + rnd(0.5), 8 + 11 * R(), { r: 0.08 + 0.1 * R() * R(), t0: when(d), speed: 26, loop: i % 4 || lane(x, z) < 4.5 ? 1 : 2.2 }).pts); if (!low && i % 2) twine(v, 1); dress(v, 13, { size: 0.42, opens: spread });
    }
    // ---- and everywhere, on stalks of their own, roses
    for (const [x, z] of stems) {
      if (hosts.some((h) => Math.hypot(x - h.at.x, z - h.at.z) < h.wide + 0.3) || away(x, z) < 0.9) continue;
      const p = V(x, top(x, z) - 0.03, z); plants.rose(p, tmp.set(rnd(0.3), 1, rnd(0.3)).normalize(), { size: 0.38 + 0.4 * R() * R(), bud: when(away(x, z)) + 0.25 + 0.5 * R(), opens: spread(p), stalk: 0.42 + 0.5 * R() });
    }
    // ---- crystal, where the land is open: few and tall, in stands
    for (let i = 0, m = low ? 10 : 26; i < m; i++) {
      const a = R() * TAU, d = 13 + 34 * R(), x = C.x + Math.sin(a) * d, z = C.z + Math.cos(a) * d; if (ruin?.touches(tmp3.set(x, top(x, z) + 0.6, z), 1)) continue;
      for (let k = 0, m2 = 3 + Math.floor(R() * 4); k < m2; k++) { const b = R() * TAU, l = k ? 0.45 + 0.9 * R() : 1.3 + 1.8 * R(); shard(x + Math.sin(b) * 0.24 * k, z + Math.cos(b) * 0.24 * k, 0.15 + 0.3 * R(), k ? b : a, l, l * (0.1 + 0.07 * R()), when(d) + 0.2 * R()); }
    }
  }
  /** What is drunk, on its way: out of whoever is held to the great rose, and out of every rose to the caster. */
  function feed() {
    const m = sky.motes, low = thrift(), end = BEAT.hush - BEAT.bloom, n = plants.counts.roses; m.clear();
    // (a third of it out of the chest and shoulders first, as the great one opens: that is where it is seen to be taken from)
    for (const h of hosts) for (let i = 0, k = (low ? 70 : 190) / hosts.length; i < k; i++) { const first = i % 3 === 0, a = R() * TAU, y = h.tall * (first ? 0.55 + 0.25 * R() : 0.2 + 0.75 * R()); const s = first ? 0.1 + 1.7 * R() : 0.1 + (end - 1.6) * R(); m.add(tmp.set(h.at.x + Math.sin(a) * h.wide * 0.6, h.at.y + y, h.at.z + Math.cos(a) * h.wide * 0.6), s, Math.min(1.1 + 0.8 * R(), end - s - 0.05), 1); }
    for (let i = 0, k = low ? 170 : 440; i < k; i++) { const r = Math.floor(R() * n); plants.roseAt(r, tmp); const at = plants.opensAt(r) + 0.7 + 1.2 * R(); if (tmp.distanceTo(C) > 38 || at > end - 0.8) continue; m.add(tmp, at, Math.min(1.5 + 0.9 * R() + tmp.distanceTo(C) * 0.02, end - at - 0.05), 0); }
    // (every one of them is home by the hush: what is drunk is all drunk before the hand closes)
    m.ready();
  }

  // ===================================================================================== what it does to those it holds
  const still = () => phase === 'release' && t > BEAT.lock - 0.15;
  const give = (n) => { if (n > 0) player.mend?.(n); };
  // (nobody dies of it before the petals fall: until then it leaves them a breath)
  // (alive, and not only until their own end has been played out: one killed in the briars is let go of there and then)
  const living = (e) => e.alive && !(e.life <= 0);
  function hurt(h, share, dot = false) { if (phase === 'release' && share < 4 && h.e.life !== undefined) share = Math.min(share, (h.e.life - 1) / h.most / 2.2); if (h.e.alive && share > 0) h.e.takes({ kind: 'cold', phenomenon: 'rose', amount: share * h.most, at: C.clone(), from: player, dot, technique: true, spell: 'rose' }); }
  function holdThem(dt) {
    let tight = 0;
    for (const h of hosts) {
      const e = h.e, u = plants.own.uHost.value[h.i];
      if (!h.bound && h.first && clock >= h.shut && phase !== 'wither' && living(e)) { h.bound = true; e.bind?.({ dt, first: true, still: still(), cold: 0.4 }); h.first = false; heard?.('rose', { what: 'shut', p: h.at.clone(), big: scale }); shake = Math.max(shake, 0.35); hurt(h, TAKES.bind); }
      if (!h.bound) { if (e.alive && h.first) u.set(e.pos.x - h.at.x, e.pos.y - h.at.y, e.pos.z - h.at.z, 0); continue; }
      if (!living(e)) { h.bound = false; e.unbind?.({ gone: true }); u.w = 0; continue; }
      // (how far the ice has gone up them: knees-to-waist in stage 1, completely encased head-to-halo by BEAT.lock in stage 2)
      const cold = phase === 'release' ? 0.6 + 0.7 * smooth(t, BEAT.palm, BEAT.lock - 0.1) : 0.35 + 0.35 * smooth(clock - h.shut, 0, 3.5);
      e.bind?.({ dt, first: h.first, still: still(), cold }); h.first = false;
      // they strain at it; one strand goes, with a crack; and it is drawn shut again
      if (!still()) {
        h.snap -= dt; h.strain = h.snap < 0.9 ? smooth(0.9 - h.snap, 0, 0.8) : Math.max(0, h.strain - dt * 2.5);
        if (h.snap <= 0) { h.snap = 2.8 + 2.4 * R(); h.strain = 0; heard?.('rose', { what: 'strain', p: h.at.clone(), big: scale }); shake = Math.max(shake, 0.22); chips(tmp.set(h.at.x, h.at.y + h.tall * 0.55, h.at.z), 12, h.wide + 0.2, 3.5); }
        // (the ice only holds and bites; what they have is not taken from them until the roses open on them, as in the source)
        if (stood < STANDS) hurt(h, TAKES.hold * dt, true); tight = Math.max(tight, h.strain);
      } else h.strain = 0;
      u.set(e.pos.x - h.at.x, e.pos.y - h.at.y, e.pos.z - h.at.z, h.strain);
    }
    plants.own.uLife.value.w = tight;
  }
  function letGo(broke) { for (const h of hosts) { if (h.bound) h.e.unbind?.({ broke, gone: false, keep: Boolean(h.dies) }); h.bound = false; h.first = false; } }

  // ---- what flies: chips of ice, and no more than there has to be
  function chips(p, n, wide, sp) { for (let i = 0; i < n; i++) { const a = R() * TAU; fx.spawn({ kind: 1, x: p.x + Math.sin(a) * wide * R(), y: p.y + rnd(wide * 0.6), z: p.z + Math.cos(a) * wide * R(), vx: Math.sin(a) * sp * R(), vy: 1 + sp * 0.7 * R(), vz: Math.cos(a) * sp * R(), life: 0.4 + 0.5 * R(), size: [0.03 + 0.03 * R(), 0.01], colour: [0.75, 0.9, 1], grav: -9, drag: 0.8 }); } }
  function frontFlecks(r, dt) {
    const n = 70 * dt; for (let q = Math.floor(n) + (R() < n % 1 ? 1 : 0); q > 0; q--) { const a = R() * TAU, d = r * (0.85 + 0.2 * R()), x = C.x + Math.sin(a) * d, z = C.z + Math.cos(a) * d; fx.spawn({ kind: 1, x, y: top(x, z) + 0.1, z, vx: Math.sin(a) * 4, vy: 1.5 + 3 * R(), vz: Math.cos(a) * 4, life: 0.35 + 0.3 * R(), size: [0.03, 0.008], colour: [0.8, 0.93, 1], grav: -9 }); }
  }

  // ---- water it has taken can be stood on, for as long as it is seen to be ice
  const iced = (x, z) => front > 1 && Math.hypot(x - C.x, z - C.z) < front * 0.9;

  // ===================================================================================== the eye
  // Each shot is a place to stand and a place to look, as a part of it goes by. Cut from one to the next; never in a wall.
  const shotE = V(), shotT = V(), eyeR = V();
  const round = (p, a, d, h, out) => out.set(p.x + Math.sin(a) * d, p.y + h, p.z + Math.cos(a) * d);
  function clearWay(eye, at, least, low = 0.45) {
    eyeR.subVectors(eye, at); const d = eyeR.length(); if (d < 0.01) return; eyeR.divideScalar(d);
    const h = ruin ? ruin.ray(at, eyeR, d + 0.3) : null; if (h !== null && h > 0.4) eye.copy(at).addScaledVector(eyeR, Math.max(least, h - 0.35));
    eye.y = Math.max(eye.y, top(eye.x, eye.z) + low);
  }
  function shots(s) {
    const B = BEAT, big = hosts.length ? hosts.reduce((m, h) => (h.tall > m.tall ? h : m)) : null, to = Math.atan2(H.x - C.x, H.z - C.z), sc = scale;
    if (s < B.palm + 0.12) { const u = soft(s, 0, B.palm); round(C, yaw + 0.75 - 0.18 * u, 2.5 - 0.45 * u, 0.62 - 0.14 * u, shotE); shotT.set(C.x + F.x * 0.32, C.y + 0.72 - 0.34 * u, C.z + F.z * 0.32); clearWay(shotE, shotT, 1.2); return; }
    if (s < B.lock) { const u = soft(s, B.palm + 0.12, B.lock + 0.25), k = 0.3 + 0.45 * u; round(C, to + Math.PI - 0.34 + 0.3 * u, lerp(5.5, 27 + 5 * sc, u), lerp(1.5, 13.5 + 3 * sc, u ** 1.2), shotE); shotT.set(lerp(C.x, H.x, k), C.y + lerp(0.7, 1.2 + sc, u), lerp(C.z, H.z, k)); shotE.y = Math.max(shotE.y, top(shotE.x, shotE.z) + 1.4); return; }
    if (s < B.bloom) { const u = (s - B.lock) / (B.bloom - B.lock), h = big ? big.tall : 2.2; round(H, to + Math.PI + 0.52 - 0.05 * u, (big ? big.wide : 0.3) + h * 1.05 + 0.5, 0.95 + 0.1 * h, shotE); shotT.set(H.x, H.y + h * (0.66 + 0.04 * u), H.z); clearWay(shotE, shotT, h * 0.8); return; }
    // (from below and to one side: whoever it is drinking from, under it, and it opening over them, in the one picture)
    // (far enough back that the rose's crown and whoever is under it are both in the frame, with air over the crown)
    if (s < B.garden) { const u = soft(s, B.bloom, B.garden + 0.5), z = great.size, crown = G.y + z * 0.6, foot = H.y + 0.15, span = crown - foot, d = Math.max(z * (2.3 - 0.45 * u), span * 1.2 + 0.6); round(G, Math.atan2(great.face.x, great.face.z) + 0.62 - 0.22 * u, d, -z * (0.5 - 0.18 * u) - span * 0.12, shotE); shotE.y = Math.max(shotE.y, top(shotE.x, shotE.z) + 0.7); shotT.set(lerp(G.x, H.x, 0.4), foot + span * (0.5 + 0.04 * u), lerp(G.z, H.z, 0.4)); clearWay(shotE, shotT, z * 0.6); return; }
    // low, going in among them as they open
    if (s < B.sweep) { const u = soft(s, B.garden - 0.6, B.sweep + 0.7), a = to + Math.PI - 1.15 + 0.35 * u, d = lerp(9.5, 5.6, u) * Math.sqrt(sc) + 1.5; round(H, a, d, 0, shotE); shotE.y = top(shotE.x, shotE.z) + 0.95 + 0.35 * u; shotT.set(H.x, lerp(H.y + 1.1 * sc, G.y - 0.6 * sc, u), H.z); clearWay(shotE, shotT, 3); return; }
    // and over all of it: one rose, as wide as the land
    // (straight up, turning a little, and held still at the top before the hush)
    // (high and to one side, not straight down: the rose of the land in depth, its rings going away, the great one standing up out of it)
    if (s < B.hush) { const u = soft(s, B.sweep - 0.5, B.hush - 0.55); round(H, to + Math.PI + 0.35 - 0.3 * u, lerp(9, 17, u) + 2 * sc, lerp(16, 31, u) + 3 * sc, shotE); shotT.set(H.x, H.y + 1.2 * sc, H.z).addScaledVector(F, lerp(0.4, -3, u)); return; }
    // behind their shoulder, the whole garden past them; it goes back a little as it breaks
    const u = soft(s, B.hush, B.end), v = soft(s, B.end, B.back); round(C, to + Math.PI + 0.5 - 0.05 * u, 2.9 - 0.3 * u + 2.6 * v, 1.28 + 0.1 * u + v, shotE);
    shotT.set(lerp(C.x, H.x, 0.45), C.y + 1.5 + 0.55 * sc + 0.5 * v, lerp(C.z, H.z, 0.45)); clearWay(shotE, tmp3.set(C.x, C.y + 1.5, C.z), 1.1);
  }

  // ===================================================================================== how it goes
  // (when it is seen to shut on someone; and so when the caster has their feet again)
  const seen = (h) => h.shut, upAt = () => { const h = hosts.find((x) => x.first || x.bound); return h ? Math.max(UP0, h.shut + 0.75) : UP0; };
  const go = (p) => { phase = p; t = 0; step = 0; };
  const past = (n, at) => { if (step === n && t >= at) { step = n + 1; return true; } return false; };
  // (to the edge of what it grows on it goes at the pace the briars do; and from there, all at once, to the horizon)
  function setRime(r, k, see, ragged = 3) { U.uHoar.value.set(C.x, C.z, r + 420 * clamp((r - 40) / (LAND - 40)) ** 3, k); const b = U.uHoarB.value; b.x = ragged; b.y = C.y; b.z = see; }
  function clear() {
    if (!plants) return;
    for (const h of hosts) h.e.unbind?.({ gone: true });
    hosts = []; hostN = 0; field = null; surveying = null; great = null; plants.clear(); sky.clear(); world.iced = null;
    U.uHoar.value.set(0, 0, 0, 0); U.uHoarB.value.set(3, 0, 0, 0); U.uLandRose.value.set(0, 0, 0, 0); if (shock.P > 0) U.uShock.value.w = 0;
    if (phase !== 'idle') heard?.('rose', { what: 'stop' });
    if (phase === 'release' && !farOn) player.safe = false;
    farOn = false; phase = 'idle'; t = held = clock = stood = front = front0 = cold0 = cool = shake = white = fov = step = 0; view.k = 0; light.power = 0; shock.P = 0; stance.k = 0;
  }
  /** What it is drawn with: made the first time the spell is taken up, or as the page has time (main.js). Says whether it was made now. */
  function ready() {
    if (plants) return false;
    plants = createPlants({ air, scene, thrift }); sky = createRoseAir({ air, world, scene, thrift });
    return true;
  }
  function begin(at) {
    want = at ? V(at.x, 0, at.z) : null; if (want) { const d = Math.hypot(want.x - C.x, want.z - C.z); if (d < 4 || d > REACH * 0.8) want = null; }
    plants.clear(); hosts = []; hostN = 0; clock = 0; front = 0; field = null; go('arm'); bindAll(); middle(); briars(); world.iced = iced;
    heard?.('rose', { what: 'kneel', n: 1 }); if (!farOn) api.cues.push('arm');
  }
  function release(feet, dir) {
    // (wherever they have got to since: it goes out from there, and what is grown already stays where it is)
    front0 = front; go('release'); F.set(dir.x, 0, dir.z).normalize(); yaw = Math.atan2(F.x, F.z); C.copy(feet).setY(top(feet.x, feet.z));
    // (whoever has come within reach since is held too)
    hosts = hosts.filter((h) => living(h.e));
    for (const h of bindAll(62)) { const D = Math.hypot(h.at.x - C.x, h.at.z - C.z); coil(h, clock + BEAT.palm + (D < REACH ? 0 : frontWhen(D) - D / 20)); h.shut = clock + BEAT.palm + Math.max(0.5, Math.min(frontWhen(D) + 0.4, RUN - 0.15)); atFeet(h); }
    middle();
    // (if the caster walked to a distant boss before Stage 2, re-survey ground flowers around the new heart H)
    if (!field || (field.at && field.at.distanceTo(H) > 8)) { field = null; surveying = survey(); }
    surveyOn(60); gardenGrows(); plants.own.uMid.value.copy(H).setY(H.y + 1.2 * scale); cool = 1;
    heard?.('rose', { what: 'kneel', n: 2 }); if (!farOn) api.cues.push('rose');
  }
  function end() {
    plants.own.uBreak.value = 0; heard?.('rose', { what: 'end', p: H.clone(), big: scale }); shake = 1.25; white = 0.22; fov = 5.5;
    sky.own.uFrom.value.copy(plants.own.uMid.value); sky.glass.lay(thrift() ? 2400 : 7200, (p, i) => { if (i % 6) return plants.anywhere(p); const a = R() * TAU, y = rnd(1), q = Math.sqrt(1 - y * y), r = great.size * 0.55 * R() ** 0.4; p.set(G.x + Math.sin(a) * q * r, G.y + y * r, G.z + Math.cos(a) * q * r); });
    for (const h of hosts) if (h.bound && living(h.e)) { hurt(h, TAKES.end); h.dies = h.e.life < TAKES.last * h.most; }
    const fed = hosts.some((h) => h.bound); letGo(true); if (fed) give(100); shock.at.copy(H).setY(H.y + 1); shock.P = 1;
  }

  const api = {
    /** What is said of it as it is said (cry.js): its first name, and all of it. */
    cues: [], ready, get made() { return Boolean(plants); }, get meshes() { return plants ? [...plants.meshes, ...sky.meshes] : []; }, get growth() { return plants?.meshes ?? []; },
    get phase() { return phase; }, get busy() { return phase !== 'idle'; }, get t() { return t; },
    /** Whether the garden stands, and can be told to bloom; and how long it will yet (0 to 1). */
    get stands() { return phase === 'stand' || phase === 'draw'; }, get left() { return api.stands ? clamp(1 - stood / STANDS) : 0; },
    /** How far it is drawn (0 to 1); with the garden standing, how long it has left. */
    get charge() { return phase === 'gather' ? clamp(held / ARM) : phase === 'draw' ? clamp(held / RELEASE) : api.left; },
    /** Whoever casts it stands where they are: while it is drawn, while the palm is down, and all through the second until the eye is theirs again. */
    get locked() { return !farOn && (phase === 'gather' || phase === 'draw' || (phase === 'arm' && t < upAt()) || (phase === 'release' && t < BEAT.back - 0.5)); },
    /** Whether it has them altogether: nothing else is cast, nor called to hand. */
    get taken() { return !farOn && ((phase === 'arm' && t < upAt()) || (phase === 'release' && t < BEAT.back - 0.5)); },
    /** How they hold themselves (wizard.js): the palm to the ground; or on their feet, a hand closing. */
    get stance() { return !farOn && stance.k > 0.01 ? stance : null; },
    // (it breaks at once, and then for a moment all of it hangs there)
    get pace() { if (farOn) return 1; const s = phase === 'release' ? t - BEAT.end : -1; return s < 0.13 || s > 0.85 ? 1 : lerp(0.24, 1, smooth(s, 0.45, 0.85)); },
    get shake() { return shake; }, get fov() { return farOn ? 0 : fov; }, get white() { return white; },
    /** The friend's (src/far/rose.js): `arm` (the briars, from their palm at `at`, faced `yaw`), `release` (the garden,
     *  from `at`, faced `yaw`, its great rose over `heart`), `wither`, `clear`. Says whether it was taken: not while this
     *  page's own is under way, which comes first. */
    far(e, at = null, y = 0, heart = null) {
      if (phase !== 'idle' && !farOn) return false;
      if (e === 'arm' && at) {
        if (phase !== 'idle') clear();
        ready(); farOn = true; C.copy(at).setY(top(at.x, at.z)); yaw = Number(y) || 0; F.set(Math.sin(yaw), 0, Math.cos(yaw));
        begin(null); if (heart) { want = V(heart.x, 0, heart.z); middle(); }
        return true;
      }
      if (!farOn) return false;
      if (e === 'release' && at) { if (!api.stands) return false; if (heart) want = V(heart.x, 0, heart.z); release(at, V(Math.sin(Number(y) || 0), 0, Math.cos(Number(y) || 0))); return true; }
      if (e === 'wither') { api.wither(); return true; }
      if (e === 'clear') { clear(); return true; }
      return false;
    },
    get farOn() { return farOn; },
    get hosts() { return hosts.map((h) => ({ name: h.e.name, bound: h.bound, life: h.e.life })); }, get counts() { return plants?.counts ?? null; },
    /** How much of the day is the garden's (0 to 1). */
    get day() { return sky?.day ?? 0; }, get centre() { return C; }, get heart() { return G; }, view, light, shock, clear,
    /** Each frame while it is in hand. `at`: what they look at. */
    hold(down, realDt, feet, dir, at = null) {
      // (the friend's is here: a press of this page's own puts it away, and this page's begins. src/far/rose.js)
      if (farOn) { if (!down) return; clear(); }
      if (down && phase === 'idle' && cool <= 0) { ready(); go('gather'); held = 0; saidFull = false; heard?.('rose', { what: 'draw', n: 1 }); }
      else if (down && phase === 'stand') { go('draw'); held = 0; saidFull = false; heard?.('rose', { what: 'draw', n: 2 }); }
      if (phase !== 'gather' && phase !== 'draw') return;
      const first = phase === 'gather', full = first ? ARM : RELEASE;
      if (first) { C.copy(feet).setY(top(feet.x, feet.z)); F.set(dir.x, 0, dir.z).normalize(); yaw = Math.atan2(F.x, F.z); }
      // (it can be held no longer than the garden stands: it is spoken then, ready or not)
      if (!first && stood > STANDS + full) down = false;
      if (down) { held += realDt; if (!saidFull && held >= full) { saidFull = true; heard?.('rose', { what: 'full', n: first ? 1 : 2 }); } }
      else if (held < full) api.cancel(); else if (first) begin(at); else release(feet, dir);
    },
    /** Put down before it is let go: the first comes to nothing; the garden, if it stands, goes on standing. */
    cancel() { if (phase === 'gather') go('fizzle'); else if (phase === 'draw') go('stand'); else return; heard?.('rose', { what: 'fizzle' }); },
    /** The garden given back unbloomed. */
    wither() { if (!api.stands) return; go('wither'); letGo(false); heard?.('rose', { what: 'wither', p: C.clone() }); },
    /** The day's light, on and off again (rose-air.js). */
    lay() { sky?.lay(); }, lift() { sky?.lift(); },
    update(dt, realDt) {
      if (!plants) return;
      cool = Math.max(0, cool - dt); shake = Math.max(0, shake - realDt * (phase === 'release' ? 1.1 : 1.8)); white = Math.max(0, white - realDt * 2.2); fov *= Math.exp(-realDt * 2);
      light.power = 0;
      if (phase === 'idle') return;
      const O = sky.own, L = plants.own, f = O.uFlower.value;
      if (phase !== 'gather' && phase !== 'fizzle') clock += dt;
      t += phase === 'gather' || phase === 'fizzle' || phase === 'draw' ? realDt : dt; L.uT.value = clock;
      // (how far the day is gone, how thick the air, how much dust; how still it all is; how fast the dust falls; and how far the eye is taken)
      let day = 0, thick = 0, dust = 0, hushed = 0, drift = 1, kneel = 0, risen = 0, look = 0;

      if (phase === 'gather' || phase === 'fizzle') {
        // the palm opened over the ground, and under it, frost, drawing its first flower
        const k = clamp(held / ARM) * (phase === 'gather' ? 1 : Math.max(0, 1 - t / 0.4));
        f.set(C.x + F.x * 0.55, C.z + F.z * 0.55, 1.25, 0.9 * k); O.uFlowerT.value = k * 0.75; O.uFlowerRose.value = 0; day = 0.12 * k; kneel = phase === 'gather' ? 1 : 0; stance.t = 0.34 * smooth(k);
        if (phase === 'fizzle' && t > 0.45) { go('idle'); heard?.('rose', { what: 'stop' }); f.w = 0; cool = 0.15; stance.k = 0; sky.clear(); return; }
      } else if (phase === 'arm' || phase === 'stand' || phase === 'draw') {
        if (phase === 'arm') {
          if (past(0, PALM)) { heard?.('rose', { what: 'arm', p: C.clone() }); shake = 0.5; fire?.quench?.(C.x, C.z, REACH * 0.6); }
          front = REACH * (1 - (1 - clamp((t - PALM) / 1.35)) ** 2.2); const UP = upAt(); kneel = 1 - smooth(t, UP - 0.35, UP); stance.t = t < PALM ? 0.34 + (t / PALM) * 0.36 : 0.7 + t - PALM;
          look = smooth(t, 0.02, 0.3) * (1 - smooth(t, UP - 0.2, UP + 0.5)) * 0.9; if (t > PALM && t < 1.7) frontFlecks(front, dt);
          // (the palm and what runs out from it; and then whoever it runs to, as it shuts on them)
          const bound = hosts.find((h) => h.first || h.bound), on = bound && t > seen(bound) - 0.5;
          if (on) { const h = bound.tall, v = t - seen(bound), a = Math.atan2(bound.at.x - C.x, bound.at.z - C.z); round(bound.at, a + Math.PI + 0.62 - 0.1 * v, bound.wide + h * 1.15 + 0.7 - 0.2 * v, 0.5 + 0.12 * h, view.eye); view.target.set(bound.at.x, bound.at.y + h * 0.56, bound.at.z); clearWay(view.eye, view.target, h * 0.8, 0.8); }
          else { const u = smooth(t, 0, 1.2); round(C, yaw + Math.PI - 0.62 + 0.16 * u, 3.7 + 0.9 * u, 1.15 + 0.55 * u, view.eye); view.target.set(lerp(C.x, H.x, 0.4), C.y + 0.95 + 0.25 * scale, lerp(C.z, H.z, 0.4)); clearWay(view.eye, tmp3.set(C.x, C.y + 1.2, C.z), 1.2, 1.05); }
          f.set(C.x + F.x * 0.55, C.z + F.z * 0.55, lerp(1.25, 4.6, smooth(t, PALM, PALM + 0.7)), 0.95 * (1 - smooth(t, 1.0, 2.6))); O.uFlowerT.value = lerp(0.75, 1, smooth(t, PALM, PALM + 0.5));
          if (t > UP + 0.5) { go('stand'); stood = 0; surveying = survey(); }
        } else {
          stood += dt; surveyOn(1.4); f.w = Math.max(0, f.w - realDt);
          if (phase === 'draw') { const k = clamp(held / RELEASE); kneel = 1; stance.t = 0.34 * smooth(k); hushed = 0.6 * k; }
          else if (stood > STANDS + (farOn ? 4 : 0)) api.wither();
        }
        const grown = clamp((clock - PALM) / 1.4); day = 0.72 * grown + (phase === 'draw' ? 0.1 * clamp(held / RELEASE) : 0); thick = 0.35; dust = 0.55 * grown;
        // (the briars go as far as they reach; the cold goes on past them, over everything in sight, as in the source)
        cold0 = Math.max(front, 52 * smooth(clock, PALM + 0.5, PALM + 3.2)); setRime(cold0, clamp((clock - PALM) / 0.12), 0.55 * grown, 2.4); O.uMist.value.set(C.x, C.z, REACH * 1.15, 0.75 * grown);
        holdThem(dt);
      } else if (phase === 'release') {
        const B = BEAT; if (!farOn) player.safe = t < B.back; kneel = t < B.hush - 0.15 ? 1 : 0; stance.t = t < B.palm ? 0.34 + (t / B.palm) * 0.36 : 0.7 + t - B.palm;
        if (!kneel) { risen = 1 - smooth(t, B.back - 0.9, B.back - 0.2); stance.t = t - (B.hush - 0.15); }
        look = smooth(t, 0, 0.22) * (1 - soft(t, B.back - 1.1, B.back)); shots(t); view.eye.copy(shotE); view.target.copy(shotT);
        if (past(0, B.palm)) { heard?.('rose', { what: 'freeze', p: C.clone() }); shake = 0.9; }
        if (past(1, B.lock)) { heard?.('rose', { what: 'lock', p: H.clone() }); shake = 0.35; for (const h of hosts) if (h.bound) hurt(h, TAKES.lock); }
        // (and the word for it, when the great one opens: NAMES.rose.bloom)
        if (past(2, B.bloom)) { heard?.('rose', { what: 'bloom', p: G.clone() }); feed(); if (!farOn) api.cues.push('bloom'); }
        if (past(3, B.garden - 0.15)) heard?.('rose', { what: 'garden', p: G.clone() });
        if (past(4, B.hush)) heard?.('rose', { what: 'hush' });
        if (past(5, B.end - 0.42)) heard?.('rose', { what: 'crack', p: H.clone() });
        if (past(6, B.end)) end();
        if (t > B.palm && t < B.end) { front = frontAt(t - B.palm); if (t < B.lock + 0.1) { frontFlecks(front, dt); if (Math.floor(t * 6) !== Math.floor((t - dt) * 6)) fire?.quench?.(C.x, C.z, front * 0.9); } }
        L.uBloom.value = t >= B.bloom ? t - B.bloom : -1; O.uFed.value = t < B.end ? L.uBloom.value : -1;
        // what is drunk: it starts with the first petal, is most as the garden opens, and stops dead at the second silence
        const drinks = smooth(t, B.bloom, B.bloom + 0.7) * (1 - smooth(t, B.hush - 0.5, B.hush)); L.uLife.value.x = drinks; L.uLife.value.y += dt * drinks;
        if (t > B.bloom && t < B.hush) { const s = (dt / (B.hush - B.bloom)) * TAKES.bloom; for (const h of hosts) if (h.bound) hurt(h, s, true); give(s * (hosts.some((h) => h.bound) ? 320 : 0)); } // (only what is drunk from someone is given: no one held, nothing given)
        const crack = t < B.end ? smooth(t, B.end - 0.48, B.end - 0.02) ** 2 : Math.max(0, 1 - (t - B.end) * 4.5); L.uLife.value.z = crack; U.uHoarB.value.w = crack * 0.85;
        if (t >= B.end) L.uBreak.value = O.uGlass.value = t - B.end;
        // the land is one rose: hardly to be seen from in it, and then plain from over it
        const over = t >= B.sweep && t < B.hush; U.uLandRose.value.set(H.x, H.z, 46 * smooth(t, B.garden - 0.5, B.sweep + 0.6), t < B.garden - 0.5 ? 0 : lerp(0.45, 1, smooth(t, B.sweep - 0.5, B.sweep + 0.3) * (1 - smooth(t, B.hush - 0.2, B.hush + 0.4))) * (1 - smooth(t, B.end, B.end + 0.5)));
        // heavenly volumetric beam + floating sacred crystalline corona around the Great Rose + midnight aurora
        O.uShaftUp.value.copy(U.uSun.value).setY(Math.max(0.22, U.uSun.value.y) * 2.2).normalize(); tmp.copy(G).addScaledVector(O.uShaftUp.value, -(G.y - H.y) / O.uShaftUp.value.y); O.uShaft.value.set(tmp.x, tmp.y, tmp.z, 1.05 * great.size); O.uShaftK.value = smooth(t, B.bloom - 0.1, B.bloom + 1.2) * (over ? 0.35 : 1) * (t < B.end ? 1 : 1.25 * Math.max(0, 1 - (t - B.end) / 0.6) ** 2);
        O.uCorona.value.set(G.x, G.y - great.size * 0.34, G.z, great.size * (1.28 + 0.2 * smooth(t, B.bloom, B.hush) + (t > B.end ? (t - B.end) * 2.5 : 0))); O.uCoronaK.value = smooth(t, B.bloom + 0.15, B.bloom + 1.3) * (t < B.end ? 0.85 : Math.max(0, 1 - (t - B.end) * 4.5));
        O.uAuroraK.value = smooth(t, B.palm + 0.3, B.lock + 0.4) * (t < B.end ? 1 : Math.max(0, 1 - (t - B.end) / 2.2));
        if (t >= B.end && t < B.end + 1.6) { const ws = t - B.end; O.uWave.value.set(H.x, H.y, H.z, Math.max(0.5, ws * WAVE * 0.92)); O.uWaveK.value = (1 - smooth(ws, 0.08, 1.45)) * smooth(ws, 0, 0.05); } else O.uWaveK.value = 0;
        const on = smooth(t, B.palm, B.lock); day = lerp(0.68, 1, on) * (t < B.end ? 1 : lerp(1, 0.58, smooth(t, B.end, B.back))); thick = on; dust = 0.65 + 0.65 * on; hushed = 1; if (over) thick = 0;
        // (held: the dust stops in the air)
        drift = t < B.palm ? lerp(1, 0.15, t / B.palm) : t < B.lock - 0.2 ? 1.3 : t < B.bloom ? 0 : t < B.hush ? 0.45 : t < B.end ? 0 : 2.2; O.uGlint.value = t > B.lock - 0.2 && t < B.bloom ? 1.8 : 1.15;
        setRime(Math.max(front, cold0), 1, lerp(0.55, 1, on), lerp(2.4, 6, on)); O.uMist.value.set(C.x, C.z, lerp(REACH * 1.15, 62, on), lerp(0.75, 1, on) * (over ? 0.22 : t > B.lock && t < B.bloom ? 0.72 : 0.95));
        f.set(C.x + F.x * 0.5, C.z + F.z * 0.5, lerp(1.5, 7.2, smooth(t, B.palm, B.palm + 0.9)), 1.0 * smooth(t, 0.08, 0.5) * (1 - smooth(t, 3.2, 4.4))); O.uFlowerT.value = lerp(0.78 * smooth(t, 0.08, B.palm), 1, smooth(t, B.palm, B.palm + 0.6)); O.uFlowerRose.value = smooth(t, B.palm - 0.1, B.palm + 0.5);
        O.uTo.value[0].set(C.x, C.y + (t > B.hush - 0.2 ? 1.3 : 0.85), C.z); O.uTo.value[1].copy(G);
        if (drinks > 0) Object.assign(light, { x: G.x, y: G.y + 0.3, z: G.z, r: 16 * scale, c: [0.58, 0.84, 1.35], power: 0.52 * drinks });
        else if (t > B.end && t < B.end + 0.9) Object.assign(light, { x: G.x, y: G.y, z: G.z, r: 36 * scale, c: [0.85, 0.96, 1.35], power: 2.1 * (1 - (t - B.end) / 0.9) ** 2 });
        holdThem(dt);
        // (whoever it had shatters in the exact same instant the garden breaks: frozen through, they go as crystal ice)
        if (past(7, B.end + 0.06)) for (const h of hosts) if (h.dies) hurt(h, 4);
        if (t > B.back) { go('after'); if (!farOn) player.safe = false; heard?.('rose', { what: 'after' }); }
      } else if (phase === 'after') {
        // petals, coming down; and the land given back from its edges in, last of all where the palm was
        L.uBreak.value += dt; O.uGlass.value += dt; U.uLandRose.value.w = 0; O.uShaftK.value = O.uCoronaK.value = O.uWaveK.value = 0; O.uAuroraK.value = Math.max(0, O.uAuroraK.value - dt * 0.5); const k = smooth(t, 0.5, 13); front = LAND * (1 - k) * 1.05; setRime(Math.max(0, front), 1 - smooth(t, 11.5, 14), 1 - 0.8 * k, 8); U.uHoarB.value.w = 0;
        day = 0.6 * (1 - smooth(t, 0, 10)); thick = 0.8 * (1 - smooth(t, 0, 8)); dust = 1 - smooth(t, 3, 12); O.uMist.value.set(C.x, C.z, 62, 1 - smooth(t, 1, 10)); hushed = 1 - smooth(t, 0, 6);
        if (t > BEAT.over - BEAT.back) { clear(); return; }
      } else if (phase === 'wither') {
        // nobody told it to bloom: the ice goes back into the air, and the cold back to where it came from
        const k = smooth(t, 0, 3.2); L.uGone.value = k; front = Math.max(REACH, cold0) * (1 - 0.9 * smooth(t, 0.6, 5)); setRime(front, 1 - smooth(t, 3.5, 5.5), 0.5 * (1 - k), 5); day = 0.72 * (1 - smooth(t, 0, 4)); thick = 0.3 * (1 - k); dust = 0.7 * (1 - smooth(t, 1, 5)); O.uMist.value.set(C.x, C.z, REACH * 1.15, 0.75 * (1 - smooth(t, 1, 5)));
        if (t > 5.6) { clear(); cool = 0.6; return; }
      }

      const ez = Math.min(1, realDt * 4); sky.day += (day - sky.day) * (phase === 'release' ? Math.min(1, realDt * 12) : ez); sky.still += (Math.max(hushed, 0.5 * Math.min(1, day * 2)) - sky.still) * ez; sky.thick += (thick - sky.thick) * ez;
      O.uDust.value += (dust - O.uDust.value) * ez; O.uDrift.value += dt * drift;
      // (cut to it and cut between, and only carried back: an eye that slides about among briars is nobody's)
      view.k = farOn ? 0 : look; stance.key = risen > 0 ? 'close' : 'palm'; stance.k = Math.max(kneel, risen);
      if (phase === 'gather' || phase === 'arm') Object.assign(light, { x: C.x + F.x * 0.5, y: C.y + 0.4, z: C.z + F.z * 0.5, r: 6, c: [0.4, 0.8, 1.5], power: phase === 'gather' ? 0.6 * clamp(held / ARM) : 1 - smooth(t, 0.5, 1.6) });
      // the ring the end of it sends out over the land: the grass goes down before it
      const since = phase === 'release' ? t - BEAT.end : phase === 'after' ? t + BEAT.back - BEAT.end : -1;
      if (since >= 0 && since < 2.2) { shock.R = since * WAVE; shock.P = 0.12 * (1 - since / 2.2); U.uShock.value.set(H.x, H.z, shock.R, 1.8 * (1 - since / 2.2)); } else if (shock.P > 0) { shock.P = 0; U.uShock.value.w = 0; }
    },
    /** Once the eye is where it will be for this frame: what is drawn is drawn for that. */
    see(height, gone = false) { if (plants && phase !== 'idle') { if (gone) { for (const m of api.meshes) m.visible = false; return; } const O = plants.own, w = view.k > 0.5, c = camera.position, S = O.uSeen.value; if (w) S.set(view.target.x, view.target.y, view.target.z, 0.8); else S.set(player.pos.x, player.pos.y + 1.1, player.pos.z, 0.55); O.uSeenEye.value.set(c.x, c.y, c.z, clamp(tmp.set(S.x, S.y, S.z).distanceTo(c) - (w ? 1.5 * Math.sqrt(scale) : 0.3), 0.3, w ? 9 : 5)); plants.update(camera); sky.update(camera, height); } },
  };
  return api;
}
