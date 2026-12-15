import * as THREE from 'three';
import type { ElementType, EnemyClass, RegionId, StatusEffectType } from '../core/types';
import { ELEMENT_COLORS } from '../core/constants';
import {
  computeElementalMultiplier,
  ENEMY_ARCHETYPES,
  WORLD_ENEMY_SPAWNS,
  type EnemyArchetype,
} from './enemyDatabase';
import { groundHeightAt } from '../world/terrain';
import { createContactShadowTexture } from '../assets/proceduralTextures';
import type { SpellHitTarget } from '../magic/spellSystem';

export interface ActiveEnemy {
  id: string;
  archetype: EnemyArchetype;
  region: RegionId;
  level: number;
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  homePos: THREE.Vector3;
  hp: number;
  maxHp: number;
  damage: number;
  radius: number;
  aiState: 'patrol' | 'chase' | 'attack' | 'dodge' | 'dead';
  attackCooldown: number;
  dodgeCooldown: number;
  respawnTimer: number;
  patrolAngle: number;
  burnTimer: number;
  freezeTimer: number;
  shockTimer: number;
  wetTimer: number;
  stunTimer: number;
  timeSlowTimer: number;
  lastHitElement: ElementType | null;
}

export interface EnemyCallbacks {
  onEnemyDamaged: (
    enemy: ActiveEnemy,
    amount: number,
    element: ElementType,
    isCrit: boolean,
    isCombo?: boolean,
  ) => void;
  onEnemyDefeated: (enemy: ActiveEnemy) => void;
  onAttackPlayer: (damage: number, origin: THREE.Vector3) => void;
}

export class EnemyManager {
  public enemies: ActiveEnemy[] = [];
  private group = new THREE.Group();
  private contactTex = createContactShadowTexture();

  constructor(
    scene: THREE.Scene,
    private toonGradient: THREE.DataTexture,
    private callbacks: EnemyCallbacks,
  ) {
    scene.add(this.group);
    for (const sp of WORLD_ENEMY_SPAWNS) {
      this.spawnEnemy(sp.id, sp.cls, sp.region, sp.level, sp.x, sp.z);
    }
  }

