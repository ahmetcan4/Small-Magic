// Custom keybinds & keyboard presets (QWERTY WASD, AZERTY ZQSD, ESDF), persisted in localStorage (`small-magic.binds`).
//
// Matching always uses physical `KeyboardEvent.code` so bindings work reliably regardless of Shift/AltGr/numrow symbols
// (e.g. AZERTY `Digit1` is '&' unshifted, and physical `KeyW` is where Z sits on French keyboards). Each action also keeps
// a human-readable display label (`label`), which updates automatically when a preset is chosen or when a player presses
// a key to rebind (capturing `e.key` for letter keys so AZERTY/QWERTZ/Dvorak layouts show the actual keycap).

const STORAGE_KEY = 'small-magic.binds';

/** Pretty short label for a KeyboardEvent.code when no custom keycap label is given. */
export function codeLabel(code) {
  if (!code) return '—';
  if (/^Key([A-Z])$/.test(code)) return code.slice(3);
  if (/^Digit(\d)$/.test(code)) return code.slice(5);
  if (/^Numpad(\d)$/.test(code)) return `Num ${code.slice(6)}`;
  const MAP = {
    Space: 'Space',
    ShiftLeft: 'Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'Alt',
    AltRight: 'R-Alt',
    Tab: 'Tab',
    CapsLock: 'Caps',
    Enter: 'Enter',
    NumpadEnter: 'Num Enter',
    Backspace: 'Bksp',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Backquote: '`',
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    IntlBackslash: '<',
  };
  return MAP[code] ?? code.replace(/^(Key|Digit)/, '');
}

/** Human-friendly label captured from a KeyboardEvent during rebinding. */
export function eventLabel(e) {
  const code = e?.code ?? '';
  const key = typeof e?.key === 'string' ? e.key : '';
  // Letter keys: show the physical layout's actual character (Z/Q/A/W on AZERTY, Y/Z on QWERTZ, etc.)
  if (/^Key[A-Z]$/.test(code) && /^[a-zA-Z]$/.test(key)) return key.toUpperCase();
  if (/^Digit\d$/.test(code)) return code.slice(5);
  return codeLabel(code);
}

/**
 * Every rebindable action, grouped for the Keybinds screen.
 * `group` controls conflict swapping: binding an action to a code already used in the same conflict bucket swaps them.
 * Spell slots (`slot1`..`slot9`) and core/combat actions share the `'play'` bucket so nothing silently collides.
 */
export const ACTIONS = [
  // Movement
  { id: 'forward', name: 'Move forward', section: 'Movement', code: 'KeyW', label: 'W' },
  { id: 'back', name: 'Move back', section: 'Movement', code: 'KeyS', label: 'S' },
  { id: 'left', name: 'Move left', section: 'Movement', code: 'KeyA', label: 'A' },
  { id: 'right', name: 'Move right', section: 'Movement', code: 'KeyD', label: 'D' },
  { id: 'jump', name: 'Jump / Fly up', section: 'Movement', code: 'Space', label: 'Space' },
  { id: 'dash', name: 'Dash / Sprint', section: 'Movement', code: 'ShiftLeft', label: 'Shift' },
  { id: 'sink', name: 'Sink (flying)', section: 'Movement', code: 'KeyC', label: 'C' },
  { id: 'drop', name: 'Air drop / Guard / Duel heavy', section: 'Movement', code: 'KeyQ', label: 'Q' },
  // Combat & Controls
  { id: 'book', name: 'Spellbook', section: 'Controls', code: 'Tab', label: 'Tab' },
  { id: 'time', name: 'Resume time', section: 'Controls', code: 'KeyT', label: 'T' },
  { id: 'lock', name: 'Lock onto foe', section: 'Controls', code: 'KeyX', label: 'X' },
  { id: 'view', name: 'Switch camera', section: 'Controls', code: 'KeyV', label: 'V' },
  { id: 'reset', name: 'Reset meadow', section: 'Controls', code: 'KeyR', label: 'R' },
  { id: 'pause', name: 'Pause menu', section: 'Controls', code: 'KeyP', label: 'P' },
  { id: 'mute', name: 'Mute sound', section: 'Controls', code: 'KeyM', label: 'M' },
  { id: 'allyAttack', name: 'Ally attack / Duel control', section: 'Controls', code: 'KeyE', label: 'E' },
  { id: 'allyFollow', name: 'Ally follow', section: 'Controls', code: 'KeyZ', label: 'Z' },
  { id: 'wall', name: 'Great beam / Duel utility', section: 'Controls', code: 'KeyF', label: 'F' },
  // Spell slots 1–9
  { id: 'slot1', name: 'Spell slot 1', section: 'Spells', code: 'Digit1', label: '1' },
  { id: 'slot2', name: 'Spell slot 2', section: 'Spells', code: 'Digit2', label: '2' },
  { id: 'slot3', name: 'Spell slot 3', section: 'Spells', code: 'Digit3', label: '3' },
  { id: 'slot4', name: 'Spell slot 4', section: 'Spells', code: 'Digit4', label: '4' },
  { id: 'slot5', name: 'Spell slot 5', section: 'Spells', code: 'Digit5', label: '5' },
  { id: 'slot6', name: 'Spell slot 6', section: 'Spells', code: 'Digit6', label: '6' },
  { id: 'slot7', name: 'Spell slot 7', section: 'Spells', code: 'Digit7', label: '7' },
  { id: 'slot8', name: 'Spell slot 8', section: 'Spells', code: 'Digit8', label: '8' },
  { id: 'slot9', name: 'Spell slot 9', section: 'Spells', code: 'Digit9', label: '9' },
];

