import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Flame,
  FolderPlus,
  Play,
  Plus,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  CustomSpellArchetype,
  CustomSpellData,
  ItemRarity,
  MagicElement,
  SaveSlotData,
  StatusEffectType,
} from '../core/types';
import { ELEMENT_COLORS, MAGIC_ELEMENTS, RARITY_STYLES } from '../core/constants';
import {
  ALLOWED_SPELL_COMPONENTS,
  computeSpellComplexity,
  ER_SPELL_FORMAT_VERSION,
  ER_SPELL_LIMITS,
  exportErSpellJson,
  parseAndValidateErSpell,
  type SpellValidationResult,
} from '../magic/customSpellSchema';
import { COMMUNITY_SHOWCASE_SPELLS, downloadErSpellFile } from '../magic/customSpellStore';
import { createDefaultFireballGraph } from '../magic/spellNodeGraph';
import { SpellNodeEditor } from './SpellNodeEditor';
import { SpellPreview3D } from './SpellPreview3D';
import { t } from '../i18n/translations';

interface SpellWorkshopModalProps {
  saveData: SaveSlotData;
  onClose: () => void;
  onSaveSpell: (spell: CustomSpellData) => void;
  onDeleteSpell: (spellId: string) => void;
  onToggleFavorite: (spellId: string) => void;
  onAssignSpell: (spellId: string, target: 'q' | 'e' | 'r' | number) => void;
  onTestCast: (spellId: string) => void;
}

const ARCHETYPE_LABELS: Array<{ id: CustomSpellArchetype; label: string }> = [
  { id: 'slash_wave', label: 'Slash Crescent' },
  { id: 'projectile', label: 'Arcane Projectile' },
  { id: 'aoe', label: 'Elemental Burst (AoE)' },
  { id: 'singularity', label: 'Gravity Singularity' },
  { id: 'vortex', label: 'Tornado Vortex' },
  { id: 'beam', label: 'Piercing Beam' },
  { id: 'barrier', label: 'Defensive Barrier' },
];

const RARITIES: ItemRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
const STATUS_OPTIONS: Array<StatusEffectType | 'none'> = [
  'none',
  'burning',
  'frozen',
  'shocked',
  'lifted',
  'gravity_pulled',
  'time_slowed',
  'shielded',
];

function createBlankDraft(): CustomSpellData {
  return {
    formatVersion: ER_SPELL_FORMAT_VERSION,
    id: `custom_${Date.now()}`,
    name: 'Astral Prism Nova',
    description: 'Releases a focused burst of crystalline energy tuned in the Ethereal Workshop.',
    creator: 'Astra',
    element: 'void',
    rarity: 'epic',
    archetype: 'slash_wave',
    components: ['Arcane Core', 'Dimensional Crescent'],
    colorPrimary: '#a855f7',
    colorSecondary: '#38bdf8',
    manaCost: 24,
    cooldown: 3.5,
    baseDamage: 88,
    radius: 5.0,
    duration: 1.6,
    particleCount: 84,
    physicsImpulse: 34,
    physicsObjectLimit: 8,
    statusEffect: 'time_slowed',
    collection: 'My Creations',
    favorite: false,
    createdAt: new Date().toISOString(),
  };
}

