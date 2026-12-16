/**
 * Core domain types for Ethereal Requiem.
 * Shared across Web and Desktop (Tauri) builds.
 */

export type ElementType =
  | 'fire'
  | 'water'
  | 'ice'
  | 'lightning'
  | 'wind'
  | 'earth'
  | 'light'
  | 'darkness'
  | 'void'
  | 'arcane'
  | 'physical';

export type MagicElement = Exclude<ElementType, 'physical'>;

export type LanguageCode = 'en' | 'tr';

export type MaterialType =
  | 'wood'
  | 'stone'
  | 'metal'
  | 'glass'
  | 'ice'
  | 'water'
  | 'sand'
  | 'soil'
  | 'cloth'
  | 'crystal';

export type RegionId = 'aetheria' | 'eldoria' | 'frostveil' | 'ignareth' | 'voidlands';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';

export type ItemCategory = 'weapon' | 'armor' | 'accessory' | 'consumable' | 'material' | 'quest';

export type SpellCastType =
  | 'projectile'
  | 'aoe'
  | 'beam'
  | 'wall'
  | 'vortex'
  | 'buff'
  | 'singularity'
  | 'slash_wave'
  | 'phoenix'
  | 'domain'
  | 'afterimage'
  | 'dragon'
  | 'barrier'
  | 'ascension'
  | 'dash'
  | 'blink'
  | 'summon';

export interface SpellDefinition {
  id: string;
  name: string;
  evolvedName?: string;
  element: MagicElement;
  castType: SpellCastType;
  manaCost: number;
  cooldown: number; // seconds
  baseDamage: number;
  radius: number;
  range: number;
  speed: number;
  duration: number;
  isUltimate?: boolean;
  isAnimeSignature?: boolean;
  unlockSource?: string;
  description: string;
  evolvedDescription?: string;
  physicsForce: number; // positive = push/explode, negative = pull
  statusEffect?: StatusEffectType;
  statusDuration?: number;
}

export type CustomSpellArchetype =
  | 'projectile'
  | 'aoe'
  | 'vortex'
  | 'singularity'
  | 'beam'
  | 'slash_wave'
  | 'barrier';

export type SpellNodeKind =
  | 'element_source'
  | 'shape'
  | 'behavior'
  | 'trigger'
  | 'condition'
  | 'timer'
  | 'physics_force'
  | 'elemental_reaction'
  | 'area_effect'
  | 'explosion'
  | 'vfx'
  | 'sfx'
  | 'spell_output';

export type SpellConditionType =
  | 'target_is_wet'
  | 'target_is_burning'
  | 'target_is_frozen'
  | 'hit_wall_or_ground'
  | 'target_within_radius';

export interface SpellNodeData {
  id: string;
  kind: SpellNodeKind;
  label: string;
  x: number;
  y: number;
  params: {
    element?: MagicElement;
    shape?: CustomSpellArchetype;
    behavior?: 'homing' | 'piercing' | 'bouncing' | 'splitting' | 'chaining' | 'pulling' | 'pushing';
    trigger?: 'player_input' | 'collision' | 'timer' | 'proximity';
    condition?: SpellConditionType;
    delaySeconds?: number;
    force?: number;
    radius?: number;
    damage?: number;
    particleCount?: number;
    colorHex?: string;
    sfxKind?: string;
    reactionBonus?: number;
    igniteEnv?: boolean;
    spawnFragments?: boolean;
  };
}

export interface SpellEdgeData {
  id: string;
  fromNodeId: string;
  fromPort: 'out' | 'then' | 'else';
  toNodeId: string;
}

export interface SpellNodeGraph {
  nodes: SpellNodeData[];
  edges: SpellEdgeData[];
}

export interface SpellEvolutionBranch {
  branchId: 'a' | 'b';
  name: string;
  description: string;
  requiredResearchXp: number;
  damageMult: number;
  radiusBonus: number;
  splitCount?: number;
  forceBonus?: number;
  chainBonus?: number;
}

