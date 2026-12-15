import type {
  CustomSpellArchetype,
  CustomSpellData,
  MagicElement,
  SpellConditionType,
  SpellNodeData,
  SpellNodeGraph,
  SpellNodeKind,
} from '../core/types';
import { ELEMENT_COLORS, MAGIC_ELEMENTS } from '../core/constants';
import { ER_SPELL_LIMITS } from './customSpellSchema';

export const MAX_GRAPH_NODES = 24;
export const MAX_GRAPH_EDGES = 36;

export const VALID_NODE_KINDS: readonly SpellNodeKind[] = [
  'element_source',
  'shape',
  'behavior',
  'trigger',
  'condition',
  'timer',
  'physics_force',
  'elemental_reaction',
  'area_effect',
  'explosion',
  'vfx',
  'sfx',
  'spell_output',
];

export const NODE_KIND_CATALOG: Array<{
  kind: SpellNodeKind;
  label: string;
  color: string;
  defaultParams: SpellNodeData['params'];
}> = [
  { kind: 'element_source', label: 'Element Source', color: '#f97316', defaultParams: { element: 'fire' } },
  { kind: 'shape', label: 'Projectile / Shape', color: '#38bdf8', defaultParams: { shape: 'projectile' } },
  { kind: 'behavior', label: 'Behavior Mod', color: '#a855f7', defaultParams: { behavior: 'chaining' } },
  { kind: 'trigger', label: 'Trigger Event', color: '#eab308', defaultParams: { trigger: 'collision' } },
  { kind: 'condition', label: 'IF Condition', color: '#ec4899', defaultParams: { condition: 'target_is_wet' } },
  { kind: 'timer', label: 'Delay Timer', color: '#14b8a6', defaultParams: { delaySeconds: 0.5 } },
  { kind: 'physics_force', label: 'Physics Impulse', color: '#22c55e', defaultParams: { force: 36, radius: 5 } },
  { kind: 'elemental_reaction', label: 'Element Reaction', color: '#f43f5e', defaultParams: { reactionBonus: 1.5, igniteEnv: true } },
  { kind: 'area_effect', label: 'Area Effect', color: '#6366f1', defaultParams: { radius: 6, damage: 55 } },
  { kind: 'explosion', label: 'Explosion Burst', color: '#ef4444', defaultParams: { radius: 6.5, damage: 95, spawnFragments: true } },
  { kind: 'vfx', label: 'VFX Emitter', color: '#e879f9', defaultParams: { particleCount: 90, colorHex: '#f97316' } },
  { kind: 'sfx', label: 'SFX Cue', color: '#64748b', defaultParams: { sfxKind: 'explosion' } },
  { kind: 'spell_output', label: 'Spell Output', color: '#10b981', defaultParams: {} },
];

export function createDefaultFireballGraph(): SpellNodeGraph {
  return {
    nodes: [
      { id: 'n_elem', kind: 'element_source', label: 'Fire Essence', x: 30, y: 80, params: { element: 'fire' } },
      { id: 'n_shape', kind: 'shape', label: 'Orb Projectile', x: 220, y: 80, params: { shape: 'projectile' } },
      { id: 'n_exp', kind: 'explosion', label: 'Blast Impact', x: 420, y: 50, params: { radius: 5.5, damage: 85, spawnFragments: true } },
      { id: 'n_force', kind: 'physics_force', label: 'Radial Push', x: 420, y: 170, params: { force: 42 } },
      { id: 'n_out', kind: 'spell_output', label: 'Spell Output', x: 640, y: 90, params: {} },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'n_elem', fromPort: 'out', toNodeId: 'n_shape' },
      { id: 'e2', fromNodeId: 'n_shape', fromPort: 'out', toNodeId: 'n_exp' },
      { id: 'e3', fromNodeId: 'n_shape', fromPort: 'out', toNodeId: 'n_force' },
      { id: 'e4', fromNodeId: 'n_exp', fromPort: 'out', toNodeId: 'n_out' },
      { id: 'e5', fromNodeId: 'n_force', fromPort: 'out', toNodeId: 'n_out' },
    ],
  };
}

