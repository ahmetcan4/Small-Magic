import type { SpellEdgeData, SpellNodeData, SpellNodeGraph } from '../core/types';
import { MAGIC_ELEMENTS } from '../core/constants';
import { MAX_GRAPH_EDGES, MAX_GRAPH_NODES, VALID_NODE_KINDS, validateSpellNodeGraph } from './spellNodeGraph';

const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const UNSAFE_TEXT_RE = /<\s*script|javascript:|onerror\s*=|onload\s*=|eval\s*\(|new\s+Function/i;
const SHAPES = ['projectile', 'aoe', 'vortex', 'singularity', 'beam', 'slash_wave', 'barrier'] as const;
const BEHAVIORS = ['homing', 'piercing', 'bouncing', 'splitting', 'chaining', 'pulling', 'pushing'] as const;
const TRIGGERS = ['player_input', 'collision', 'timer', 'proximity'] as const;
const CONDITIONS = [
  'target_is_wet',
  'target_is_burning',
  'target_is_frozen',
  'hit_wall_or_ground',
  'target_within_radius',
] as const;
const SFX_KINDS = ['explosion', 'fire', 'water', 'ice', 'lightning', 'wind', 'earth', 'light', 'darkness', 'void', 'arcane'] as const;
const FROM_PORTS = ['out', 'then', 'else'] as const;

/** Hard caps for imported node parameters (mirrors ER_SPELL_LIMITS so node values cannot bypass them). */
export const NODE_PARAM_LIMITS = {
  delaySeconds: [0, 10],
  force: [0, 70],
  radius: [1, 14],
  damage: [0, 260],
  particleCount: [0, 180],
  reactionBonus: [1, 2.5],
} as const;

export interface SanitizedGraphResult {
  graph: SpellNodeGraph | null;
  errors: string[];
}

function oneOf<T extends string>(v: unknown, list: readonly T[]): T | undefined {
  return typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : undefined;
}

function num(v: unknown, [lo, hi]: readonly [number, number] | readonly number[]): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  return Math.min(hi, Math.max(lo, v));
}

function safeText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
  return UNSAFE_TEXT_RE.test(v) ? null : t;
}

/**
 * Rebuilds an untrusted node graph from whitelisted fields only, clamps every parameter,
 * then runs the structural validator (kinds, duplicate ids, dangling/self edges, cycles, reachability).
 * Unknown keys are dropped, so nothing from the file survives except plain data.
 */
export function sanitizeImportedNodeGraph(raw: unknown): SanitizedGraphResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { graph: null, errors: ['nodeGraph must be an object.'] };
  }
  const { nodes: rawNodes, edges: rawEdges } = raw as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(rawNodes) || !Array.isArray(rawEdges)) {
    return { graph: null, errors: ['nodeGraph must contain nodes and edges arrays.'] };
  }
  if (rawNodes.length > MAX_GRAPH_NODES || rawEdges.length > MAX_GRAPH_EDGES) {
    return {
      graph: null,
      errors: [`nodeGraph exceeds maximum node (${MAX_GRAPH_NODES}) or edge (${MAX_GRAPH_EDGES}) limits.`],
    };
  }

  const nodes: SpellNodeData[] = [];
  for (const n of rawNodes) {
    if (!n || typeof n !== 'object' || Array.isArray(n)) {
      errors.push('Node entry must be an object.');
      continue;
    }
    const o = n as Record<string, unknown>;
    if (typeof o.id !== 'string' || !SAFE_ID_RE.test(o.id)) {
      errors.push('Node has an invalid id (use 1-32 letters, digits, _ or -).');
      continue;
    }
    const kind = oneOf(o.kind, VALID_NODE_KINDS);
    if (!kind) {
      errors.push(`Node "${o.id}" has unsupported kind.`);
      continue;
    }
    const label = safeText(o.label, 40);
    if (label === null) {
      errors.push(`Node "${o.id}" label contains disallowed content.`);
      continue;
    }
    const p = (o.params && typeof o.params === 'object' && !Array.isArray(o.params)
      ? o.params
      : {}) as Record<string, unknown>;
    const params: SpellNodeData['params'] = {};
    const element = oneOf(p.element, MAGIC_ELEMENTS);
    if (element) params.element = element;
    const shape = oneOf(p.shape, SHAPES);
    if (shape) params.shape = shape;
    const behavior = oneOf(p.behavior, BEHAVIORS);
    if (behavior) params.behavior = behavior;
    const trigger = oneOf(p.trigger, TRIGGERS);
    if (trigger) params.trigger = trigger;
    const condition = oneOf(p.condition, CONDITIONS);
    if (condition) params.condition = condition;
    const sfxKind = oneOf(p.sfxKind, SFX_KINDS);
    if (sfxKind) params.sfxKind = sfxKind;
    const delaySeconds = num(p.delaySeconds, NODE_PARAM_LIMITS.delaySeconds);
    if (delaySeconds !== undefined) params.delaySeconds = delaySeconds;
    const force = num(p.force, NODE_PARAM_LIMITS.force);
    if (force !== undefined) params.force = force;
    const radius = num(p.radius, NODE_PARAM_LIMITS.radius);
    if (radius !== undefined) params.radius = radius;
    const damage = num(p.damage, NODE_PARAM_LIMITS.damage);
    if (damage !== undefined) params.damage = damage;
    const particleCount = num(p.particleCount, NODE_PARAM_LIMITS.particleCount);
    if (particleCount !== undefined) params.particleCount = Math.round(particleCount);
    const reactionBonus = num(p.reactionBonus, NODE_PARAM_LIMITS.reactionBonus);
    if (reactionBonus !== undefined) params.reactionBonus = reactionBonus;
    if (typeof p.colorHex === 'string' && HEX_RE.test(p.colorHex)) params.colorHex = p.colorHex;
    if (typeof p.igniteEnv === 'boolean') params.igniteEnv = p.igniteEnv;
    if (typeof p.spawnFragments === 'boolean') params.spawnFragments = p.spawnFragments;

    nodes.push({
      id: o.id,
      kind,
      label,
      x: num(o.x, [-2000, 4000]) ?? 0,
      y: num(o.y, [-2000, 4000]) ?? 0,
      params,
    });
  }

  const edges: SpellEdgeData[] = [];
  for (const e of rawEdges) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) {
      errors.push('Connection entry must be an object.');
      continue;
    }
    const o = e as Record<string, unknown>;
    const fromPort = oneOf(o.fromPort, FROM_PORTS) ?? 'out';
    if (
      typeof o.id !== 'string' || !SAFE_ID_RE.test(o.id) ||
      typeof o.fromNodeId !== 'string' || typeof o.toNodeId !== 'string'
    ) {
      errors.push('Connection has an invalid id or endpoints.');
      continue;
    }
    edges.push({ id: o.id, fromNodeId: o.fromNodeId, fromPort, toNodeId: o.toNodeId });
  }

  if (errors.length > 0) return { graph: null, errors };

  const graph: SpellNodeGraph = { nodes, edges };
  const structural = validateSpellNodeGraph(graph);
  if (!structural.ok) return { graph: null, errors: structural.errors };
  return { graph, errors: [] };
}
