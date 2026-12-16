import type { SpellDefinition } from '../core/types';

/** Arcane: a modifier element. Bolts ignore resistance and detonate statuses; Surge amplifies the next casts. */
export const ARCANE_SPELLS: Record<string, SpellDefinition> = {
  arcane_bolt: {
    id: 'arcane_bolt',
    name: 'Arcane Bolt',
    element: 'arcane',
    castType: 'projectile',
    manaCost: 14,
    cooldown: 1.2,
    baseDamage: 40,
    radius: 2.4,
    range: 36,
    speed: 34,
    duration: 1.6,
    physicsForce: 22,
    description:
      'A raw mana bolt that ignores elemental resistance and detonates wet, burning, frozen, shocked or stunned targets for +30% damage per status.',
  },
  arcane_surge: {
    id: 'arcane_surge',
    name: 'Arcane Surge',
    element: 'arcane',
    castType: 'buff',
    manaCost: 30,
    cooldown: 14,
    baseDamage: 0,
    radius: 0,
    range: 0,
    speed: 0,
    duration: 10,
    physicsForce: 0,
    description:
      'Charges your mana: your next 3 spells within 10 seconds deal +60% damage and have +25% area of effect.',
  },
};
