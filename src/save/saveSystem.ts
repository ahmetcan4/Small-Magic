import { DEFAULT_SETTINGS, SAVE_VERSION } from '../core/constants';
import type { GameSettings, SaveSlotData } from '../core/types';
import { createDefaultAttributes } from '../progression/progressionSystem';
import { createInitialQuestProgress } from '../quests/questSystem';
import { ANIME_INSPIRED_SPELLS } from '../magic/animeSpells';
import { loadPersistedCustomLibrary } from '../magic/customSpellStore';

const DB_NAME = 'ethereal_requiem_db';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const SETTINGS_KEY = 'ethereal_requiem_settings_v1';

export function createNewGameSave(slotId = 'slot_1', settings?: GameSettings): SaveSlotData {
  const animeLevels: Record<string, number> = {};
  for (const id of Object.keys(ANIME_INSPIRED_SPELLS)) {
    animeLevels[id] = 1;
  }

  return {
    version: SAVE_VERSION,
    slotId,
    savedAt: new Date().toISOString(),
    playTimeSeconds: 0,
    region: 'aetheria',
    playerPosition: [0, 0.2, 4],
    level: 1,
    xp: 0,
    gold: 150,
    skillPoints: 2,
    attributePoints: 3,
    attributes: createDefaultAttributes(),
    hp: 270,
    mana: 210,
    stamina: 130,
    spellLevels: {
      fireball: 1,
      ice_lance: 1,
      lightning_bolt: 1,
      tornado: 1,
      black_hole: 1,
      sanctuary_heal: 1,
      meteor: 1,
      flame_wave: 1,
      ice_wall: 1,
      glacial_spikes: 1,
      chain_lightning: 1,
      thunderstorm: 1,
      wind_blade: 1,
      wind_surge: 1,
      light_beam: 1,
      holy_nova: 1,
      shadow_orb: 1,
      shadow_eruption: 1,
      chrono_rift: 1,
      reality_collapse: 1,
      aqua_jet: 1,
      tidal_wave: 1,
      stone_bastion: 1,
      seismic_quake: 1,
      arcane_bolt: 1,
      arcane_surge: 1,
      crimson_rend: 1,
      spirit_blade: 1,
      lightning_dash: 1,
      spatial_blink: 1,
      time_acceleration: 1,
      shadow_transformation: 1,
      shadow_summons: 1,
      ...animeLevels,
    },
    evolvedSpells: [],
    spellResearchXp: {},
    researchPoints: 2,
    chosenEvolutionBranches: {},
    customSpells: loadPersistedCustomLibrary(),
    equippedSpellIds: ['void_sever', 'astral_singularity', 'crimson_phoenix', 'heavens_thunder', 'absolute_zero'],
    qSpellId: 'void_sever',
    eSpellId: 'eclipse_dominion',
    rUltimateId: 'soul_ascension',
    inventory: [
      { itemId: 'potion_hp_small', quantity: 4, upgradeLevel: 0 },
      { itemId: 'potion_mana_small', quantity: 3, upgradeLevel: 0 },
      { itemId: 'mat_starlight_ore', quantity: 2, upgradeLevel: 0 },
    ],
    equipped: {
      weapon: { itemId: 'weapon_astral_blade', quantity: 1, upgradeLevel: 0 },
      armor: { itemId: 'armor_starlight_vest', quantity: 1, upgradeLevel: 0 },
      accessory: null,
    },
    quests: createInitialQuestProgress(),
    discoveredRegions: ['aetheria'],
    defeatedBosses: [],
    collectedShards: [],
    discoveredDiscoveries: [],
    settings: settings ?? structuredClone(DEFAULT_SETTINGS),
  };
}

export function serializeSaveData(data: SaveSlotData): string {
  return JSON.stringify(data);
}

