import React from 'react';
import {
  BellOff,
  Bot,
  Flame,
  Gauge,
  Globe,
  Layout,
  Mic,
  Monitor,
  Shield,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import { AI_AGGRESSIVENESS_CONFIG } from '../data/scenarios';
import { type FpsCap, glassClass } from '../game/performance';
import type {
  AiAggressiveness,
  EffectiveTier,
  Language,
  PerformanceMode,
  UiMode,
} from '../game/types';
import {
  AI_AGGRESSIVENESS_TEXT,
  LANGUAGE_LABELS,
  UI_MODE_TEXT,
  type Translations,
} from '../i18n/translations';

const FPS_OPTIONS: FpsCap[] = [60, 120, 144, 'unlimited'];
const UI_MODES: UiMode[] = ['very_easy', 'easy', 'hard', 'extended', 'ultra_realistic'];
const AI_AGGRS: AiAggressiveness[] = ['friendly', 'normal', 'aggressive', 'hyper'];

export function SettingsModal({
  isOpen,
  onClose,
  lang,
  onChangeLang,
  perfMode,
  onChangePerfMode,
  fpsCap = 'unlimited',
  onChangeFpsCap,
  effectiveTier,
  muted,
  onToggleMute,
  advisorEnabled,
  onToggleAdvisor,
  voiceEnabled = true,
  onToggleVoice,
  uiMode,
  onChangeUiMode,
  uiZoom = 100,
  onChangeUiZoom,
  peacefulStartEnabled = true,
  onTogglePeacefulStart,
  natoArticle5Enabled = true,
  onToggleNatoArticle5,
  aiAggressiveness = 'normal',
  onChangeAiAggressiveness,
  quietCornerAlerts = true,
  onToggleQuietCornerAlerts,
  t,
}: {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  perfMode: PerformanceMode;
  onChangePerfMode: (m: PerformanceMode) => void;
  fpsCap?: FpsCap;
  onChangeFpsCap?: (cap: FpsCap) => void;
  effectiveTier: EffectiveTier;
  muted: boolean;
  onToggleMute: () => void;
  advisorEnabled: boolean;
  onToggleAdvisor: () => void;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
  uiMode: UiMode;
  onChangeUiMode: (mode: UiMode) => void;
  uiZoom?: number;
  onChangeUiZoom?: (zoom: number) => void;
  peacefulStartEnabled?: boolean;
  onTogglePeacefulStart?: () => void;
  natoArticle5Enabled?: boolean;
  onToggleNatoArticle5?: () => void;
  aiAggressiveness?: AiAggressiveness;
  onChangeAiAggressiveness?: (aggr: AiAggressiveness) => void;
  quietCornerAlerts?: boolean;
  onToggleQuietCornerAlerts?: () => void;
  t: Translations;
}) {
  if (!isOpen) return null;

  return (
    <div
      data-testid="settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${glassClass(effectiveTier)}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/60">
          <h2 id="settings-title" className="font-display text-base font-bold text-white">
            {t.settings} — VERSION 8.2
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto gs-scroll">
          {/* Peaceful Start & War Acceptance Toggle (ON by default) */}
          {onTogglePeacefulStart && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
                  <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                  <span>{t.peacefulStartLabel}</span>
                </div>
                <button
                  type="button"
                  data-testid="settings-peaceful-start-toggle"
                  onClick={onTogglePeacefulStart}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 ${
                    peacefulStartEnabled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {peacefulStartEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{t.peacefulStartDesc}</p>
            </div>
          )}

          {/* Always-Unlocked NATO Mode (Article 5) Toggle */}
          {onToggleNatoArticle5 && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-950/20 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-200">
                  <Shield size={16} className="text-sky-400 shrink-0" />
                  <span>{t.natoModeLabel}</span>
                </div>
                <button
                  type="button"
                  data-testid="settings-nato-toggle"
                  onClick={onToggleNatoArticle5}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 ${
                    natoArticle5Enabled
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {natoArticle5Enabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{t.natoModeDesc}</p>
            </div>
          )}

          {/* Quiet Corner Alerts Toggle (ON by default) */}
          {onToggleQuietCornerAlerts && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                  <BellOff size={16} className="text-amber-400 shrink-0" />
                  <span>{t.quietCornerAlertsLabel}</span>
                </div>
                <button
                  type="button"
                  data-testid="settings-quiet-alerts-toggle"
                  onClick={onToggleQuietCornerAlerts}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 ${
                    quietCornerAlerts
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {quietCornerAlerts ? 'ON' : 'OFF'}
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">{t.quietCornerAlertsDesc}</p>
            </div>
          )}

          {/* UI Zoom Scale (85%-150%) + Eat a Carrot (+25% Vision -> 125%) */}
          {onChangeUiZoom && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-950/15 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-200">
                <span className="flex items-center gap-2">
                  <ZoomIn size={14} className="text-amber-400" />
                  {t.uiZoomLabel}
                </span>
                <span data-testid="ui-zoom-value" className="font-mono-num font-extrabold text-white">
                  {uiZoom}%
                </span>
              </div>
              <input
                type="range"
                data-testid="ui-zoom-slider"
                min={85}
                max={150}
                step={5}
                value={uiZoom}
                onChange={(e) => onChangeUiZoom(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="eat-carrot-btn"
                  onClick={() => onChangeUiZoom(125)}
                  className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors ${
                    uiZoom === 125
                      ? 'border-orange-400 bg-orange-500 text-slate-950'
                      : 'border-orange-500/50 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25'
                  }`}
                >
                  {t.eatCarrotBtn}
                </button>
                <button
                  type="button"
                  data-testid="reset-zoom-btn"
                  onClick={() => onChangeUiZoom(100)}
                  className="py-1.5 px-3 rounded-lg border border-slate-700 bg-slate-900 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                >
                  100%
                </button>
              </div>
            </div>
          )}

          {/* AI Aggressiveness Control */}
          {onChangeAiAggressiveness && (
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2">
                <Flame size={14} className="text-rose-400" />
                {t.aiAggressivenessLabel}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {AI_AGGRS.map((aggr) => {
                  const active = aiAggressiveness === aggr;
                  const spec = AI_AGGRESSIVENESS_CONFIG[aggr];
                  return (
                    <button
                      key={aggr}
                      type="button"
                      data-testid={`settings-ai-aggr-${aggr}`}
                      onClick={() => onChangeAiAggressiveness(aggr)}
                      style={active ? { borderColor: spec.color } : undefined}
                      className={`py-2 px-2 rounded-lg border text-[11px] font-bold text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {AI_AGGRESSIVENESS_TEXT[lang][aggr].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Frame Rate Limit Selector */}
          {onChangeFpsCap && (
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2">
                <Gauge size={14} className="text-cyan-400" />
                {t.fpsLimitLabel}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {FPS_OPTIONS.map((cap) => {
                  const active = fpsCap === cap;
                  return (
                    <button
                      key={String(cap)}
                      type="button"
                      data-testid={`fps-cap-${String(cap)}`}
                      onClick={() => onChangeFpsCap(cap)}
                      className={`py-2 px-2 rounded-lg border text-[11px] font-mono-num font-bold text-center transition-colors cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {cap === 'unlimited' ? `∞ ${t.fpsUnlimited}` : `${cap} FPS`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5-Tier Visual Interface Mode Switcher */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2">
              <Layout size={14} className="text-amber-400" />
              {t.uiModeLabel}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {UI_MODES.map((mId) => (
                <button
                  key={mId}
                  type="button"
                  data-testid={`settings-uimode-${mId}`}
                  onClick={() => onChangeUiMode(mId)}
                  className={`py-2 px-2 rounded-lg border text-[11px] font-bold text-center transition-colors cursor-pointer ${
                    uiMode === mId
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {UI_MODE_TEXT[lang][mId]}
                </button>
              ))}
            </div>
          </div>

          {/* Language Switcher */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2">
              <Globe size={14} className="text-sky-400" />
              {t.languageLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                    lang === code
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
          </div>

          {/* Performance Tier Switcher */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2">
              <Monitor size={14} className="text-emerald-400" />
              {t.performanceMode}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  { id: 'auto', label: t.perfAuto },
                  { id: 'ultra', label: t.perfUltra },
                  { id: 'medium', label: t.perfMedium },
                  { id: 'light', label: t.perfLight },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangePerfMode(m.id)}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                    perfMode === m.id
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tactical AI Advisor Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Bot size={15} className="text-sky-400" />
              {t.advisorLabel}
            </div>
            <button
              type="button"
              onClick={onToggleAdvisor}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                advisorEnabled ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {advisorEnabled ? t.advisorOn : t.advisorOff}
            </button>
          </div>

          {/* Speaking Voice AI Toggle */}
          {onToggleVoice && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Mic size={15} className="text-cyan-400" />
                {t.voiceAiLabel}
              </div>
              <button
                type="button"
                data-testid="settings-voice-toggle"
                onClick={onToggleVoice}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  voiceEnabled ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {voiceEnabled ? t.voiceOn : t.voiceOff}
              </button>
            </div>
          )}

          {/* Sound Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              {muted ? (
                <VolumeX size={15} className="text-rose-400" />
              ) : (
                <Volume2 size={15} className="text-amber-400" />
              )}
              {t.soundLabel}
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                muted ? 'bg-slate-800 text-slate-300' : 'bg-amber-500 text-slate-950'
              }`}
            >
              {muted ? t.soundOff : t.soundOn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
