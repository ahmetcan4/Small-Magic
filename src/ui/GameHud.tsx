import React, { useState } from 'react';
import { Compass, Flame, HelpCircle, MapPin, Pause, Shield, Sparkles, User, Wand2 } from 'lucide-react';
import type { ActiveScreen, CustomSpellData, FloatingDamageNumber, HudSnapshot } from '../core/types';
import { ELEMENT_COLORS } from '../core/constants';
import { SPELLS } from '../magic/spellDatabase';
import { QUESTS } from '../quests/questSystem';
import { t } from '../i18n/translations';

interface GameHudProps {
  hud: HudSnapshot;
  customSpells: CustomSpellData[];
  evolvedSpells: string[];
  damageNumbers: FloatingDamageNumber[];
  onSelectSpellSlot: (idx: number) => void;
  onOpenScreen: (screen: ActiveScreen) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  customSpells,
  evolvedSpells,
  damageNumbers,
  onSelectSpellSlot,
  onOpenScreen,
}) => {
  const [showKeyHelp, setShowKeyHelp] = useState(false);

  const resolveHotbarSpell = (id: string) => {
    const builtIn = SPELLS[id];
    if (builtIn) {
      const evolved = evolvedSpells.includes(id);
      return {
        name: evolved && builtIn.evolvedName ? builtIn.evolvedName : builtIn.name,
        color: ELEMENT_COLORS[builtIn.element].primary,
        evolved,
      };
    }
    const custom = customSpells.find((c) => c.id === id);
    if (custom) {
      return {
        name: custom.name,
        color: custom.colorPrimary,
        evolved: false,
      };
    }
    return null;
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const manaPct = Math.max(0, Math.min(100, (hud.mana / Math.max(1, hud.maxMana)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const xpPct = hud.xpToNext > 0 ? Math.min(100, (hud.xp / hud.xpToNext) * 100) : 100;

  const formatTime = (h: number) => {
    const hrs = Math.floor(h) % 24;
    const mins = Math.floor((h - Math.floor(h)) * 60);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Floating Damage Numbers */}
      {damageNumbers.map((d) => {
        const col = ELEMENT_COLORS[d.element]?.glow ?? '#ffffff';
        return (
          <div
            key={d.id}
            style={{
              left: `${d.screenX}px`,
              top: `${d.screenY}px`,
              color: col,
              opacity: Math.min(1, d.ttl * 1.8),
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute font-mono-num font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
              d.isCombo ? 'text-2xl' : d.isCrit ? 'text-xl' : 'text-base'
            }`}
          >
            {d.isCombo ? 'COMBO ' : ''}
            {d.amount}
            {d.isCrit ? '!' : ''}
          </div>
        );
      })}

      {/* Top-Left: Astra Vitals & Region */}
      <div className="absolute top-4 left-4 w-72 bg-[#0a0e1b]/88 border border-white/12 rounded-xl p-3.5 space-y-2.5 pointer-events-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-violet-700/80 border border-violet-300/40 flex items-center justify-center font-display font-bold text-sm text-white">
              A
            </div>
            <div>
              <div className="text-sm font-semibold text-white leading-tight">Astra</div>
              <div className="text-[11px] text-slate-300 font-mono-num">
                Lv.{hud.level} · {hud.gold} Gold
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-medium text-sky-300 flex items-center justify-end gap-1">
              <MapPin className="w-3 h-3" />
              <span>{hud.regionName}</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num">
              {formatTime(hud.timeOfDay)} · {hud.fps} FPS
            </div>
          </div>
        </div>

        {/* HP Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono-num">
            <span className="text-rose-300">HP</span>
            <span className="text-slate-200">
              {hud.hp} / {hud.maxHp}
              {hud.shieldHp > 0 ? ` (+${hud.shieldHp})` : ''}
            </span>
          </div>
          <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>

        {/* Mana Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono-num">
            <span className="text-sky-300">Mana</span>
            <span className="text-slate-200">{hud.mana} / {hud.maxMana}</span>
          </div>
          <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-100"
              style={{ width: `${manaPct}%` }}
            />
          </div>
        </div>

        {/* Stamina & XP */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div>
            <div className="flex justify-between text-[10px] text-emerald-300 font-mono-num mb-0.5">
              <span>Stamina</span>
              <span>{hud.stamina}</span>
            </div>
            <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-400" style={{ width: `${stamPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-amber-300 font-mono-num mb-0.5">
              <span>XP</span>
              <span>{Math.round(xpPct)}%</span>
            </div>
            <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>

        {(hud.ascensionTimer > 0 || hud.barrierTimer > 0 || hud.domainActive) && (
          <div className="pt-1.5 border-t border-white/10 space-y-1 text-[11px] font-mono-num">
            {hud.ascensionTimer > 0 && (
              <div className="flex justify-between text-amber-300">
                <span>Soul Ascension</span>
                <span>{hud.ascensionTimer.toFixed(1)}s</span>
              </div>
            )}
            {hud.barrierTimer > 0 && (
              <div className="flex justify-between text-sky-300">
                <span>Infinite Barrier</span>
                <span>{hud.barrierTimer.toFixed(1)}s</span>
              </div>
            )}
            {hud.domainActive && (
              <div className="flex justify-between text-violet-300">
                <span>Eclipse Dominion</span>
                <span>+Spell Power</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top-Center: Boss Bar / Locked Target / Combo Banner */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 w-full max-w-md px-4">
        {hud.activeBoss && (
          <div className="w-full bg-[#120918]/92 border border-rose-400/35 rounded-xl px-4 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-display font-bold text-white">
                {hud.activeBoss.name} · {hud.activeBoss.title}
              </span>
              <span className="font-mono-num text-amber-300">
                Phase {hud.activeBoss.phase} · Weak: {ELEMENT_COLORS[hud.activeBoss.weakness].label}
              </span>
            </div>
            <div className="h-2.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-700 via-rose-500 to-amber-400 transition-all duration-150"
                style={{ width: `${(hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100}%` }}
              />
            </div>
            <div className="text-[11px] font-mono-num text-right text-slate-300 mt-0.5">
              {hud.activeBoss.hp} / {hud.activeBoss.maxHp}
            </div>
          </div>
        )}

        {!hud.activeBoss && hud.lockedEnemy && (
          <div className="w-64 bg-[#0a0e1b]/90 border border-white/15 rounded-lg px-3 py-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-white">{hud.lockedEnemy.name}</span>
              <span className="font-mono-num text-slate-300">Lv.{hud.lockedEnemy.level}</span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-rose-500"
                style={{ width: `${(hud.lockedEnemy.hp / Math.max(1, hud.lockedEnemy.maxHp)) * 100}%` }}
              />
            </div>
          </div>
        )}

        {hud.lastComboBanner && (
          <div
            className="px-4 py-1.5 rounded-lg bg-[#0d111f]/95 border border-amber-300/40 font-display text-sm font-bold tracking-wide"
            style={{ color: hud.lastComboBanner.color }}
          >
            Elemental Resonance: {hud.lastComboBanner.name}
          </div>
        )}
      </div>

      {/* Top-Right: Menu Shortcuts & Quest Tracker */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2.5 pointer-events-auto">
        <div className="flex items-center gap-1.5 bg-[#0a0e1b]/88 border border-white/12 rounded-xl p-1.5">
          <button
            onClick={() => onOpenScreen('character')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Character & Gear (Tab)"
          >
            <User className="w-3.5 h-3.5 text-violet-300" />
            <span>{t(hud.language, 'gearTab')}</span>
            {hud.attributePoints > 0 && (
              <span className="text-[10px] font-mono-num text-amber-300">+{hud.attributePoints}</span>
            )}
          </button>
          <button
            onClick={() => onOpenScreen('skills')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Elemental Skills (K)"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-300" />
            <span>{t(hud.language, 'skillsTab')}</span>
            {hud.skillPoints > 0 && (
              <span className="text-[10px] font-mono-num text-amber-300">+{hud.skillPoints}</span>
            )}
          </button>
          <button
            onClick={() => onOpenScreen('workshop')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Custom Spell Workshop & Node Editor (U)"
          >
            <Wand2 className="w-3.5 h-3.5 text-fuchsia-300" />
            <span>{t(hud.language, 'workshopTab')}</span>
          </button>
          <button
            onClick={() => onOpenScreen('map')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="World Map (M)"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-300" />
            <span>{t(hud.language, 'mapTab')}</span>
          </button>
          <button
            onClick={() => onOpenScreen('quests')}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            title="Quest Journal (J)"
          >
            {t(hud.language, 'questsTab')}
          </button>
          <button
            onClick={() => onOpenScreen('paused')}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
            title="Pause (Esc)"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        {/* Active Quests Summary */}
        {hud.activeQuests.length > 0 && (
          <div className="w-64 bg-[#0a0e1b]/85 border border-white/12 rounded-xl p-3 space-y-1.5">
            <div className="text-[11px] font-semibold text-amber-300">{t(hud.language, 'activeObjectives')}</div>
            {hud.activeQuests.map((aq) => {
              const def = QUESTS[aq.id];
              return (
                <div key={aq.id} className="text-xs">
                  <div className="font-medium text-slate-100 truncate">{def?.title ?? aq.id}</div>
                  {def && (
                    <div className="text-[11px] text-slate-400 truncate">
                      {def.objectives[0]?.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Event Notifications */}
        <div className="flex flex-col items-end gap-1 pointer-events-none">
          {hud.notifications.map((n) => (
            <div
              key={n.id}
              className="px-3 py-1 rounded-lg bg-[#0a0e1b]/90 border border-white/12 text-xs text-slate-200"
            >
              {n.text}
            </div>
          ))}
        </div>
      </div>

      {/* Center Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white/55" />

      {/* Bottom-Center: Held Object + Interaction Prompt + Spell Hotbar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto">
        {hud.heldObjectName && (
          <div className="px-4 py-1.5 rounded-lg bg-[#0d1a2c]/95 border border-sky-400/50 text-xs font-semibold text-sky-200">
            {t(hud.language, 'holdingLabel')}: {hud.heldObjectName} · {t(hud.language, 'throwPrompt')}
          </div>
        )}
        {hud.interactionPrompt && (
          <div className="px-4 py-1.5 rounded-lg bg-[#0d1221]/95 border border-amber-300/45 text-xs font-semibold text-amber-200">
            {hud.interactionPrompt}
          </div>
        )}

        <div className="flex items-center gap-2 bg-[#0a0e1b]/90 border border-white/15 rounded-xl p-2">
          {/* 1-5 Selectable Spells (Cast with Q) */}
          {hud.equippedSpellIds.map((spellId, idx) => {
            const spell = resolveHotbarSpell(spellId);
            if (!spell) return null;
            const cd = hud.cooldowns[spellId] ?? 0;
            const selected = idx === hud.selectedSlotIndex;
            return (
              <button
                key={`${spellId}_${idx}`}
                onClick={() => onSelectSpellSlot(idx)}
                className={`relative w-14 h-14 rounded-lg border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  selected
                    ? 'bg-slate-800/95 border-white/70'
                    : 'bg-slate-900/80 border-white/10 hover:border-white/30'
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[10px] font-mono-num text-slate-400">
                  {idx + 1}
                </span>
                {selected && (
                  <span className="absolute top-0.5 right-1 text-[10px] font-mono-num font-bold text-amber-300">
                    Q
                  </span>
                )}
                <Flame className="w-4 h-4 mb-0.5" style={{ color: spell.color }} />
                <span className="text-[10px] text-slate-200 truncate max-w-[50px] px-0.5">
                  {spell.name.split(':')[0].split(' ').pop()}
                </span>
                {cd > 0 && (
                  <div className="absolute inset-0 bg-black/75 rounded-lg flex items-center justify-center font-mono-num text-xs font-bold text-white">
                    {cd.toFixed(1)}
                  </div>
                )}
              </button>
            );
          })}

          <div className="w-px h-10 bg-white/12 mx-0.5" />

          {/* Secondary Spell [E] & Ultimate [R] */}
          {[
            { key: 'E', id: hud.eSpellId },
            { key: 'R', id: hud.rUltimateId },
          ].map((slot) => {
            const spell = resolveHotbarSpell(slot.id);
            if (!spell) return null;
            const cd = hud.cooldowns[slot.id] ?? 0;
            return (
              <div
                key={slot.key}
                className="relative w-14 h-14 rounded-lg border border-violet-400/35 bg-slate-900/85 flex flex-col items-center justify-center"
              >
                <span className="absolute top-0.5 left-1 text-[10px] font-mono-num font-bold text-violet-300">
                  {slot.key}
                </span>
                <Shield className="w-4 h-4 mb-0.5" style={{ color: spell.color }} />
                <span className="text-[10px] text-slate-200 truncate max-w-[50px] px-0.5">
                  {spell.name.split(':')[0].split(' ').pop()}
                </span>
                {cd > 0 && (
                  <div className="absolute inset-0 bg-black/75 rounded-lg flex items-center justify-center font-mono-num text-xs font-bold text-white">
                    {cd.toFixed(1)}
                  </div>
                )}
              </div>
            );
          })}

          <button
            onClick={() => setShowKeyHelp((v) => !v)}
            className="p-2 text-slate-400 hover:text-white cursor-pointer"
            title="Toggle Quick Controls"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>

        {showKeyHelp && (
          <div className="px-4 py-1.5 rounded-lg bg-[#0a0e1b]/95 border border-white/12 text-[11px] text-slate-300 font-mono-num">
            WASD Move · LMB/RMB Sword · 1-5 Select · Q/E/R Cast · G Grab/Drop · T Throw · U Workshop · K Skills · C Lock-On
          </div>
        )}
      </div>
    </div>
  );
};
