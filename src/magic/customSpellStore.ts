import type { CustomSpellData } from '../core/types';
import { ER_SPELL_FORMAT_VERSION, exportErSpellJson, parseAndValidateErSpell } from './customSpellSchema';

const COMMUNITY_LIBRARY_STORAGE_KEY = 'er_community_spell_library_v1';

/**
 * Curated original starter & community showcase spells in .er-spell data format.
 */
export const COMMUNITY_SHOWCASE_SPELLS: CustomSpellData[] = [
  {
    formatVersion: ER_SPELL_FORMAT_VERSION,
    id: 'custom_crimson_lotus_burst',
    name: 'Crimson Lotus Burst',
    description: 'Blossoms a radiant fire-wind shockwave that scatters nearby foes and ignites barrels.',
    creator: 'Archmage Lyra',
    element: 'fire',
    rarity: 'epic',
    archetype: 'aoe',
    components: ['Arcane Core', 'Ember Trail', 'Shockwave Emitter'],
    colorPrimary: '#f97316',
    colorSecondary: '#fde047',
    manaCost: 26,
    cooldown: 4.5,
    baseDamage: 92,
    radius: 6.5,
    duration: 1.5,
    particleCount: 95,
    physicsImpulse: 44,
    physicsObjectLimit: 10,
    statusEffect: 'burning',
    collection: 'Community Showcase',
    favorite: false,
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  {
    formatVersion: ER_SPELL_FORMAT_VERSION,
    id: 'custom_azure_horizon_slash',
    name: 'Azure Horizon Crescent',
    description: 'Projects a high-velocity frost crescent wave that chills enemies and knocks debris aside.',
    creator: 'Sora K.',
    element: 'ice',
    rarity: 'rare',
    archetype: 'slash_wave',
    components: ['Dimensional Crescent', 'Cryo Lattice'],
    colorPrimary: '#38bdf8',
    colorSecondary: '#e0f2fe',
    manaCost: 20,
    cooldown: 2.6,
    baseDamage: 68,
    radius: 4.2,
    duration: 1.6,
    particleCount: 72,
    physicsImpulse: 28,
    physicsObjectLimit: 8,
    statusEffect: 'frozen',
    collection: 'Community Showcase',
    favorite: false,
    createdAt: '2026-12-03T15:30:00.000Z',
  },
  {
    formatVersion: ER_SPELL_FORMAT_VERSION,
    id: 'custom_astral_maaelstrom',
    name: 'Zephyr Singularity',
    description: 'Draws movable boulders and enemies into a concentrated emerald-violet gravity vortex.',
    creator: 'Veyra',
    element: 'void',
    rarity: 'legendary',
    archetype: 'singularity',
    components: ['Gravitational Well', 'Tempest Vortex', 'Eclipse Ring'],
    colorPrimary: '#8b5cf6',
    colorSecondary: '#34d399',
    manaCost: 34,
    cooldown: 7.0,
    baseDamage: 84,
    radius: 9.5,
    duration: 3.4,
    particleCount: 120,
    physicsImpulse: -52,
    physicsObjectLimit: 12,
    statusEffect: 'gravity_pulled',
    collection: 'Physics Sandbox',
    favorite: true,
    createdAt: '2026-12-05T10:15:00.000Z',
  },
  {
    formatVersion: ER_SPELL_FORMAT_VERSION,
    id: 'custom_golden_aegis_pulse',
    name: 'Golden Aegis Dome',
    description: 'Projects a serene defensive light dome that slows projectiles and pushes attackers back.',
    creator: 'Paladin Ren',
    element: 'light',
    rarity: 'epic',
    archetype: 'barrier',
    components: ['Solar Barrier', 'Arcane Core'],
    colorPrimary: '#facc15',
    colorSecondary: '#fef08a',
    manaCost: 28,
    cooldown: 8.0,
    baseDamage: 42,
    radius: 5.5,
    duration: 6.0,
    particleCount: 80,
    physicsImpulse: 24,
    physicsObjectLimit: 6,
    statusEffect: 'shielded',
    collection: 'Boss Breakers',
    favorite: false,
    createdAt: '2026-12-08T09:00:00.000Z',
  },
];

export function loadPersistedCustomLibrary(): CustomSpellData[] {
  try {
    const raw = localStorage.getItem(COMMUNITY_LIBRARY_STORAGE_KEY);
    if (!raw) return structuredClone(COMMUNITY_SHOWCASE_SPELLS.slice(0, 2));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Never trust storage: re-validate every spell through the same pipeline as .er-spell imports.
      const valid: CustomSpellData[] = [];
      for (const item of parsed.slice(0, 200)) {
        const res = parseAndValidateErSpell(JSON.stringify(item));
        if (res.ok && res.spell) valid.push(res.spell);
      }
      return valid;
    }
  } catch {
    // ignore storage errors
  }
  return structuredClone(COMMUNITY_SHOWCASE_SPELLS.slice(0, 2));
}

export function savePersistedCustomLibrary(spells: CustomSpellData[]): void {
  try {
    localStorage.setItem(COMMUNITY_LIBRARY_STORAGE_KEY, JSON.stringify(spells));
  } catch {
    // ignore
  }
}

export function downloadErSpellFile(spell: CustomSpellData): void {
  const json = exportErSpellJson(spell);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = spell.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-spell';
  a.href = url;
  a.download = `${slug}.er-spell`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
