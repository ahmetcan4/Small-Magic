import RAPIER from '@dimforge/rapier3d-compat';
import { groundHeightAt, WORLD_HALF_SIZE } from '../world/terrain';
import { createColliderDesc, shapeVolume, type ColliderShape } from './colliderShapes';

export interface PhysicsBodyRecord {
  id: string;
  body: RAPIER.RigidBody;
  kind: 'destructible' | 'prop' | 'debris' | 'ice_wall' | 'enemy';
  mass: number;
}

/**
 * Rapier3D physics wrapper managing terrain heightfield, rigid bodies,
 * impulses, gravity wells (Black Hole), tornado vortexes, and clean teardown.
 */
export class PhysicsWorld {
  public rapier!: typeof RAPIER;
  public world!: RAPIER.World;
  public bodies = new Map<string, PhysicsBodyRecord>();
  private initialized = false;
  /** Soft cap on non-fixed bodies; spawners of optional bodies (debris, spell walls) should honour it. */
  public maxDynamicBodies = 160;

  public async init(): Promise<void> {
    if (this.initialized) return;
    await RAPIER.init();
    this.rapier = RAPIER;
    this.world = new RAPIER.World({ x: 0.0, y: -22.0, z: 0.0 });
    this.buildTerrainCollider();
    this.initialized = true;
  }

  private buildTerrainCollider(): void {
    const nrows = 64;
    const ncols = 64;
    const heights = new Float32Array((nrows + 1) * (ncols + 1));
    const size = WORLD_HALF_SIZE * 2;
    for (let r = 0; r <= nrows; r++) {
      for (let c = 0; c <= ncols; c++) {
        // Rapier Heightfield indexes column-major (col * (nrows+1) + row)
        const x = (c / ncols - 0.5) * size;
        const z = (r / nrows - 0.5) * size;
        heights[c * (nrows + 1) + r] = groundHeightAt(x, z);
      }
    }
    const groundBody = this.world.createRigidBody(this.rapier.RigidBodyDesc.fixed());
    const hfDesc = this.rapier.ColliderDesc.heightfield(
      nrows,
      ncols,
      heights,
      new this.rapier.Vector3(size, 1.0, size),
    );
    this.world.createCollider(hfDesc, groundBody);
  }

  public addDynamicBox(
    id: string,
    x: number,
    y: number,
    z: number,
    hx: number,
    hy: number,
    hz: number,
    mass = 12,
    kind: PhysicsBodyRecord['kind'] = 'prop',
    fixed = false,
    materialOpts?: { density?: number; friction?: number; restitution?: number },
  ): RAPIER.RigidBody {
    return this.addBody(id, { type: 'cuboid', hx, hy, hz }, x, y, z, mass, kind, fixed, materialOpts);
  }

  /** Creates a rigid body with any supported collider shape (cuboid, sphere, cylinder, capsule, convex hull). */
  public addBody(
    id: string,
    shape: ColliderShape,
    x: number,
    y: number,
    z: number,
    mass = 12,
    kind: PhysicsBodyRecord['kind'] = 'prop',
    fixed = false,
    materialOpts?: { density?: number; friction?: number; restitution?: number },
  ): RAPIER.RigidBody {
    const desc = fixed
      ? this.rapier.RigidBodyDesc.fixed().setTranslation(x, y, z)
      : this.rapier.RigidBodyDesc.dynamic()
          .setTranslation(x, y, z)
          .setLinearDamping(0.35)
          .setAngularDamping(0.45)
          .setCcdEnabled(true);
    const body = this.world.createRigidBody(desc);
    const volumeDensity = Math.max(0.4, mass / Math.max(0.1, shapeVolume(shape)));
    const collider = createColliderDesc(this.rapier, shape)
      .setDensity(materialOpts?.density ?? volumeDensity)
      .setRestitution(materialOpts?.restitution ?? 0.25)
      .setFriction(materialOpts?.friction ?? 0.75);
    this.world.createCollider(collider, body);
    this.bodies.set(id, { id, body, kind, mass });
    return body;
  }

