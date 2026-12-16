// Earth's broken writing: each seal lets a tongue of bedrock go, and the ground holds its foot.
//
// Held, the look writes fractured seals on the ground where it falls (as many as eight, each far enough from the
// last). Let go, and out of each in turn a course of red stone breaks from the ground and rises in an arch after
// whoever it goes after (or the place the look was on), a narrow tooth at its head that carries through what it
// strikes and splits the ground where it goes into it. While its stone is in flight the bed it is drawn from grows
// wider and deeper (up to 192 m flown), and stops as it strikes. The courses stand five seconds and go to dust from
// the tooth to the foot; a blast, a cut or a sweep through one brings it down from there. By water the hollow is a bed
// the water covers.
// (o24amine's Earth, from the pmar branch: bc99496. Here its bed is cut by `world.carve`, its sounds are this game's,
// the friend's page is told what is written and loosed (`wrote`, `loosed`, `dropped`: src/far/earth.js), and it is
// built by the card in the first frames (`warm`). Hyperion's Boss Mode keeps the dragons: earth-titan.js.)
// Its look: `?earth=a` (dark basalt), `?earth=b` (grey slate), or as given, the red strata (earth-skin.js).
import * as THREE from 'three';
import { createAir } from './air.js';
import { createSeals, SEALS, SEAL_FADE } from './earth-seal.js';
import { createSkin, createShards, earthLook, HEAD_L, SPIRES } from './earth-skin.js';

const CIRCLE_R = 1.5, APART = 3.2, MOST = 8, STAGGER = 0.09;
const SPEED = 34, TURN = 2.5, TURN_MORE = 9, SEG = 2.4, LONGEST = 80, NEAR = 2;
const NODE = SEG / 2, BODY = 1.05, REACH = LONGEST * SEG;
const STAND = 5, LINKS = true;
const ROOT_RADIUS = 8.4, ROOT_DEPTH = 5.8;
// (where a stream can rise, leave a bed it can cover whole, beneath its own surface: this meadow's land is dug no
// deeper than 0.95 m under the water, world.js `SUNK`, where pmar's went 2.6 m)
const WATER_BED = 0.9;
const CUTS = Math.ceil(REACH / (SPEED * 0.2)), FEED_EVERY = 0.13;
const FOOT_BED = 0.6, FOOT_REACH = 1.65;
const QUARRY = { lip: 0, rays: 0, spread: 1 };
const TIP_GAP = 0.06, THROUGH = 0.92, BURY = 0.54;
const SPINE_REACH = REACH + ROOT_DEPTH + FOOT_BED + 2 * SEG;
const HIT_RADIUS = 4.8, HIT_POWER = 2.6;
const DUST = [0.55, 0.45, 0.36], GRIT = [0.20, 0.17, 0.14], EMBER = [1, 0.70, 0.35];
const ROOT_HEAVE = { sods: 4, clods: 10, power: 0.45 };
const HIT_HEAVE = { sods: 8, clods: 25, power: 1.0, up: 1.15 };
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function bedDepth(P, progress) {
  return P.quarryDepth * (1 - (1 - progress) ** 1.5);
}
function quarryRadius(P, depth) {
  return Math.sqrt(depth * (2 * P.quarrySphere - depth));
}
function coast(age, dt, duration, speed) {
  const left = 1 - clamp(age / duration, 0, 1);
  const was = 1 - clamp((age - dt) / duration, 0, 1);
  return speed * duration / 3 * (was ** 3 - left ** 3);
}

function spline(a, b, c, d, t) {
  const m = (c - a) * 0.5, n = (d - b) * 0.5;
  return b + t * (m + t * (3 * (c - b) - 2 * m - n + t * (2 * (b - c) + m + n)));
}

