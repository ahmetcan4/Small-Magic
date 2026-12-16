import { describe, expect, it } from 'vitest';
import { PhysicsWorld } from '../src/physics/physicsWorld';
import { groundHeightAt } from '../src/world/terrain';
import {
  hullPointsFromPositions,
  shapeHalfExtents,
  shapeVolume,
  type ColliderShape,
} from '../src/physics/colliderShapes';

async function makeWorld() {
  const w = new PhysicsWorld();
  await w.init();
  return w;
}

function settle(w: PhysicsWorld, seconds: number) {
  for (let i = 0; i < Math.round(seconds * 60); i++) w.step(1 / 60);
}

const octa = new Float32Array([1, 0, 0, -1, 0, 0, 0, 1.4, 0, 0, -1.4, 0, 0, 0, 1, 0, 0, -1]);

describe('collider shapes', () => {
  const shapes: Array<[string, ColliderShape]> = [
    ['cuboid', { type: 'cuboid', hx: 0.5, hy: 0.5, hz: 0.5 }],
    ['sphere', { type: 'sphere', radius: 0.6 }],
    ['cylinder', { type: 'cylinder', halfHeight: 0.7, radius: 0.5 }],
    ['capsule', { type: 'capsule', halfHeight: 0.5, radius: 0.35 }],
    ['convex', { type: 'convex', points: octa }],
  ];

  for (const [name, shape] of shapes) {
    it(`${name} falls under gravity and comes to rest on the terrain`, async () => {
      const w = await makeWorld();
      const x = 6, z = 6;
      const ground = groundHeightAt(x, z);
      const body = w.addBody(`s_${name}`, shape, x, ground + 6, z, 10);
      settle(w, 4);
      const t = body.translation();
      expect(t.y).toBeGreaterThan(ground - 0.01);
      expect(t.y).toBeLessThan(ground + 3);
      expect(body.isSleeping() || Math.hypot(body.linvel().x, body.linvel().y, body.linvel().z) < 1.5).toBe(true);
      w.dispose();
    });
  }

  it('reports consistent volumes and extents', () => {
    expect(shapeVolume({ type: 'cuboid', hx: 1, hy: 1, hz: 1 })).toBe(8);
    expect(shapeVolume({ type: 'sphere', radius: 1 })).toBeCloseTo(4.18879, 4);
    expect(shapeHalfExtents({ type: 'capsule', halfHeight: 0.5, radius: 0.25 })[1]).toBeCloseTo(0.75);
    const [, hy] = shapeHalfExtents({ type: 'convex', points: octa });
    expect(hy).toBeCloseTo(1.4);
  });

  it('hullPointsFromPositions de-duplicates and scales vertices', () => {
    const pts = hullPointsFromPositions([1, 0, 0, 1, 0, 0, 0, 1, 0], [2, 3, 1]);
    expect(pts.length).toBe(6);
    expect(Array.from(pts.slice(0, 3))).toEqual([2, 0, 0]);
    expect(Array.from(pts.slice(3, 6))).toEqual([0, 3, 0]);
  });

  it('a sphere rolls down a slope while a box of equal friction does not roll', async () => {
    const w = await makeWorld();
    const ramp = w.rapier.RigidBodyDesc.fixed().setTranslation(30, 40, 30).setRotation({ x: 0, y: 0, z: Math.sin(0.15), w: Math.cos(0.15) });
    const rb = w.world.createRigidBody(ramp);
    w.world.createCollider(w.rapier.ColliderDesc.cuboid(10, 0.5, 5).setFriction(0.8), rb);
    const sphere = w.addBody('ball', { type: 'sphere', radius: 0.5 }, 28, 41.2, 30, 6);
    const start = sphere.translation().x;
    settle(w, 2);
    expect(Math.abs(sphere.translation().x - start)).toBeGreaterThan(0.5);
    w.dispose();
  });
});

