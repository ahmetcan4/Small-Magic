/** Timed player buffs granted by signature abilities. Pure rules so they can be unit tested. */
export interface PlayerBuffState {
  hasteTimer: number; // Time Acceleration
  shadowFormTimer: number; // Shadow Transformation
  spiritBladeTimer: number; // Spirit Blade
}

export type PlayerBuffKind = 'haste' | 'shadow_form' | 'spirit_blade';

export const BUFF_DURATIONS: Record<PlayerBuffKind, number> = {
  haste: 8,
  shadow_form: 14,
  spirit_blade: 12,
};

export function createBuffState(): PlayerBuffState {
  return { hasteTimer: 0, shadowFormTimer: 0, spiritBladeTimer: 0 };
}

export function activateBuff(s: PlayerBuffState, kind: PlayerBuffKind, duration = BUFF_DURATIONS[kind]): void {
  if (kind === 'haste') s.hasteTimer = Math.max(s.hasteTimer, duration);
  else if (kind === 'shadow_form') s.shadowFormTimer = Math.max(s.shadowFormTimer, duration);
  else s.spiritBladeTimer = Math.max(s.spiritBladeTimer, duration);
}

export function tickBuffs(s: PlayerBuffState, dt: number): void {
  s.hasteTimer = Math.max(0, s.hasteTimer - dt);
  s.shadowFormTimer = Math.max(0, s.shadowFormTimer - dt);
  s.spiritBladeTimer = Math.max(0, s.spiritBladeTimer - dt);
}

export const moveSpeedMultiplier = (s: PlayerBuffState): number =>
  (s.hasteTimer > 0 ? 1.45 : 1) * (s.shadowFormTimer > 0 ? 1.2 : 1);

/** Haste doubles the rate at which spell cooldowns recover. */
export const cooldownRate = (s: PlayerBuffState): number => (s.hasteTimer > 0 ? 2 : 1);

export const meleeDamageMultiplier = (s: PlayerBuffState): number =>
  (s.spiritBladeTimer > 0 ? 1.6 : 1) * (s.shadowFormTimer > 0 ? 1.3 : 1);

export const meleeRadiusMultiplier = (s: PlayerBuffState): number => (s.spiritBladeTimer > 0 ? 1.4 : 1);

export const spellDamageMultiplier = (s: PlayerBuffState): number => (s.shadowFormTimer > 0 ? 1.25 : 1);

/** Shadow form conceals the player: enemies notice them from much closer. */
export const enemyDetectMultiplier = (s: PlayerBuffState): number => (s.shadowFormTimer > 0 ? 0.35 : 1);
