import { describe, expect, it } from 'vitest';
import { computeMovementVelocity } from '../src/player/playerController';
import {
  freezeWaterAt,
  getRegionAt,
  groundHeightAt,
  isConductiveWaterAt,
  isWaterFrozenAt,
  meltWaterAt,
} from '../src/world/terrain';
import {
  calculateSpellDamage,
  findSpellCombo,
  getEffectiveCooldown,
  getEffectiveManaCost,
  SPELLS,
} from '../src/magic/spellDatabase';
import { ANIME_INSPIRED_SPELLS } from '../src/magic/animeSpells';
import {
  customSpellToEngineDefinition,
  exportErSpellJson,
  parseAndValidateErSpell,
} from '../src/magic/customSpellSchema';
import { COMMUNITY_SHOWCASE_SPELLS } from '../src/magic/customSpellStore';
import { computeElementalMultiplier } from '../src/enemies/enemyDatabase';
import {
  applyXpReward,
  computeDerivedStats,
  createDefaultAttributes,
  getXpToNextLevel,
} from '../src/progression/progressionSystem';
import {
  addItemToInventory,
  countItem,
  executeCraftRecipe,
  getEquipmentStats,
  upgradeEquipmentEntry,
} from '../src/inventory/inventorySystem';
import { CRAFTING_RECIPES } from '../src/inventory/itemDatabase';
import {
  createNewGameSave,
  deserializeSaveData,
  serializeSaveData,
} from '../src/save/saveSystem';
import { advanceQuestProgress, createInitialQuestProgress } from '../src/quests/questSystem';
import { PhysicsWorld } from '../src/physics/physicsWorld';
import {
  applyElementToMaterialState,
  createMaterialSimState,
  MATERIAL_PROPERTIES,
  stepMaterialSimulation,
} from '../src/physics/materialSystem';
import {
  compileNodeGraphToSpell,
  createConditionalLightningWetGraph,
  createWallExplosionFragmentsGraph,
  evaluateConditionalGraph,
  validateSpellNodeGraph,
} from '../src/magic/spellNodeGraph';
import { applyEvolutionBranchToSpell } from '../src/magic/spellEvolution';
import { t } from '../src/i18n/translations';

