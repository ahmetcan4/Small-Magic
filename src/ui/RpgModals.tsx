import React, { useState } from 'react';
import { Hammer, MapPin, Shield, Sparkles, Swords, X } from 'lucide-react';
import type {
  ActiveScreen,
  GameSettings,
  GraphicsPreset,
  PlayerAttributes,
  RegionId,
  SaveSlotData,
} from '../core/types';
import { ELEMENT_COLORS, GRAPHICS_PRESETS, MAGIC_ELEMENTS, RARITY_STYLES } from '../core/constants';
import { computeDerivedStats, getXpToNextLevel } from '../progression/progressionSystem';
import { CRAFTING_RECIPES, ITEMS } from '../inventory/itemDatabase';
import { canCraftRecipe, countItem, getUpgradedEntryStats } from '../inventory/inventorySystem';
import { SPELL_COMBOS, SPELL_LIST, SPELLS } from '../magic/spellDatabase';
import { SPELL_EVOLUTION_TREES } from '../magic/spellEvolution';
import { NPCS, QUEST_LIST } from '../quests/questSystem';
import { REGION_LIST, REGIONS } from '../regions/regionData';
import { t } from '../i18n/translations';

interface RpgModalsProps {
  screen: ActiveScreen;
  saveData: SaveSlotData;
  activeNpcId: string | null;
  playerPos: [number, number, number];
  onClose: () => void;
  onAllocateAttribute: (attr: keyof PlayerAttributes) => void;
  onUpgradeSpell: (spellId: string) => void;
  onChooseEvolutionBranch: (spellId: string, branchId: 'a' | 'b') => void;
  onAssignSpell: (spellId: string, target: 'q' | 'e' | 'r' | number) => void;
  onUseOrEquipItem: (index: number) => void;
  onUpgradeSlot: (slot: 'weapon' | 'armor' | 'accessory') => void;
  onCraftRecipe: (recipeId: string) => void;
  onFastTravel: (regionId: RegionId) => void;
  onAcceptQuest: (questId: string) => void;
  onHealAtNpc: () => void;
  onUpdateSettings: (settings: GameSettings) => void;
  onSaveSlot: (slotId: string) => void;
  onReturnToMenu: () => void;
  onRespawn: () => void;
}

