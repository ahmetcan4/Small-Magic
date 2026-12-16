// Balanced PvP Duel Spells & Loadout Kits.
// Every spell is a real Small Magic spell with its real painted medallion, 3D visuals, and tuned 1v1 PvP balance.
// Aegis Ward (Right click) & Dash (Shift) are universal duel fundamentals; 4 slots customize your build:
//   Primary (Left click) · Utility (F) · Heavy (Q / Middle click) · Control (E)
// Pure data & storage helpers (Node-testable, zero DOM/Three dependencies).

const STORAGE_KEY = 'small-magic.duel-kit';

export const DUEL_SLOTS = [
  { id: 'primary', name: 'Primary', hint: 'Left click', pad: 'r1' },
  { id: 'utility', name: 'Utility', hint: 'F', pad: 'west', bind: 'wall' },
  { id: 'heavy', name: 'Heavy', hint: 'Q or middle click', also: 'middle click', pad: 'north', bind: 'drop' },
  { id: 'control', name: 'Control', hint: 'E', pad: 'l1', bind: 'allyAttack' },
];

/**
 * Every PvP-balanced spell available in Duel, grouped by slot.
 * Tuned around 100 HP rounds with crisp telegraphs, real counterplay, and genuine parity with Classic.
 */
export const PVP_SPELLS = {
  // ---- PRIMARY (Left Click) ----
  fire: {
    id: 'fire', slot: 'primary', name: 'Fire & Lightning', art: '1', c: '#ff9a3c',
    summary: 'Tap for lightning: instant, 8 damage, and it interrupts. Hold to charge a fireball: 16 to 36 damage.',
    counter: 'Ward can send the fireball back. Stone Wall stops both.',
  },
  vermilion: {
    id: 'vermilion', slot: 'primary', name: 'Vermilion', art: 'vermilion', c: '#ff4632',
    summary: 'Seven homing orbs, fired fast. 7 damage each, then a 2.1 s reload.',
    counter: 'Dash to shake them off. Ward and Wind Gust can send them back.',
    clip: 7, every: 0.18, reload: 2.1, speed: 38, steer: 4.6, lockRad: 0.42, damage: 7, r: 0.32, lasts: 2.4,
  },
  constellation: {
    id: 'constellation', slot: 'primary', name: 'Constellation', art: 'constellation', c: '#c9a8ff',
    summary: 'Tap for two quick star bolts. Hold for up to six homing ones, 8 damage each.',
    counter: 'Hit the caster while they charge. Ward blocks the stars, and Wind Gust sends them back.',
    tapHold: 0.22, fullHold: 0.85, bolts: [2, 6], speed: 44, steer: 4.5, damage: 8, everyTap: 1.1, everyFull: 2.0, stagger: 0.12, broken: 0.7, r: 0.26, lasts: 2.2,
  },

  // ---- UTILITY (F) ----
  wall: {
    id: 'wall', slot: 'utility', name: 'Stone Wall', art: 'wall', c: '#f0bd62',
    summary: 'A stone wall with 90 health. It stops bolts, lightning, frost and Cleave. 7 s recharge.',
    counter: "Explosion and Zeus's Spear break it in one hit. Cleave and Earth Pillars chip it.",
  },
  wind: {
    id: 'wind', slot: 'utility', name: 'Wind Gust', art: '3', c: '#a8ffd8',
    summary: 'A short, wide gust that knocks them back, returns their bolts and breaks frost. 8 damage, 7.5 s recharge.',
    counter: 'It only reaches 11 m. Keep your distance, or bait it out, then use your big spell.',
    reach: 11, halfAngle: 0.62, damage: 8, push: 19, every: 7.5, reflectSpeed: 1.35, reflectDmg: 1.4,
  },

  // ---- HEAVY (Q / Middle Click) ----
  blast: {
    id: 'blast', slot: 'heavy', name: 'Explosion', art: '5', c: '#ff6a2a',
    summary: 'Goes off after 0.9 s. Up to 46 damage, and it breaks walls. 5 s recharge.',
    counter: 'Hit the caster while it gathers, or dash out of the circle.',
  },
  spear: {
    id: 'spear', slot: 'heavy', name: "Zeus's Spear", art: 'smite', c: '#4fa3ff',
    summary: 'Throw a spear, and lightning strikes where it lands. 40 damage, even to jumpers. 6 s recharge.',
    counter: 'Dash sideways out of the ring, or hit the caster during the throw.',
    windup: 0.38, fly: 0.22, fuse: 0.45, radius: 3.8, damage: 40, edge: 18, reach: 28, every: 6.0, broken: 1.8, slow: 0.55, push: 12,
  },
  cleave: {
    id: 'cleave', slot: 'heavy', name: 'Cleave', art: '9', c: '#ffe8a8',
    summary: 'A golden line, then a slash along the ground. 29 damage. 6 s recharge.',
    counter: 'Jump over it, dash sideways or get behind a wall. Ward takes off most of the damage.',
    windup: 0.5, reach: 24, halfWidth: 1.65, jumpClear: 0.85, damage: 29, wardKeep: 0.35, every: 6.0, wallHit: 45,
  },

  // ---- CONTROL (E) ----
  frost: {
    id: 'frost', slot: 'control', name: 'Frost', art: '2', c: '#9fe6ff',
    summary: 'A stream of cold that halves their speed (11 dps, 5 s). Fire or Explosion shatters chilled foes for +30% damage.',
    counter: 'Ward, Stone Wall and Wind Gust stop it. Back out of range or jump over it.',
  },
  earth: {
    id: 'earth', slot: 'control', name: 'Earth Pillars', art: 'earth', c: '#d9933f',
    summary: 'Three stone pillars rise toward them (20 damage + launch, 5.8 s). Follow up mid-air for +25% Air Catch damage.',
    counter: 'Dash sideways, off the glowing marks on the ground.',
    count: 3, minReach: 4.5, maxReach: 20, minStep: 3.0, fuse: 0.34, gap: 0.15, linger: 0.65, radius: 2.35, damage: 20, capDamage: 28, lift: 8.2, push: 9.5, every: 5.8, wallHit: 30,
  },
  singularity: {
    id: 'singularity', slot: 'control', name: 'Singularity', art: '6', c: '#a06bff',
    summary: 'A black hole that pulls them in for 2.4 s, then bursts for 18 damage (8 s). Heavy hits inside trigger +22% Void Snap.',
    counter: 'Dash out before it bursts.',
    lasts: 2.4, radius: 6.2, burstRadius: 4.6, pull: 7.6, tickDps: 4, damage: 18, push: 13, reach: 24, every: 8.0,
  },
};

