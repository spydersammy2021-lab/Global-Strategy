import React, { useMemo, useState } from 'react';
import { Check, Cpu, Lock, Play, Route, Sparkles, Trash2, X } from 'lucide-react';
import { TECH_NODE_MAP, TECH_TREE_NODES, canUnlockTechNode, planTechResearchPath } from '../data/techTree';
import { glassClass } from '../game/performance';
import type { EffectiveTier, GameState, Language, TechBranch, TechNodeId } from '../game/types';
import type { Translations } from '../i18n/translations';

export function TechTreeModal({
  isOpen,
  onClose,
  state,
  onResearchNode,
  onPlanPath,
  onClearQueue,
  t,
  lang,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onResearchNode: (nodeId: TechNodeId) => void;
  onPlanPath: (nodeId: TechNodeId) => void;
  onClearQueue: () => void;
  t: Translations;
  lang: Language;
  effectiveTier: EffectiveTier;
}) {
  const [selectedId, setSelectedId] = useState<TechNodeId>('mil_doctrine');
  const player = state.countries[state.playerCountryId];

  const unlockedSet = useMemo(
    () => new Set<TechNodeId>(player?.unlockedTechs ?? []),
    [player?.unlockedTechs],
  );
  const plannedPath = useMemo(
    () => (player ? planTechResearchPath(player.unlockedTechs, selectedId) : []),
    [player, selectedId],
  );

  if (!isOpen || !player) return null;

  const selectedNode = TECH_NODE_MAP[selectedId] ?? TECH_TREE_NODES[0];
  const branches: { id: TechBranch; title: string; color: string; rowY: number }[] = [
    { id: 'military', title: t.researchMilitary, color: '#F43F5E', rowY: 56 },
    { id: 'economy', title: t.researchEconomy, color: '#F59E0B', rowY: 180 },
    { id: 'logistics', title: t.researchLogistics, color: '#38BDF8', rowY: 304 },
  ];

  const getPos = (branch: TechBranch, tier: number) => {
    const b = branches.find((br) => br.id === branch)!;
    const x = 16 + (tier - 1) * 160;
    return { x, y: b.rowY };
  };

  const canInstantUnlock =
    canUnlockTechNode(player.unlockedTechs, selectedNode.id) &&
    player.researchPoints >= selectedNode.costRp;

  return (
    <div
      data-testid="tech-tree-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.techTreeBtn}
    >
      <div className={`w-full max-w-[1180px] rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${glassClass(effectiveTier)}`}>
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 bg-slate-950/75">
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <Cpu size={18} className="text-sky-400" />
              APEX R&amp;D MATRIX — {t.techTreeBtn} (Era 900099 Ready)
            </h2>
            <p className="text-xs text-slate-300 font-mono-num">
              Mil Lv.{player.tech.military} · Eco Lv.{player.tech.economy} · Log Lv.{player.tech.logistics} · {player.unlockedTechs.length}/{TECH_TREE_NODES.length}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {player.techQueue.length > 0 && (
              <button
                type="button"
                onClick={onClearQueue}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-[11px] font-bold text-rose-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 size={12} /> Clear Queue ({player.techQueue.length})
              </button>
            )}
            <span className="px-3 py-1 rounded-lg bg-sky-500/20 border border-sky-400/50 font-mono-num text-sm font-bold text-sky-200">
              {Math.round(player.researchPoints)} RP
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto gs-scroll p-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-4">
          {/* Interactive Multi-Era Node Graph Canvas (Tier 1..6 incl. Anno 900099) */}
          <div className="overflow-x-auto gs-scroll rounded-xl bg-slate-950/85 border border-slate-800 p-3">
            <div className="relative" style={{ width: 970, height: 392 }}>
              <svg width={970} height={392} className="absolute inset-0 pointer-events-none">
                {TECH_TREE_NODES.map((node) => {
                  if (!node.prereq) return null;
                  const pre = TECH_NODE_MAP[node.prereq];
                  if (!pre) return null;
                  const startPos = getPos(pre.branch, pre.tier);
                  const endPos = getPos(node.branch, node.tier);
                  const x1 = startPos.x + 136;
                  const y1 = startPos.y + 34;
                  const x2 = endPos.x;
                  const y2 = endPos.y + 34;
                  const inPath = plannedPath.includes(node.id) && (plannedPath.includes(pre.id) || unlockedSet.has(pre.id));
                  const bothDone = unlockedSet.has(node.id) && unlockedSet.has(pre.id);
                  return (
                    <path
                      key={`${pre.id}_${node.id}`}
                      d={`M ${x1} ${y1} C ${x1 + 22} ${y1}, ${x2 - 22} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke={bothDone ? '#10B981' : inPath ? '#FBBF24' : 'rgba(148,163,184,0.35)'}
                      strokeWidth={inPath || bothDone ? 2.5 : 1.5}
                    />
                  );
                })}
              </svg>

              {branches.map((b) => (
                <div
                  key={b.id}
                  style={{ top: b.rowY - 24, left: 16, color: b.color }}
                  className="absolute text-[11px] font-bold uppercase tracking-wider"
                >
                  {b.title}
                </div>
              ))}

              {TECH_TREE_NODES.map((node) => {
                const pos = getPos(node.branch, node.tier);
                const unlocked = unlockedSet.has(node.id);
                const avail = canUnlockTechNode(player.unlockedTechs, node.id);
                const isSelected = selectedId === node.id;
                const isQueued = player.techQueue.includes(node.id);
                const isHyper = node.tier === 6;
                const title = node.title[lang] ?? node.title.en ?? node.title.pl;

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-testid={`tech-node-${node.id}`}
                    onClick={() => setSelectedId(node.id)}
                    style={{ left: pos.x, top: pos.y, width: 136, height: 68 }}
                    className={`absolute p-2 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                      unlocked
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                        : isSelected
                          ? 'bg-amber-500/25 border-amber-300 text-white'
                          : isQueued
                            ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                            : avail
                              ? 'bg-slate-900 border-amber-400/50 text-slate-100'
                              : isHyper
                                ? 'bg-purple-950/60 border-purple-500/35 text-purple-200/80'
                                : 'bg-slate-950/90 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-[10.5px] font-bold leading-tight line-clamp-2">
                        {title}
                      </span>
                      {unlocked ? (
                        <Check size={12} className="text-emerald-300 shrink-0" />
                      ) : !avail ? (
                        <Lock size={11} className="shrink-0" />
                      ) : isHyper ? (
                        <Sparkles size={11} className="text-purple-300 shrink-0" />
                      ) : null}
                    </div>
                    <div className="flex justify-between items-center font-mono-num text-[10px]">
                      <span className="text-amber-300">{node.costRp} RP</span>
                      <span>{isHyper ? '900099' : `T${node.tier}`}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Inspection & Queue Panel */}
          <div className="p-4 rounded-xl bg-slate-950/85 border border-slate-800 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="text-[11px] font-mono-num uppercase text-amber-300">
                {selectedNode.branch} · {selectedNode.tier === 6 ? 'Anno 900099 Hyper-Tech' : `Tier ${selectedNode.tier}`} · {selectedNode.costRp} RP
              </div>
              <h3 className="font-display text-base font-extrabold text-white">
                {selectedNode.title[lang] ?? selectedNode.title.en}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedNode.summary[lang] ?? selectedNode.summary.en}
              </p>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                <div className="text-[11px] font-bold text-sky-300 flex items-center gap-1">
                  <Route size={13} /> Planned Path ({plannedPath.length} steps)
                </div>
                {plannedPath.length === 0 ? (
                  <div className="text-[11px] text-emerald-300">Unlocked!</div>
                ) : (
                  plannedPath.map((pid, idx) => {
                    const pn = TECH_NODE_MAP[pid];
                    return (
                      <div key={pid} className="flex justify-between text-[11px] text-slate-200">
                        <span className="truncate">{idx + 1}. {pn?.title[lang] ?? pn?.title.en}</span>
                        <span className="font-mono-num text-amber-300 shrink-0">{pn?.costRp} RP</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={!canInstantUnlock}
                data-testid="tech-research-now-btn"
                onClick={() => onResearchNode(selectedNode.id)}
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play size={13} fill="currentColor" /> Research Now ({selectedNode.costRp} RP)
              </button>
              <button
                type="button"
                disabled={plannedPath.length === 0}
                data-testid="tech-plan-path-btn"
                onClick={() => onPlanPath(selectedNode.id)}
                className="w-full py-2 rounded-xl bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold text-xs disabled:opacity-40 cursor-pointer"
              >
                Auto-Queue Research Path ({plannedPath.length})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