export function deserializeSaveData(raw: string): SaveSlotData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SaveSlotData>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.version !== 'number') {
      return null;
    }
    const base = createNewGameSave(parsed.slotId ?? 'slot_1');
    return {
      ...base,
      ...parsed,
      spellLevels: { ...base.spellLevels, ...(parsed.spellLevels ?? {}) },
      evolvedSpells: Array.isArray(parsed.evolvedSpells) ? parsed.evolvedSpells : [],
      spellResearchXp: { ...base.spellResearchXp, ...(parsed.spellResearchXp ?? {}) },
      researchPoints: typeof parsed.researchPoints === 'number' ? parsed.researchPoints : base.researchPoints,
      chosenEvolutionBranches: {
        ...base.chosenEvolutionBranches,
        ...(parsed.chosenEvolutionBranches ?? {}),
      },
      customSpells: Array.isArray(parsed.customSpells) ? parsed.customSpells : base.customSpells,
      discoveredDiscoveries: Array.isArray(parsed.discoveredDiscoveries)
        ? parsed.discoveredDiscoveries
        : [],
      attributes: { ...base.attributes, ...(parsed.attributes ?? {}) },
      equipped: { ...base.equipped, ...(parsed.equipped ?? {}) },
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        graphics: { ...base.settings.graphics, ...(parsed.settings?.graphics ?? {}) },
        audio: { ...base.settings.audio, ...(parsed.settings?.audio ?? {}) },
      },
      version: SAVE_VERSION,
    };
  } catch {
    return null;
  }
}

function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return null;
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES, { keyPath: 'slotId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveGameSlot(data: SaveSlotData): Promise<void> {
  const stamped: SaveSlotData = { ...data, savedAt: new Date().toISOString() };

  // Desktop Tauri filesystem persistence
  if (isTauriEnvironment()) {
    try {
      const tauriWindow = window as unknown as {
        __TAURI_INTERNALS__: { invoke: (cmd: string, args: Record<string, unknown>) => Promise<unknown> };
      };
      await tauriWindow.__TAURI_INTERNALS__.invoke('save_game_slot', {
        slotId: stamped.slotId,
        payload: serializeSaveData(stamped),
      });
      return;
    } catch {
      // Fall through to browser storage
    }
  }

  const db = await openDatabase();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_SAVES, 'readwrite');
      tx.objectStore(STORE_SAVES).put(stamped);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  }

  try {
    localStorage.setItem(`er_save_${stamped.slotId}`, serializeSaveData(stamped));
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadGameSlot(slotId: string): Promise<SaveSlotData | null> {
  if (isTauriEnvironment()) {
    try {
      const tauriWindow = window as unknown as {
        __TAURI_INTERNALS__: { invoke: (cmd: string, args: Record<string, unknown>) => Promise<string | null> };
      };
      const raw = await tauriWindow.__TAURI_INTERNALS__.invoke('load_game_slot', { slotId });
      if (raw) return deserializeSaveData(raw);
    } catch {
      // Fall through
    }
  }

  const db = await openDatabase();
  if (db) {
    const found = await new Promise<SaveSlotData | null>((resolve) => {
      const tx = db.transaction(STORE_SAVES, 'readonly');
      const req = tx.objectStore(STORE_SAVES).get(slotId);
      req.onsuccess = () => resolve((req.result as SaveSlotData | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
    db.close();
    if (found) return deserializeSaveData(JSON.stringify(found));
  }

  try {
    const raw = localStorage.getItem(`er_save_${slotId}`);
    return raw ? deserializeSaveData(raw) : null;
  } catch {
    return null;
  }
}

export async function listAllSaveSlots(): Promise<Record<string, SaveSlotData | null>> {
  const slots = ['autosave', 'slot_1', 'slot_2', 'slot_3'];
  const result: Record<string, SaveSlotData | null> = {};
  for (const id of slots) {
    result[id] = await loadGameSlot(id);
  }
  return result;
}

export function saveSettingsLocally(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadSettingsLocally(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      graphics: { ...DEFAULT_SETTINGS.graphics, ...(parsed.graphics ?? {}) },
      audio: { ...DEFAULT_SETTINGS.audio, ...(parsed.audio ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}
