import { createBuffState, moveSpeedMultiplier, tickBuffs, type PlayerBuffState } from '../magic/playerBuffs';
import * as THREE from 'three';
import type { AstraAnimState, AstraRig } from './astraModel';
import type { DerivedStats } from '../core/types';
import { groundHeightAt, WORLD_HALF_SIZE } from '../world/terrain';

export interface PlayerInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpPressed: boolean;
  dodgePressed: boolean;
}

const _camFwd = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

/**
 * Pure movement integrator usable both in-engine and in automated unit tests.
 */
export function computeMovementVelocity(
  input: Pick<PlayerInputState, 'forward' | 'backward' | 'left' | 'right' | 'sprint'>,
  camYaw: number,
  baseSpeed: number,
): { vx: number; vz: number; isMoving: boolean; targetYaw: number | null } {
  const f = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const r = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (f === 0 && r === 0) {
    return { vx: 0, vz: 0, isMoving: false, targetYaw: null };
  }
  _camFwd.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
  _camRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  _moveDir.set(0, 0, 0).addScaledVector(_camFwd, f).addScaledVector(_camRight, r).normalize();
  const speed = input.sprint ? baseSpeed * 1.48 : baseSpeed;
  return {
    vx: _moveDir.x * speed,
    vz: _moveDir.z * speed,
    isMoving: true,
    targetYaw: Math.atan2(_moveDir.x, _moveDir.z),
  };
}

export class PlayerController {
  public position = new THREE.Vector3(0, 1, 0);
  public velocity = new THREE.Vector3();
  public yaw = Math.PI; // facing north toward Torii gate on start
  public grounded = true;
  public animState: AstraAnimState = 'idle';
  public stateTimer = 0;

  public hp = 180;
  public mana = 140;
  public stamina = 120;
  public shieldHp = 0;
  public shieldTimer = 0;
  public ascensionTimer = 0;
  public buffs: PlayerBuffState = createBuffState();
  public ascensionEvolved = false;
  public infiniteBarrierTimer = 0;
  public infiniteBarrierEvolved = false;

  public comboStep = 0;
  public comboResetTimer = 0;
  public attackLockTimer = 0;
  public dodgeTimer = 0;
  public invulnTimer = 0;
  public hurtTimer = 0;
  public isDead = false;
  public respawnTimer = 0;

  private dodgeDir = new THREE.Vector3();
  private airJumpAvailable = true;

  constructor(public rig: AstraRig) {
    const startY = groundHeightAt(0, 0);
    this.position.set(0, startY, 0);
    this.rig.root.position.copy(this.position);
  }

  public syncFromStats(stats: DerivedStats, resetVitals = false): void {
    if (resetVitals) {
      this.hp = stats.maxHp;
      this.mana = stats.maxMana;
      this.stamina = stats.maxStamina;
    } else {
      this.hp = Math.min(this.hp, stats.maxHp);
      this.mana = Math.min(this.mana, stats.maxMana);
      this.stamina = Math.min(this.stamina, stats.maxStamina);
    }
  }

  public teleport(x: number, z: number): void {
    const y = groundHeightAt(x, z);
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.grounded = true;
    this.rig.root.position.copy(this.position);
  }

  public activateSoulAscension(duration: number, evolved: boolean): void {
    this.ascensionTimer = Math.max(this.ascensionTimer, duration);
    this.ascensionEvolved = this.ascensionEvolved || evolved;
  }

  public activateInfiniteBarrier(duration: number, shieldGain: number, evolved: boolean): void {
    this.infiniteBarrierTimer = Math.max(this.infiniteBarrierTimer, duration);
    this.infiniteBarrierEvolved = this.infiniteBarrierEvolved || evolved;
    this.shieldHp = Math.max(this.shieldHp, shieldGain);
    this.shieldTimer = Math.max(this.shieldTimer, duration);
  }