export const SLOT_OPTIONS = {
  primary: ['fire', 'vermilion', 'constellation'],
  utility: ['wall', 'wind'],
  heavy: ['blast', 'spear', 'cleave'],
  control: ['frost', 'earth', 'singularity'],
};

export const DUEL_PRESETS = {
  classic: {
    id: 'classic', name: 'Classic Mage', short: 'Classic',
    blurb: 'Good at everything, and the easiest to start with.',
    kit: { primary: 'fire', utility: 'wall', heavy: 'blast', control: 'frost' },
  },
  storm: {
    id: 'storm', name: 'Stormcaller', short: 'Stormcaller',
    blurb: 'Homing bolts, and a black hole to hold them still for the spear.',
    kit: { primary: 'constellation', utility: 'wind', heavy: 'spear', control: 'singularity' },
  },
  crimson: {
    id: 'crimson', name: 'Crimson Blade', short: 'Crimson',
    blurb: 'Fast and close: keep attacking and never let them settle.',
    kit: { primary: 'vermilion', utility: 'wind', heavy: 'cleave', control: 'earth' },
  },
  geo: {
    id: 'geo', name: 'Geomancer', short: 'Geomancer',
    blurb: 'Hold your ground behind stone and make them come to you.',
    kit: { primary: 'fire', utility: 'wall', heavy: 'spear', control: 'earth' },
  },
};

export const PRESET_IDS = ['classic', 'storm', 'crimson', 'geo'];

/** Validates and fills a kit object so every slot has a legal PvP spell id. */
export function sanitizeKit(raw) {
  const base = DUEL_PRESETS.classic.kit;
  if (!raw || typeof raw !== 'object') return { ...base };
  const out = {};
  for (const s of DUEL_SLOTS) {
    const id = raw[s.id];
    out[s.id] = SLOT_OPTIONS[s.id].includes(id) ? id : base[s.id];
  }
  return out;
}