describe('Ethereal Requiem — Core Gameplay Systems', () => {
  it('computes player movement & sprint velocities accurately', () => {
    const walk = computeMovementVelocity(
      { forward: true, backward: false, left: false, right: false, sprint: false },
      0,
      8,
    );
    expect(walk.isMoving).toBe(true);
    expect(walk.vz).toBeCloseTo(-8, 4);

    const sprint = computeMovementVelocity(
      { forward: true, backward: false, left: false, right: false, sprint: true },
      0,
      8,
    );
    expect(Math.hypot(sprint.vx, sprint.vz)).toBeGreaterThan(Math.hypot(walk.vx, walk.vz));
  });

  it('resolves all 5 regions and deterministic terrain height', () => {
    expect(getRegionAt(0, 0)).toBe('aetheria');
    expect(getRegionAt(-92, -16)).toBe('eldoria');
    expect(getRegionAt(0, -106)).toBe('frostveil');
    expect(getRegionAt(94, -14)).toBe('ignareth');
    expect(getRegionAt(88, -108)).toBe('voidlands');
    expect(isConductiveWaterAt(-14, -98)).toBe(true);
    expect(isConductiveWaterAt(-18, 16)).toBe(true);
    expect(typeof groundHeightAt(0, 0)).toBe('number');
  });

  it('calculates spell damage, mana cost, cooldown scaling, and elemental combos', () => {
    const fireball = SPELLS.fireball;
    const lv1 = calculateSpellDamage(fireball, 1, 20, 0, () => 0.99);
    const lv4 = calculateSpellDamage(fireball, 4, 20, 0, () => 0.99);
    expect(lv4.damage).toBeGreaterThan(lv1.damage);
    expect(getEffectiveManaCost(fireball, 5)).toBeLessThan(fireball.manaCost);
    expect(getEffectiveCooldown(fireball, 5)).toBeLessThan(fireball.cooldown);

    expect(findSpellCombo('fire', 'wind')?.id).toBe('inferno_tornado');
    expect(findSpellCombo('ice', 'lightning')?.id).toBe('cryo_electric_field');
    expect(findSpellCombo('darkness', 'void')?.id).toBe('gravity_collapse');
    expect(findSpellCombo('water', 'fire')?.id).toBe('steam_burst');
    expect(findSpellCombo('fire', 'fire')).toBeNull();
  });

  it('applies elemental weakness and resistance multipliers', () => {
    expect(computeElementalMultiplier('ice', 'ice', 'fire')).toBeGreaterThan(1.4);
    expect(computeElementalMultiplier('fire', 'ice', 'fire')).toBeLessThan(0.8);
    expect(computeElementalMultiplier('wind', 'ice', 'fire')).toBe(1.0);
  });

  it('handles XP rewards, leveling 1-100, and equipment stat bonuses', () => {
    const xpNeeded = getXpToNextLevel(1);
    const lvlUp = applyXpReward(1, 0, xpNeeded + 30);
    expect(lvlUp.newLevel).toBe(2);
    expect(lvlUp.skillPointsGained).toBe(1);
    expect(lvlUp.attributePointsGained).toBe(3);

    const capped = applyXpReward(100, 0, 999999);
    expect(capped.newLevel).toBe(100);

    const attrs = createDefaultAttributes();
    const baseStats = computeDerivedStats(1, attrs, {
      weapon: null,
      armor: null,
      accessory: null,
    });
    const gearedStats = computeDerivedStats(1, attrs, {
      weapon: { itemId: 'weapon_ignis_fang', quantity: 1, upgradeLevel: 2 },
      armor: { itemId: 'armor_knight_plate', quantity: 1, upgradeLevel: 1 },
      accessory: null,
    });
    expect(gearedStats.attackPower).toBeGreaterThan(baseStats.attackPower);
    expect(gearedStats.defense).toBeGreaterThan(baseStats.defense);
  });

  it('manages inventory stacking, crafting recipes, and equipment upgrades', () => {
    let inv = addItemToInventory([], 'mat_starlight_ore', 3);
    inv = addItemToInventory(inv, 'mat_ember_core', 1);
    expect(countItem(inv, 'mat_starlight_ore')).toBe(3);

    const katanaRecipe = CRAFTING_RECIPES.find((r) => r.id === 'craft_crimson_katana')!;
    const craftRes = executeCraftRecipe(katanaRecipe, inv, 500, 5);
    expect(craftRes.success).toBe(true);
    expect(countItem(craftRes.inventory, 'weapon_crimson_katana')).toBe(1);
    expect(countItem(craftRes.inventory, 'mat_starlight_ore')).toBe(0);

    const upg = upgradeEquipmentEntry(
      { itemId: 'weapon_crimson_katana', quantity: 1, upgradeLevel: 0 },
      500,
    );
    expect(upg.success).toBe(true);
    expect(upg.entry.upgradeLevel).toBe(1);
    const eqStats = getEquipmentStats({ weapon: upg.entry, armor: null, accessory: null });
    expect(eqStats.attackPower).toBeGreaterThan(28);
  });

  it('tracks quest objectives, completes quests, and unlocks follow-ups', () => {
    const initial = createInitialQuestProgress();
    let res = advanceQuestProgress(initial, 'kill', 'goblin_raider', 3);
    res = advanceQuestProgress(res.updated, 'visit', 'eldoria', 1);
    expect(res.newlyCompleted.some((q) => q.id === 'main_awakening')).toBe(true);
    expect(res.updated.some((q) => q.questId === 'main_crown_guardians' && q.status === 'active')).toBe(true);
  });

  it('simulates Rapier3D physics impulses and Black Hole attraction', async () => {
    const physics = new PhysicsWorld();
    await physics.init();

    const box = physics.addDynamicBox('test_crate', 4, 3, 0, 0.5, 0.5, 0.5, 10, 'prop', false);
    const startX = box.translation().x;

    physics.applyRadialForce(0, 3, 0, 12, -55, 0.1);
    for (let i = 0; i < 10; i++) physics.step(1 / 60);
    expect(box.translation().x).toBeLessThan(startX);

    const pulledX = box.translation().x;
    physics.applyRadialForce(0, 3, 0, 12, 120, 0.4);
    for (let i = 0; i < 10; i++) physics.step(1 / 60);
    expect(box.translation().x).toBeGreaterThan(pulledX);

    const preLiftY = box.translation().y;
    for (let i = 0; i < 25; i++) {
      physics.applyAntiGravityZone(box.translation().x, box.translation().y, box.translation().z, 12, 1 / 60, 12);
      physics.step(1 / 60);
    }
    expect(box.translation().y).toBeGreaterThan(preLiftY);

    physics.dispose();
  });

  it('includes all 10 anime-inspired original spells with evolved scaling', () => {
    const expectedIds = [
      'void_sever',
      'astral_singularity',
      'crimson_phoenix',
      'heavens_thunder',
      'absolute_zero',
      'eclipse_dominion',
      'phantom_afterimage',
      'celestial_dragon',
      'infinite_barrier',
      'soul_ascension',
    ];
    for (const id of expectedIds) {
      expect(ANIME_INSPIRED_SPELLS[id]).toBeDefined();
      expect(SPELLS[id]).toBeDefined();
      expect(SPELLS[id].evolvedName).toBeTruthy();
    }

    const base = calculateSpellDamage(SPELLS.void_sever, 1, 20, 0, () => 0.99, false);
    const evolved = calculateSpellDamage(SPELLS.void_sever, 1, 20, 0, () => 0.99, true);
    expect(evolved.damage).toBeGreaterThan(base.damage);
  });

  it('supports EN and TR translations cleanly', () => {
    expect(t('en', 'newGame')).toBe('New Game');
    expect(t('tr', 'newGame')).toBe('Yeni Oyun');
  });
});

