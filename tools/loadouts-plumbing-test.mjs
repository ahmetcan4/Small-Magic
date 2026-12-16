// The new boss loadouts' plumbing, tried alone (no page): the spells of the meadow's set (Earth, Ward, Gaze,
// Constellation, Zeus's Spear, Vermilion) counted as each is let go (spells.js `loosed`), Boss Mode's castWatch starting
// each one's rest from that count, the right button asking the limits as the left does (Ward's sphere, Vermilion), the
// Constellation's great beam off in a boss fight; the guard scaling each new phenomenon per boss (BOSS_TUNING.hits);
// and Gaze's press (entities.js status) slowing whoever is under it. The real createSpells and createBossFight are
// driven, with the scene stubbed out. (boss-loadouts DESIGN §9 Step 1 and Step 3) And Erebus's: the Chains counted as
// they take him, so their 25 s rest (BOSS_TUNING.limits.erebus) starts and holds; and Blue (lodestar.js) cast in the sandbox.
//   node tools/loadouts-plumbing-test.mjs
import assert from 'node:assert/strict';

globalThis.location = { search: '?boss=orvane' };
const THREE = await import('three');
const { createSpells, SPELLS } = await import('../src/spells.js');
const { createBossFight, BOSS_TUNING, BOSSES, CLASSIC } = await import('../src/boss-mode.js');
const { createStatus } = await import('../src/entities.js');
const { createWard } = await import('../src/ward.js');
const { createIntercept, WARD } = await import('../src/feel/intercept.js');
const { createShield } = await import('../src/shield.js');
const { feelBus } = await import('../src/feel/bus.js');

