import { describe, expect, it } from 'vitest';
import { computeMovementVelocity } from '../src/player/playerController';
import { getRegionAt, groundHeightAt, isConductiveWaterAt } from '../src/world/terrain';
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

  it('serializes and restores versioned save data without loss', () => {
    const save = createNewGameSave('slot_2');
    save.level = 14;
    save.gold = 920;
    save.defeatedBosses.push('frost_queen');
    const json = serializeSaveData(save);
    const restored = deserializeSaveData(json);
    expect(restored).not.toBeNull();
    expect(restored?.level).toBe(14);
    expect(restored?.gold).toBe(920);
    expect(restored?.defeatedBosses).toContain('frost_queen');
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

    // Apply negative force (Black Hole at origin) -> pulls crate toward x=0
    physics.applyRadialForce(0, 3, 0, 12, -55, 0.1);
    for (let i = 0; i < 10; i++) {
      physics.step(1 / 60);
    }
    expect(box.translation().x).toBeLessThan(startX);

    // Apply positive force (Explosion at origin) -> pushes crate outward
    const pulledX = box.translation().x;
    physics.applyRadialForce(0, 3, 0, 12, 120, 0.4);
    for (let i = 0; i < 10; i++) {
      physics.step(1 / 60);
    }
    expect(box.translation().x).toBeGreaterThan(pulledX);

    // Apply Eclipse Dominion anti-gravity zone -> lifts crate upward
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

  it('validates .er-spell data-only imports, enforces complexity caps, and blocks unsafe payloads', () => {
    const sample = COMMUNITY_SHOWCASE_SPELLS[0];
    const json = exportErSpellJson(sample);
    const validRes = parseAndValidateErSpell(json);
    expect(validRes.ok).toBe(true);
    expect(validRes.spell?.name).toBe(sample.name);
    expect(customSpellToEngineDefinition(validRes.spell!).baseDamage).toBe(sample.baseDamage);

    // Reject script injection attempt
    const xssPayload = json.replace(sample.name, '<script>alert(1)</script>');
    expect(parseAndValidateErSpell(xssPayload).ok).toBe(false);

    // Reject prototype-pollution keys
    const protoPayload = '{"__proto__":{"polluted":true},"formatVersion":1,"name":"Bad"}';
    expect(parseAndValidateErSpell(protoPayload).ok).toBe(false);

    // Reject excessive complexity / out-of-bounds particles
    const expensivePayload = JSON.stringify({
      ...sample,
      particleCount: 9999,
      physicsObjectLimit: 500,
    });
    expect(parseAndValidateErSpell(expensivePayload).ok).toBe(false);
  });

  it('persists evolvedSpells and customSpells in SaveSlotData roundtrip', () => {
    const save = createNewGameSave('slot_3');
    save.evolvedSpells.push('void_sever');
    save.customSpells.push(COMMUNITY_SHOWCASE_SPELLS[2]);
    const restored = deserializeSaveData(serializeSaveData(save));
    expect(restored?.evolvedSpells).toContain('void_sever');
    expect(restored?.customSpells.some((s) => s.id === COMMUNITY_SHOWCASE_SPELLS[2].id)).toBe(true);
  });
});
