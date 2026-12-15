import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveScreen,
  FloatingDamageNumber,
  GameSettings,
  HudSnapshot,
  PlayerAttributes,
  RegionId,
  SaveSlotData,
} from './core/types';
import { GameEngine } from './game/GameEngine';
import {
  createNewGameSave,
  listAllSaveSlots,
  loadSettingsLocally,
  saveSettingsLocally,
} from './save/saveSystem';
import { MainMenu } from './ui/MainMenu';
import { GameHud } from './ui/GameHud';
import { RpgModals } from './ui/RpgModals';
import { SpellWorkshopModal } from './ui/SpellWorkshopModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screen, setScreen] = useState<ActiveScreen>('loading');
  const [loadProgress, setLoadProgress] = useState(15);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveData, setSaveData] = useState<SaveSlotData>(() =>
    createNewGameSave('slot_1', loadSettingsLocally()),
  );
  const [saveSlots, setSaveSlots] = useState<Record<string, SaveSlotData | null>>({});
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [damageNumbers, setDamageNumbers] = useState<FloatingDamageNumber[]>([]);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [settingsReturnScreen, setSettingsReturnScreen] = useState<ActiveScreen>('menu');

  const refreshSlots = useCallback(async () => {
    const slots = await listAllSaveSlots();
    setSaveSlots(slots);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const container = mountRef.current;
    if (!container) return;

    const boot = async () => {
      try {
        setLoadProgress(35);
        const initialSettings = loadSettingsLocally();
        const initialSave = createNewGameSave('slot_1', initialSettings);
        await refreshSlots();
        if (cancelled) return;

        setLoadProgress(65);
        const engine = new GameEngine(container, initialSave, {
          onHudUpdate: (snap) => setHud(snap),
          onDamageNumbers: (nums) => setDamageNumbers(nums),
          onSaveStateSync: (next) => setSaveData({ ...next }),
          onScreenRequest: (nextScreen) => setScreen(nextScreen),
          onOpenNpcDialogue: (npcId) => setActiveNpcId(npcId),
          onContextError: (msg) => setErrorMsg(msg),
        });
        engineRef.current = engine;

        await engine.init();
        if (cancelled) {
          engine.dispose();
          return;
        }
        setLoadProgress(100);
        setScreen('menu');
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Failed to initialize 3D WebGL engine. Please check WebGL 2 support.',
          );
        }
      }
    };

    void boot();

    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [refreshSlots]);

  const handleNewGame = (slotId: string) => {
    engineRef.current?.startNewGame(slotId);
    void refreshSlots();
  };

  const handleContinue = (slot: SaveSlotData) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.applySaveState(slot);
    engine.setScreen('playing');
  };

  const handleOpenSettingsFromMenu = () => {
    setSettingsReturnScreen('menu');
    engineRef.current?.setScreen('settings');
  };

  const handleUpdateSettings = (next: GameSettings) => {
    saveSettingsLocally(next);
    engineRef.current?.applySettings(next);
    setSaveData((prev) => ({ ...prev, settings: next }));
  };

  const handleReturnToMenu = () => {
    void refreshSlots();
    engineRef.current?.setScreen('menu');
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#08090f]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Error State (WebGL Unavailable / Context Error) */}
      {errorMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070913]/95 p-6">
          <div className="max-w-lg w-full bg-[#101628] border border-rose-500/40 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-rose-300">
              Graphics Initialization Issue
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">{errorMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      )}

      {/* Loading Screen */}
      {screen === 'loading' && !errorMsg && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#070913] p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display text-4xl font-bold text-white tracking-wide">
              Ethereal Requiem
            </h1>
            <p className="text-xs text-violet-300 tracking-wider uppercase">
              Awakening Aetheria & Rapier Physics
            </p>
          </div>
          <div className="w-72 h-2 bg-slate-900 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-violet-600 to-sky-400 transition-all duration-300"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
          <div className="text-xs font-mono-num text-slate-400">{loadProgress}%</div>
        </div>
      )}

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          saveSlots={saveSlots}
          backendLabel={hud?.rendererBackend ?? 'WebGL2'}
          language={saveData.settings.language ?? 'en'}
          onChangeLanguage={(lang) =>
            handleUpdateSettings({ ...saveData.settings, language: lang })
          }
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenSettings={handleOpenSettingsFromMenu}
        />
      )}

      {/* In-Game HUD */}
      {screen === 'playing' && hud && (
        <GameHud
          hud={hud}
          customSpells={saveData.customSpells}
          evolvedSpells={saveData.evolvedSpells}
          damageNumbers={damageNumbers}
          onSelectSpellSlot={(idx) => engineRef.current?.selectSpellSlot(idx)}
          onOpenScreen={(s) => {
            if (s === 'settings') setSettingsReturnScreen('playing');
            engineRef.current?.setScreen(s);
          }}
        />
      )}

      {/* Custom Spell Workshop & Community Library (.er-spell) */}
      {screen === 'workshop' && (
        <SpellWorkshopModal
          saveData={saveData}
          onClose={() => engineRef.current?.setScreen('playing')}
          onSaveSpell={(sp) => engineRef.current?.saveCustomSpell(sp)}
          onDeleteSpell={(id) => engineRef.current?.deleteCustomSpell(id)}
          onToggleFavorite={(id) => engineRef.current?.toggleFavoriteCustomSpell(id)}
          onAssignSpell={(id, target) => engineRef.current?.assignSpellToHotkey(id, target)}
          onTestCast={(id) => engineRef.current?.testCastCustomSpell(id)}
        />
      )}

      {/* RPG Modals (Character, Skills, Map, Quests, Dialogue, Settings, Pause, GameOver, Victory) */}
      <RpgModals
        screen={screen === 'workshop' ? 'playing' : screen}
        saveData={saveData}
        activeNpcId={activeNpcId}
        playerPos={hud?.playerPos ?? saveData.playerPosition}
        onClose={() =>
          engineRef.current?.setScreen(screen === 'settings' ? settingsReturnScreen : 'playing')
        }
        onAllocateAttribute={(attr: keyof PlayerAttributes) =>
          engineRef.current?.allocateAttribute(attr)
        }
        onUpgradeSpell={(id) => engineRef.current?.upgradeSpell(id)}
        onChooseEvolutionBranch={(spellId, branchId) =>
          engineRef.current?.chooseEvolutionBranch(spellId, branchId)
        }
        onAssignSpell={(id, target) => engineRef.current?.assignSpellToHotkey(id, target)}
        onUseOrEquipItem={(idx) => engineRef.current?.useOrEquipInventoryItem(idx)}
        onUpgradeSlot={(slot) => engineRef.current?.upgradeEquippedSlot(slot)}
        onCraftRecipe={(id) => engineRef.current?.craftRecipe(id)}
        onFastTravel={(regId: RegionId) => engineRef.current?.fastTravelToRegion(regId)}
        onAcceptQuest={(qId) => engineRef.current?.acceptQuest(qId)}
        onHealAtNpc={() => engineRef.current?.healAtNpc()}
        onUpdateSettings={handleUpdateSettings}
        onSaveSlot={(slotId) => void engineRef.current?.persistSave(slotId).then(refreshSlots)}
        onReturnToMenu={handleReturnToMenu}
        onRespawn={() => engineRef.current?.respawnPlayer()}
      />
    </div>
  );
}
