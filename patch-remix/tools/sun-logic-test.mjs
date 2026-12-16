// Hyperion's fronts, judged against more than one (no page): his fight (titan-fight.js) given a port onto fake
// entities, each front set going by hand, and what reaches whom counted. Also how he chooses whom to fight and what
// his hits are made of (sun.js).
//   node tools/sun-logic-test.mjs
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createFight } from '../src/titan-fight.js';
import { createCrack } from '../src/titan-crack.js';
import { SUN, SUN_HIT, choosePrey, hitFor } from '../src/sun.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`ok   ${name}`); };

const TALL = 19;
/** A meadow: flat, but for a ridge (`ridge`: x from, x to, height) if asked. */
const worldOf = (ridge = null) => ({ ground: (x) => (ridge && x > ridge[0] && x < ridge[1] ? ridge[2] : 0), water: -1e9, trees: [], digs: false });
const fx = { spawn() {}, rnd: (r) => r * (Math.random() * 2 - 1) };
const mesh = () => ({ visible: false, frustumCulled: true, renderOrder: 0, material: { uniforms: {} } });
function titanOf() {
  const body = { scale: { x: 1 }, position: { y: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 }, localToWorld: (v) => v, worldToLocal: (v) => v };
  return {
    body, bones: {}, at: { x: 0, z: 0, yaw: 0 }, tall: TALL, sunRadius: (4.3 / 26) * TALL, sunSize: 1, sunGlow: 1, hot: 1, lift: 0, risen: 0, weighed: 0, eclipse: false, watch: true, turn: 0, aside: 0,
    sunCast: { x: 0, y: 0, z: 0, w: 0, set() { return this; } }, perch: new Vector3(0, TALL + 2, 0), chest: new Vector3(0, TALL * 0.7, 0),
    set palmsBy(f) {}, set sunBy(f) {}, fistAt() {}, strike() {}, dustTo() {}, set shadow(v) {},
  };
}
const movesOf = () => ({ slams: [{ id: 'swipe', label: 'Swipe' }], gait: { pick: 1, want: 0, cruise: 1, speed: 0, running: 0 }, has: () => false, ensure: () => Promise.resolve(), stride() {}, now: null });
const trialOf = () => ({ stride: { idle: 'idle', walk: 'walk' }, held: false, near: null, haste: 1, rush: 1, reset() {} });
/** An entity: a point at its feet (`r` 0, as the player in Boss Mode) or a capsule. */
const ent = (name, x, z, { r = 0.38, h = 1.8, y = 0, faction = 'wild', adaptation = null } = {}) => ({ name, faction, adaptation, alive: true, radius: r, height: h, pos: { x, y, z } });
/** A fight over these entities, and every hit its port is given. */
function fightOver(list, { world = worldOf(), crack = null } = {}) {
  const hits = [];
  const port = { foe: () => list[0] ?? null, foes: () => list, ear: () => ({ x: 0, y: 0, z: 0 }), hit: (o, amount, how) => hits.push({ o: o.name, amount, ...how }), pull: (o, dx, dz) => hits.push({ o: o.name, pull: [dx, dz] }), life: () => 1000, lifeMax: () => 1000, over: () => false };
  const F = createFight({ titan: titanOf(), moves: movesOf(), trial: trialOf(), port, fx, world, crack, bench: false });
  return { F, hits, step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) F.update(dt); } };
}
const by = (hits, name) => hits.filter((h) => h.o === name);