let n = 0;
const ok = (what, f) => { f(); n++; console.log(`ok   ${what}`); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NEW = ['earth', 'ward', 'gaze', 'constellation', 'smite', 'vermilion'];
const idx = (k) => SPELLS.findIndex((s) => s.key === k);

// ---- the scene, stubbed: whatever is asked of it answers nothing, harmlessly ----
const deep = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k in t ? t[k] : (t[k] = deep())), apply: () => deep() });
const light = () => ({ power: 0, x: 0, y: 0, z: 0, r: 1, c: [0, 0, 0] });
const mod = (o = {}) => new Proxy({ light: light(), phase: 'idle', busy: false, charge: 0, brand: 0, ...o }, { get: (t, k) => (k in t ? t[k] : k === 'then' ? undefined : () => false) });
// the meadow's set, as small machines whose state the test can see
function makeSet() {
  const S = {};
  S.earth = { phase: 'idle', get drawing() { return this.phase === 'draw'; }, charge: 0, hold(d) { this.phase = d ? 'draw' : 'idle'; }, drop() { this.phase = 'idle'; }, clear() { this.phase = 'idle'; }, update() {} };
  S.ward = { phase: 'idle', charge: 0, hold(d) { if (d) this.phase = 'draw'; else if (this.phase === 'draw') this.phase = 'idle'; }, cancel() { this.phase = 'idle'; }, clear() { this.phase = 'idle'; }, update() {}, between: () => -1 };
  S.gaze = { phase: 'idle', get busy() { return this.phase !== 'idle'; }, strength: 0, foot: 8, ground: V(), markAt: V(), light: light(), begin() { this.phase = 'open'; }, hold: () => false, release() { this.phase = 'idle'; }, mark() {}, aim() {}, clear() { this.phase = 'idle'; }, update() {} };
  S.constellation = { phase: 'idle', charge: 0, greats: 0, great() { this.greats++; this.phase = 'great'; return true; }, hold(d) { if (d) this.phase = 'draw'; else if (this.phase === 'draw') this.phase = 'fire'; else if (this.phase === 'fire' || this.phase === 'great') this.phase = 'idle'; }, drop() {}, cancel() {}, clear() { this.phase = 'idle'; }, update() {} };
  S.smite = { phase: 'idle', get free() { return this.phase === 'idle'; }, kick: 0, charge: 0, centre: V(), reach: 3, light: light(), begin() { this.phase = 'charge'; }, hold() {}, release() { this.phase = 'idle'; }, mark() {}, clear() { this.phase = 'idle'; }, update() {} };
  S.vermilion = { left: 11, wait: 0, shot: 0, shoot() { if (this.left <= 0) return false; this.left--; this.shot++; return true; }, clear() { this.left = 11; }, update() {} };
  return S;
}
function makeSpells(gate, set, carried, make = createSpells) {
  const world = { aim: () => ({ point: V(0, 0, -30), dist: 30, ground: true, water: false, none: false, tree: null }), ground: () => 0, water: -10, trees: [], unseen: true, mark() {}, grassAt: () => 0 };
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  const fire = { lamps: () => [light(), light()], ignite() {}, kindle() {}, quench() {}, regrow() {}, fan() {} };
  return make({
    world, air: { uniforms: deep() }, fx: { rnd: () => 0, spawn() {} }, fire, staff: { tip() {}, cast() {} }, beam: { set() {} }, ruin: null,
    blast: mod(), hole: mod(), twister: mod({ base: V() }), time: null, cleave: null, giant: null, gather: null, zenith: null, doom: null,
    ...set, purple: null, atomic: null, mahoraga: null, entities: { ray: () => null, harm: () => [], touches: () => null }, camera,
    walker: { feet: V(), yaw: 0 }, dom: null, carried, gate,
  });
}
// ---- a boss fight against a stubbed Orvane: in the fight at once ----
function makeFight(spellsBox, set, refusals) {
  const first = { phase: 'idle', limit: null, court: false, seq: '' };
  const kings = { ready: true, phase: 'idle', first, summon() { this.phase = 'fight'; first.phase = 'fight'; }, clear() { this.phase = 'idle'; first.phase = 'idle'; } };
  const fight = createBossFight({
    kings, mahoraga: { wild: null, clear() {} }, walker: { feet: V(), yaw: 0, place() {}, vel: V() }, world: { start: { x: 0, z: 0, yaw: 0 } },
    player: { felled: false }, why: { listen: () => () => {}, clear() {}, note() {} }, reset() {},
    get spells() { return spellsBox.spells; }, ...set, refused: (k, st) => refusals.push([k, st.why]),
  });
  fight.enter('orvane', 'normal', { ceremony: false });
  fight.update(1 / 60, 1 / 60); fight.update(1 / 60, 1 / 60);
  assert.equal(fight.phase, 'fight');
  return { fight, kings };
}
// (the limits of a loadout carrying each new spell: what Wave 2 gives them, BOSS_TUNING.limits; put back after)
const LIM = BOSS_TUNING.limits.orvane, saved = { ...LIM };
const REST = { earth: 10, ward: 6, gaze: 20, constellation: 4, smite: 12, vermilion: 3 };
for (const k of NEW) LIM[k] = { cool: REST[k] };

function rig({ boss = true } = {}) {
  const set = makeSet(), refusals = [], box = {};
  let fight = null;
  const gate = boss ? (k, quiet) => fight?.allows(k, quiet) ?? true : null;
  box.spells = makeSpells(gate, set, ['fire', ...NEW].map(idx));
  if (boss) fight = makeFight(box, set, refusals).fight;
  const S = box.spells;
  const frame = (k = 1) => { for (let i = 0; i < k; i++) { fight?.update(1 / 60, 1 / 60); S.update(1 / 60, 1 / 60); } };
  return { S, set, fight, refusals, frame };
}
/** One cast of `key` with the left button: pressed, held `hold` s, let go. */
function cast(R, key, hold = 0.5) {
  R.S.select(idx(key)); R.frame(2);
  R.S.press(); R.frame(Math.round(hold * 60)); R.S.release(); R.frame(60);
}
/** A press of the other button (a spell's second use). */
function right(R) { R.S.alternate = true; R.frame(1); R.S.alternate = false; R.frame(1); }

