import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  Award,
  Banknote,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Coins,
  Crosshair,
  Crown,
  Eye,
  Flame,
  Globe,
  Hammer,
  Handshake,
  Landmark,
  Megaphone,
  Newspaper,
  Percent,
  Radiation,
  Satellite,
  Scale,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  SprayCan,
  Star,
  Swords,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getContinentWorldNewsAndMemes, getCountryEncyclopedia } from '../data/encyclopedia';
import {
  ANCIENT_FAITH_DECISIONS,
  CIVILIZATION_LEGACY_PERKS,
  CULTURE_LABELS,
  REFORMABLE_EMPIRES,
  RELIGION_LABELS,
  RESOURCE_LABELS,
  getCountryGraffitiSlogan,
  getLeaderForCountry,
} from '../data/leadersAndDemographics';
import {
  CABINET_MINISTERS,
  MEGAPROJECTS,
  STRATEGIC_STRAITS,
  WORLD_COUNCIL_RESOLUTIONS,
} from '../data/spaceSectors';
import { TECH_NODE_MAP } from '../data/techTree';
import {
  type CountrySummary,
  computeCountrySummaries,
  computeDetailedBudget,
  computeMultiLineBreakdown,
  getTopCountries,
  getTotalUnits,
} from '../game/combat';
import {
  type BlackOpType,
  type DiplomacyAction,
  getUnionInviteChancePct,
  getWarAllTargetLabel,
} from '../game/engine';
import type {
  BudgetSliders,
  BuildingType,
  CommodityId,
  GameState,
  IdeologyId,
  Language,
  MegaprojectId,
  MilitaryGeneral,
  MinisterRole,
  NationalLaws,
  ReligionId,
  ScenarioId,
  StraitBlockadeId,
  UnitType,
} from '../game/types';
import {
  BUILDING_NAMES,
  COMMODITY_NAMES,
  IDEOLOGY_NAMES,
  UNIT_NAMES,
  WEATHER_NAMES,
  loc,
  type Translations,
} from '../i18n/translations';
import { FlagBadge } from './FlagBadge';
import type { LeftDrawerId } from './LeftToolbar';

const IDEOLOGIES: Array<{ id: IdeologyId; desc: Record<'en' | 'pl', string> }> = [
  { id: 'democracy', desc: { en: '+5% Economy & diplomatic stability.', pl: '+5% Gospodarki i stabilność.' } },
  { id: 'republic', desc: { en: 'Balanced coalition governance.', pl: 'Zrównoważone rządy i dyplomacja.' } },
  { id: 'monarchy', desc: { en: '+3% Economy & royal legitimacy.', pl: '+3% Gospodarki i korona.' } },
  { id: 'technocracy', desc: { en: '+8% Economy & rapid R&D.', pl: '+8% Gospodarki i nauka.' } },
  { id: 'autocracy', desc: { en: 'Centralized military command.', pl: 'Scentralizowane dowództwo.' } },
];

const ROLES: Array<{ id: MinisterRole; label: Record<'en' | 'pl', string> }> = [
  { id: 'defense', label: { en: 'Minister of Defense', pl: 'Minister Obrony' } },
  { id: 'finance', label: { en: 'Minister of Finance', pl: 'Minister Finansów' } },
  { id: 'science', label: { en: 'Minister of Science', pl: 'Minister Nauki' } },
  { id: 'intelligence', label: { en: 'Director of Intel', pl: 'Szef Wywiadu' } },
];

const GENERAL_SPECIALTIES: Array<{ id: MilitaryGeneral['specialty']; label: string }> = [
  { id: 'infantry', label: 'Infantry' },
  { id: 'armor', label: 'Armor' },
  { id: 'artillery', label: 'Artillery' },
  { id: 'logistics', label: 'Logistics' },
  { id: 'siege', label: 'Siege' },
];

const wikiPortraitCache = new Map<string, string | null>();

const LAW_GROUPS: Array<{
  key: keyof NationalLaws;
  label: string;
  options: Array<{ id: string; label: string }>;
}> = [
  {
    key: 'conscription',
    label: 'Conscription',
    options: [
      { id: 'volunteer', label: 'Volunteer' },
      { id: 'limited', label: 'Limited (+25% MP)' },
      { id: 'total_mobilization', label: 'Total Mob (+65% MP, +8% Atk)' },
    ],
  },
  {
    key: 'economy',
    label: 'Economic Policy',
    options: [
      { id: 'free_market', label: 'Free Market (+12% Eco)' },
      { id: 'mixed', label: 'Mixed (Balanced)' },
      { id: 'war_economy', label: 'War Economy (-16% Upkeep, +8% Atk)' },
    ],
  },
  {
    key: 'trade',
    label: 'Trade Doctrine',
    options: [
      { id: 'open_borders', label: 'Open Borders (+22% Trade, +6% RP)' },
      { id: 'mercantile', label: 'Mercantile' },
      { id: 'embargo', label: 'Embargo (+8% Def)' },
    ],
  },
  {
    key: 'press',
    label: 'Media & Press',
    options: [
      { id: 'free_press', label: 'Free Press' },
      { id: 'patriotic', label: 'Patriotic (+5% Atk, -Exh)' },
      { id: 'state_controlled', label: 'State Press (+Stab, -Exh)' },
    ],
  },
  {
    key: 'spaceFunding',
    label: 'Space Budget',
    options: [
      { id: 'minimal', label: 'Minimal (+3% Eco)' },
      { id: 'standard', label: 'Standard' },
      { id: 'hyper_apollo', label: 'Hyper Apollo (+45% Space, +18% RP)' },
    ],
  },
];

function isSafeLeaderPortraitUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return !/flag_of|\/flag|coat_of_arms|emblem_of|\.svg/i.test(url);
}

