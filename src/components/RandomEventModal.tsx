import React from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { glassClass } from '../game/performance';
import type { EffectiveTier, PendingRandomEvent } from '../game/types';
import type { Translations } from '../i18n/translations';

export function RandomEventModal({
  event,
  effectiveTier,
  onChoose,
}: {
  event: PendingRandomEvent | null;
  effectiveTier: EffectiveTier;
  onChoose: (choiceId: string) => void;
  t: Translations;
}) {
  if (!event) return null;

  return (
    <div
      data-testid="random-event-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="random-event-title"
    >
      <div className={`w-full max-w-lg rounded-2xl border overflow-hidden ${glassClass(effectiveTier)}`}>
        <div className="px-6 py-4 border-b border-amber-500/30 bg-slate-950/75 flex items-center gap-2.5">
          {event.isClimateEvent ? (
            <Flame size={18} className="text-orange-400 shrink-0" />
          ) : (
            <Sparkles size={18} className="text-amber-400 shrink-0" />
          )}
          <div>
            <h2 id="random-event-title" className="font-display text-base font-extrabold text-white">
              {event.title}
            </h2>
            {event.targetProvinceName && (
              <div className="text-[11px] font-mono-num text-amber-300">
                Province: {event.targetProvinceName}
              </div>
            )}
          </div>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{event.description}</p>

          <div className="space-y-2">
            {event.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                data-testid={`event-choice-${ch.id}`}
                onClick={() => onChoose(ch.id)}
                className="w-full text-left rounded-xl border border-amber-500/35 bg-slate-900/80 hover:bg-amber-500/15 hover:border-amber-400 px-4 py-3 transition-colors cursor-pointer space-y-1"
              >
                <div className="text-xs font-extrabold text-amber-200">{ch.label}</div>
                <div className="flex flex-wrap gap-2 text-[10px] font-mono-num text-slate-300">
                  {ch.treasuryDelta !== undefined && (
                    <span className={ch.treasuryDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {ch.treasuryDelta >= 0 ? '+' : ''}{ch.treasuryDelta} PLN
                    </span>
                  )}
                  {ch.stabilityDelta !== undefined && (
                    <span className={ch.stabilityDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {ch.stabilityDelta >= 0 ? '+' : ''}{ch.stabilityDelta}% Stability
                    </span>
                  )}
                  {ch.researchDelta !== undefined && (
                    <span className="text-sky-300">+{ch.researchDelta} RP</span>
                  )}
                  {ch.climateDelta !== undefined && (
                    <span className={ch.climateDelta <= 0 ? 'text-cyan-300' : 'text-orange-300'}>
                      Warming {ch.climateDelta >= 0 ? '+' : ''}{ch.climateDelta}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
