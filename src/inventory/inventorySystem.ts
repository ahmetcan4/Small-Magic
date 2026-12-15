import type {
  CraftingRecipe,
  EquippedItems,
  InventoryEntry,
  ItemStats,
} from '../core/types';
import { ITEMS } from './itemDatabase';

export function getUpgradedEntryStats(entry: InventoryEntry | null): ItemStats {
  if (!entry) return {};
  const def = ITEMS[entry.itemId];
  if (!def?.stats) return {};
  const scale = 1 + entry.upgradeLevel * 0.14;
  return {
    attackPower: def.stats.attackPower ? Math.round(def.stats.attackPower * scale) : 0,
    spellPower: def.stats.spellPower ? Math.round(def.stats.spellPower * scale) : 0,
    maxHp: def.stats.maxHp ? Math.round(def.stats.maxHp * scale) : 0,
    maxMana: def.stats.maxMana ? Math.round(def.stats.maxMana * scale) : 0,
    maxStamina: def.stats.maxStamina ? Math.round(def.stats.maxStamina * scale) : 0,
    defense: def.stats.defense ? Math.round(def.stats.defense * scale) : 0,
    critChance: def.stats.critChance ? def.stats.critChance * (1 + entry.upgradeLevel * 0.04) : 0,
    manaRegen: def.stats.manaRegen ? def.stats.manaRegen * (1 + entry.upgradeLevel * 0.08) : 0,
  };
}

export function getEquipmentStats(equipped: EquippedItems): ItemStats {
  const totals: Required<ItemStats> = {
    attackPower: 0,
    spellPower: 0,
    maxHp: 0,
    maxMana: 0,
    maxStamina: 0,
    defense: 0,
    critChance: 0,
    manaRegen: 0,
  };

  for (const entry of [equipped.weapon, equipped.armor, equipped.accessory]) {
    const s = getUpgradedEntryStats(entry);
    totals.attackPower += s.attackPower ?? 0;
    totals.spellPower += s.spellPower ?? 0;
    totals.maxHp += s.maxHp ?? 0;
    totals.maxMana += s.maxMana ?? 0;
    totals.maxStamina += s.maxStamina ?? 0;
    totals.defense += s.defense ?? 0;
    totals.critChance += s.critChance ?? 0;
    totals.manaRegen += s.manaRegen ?? 0;
  }
  return totals;
}

export function addItemToInventory(
  inventory: InventoryEntry[],
  itemId: string,
  quantity = 1,
  upgradeLevel = 0,
): InventoryEntry[] {
  const def = ITEMS[itemId];
  if (!def) return inventory;
  const next = inventory.map((e) => ({ ...e }));
  const stackable = def.category === 'consumable' || def.category === 'material' || def.category === 'quest';
  if (stackable) {
    const existing = next.find((e) => e.itemId === itemId);
    if (existing) {
      existing.quantity += quantity;
      return next;
    }
  }
  for (let i = 0; i < (stackable ? 1 : quantity); i++) {
    next.push({
      itemId,
      quantity: stackable ? quantity : 1,
      upgradeLevel,
    });
  }
  return next;
}

export function removeItemFromInventory(
  inventory: InventoryEntry[],
  itemId: string,
  quantity = 1,
): InventoryEntry[] {
  let remaining = quantity;
  const next: InventoryEntry[] = [];
  for (const entry of inventory) {
    if (entry.itemId === itemId && remaining > 0) {
      if (entry.quantity > remaining) {
        next.push({ ...entry, quantity: entry.quantity - remaining });
        remaining = 0;
      } else {
        remaining -= entry.quantity;
      }
    } else {
      next.push({ ...entry });
    }
  }
  return next;
}

export function countItem(inventory: InventoryEntry[], itemId: string): number {
  return inventory
    .filter((e) => e.itemId === itemId)
    .reduce((sum, e) => sum + e.quantity, 0);
}

export function canCraftRecipe(
  recipe: CraftingRecipe,
  inventory: InventoryEntry[],
  gold: number,
  playerLevel: number,
): boolean {
  if (playerLevel < recipe.requiredLevel || gold < recipe.goldCost) return false;
  return recipe.ingredients.every((ing) => countItem(inventory, ing.itemId) >= ing.quantity);
}

export function executeCraftRecipe(
  recipe: CraftingRecipe,
  inventory: InventoryEntry[],
  gold: number,
  playerLevel: number,
): { success: boolean; inventory: InventoryEntry[]; gold: number } {
  if (!canCraftRecipe(recipe, inventory, gold, playerLevel)) {
    return { success: false, inventory, gold };
  }
  let updated = inventory;
  for (const ing of recipe.ingredients) {
    updated = removeItemFromInventory(updated, ing.itemId, ing.quantity);
  }
  updated = addItemToInventory(updated, recipe.resultItemId, recipe.resultQuantity);
  return {
    success: true,
    inventory: updated,
    gold: gold - recipe.goldCost,
  };
}

export function upgradeEquipmentEntry(
  entry: InventoryEntry,
  gold: number,
): { success: boolean; entry: InventoryEntry; gold: number; cost: number } {
  const cost = (entry.upgradeLevel + 1) * 90;
  if (entry.upgradeLevel >= 10 || gold < cost) {
    return { success: false, entry, gold, cost };
  }
  return {
    success: true,
    entry: { ...entry, upgradeLevel: entry.upgradeLevel + 1 },
    gold: gold - cost,
    cost,
  };
}