  public takeDamage(rawDamage: number, stats: DerivedStats, knockbackDir?: THREE.Vector3): number {
    if (this.isDead || this.invulnTimer > 0) return 0;
    const barrierFactor = this.infiniteBarrierTimer > 0 ? 0.35 : 1.0;
    const mitigated = Math.max(
      2,
      Math.round(rawDamage * barrierFactor * (100 / (100 + stats.defense * 1.35))),
    );
    let remaining = mitigated;

    if (this.shieldHp > 0) {
      const absorbed = Math.min(this.shieldHp, remaining);
      this.shieldHp -= absorbed;
      remaining -= absorbed;
    }

    this.hp = Math.max(0, this.hp - remaining);
    this.hurtTimer = 0.25;
    this.invulnTimer = 0.35;

    if (knockbackDir && this.infiniteBarrierTimer <= 0) {
      this.velocity.x += knockbackDir.x * 7;
      this.velocity.z += knockbackDir.z * 7;
      if (this.grounded) this.velocity.y = 3.5;
    }

    if (this.hp <= 0) {
      this.isDead = true;
      this.animState = 'dead';
      this.stateTimer = 0;
    }
    return remaining;
  }

  public triggerBasicAttack(): { active: boolean; isAir: boolean; step: number } {
    if (this.isDead || this.attackLockTimer > 0.08 || this.dodgeTimer > 0) {
      return { active: false, isAir: false, step: 0 };
    }
    this.comboStep = (this.comboStep % 3) + 1;
    this.comboResetTimer = 1.1;
    this.attackLockTimer = 0.3;
    this.stateTimer = 0;
    this.animState =
      this.comboStep === 1 ? 'attack1' : this.comboStep === 2 ? 'attack2' : 'attack3';

    // Slight forward lunge
    this.velocity.x += Math.sin(this.yaw) * 4.5;
    this.velocity.z += Math.cos(this.yaw) * 4.5;
    return { active: true, isAir: !this.grounded, step: this.comboStep };
  }

  public triggerHeavyAttack(stats: DerivedStats): { active: boolean; isAirSlam: boolean } {
    if (this.isDead || this.attackLockTimer > 0.1 || this.dodgeTimer > 0 || this.stamina < 18) {
      return { active: false, isAirSlam: false };
    }
    this.stamina = Math.max(0, this.stamina - 18);
    this.attackLockTimer = 0.48;
    this.stateTimer = 0;
    this.animState = 'heavy';
    const isAirSlam = !this.grounded;
    if (isAirSlam) {
      this.velocity.y = -18;
    } else {
      this.velocity.x += Math.sin(this.yaw) * 6.5;
      this.velocity.z += Math.cos(this.yaw) * 6.5;
    }
    void stats;
    return { active: true, isAirSlam };
  }

  public triggerCastAnimation(): void {
    if (this.isDead) return;
    this.attackLockTimer = 0.24;
    this.stateTimer = 0;
    this.animState = 'cast';
  }