ok('each of the new six is counted once as it is let go (spells.loosed)', () => {
  const R = rig({ boss: false });
  cast(R, 'earth'); cast(R, 'ward'); cast(R, 'gaze'); cast(R, 'constellation'); cast(R, 'smite');
  R.S.select(idx('vermilion')); R.frame(2);
  for (let i = 0; i < 11; i++) { R.S.press(); R.frame(1); R.S.release(); R.frame(1); }
  assert.deepEqual({ ...R.S.loosed }, { earth: 1, ward: 1, gaze: 1, constellation: 1, smite: 1, vermilion: 1 });
  assert.equal(R.set.vermilion.shot, 11);
});
ok('Vermilion\'s clip counts only once emptied', () => {
  const R = rig({ boss: false });
  R.S.select(idx('vermilion')); R.frame(2);
  for (let i = 0; i < 5; i++) right(R);
  assert.equal(R.set.vermilion.shot, 5); assert.equal(R.S.loosed.vermilion, undefined);
});
ok('in a boss fight, each cast starts its rest, is tallied, and is refused while it rests (left button)', () => {
  const R = rig();
  for (const k of ['earth', 'ward', 'gaze', 'constellation', 'smite']) {
    cast(R, k);
    assert.equal(R.fight.tally.casts[k], 1, `${k} tallied`);
    const st = R.fight.status(k);
    assert.equal(st.why, 'cool', `${k} rests`); assert.ok(st.left > REST[k] - 1 && st.left <= REST[k], `${k} rests ${st.left}`);
    const before = R.S.loosed[k];
    cast(R, k);
    assert.equal(R.S.loosed[k], before, `${k} not cast again while it rests`);
    assert.ok(R.refusals.some(([key, why]) => key === k && why === 'cool'), `${k} refused aloud`);
  }
});
ok('in a boss fight, the other button asks the limits: Vermilion is refused while resting', () => {
  const R = rig();
  // (Vermilion on the other button alone: eleven, the clip is empty, it rests, and the other button is refused)
  R.S.select(idx('vermilion')); R.frame(2);
  for (let i = 0; i < 11; i++) right(R);
  assert.equal(R.set.vermilion.shot, 11); assert.equal(R.fight.tally.casts.vermilion, 1); assert.equal(R.fight.status('vermilion').why, 'cool');
  R.set.vermilion.left = 11; // (its own wait over at once: only the fight's rest stands)
  right(R); R.S.press(); R.frame(1); R.S.release(); R.frame(1);
  assert.equal(R.set.vermilion.shot, 11, 'neither button shoots while it rests');
  assert.ok(R.refusals.filter(([k]) => k === 'vermilion').length >= 1);
  // (and once rested, it shoots again)
  R.frame(60 * 3.2); right(R);
  assert.equal(R.set.vermilion.shot, 12);
});
ok('no rest, no refusal, for a spell with no limit (Classic: the new spells free), and casts are still tallied', () => {
  for (const k of NEW) delete LIM[k];
  try {
    const R = rig();
    cast(R, 'earth'); R.frame(60 * 6.2); cast(R, 'earth'); // (after Earth's own wait, spells.js WAITS)
    assert.equal(R.S.loosed.earth, 2); assert.equal(R.fight.tally.casts.earth, 2); assert.equal(R.refusals.length, 0);
  } finally { for (const k of NEW) LIM[k] = { cool: REST[k] }; }
});
ok('the Constellation\'s great beam: cast in the sandbox, never in a boss fight', () => {
  const sand = rig({ boss: false });
  sand.S.select(idx('constellation')); sand.frame(2); right(sand);
  assert.equal(sand.set.constellation.greats, 1);
  const R = rig();
  R.S.select(idx('constellation')); R.frame(2); right(R); R.frame(30); right(R);
  assert.equal(R.set.constellation.greats, 0);
});
ok('Constellation in stopped time: update gets (realDt, dt) so ink and clocks never freeze (#89)', () => {
  const sand = rig({ boss: false });
  const seen = [];
  sand.set.constellation.update = (realDt, flyDt) => seen.push([realDt, flyDt]);
  sand.S.update(0, 1 / 60);
  assert.equal(seen.length, 1);
  assert.equal(seen[0][0], 1 / 60);
  assert.equal(seen[0][1], 0);
});
ok('what was let go before the fight began is not this fight\'s', () => {
  const R = rig();
  R.fight.leave();
  cast(R, 'earth'); cast(R, 'smite');
  R.fight.enter('orvane', 'normal', { ceremony: false }); R.frame(3);
  assert.equal(R.fight.phase, 'fight');
  assert.equal(R.fight.tally.casts.earth, undefined); assert.equal(R.fight.status('earth').why, '');
  R.frame(60 * 6.2); cast(R, 'earth');
  assert.equal(R.fight.tally.casts.earth, 1);
});
ok('BOSS_TUNING.hits: his guard scales each new phenomenon for him, before the rail (Orvane: stone and gaze, by BOSS_TUNING.hits.orvane)', () => {
  // (the guard is what the fight gives him, `limit`: read it off the stubbed king)
  const set = makeSet(), box = {}, refusals = [];
  box.spells = makeSpells(null, set, [idx('fire')]);
  const { kings } = makeFight(box, set, refusals);
  const limit = kings.first.limit, LIFE = 3000;
  assert.equal(typeof limit, 'function');
  const H = BOSS_TUNING.hits.orvane;
  assert.ok(H.stone > 1 && H.gaze > 1);
  assert.equal(limit(20, LIFE, LIFE, 'stone'), 20 * H.stone);
  assert.equal(limit(20, LIFE, LIFE, 'gaze'), 20 * H.gaze);
  for (const k of ['star', 'lightning', 'vermilion', 'fire', 'impact', undefined]) assert.equal(limit(7, LIFE, LIFE, k), 7, String(k));
  assert.deepEqual(BOSS_TUNING.hits.mahoraga, { stone: 1, gaze: 1, star: 1, lightning: 1, vermilion: 1 });
  // (the set 2 loadouts, Wave 2: boss-loadouts DESIGN §1; the Classic ones kept as the record)
  assert.deepEqual(BOSSES.orvane.loadout, ['fire', 'frost', 'earth', 'ward', 'gaze', 'constellation', 'time', 'explosion', 'domain']);
  assert.deepEqual(BOSSES.mahoraga.loadout, ['fire', 'frost', 'smite', 'earth', 'singularity', 'vermilion', 'time', 'cleave', 'shrine']);
  assert.deepEqual(CLASSIC.orvane.loadout, ['fire', 'frost', 'wind', 'explosion', 'singularity', 'tornado', 'time', 'cleave', 'domain']);
  assert.deepEqual(CLASSIC.mahoraga.loadout, ['fire', 'frost', 'wind', 'explosion', 'singularity', 'time', 'cleave', 'purple', 'shrine']);
});
ok('the Gaze\'s press: 0.6 for 1.1 s, pace 0.64 (≤ 0.7), and then it lifts; the chill still counts with it', () => {
  const s = createStatus();
  assert.equal(s.pace, 1);
  s.pressed(0.6, 1.1);
  assert.ok(s.pace <= 0.7 && Math.abs(s.pace - 0.64) < 1e-9, String(s.pace));
  for (let t = 0; t < 1.0; t += 0.1) s.update(0.1);
  assert.ok(s.press > 0.3, 'held through its 1.1 s');
  for (let t = 0; t < 0.6; t += 0.1) s.update(0.1);
  assert.equal(s.press, 0); assert.equal(s.pace, 1);
  s.chill = 0.5; s.pressed(0.6, 1);
  assert.ok(Math.abs(s.pace - 0.7 * 0.64) < 1e-9);
});

