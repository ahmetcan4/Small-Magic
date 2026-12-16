import * as THREE from 'three';
import type { ElementType, EnemyClass, RegionId, StatusEffectType } from '../core/types';
import { ELEMENT_COLORS } from '../core/constants';
import {
  armorMultiplier,
  computeElementalMultiplier,
  ENEMY_ARCHETYPES,
  WORLD_ENEMY_SPAWNS,
  type EnemyArchetype,
} from './enemyDatabase';
import { groundHeightAt } from '../world/terrain';
import { applyElementalReaction } from '../magic/elementalReactions';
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
  windupTimer: number;
  blinkCooldown: number;
  timeSinceHit: number;
}

export interface EnemyProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  ttl: number;
  damage: number;
  active: boolean;
}

export const MAX_ENEMY_PROJECTILES = 24;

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
  public projectiles: EnemyProjectile[] = [];

  constructor(
    scene: THREE.Scene,
    private toonGradient: THREE.DataTexture,
    private callbacks: EnemyCallbacks,
  ) {
    scene.add(this.group);
    const projGeo = new THREE.SphereGeometry(0.34, 8, 8);
    for (let i = 0; i < MAX_ENEMY_PROJECTILES; i++) {
      const mesh = new THREE.Mesh(projGeo, new THREE.MeshBasicMaterial({ color: '#7dd3fc' }));
      mesh.visible = false;
      this.group.add(mesh);
      this.projectiles.push({ mesh, pos: new THREE.Vector3(), vel: new THREE.Vector3(), ttl: 0, damage: 0, active: false });
    }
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

    if (cls === 'training_dummy') {
      const strawMat = new THREE.MeshToonMaterial({ color: '#ca8a04', gradientMap: this.toonGradient });
      const woodMat = new THREE.MeshToonMaterial({ color: '#78350f', gradientMap: this.toonGradient });
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.1, 8), woodMat);
      post.position.y = 1.05;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.0, 10), strawMat);
      body.position.y = 1.35;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), strawMat);
      head.position.y = 2.1;
      const arms = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), woodMat);
      arms.position.y = 1.65;
      const target = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.05, 6, 16),
        new THREE.MeshBasicMaterial({ color: '#ef4444' }),
      );
      target.position.set(0, 1.4, 0.43);
      g.add(post, body, head, arms, target);
    } else if (cls === 'sky_wyvern') {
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

  public spawnEnemy(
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
      windupTimer: 0,
      blinkCooldown: 3,
      timeSinceHit: 99,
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

    // Real elemental surface/status interactions on enemies (see magic/elementalReactions.ts)
    const reactionResult = applyElementalReaction(enemy, element, statusDuration, mult);
    mult = reactionResult.multiplier;

    mult *= armorMultiplier(enemy.archetype.armor, element);
    enemy.timeSinceHit = 0;
    if (enemy.windupTimer > 0 && knockback.lengthSq() > 25) enemy.windupTimer = 0; // heavy hits interrupt wind-ups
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
      enemy.respawnTimer = enemy.archetype.attackStyle === 'dummy' ? 3 : 24;
      enemy.mesh.visible = false;
      this.callbacks.onEnemyDefeated(enemy);
    }
  }

  public update(dt: number, playerPos: THREE.Vector3, playerDead: boolean, detectMult = 1): void {
    this.stepProjectiles(dt, playerPos, playerDead);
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

      e.timeSinceHit += dt;
      if (e.archetype.attackStyle === 'dummy') {
        // Training dummies never act; they recover when left alone so damage can be measured repeatedly.
        if (e.timeSinceHit > 4 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.25 * dt);
        e.mesh.position.set(e.position.x, e.position.y, e.position.z);
        continue;
      }
      if (e.blinkCooldown > 0) e.blinkCooldown -= effDt;

      // AI state transitions
      const detect = e.archetype.detectRange * detectMult;
      if (playerDead || distToPlayer > detect * 1.4) {
        e.aiState = 'patrol';
      } else if (distToPlayer <= e.archetype.attackRange) {
        e.aiState = 'attack';
      } else if (distToPlayer <= detect) {
        e.aiState = 'chase';
      }
      if (e.aiState !== 'attack') e.windupTimer = 0;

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

        if (e.archetype.attackStyle === 'assassin' && e.blinkCooldown <= 0 && distToPlayer > 6 && distToPlayer < 16) {
          // Shadow-step to the far side of the player, then strike.
          e.blinkCooldown = 7;
          e.position.x = playerPos.x + (dx / d) * 2.2;
          e.position.z = playerPos.z + (dz / d) * 2.2;
          e.attackCooldown = Math.min(e.attackCooldown, 0.15);
        }
        if (e.archetype.canDodge && e.dodgeCooldown <= 0 && distToPlayer < 7 && Math.random() < 0.03) {
          e.dodgeCooldown = 4.0;
          e.velocity.x += (-dz / d) * 9;
          e.velocity.z += (dx / d) * 9;
        }
      } else if (e.aiState === 'attack') {
        const dx = playerPos.x - e.position.x;
        const dz = playerPos.z - e.position.z;
        e.mesh.rotation.y = Math.atan2(dx, dz);
        if (e.windupTimer > 0) {
          e.windupTimer -= effDt;
          // Telegraph: the body swells and pulses while the attack charges.
          e.mesh.scale.setScalar(1 + 0.12 * Math.sin((1 - e.windupTimer) * 18) + 0.08);
          if (e.windupTimer <= 0) this.resolveAttack(e, playerPos);
        } else if (e.attackCooldown <= 0) {
          e.windupTimer = e.archetype.windup ?? 0.45;
          e.attackCooldown = 1.65 + e.windupTimer;
        }
      }

      // Apply knockback & vertical physics
      e.velocity.y -= 20 * dt;
      e.position.addScaledVector(e.velocity, dt);
      e.velocity.x *= Math.pow(0.05, dt);
      e.velocity.z *= Math.pow(0.05, dt);

      const floorY = groundHeightAt(e.position.x, e.position.z) + (e.archetype.flyHeight ?? 0);
      if (e.position.y <= floorY) {
        e.position.y = floorY;
        e.velocity.y = 0;
      }

      const hover = e.archetype.isFlying ? Math.sin(performance.now() * 0.003 + e.patrolAngle) * 0.3 : 0;
      e.mesh.position.set(e.position.x, e.position.y + hover, e.position.z);

      // Tint feedback for frozen / burning
      if (e.windupTimer <= 0) e.mesh.scale.setScalar(e.freezeTimer > 0 ? 1.02 : 1.0);
      void ELEMENT_COLORS;
    }
  }

  /** Finishes a wind-up: melee swings must still be in range (so they can be dodged), ranged attacks launch a projectile. */
  private resolveAttack(e: ActiveEnemy, playerPos: THREE.Vector3): void {
    if (e.archetype.attackStyle === 'ranged') {
      const p = this.projectiles.find((q) => !q.active);
      if (!p) return;
      p.active = true;
      p.ttl = 3.2;
      p.damage = e.damage;
      p.pos.set(e.position.x, e.position.y + 1.4, e.position.z);
      p.vel.set(playerPos.x - p.pos.x, playerPos.y + 1.0 - p.pos.y, playerPos.z - p.pos.z).normalize()
        .multiplyScalar(e.archetype.projectileSpeed ?? 14);
      (p.mesh.material as THREE.MeshBasicMaterial).color.set(ELEMENT_COLORS[e.archetype.element].primary);
      p.mesh.position.copy(p.pos);
      p.mesh.visible = true;
      return;
    }
    const dist = Math.hypot(playerPos.x - e.position.x, playerPos.z - e.position.z);
    if (dist <= e.archetype.attackRange * 1.3) {
      this.callbacks.onAttackPlayer(e.damage, e.position);
    }
  }

  public stepProjectiles(dt: number, playerPos: THREE.Vector3, playerDead: boolean): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.ttl -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      const hitPlayer =
        !playerDead &&
        Math.hypot(p.pos.x - playerPos.x, p.pos.y - (playerPos.y + 1), p.pos.z - playerPos.z) < 1.15;
      if (hitPlayer) {
        this.callbacks.onAttackPlayer(p.damage, p.pos);
      }
      if (hitPlayer || p.ttl <= 0 || p.pos.y < groundHeightAt(p.pos.x, p.pos.z)) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }
}