  public update(
    dt: number,
    input: PlayerInputState,
    camYaw: number,
    stats: DerivedStats,
    lockTargetPos: THREE.Vector3 | null,
  ): void {
    this.stateTimer += dt;
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.attackLockTimer > 0) this.attackLockTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shieldHp = 0;
    }
    if (this.ascensionTimer > 0) {
      this.ascensionTimer = Math.max(0, this.ascensionTimer - dt);
      if (this.ascensionTimer <= 0) this.ascensionEvolved = false;
    }
    if (this.infiniteBarrierTimer > 0) {
      this.infiniteBarrierTimer = Math.max(0, this.infiniteBarrierTimer - dt);
      if (this.infiniteBarrierTimer <= 0) this.infiniteBarrierEvolved = false;
    }

    if (this.isDead) {
      this.rig.updateAnimation(dt, 'dead', this.stateTimer, 0, false, false, false);
      return;
    }

    // Regenerate Mana & Stamina
    this.mana = Math.min(stats.maxMana, this.mana + stats.manaRegen * dt);
    if (!input.sprint && this.dodgeTimer <= 0) {
      this.stamina = Math.min(stats.maxStamina, this.stamina + stats.staminaRegen * dt);
    }

    tickBuffs(this.buffs, dt);
    const effectiveMoveSpeed =
      (this.ascensionTimer > 0 ? stats.moveSpeed * 1.32 : stats.moveSpeed) * moveSpeedMultiplier(this.buffs);
    const canSprint = input.sprint && this.stamina > 4;
    const { vx, vz, isMoving, targetYaw } = computeMovementVelocity(
      {
        forward: input.forward,
        backward: input.backward,
        left: input.left,
        right: input.right,
        sprint: canSprint,
      },
      camYaw,
      effectiveMoveSpeed,
    );

    if (canSprint && isMoving) {
      this.stamina = Math.max(0, this.stamina - 14 * dt);
    }

    // Dodge roll
    if (input.dodgePressed && this.dodgeTimer <= 0 && this.stamina >= 20) {
      this.stamina -= 20;
      this.dodgeTimer = 0.32;
      this.invulnTimer = 0.36;
      this.stateTimer = 0;
      this.animState = 'dodge';
      if (targetYaw !== null) {
        this.yaw = targetYaw;
      }
      this.dodgeDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      this.velocity.x = this.dodgeDir.x * stats.moveSpeed * 2.35;
      this.velocity.z = this.dodgeDir.z * stats.moveSpeed * 2.35;
    } else if (this.attackLockTimer <= 0) {
      const accel = this.grounded ? 14 : 6;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, vx, Math.min(1, dt * accel));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, vz, Math.min(1, dt * accel));
    } else {
      this.velocity.x *= Math.pow(0.08, dt);
      this.velocity.z *= Math.pow(0.08, dt);
    }

    // Jump & double-jump
    if (input.jumpPressed) {
      if (this.grounded) {
        this.velocity.y = 10.6;
        this.grounded = false;
        this.airJumpAvailable = true;
      } else if (this.airJumpAvailable) {
        this.velocity.y = 9.4;
        this.airJumpAvailable = false;
      }
    }

    // Gravity
    this.velocity.y -= 25.0 * dt;

    // Integrate position
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    // World perimeter bounds
    const maxBound = WORLD_HALF_SIZE - 14;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -maxBound, maxBound);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -maxBound, maxBound);

    const floorY = groundHeightAt(this.position.x, this.position.z);
    if (this.position.y <= floorY) {
      this.position.y = floorY;
      this.velocity.y = 0;
      this.grounded = true;
      this.airJumpAvailable = true;
    } else if (this.position.y > floorY + 0.12) {
      this.grounded = false;
    }

    // Facing rotation
    if (lockTargetPos && this.attackLockTimer > 0) {
      const lYaw = Math.atan2(
        lockTargetPos.x - this.position.x,
        lockTargetPos.z - this.position.z,
      );
      this.yaw = lYaw;
    } else if (targetYaw !== null && this.dodgeTimer <= 0 && this.attackLockTimer <= 0) {
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 13);
    }

    // Determine animation state
    if (this.dodgeTimer > 0) {
      this.animState = 'dodge';
    } else if (this.attackLockTimer > 0) {
      // Keep active attack/cast animState
    } else if (this.hurtTimer > 0) {
      this.animState = 'hurt';
    } else if (!this.grounded) {
      this.animState = 'jump';
    } else if (isMoving) {
      this.animState = canSprint ? 'run' : 'walk';
    } else {
      this.animState = 'idle';
    }

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    const speedRatio = Math.hypot(this.velocity.x, this.velocity.z) / Math.max(1, stats.moveSpeed);
    this.rig.updateAnimation(
      dt,
      this.animState,
      this.stateTimer,
      speedRatio,
      this.shieldHp > 0 && this.infiniteBarrierTimer <= 0,
      this.ascensionTimer > 0,
      this.infiniteBarrierTimer > 0,
    );
  }
}
