import React, { useState } from 'react';
import { Briefcase, Check, Landmark, Scale, ShoppingBag, Sparkles, TrendingDown, TrendingUp, X } from 'lucide-react';
import { CABINET_MINISTERS, MEGAPROJECTS, WORLD_COUNCIL_RESOLUTIONS } from '../data/spaceSectors';
import { TECH_NODE_MAP } from '../data/techTree';
import { glassClass } from '../game/performance';
import type {
  CommodityId,
  EffectiveTier,
  GameState,
  IdeologyId,
  Language,
  MegaprojectId,
  MinisterRole,
} from '../game/types';
import { COMMODITY_NAMES, IDEOLOGY_NAMES, type Translations } from '../i18n/translations';

export function GeopoliticsCouncilModal({
  isOpen,
  onClose,
  state,
  onAppointMinister,
  onChangeIdeology,
  onVoteCouncil,
  onTradeResource,
  onBuildMegaproject,
  t,
  lang,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onAppointMinister: (role: MinisterRole, ministerId: string) => void;
  onChangeIdeology: (ideology: IdeologyId) => void;
  onVoteCouncil: (vote: 'yes' | 'no') => void;
  onTradeResource: (commodity: CommodityId, side: 'buy' | 'sell', qty?: number) => void;
  onBuildMegaproject: (id: MegaprojectId) => void;
  t: Translations;
  lang: Language;
  effectiveTier: EffectiveTier;
}) {
  const [tab, setTab] = useState<'cabinet' | 'council' | 'market' | 'megaprojects'>('cabinet');
  const player = state.countries[state.playerCountryId];
  if (!isOpen || !player) return null;

  const activeRes =
    WORLD_COUNCIL_RESOLUTIONS.find((r) => r.id === state.worldCouncil.activeResolutionId) ??
    WORLD_COUNCIL_RESOLUTIONS[0];

  const ideologies: IdeologyId[] = ['democracy', 'republic', 'monarchy', 'technocracy', 'autocracy'];

  return (
    <div
      data-testid="council-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.councilMarketBtn}
    >
      <div className={`w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${glassClass(effectiveTier)}`}>
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/75">
          <div className="flex items-center gap-2">
            <Landmark size={18} className="text-amber-400" />
            <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
              {t.councilMarketBtn} — Cabinet, Ideology &amp; Global Exchange
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-1.5 flex-wrap border-b border-slate-800/60 pb-2.5 bg-slate-950/40">
          {(
            [
              { id: 'cabinet', label: 'Cabinet & Ideology', icon: Briefcase },
              { id: 'council', label: 'World Council', icon: Scale },
              { id: 'market', label: 'Global Market', icon: ShoppingBag },
              { id: 'megaprojects', label: 'Megaprojects', icon: Sparkles },
            ] as const
          ).map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === tb.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white'
              }`}
            >
              <tb.icon size={13} />
              {tb.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto gs-scroll space-y-4">
          {tab === 'cabinet' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
                  {t.governmentLabel} (Reform cost: 15 PLN)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ideologies.map((id) => {
                    const active = player.ideology === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeIdeology(id)}
                        className={`py-2 px-2.5 rounded-lg border text-xs font-bold cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {IDEOLOGY_NAMES[lang]?.[id] ?? IDEOLOGY_NAMES.en[id]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">
                  Cabinet Ministers (8 PLN per appointment)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {CABINET_MINISTERS.map((min) => {
                    const appointed = player.cabinet[min.role] === min.id;
                    return (
                      <div
                        key={min.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                          appointed
                            ? 'border-emerald-400/60 bg-emerald-500/10'
                            : 'border-slate-800 bg-slate-950/70'
                        }`}
                      >
                        <div>
                          <div className="text-[10px] uppercase font-mono-num text-amber-300">{min.role}</div>
                          <div className="text-xs font-bold text-white">{min.name[lang] ?? min.name.en}</div>
                          <div className="text-[11px] text-emerald-300">{min.bonusText[lang] ?? min.bonusText.en}</div>
                        </div>
                        <button
                          type="button"
                          disabled={appointed || player.treasury < 8}
                          onClick={() => onAppointMinister(min.role, min.id)}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-[11px] font-extrabold cursor-pointer shrink-0"
                        >
                          {appointed ? 'Active' : 'Appoint'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'council' && (
            <div className="rounded-xl border border-sky-500/35 bg-slate-950/75 p-4 space-y-3">
              <div className="text-xs font-bold uppercase text-sky-300">Active World Council Resolution</div>
              <h3 className="font-display text-base font-extrabold text-white">
                {activeRes.title[lang] ?? activeRes.title.en}
              </h3>
              <p className="text-xs text-slate-300">{activeRes.description[lang] ?? activeRes.description.en}</p>
              <div className="flex items-center gap-4 text-xs font-mono-num">
                <span className="text-emerald-300">YES: {state.worldCouncil.yesVotes}</span>
                <span className="text-rose-300">NO: {state.worldCouncil.noVotes}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(state.worldCouncil.playerVoted)}
                  onClick={() => onVoteCouncil('yes')}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Vote YES
                </button>
                <button
                  type="button"
                  disabled={Boolean(state.worldCouncil.playerVoted)}
                  onClick={() => onVoteCouncil('no')}
                  className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white font-bold text-xs cursor-pointer"
                >
                  Vote NO
                </button>
              </div>
            </div>
          )}

          {tab === 'market' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(state.globalMarket.prices) as CommodityId[]).map((cid) => {
                const price = state.globalMarket.prices[cid];
                const trend = state.globalMarket.trends[cid];
                const stock = player.stockpiles[cid] ?? 0;
                const batchCost = Number((price * 5).toFixed(1));
                return (
                  <div key={cid} className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {COMMODITY_NAMES[lang]?.[cid] ?? COMMODITY_NAMES.en[cid]}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-300 text-xs">
                        {trend === 'up' && <TrendingUp size={13} className="text-emerald-400" />}
                        {trend === 'down' && <TrendingDown size={13} className="text-rose-400" />}
                        {price.toFixed(2)} PLN
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-400">
                      Stockpile: <span className="text-sky-300 font-bold">{stock}u</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={player.treasury < batchCost}
                        onClick={() => onTradeResource(cid, 'buy', 5)}
                        className="py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Buy 5 ({batchCost} PLN)
                      </button>
                      <button
                        type="button"
                        disabled={stock < 5}
                        onClick={() => onTradeResource(cid, 'sell', 5)}
                        className="py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Sell 5 (+{batchCost} PLN)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'megaprojects' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {MEGAPROJECTS.map((mp) => {
                const built = player.megaprojects.includes(mp.id);
                const techMet = player.unlockedTechs.includes(mp.requiredTech);
                return (
                  <div
                    key={mp.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      built ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{mp.name[lang] ?? mp.name.en}</span>
                        {built ? (
                          <Check size={14} className="text-emerald-300" />
                        ) : (
                          <span className="font-mono-num text-amber-300">{mp.costPln} PLN</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">{mp.effect[lang] ?? mp.effect.en}</p>
                      <div className="text-[10px] font-mono-num text-slate-400 mt-1">
                        Req Tech: {TECH_NODE_MAP[mp.requiredTech]?.title[lang] ?? TECH_NODE_MAP[mp.requiredTech]?.title.en}
                      </div>
                    </div>
                    {!built && (
                      <button
                        type="button"
                        disabled={!techMet || player.treasury < mp.costPln}
                        onClick={() => onBuildMegaproject(mp.id)}
                        className="py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs cursor-pointer"
                      >
                        Construct ({mp.costPln} PLN)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
