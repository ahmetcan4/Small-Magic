import type { ElementType } from '../core/types';

/** Mutable elemental status timers carried by any damageable target. */
export interface ElementalState {
  wetTimer: number;
  burnTimer: number;
  freezeTimer: number;
  shockTimer: number;
  stunTimer: number;
}

export interface ReactionResult {
  /** Multiplier applied on top of weakness/resistance. */
  multiplier: number;
  /** Short label for the HUD when a notable reaction fired. */
  reaction: string | null;
}

export const ARCANE_OVERLOAD_PER_STATUS = 0.3;
export const ARCANE_OVERLOAD_MAX_STACKS = 4;

export function countActiveStatuses(s: ElementalState): number {
  return (
    (s.wetTimer > 0 ? 1 : 0) +
    (s.burnTimer > 0 ? 1 : 0) +
    (s.freezeTimer > 0 ? 1 : 0) +
    (s.shockTimer > 0 ? 1 : 0) +
    (s.stunTimer > 0 ? 1 : 0)
  );
}

/**
 * Applies the elemental interaction of `element` hitting a target in state `s`.
 * Mutates `s` and returns the damage multiplier. Pure game rule: no rendering.
 */
export function applyElementalReaction(
  s: ElementalState,
  element: ElementType,
  statusDuration: number,
  baseMultiplier: number,
): ReactionResult {
  let mult = baseMultiplier;
  let reaction: string | null = null;

  switch (element) {
    case 'water':
      s.wetTimer = Math.max(s.wetTimer, Math.max(6, statusDuration));
      s.burnTimer = 0;
      break;
    case 'fire':
      if (s.freezeTimer > 0) {
        s.freezeTimer = 0;
        s.wetTimer = Math.max(s.wetTimer, 3);
        mult *= 1.25;
        reaction = 'Thaw';
      } else if (s.wetTimer > 0) {
        s.wetTimer = 0;
        mult *= 0.85;
        reaction = 'Steam';
      }
      break;
    case 'ice':
      if (s.wetTimer > 0) {
        s.wetTimer = 0;
        s.freezeTimer = Math.max(s.freezeTimer, 5);
        mult *= 1.35;
        reaction = 'Flash Freeze';
      }
      break;
    case 'lightning':
      if (s.wetTimer > 0) {
        mult *= 1.45;
        s.shockTimer = Math.max(s.shockTimer, 4);
        reaction = 'Conduction';
      }
      break;
    case 'wind':
      if (s.burnTimer > 0) {
        s.burnTimer += 2;
        mult *= 1.1;
        reaction = 'Fanned Flames';
      } else if (s.wetTimer > 0) {
        s.wetTimer = Math.max(0, s.wetTimer - 3);
      }
      break;
    case 'earth':
      if (s.freezeTimer > 0) {
        s.freezeTimer = 0;
        mult *= 1.6;
        reaction = 'Shatter';
      } else if (s.stunTimer > 0) {
        mult *= 1.2;
      }
      break;
    case 'arcane': {
      // Arcane ignores resistance (never below neutral) and detonates active statuses.
      mult = Math.max(1, mult);
      const stacks = Math.min(ARCANE_OVERLOAD_MAX_STACKS, countActiveStatuses(s));
      if (stacks > 0) {
        mult *= 1 + ARCANE_OVERLOAD_PER_STATUS * stacks;
        s.wetTimer = 0;
        s.burnTimer = 0;
        s.freezeTimer = 0;
        s.shockTimer = 0;
        s.stunTimer = 0;
        reaction = `Arcane Overload x${stacks}`;
      }
      break;
    }
    default:
      break;
  }

  return { multiplier: mult, reaction };
}

/** Arcane Surge amplifier: stacks of charged casts that boost the next spells. */
export interface ArcaneAmplifier {
  charges: number;
  expiresAt: number;
}

export const ARCANE_SURGE_DAMAGE_MULT = 1.6;
export const ARCANE_SURGE_RADIUS_MULT = 1.25;
export const ARCANE_SURGE_CHARGES = 3;
export const ARCANE_SURGE_DURATION = 10;

export function consumeArcaneCharge(
  amp: ArcaneAmplifier,
  now: number,
): { damageMult: number; radiusMult: number } {
  if (amp.charges <= 0 || now >= amp.expiresAt) {
    amp.charges = 0;
    return { damageMult: 1, radiusMult: 1 };
  }
  amp.charges -= 1;
  return { damageMult: ARCANE_SURGE_DAMAGE_MULT, radiusMult: ARCANE_SURGE_RADIUS_MULT };
}