export const SpellWorkshopModal: React.FC<SpellWorkshopModalProps> = ({
  saveData,
  onClose,
  onSaveSpell,
  onDeleteSpell,
  onToggleFavorite,
  onAssignSpell,
  onTestCast,
}) => {
  const lang = saveData.settings.language;
  const [tab, setTab] = useState<'library' | 'workshop' | 'nodes'>('library');
  const [search, setSearch] = useState('');
  const [filterElement, setFilterElement] = useState<MagicElement | 'all'>('all');
  const [filterCollection, setFilterCollection] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [newCollectionName, setNewCollectionName] = useState('');

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [importPreview, setImportPreview] = useState<SpellValidationResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draft, setDraft] = useState<CustomSpellData>(() => createBlankDraft());
  const [workshopNotice, setWorkshopNotice] = useState<string | null>(null);

  const collections = useMemo(() => {
    const set = new Set<string>(['My Creations', 'Community Showcase', 'Physics Sandbox', 'Boss Breakers']);
    for (const s of saveData.customSpells) {
      if (s.collection) set.add(s.collection);
    }
    return Array.from(set);
  }, [saveData.customSpells]);

  const filteredSpells = useMemo(() => {
    const q = search.trim().toLowerCase();
    return saveData.customSpells.filter((s) => {
      if (onlyFavorites && !s.favorite) return false;
      if (filterElement !== 'all' && s.element !== filterElement) return false;
      if (filterCollection !== 'all' && s.collection !== filterCollection) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.creator.toLowerCase().includes(q) ||
        s.components.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [saveData.customSpells, search, filterElement, filterCollection, onlyFavorites]);

  const draftComplexity = computeSpellComplexity({
    particleCount: draft.particleCount,
    physicsObjectLimit: draft.physicsObjectLimit,
    duration: draft.duration,
    radius: draft.radius,
    componentsCount: draft.components.length,
  });

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportPreview(parseAndValidateErSpell(text));
    e.target.value = '';
  };

  const handlePreviewJsonText = (raw: string) => {
    setImportPreview(parseAndValidateErSpell(raw));
  };

  const handleConfirmImport = () => {
    if (!importPreview?.ok || !importPreview.spell) return;
    const exists = saveData.customSpells.some((s) => s.id === importPreview.spell!.id);
    const finalSpell: CustomSpellData = exists
      ? {
          ...importPreview.spell,
          id: `custom_${Date.now()}`,
        }
      : importPreview.spell;
    onSaveSpell(finalSpell);
    setImportPreview(null);
    setPasteJson('');
    setShowPasteBox(false);
  };

  const handleDuplicate = (spell: CustomSpellData) => {
    onSaveSpell({
      ...spell,
      id: `custom_${Date.now()}`,
      name: `${spell.name} (Copy)`.slice(0, 48),
      createdAt: new Date().toISOString(),
    });
  };

  const handleCommitRename = (spell: CustomSpellData) => {
    const clean = renameText.trim().slice(0, 48);
    if (clean) {
      onSaveSpell({ ...spell, name: clean });
    }
    setRenamingId(null);
  };

  const handleSaveDraft = (castNow: boolean) => {
    const res = parseAndValidateErSpell(exportErSpellJson(draft));
    if (!res.ok || !res.spell) {
      setWorkshopNotice(res.errors[0] ?? 'Spell parameters exceed limits.');
      return;
    }
    onSaveSpell(res.spell);
    setWorkshopNotice(`Saved "${res.spell.name}" (${res.complexityScore}/100 complexity).`);
    if (castNow) {
      onTestCast(res.spell.id);
    }
  };

  const toggleDraftComponent = (comp: string) => {
    setDraft((prev) => {
      const has = prev.components.includes(comp);
      if (has && prev.components.length <= 1) return prev;
      if (!has && prev.components.length >= ER_SPELL_LIMITS.maxComponents) return prev;
      return {
        ...prev,
        components: has
          ? prev.components.filter((c) => c !== comp)
          : [...prev.components, comp],
      };
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 md:p-6">
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col bg-[#0c1120] border border-white/15 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Arcane Workshop & Community Spell Library
            </h2>
            <p className="text-xs text-slate-400">
              Create, preview, organize, and share portable data-only .er-spell files safely
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg">
              <button
                onClick={() => setTab('library')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'library' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t(lang, 'communityLibraryTab')} ({saveData.customSpells.length})
              </button>
              <button
                onClick={() => setTab('workshop')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  tab === 'workshop' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'customWorkshopTab')}</span>
              </button>
              <button
                onClick={() => {
                  if (!draft.nodeGraph) {
                    setDraft({ ...draft, nodeGraph: createDefaultFireballGraph() });
                  }
                  setTab('nodes');
                }}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'nodes' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t(lang, 'nodeEditorTab')}
              </button>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {tab === 'nodes' ? (
            <SpellNodeEditor
              draft={draft}
              onChangeDraft={(next) => setDraft(next)}
              onSaveAndClose={(compiled, castNow) => {
                const res = parseAndValidateErSpell(exportErSpellJson(compiled));
                if (!res.ok || !res.spell) {
                  setWorkshopNotice(res.errors[0] ?? 'Invalid node spell.');
                  return;
                }
                onSaveSpell(res.spell);
                if (castNow) onTestCast(res.spell.id);
                else setTab('library');
              }}
            />
          ) : tab === 'library' ? (
            <>
              {/* Import & Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 border border-white/10 rounded-xl p-3.5">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search spells, creators, components..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white placeholder:text-slate-500"
                    />
                  </div>
                  <select
                    value={filterElement}
                    onChange={(e) => setFilterElement(e.target.value as MagicElement | 'all')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-slate-200"
                  >
                    <option value="all">All Elements</option>
                    {MAGIC_ELEMENTS.map((el) => (
                      <option key={el} value={el}>
                        {ELEMENT_COLORS[el].label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterCollection}
                    onChange={(e) => setFilterCollection(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-slate-200"
                  >
                    <option value="all">All Collections</option>
                    {collections.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setOnlyFavorites((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                      onlyFavorites
                        ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-white/10 text-slate-300'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    <span>Favorites</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".er-spell,.json"
                    onChange={(e) => void handleFileImport(e)}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import .er-spell</span>
                  </button>
                  <button
                    onClick={() => setShowPasteBox((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Paste JSON
                  </button>
                  <button
                    onClick={() => {
                      setDraft(createBlankDraft());
                      setWorkshopNotice(null);
                      setTab('workshop');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Spell</span>
                  </button>
                </div>
              </div>

              {/* Paste JSON Area */}
              {showPasteBox && (
                <div className="bg-slate-900/90 border border-white/15 rounded-xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-200">
                    Paste .er-spell JSON Data for Security Validation & Preview
                  </div>
                  <textarea
                    value={pasteJson}
                    onChange={(e) => setPasteJson(e.target.value)}
                    rows={5}
                    placeholder='{"formatVersion": 1, "name": "...", ...}'
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-white/10 font-mono-num text-xs text-slate-200"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowPasteBox(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handlePreviewJsonText(pasteJson)}
                      className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      Validate & Preview
                    </button>
                  </div>
                </div>
              )}

              {/* Mandatory Import Preview Card */}
              {importPreview && (
                <div
                  className={`rounded-xl border p-4 space-y-3 ${
                    importPreview.ok
                      ? 'bg-[#0f1a2e] border-sky-400/50'
                      : 'bg-[#221016] border-rose-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-display font-bold text-white">
                      {importPreview.ok
                        ? 'Import Preview — Verified Data-Only .er-spell'
                        : 'Spell Rejected by Security & Complexity Validator'}
                    </div>
                    <button
                      onClick={() => setImportPreview(null)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>

                  {!importPreview.ok ? (
                    <div className="space-y-1 text-xs text-rose-200">
                      <div className="flex items-center gap-1.5 font-semibold text-rose-300">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Validation Failures:</span>
                      </div>
                      {importPreview.errors.map((err, i) => (
                        <div key={i}>• {err}</div>
                      ))}
                    </div>
                  ) : (
                    importPreview.spell && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          <div>
                            <div className="text-slate-400">Name & Creator</div>
                            <div className="text-white font-semibold">{importPreview.spell.name}</div>
                            <div className="text-slate-300">By {importPreview.spell.creator}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">Element, Rarity & Archetype</div>
                            <div className="text-slate-100 capitalize">
                              {ELEMENT_COLORS[importPreview.spell.element].label} ·{' '}
                              {importPreview.spell.rarity} · {importPreview.spell.archetype.replace('_', ' ')}
                            </div>
                            <div className="text-slate-300 font-mono-num">
                              Complexity: {importPreview.complexityScore}/{ER_SPELL_LIMITS.maxComplexity}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">Required Components</div>
                            <div className="text-sky-200">
                              {importPreview.spell.components.join(', ')}
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-slate-300">{importPreview.spell.description}</p>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setImportPreview(null)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-200 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleConfirmImport}
                            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                          >
                            Confirm & Add to Library
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Library Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Your Spell Library ({filteredSpells.length})
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      value={newCollectionName}
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      placeholder="New collection tag..."
                      className="px-2 py-1 rounded bg-slate-950 border border-white/10 text-[11px] text-white w-36"
                    />
                  </div>
                </div>

                {filteredSpells.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900/60 border border-white/10 text-center text-xs text-slate-400">
                    No custom spells match your current filter. Create one in the Workshop or import a .er-spell file.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredSpells.map((sp) => {
                      const rarity = RARITY_STYLES[sp.rarity];
                      const elColor = ELEMENT_COLORS[sp.element];
                      const compScore = computeSpellComplexity({
                        particleCount: sp.particleCount,
                        physicsObjectLimit: sp.physicsObjectLimit,
                        duration: sp.duration,
                        radius: sp.radius,
                        componentsCount: sp.components.length,
                      });
                      const collectionChoices = newCollectionName.trim()
                        ? Array.from(new Set([...collections, newCollectionName.trim()]))
                        : collections;

                      return (
                        <div
                          key={sp.id}
                          className="p-4 rounded-xl border bg-slate-900/80 flex flex-col justify-between gap-3"
                          style={{ borderColor: rarity.border }}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                {renamingId === sp.id ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      value={renameText}
                                      onChange={(e) => setRenameText(e.target.value)}
                                      className="px-2 py-1 rounded bg-slate-950 border border-sky-400 text-xs text-white w-full"
                                    />
                                    <button
                                      onClick={() => handleCommitRename(sp)}
                                      className="px-2 py-1 rounded bg-sky-600 text-[11px] text-white cursor-pointer"
                                    >
                                      Save
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <Flame className="w-3.5 h-3.5 shrink-0" style={{ color: sp.colorPrimary }} />
                                    <span className="text-sm font-semibold text-white truncate">
                                      {sp.name}
                                    </span>
                                  </div>
                                )}
                                <div className="text-[11px] text-slate-400">
                                  By {sp.creator} ·{' '}
                                  <span style={{ color: elColor.glow }}>{elColor.label}</span> ·{' '}
                                  <span className="capitalize" style={{ color: rarity.color }}>
                                    {sp.rarity}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => onToggleFavorite(sp.id)}
                                  title="Favorite"
                                  className={`p-1.5 rounded hover:bg-slate-800 cursor-pointer ${
                                    sp.favorite ? 'text-amber-400' : 'text-slate-500'
                                  }`}
                                >
                                  <Star className="w-3.5 h-3.5" fill={sp.favorite ? 'currentColor' : 'none'} />
                                </button>
                                <button
                                  onClick={() => {
                                    setRenamingId(sp.id);
                                    setRenameText(sp.name);
                                  }}
                                  title="Rename"
                                  className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDuplicate(sp)}
                                  title="Duplicate"
                                  className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => downloadErSpellFile(sp)}
                                  title="Export .er-spell"
                                  className="p-1.5 rounded text-sky-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => onDeleteSpell(sp.id)}
                                  title="Delete"
                                  className="p-1.5 rounded text-rose-400 hover:text-rose-300 hover:bg-slate-800 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-xs text-slate-300">{sp.description}</p>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono-num">
                              <span>
                                DMG {sp.baseDamage} · Mana {sp.manaCost} · CD {sp.cooldown}s · Load {compScore}/100
                              </span>
                              <select
                                value={sp.collection}
                                onChange={(e) => onSaveSpell({ ...sp, collection: e.target.value })}
                                className="px-2 py-0.5 rounded bg-slate-950 border border-white/10 text-[11px] text-slate-200"
                              >
                                {collectionChoices.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Components: <span className="text-slate-200">{sp.components.join(' · ')}</span>
                            </div>
                          </div>

                          <div className="space-y-2 pt-1 border-t border-white/10">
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
                                  Slot {slotIdx + 1}
                                </button>
                              ))}
                              <button
                                onClick={() => onAssignSpell(sp.id, 'e')}
                                className={`px-2.5 py-1 rounded border cursor-pointer ${
                                  saveData.eSpellId === sp.id
                                    ? 'bg-amber-600 border-amber-400 text-white'
                                    : 'bg-slate-950 border-white/10 text-slate-300'
                                }`}
                              >
                                E
                              </button>
                              <button
                                onClick={() => onAssignSpell(sp.id, 'r')}
                                className={`px-2.5 py-1 rounded border cursor-pointer ${
                                  saveData.rUltimateId === sp.id
                                    ? 'bg-rose-600 border-rose-400 text-white'
                                    : 'bg-slate-950 border-white/10 text-slate-300'
                                }`}
                              >
                                R
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setDraft({ ...sp });
                                  setWorkshopNotice(null);
                                  setTab('workshop');
                                }}
                                className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                              >
                                Edit in Workshop
                              </button>
                              <button
                                onClick={() => onTestCast(sp.id)}
                                className="flex-1 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5" />
                                <span>Test Cast</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Community Showcase Templates */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <h3 className="text-sm font-semibold text-white">Community Showcase (.er-spell Templates)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {COMMUNITY_SHOWCASE_SPELLS.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="p-3.5 rounded-xl bg-slate-950/70 border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{tpl.name}</div>
                        <div className="text-[11px] text-slate-400">
                          By {tpl.creator} · {ELEMENT_COLORS[tpl.element].label} · {tpl.archetype.replace('_', ' ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => downloadErSpellFile(tpl)}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                        >
                          Export
                        </button>
                        <button
                          onClick={() => handlePreviewJsonText(exportErSpellJson(tpl))}
                          className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Preview & Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Custom Spell Workshop Tab */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-4 bg-slate-900/75 border border-white/10 rounded-xl p-4">
                <div className="text-sm font-semibold text-white">Identity, Element & Components</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-300">Spell Name</span>
                    <input
                      value={draft.name}
                      maxLength={48}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-300">Creator Name</span>
                    <input
                      value={draft.creator}
                      maxLength={36}
                      onChange={(e) => setDraft({ ...draft, creator: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="text-slate-300">Description</span>
                  <textarea
                    value={draft.description}
                    maxLength={220}
                    rows={2}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                  />
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-300">Element</span>
                    <select
                      value={draft.element}
                      onChange={(e) => setDraft({ ...draft, element: e.target.value as MagicElement })}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                    >
                      {MAGIC_ELEMENTS.map((el) => (
                        <option key={el} value={el}>
                          {ELEMENT_COLORS[el].label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-300">Archetype</span>
                    <select
                      value={draft.archetype}
                      onChange={(e) =>
                        setDraft({ ...draft, archetype: e.target.value as CustomSpellArchetype })
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                    >
                      {ARCHETYPE_LABELS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-300">Rarity</span>
                    <select
                      value={draft.rarity}
                      onChange={(e) => setDraft({ ...draft, rarity: e.target.value as ItemRarity })}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white capitalize"
                    >
                      {RARITIES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-300">Status</span>
                    <select
                      value={draft.statusEffect}
                      onChange={(e) =>
                        setDraft({ ...draft, statusEffect: e.target.value as StatusEffectType | 'none' })
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-300">Primary Color</span>
                    <input
                      type="color"
                      value={draft.colorPrimary}
                      onChange={(e) => setDraft({ ...draft, colorPrimary: e.target.value })}
                      className="w-full h-8 rounded bg-slate-950 border border-white/10 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-300">Secondary Color</span>
                    <input
                      type="color"
                      value={draft.colorSecondary}
                      onChange={(e) => setDraft({ ...draft, colorSecondary: e.target.value })}
                      className="w-full h-8 rounded bg-slate-950 border border-white/10 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-300">Collection</span>
                    <input
                      value={draft.collection}
                      maxLength={32}
                      onChange={(e) => setDraft({ ...draft, collection: e.target.value })}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-white"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs text-slate-300">
                    Required Components ({draft.components.length}/{ER_SPELL_LIMITS.maxComponents})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALLOWED_SPELL_COMPONENTS.map((comp) => {
                      const active = draft.components.includes(comp);
                      return (
                        <button
                          key={comp}
                          type="button"
                          onClick={() => toggleDraftComponent(comp)}
                          className={`px-2.5 py-1 rounded-md border text-[11px] cursor-pointer ${
                            active
                              ? 'bg-violet-600/80 border-violet-400 text-white'
                              : 'bg-slate-950 border-white/10 text-slate-400'
                          }`}
                        >
                          {comp}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4 bg-slate-900/75 border border-white/10 rounded-xl p-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <SpellPreview3D
                    archetype={draft.archetype}
                    colorPrimary={draft.colorPrimary}
                    colorSecondary={draft.colorSecondary}
                    particleCount={draft.particleCount}
                    radius={draft.radius}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Balance & Performance Limits</span>
                    <span
                      className={`text-xs font-mono-num font-bold ${
                        draftComplexity > ER_SPELL_LIMITS.maxComplexity
                          ? 'text-rose-400'
                          : 'text-emerald-300'
                      }`}
                    >
                      Complexity: {draftComplexity} / {ER_SPELL_LIMITS.maxComplexity}
                    </span>
                  </div>

                  {(
                    [
                      ['baseDamage', 'Base Damage', ER_SPELL_LIMITS.baseDamage.min, ER_SPELL_LIMITS.baseDamage.max, 1],
                      ['manaCost', 'Mana Cost', ER_SPELL_LIMITS.manaCost.min, ER_SPELL_LIMITS.manaCost.max, 1],
                      ['cooldown', 'Cooldown (s)', ER_SPELL_LIMITS.cooldown.min, ER_SPELL_LIMITS.cooldown.max, 0.5],
                      ['radius', 'Area Radius (m)', ER_SPELL_LIMITS.radius.min, ER_SPELL_LIMITS.radius.max, 0.5],
                      ['duration', 'Duration (s)', ER_SPELL_LIMITS.duration.min, ER_SPELL_LIMITS.duration.max, 0.5],
                      ['particleCount', 'Particle Count', ER_SPELL_LIMITS.particleCount.min, ER_SPELL_LIMITS.particleCount.max, 4],
                      ['physicsImpulse', 'Physics Impulse', ER_SPELL_LIMITS.physicsImpulse.min, ER_SPELL_LIMITS.physicsImpulse.max, 2],
                      ['physicsObjectLimit', 'Physics Object Cap', ER_SPELL_LIMITS.physicsObjectLimit.min, ER_SPELL_LIMITS.physicsObjectLimit.max, 1],
                    ] as const
                  ).map(([field, label, min, max, step]) => (
                    <label key={field} className="block text-xs text-slate-300 space-y-0.5">
                      <div className="flex justify-between font-mono-num">
                        <span>{label}</span>
                        <span className="text-white">{draft[field]}</span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={draft[field]}
                        onChange={(e) => setDraft({ ...draft, [field]: Number(e.target.value) })}
                        className="w-full"
                      />
                    </label>
                  ))}

                  <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full transition-all ${
                        draftComplexity > ER_SPELL_LIMITS.maxComplexity ? 'bg-rose-500' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${Math.min(100, draftComplexity)}%` }}
                    />
                  </div>

                  {workshopNotice && (
                    <div className="text-xs text-amber-300 bg-slate-950/70 border border-amber-400/30 rounded-lg px-3 py-2">
                      {workshopNotice}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  <button
                    onClick={() => downloadErSpellFile(draft)}
                    className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export .er-spell</span>
                  </button>
                  <button
                    onClick={() => handleSaveDraft(false)}
                    className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Save to Library
                  </button>
                  <button
                    onClick={() => handleSaveDraft(true)}
                    className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Save & Test Cast</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
