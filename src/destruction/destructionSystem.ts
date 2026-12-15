import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { ElementType, MaterialType, RegionId } from '../core/types';
import type { PhysicsWorld } from '../physics/physicsWorld';
import {
  applyElementToMaterialState,
  MATERIAL_PROPERTIES,
  createMaterialSimState,
  stepMaterialSimulation,
  type MaterialSimState,
} from '../physics/materialSystem';
import { groundHeightAt } from '../world/terrain';

export type DestructibleKind =
  | 'pillar'
  | 'ruin_wall'
  | 'boulder'
  | 'crystal'
  | 'explosive_barrel'
  | 'crate'
  | 'ice_barrier'
  | 'cloth_banner'
  | 'glass_prism'
  | 'metal_block'
  | 'ice_block'
  | 'sand_pile'
  | 'soil_mound'
  | 'water_basin';

export interface DestructibleEntity {
  id: string;
  kind: DestructibleKind;
  label: string;
  material: MaterialType;
  sim: MaterialSimState;
  region: RegionId;
  mesh: THREE.Group;
  flameOverlay: THREE.Mesh;
  body: RAPIER.RigidBody;
  hp: number;
  maxHp: number;
  radius: number;
  broken: boolean;
  ignitedTimer: number;
  respawnTimer: number;
  homePos: THREE.Vector3;
  halfExtents: [number, number, number];
  grabbable: boolean;
}

interface PooledDebris {
  active: boolean;
  mesh: THREE.Mesh;
  body: RAPIER.RigidBody;
  ttl: number;
}

// A bounded rigid-body pool keeps nearby destruction physical without allowing
// repeated explosions to create an unbounded number of Rapier bodies.
const MAX_DEBRIS = 48;

export class DestructionSystem {
  public entities: DestructibleEntity[] = [];
  public heldEntityId: string | null = null;
  public particleCap = MAX_DEBRIS;

  private debrisPool: PooledDebris[] = [];
  private readonly grabRaycaster = new THREE.Raycaster();
  private group = new THREE.Group();
  private onExplosionCallback?: (pos: THREE.Vector3, radius: number, damage: number, element: ElementType) => void;
  private onBrokenCallback?: (kind: DestructibleKind, pos: THREE.Vector3) => void;
  private onReactionCallback?: (label: string, colorHex: string) => void;

  constructor(
    scene: THREE.Scene,
    private physics: PhysicsWorld,
    toonGradient: THREE.DataTexture,
    onExplosion?: (pos: THREE.Vector3, radius: number, damage: number, element: ElementType) => void,
    onBroken?: (kind: DestructibleKind, pos: THREE.Vector3) => void,
    onReaction?: (label: string, colorHex: string) => void,
  ) {
    this.onExplosionCallback = onExplosion;
    this.onBrokenCallback = onBroken;
    this.onReactionCallback = onReaction;
    scene.add(this.group);

    // Pre-allocate pooled debris fragments (zero GC allocation during gameplay)
    const debrisGeo = new THREE.DodecahedronGeometry(0.28, 0);
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const mat = new THREE.MeshToonMaterial({ color: '#94a3b8', gradientMap: toonGradient });
      const mesh = new THREE.Mesh(debrisGeo, mat);
      mesh.visible = false;
      mesh.castShadow = true;
      this.group.add(mesh);
      const debrisId = `destruction_debris_${i}`;
      const body = this.physics.addDynamicBox(
        debrisId,
        0,
        -120,
        0,
        0.18,
        0.18,
        0.18,
        0.45,
        'debris',
        false,
        { density: 0.45, friction: 0.62, restitution: 0.16 },
      );
      body.sleep();
      this.debrisPool.push({
        active: false,
        mesh,
        body,
        ttl: 0,
      });
    }