export function createConditionalLightningWetGraph(): SpellNodeGraph {
  return {
    nodes: [
      { id: 'n_elem', kind: 'element_source', label: 'Storm Essence', x: 25, y: 100, params: { element: 'lightning' } },
      { id: 'n_shape', kind: 'shape', label: 'Arc Bolt', x: 205, y: 100, params: { shape: 'projectile' } },
      { id: 'n_cond', kind: 'condition', label: 'IF Target Is Wet', x: 390, y: 100, params: { condition: 'target_is_wet' } },
      { id: 'n_chain', kind: 'behavior', label: 'THEN Chain Arc', x: 590, y: 40, params: { behavior: 'chaining' } },
      { id: 'n_react', kind: 'elemental_reaction', label: 'Overload +50%', x: 590, y: 155, params: { reactionBonus: 1.5 } },
      { id: 'n_out', kind: 'spell_output', label: 'Spell Output', x: 785, y: 95, params: {} },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'n_elem', fromPort: 'out', toNodeId: 'n_shape' },
      { id: 'e2', fromNodeId: 'n_shape', fromPort: 'out', toNodeId: 'n_cond' },
      { id: 'e3', fromNodeId: 'n_cond', fromPort: 'then', toNodeId: 'n_chain' },
      { id: 'e4', fromNodeId: 'n_cond', fromPort: 'then', toNodeId: 'n_react' },
      { id: 'e5', fromNodeId: 'n_cond', fromPort: 'else', toNodeId: 'n_out' },
      { id: 'e6', fromNodeId: 'n_chain', fromPort: 'out', toNodeId: 'n_out' },
      { id: 'e7', fromNodeId: 'n_react', fromPort: 'out', toNodeId: 'n_out' },
    ],
  };
}

export function createWallExplosionFragmentsGraph(): SpellNodeGraph {
  return {
    nodes: [
      { id: 'n_elem', kind: 'element_source', label: 'Earth Core', x: 25, y: 100, params: { element: 'earth' } },
      { id: 'n_shape', kind: 'shape', label: 'Seismic Shot', x: 205, y: 100, params: { shape: 'projectile' } },
      { id: 'n_cond', kind: 'condition', label: 'IF Hit Wall/Ground', x: 390, y: 100, params: { condition: 'hit_wall_or_ground' } },
      { id: 'n_exp', kind: 'explosion', label: 'THEN Shatter Burst', x: 595, y: 45, params: { radius: 7.0, damage: 110, spawnFragments: true } },
      { id: 'n_force', kind: 'physics_force', label: 'Launch Debris', x: 595, y: 165, params: { force: 54 } },
      { id: 'n_out', kind: 'spell_output', label: 'Spell Output', x: 790, y: 100, params: {} },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'n_elem', fromPort: 'out', toNodeId: 'n_shape' },
      { id: 'e2', fromNodeId: 'n_shape', fromPort: 'out', toNodeId: 'n_cond' },
      { id: 'e3', fromNodeId: 'n_cond', fromPort: 'then', toNodeId: 'n_exp' },
      { id: 'e4', fromNodeId: 'n_cond', fromPort: 'then', toNodeId: 'n_force' },
      { id: 'e5', fromNodeId: 'n_cond', fromPort: 'else', toNodeId: 'n_out' },
      { id: 'e6', fromNodeId: 'n_exp', fromPort: 'out', toNodeId: 'n_out' },
      { id: 'e7', fromNodeId: 'n_force', fromPort: 'out', toNodeId: 'n_out' },
    ],
  };
}

export interface NodeGraphValidationResult {
  ok: boolean;
  errors: string[];
}