// ---- the fist's blast: every one it reaches, once, all of it at its heart and less to its edge ----
test('ring: heart takes all, edge little, beyond nothing; each struck once', () => {
  const far = 1.3 * TALL, heart = 0.2 * TALL;
  const list = [ent('heart', 1, 0), ent('mid', 12, 0), ent('edge', far - 1.5, 0, { r: 0 }), ent('beyond', far + 6, 0)];
  const { F, hits, step } = fightOver(list);
  Object.assign(F.ring, { on: true, x: 0, y: 1, z: 0, t: 0, far, struck: new Set(), harm: 40, heart, speed: 60, push: 1, by: 'blow', front: 'ring' });
  step(90);
  assert.equal(by(hits, 'heart').length, 1); assert.equal(by(hits, 'heart')[0].amount, 40);
  assert.equal(by(hits, 'mid').length, 1); assert.ok(by(hits, 'mid')[0].amount < 40 && by(hits, 'mid')[0].amount > 10);
  assert.equal(by(hits, 'edge').length, 1); assert.ok(by(hits, 'edge')[0].amount <= 2, `edge ${by(hits, 'edge')[0].amount}`);
  assert.equal(by(hits, 'beyond').length, 0);
  assert.ok(hits.every((h) => h.front === 'ring' && h.move === 'blow'));
});
test('ring: a thick one is reached at its skin, sooner than its middle', () => {
  const list = [ent('thin', 20, 0, { r: 0.38 }), ent('thick', 20, 3, { r: 6, h: 12 })];
  const { F, hits, step } = fightOver(list);
  Object.assign(F.ring, { on: true, x: 0, y: 1, z: 0, t: 0, far: 1.3 * TALL, struck: new Set(), harm: 40, heart: 0.2 * TALL, speed: 60, push: 1, by: 'blow', front: 'ring' });
  step(90);
  assert.ok(by(hits, 'thick')[0].amount > by(hits, 'thin')[0].amount, JSON.stringify(hits.map((h) => [h.o, h.amount])));
});

// ---- the clap: a fan before him; ground between keeps it off; each judged once ----
const clap = (F, dx = 0, dz = 1) => Object.assign(F.wave, { on: true, x: 0, y: 6, z: 0, dx, dz, r: 0, far: 5 * TALL, judged: new Set(), next: 1e9, trees: [], half: 0.5, speed: 88, harm: 40, throws: 26, up: 10, round: false });
test('clap: in the fan is struck, out of it and behind a ridge are not', () => {
  const list = [ent('before', 0, 30), ent('aside', 30, 1), ent('behind', 0, -30), ent('hid', 0, 40)];
  // (a ridge across the fan, between him and `hid` only: from z 33 to 38, 12 m high)
  const world = { ...worldOf(), ground: (x, z) => (z > 33 && z < 38 ? 12 : 0) };
  const { F, hits, step } = fightOver(list, { world });
  clap(F); step(120);
  assert.equal(by(hits, 'before').length, 1); assert.ok(by(hits, 'before')[0].amount > 12);
  assert.equal(by(hits, 'aside').length, 0); assert.equal(by(hits, 'behind').length, 0);
  assert.equal(by(hits, 'hid').length, 0, 'the ridge covers it');
  assert.equal(F.wave.judged.size, 4, 'each judged once');
});
test('nova wave: all round, each once', () => {
  const list = [ent('n', 0, 40), ent('s', 0, -40), ent('e', 40, 0)];
  const { F, hits, step } = fightOver(list);
  Object.assign(F.wave, { on: true, x: 0, y: 20, z: 0, dx: 0, dz: 1, r: 0, far: 9 * TALL, judged: new Set(), next: 1e9, trees: [], half: Math.PI, speed: 120, harm: 60, throws: 34, up: 12, round: true });
  step(120);
  for (const n of ['n', 's', 'e']) { assert.equal(by(hits, n).length, 1, n); assert.equal(by(hits, n)[0].front, 'nova'); }
});

// ---- the crack: its front and its bursting each take from each once (titan-crack.js's spent sets) ----
test('crack: front and burst take from each entity once', () => {
  const scene = { add() {} }, air = { share() {} };
  const crack = createCrack({ scene, air, world: worldOf(), fx, slam: null });
  const list = [ent('on', 0, 20), ent('also', 0.5, 40), ent('aside', 30, 30)];
  const { hits, step } = fightOver(list, { crack });
  crack.begin(0, 0, 0, 1, 3.8 * TALL, 1.5 * TALL);
  step(60 * 4);
  const fronts = (n, f) => by(hits, n).filter((h) => h.front === f).length;
  assert.equal(fronts('on', 'crack'), 1); assert.equal(fronts('also', 'crack'), 1); assert.equal(fronts('aside', 'crack'), 0);
  assert.equal(fronts('on', 'burst'), 1); assert.equal(fronts('also', 'burst'), 1); assert.equal(fronts('aside', 'burst'), 0);
  assert.equal(crack.state.struck, false, 'the single-foe flag is left alone');
});
test('crack: the single-foe calls are as they were', () => {
  const crack = createCrack({ scene: { add() {} }, air: { share() {} }, world: worldOf(), fx });
  crack.begin(0, 0, 0, 1, 70, 28);
  for (let i = 0; i < 60; i++) crack.update(1 / 60);
  const f = { x: 0, y: 0, z: crack.state.front * crack.state.len - 2 };
  assert.ok(crack.strikes(f) > 0); crack.spent(); assert.equal(crack.strikes(f), 0);
  const o = {}; assert.ok(crack.strikes(f, o) > 0, 'another is still reached'); crack.spent(o); assert.equal(crack.strikes(f, o), 0);
});