    this.populateWorldDestructibles(toonGradient);
  }

  public setParticleLimit(limit: number): void {
    this.particleCap = Math.max(20, Math.min(MAX_DEBRIS, Math.round(limit * 0.5)));
  }

  private kindToMaterial(kind: DestructibleKind): MaterialType {
    switch (kind) {
      case 'crate':
      case 'explosive_barrel':
        return 'wood';
      case 'cloth_banner':
        return 'cloth';
      case 'glass_prism':
        return 'glass';
      case 'metal_block':
        return 'metal';
      case 'ice_barrier':
      case 'ice_block':
        return 'ice';
      case 'water_basin':
        return 'water';
      case 'sand_pile':
        return 'sand';
      case 'soil_mound':
        return 'soil';
      case 'crystal':
        return 'crystal';
      default:
        return 'stone';
    }
  }

  private populateWorldDestructibles(toonGradient: THREE.DataTexture): void {
    const stoneMat = new THREE.MeshToonMaterial({ color: '#788496', gradientMap: toonGradient });
    const trimMat = new THREE.MeshToonMaterial({ color: '#cbd5e1', gradientMap: toonGradient });
    const barrelMat = new THREE.MeshToonMaterial({ color: '#dc2626', gradientMap: toonGradient });
    const bandMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.3 });
    const crateMat = new THREE.MeshToonMaterial({ color: '#b45309', gradientMap: toonGradient });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.88, roughness: 0.22 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
    });
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: '#7dd3fc',
      emissive: '#0369a1',
      emissiveIntensity: 0.35,
      roughness: 0.12,
      transparent: true,
      opacity: 0.85,
    });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#0ea5e9',
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      roughness: 0.08,
      transparent: true,
      opacity: 0.78,
    });
    const clothMat = new THREE.MeshToonMaterial({ color: '#be123c', gradientMap: toonGradient });
    const sandMat = new THREE.MeshToonMaterial({ color: '#eab308', gradientMap: toonGradient });
    const soilMat = new THREE.MeshToonMaterial({ color: '#78350f', gradientMap: toonGradient });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#7e22ce',
      emissiveIntensity: 0.8,
      roughness: 0.18,
    });

    const spawn = (
      id: string,
      kind: DestructibleKind,
      region: RegionId,
      x: number,
      z: number,
      yOffset = 0,
    ) => {
      const y = groundHeightAt(x, z) + yOffset;
      const g = new THREE.Group();
      const material = this.kindToMaterial(kind);
      const spec = MATERIAL_PROPERTIES[material];

      let hx = 0.7;
      let hy = 1.2;
      let hz = 0.7;
      let hp = spec.durability;
      let mass = spec.density * 10;
      let fixed = false;
      let grabbable = true;
      let label = spec.label;

      if (kind === 'pillar') {
        hx = 0.75; hy = 2.0; hz = 0.75; hp = 140; fixed = true; grabbable = false; label = 'Stone Pillar';
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.6), trimMat);
        base.position.y = -1.75;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 3.1, 8), stoneMat);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 1.55), trimMat);
        cap.position.y = 1.75;
        g.add(base, shaft, cap);
      } else if (kind === 'ruin_wall') {
        hx = 1.8; hy = 1.3; hz = 0.45; hp = 160; fixed = true; grabbable = false; label = 'Ancient Ruin Wall';
        const wall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 0.85), stoneMat);
        const top = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 1.0), trimMat);
        top.position.y = 1.25;
        g.add(wall, top);
      } else if (kind === 'boulder') {
        hx = 0.85; hy = 0.8; hz = 0.85; hp = 135; mass = 26; label = 'Basalt Boulder';
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), stoneMat);
        rock.scale.set(1.05, 0.85, 0.95);
        g.add(rock);
      } else if (kind === 'explosive_barrel') {
        hx = 0.52; hy = 0.7; hz = 0.52; hp = 35; mass = 9; label = 'Powder Barrel';
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 1.35, 12), barrelMat);
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 14), bandMat);
        ring1.rotation.x = Math.PI / 2;
        ring1.position.y = 0.38;
        const ring2 = ring1.clone();
        ring2.position.y = -0.38;
        g.add(cyl, ring1, ring2);
      } else if (kind === 'crate') {
        hx = 0.64; hy = 0.64; hz = 0.64; hp = 50; mass = 7; label = 'Oak Crate';
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.26, 1.26), crateMat);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 1.32), bandMat);
        g.add(box, frame);
      } else if (kind === 'metal_block') {
        hx = 0.65; hy = 0.65; hz = 0.65; hp = 260; mass = 36; label = 'Conductive Iron Cube';
        const cube = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.28, 1.28), metalMat);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.2, 1.34), bandMat);
        g.add(cube, rim);
      } else if (kind === 'glass_prism') {
        hx = 0.55; hy = 0.9; hz = 0.55; hp = 22; mass = 5; label = 'Arcane Glass Prism';
        const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), glassMat);
        prism.scale.set(0.85, 1.25, 0.85);
        g.add(prism);
      } else if (kind === 'ice_block' || kind === 'ice_barrier') {
        hx = 0.72; hy = 0.72; hz = 0.72; hp = 55; mass = 11; label = 'Glacial Ice Block';
        const ice = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 1.42), iceMat.clone());
        g.add(ice);
      } else if (kind === 'water_basin') {
        hx = 1.9; hy = 0.25; hz = 1.9; hp = 999; fixed = true; grabbable = false; label = 'Sandbox Water Basin';
        const rim = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.32, 4.0), stoneMat);
        rim.position.y = -0.06;
        const pool = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 3.6), waterMat.clone());
        pool.name = 'water_surface';
        pool.position.y = 0.1;
        g.add(rim, pool);
      } else if (kind === 'cloth_banner') {
        hx = 0.6; hy = 1.05; hz = 0.35; hp = 28; mass = 3.5; label = 'Silk Banner Stand';
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.0, 6), crateMat);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.08), clothMat);
        flag.position.y = 0.2;
        g.add(pole, flag);
      } else if (kind === 'sand_pile') {
        hx = 0.85; hy = 0.45; hz = 0.85; hp = 45; mass = 10; label = 'Dune Sand Pile';
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.95, 8), sandMat);
        g.add(cone);
      } else if (kind === 'soil_mound') {
        hx = 0.85; hy = 0.48; hz = 0.85; hp = 60; mass = 12; label = 'Loam Soil Mound';
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), soilMat);
        dome.scale.set(1.1, 0.65, 1.1);
        g.add(dome);
      } else {
        hx = 0.6; hy = 1.3; hz = 0.6; hp = 95; fixed = true; grabbable = false; label = 'Aether Crystal Spire';
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), crystalMat);
        spire.scale.set(0.65, 1.5, 0.65);
        g.add(spire);
      }

      // Flame/reaction halo overlay
      const flameOverlay = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(hx, hy, hz) * 1.15, 10, 8),
        new THREE.MeshBasicMaterial({
          color: '#f97316',
          transparent: true,
          opacity: 0.42,
          wireframe: true,
        }),
      );
      flameOverlay.visible = false;
      g.add(flameOverlay);

      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh && c !== flameOverlay) {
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
        {
          density: spec.density,
          friction: spec.friction,
          restitution: spec.restitution,
          shape: kind === 'explosive_barrel'
            ? 'cylinder'
            : kind === 'boulder' || kind === 'glass_prism' || kind === 'crystal'
              ? 'ball'
              : 'cuboid',
        },
      );

      this.entities.push({
        id,
        kind,
        label,
        material,
        sim: createMaterialSimState(material, hp),
        region,
        mesh: g,
        flameOverlay,
        body,
        hp,
        maxHp: hp,
        radius: Math.max(hx, hz) + 0.35,
        broken: false,
        ignitedTimer: 0,
        respawnTimer: 0,
        homePos: new THREE.Vector3(x, bodyY, z),
        halfExtents: [hx, hy, hz],
        grabbable,
      });
    };

    // Aetheria 10-Material Physics & Elemental Sandbox Arena (right beside plaza!)
    spawn('sb_wood_1', 'crate', 'aetheria', -11, 10);
    spawn('sb_wood_2', 'crate', 'aetheria', -11, 10, 1.35);
    spawn('sb_wood_3', 'crate', 'aetheria', -12.6, 10);
    spawn('sb_cloth_1', 'cloth_banner', 'aetheria', -13.5, 12.2);
    spawn('sb_metal_1', 'metal_block', 'aetheria', -16, 11);
    spawn('sb_glass_1', 'glass_prism', 'aetheria', -18.5, 11);
    spawn('sb_ice_1', 'ice_block', 'aetheria', -20.5, 11);
    spawn('sb_sand_1', 'sand_pile', 'aetheria', -14, 15.5);
    spawn('sb_soil_1', 'soil_mound', 'aetheria', -11, 15.5);
    spawn('sb_water_1', 'water_basin', 'aetheria', -18, 16);
    spawn('sb_crystal_1', 'crystal', 'aetheria', -22.5, 15.5);
    spawn('sb_boulder_1', 'boulder', 'aetheria', -9, 14);

    // Aetheria Plaza Training Props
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
    spawn('des_fr_4', 'ice_block', 'frostveil', 14, -104);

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

  public grabNearest(playerPos: THREE.Vector3, forward: THREE.Vector3): DestructibleEntity | null {
    if (this.heldEntityId || forward.lengthSq() < 0.0001) return null;

    // Aim from eye height and select the first visible object surface, rather
    // than grabbing whichever object's center happens to be nearest.
    const origin = playerPos.clone().add(new THREE.Vector3(0, 1.1, 0));
    const direction = forward.clone().normalize();
    this.grabRaycaster.set(origin, direction);
    this.grabRaycaster.near = 0.15;
    this.grabRaycaster.far = 6.5;

    const visibleTargets = this.entities
      .filter((ent) => !ent.broken && ent.mesh.visible)
      .map((ent) => ent.mesh);
    const intersections = this.grabRaycaster.intersectObjects(visibleTargets, true);
    const firstHit = intersections[0];
    if (!firstHit) return null;

    // Resolve a hit on any child mesh back to its owning destructible entity.
    let node: THREE.Object3D | null = firstHit.object;
    let hitEntity: DestructibleEntity | undefined;
    while (node && !hitEntity) {
      hitEntity = this.entities.find((ent) => ent.mesh === node);
      node = node.parent;
    }

    // Fixed/non-grabbable objects still block the ray, preventing selection
    // through pillars, walls, or other foreground props.
    if (!hitEntity || hitEntity.broken || !hitEntity.grabbable || hitEntity.body.isFixed()) {
      return null;
    }

    this.heldEntityId = hitEntity.id;
    hitEntity.body.wakeUp();
    return hitEntity;
  }

  public getHeldEntity(): DestructibleEntity | null {
    if (!this.heldEntityId) return null;
    return this.entities.find((e) => e.id === this.heldEntityId && !e.broken) ?? null;
  }

  public releaseHeld(throwVelocity?: THREE.Vector3): boolean {
    if (!this.heldEntityId) return false;
    const ent = this.entities.find((e) => e.id === this.heldEntityId);
    this.heldEntityId = null;
    if (!ent || ent.broken) return false;
    ent.body.wakeUp();
    if (throwVelocity) {
      const mass = Math.max(0.1, ent.body.mass());
      ent.body.applyImpulse(
        {
          x: throwVelocity.x * mass * 0.28,
          y: throwVelocity.y * mass * 0.28,
          z: throwVelocity.z * mass * 0.28,
        },
        true,
      );
    }
    return true;
  }

  private syncSurfaceVisual(ent: DestructibleEntity): void {
    const spec = MATERIAL_PROPERTIES[ent.sim.material];
    this.physics.setBodyMaterialProperties(ent.id, spec.friction, spec.restitution);

    const surface = ent.mesh.getObjectByName('water_surface') as THREE.Mesh | undefined;
    if (surface && surface.material instanceof THREE.MeshPhysicalMaterial) {
      if (ent.sim.material === 'ice') {
        surface.material.color.set('#bae6fd');
        surface.material.emissive.set('#0284c7');
        surface.material.roughness = 0.16;
        surface.material.opacity = 0.88;
      } else {
        surface.material.color.set('#0ea5e9');
        surface.material.emissive.set('#0284c7');
        surface.material.roughness = 0.08;
        surface.material.opacity = 0.78;
      }
    }

    // Ice blocks can melt as well as basin water can freeze. Keep their
    // physical material appearance in sync with the material-state transition.
    if (ent.kind === 'ice_block' || ent.kind === 'ice_barrier') {
      ent.mesh.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh || !(mesh.material instanceof THREE.MeshPhysicalMaterial)) return;
        if (ent.sim.material === 'water') {
          mesh.material.color.set('#0ea5e9');
          mesh.material.emissive.set('#0284c7');
          mesh.material.roughness = 0.08;
          mesh.material.opacity = 0.72;
        } else {
          mesh.material.color.set('#7dd3fc');
          mesh.material.emissive.set('#0369a1');
          mesh.material.roughness = 0.12;
          mesh.material.opacity = 0.85;
        }
        mesh.material.needsUpdate = true;
      });
    }
  }

  public damageInRadius(
    center: THREE.Vector3,
    radius: number,
    damage: number,
    element: ElementType,
  ): number {
    let brokenNow = 0;
    const conductiveHits: DestructibleEntity[] = [];

    for (const ent of this.entities) {
      if (ent.broken) continue;
      const dist = ent.mesh.position.distanceTo(center);
      if (dist > radius + ent.radius) continue;

      if (ent.kind === 'explosive_barrel' && element === 'fire') {
        ent.hp = 0;
        ent.sim.hp = 0;
        ent.sim.broken = true;
      } else {
        const fx = applyElementToMaterialState(ent.sim, element, damage);
        ent.hp = ent.sim.hp;

        if (fx.ignited) {
          ent.ignitedTimer = ent.sim.burningTimer;
          this.onReactionCallback?.(`${ent.label} Ignited`, '#fb923c');
        }
        if (fx.extinguished) {
          ent.ignitedTimer = 0;
          this.onReactionCallback?.(`${ent.label} Extinguished`, '#38bdf8');
        }
        if (fx.frozeWaterToIce) {
          this.syncSurfaceVisual(ent);
          this.onReactionCallback?.('Water Froze to Ice', '#7dd3fc');
        }
        if (fx.meltedIceToWater) {
          this.syncSurfaceVisual(ent);
          this.onReactionCallback?.('Ice Melted to Water', '#38bdf8');
        }
        if (fx.conductedLightning) {
          conductiveHits.push(ent);
        }
        if (element === 'wind' && !ent.body.isFixed()) {
          const pushDir = ent.mesh.position.clone().sub(center).setY(0.3).normalize();
          const strength = 16 * fx.windMultiplier;
          ent.body.wakeUp();
          ent.body.applyImpulse(
            { x: pushDir.x * strength, y: 4 * fx.windMultiplier, z: pushDir.z * strength },
            true,
          );
        }
      }

      if (ent.hp <= 0 || ent.sim.broken) {
        this.shatter(ent, center);
        brokenNow++;
      }
    }

    // Chain lightning conduction between conductive/wet entities
    if (element === 'lightning' && conductiveHits.length > 0) {
      this.onReactionCallback?.('Lightning Conducted!', '#fde047');
      for (const src of conductiveHits) {
        for (const other of this.entities) {
          if (other.broken || other.id === src.id) continue;
          const spec = MATERIAL_PROPERTIES[other.sim.material];
          if (!spec.conductive && other.sim.wetTimer <= 0) continue;
          if (other.mesh.position.distanceTo(src.mesh.position) <= 5.5) {
            applyElementToMaterialState(other.sim, 'lightning', Math.round(damage * 0.45));
            other.hp = other.sim.hp;
          }
        }
      }
    }

    return brokenNow;
  }

  private shatter(ent: DestructibleEntity, impactOrigin: THREE.Vector3): void {
    if (this.heldEntityId === ent.id) {
      this.heldEntityId = null;
    }
    ent.broken = true;
    ent.respawnTimer = 28;
    ent.mesh.visible = false;
    ent.flameOverlay.visible = false;
    ent.body.setTranslation({ x: 0, y: -120, z: 0 }, false);

    const pos = ent.mesh.position.clone();
    const color = MATERIAL_PROPERTIES[ent.material].colorHex;
    this.spawnDebrisBurst(pos, ent.kind === 'explosive_barrel' ? '#f97316' : color, 9);
    this.onBrokenCallback?.(ent.kind, pos);

    if (ent.kind === 'explosive_barrel') {
      this.physics.applyRadialForce(pos.x, pos.y, pos.z, 9.5, 42, 0.7);
      this.onExplosionCallback?.(pos, 8.5, 95, 'fire');
    } else {
      const dir = pos.clone().sub(impactOrigin).normalize();
      for (const d of this.debrisPool) {
        if (d.active && d.mesh.position.distanceTo(pos) < 1.8) {
          d.body.wakeUp();
          d.body.applyImpulse(
            { x: dir.x * 2.5, y: dir.y * 2.5, z: dir.z * 2.5 },
            true,
          );
        }
      }
    }
  }

  public spawnDebrisBurst(origin: THREE.Vector3, colorHex: string, count = 7): void {
    let activeCount = 0;
    for (const d of this.debrisPool) {
      if (d.active) activeCount++;
    }
    let spawned = 0;
    for (const d of this.debrisPool) {
      if (activeCount >= this.particleCap) break;
      if (d.active) continue;
      d.active = true;
      d.ttl = 2.6 + Math.random() * 1.1;
      d.mesh.visible = true;
      const x = origin.x + (Math.random() - 0.5) * 0.9;
      const y = origin.y + Math.random() * 0.8;
      const z = origin.z + (Math.random() - 0.5) * 0.9;
      d.body.setTranslation({ x, y, z }, true);
      d.body.setLinvel(
        { x: (Math.random() - 0.5) * 11, y: 4 + Math.random() * 8, z: (Math.random() - 0.5) * 11 },
        true,
      );
      d.body.setAngvel(
        { x: Math.random() * 8, y: Math.random() * 8, z: Math.random() * 8 },
        true,
      );
      d.body.wakeUp();
      d.mesh.scale.setScalar(0.6 + Math.random() * 0.8);
      (d.mesh.material as THREE.MeshToonMaterial).color.set(colorHex);
      d.mesh.position.set(x, y, z);
      spawned++;
      activeCount++;
      if (spawned >= count) break;
    }
  }

  public update(dt: number, playerPos: THREE.Vector3, playerForward?: THREE.Vector3): void {
    // Update held object smoothly in front of Astra
    if (this.heldEntityId && playerForward) {
      const held = this.getHeldEntity();
      if (held) {
        const holdPos = playerPos
          .clone()
          .add(new THREE.Vector3(0, 1.55, 0))
          .addScaledVector(playerForward, 2.35);
        this.physics.applySpringForceToBody(held.id, holdPos, dt);
      } else {
        this.heldEntityId = null;
      }
    }

    // Fire propagation between adjacent flammable entities
    for (const src of this.entities) {
      if (src.broken || src.sim.burningTimer <= 0) continue;
      for (const dst of this.entities) {
        if (dst.broken || dst.id === src.id || dst.sim.burningTimer > 0) continue;
        if (!MATERIAL_PROPERTIES[dst.sim.material].flammable || dst.sim.wetTimer > 0) continue;
        if (dst.mesh.position.distanceTo(src.mesh.position) <= 3.1) {
          dst.sim.burningTimer = 5.0;
        }
      }
    }

    for (const ent of this.entities) {
      if (ent.broken) {
        ent.respawnTimer -= dt;
        if (ent.respawnTimer <= 0) {
          ent.broken = false;
          ent.material = this.kindToMaterial(ent.kind);
          ent.sim = createMaterialSimState(ent.material, ent.maxHp);
          ent.hp = ent.maxHp;
          ent.mesh.visible = true;
          this.syncSurfaceVisual(ent);
          ent.body.setTranslation(
            { x: ent.homePos.x, y: ent.homePos.y, z: ent.homePos.z },
            true,
          );
          ent.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          ent.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
        continue;
      }

      // Step continuous material physics (burning DoT, cooling, wet/frozen timers)
      const stepRes = stepMaterialSimulation(ent.sim, dt);
      ent.hp = ent.sim.hp;
      ent.ignitedTimer = ent.sim.burningTimer;
      if (stepRes.burnedOut || ent.sim.broken) {
        this.shatter(ent, ent.mesh.position);
        continue;
      }

      // Update reaction overlay tint (fire orange / electric yellow / frozen cyan)
      if (ent.sim.burningTimer > 0) {
        ent.flameOverlay.visible = true;
        (ent.flameOverlay.material as THREE.MeshBasicMaterial).color.set('#f97316');
      } else if (ent.sim.electrifiedTimer > 0) {
        ent.flameOverlay.visible = true;
        (ent.flameOverlay.material as THREE.MeshBasicMaterial).color.set('#fde047');
      } else if (ent.sim.frozenTimer > 0 && ent.material !== 'ice') {
        ent.flameOverlay.visible = true;
        (ent.flameOverlay.material as THREE.MeshBasicMaterial).color.set('#7dd3fc');
      } else {
        ent.flameOverlay.visible = false;
      }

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
        d.body.setTranslation({ x: 0, y: -120, z: 0 }, false);
        d.body.setLinvel({ x: 0, y: 0, z: 0 }, false);
        d.body.setAngvel({ x: 0, y: 0, z: 0 }, false);
        d.body.sleep();
        continue;
      }
      const t = d.body.translation();
      const r = d.body.rotation();
      d.mesh.position.set(t.x, t.y, t.z);
      d.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  }
}
