import * as THREE from 'three';
import type { ActiveBossHud, BossId, ElementType, MagicElement, RegionId } from '../core/types';
import { groundHeightAt } from '../world/terrain';
import type { SpellHitTarget } from '../magic/spellSystem';

export interface BossInstance {
  id: BossId;
  name: string;
  title: string;
  region: RegionId;
  element: MagicElement;
  weakness: MagicElement;
  resistance: MagicElement;
  mesh: THREE.Group;
  weakPointMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  position: THREE.Vector3;
  homePos: THREE.Vector3;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  defeated: boolean;
  engaged: boolean;
  attackTimer: number;
  telegraphTimer: number;
  telegraphRadius: number;
  pendingDamage: number;
  xpReward: number;
  goldReward: number;
  rewardItemId: string;
}

export interface BossCallbacks {
  onBossDamaged: (boss: BossInstance, amount: number, element: ElementType, isCrit: boolean) => void;
  onBossDefeated: (boss: BossInstance) => void;
  onBossAttackPlayer: (damage: number, origin: THREE.Vector3, radius: number) => void;
  onCameraShake: (amount: number) => void;
}

export class BossManager {
  public bosses: BossInstance[] = [];
  private group = new THREE.Group();

  constructor(
    scene: THREE.Scene,
    private toonGradient: THREE.DataTexture,
    private callbacks: BossCallbacks,
  ) {
    scene.add(this.group);
    this.spawnAllBosses();
  }

  private spawnAllBosses(): void {
    // 1. FROST QUEEN SERAPHINA (Frostveil)
    this.createBoss({
      id: 'frost_queen',
      name: 'Seraphina',
      title: 'Sovereign of Eternal Frost',
      region: 'frostveil',
      element: 'ice',
      weakness: 'fire',
      resistance: 'ice',
      x: 0,
      z: -118,
      maxHp: 2200,
      xpReward: 1200,
      goldReward: 500,
      rewardItemId: 'weapon_glacial_scepter',
    });

    // 2. IGNIS, ANCIENT FIRE DRAGON (Ignareth)
    this.createBoss({
      id: 'ignis',
      name: 'Ignis',
      title: 'Ancient Dragon of the Caldera',
      region: 'ignareth',
      element: 'fire',
      weakness: 'ice',
      resistance: 'fire',
      x: 98,
      z: -16,
      maxHp: 3400,
      xpReward: 2200,
      goldReward: 950,
      rewardItemId: 'weapon_ignis_fang',
    });

    // 3. MALAKOR, VOID EMPEROR (Voidlands)
    this.createBoss({
      id: 'void_emperor',
      name: 'Malakor',
      title: 'Emperor of the Shattered Abyss',
      region: 'voidlands',
      element: 'void',
      weakness: 'light',
      resistance: 'void',
      x: 88,
      z: -110,
      maxHp: 5200,
      xpReward: 4200,
      goldReward: 1800,
      rewardItemId: 'weapon_requiem_eternal',
    });
  }