// ---- his fallen sun: rolls after his foe, strikes each it rolls over once ----
test('roll: strikes each entity it passes once', () => {
  const list = [ent('prey', 0, 40), ent('in-way', 0.5, 15), ent('far', 60, 0)];
  const { F, hits, step } = fightOver(list);
  Object.assign(F.sun, { mode: 'down', t: 0.45 + 0.8 });
  F.sun.at.set(0, 2, 0);
  step(60 * 2);
  assert.equal(by(hits, 'in-way').filter((h) => h.front === 'roll').length, 1);
  assert.equal(by(hits, 'far').filter((h) => h.front === 'roll').length, 0);
  assert.ok(by(hits, 'prey').filter((h) => h.front === 'roll').length <= 1);
});

// ---- one who keeps up in the air (#87): his solar flare over him, his sun thrown up at them further off ----
const flares = (hits, name) => by(hits, name).filter((h) => h.front === 'flare');
test('flare: kept in the sky over him, his crown swells 0.75 s and then goes off at them, out and down', () => {
  // (the camper is his foe, 25 m up and 5 m off; one stands on the meadow at his feet, one is up in the sky far outside it)
  const list = [ent('camper', 5, 0, { y: 25 }), ent('ground', 8, 0), ent('far', 40, 0, { y: 30 })];
  const { F, hits, step } = fightOver(list);
  let gathered = -1, burst = -1;
  for (let i = 0; i < 60 * 3; i++) {
    step();
    if (gathered < 0 && F.flare.phase === 'gather') { gathered = i; assert.equal(flares(hits, 'camper').length, 0, 'nothing yet as it gathers'); }
    if (burst < 0 && flares(hits, 'camper').length) burst = i;
  }
  assert.ok(gathered > 0 && burst > 0, `gathered ${gathered}, burst ${burst}`);
  assert.ok(Math.abs((burst - gathered) / 60 - 0.75) <= 2 / 60, `telegraph ${(burst - gathered) / 60} s`);
  const [h] = flares(hits, 'camper');
  assert.equal(flares(hits, 'camper').length, 1, 'struck once');
  assert.ok(h.amount >= 14 && h.amount <= 34, `took ${h.amount}`); assert.ok(h.lift < 0, 'thrown down'); assert.ok(h.push > 0, 'and out');
  assert.equal(h.move, 'flare');
  assert.equal(flares(hits, 'ground').length, 0, 'it passes over one on the ground under it');
  assert.equal(flares(hits, 'far').length, 0, 'beyond its reach (3D)');
  assert.ok(Math.hypot(F.flare.x, F.flare.y - (TALL + 2), F.flare.z) < 1e-6, 'from his crown (titan.perch)');
});
test('flare: nearer its heart takes more; the reach is measured in 3D, not flat', () => {
  const near = fightOver([ent('a', 0, 0, { y: TALL + 4 })]), edge = fightOver([ent('a', 1.45 * TALL, 0, { y: TALL + 4 })]);
  near.step(60 * 3); edge.step(60 * 3);
  const a = flares(near.hits, 'a')[0], b = flares(edge.hits, 'a')[0];
  assert.ok(a && b, 'both struck: straight over him counts though he is 0 m off flat');
  assert.ok(a.amount === 34 && b.amount < a.amount, `${a.amount} vs ${b.amount}`);
  // (hovering way up straight over his crown is hit by the rising solar pillar; dodging wide out of the column avoids it)
  const highOver = fightOver([ent('a', 0, 0, { y: TALL + 2 + 2.5 * TALL })]); highOver.step(60 * 3);
  assert.ok(flares(highOver.hits, 'a').length >= 1, 'high overhead camper caught by rising solar pillar');
  const sideHigh = fightOver([ent('a', 1.4 * TALL, 0, { y: TALL + 2 + 2.5 * TALL })]); sideHigh.step(60 * 3);
  assert.equal(flares(sideHigh.hits, 'a').length, 0, 'outside both sphere and pillar');
});
test('flare: does not waste time punching the ground while you hover directly on top of him', () => {
  const { F, step } = thrower([ent('top', 0, 0, { y: 28 })]);
  let punched = false;
  for (let i = 0; i < 60 * 5; i++) { step(); if (F.state === 'blow' || F.state === 'plant') punched = true; }
  assert.equal(punched, false, 'no ground punches at a sky-camper hovering directly overhead');
});
test('flare: not for one on the ground, nor one in the sky far off; and it rests between two', () => {
  for (const o of [ent('walker', 5, 0), ent('hop', 5, 0, { y: 4 }), ent('wide', 50, 0, { y: 25 })]) {
    const { F, hits, step } = fightOver([o]); let seen = false;
    for (let i = 0; i < 60 * 8; i++) { step(); seen ||= F.flare.phase !== ''; }
    assert.equal(seen, false, o.name); assert.equal(hits.length, 0, o.name);
  }
  const { hits, step } = fightOver([ent('camper', 5, 0, { y: 25 })]);
  step(60 * 5); assert.equal(flares(hits, 'camper').length, 1, 'one in the first 5 s');
  step(60 * 3); assert.equal(flares(hits, 'camper').length, 2, 'and again after its rest (4 s)');
});
test('flare: put back with him (reset), and let go of when he is held (halt)', () => {
  const { F, step } = fightOver([ent('camper', 5, 0, { y: 25 })]);
  while (F.flare.phase !== 'gather') step();
  F.halt(); assert.equal(F.flare.phase, ''); assert.equal(F.camped.sky, 0);
  F.reset(); assert.equal(F.flare.phase, ''); assert.equal(F.camped.aloft, 0);
});
/** A fight that can throw: his swipe and his throw loaded, played as time goes (enough of titan-moves.js for `letGo`). */
function thrower(list) {
  const hits = [];
  const moves = {
    ...movesOf(), throw: { id: 'throw' }, now: null, rate: 1,
    has: (id) => id === 'swipe' || id === 'throw' || id === 'idle' || id === 'walk',
    lands: () => ({ x: 0, z: 0.25 * TALL, t: 1 }), thrown: () => ({ grab: 0.2, release: 0.4, vel: [0, 12, 18] }),
    play(id, rate) { moves.now = { id, time: 0, done: false }; moves.rate = rate; },
  };
  const port = { foe: () => list[0] ?? null, foes: () => list, ear: () => ({ x: 0, y: 0, z: 0 }), hit: (o, amount, how) => hits.push({ o: o.name, amount, ...how }), pull() {}, life: () => 1000, lifeMax: () => 1000, over: () => false };
  const F = createFight({ titan: titanOf(), moves, trial: trialOf(), port, fx, world: worldOf(), bench: false });
  const step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { if (moves.now) { moves.now.time += dt * moves.rate; moves.now.done = moves.now.time > 2; } F.update(dt); } };
  return { F, hits, step };
}
test('throw: at one up in the air nearer than he throws from, aimed up at them, and gone off by them in the air', () => {
  // (9.5 m up, under the flare's height; 30 m off, under THROWS.from: before #87, never thrown at)
  const list = [ent('up', 0, 30, { y: 9.5 })];
  const { F, hits, step } = thrower(list);
  let b = null, modes = new Set();
  for (let i = 0; i < 60 * 9 && !hits.length; i++) { step(); modes.add(F.sun.mode); if (!b && F.sun.mode === 'fly') b = F.sun.b.clone(); }
  assert.ok(b, 'thrown'); assert.equal(F.sun.aloft, true, 'aimed at them in the air');
  assert.ok(Math.abs(b.y - 9.9) < 0.5 && Math.abs(b.z - 30) < 1, `aimed at ${b.toArray().map((v) => v.toFixed(1))}`);
  const h = by(hits, 'up')[0];
  assert.ok(h && h.move === 'throw' && h.amount === 45, JSON.stringify(hits));
  assert.ok(!modes.has('down'), 'it went off in the air, not on the ground');
  assert.equal(F.sun.mode, 'back');
});
test('throw: at one on the ground, at the ground under them, as before', () => {
  const list = [ent('far', 0, 50)];
  const { F, step } = thrower(list);
  for (let i = 0; i < 60 * 8 && F.sun.mode !== 'fly'; i++) step();
  assert.equal(F.sun.mode, 'fly'); assert.equal(F.sun.aloft, false);
  assert.ok(F.sun.b.y < 0.62 * (4.3 / 26) * TALL + 1e-6 && Math.abs(F.sun.b.z - 50) < 1e-6);
});
test('throw: no sooner than before at one up in the air but near him, or low', () => {
  for (const o of [ent('low', 0, 30, { y: 3 }), ent('close', 0, 12, { y: 9.5 })]) {
    const { F, step } = thrower([o]); let thrown = false;
    for (let i = 0; i < 60 * 8; i++) { step(); thrown ||= F.sun.mode === 'fly'; }
    assert.equal(thrown, false, o.name);
  }
});