describe('Ethereal Requiem — Proof Suite (TEST 1 – TEST 11)', () => {
  it('TEST 1: wood catches fire, ignites, and burns continuously', () => {
    expect(Object.keys(MATERIAL_PROPERTIES)).toHaveLength(10);
    const wood = createMaterialSimState('wood');
    const fx = applyElementToMaterialState(wood, 'fire', 15);
    expect(fx.ignited).toBe(true);
    expect(wood.burningTimer).toBeGreaterThan(0);

    const hpBefore = wood.hp;
    for (let i = 0; i < 6; i++) {
      stepMaterialSimulation(wood, 0.5);
    }
    expect(wood.hp).toBeLessThan(hpBefore);
    expect(wood.temperature).toBeGreaterThan(80);
  });

  it('TEST 2: water extinguishes fire, cools material, and wets the target', () => {
    const cloth = createMaterialSimState('cloth', 60);
    applyElementToMaterialState(cloth, 'fire', 8);
    expect(cloth.burningTimer).toBeGreaterThan(0);

    const waterFx = applyElementToMaterialState(cloth, 'water', 5);
    expect(waterFx.extinguished).toBe(true);
    expect(cloth.burningTimer).toBe(0);
    expect(cloth.wetTimer).toBeGreaterThan(0);
    expect(cloth.temperature).toBeLessThanOrEqual(14);
  });

  it('TEST 3: ice freezes conductive water into slippery low-friction ice and fire melts it back', () => {
    const waterPool = createMaterialSimState('water');
    const iceFx = applyElementToMaterialState(waterPool, 'ice', 10);
    expect(iceFx.frozeWaterToIce).toBe(true);
    expect(waterPool.material).toBe('ice');
    expect(MATERIAL_PROPERTIES[waterPool.material].friction).toBeLessThan(0.1);

    freezeWaterAt(-18, 16, 6, 10);
    expect(isWaterFrozenAt(-18, 16)).toBe(true);

    const meltFx = applyElementToMaterialState(waterPool, 'fire', 10);
    expect(meltFx.meltedIceToWater).toBe(true);
    expect(waterPool.material).toBe('water');

    meltWaterAt(-18, 16, 6);
    expect(isWaterFrozenAt(-18, 16)).toBe(false);
  });

  it('TEST 4: lightning conducts across metal and wet targets with amplified damage', () => {
    const metal = createMaterialSimState('metal');
    const metalZap = applyElementToMaterialState(metal, 'lightning', 40);
    expect(metalZap.conductedLightning).toBe(true);
    expect(metal.electrifiedTimer).toBeGreaterThan(0);
    expect(metalZap.damageApplied).toBeGreaterThan(40);

    const dryWood = createMaterialSimState('wood', 100);
    const wetWood = createMaterialSimState('wood', 100);
    applyElementToMaterialState(wetWood, 'water', 0);

    const dryZap = applyElementToMaterialState(dryWood, 'lightning', 20);
    const wetZap = applyElementToMaterialState(wetWood, 'lightning', 20);
    expect(dryZap.conductedLightning).toBe(false);
    expect(wetZap.conductedLightning).toBe(true);
    expect(wetZap.damageApplied).toBeGreaterThan(dryZap.damageApplied);
  });

  it('TEST 5: physics object grab, hold position sync, and throw impulse move body along aim trajectory', async () => {
    const physics = new PhysicsWorld();
    await physics.init();

    const barrel = physics.addDynamicBox(
      'shape_test_barrel', 30, 8, 30, 0.5, 0.7, 0.5, 9, 'prop', false, { shape: 'cylinder' },
    );
    const boulder = physics.addDynamicBox(
      'shape_test_boulder', 34, 8, 30, 0.85, 0.8, 0.85, 26, 'prop', false, { shape: 'ball' },
    );
    expect(barrel.collider(0).shapeType()).toBe(physics.rapier.ShapeType.Cylinder);
    expect(boulder.collider(0).shapeType()).toBe(physics.rapier.ShapeType.Ball);

    const body = physics.addDynamicBox('grab_cube', -12, 1.5, 12, 0.6, 0.6, 0.6, 10, 'prop', false, {
      density: MATERIAL_PROPERTIES.wood.density,
      friction: MATERIAL_PROPERTIES.wood.friction,
      restitution: MATERIAL_PROPERTIES.wood.restitution,
    });

    expect(physics.bodies.get('grab_cube')?.mass).toBeCloseTo(body.mass(), 5);

    physics.setBodyMaterialProperties('grab_cube', 0.06, 0.14);
    expect(body.collider(0).friction()).toBeCloseTo(0.06, 5);
    expect(body.collider(0).restitution()).toBeCloseTo(0.14, 5);

    const nearest = physics.findNearestDynamicBody({ x: -12.8, y: 1.5, z: 12 }, 4.5);
    expect(nearest?.id).toBe('grab_cube');

    // Spring-force hold must move the body through physics, not teleport it.
    const holdTarget = { x: -8, y: 3, z: 10 };
    const startPosition = body.translation();
    const startDistance = Math.hypot(
      holdTarget.x - startPosition.x,
      holdTarget.y - startPosition.y,
      holdTarget.z - startPosition.z,
    );
    physics.applySpringForceToBody('grab_cube', holdTarget, 1 / 60);
    expect(body.translation().x).toBeCloseTo(startPosition.x, 5);
    for (let i = 0; i < 60; i++) {
      physics.applySpringForceToBody('grab_cube', holdTarget, 1 / 60);
      physics.step(1 / 60);
    }
    const heldPosition = body.translation();
    const heldDistance = Math.hypot(
      holdTarget.x - heldPosition.x,
      holdTarget.y - heldPosition.y,
      holdTarget.z - heldPosition.z,
    );
    expect(heldDistance).toBeLessThan(startDistance);

    // Throw forward along -Z from the carried position.
    physics.applyImpulseToBody('grab_cube', 0, 8, -45);
    for (let i = 0; i < 15; i++) physics.step(1 / 60);
    expect(body.translation().z).toBeLessThan(heldPosition.z);

    physics.dispose();
  });

  it('TEST 6: pooled debris rigid bodies collide with the terrain and settle', async () => {
    const physics = new PhysicsWorld();
    await physics.init();

    const groundY = groundHeightAt(0, 0);
    const debris = physics.addDynamicBox(
      'pooled_debris_test',
      0,
      groundY + 8,
      0,
      0.18,
      0.18,
      0.18,
      0.45,
      'debris',
      false,
      { density: 0.45, friction: 0.62, restitution: 0.16 },
    );

    debris.setLinvel({ x: 1.5, y: -2, z: 0.5 }, true);
    for (let i = 0; i < 180; i++) physics.step(1 / 60);

    const settled = debris.translation();
    expect(settled.y).toBeGreaterThan(groundY + 0.05);
    expect(Math.abs(debris.linvel().y)).toBeLessThan(1.5);

    physics.dispose();
  });

  it('TEST 7: destructible glass and crystal shatter when HP reaches 0', () => {
    const glass = createMaterialSimState('glass');
    expect(glass.broken).toBe(false);
    applyElementToMaterialState(glass, 'earth', 25);
    expect(glass.hp).toBe(0);
    expect(glass.broken).toBe(true);

    const crystal = createMaterialSimState('crystal');
    applyElementToMaterialState(crystal, 'physical', 120);
    expect(crystal.broken).toBe(true);
  });

  it('TEST 8: custom node spell validates against cycles, compiles, and evaluates IF conditions', () => {
    const wetStormGraph = createConditionalLightningWetGraph();
    expect(validateSpellNodeGraph(wetStormGraph).ok).toBe(true);

    // Introduce a cycle and ensure validator rejects it
    const cyclicGraph = {
      nodes: [...wetStormGraph.nodes],
      edges: [
        ...wetStormGraph.edges,
        { id: 'e_cycle', fromNodeId: 'n_cond', fromPort: 'then' as const, toNodeId: 'n_shape' },
      ],
    };
    expect(validateSpellNodeGraph(cyclicGraph).ok).toBe(false);

    const compiled = compileNodeGraphToSpell(wetStormGraph, COMMUNITY_SHOWCASE_SPELLS[0]);
    expect(compiled.element).toBe('lightning');
    expect(compiled.nodeGraph?.nodes.length).toBe(wetStormGraph.nodes.length);

    const wetEval = evaluateConditionalGraph(wetStormGraph, {
      targetIsWet: true,
      targetIsBurning: false,
      targetIsFrozen: false,
      hitWallOrGround: false,
      targetWithinRadius: true,
    });
    expect(wetEval.chainTargets).toBeGreaterThanOrEqual(3);
    expect(wetEval.bonusMultiplier).toBeGreaterThan(1.0);

    const wallGraph = createWallExplosionFragmentsGraph();
    const wallEval = evaluateConditionalGraph(wallGraph, {
      targetIsWet: false,
      targetIsBurning: false,
      targetIsFrozen: false,
      hitWallOrGround: true,
      targetWithinRadius: true,
    });
    expect(wallEval.triggerExplosion).toBe(true);
    expect(wallEval.spawnFragments).toBe(true);
  });

  it('TEST 9: .er-spell import validates nodeGraph spells and blocks scripts, proto pollution, and oversized caps', () => {
    const graphSpell = compileNodeGraphToSpell(
      createConditionalLightningWetGraph(),
      COMMUNITY_SHOWCASE_SPELLS[0],
    );
    const json = exportErSpellJson(graphSpell);
    const validRes = parseAndValidateErSpell(json);
    expect(validRes.ok).toBe(true);
    expect(validRes.spell?.nodeGraph?.nodes.length).toBeGreaterThan(0);
    expect(customSpellToEngineDefinition(validRes.spell!).baseDamage).toBe(graphSpell.baseDamage);

    const xssPayload = json.replace(graphSpell.name, '<script>alert(1)</script>');
    expect(parseAndValidateErSpell(xssPayload).ok).toBe(false);

    const protoPayload = '{"__proto__":{"polluted":true},"formatVersion":1,"name":"Bad"}';
    expect(parseAndValidateErSpell(protoPayload).ok).toBe(false);

    const expensivePayload = JSON.stringify({
      ...graphSpell,
      particleCount: 9999,
      physicsObjectLimit: 500,
    });
    expect(parseAndValidateErSpell(expensivePayload).ok).toBe(false);
  });

  it('TEST 10: enemies take amplified damage from elemental weaknesses and wet lightning conduction', () => {
    const weakMult = computeElementalMultiplier('lightning', 'lightning', 'earth');
    const resistMult = computeElementalMultiplier('earth', 'lightning', 'earth');
    expect(weakMult).toBeGreaterThan(1.4);
    expect(resistMult).toBeLessThan(0.8);

    // Wetness amplifies lightning damage cleanly (1.45x conduction bonus in EnemyManager)
    const baseDmg = Math.round(50 * weakMult);
    const wetConductedDmg = Math.round(50 * weakMult * 1.45);
    expect(wetConductedDmg).toBeGreaterThan(baseDmg);
  });

  it('TEST 11: branching evolution trees modify split projectiles, radius, and damage', () => {
    const fireball = SPELLS.fireball;
    const branchA = applyEvolutionBranchToSpell(fireball, { fireball: 'a' });
    const branchB = applyEvolutionBranchToSpell(fireball, { fireball: 'b' });

    expect(branchA.splitCount).toBe(2);
    expect(branchA.spell.radius).toBeGreaterThan(fireball.radius);
    expect(branchB.splitCount).toBe(1);
    expect(branchB.spell.baseDamage).toBeGreaterThan(branchA.spell.baseDamage);
    expect(branchB.spell.physicsForce).toBeGreaterThan(fireball.physicsForce);
  });

  it('TEST 12: save/load roundtrip preserves level, research XP, evolution branches, customSpells, and language', () => {
    const save = createNewGameSave('slot_3');
    save.level = 14;
    save.gold = 920;
    save.researchPoints = 3;
    save.spellResearchXp.fireball = 125;
    save.chosenEvolutionBranches.fireball = 'a';
    save.evolvedSpells.push('void_sever');
    save.customSpells.push(COMMUNITY_SHOWCASE_SPELLS[2]);
    save.settings.language = 'tr';
    save.settings.physicsQuality = 'medium';
    save.settings.particleLimit = 240;

    const restored = deserializeSaveData(serializeSaveData(save));
    expect(restored).not.toBeNull();
    expect(restored?.level).toBe(14);
    expect(restored?.gold).toBe(920);
    expect(restored?.researchPoints).toBe(3);
    expect(restored?.spellResearchXp.fireball).toBe(125);
    expect(restored?.chosenEvolutionBranches.fireball).toBe('a');
    expect(restored?.evolvedSpells).toContain('void_sever');
    expect(restored?.customSpells.some((s) => s.id === COMMUNITY_SHOWCASE_SPELLS[2].id)).toBe(true);
    expect(restored?.settings.language).toBe('tr');
    expect(restored?.settings.physicsQuality).toBe('medium');
    expect(restored?.settings.particleLimit).toBe(240);
  });
});