export const SLOT_IDS = ['slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6', 'slot7', 'slot8', 'slot9'];
const ACTION_MAP = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

/** Built-in keyboard presets. */
export const PRESETS = {
  wasd: {
    name: 'WASD (QWERTY)',
    short: 'WASD',
    overrides: {},
  },
  azerty: {
    name: 'ZQSD (AZERTY)',
    short: 'AZERTY',
    // Physical KeyW/KeyA/KeyS/KeyD are Z/Q/S/D on French AZERTY keyboards; KeyQ is A, KeyZ is W, KeyM is ','.
    // Keeping physical codes means players press physical Z Q S D on their AZERTY board and see Z Q S D everywhere!
    overrides: {
      forward: { code: 'KeyW', label: 'Z' },
      left: { code: 'KeyA', label: 'Q' },
      drop: { code: 'KeyQ', label: 'A' },
      allyFollow: { code: 'KeyZ', label: 'W' },
      mute: { code: 'Semicolon', label: 'M' },
    },
  },
  esdf: {
    name: 'ESDF',
    short: 'ESDF',
    overrides: {
      forward: { code: 'KeyE', label: 'E' },
      back: { code: 'KeyD', label: 'D' },
      left: { code: 'KeyS', label: 'S' },
      right: { code: 'KeyF', label: 'F' },
      allyAttack: { code: 'KeyW', label: 'W' },
      wall: { code: 'KeyG', label: 'G' },
      drop: { code: 'KeyA', label: 'A' },
    },
  },
};

export const PRESET_ORDER = ['wasd', 'azerty', 'esdf'];

