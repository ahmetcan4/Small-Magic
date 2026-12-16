// Two duels joined to each other with no page: the game's own duel.js, wall.js and player.js, one instance a player, each
// telling the other what it would over Patch's rooms, so late (`lag`, seconds one way). What is only seen or heard is stood
// in for, and the ground is flat. Used by tools/duel-rules-test.mjs (what each rule does) and tools/duel-balance.mjs (who wins).
//   const pair = createPair({ lag: 0.04, seed: 1 }); pair.begin(kitA, kitB); pair.step(drive) ...
import { registerHooks } from 'node:module';

const FLAT = `const none = () => {}; const api = new Proxy({}, { get: (_, k) => (k === 'lasts' ? 0.3 : k === 'glare' ? () => 0 : none), set: () => true });`;
const STUBS = { 'duel-hud.js': `${FLAT} export const createDuelHud = () => api;`, 'duel-vfx.js': `${FLAT} export const createDuelVfx = () => api;`, 'stroke.js': `${FLAT} export const createStrokes = () => api;` };
registerHooks({
  load(url, context, next) {
    const name = url.split('/').pop();
    return STUBS[name] && url.includes('/src/') ? { format: 'module', source: STUBS[name], shortCircuit: true } : next(url, context);
  },
});

// (every chance taken is taken from here, so that a run can be had again)
let s = 1;
export const seed = (n) => { s = n >>> 0 || 1; };
export const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
Math.random = rand;
globalThis.document ??= { hidden: false };

const THREE = await import('three');
const { createDuel, RULES, SETS } = await import('../src/duel.js');
const { Walker } = await import('../src/player.js');
export { RULES, SETS, THREE };
export const DT = 1 / 60;

function createWorld() {
  return {
    start: { x: 0, z: 0, yaw: 0 }, home: [0, 0], edge: 500, water: -50, colliders: [], atlas: null,
    ground: () => 0, mark() {}, paint: { rock: () => ({ crack: { value: 0 } }) },
    aim(from, dir, far) {
      const t = dir.y < -1e-5 ? -from.y / dir.y : Infinity;
      return t <= far ? { dist: t, none: false, point: from.clone().addScaledVector(dir, t) } : { dist: far, none: true, point: from.clone().addScaledVector(dir, far) };
    },
  };
}
const figure = () => {
  const at = new THREE.Vector3();
  return { body: { visible: true }, drive(p) { at.set(p.x + Math.sin(p.yaw) * 0.5 - Math.cos(p.yaw) * 0.35, p.y + 1.55, p.z + Math.cos(p.yaw) * 0.5 + Math.sin(p.yaw) * 0.35); }, update() {}, held: { cast() {}, heart(out) { out.copy(at); } } };
};

function createPage() {
  const world = createWorld(), camera = new THREE.PerspectiveCamera(), walker = new Walker(world);
  const many = (n, T) => ({ value: Array.from({ length: n }, () => new T()) });
  const air = { uniforms: { uNow: { value: 0 }, uRing: many(6, THREE.Vector4), uRingCol: many(6, THREE.Vector3), uRingSides: { value: [0, 0, 0, 0, 0, 0] }, uLamp: many(4, THREE.Vector4), uLampCol: many(4, THREE.Vector3), uLampOn: { value: 0 } } };
  const duel = createDuel({ world, air, fx: { spawn() {} }, scene: new THREE.Scene(), camera, walker, staff: null, me: figure(), other: figure(), sound: null, dom: null, view: () => true });
  return { world, camera, walker, duel, queue: [], inp: null };
}
export const still = () => ({ move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, jump: false, jumpHeld: false, sprint: false, duel: null });

export function createPair({ lag = 0.04, jitter = 0 } = {}) {
  const A = createPage(), B = createPage(), pages = [A, B];
  let t = 1000;
  const pair = {
    pages, get t() { return t; }, lag, jitter, said: [], taken: [[], []],
    /** A round between these two kits, from its start. */
    begin(kitA, kitB, { wait = 0.2 } = {}) {
      for (const p of pages) p.queue.length = 0;
      pair.said.length = 0; pair.taken = [[], []];
      A.duel.setKit(kitA); B.duel.setKit(kitB);
      for (const p of pages) p.duel.again('duel', (t + wait) * 1000);
      A.duel.foe.kit = B.duel.kit; B.duel.foe.kit = A.duel.kit;
    },
    /** One frame of both, each played by `drive(page, i)`, which gives what its player's hands do. */
    step(drive) {
      t += DT;
      for (const [i, p] of pages.entries()) {
        p.queue.sort((a, b) => a.at - b.at);
        while (p.queue.length && p.queue[0].at <= t) p.duel.told(JSON.parse(p.queue.shift().m));
        const inp = drive?.(p, i) ?? still();
        p.duel.shape(inp); p.walker.update(DT, inp); p.walker.look(p.camera); p.camera.updateMatrixWorld();
        p.duel.update(DT);
      }
    },
  };
  let order = 0;
  for (const [i, p] of pages.entries()) {
    const other = pages[1 - i];
    p.duel.online({
      side: i, now: () => t * 1000, rate: () => 30, fightAt: (t + 3) * 1000, rival: 'r', set: 'duel',
      send(m, certain = true) {
        if (m.k === 'h') pair.taken[i].push({ t, a: m.a, kind: m.kind, mine: m.mine });
        if (m.k !== 's') pair.said.push({ t, from: i, m });
        // (what is certain comes in its order; a hair later each, so that the sort keeps it)
        other.queue.push({ at: t + pair.lag + (certain ? 0 : pair.jitter * rand()) + (order++ % 1000) * 1e-9, m: JSON.stringify(m) });
      },
    });
  }
  return pair;
}