  public dynamicBodyCount(): number {
    let n = 0;
    for (const rec of this.bodies.values()) if (!rec.body.isFixed()) n++;
    return n;
  }

  public canSpawnDynamicBody(): boolean {
    return this.dynamicBodyCount() < this.maxDynamicBodies;
  }

  public findNearestDynamicBody(
    pos: { x: number; y: number; z: number },
    maxDist = 4.2,
  ): PhysicsBodyRecord | null {
    let best: PhysicsBodyRecord | null = null;
    let bestD2 = maxDist * maxDist;
    for (const rec of this.bodies.values()) {
      if (rec.body.isFixed() || rec.kind === 'debris') continue;
      const t = rec.body.translation();
      if (t.y < -40) continue;
      const dx = t.x - pos.x;
      const dy = t.y - pos.y;
      const dz = t.z - pos.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = rec;
      }
    }
    return best;
  }

  public applyImpulseToBody(id: string, ix: number, iy: number, iz: number): void {
    const rec = this.bodies.get(id);
    if (!rec || rec.body.isFixed()) return;
    rec.body.wakeUp();
    rec.body.applyImpulse({ x: ix, y: iy, z: iz }, true);
  }

  /**
   * Spring-damper hold: steers the body toward `target` by setting a velocity proportional to the
   * displacement (clamped to `maxSpeed`). The body keeps colliding with the world, can be blocked by walls,
   * and keeps momentum when released, so throws inherit the carry velocity.
   */
  public driveBodyToward(
    id: string,
    target: { x: number; y: number; z: number },
    dt: number,
    opts: { stiffness?: number; maxSpeed?: number; responsiveness?: number } = {},
  ): number {
    const rec = this.bodies.get(id);
    if (!rec || rec.body.isFixed()) return 0;
    const { stiffness = 14, maxSpeed = 24, responsiveness = 16 } = opts;
    const t = rec.body.translation();
    let vx = (target.x - t.x) * stiffness;
    let vy = (target.y - t.y) * stiffness;
    let vz = (target.z - t.z) * stiffness;
    const speed = Math.hypot(vx, vy, vz);
    if (speed > maxSpeed) {
      const k = maxSpeed / speed;
      vx *= k; vy *= k; vz *= k;
    }
    const cur = rec.body.linvel();
    const a = 1 - Math.exp(-responsiveness * Math.max(0, dt));
    rec.body.wakeUp();
    rec.body.setLinvel(
      { x: cur.x + (vx - cur.x) * a, y: cur.y + (vy - cur.y) * a, z: cur.z + (vz - cur.z) * a },
      true,
    );
    // Damp spin while held so the object settles, but leave some rotation for feel.
    const w = rec.body.angvel();
    rec.body.setAngvel({ x: w.x * 0.9, y: w.y * 0.9, z: w.z * 0.9 }, true);
    return Math.hypot(target.x - t.x, target.y - t.y, target.z - t.z);
  }

  /** Spins a body around the world Y axis using angular velocity (player-controlled rotation of held props). */
  public spinBodyYaw(id: string, radiansPerSecond: number): void {
    const rec = this.bodies.get(id);
    if (!rec || rec.body.isFixed()) return;
    const w = rec.body.angvel();
    rec.body.wakeUp();
    rec.body.setAngvel({ x: w.x, y: radiansPerSecond, z: w.z }, true);
  }

  public getBodySpeed(id: string): number {
    const rec = this.bodies.get(id);
    if (!rec) return 0;
    const v = rec.body.linvel();
    return Math.hypot(v.x, v.y, v.z);
  }

  public setBodyFriction(id: string, friction: number): void {
    const rec = this.bodies.get(id);
    if (!rec) return;
    const count = rec.body.numColliders();
    for (let i = 0; i < count; i++) {
      rec.body.collider(i).setFriction(friction);
    }
  }

  public removeBody(id: string): void {
    const rec = this.bodies.get(id);
    if (!rec) return;
    if (this.world.bodies.contains(rec.body.handle)) {
      this.world.removeRigidBody(rec.body);
    }
    this.bodies.delete(id);
  }

  /**
   * Applies radial push (force > 0 for explosions/wind) or attraction (force < 0 for Black Hole).
   */
  public applyRadialForce(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    force: number,
    liftBias = 0.45,
  ): void {
    const r2 = radius * radius;
    for (const rec of this.bodies.values()) {
      if (rec.body.isFixed()) continue;
      const t = rec.body.translation();
      const dx = t.x - cx;
      const dy = t.y - cy;
      const dz = t.z - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > r2 || d2 < 0.0001) continue;
      const dist = Math.sqrt(d2);
      const falloff = 1 - dist / radius;
      const mag = force * falloff * rec.mass * 0.14;
      const nx = dx / dist;
      const ny = dy / dist;
      const nz = dz / dist;
      const upward = force > 0 ? liftBias * mag : (cy + 1.5 - t.y) * Math.abs(mag) * 0.25;
      rec.body.wakeUp();
      rec.body.applyImpulse(
        {
          x: nx * mag,
          y: ny * mag + upward,
          z: nz * mag,
        },
        true,
      );
    }
  }

  /**
   * Applies tornado vortex swirling + upward lift to all dynamic bodies within radius.
   */
  public applyVortexForce(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    swirlStrength: number,
    liftStrength: number,
    dt: number,
  ): void {
    const r2 = radius * radius;
    for (const rec of this.bodies.values()) {
      if (rec.body.isFixed()) continue;
      const t = rec.body.translation();
      const dx = t.x - cx;
      const dz = t.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      const dist = Math.max(0.5, Math.sqrt(d2));
      const falloff = 1 - dist / radius;
      // Tangential swirl + slight inward pull + vertical lift
      const tx = -dz / dist;
      const tz = dx / dist;
      const ix = -dx / dist;
      const iz = -dz / dist;
      const heightCap = t.y < cy + 8.5 ? 1 : -0.35;
      rec.body.wakeUp();
      rec.body.applyImpulse(
        {
          x: (tx * swirlStrength + ix * swirlStrength * 0.45) * falloff * rec.mass * dt,
          y: liftStrength * heightCap * falloff * rec.mass * dt,
          z: (tz * swirlStrength + iz * swirlStrength * 0.45) * falloff * rec.mass * dt,
        },
        true,
      );
    }
  }

  /**
   * Suspends and gently levitates dynamic physics bodies inside an Eclipse Dominion zone.
   */
  public applyAntiGravityZone(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    dt: number,
    maxObjects = 16,
  ): void {
    const r2 = radius * radius;
    let affected = 0;
    for (const rec of this.bodies.values()) {
      if (affected >= maxObjects) break;
      if (rec.body.isFixed()) continue;
      const t = rec.body.translation();
      const dx = t.x - cx;
      const dz = t.z - cz;
      if (dx * dx + dz * dz > r2) continue;
      affected++;
      rec.body.wakeUp();
      const targetHeight = cy + 2.4 + Math.sin(t.x + t.z) * 0.7;
      const heightDiff = targetHeight - t.y;
      rec.body.applyImpulse(
        {
          x: 0,
          y: (22.0 + heightDiff * 6.5) * rec.mass * dt,
          z: 0,
        },
        true,
      );
    }
  }

  public step(dt: number): void {
    if (!this.initialized) return;
    this.world.timestep = Math.min(Math.max(dt, 1 / 120), 1 / 25);
    this.world.step();
  }

  public dispose(): void {
    if (this.initialized) {
      this.bodies.clear();
      this.world.free();
      this.initialized = false;
    }
  }
}