  private createBoss(cfg: {
    id: BossId;
    name: string;
    title: string;
    region: RegionId;
    element: MagicElement;
    weakness: MagicElement;
    resistance: MagicElement;
    x: number;
    z: number;
    maxHp: number;
    xpReward: number;
    goldReward: number;
    rewardItemId: string;
  }): void {
    const y = groundHeightAt(cfg.x, cfg.z);
    const g = new THREE.Group();
    g.position.set(cfg.x, y, cfg.z);

    const bodyCol =
      cfg.id === 'ignis' ? '#991b1b' : cfg.id === 'frost_queen' ? '#0ea5e9' : '#3b0764';
    const glowCol =
      cfg.id === 'ignis' ? '#fb923c' : cfg.id === 'frost_queen' ? '#bae6fd' : '#c084fc';

    const bodyMat = new THREE.MeshToonMaterial({ color: bodyCol, gradientMap: this.toonGradient });
    const armorMat = new THREE.MeshStandardMaterial({
      color: cfg.id === 'frost_queen' ? '#e0f2fe' : '#1e1b4b',
      metalness: 0.75,
      roughness: 0.22,
    });
    const weakMat = new THREE.MeshStandardMaterial({
      color: glowCol,
      emissive: glowCol,
      emissiveIntensity: 1.8,
    });

    let weakPointMesh: THREE.Mesh;

    if (cfg.id === 'ignis') {
      // Composite Dragon Rig
      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 4.4), bodyMat);
      torso.position.y = 2.6;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 2.5, 8), bodyMat);
      neck.position.set(0, 4.1, 2.2);
      neck.rotation.x = 0.45;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 6), armorMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 5.1, 3.2);
      const wingGeo = new THREE.BoxGeometry(5.6, 0.18, 2.4);
      const wingL = new THREE.Mesh(wingGeo, bodyMat);
      wingL.position.set(-3.4, 3.8, 0);
      wingL.rotation.z = 0.25;
      const wingR = new THREE.Mesh(wingGeo, bodyMat);
      wingR.position.set(3.4, 3.8, 0);
      wingR.rotation.z = -0.25;
      weakPointMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), weakMat);
      weakPointMesh.position.set(0, 2.5, 2.25);
      g.add(torso, neck, head, wingL, wingR, weakPointMesh);
    } else if (cfg.id === 'frost_queen') {
      const gown = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.4, 8), bodyMat);
      gown.position.y = 1.9;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.3, 8), armorMat);
      torso.position.y = 3.7;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 6), weakMat);
      crown.position.y = 5.0;
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.12, 8, 24), weakMat);
      haloRing.position.y = 3.6;
      weakPointMesh = crown;
      g.add(gown, torso, crown, haloRing);
    } else {
      const cloak = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 4.2, 8), bodyMat);
      cloak.position.y = 2.3;
      const shoulders = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.8, 1.2), armorMat);
      shoulders.position.y = 4.2;
      const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), armorMat);
      helm.position.y = 5.2;
      const voidRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.14, 8, 28), weakMat);
      voidRing.position.y = 4.4;
      weakPointMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), weakMat);
      weakPointMesh.position.set(0, 3.3, 1.1);
      g.add(cloak, shoulders, helm, voidRing, weakPointMesh);
    }

    const telegraphRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 1.0, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    telegraphRing.position.y = 0.12;
    telegraphRing.visible = false;
    g.add(telegraphRing);

    g.traverse((c) => {
      if ((c as THREE.Mesh).isMesh && c !== telegraphRing) c.castShadow = true;
    });
    this.group.add(g);

    this.bosses.push({
      id: cfg.id,
      name: cfg.name,
      title: cfg.title,
      region: cfg.region,
      element: cfg.element,
      weakness: cfg.weakness,
      resistance: cfg.resistance,
      mesh: g,
      weakPointMesh,
      telegraphRing,
      position: new THREE.Vector3(cfg.x, y, cfg.z),
      homePos: new THREE.Vector3(cfg.x, y, cfg.z),
      hp: cfg.maxHp,
      maxHp: cfg.maxHp,
      phase: 1,
      defeated: false,
      engaged: false,
      attackTimer: 2.2,
      telegraphTimer: 0,
      telegraphRadius: 7,
      pendingDamage: 38,
      xpReward: cfg.xpReward,
      goldReward: cfg.goldReward,
      rewardItemId: cfg.rewardItemId,
    });
  }

  public markDefeated(defeatedIds: BossId[]): void {
    for (const b of this.bosses) {
      if (defeatedIds.includes(b.id)) {
        b.defeated = true;
        b.hp = 0;
        b.mesh.visible = false;
      }
    }
  }

  public getHitTargets(): SpellHitTarget[] {
    return this.bosses
      .filter((b) => !b.defeated)
      .map((b) => ({
        id: `boss_${b.id}`,
        position: b.position,
        radius: 2.8,
        activeElement: b.element,
        applyHit: (dmg, el, isCrit) => {
          this.damageBoss(b, dmg, el, isCrit);
        },
      }));
  }

  public damageBoss(
    boss: BossInstance,
    rawDamage: number,
    element: ElementType,
    isCrit: boolean,
  ): void {
    if (boss.defeated) return;
    let mult = 1.0;
    if (element === boss.weakness) mult = 1.65;
    else if (element === boss.resistance) mult = 0.6;

    const finalDamage = Math.max(2, Math.round(rawDamage * mult));
    boss.hp = Math.max(0, boss.hp - finalDamage);
    boss.engaged = true;

    if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.55) {
      boss.phase = 2;
      this.callbacks.onCameraShake(0.5);
    }

    this.callbacks.onBossDamaged(boss, finalDamage, element, isCrit);

    if (boss.hp <= 0) {
      boss.defeated = true;
      boss.engaged = false;
      boss.mesh.visible = false;
      this.callbacks.onBossDefeated(boss);
    }
  }

  public getActiveBossHud(playerPos: THREE.Vector3): ActiveBossHud | null {
    for (const b of this.bosses) {
      if (b.defeated) continue;
      if (b.engaged || b.position.distanceTo(playerPos) < 28) {
        return {
          id: b.id,
          name: b.name,
          title: b.title,
          hp: b.hp,
          maxHp: b.maxHp,
          phase: b.phase,
          weakness: b.weakness,
        };
      }
    }
    return null;
  }

  public update(dt: number, playerPos: THREE.Vector3, playerDead: boolean): void {
    for (const b of this.bosses) {
      if (b.defeated) continue;
      const dist = b.position.distanceTo(playerPos);
      if (dist > 75) {
        b.engaged = false;
        continue;
      }
      if (dist < 28 && !playerDead) {
        b.engaged = true;
      }
      if (!b.engaged || playerDead) continue;

      // Face player
      const dx = playerPos.x - b.position.x;
      const dz = playerPos.z - b.position.z;
      b.mesh.rotation.y = Math.atan2(dx, dz);
      b.weakPointMesh.rotation.y += dt * 2.5;

      // Move toward player if out of melee/mid range
      if (dist > 7.5) {
        const speed = b.phase === 2 ? 5.6 : 4.2;
        b.position.x += (dx / dist) * speed * dt;
        b.position.z += (dz / dist) * speed * dt;
        b.position.y = groundHeightAt(b.position.x, b.position.z);
        b.mesh.position.copy(b.position);
      }

      // Telegraphed large-scale boss attacks
      if (b.telegraphTimer > 0) {
        b.telegraphTimer -= dt;
        b.telegraphRing.visible = true;
        b.telegraphRing.scale.setScalar(b.telegraphRadius);
        if (b.telegraphTimer <= 0) {
          b.telegraphRing.visible = false;
          this.callbacks.onCameraShake(0.45);
          if (b.position.distanceTo(playerPos) <= b.telegraphRadius) {
            this.callbacks.onBossAttackPlayer(b.pendingDamage, b.position, b.telegraphRadius);
          }
        }
      } else {
        b.attackTimer -= dt;
        if (b.attackTimer <= 0) {
          b.attackTimer = b.phase === 2 ? 2.4 : 3.4;
          b.telegraphTimer = b.phase === 2 ? 0.95 : 1.25;
          b.telegraphRadius = b.phase === 2 ? 9.5 : 7.0;
          b.pendingDamage =
            (b.id === 'ignis' ? 42 : b.id === 'frost_queen' ? 32 : 54) * (b.phase === 2 ? 1.35 : 1.0);
        }
      }
    }
  }
}
