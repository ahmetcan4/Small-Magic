import { MAGIC_ELEMENTS } from '../core/constants';
import type {
  CustomSpellArchetype,
  CustomSpellData,
  ItemRarity,
  MagicElement,
  SpellDefinition,
  StatusEffectType,
} from '../core/types';

export const ER_SPELL_FORMAT_VERSION = 1;
export const ER_SPELL_MAX_BYTES = 24 * 1024;
export const ER_SPELL_LIMITS = {
  manaCost: { min: 10, max: 80 },
  cooldown: { min: 1.0, max: 25.0 },
  baseDamage: { min: 15, max: 260 },
  radius: { min: 1.5, max: 14.0 },
  duration: { min: 0.5, max: 10.0 },
  particleCount: { min: 12, max: 180 },
  physicsImpulse: { min: -70, max: 70 },
  physicsObjectLimit: { min: 0, max: 16 },
  maxComplexity: 100,
  maxComponents: 6,
} as const;

const VALID_ARCHETYPES: readonly CustomSpellArchetype[] = [
  'projectile',
  'aoe',
  'vortex',
  'singularity',
  'beam',
  'slash_wave',
  'barrier',
];

const VALID_RARITIES: readonly ItemRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

const VALID_STATUSES: ReadonlyArray<StatusEffectType | 'none'> = [
  'none',
  'burning',
  'frozen',
  'shocked',
  'wet',
  'stunned',
  'molten',
  'lifted',
  'gravity_pulled',
  'time_slowed',
  'shielded',
];

export const ALLOWED_SPELL_COMPONENTS = [
  'Arcane Core',
  'Dimensional Crescent',
  'Gravitational Well',
  'Cryo Lattice',
  'Tempest Vortex',
  'Conductive Arc',
  'Solar Barrier',
  'Eclipse Ring',
  'Shockwave Emitter',
  'Ember Trail',
] as const;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const UNSAFE_TEXT_RE = /<\s*script|javascript:|onerror\s*=|onload\s*=|eval\s*\(|new\s+Function/i;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function computeSpellComplexity(input: {
  particleCount: number;
  physicsObjectLimit: number;
  duration: number;
  radius: number;
  componentsCount: number;
}): number {
  const particleCost = (input.particleCount / ER_SPELL_LIMITS.particleCount.max) * 35;
  const physicsCost = (input.physicsObjectLimit / ER_SPELL_LIMITS.physicsObjectLimit.max) * 28;
  const durationCost = (input.duration / ER_SPELL_LIMITS.duration.max) * 17;
  const radiusCost = (input.radius / ER_SPELL_LIMITS.radius.max) * 12;
  const compCost = Math.min(6, input.componentsCount) * 1.3;
  return Math.round(particleCost + physicsCost + durationCost + radiusCost + compCost);
}

function sanitizeSafeString(val: unknown, maxLen: number, fieldName: string, errors: string[]): string {
  if (typeof val !== 'string') {
    errors.push(`${fieldName} must be a string.`);
    return '';
  }
  const trimmed = val.trim();
  if (!trimmed) {
    errors.push(`${fieldName} cannot be empty.`);
    return '';
  }
  if (trimmed.length > maxLen) {
    errors.push(`${fieldName} exceeds maximum length (${maxLen}).`);
    return trimmed.slice(0, maxLen);
  }
  if (UNSAFE_TEXT_RE.test(trimmed)) {
    errors.push(`${fieldName} contains disallowed script-like content.`);
    return '';
  }
  return trimmed;
}

function validateNumberRange(
  val: unknown,
  min: number,
  max: number,
  fieldName: string,
  errors: string[],
): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    errors.push(`${fieldName} must be a finite number.`);
    return min;
  }
  if (val < min || val > max) {
    errors.push(`${fieldName} (${val}) must be between ${min} and ${max}.`);
    return Math.min(max, Math.max(min, val));
  }
  return val;
}

function containsUnsafeKeys(obj: unknown, depth = 0): boolean {
  if (depth > 4) return true;
  if (!obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) {
    return obj.some((item) => containsUnsafeKeys(item, depth + 1));
  }
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === 'object' && val !== null && containsUnsafeKeys(val, depth + 1)) {
      return true;
    }
  }
  return false;
}

export interface SpellValidationResult {
  ok: boolean;
  spell: CustomSpellData | null;
  errors: string[];
  complexityScore: number;
}

/**
 * Strictly validates and sanitizes an untrusted .er-spell JSON string or object.
 * Guarantees pure data-only import with strict performance and safety bounds.
 */
