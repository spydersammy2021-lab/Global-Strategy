import React, { useMemo, useState } from 'react';
import {
  Bot,
  Crown,
  Flame,
  Flag,
  FolderOpen,
  Globe2,
  HelpCircle,
  PackagePlus,
  Play,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react';
import {
  AI_AGGRESSIVENESS_CONFIG,
  CONTINENT_MODEL_OPTIONS,
  DIFFICULTIES,
  SCENARIOS,
  V4_DIFFICULTY_ORDER,
  resolveCountryBlocForContinents,
  resolveCountryBlocForPlanetaryWorlds,
  resolveCountryBlocForWorldUnions,
} from '../data/scenarios';
import { buildWorldMapData } from '../game/mapGen';
import { type FpsCap, glassClass } from '../game/performance';
import type {
  AiAggressiveness,
  BlocksAccount,
  CommunityMod,
  ContinentModelId,
  CustomNationConfig,
  CustomScenarioConfig,
  DifficultyId,
  EffectiveTier,
  GameMode,
  Language,
  ProvinceScaleMode,
  ScenarioId,
  UiMode,
} from '../game/types';
import {
  AI_AGGRESSIVENESS_TEXT,
  DIFFICULTY_TEXT,
  LANGUAGE_LABELS,
  SCENARIO_TEXT,
  UI_MODE_TEXT,
  loc,
  type Translations,
} from '../i18n/translations';
import { AnimatedMenuMapBg } from './AnimatedMenuMapBg';
import { AvatarIcon, GlobalStrategyTitleLockup } from './BlocksLogo';
import { FlagBadge } from './FlagBadge';

type MenuScenarioTab = 'historical' | 'special' | 'custom' | 'workshop';

const HISTORICAL_SCENARIOS: ScenarioId[] = [
  '2026',
  '1989',
  '1939',
  '1918',
  '1914',
  '1619',
  '1410',
  '966',
];

const SPECIAL_SCENARIOS: ScenarioId[] = [
  'world_unions',
  'battle_of_continents',
  'ussr_vs_polish_union',
  'planetary_worlds',
  '900099',
  'no_oceans',
  'global_hegemony',
  'sandbox',
  '2077',
];

const UI_MODE_ORDER: UiMode[] = ['very_easy', 'easy', 'hard', 'extended', 'ultra_realistic'];
const AI_AGGR_ORDER: AiAggressiveness[] = ['friendly', 'normal', 'aggressive', 'hyper'];

const FEATURED_ORDER = [
  '616', '276', '804', '840', '156', '643', '250', '826', '380',
  '304', '352', '203', '703', '440', '428', '233', '112', '356', '392', '076',
  '499', '196', '100', '010_arctowski',
];

export function MainMenu({
  account,
  gameMode,
  onSelectGameMode,
  selectedScenario,
  onSelectScenario,
  selectedDifficulty,
  onSelectDifficulty,
  aiAggressiveness,
  onSelectAiAggressiveness,
  selectedCountryId,
  onSelectCountryId,
  uiMode,
  onSelectUiMode,
  peacefulStartEnabled,
  onTogglePeacefulStart,
  natoArticle5Enabled = true,
  onToggleNatoArticle5,
  provinceScaleMode = 'standard',
  onSelectProvinceScaleMode,
  continentModelId = '7_continents',
  onSelectContinentModelId,
  openingWarTargetId = null,
  onSelectOpeningWarTargetId,
  customNation,
  onOpenCustomNation,
  onStartCampaign,
  onOpenAccount,
  onOpenLoad,
  onOpenModsWorkshop,
  pendingModsCount = 0,
  workshopMods = [],
  onToggleWorkshopMod,
  onModerateWorkshopMod,
  savedCustomScenarios = [],
  onLaunchSavedCustomScenario,
  onDeleteSavedCustomScenario,
  onStartWorldConquest,
  onOpenScenarioEditor,
  onOpenLeaderboard,
  onOpenSettings,
  onOpenTutorial,
  onChangeLang,
  t,
  lang,
  effectiveTier,
  fpsCap = 'unlimited',
  bgPaused = false,
}: {
  account: BlocksAccount;
  gameMode: GameMode;
  onSelectGameMode: (mode: GameMode) => void;
  selectedScenario: ScenarioId;
  onSelectScenario: (id: ScenarioId) => void;
  selectedDifficulty: DifficultyId;
  onSelectDifficulty: (id: DifficultyId) => void;
  aiAggressiveness: AiAggressiveness;
  onSelectAiAggressiveness: (aggr: AiAggressiveness) => void;
  selectedCountryId: string;
  onSelectCountryId: (id: string) => void;
  uiMode: UiMode;
  onSelectUiMode: (mode: UiMode) => void;
  peacefulStartEnabled: boolean;
  onTogglePeacefulStart: () => void;
  natoArticle5Enabled?: boolean;
  onToggleNatoArticle5?: () => void;
  provinceScaleMode?: ProvinceScaleMode;
  onSelectProvinceScaleMode?: (scale: ProvinceScaleMode) => void;
  continentModelId?: ContinentModelId;
  onSelectContinentModelId?: (model: ContinentModelId) => void;
  openingWarTargetId?: string | null;
  onSelectOpeningWarTargetId?: (id: string | null) => void;
  customNation: CustomNationConfig | null;
  onOpenCustomNation: () => void;
  onStartCampaign: () => void;
  onOpenAccount: () => void;
  onOpenLoad: () => void;
  onOpenModsWorkshop?: () => void;
  pendingModsCount?: number;
  workshopMods?: CommunityMod[];
  onToggleWorkshopMod?: (modId: string) => void;
  onModerateWorkshopMod?: (modId: string, action: 'approve' | 'reject') => void;
  savedCustomScenarios?: CustomScenarioConfig[];
  onLaunchSavedCustomScenario?: (cfg: CustomScenarioConfig) => void;
  onDeleteSavedCustomScenario?: (id: string) => void;
  onStartWorldConquest?: () => void;
  onOpenScenarioEditor: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onChangeLang?: (lang: Language) => void;
  t: Translations;
  lang: Language;
  effectiveTier: EffectiveTier;
  fpsCap?: FpsCap;
  bgPaused?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [menuTab, setMenuTab] = useState<MenuScenarioTab>(() =>
    SPECIAL_SCENARIOS.includes(selectedScenario) ? 'special' : 'historical',
  );
  const mapData = useMemo(() => buildWorldMapData(), []);
  const scenario = SCENARIOS[selectedScenario];

  const isBlocScenario =
    selectedScenario === 'world_unions' ||
    selectedScenario === 'battle_of_continents' ||
    selectedScenario === 'planetary_worlds';

  const playableCountries = useMemo(() => {
    if (isBlocScenario) {
      const grouped = new Map<string, (typeof mapData.countryMetas)[string]>();
      for (const meta of Object.values(mapData.countryMetas)) {
        const bloc =
          selectedScenario === 'world_unions'
            ? resolveCountryBlocForWorldUnions(meta.id)
            : selectedScenario === 'battle_of_continents'
            ? resolveCountryBlocForContinents(meta.id, continentModelId)
            : resolveCountryBlocForPlanetaryWorlds(meta.id);
        if (!bloc) continue;
        const existing = grouped.get(bloc.targetCountryId);
        const estArmy = Math.round(
          scenario.strengthOverrides?.[meta.id] ?? (meta.startingArmy2026 ?? 15000) * scenario.armyScale,
        );
        if (!existing) {
          grouped.set(bloc.targetCountryId, {
            ...meta,
            id: bloc.targetCountryId,
            name: bloc.name,
            flag: bloc.flag,
            color: bloc.color,
            areaKm2: meta.areaKm2,
            startingArmy2026: estArmy,
          });
        } else {
          existing.areaKm2 += meta.areaKm2;
          existing.startingArmy2026 = (existing.startingArmy2026 ?? 0) + estArmy;
        }
      }
      return Array.from(grouped.values()).sort((a, b) =>
        loc(a.name, lang).localeCompare(loc(b.name, lang)),
      );
    }

    const list = Object.values(mapData.countryMetas).filter((meta) => {
      const absorbed = Boolean(
        scenario.territoryTransfers?.[meta.id] && scenario.territoryTransfers[meta.id] !== meta.id,
      );
      return !absorbed;
    });

    list.sort((a, b) => {
      const ia = FEATURED_ORDER.indexOf(a.id);
      const ib = FEATURED_ORDER.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return loc(a.name, lang).localeCompare(loc(b.name, lang));
    });

    return list;
  }, [mapData, scenario, lang, isBlocScenario, selectedScenario, continentModelId]);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return playableCountries;
    return playableCountries.filter((c) => {
      const display = (isBlocScenario
        ? loc(c.name, lang)
        : scenario.countryNameOverrides?.[c.id] ?? loc(c.name, lang)
      ).toLowerCase();
      return (
        display.includes(q) ||
        c.name.pl.toLowerCase().includes(q) ||
        c.name.en.toLowerCase().includes(q) ||
        c.alpha2.toLowerCase().includes(q) ||
        c.id === q
      );
    });
  }, [playableCountries, search, scenario, lang, isBlocScenario]);

  const activeCountryId = playableCountries.some((c) => c.id === selectedCountryId)
    ? selectedCountryId
    : playableCountries[0]?.id ?? '616';

  const activeMeta =
    playableCountries.find((c) => c.id === activeCountryId) ?? mapData.countryMetas[activeCountryId];
  const cardGlass = glassClass(effectiveTier);
  const isSpectator = gameMode === 'bot_spectator';
  const activeDiffText = DIFFICULTY_TEXT[lang][selectedDifficulty] ?? DIFFICULTY_TEXT.en.normal;

  const activeScenarioList = menuTab === 'special' ? SPECIAL_SCENARIOS : HISTORICAL_SCENARIOS;

  return (
    <div className="relative w-full h-full flex flex-col justify-between bg-[#0b0e14] text-slate-100 overflow-hidden">
      <AnimatedMenuMapBg effectiveTier={effectiveTier} fpsCap={fpsCap} paused={bgPaused} />

      {/* Top Sovereign Telemetry Strip */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-8 pt-3">
        <div className="flex items-center gap-2">
          <div
            className={`px-3 py-1 rounded-md border border-amber-400/55 text-[11px] font-mono-num font-bold tracking-wider text-amber-300 ${cardGlass}`}
          >
            {t.publicBeta}
          </div>
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-sky-400/35 text-[10.5px] font-mono-num font-bold text-sky-300 ${cardGlass}`}
          >
            <span>{fpsCap === 'unlimited' ? '∞ Hz NATIVE' : `${fpsCap} FPS`}</span>
            <span className="text-slate-600">|</span>
            <span>{playableCountries.length} NATIONS & POLAR SECTORS</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onChangeLang && (
            <select
              data-testid="menu-lang-select"
              aria-label={t.languageLabel}
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as Language)}
              className={`px-2.5 py-1.5 rounded-lg border border-slate-700/80 text-xs font-bold text-slate-100 cursor-pointer focus:outline-none focus:border-amber-400 ${cardGlass}`}
            >
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                <option key={code} value={code} className="bg-slate-950 text-slate-100">
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onOpenAccount}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-amber-400/40 text-xs font-bold text-amber-200 hover:border-amber-300 transition-colors cursor-pointer ${cardGlass}`}
          >
            {account.isGuest ? (
              <UserCheck size={14} className="text-amber-300" />
            ) : (
              <AvatarIcon avatarId={account.avatarId} size={14} />
            )}
            <span>{account.isGuest ? t.accountBtn : `${account.nickname} · ${account.id}`}</span>
          </button>
        </div>
      </header>

      {/* Main Layout: VERSION 8.0 Command Bridge */}
      <main className="relative z-10 flex-1 flex items-start lg:items-center justify-center px-4 sm:px-8 py-2.5 overflow-y-auto gs-scroll">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch my-auto">
          {/* LEFT SOVEREIGN DECK */}
          <div className={`lg:col-span-4 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3.5 ${cardGlass}`}>
            <div className="space-y-3">
              <GlobalStrategyTitleLockup />

              <div className="h-px bg-gradient-to-r from-amber-400/65 via-sky-400/35 to-transparent" />

              <nav aria-label="Main Menu Navigation" className="flex flex-col gap-1.5">
                <button
                  type="button"
                  data-testid="mode-player-btn"
                  onClick={() => onSelectGameMode('player')}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    !isSpectator
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200 shadow-[0_0_18px_-4px_rgba(234,179,8,0.4)]'
                      : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-amber-500/40 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Swords size={15} className={!isSpectator ? 'text-amber-300' : 'text-slate-400'} />
                    {t.playerModeLabel}
                  </span>
                  {!isSpectator && <span className="text-[10px] font-mono-num uppercase text-amber-300">ACTIVE</span>}
                </button>

                <button
                  type="button"
                  data-testid="mode-bot-btn"
                  onClick={() => onSelectGameMode('bot_spectator')}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    isSpectator
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200 shadow-[0_0_18px_-4px_rgba(56,189,248,0.4)]'
                      : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-sky-500/40 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Bot size={15} className={isSpectator ? 'text-sky-300' : 'text-slate-400'} />
                    {t.botModeLabel}
                  </span>
                  {isSpectator && <span className="text-[10px] font-mono-num uppercase text-sky-300">ACTIVE</span>}
                </button>

                {/* Prominent LOAD GAME button */}
                <button
                  type="button"
                  data-testid="menu-load-game-btn"
                  onClick={onOpenLoad}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg border border-sky-400/55 bg-sky-500/15 hover:bg-sky-500/25 text-xs sm:text-sm font-extrabold text-sky-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="flex items-center gap-2">
                    <FolderOpen size={15} className="text-sky-300" />
                    <span className="uppercase tracking-wide">{t.loadGame}</span>
                  </span>
                  <span className="text-[10px] font-mono-num text-sky-300">SLOTS</span>
                </button>

                {/* Custom Nation Creator button */}
                <button
                  type="button"
                  data-testid="custom-nation-btn"
                  onClick={onOpenCustomNation}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    customNation
                      ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100'
                      : 'border-slate-800 bg-slate-950/75 hover:border-amber-400/50 text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {customNation ? (
                      <FlagBadge flag={customNation.flag} width={18} height={12} />
                    ) : (
                      <Flag size={15} className="text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">{customNation ? customNation.name : t.customNationBtn}</span>
                  </span>
                  <span className="text-[10px] font-mono-num text-amber-300 shrink-0">
                    {customNation ? 'READY' : 'CREATE'}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="scenario-editor-btn"
                    onClick={onOpenScenarioEditor}
                    className="flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-slate-800 bg-slate-950/75 hover:border-purple-400/50 hover:bg-slate-900/90 text-[11px] font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <SlidersHorizontal size={13} className="text-purple-400 shrink-0" />
                    <span className="truncate">{t.scenarioEditorBtn}</span>
                  </button>

                  {onOpenModsWorkshop ? (
                    <button
                      type="button"
                      data-testid="mods-workshop-btn"
                      onClick={onOpenModsWorkshop}
                      className="flex items-center justify-between gap-1 px-2 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/12 hover:border-cyan-400 text-[11px] font-bold text-cyan-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span className="flex items-center gap-1 min-w-0">
                        <PackagePlus size={13} className="text-cyan-300 shrink-0" />
                        <span className="truncate">{t.modsWorkshopBtn}</span>
                      </span>
                      {pendingModsCount > 0 && (
                        <span className="px-1 py-0.5 rounded bg-amber-500/25 text-[9.5px] font-mono-num text-amber-200 shrink-0">
                          {pendingModsCount}
                        </span>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenLeaderboard}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-800 bg-slate-950/75 hover:border-amber-400/50 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      <Trophy size={14} className="text-amber-400 shrink-0" />
                      <span className="truncate">{t.hallOfFameTab}</span>
                    </button>
                  )}
                </div>

                {onOpenModsWorkshop && (
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="w-full flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-800 bg-slate-950/75 hover:border-amber-400/50 hover:bg-slate-900/90 text-xs sm:text-sm font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trophy size={15} className="text-amber-400" />
                    <span>{t.hallOfFameTab}</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    data-testid="menu-settings-btn"
                    onClick={onOpenSettings}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/75 hover:border-amber-400/50 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    <Settings size={14} className="text-sky-300" />
                    <span>{t.settings}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenTutorial}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-800 bg-slate-950/75 hover:border-emerald-400/50 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    <HelpCircle size={14} className="text-emerald-400" />
                    <span>{t.tutorial}</span>
                  </button>
                </div>

                {/* Quick Peaceful Start Indicator & Toggle */}
                {!isSpectator && (
                  <button
                    type="button"
                    data-testid="menu-peaceful-start-toggle"
                    onClick={onTogglePeacefulStart}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      peacefulStartEnabled
                        ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-200'
                        : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <ShieldCheck size={13} className={peacefulStartEnabled ? 'text-emerald-400' : 'text-rose-400'} />
                      <span className="truncate">{t.peacefulStartLabel}</span>
                    </span>
                    <span className="font-mono-num shrink-0">{peacefulStartEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                )}

                {/* Always-Unlocked NATO Mode (Article 5) Toggle */}
                {onToggleNatoArticle5 && (
                  <button
                    type="button"
                    data-testid="menu-nato-toggle"
                    onClick={onToggleNatoArticle5}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      natoArticle5Enabled
                        ? 'border-sky-400/55 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Shield size={13} className={natoArticle5Enabled ? 'text-sky-400' : 'text-slate-500'} />
                      <span className="truncate">{t.natoModeLabel}</span>
                    </span>
                    <span className="font-mono-num shrink-0">{natoArticle5Enabled ? 'ON' : 'OFF'}</span>
                  </button>
                )}
              </nav>
            </div>

            {/* Primary Launch CTA + World Conquest Quick-Start */}
            <div className="space-y-1.5 pt-2.5 border-t border-[#c8a24a]/25">
              <button
                type="button"
                data-start="true"
                onClick={onStartCampaign}
                className={`w-full flex items-center justify-center gap-2.5 py-2.5 px-5 rounded-lg border font-display text-base font-extrabold tracking-wide shadow-lg cursor-pointer transition-transform active:scale-[0.99] whitespace-nowrap ${
                  isSpectator
                    ? 'border-sky-300 bg-sky-500 hover:bg-sky-400 text-slate-950'
                    : 'border-[#e5c46b] bg-gradient-to-r from-[#b58d33] via-[#d9b355] to-[#b58d33] hover:brightness-110 text-slate-950'
                }`}
              >
                {isSpectator ? <Bot size={18} /> : <Play size={18} fill="currentColor" />}
                <span>{isSpectator ? t.botModeLabel : t.startGame}</span>
              </button>
              {!isSpectator && (
                <button
                  type="button"
                  data-testid="menu-world-conquest-btn"
                  onClick={() => {
                    onSelectDifficulty('world_conquest');
                    if (onStartWorldConquest) {
                      onStartWorldConquest();
                    } else {
                      onStartCampaign();
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-[#c8a24a]/60 bg-[#3a0d12] hover:bg-[#52121a] text-xs font-extrabold uppercase tracking-wider text-[#f3d47d] cursor-pointer whitespace-nowrap"
                >
                  <Crown size={14} className="text-[#e5c46b]" />
                  <span>{t.worldConquestBtn}</span>
                </button>
              )}
              <div className="text-center text-[10px] font-mono-num text-slate-400 whitespace-nowrap">
                Enter {t.startGame} · Space Pause · Scroll Zoom
              </div>
            </div>
          </div>

          {/* RIGHT STAGING MATRIX: 4 Clean AoH3 Category Tabs + Difficulty + World Atlas */}
          <div className={`lg:col-span-8 rounded-xl border p-4 sm:p-5 flex flex-col gap-3 lg:max-h-[760px] ${cardGlass}`}>
            {/* 4 Clean Category Tabs: Historical | Special | Custom Scenarios | Workshop & Mods */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label={t.selectScenario}
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#c8a24a]/35 bg-[#0b0e14] p-1"
                >
                  {(
                    [
                      { id: 'historical', label: t.tabHistorical, count: HISTORICAL_SCENARIOS.length },
                      { id: 'special', label: t.tabSpecial, count: SPECIAL_SCENARIOS.length },
                      { id: 'custom', label: t.tabCustomScenarios, count: savedCustomScenarios.length },
                      { id: 'workshop', label: t.tabWorkshopMods, count: workshopMods.length },
                    ] as const
                  ).map((tab) => {
                    const active = menuTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-testid={`menu-tab-${tab.id}`}
                        onClick={() => setMenuTab(tab.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-extrabold tracking-wide cursor-pointer transition-colors flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#c8a24a] text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-[#1a1f2b]'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`text-[9.5px] font-mono-num px-1 rounded ${
                            active ? 'bg-slate-950/20 text-slate-950' : 'bg-[#141923] text-slate-400'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <span className="text-[10.5px] font-mono-num text-[#c8a24a] font-bold truncate max-w-[230px]">
                  {SCENARIO_TEXT[lang][selectedScenario]?.title}
                </span>
              </div>

              {(menuTab === 'historical' || menuTab === 'special') && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-[138px] overflow-y-auto gs-scroll pr-1">
                  {activeScenarioList.map((sId) => {
                    const sText = SCENARIO_TEXT[lang][sId];
                    const active = selectedScenario === sId;
                    const isHyper = sId === '900099';
                    const isSpace = sId === 'planetary_worlds';
                    return (
                      <button
                        key={sId}
                        type="button"
                        data-testid={`scenario-${sId}`}
                        onClick={() => onSelectScenario(sId)}
                        className={`text-left px-2.5 py-2 rounded border transition-colors cursor-pointer ${
                          active
                            ? isHyper
                              ? 'border-fuchsia-400 bg-[#2a1236]'
                              : isSpace
                              ? 'border-cyan-400 bg-[#10263a]'
                              : 'border-[#c8a24a] bg-[#2a2112]'
                            : 'border-slate-800 bg-[#141923] hover:border-[#c8a24a]/50'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-white leading-snug truncate">
                          {sText.title}
                        </div>
                        <div className="text-[9.5px] text-slate-400 line-clamp-1">{sText.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {menuTab === 'custom' && (
                <div
                  data-testid="menu-custom-scenarios-panel"
                  className="rounded-lg border border-slate-800 bg-[#10141d] p-2.5 space-y-2 max-h-[146px] overflow-y-auto gs-scroll"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenScenarioEditor}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#c8a24a]/60 bg-[#261f10] hover:bg-[#352b16] text-[11px] font-bold text-[#f3d47d] cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>{t.scenarioEditorBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenCustomNation}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-emerald-500/50 bg-[#0f241c] hover:bg-[#143327] text-[11px] font-bold text-emerald-200 cursor-pointer"
                    >
                      <Flag size={13} />
                      <span>{t.customNationBtn}</span>
                    </button>
                  </div>
                  {savedCustomScenarios.length === 0 ? (
                    <div className="text-[11px] text-slate-400 py-1">
                      Create and launch a scenario in the Sandbox Editor to save presets here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {savedCustomScenarios.map((cfg) => (
                        <div
                          key={cfg.id}
                          className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#141923] px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-white truncate">{cfg.name}</div>
                            <div className="text-[9.5px] font-mono-num text-slate-400">
                              Year {cfg.customStartYear} · Base {cfg.baseScenarioId}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {onLaunchSavedCustomScenario && (
                              <button
                                type="button"
                                onClick={() => onLaunchSavedCustomScenario(cfg)}
                                className="px-2 py-1 rounded bg-[#c8a24a] text-slate-950 text-[10px] font-extrabold cursor-pointer"
                              >
                                Play
                              </button>
                            )}
                            {onDeleteSavedCustomScenario && (
                              <button
                                type="button"
                                onClick={() => onDeleteSavedCustomScenario(cfg.id)}
                                aria-label={`Delete ${cfg.name}`}
                                className="p-1 rounded border border-slate-700 text-slate-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 size={11} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {menuTab === 'workshop' && (
                <div
                  data-testid="menu-workshop-mods-panel"
                  className="rounded-lg border border-slate-800 bg-[#10141d] p-2.5 space-y-2 max-h-[146px] overflow-y-auto gs-scroll"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#c8a24a]">
                      {t.tabWorkshopMods} ({workshopMods.filter((m) => m.status === 'approved' && m.enabled).length} active)
                    </span>
                    {onOpenModsWorkshop && (
                      <button
                        type="button"
                        onClick={onOpenModsWorkshop}
                        className="px-2.5 py-1 rounded border border-cyan-500/50 bg-[#102430] hover:border-cyan-400 text-[10.5px] font-bold text-cyan-200 cursor-pointer"
                      >
                        {t.modsWorkshopBtn} →
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {workshopMods.map((mod) => (
                      <div
                        key={mod.id}
                        className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#141923] px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-white truncate">{mod.name}</div>
                          <div className="text-[9.5px] text-slate-400 truncate">
                            {mod.author} · {mod.status === 'pending_approval' ? 'Pending Review' : mod.status.toUpperCase()}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {mod.status === 'approved' && onToggleWorkshopMod && (
                            <button
                              type="button"
                              onClick={() => onToggleWorkshopMod(mod.id)}
                              className={`px-2 py-1 rounded text-[10px] font-extrabold cursor-pointer ${
                                mod.enabled
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'border border-slate-700 bg-[#0b0e14] text-slate-300'
                              }`}
                            >
                              {mod.enabled ? 'ON' : 'OFF'}
                            </button>
                          )}
                          {mod.status === 'pending_approval' && onModerateWorkshopMod && (
                            <button
                              type="button"
                              onClick={() => onModerateWorkshopMod(mod.id, 'approve')}
                              className="px-2 py-1 rounded bg-[#c8a24a] text-slate-950 text-[10px] font-extrabold cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* AI Aggressiveness Control — ACTIVE IN BOTH PLAYER & BOT SPECTATOR MODES */}
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/55 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                <Flame size={12} className="text-rose-400" />
                {t.aiAggressivenessLabel}:
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {AI_AGGR_ORDER.map((aggr) => {
                  const active = aiAggressiveness === aggr;
                  const spec = AI_AGGRESSIVENESS_CONFIG[aggr];
                  const label = AI_AGGRESSIVENESS_TEXT[lang][aggr];
                  return (
                    <button
                      key={aggr}
                      type="button"
                      data-testid={`ai-aggr-${aggr}`}
                      onClick={() => onSelectAiAggressiveness(aggr)}
                      style={active ? { borderColor: spec.color } : undefined}
                      className={`px-2.5 py-1 rounded-md border text-[10.5px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-slate-800 text-white shadow-sm'
                          : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-white'
                      }`}
                    >
                      {label.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* VERSION 8.0 World Setup Strip: Province Scale, Continent Model (conditional), Opening War Target */}
            {(onSelectProvinceScaleMode || (selectedScenario === 'battle_of_continents' && onSelectContinentModelId) || (!isSpectator && onSelectOpeningWarTargetId)) && (
              <div className="rounded-xl border border-slate-800/90 bg-slate-950/55 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                {onSelectProvinceScaleMode && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold uppercase tracking-wider text-cyan-300">{t.provinceScaleLabel}:</span>
                    {(['small', 'standard', 'large'] as ProvinceScaleMode[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        data-testid={`province-scale-${sc}`}
                        onClick={() => onSelectProvinceScaleMode(sc)}
                        className={`px-2 py-0.5 rounded border font-bold capitalize cursor-pointer ${
                          provinceScaleMode === sc
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                            : 'border-slate-800 bg-slate-950/75 text-slate-400 hover:text-white'
                        }`}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                )}

                {selectedScenario === 'battle_of_continents' && onSelectContinentModelId && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold uppercase tracking-wider text-amber-300">{t.continentModelLabel}:</span>
                    <select
                      data-testid="continent-model-select"
                      aria-label={t.continentModelLabel}
                      value={continentModelId}
                      onChange={(e) => onSelectContinentModelId(e.target.value as ContinentModelId)}
                      className="px-2 py-0.5 rounded border border-amber-500/40 bg-slate-900 text-amber-100 font-bold"
                    >
                      {CONTINENT_MODEL_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label[lang] ?? opt.label.en}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!isSpectator && onSelectOpeningWarTargetId && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold uppercase tracking-wider text-rose-300">{t.openingWarTargetLabel}:</span>
                    <select
                      data-testid="opening-war-target-select"
                      aria-label={t.openingWarTargetLabel}
                      value={openingWarTargetId ?? ''}
                      onChange={(e) => onSelectOpeningWarTargetId(e.target.value || null)}
                      className="px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-slate-100 font-semibold max-w-[175px]"
                    >
                      <option value="">— Peaceful Start —</option>
                      {playableCountries
                        .filter((c) => c.id !== activeCountryId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {isBlocScenario ? loc(c.name, lang) : scenario.countryNameOverrides?.[c.id] ?? loc(c.name, lang)}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* 9-Tier Difficulty Selector + 5 UI Complexity Modes */}
            {!isSpectator ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Sparkles size={12} className="text-amber-400" />
                    {t.selectDifficulty}
                  </span>
                  <span className="text-[10px] font-semibold normal-case text-amber-200 truncate max-w-[360px]">
                    {activeDiffText.desc}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {V4_DIFFICULTY_ORDER.map((dId) => {
                    const active = selectedDifficulty === dId;
                    const dSpec = DIFFICULTIES[dId];
                    const dText = DIFFICULTY_TEXT[lang][dId];
                    const isTopImpossible = dId === 'extreme_ultra_impossible';

                    return (
                      <button
                        key={dId}
                        type="button"
                        data-testid={`difficulty-${dId}`}
                        onClick={() => onSelectDifficulty(dId)}
                        style={active ? { borderColor: dSpec.color } : undefined}
                        className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? isTopImpossible
                              ? 'bg-gradient-to-r from-rose-950 to-red-900/80 text-rose-100 shadow-[0_0_16px_rgba(225,29,72,0.45)]'
                              : 'bg-slate-800/95 text-white shadow-sm'
                            : 'border-slate-800 bg-slate-950/65 text-slate-300 hover:border-slate-600 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isTopImpossible ? (
                            <Crown size={12} className="text-rose-400 shrink-0" />
                          ) : (
                            <span
                              className="inline-block w-2 h-2 rounded-sm shrink-0"
                              style={{ backgroundColor: dSpec.color }}
                            />
                          )}
                          <span className="text-[10.5px] font-extrabold truncate">{dText.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 5-Tier Visual Interface Mode */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    {t.uiModeLabel}:
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {UI_MODE_ORDER.map((mId) => (
                      <button
                        key={mId}
                        type="button"
                        data-testid={`menu-uimode-${mId}`}
                        onClick={() => onSelectUiMode(mId)}
                        className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                          uiMode === mId
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-800 bg-slate-950/65 text-slate-400 hover:text-white'
                        }`}
                      >
                        {UI_MODE_TEXT[lang][mId]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-sky-400/40 bg-sky-500/12 px-3.5 py-2.5 text-xs text-sky-100 leading-relaxed flex items-center gap-2.5">
                <Bot size={17} className="text-sky-300 shrink-0" />
                <span>{t.botModeDesc}</span>
              </div>
            )}

            {/* Complete World Nation Selector */}
            {!customNation ? (
              <div className="flex-1 flex flex-col min-h-[165px]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {t.selectCountry}
                    </span>
                    {activeMeta && (
                      <div className="flex items-center gap-2 pl-3 border-l border-slate-800 min-w-0">
                        <FlagBadge flag={activeMeta.flag} width={24} height={16} />
                        <span className="text-xs font-bold text-amber-200 truncate">
                          {isBlocScenario ? loc(activeMeta.name, lang) : scenario.countryNameOverrides?.[activeMeta.id] ?? loc(activeMeta.name, lang)}
                        </span>
                        <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                          {activeMeta.areaKm2.toLocaleString(lang === 'en' ? 'en-US' : 'pl-PL')} km²
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="relative w-full sm:w-52">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t.searchCountry}
                      aria-label={t.searchCountry}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/90 pl-8 pr-3 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto gs-scroll grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5 pr-1">
                  {filteredCountries.map((country) => {
                    const isSelected = activeCountryId === country.id;
                    const displayName = isBlocScenario
                      ? loc(country.name, lang)
                      : scenario.countryNameOverrides?.[country.id] ?? loc(country.name, lang);
                    const estArmy = Math.round(
                      (isBlocScenario
                        ? country.startingArmy2026 ?? 30000
                        : scenario.strengthOverrides?.[country.id] ??
                          (country.startingArmy2026 ?? 15000) * scenario.armyScale) / 1000,
                    );
                    return (
                      <button
                        key={country.id}
                        type="button"
                        data-testid={`country-card-${country.id}`}
                        onClick={() => onSelectCountryId(country.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/20'
                            : 'border-slate-800/85 bg-slate-950/60 hover:border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FlagBadge flag={country.flag} width={22} height={15} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{displayName}</div>
                            <div className="text-[10px] text-slate-400 font-mono-num">
                              {country.areaKm2.toLocaleString(lang === 'en' ? 'en-US' : 'pl-PL')} km²
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-num font-bold text-amber-300 shrink-0">
                          {estArmy}k
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 rounded-xl border border-emerald-500/45 bg-emerald-950/20 p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <FlagBadge flag={customNation.flag} label={customNation.name} width={54} height={36} />
                    <div>
                      <div className="text-sm font-extrabold text-white">{customNation.name}</div>
                      <div className="text-xs text-emerald-300">
                        Capital: {customNation.capitalName} · {customNation.provinceIds.length} starting provinces
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCustomNation}
                    className="px-3 py-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 text-xs font-bold text-emerald-100 cursor-pointer"
                  >
                    Edit Nation
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Official Copyright Footer */}
      <footer className="relative z-10 px-6 py-2 border-t border-amber-500/25 bg-slate-950/92 text-center text-[11px] text-slate-400">
        {t.developedBy}
      </footer>
    </div>
  );
}