// ---- Erebus: his limits, and the Chains counted as they take him (spells.js `loose('chains')`) ----
// (his spells as his own load has them: spells.js read again under `?boss=erebus`, where the Chains, a boss's only, are
// in hand and the bar is his eight)
globalThis.location = { search: '?boss=erebus' };
const NIGHT = await import('../src/spells.js?boss=erebus');
globalThis.location = { search: '?boss=orvane' };
const nidx = (k) => NIGHT.SPELLS.findIndex((s) => s.key === k);
/** A fight against a stubbed Erebus (boss-mode.js ADAPT.erebus: called, and in the fight at once), with his spells. */
function erebusRig() {
  const set = makeSet(), refusals = [], box = {};
  let fight = null;
  const gate = (k, quiet) => fight?.allows(k, quiet) ?? true;
  box.spells = makeSpells(gate, set, NIGHT.EREBUS_SPELLS.map(nidx), NIGHT.createSpells);
  const erebus = { outcome: null, tally: { hits: 0, damage: 0, byMove: {} }, begin() {}, stand() {} };
  fight = createBossFight({
    erebus, walker: { feet: V(), yaw: 0, place() {}, vel: V() }, world: { start: { x: 0, z: 0, yaw: 0 } },
    player: { felled: false }, why: { listen: () => () => {}, clear() {}, note() {} }, reset() {},
    get spells() { return box.spells; }, ...set, refused: (k, st) => refusals.push([k, st.why]),
  });
  assert.ok(fight.enter('erebus', 'normal', { ceremony: false }));
  const S = box.spells;
  const frame = (k = 1) => { for (let i = 0; i < k; i++) { fight.update(1 / 60, 1 / 60); S.update(1 / 60, 1 / 60); } };
  frame(2);
  assert.equal(fight.phase, 'fight');
  return { S, fight, refusals, frame };
}
ok('BOSS_TUNING.limits.erebus: the Singularity rests 30 s, the Chains 25 s, and nothing else of his eight is limited', () => {
  assert.deepEqual(BOSS_TUNING.limits.erebus, { singularity: { cool: 30 }, chains: { cool: 25 } });
  assert.equal(BOSSES.erebus.limits, BOSS_TUNING.limits.erebus);
  assert.deepEqual(BOSSES.erebus.loadout, ['cleave', 'constellation', 'vermilion', 'chains', 'earth', 'explosion', 'zenith', 'singularity']);
});
ok('Erebus: the Chains that take him are counted (loosed, tallied), rest 25 s, are refused while resting, and take him again after', () => {
  assert.deepEqual(NIGHT.SPELLS.map((s) => s.key).sort(), [...NIGHT.EREBUS_SPELLS].sort());
  const R = erebusRig();
  let tries = 0, takes = true;
  R.S.chains = () => { tries++; return takes; };
  const press = () => { R.S.press(); R.frame(1); R.S.release(); R.frame(1); };
  R.S.select(nidx('chains')); R.frame(2);
  assert.equal(NIGHT.SPELLS[R.S.selected].key, 'chains');
  // (pressed while he cannot be taken: nothing is thrown, so nothing rests)
  takes = false; press();
  assert.equal(R.S.loosed.chains, undefined); assert.equal(R.fight.status('chains').ok, true);
  takes = true; R.frame(70); press();
  assert.equal(R.S.loosed.chains, 1, 'spells.js loose(\'chains\') as they take him');
  assert.equal(R.fight.tally.casts.chains, 1, 'tallied by the fight');
  const st = R.fight.status('chains');
  assert.deepEqual([st.ok, st.why, st.of], [false, 'cool', 25]);
  assert.ok(st.left > 24 && st.left <= 25, `rests ${st.left}`);
  // (pressed again past the Chains' own 1 s wait: refused by the fight, aloud, and he is not even tried)
  R.frame(70); const before = tries; press();
  assert.equal(tries, before, 'not thrown while they rest');
  assert.equal(R.S.loosed.chains, 1);
  assert.ok(R.refusals.some(([k, why]) => k === 'chains' && why === 'cool'), 'refused aloud');
  // (and once the 25 s are over, they take him again)
  R.frame(60 * 25); press();
  assert.equal(R.S.loosed.chains, 2); assert.equal(R.fight.tally.casts.chains, 2);
  assert.equal(R.fight.status('chains').why, 'cool');
});

