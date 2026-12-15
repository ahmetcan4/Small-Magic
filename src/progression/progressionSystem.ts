import { MAX_LEVEL } from '../core/constants';
import type { DerivedStats, EquippedItems, PlayerAttributes } from '../core/types';
import { getEquipmentStats } from '../inventory/inventorySystem';

export function getXpToNextLevel(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return Math.round(100 * Math.pow(level, 1.45) + level * 45);
}

export function createDefaultAttributes(): PlayerAttributes {
  return {
    vitality: 5,
    arcana: 6,
    might: 5,
    swiftness: 5,
    ward: 4,
  };
}

export function computeDerivedStats(
  level: number,
  attributes: PlayerAttributes,
  equipped: EquippedItems,
): DerivedStats {
  const equipBonus = getEquipmentStats(equipped);

  const maxHp =
    150 +
    (level - 1) * 18 +
    attributes.vitality * 16 +
    (equipBonus.maxHp ?? 0);
  const maxMana =
    120 +
    (level - 1) * 10 +
    attributes.arcana * 12 +
    (equipBonus.maxMana ?? 0);
  const maxStamina =
    100 +
    attributes.swiftness * 6 +
    (equipBonus.maxStamina ?? 0);

  const attackPower =
    18 +
    (level - 1) * 3 +
    attributes.might * 3.5 +
    (equipBonus.attackPower ?? 0);
  const spellPower =
    20 +
    (level - 1) * 3.5 +
    attributes.arcana * 4 +
    (equipBonus.spellPower ?? 0);
  const defense =
    8 +
    (level - 1) * 2 +
    attributes.ward * 3 +
    (equipBonus.defense ?? 0);
  const critChance = Math.min(
    0.75,
    0.08 + attributes.swiftness * 0.008 + (equipBonus.critChance ?? 0),
  );
  const moveSpeed = Math.min(14, 7.6 + attributes.swiftness * 0.14);
  const manaRegen = 6.5 + attributes.arcana * 0.45 + (equipBonus.manaRegen ?? 0);
  const staminaRegen = 18 + attributes.swiftness * 0.8;

  return {
    maxHp: Math.round(maxHp),
    maxMana: Math.round(maxMana),
    maxStamina: Math.round(maxStamina),
    attackPower: Math.round(attackPower),
    spellPower: Math.round(spellPower),
    defense: Math.round(defense),
    critChance,
    moveSpeed,
    manaRegen,
    staminaRegen,
  };
}

export interface LevelUpResult {
  newLevel: number;
  newXp: number;
  levelsGained: number;
  skillPointsGained: number;
  attributePointsGained: number;
}

export function applyXpReward(
  currentLevel: number,
  currentXp: number,
  xpGain: number,
): LevelUpResult {
  let level = currentLevel;
  let xp = currentXp + Math.max(0, Math.round(xpGain));
  let levelsGained = 0;
  let skillPointsGained = 0;
  let attributePointsGained = 0;

  while (level < MAX_LEVEL) {
    const needed = getXpToNextLevel(level);
    if (xp < needed) break;
    xp -= needed;
    level += 1;
    levelsGained += 1;
    skillPointsGained += 1;
    attributePointsGained += 3;
  }

  if (level >= MAX_LEVEL) {
    xp = 0;
  }

  return {
    newLevel: level,
    newXp: xp,
    levelsGained,
    skillPointsGained,
    attributePointsGained,
  };
}