// ---- the Gaze rests in his fight (#87) ----
globalThis.location ??= { search: '' };
const { BOSS_TUNING, HYPERION_BOSS } = await import('../src/boss-mode.js');
test('Boss Mode: Hyperion\'s Gaze rests 14 s, and his rule says so', () => {
  assert.deepEqual(BOSS_TUNING.limits.hyperion.gaze, { cool: 14 });
  assert.equal(HYPERION_BOSS.limits, BOSS_TUNING.limits.hyperion);
  assert.match(HYPERION_BOSS.rule, /Gaze[^&]* 14 s/);
});

// ---- whom he fights ----
test('target: he keeps his prey until another is much nearer a while', () => {
  const a = { n: 'a' }, b = { n: 'b' };
  let s = choosePrey([{ o: a, d: 30 }, { o: b, d: 40 }], null, 0, 0.1);
  assert.equal(s.prey, a);
  s = choosePrey([{ o: a, d: 30 }, { o: b, d: 27 }], s.prey, s.held, 0.1); assert.equal(s.prey, a, 'b a little nearer: kept');
  for (let t = 0; t < 1.4; t += 0.1) s = choosePrey([{ o: a, d: 30 }, { o: b, d: 20 }], s.prey, s.held, 0.1);
  assert.equal(s.prey, a, 'not yet');
  for (let t = 0; t < 0.3; t += 0.1) s = choosePrey([{ o: a, d: 30 }, { o: b, d: 20 }], s.prey, s.held, 0.1);
  assert.equal(s.prey, b, 'turned');
  s = choosePrey([{ o: a, d: 30 }], b, 0, 0.1); assert.equal(s.prey, a, 'his prey gone: the next');
  s = choosePrey([], a, 0, 0.1); assert.equal(s.prey, null);
});
test('target: whoever hurt him seems nearer', () => {
  const a = { n: 'a' }, b = { n: 'b' };
  const s = choosePrey([{ o: a, d: 30 }, { o: b, d: 40 }], null, 0, 0.1, (o) => (o === b ? 0.35 : 0));
  assert.equal(s.prey, b);
});