// ---- Blue (lodestar.js), in the sandbox's set: held, it leaves the staff and is led; let go, it bursts ----
ok('Blue: held, begun and led; let go, released; never begun while Gather is busy, nor Gather while Blue is; and put down by a reset (R)', () => {
  const blue = { phase: 'idle', busy: false, heat: 0, tremble: 0, centre: V(0, 2, -10), light: { power: 9, x: 0, y: 2, z: -10, r: 12, c: [0.2, 0.6, 2] }, begun: 0, led: 0, released: 0,
    begin() { this.begun++; this.phase = 'out'; this.busy = true; }, lead() { this.led++; }, hold: () => false, release() { this.released++; this.phase = 'idle'; this.busy = false; }, clear() { this.phase = 'idle'; this.busy = false; }, update() {} };
  const moon = { phase: 'idle', busy: false, centre: V(), light: light(), begun: 0, begin() { this.begun++; this.busy = true; }, hold: () => false, release() { this.busy = false; }, clear() { this.busy = false; }, update() {} };
  const set = { ...makeSet(), lodestar: blue, gather: moon };
  const S = makeSpells(null, set, ['fire', 'lodestar', 'gather'].map(idx));
  const frame = (k = 1) => { for (let i = 0; i < k; i++) S.update(1 / 60, 1 / 60); };
  assert.equal(SPELLS[idx('lodestar')].name, 'Blue');
  S.select(idx('lodestar')); frame(2);
  S.press(); frame(30);
  assert.equal(blue.begun, 1); assert.ok(blue.led >= 29, `led each frame it is held (${blue.led})`);
  S.release(); frame(2);
  assert.equal(blue.released, 1, 'let go, it bursts');
  // (Gather busy: Blue is not begun)
  moon.busy = true; frame(60 * 3.2); S.press(); frame(10); S.release(); frame(2);
  assert.equal(blue.begun, 1, 'not while Gather is busy'); moon.busy = false;
  // (Blue busy (still bursting): Gather is not begun)
  blue.busy = true; S.select(idx('gather')); frame(2); S.press(); frame(10); S.release(); frame(2);
  assert.equal(moon.begun, 0, 'not while Blue is busy'); blue.busy = false;
  // (held, and the meadow put back (R): it is put down)
  S.select(idx('lodestar')); frame(60 * 3.2); S.press(); frame(5);
  assert.equal(blue.begun, 2);
  S.reset(); frame(1);
  assert.equal(blue.phase, 'idle');
});