export function createEarth({ scene, world, ruin, fx, camera, heard, air = null }) {
  let shared = air?.uniforms ?? fx?.group?.children.find(m => m.material?.uniforms?.uSunCol)?.material.uniforms;
  if (!shared) {
    console.warn('Earth borrows the daylight for a scene without shared air.');
    shared = createAir().uniforms;
  }
  const water = world.water ?? -Infinity;
  const land = (x, z) => Math.max(world.ground(x, z), water);
  const rnd = fx?.rnd ?? ((a) => (Math.random() * 2 - 1) * a);
  const { look, palette } = earthLook();
  const seals = createSeals(scene, shared, palette, water, LINKS, ROOT_RADIUS / CIRCLE_R);
  const skin = createSkin(scene, shared, look, palette, SPINE_REACH);
  const shards = createShards(scene, skin, { ground: land, water }, puff, rnd);
  const circles = Array.from({ length: SEALS }, (_, i) => ({ i, p: V(), born: -99 }));
  const written = [];
  const pathSize = Math.ceil(SPINE_REACH / NODE) + 2;
  const tines = Array.from({ length: SPIRES }, (_, i) => ({
    i, live: false, head: V(), v: V(), path: Array.from({ length: pathSize }, () => V()),
    normal: Array.from({ length: pathSize }, () => V()), headNormal: V(),
    lastCourse: V(), courseDir: V(),
    from: V(), id: 0,
  }));
  const hooks = { rival: null, block: null, impact: null, wrote: null, loosed: null, dropped: null };
  const mark = V(), goal = V(), to = V(), axis = V(), before = V(), blockFrom = V(), knock = V(), blow = V();
  const point = V(), tangent = V(), bend = V(), burst = V(), origin = V(), spread = V(), side = V(), neck = V(), crest = V();
  const contact = V(), downwards = V(0, -1, 0);
  const particle = { size: [0, 0], colour: DUST };
  let phase = 'idle', real = 0, time = 0, shake = 0, wait = 0, tide = 0, sounded = -1;
  let uploads = 0, dirty = 0, mine = 0, lastBlow = false, warming = 0;

  function dust(kind, at, reach, lift, life, width, end, alpha, velocity, gravity, colour, spin = 0) {
    if (!fx) return;
    particle.kind = kind;
    particle.x = at.x + rnd(reach); particle.y = at.y + 0.08 + rnd(reach * 0.3); particle.z = at.z + rnd(reach);
    particle.vx = (velocity?.x ?? 0) + rnd(reach * 3);
    particle.vy = (velocity?.y ?? 0) + lift + rnd(reach);
    particle.vz = (velocity?.z ?? 0) + rnd(reach * 3);
    particle.life = life; particle.size[0] = width; particle.size[1] = end; particle.alpha = alpha;
    particle.drag = 1; particle.grav = gravity; particle.colour = colour; particle.spin = spin;
    fx.spawn(particle);
  }
  function puff(at, reach, size, life, alpha, lift = 0.55) {
    dust(2, at, reach, lift, life, size, size * 3.1, alpha, null, 0, DUST);
  }
  function mote(at, reach, lift = 1.1) { dust(3, at, reach, lift, 0.5, 0.08, 0.02, 1, null, 0, EMBER); }
  function flake(at, reach, lift = 2.25) { dust(4, at, reach, lift, 0.85, 0.07, 0.05, 0.95, null, -9, GRIT, rnd(6)); }
  function spark(at, reach, velocity = null, life = 0.35) {
    dust(1, at, reach, reach * 2.3, life, 0.08, 0.02, 1, velocity, -9, EMBER);
  }
  function glow(at, reach) { dust(6, at, reach, 0, 0.15, 0.35, 1.4, 0.50, null, 0, EMBER); }
  function cue(what, at) { heard?.('golem', { what, x: at.x, z: at.z }); }
  // (a seal written, and its writing begun, sound as the Constellation's circles do: sound.js has no Zoltraak)
  function scrawl(what) { heard?.('constellation', { what }); }

  function forget(c) {
    c.born = -99;
    seals.retire(c.i);
    const at = written.indexOf(c);
    if (at >= 0) written.splice(at, 1);
  }
  function write(p) {
    let c = circles.find(s => s.born < -50);
    if (!c) {
      for (const s of written) if (s.coolSince >= 0) { c = s; break; }
      if (!c) return false;
      forget(c);
    }
    const prev = written.at(-1);
    c.p.set(p.x, land(p.x, p.z) + 0.08, p.z);
    c.born = real; c.broke = c.loosed = c.coolSince = -99;
    c.waiting = c.gathering = false; c.quarryAt = -99; c.seed = Math.random() * 50;
    c.lift = 0.38 * (world.grassAt?.(p.x, p.z) ?? 0);
    c.moteAt = real + 0.2; c.tine = null;
    written.push(c);
    seals.write(c, CIRCLE_R, prev?.loosed < -50 ? prev : null);
    seals.update(real, time, written.length);
    scrawl('write');
    for (let k = 0; k < 10; k++) mote(c.p, CIRCLE_R);
    for (let k = 0; k < 4; k++) flake(c.p, 0.9);
    return true;
  }
  function stopQuarry(P) {
    const c = P.seal;
    if (c.tine !== P || !c.gathering) return;
    c.gathering = false;
    seals.stamp(c);
    shards.dropFeed(P.i, time);
    // (the physics' ground is laid again once, for the whole bed, now that it is drawn no further: `carve`)
    if (P.carved) {
      P.carved = false;
      const r = ROOT_RADIUS + 1.2;
      world.onDig?.([c.p.x - r, c.p.z - r, c.p.x + r, c.p.z + r], 2);
    }
  }
  function coolSeal(P) {
    const c = P.seal;
    if (c.tine !== P || c.coolSince >= 0) return;
    stopQuarry(P);
    c.coolSince = real;
    c.tine = null;
    seals.stamp(c);
  }
  function retire(P) {
    P.live = false;
    coolSeal(P);
    skin.state.setZ(P.i, 0);
    skin.state.needsUpdate = true;
  }
  function seat(P) {
    const { x, z } = P.seal.p;
    const height = P.seal.quarryAt >= 0 ? world.ground : land;
    let bed = height(x, z);
    for (let k = 0; k < 8; k++) {
      const angle = k * Math.PI / 4;
      bed = Math.min(bed, height(x + Math.cos(angle) * FOOT_REACH, z + Math.sin(angle) * FOOT_REACH));
    }
    // (the last course stays wide as the bed is drawn out from about it)
    P.footY = Math.min(P.footY, bed - FOOT_BED);
  }
  function quarry(P, last) {
    const c = P.seal;
    if (!c.gathering || !world.digs) return;
    const { x, z } = c.p;
    const progress = Math.min(1, P.len / REACH);
    const edge = quarryRadius(P, bedDepth(P, progress));
    seals.spread(c.i, edge / CIRCLE_R);
    if (!last && time >= P.feedAt) {
      P.feedAt = time + FEED_EVERY;
      for (let k = 0; k < 3; k++) {
        const angle = P.fed++ * 2.39996323 + c.seed;
        const radius = Math.max(2.4, edge) * (0.86 + rnd(0.13));
        const dx = Math.cos(angle), dz = Math.sin(angle);
        origin.set(x + dx * radius, 0, z + dz * radius);
        origin.y = world.ground(origin.x, origin.z) + 0.05;
        burst.set(x + dx * 0.25, c.p.y + 0.9 + rnd(0.6), z + dz * 0.25);
        shards.feed(origin, burst, time, radius, P.i);
        spread.set((-dx - dz * 0.48) * 4.1, 0.28, (-dz + dx * 0.48) * 4.1);
        dust(2, origin, 0.30, 0.22, 0.48, 0.47, 1.1, 0.33, spread, 0, DUST);
      }
    }
    // (the tooth draws what it has flown for; the last pass takes only what was due before the blow)
    const next = last ? progress : Math.floor(progress * CUTS) / CUTS;
    if (next - P.quarryProgress <= 1e-6) return;
    const depth = bedDepth(P, next);
    const removed = world.carve
      ? world.carve(x, P.quarryFloor + P.quarrySphere - depth, z, P.quarrySphere, { relay: false })
      : world.dig?.(x, z, quarryRadius(P, depth), depth - bedDepth(P, P.quarryProgress), QUARRY);
    P.quarryProgress = next;
    if (!(removed > 0)) return;
    if (world.carve) P.carved = true;
    if (c.lift > 0) { c.lift = 0; seals.stamp(c); }
    seat(P);
  }
  function rise(c) {
    let P = null, oldest = null;
    for (const q of tines) {
      if (!q.live) { P = q; break; }
      if (!oldest || q.id < oldest.id) oldest = q;
    }
    if (!P) {
      P = oldest;
      // (the eldest has the soil under it again when the last place is wanted)
      retire(P);
    }
    c.broke = real; c.waiting = false; c.tine = P;
    seals.stamp(c);
    P.live = true; P.seal = c; P.id = c.id; P.seed = c.seed / 50;
    P.head.copy(c.p); P.head.y -= 0.15;
    P.path[0].copy(P.head);
    P.normal[0].set(Math.cos(c.seed), 0, Math.sin(c.seed));
    P.headNormal.copy(P.normal[0]);
    P.v.set(0, 1, 0);
    P.n = P.t = P.len = P.since = P.segs = P.smoke = P.grind = P.trail = 0;
    P.done = false; P.landed = P.struck = P.wardAt = -1; P.fall = -1; P.cut = -1;
    P.rootFront = P.headFront = 0; P.heat = 1; P.cool = 0; P.swell = 0.72;
    cue('step', c.p);
    shake = Math.max(shake, 0.5);
    P.footY = P.path[0].y - FOOT_BED;
    P.feedAt = time; P.fed = P.quarryProgress = 0;
    const floor = world.ground(c.p.x, c.p.z);
    if (world.digs && floor > water + 0.05) {
      P.quarryFloor = c.p.y - 0.08;
      P.quarryDepth = Math.min(ROOT_DEPTH, P.quarryFloor - water + WATER_BED);
      P.quarrySphere = (ROOT_RADIUS ** 2 + P.quarryDepth ** 2) / (2 * P.quarryDepth);
      c.quarryAt = time;
      c.gathering = true;
      seals.stamp(c);
    }
    seat(P);
    ruin?.heave(c.p.x, c.p.z, 2.2, ROOT_HEAVE);
    world.mark?.(c.p.x, c.p.z, 1.9, 0, 0.35);
    for (let k = 0; k < 12; k++) puff(c.p, 1.15, 0.42, 0.9 + Math.random(), 0.25, 1.65);
    for (let k = 0; k < 12; k++) flake(c.p, 1.2, 3.2);
    for (let k = 0; k < 10; k++) spark(c.p, 0.6);
    sample(P);
    paint(P);
  }

  const node = (P, i) => i > P.n ? P.head : P.path[Math.max(i, 0)];
  function across(normal, motion, out) {
    out.copy(normal).addScaledVector(motion, -normal.dot(motion));
    if (out.lengthSq() < 1e-8) {
      if (Math.abs(motion.y) < 0.9) out.set(motion.z, 0, -motion.x);
      else out.set(1, 0, 0).addScaledVector(motion, -motion.x);
    }
    out.normalize();
  }
  function arc(P, d, out) {
    const i = Math.min(Math.floor(d / NODE), P.n);
    const a = node(P, i - 1), b = node(P, i), c = node(P, i + 1), e = node(P, i + 2);
    const span = i === P.n ? Math.max(P.len - i * NODE, 1e-4) : NODE;
    const u = clamp((d - i * NODE) / span, 0, 1);
    out.set(spline(a.x, b.x, c.x, e.x, u), spline(a.y, b.y, c.y, e.y, u), spline(a.z, b.z, c.z, e.z, u));
    tangent.subVectors(c, b);
    if (tangent.lengthSq() < 1e-8) tangent.copy(P.v); else tangent.normalize();
    return i + u;
  }
  const wholeLength = P => P.len + P.path[0].y - P.footY;
  function breakDelay(P, s) {
    if (P.cut < 0) return s / Math.max(22, wholeLength(P) / 0.95);
    return s < P.cut ? (P.cut - s) / 90 : (s - P.cut) / 60;
  }
  function sample(P) {
    const { distances, data } = skin;
    const width = distances.length, row = P.i * width * 8;
    const headLength = Math.min(P.len, HEAD_L), whole = wholeLength(P);
    arc(P, P.len - headLength, neck);
    for (let j = 0; j < width; j++) {
      const s = distances[j], d = P.len - s;
      let scale = 0, broke = -1;
      point.copy(P.path[0]); side.copy(P.normal[0]);
      if (d > 0) {
        const index = arc(P, d, point);
        const i = Math.min(Math.floor(index), P.n);
        const u = index - i;
        const b = node(P, i), a = node(P, i - 1), c = node(P, i + 1);
        side.copy(P.normal[i]).lerp(i < P.n ? P.normal[i + 1] : P.headNormal, u);
        bend.copy(a).add(c).addScaledVector(b, -2);
        // (the first two reaches rise straight; the deepened root must not count as a bend)
        const curvature = i < 2 ? 0 : bend.length() / (NODE * NODE);
        scale = Math.min(1, 0.62 / Math.max(curvature, 1e-4));
        // (the blade holds its line, and the neck yields where it meets the courses)
        if (s < headLength) {
          crest.copy(P.head).lerp(neck, s / headLength);
          point.lerp(crest, 1 - smoothstep(s, HEAD_L * 0.76, HEAD_L));
          scale = Math.max(scale, 1 - smoothstep(s, HEAD_L * 0.72, HEAD_L));
        }
      } else {
        point.y = Math.max(P.footY, point.y + d);
        // (where the bed deepens, more courses are uncovered, and the cap closes beneath them)
        if (s <= whole || j > 0 && distances[j - 1] < whole) scale = 1;
      }
      if (scale > 0) {
        if (P.fall >= 0) {
          const age = time - P.fall - breakDelay(P, Math.min(s, whole));
          if (age >= 0) broke = P.cut < 0 ? age * 0.48 : age;
        }
        if (P.wardAt >= 0 && s < HEAD_L) broke = Math.max(broke, time - P.wardAt);
      }
      const a = row + 4 * j, b = a + 4 * width;
      if (!Number.isFinite(point.x + point.y + point.z + side.x + side.y + side.z + scale)) {
        point.copy(P.path[0]); side.set(1, 0, 0); scale = 0;
      }
      data[a] = point.x; data[a + 1] = point.y; data[a + 2] = point.z; data[a + 3] = scale;
      data[b] = side.x; data[b + 1] = side.y; data[b + 2] = side.z; data[b + 3] = broke;
    }
    dirty |= 1 << P.i;
  }
  function paint(P) {
    skin.life.setXYZW(P.i, P.i, P.seed, P.len, clamp(P.heat, 0, 1.4));
    skin.state.setXYZW(P.i, P.cool, P.struck < 0 || P.wardAt >= 0 ? -1 : time - P.struck, 1, P.swell);
    skin.life.needsUpdate = skin.state.needsUpdate = true;
  }
  function bore(p, r, power = 1.6) {
    if (!ruin) return;
    mine++;
    try { ruin.blast(p, r, power); } finally { mine--; }
  }
  function ownsCourse(P, step) {
    if (!P.segs || P.since + step > 2.8) return false;
    // (the old head touched the last course before laying the next one)
    to.subVectors(P.head, P.lastCourse);
    const along = to.dot(P.courseDir);
    const axial = Math.max(0, Math.abs(along) - 1.25);
    const off = Math.max(0, Math.sqrt(Math.max(0, to.lengthSq() - along * along)) - BODY);
    return axial * axial + off * off < 1.2 ** 2;
  }
  function groundStrike(P, speed) {
    const p = P.head, bed = world.ground(p.x, p.z);
    P.landed = time;
    P.soilSpeed = speed * 0.68;
    if (bed <= water + 0.05) return;
    contact.set(p.x, bed, p.z);
    if (time > P.struck) cue('slam', contact);
    bore(contact, HIT_RADIUS, HIT_POWER);
    if (world.digs) world.dig?.(p.x, p.z, 3.0, 0.90);
    world.mark?.(p.x, p.z, 3.7, 0, 0.60);
    ruin?.heave(p.x, p.z, 2.7, HIT_HEAVE);
    for (let k = 0; k < 13; k++) {
      puff(contact, 1.8, 0.48, 1.2 + Math.random() * 0.5, 0.35, 1.45);
      flake(contact, 1.25, 3.6);
    }
  }
  function strike(P, grounded) {
    stopQuarry(P);
    P.done = true; P.struck = time; P.smoke = time;
    const p = P.head, r = hooks.rival;
    cue('slam', p);
    const hits = r?.present && p.distanceTo(goal.set(r.feet.x, r.feet.y + 1.1, r.feet.z)) < NEAR + 1;
    const ward = hits && hooks.block?.(blockFrom.copy(p).addScaledVector(P.v, -3), p);
    if ((ward || !grounded) && (ruin?.touches(p, 1.2) || ownsCourse(P, 0))) bore(p, 2.2);
    if (P.fall >= 0) return;
    shake = Math.max(shake, ward ? 0.6 : 0.9 * Math.max(0.3, 1 - p.distanceTo(camera.position) / 50));
    if (hits && !ward) {
      knock.copy(P.v).multiplyScalar(22); knock.y = Math.max(knock.y, 8);
      r.knock?.(knock); r.warded?.(8);
      blow.copy(P.v); lastBlow = true;
      hooks.impact?.(p.clone());
    }
    if (ward) {
      P.wardAt = time;
      origin.copy(p).addScaledVector(P.v, -0.5);
      spread.copy(P.v).negate();
      for (let k = 0; k < 9; k++) shards.throw(origin, spread, 8 + rnd(4), 6, time, 1, true);
      for (let k = 0; k < 30; k++) spark(origin, 1.3, spread);
    } else {
      origin.copy(p).addScaledVector(P.v, -0.75);
      across(P.headNormal, P.v, spread);
      for (let k = 0; k < 26; k++) {
        burst.copy(origin).addScaledVector(spread, rnd(1.05)).addScaledVector(P.v, rnd(0.75));
        shards.throw(burst, P.v, 14 + rnd(6), 9, time, 1.1);
      }
      spread.copy(P.v).multiplyScalar(6);
      for (let k = 0; k < 40; k++) spark(p, 1.8, spread, 0.55);
      for (let k = 0; k < 14; k++) puff(p, 0.9, 0.8, 1.5 + Math.random(), 0.35, 2);
      for (let k = 0; k < 6; k++) glow(p, 0.8);
      if (grounded) groundStrike(P, SPEED);
    }
  }
  function advance(P, step, sweep) {
    before.copy(P.head);
    P.head.addScaledVector(P.v, step);
    let grounded = false;
    if (sweep) {
      const bed = world.ground(P.head.x, P.head.z);
      grounded = bed > water + 0.05 && P.head.y <= bed + TIP_GAP;
      if (grounded) {
        // (find the first touch of land in this step, before the tooth goes beneath it)
        let a = 0, b = step;
        for (let k = 0; k < 7; k++) {
          const m = (a + b) * 0.5;
          point.copy(before).addScaledVector(P.v, m);
          if (point.y > world.ground(point.x, point.z) + TIP_GAP) a = m; else b = m;
        }
        step = b;
        P.head.copy(before).addScaledVector(P.v, step);
        P.head.y = world.ground(P.head.x, P.head.z) + TIP_GAP;
      } else if (bed <= water + 0.05 && P.head.y < water + 0.4) {
        P.head.y = water + 0.4;
        if (P.v.y < 0) { P.v.y = 0; P.v.normalize(); }
      }
    }
    P.len += step;
    while ((P.n + 1) * NODE <= P.len && P.n + 1 < pathSize) {
      const at = ++P.n;
      P.path[at].copy(before).lerp(P.head, clamp(1 - (P.len - at * NODE) / Math.max(step, 1e-4), 0, 1));
      tangent.subVectors(P.path[at], P.path[at - 1]).normalize();
      if (tangent.lengthSq() < 1e-8) tangent.copy(P.v);
      across(P.normal[at - 1], tangent, P.normal[at]);
    }
    across(P.normal[P.n], P.v, P.headNormal);
    return grounded;
  }
  function fly(P, dt) {
    P.t += dt;
    const r = hooks.rival;
    if (r?.present) goal.copy(r.feet).y += 1.1; else goal.copy(mark);
    to.copy(goal).sub(P.head);
    const far = to.length();
    to.normalize();
    if (P.t > 0.12) {
      const angle = Math.acos(clamp(P.v.dot(to), -1, 1));
      const turn = (TURN + TURN_MORE * P.t) * dt * (far < 6 ? 3 : 1);
      if (angle > 1e-4) {
        axis.crossVectors(P.v, to);
        if (axis.lengthSq() < 1e-10) axis.set(1, 0, 0);
        P.v.applyAxisAngle(axis.normalize(), Math.min(angle, turn)).normalize();
      }
    }
    const prevLen = P.len;
    const grounded = advance(P, Math.min(SPEED * dt, far, REACH - P.len), P.t > 0.3);
    const step = P.len - prevLen;
    const floor = land(P.head.x, P.head.z);
    if (!grounded && (ruin?.touches(P.head, 1.2) || ownsCourse(P, step))) bore(P.head, 2.6);
    if (P.fall >= 0) return;
    P.since += step;
    while (P.since >= SEG && P.segs < LONGEST) {
      P.since -= SEG; P.segs++;
      P.courseDir.copy(P.v);
      P.lastCourse.copy(P.head).addScaledVector(P.v, -P.since - SEG * 0.5);
    }
    P.swell = 0.72 + 0.34 * smoothstep(P.t, 0, 0.16) - 0.06 * smoothstep(P.t, 0.16, 0.30);
    if (P.t < 1) puff(P.path[0], 0.48, 0.25, 0.65, 0.14, 1.25);
    for (let k = 0; k < 3; k++) spark(P.head, 0.42);
    if (++P.trail % 2 === 0) flake(P.head, 0.56, 0.1);
    if (P.n > 1) {
      const a = P.path[P.n], b = P.path[P.n - 1], c = P.path[P.n - 2];
      bend.copy(a).add(c).addScaledVector(b, -2);
      if (bend.length() > 0.25 * NODE * NODE && (P.grind += step) >= 1) {
        P.grind %= 1;
        burst.copy(b).addScaledVector(bend.normalize(), -1);
        for (let k = 0; k < 2; k++) { puff(burst, 0.42, 0.20, 0.70, 0.18); spark(burst, 0.60); }
      }
    }
    if (P.head.y - floor < 1.2 && P.t > 0.30) {
      puff(P.head, 0.60, 0.47, 0.85, 0.22, 1.2);
      puff(P.head, 0.46, 0.30, 0.75, 0.20);
      flake(P.head, 0.8, 1.8);
    }
    const last = grounded || far <= NEAR || P.len >= REACH - 1e-6;
    quarry(P, last);
    if (last) strike(P, grounded);
    sample(P);
  }

  function carry(P, dt) {
    const remaining = REACH - P.len;
    if (P.wardAt >= 0 || remaining <= 1e-6) return false;
    if (P.landed >= 0) {
      const step = Math.min(remaining, coast(time - P.landed, dt, BURY, P.soilSpeed));
      if (step <= 0) return false;
      // (the earth takes the last of the tooth's haste and bends it down into the bed)
      P.v.lerp(downwards, 1 - Math.exp(-dt * 5)).normalize();
      advance(P, step, false);
      return true;
    }
    const age = time - P.struck, step = Math.min(remaining, coast(age, dt, THROUGH, SPEED));
    if (step <= 0) return false;
    // (the course goes through what it struck, past the wound, and then bows under its own weight)
    const low = 1 - smoothstep(P.head.y - land(P.head.x, P.head.z), 1.2, 6.0);
    const bow = smoothstep(age, 0.045, 0.26) * (0.32 + 1.6 * low);
    P.v.lerp(downwards, 1 - Math.exp(-dt * bow)).normalize();
    if (advance(P, step, true)) groundStrike(P, SPEED * Math.max(0, 1 - age / THROUGH) ** 2);
    else if (ruin?.touches(P.head, 1.2)) bore(P.head, 2.2);
    return true;
  }

  function scatter(P, s, thrown) {
    arc(P, P.len - s, point);
    if (thrown) {
      burst.copy(point).sub(P.from);
      if (burst.lengthSq() < 0.04) across(P.headNormal, tangent, burst); else burst.normalize();
      spread.copy(tangent).multiplyScalar(SPEED * (0.40 + rnd(0.15))).addScaledVector(burst, 10 + rnd(4));
    } else spread.copy(tangent).multiplyScalar(0.8);
    shards.throw(point, spread, 1, 2.5, time, Math.max(0.28, P.heat), s < HEAD_L * 0.5);
    for (let k = 0; k < 2; k++) shards.throw(point, spread, 0.55, 2.5, time, P.heat);
    puff(point, 0.6, 0.37, 1.15, 0.22);
  }
  function powder(P, s) {
    if (s < P.len) arc(P, P.len - s, point);
    else {
      point.copy(P.path[0]);
      point.y -= s - P.len;
      tangent.set(0, 1, 0);
    }
    across(P.headNormal, tangent, side);
    bend.crossVectors(tangent, side);
    // (the stone loses its grain all around each course, from the tooth back to the bed)
    for (let k = 0; k < 5; k++) {
      const angle = k * 2.39996323 + s + P.seed;
      spread.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(bend, Math.sin(angle));
      burst.copy(point).addScaledVector(spread, (s < HEAD_L ? 0.58 : 0.94) + rnd(0.22));
      spread.multiplyScalar(1.7 + rnd(0.6));
      dust(2, burst, 0.39, 0.38, 1.38 + rnd(0.3), 0.56, 1.69, 0.53, spread, -1.05, DUST);
      dust(4, burst, 0.19, 0.08, 0.65 + rnd(0.12), 0.055, 0.013, 0.77, spread, -3.2, GRIT, rnd(6));
    }
  }
  function fall(P, cut = -1, from = null) {
    P.fall = time; P.cut = cut;
    if (cut < 0) {
      if (P.id > sounded) { sounded = P.id; cue('step', P.head); }
      shake = Math.max(shake, 0.12);
      return;
    }
    P.from.copy(from);
    arc(P, P.len - cut, origin);
    cue('step', origin);
    shake = Math.max(shake, 0.30 * Math.max(0.3, 1 - origin.distanceTo(camera.position) / 50));
    for (let k = 0; k < 18; k++) spark(origin, 1.2);
    for (let k = 0; k < 3; k++) glow(origin, 0.9);
    for (let k = 0; k < 10; k++) puff(origin, 0.9, 0.55, 1.2, 0.30, 1.2);
    coolSeal(P);
  }
  function crumble(P) {
    const age = time - P.fall;
    const start = Math.max(P.cut, 0);
    if (P.cut >= 0) {
      while (P.headFront <= start && P.headFront <= age * 90) {
        scatter(P, start - P.headFront, true); P.headFront += 1.4;
      }
    }
    const whole = wholeLength(P), releaseTo = P.cut < 0 ? whole : P.len;
    while (start + P.rootFront <= releaseTo && breakDelay(P, start + P.rootFront) <= age) {
      if (P.cut < 0) powder(P, P.rootFront);
      else if (P.rootFront > 0) scatter(P, start + P.rootFront, false);
      P.rootFront += 1.4;
    }
    if (age > Math.max(breakDelay(P, 0), breakDelay(P, whole)) + (P.cut < 0 ? 0.46 : 0.22)) retire(P);
    else sample(P);
  }

  const sphere = (x, p, r) => x.distanceToSquared(p) < r * r;
  function nearest(P, src, reach, test, a, b, c, d, e) {
    if (P.path[0].distanceToSquared(src) > (P.len + reach + BODY + 1) ** 2) return -1;
    let best = Infinity, at = -1;
    for (let j = 0; j <= P.n + 1; j++) {
      const q = node(P, j), ds = q.distanceToSquared(src);
      if (ds < best && test(q, src, a, b, c, d, e)) {
        at = Math.max(0, P.len - j * NODE);
        best = ds;
      }
    }
    return at;
  }
  function felt(src, reach, test, a, b, c, d, e) {
    let broke = false;
    for (const P of tines) {
      if (!P.live || P.fall >= 0) continue;
      const at = nearest(P, src, reach, test, a, b, c, d, e);
      if (at >= 0) { fall(P, at, src); broke = true; }
    }
    return broke;
  }
  function hear(name, test) {
    const original = ruin?.[name];
    if (typeof original !== 'function') return;
    ruin[name] = (...args) => {
      if (!mine && skin.body.visible) test(...args);
      return original.apply(ruin, args);
    };
  }
  const blastTest = (p, r) => felt(p, r, sphere, 0.58 * r + BODY);
  const eraseTest = (p, r) => felt(p, r, sphere, r + 0.6);
  const sheet = (x, eye, slice) => {
    const { n, e1, e2, theta, reach } = slice;
    to.subVectors(x, eye);
    if (to.lengthSq() > reach * reach || Math.abs(to.dot(n)) >= BODY) return false;
    const angle = Math.atan2(to.dot(e2), to.dot(e1));
    return angle > -0.035 && angle < theta + 0.035;
  };
  const slash = (x, a, b, width) => {
    to.subVectors(b, a);
    axis.subVectors(x, a);
    const t = clamp(axis.dot(to) / Math.max(to.lengthSq(), 1e-6), 0, 1);
    return axis.addScaledVector(to, -t).lengthSq() < width * width;
  };
  const cone = (x, p, d, cos, r) => {
    to.subVectors(x, p);
    const l = to.length();
    return l < r && to.dot(d) >= l * cos;
  };
  const box = (x, p, d, r, u, half, deep) => {
    to.subVectors(x, p);
    return Math.abs(to.dot(r)) <= half && Math.abs(to.dot(u)) <= half && Math.abs(to.dot(d)) <= deep;
  };
  const slab = (p, d, r, u, half, deep) => felt(p, Math.hypot(half, half, deep), box, d, r, u, half, deep);
  hear('blast', blastTest);
  hear('erase', eraseTest);
  hear('cleave', cut => felt(cut.eye, cut.reach, sheet, cut));
  hear('slash', (a, b, w) => felt(a, a.distanceTo(b) + w * 0.5, slash, b, w * 0.5 + BODY));
  hear('cone', (p, d, half, reach) => felt(p, reach, cone, d, Math.cos(half), reach * 0.6));
  hear('lattice', slab);
  hear('sweep', slab);

  const api = {
    get phase() { return phase; },
    get drawing() { return phase === 'draw'; },
    get charge() { return written.reduce((n, c) => n + (c.broke < -50 ? 1 : 0), 0) / MOST; },
    get shake() { return shake; },
    get blow() { return lastBlow ? blow.clone() : null; },
    get pillars() {
      return tines.filter(P => P.live && P.fall < 0).map(P => {
        const mid = P.segs ? V() : null;
        if (mid) arc(P, P.len * 0.5, mid);
        return { head: P.head.clone(), segs: P.segs, done: P.done, broken: -1, mid };
      });
    },
    get state() {
      return { phase, seals: written.length,
        tines: tines.filter(P => P.live && P.fall < 0).map(P => ({ len: P.len, done: P.done, heat: P.heat, cool: P.cool })),
        dying: tines.filter(P => P.live && P.fall >= 0).length,
        shards: shards.count, uploads };
    },
    /** Where the look last fell on the ground as it wrote: what the courses go after, with no rival. */
    get mark() { return mark; },
    /** Whom the courses go after: { present, feet, knock(v)?, warded()? }. */
    set rival(r) { hooks.rival = r; },
    /** A ward between: fn(a, b) says whether one stands between a and b (then the blow is taken by it). */
    set block(fn) { hooks.block = fn; },
    /** Told where a course's blow lands on whom it went after: fn(p). */
    set impact(fn) { hooks.impact = fn; },
    /** Two players: told of each seal written (fn(where)), of their loosing (fn()), of their loss (fn()). */
    set wrote(fn) { hooks.wrote = fn; }, set loosed(fn) { hooks.loosed = fn; }, set dropped(fn) { hooks.dropped = fn; },
    /** A seal written at p, by one who has no look to write with (the friend's, src/far/earth.js). */
    circleAt(p) { write(p); },
    loose() {
      let n = 0;
      for (const c of written) if (c.broke < -50 && !c.waiting) {
        c.loosed = real; c.at = real + n++ * STAGGER; c.waiting = true; c.id = tide;
        seals.stamp(c);
        for (let k = 0; k < 6; k++) flake(c.p, 0.9, 3.5);
      }
      if (n) tide++;
    },
    hold(down, eye, dir) {
      if (down && phase === 'idle' && wait <= 0) { phase = 'draw'; scrawl('begin'); }
      if (phase !== 'draw') return;
      const hit = world.aim(eye, dir, 60);
      if (!hit.none && hit.dist <= 60) {
        mark.copy(hit.point);
        mark.y = land(mark.x, mark.z) + 0.08;
        let fresh = 0, near = false;
        for (const c of written) if (c.broke < -50) { fresh++; near ||= c.p.distanceToSquared(mark) < APART ** 2; }
        if (fresh < MOST && !near && write(mark)) hooks.wrote?.(mark.clone());
      }
      if (!down) {
        phase = 'idle'; wait = 0.3;
        hooks.loosed?.();
        api.loose();
      }
    },
    cancel() { if (phase === 'draw') api.hold(false, camera.position, camera.getWorldDirection(axis)); },
    /** What was being written comes to nothing (they were struck as they wrote): the seals not yet loosed are gone. */
    drop() {
      if (phase === 'draw') hooks.dropped?.();
      phase = 'idle';
      for (const c of [...written]) if (c.broke < -50 && !c.waiting) forget(c);
    },
    shatterAt(p, r) { return blastTest(p, r); },
    /** Drawn by the card once, in the first frames, and nothing of it seen: so that the first cast builds nothing. */
    warm() { warming = 3; },
    clear() {
      phase = 'idle'; shake = wait = 0; lastBlow = false; dirty = 0; warming = 0;
      // (a bed still being drawn has the physics' ground laid for it, as when it is done)
      for (const P of tines) { if (P.live) stopQuarry(P); P.live = false; }
      for (const c of written) { c.born = -99; c.tine = null; }
      written.length = 0;
      skin.state.array.fill(0); skin.state.needsUpdate = true;
      skin.body.visible = false;
      skin.body.geometry.instanceCount = 0;
      seals.clear();
      shards.clear();
    },
    update(dt, realDt) {
      real += realDt;
      dt = Math.max(0, dt);
      time += dt;
      skin.uW.value = time;
      shake = Math.max(0, shake - realDt * 2.5);
      wait = Math.max(0, wait - realDt);
      for (let i = 0; i < written.length;) {
        const c = written[i];
        if (c.coolSince >= 0 && real - c.coolSince >= SEAL_FADE) { forget(c); continue; }
        if (c.waiting && real >= c.at) rise(c);
        if (c.broke < -50 && real >= c.moteAt) {
          c.moteAt = real + 0.2;
          if (Math.random() < 0.5) mote(c.p, 0.8);
          else puff(c.p, 0.65, 0.2, 0.85, 0.12);
        }
        i++;
      }
      let high = 0;
      // (the younger goes first when two come out in the same frame)
      for (let i = tines.length - 1; i >= 0; i--) {
        const P = tines[i];
        if (!P.live) continue;
        if (dt > 0) {
          if (P.fall >= 0) crumble(P);
          else if (!P.done) fly(P, dt);
          else {
            const moved = carry(P, dt);
            const age = time - (P.landed >= 0 ? P.landed : P.struck);
            P.heat = 0.15 + 0.85 * Math.exp(-age * 1.85);
            P.cool = clamp(age / STAND, 0, 1);
            if (moved || P.wardAt >= 0 && time - P.wardAt < 0.22 + dt) sample(P);
            if (age >= STAND && P.fall < 0) fall(P);
            else if (time >= P.smoke) {
              P.smoke = time + 1 / 6;
              arc(P, P.len * Math.random(), point);
              puff(point, 0.64, 0.22, 1.1, 0.12);
            }
          }
          if (P.live) paint(P);
        }
        if (P.live && high === 0) high = i + 1;
      }
      if (dirty) {
        // (only the rows of the courses drawn again are sent to the card: two for each, a range to a row)
        const t = skin.texture, row = skin.distances.length * 4;
        t.clearUpdateRanges();
        for (let i = 0; i < SPIRES; i++) if (dirty & (1 << i)) { t.addUpdateRange(2 * i * row, row); t.addUpdateRange((2 * i + 1) * row, row); }
        t.needsUpdate = true; uploads++; dirty = 0;
      }
      skin.body.visible = high > 0;
      skin.body.geometry.instanceCount = high;
      seals.update(real, time, written.length);
      shards.update(dt, time);
      // (warming: each drawn once, its every vertex put out of sight, so its programme and its rows are on the card)
      if (warming > 0 && --warming >= 0 && high === 0 && !written.length) {
        skin.body.visible = true; skin.body.geometry.instanceCount = 1;
        seals.warm(); shards.warm();
      }
    },
  };
  return api;
}
