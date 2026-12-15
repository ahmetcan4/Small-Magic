import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { ElementType, RegionId } from '../core/types';
import type { PhysicsWorld } from '../physics/physicsWorld';
import { groundHeightAt } from '../world/terrain';

export type DestructibleKind =
  | 'pillar'
  | 'ruin_wall'
  | 'boulder'
  | 'crystal'
  | 'explosive_barrel'
  | 'crate'
  | 'ice_barrier';

export interface DestructibleEntity {
  id: string;
  kind: DestructibleKind;
  region: RegionId;
  mesh: THREE.Group;
  body: RAPIER.RigidBody;
  hp: number;
  maxHp: number;
  radius: number;
  broken: boolean;
  ignitedTimer: number;
  respawnTimer: number;
  homePos: THREE.Vector3;
  halfExtents: [number, number, number];
}

interface PooledDebris {
  active: boolean;
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  ttl: number;
}

const MAX_DEBRIS = 60;

export class DestructionSystem {
  public entities: DestructibleEntity[] = [];
  private debrisPool: PooledDebris[] = [];
  private group = new THREE.Group();
  private onExplosionCallback?: (pos: THREE.Vector3, radius: number, damage: number, element: ElementType) => void;
  private onBrokenCallback?: (kind: DestructibleKind, pos: THREE.Vector3) => void;

  constructor(
    scene: THREE.Scene,
    private physics: PhysicsWorld,
    toonGradient: THREE.DataTexture,
    onExplosion?: (pos: THREE.Vector3, radius: number, damage: number, element: ElementType) => void,
    onBroken?: (kind: DestructibleKind, pos: THREE.Vector3) => void,
  ) {
    this.onExplosionCallback = onExplosion;
    this.onBrokenCallback = onBroken;
    scene.add(this.group);

    // Pre-allocate object-pooled debris meshes (Zero GC allocations in game loop)
    const debrisGeo = new THREE.DodecahedronGeometry(0.32, 0);
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const mat = new THREE.MeshToonMaterial({ color: '#94a3b8', gradientMap: toonGradient });
      const mesh = new THREE.Mesh(debrisGeo, mat);
      mesh.visible = false;
      mesh.castShadow = true;
      this.group.add(mesh);
      this.debrisPool.push({
        active: false,
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        ttl: 0,
      });
    }

