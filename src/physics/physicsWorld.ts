import RAPIER from '@dimforge/rapier3d-compat';
import { groundHeightAt, WORLD_HALF_SIZE } from '../world/terrain';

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
    materialOpts?: {
      density?: number;
      friction?: number;
      restitution?: number;
      shape?: 'cuboid' | 'cylinder' | 'ball';
    },
  ): RAPIER.RigidBody {
    const desc = fixed
      ? this.rapier.RigidBodyDesc.fixed().setTranslation(x, y, z)
      : this.rapier.RigidBodyDesc.dynamic()
          .setTranslation(x, y, z)
          .setLinearDamping(0.35)
          .setAngularDamping(0.45);
    const body = this.world.createRigidBody(desc);
    const volumeDensity = Math.max(0.4, mass / Math.max(0.1, 8 * hx * hy * hz));
    const shape = materialOpts?.shape ?? 'cuboid';
    const colliderDesc = shape === 'cylinder'
      ? this.rapier.ColliderDesc.cylinder(hy, Math.max(hx, hz))
      : shape === 'ball'
        ? this.rapier.ColliderDesc.ball(Math.max(hx, hy, hz))
        : this.rapier.ColliderDesc.cuboid(hx, hy, hz);
    const collider = colliderDesc
      .setDensity(materialOpts?.density ?? volumeDensity)
      .setRestitution(materialOpts?.restitution ?? 0.25)
      .setFriction(materialOpts?.friction ?? 0.75);
    this.world.createCollider(collider, body);
    // Record Rapier's resolved mass after collider density and volume have
    // been applied. Force/impulse systems must use the same mass as the solver.
    const resolvedMass = fixed ? mass : Math.max(0.1, body.mass());
    this.bodies.set(id, { id, body, kind, mass: resolvedMass });
    return body;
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
   * Drives a dynamic body toward a target using a damped spring impulse.
   * Unlike teleport-based holding, this preserves collision response and lets
   * the object lag, swing, and settle naturally while being carried.
   */
  public applySpringForceToBody(
    id: string,
    target: { x: number; y: number; z: number },
    dt: number,
    stiffness = 34,
    damping = 11,
    maxAcceleration = 72,
  ): void {
    const rec = this.bodies.get(id);
    if (!rec || rec.body.isFixed() || dt <= 0) return;

    const body = rec.body;
    const position = body.translation();
    const velocity = body.linvel();
    const ax = (target.x - position.x) * stiffness - velocity.x * damping;
    const ay = (target.y - position.y) * stiffness - velocity.y * damping;
    const az = (target.z - position.z) * stiffness - velocity.z * damping;
    const magnitude = Math.sqrt(ax * ax + ay * ay + az * az);
    const scale = magnitude > maxAcceleration ? maxAcceleration / magnitude : 1;
    const mass = Math.max(0.1, rec.mass);

    body.wakeUp();
    body.applyImpulse(
      { x: ax * scale * mass * dt, y: ay * scale * mass * dt, z: az * scale * mass * dt },
      true,
    );
  }

  public setBodyHoldPosition(
    id: string,
    pos: { x: number; y: number; z: number } | null,
  ): void {
    const rec = this.bodies.get(id);
    if (!rec || rec.body.isFixed()) return;
    if (pos) {
      rec.body.wakeUp();
      rec.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rec.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      rec.body.setTranslation(pos, true);
    }
  }

  public setBodyFriction(id: string, friction: number): void {
    const rec = this.bodies.get(id);
    if (!rec) return;
    const count = rec.body.numColliders();
    for (let i = 0; i < count; i++) {
      rec.body.collider(i).setFriction(friction);
    }
  }

  public setBodyMaterialProperties(id: string, friction: number, restitution: number): void {
    const rec = this.bodies.get(id);
    if (!rec) return;
    const count = rec.body.numColliders();
    for (let i = 0; i < count; i++) {
      const collider = rec.body.collider(i);
      collider.setFriction(Math.max(0, friction));
      collider.setRestitution(Math.max(0, Math.min(1, restitution)));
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