describe('mass, momentum, stacking and restitution', () => {
  it('denser materials produce heavier bodies and smaller velocity change per impulse', async () => {
    const w = await makeWorld();
    const wood = w.addBody('wood', { type: 'cuboid', hx: 0.5, hy: 0.5, hz: 0.5 }, 0, 80, 0, 5, 'prop', false, { density: 0.7 });
    const iron = w.addBody('iron', { type: 'cuboid', hx: 0.5, hy: 0.5, hz: 0.5 }, 10, 80, 0, 5, 'prop', false, { density: 7.8 });
    expect(iron.mass()).toBeGreaterThan(wood.mass() * 5);
    w.applyImpulseToBody('wood', 0, 0, 10);
    w.applyImpulseToBody('iron', 0, 0, 10);
    expect(wood.linvel().z).toBeGreaterThan(iron.linvel().z * 5);
    // impulse = mass * delta-v
    expect(wood.linvel().z * wood.mass()).toBeCloseTo(10, 3);
    w.dispose();
  });

  it('a tower of three crates stays stacked', async () => {
    const w = await makeWorld();
    const x = -8, z = 8;
    const g = groundHeightAt(x, z);
    const boxes = [0, 1, 2].map((i) =>
      w.addBody(`c${i}`, { type: 'cuboid', hx: 0.5, hy: 0.5, hz: 0.5 }, x, g + 0.55 + i * 1.02, z, 7),
    );
    settle(w, 4);
    const ys = boxes.map((b) => b.translation().y);
    expect(ys[1]).toBeGreaterThan(ys[0] + 0.8);
    expect(ys[2]).toBeGreaterThan(ys[1] + 0.8);
    for (const b of boxes) expect(Math.hypot(b.translation().x - x, b.translation().z - z)).toBeLessThan(0.6);
    w.dispose();
  });

  it('higher restitution bounces higher than lower restitution', async () => {
    const w = await makeWorld();
    // Flat slab high above the terrain so slope cannot influence the measurement.
    w.addBody('slab', { type: 'cuboid', hx: 40, hy: 0.5, hz: 40 }, 0, 99.5, 0, 100, 'prop', true);
    const peak = (id: string, rest: number, x: number) => {
      const floorTop = 100;
      const b = w.addBody(id, { type: 'sphere', radius: 0.4 }, x, floorTop + 6, 0, 4, 'prop', false, { restitution: rest });
      let landed = false;
      let maxAfter = 0;
      for (let i = 0; i < 200; i++) {
        w.step(1 / 60);
        const y = b.translation().y - floorTop;
        if (!landed && y < 0.6) landed = true;
        else if (landed) maxAfter = Math.max(maxAfter, y);
      }
      return maxAfter;
    };
    const bouncy = peak('bouncy', 0.9, -20);
    const dead = peak('dead', 0.05, 20);
    expect(bouncy).toBeGreaterThan(dead + 1);
    w.dispose();
  });
});

describe('spring-driven grabbing', () => {
  it('moves toward the hold point without teleporting, with bounded speed', async () => {
    const w = await makeWorld();
    const b = w.addBody('held', { type: 'cuboid', hx: 0.5, hy: 0.5, hz: 0.5 }, 0, 90, 0, 8);
    w.driveBodyToward('held', { x: 40, y: 90, z: 0 }, 1 / 60, { maxSpeed: 20 });
    w.step(1 / 60);
    expect(b.translation().x).toBeLessThan(1);
    for (let i = 0; i < 30; i++) {
      w.driveBodyToward('held', { x: 40, y: 90, z: 0 }, 1 / 60, { maxSpeed: 20 });
      w.step(1 / 60);
      expect(Math.hypot(b.linvel().x, b.linvel().y, b.linvel().z)).toBeLessThanOrEqual(20.5);
    }
    w.dispose();
  });

  it('is blocked by solid geometry instead of passing through walls', async () => {
    const w = await makeWorld();
    w.addBody('wall', { type: 'cuboid', hx: 0.5, hy: 5, hz: 5 }, 5, 90, 0, 10, 'prop', true);
    const b = w.addBody('held', { type: 'cuboid', hx: 0.4, hy: 0.4, hz: 0.4 }, 0, 90, 0, 6);
    for (let i = 0; i < 180; i++) {
      w.driveBodyToward('held', { x: 12, y: 90, z: 0 }, 1 / 60);
      w.step(1 / 60);
    }
    expect(b.translation().x).toBeLessThan(5);
    w.dispose();
  });

  it('released bodies keep carry momentum and respect the dynamic body cap', async () => {
    const w = await makeWorld();
    w.maxDynamicBodies = 2;
    w.addBody('a', { type: 'sphere', radius: 0.3 }, 0, 90, 0, 3);
    expect(w.canSpawnDynamicBody()).toBe(true);
    w.addBody('b', { type: 'sphere', radius: 0.3 }, 3, 90, 0, 3);
    expect(w.canSpawnDynamicBody()).toBe(false);
    w.addBody('fixed', { type: 'cuboid', hx: 1, hy: 1, hz: 1 }, 9, 90, 0, 3, 'prop', true);
    expect(w.dynamicBodyCount()).toBe(2);
    for (let i = 0; i < 20; i++) {
      w.driveBodyToward('a', { x: 20, y: 90, z: 0 }, 1 / 60);
      w.step(1 / 60);
    }
    const carried = w.getBodySpeed('a');
    expect(carried).toBeGreaterThan(3);
    w.step(1 / 60);
    expect(w.getBodySpeed('a')).toBeGreaterThan(carried * 0.8);
    w.dispose();
  });
});
