import type {
  ElementType,
  GameSettings,
  GraphicsPreset,
  GraphicsSettings,
  ItemRarity,
  MagicElement,
} from './types';

export const GAME_VERSION = '1.0.0';
export const SAVE_VERSION = 2;
export const MAX_LEVEL = 100;

export const ELEMENT_COLORS: Record<ElementType, { primary: string; glow: string; label: string }> = {
  fire: { primary: '#f97316', glow: '#fb923c', label: 'Fire' },
  water: { primary: '#0ea5e9', glow: '#38bdf8', label: 'Water' },
  ice: { primary: '#38bdf8', glow: '#bae6fd', label: 'Ice' },
  lightning: { primary: '#facc15', glow: '#fde047', label: 'Lightning' },
  wind: { primary: '#34d399', glow: '#6ee7b7', label: 'Wind' },
  earth: { primary: '#a16207', glow: '#d97706', label: 'Earth' },
  light: { primary: '#fef08a', glow: '#fde68a', label: 'Light' },
  darkness: { primary: '#9333ea', glow: '#c084fc', label: 'Darkness' },
  void: { primary: '#7c3aed', glow: '#a78bfa', label: 'Void' },
  arcane: { primary: '#d946ef', glow: '#f0abfc', label: 'Arcane' },
  physical: { primary: '#e2e8f0', glow: '#cbd5e1', label: 'Physical' },
};

export const RARITY_STYLES: Record<ItemRarity, { color: string; border: string; bg: string; label: string }> = {
  common: { color: '#cbd5e1', border: 'rgba(148,163,184,0.35)', bg: 'rgba(30,41,59,0.75)', label: 'Common' },
  rare: { color: '#60a5fa', border: 'rgba(59,130,246,0.55)', bg: 'rgba(23,37,84,0.65)', label: 'Rare' },
  epic: { color: '#c084fc', border: 'rgba(168,85,247,0.65)', bg: 'rgba(59,7,100,0.6)', label: 'Epic' },
  legendary: { color: '#fbbf24', border: 'rgba(245,158,11,0.75)', bg: 'rgba(69,26,3,0.65)', label: 'Legendary' },
  mythic: { color: '#fb7185', border: 'rgba(244,63,94,0.85)', bg: 'rgba(76,5,25,0.7)', label: 'Mythic' },
};

export const GRAPHICS_PRESETS: Record<GraphicsPreset, GraphicsSettings> = {
  low: {
    preset: 'low',
    renderScale: 0.75,
    shadows: 'off',
    particles: 'low',
    viewDistance: 120,
    bloom: false,
    fpsLimit: 30,
    vsync: true,
    celShading: true,
  },
  medium: {
    preset: 'medium',
    renderScale: 1.0,
    shadows: 'low',
    particles: 'medium',
    viewDistance: 170,
    bloom: true,
    fpsLimit: 60,
    vsync: true,
    celShading: true,
  },
  high: {
    preset: 'high',
    renderScale: 1.0,
    shadows: 'medium',
    particles: 'high',
    viewDistance: 220,
    bloom: true,
    fpsLimit: 60,
    vsync: true,
    celShading: true,
  },
  ultra: {
    preset: 'ultra',
    renderScale: 1.25,
    shadows: 'high',
    particles: 'high',
    viewDistance: 260,
    bloom: true,
    fpsLimit: 120,
    vsync: true,
    celShading: true,
  },
};

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: { ...GRAPHICS_PRESETS.medium },
  audio: {
    masterVolume: 0.7,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    muted: false,
  },
  mouseSensitivity: 1.0,
  invertY: false,
  language: 'en',
  physicsQuality: 'high',
  particleLimit: 180,
};

export const MAGIC_ELEMENTS: MagicElement[] = [
  'fire',
  'water',
  'ice',
  'lightning',
  'wind',
  'earth',
  'light',
  'darkness',
  'void',
  'arcane',
];
