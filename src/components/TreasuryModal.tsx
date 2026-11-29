import React, { useState } from 'react';
import { ArrowRightLeft, Banknote, Coins, Percent, X } from 'lucide-react';
import { computeDetailedBudget } from '../game/combat';
import { glassClass } from '../game/performance';
import type { EffectiveTier, GameState } from '../game/types';
import { COMMODITY_NAMES, MONTHS, type Translations } from '../i18n/translations';

export function TreasuryModal({
  isOpen,
  onClose,
  state,
  onSetTaxRate,
  onTakeLoan,
  onRepayLoan,
  t,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onSetTaxRate: (rate: number) => void;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (loanId: string) => void;
  t: Translations;
  effectiveTier: EffectiveTier;
}) {
  const [tab, setTab] = useState<'overview' | 'trade_log'>('overview');
  if (!isOpen) return null;
  const player = state.countries[state.playerCountryId];
  if (!player) return null;
  const budget = computeDetailedBudget(state, player.id);
  const tradeLog = [...(state.tradeLog ?? [])].reverse();

  return (
    <div
      data-testid="treasury-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="treasury-title"
    >
      <div className={`w-full max-w-lg rounded-2xl border overflow-hidden flex flex-col max-h-[85vh] ${glassClass(effectiveTier)}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <Coins size={18} className="text-amber-400" />
            <h2 id="treasury-title" className="font-display text-base font-bold text-white">
              {t.treasuryModalTitle}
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

        <div className="px-6 py-2 border-b border-slate-800/70 bg-slate-950/40 flex gap-2">
          <button
            type="button"
            data-testid="treasury-tab-overview"
            onClick={() => setTab('overview')}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'overview'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            {t.treasuryModalTitle}
          </button>
          <button
            type="button"
            data-testid="treasury-tab-trade-log"
            onClick={() => setTab('trade_log')}
            className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'trade_log'
                ? 'bg-cyan-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:text-white'
            }`}
          >
            <ArrowRightLeft size={12} />
            {t.tradeLogTab} ({tradeLog.length})
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto gs-scroll text-xs">
          {tab === 'overview' ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[10px] uppercase text-slate-400">{t.treasury}</div>
                  <div className="text-lg font-mono-num font-bold text-amber-300">{player.treasury.toFixed(1)} PLN</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[10px] uppercase text-slate-400">{t.perTurn}</div>
                  <div className={`text-lg font-mono-num font-bold ${budget.netPerTurn >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {budget.netPerTurn >= 0 ? '+' : ''}{budget.netPerTurn.toFixed(1)} PLN
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between font-bold text-white">
                  <span className="flex items-center gap-1.5"><Percent size={13} className="text-amber-400" /> {t.taxRateLabel}</span>
                  <span className="font-mono-num text-amber-300">{player.taxRate}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  value={player.taxRate}
                  onChange={(e) => onSetTaxRate(Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                  <span>5% (+Stability)</span>
                  <span>18% Balanced</span>
                  <span>40% (-Stability)</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <Banknote size={14} className="text-emerald-400" /> State Bank &amp; War Loans
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[30, 60, 120].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onTakeLoan(amt)}
                      className="py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-mono-num font-bold cursor-pointer"
                    >
                      +{amt} PLN
                    </button>
                  ))}
                </div>
                {player.loans.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    {player.loans.map((l) => (
                      <div key={l.id} className="flex items-center justify-between text-[11px] font-mono-num">
                        <span className="text-slate-300">
                          Rem: {l.remainingTotal.toFixed(1)} PLN ({l.turnsLeft}m)
                        </span>
                        <button
                          type="button"
                          disabled={player.treasury < l.remainingTotal}
                          onClick={() => onRepayLoan(l.id)}
                          className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold cursor-pointer"
                        >
                          Repay
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div data-testid="trade-log-list" className="space-y-2">
              {tradeLog.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-center text-slate-400">
                  No international trade or aid transactions recorded yet.
                </div>
              ) : (
                tradeLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {COMMODITY_NAMES.en[entry.commodity] ?? entry.commodity} ·{' '}
                        <span className={entry.side === 'buy' ? 'text-cyan-300 uppercase text-[10px]' : 'text-emerald-300 uppercase text-[10px]'}>
                          {entry.side}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {entry.qty} × {entry.unitPrice.toFixed(2)} PLN · Turn {entry.turn}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono-num">
                      <div className={entry.side === 'sell' ? 'font-bold text-emerald-300' : 'font-bold text-amber-300'}>
                        {entry.side === 'sell' ? '+' : '-'}{entry.totalPln.toFixed(1)} PLN
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {MONTHS.en[entry.monthIndex]?.slice(0, 3)} {entry.year}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