    this.populateWorldDestructibles(toonGradient);
  }

  private populateWorldDestructibles(toonGradient: THREE.DataTexture): void {
    const stoneMat = new THREE.MeshToonMaterial({ color: '#788496', gradientMap: toonGradient });
    const trimMat = new THREE.MeshToonMaterial({ color: '#cbd5e1', gradientMap: toonGradient });
    const barrelMat = new THREE.MeshToonMaterial({ color: '#dc2626', gradientMap: toonGradient });
    const bandMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.3 });
    const crateMat = new THREE.MeshToonMaterial({ color: '#b45309', gradientMap: toonGradient });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });

    const spawn = (
      id: string,
      kind: DestructibleKind,
      region: RegionId,
      x: number,
      z: number,
    ) => {
      const y = groundHeightAt(x, z);
      const g = new THREE.Group();
      let hx = 0.7;
      let hy = 1.2;
      let hz = 0.7;
      let hp = 90;
      let mass = 16;
      let fixed = false;

      if (kind === 'pillar') {
        hx = 0.75; hy = 2.0; hz = 0.75; hp = 140; fixed = true;
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), trimMat);
        base.position.y = -1.75;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 3.1, 8), stoneMat);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 1.55), trimMat);
        cap.position.y = 1.75;
        g.add(base, shaft, cap);
      } else if (kind === 'ruin_wall') {
        hx = 1.8; hy = 1.3; hz = 0.45; hp = 160; fixed = true;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 0.85), stoneMat);
        const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 1.0), trimMat);
        top.position.y = 1.25;
        g.add(wall, top);
      } else if (kind === 'boulder') {
        hx = 0.9; hy = 0.85; hz = 0.9; hp = 110; mass = 28;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), stoneMat);
        rock.scale.set(1.05, 0.85, 0.95);
        g.add(rock);
      } else if (kind === 'explosive_barrel') {
        hx = 0.52; hy = 0.7; hz = 0.52; hp = 35; mass = 10;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 1.35, 12), barrelMat);
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 14), bandMat);
        ring1.rotation.x = Math.PI / 2;
        ring1.position.y = 0.38;
        const ring2 = ring1.clone();
        ring2.position.y = -0.38;
        g.add(cyl, ring1, ring2);
      } else if (kind === 'crate') {
        hx = 0.65; hy = 0.65; hz = 0.65; hp = 45; mass = 8;
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.28, 1.28), crateMat);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 1.34), bandMat);
        g.add(box, frame);
      } else {
        hx = 0.6; hy = 1.3; hz = 0.6; hp = 85; fixed = true;
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), crystalMat);
        spire.scale.set(0.65, 1.5, 0.65);
        g.add(spire);
      }

      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });

      const bodyY = y + hy + 0.05;
      g.position.set(x, bodyY, z);
      this.group.add(g);

      const body = this.physics.addDynamicBox(
        id,
        x,
        bodyY,
        z,
        hx,
        hy,
        hz,
        mass,
        'destructible',
        fixed,
      );

      this.entities.push({
        id,
        kind,
        region,
        mesh: g,
        body,
        hp,
        maxHp: hp,
        radius: Math.max(hx, hz) + 0.35,
        broken: false,
        ignitedTimer: 0,
        respawnTimer: 0,
        homePos: new THREE.Vector3(x, bodyY, z),
        halfExtents: [hx, hy, hz],
      });
    };

    // Aetheria Sandbox Courtyard Props & Training Pillars
    spawn('des_ae_1', 'crate', 'aetheria', -8, 10);
    spawn('des_ae_2', 'crate', 'aetheria', -10, 12);
    spawn('des_ae_3', 'explosive_barrel', 'aetheria', -14, -4);
    spawn('des_ae_4', 'explosive_barrel', 'aetheria', 15, -6);
    spawn('des_ae_5', 'pillar', 'aetheria', -16, 4);
    spawn('des_ae_6', 'pillar', 'aetheria', 16, 4);
    spawn('des_ae_7', 'ruin_wall', 'aetheria', -18, -16);
    spawn('des_ae_8', 'boulder', 'aetheria', 19, -15);

    // Eldoria Ruins & Boulders
    spawn('des_el_1', 'ruin_wall', 'eldoria', -78, -22);
    spawn('des_el_2', 'pillar', 'eldoria', -84, -30);
    spawn('des_el_3', 'boulder', 'eldoria', -68, -14);
    spawn('des_el_4', 'explosive_barrel', 'eldoria', -88, -12);
    spawn('des_el_5', 'crate', 'eldoria', -80, -8);

    // Frostveil Ice Crystals & Barriers
    spawn('des_fr_1', 'crystal', 'frostveil', -10, -86);
    spawn('des_fr_2', 'crystal', 'frostveil', 12, -88);
    spawn('des_fr_3', 'ruin_wall', 'frostveil', -4, -96);
    spawn('des_fr_4', 'boulder', 'frostveil', 14, -104);

    // Ignareth Explosive Brimstone Barrels & Basalt Pillars
    spawn('des_ig_1', 'explosive_barrel', 'ignareth', 78, -6);
    spawn('des_ig_2', 'explosive_barrel', 'ignareth', 81, -18);
    spawn('des_ig_3', 'explosive_barrel', 'ignareth', 92, -26);
    spawn('des_ig_4', 'pillar', 'ignareth', 86, -4);
    spawn('des_ig_5', 'boulder', 'ignareth', 94, -8);

    // Voidlands Corrupted Crystals & Monoliths
    spawn('des_vo_1', 'crystal', 'voidlands', 72, -92);
    spawn('des_vo_2', 'crystal', 'voidlands', 98, -94);
    spawn('des_vo_3', 'pillar', 'voidlands', 82, -102);
    spawn('des_vo_4', 'explosive_barrel', 'voidlands', 86, -96);
  }

  public damageInRadius(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    element: ElementType,
  ): number {
    let brokenNow = 0;
    for (const ent of this.entities) {
      if (ent.broken) continue;
      const dist = ent.mesh.position.distanceTo(center);
      if (dist <= radius + ent.radius) {
        // Fire instantly ignites explosive barrels
        if (ent.kind === 'explosive_barrel' && element === 'fire') {
          ent.hp = 0;
        } else {
          ent.hp -= damage;
        }
        if (ent.hp <= 0) {
          this.shatter(ent, center);
          brokenNow++;
        }
      }
    }
    return brokenNow;
  }

  private shatter(ent: DestructibleEntity, impactOrigin: THREE.Vector3): void {
    ent.broken = true;
    ent.respawnTimer = 28; // Respawns later so sandbox stays endlessly fun
    ent.mesh.visible = false;
    ent.body.setTranslation({ x: 0, y: -120, z: 0 }, false);

    const pos = ent.mesh.position.clone();
    const color =
      ent.kind === 'explosive_barrel'
        ? '#f97316'
        : ent.kind === 'crystal'
          ? '#38bdf8'
          : ent.kind === 'crate'
            ? '#b45309'
            : '#94a3b8';
    this.spawnDebrisBurst(pos, color, 8);
    this.onBrokenCallback?.(ent.kind, pos);

    if (ent.kind === 'explosive_barrel') {
      this.physics.applyRadialForce(pos.x, pos.y, pos.z, 9.5, 42, 0.7);
      this.onExplosionCallback?.(pos, 8.5, 95, 'fire');
    } else {
      // Push debris away from impact
      const dir = pos.clone().sub(impactOrigin).normalize();
      for (const d of this.debrisPool) {
        if (d.active && d.mesh.position.distanceTo(pos) < 1.5) {
          d.vel.addScaledVector(dir, 5);
        }
      }
    }
  }

  public spawnDebrisBurst(origin: THREE.Vector3, colorHex: string, count = 7): void {
    let spawned = 0;
    for (const d of this.debrisPool) {
      if (d.active) continue;
      d.active = true;
      d.ttl = 2.6 + Math.random() * 1.1;
      d.mesh.visible = true;
      d.mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.9,
        origin.y + Math.random() * 0.8,
        origin.z + (Math.random() - 0.5) * 0.9,
      );
      d.mesh.scale.setScalar(0.6 + Math.random() * 0.8);
      (d.mesh.material as THREE.MeshToonMaterial).color.set(colorHex);
      d.vel.set(
        (Math.random() - 0.5) * 11,
        4 + Math.random() * 8,
        (Math.random() - 0.5) * 11,
      );
      d.rotVel.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
      spawned++;
      if (spawned >= count) break;
    }
  }

  public update(dt: number, playerPos: THREE.Vector3): void {
    // Sync active Rapier dynamic bodies to Three.js meshes
    for (const ent of this.entities) {
      if (ent.broken) {
        ent.respawnTimer -= dt;
        if (ent.respawnTimer <= 0) {
          ent.broken = false;
          ent.hp = ent.maxHp;
          ent.mesh.visible = true;
          ent.body.setTranslation(
            { x: ent.homePos.x, y: ent.homePos.y, z: ent.homePos.z },
            true,
          );
          ent.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          ent.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
        continue;
      }

      // Distance-based visual optimization
      const distSq = ent.mesh.position.distanceToSquared(playerPos);
      if (distSq > 130 * 130) {
        ent.mesh.visible = false;
        continue;
      }
      ent.mesh.visible = true;

      if (!ent.body.isFixed()) {
        const t = ent.body.translation();
        const r = ent.body.rotation();
        ent.mesh.position.set(t.x, t.y, t.z);
        ent.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      }
    }

    // Update pooled debris particles
    for (const d of this.debrisPool) {
      if (!d.active) continue;
      d.ttl -= dt;
      if (d.ttl <= 0) {
        d.active = false;
        d.mesh.visible = false;
        continue;
      }
      d.vel.y -= 20 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.rotVel.x * dt;
      d.mesh.rotation.y += d.rotVel.y * dt;

      const gy = groundHeightAt(d.mesh.position.x, d.mesh.position.z) + 0.18;
      if (d.mesh.position.y < gy) {
        d.mesh.position.y = gy;
        d.vel.y = Math.abs(d.vel.y) * 0.35;
        d.vel.x *= 0.72;
        d.vel.z *= 0.72;
      }
    }
  }
}
