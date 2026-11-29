import React from 'react';
import { Bot, Clock, Cpu, ChevronDown, ChevronUp, Satellite, Volume2, VolumeX } from 'lucide-react';
import { analyzeTacticalSituation, speakAdvisorLine } from '../game/advisor';
import { glassClass } from '../game/performance';
import type { EffectiveTier, GameState, Language } from '../game/types';
import type { Translations } from '../i18n/translations';

export function TacticalAdvisorWidget({
  state,
  enabled,
  onToggle,
  voiceEnabled,
  onToggleVoice,
  muted,
  lang,
  t,
  effectiveTier,
}: {
  state: GameState;
  enabled: boolean;
  onToggle: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  muted: boolean;
  lang: Language;
  t: Translations;
  effectiveTier: EffectiveTier;
}) {
  const player = state.countries[state.playerCountryId];
  const advice = analyzeTacticalSituation(state, lang);
  const playerOrders = state.orders.filter((o) => o.countryId === state.playerCountryId);
  const playerSats = (state.activeSatellites ?? []).filter((s) => s.ownerCountryId === state.playerCountryId);
  const hasActiveTimers =
    playerOrders.length > 0 || (player?.techQueue.length ?? 0) > 0 || playerSats.length > 0;

  return (
    <div className="hidden md:flex fixed right-3 bottom-3 z-20 flex-col items-end gap-2 max-w-[300px] pointer-events-auto">
      {/* Compact Active Action Timers Strip */}
      {hasActiveTimers && state.gameMode === 'player' && (
        <div className={`w-full rounded-xl border px-3 py-2 text-[10.5px] space-y-1 ${glassClass(effectiveTier)}`}>
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-300">
            <Clock size={11} /> Active Timers
          </div>
          {playerOrders.slice(0, 2).map((o) => {
            const remDays = Math.max(0, o.startDay + o.durationDays - state.totalDays);
            return (
              <div key={o.id} className="flex justify-between font-mono-num text-slate-200">
                <span className="truncate">{state.provinces[o.toProvinceId]?.name ?? o.toProvinceId}</span>
                <span className="text-emerald-300">{remDays}d</span>
              </div>
            );
          })}
          {(player?.techQueue.length ?? 0) > 0 && (
            <div className="flex justify-between font-mono-num text-sky-200">
              <span className="inline-flex items-center gap-1">
                <Cpu size={10} /> Tech Queue
              </span>
              <span>{player.techQueue.length} queued</span>
            </div>
          )}
          {playerSats.slice(0, 1).map((s) => (
            <div key={s.id} className="flex justify-between font-mono-num text-cyan-200">
              <span className="inline-flex items-center gap-1">
                <Satellite size={10} /> Recon Sat
              </span>
              <span>{Math.max(0, s.expiresDay - state.totalDays)}d</span>
            </div>
          ))}
        </div>
      )}

      {/* Tactical AI Advisor Panel */}
      <div className={`w-full rounded-xl border overflow-hidden ${glassClass(effectiveTier)}`}>
        <div className="px-3 py-2 bg-[#0b0e14] flex items-center justify-between gap-2 border-b border-[#c8a24a]/30">
          <button
            type="button"
            onClick={onToggle}
            className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300 cursor-pointer"
          >
            <Bot size={14} />
            <span>{t.advisorTitle}</span>
            {enabled ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleVoice}
              title={t.voiceAiLabel}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
            >
              {voiceEnabled ? <Volume2 size={13} className="text-cyan-400" /> : <VolumeX size={13} className="text-slate-500" />}
            </button>
          </div>
        </div>

        {enabled && (
          <div className="p-3 space-y-2 text-[11px]">
            <div className="font-bold text-amber-300">{advice.headline}</div>
            <p className="text-slate-200 leading-snug">{advice.body}</p>
            <button
              type="button"
              onClick={() =>
                speakAdvisorLine(`${advice.headline}. ${advice.body}`, {
                  lang,
                  voiceEnabled,
                  muted,
                })
              }
              className="w-full py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold hover:bg-sky-500/30 cursor-pointer"
            >
              {t.speakBriefing}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