/** Keys that should never be rebound to a gameplay action. */
export const FORBIDDEN_CODES = new Set(['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'MetaLeft', 'MetaRight', 'ContextMenu', 'PrintScreen', 'ScrollLock', 'Pause']);

function defaultsFor(presetId = 'wasd') {
  const preset = PRESETS[presetId] ?? PRESETS.wasd;
  const map = {};
  for (const a of ACTIONS) {
    const ov = preset.overrides[a.id];
    map[a.id] = ov ? { code: ov.code, label: ov.label } : { code: a.code, label: a.label };
  }
  return map;
}

export function createBinds({ storage = typeof localStorage !== 'undefined' ? localStorage : null } = {}) {
  let preset = 'wasd';
  let map = defaultsFor('wasd');
  const listeners = new Set();

  function load() {
    if (!storage) return;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.preset === 'string' && (PRESETS[parsed.preset] || parsed.preset === 'custom')) preset = parsed.preset;
        const base = defaultsFor(PRESETS[preset] ? preset : 'wasd');
        const kept = parsed.map && typeof parsed.map === 'object' ? parsed.map : {};
        for (const a of ACTIONS) {
          const entry = kept[a.id];
          if (entry && typeof entry.code === 'string' && entry.code && !FORBIDDEN_CODES.has(entry.code)) {
            base[a.id] = { code: entry.code, label: typeof entry.label === 'string' && entry.label ? entry.label.slice(0, 10) : codeLabel(entry.code) };
          }
        }
        map = base;
      }
    } catch { /* ignore corrupt storage */ }
  }

  function save() {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, preset, map }));
    } catch { /* storage unavailable */ }
  }

  function emit() {
    for (const fn of listeners) {
      try { fn(api); } catch { /* listener error isolated */ }
    }
  }

  function detectPreset() {
    for (const id of PRESET_ORDER) {
      const ref = defaultsFor(id);
      if (ACTIONS.every((a) => map[a.id].code === ref[a.id].code && map[a.id].label === ref[a.id].label)) return id;
    }
    return 'custom';
  }

  /** Whether `code` is explicitly bound to any action. */
  const isBound = (code) => ACTIONS.some((a) => map[a.id].code === code);

  load();

  const api = {
    get preset() { return preset; },
    get presetName() { return PRESETS[preset]?.short ?? 'Custom'; },
    get actions() { return ACTIONS; },
    code(id) { return map[id]?.code ?? ACTION_MAP[id]?.code ?? ''; },
    label(id) { return map[id]?.label ?? ACTION_MAP[id]?.label ?? ''; },
    moveLabel() { return `${api.label('forward')} ${api.label('left')} ${api.label('back')} ${api.label('right')}`; },
    slotCodes() { return SLOT_IDS.map((id) => map[id].code); },
    slotLabels() { return SLOT_IDS.map((id) => map[id].label); },
    slotIndex(code) {
      for (let i = 0; i < SLOT_IDS.length; i++) if (map[SLOT_IDS[i]].code === code) return i;
      return -1;
    },
    /** True if `code` activates action `id`. Supports ShiftRight as alias for default ShiftLeft, and Arrow keys as move fallbacks unless explicitly bound elsewhere. */
    matches(id, code) {
      if (!code || !map[id]) return false;
      const bound = map[id].code;
      if (code === bound) return true;
      if (bound === 'ShiftLeft' && code === 'ShiftRight' && !isBound('ShiftRight')) return true;
      if (bound === 'AltLeft' && code === 'AltRight' && !isBound('AltRight')) return true;
      if (bound === 'ControlLeft' && code === 'ControlRight' && !isBound('ControlRight')) return true;
      if (id === 'forward' && code === 'ArrowUp' && !isBound('ArrowUp')) return true;
      if (id === 'back' && code === 'ArrowDown' && !isBound('ArrowDown')) return true;
      if (id === 'left' && code === 'ArrowLeft' && !isBound('ArrowLeft')) return true;
      if (id === 'right' && code === 'ArrowRight' && !isBound('ArrowRight')) return true;
      return false;
    },
    /** True if any code currently in `set` matches action `id`. */
    has(id, set) {
      if (!set || !map[id]) return false;
      const bound = map[id].code;
      if (set.has(bound)) return true;
      if (bound === 'ShiftLeft' && set.has('ShiftRight') && !isBound('ShiftRight')) return true;
      if (bound === 'AltLeft' && set.has('AltRight') && !isBound('AltRight')) return true;
      if (bound === 'ControlLeft' && set.has('ControlRight') && !isBound('ControlRight')) return true;
      if (id === 'forward' && set.has('ArrowUp') && !isBound('ArrowUp')) return true;
      if (id === 'back' && set.has('ArrowDown') && !isBound('ArrowDown')) return true;
      if (id === 'left' && set.has('ArrowLeft') && !isBound('ArrowLeft')) return true;
      if (id === 'right' && set.has('ArrowRight') && !isBound('ArrowRight')) return true;
      return false;
    },
    /** Rebinds action `id` to `code` (and optional `label`). Swaps with any conflicting action so nothing is left unbound. */
    set(id, code, label = codeLabel(code)) {
      if (!ACTION_MAP[id] || !code || FORBIDDEN_CODES.has(code)) return false;
      const prev = map[id];
      if (prev.code === code && prev.label === label) return true;
      const conflict = ACTIONS.find((a) => a.id !== id && map[a.id].code === code);
      if (conflict) map[conflict.id] = { code: prev.code, label: prev.label };
      map[id] = { code, label: label || codeLabel(code) };
      preset = detectPreset();
      save();
      emit();
      return true;
    },
    /** Applies a built-in preset ('wasd', 'azerty', 'esdf'). */
    usePreset(id) {
      if (!PRESETS[id]) return false;
      preset = id;
      map = defaultsFor(id);
      save();
      emit();
      return true;
    },
    /** Resets all binds back to WASD defaults. */
    reset() { return api.usePreset('wasd'); },
    /** Readable range string for spell keys, e.g. '1–9' or 'Q, E, R…'. */
    slotsSummary() {
      const ls = api.slotLabels();
      if (ls.every((l, i) => l === String(i + 1))) return `1–${ls.length}`;
      return ls.join(' ');
    },
    /** Subscribes to any keybind change; returns an unsubscribe function. */
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  return api;
}

/** Shared live keybinds singleton used across input, spells, HUD, duel, and menu. */
export const binds = createBinds();