  private buildEnemyMesh(cls: EnemyClass): THREE.Group {
    const g = new THREE.Group();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({ map: this.contactTex, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    g.add(shadow);

    const bodyCol =
      cls === 'goblin_raider'
        ? '#4d7c0f'
        : cls === 'shadow_stalker'
          ? '#3b0764'
          : cls === 'dark_knight'
            ? '#1e293b'
            : cls === 'fire_elemental'
              ? '#c2410c'
              : cls === 'ice_elemental'
                ? '#0284c7'
                : cls === 'void_elemental'
                  ? '#581c87'
                  : cls === 'sky_wyvern'
                    ? '#0f766e'
                    : '#15803d';

    const mainMat = new THREE.MeshToonMaterial({ color: bodyCol, gradientMap: this.toonGradient });
    const accentMat = new THREE.MeshStandardMaterial({
      color: cls === 'ice_elemental' ? '#bae6fd' : cls === 'fire_elemental' ? '#fb923c' : '#a855f7',
      emissive: cls === 'goblin_raider' ? '#ef4444' : bodyCol,
      emissiveIntensity: 0.7,
    });

    if (cls === 'sky_wyvern') {
      const torso = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 7), mainMat);
      torso.rotation.x = Math.PI / 2;
      torso.position.y = 2.4;
      const wingGeo = new THREE.BoxGeometry(2.6, 0.08, 0.9);
      const wingL = new THREE.Mesh(wingGeo, mainMat);
      wingL.position.set(-1.3, 2.5, 0);
      const wingR = new THREE.Mesh(wingGeo, mainMat);
      wingR.position.set(1.3, 2.5, 0);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.85, 6), accentMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 2.5, 1.15);
      g.add(torso, wingL, wingR, head);
    } else if (cls === 'fire_elemental' || cls === 'ice_elemental' || cls === 'void_elemental') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), accentMat);
      core.position.y = 1.6;
      const shoulderL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mainMat);
      shoulderL.position.set(-0.95, 1.85, 0);
      const shoulderR = shoulderL.clone();
      shoulderR.position.x = 0.95;
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 6, 14), accentMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 2.45;
      g.add(core, shoulderL, shoulderR, crown);
    } else if (cls === 'arcane_beast') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 1.5), mainMat);
      body.position.y = 0.85;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.75, 6), mainMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0, 1.05, 0.95);
      const mane = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 6, 12), accentMat);
      mane.position.set(0, 1.05, 0.55);
      g.add(body, head, mane);
    } else {
      const scale = cls === 'dark_knight' ? 1.32 : 1.0;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * scale, 0.28 * scale, 0.95 * scale, 8), mainMat);
      torso.position.y = 1.0 * scale;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 10, 10), mainMat);
      head.position.y = 1.72 * scale;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.09 * scale, 0.16 * scale), accentMat);
      visor.position.set(0, 1.72 * scale, 0.22 * scale);
      const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 1.15 * scale, 0.08 * scale), accentMat);
      weapon.position.set(0.48 * scale, 1.25 * scale, 0.35 * scale);
      weapon.rotation.x = 0.6;
      g.add(torso, head, visor, weapon);
    }

    g.traverse((c) => {
      if ((c as THREE.Mesh).isMesh && c !== shadow) c.castShadow = true;
    });
    return g;
  }

  private spawnEnemy(
    id: string,
    cls: EnemyClass,
    region: RegionId,
    level: number,
    x: number,
    z: number,
  ): void {
    const arch = ENEMY_ARCHETYPES[cls];
    const scale = 1 + (level - 1) * 0.14;
    const maxHp = Math.round(arch.baseHp * scale);
    const damage = Math.round(arch.baseDamage * (1 + (level - 1) * 0.09));
    const y = groundHeightAt(x, z);
    const mesh = this.buildEnemyMesh(cls);
    mesh.position.set(x, y, z);
    this.group.add(mesh);

    this.enemies.push({
      id,
      archetype: arch,
      region,
      level,
      mesh,
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(),
      homePos: new THREE.Vector3(x, y, z),
      hp: maxHp,
      maxHp,
      damage,
      radius: arch.isElite ? 1.25 : 0.95,
      aiState: 'patrol',
      attackCooldown: 0.6,
      dodgeCooldown: 2.0,
      respawnTimer: 0,
      patrolAngle: Math.random() * Math.PI * 2,
      burnTimer: 0,
      freezeTimer: 0,
      shockTimer: 0,
      wetTimer: 0,
      stunTimer: 0,
      timeSlowTimer: 0,
      lastHitElement: null,
    });
  }

  public getHitTargets(): SpellHitTarget[] {
    return this.enemies
      .filter((e) => e.aiState !== 'dead')
      .map((e) => ({
        id: e.id,
        position: e.position,
        radius: e.radius,
        isWet: e.wetTimer > 0,
        isBurning: e.burnTimer > 0,
        isFrozen: e.freezeTimer > 0,
        activeElement:
          e.wetTimer > 0
            ? 'water'
            : e.burnTimer > 0
              ? 'fire'
              : e.freezeTimer > 0
                ? 'ice'
                : e.shockTimer > 0
                  ? 'lightning'
                  : null,
        applyHit: (dmg, el, isCrit, kb, status, statusDur, isCombo) => {
          this.damageEnemy(e, dmg, el, isCrit, kb, status, statusDur, isCombo);
        },
      }));
  }

  public damageEnemy(
    enemy: ActiveEnemy,
    rawDamage: number,
    element: ElementType,
    isCrit: boolean,
    knockback: THREE.Vector3,
    status?: StatusEffectType,
    statusDuration = 3,
    isCombo = false,
  ): void {
    if (enemy.aiState === 'dead') return;
    let mult = computeElementalMultiplier(
      element,
      enemy.archetype.weakness,
      enemy.archetype.resistance,
    );

    // Real elemental surface/status interactions on enemies:
    if (element === 'water') {
      enemy.wetTimer = Math.max(enemy.wetTimer, Math.max(6, statusDuration));
      enemy.burnTimer = 0; // Water extinguishes fire
    } else if (element === 'fire' && enemy.wetTimer > 0) {
      enemy.wetTimer = 0; // Fire evaporates wet status
      mult *= 0.85;
    } else if (element === 'ice' && enemy.wetTimer > 0) {
      enemy.wetTimer = 0;
      enemy.freezeTimer = Math.max(enemy.freezeTimer, 5.0);
      mult *= 1.35; // Wet target freezes harder
    } else if (element === 'lightning' && enemy.wetTimer > 0) {
      mult *= 1.45; // Wet target conducts electricity
      enemy.shockTimer = Math.max(enemy.shockTimer, 4.0);
    }

    const finalDmg = Math.max(1, Math.round(rawDamage * mult));
    enemy.hp = Math.max(0, enemy.hp - finalDmg);
    enemy.lastHitElement = element;

    enemy.velocity.add(knockback);
    if (knockback.y > 0) enemy.velocity.y = Math.max(enemy.velocity.y, knockback.y);

    if (status === 'burning' && enemy.wetTimer <= 0) enemy.burnTimer = Math.max(enemy.burnTimer, statusDuration);
    if (status === 'frozen') enemy.freezeTimer = Math.max(enemy.freezeTimer, statusDuration);
    if (status === 'shocked') enemy.shockTimer = Math.max(enemy.shockTimer, statusDuration);
    if (status === 'wet') {
      enemy.wetTimer = Math.max(enemy.wetTimer, statusDuration);
      enemy.burnTimer = 0;
    }
    if (status === 'stunned') enemy.stunTimer = Math.max(enemy.stunTimer, statusDuration);
    if (status === 'time_slowed') enemy.timeSlowTimer = Math.max(enemy.timeSlowTimer, statusDuration);

    this.callbacks.onEnemyDamaged(enemy, finalDmg, element, isCrit, isCombo);

    if (enemy.hp <= 0) {
      enemy.aiState = 'dead';
      enemy.respawnTimer = 24;
      enemy.mesh.visible = false;
      this.callbacks.onEnemyDefeated(enemy);
    }
  }

  public update(dt: number, playerPos: THREE.Vector3, playerDead: boolean): void {
    for (const e of this.enemies) {
      if (e.aiState === 'dead') {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0) {
          e.aiState = 'patrol';
          e.hp = e.maxHp;
          e.position.copy(e.homePos);
          e.velocity.set(0, 0, 0);
          e.burnTimer = 0;
          e.freezeTimer = 0;
          e.shockTimer = 0;
          e.wetTimer = 0;
          e.stunTimer = 0;
          e.timeSlowTimer = 0;
          e.mesh.visible = true;
        }
        continue;
      }

      // Distance culling
      const distToPlayer = e.position.distanceTo(playerPos);
      if (distToPlayer > 110) {
        e.mesh.visible = false;
        continue;
      }
      e.mesh.visible = true;

      // Status ticks (Burning DoT)
      if (e.burnTimer > 0) {
        const prev = Math.floor(e.burnTimer * 2);
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        if (Math.floor(e.burnTimer * 2) < prev) {
          this.damageEnemy(e, Math.round(e.maxHp * 0.045), 'fire', false, new THREE.Vector3());
          if (e.hp <= 0) continue;
        }
      }
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      if (e.shockTimer > 0) e.shockTimer = Math.max(0, e.shockTimer - dt);
      if (e.wetTimer > 0) e.wetTimer = Math.max(0, e.wetTimer - dt);
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      if (e.timeSlowTimer > 0) e.timeSlowTimer = Math.max(0, e.timeSlowTimer - dt);

      const speedFactor =
        e.stunTimer > 0
          ? 0.0
          : (e.freezeTimer > 0 ? 0.35 : 1) * (e.timeSlowTimer > 0 ? 0.35 : 1);
      const effDt = dt * speedFactor;

      if (e.attackCooldown > 0) e.attackCooldown -= effDt;
      if (e.dodgeCooldown > 0) e.dodgeCooldown -= effDt;

      // AI state transitions
      if (playerDead || distToPlayer > e.archetype.detectRange * 1.4) {
        e.aiState = 'patrol';
      } else if (distToPlayer <= e.archetype.attackRange) {
        e.aiState = 'attack';
      } else if (distToPlayer <= e.archetype.detectRange) {
        e.aiState = 'chase';
      }

      if (e.aiState === 'patrol') {
        e.patrolAngle += effDt * 0.6;
        const tx = e.homePos.x + Math.cos(e.patrolAngle) * 4.5;
        const tz = e.homePos.z + Math.sin(e.patrolAngle) * 4.5;
        const dx = tx - e.position.x;
        const dz = tz - e.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.2) {
          e.position.x += (dx / d) * e.archetype.moveSpeed * 0.4 * effDt;
          e.position.z += (dz / d) * e.archetype.moveSpeed * 0.4 * effDt;
          e.mesh.rotation.y = Math.atan2(dx, dz);
        }
      } else if (e.aiState === 'chase') {
        const dx = playerPos.x - e.position.x;
        const dz = playerPos.z - e.position.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        e.position.x += (dx / d) * e.archetype.moveSpeed * effDt;
        e.position.z += (dz / d) * e.archetype.moveSpeed * effDt;
        e.mesh.rotation.y = Math.atan2(dx, dz);

        if (e.archetype.canDodge && e.dodgeCooldown <= 0 && distToPlayer < 7 && Math.random() < 0.03) {
          e.dodgeCooldown = 4.0;
          e.velocity.x += (-dz / d) * 9;
          e.velocity.z += (dx / d) * 9;
        }
      } else if (e.aiState === 'attack') {
        const dx = playerPos.x - e.position.x;
        const dz = playerPos.z - e.position.z;
        e.mesh.rotation.y = Math.atan2(dx, dz);
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 1.65;
          this.callbacks.onAttackPlayer(e.damage, e.position);
        }
      }

      // Apply knockback & vertical physics
      e.velocity.y -= 20 * dt;
      e.position.addScaledVector(e.velocity, dt);
      e.velocity.x *= Math.pow(0.05, dt);
      e.velocity.z *= Math.pow(0.05, dt);

      const floorY = groundHeightAt(e.position.x, e.position.z);
      if (e.position.y <= floorY) {
        e.position.y = floorY;
        e.velocity.y = 0;
      }

      const hover = e.archetype.isFlying ? Math.sin(performance.now() * 0.003 + e.patrolAngle) * 0.35 + 0.5 : 0;
      e.mesh.position.set(e.position.x, e.position.y + hover, e.position.z);

      // Tint feedback for frozen / burning
      if (e.freezeTimer > 0) {
        e.mesh.scale.setScalar(1.02);
      } else {
        e.mesh.scale.setScalar(1.0);
      }
      void ELEMENT_COLORS;
    }
  }
}
