import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { PhysicsWorld } from '../src/physics/physicsWorld';
import { DestructionSystem } from '../src/destruction/destructionSystem';
import { SpellSystem, type SpellHitTarget } from '../src/magic/spellSystem';
import {
  activateBuff, cooldownRate, createBuffState, enemyDetectMultiplier, meleeDamageMultiplier,
  meleeRadiusMultiplier, moveSpeedMultiplier, spellDamageMultiplier, tickBuffs,
} from '../src/magic/playerBuffs';
import { SPELLS } from '../src/magic/spellDatabase';

async function setup() {
  const physics = new PhysicsWorld();
  await physics.init();
  const scene = new THREE.Scene();
  const gradient = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  const destruction = new DestructionSystem(scene, physics, gradient);
  const log = { dash: null as null | { dir: THREE.Vector3; dist: number }, tp: null as null | [number, number], buffs: [] as string[] };
  const spells = new SpellSystem(scene, physics, destruction, {
    onPlaySfx: () => {}, onComboTriggered: () => {}, onHealPlayer: () => {}, onCameraShake: () => {},
    onAirLiftPlayer: () => {}, onTriggerAscension: () => {}, onTriggerBarrier: () => {},
    onDashPlayer: (dir, dist) => { log.dash = { dir, dist }; },
    onTeleportPlayer: (x, z) => { log.tp = [x, z]; },
    onPlayerBuff: (k) => { log.buffs.push(k); },
  });
  return { physics, spells, log };
}

function dummyTarget(id: string, x: number, z: number, hits: Array<{ dmg: number; el: string; status?: string }>): SpellHitTarget {
  return {
    id, position: new THREE.Vector3(x, 0, z), radius: 0.8,
    applyHit: (dmg, el, _c, _kb, status) => { hits.push({ dmg, el, status }); },
  };
}

describe('player buffs', () => {
  it('apply, scale gameplay numbers and expire', () => {
    const b = createBuffState();
    expect(moveSpeedMultiplier(b)).toBe(1);
    activateBuff(b, 'haste');
    activateBuff(b, 'shadow_form');
    activateBuff(b, 'spirit_blade');
    expect(moveSpeedMultiplier(b)).toBeCloseTo(1.45 * 1.2);
    expect(cooldownRate(b)).toBe(2);
    expect(meleeDamageMultiplier(b)).toBeCloseTo(1.6 * 1.3);
    expect(meleeRadiusMultiplier(b)).toBe(1.4);
    expect(spellDamageMultiplier(b)).toBe(1.25);
    expect(enemyDetectMultiplier(b)).toBe(0.35);
    tickBuffs(b, 30);
    expect(moveSpeedMultiplier(b)).toBe(1);
    expect(enemyDetectMultiplier(b)).toBe(1);
  });
});

describe('signature abilities cast through SpellSystem', () => {
  const origin = new THREE.Vector3(0, 0, 0);
  const aim = new THREE.Vector3(0, 0, 1);

  it('all new abilities exist with cost, cooldown and are signature spells', () => {
    for (const id of ['crimson_rend', 'spirit_blade', 'lightning_dash', 'spatial_blink', 'time_acceleration', 'shadow_transformation', 'shadow_summons', 'arcane_bolt', 'arcane_surge']) {
      const s = SPELLS[id];
      expect(s, id).toBeDefined();
      expect(s.manaCost).toBeGreaterThan(0);
      expect(s.cooldown).toBeGreaterThan(0);
    }
  });

  it('Stormstep Dash moves the player and shocks only enemies on the path', async () => {
    const { spells, log, physics } = await setup();
    const onPath: any[] = [], offPath: any[] = [];
    const targets = [dummyTarget('a', 0, 8, onPath), dummyTarget('b', 12, 8, offPath)];
    let mana = 100;
    expect(spells.castSpell('lightning_dash', origin, aim, 1, 0, 0, (m) => { mana -= m; }, targets)).toBe(true);
    expect(log.dash!.dist).toBe(SPELLS.lightning_dash.range);
    expect(onPath.length).toBe(1);
    expect(onPath[0].status).toBe('shocked');
    expect(offPath.length).toBe(0);
    expect(mana).toBeLessThan(100);
    // cooldown blocks a recast
    expect(spells.castSpell('lightning_dash', origin, aim, 1, 0, 0, () => {}, targets)).toBe(false);
    physics.dispose();
  });

  it('Rift Blink teleports to the aim point and damages nearby foes at the exit', async () => {
    const { spells, log, physics } = await setup();
    const hits: any[] = [];
    spells.castSpell('spatial_blink', origin, aim, 1, 0, 0, () => {}, [dummyTarget('t', 0, SPELLS.spatial_blink.range, hits)]);
    expect(log.tp![0]).toBeCloseTo(0);
    expect(log.tp![1]).toBeCloseTo(SPELLS.spatial_blink.range);
    expect(hits.length).toBe(1);
    physics.dispose();
  });

  it('timed buff spells notify the player with the right buff kind', async () => {
    const { spells, log, physics } = await setup();
    for (const id of ['spirit_blade', 'time_acceleration', 'shadow_transformation']) {
      spells.castSpell(id, origin, aim, 1, 0, 0, () => {}, []);
    }
    expect(log.buffs).toEqual(['spirit_blade', 'haste', 'shadow_form']);
    physics.dispose();
  });

  it('Umbral Legion summons capped servants that hunt and damage the nearest enemy', async () => {
    const { spells, physics } = await setup();
    const hits: any[] = [];
    const t = dummyTarget('prey', 6, 4, hits);
    spells.castSpell('shadow_summons', origin, aim, 1, 0, 0, () => {}, [t]);
    expect(spells.summons.servants.length).toBe(3);
    for (let i = 0; i < 300; i++) spells.update(1 / 60, [t], origin);
    expect(hits.length).toBeGreaterThan(3);
    expect(hits.every((h) => h.el === 'darkness')).toBe(true);
    // re-summoning never exceeds the cap
    spells.cooldowns['shadow_summons'] = 0;
    spells.castSpell('shadow_summons', origin, aim, 1, 0, 0, () => {}, [t]);
    expect(spells.summons.servants.length).toBeLessThanOrEqual(3);
    // servants expire
    for (let i = 0; i < 60 * 14; i++) spells.update(1 / 60, [t], origin);
    expect(spells.summons.servants.length).toBe(0);
    physics.dispose();
  });

  it('Arcane Surge amplifies the next casts and then stops', async () => {
    const { spells, physics } = await setup();
    const base: any[] = [], amp1: any[] = [], later: any[] = [];
    // Crimson Rend is a projectile-like wave; use the direct AoE Flame Wave for deterministic instant damage.
    const run = (hits: any[]) => {
      spells.cooldowns['flame_wave'] = 0;
      spells.castSpell('flame_wave', origin, aim, 1, 0, 0, () => {}, [dummyTarget('x', 0, 2, hits)]);
    };
    run(base);
    spells.castSpell('arcane_surge', origin, aim, 1, 0, 0, () => {}, []);
    run(amp1);
    run(later); run(later); run(later);
    expect(amp1[0].dmg).toBeGreaterThan(base[0].dmg * 1.5);
    // three charges used (amp1 + 2 of later); the fourth cast is back to normal damage
    expect(later[later.length - 1].dmg).toBe(base[0].dmg);
    physics.dispose();
  });
});
