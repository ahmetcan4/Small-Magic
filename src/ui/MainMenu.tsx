import React, { useState } from 'react';
import { BookOpen, Globe, Play, RotateCcw, Settings, Sparkles, Swords } from 'lucide-react';
import type { LanguageCode, SaveSlotData } from '../core/types';
import { GAME_VERSION } from '../core/constants';
import { REGIONS } from '../regions/regionData';
import { t } from '../i18n/translations';

interface MainMenuProps {
  saveSlots: Record<string, SaveSlotData | null>;
  backendLabel: string;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onNewGame: (slotId: string) => void;
  onContinue: (save: SaveSlotData) => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveSlots,
  backendLabel,
  language,
  onChangeLanguage,
  onNewGame,
  onContinue,
  onOpenSettings,
}) => {
  const [showSaves, setShowSaves] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const mostRecentSave = Object.values(saveSlots)
    .filter((s): s is SaveSlotData => Boolean(s))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))[0] ?? null;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14 bg-gradient-to-r from-[#070913]/90 via-[#070913]/55 to-transparent">
      <div className="flex items-center justify-between">
        <div className="text-xs tracking-wider text-slate-300 font-mono-num">
          ETHEREAL REQUIEM · v{GAME_VERSION} · {backendLabel}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onChangeLanguage(language === 'en' ? 'tr' : 'en')}
            className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-900/85 border border-white/15 rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-sky-300" />
            <span>{language === 'en' ? 'EN / TR' : 'TR / EN'}</span>
          </button>
          <button
            onClick={() => setShowControls((v) => !v)}
            className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-900/85 border border-white/15 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(language, 'controlsGuide')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto max-w-6xl">
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-violet-300 tracking-wide">
              {t(language, 'subtitle')}
            </p>
            <h1
              className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Ethereal Requiem
            </h1>
            <p className="text-slate-300 text-base leading-relaxed max-w-xl">
              {t(language, 'heroDesc')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
            {mostRecentSave && (
              <button
                onClick={() => onContinue(mostRecentSave)}
                className="flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{t(language, 'continueGame')} (Lv.{mostRecentSave.level} · {REGIONS[mostRecentSave.region].name})</span>
              </button>
            )}

            <button
              onClick={() => onNewGame('slot_1')}
              className="flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-slate-800/90 hover:bg-slate-700 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{t(language, 'newGame')}</span>
            </button>

            <button
              onClick={() => setShowSaves((v) => !v)}
              className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-slate-200 bg-slate-900/85 hover:bg-slate-800 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t(language, 'saveSlots')}</span>
            </button>

            <button
              onClick={onOpenSettings}
              className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-slate-200 bg-slate-900/85 hover:bg-slate-800 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>{t(language, 'settings')}</span>
            </button>
          </div>

          {showSaves && (
            <div className="bg-[#0d1221]/95 border border-white/15 rounded-xl p-4 space-y-2.5 max-w-lg">
              <div className="text-xs font-semibold text-slate-300">Select Save Slot</div>
              {(['autosave', 'slot_1', 'slot_2', 'slot_3'] as const).map((slotId) => {
                const slot = saveSlots[slotId];
                const label = slotId === 'autosave' ? 'Auto-Save' : slotId.replace('_', ' ').toUpperCase();
                return (
                  <div
                    key={slotId}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-900/90 border border-white/10"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{label}</div>
                      <div className="text-xs text-slate-400 font-mono-num">
                        {slot
                          ? `Lv.${slot.level} · ${REGIONS[slot.region].name} · ${Math.floor(slot.playTimeSeconds / 60)}m played`
                          : 'Empty Slot'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {slot && (
                        <button
                          onClick={() => onContinue(slot)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-violet-600 hover:bg-violet-500 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Load
                        </button>
                      )}
                      {slotId !== 'autosave' && (
                        <button
                          onClick={() => onNewGame(slotId)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                        >
                          New
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {showControls && (
          <div className="lg:col-span-6 bg-[#0b0f1d]/95 border border-white/15 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-400" />
                <span>Controls & Spell Combos</span>
              </h2>
              <button
                onClick={() => setShowControls(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-300">
              <div><span className="font-mono-num text-violet-300">WASD</span> — Move Astra</div>
              <div><span className="font-mono-num text-violet-300">Mouse / Arrows</span> — Camera</div>
              <div><span className="font-mono-num text-violet-300">Left Click</span> — Sword Combo</div>
              <div><span className="font-mono-num text-violet-300">Right Click</span> — Heavy Cleave</div>
              <div><span className="font-mono-num text-violet-300">1 - 5</span> — Select Spell</div>
              <div><span className="font-mono-num text-violet-300">Q / E / R</span> — Cast Spell 1 / 2 / Ult</div>
              <div><span className="font-mono-num text-violet-300">Shift</span> — Dodge / Sprint</div>
              <div><span className="font-mono-num text-violet-300">Space</span> — Jump / Double Jump</div>
              <div><span className="font-mono-num text-violet-300">F</span> — Interact / Shrine / NPC</div>
              <div><span className="font-mono-num text-violet-300">G / T</span> — Grab / Throw Object</div>
              <div><span className="font-mono-num text-violet-300">C / Middle Click</span> — Lock-On</div>
              <div><span className="font-mono-num text-violet-300">Tab / U</span> — Gear / Node Workshop</div>
              <div><span className="font-mono-num text-violet-300">M / K / J</span> — Map / Skills / Quests</div>
            </div>
            <div className="pt-2 border-t border-white/10 text-xs text-slate-300 space-y-1">
              <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                <span>Elemental Combos</span>
              </div>
              <p>Cast Fire into a Wind Tornado for an Inferno Tornado. Combine Ice + Lightning for a Frozen Electric Field, or Darkness + Void for a Gravity Collapse.</p>
            </div>
          </div>
        )}
      </div>

      <div className="text-xs text-slate-400">
        Click inside the world during gameplay to lock camera mouse control · Press Esc anytime to pause
      </div>
    </div>
  );
};