// ---- Step 4: the Ward against his throws (feel/intercept.js with the Ward spell, ward.js one-way) ----
// (him, stubbed: one Rend or shard at a time, coming straight at their chest from 20 m off at 20 m/s; what the intercept
// does with it is written down: turned back, or dropped)
function wardRig({ oneWay = true, keys = false, verbs = true } = {}) {
  const fx = { rnd: () => 0, spawn() {} }, camera = new THREE.PerspectiveCamera();
  const ward = createWard({ scene: new THREE.Scene(), camera, fx });
  ward.oneWay = oneWay;
  const walker = { feet: V(0, 0, 0), yaw: 0 }, chest = V(0, 1.1, 0), done = [];
  let shot = null;
  const first = { phase: 'fight', entity: { pos: V(0, 0, -20) }, shots: {
    list(out = []) { out.length = 0; if (shot) out.push(shot); return out; },
    turn(s, o) { if (s !== shot) return false; done.push(['turn', s.kind, o.back, o.hurt]); shot = null; return true; },
    drop(s) { if (s !== shot) return false; done.push(['drop', s.kind]); shot = null; return true; },
  } };
  const shield = createShield();
  const x = createIntercept({ kings: { first }, spells: { gusts: [], cleave: null }, walker, fx, ward, shield, keys, verbs });
  const said = [], offs = ['deflect', 'warded'].map((e) => feelBus.on(e, (d) => said.push([e, d.how ?? null])));
  const R = { ward, shield, down: false, x, done, said, chest, t: 0 };
  /** Throws one (`kind`) and plays it to the end; `raise(eta)` is called each frame with how long it has left to arrive. */
  R.throw = (kind, raise) => {
    const SP = 20; shot = { kind, pos: V(0, 1.1, -20), eta: 20 / SP };
    for (let f = 0; f < 120 && shot; f++) {
      raise?.(shot.eta);
      shield.update(1 / 60, R.down); ward.update(1 / 60, 1 / 60); x.update(1 / 60);
      if (!shot) break;
      shot.pos.z += SP / 60; shot.eta = Math.max(0, -shot.pos.z / SP);
      if (shot.pos.z >= 0) { done.push(['hit', kind]); shot = null; }
    }
  };
  R.off = () => offs.forEach((o) => o());
  return R;
}
/** The brush, scribbled over a patch of the view a little under its middle (as a player covers what comes at them). */
let scrubN = 0;
const scrub = (w) => { const i = scrubN++ % 24; w.brushTo(-0.12 + 0.08 * (i % 4), 0.06 + 0.02 * Math.floor(i / 4)); };
/** The shield raised, and held, from the first frame the shot has `at` s or less to go. */
const shieldAt = (R, at) => (eta) => { if (eta <= at) R.down = true; };
ok('Shield: raised 0.1 s before a Rend arrives sends it back (one deflect, how ward); raised 1 s early it only stops it (no deflect)', () => {
  assert.equal(WARD.spellSharp, 0.25);
  for (const verbs of [true, false]) {
    const R = wardRig({ verbs });
    R.throw('rend', shieldAt(R, 0.1));
    assert.deepEqual(R.done, [['turn', 'rend', true, 55]]);
    assert.deepEqual(R.said, [['deflect', 'ward']]);
    assert.equal(R.shield.k, 1, 'and costs it nothing');
    R.off();
    const E = wardRig({ verbs });
    E.throw('rend', shieldAt(E, 1.0));
    assert.deepEqual(E.done, [['drop', 'rend']]);
    assert.deepEqual(E.said, [['warded', null]], 'stopped, and no answer');
    assert.ok(E.shield.k < 1 && E.shield.k > 0.5, 'and costs it some');
    E.off();
  }
});
ok('Shield and Ward: the same for his shards; and a drawn ward, let go just as one arrives, sends it back', () => {
  const R = wardRig();
  R.throw('shard', shieldAt(R, 0.1)); R.down = false; R.shield.update(1 / 60, false); R.shield.clear();
  R.throw('shard', shieldAt(R, 1.0));
  assert.deepEqual(R.done, [['turn', 'shard', true, 55], ['drop', 'shard']]);
  assert.deepEqual(R.said.map((s) => s[0]), ['deflect', 'warded']);
  R.off();
  // (drawn from their eye toward him, a stroke down across the line it comes on, let go 0.15 s before it arrives)
  const D = wardRig(), eye = { eye: V(0, 1.5, 0), quat: new THREE.Quaternion() };
  let phase = 0;
  D.throw('rend', (eta) => { if (phase === 0 && eta <= 0.5) phase = 1; if (phase === 1) { D.ward.hold(true, 1 / 60, eye); scrub(D.ward); if (eta <= 0.15) { D.ward.hold(false, 1 / 60, eye); phase = 2; } } });
  assert.deepEqual(D.done, [['turn', 'rend', true, 55]]);
  D.off();
});
ok('Ward: no ward up, nothing is done with it; and in a boss fight there is no G (keys off)', () => {
  const R = wardRig();
  R.throw('rend', null);
  assert.deepEqual(R.done, [['hit', 'rend']]); assert.equal(R.said.length, 0);
  assert.equal(R.x.raise(), true, 'the G ward can still be raised by the checks (Training keeps its key)');
  R.off();
});
ok('Ward is one way: their own Fire goes out through their drawn ward; what comes in is stopped', () => {
  const R = wardRig(), eye = { eye: V(0, 1.5, 0), quat: new THREE.Quaternion() };
  for (let i = 0; i < 24; i++) { R.ward.hold(true, 1 / 60, eye); scrub(R.ward); }
  R.ward.hold(false, 1 / 60, eye);
  const a = V(0, 1.4, -1), b = V(0, 1.4, -10);
  assert.equal(R.ward.between(a, b), -1, 'a bolt of theirs, out through their drawn ward');
  assert.ok(R.ward.between(b, a) >= 0, 'his, in: stopped');
  R.off();
});

for (const k of NEW) delete LIM[k];
Object.assign(LIM, saved);
console.log(`${n} ok`);