function BespokeLeaderSvg({
  colorHex,
  initials,
  isSciFi,
}: {
  colorHex: string;
  initials: string;
  isSciFi: boolean;
}) {
  if (isSciFi) {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-14 w-14 rounded-lg border-2 bg-[#0a101b] shrink-0 shadow-inner"
        style={{ borderColor: colorHex }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="visorGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#c8a24a" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="#0b111c" />
        <path d="M10 64 L16 44 L48 44 L54 64 Z" fill="#1e293b" stroke={colorHex} strokeWidth="1.5" />
        <path d="M18 30 C18 16, 46 16, 46 30 L45 43 L19 43 Z" fill="#141923" stroke="#94a3b8" strokeWidth="1.5" />
        <path d="M21 27 L43 27 L41 35 L23 35 Z" fill="url(#visorGrad)" />
        <rect x="26" y="48" width="12" height="3" rx="1" fill="#c8a24a" />
        <text x="56" y="13" textAnchor="end" fontSize="8" fontWeight="bold" fill="#94a3b8">
          {initials}
        </text>
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14 rounded-lg border-2 bg-[#0d1118] shrink-0 shadow-inner"
      style={{ borderColor: colorHex }}
      aria-hidden="true"
    >
      <rect width="64" height="64" fill="#0f1218" />
      <circle cx="32" cy="30" r="24" fill="#171c26" stroke="#c8a24a" strokeOpacity="0.3" strokeWidth="1" />
      <path d="M10 64 L18 45 L46 45 L54 64 Z" fill="#1e2433" stroke="#c8a24a" strokeWidth="1.2" />
      <path d="M26 45 L32 58 L38 45 Z" fill="#e2e8f0" />
      <path d="M30 47 L32 60 L34 47 Z" fill={colorHex} />
      <rect x="16" y="44" width="8" height="3" rx="1" fill="#c8a24a" />
      <rect x="40" y="44" width="8" height="3" rx="1" fill="#c8a24a" />
      <ellipse cx="32" cy="27" rx="10" ry="12" fill="#cbd5e1" />
      <path d="M22 24 C22 14, 42 14, 42 24 C39 19, 25 19, 22 24 Z" fill="#334155" />
      <text x="57" y="12" textAnchor="end" fontSize="8" fontWeight="bold" fill="#c8a24a">
        {initials}
      </text>
    </svg>
  );
}

function LeaderPortraitCard({
  countryId,
  countryName,
  leaderId,
  scenarioId,
  colorHex,
  customName,
  customTitle,
  customPortraitUrl,
  lang,
}: {
  countryId: string;
  countryName: string;
  leaderId?: string;
  scenarioId?: ScenarioId;
  colorHex: string;
  customName?: string;
  customTitle?: string;
  customPortraitUrl?: string;
  lang: Language;
}) {
  const leader = getLeaderForCountry(countryId, countryName, leaderId, scenarioId);
  const effectiveName = customName?.trim() || leader.fullName;
  const effectiveTitle = customTitle?.trim() || loc(leader.title, lang);
  const [portraitUrl, setPortraitUrl] = useState<string | null>(() => {
    if (customPortraitUrl?.trim()) return customPortraitUrl.trim();
    const cached = leader.wikiTitle ? wikiPortraitCache.get(leader.wikiTitle) : null;
    return isSafeLeaderPortraitUrl(cached) ? cached : null;
  });
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    if (customPortraitUrl?.trim()) {
      setPortraitUrl(customPortraitUrl.trim());
      return;
    }
    if (!leader.wikiTitle) {
      setPortraitUrl(null);
      return;
    }
    const cached = wikiPortraitCache.get(leader.wikiTitle);
    if (cached !== undefined) {
      setPortraitUrl(isSafeLeaderPortraitUrl(cached) ? cached : null);
      return;
    }
    setPortraitUrl(null);
    if (typeof fetch === 'undefined') return;
    const ctrl = new AbortController();
    fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${leader.wikiTitle}`, {
      signal: ctrl.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const rawUrl: string | null = data?.thumbnail?.source ?? null;
        const safeUrl = isSafeLeaderPortraitUrl(rawUrl) ? rawUrl : null;
        wikiPortraitCache.set(leader.wikiTitle, safeUrl);
        setPortraitUrl(safeUrl);
      })
      .catch(() => {
        wikiPortraitCache.set(leader.wikiTitle, null);
      });
    return () => ctrl.abort();
  }, [leader.wikiTitle, customPortraitUrl]);

  const initials = effectiveName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      data-testid="leader-profile-card"
      className="flex items-center gap-3 rounded-lg border border-[#c8a24a]/35 bg-[#121620] p-2.5"
    >
      {portraitUrl && !imgFailed ? (
        <img
          src={portraitUrl}
          alt={effectiveName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-14 w-14 rounded-lg object-cover border border-[#c8a24a]/70 bg-[#0b0e14] shrink-0 shadow-md"
        />
      ) : (
        <BespokeLeaderSvg
          colorHex={colorHex}
          initials={initials || 'GL'}
          isSciFi={scenarioId === 'planetary_worlds'}
        />
      )}
      <div className="min-w-0">
        <div className="text-xs font-extrabold text-white truncate">{effectiveName}</div>
        <div className="text-[10.5px] text-[#e5c46b] truncate">{effectiveTitle}</div>
      </div>
    </div>
  );
}

export function LeftSlideDrawer({
  activeDrawer,
  onClose,
  state,
  summaries,
  inspectedCountryId,
  onSelectCountry,
  onDiplomacy,
  onAdjustRelations,
  onExtendedDiplomacy,
  onSetVassalTribute,
  onOpenPeaceConference,
  onDeploySpy,
  onLaunchSpySatellite,
  onBlackOp,
  onStrategicStrike,
  onDesignCustomUnit,
  onToggleStraitBlockade,
  onOpenLeaderboard,
  onSetTaxRate,
  onUpdateBudgetSliders,
  onTakeLoan,
  onRepayLoan,
  onTradeMarket,
  onBuildMegaproject,
  onAppointMinister,
  onChangeIdeology,
  onVoteCouncil,
  onCancelOrder,
  onBuildWarhead,
  onRecruitGeneral,
  onResurrectFaith,
  onReformEmpire,
  onUnlockLegacyPerk,
  onSetNationalLaw,
  onHoldMilitaryParade,
  onDeclareWarOnAll,
  onUpgradeEverything,
  onMassBuild,
  onWithdrawNpt,
  onRequestRomanianConvoy,
  onSecedeFromUnion,
  onInviteToUnion,
  onOpenCustomizeLive,
  onOpenTreasuryModal,
  t,
  lang,
}: {
  activeDrawer: LeftDrawerId;
  onClose: () => void;
  state: GameState;
  summaries: Record<string, CountrySummary>;
  inspectedCountryId: string | null;
  onSelectCountry: (countryId: string) => void;
  onDiplomacy: (targetId: string, action: DiplomacyAction) => void;
  onAdjustRelations?: (targetId: string, direction: 'improve' | 'insult') => void;
  onExtendedDiplomacy?: (targetId: string, action: 'guarantee' | 'sanctions' | 'lend_lease') => void;
  onSetVassalTribute?: (vassalId: string, pct: number) => void;
  onOpenPeaceConference?: (enemyId: string) => void;
  onDeploySpy: (targetId: string) => void;
  onLaunchSpySatellite?: (targetId: string) => void;
  onBlackOp: (
    targetId: string,
    op: BlackOpType,
    options?: { targetProvinceId?: string; customSlogan?: string },
  ) => void;
  onStrategicStrike: (targetProvinceId: string, isNuclear: boolean) => void;
  onDesignCustomUnit?: (unitType: 'tanks' | 'aviation' | 'naval_fleet', name: string) => void;
  onToggleStraitBlockade?: (straitId: StraitBlockadeId) => void;
  onOpenLeaderboard: () => void;
  onSetTaxRate: (rate: number) => void;
  onUpdateBudgetSliders?: (sliders: Partial<BudgetSliders>) => void;
  onTakeLoan: (amount: 60 | 150) => void;
  onRepayLoan: (loanId: string) => void;
  onTradeMarket: (commodity: CommodityId, side: 'buy' | 'sell', qty?: number) => void;
  onBuildMegaproject: (id: MegaprojectId) => void;
  onAppointMinister: (role: MinisterRole, ministerId: string) => void;
  onChangeIdeology: (ideology: IdeologyId) => void;
  onVoteCouncil: (vote: 'yes' | 'no') => void;
  onCancelOrder: (orderId: string) => void;
  onBuildWarhead: () => void;
  onRecruitGeneral?: (specialty: MilitaryGeneral['specialty']) => void;
  onResurrectFaith?: (religionId: ReligionId) => void;
  onReformEmpire?: (empireId: string) => void;
  onUnlockLegacyPerk?: (perkId: string) => void;
  onSetNationalLaw?: (lawKey: keyof NationalLaws, value: string) => void;
  onHoldMilitaryParade?: () => void;
  onDeclareWarOnAll?: () => void;
  onUpgradeEverything?: () => void;
  onMassBuild?: (b: BuildingType) => void;
  onWithdrawNpt?: () => void;
  onRequestRomanianConvoy?: () => void;
  onSecedeFromUnion?: () => void;
  onInviteToUnion?: (targetId: string) => void;
  onOpenCustomizeLive?: () => void;
  onOpenTreasuryModal?: () => void;
  t: Translations;
  lang: Language;
}) {
  const [dipTab, setDipTab] = useState<'alliances' | 'decisions' | 'war'>('alliances');
  const [budgetTab, setBudgetTab] = useState<'treasury' | 'market' | 'megaprojects'>('treasury');
  const [forgeClass, setForgeClass] = useState<'tanks' | 'aviation' | 'naval_fleet'>('tanks');
  const [forgeName, setForgeName] = useState('Blocks™ Apex Mk-III');
  const [graffitiDraft, setGraffitiDraft] = useState('');
  const [confirmWarAll, setConfirmWarAll] = useState(false);

  if (!activeDrawer) return null;

  const isSpectator = state.gameMode === 'bot_spectator';
  const player = !isSpectator ? state.countries[state.playerCountryId] : undefined;
  const playerSummary = !isSpectator ? summaries[state.playerCountryId] : undefined;
  const topCountries = getTopCountries(state, 8);
  const rankedList = Object.values(computeCountrySummaries(state))
    .filter((s) => s.provinceCount > 0)
    .sort((a, b) => b.powerScore - a.powerScore);
  const rankByCountryId = new Map(rankedList.map((s, idx) => [s.countryId, idx + 1]));
  const inspected = inspectedCountryId ? state.countries[inspectedCountryId] : null;
  const inspectedSum = inspectedCountryId ? summaries[inspectedCountryId] : null;
  const inspectedRank = inspected ? rankByCountryId.get(inspected.id) : undefined;
  const numLocale = lang === 'en' ? 'en-US' : 'pl-PL';
  const lk: 'en' | 'pl' = lang === 'pl' ? 'pl' : 'en';
  const formatCompact = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`);

  const titleMap: Record<Exclude<LeftDrawerId, null>, string> = {
    budget: t.treasuryModalTitle,
    military: t.army,
    diplomacy: t.diplomacyTab,
    government: 'Government & World Council',
  };

  const budget = player ? computeDetailedBudget(state, player.id) : null;

  const isAlly = player && inspected ? player.allies.includes(inspected.id) : false;
  const isAtWar = player && inspected ? player.atWarWith.includes(inspected.id) : false;
  const truceTurns = player && inspected ? player.truceWith[inspected.id] ?? 0 : 0;
  const napTurns = player && inspected ? player.nonAggressionWith[inspected.id] ?? 0 : 0;
  const hasAccess = player && inspected ? player.militaryAccessWith.includes(inspected.id) : false;
  const isVassal = player && inspected ? inspected.vassalOf === player.id : false;
  const isSpied = inspected ? isSpectator || inspected.spiedUntil >= state.turn : false;
  const relationScore = player && inspected ? player.relations?.[inspected.id] ?? 0 : 0;
  const isGuaranteed = player && inspected ? player.guarantees?.includes(inspected.id) ?? false : false;
  const isSanctioned = player && inspected ? inspected.sanctionedBy?.includes(player.id) ?? false : false;

  const inspectedProvs = inspected
    ? Object.values(state.provinces).filter((p) => p.ownerId === inspected.id)
    : [];
  const inspectedCapital = inspectedProvs.find((p) => p.isCapital) ?? inspectedProvs[0];

  const playerHasSilo = player
    ? Object.values(state.provinces).some(
        (p) => p.ownerId === player.id && p.buildings.includes('missile_silo'),
      )
    : false;

  const encyclopedia =
    inspected && inspectedSum
      ? getCountryEncyclopedia(
          inspected.id,
          inspected.displayName || loc(inspected.name, lang),
          inspectedSum.areaKm2,
          inspectedSum.population,
          lang,
        )
      : null;

  const continentNews = getContinentWorldNewsAndMemes(
    state.turn,
    state.year,
    state.globalWarmingIndex ?? 24,
    lang,
  );

  const armyByType: Partial<Record<UnitType, number>> = {};
  if (player) {
    for (const p of Object.values(state.provinces)) {
      if (p.ownerId === player.id) {
        for (const [k, v] of Object.entries(p.units)) {
          if (v && v > 0) armyByType[k as UnitType] = (armyByType[k as UnitType] ?? 0) + v;
        }
      }
    }
  }
  const activePlayerOrders = player
    ? state.orders.filter((o) => o.countryId === player.id)
    : [];
  const multiLineBreakdown = player
    ? computeMultiLineBreakdown(armyByType, state.scenarioId)
    : null;

  const activeRes =
    WORLD_COUNCIL_RESOLUTIONS.find((r) => r.id === state.worldCouncil.activeResolutionId) ??
    WORLD_COUNCIL_RESOLUTIONS[0];

  const sliders: BudgetSliders = player?.budgetSliders ?? {
    taxRate: player?.taxRate ?? 18,
    goodsSpending: 8,
    investmentsSpending: 6,
    researchSpending: 8,
    militarySpending: 100,
  };

  return (
    <section
      data-testid={`left-drawer-${activeDrawer}`}
      aria-label={titleMap[activeDrawer]}
      className="pointer-events-auto absolute top-14 md:top-4 left-2 right-2 md:left-14 md:right-auto z-20 md:w-[378px] max-h-[calc(100vh-11rem)] lg:max-h-[calc(100vh-7rem)] rounded-xl border aoh-hud-panel flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-amber-500/25 bg-slate-950/80 shrink-0">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
          {activeDrawer === 'budget' && <Coins size={14} />}
          {activeDrawer === 'military' && <Swords size={14} className="text-rose-400" />}
          {activeDrawer === 'diplomacy' && <Globe size={14} className="text-emerald-400" />}
          {activeDrawer === 'government' && <Landmark size={14} className="text-purple-400" />}
          <span>{titleMap[activeDrawer]}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto gs-scroll p-3.5 space-y-3 text-xs">
        {/* 1. BUDGET & ECONOMY DRAWER (w/ 5 Sliders) */}
        {activeDrawer === 'budget' && player && budget && (
          <>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-950/75 p-0.5 text-[11px] font-bold">
              {(
                [
                  { id: 'treasury', label: 'Budget' },
                  { id: 'market', label: 'Market' },
                  { id: 'megaprojects', label: 'Megaprojects' },
                ] as const
              ).map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setBudgetTab(tabItem.id)}
                  className={`py-1.5 rounded-md cursor-pointer ${
                    budgetTab === tabItem.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            {budgetTab === 'treasury' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">{t.treasury}</div>
                    <div className="text-lg font-bold font-mono-num text-amber-300">
                      {player.treasury.toFixed(1)} PLN
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5">
                    <div className="text-[10px] uppercase text-slate-400">{t.netBalanceLabel}</div>
                    <div
                      className={`text-lg font-bold font-mono-num ${
                        budget.netPerTurn >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {budget.netPerTurn >= 0 ? '+' : ''}
                      {budget.netPerTurn.toFixed(1)}
                    </div>
                  </div>
                </div>

                {onOpenTreasuryModal && (
                  <button
                    type="button"
                    data-testid="open-trade-log-modal-btn"
                    onClick={onOpenTreasuryModal}
                    className="w-full py-1.5 px-3 rounded border border-[#c8a24a]/50 bg-[#1a160c] hover:bg-[#282112] text-[11px] font-extrabold text-[#f3d47d] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen size={12} />
                    <span>{t.openTradeLogBtn}</span>
                  </button>
                )}

                {/* V7 + V8: 1-Click UPGRADE EVERYTHING + Mass Build Country */}
                {(onUpgradeEverything || onMassBuild) && (
                  <div
                    data-testid="mass-upgrade-panel"
                    className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-2.5 space-y-2"
                  >
                    {onUpgradeEverything && (
                      <button
                        type="button"
                        data-testid="upgrade-everything-btn"
                        disabled={player.treasury < 10}
                        onClick={onUpgradeEverything}
                        className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-amber-400 hover:from-emerald-400 hover:to-amber-300 disabled:opacity-40 text-slate-950 text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Sparkles size={13} />
                        <span>{t.upgradeEverythingBtn}</span>
                      </button>
                    )}
                    {onMassBuild && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          {t.massBuildTab}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {(['farm', 'factory', 'workshop', 'barracks', 'railway'] as BuildingType[]).map((b) => (
                            <button
                              key={b}
                              type="button"
                              data-testid={`mass-build-${b}`}
                              disabled={player.treasury < 10}
                              onClick={() => onMassBuild(b)}
                              className="px-2 py-1 rounded border border-emerald-500/40 bg-slate-950/80 hover:border-emerald-400 disabled:opacity-40 text-[10px] font-bold text-emerald-200 cursor-pointer"
                            >
                              + {BUILDING_NAMES[lang][b].name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 5 AoH2/3 Budget Sliders */}
                <div
                  data-testid="budget-sliders-panel"
                  className="rounded-lg border border-amber-500/25 bg-slate-950/75 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-[10.5px] font-bold uppercase text-amber-300">
                    <span className="flex items-center gap-1.5">
                      <Sliders size={12} /> State Budget Allocations
                    </span>
                    <span className="font-mono-num text-slate-400">Stab {player.stability}%</span>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300 flex items-center gap-1">
                        <Percent size={11} className="text-amber-400" />
                        {t.taxRateLabel}
                      </span>
                      <span className="font-mono-num font-bold text-amber-300">{player.taxRate}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={40}
                      step={1}
                      value={player.taxRate}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        onSetTaxRate(v);
                        onUpdateBudgetSliders?.({ taxRate: v });
                      }}
                      aria-label={t.taxRateLabel}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  {onUpdateBudgetSliders && (
                    <>
                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-300">Consumer Goods (Happiness)</span>
                          <span className="font-mono-num font-bold text-emerald-300">{sliders.goodsSpending}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={30}
                          value={sliders.goodsSpending}
                          onChange={(e) => onUpdateBudgetSliders({ goodsSpending: Number(e.target.value) })}
                          aria-label="Consumer Goods"
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-300">Investments (Economy Growth)</span>
                          <span className="font-mono-num font-bold text-amber-200">{sliders.investmentsSpending}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={30}
                          value={sliders.investmentsSpending}
                          onChange={(e) => onUpdateBudgetSliders({ investmentsSpending: Number(e.target.value) })}
                          aria-label="Investments"
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-300">Research &amp; Science Funding</span>
                          <span className="font-mono-num font-bold text-sky-300">{sliders.researchSpending}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={30}
                          value={sliders.researchSpending}
                          onChange={(e) => onUpdateBudgetSliders({ researchSpending: Number(e.target.value) })}
                          aria-label="Research Funding"
                          className="w-full accent-sky-400 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-300">Military Readiness Spending</span>
                          <span className="font-mono-num font-bold text-rose-300">{sliders.militarySpending}%</span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={150}
                          step={5}
                          value={sliders.militarySpending}
                          onChange={(e) => onUpdateBudgetSliders({ militarySpending: Number(e.target.value) })}
                          aria-label="Military Spending"
                          className="w-full accent-rose-500 cursor-pointer"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 uppercase">
                    <TrendingUp size={13} />
                    {t.budgetRevenues}
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.taxIncomeLabel}</span>
                    <span className="font-mono-num font-bold text-emerald-300">+{budget.taxIncome.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.factoryPortIncomeLabel}</span>
                    <span className="font-mono-num font-bold text-emerald-300">+{budget.factoryAndPortIncome.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.tradeIncomeLabel}</span>
                    <span className="font-mono-num font-bold text-emerald-300">+{budget.tradeIncome.toFixed(1)}</span>
                  </div>
                  {budget.vassalTributeIncome > 0 && (
                    <div className="flex justify-between text-slate-300">
                      <span>{t.vassalIncomeLabel}</span>
                      <span className="font-mono-num font-bold text-purple-300">+{budget.vassalTributeIncome.toFixed(1)}</span>
                    </div>
                  )}
                  {budget.spaceOceanIncome > 0 && (
                    <div className="flex justify-between text-slate-300">
                      <span>{t.spaceIncomeLabel}</span>
                      <span className="font-mono-num font-bold text-cyan-300">+{budget.spaceOceanIncome.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-400 uppercase">
                    <TrendingDown size={13} />
                    {t.budgetExpenses}
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.armyUpkeepLabel}</span>
                    <span className="font-mono-num font-bold text-rose-300">-{budget.armyUpkeep.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.buildingUpkeepLabel}</span>
                    <span className="font-mono-num font-bold text-rose-300">-{budget.buildingUpkeep.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.loanPaymentsLabel}</span>
                    <span className="font-mono-num font-bold text-rose-300">-{budget.loanPayments.toFixed(1)}</span>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sky-300">{t.stateBankTitle}</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={player.loans.length >= 3}
                        onClick={() => onTakeLoan(60)}
                        className="px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer"
                      >
                        +60 PLN
                      </button>
                      <button
                        type="button"
                        disabled={player.loans.length >= 3}
                        onClick={() => onTakeLoan(150)}
                        className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer"
                      >
                        +150 PLN
                      </button>
                    </div>
                  </div>
                  {player.loans.length === 0 ? (
                    <div className="text-[11px] text-slate-400">{t.noLoans}</div>
                  ) : (
                    player.loans.map((loan) => (
                      <div key={loan.id} className="flex items-center justify-between text-[11px] bg-slate-900 rounded px-2 py-1.5">
                        <span className="font-mono-num text-slate-200">
                          -{loan.perTurnPayment.toFixed(1)}/mo · {loan.remainingTotal.toFixed(1)} PLN
                        </span>
                        <button
                          type="button"
                          disabled={player.treasury < loan.remainingTotal}
                          onClick={() => onRepayLoan(loan.id)}
                          className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold disabled:opacity-40 cursor-pointer"
                        >
                          {t.repayLoan}
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="text-[10px] text-slate-400 leading-snug">{t.tutorialDisclaimer}</div>
              </div>
            )}

            {budgetTab === 'market' && (
              <div className="space-y-2">
                {(Object.keys(state.globalMarket.prices) as CommodityId[]).map((cid) => {
                  const price = state.globalMarket.prices[cid];
                  const trend = state.globalMarket.trends[cid];
                  const stock = player.stockpiles[cid] ?? 0;
                  const batchCost = Number((price * 5).toFixed(1));
                  return (
                    <div key={cid} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{COMMODITY_NAMES[lang][cid]}</span>
                        <span className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-300">
                          {trend === 'up' && <TrendingUp size={12} className="text-emerald-400" />}
                          {trend === 'down' && <TrendingDown size={12} className="text-rose-400" />}
                          {price.toFixed(2)} PLN
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-400">
                        Stockpile: <span className="text-sky-300 font-bold">{stock}u</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={player.treasury < batchCost}
                          onClick={() => onTradeMarket(cid, 'buy', 5)}
                          className="py-1 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-[11px] font-bold cursor-pointer"
                        >
                          Buy 5 ({batchCost} PLN)
                        </button>
                        <button
                          type="button"
                          disabled={stock < 5}
                          onClick={() => onTradeMarket(cid, 'sell', 5)}
                          className="py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-bold cursor-pointer"
                        >
                          Sell 5 (+{batchCost} PLN)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {budgetTab === 'megaprojects' && (
              <div className="space-y-2.5">
                {MEGAPROJECTS.map((mp) => {
                  const built = player.megaprojects.includes(mp.id);
                  const techOk = player.unlockedTechs.includes(mp.requiredTech);
                  const reqNode = TECH_NODE_MAP[mp.requiredTech];
                  const reqName = reqNode ? loc(reqNode.title, lang) : mp.requiredTech;
                  return (
                    <div
                      key={mp.id}
                      className={`rounded-lg border p-3 space-y-2 ${
                        built ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-slate-800 bg-slate-950/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{loc(mp.name, lang)}</span>
                        <span className="font-mono-num font-bold text-amber-300">
                          {built ? 'BUILT' : `${mp.costPln} PLN`}
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-300">{loc(mp.effect, lang)}</div>
                      {!built && (
                        <>
                          <div className="text-[10px] text-slate-400">
                            Requires: <span className={techOk ? 'text-emerald-300' : 'text-rose-300'}>{reqName}</span>
                          </div>
                          <button
                            type="button"
                            disabled={!techOk || player.treasury < mp.costPln}
                            onClick={() => onBuildMegaproject(mp.id)}
                            className="w-full py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-bold cursor-pointer"
                          >
                            Construct ({mp.costPln} PLN)
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* 2. MILITARY, GENERALS, CUSTOM UNIT FORGE & MARITIME STRAITS DRAWER */}
        {activeDrawer === 'military' && player && playerSummary && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] uppercase text-slate-400">{t.yourArmy}</div>
                <div className="text-lg font-bold font-mono-num text-amber-300">
                  {playerSummary.totalArmy.toLocaleString(numLocale)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] uppercase text-slate-400">{t.manpowerLabel}</div>
                <div className="text-lg font-bold font-mono-num text-emerald-300">
                  {player.manpower.toLocaleString(numLocale)}
                </div>
              </div>
            </div>

            {/* Generals & High Command */}
            <div data-testid="military-generals-panel" className="rounded-lg border border-amber-500/30 bg-slate-950/75 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300 flex items-center gap-1.5 text-[10.5px] uppercase tracking-wider">
                  <Award size={12} /> Generals &amp; Marshals ({(player.generals ?? []).length})
                </span>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto gs-scroll">
                {(player.generals ?? []).map((gen) => (
                  <div key={gen.id} className="rounded border border-slate-800 bg-slate-900/75 px-2.5 py-1.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-white truncate">{gen.name}</span>
                      <span className="font-mono-num text-amber-300 font-bold">
                        Lv.{gen.level} · {gen.specialty.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] font-mono-num text-emerald-300">
                      <span>+{gen.attackBonus}% ATK · +{gen.defenseBonus}% DEF · +{gen.speedBonus}% SPD</span>
                      <span className="text-slate-400">{gen.xp} XP</span>
                    </div>
                  </div>
                ))}
              </div>
              {onRecruitGeneral && (
                <div className="pt-1 border-t border-slate-800/80 space-y-1">
                  <div className="text-[10px] text-slate-400">Commission General (22 PLN):</div>
                  <div className="flex flex-wrap gap-1">
                    {GENERAL_SPECIALTIES.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        disabled={player.treasury < 22}
                        onClick={() => onRecruitGeneral(sp.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-[10px] font-bold text-amber-200 cursor-pointer"
                      >
                        <UserPlus size={10} /> {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Standing Armed Forces</span>
                <span className="font-mono-num text-rose-300">
                  War Exhaustion {Math.round(player.warExhaustion ?? 0)}%
                </span>
              </div>
              {Object.entries(armyByType).length === 0 ? (
                <div className="text-slate-400 text-[11px]">No stationed divisions.</div>
              ) : (
                Object.entries(armyByType).map(([uType, count]) => (
                  <div key={uType} className="flex justify-between text-[11px]">
                    <span className="text-slate-200">{UNIT_NAMES[lang][uType as UnitType] ?? uType}</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {(count ?? 0).toLocaleString(numLocale)}
                    </span>
                  </div>
                ))
              )}

              {multiLineBreakdown && (
                <div
                  data-testid="multiline-combat-box"
                  className="pt-2 mt-1.5 border-t border-slate-800 grid grid-cols-2 gap-2 text-[10.5px]"
                >
                  <div className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1">
                    <div className="text-[9.5px] uppercase text-amber-300 font-bold">1st Line Front</div>
                    <div className="font-mono-num font-extrabold text-white">
                      {multiLineBreakdown.firstLineUnits.toLocaleString(numLocale)} · PWR {multiLineBreakdown.firstLinePower}
                    </div>
                  </div>
                  <div className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-1">
                    <div className="text-[9.5px] uppercase text-sky-300 font-bold">2nd Line Support</div>
                    <div className="font-mono-num font-extrabold text-white">
                      {multiLineBreakdown.secondLineUnits.toLocaleString(numLocale)} · PWR {multiLineBreakdown.secondLineSupportPower}
                    </div>
                  </div>
                </div>
              )}

              {onHoldMilitaryParade && (
                <button
                  type="button"
                  data-testid="military-parade-btn"
                  disabled={player.treasury < 20}
                  onClick={onHoldMilitaryParade}
                  className="w-full mt-1 py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 text-[11px] font-bold text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Megaphone size={12} />
                  <span>{t.paradeBtn} (20 PLN)</span>
                </button>
              )}
            </div>

            {/* Custom Unit Designer / Blueprint Forge */}
            {onDesignCustomUnit && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-200 flex items-center gap-1.5">
                    <Hammer size={13} className="text-amber-400" />
                    {t.unitDesignerTitle}
                  </span>
                  <span className="text-[10px] font-mono-num text-amber-300">
                    {(state.customBlueprints ?? []).length} MK
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['tanks', 'aviation', 'naval_fleet'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setForgeClass(cls)}
                      className={`py-1 px-1.5 rounded border text-[10px] font-bold cursor-pointer truncate ${
                        forgeClass === cls
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-slate-700 bg-slate-950/80 text-slate-300'
                      }`}
                    >
                      {UNIT_NAMES[lang][cls]}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={forgeName}
                  onChange={(e) => setForgeName(e.target.value)}
                  maxLength={28}
                  aria-label={t.unitDesignerTitle}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  data-testid="forge-unit-btn"
                  disabled={player.treasury < 18 || !forgeName.trim()}
                  onClick={() => onDesignCustomUnit(forgeClass, forgeName.trim())}
                  className="w-full py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                >
                  Forge Custom Blueprint (18 PLN)
                </button>
                {(state.customBlueprints ?? []).length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-amber-500/20">
                    {(state.customBlueprints ?? []).map((bp) => (
                      <div key={bp.id} className="flex justify-between text-[10px] font-mono-num text-amber-100">
                        <span className="truncate">{bp.name}</span>
                        <span className="text-emerald-300">
                          ATK{bp.firepower} ARM{bp.armor} SPD{bp.speed}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Maritime Strait Blockades */}
            {onToggleStraitBlockade && (
              <div className="rounded-lg border border-sky-500/35 bg-sky-500/10 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-200 flex items-center gap-1.5">
                    <Anchor size={13} className="text-sky-400" />
                    {t.straitBlockadeTitle}
                  </span>
                  <span className="text-[10px] font-mono-num text-sky-300">
                    {Object.keys(state.blockadedStraits ?? {}).length}/{STRATEGIC_STRAITS.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STRATEGIC_STRAITS.map((strait) => {
                    const active = Boolean(state.blockadedStraits?.[strait.id]);
                    return (
                      <button
                        key={strait.id}
                        type="button"
                        data-testid={`strait-toggle-${strait.id}`}
                        onClick={() => onToggleStraitBlockade(strait.id)}
                        className={`py-1.5 px-2 rounded border text-[10px] font-bold text-left cursor-pointer truncate ${
                          active
                            ? 'border-rose-400 bg-rose-600/30 text-rose-100'
                            : 'border-slate-700 bg-slate-950/80 text-slate-300 hover:border-sky-400'
                        }`}
                      >
                        {active ? '⛔ ' : '⚓ '}
                        {loc(strait.name, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Radiation size={14} className="text-rose-400" />
                  Strategic Deterrence
                </span>
                <span className="font-mono-num font-bold text-amber-300">
                  {player.nuclearWarheads} Warheads
                </span>
              </div>
              <div className="text-[10.5px] text-slate-300">
                Orbital Shield:{' '}
                <span className={player.orbitalShieldActive ? 'text-cyan-300 font-bold' : 'text-slate-400'}>
                  {player.orbitalShieldActive ? 'ACTIVE' : 'OFFLINE'}
                </span>
              </div>
              <button
                type="button"
                disabled={
                  !player.unlockedTechs.includes('mil_thermonuclear') ||
                  !playerHasSilo ||
                  player.treasury < 55
                }
                onClick={onBuildWarhead}
                className="w-full py-1.5 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
              >
                Assemble Warhead (55 PLN)
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t.queuedOrders} ({activePlayerOrders.length})
              </div>
              {activePlayerOrders.length === 0 ? (
                <div className="text-[11px] text-slate-400">
                  Select a province on the map to launch land or naval marches.
                </div>
              ) : (
                activePlayerOrders.map((ord) => (
                  <div key={ord.id} className="flex items-center justify-between bg-slate-900 rounded px-2 py-1.5 text-[11px]">
                    <span className={ord.isAttack ? 'text-rose-300' : 'text-emerald-300'}>
                      {state.provinces[ord.fromProvinceId]?.name} → {state.provinces[ord.toProvinceId]?.name} (
                      {Math.round(ord.progress * 100)}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => onCancelOrder(ord.id)}
                      aria-label={t.cancelOrder}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Live Battle Log Feed */}
            <div data-testid="live-battle-log" className="rounded-lg border border-rose-500/30 bg-slate-950/75 p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-rose-300">
                <span className="flex items-center gap-1.5">
                  <Swords size={12} />
                  {t.liveBattleLogLabel}
                </span>
                <span className="font-mono-num text-slate-400">{state.battlesFought}</span>
              </div>
              {state.recentBattles.length === 0 ? (
                <div className="text-[11px] text-slate-400">{t.noBattlesYet}</div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto gs-scroll pr-0.5">
                  {state.recentBattles.slice(0, 12).map((btl) => {
                    const attName = state.countries[btl.attackerId]?.displayName ?? btl.attackerId;
                    const defName = state.countries[btl.defenderId]?.displayName ?? btl.defenderId;
                    return (
                      <div
                        key={btl.id}
                        className="rounded border border-slate-800/90 bg-slate-900/75 px-2.5 py-1.5 text-[10.5px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className={btl.attackerWon ? 'text-emerald-300 truncate' : 'text-rose-300 truncate'}>
                            {btl.provinceName}
                          </span>
                          <span className="font-mono-num text-[9.5px] text-amber-300 shrink-0">
                            {btl.captured ? 'CAPTURED' : 'REPELLED'}
                          </span>
                        </div>
                        <div className="text-slate-300 truncate">
                          {attName} ⚔️ {defName}
                        </div>
                        <div className="font-mono-num text-[9.5px] text-slate-400">
                          Losses: -{btl.attackerLosses.toLocaleString(numLocale)} / -{btl.defenderLosses.toLocaleString(numLocale)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. DIPLOMACY (3 CLEAN AOH3 TABS: ALLIANCES | DECISIONS | WAR & OPS) */}
        {activeDrawer === 'diplomacy' && (
          <div className="space-y-3">
            {/* 3-Tab AoH3 Diplomacy Navigation */}
            <div
              role="tablist"
              aria-label={t.diplomacyTab}
              className="grid grid-cols-3 gap-1 rounded-lg border border-[#c8a24a]/35 bg-[#0b0e14] p-1 text-[10.5px] font-extrabold"
            >
              {(
                [
                  { id: 'alliances', label: t.dipTabAlliances, icon: Handshake },
                  { id: 'decisions', label: t.dipTabDecisions, icon: Newspaper },
                  { id: 'war', label: t.dipTabWar, icon: Swords },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = dipTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`dip-tab-${tab.id}`}
                    onClick={() => setDipTab(tab.id)}
                    className={`py-1.5 px-1.5 rounded flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? tab.id === 'war'
                          ? 'bg-[#7f1d1d] text-white'
                          : 'bg-[#c8a24a] text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-[#1a1f2b]'
                    }`}
                  >
                    <Icon size={11} className="shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Inspected Target Summary & Bespoke SVG / Portrait Card (shown across Alliances & War) */}
            {inspected && inspectedSum && dipTab !== 'decisions' && (
              <div className="rounded-lg border border-[#c8a24a]/35 bg-[#0b0e14] p-2.5 space-y-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FlagBadge flag={inspected.flag} label={inspected.displayName} width={28} height={18} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-bold text-white truncate">
                        {inspected.displayName || loc(inspected.name, lang)}
                      </div>
                      {inspectedRank && (
                        <span
                          data-testid="inspected-power-rank"
                          title={t.worldPowerRankingTitle}
                          className="px-1.5 py-0.5 rounded bg-[#261f10] border border-[#c8a24a]/50 text-[10px] font-mono-num font-extrabold text-[#f3d47d] shrink-0"
                        >
                          #{inspectedRank}
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-slate-400 font-mono-num">
                      {inspectedSum.areaKm2.toLocaleString(numLocale)} km² ·{' '}
                      {(inspectedSum.population / 1_000_000).toFixed(1)}M · {inspectedProvs.length} prov.
                    </div>
                  </div>
                </div>

                <LeaderPortraitCard
                  countryId={inspected.id}
                  countryName={inspected.displayName || loc(inspected.name, lang)}
                  leaderId={inspected.leaderId}
                  scenarioId={state.scenarioId}
                  colorHex={inspected.color}
                  customName={inspected.customPresidentName}
                  customTitle={inspected.customPresidentTitle}
                  customPortraitUrl={inspected.customPresidentPortraitUrl}
                  lang={lang}
                />

                <div className="flex flex-wrap gap-1 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded border border-amber-500/30 bg-[#1a160c] text-amber-200">
                    🛐 {loc(RELIGION_LABELS[inspected.religion].name, lang)} ({Math.round(inspected.religionAdherence ?? 75)}%)
                  </span>
                  <span className="px-1.5 py-0.5 rounded border border-pink-500/30 bg-[#1e101c] text-pink-200">
                    🎭 {loc(CULTURE_LABELS[inspected.culture].name, lang)}
                  </span>
                  {inspectedCapital && (
                    <span className="px-1.5 py-0.5 rounded border border-lime-500/30 bg-[#121e10] text-lime-200">
                      ⛏️ {loc(RESOURCE_LABELS[inspectedCapital.resource].name, lang)}
                    </span>
                  )}
                </div>

                {player && (isAtWar || isAlly || truceTurns > 0 || napTurns > 0 || hasAccess || isVassal || isGuaranteed || isSanctioned) && (
                  <div className="flex flex-wrap gap-1">
                    {isAtWar && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-900/70 border border-rose-500/50 text-[10px] font-bold text-rose-200">
                        {t.atWarBadge}
                      </span>
                    )}
                    {isAlly && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-900/60 border border-emerald-500/50 text-[10px] font-bold text-emerald-200">
                        {t.allyBadge}
                      </span>
                    )}
                    {isVassal && (
                      <span className="px-1.5 py-0.5 rounded bg-purple-900/60 border border-purple-500/50 text-[10px] font-bold text-purple-200">
                        {t.vassalBadge}
                      </span>
                    )}
                    {isGuaranteed && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-900/50 border border-emerald-400/50 text-[10px] font-bold text-emerald-200">
                        GUARANTEED
                      </span>
                    )}
                    {isSanctioned && (
                      <span className="px-1.5 py-0.5 rounded bg-orange-900/50 border border-orange-400/50 text-[10px] font-bold text-orange-200">
                        SANCTIONED
                      </span>
                    )}
                    {napTurns > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-900/60 border border-sky-500/50 text-[10px] font-bold text-sky-200">
                        {t.napBadge} ({napTurns})
                      </span>
                    )}
                    {hasAccess && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-900/60 border border-amber-500/50 text-[10px] font-bold text-amber-200">
                        {t.accessBadge}
                      </span>
                    )}
                    {truceTurns > 0 && !isAtWar && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-[10px] font-bold text-slate-300">
                        {t.truceBadge} ({truceTurns})
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 1: ALLIANCES, TREATIES, POWERS & ENCYCLOPEDIA */}
            {dipTab === 'alliances' && (
              <div className="space-y-2.5">
                {player && (
                  <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Handshake size={12} />
                      {t.allies} ({player.allies.length})
                    </div>
                    {player.allies.length === 0 ? (
                      <div className="text-[11px] text-slate-400">{t.noAllies}</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {player.allies.map((allyId) => {
                          const ally = state.countries[allyId];
                          if (!ally || ally.eliminated) return null;
                          return (
                            <button
                              key={allyId}
                              type="button"
                              onClick={() => onSelectCountry(allyId)}
                              className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-700 bg-[#141923] hover:border-emerald-400/60 text-[11px] text-slate-200 cursor-pointer"
                            >
                              <FlagBadge flag={ally.flag} width={15} height={10} />
                              <span className="truncate max-w-[90px]">{ally.displayName || loc(ally.name, lang)}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {player.unionId && onSecedeFromUnion && (
                      <button
                        type="button"
                        data-testid="secede-union-btn"
                        disabled={player.diplomacyPoints < 1}
                        onClick={onSecedeFromUnion}
                        className="w-full py-1.5 px-2 rounded border border-[#c8a24a]/50 bg-[#261f10] hover:bg-[#352b16] disabled:opacity-40 text-[10.5px] font-bold text-[#f3d47d] cursor-pointer"
                      >
                        {t.secedeUnionBtn} ({player.unionName ?? player.unionId})
                      </button>
                    )}
                  </div>
                )}

                {player && inspected && inspected.id !== state.playerCountryId && (
                  <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 space-y-2">
                    <div data-testid="relation-meter-box" className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="text-slate-400 font-semibold">Bilateral Relations</span>
                        <span
                          className={`font-mono-num font-extrabold ${
                            relationScore >= 20
                              ? 'text-emerald-400'
                              : relationScore <= -20
                              ? 'text-rose-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {relationScore > 0 ? `+${relationScore}` : relationScore}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${
                            relationScore >= 20
                              ? 'bg-emerald-500'
                              : relationScore <= -20
                              ? 'bg-rose-500'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${Math.round(((relationScore + 100) / 200) * 100)}%` }}
                        />
                      </div>
                      {onAdjustRelations && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            data-testid="improve-relations-btn"
                            disabled={player.diplomacyPoints < 1}
                            onClick={() => onAdjustRelations(inspected.id, 'improve')}
                            className="flex items-center justify-center gap-1 py-1 rounded border border-emerald-500/40 bg-[#0e261b] hover:bg-[#143626] disabled:opacity-40 text-[10px] font-bold text-emerald-200 cursor-pointer"
                          >
                            <ThumbsUp size={10} /> Improve (+18)
                          </button>
                          <button
                            type="button"
                            data-testid="insult-relations-btn"
                            disabled={player.diplomacyPoints < 1}
                            onClick={() => onAdjustRelations(inspected.id, 'insult')}
                            className="flex items-center justify-center gap-1 py-1 rounded border border-rose-500/40 bg-[#2a1016] hover:bg-[#3a151d] disabled:opacity-40 text-[10px] font-bold text-rose-200 cursor-pointer"
                          >
                            <ThumbsDown size={10} /> Insult (-24)
                          </button>
                        </div>
                      )}
                    </div>

                    {!isAtWar && (
                      <div className="grid grid-cols-2 gap-1.5">
                        {!isAlly ? (
                          <button
                            type="button"
                            onClick={() => onDiplomacy(inspected.id, 'alliance')}
                            className="flex items-center justify-center gap-1 py-1 px-2 rounded border border-emerald-500/50 bg-[#0e261b] text-[10.5px] font-semibold text-emerald-200 cursor-pointer"
                          >
                            <Handshake size={11} />
                            {t.proposeAlliance}
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid="break-alliance-btn"
                            onClick={() => onDiplomacy(inspected.id, 'break_alliance')}
                            className="flex items-center justify-center gap-1 py-1 px-2 rounded border border-rose-500/50 bg-[#2a1016] text-[10.5px] font-semibold text-rose-200 cursor-pointer"
                          >
                            <AlertTriangle size={11} />
                            <span className="truncate">{t.breakAllianceBtn}</span>
                          </button>
                        )}
                        {napTurns > 0 ? (
                          <button
                            type="button"
                            data-testid="cancel-nap-btn"
                            onClick={() => onDiplomacy(inspected.id, 'cancel_nap')}
                            className="flex items-center justify-center gap-1 py-1 px-2 rounded border border-amber-500/50 bg-[#261f10] text-[10.5px] font-semibold text-amber-200 cursor-pointer"
                          >
                            <ShieldAlert size={11} />
                            <span className="truncate">{t.cancelNapBtn}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDiplomacy(inspected.id, 'nap')}
                            className="flex items-center justify-center gap-1 py-1 px-2 rounded border border-sky-500/40 bg-[#102030] text-[10.5px] font-semibold text-sky-200 cursor-pointer"
                          >
                            <Shield size={11} />
                            <span className="truncate">{t.proposeNap}</span>
                          </button>
                        )}
                        {!hasAccess && (
                          <button
                            type="button"
                            onClick={() => onDiplomacy(inspected.id, 'access')}
                            className="py-1 px-2 rounded border border-slate-700 bg-[#141923] text-[10.5px] font-semibold text-slate-200 cursor-pointer truncate"
                          >
                            {t.proposeAccess}
                          </button>
                        )}
                        {!isVassal && (
                          <button
                            type="button"
                            onClick={() => onDiplomacy(inspected.id, 'vassalize')}
                            className="flex items-center justify-center gap-1 py-1 px-2 rounded border border-purple-500/40 bg-[#1e122d] text-[10.5px] font-semibold text-purple-200 cursor-pointer"
                          >
                            <Crown size={11} />
                            <span className="truncate">{t.proposeVassal}</span>
                          </button>
                        )}
                        {onInviteToUnion && (!player.unionId || inspected.unionId !== player.unionId) && (
                          <button
                            type="button"
                            data-testid="invite-union-btn"
                            disabled={player.diplomacyPoints < 1}
                            onClick={() => onInviteToUnion(inspected.id)}
                            className="col-span-2 flex items-center justify-center gap-1 py-1 px-2 rounded border border-cyan-500/50 bg-[#102430] hover:bg-[#143040] disabled:opacity-40 text-[10.5px] font-bold text-cyan-200 cursor-pointer"
                          >
                            <Globe size={11} />
                            <span className="truncate">
                              {t.inviteToUnionBtn} ({getUnionInviteChancePct(state, inspected.id)}%)
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {onExtendedDiplomacy && (
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          disabled={player.diplomacyPoints < 1}
                          onClick={() => onExtendedDiplomacy(inspected.id, 'guarantee')}
                          className={`py-1 px-1 rounded border text-[10px] font-semibold cursor-pointer truncate ${
                            isGuaranteed
                              ? 'border-emerald-400 bg-[#113122] text-emerald-200'
                              : 'border-slate-700 bg-[#141923] text-slate-300'
                          }`}
                        >
                          {isGuaranteed ? '✓ Guarantee' : 'Guarantee'}
                        </button>
                        <button
                          type="button"
                          disabled={player.diplomacyPoints < 1}
                          onClick={() => onExtendedDiplomacy(inspected.id, 'sanctions')}
                          className={`py-1 px-1 rounded border text-[10px] font-semibold cursor-pointer truncate ${
                            isSanctioned
                              ? 'border-orange-400 bg-[#2d1a0d] text-orange-200'
                              : 'border-slate-700 bg-[#141923] text-slate-300'
                          }`}
                        >
                          {isSanctioned ? '✓ Sanctioned' : 'Sanctions'}
                        </button>
                        <button
                          type="button"
                          disabled={player.treasury < 20 || player.diplomacyPoints < 1}
                          onClick={() => onExtendedDiplomacy(inspected.id, 'lend_lease')}
                          className="py-1 px-1 rounded border border-sky-500/40 bg-[#102030] text-[10px] font-semibold text-sky-200 disabled:opacity-40 cursor-pointer truncate"
                        >
                          Lend-Lease 20
                        </button>
                      </div>
                    )}

                    {isVassal && onSetVassalTribute && (
                      <div className="rounded border border-purple-500/40 bg-[#1d112b] p-2 space-y-1">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="font-bold text-purple-200">Vassal Tribute Rate</span>
                          <span className="font-mono-num font-bold text-amber-300">
                            {inspected.vassalTributePct ?? 22}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={45}
                          step={5}
                          value={inspected.vassalTributePct ?? 22}
                          onChange={(e) => onSetVassalTribute(inspected.id, Number(e.target.value))}
                          aria-label="Vassal Tribute Rate"
                          className="w-full accent-purple-400 cursor-pointer"
                        />
                      </div>
                    )}

                    {!isAtWar && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onDiplomacy(inspected.id, 'aid25')}
                          className="flex items-center justify-center gap-1 py-1 rounded border border-slate-700 bg-[#141923] text-[10.5px] font-semibold text-amber-300 cursor-pointer"
                        >
                          <Banknote size={11} />
                          {t.sendAid25}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDiplomacy(inspected.id, 'aid50')}
                          className="flex items-center justify-center gap-1 py-1 rounded border border-slate-700 bg-[#141923] text-[10.5px] font-semibold text-amber-300 cursor-pointer"
                        >
                          <Banknote size={11} />
                          {t.sendAid50}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                      <Trophy size={12} />
                      {t.topCountries}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenLeaderboard}
                      className="text-[10px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      {t.chronicleTab} →
                    </button>
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto gs-scroll pr-0.5">
                    {topCountries.map((entry, idx) => {
                      const c = state.countries[entry.countryId];
                      if (!c) return null;
                      const isMe = entry.countryId === state.playerCountryId;
                      return (
                        <button
                          key={entry.countryId}
                          type="button"
                          onClick={() => onSelectCountry(entry.countryId)}
                          className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] cursor-pointer ${
                            isMe
                              ? 'bg-[#261f10] border border-[#c8a24a]/50 text-[#f3d47d]'
                              : 'hover:bg-[#141923] text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-4 text-left font-mono-num text-slate-400">{idx + 1}.</span>
                            <FlagBadge flag={c.flag} width={16} height={11} />
                            <span className="truncate font-medium">{c.displayName || loc(c.name, lang)}</span>
                          </div>
                          <span className="font-mono-num text-slate-400 shrink-0 pl-2">
                            {formatCompact(entry.totalArmy)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {encyclopedia && inspected && (
                  <div data-testid="encyclopedia-section" className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 space-y-1.5 text-[11px]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                      <BookOpen size={11} /> {t.encyclopediaTab}
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t.capitalLabel}:</span>
                      <span className="font-bold text-white">{encyclopedia.capital}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{t.governmentLabel}:</span>
                      <span className="font-semibold text-sky-300">{IDEOLOGY_NAMES[lang][inspected.ideology]}</span>
                    </div>
                    {inspectedCapital && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Climate:</span>
                        <span className="font-semibold text-amber-300">
                          {WEATHER_NAMES[lang][inspectedCapital.weather].label} ·{' '}
                          {Math.round(inspectedCapital.temperatureC ?? 14)}°C
                        </span>
                      </div>
                    )}
                    <ul className="space-y-1 text-slate-300 list-disc pl-4 pt-1 border-t border-slate-800/80">
                      {encyclopedia.facts.map((fact, idx) => (
                        <li key={idx}>{fact}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: NATIONAL DECISIONS, NPT, FAITHS, EMPIRES & CONTINENT NEWS */}
            {dipTab === 'decisions' && (
              <div className="space-y-2.5">
                {player && (
                  <div className="rounded-lg border border-[#c8a24a]/35 bg-[#0b0e14] p-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#e5c46b] flex items-center gap-1.5">
                      <Scale size={12} /> {t.dipTabDecisions}
                    </div>

                    {onOpenCustomizeLive && (
                      <button
                        type="button"
                        data-testid="customize-nation-live-btn"
                        onClick={onOpenCustomizeLive}
                        className="w-full py-1.5 px-2.5 rounded border border-[#c8a24a]/50 bg-[#261f10] hover:bg-[#352b16] text-[11px] font-extrabold text-[#f3d47d] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Crown size={13} />
                        <span>{t.customizeNationTab}</span>
                      </button>
                    )}

                    {player.nptSignatory && !player.nptWithdrawn && onWithdrawNpt && (
                      <button
                        type="button"
                        data-testid="withdraw-npt-btn"
                        disabled={player.diplomacyPoints < 2}
                        onClick={onWithdrawNpt}
                        className="w-full py-1.5 px-2 rounded border border-rose-400/50 bg-[#2a1016] hover:bg-[#3a151d] disabled:opacity-40 text-[10.5px] font-bold text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Radiation size={12} />
                        <span>{t.nptWithdrawBtn} (2 DP)</span>
                      </button>
                    )}

                    {onRequestRomanianConvoy &&
                      !state.romaniaConvoyUsed &&
                      state.countries['616'] &&
                      !state.countries['616'].eliminated &&
                      state.countries['642'] &&
                      !state.countries['642'].eliminated &&
                      (player.id === '616' || state.scenarioId === '1939') && (
                        <button
                          type="button"
                          data-testid="romania-convoy-btn"
                          onClick={onRequestRomanianConvoy}
                          className="w-full py-1.5 px-2 rounded border border-emerald-400/50 bg-[#0e261b] hover:bg-[#143626] text-[10.5px] font-bold text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Handshake size={12} />
                          <span>🇷🇴→🇵🇱 {t.romaniaConvoyBtn}</span>
                        </button>
                      )}
                  </div>
                )}

                {player && onResurrectFaith && (
                  <div className="rounded-lg border border-purple-500/35 bg-[#161024] p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                      <Sparkles size={12} /> Resurrect Ancient Faiths
                    </div>
                    {ANCIENT_FAITH_DECISIONS.map((dec) => {
                      const active = player.resurrectedFaithId === dec.religionId;
                      return (
                        <div key={dec.religionId} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0 text-[10.5px]">
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{loc(dec.name, lang)}</div>
                            <div className="text-[9.5px] text-purple-200">{loc(dec.bonusText, lang)}</div>
                          </div>
                          {active ? (
                            <span className="text-[10px] font-bold text-emerald-400 shrink-0">ACTIVE</span>
                          ) : (
                            <button
                              type="button"
                              disabled={player.treasury < dec.costPln || player.diplomacyPoints < dec.costDp}
                              onClick={() => onResurrectFaith(dec.religionId)}
                              className="px-2 py-1 rounded bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              {dec.costPln}P · {dec.costDp}D
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {player && onReformEmpire && (
                  <div className="rounded-lg border border-rose-500/30 bg-[#1e1015] p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <Crown size={12} /> Reform Historic Empires
                    </div>
                    {REFORMABLE_EMPIRES.map((emp) => {
                      const active = player.reformedEmpireId === emp.id;
                      const ownedCount = Object.values(state.provinces).filter((p) => p.ownerId === player.id).length;
                      const provsOk = ownedCount >= emp.requiredProvincesOwned;
                      return (
                        <div key={emp.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0 text-[10.5px]">
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{loc(emp.name, lang)}</div>
                            <div className="text-[9.5px] text-amber-200">
                              {loc(emp.bonusText, lang)} ({ownedCount}/{emp.requiredProvincesOwned} prov.)
                            </div>
                          </div>
                          {active ? (
                            <span className="text-[10px] font-bold text-amber-400 shrink-0">PROCLAIMED</span>
                          ) : (
                            <button
                              type="button"
                              disabled={!provsOk || player.treasury < emp.costPln || player.diplomacyPoints < emp.costDp}
                              onClick={() => onReformEmpire(emp.id)}
                              className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              {emp.costPln}P · {emp.costDp}D
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div data-testid="continent-news-memes" className="space-y-2 text-[10.5px]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Newspaper size={12} /> {t.worldNewsTab}
                  </div>
                  {continentNews.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2 space-y-1"
                    >
                      <div className="text-[9.5px] font-mono-num font-extrabold uppercase text-sky-300">
                        🌍 {item.continent}
                      </div>
                      <div className="font-semibold text-white leading-snug">{item.headline}</div>
                      <div className="text-[10px] text-amber-200 italic leading-snug">
                        {item.memeCaption}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: WAR, ESPIONAGE, POLITICAL COUP & BLACK OPS */}
            {dipTab === 'war' && (
              <div className="space-y-2.5">
                {player && inspected && inspectedSum && inspected.id !== state.playerCountryId && (
                  <div className="rounded-lg border border-slate-800 bg-[#0b0e14] p-2.5 space-y-2">
                    <div className="rounded border border-slate-800 bg-[#141923] p-2 grid grid-cols-2 gap-2">
                      {playerSummary && (
                        <div className="min-w-0">
                          <div className="text-[9.5px] uppercase leading-tight text-slate-400">{t.yourArmy}</div>
                          <div data-testid="player-exact-army" className="text-sm font-bold text-amber-300 font-mono-num">
                            {playerSummary.totalArmy.toLocaleString(numLocale)}
                          </div>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[9.5px] uppercase leading-tight text-slate-400">{t.enemyArmy}</div>
                        <div data-testid="inspected-exact-army" className="text-sm font-bold text-rose-300 font-mono-num">
                          {inspectedSum.totalArmy.toLocaleString(numLocale)}
                        </div>
                      </div>
                    </div>

                    {playerSummary && (
                      inspectedSum.totalArmy > playerSummary.totalArmy * 1.15 ? (
                        <div className="flex items-start gap-1.5 rounded border border-rose-500/40 bg-[#261016] p-2 text-[10.5px] text-rose-200">
                          <AlertTriangle size={13} className="text-rose-400 shrink-0 mt-0.5" />
                          <span>{t.tacticalWarningStronger}</span>
                        </div>
                      ) : playerSummary.totalArmy > inspectedSum.totalArmy * 1.2 ? (
                        <div className="flex items-start gap-1.5 rounded border border-emerald-500/35 bg-[#0e241b] p-2 text-[10.5px] text-emerald-200">
                          <ShieldCheck size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                          <span>{t.tacticalAdvantage}</span>
                        </div>
                      ) : (
                        <div className="flex items-start gap-1.5 rounded border border-amber-500/35 bg-[#241d0f] p-2 text-[10.5px] text-amber-200">
                          <Users size={13} className="text-amber-400 shrink-0 mt-0.5" />
                          <span>{t.tacticalBalanced}</span>
                        </div>
                      )
                    )}

                    {isSpied && (
                      <div className="rounded border border-sky-500/40 bg-[#0f2030] p-2 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-sky-300 flex items-center gap-1">
                          <Eye size={11} /> Intel ({inspectedProvs.length} prov.)
                        </div>
                        <div className="space-y-0.5 max-h-20 overflow-y-auto gs-scroll">
                          {inspectedProvs.map((ip) => (
                            <div key={ip.id} className="flex justify-between text-[10px] text-slate-200 font-mono-num">
                              <span className="truncate">{ip.name}</span>
                              <span className="text-sky-300">{getTotalUnits(ip.units).toLocaleString(numLocale)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {!isAtWar ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          data-testid="declare-war-btn"
                          onClick={() => onDiplomacy(inspected.id, 'war')}
                          className="flex items-center justify-center gap-1.5 py-1.5 rounded bg-rose-700 hover:bg-rose-600 text-xs font-bold text-white cursor-pointer"
                        >
                          <Swords size={13} />
                          {t.declareWar}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDiplomacy(inspected.id, 'ultimatum')}
                          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-rose-500/40 bg-[#2a1016] text-[10.5px] font-semibold text-rose-200 cursor-pointer"
                        >
                          <AlertTriangle size={12} />
                          {t.sendUltimatum}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        {onOpenPeaceConference && (
                          <button
                            type="button"
                            data-testid="open-peace-conference-btn"
                            onClick={() => onOpenPeaceConference(inspected.id)}
                            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-emerald-500 hover:bg-emerald-400 text-[11px] font-extrabold text-slate-950 cursor-pointer"
                          >
                            <Scale size={12} />
                            <span className="truncate">{t.peaceConferenceBtn}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDiplomacy(inspected.id, 'peace')}
                          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-sky-600 hover:bg-sky-500 text-[11px] font-bold text-white cursor-pointer"
                        >
                          <Handshake size={12} />
                          <span className="truncate">{t.proposePeace}</span>
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDeploySpy(inspected.id)}
                        className="flex items-center justify-center gap-1 py-1.5 rounded border border-sky-500/40 bg-[#141923] hover:bg-[#1c2331] text-[10.5px] font-semibold text-sky-300 cursor-pointer truncate px-1.5"
                      >
                        <Eye size={12} className="shrink-0" />
                        <span className="truncate">{t.sendSpy}</span>
                      </button>

                      {onLaunchSpySatellite && (
                        <button
                          type="button"
                          data-testid="launch-spy-satellite-btn"
                          disabled={player.treasury < 22}
                          onClick={() => onLaunchSpySatellite(inspected.id)}
                          className="flex items-center justify-center gap-1 py-1.5 rounded border border-cyan-400/50 bg-[#0f2430] hover:bg-[#143040] disabled:opacity-40 text-[10.5px] font-bold text-cyan-200 cursor-pointer truncate px-1.5"
                        >
                          <Satellite size={12} className="shrink-0" />
                          <span className="truncate">{t.spySatelliteBtn}</span>
                        </button>
                      )}
                    </div>

                    {/* Black Ops: Sabotage, Rebels, Steal Tech, Political Coup & Graffiti */}
                    <div className="rounded border border-slate-800 bg-[#121620] p-2 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-purple-300 flex items-center gap-1">
                        <Flame size={11} /> {t.blackOpsLabel}
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => onBlackOp(inspected.id, 'sabotage')}
                          className="py-1 px-1.5 rounded border border-purple-500/40 bg-[#1d122b] text-[10px] font-semibold text-purple-200 cursor-pointer truncate"
                        >
                          {t.sabotageOp}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBlackOp(inspected.id, 'foment_rebels')}
                          className="py-1 px-1.5 rounded border border-purple-500/40 bg-[#1d122b] text-[10px] font-semibold text-purple-200 cursor-pointer truncate"
                        >
                          {t.rebelsOp}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBlackOp(inspected.id, 'steal_tech')}
                          className="py-1 px-1.5 rounded border border-purple-500/40 bg-[#1d122b] text-[10px] font-semibold text-purple-200 cursor-pointer truncate"
                        >
                          {t.stealTechOp}
                        </button>
                        <button
                          type="button"
                          data-testid="blackop-coup-btn"
                          disabled={player.treasury < 32 || player.diplomacyPoints < 2}
                          onClick={() => onBlackOp(inspected.id, 'coup')}
                          className="py-1 px-1.5 rounded border border-rose-400/50 bg-[#2a1019] hover:bg-[#3a1622] disabled:opacity-40 text-[10px] font-bold text-rose-200 cursor-pointer truncate"
                        >
                          {t.coupOp}
                        </button>
                      </div>

                      <div className="pt-1 border-t border-slate-800/80 space-y-1">
                        <input
                          type="text"
                          value={graffitiDraft}
                          onChange={(e) => setGraffitiDraft(e.target.value)}
                          maxLength={28}
                          placeholder={getCountryGraffitiSlogan(player.id, player.displayName)}
                          aria-label="Custom Graffiti Slogan"
                          className="w-full rounded border border-slate-700 bg-[#0b0e14] px-2 py-1 text-[10.5px] text-pink-200 placeholder:text-slate-500 focus:border-pink-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          data-testid="covert-graffiti-btn"
                          disabled={player.treasury < 14 || player.diplomacyPoints < 1}
                          onClick={() =>
                            onBlackOp(inspected.id, 'graffiti_vandalism', {
                              targetProvinceId: inspectedCapital?.id,
                              customSlogan: graffitiDraft.trim() || undefined,
                            })
                          }
                          className="w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded border border-pink-500/50 bg-[#281122] hover:bg-[#381630] disabled:opacity-40 text-[10.5px] font-bold text-pink-200 cursor-pointer"
                        >
                          <SprayCan size={11} />
                          <span>{t.graffitiMissionBtn} (14 PLN · 1 DP)</span>
                        </button>
                      </div>
                    </div>

                    {playerHasSilo && inspectedCapital && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onStrategicStrike(inspectedCapital.id, false)}
                          className="flex items-center justify-center gap-1 py-1.5 rounded border border-orange-500/50 bg-[#29170b] text-[10.5px] font-bold text-orange-200 cursor-pointer"
                        >
                          <Crosshair size={11} />
                          <span className="truncate">{t.strategicStrikeOp}</span>
                        </button>
                        <button
                          type="button"
                          disabled={player.nuclearWarheads < 1}
                          onClick={() => onStrategicStrike(inspectedCapital.id, true)}
                          className="flex items-center justify-center gap-1 py-1.5 rounded border border-rose-500/60 bg-[#3a1016] disabled:opacity-40 text-[10.5px] font-bold text-rose-200 cursor-pointer"
                        >
                          <Radiation size={11} />
                          <span className="truncate">{t.nuclearStrikeOp} ({player.nuclearWarheads})</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {player && onDeclareWarOnAll && (
                  <div className="rounded-lg border border-rose-500/35 bg-[#1b0c10] p-2.5">
                    {!confirmWarAll ? (
                      <button
                        type="button"
                        data-testid="declare-war-all-btn"
                        onClick={() => setConfirmWarAll(true)}
                        className="w-full py-1.5 px-2 rounded border border-rose-500/60 bg-[#7f1d1d] hover:bg-[#991b1b] text-[10.5px] font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Swords size={12} />
                        <span className="truncate">
                          {t.declareWarOnAllBtn} ({getWarAllTargetLabel(state.scenarioId, lang)})
                        </span>
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          data-testid="confirm-war-all-btn"
                          onClick={() => {
                            setConfirmWarAll(false);
                            onDeclareWarOnAll();
                          }}
                          className="py-1.5 px-2 rounded bg-rose-600 hover:bg-rose-500 text-[10.5px] font-extrabold text-white cursor-pointer"
                        >
                          CONFIRM ALL WAR
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmWarAll(false)}
                          className="py-1.5 px-2 rounded border border-slate-700 bg-[#141923] text-[10.5px] font-bold text-slate-300 cursor-pointer"
                        >
                          {t.close}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. GOVERNMENT, 5 NATIONAL LAWS, LEGACY, ANCIENT FAITHS, HISTORIC EMPIRES & WORLD COUNCIL */}
        {activeDrawer === 'government' && player && (
          <div className="space-y-3">
            {onOpenCustomizeLive && (
              <button
                type="button"
                data-testid="customize-nation-live-btn"
                onClick={onOpenCustomizeLive}
                className="w-full py-2 px-3 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-extrabold text-amber-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Crown size={14} />
                <span>{t.customizeNationTab}</span>
              </button>
            )}
            {/* 5 National Laws */}
            {onSetNationalLaw && (
              <div data-testid="national-laws-panel" className="rounded-lg border border-sky-500/35 bg-sky-950/25 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[10.5px] font-bold uppercase text-sky-300">
                  <span className="flex items-center gap-1.5">
                    <Scale size={12} /> {t.lawsTab}
                  </span>
                  <span className="text-[10px] font-mono-num text-amber-300">10 PLN / change</span>
                </div>
                {LAW_GROUPS.map((grp) => {
                  const cur = player.laws?.[grp.key] ?? grp.options[0].id;
                  return (
                    <div key={grp.key} className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-300">{grp.label}</div>
                      <div className="flex flex-wrap gap-1">
                        {grp.options.map((opt) => {
                          const active = cur === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`law-${grp.key}-${opt.id}`}
                              disabled={active || player.treasury < 10}
                              onClick={() => onSetNationalLaw(grp.key, opt.id)}
                              className={`px-2 py-0.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                                active
                                  ? 'border-sky-400 bg-sky-400 text-slate-950 cursor-default'
                                  : 'border-slate-700 bg-slate-950/80 text-slate-300 hover:border-sky-400 disabled:opacity-40'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Civilization Legacy Points & Perks */}
            <div data-testid="legacy-perks-panel" className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase text-amber-300">
                <span className="flex items-center gap-1.5">
                  <Star size={12} /> Civilization Legacy
                </span>
                <span className="font-mono-num text-white">{player.legacyPoints ?? 0} LP</span>
              </div>
              <div className="space-y-1.5">
                {CIVILIZATION_LEGACY_PERKS.map((perk) => {
                  const unlocked = player.unlockedLegacyPerks?.includes(perk.id);
                  return (
                    <div key={perk.id} className="flex items-center justify-between gap-2 text-[10.5px] rounded border border-slate-800/80 bg-slate-950/75 px-2 py-1.5">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{loc(perk.name, lang)}</div>
                        <div className="text-[10px] text-emerald-300 truncate">{loc(perk.effect, lang)}</div>
                      </div>
                      {unlocked ? (
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      ) : (
                        onUnlockLegacyPerk && (
                          <button
                            type="button"
                            disabled={(player.legacyPoints ?? 0) < perk.costLegacy}
                            onClick={() => onUnlockLegacyPerk(perk.id)}
                            className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                          >
                            {perk.costLegacy} LP
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Resurrect Ancient Faiths */}
            {onResurrectFaith && (
              <div className="rounded-lg border border-purple-500/35 bg-purple-950/25 p-2.5 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Sparkles size={12} /> Resurrect Ancient Faiths
                </div>
                {ANCIENT_FAITH_DECISIONS.map((dec) => {
                  const active = player.resurrectedFaithId === dec.religionId;
                  return (
                    <div key={dec.religionId} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0 text-[10.5px]">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{loc(dec.name, lang)}</div>
                        <div className="text-[9.5px] text-purple-200">{loc(dec.bonusText, lang)}</div>
                      </div>
                      {active ? (
                        <span className="text-[10px] font-bold text-emerald-400 shrink-0">ACTIVE</span>
                      ) : (
                        <button
                          type="button"
                          disabled={player.treasury < dec.costPln || player.diplomacyPoints < dec.costDp}
                          onClick={() => onResurrectFaith(dec.religionId)}
                          className="px-2 py-1 rounded bg-purple-500 hover:bg-purple-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          {dec.costPln}P · {dec.costDp}D
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Reform Historic Empires */}
            {onReformEmpire && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2.5 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                  <Crown size={12} /> Reform Historic Empires
                </div>
                {REFORMABLE_EMPIRES.map((emp) => {
                  const active = player.reformedEmpireId === emp.id;
                  const ownedCount = Object.values(state.provinces).filter((p) => p.ownerId === player.id).length;
                  const provsOk = ownedCount >= emp.requiredProvincesOwned;
                  return (
                    <div key={emp.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0 text-[10.5px]">
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{loc(emp.name, lang)}</div>
                        <div className="text-[9.5px] text-amber-200">
                          {loc(emp.bonusText, lang)} ({ownedCount}/{emp.requiredProvincesOwned} prov.)
                        </div>
                      </div>
                      {active ? (
                        <span className="text-[10px] font-bold text-amber-400 shrink-0">PROCLAIMED</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!provsOk || player.treasury < emp.costPln || player.diplomacyPoints < emp.costDp}
                          onClick={() => onReformEmpire(emp.id)}
                          className="px-2 py-1 rounded bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          {emp.costPln}P · {emp.costDp}D
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Briefcase size={12} /> Cabinet of Ministers
              </div>
              {ROLES.map((roleObj) => {
                const currentId = player.cabinet[roleObj.id];
                const candidates = CABINET_MINISTERS.filter((m) => m.role === roleObj.id);
                return (
                  <div key={roleObj.id} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase text-amber-300">{roleObj.label[lk]}</div>
                    {candidates.map((cand) => {
                      const active = currentId === cand.id;
                      return (
                        <div key={cand.id} className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{loc(cand.name, lang)}</div>
                            <div className="text-[10px] text-emerald-300">{loc(cand.bonusText, lang)}</div>
                          </div>
                          {active ? (
                            <span className="text-[10px] font-bold text-emerald-400 shrink-0">ACTIVE</span>
                          ) : (
                            <button
                              type="button"
                              disabled={player.treasury < 8}
                              onClick={() => onAppointMinister(roleObj.id, cand.id)}
                              className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                            >
                              8 PLN
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                <Scale size={12} /> Ideology · Next Election Day {player.nextElectionDay}
              </div>
              {IDEOLOGIES.map((idg) => {
                const active = player.ideology === idg.id;
                return (
                  <div key={idg.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60 last:border-0">
                    <div>
                      <div className="font-bold text-white text-[11px]">{IDEOLOGY_NAMES[lang][idg.id]}</div>
                      <div className="text-[10px] text-slate-400">{idg.desc[lk]}</div>
                    </div>
                    {active ? (
                      <CheckCircle2 size={14} className="text-amber-400 shrink-0" />
                    ) : (
                      <button
                        type="button"
                        disabled={player.treasury < 15}
                        onClick={() => onChangeIdeology(idg.id)}
                        className="px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        15 PLN
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-sky-500/35 bg-sky-500/10 p-3 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-sky-300">
                <span>World Council</span>
                <span className="font-mono-num">
                  YES {state.worldCouncil.yesVotes} · NO {state.worldCouncil.noVotes}
                </span>
              </div>
              <div className="font-bold text-white text-xs">{loc(activeRes.title, lang)}</div>
              <div className="text-[11px] text-slate-300">{loc(activeRes.description, lang)}</div>
              {state.worldCouncil.playerVoted ? (
                <div className="text-[11px] font-bold text-emerald-300">
                  ✓ Vote Cast: {state.worldCouncil.playerVoted.toUpperCase()}
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onVoteCouncil('yes')}
                    className="flex-1 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                  >
                    Vote YES
                  </button>
                  <button
                    type="button"
                    onClick={() => onVoteCouncil('no')}
                    className="flex-1 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Vote NO
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