// ---- what his hits are made of ----
test('hits: the player takes a blow that must be got out of, at the sandbox weight', () => {
  const you = ent('you', 10, 0, { faction: 'player' });
  const h = hitFor(you, 40, { from: [0, 0], push: 13, lift: 7, move: 'blow', front: 'ring' });
  assert.equal(h.kind, 'blow'); assert.equal(h.peril, true); assert.equal(h.amount, 40 * SUN.toYou); assert.equal(h.phenomenon, 'impact'); assert.equal(h.move, 'sunFist');
  assert.ok(Math.abs(h.dir.x - 1) < 1e-9 && h.push === 13);
});
test('hits: others take the meadow weight, by what they are, in phenomena the general knows', () => {
  const general = ent('general', 10, 0, { adaptation: {} }), king = ent('orvane', 10, 0);
  for (const [front, T] of Object.entries(SUN_HIT)) {
    const g = hitFor(general, 10, { from: [0, 0], front }), k = hitFor(king, 10, { from: [0, 0], front });
    assert.ok(Math.abs(g.amount - 10 * T.general) < 1e-9 && Math.abs(k.amount - 10 * T.other) < 1e-9, front);
    assert.ok(['impact', 'blast', 'fire', 'gravity', 'nova'].includes(g.kind), `${front}: ${g.kind}`);
    assert.equal(g.peril, undefined);
  }
  assert.equal(hitFor(king, 40, { from: [0, 0], front: 'ring' }).amount, 420);
});
test('his life and resistances are as written', () => {
  assert.equal(SUN.life, 6000); assert.equal(SUN.resist.fire, 0.25); assert.equal(SUN.resist.cold, 1.4); assert.equal(SUN.toYou, 0.6);
});

console.log(`all pass (${passed})`);