export function validateSpellNodeGraph(graph: SpellNodeGraph): NodeGraphValidationResult {
  const errors: string[] = [];
  if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
    return { ok: false, errors: ['Node graph must contain nodes and edges arrays.'] };
  }
  if (graph.nodes.length === 0 || graph.nodes.length > MAX_GRAPH_NODES) {
    errors.push(`Graph must contain between 1 and ${MAX_GRAPH_NODES} nodes.`);
  }
  if (graph.edges.length > MAX_GRAPH_EDGES) {
    errors.push(`Graph cannot exceed ${MAX_GRAPH_EDGES} connections.`);
  }

  const nodeMap = new Map<string, SpellNodeData>();
  let outputCount = 0;
  let hasSource = false;

  for (const n of graph.nodes) {
    if (!n.id || nodeMap.has(n.id)) {
      errors.push(`Duplicate or missing node id: "${String(n.id)}".`);
      continue;
    }
    if (!VALID_NODE_KINDS.includes(n.kind)) {
      errors.push(`Unsupported node kind "${String(n.kind)}".`);
    }
    if (n.kind === 'spell_output') outputCount++;
    if (n.kind === 'element_source') hasSource = true;
    nodeMap.set(n.id, n);
  }

  if (outputCount === 0) {
    errors.push('Graph must include at least one Spell Output node.');
  }
  if (!hasSource) {
    errors.push('Graph must include an Element Source node.');
  }

  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  for (const id of nodeMap.keys()) {
    adj.set(id, []);
    inDegree.set(id, 0);
  }

  for (const e of graph.edges) {
    if (!nodeMap.has(e.fromNodeId) || !nodeMap.has(e.toNodeId)) {
      errors.push(`Connection "${e.id}" references a non-existent node.`);
      continue;
    }
    if (e.fromNodeId === e.toNodeId) {
      errors.push('Self-referencing node connections are forbidden.');
      continue;
    }
    adj.get(e.fromNodeId)!.push(e.toNodeId);
    inDegree.set(e.toNodeId, (inDegree.get(e.toNodeId) ?? 0) + 1);
  }

  // Kahn's topological cycle detection
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  let visited = 0;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    visited++;
    for (const nxt of adj.get(cur) ?? []) {
      const nextDeg = (inDegree.get(nxt) ?? 0) - 1;
      inDegree.set(nxt, nextDeg);
      if (nextDeg === 0) queue.push(nxt);
    }
  }
  if (visited !== nodeMap.size) {
    errors.push('Node graph contains a loop/cycle. Remove circular connections.');
  }

  // Check reachability from an element_source to spell_output
  const reachable = new Set<string>();
  const bfs: string[] = graph.nodes.filter((n) => n.kind === 'element_source').map((n) => n.id);
  while (bfs.length > 0) {
    const cur = bfs.shift()!;
    if (reachable.has(cur)) continue;
    reachable.add(cur);
    for (const nxt of adj.get(cur) ?? []) {
      bfs.push(nxt);
    }
  }
  const outputReachable = graph.nodes.some((n) => n.kind === 'spell_output' && reachable.has(n.id));
  if (!outputReachable && errors.length === 0) {
    errors.push('At least one Spell Output node must be connected downstream from an Element Source.');
  }

  return { ok: errors.length === 0, errors };
}

export function compileNodeGraphToSpell(
  graph: SpellNodeGraph,
  base: CustomSpellData,
): CustomSpellData {
  let element: MagicElement = base.element;
  let archetype: CustomSpellArchetype = base.archetype;
  let baseDamage = 48;
  let radius = 3.5;
  let physicsImpulse = 24;
  let particleCount = 64;
  let manaCost = 18;
  let cooldown = 2.0;
  const components = new Set<string>(['Arcane Core']);

  for (const node of graph.nodes) {
    if (node.kind === 'element_source' && node.params.element && MAGIC_ELEMENTS.includes(node.params.element)) {
      element = node.params.element;
    } else if (node.kind === 'shape' && node.params.shape) {
      archetype = node.params.shape;
      if (archetype === 'slash_wave') components.add('Dimensional Crescent');
      if (archetype === 'singularity') components.add('Gravitational Well');
      if (archetype === 'vortex') components.add('Tempest Vortex');
      if (archetype === 'barrier') components.add('Solar Barrier');
    } else if (node.kind === 'explosion') {
      baseDamage += Math.round((node.params.damage ?? 60) * 0.65);
      radius = Math.max(radius, node.params.radius ?? 5.5);
      manaCost += 6;
      cooldown += 1.0;
      components.add('Shockwave Emitter');
    } else if (node.kind === 'area_effect') {
      baseDamage += Math.round((node.params.damage ?? 45) * 0.55);
      radius = Math.max(radius, node.params.radius ?? 5.0);
      manaCost += 4;
    } else if (node.kind === 'physics_force') {
      physicsImpulse = node.params.force ?? 36;
      manaCost += 3;
    } else if (node.kind === 'behavior') {
      if (node.params.behavior === 'chaining') components.add('Conductive Arc');
      if (node.params.behavior === 'pulling') physicsImpulse = -Math.abs(physicsImpulse || 38);
      manaCost += 4;
    } else if (node.kind === 'elemental_reaction') {
      baseDamage = Math.round(baseDamage * 1.15);
      components.add('Ember Trail');
    } else if (node.kind === 'vfx' && node.params.particleCount) {
      particleCount = node.params.particleCount;
    }
  }

  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const ec = ELEMENT_COLORS[element] ?? ELEMENT_COLORS.void;

  return {
    ...base,
    element,
    archetype,
    colorPrimary: base.colorPrimary || ec.primary,
    colorSecondary: base.colorSecondary || ec.glow,
    baseDamage: Math.round(clamp(baseDamage, ER_SPELL_LIMITS.baseDamage.min, ER_SPELL_LIMITS.baseDamage.max)),
    radius: Number(clamp(radius, ER_SPELL_LIMITS.radius.min, ER_SPELL_LIMITS.radius.max).toFixed(1)),
    physicsImpulse: Math.round(
      clamp(physicsImpulse, ER_SPELL_LIMITS.physicsImpulse.min, ER_SPELL_LIMITS.physicsImpulse.max),
    ),
    particleCount: Math.round(
      clamp(particleCount, ER_SPELL_LIMITS.particleCount.min, ER_SPELL_LIMITS.particleCount.max),
    ),
    manaCost: Math.round(clamp(manaCost, ER_SPELL_LIMITS.manaCost.min, ER_SPELL_LIMITS.manaCost.max)),
    cooldown: Number(clamp(cooldown, ER_SPELL_LIMITS.cooldown.min, ER_SPELL_LIMITS.cooldown.max).toFixed(1)),
    components: Array.from(components).slice(0, ER_SPELL_LIMITS.maxComponents),
    nodeGraph: graph,
  };
}