/** Returns the matching preset id ('classic' | 'storm' | 'crimson' | 'geo') or 'custom'. */
export function detectKitPreset(kit) {
  const k = sanitizeKit(kit);
  for (const id of PRESET_IDS) {
    const ref = DUEL_PRESETS[id].kit;
    if (DUEL_SLOTS.every((s) => k[s.id] === ref[s.id])) return id;
  }
  return 'custom';
}

/** Builds the socket list for duel-hud.js from the active kit and keybind labels. */
export function socketsFor(kit, rules, keyLabel = (id, fb) => fb) {
  const k = sanitizeKit(kit);
  const list = [];
  if (k.primary === 'fire') {
    list.push({ k: 'spark', wait: 'bolt', art: 'lightning', c: '#9fc6ff', key: 'L', mouse: 'L', pad: 'r1', note: 'Tap', needs: 'spark' });
    list.push({ k: 'bolt', art: '1', c: '#ff9a3c', key: 'L', mouse: 'L', pad: 'r1', note: 'Hold' });
  } else {
    const p = PVP_SPELLS[k.primary];
    list.push({ k: 'bolt', art: p.art, c: p.c, key: 'L', mouse: 'L', pad: 'r1' });
  }
  // Universal Aegis Ward defense (Right click)
  list.push({ k: 'ward', art: 'ward', c: '#7fd8ff', key: 'R', mouse: 'R', pad: 'l2' });
  const util = PVP_SPELLS[k.utility];
  list.push({ k: 'wall', art: util.art, c: util.c, key: keyLabel('wall', 'F'), pad: 'west' });
  const hvy = PVP_SPELLS[k.heavy];
  list.push({ k: 'blast', art: hvy.art, c: hvy.c, key: keyLabel('drop', 'Q'), pad: 'north' });
  const ctl = PVP_SPELLS[k.control];
  list.push({ k: 'frost', art: ctl.art, c: ctl.c, key: keyLabel('allyAttack', 'E'), pad: 'l1' });
  list.push({ k: 'dash', art: 'dash', c: '#fff0c0', key: keyLabel('dash', 'Shift'), pad: 'r2' });
  void rules;
  return list;
}

/** Persistent store for the player's chosen Duel Loadout (and Practise bot kit mode). */
export function createKitStore({ storage = typeof localStorage !== 'undefined' ? localStorage : null } = {}) {
  let kit = { ...DUEL_PRESETS.classic.kit };
  let botMode = 'auto'; // 'auto' (bot varies across archetypes) | 'classic' | 'mirror'
  const listeners = new Set();

  if (storage) {
    try {
      const parsed = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
      if (parsed && typeof parsed === 'object') {
        kit = sanitizeKit(parsed.kit ?? parsed);
        if (['auto', 'classic', 'mirror'].includes(parsed.botMode)) botMode = parsed.botMode;
      }
    } catch { /* ignore corrupt storage */ }
  }

  const save = () => {
    if (!storage) return;
    try { storage.setItem(STORAGE_KEY, JSON.stringify({ v: 2, kit, botMode })); } catch { /* ignore */ }
  };
  const emit = () => { for (const fn of listeners) try { fn(api); } catch { /* isolated */ } };

  const api = {
    get kit() { return { ...kit }; },
    get preset() { return detectKitPreset(kit); },
    get presetName() { return DUEL_PRESETS[api.preset]?.short ?? 'Custom'; },
    get botMode() { return botMode; },
    setSlot(slot, spellId) {
      if (!SLOT_OPTIONS[slot]?.includes(spellId)) return false;
      if (kit[slot] === spellId) return true;
      kit = { ...kit, [slot]: spellId };
      save(); emit();
      return true;
    },
    usePreset(id) {
      if (!DUEL_PRESETS[id]) return false;
      kit = { ...DUEL_PRESETS[id].kit };
      save(); emit();
      return true;
    },
    setBotMode(mode) {
      if (!['auto', 'classic', 'mirror'].includes(mode)) return false;
      botMode = mode;
      save(); emit();
      return true;
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
}

export const duelKits = createKitStore();
