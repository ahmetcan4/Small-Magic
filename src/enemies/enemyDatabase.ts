import type { ElementType, EnemyClass, MagicElement, RegionId } from '../core/types';

export interface EnemyArchetype {
  cls: EnemyClass;
  name: string;
  element: ElementType;
  weakness: MagicElement;
  resistance: MagicElement;
  baseHp: number;
  baseDamage: number;
  moveSpeed: number;
  attackRange: number;
  detectRange: number;
  xpReward: number;
  goldReward: number;
  isFlying?: boolean;
  canDodge?: boolean;
  isElite?: boolean;
  lootItemIds: string[];
}

export const ENEMY_ARCHETYPES: Record<EnemyClass, EnemyArchetype> = {
  goblin_raider: {
    cls: 'goblin_raider',
    name: 'Goblin Raider',
    element: 'physical',
    weakness: 'fire',
    resistance: 'wind',
    baseHp: 95,
    baseDamage: 12,
    moveSpeed: 5.2,
    attackRange: 2.3,
    detectRange: 18,
    xpReward: 42,
    goldReward: 18,
    lootItemIds: ['potion_hp_small', 'mat_starlight_ore'],
  },
  shadow_stalker: {
    cls: 'shadow_stalker',
    name: 'Shadow Stalker',
    element: 'darkness',
    weakness: 'light',
    resistance: 'darkness',
    baseHp: 120,
    baseDamage: 16,
    moveSpeed: 6.4,
    attackRange: 2.4,
    detectRange: 21,
    xpReward: 58,
    goldReward: 25,
    canDodge: true,
    lootItemIds: ['potion_mana_small', 'mat_void_essence'],
  },
  arcane_beast: {
    cls: 'arcane_beast',
    name: 'Eldorian Wolf',
    element: 'wind',
    weakness: 'fire',
    resistance: 'wind',
    baseHp: 155,
    baseDamage: 20,
    moveSpeed: 6.8,
    attackRange: 2.6,
    detectRange: 22,
    xpReward: 74,
    goldReward: 32,
    canDodge: true,
    lootItemIds: ['mat_starlight_ore', 'potion_hp_small'],
  },
  dark_knight: {
    cls: 'dark_knight',
    name: 'Obsidian Knight',
    element: 'darkness',
    weakness: 'light',
    resistance: 'fire',
    baseHp: 260,
    baseDamage: 26,
    moveSpeed: 4.5,
    attackRange: 2.9,
    detectRange: 22,
    xpReward: 125,
    goldReward: 55,
    isElite: true,
    lootItemIds: ['armor_knight_plate', 'potion_elixir', 'mat_void_essence'],
  },
  ice_elemental: {
    cls: 'ice_elemental',
    name: 'Cryo Wraith',
    element: 'ice',
    weakness: 'fire',
    resistance: 'ice',
    baseHp: 210,
    baseDamage: 24,
    moveSpeed: 4.8,
    attackRange: 8.5,
    detectRange: 23,
    xpReward: 115,
    goldReward: 48,
    isFlying: true,
    lootItemIds: ['mat_frost_shard', 'potion_mana_small'],
  },
  fire_elemental: {
    cls: 'fire_elemental',
    name: 'Cinder Golem',
    element: 'fire',
    weakness: 'ice',
    resistance: 'fire',
    baseHp: 290,
    baseDamage: 32,
    moveSpeed: 4.2,
    attackRange: 3.1,
    detectRange: 23,
    xpReward: 165,
    goldReward: 72,
    isElite: true,
    lootItemIds: ['mat_ember_core', 'potion_elixir'],
  },
  sky_wyvern: {
    cls: 'sky_wyvern',
    name: 'Tempest Wyvern',
    element: 'wind',
    weakness: 'lightning',
    resistance: 'wind',
    baseHp: 240,
    baseDamage: 28,
    moveSpeed: 6.6,
    attackRange: 9.0,
    detectRange: 25,
    xpReward: 155,
    goldReward: 68,
    isFlying: true,
    lootItemIds: ['mat_ember_core', 'mat_frost_shard'],
  },
  void_elemental: {
    cls: 'void_elemental',
    name: 'Void Sentinel',
    element: 'void',
    weakness: 'light',
    resistance: 'void',
    baseHp: 380,
    baseDamage: 38,
    moveSpeed: 5.0,
    attackRange: 4.0,
    detectRange: 25,
    xpReward: 240,
    goldReward: 110,
    isElite: true,
    isFlying: true,
    lootItemIds: ['mat_void_essence', 'potion_elixir'],
  },
};

export interface EnemySpawnPoint {
  id: string;
  cls: EnemyClass;
  region: RegionId;
  level: number;
  x: number;
  z: number;
}

export const WORLD_ENEMY_SPAWNS: EnemySpawnPoint[] = [
  // Aetheria outskirts (starter combat sandbox)
  { id: 'en_ae_1', cls: 'goblin_raider', region: 'aetheria', level: 2, x: -24, z: 12 },
  { id: 'en_ae_2', cls: 'goblin_raider', region: 'aetheria', level: 3, x: 24, z: 10 },
  { id: 'en_ae_3', cls: 'shadow_stalker', region: 'aetheria', level: 5, x: -20, z: -22 },
  { id: 'en_ae_4', cls: 'shadow_stalker', region: 'aetheria', level: 6, x: 22, z: -20 },

  // Eldoria forest
  { id: 'en_el_1', cls: 'goblin_raider', region: 'eldoria', level: 10, x: -72, z: -4 },
  { id: 'en_el_2', cls: 'arcane_beast', region: 'eldoria', level: 14, x: -86, z: -28 },
  { id: 'en_el_3', cls: 'arcane_beast', region: 'eldoria', level: 16, x: -102, z: -10 },
  { id: 'en_el_4', cls: 'dark_knight', region: 'eldoria', level: 20, x: -95, z: -18 },

  // Frostveil glacial highlands
  { id: 'en_fr_1', cls: 'ice_elemental', region: 'frostveil', level: 26, x: -14, z: -82 },
  { id: 'en_fr_2', cls: 'ice_elemental', region: 'frostveil', level: 30, x: 14, z: -88 },
  { id: 'en_fr_3', cls: 'sky_wyvern', region: 'frostveil', level: 34, x: -22, z: -104 },

  // Ignareth volcanic caldera
  { id: 'en_ig_1', cls: 'fire_elemental', region: 'ignareth', level: 46, x: 76, z: -2 },
  { id: 'en_ig_2', cls: 'fire_elemental', region: 'ignareth', level: 50, x: 88, z: -24 },
  { id: 'en_ig_3', cls: 'sky_wyvern', region: 'ignareth', level: 52, x: 106, z: -4 },

  // Voidlands
  { id: 'en_vo_1', cls: 'dark_knight', region: 'voidlands', level: 68, x: 72, z: -90 },
  { id: 'en_vo_2', cls: 'void_elemental', region: 'voidlands', level: 74, x: 96, z: -92 },
  { id: 'en_vo_3', cls: 'void_elemental', region: 'voidlands', level: 78, x: 78, z: -112 },
];

export function computeElementalMultiplier(
  attackElement: ElementType,
  weakness: MagicElement,
  resistance: MagicElement,
): number {
  if (attackElement === weakness) return 1.55;
  if (attackElement === resistance) return 0.65;
  return 1.0;
}