export interface CustomSpellData {
  formatVersion: 1;
  id: string;
  name: string;
  description: string;
  creator: string;
  element: MagicElement;
  rarity: ItemRarity;
  archetype: CustomSpellArchetype;
  components: string[];
  colorPrimary: string;
  colorSecondary: string;
  manaCost: number;
  cooldown: number;
  baseDamage: number;
  radius: number;
  duration: number;
  particleCount: number;
  physicsImpulse: number;
  physicsObjectLimit: number;
  statusEffect: StatusEffectType | 'none';
  collection: string;
  favorite: boolean;
  createdAt: string;
  nodeGraph?: SpellNodeGraph;
}

export interface SpellComboDefinition {
  id: string;
  name: string;
  elements: [MagicElement, MagicElement];
  description: string;
  bonusDamageMultiplier: number;
  radius: number;
  duration: number;
  colorHex: string;
}

export type StatusEffectType =
  | 'burning'
  | 'wet'
  | 'frozen'
  | 'shocked'
  | 'stunned'
  | 'molten'
  | 'lifted'
  | 'gravity_pulled'
  | 'time_slowed'
  | 'shielded';

export interface ItemStats {
  attackPower?: number;
  spellPower?: number;
  maxHp?: number;
  maxMana?: number;
  maxStamina?: number;
  defense?: number;
  critChance?: number; // 0..1
  manaRegen?: number;
}

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  slot?: EquipmentSlot;
  description: string;
  stats?: ItemStats;
  healHp?: number;
  restoreMana?: number;
  value: number;
  elementAffinity?: MagicElement;
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
  upgradeLevel: number; // 0 to 10 for weapons/armor
}

export interface EquippedItems {
  weapon: InventoryEntry | null;
  armor: InventoryEntry | null;
  accessory: InventoryEntry | null;
}

export interface CraftingRecipe {
  id: string;
  resultItemId: string;
  resultQuantity: number;
  ingredients: Array<{ itemId: string; quantity: number }>;
  goldCost: number;
  requiredLevel: number;
}

export interface PlayerAttributes {
  vitality: number;
  arcana: number;
  might: number;
  swiftness: number;
  ward: number;
}

export interface DerivedStats {
  maxHp: number;
  maxMana: number;
  maxStamina: number;
  attackPower: number;
  spellPower: number;
  defense: number;
  critChance: number;
  moveSpeed: number;
  manaRegen: number;
  staminaRegen: number;
}

export type EnemyClass =
  | 'shadow_stalker'
  | 'goblin_raider'
  | 'dark_knight'
  | 'fire_elemental'
  | 'ice_elemental'
  | 'void_elemental'
  | 'sky_wyvern'
  | 'arcane_beast'
  | 'training_dummy';

export type BossId = 'ignis' | 'frost_queen' | 'void_emperor';

export interface QuestObjective {
  id: string;
  description: string;
  type: 'kill' | 'collect' | 'visit' | 'boss' | 'talk' | 'destroy';
  targetId: string;
  requiredCount: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  category: 'main' | 'side' | 'collectible' | 'hidden';
  region: RegionId;
  description: string;
  giverNpcId?: string;
  objectives: QuestObjective[];
  rewards: {
    xp: number;
    gold: number;
    items?: Array<{ itemId: string; quantity: number }>;
  };
  prerequisiteQuestId?: string;
}

export interface QuestProgress {
  questId: string;
  status: 'available' | 'active' | 'completed';
  counts: Record<string, number>;
}

export interface DialogueChoice {
  text: string;
  nextNodeId?: string;
  acceptQuestId?: string;
  completeQuestId?: string;
  openShop?: boolean;
  healPlayer?: boolean;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  text: string;
  choices: DialogueChoice[];
}

export interface NpcDefinition {
  id: string;
  name: string;
  title: string;
  region: RegionId;
  position: [number, number, number];
  accentColor: string;
  rootDialogueId: string;
  dialogues: Record<string, DialogueNode>;
}

