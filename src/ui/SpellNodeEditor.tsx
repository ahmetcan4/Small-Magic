import React, { useMemo, useState } from 'react';
import { Copy, Play, Plus, Trash2, Unlink } from 'lucide-react';
import type {
  CustomSpellArchetype,
  CustomSpellData,
  MagicElement,
  SpellConditionType,
  SpellNodeData,
  SpellNodeGraph,
  SpellNodeKind,
} from '../core/types';
import { ELEMENT_COLORS, MAGIC_ELEMENTS } from '../core/constants';
import {
  compileNodeGraphToSpell,
  createConditionalLightningWetGraph,
  createDefaultFireballGraph,
  createWallExplosionFragmentsGraph,
  MAX_GRAPH_NODES,
  NODE_KIND_CATALOG,
  validateSpellNodeGraph,
} from '../magic/spellNodeGraph';
import { SpellPreview3D } from './SpellPreview3D';

interface SpellNodeEditorProps {
  draft: CustomSpellData;
  onChangeDraft: (next: CustomSpellData) => void;
  onSaveAndClose: (compiled: CustomSpellData, testCastNow: boolean) => void;
}

const NODE_WIDTH = 164;
const NODE_HEIGHT = 72;

export const SpellNodeEditor: React.FC<SpellNodeEditorProps> = ({
  draft,
  onChangeDraft,
  onSaveAndClose,
}) => {
  const graph: SpellNodeGraph = useMemo(
    () => draft.nodeGraph ?? createConditionalLightningWetGraph(),
    [draft.nodeGraph],
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(graph.nodes[0]?.id ?? null);
  const [pendingConnect, setPendingConnect] = useState<{
    fromNodeId: string;
    fromPort: 'out' | 'then' | 'else';
  } | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [notice, setNotice] = useState<string | null>(null);

  const validation = useMemo(() => validateSpellNodeGraph(graph), [graph]);
  const compiled = useMemo(() => compileNodeGraphToSpell(graph, draft), [graph, draft]);
  const selectedNode = graph.nodes.find((n) => n.id === selectedNodeId) ?? null;

  const setGraph = (nextGraph: SpellNodeGraph) => {
    const nextCompiled = compileNodeGraphToSpell(nextGraph, draft);
    onChangeDraft(nextCompiled);
  };

  const handleAddNode = (kind: SpellNodeKind) => {
    if (graph.nodes.length >= MAX_GRAPH_NODES) {
      setNotice(`Maximum node limit (${MAX_GRAPH_NODES}) reached.`);
      return;
    }
    const spec = NODE_KIND_CATALOG.find((c) => c.kind === kind)!;
    const id = `n_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const newNode: SpellNodeData = {
      id,
      kind,
      label: spec.label,
      x: 160 + (graph.nodes.length % 4) * 55,
      y: 70 + (graph.nodes.length % 3) * 65,
      params: { ...spec.defaultParams },
    };
    setGraph({ ...graph, nodes: [...graph.nodes, newNode] });
    setSelectedNodeId(id);
    setNotice(null);
  };

  const handleDuplicateSelected = () => {
    if (!selectedNode || graph.nodes.length >= MAX_GRAPH_NODES) return;
    const id = `n_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const dup: SpellNodeData = {
      ...selectedNode,
      id,
      label: `${selectedNode.label} Copy`,
      x: Math.min(740, selectedNode.x + 28),
      y: Math.min(290, selectedNode.y + 28),
      params: { ...selectedNode.params },
    };
    setGraph({ ...graph, nodes: [...graph.nodes, dup] });
    setSelectedNodeId(id);
  };

  const handleDeleteSelected = () => {
    if (!selectedNodeId) return;
    setGraph({
      nodes: graph.nodes.filter((n) => n.id !== selectedNodeId),
      edges: graph.edges.filter((e) => e.fromNodeId !== selectedNodeId && e.toNodeId !== selectedNodeId),
    });
    setSelectedNodeId(null);
  };

  const handleCompleteConnection = (toNodeId: string) => {
    if (!pendingConnect) return;
    if (pendingConnect.fromNodeId === toNodeId) {
      setPendingConnect(null);
      return;
    }
    const duplicate = graph.edges.some(
      (e) =>
        e.fromNodeId === pendingConnect.fromNodeId &&
        e.fromPort === pendingConnect.fromPort &&
        e.toNodeId === toNodeId,
    );
    if (!duplicate) {
      const nextEdges = [
        ...graph.edges,
        {
          id: `e_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          fromNodeId: pendingConnect.fromNodeId,
          fromPort: pendingConnect.fromPort,
          toNodeId,
        },
      ];
      setGraph({ ...graph, edges: nextEdges });
    }
    setPendingConnect(null);
  };

  const updateSelectedParams = (patch: Partial<SpellNodeData['params']>, newLabel?: string) => {
    if (!selectedNode) return;
    setGraph({
      ...graph,
      nodes: graph.nodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              label: newLabel ?? n.label,
              params: { ...n.params, ...patch },
            }
          : n,
      ),
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingNodeId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(8, Math.min(rect.width - NODE_WIDTH - 8, e.clientX - rect.left - dragOffset.x));
    const ny = Math.max(8, Math.min(rect.height - NODE_HEIGHT - 8, e.clientY - rect.top - dragOffset.y));
    onChangeDraft({
      ...draft,
      nodeGraph: {
        ...graph,
        nodes: graph.nodes.map((n) => (n.id === draggingNodeId ? { ...n, x: Math.round(nx), y: Math.round(ny) } : n)),
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Preset Bar + Node Palette */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-white/10 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-300 mr-1">Templates:</span>
          <button
            onClick={() => {
              setGraph(createDefaultFireballGraph());
              setNotice('Loaded Fireball Blast Graph.');
            }}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-white cursor-pointer"
          >
            Fireball Blast
          </button>
          <button
            onClick={() => {
              setGraph(createConditionalLightningWetGraph());
              setNotice('Loaded IF Wet -> Lightning Chain Graph.');
            }}
            className="px-2.5 py-1 rounded bg-sky-700/80 hover:bg-sky-600 text-[11px] text-white cursor-pointer"
          >
            IF Wet → Chain Arc
          </button>
          <button
            onClick={() => {
              setGraph(createWallExplosionFragmentsGraph());
              setNotice('Loaded IF Hit Wall -> Explosion + Fragments Graph.');
            }}
            className="px-2.5 py-1 rounded bg-amber-700/80 hover:bg-amber-600 text-[11px] text-white cursor-pointer"
          >
            IF Hit Wall → Shatter
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                handleAddNode(e.target.value as SpellNodeKind);
                e.target.value = '';
              }
            }}
            className="px-2.5 py-1 rounded bg-violet-700 text-[11px] font-semibold text-white cursor-pointer"
          >
            <option value="" disabled>
              + Add Node Type...
            </option>
            {NODE_KIND_CATALOG.map((item) => (
              <option key={item.kind} value={item.kind}>
                + {item.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleDuplicateSelected}
            disabled={!selectedNode}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
            title="Duplicate Selected Node"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDeleteSelected}
            disabled={!selectedNode}
            className="p-1.5 rounded bg-rose-900/70 hover:bg-rose-800 disabled:opacity-35 text-rose-200 cursor-pointer"
            title="Delete Selected Node"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Node Canvas + Inspector & 3D Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Draggable Node Canvas */}
        <div className="lg:col-span-8 space-y-2">
          <div
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={() => setDraggingNodeId(null)}
            className="relative w-full h-[360px] rounded-xl bg-[#070b16] border border-white/15 overflow-hidden select-none"
          >
            {/* SVG Connections */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {graph.edges.map((edge) => {
                const from = graph.nodes.find((n) => n.id === edge.fromNodeId);
                const to = graph.nodes.find((n) => n.id === edge.toNodeId);
                if (!from || !to) return null;
                const yOffset = edge.fromPort === 'then' ? 28 : edge.fromPort === 'else' ? 54 : 38;
                const x1 = from.x + NODE_WIDTH;
                const y1 = from.y + yOffset;
                const x2 = to.x;
                const y2 = to.y + 36;
                const cx = (x1 + x2) * 0.5;
                const stroke =
                  edge.fromPort === 'then' ? '#38bdf8' : edge.fromPort === 'else' ? '#f43f5e' : '#a855f7';
                return (
                  <g key={edge.id}>
                    <path
                      d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={2.2}
                      strokeOpacity={0.85}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Nodes */}
            {graph.nodes.map((node) => {
              const cat = NODE_KIND_CATALOG.find((c) => c.kind === node.kind);
              const isSelected = node.id === selectedNodeId;
              const isCondition = node.kind === 'condition';
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setSelectedNodeId(node.id);
                    setDraggingNodeId(node.id);
                    setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                  }}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${NODE_WIDTH}px`,
                    height: `${NODE_HEIGHT}px`,
                    borderColor: isSelected ? '#ffffff' : cat?.color ?? '#64748b',
                  }}
                  className="absolute rounded-lg border-2 bg-[#0f172a]/95 p-2 flex flex-col justify-between cursor-grab active:cursor-grabbing shadow-md"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[9px] font-mono-num uppercase tracking-wider font-bold"
                      style={{ color: cat?.color ?? '#cbd5e1' }}
                    >
                      {node.kind.replace('_', ' ')}
                    </span>
                    {node.kind !== 'element_source' && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => handleCompleteConnection(node.id)}
                        title="Connect here (IN)"
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num cursor-pointer ${
                          pendingConnect
                            ? 'bg-emerald-500 text-white animate-pulse'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        IN
                      </button>
                    )}
                  </div>

                  <div className="text-[11px] font-semibold text-white truncate">{node.label}</div>

                  {node.kind !== 'spell_output' && (
                    <div className="flex justify-end gap-1">
                      {isCondition ? (
                        <>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => setPendingConnect({ fromNodeId: node.id, fromPort: 'then' })}
                            className="px-1.5 py-0.5 rounded bg-sky-700 hover:bg-sky-600 text-[9px] font-mono-num text-white cursor-pointer"
                          >
                            THEN →
                          </button>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => setPendingConnect({ fromNodeId: node.id, fromPort: 'else' })}
                            className="px-1.5 py-0.5 rounded bg-rose-700 hover:bg-rose-600 text-[9px] font-mono-num text-white cursor-pointer"
                          >
                            ELSE →
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => setPendingConnect({ fromNodeId: node.id, fromPort: 'out' })}
                          className="px-1.5 py-0.5 rounded bg-violet-700 hover:bg-violet-600 text-[9px] font-mono-num text-white cursor-pointer"
                        >
                          OUT →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              Drag nodes · Click <strong className="text-violet-300">OUT/THEN/ELSE →</strong> then target{' '}
              <strong className="text-emerald-300">IN</strong> to wire logic.
            </span>
            {pendingConnect && (
              <button
                onClick={() => setPendingConnect(null)}
                className="text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                Cancel wiring...
              </button>
            )}
          </div>

          {/* Active Edges List for Quick Disconnect */}
          <div className="flex flex-wrap gap-1.5">
            {graph.edges.map((edge) => {
              const from = graph.nodes.find((n) => n.id === edge.fromNodeId);
              const to = graph.nodes.find((n) => n.id === edge.toNodeId);
              return (
                <button
                  key={edge.id}
                  onClick={() => setGraph({ ...graph, edges: graph.edges.filter((x) => x.id !== edge.id) })}
                  className="px-2 py-0.5 rounded bg-slate-900 border border-white/10 hover:border-rose-400 text-[10px] text-slate-300 flex items-center gap-1 cursor-pointer"
                  title="Click to disconnect"
                >
                  <span>
                    {from?.label ?? edge.fromNodeId} [{edge.fromPort}] → {to?.label ?? edge.toNodeId}
                  </span>
                  <Unlink className="w-2.5 h-2.5 text-rose-400" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Node Inspector, 3D Preview & Compile Status */}
        <div className="lg:col-span-4 space-y-3">
          <SpellPreview3D
            archetype={compiled.archetype}
            colorPrimary={compiled.colorPrimary}
            colorSecondary={compiled.colorSecondary}
            particleCount={compiled.particleCount}
            radius={compiled.radius}
          />

          {selectedNode && (
            <div className="bg-slate-900/80 border border-white/10 rounded-xl p-3 space-y-2.5 text-xs">
              <div className="font-semibold text-white">Node Inspector: {selectedNode.label}</div>
              <label className="block space-y-1">
                <span className="text-slate-400">Label</span>
                <input
                  value={selectedNode.label}
                  maxLength={32}
                  onChange={(e) => updateSelectedParams({}, e.target.value)}
                  className="w-full px-2.5 py-1 rounded bg-slate-950 border border-white/10 text-white"
                />
              </label>

              {selectedNode.kind === 'element_source' && (
                <label className="block space-y-1">
                  <span className="text-slate-400">Element</span>
                  <select
                    value={selectedNode.params.element ?? 'fire'}
                    onChange={(e) => updateSelectedParams({ element: e.target.value as MagicElement })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-white/10 text-white"
                  >
                    {MAGIC_ELEMENTS.map((el) => (
                      <option key={el} value={el}>
                        {ELEMENT_COLORS[el].label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {selectedNode.kind === 'shape' && (
                <label className="block space-y-1">
                  <span className="text-slate-400">Shape Archetype</span>
                  <select
                    value={selectedNode.params.shape ?? 'projectile'}
                    onChange={(e) => updateSelectedParams({ shape: e.target.value as CustomSpellArchetype })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-white/10 text-white"
                  >
                    <option value="projectile">Projectile</option>
                    <option value="slash_wave">Slash Crescent</option>
                    <option value="aoe">AoE Field</option>
                    <option value="vortex">Tornado Vortex</option>
                    <option value="singularity">Gravity Singularity</option>
                    <option value="beam">Beam</option>
                    <option value="barrier">Barrier</option>
                  </select>
                </label>
              )}

              {selectedNode.kind === 'condition' && (
                <label className="block space-y-1">
                  <span className="text-slate-400">IF Condition</span>
                  <select
                    value={selectedNode.params.condition ?? 'target_is_wet'}
                    onChange={(e) => updateSelectedParams({ condition: e.target.value as SpellConditionType })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-white/10 text-white"
                  >
                    <option value="target_is_wet">Target Is Wet</option>
                    <option value="target_is_burning">Target Is Burning</option>
                    <option value="target_is_frozen">Target Is Frozen</option>
                    <option value="hit_wall_or_ground">Hit Wall or Ground</option>
                    <option value="target_within_radius">Target Within Radius</option>
                  </select>
                </label>
              )}

              {(selectedNode.kind === 'explosion' || selectedNode.kind === 'area_effect') && (
                <>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-slate-400 font-mono-num">
                      <span>Damage</span>
                      <span className="text-white">{selectedNode.params.damage ?? 80}</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={180}
                      step={5}
                      value={selectedNode.params.damage ?? 80}
                      onChange={(e) => updateSelectedParams({ damage: Number(e.target.value) })}
                      className="w-full"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-slate-400 font-mono-num">
                      <span>Radius (m)</span>
                      <span className="text-white">{selectedNode.params.radius ?? 5.5}</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      step={0.5}
                      value={selectedNode.params.radius ?? 5.5}
                      onChange={(e) => updateSelectedParams({ radius: Number(e.target.value) })}
                      className="w-full"
                    />
                  </label>
                </>
              )}

              {selectedNode.kind === 'physics_force' && (
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-slate-400 font-mono-num">
                    <span>Impulse Force</span>
                    <span className="text-white">{selectedNode.params.force ?? 36}</span>
                  </div>
                  <input
                    type="range"
                    min={-65}
                    max={65}
                    step={2}
                    value={selectedNode.params.force ?? 36}
                    onChange={(e) => updateSelectedParams({ force: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
              )}
            </div>
          )}

          {/* Graph Validation & Save */}
          <div className="bg-slate-900/80 border border-white/10 rounded-xl p-3 space-y-2 text-xs">
            <div className="flex justify-between font-mono-num">
              <span className="text-slate-300">
                Compiled: {ELEMENT_COLORS[compiled.element].label} · DMG {compiled.baseDamage}
              </span>
              <span className={validation.ok ? 'text-emerald-300' : 'text-rose-400'}>
                {validation.ok ? 'Graph Valid' : 'Invalid Graph'}
              </span>
            </div>
            {!validation.ok && (
              <div className="text-[11px] text-rose-300 space-y-0.5">
                {validation.errors.map((err, i) => (
                  <div key={i}>• {err}</div>
                ))}
              </div>
            )}
            {notice && <div className="text-[11px] text-amber-300">{notice}</div>}
            <div className="flex gap-2 pt-1">
              <button
                disabled={!validation.ok}
                onClick={() => onSaveAndClose(compiled, false)}
                className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 font-semibold text-white cursor-pointer flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Node Spell</span>
              </button>
              <button
                disabled={!validation.ok}
                onClick={() => onSaveAndClose(compiled, true)}
                className="flex-1 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 font-semibold text-white cursor-pointer flex items-center justify-center gap-1"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Test Cast</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
