import { describe, expect, it } from 'vitest';
import {
  applyElementalReaction,
  consumeArcaneCharge,
  countActiveStatuses,
  type ElementalState,
} from '../src/magic/elementalReactions';
import { SPELLS } from '../src/magic/spellDatabase';
import { MAGIC_ELEMENTS } from '../src/core/constants';
import { ER_SPELL_LIMITS, parseAndValidateErSpell } from '../src/magic/customSpellSchema';
import { sanitizeImportedNodeGraph } from '../src/magic/spellGraphSanitizer';
import { createDefaultFireballGraph } from '../src/magic/spellNodeGraph';

const fresh = (o: Partial<ElementalState> = {}): ElementalState => ({
  wetTimer: 0, burnTimer: 0, freezeTimer: 0, shockTimer: 0, stunTimer: 0, ...o,
});

describe('elemental reactions', () => {
  it('water wets and extinguishes; fire evaporates wetness', () => {
    const s = fresh({ burnTimer: 3 });
    applyElementalReaction(s, 'water', 3, 1);
    expect(s.wetTimer).toBeGreaterThan(0);
    expect(s.burnTimer).toBe(0);
    const r = applyElementalReaction(s, 'fire', 3, 1);
    expect(s.wetTimer).toBe(0);
    expect(r.multiplier).toBeLessThan(1);
  });

  it('ice flash-freezes wet targets; fire thaws frozen; earth shatters frozen', () => {
    const s = fresh({ wetTimer: 4 });
    const r = applyElementalReaction(s, 'ice', 3, 1);
    expect(s.freezeTimer).toBeGreaterThan(0);
    expect(r.multiplier).toBeCloseTo(1.35);
    const shatter = applyElementalReaction(s, 'earth', 3, 1);
    expect(shatter.multiplier).toBeCloseTo(1.6);
    expect(s.freezeTimer).toBe(0);
    const f = fresh({ freezeTimer: 3 });
    applyElementalReaction(f, 'fire', 3, 1);
    expect(f.freezeTimer).toBe(0);
    expect(f.wetTimer).toBeGreaterThan(0);
  });

  it('lightning conducts through wet targets and shocks them', () => {
    const s = fresh({ wetTimer: 4 });
    const r = applyElementalReaction(s, 'lightning', 3, 1);
    expect(r.multiplier).toBeCloseTo(1.45);
    expect(s.shockTimer).toBeGreaterThan(0);
    expect(applyElementalReaction(fresh(), 'lightning', 3, 1).multiplier).toBe(1);
  });

  it('wind fans flames and dries wet targets', () => {
    const b = fresh({ burnTimer: 2 });
    applyElementalReaction(b, 'wind', 3, 1);
    expect(b.burnTimer).toBe(4);
    const w = fresh({ wetTimer: 5 });
    applyElementalReaction(w, 'wind', 3, 1);
    expect(w.wetTimer).toBe(2);
  });

  it('arcane ignores resistance and detonates stacked statuses', () => {
    const resisted = applyElementalReaction(fresh(), 'arcane', 3, 0.65);
    expect(resisted.multiplier).toBe(1);
    const s = fresh({ wetTimer: 3, burnTimer: 3, shockTimer: 3 });
    expect(countActiveStatuses(s)).toBe(3);
    const r = applyElementalReaction(s, 'arcane', 3, 1);
    expect(r.multiplier).toBeCloseTo(1.9);
    expect(countActiveStatuses(s)).toBe(0);
    expect(r.reaction).toContain('Arcane Overload');
  });

  it('arcane surge amplifies exactly three casts then expires', () => {
    const amp = { charges: 3, expiresAt: 10 };
    for (let i = 0; i < 3; i++) expect(consumeArcaneCharge(amp, 1).damageMult).toBeCloseTo(1.6);
    expect(consumeArcaneCharge(amp, 1).damageMult).toBe(1);
    const expired = { charges: 2, expiresAt: 5 };
    expect(consumeArcaneCharge(expired, 6).damageMult).toBe(1);
  });

  it('arcane is a registered magic element with spells', () => {
    expect(MAGIC_ELEMENTS).toContain('arcane');
    expect(SPELLS.arcane_bolt.element).toBe('arcane');
    expect(SPELLS.arcane_surge.castType).toBe('buff');
  });
});

describe('.er-spell node graph import hardening', () => {
  const baseSpell = () => ({
    formatVersion: 1, id: 'x1', name: 'Test', description: 'd', creator: 'me',
    element: 'fire', rarity: 'rare', archetype: 'projectile', components: ['projectile'],
    colorPrimary: '#ff0000', colorSecondary: '#00ff00',
    manaCost: 20, cooldown: 3, baseDamage: 50, radius: 4, duration: 2, particleCount: 60,
    physicsImpulse: 20, physicsObjectLimit: 4, statusEffect: 'none', collection: 'c',
    favorite: false, createdAt: '2026-01-01T00:00:00.000Z',
  });

  it('accepts the default fireball graph', () => {
    const res = sanitizeImportedNodeGraph(createDefaultFireballGraph());
    expect(res.errors).toEqual([]);
    expect(res.graph?.nodes.length).toBeGreaterThan(2);
  });

  it('clamps absurd explosion damage and force', () => {
    const g = createDefaultFireballGraph();
    g.nodes.find((n) => n.kind === 'explosion')!.params.damage = 1e9;
    g.nodes.find((n) => n.kind === 'physics_force')!.params.force = 99999;
    const res = sanitizeImportedNodeGraph(g);
    expect(res.graph!.nodes.find((n) => n.kind === 'explosion')!.params.damage).toBe(ER_SPELL_LIMITS.baseDamage.max);
    expect(res.graph!.nodes.find((n) => n.kind === 'physics_force')!.params.force).toBe(70);
  });

  it('rejects cycles, unknown kinds, dangling edges and script labels', () => {
    const cyc = createDefaultFireballGraph();
    cyc.edges.push({ id: 'bad', fromNodeId: 'n_out', fromPort: 'out', toNodeId: 'n_elem' });
    expect(sanitizeImportedNodeGraph(cyc).graph).toBeNull();

    const kind = JSON.parse(JSON.stringify(createDefaultFireballGraph()));
    kind.nodes[1].kind = 'run_code';
    expect(sanitizeImportedNodeGraph(kind).graph).toBeNull();

    const dangling = createDefaultFireballGraph();
    dangling.edges.push({ id: 'd', fromNodeId: 'n_elem', fromPort: 'out', toNodeId: 'ghost' });
    expect(sanitizeImportedNodeGraph(dangling).graph).toBeNull();

    const script = createDefaultFireballGraph();
    script.nodes[0].label = '<script>alert(1)</script>';
    expect(sanitizeImportedNodeGraph(script).graph).toBeNull();
  });

  it('drops unknown params and rejects oversize graphs via full spell import', () => {
    const spell: any = baseSpell();
    const g: any = JSON.parse(JSON.stringify(createDefaultFireballGraph()));
    g.nodes[0].params.evil = 'process.exit()';
    spell.nodeGraph = g;
    const ok = parseAndValidateErSpell(JSON.stringify(spell));
    expect(ok.ok).toBe(true);
    expect((ok.spell!.nodeGraph!.nodes[0].params as any).evil).toBeUndefined();

    const big: any = baseSpell();
    big.nodeGraph = { nodes: Array.from({ length: 30 }, (_, i) => ({ id: `n${i}`, kind: 'vfx', label: 'v', x: 0, y: 0, params: {} })), edges: [] };
    expect(parseAndValidateErSpell(JSON.stringify(big)).ok).toBe(false);
  });
});