export interface RegionDefinition {
  id: RegionId;
  name: string;
  subtitle: string;
  recommendedLevel: [number, number];
  center: [number, number]; // x, z
  radius: number;
  shrinePosition: [number, number, number];
  fogColor: string;
  skyTopColor: string;
  skyBottomColor: string;
  ambientColor: string;
  description: string;
  weather: 'petals' | 'mist' | 'snow' | 'embers' | 'void_motes';
}

export type GraphicsPreset = 'low' | 'medium' | 'high' | 'ultra';

export interface GraphicsSettings {
  preset: GraphicsPreset;
  renderScale: number; // 0.5 .. 1.5
  shadows: 'off' | 'low' | 'medium' | 'high';
  particles: 'low' | 'medium' | 'high';
  viewDistance: number; // 90 .. 260
  bloom: boolean;
  fpsLimit: 0 | 30 | 60 | 120;
  vsync: boolean;
  celShading: boolean;
}

export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface GameSettings {
  graphics: GraphicsSettings;
  audio: AudioSettings;
  mouseSensitivity: number;
  invertY: boolean;
  language: LanguageCode;
  physicsQuality: 'low' | 'medium' | 'high';
  particleLimit: number;
}

export interface SaveSlotData {
  version: number;
  slotId: string;
  savedAt: string;
  playTimeSeconds: number;
  region: RegionId;
  playerPosition: [number, number, number];
  level: number;
  xp: number;
  gold: number;
  skillPoints: number;
  attributePoints: number;
  attributes: PlayerAttributes;
  hp: number;
  mana: number;
  stamina: number;
  spellLevels: Record<string, number>;
  evolvedSpells: string[];
  spellResearchXp: Record<string, number>;
  researchPoints: number;
  chosenEvolutionBranches: Record<string, 'a' | 'b'>;
  customSpells: CustomSpellData[];
  equippedSpellIds: [string, string, string, string, string]; // slots 1-5
  qSpellId: string;
  eSpellId: string;
  rUltimateId: string;
  inventory: InventoryEntry[];
  equipped: EquippedItems;
  quests: QuestProgress[];
  discoveredRegions: RegionId[];
  defeatedBosses: BossId[];
  collectedShards: string[];
  discoveredDiscoveries: string[];
  settings: GameSettings;
}

export type ActiveScreen =
  | 'loading'
  | 'menu'
  | 'playing'
  | 'paused'
  | 'character'
  | 'map'
  | 'quests'
  | 'skills'
  | 'workshop'
  | 'dialogue'
  | 'settings'
  | 'gameover'
  | 'victory';

export interface ActiveBossHud {
  id: BossId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  phase: number;
  weakness: MagicElement;
}

export interface FloatingDamageNumber {
  id: number;
  amount: number;
  element: ElementType;
  isCrit: boolean;
  isCombo?: boolean;
  screenX: number;
  screenY: number;
  ttl: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  shieldHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  skillPoints: number;
  attributePoints: number;
  region: RegionId;
  regionName: string;
  timeOfDay: number; // 0..24
  selectedSlotIndex: number; // 0..4
  equippedSpellIds: [string, string, string, string, string];
  qSpellId: string;
  eSpellId: string;
  rUltimateId: string;
  cooldowns: Record<string, number>;
  lastComboBanner: { name: string; color: string; ttl: number } | null;
  interactionPrompt: string | null;
  lockedEnemy: { name: string; hp: number; maxHp: number; level: number; element: ElementType } | null;
  activeBoss: ActiveBossHud | null;
  activeQuests: Array<{ id: string; title: string; summary: string }>;
  playerPos: [number, number, number];
  playerYaw: number;
  pointerLocked: boolean;
  rendererBackend: 'WebGL2' | 'WebGPU-Ready (WebGL2 Active)';
  fps: number;
  destructiblesBroken: number;
  enemiesDefeated: number;
  ascensionTimer: number;
  barrierTimer: number;
  domainActive: boolean;
  heldObjectName: string | null;
  language: LanguageCode;
  notifications: Array<{ id: number; text: string; tone: 'info' | 'loot' | 'level' | 'combo' }>;
}
