import React, { useState } from 'react';
import { Bomb, CheckCircle2, Flame, Lock, Orbit, Rocket, Sparkles, Waves, X } from 'lucide-react';
import { SPACE_OCEAN_NODES } from '../data/spaceSectors';
import { TECH_NODE_MAP } from '../data/techTree';
import { computeCountrySummaries } from '../game/combat';
import { glassClass } from '../game/performance';
import type { EffectiveTier, GameState, Language } from '../game/types';
import type { Translations } from '../i18n/translations';

export function SpaceOceanModal({
  isOpen,
  onClose,
  state,
  onFundColony,
  onLaunchMeteorStrike,
  onLaunchCosmicMegaBomb,
  t,
  lang,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onFundColony: (nodeId: string) => void;
  onLaunchMeteorStrike?: (targetCountryId: string) => void;
  onLaunchCosmicMegaBomb?: (targetCountryId: string) => void;
  t: Translations;
  lang: Language;
  effectiveTier: EffectiveTier;
}) {
  const player = state.countries[state.playerCountryId];
  const summaries = computeCountrySummaries(state);
  const rivalCountries = Object.values(state.countries)
    .filter((c) => c.id !== state.playerCountryId && !c.eliminated && (summaries[c.id]?.provinceCount ?? 0) > 0)
    .sort((a, b) => (summaries[b.id]?.totalArmy ?? 0) - (summaries[a.id]?.totalArmy ?? 0));
  const [selectedStrikeTarget, setSelectedStrikeTarget] = useState<string>(
    rivalCountries[0]?.id ?? '',
  );

  if (!isOpen || !player) return null;

  const hasSpaceport = Object.values(state.provinces).some(
    (p) => p.ownerId === player.id && p.buildings.includes('spaceport'),
  );
  const effectiveTarget =
    selectedStrikeTarget && state.countries[selectedStrikeTarget] && !state.countries[selectedStrikeTarget].eliminated
      ? selectedStrikeTarget
      : rivalCountries[0]?.id ?? '';

  return (
    <div
      data-testid="space-ocean-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080d]/90 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.spaceOceanBtn}
    >
      <div className={`w-full max-w-4xl rounded-xl border bg-[#0f1218] shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${glassClass(effectiveTier)}`}>
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/75">
          <div className="flex items-center gap-2.5">
            <Rocket size={20} className="text-cyan-400" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                {t.spaceOceanBtn} — Deep Space &amp; Abyssal Frontiers
              </h2>
              <p className="text-xs text-slate-400">
                Orbital Satellites · Artemis Moon Base · Mars Colony · Asteroid Mining · Europa Ocean · Orbital Super-Weapons
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 font-mono-num text-xs font-bold text-amber-200">
              {player.treasury.toFixed(1)} PLN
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

        <div className="p-5 overflow-y-auto gs-scroll space-y-4">
          {!hasSpaceport && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              Note: Off-world Moon, Mars &amp; Asteroid expeditions require building at least 1 Spaceport in your provinces (Deep Ocean Europa Abyss stations do not).
            </div>
          )}

          {(onLaunchMeteorStrike || onLaunchCosmicMegaBomb) && rivalCountries.length > 0 && (
            <div
              data-testid="orbital-superweapons-panel"
              className="rounded-xl border border-rose-500/40 bg-gradient-to-r from-rose-950/35 via-slate-950/80 to-amber-950/25 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  <Flame size={15} className="text-orange-400" />
                  Orbital Super-Weapons &amp; Cosmic Deterrence
                </div>
                <select
                  aria-label="Target Nation for Orbital Strike"
                  value={effectiveTarget}
                  onChange={(e) => setSelectedStrikeTarget(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-semibold"
                >
                  {rivalCountries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName} ({summaries[c.id]?.provinceCount ?? 0} prov)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {onLaunchMeteorStrike && (
                  <button
                    type="button"
                    data-testid="orbital-meteor-btn"
                    disabled={!effectiveTarget || player.treasury < 95}
                    onClick={() => effectiveTarget && onLaunchMeteorStrike(effectiveTarget)}
                    className="py-2.5 px-3 rounded-lg border border-orange-400/50 bg-orange-500/20 hover:bg-orange-500/30 disabled:opacity-40 text-orange-100 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Flame size={14} className="text-orange-300 shrink-0" />
                    <span className="truncate">{t.orbitalMeteorBtn} (95 PLN)</span>
                  </button>
                )}
                {onLaunchCosmicMegaBomb && (
                  <button
                    type="button"
                    data-testid="cosmic-megabomb-btn"
                    disabled={!effectiveTarget || player.treasury < 180}
                    onClick={() => effectiveTarget && onLaunchCosmicMegaBomb(effectiveTarget)}
                    className="py-2.5 px-3 rounded-lg border border-rose-400/60 bg-rose-600/25 hover:bg-rose-600/40 disabled:opacity-45 text-rose-100 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Bomb size={14} className="text-rose-300 shrink-0" />
                    <span className="truncate">{t.cosmicMegaBombBtn} (180 PLN)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {SPACE_OCEAN_NODES.map((node) => {
              const built = player.spaceColonies.includes(node.id);
              const techMet = player.unlockedTechs.includes(node.requiredTech);
              const portMet = hasSpaceport || node.stage === 'deep_ocean_europa';
              const canFund = !built && techMet && portMet && player.treasury >= node.costPln;
              const reqTitle = TECH_NODE_MAP[node.requiredTech]?.title[lang] ?? TECH_NODE_MAP[node.requiredTech]?.title.en;

              return (
                <div
                  key={node.id}
                  data-testid={`space-node-${node.id}`}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    built
                      ? 'border-emerald-400/60 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950/75'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                        {node.stage === 'deep_ocean_europa' ? <Waves size={14} /> : <Orbit size={14} />}
                        {node.stage.replace(/_/g, ' ')}
                      </span>
                      {built ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                          <CheckCircle2 size={13} /> Operational
                        </span>
                      ) : (
                        <span className="font-mono-num text-xs font-bold text-amber-300">{node.costPln} PLN</span>
                      )}
                    </div>

                    <h3 className="font-display text-sm font-extrabold text-white">
                      {node.name[lang] ?? node.name.en}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {node.description[lang] ?? node.description.en}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-slate-400">
                      <span>+{node.incomePerMonth} PLN/mo · +{node.researchPerMonth} RP/mo</span>
                      <span className={techMet ? 'text-emerald-300' : 'text-rose-300'}>
                        {techMet ? '✓ Tech Ready' : `Req: ${reqTitle}`}
                      </span>
                    </div>
                    {!built && (
                      <button
                        type="button"
                        disabled={!canFund}
                        onClick={() => onFundColony(node.id)}
                        className="w-full py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {!techMet ? <Lock size={12} /> : <Sparkles size={12} />}
                        Launch Expedition ({node.costPln} PLN)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