export const RpgModals: React.FC<RpgModalsProps> = ({
  screen,
  saveData,
  activeNpcId,
  playerPos,
  onClose,
  onAllocateAttribute,
  onUpgradeSpell,
  onChooseEvolutionBranch,
  onAssignSpell,
  onUseOrEquipItem,
  onUpgradeSlot,
  onCraftRecipe,
  onFastTravel,
  onAcceptQuest,
  onHealAtNpc,
  onUpdateSettings,
  onSaveSlot,
  onReturnToMenu,
  onRespawn,
}) => {
  const lang = saveData.settings.language;
  const [charTab, setCharTab] = useState<'gear' | 'craft'>('gear');
  const [dialogueNodeId, setDialogueNodeId] = useState('root');

  if (screen === 'playing' || screen === 'menu' || screen === 'loading') return null;

  const derived = computeDerivedStats(saveData.level, saveData.attributes, saveData.equipped);

  const modalShell = (title: string, subtitle: string, children: React.ReactNode) => (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4 md:p-8">
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col bg-[#0c1120] border border-white/15 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-6">{children}</div>
      </div>
    </div>
  );

  if (screen === 'character') {
    return modalShell(
      'Astra — Character, Inventory & Forge',
      `Level ${saveData.level} · ${saveData.gold} Gold · ${saveData.attributePoints} Attribute Points available`,
      <div className="space-y-6">
        <div className="flex items-center gap-2 p-1 bg-slate-900 rounded-lg w-fit">
          <button
            onClick={() => setCharTab('gear')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              charTab === 'gear' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Attributes & Gear
          </button>
          <button
            onClick={() => setCharTab('craft')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              charTab === 'craft' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Arcane Forge & Crafting
          </button>
        </div>

        {charTab === 'gear' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Attributes & Derived Stats */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900/75 border border-white/10 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-white">Attributes</span>
                  <span className="text-xs font-mono-num text-amber-300">
                    Points: {saveData.attributePoints}
                  </span>
                </div>
                {(
                  [
                    ['vitality', 'Vitality (HP)'],
                    ['arcana', 'Arcana (Mana & Spell)'],
                    ['might', 'Might (Sword Attack)'],
                    ['swiftness', 'Swiftness (Crit & Speed)'],
                    ['ward', 'Ward (Defense)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-semibold text-white">
                        {saveData.attributes[key]}
                      </span>
                      <button
                        disabled={saveData.attributePoints <= 0}
                        onClick={() => onAllocateAttribute(key)}
                        className="px-2 py-0.5 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-35 text-white font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-slate-900/75 border border-white/10 rounded-xl p-4 grid grid-cols-2 gap-2 text-xs">
                <div className="text-slate-400">Max HP: <span className="text-white font-mono-num">{derived.maxHp}</span></div>
                <div className="text-slate-400">Max Mana: <span className="text-white font-mono-num">{derived.maxMana}</span></div>
                <div className="text-slate-400">Attack Power: <span className="text-white font-mono-num">{derived.attackPower}</span></div>
                <div className="text-slate-400">Spell Power: <span className="text-white font-mono-num">{derived.spellPower}</span></div>
                <div className="text-slate-400">Defense: <span className="text-white font-mono-num">{derived.defense}</span></div>
                <div className="text-slate-400">Crit Chance: <span className="text-white font-mono-num">{Math.round(derived.critChance * 100)}%</span></div>
                <div className="text-slate-400 col-span-2">
                  XP: <span className="text-amber-300 font-mono-num">{saveData.xp} / {getXpToNextLevel(saveData.level)}</span>
                </div>
              </div>
            </div>

            {/* Right: Equipped Slots & Inventory */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['weapon', 'armor', 'accessory'] as const).map((slot) => {
                  const entry = saveData.equipped[slot];
                  const def = entry ? ITEMS[entry.itemId] : null;
                  const rarity = def ? RARITY_STYLES[def.rarity] : RARITY_STYLES.common;
                  const stats = getUpgradedEntryStats(entry);
                  const upgCost = entry ? (entry.upgradeLevel + 1) * 90 : 0;
                  return (
                    <div
                      key={slot}
                      className="p-3 rounded-xl border space-y-1.5"
                      style={{ borderColor: rarity.border, backgroundColor: rarity.bg }}
                    >
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">{slot}</div>
                      <div className="text-xs font-semibold" style={{ color: rarity.color }}>
                        {def ? `${def.name}${entry && entry.upgradeLevel > 0 ? ` +${entry.upgradeLevel}` : ''}` : 'Empty'}
                      </div>
                      {def && entry && (
                        <>
                          <div className="text-[11px] text-slate-300 font-mono-num">
                            {stats.attackPower ? `ATK +${stats.attackPower} ` : ''}
                            {stats.spellPower ? `MAG +${stats.spellPower} ` : ''}
                            {stats.defense ? `DEF +${stats.defense} ` : ''}
                            {stats.maxHp ? `HP +${stats.maxHp}` : ''}
                          </div>
                          {entry.upgradeLevel < 10 && (
                            <button
                              disabled={saveData.gold < upgCost}
                              onClick={() => onUpgradeSlot(slot)}
                              className="w-full mt-1 py-1 text-[11px] font-semibold rounded bg-amber-600/90 hover:bg-amber-500 disabled:opacity-40 text-white cursor-pointer"
                            >
                              Upgrade ({upgCost}g)
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="bg-slate-900/75 border border-white/10 rounded-xl p-4 space-y-2">
                <div className="text-sm font-semibold text-white">Inventory ({saveData.inventory.length})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                  {saveData.inventory.map((entry, idx) => {
                    const def = ITEMS[entry.itemId];
                    if (!def) return null;
                    const r = RARITY_STYLES[def.rarity];
                    return (
                      <div
                        key={`${entry.itemId}_${idx}`}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border bg-slate-950/60"
                        style={{ borderColor: r.border }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate" style={{ color: r.color }}>
                            {def.name} {entry.upgradeLevel > 0 ? `+${entry.upgradeLevel}` : ''}{' '}
                            {entry.quantity > 1 ? `×${entry.quantity}` : ''}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{def.description}</div>
                        </div>
                        {(def.category === 'consumable' || def.slot) && (
                          <button
                            onClick={() => onUseOrEquipItem(idx)}
                            className="px-2.5 py-1 text-[11px] font-semibold rounded bg-violet-600 hover:bg-violet-500 text-white shrink-0 cursor-pointer"
                          >
                            {def.category === 'consumable' ? 'Use' : 'Equip'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CRAFTING_RECIPES.map((rec) => {
              const resItem = ITEMS[rec.resultItemId];
              const craftable = canCraftRecipe(rec, saveData.inventory, saveData.gold, saveData.level);
              if (!resItem) return null;
              const r = RARITY_STYLES[resItem.rarity];
              return (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl border bg-slate-900/75 flex flex-col justify-between gap-3"
                  style={{ borderColor: r.border }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold" style={{ color: r.color }}>
                        {resItem.name} {rec.resultQuantity > 1 ? `×${rec.resultQuantity}` : ''}
                      </span>
                      <span className="text-xs font-mono-num text-slate-400">Req Lv.{rec.requiredLevel}</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{resItem.description}</p>
                    <div className="mt-2 space-y-0.5 text-xs font-mono-num text-slate-300">
                      {rec.ingredients.map((ing) => {
                        const have = countItem(saveData.inventory, ing.itemId);
                        return (
                          <div key={ing.itemId}>
                            {ITEMS[ing.itemId]?.name}: {have} / {ing.quantity}
                          </div>
                        );
                      })}
                      <div>Gold Cost: {rec.goldCost}g</div>
                    </div>
                  </div>
                  <button
                    disabled={!craftable}
                    onClick={() => onCraftRecipe(rec.id)}
                    className="flex items-center justify-center gap-2 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>Forge Item</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>,
    );
  }

  if (screen === 'skills') {
    return modalShell(
      'Elemental Grimoire & Branching Evolution Tree',
      `Skill Points: ${saveData.skillPoints} · ${t(lang, 'researchPointsLabel')}: ${saveData.researchPoints} · Evolved: ${saveData.evolvedSpells.length}/10`,
      <div className="space-y-6">
        {/* Branching Evolution Trees */}
        <div className="bg-slate-900/80 border border-violet-400/25 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-violet-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t(lang, 'branchResearchTitle')}</span>
            </div>
            <span className="text-xs font-mono-num text-amber-300">
              {t(lang, 'researchPointsLabel')}: {saveData.researchPoints}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.values(SPELL_EVOLUTION_TREES).map((tree) => {
              const spell = SPELLS[tree.spellId];
              if (!spell) return null;
              const chosen = saveData.chosenEvolutionBranches[tree.spellId];
              const xp = saveData.spellResearchXp[tree.spellId] ?? 0;
              return (
                <div key={tree.spellId} className="p-3 rounded-lg bg-slate-950/75 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{spell.name}</span>
                    <span className="font-mono-num text-slate-400">Research XP: {xp}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[tree.branchA, tree.branchB].map((br) => {
                      const active = chosen === br.branchId;
                      return (
                        <button
                          key={br.branchId}
                          disabled={Boolean(chosen) || saveData.researchPoints <= 0}
                          onClick={() => onChooseEvolutionBranch(tree.spellId, br.branchId)}
                          className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-violet-700/60 border-violet-400 text-white'
                              : 'bg-slate-900/80 border-white/10 hover:border-sky-400 disabled:opacity-50 text-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-sky-300">
                            Branch {br.branchId.toUpperCase()}: {br.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{br.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-white/10 rounded-xl p-4">
          <div className="text-xs font-semibold text-amber-300 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Functional Elemental Combinations</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-300">
            {SPELL_COMBOS.map((c) => (
              <div key={c.id} className="p-2.5 rounded-lg bg-slate-950/60 border border-white/10">
                <span className="font-semibold" style={{ color: c.colorHex }}>{c.name}</span>{' '}
                <span className="text-slate-400">({c.elements.join(' + ')})</span> — {c.description}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {MAGIC_ELEMENTS.map((el) => {
            const elSpells = SPELL_LIST.filter((s) => s.element === el);
            const col = ELEMENT_COLORS[el];
            return (
              <div key={el} className="space-y-2">
                <h3 className="text-sm font-semibold" style={{ color: col.glow }}>
                  {col.label} Magic
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {elSpells.map((sp) => {
                    const lv = saveData.spellLevels[sp.id] ?? 1;
                    const isEvolved = saveData.evolvedSpells.includes(sp.id);
                    const displayName = isEvolved && sp.evolvedName ? sp.evolvedName : sp.name;
                    const displayDesc =
                      isEvolved && sp.evolvedDescription ? sp.evolvedDescription : sp.description;

                    return (
                      <div
                        key={sp.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                          isEvolved
                            ? 'bg-[#17122a] border-amber-400/50'
                            : 'bg-slate-900/80 border-white/10'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold text-white truncate">
                              {displayName}
                            </span>
                            <span className="text-[11px] font-mono-num text-amber-300 shrink-0">
                              Lv.{lv}/5
                            </span>
                          </div>
                          {sp.isAnimeSignature && (
                            <div className="text-[10px] mt-0.5 text-fuchsia-300">
                              {isEvolved ? 'Evolved Form Active (+38% Power)' : sp.unlockSource}
                            </div>
                          )}
                          <p className="text-[11px] text-slate-400 mt-1">{displayDesc}</p>
                          <div className="text-[11px] font-mono-num text-slate-300 mt-1.5">
                            DMG {sp.baseDamage} · Mana {sp.manaCost} · CD {sp.cooldown}s
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <button
                            disabled={saveData.skillPoints <= 0 || lv >= 5}
                            onClick={() => onUpgradeSpell(sp.id)}
                            className="w-full py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-35 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            {lv >= 5 ? 'Maxed' : 'Upgrade (+16% DMG)'}
                          </button>
                          <div className="flex items-center gap-1 text-[10px]">
                            {[0, 1, 2, 3, 4].map((slotIdx) => (
                              <button
                                key={slotIdx}
                                onClick={() => onAssignSpell(sp.id, slotIdx)}
                                className={`flex-1 py-1 rounded border cursor-pointer ${
                                  saveData.equippedSpellIds[slotIdx] === sp.id
                                    ? 'bg-sky-600 border-sky-400 text-white'
                                    : 'bg-slate-950 border-white/10 text-slate-300'
                                }`}
                              >
                                {slotIdx + 1}
                              </button>
                            ))}
                            <button
                              onClick={() => onAssignSpell(sp.id, 'e')}
                              className={`px-2 py-1 rounded border cursor-pointer ${
                                saveData.eSpellId === sp.id
                                  ? 'bg-amber-600 border-amber-400 text-white'
                                  : 'bg-slate-950 border-white/10 text-slate-300'
                              }`}
                            >
                              E
                            </button>
                            {sp.isUltimate && (
                              <button
                                onClick={() => onAssignSpell(sp.id, 'r')}
                                className={`px-2 py-1 rounded border cursor-pointer ${
                                  saveData.rUltimateId === sp.id
                                    ? 'bg-rose-600 border-rose-400 text-white'
                                    : 'bg-slate-950 border-white/10 text-slate-300'
                                }`}
                              >
                                R
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>,
    );
  }

  if (screen === 'map') {
    const mapCoord = (x: number, z: number) => ({
      left: `${((x + 165) / 330) * 100}%`,
      top: `${((z + 165) / 330) * 100}%`,
    });
    return modalShell(
      'World Map of Aetheria & Outer Realms',
      'Click any discovered Sanctuary Shrine to Fast Travel instantly',
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 relative aspect-square bg-[#080d1c] border border-white/15 rounded-xl overflow-hidden">
          {REGION_LIST.map((reg) => {
            const p = mapCoord(reg.center[0], reg.center[1]);
            const discovered = saveData.discoveredRegions.includes(reg.id);
            return (
              <button
                key={reg.id}
                disabled={!discovered}
                onClick={() => onFastTravel(reg.id)}
                style={{ left: p.left, top: p.top, transform: 'translate(-50%, -50%)' }}
                className={`absolute px-3 py-2 rounded-xl border text-left transition-transform hover:scale-105 ${
                  discovered
                    ? 'bg-slate-900/90 border-sky-400/55 text-white cursor-pointer'
                    : 'bg-slate-950/75 border-white/10 text-slate-500'
                }`}
              >
                <div className="text-xs font-semibold flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-sky-400" />
                  <span>{reg.name}</span>
                </div>
                <div className="text-[10px] font-mono-num text-slate-400">
                  Lv.{reg.recommendedLevel[0]}–{reg.recommendedLevel[1]}
                </div>
              </button>
            );
          })}
          {/* Player Live Dot */}
          <div
            style={{
              ...mapCoord(playerPos[0], playerPos[2]),
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-white shadow"
            title="Astra"
          />
        </div>

        <div className="lg:col-span-5 space-y-3">
          {REGION_LIST.map((reg) => {
            const discovered = saveData.discoveredRegions.includes(reg.id);
            return (
              <div
                key={reg.id}
                className="p-3.5 rounded-xl bg-slate-900/75 border border-white/10 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-white">
                    {reg.name} · {reg.subtitle}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{reg.description}</div>
                </div>
                <button
                  disabled={!discovered}
                  onClick={() => onFastTravel(reg.id)}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-35 text-xs font-semibold text-white shrink-0 cursor-pointer"
                >
                  {discovered ? 'Travel' : 'Locked'}
                </button>
              </div>
            );
          })}
        </div>
      </div>,
    );
  }

  if (screen === 'quests') {
    return modalShell(
      'Quest Journal',
      `Starlight Shards Collected: ${saveData.collectedShards.length}/10 · Bosses Vanquished: ${saveData.defeatedBosses.length}/3`,
      <div className="space-y-3">
        {QUEST_LIST.map((q) => {
          const prog = saveData.quests.find((p) => p.questId === q.id);
          const status = prog?.status ?? 'undiscovered';
          return (
            <div key={q.id} className="p-4 rounded-xl bg-slate-900/75 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-white">
                  {q.title} · <span className="text-xs text-violet-300 capitalize">{q.category}</span>
                </div>
                <span className="text-xs font-mono-num capitalize text-amber-300">{status}</span>
              </div>
              <p className="text-xs text-slate-300">{q.description}</p>
              <div className="space-y-1 pt-1">
                {q.objectives.map((obj) => {
                  const cur = prog?.counts[obj.id] ?? 0;
                  return (
                    <div key={obj.id} className="flex justify-between text-xs font-mono-num text-slate-300">
                      <span>{obj.description}</span>
                      <span>{cur} / {obj.requiredCount}</span>
                    </div>
                  );
                })}
              </div>
              <div className="text-[11px] font-mono-num text-slate-400">
                Rewards: {q.rewards.xp} XP · {q.rewards.gold} Gold
              </div>
            </div>
          );
        })}
      </div>,
    );
  }

  if (screen === 'dialogue' && activeNpcId) {
    const npc = NPCS.find((n) => n.id === activeNpcId) ?? NPCS[0];
    const node = npc.dialogues[dialogueNodeId] ?? npc.dialogues[npc.rootDialogueId];
    return (
      <div className="fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
        <div className="w-full max-w-2xl bg-[#0c1120]/96 border border-white/20 rounded-2xl p-6 space-y-4">
          <div>
            <div className="text-sm font-display font-bold text-amber-300">{node.speaker}</div>
            <div className="text-[11px] text-slate-400">{npc.title}</div>
          </div>
          <p className="text-sm text-slate-100 leading-relaxed">{node.text}</p>
          <div className="flex flex-col gap-2 pt-2">
            {node.choices.map((ch, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (ch.acceptQuestId) onAcceptQuest(ch.acceptQuestId);
                  if (ch.healPlayer) onHealAtNpc();
                  if (ch.openShop) {
                    setDialogueNodeId('root');
                    onClose();
                    return;
                  }
                  if (ch.nextNodeId) {
                    setDialogueNodeId(ch.nextNodeId);
                  } else {
                    setDialogueNodeId('root');
                    onClose();
                  }
                }}
                className="text-left px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-violet-700/60 border border-white/10 text-xs font-medium text-white cursor-pointer"
              >
                {ch.text}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'settings') {
    const g = saveData.settings.graphics;
    const a = saveData.settings.audio;
    return modalShell(
      'Graphics, Audio & Controls Settings',
      'Optimized for mid-range GPUs (1080p 30–60 FPS)',
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4 bg-slate-900/75 border border-white/10 rounded-xl p-4">
          <div className="text-sm font-semibold text-white">Graphics Preset</div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['low', 'medium', 'high', 'ultra'] as GraphicsPreset[]).map((p) => (
              <button
                key={p}
                onClick={() =>
                  onUpdateSettings({
                    ...saveData.settings,
                    graphics: { ...GRAPHICS_PRESETS[p] },
                  })
                }
                className={`py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  g.preset === p ? 'bg-violet-600 text-white' : 'bg-slate-950 text-slate-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <label className="block text-xs text-slate-300 space-y-1">
            <span>Render Scale ({Math.round(g.renderScale * 100)}%)</span>
            <input
              type="range"
              min={0.5}
              max={1.25}
              step={0.05}
              value={g.renderScale}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  graphics: { ...g, renderScale: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>

          <label className="block text-xs text-slate-300 space-y-1">
            <span>View Distance ({g.viewDistance}m)</span>
            <input
              type="range"
              min={90}
              max={260}
              step={10}
              value={g.viewDistance}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  graphics: { ...g, viewDistance: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>

          <label className="flex items-center justify-between text-xs text-slate-300">
            <span>Post-Process Bloom</span>
            <input
              type="checkbox"
              checked={g.bloom}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  graphics: { ...g, bloom: e.target.checked },
                })
              }
            />
          </label>
        </div>

        <div className="space-y-4 bg-slate-900/75 border border-white/10 rounded-xl p-4">
          <div className="text-sm font-semibold text-white">Audio & Mouse</div>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Master Volume ({Math.round(a.masterVolume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={a.masterVolume}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  audio: { ...a, masterVolume: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Music Volume ({Math.round(a.musicVolume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={a.musicVolume}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  audio: { ...a, musicVolume: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>SFX Volume ({Math.round(a.sfxVolume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={a.sfxVolume}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  audio: { ...a, sfxVolume: Number(e.target.value) },
                })
              }
              className="w-full"
            />
          </label>
          <label className="flex items-center justify-between text-xs text-slate-300">
            <span>Mute All Audio</span>
            <input
              type="checkbox"
              checked={a.muted}
              onChange={(e) =>
                onUpdateSettings({
                  ...saveData.settings,
                  audio: { ...a, muted: e.target.checked },
                })
              }
            />
          </label>

          <div className="pt-2 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>{t(lang, 'languageLabel')}</span>
              <div className="flex gap-1.5">
                {(['en', 'tr'] as const).map((code) => (
                  <button
                    key={code}
                    onClick={() =>
                      onUpdateSettings({
                        ...saveData.settings,
                        language: code,
                      })
                    }
                    className={`px-3 py-1 rounded text-xs font-semibold uppercase cursor-pointer ${
                      saveData.settings.language === code
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-950 text-slate-300'
                    }`}
                  >
                    {code === 'en' ? 'English' : 'Türkçe'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>{t(lang, 'physicsQualityLabel')}</span>
              <div className="flex gap-1">
                {(['low', 'medium', 'high'] as const).map((pq) => (
                  <button
                    key={pq}
                    onClick={() =>
                      onUpdateSettings({
                        ...saveData.settings,
                        physicsQuality: pq,
                      })
                    }
                    className={`px-2.5 py-1 rounded text-xs capitalize cursor-pointer ${
                      saveData.settings.physicsQuality === pq
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-950 text-slate-300'
                    }`}
                  >
                    {pq}
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs text-slate-300 space-y-1">
              <span>
                {t(lang, 'particleLimitLabel')} ({saveData.settings.particleLimit})
              </span>
              <input
                type="range"
                min={60}
                max={300}
                step={20}
                value={saveData.settings.particleLimit}
                onChange={(e) =>
                  onUpdateSettings({
                    ...saveData.settings,
                    particleLimit: Number(e.target.value),
                  })
                }
                className="w-full"
              />
            </label>
          </div>
        </div>
      </div>,
    );
  }

  if (screen === 'paused') {
    return modalShell(
      t(lang, 'gamePaused'),
      `Current Region: ${REGIONS[saveData.region].name} · Level ${saveData.level}`,
      <div className="flex flex-col gap-3 max-w-sm mx-auto">
        <button
          onClick={onClose}
          className="py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
        >
          {t(lang, 'resumeGame')}
        </button>
        <div className="grid grid-cols-3 gap-2">
          {['slot_1', 'slot_2', 'slot_3'].map((sid) => (
            <button
              key={sid}
              onClick={() => onSaveSlot(sid)}
              className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Save {sid.replace('slot_', '#')}
            </button>
          ))}
        </div>
        <button
          onClick={onReturnToMenu}
          className="py-2.5 rounded-lg bg-slate-900 border border-white/15 hover:bg-slate-800 text-sm font-medium text-slate-200 cursor-pointer"
        >
          {t(lang, 'returnMainMenu')}
        </button>
      </div>,
    );
  }

  if (screen === 'gameover' || screen === 'victory') {
    const isVictory = screen === 'victory';
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6">
        <div className="max-w-md w-full bg-[#0d1221] border border-white/15 rounded-2xl p-8 text-center space-y-5">
          <div className="mx-auto w-12 h-12 rounded-full bg-violet-700/40 flex items-center justify-center">
            {isVictory ? <Shield className="w-6 h-6 text-amber-300" /> : <Swords className="w-6 h-6 text-rose-400" />}
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            {isVictory ? 'Requiem Fulfilled' : 'Astra Has Fallen'}
          </h2>
          <p className="text-sm text-slate-300">
            {isVictory
              ? 'Void Emperor Malakor has been vanquished and the Shattered Crown is restored. You may continue exploring or experimenting in Sandbox mode.'
              : 'Your spirit returns to the nearest Sanctuary Shrine with all progress intact.'}
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={isVictory ? onClose : onRespawn}
              className="py-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white cursor-pointer"
            >
              {isVictory ? 'Continue Sandbox Exploration' : 'Respawn at Sanctuary Shrine'}
            </button>
            <button
              onClick={onReturnToMenu}
              className="py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  void SPELLS;
  return null;
};
