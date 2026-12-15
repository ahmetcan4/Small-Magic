import type { RegionDefinition, RegionId } from '../core/types';

export const REGIONS: Record<RegionId, RegionDefinition> = {
  aetheria: {
    id: 'aetheria',
    name: 'Aetheria',
    subtitle: 'Citadel of Starlight',
    recommendedLevel: [1, 12],
    center: [0, 0],
    radius: 58,
    shrinePosition: [0, 0, -14],
    fogColor: '#88b4dc',
    skyTopColor: '#254a8a',
    skyBottomColor: '#b8d8f8',
    ambientColor: '#dbeafe',
    description:
      'The luminous royal capital of sky-bridges, sakura-trimmed shrines, and arcane academies where Astra begins her journey.',
    weather: 'petals',
  },
  eldoria: {
    id: 'eldoria',
    name: 'Eldoria',
    subtitle: 'Whispering Emerald Wilds',
    recommendedLevel: [10, 28],
    center: [-92, -16],
    radius: 56,
    shrinePosition: [-74, 0, -10],
    fogColor: '#4c7c6c',
    skyTopColor: '#1b4744',
    skyBottomColor: '#8dc4a4',
    ambientColor: '#bbf7d0',
    description:
      'An ancient enchanted forest concealing mossy ziggurats, luminous mana flora, and roaming arcane beasts.',
    weather: 'mist',
  },
  frostveil: {
    id: 'frostveil',
    name: 'Frostveil',
    subtitle: 'Glacial Crown Peaks',
    recommendedLevel: [25, 48],
    center: [0, -106],
    radius: 56,
    shrinePosition: [0, 0, -78],
    fogColor: '#9dc4e4',
    skyTopColor: '#1e3a5f',
    skyBottomColor: '#d9eeff',
    ambientColor: '#e0f2fe',
    description:
      'Frozen highlands housing a conductive glacial lake, crystalline spires, and the Frost Queen Seraphina.',
    weather: 'snow',
  },
  ignareth: {
    id: 'ignareth',
    name: 'Ignareth',
    subtitle: 'Ashen Caldera of Ember',
    recommendedLevel: [45, 72],
    center: [94, -14],
    radius: 56,
    shrinePosition: [74, 0, -10],
    fogColor: '#663128',
    skyTopColor: '#2d1215',
    skyBottomColor: '#b84a2c',
    ambientColor: '#fed7aa',
    description:
      'Volcanic badlands laced with magma rivers, explosive brimstone deposits, and the lair of Ancient Dragon Ignis.',
    weather: 'embers',
  },
  voidlands: {
    id: 'voidlands',
    name: 'Voidlands',
    subtitle: 'Shattered Astral Abyss',
    recommendedLevel: [70, 100],
    center: [88, -108],
    radius: 54,
    shrinePosition: [66, 0, -84],
    fogColor: '#24143c',
    skyTopColor: '#0c051a',
    skyBottomColor: '#4a237a',
    ambientColor: '#ddd6fe',
    description:
      'Gravity-warped floating obsidian islands suspended above the abyss, ruled by the Void Emperor Malakor.',
    weather: 'void_motes',
  },
};

export const REGION_LIST: RegionDefinition[] = [
  REGIONS.aetheria,
  REGIONS.eldoria,
  REGIONS.frostveil,
  REGIONS.ignareth,
  REGIONS.voidlands,
];

export interface ShardLocation {
  id: string;
  region: RegionId;
  position: [number, number, number];
  label: string;
}

export const WORLD_SHARDS: ShardLocation[] = [
  { id: 'shard_aetheria_1', region: 'aetheria', position: [18, 0, 18], label: 'Sanctuary Terrace Shard' },
  { id: 'shard_aetheria_2', region: 'aetheria', position: [-22, 0, -24], label: 'Bell Pavilion Shard' },
  { id: 'shard_eldoria_1', region: 'eldoria', position: [-96, 0, -26], label: 'Moss Ziggurat Shard' },
  { id: 'shard_eldoria_2', region: 'eldoria', position: [-112, 0, 8], label: 'Elder Grove Shard' },
  { id: 'shard_frostveil_1', region: 'frostveil', position: [-22, 0, -102], label: 'Frozen Mirror Shard' },
  { id: 'shard_frostveil_2', region: 'frostveil', position: [24, 0, -118], label: 'Glacier Spire Shard' },
  { id: 'shard_ignareth_1', region: 'ignareth', position: [96, 0, 14], label: 'Obsidian Ridge Shard' },
  { id: 'shard_ignareth_2', region: 'ignareth', position: [115, 0, -28], label: 'Caldera Rim Shard' },
  { id: 'shard_voidlands_1', region: 'voidlands', position: [74, 0, -114], label: 'Floating Arch Shard' },
  { id: 'shard_voidlands_2', region: 'voidlands', position: [106, 0, -96], label: 'Abyssal Altar Shard' },
];