export function parseAndValidateErSpell(rawInput: string): SpellValidationResult {
  const errors: string[] = [];

  if (typeof rawInput !== 'string' || rawInput.length === 0) {
    return { ok: false, spell: null, errors: ['Spell file is empty.'], complexityScore: 0 };
  }
  if (rawInput.length > ER_SPELL_MAX_BYTES) {
    return {
      ok: false,
      spell: null,
      errors: [`Spell file exceeds maximum allowed size (${ER_SPELL_MAX_BYTES} bytes).`],
      complexityScore: 0,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawInput);
  } catch {
    return { ok: false, spell: null, errors: ['Invalid JSON syntax in .er-spell file.'], complexityScore: 0 };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, spell: null, errors: ['Root .er-spell payload must be a JSON object.'], complexityScore: 0 };
  }

  if (containsUnsafeKeys(parsed)) {
    return {
      ok: false,
      spell: null,
      errors: ['Rejected .er-spell file containing unsafe object keys or deep nesting.'],
      complexityScore: 0,
    };
  }

  const raw = parsed as Record<string, unknown>;
  if (raw.formatVersion !== ER_SPELL_FORMAT_VERSION) {
    errors.push(`Unsupported formatVersion (${String(raw.formatVersion)}). Expected ${ER_SPELL_FORMAT_VERSION}.`);
  }

  // Reject any unexpected function-like strings anywhere in payload
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && UNSAFE_TEXT_RE.test(v)) {
      errors.push(`Field "${k}" contains disallowed executable syntax.`);
    }
  }

  const id = sanitizeSafeString(raw.id ?? `custom_${Date.now()}`, 64, 'id', errors).replace(/[^a-zA-Z0-9_-]/g, '_');
  const name = sanitizeSafeString(raw.name, 48, 'name', errors);
  const description = sanitizeSafeString(raw.description, 220, 'description', errors);
  const creator = sanitizeSafeString(raw.creator ?? 'Anonymous Mage', 36, 'creator', errors);
  const collection = sanitizeSafeString(raw.collection ?? 'Imported', 32, 'collection', errors);

  const element = raw.element as MagicElement;
  if (!MAGIC_ELEMENTS.includes(element)) {
    errors.push(`Invalid element "${String(raw.element)}".`);
  }

  const rarity = raw.rarity as ItemRarity;
  if (!VALID_RARITIES.includes(rarity)) {
    errors.push(`Invalid rarity "${String(raw.rarity)}".`);
  }

  const archetype = raw.archetype as CustomSpellArchetype;
  if (!VALID_ARCHETYPES.includes(archetype)) {
    errors.push(`Unsupported spell archetype "${String(raw.archetype)}".`);
  }

  const statusEffect = (raw.statusEffect ?? 'none') as StatusEffectType | 'none';
  if (!VALID_STATUSES.includes(statusEffect)) {
    errors.push(`Invalid statusEffect "${String(raw.statusEffect)}".`);
  }

  const colorPrimary = typeof raw.colorPrimary === 'string' && HEX_COLOR_RE.test(raw.colorPrimary)
    ? raw.colorPrimary
    : (errors.push('colorPrimary must be a valid #RRGGBB hex color.'), '#a855f7');
  const colorSecondary = typeof raw.colorSecondary === 'string' && HEX_COLOR_RE.test(raw.colorSecondary)
    ? raw.colorSecondary
    : (errors.push('colorSecondary must be a valid #RRGGBB hex color.'), '#38bdf8');

  if (!Array.isArray(raw.components) || raw.components.length === 0 || raw.components.length > ER_SPELL_LIMITS.maxComponents) {
    errors.push(`components must be an array of 1 to ${ER_SPELL_LIMITS.maxComponents} component names.`);
  }
  const components: string[] = Array.isArray(raw.components)
    ? raw.components
        .slice(0, ER_SPELL_LIMITS.maxComponents)
        .filter((c): c is string => typeof c === 'string' && !UNSAFE_TEXT_RE.test(c))
        .map((c) => c.trim().slice(0, 32))
        .filter(Boolean)
    : [];
  if (components.length === 0) {
    errors.push('At least one valid spell component is required.');
  }

  const manaCost = validateNumberRange(raw.manaCost, ER_SPELL_LIMITS.manaCost.min, ER_SPELL_LIMITS.manaCost.max, 'manaCost', errors);
  const cooldown = validateNumberRange(raw.cooldown, ER_SPELL_LIMITS.cooldown.min, ER_SPELL_LIMITS.cooldown.max, 'cooldown', errors);
  const baseDamage = validateNumberRange(raw.baseDamage, ER_SPELL_LIMITS.baseDamage.min, ER_SPELL_LIMITS.baseDamage.max, 'baseDamage', errors);
  const radius = validateNumberRange(raw.radius, ER_SPELL_LIMITS.radius.min, ER_SPELL_LIMITS.radius.max, 'radius', errors);
  const duration = validateNumberRange(raw.duration, ER_SPELL_LIMITS.duration.min, ER_SPELL_LIMITS.duration.max, 'duration', errors);
  const particleCount = Math.round(
    validateNumberRange(raw.particleCount, ER_SPELL_LIMITS.particleCount.min, ER_SPELL_LIMITS.particleCount.max, 'particleCount', errors),
  );
  const physicsImpulse = validateNumberRange(
    raw.physicsImpulse,
    ER_SPELL_LIMITS.physicsImpulse.min,
    ER_SPELL_LIMITS.physicsImpulse.max,
    'physicsImpulse',
    errors,
  );
  const physicsObjectLimit = Math.round(
    validateNumberRange(
      raw.physicsObjectLimit,
      ER_SPELL_LIMITS.physicsObjectLimit.min,
      ER_SPELL_LIMITS.physicsObjectLimit.max,
      'physicsObjectLimit',
      errors,
    ),
  );

  const complexityScore = computeSpellComplexity({
    particleCount,
    physicsObjectLimit,
    duration,
    radius,
    componentsCount: components.length,
  });

  if (complexityScore > ER_SPELL_LIMITS.maxComplexity) {
    errors.push(
      `Spell configuration complexity (${complexityScore}) exceeds engine limit (${ER_SPELL_LIMITS.maxComplexity}).`,
    );
  }

  let cleanGraph: CustomSpellData['nodeGraph'] | undefined;
  if (raw.nodeGraph && typeof raw.nodeGraph === 'object' && !Array.isArray(raw.nodeGraph)) {
    const ng = raw.nodeGraph as { nodes?: unknown; edges?: unknown };
    if (Array.isArray(ng.nodes) && Array.isArray(ng.edges) && ng.nodes.length <= 24 && ng.edges.length <= 36) {
      cleanGraph = {
        nodes: ng.nodes.slice(0, 24) as NonNullable<CustomSpellData['nodeGraph']>['nodes'],
        edges: ng.edges.slice(0, 36) as NonNullable<CustomSpellData['nodeGraph']>['edges'],
      };
    } else {
      errors.push('nodeGraph exceeds maximum node (24) or edge (36) limits.');
    }
  }

  if (errors.length > 0) {
    return { ok: false, spell: null, errors, complexityScore };
  }

  const cleanSpell: CustomSpellData = {
    formatVersion: ER_SPELL_FORMAT_VERSION,
    id: id.startsWith('custom_') ? id : `custom_${id}`,
    name,
    description,
    creator,
    element,
    rarity,
    archetype,
    components,
    colorPrimary,
    colorSecondary,
    manaCost,
    cooldown,
    baseDamage,
    radius,
    duration,
    particleCount,
    physicsImpulse,
    physicsObjectLimit,
    statusEffect,
    collection,
    favorite: Boolean(raw.favorite),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 40) : new Date().toISOString(),
    ...(cleanGraph ? { nodeGraph: cleanGraph } : {}),
  };

  return { ok: true, spell: cleanSpell, errors: [], complexityScore };
}

export function exportErSpellJson(spell: CustomSpellData): string {
  const payload: CustomSpellData = {
    ...spell,
    formatVersion: ER_SPELL_FORMAT_VERSION,
  };
  return JSON.stringify(payload, null, 2);
}

export function customSpellToEngineDefinition(spell: CustomSpellData): SpellDefinition {
  return {
    id: spell.id,
    name: spell.name,
    element: spell.element,
    castType: spell.archetype,
    manaCost: spell.manaCost,
    cooldown: spell.cooldown,
    baseDamage: spell.baseDamage,
    radius: spell.radius,
    range: spell.archetype === 'barrier' ? 0 : 28,
    speed: spell.archetype === 'projectile' || spell.archetype === 'slash_wave' ? 30 : 0,
    duration: spell.duration,
    physicsForce: spell.physicsImpulse,
    statusEffect: spell.statusEffect === 'none' ? undefined : spell.statusEffect,
    statusDuration: 3.5,
    description: spell.description,
  };
}