export interface GraphEvalContext {
  targetIsWet: boolean;
  targetIsBurning: boolean;
  targetIsFrozen: boolean;
  hitWallOrGround: boolean;
  targetWithinRadius: boolean;
}

export interface GraphEvalResult {
  bonusMultiplier: number;
  chainTargets: number;
  triggerExplosion: boolean;
  explosionDamage: number;
  explosionRadius: number;
  spawnFragments: boolean;
  extraForce: number;
  igniteEnv: boolean;
}

function checkCondition(cond: SpellConditionType | undefined, ctx: GraphEvalContext): boolean {
  switch (cond) {
    case 'target_is_wet':
      return ctx.targetIsWet;
    case 'target_is_burning':
      return ctx.targetIsBurning;
    case 'target_is_frozen':
      return ctx.targetIsFrozen;
    case 'hit_wall_or_ground':
      return ctx.hitWallOrGround;
    case 'target_within_radius':
      return ctx.targetWithinRadius;
    default:
      return false;
  }
}

/**
 * Pure data-only graph traversal evaluating IF conditions and downstream spell nodes.
 * Zero code evaluation or arbitrary script execution.
 */
export function evaluateConditionalGraph(
  graph: SpellNodeGraph | undefined,
  ctx: GraphEvalContext,
): GraphEvalResult {
  const result: GraphEvalResult = {
    bonusMultiplier: 1.0,
    chainTargets: 0,
    triggerExplosion: false,
    explosionDamage: 0,
    explosionRadius: 4.5,
    spawnFragments: false,
    extraForce: 0,
    igniteEnv: false,
  };
  if (!graph || graph.nodes.length === 0) return result;

  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const visited = new Set<string>();
  const queue: string[] = graph.nodes.filter((n) => n.kind === 'element_source').map((n) => n.id);

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const node = nodeMap.get(id);
    if (!node) continue;

    if (node.kind === 'behavior' && node.params.behavior === 'chaining') {
      result.chainTargets = Math.max(result.chainTargets, 3);
    } else if (node.kind === 'elemental_reaction') {
      result.bonusMultiplier *= Math.min(2.0, Math.max(1.0, node.params.reactionBonus ?? 1.4));
      if (node.params.igniteEnv) result.igniteEnv = true;
    } else if (node.kind === 'explosion') {
      result.triggerExplosion = true;
      result.explosionDamage = Math.max(result.explosionDamage, node.params.damage ?? 80);
      result.explosionRadius = Math.max(result.explosionRadius, node.params.radius ?? 5.5);
      if (node.params.spawnFragments) result.spawnFragments = true;
    } else if (node.kind === 'physics_force') {
      result.extraForce += node.params.force ?? 25;
    }

    const outgoing = graph.edges.filter((e) => e.fromNodeId === id);
    if (node.kind === 'condition') {
      const matched = checkCondition(node.params.condition, ctx);
      for (const edge of outgoing) {
        if ((matched && edge.fromPort === 'then') || (!matched && edge.fromPort === 'else')) {
          queue.push(edge.toNodeId);
        }
      }
    } else {
      for (const edge of outgoing) {
        queue.push(edge.toNodeId);
      }
    }
  }

  return result;
}
