import {
  CABINET_MINISTERS,
  COMMODITY_BASE_PRICES,
  MEGAPROJECTS,
  SPACE_OCEAN_NODES,
  STRATEGIC_STRAITS,
  WORLD_COUNCIL_RESOLUTIONS,
} from '../data/spaceSectors';
import {
  TECH_NODE_MAP,
  canUnlockTechNode,
  planTechResearchPath,
} from '../data/techTree';
import {
  NPT_NON_NUCLEAR_SIGNATORIES,
  SCENARIOS,
  getDifficultyConfig,
  getUnitSpec,
  isHardcoreGeopolitics,
  resolveCountryBlocForContinents,
  resolveCountryBlocForPlanetaryWorlds,
  resolveCountryBlocForWorldUnions,
} from '../data/scenarios';
import {
  ANCIENT_FAITH_DECISIONS,
  CIVILIZATION_LEGACY_PERKS,
  REFORMABLE_EMPIRES,
  generateGeneralForCountry,
  getCountryDemographics,
  getCountryGraffitiSlogan,
} from '../data/leadersAndDemographics';
import { generateAiOrdersAndActions, runAutoPilotCommand } from './ai';
import {
  addUnits,
  computeCountrySummaries,
  getNationalLawBonuses,
  getTotalUnits,
  resolveProvinceBattle,
  scaleUnits,
  splitUnitsByRatio,
  subtractUnits,
} from './combat';
import { createIsolatedWorldMapData, projectLonLat } from './mapGen';
import { clampSandboxAreaKm2, formatAreaKm2 } from './format';
import { getActiveModBonuses } from './mods';
import { loc } from '../i18n/translations';
import { createUniqueId } from './id';
import type {
  AiAggressiveness,
  AiSpeechBubble,
  AirliftOrderVisual,
  ArmyOrder,
  BattleEvent,
  BlackOpType,
  BreakingNewsItem,
  BudgetSliders,
  BuildingType,
  ChronicleEntry,
  CommanderRankId,
  CommodityId,
  CommunityMod,
  ContinentModelId,
  CountryState,
  CustomNationConfig,
  CustomScenarioConfig,
  CustomUnitBlueprint,
  CustomUnitCategory,
  DifficultyId,
  FlagPattern,
  GameMode,
  GameNotification,
  GameState,
  IdeologyId,
  Language,
  LoanRecord,
  MapPulseEvent,
  MegaprojectId,
  MilitaryGeneral,
  MinisterRole,
  MissileStrikeVisual,
  NationalLaws,
  OrbitalExplosionVisual,
  PeaceTreatyDraft,
  PendingRandomEvent,
  ProvinceScaleMode,
  ProvinceState,
  ReligionId,
  ScenarioId,
  StraitBlockadeId,
  SupplyConvoyVisual,
  TechNodeId,
  TradeLogEntry,
  UiMode,
  UnitBreakdown,
  UnitType,
  WeatherKind,
} from './types';
export type { BlackOpType };
import {
  WEATHER_EFFECTS,
  computeProvinceTemperatureC,
  computeProvinceWeather,
  generateWaterAlerts,
  getExtremeClimateAttrition,
  getSeasonFromMonth,
} from './weather';

export const DEFAULT_NATIONAL_LAWS: NationalLaws = {
  conscription: 'volunteer',
  economy: 'mixed',
  trade: 'mercantile',
  press: 'free_press',
  spaceFunding: 'standard',
};

export const BUILDING_COSTS: Record<BuildingType, number> = {
  factory: 22,
  workshop: 14,
  farm: 18,
  barracks: 20,
  port: 24,
  fort: 26,
  castle: 34,
  university: 28,
  library: 16,
  railway: 20,
  coastal_defense: 25,
  airbase: 36,
  armory: 26,
  nuclear_reactor: 52,
  missile_silo: 44,
  spaceport: 65,
};

export function getCommanderRankForLevel(level: number): CommanderRankId {
  if (level >= 22) return 'galactic_sovereign';
  if (level >= 15) return 'world_emperor';
  if (level >= 10) return 'field_marshal';
  if (level >= 6) return 'general';
  if (level >= 3) return 'tactician';
  return 'cadet';
}

function pushBreakingNews(
  list: BreakingNewsItem[] | undefined,
  category: BreakingNewsItem['category'],
  headline: string,
  state: Pick<GameState, 'year' | 'monthIndex'>,
): BreakingNewsItem[] {
  const item: BreakingNewsItem = {
    id: createUniqueId('bnews'),
    category,
    headline,
    year: state.year,
    monthIndex: state.monthIndex,
    createdAt: Date.now(),
  };
  return [item, ...(list ?? [])].slice(0, 12);
}

export function getWarAllTargetLabel(scenarioId: ScenarioId, lang: Language = 'en'): string {
  if (scenarioId === 'planetary_worlds') {
    if (lang === 'pl') return 'WSZYSTKIM Planetom';
    if (lang === 'de') return 'ALLEN Planeten';
    if (lang === 'fr') return 'TOUTES les Planètes';
    if (lang === 'es') return 'TODOS los Planetas';
    return 'ALL Planets';
  }
  if (scenarioId === 'battle_of_continents') {
    if (lang === 'pl') return 'WSZYSTKIM Kontynentom';
    if (lang === 'de') return 'ALLEN Kontinenten';
    if (lang === 'fr') return 'TOUS les Continents';
    if (lang === 'es') return 'TODOS los Continentes';
    return 'ALL Continents';
  }
  if (scenarioId === 'world_unions') {
    if (lang === 'pl') return 'WSZYSTKIM Uniom';
    if (lang === 'de') return 'ALLEN Unionen';
    if (lang === 'fr') return 'TOUTES les Unions';
    if (lang === 'es') return 'TODAS las Uniones';
    return 'ALL Unions';
  }
  if (lang === 'pl') return 'WSZYSTKIM Państwom';
  if (lang === 'de') return 'ALLEN Ländern';
  if (lang === 'fr') return 'TOUS les Pays';
  if (lang === 'es') return 'TODOS los Países';
  return 'ALL Countries';
}

export function grantCommanderXp(state: GameState, rawAmount: number, reason: string): GameState {
  if (rawAmount <= 0 || state.gameMode === 'bot_spectator') return state;
  const player = state.countries[state.playerCountryId];
  const mult = player?.unlockedLegacyPerks?.includes('leg_orbital_ambition') ? 1.5 : 1.0;
  const amount = Math.max(1, Math.round(rawAmount * mult));
  const nextXp = (state.commanderXp ?? 0) + amount;
  const nextLevel = Math.max(1, Math.floor(Math.sqrt(nextXp / 55)) + 1);
  const nextRank = getCommanderRankForLevel(nextLevel);
  const now = Date.now();
  const popup = {
    id: createUniqueId('xp'),
    amount,
    reason,
    createdAt: now,
  };
  return {
    ...state,
    commanderXp: nextXp,
    commanderLevel: nextLevel,
    commanderRankId: nextRank,
    xpPopups: [popup, ...(state.xpPopups ?? [])].slice(0, 8),
  };
}

function triggerArticle5AndBreakPacts(
  state: GameState,
  countries: Record<string, CountryState>,
  aggressorId: string,
  defenderId: string,
  lang: Language,
  chronicle: ChronicleEntry[],
  notifications: GameNotification[],
): void {
  const agg = countries[aggressorId];
  const def = countries[defenderId];
  if (!agg || !def) return;

  const hardcore = isHardcoreGeopolitics(state.difficulty, state.uiMode);
  const natoActive = state.natoArticle5Enabled !== false;
  if (!hardcore && !natoActive) return;

  if (hardcore) {
    agg.stability = Math.max(15, agg.stability - 25);
  }
  agg.relations = { ...agg.relations, [defenderId]: -100 };
  def.relations = { ...def.relations, [aggressorId]: -100 };

  if (!natoActive && !hardcore) return;

  const calledAllies: string[] = [];
  const calledCstoAllies: string[] = [];
  for (const allyId of def.allies) {
    if (allyId === aggressorId || allyId === defenderId) continue;
    const ally = countries[allyId];
    if (!ally || ally.eliminated) continue;

    // Separate bilateral CSTO (Russia <-> Belarus) from NATO Article 5 so attacking Belarus
    // never blindly drags Russia in when Russia is already tied down at war or constrained.
    const isCstoPair =
      (defenderId === '112' && allyId === '643') || (defenderId === '643' && allyId === '112');
    if (isCstoPair) {
      const cstoCanIntervene =
        !state.peacefulStartEnabled &&
        ally.atWarWith.length === 0 &&
        ally.stability >= 75 &&
        (ally.truceWith?.[aggressorId] ?? 0) === 0;
      if (!cstoCanIntervene) {
        chronicle.unshift({
          id: createUniqueId(`chr_csto_hold_${state.totalDays}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'event',
          title: lang === 'pl' ? 'Wstrzemięźliwość OUBZ (CSTO)' : 'CSTO Pact Held Back',
          detail:
            lang === 'pl'
              ? `${ally.displayName} nie otwiera nowego frontu po ataku na ${def.displayName}.`
              : `${ally.displayName} declined automatic CSTO escalation over ${def.displayName}.`,
          countryIds: [allyId, defenderId],
        });
        continue;
      }
      calledCstoAllies.push(ally.displayName);
    } else {
      calledAllies.push(ally.displayName);
    }

    if (!ally.atWarWith.includes(aggressorId)) {
      ally.atWarWith = [...ally.atWarWith, aggressorId];
    }
    if (!agg.atWarWith.includes(allyId)) {
      agg.atWarWith = [...agg.atWarWith, allyId];
    }
    ally.allies = ally.allies.filter((id) => id !== aggressorId);
    agg.allies = agg.allies.filter((id) => id !== allyId);
    const nextNapAlly = { ...ally.nonAggressionWith };
    delete nextNapAlly[aggressorId];
    ally.nonAggressionWith = nextNapAlly;
    const nextNapAgg = { ...agg.nonAggressionWith };
    delete nextNapAgg[allyId];
    agg.nonAggressionWith = nextNapAgg;
  }

  if (calledAllies.length > 0) {
    const now = Date.now();
    const msg =
      lang === 'pl'
        ? `Artykuł 5! Sojusznicy ${def.displayName} (${calledAllies.slice(0, 3).join(', ')}) przystąpili do wojny!`
        : `Article 5 Collective Defense! ${def.displayName}'s allies (${calledAllies.slice(0, 3).join(', ')}) joined the war!`;
    notifications.unshift({
      id: createUniqueId('notif_art5'),
      type: 'war',
      title: lang === 'pl' ? 'Obrona Zbiorowa (Art. 5)' : 'Article 5 Coalition Activated',
      message: msg,
      createdAt: now,
    });
    chronicle.unshift({
      id: createUniqueId(`chr_art5_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'war',
      title: lang === 'pl' ? 'Sojusz Art. 5 Aktywowany' : 'Article 5 Collective Defense',
      detail: msg,
      countryIds: [aggressorId, defenderId],
    });
  }

  if (calledCstoAllies.length > 0) {
    const now = Date.now();
    const msg =
      lang === 'pl'
        ? `Pakt OUBZ (CSTO)! ${calledCstoAllies.join(', ')} wsparł militarnie ${def.displayName}!`
        : `CSTO Mutual Defense! ${calledCstoAllies.join(', ')} intervened to defend ${def.displayName}!`;
    notifications.unshift({
      id: createUniqueId('notif_csto'),
      type: 'war',
      title: lang === 'pl' ? 'Pakt OUBZ (CSTO)' : 'CSTO Mutual Defense Pact',
      message: msg,
      createdAt: now,
    });
    chronicle.unshift({
      id: createUniqueId(`chr_csto_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'war',
      title: lang === 'pl' ? 'Interwencja OUBZ (CSTO)' : 'CSTO Defensive Pact',
      detail: msg,
      countryIds: [aggressorId, defenderId],
    });
  }
}

interface EventTemplate {
  id: string;
  isClimateEvent?: boolean;
  title: Record<'en' | 'pl', string>;
  description: Record<'en' | 'pl', string>;
  choices: Array<{
    id: string;
    label: Record<'en' | 'pl', string>;
    treasuryDelta?: number;
    stabilityDelta?: number;
    manpowerDelta?: number;
    researchDelta?: number;
    goldenAgeDays?: number;
    climateDelta?: number;
    provinceEconomyDelta?: number;
    weatherShift?: WeatherKind;
  }>;
}

const RANDOM_EVENTS_POOL: EventTemplate[] = [
  {
    id: 'boom',
    title: { en: 'Industrial Boom', pl: 'Boom Przemysłowy' },
    description: {
      en: 'New strategic investments accelerate your economy and treasury.',
      pl: 'Nowe inwestycje strategiczne przyspieszają wzrost gospodarki i skarbca.',
    },
    choices: [
      {
        id: 'tax_boost',
        label: { en: 'Fund Treasury (+24 PLN)', pl: 'Zasil Skarbiec (+24 PLN)' },
        treasuryDelta: 24,
      },
      {
        id: 'tech_grant',
        label: { en: 'Research Grant (+22 RP, +3% Stab.)', pl: 'Grant Badawczy (+22 PB, +3% Stab.)' },
        researchDelta: 22,
        stabilityDelta: 3,
      },
    ],
  },
  {
    id: 'golden_renaissance',
    title: { en: 'Scientific & Cultural Golden Age', pl: 'Złoty Wiek Nauki i Gospodarki' },
    description: {
      en: 'Citizen optimism and breakthroughs spark a national Golden Age.',
      pl: 'Optymizm obywateli i przełomy technologiczne otwierają Złoty Wiek.',
    },
    choices: [
      {
        id: 'proclaim_golden',
        label: { en: 'Proclaim Golden Age (90 days, +20% Eco)', pl: 'Ogłoś Złoty Wiek (90 dni, +20% Gosp.)' },
        goldenAgeDays: 90,
        stabilityDelta: 4,
      },
      {
        id: 'enlist',
        label: { en: 'Volunteer Surge (+15,000 Manpower)', pl: 'Fala Ochotników (+15 000 Zasobów)' },
        manpowerDelta: 15000,
      },
    ],
  },
  {
    id: 'diplomatic_summit',
    title: { en: 'APEX Technology Summit', pl: 'Szczyt Technologiczny APEX' },
    description: {
      en: 'An international innovation summit opens access to modern logistics.',
      pl: 'Międzynarodowe targi innowacji otwierają dostęp do nowej logistyki.',
    },
    choices: [
      {
        id: 'invest_rd',
        label: { en: 'Modernize R&D (-10 PLN, +32 RP)', pl: 'Modernizacja B+R (-10 PLN, +32 PB)' },
        treasuryDelta: -10,
        researchDelta: 32,
      },
      {
        id: 'trade_fair',
        label: { en: 'Trade Fair (+18 PLN, +6,000 Manpower)', pl: 'Targi Handlowe (+18 PLN, +6 000 Zasobów)' },
        treasuryDelta: 18,
        manpowerDelta: 6000,
      },
    ],
  },
  {
    id: 'harvest_crisis',
    title: { en: 'Global Market Volatility', pl: 'Wahania Rynkowe' },
    description: {
      en: 'Commodity market turbulence calls for decisive government action.',
      pl: 'Zawirowania na rynkach surowców wymagają interwencji rządu.',
    },
    choices: [
      {
        id: 'subsidize',
        label: { en: 'Relief Package (-12 PLN, +6% Stab.)', pl: 'Pakiet Osłonowy (-12 PLN, +6% Stab.)' },
        treasuryDelta: -12,
        stabilityDelta: 6,
      },
      {
        id: 'austerity',
        label: { en: 'Emergency Reserve (+12 PLN, -4% Stab.)', pl: 'Rezerwa Kryzysowa (+12 PLN, -4% Stab.)' },
        treasuryDelta: 12,
        stabilityDelta: -4,
      },
    ],
  },
];

const CLIMATE_EVENTS_POOL: EventTemplate[] = [
  {
    id: 'coastal_surge',
    isClimateEvent: true,
    title: { en: 'Climate Shock: Coastal Storm Surge', pl: 'Szok Klimatyczny: Sztormowe Wezbranie' },
    description: {
      en: 'Rising sea levels and warm ocean currents batter coastal logistics in {PROV}.',
      pl: 'Podnoszący się poziom mórz i gwałtowne prądy zagrażają infrastrukturze w prowincji {PROV}.',
    },
    choices: [
      {
        id: 'seawall',
        label: { en: 'Build Tide Barriers (-14 PLN, -4 Warming, +0.4 Eco)', pl: 'Zbuduj Wały (-14 PLN, -4 Ociepl., +0.4 Gosp.)' },
        treasuryDelta: -14,
        climateDelta: -4,
        provinceEconomyDelta: 0.4,
        weatherShift: 'rain',
      },
      {
        id: 'evacuate_coast',
        label: { en: 'Emergency Evacuation (+4 Warming, -0.5 Eco)', pl: 'Ewakuacja doraźna (+4 Ociepl., -0.5 Gosp.)' },
        climateDelta: 4,
        provinceEconomyDelta: -0.5,
        stabilityDelta: -2,
        weatherShift: 'rain',
      },
    ],
  },
  {
    id: 'mega_drought',
    isClimateEvent: true,
    title: { en: 'Climate Shock: Continental Heatwave & Drought', pl: 'Szok Klimatyczny: Susza Kontynentalna' },
    description: {
      en: 'Severe thermal anomalies strain water supply and harvests across {PROV}.',
      pl: 'Fala upałów i suszy uderza w plony oraz logistykę w prowincji {PROV}.',
    },
    choices: [
      {
        id: 'agri_desal',
        label: { en: 'Smart Irrigation Grid (-12 PLN, -3 Warming, +18 RP)', pl: 'Sieć Nawadniania (-12 PLN, -3 Ociepl., +18 PB)' },
        treasuryDelta: -12,
        climateDelta: -3,
        researchDelta: 18,
        weatherShift: 'sunny',
      },
      {
        id: 'ration_grain',
        label: { en: 'Coal Peaker Override (+10 PLN, +5 Warming, -0.4 Eco)', pl: 'Awaryjne Elektrownie (+10 PLN, +5 Ociepl., -0.4 Gosp.)' },
        treasuryDelta: 10,
        climateDelta: 5,
        provinceEconomyDelta: -0.4,
        weatherShift: 'fog',
      },
    ],
  },
  {
    id: 'clean_fusion_pact',
    isClimateEvent: true,
    title: { en: 'Green Grid Transition Initiative', pl: 'Inicjatywa Czystej Transformacji Energii' },
    description: {
      en: 'Scientists in {PROV} propose zero-carbon industrial retrofits to cool planetary warming.',
      pl: 'Inżynierowie z prowincji {PROV} proponują dekarbonizację przemysłu i obniżenie emisji.',
    },
    choices: [
      {
        id: 'fund_clean',
        label: { en: 'Deploy Zero-Carbon Grid (-15 PLN, -7 Warming, +24 RP)', pl: 'Wdróż Czystą Sieć (-15 PLN, -7 Ociepl., +24 PB)' },
        treasuryDelta: -15,
        climateDelta: -7,
        researchDelta: 24,
        provinceEconomyDelta: 0.6,
      },
      {
        id: 'heavy_industry',
        label: { en: 'Expand Heavy Industry (+20 PLN, +6 Warming)', pl: 'Rozbuduj Przemysł Ciężki (+20 PLN, +6 Ociepl.)' },
        treasuryDelta: 20,
        climateDelta: 6,
      },
    ],
  },
];

function buildPendingEvent(
  turn: number,
  lang: Language,
  targetProvince?: ProvinceState,
  forceClimate = false,
): PendingRandomEvent {
  const useClimate = forceClimate || (Boolean(targetProvince) && turn % 2 === 0);
  const pool = useClimate ? CLIMATE_EVENTS_POOL : RANDOM_EVENTS_POOL;
  const tpl = pool[((turn / 3) | 0) % pool.length];
  const lk: 'en' | 'pl' = lang === 'en' ? 'en' : 'pl';
  const provName = targetProvince?.name ?? 'Capital Sector';
  return {
    id: `${tpl.id}_${turn}`,
    title: tpl.title[lk],
    description: tpl.description[lk].replace('{PROV}', provName),
    isClimateEvent: Boolean(tpl.isClimateEvent),
    targetProvinceId: tpl.isClimateEvent ? targetProvince?.id : undefined,
    targetProvinceName: tpl.isClimateEvent ? provName : undefined,
    choices: tpl.choices.map((c) => ({
      id: c.id,
      label: c.label[lk],
      treasuryDelta: c.treasuryDelta,
      stabilityDelta: c.stabilityDelta,
      manpowerDelta: c.manpowerDelta,
      researchDelta: c.researchDelta,
      goldenAgeDays: c.goldenAgeDays,
      climateDelta: c.climateDelta,
      provinceEconomyDelta: c.provinceEconomyDelta,
      weatherShift: c.weatherShift,
    })),
  };
}

export interface NewGameV4Options {
  aiAggressiveness?: AiAggressiveness;
  uiMode?: UiMode;
  peacefulStartEnabled?: boolean;
  natoArticle5Enabled?: boolean;
  customNation?: CustomNationConfig | null;
  activeMods?: CommunityMod[];
  provinceScaleMode?: ProvinceScaleMode;
  continentModelId?: ContinentModelId;
  quietCornerAlerts?: boolean;
  openingWarTargetId?: string;
}

export function createNewGame(
  scenarioId: ScenarioId,
  playerCountryId: string,
  difficultyOrLang: DifficultyId | Language = 'normal',
  langArg: Language = 'en',
  gameMode: GameMode = 'player',
  customScenario?: CustomScenarioConfig | null,
  v4Options?: NewGameV4Options,
): GameState {
  const isLangArg =
    difficultyOrLang === 'pl' ||
    difficultyOrLang === 'en' ||
    difficultyOrLang === 'szl' ||
    difficultyOrLang === 'csb' ||
    difficultyOrLang === 'de' ||
    difficultyOrLang === 'uk' ||
    difficultyOrLang === 'fr' ||
    difficultyOrLang === 'es';
  const difficulty: DifficultyId = isLangArg ? 'normal' : difficultyOrLang;
  const lang: Language = isLangArg ? difficultyOrLang : langArg;
  const customNation = gameMode === 'player' ? v4Options?.customNation ?? null : null;
  const aiAggressiveness: AiAggressiveness = v4Options?.aiAggressiveness ?? 'normal';
  const uiMode: UiMode = v4Options?.uiMode ?? 'extended';
  const peacefulStartEnabled = v4Options?.peacefulStartEnabled ?? true;
  const natoArticle5Enabled = v4Options?.natoArticle5Enabled ?? true;
  const provinceScaleMode: ProvinceScaleMode = v4Options?.provinceScaleMode ?? 'standard';
  const continentModelId: ContinentModelId = v4Options?.continentModelId ?? '7_continents';
  const quietCornerAlerts = v4Options?.quietCornerAlerts ?? true;
  const openingWarTargetId = v4Options?.openingWarTargetId;

  const mapData = createIsolatedWorldMapData();
  const scenario = SCENARIOS[scenarioId];
  const resolvedStartYear =
    customScenario?.customStartYear !== undefined
      ? Math.max(-5000, Math.min(999999, Math.round(customScenario.customStartYear)))
      : scenario.startYear;
  const diffConfig = getDifficultyConfig(difficulty);
  const initialSeason = getSeasonFromMonth(scenario.startMonthIndex);

  const resolveBlocForOrig = (origId: string, centroidX?: number) => {
    if (scenarioId === 'world_unions') return resolveCountryBlocForWorldUnions(origId, centroidX);
    if (scenarioId === 'battle_of_continents') return resolveCountryBlocForContinents(origId, continentModelId, centroidX);
    if (scenarioId === 'planetary_worlds') return resolveCountryBlocForPlanetaryWorlds(origId);
    return null;
  };

  const remappedPlayerBloc =
    gameMode === 'player' && !customNation ? resolveBlocForOrig(playerCountryId) : null;
  const effectivePlayerId =
    gameMode === 'bot_spectator'
      ? '__SPECTATOR__'
      : customNation
      ? customNation.id
      : remappedPlayerBloc?.targetCountryId ?? playerCountryId;

  const countries: Record<string, CountryState> = {};
  const provinces: Record<string, ProvinceState> = {};
  const blocByTargetId: Record<string, NonNullable<ReturnType<typeof resolveBlocForOrig>>> = {};
  for (const geom of mapData.provinces) {
    const bloc = resolveBlocForOrig(geom.countryOrigId, geom.centroid[0]);
    if (bloc && !blocByTargetId[bloc.targetCountryId]) {
      blocByTargetId[bloc.targetCountryId] = bloc;
    }
  }
  for (const id of Object.keys(mapData.countryMetas)) {
    const bloc = resolveBlocForOrig(id);
    if (bloc && !blocByTargetId[bloc.targetCountryId]) {
      blocByTargetId[bloc.targetCountryId] = bloc;
    }
  }
  const isBlocScenario =
    scenarioId === 'world_unions' ||
    scenarioId === 'battle_of_continents' ||
    scenarioId === 'planetary_worlds';

  const ownerForOrig = (origId: string, centroidX?: number): string => {
    const bloc = resolveBlocForOrig(origId, centroidX);
    if (bloc) {
      blocByTargetId[bloc.targetCountryId] = bloc;
      return bloc.targetCountryId;
    }
    return scenario.territoryTransfers?.[origId] ?? origId;
  };

  const scaleArmyMult =
    provinceScaleMode === 'small' ? 0.85 : provinceScaleMode === 'large' ? 1.25 : 1.0;
  const scaleTreasuryMult =
    provinceScaleMode === 'small' ? 0.82 : provinceScaleMode === 'large' ? 1.3 : 1.0;

  for (const [id, meta] of Object.entries(mapData.countryMetas)) {
    const activeBloc = blocByTargetId[id];
    const absorbed = isBlocScenario
      ? !activeBloc
      : Boolean(scenario.territoryTransfers?.[id] && scenario.territoryTransfers[id] !== id);
    const isPolishUnion = scenarioId === 'ussr_vs_polish_union' && id === '616';
    const isUssrSuper = scenarioId === 'ussr_vs_polish_union' && id === '643';
    const displayName = activeBloc
      ? loc(activeBloc.name, lang)
      : isPolishUnion
      ? lang === 'pl'
        ? 'Królewski Związek Polski'
        : lang === 'de'
        ? 'Königliche Polnische Union'
        : lang === 'fr'
        ? 'Union Royale Polonaise'
        : lang === 'es'
        ? 'Unión Real Polaca'
        : 'Royal Polish Union'
      : isUssrSuper
      ? lang === 'pl'
        ? 'Związek Radziecki (ZSRR)'
        : 'USSR (Soviet Union)'
      : scenario.countryNameOverrides?.[id] ?? loc(meta.name, lang);

    const estArmy =
      (scenario.strengthOverrides?.[id] ??
        Math.round((meta.startingArmy2026 ?? 15000) * scenario.armyScale)) *
      (customScenario?.armyMultipliers?.[id] ?? 1);
    const isPlayerNation = gameMode === 'player' && id === effectivePlayerId;
    const rawTreasury =
      customScenario?.treasuryOverrides?.[id] ??
      Math.max(
        22,
        Math.round(18 + (meta.gdpFactor ?? 1) * 18 + Math.min(75, estArmy / 2800)),
      );
    const baseTreasury =
      !isPlayerNation && gameMode === 'player'
        ? Math.max(12, Math.round(rawTreasury * diffConfig.aiStartBudgetMult))
        : rawTreasury;
    const isWorldConquestPlayer = isPlayerNation && difficulty === 'world_conquest';
    const finalStartTreasury = (isWorldConquestPlayer ? Math.max(baseTreasury * 2.4, 240) : baseTreasury) * scaleTreasuryMult * (activeBloc ? 1.8 : 1.0);
    const demo = getCountryDemographics(id);

    countries[id] = {
      id: activeBloc ? activeBloc.targetCountryId : id,
      name: activeBloc ? activeBloc.name : meta.name,
      displayName,
      capitalName: activeBloc ? activeBloc.capitalName : meta.provinceNames?.[0] ?? loc(meta.name, lang),
      color: activeBloc ? activeBloc.color : meta.color,
      flag: activeBloc
        ? activeBloc.flag
        : isPolishUnion
        ? { type: 'h2', colors: ['#FFFFFF', '#DC2626'], emblemColor: '#C8A24A' }
        : meta.flag,
      treasury: Math.round(finalStartTreasury),
      manpower: Math.max(18000, Math.round(estArmy * scaleArmyMult * (isWorldConquestPlayer ? 1.8 : 0.65) * (activeBloc ? 1.6 : 1.0))),
      maxManpower: Math.max(40000, Math.round(estArmy * scaleArmyMult * (isWorldConquestPlayer ? 3.0 : 1.8) * (activeBloc ? 1.8 : 1.0))),
      researchPoints: isWorldConquestPlayer ? 75 : scenarioId === '900099' ? 120 : 25,
      stability: isWorldConquestPlayer ? 100 : 92,
      warExhaustion: 0,
      taxRate: 18,
      budgetSliders: {
        taxRate: 18,
        goodsSpending: 8,
        investmentsSpending: 6,
        researchSpending: 8,
        militarySpending: 100,
      },
      laws: { ...DEFAULT_NATIONAL_LAWS },
      loans: [],
      movementPoints: isWorldConquestPlayer ? 16 : 8,
      maxMovementPoints: isWorldConquestPlayer ? 16 : 8,
      diplomacyPoints: isWorldConquestPlayer ? 8 : 5,
      maxDiplomacyPoints: isWorldConquestPlayer ? 8 : 5,
      tech: isWorldConquestPlayer
        ? { military: 2, economy: 2, logistics: 3 }
        : scenarioId === '900099'
        ? { military: 3, economy: 3, logistics: 3 }
        : { military: 0, economy: 0, logistics: 0 },
      unlockedTechs: isWorldConquestPlayer ? ['log_supply'] : [],
      techQueue: [],
      ideology: scenarioId === '900099' || scenarioId === '2077' ? 'technocracy' : scenario.isModern ? 'democracy' : 'monarchy',
      nextElectionDay: 360,
      cabinet: { defense: null, finance: null, science: null, intelligence: null },
      stockpiles: {
        energy: 10,
        oil: 8,
        gas: 8,
        steel: 10,
        uranium: 2,
        lithium: 3,
        rare_earths: 4,
        grain: 14,
      },
      nuclearWarheads: 0,
      orbitalShieldActive: false,
      goldenAgeDaysLeft: isWorldConquestPlayer ? 120 : 0,
      megaprojects: [],
      spaceColonies: [],
      allies: [],
      atWarWith: [],
      nonAggressionWith: {},
      militaryAccessWith: [],
      truceWith: {},
      relations: {},
      guarantees: [],
      sanctionedBy: [],
      lendLeaseTo: [],
      vassalOf: null,
      vassals: [],
      vassalTributePct: 22,
      spiedUntil: 0,
      isPlayer: gameMode === 'player' && id === effectivePlayerId,
      eliminated: absorbed,
      generals: [generateGeneralForCountry(id, 'infantry', 1)],
      religion: demo.religion,
      religionAdherence: demo.adherence,
      culture: demo.culture,
      legacyPoints: 20,
      unlockedLegacyPerks: [],
      reformedEmpireId: null,
      resurrectedFaithId: null,
      unionId: activeBloc ? activeBloc.leaderId : isPolishUnion ? 'polish_union' : isUssrSuper ? 'ussr_super' : undefined,
      unionName: activeBloc ? loc(activeBloc.name, lang) : (isPolishUnion || isUssrSuper) ? displayName : undefined,
      leaderId: activeBloc?.leaderId,
      nptSignatory: scenario.isModern && NPT_NON_NUCLEAR_SIGNATORIES.has(id),
      nptWithdrawn: false,
    };
  }

  // Inject Custom Nation entry if configured
  if (customNation && customNation.provinceIds.length > 0) {
    const cId = customNation.id;
    countries[cId] = {
      id: cId,
      name: { en: customNation.name, pl: customNation.name, szl: customNation.name, csb: customNation.name },
      displayName: customNation.name,
      capitalName: customNation.capitalName,
      color: customNation.colorHex,
      flag: customNation.flag,
      treasury: 95,
      manpower: 65000,
      maxManpower: 180000,
      researchPoints: 35,
      stability: 94,
      warExhaustion: 0,
      taxRate: 18,
      budgetSliders: {
        taxRate: 18,
        goodsSpending: 8,
        investmentsSpending: 6,
        researchSpending: 8,
        militarySpending: 100,
      },
      laws: { ...DEFAULT_NATIONAL_LAWS },
      loans: [],
      movementPoints: 10,
      maxMovementPoints: 10,
      diplomacyPoints: 6,
      maxDiplomacyPoints: 6,
      tech: { military: 1, economy: 1, logistics: 1 },
      unlockedTechs: [],
      techQueue: [],
      ideology: customNation.ideology,
      nextElectionDay: 360,
      cabinet: { defense: null, finance: null, science: null, intelligence: null },
      stockpiles: {
        energy: 14,
        oil: 12,
        gas: 12,
        steel: 14,
        uranium: 4,
        lithium: 5,
        rare_earths: 6,
        grain: 18,
      },
      nuclearWarheads: 0,
      orbitalShieldActive: false,
      goldenAgeDaysLeft: 0,
      megaprojects: [],
      spaceColonies: [],
      allies: [],
      atWarWith: [],
      nonAggressionWith: {},
      militaryAccessWith: [],
      truceWith: {},
      relations: {},
      guarantees: [],
      sanctionedBy: [],
      lendLeaseTo: [],
      vassalOf: null,
      vassals: [],
      vassalTributePct: 22,
      spiedUntil: 0,
      isPlayer: true,
      eliminated: false,
      generals: [generateGeneralForCountry(cId, 'armor', 1)],
      religion: customNation.religion,
      religionAdherence: 88,
      culture: customNation.culture,
      legacyPoints: 30,
      unlockedLegacyPerks: [],
      reformedEmpireId: null,
      resurrectedFaithId: null,
    };
  }

  const customProvSet = new Set(customNation?.provinceIds ?? []);

  const provsByOwner: Record<string, typeof mapData.provinces> = {};
  for (const geom of mapData.provinces) {
    const baseOwner = ownerForOrig(geom.countryOrigId, geom.centroid[0]);
    const finalOwner =
      customNation && customProvSet.has(geom.id)
        ? customNation.id
        : customScenario?.provinceOwnerOverrides?.[geom.id] ?? baseOwner;
    if (!provsByOwner[finalOwner]) provsByOwner[finalOwner] = [];
    provsByOwner[finalOwner].push(geom);
  }

  let provIdx = 0;
  const popByOwner: Record<string, number> = {};

  for (const geom of mapData.provinces) {
    const meta = mapData.countryMetas[geom.countryOrigId];
    const baseOwner = ownerForOrig(geom.countryOrigId, geom.centroid[0]);
    const ownerId =
      customNation && customProvSet.has(geom.id)
        ? customNation.id
        : customScenario?.provinceOwnerOverrides?.[geom.id] ?? baseOwner;
    const ownerMeta = mapData.countryMetas[ownerId] ?? meta;
    const ownerProvs = provsByOwner[ownerId] ?? [geom];
    const isCapital = ownerProvs[0]?.id === geom.id;

    if (countries[ownerId]) countries[ownerId].eliminated = false;

    const baselineArmy =
      (customNation && ownerId === customNation.id
        ? Math.max(45000, customNation.provinceIds.length * 16000)
        : (scenario.strengthOverrides?.[ownerId] ??
            Math.round((ownerMeta.startingArmy2026 ?? 15000) * scenario.armyScale)) *
          (customScenario?.armyMultipliers?.[ownerId] ?? 1)) *
      (provinceScaleMode === 'small'
        ? ownerId === effectivePlayerId
          ? 0.85
          : 1.25
        : provinceScaleMode === 'large'
        ? ownerId === effectivePlayerId
          ? 1.3
          : 0.8
        : 1.0);

    const provWeight = isCapital ? 1.35 : 0.9;
    const totalWeight =
      ownerProvs.reduce((acc, _p, idx) => acc + (idx === 0 ? 1.35 : 0.9), 0) || 1;
    const provArmy = Math.max(1000, Math.round((baselineArmy * provWeight) / totalWeight));

    const units: UnitBreakdown = {};
    if (scenarioId === '900099') {
      units.infantry = Math.round(provArmy * 0.42);
      units.tanks = Math.round(provArmy * 0.16);
      units.rocket_artillery = Math.round(provArmy * 0.1);
      units.anti_air = Math.round(provArmy * 0.08);
      units.aviation = Math.round(provArmy * 0.06);
      units.orbital_mech = Math.round(provArmy * 0.12);
      units.antimatter_lance = Math.max(
        0,
        provArmy -
          (units.infantry +
            units.tanks +
            units.rocket_artillery +
            units.anti_air +
            units.aviation +
            units.orbital_mech),
      );
    } else if (scenario.isModern) {
      units.infantry = Math.round(provArmy * 0.56);
      units.tanks = Math.round(provArmy * 0.18);
      units.rocket_artillery = Math.round(provArmy * 0.11);
      units.anti_air = Math.round(provArmy * 0.08);
      units.aviation = Math.max(
        0,
        provArmy - (units.infantry + units.tanks + units.rocket_artillery + units.anti_air),
      );
    } else {
      units.infantry = Math.round(provArmy * 0.55);
      units.archers = Math.round(provArmy * 0.22);
      units.cavalry = Math.round(provArmy * 0.15);
      units.artillery = Math.max(
        0,
        provArmy - (units.infantry + units.archers + units.cavalry),
      );
    }

    const ownerProvCount = Math.max(1, ownerProvs.length);
    const ecoScale = provinceScaleMode === 'small' ? 0.88 : provinceScaleMode === 'large' ? 1.28 : 1.0;
    const baseCountryIncome = (15.0 + (ownerMeta.gdpFactor ?? 1) * 6.5) * ecoScale;
    const provEconomy = Number((baseCountryIncome / ownerProvCount).toFixed(2));
    const provArea = geom.explicitAreaKm2
      ? geom.explicitAreaKm2
      : Math.max(100, Math.round(meta.areaKm2 * geom.areaShare));
    const provPop = geom.popShare
      ? Math.max(20000, Math.round(meta.populationM * 1_000_000 * geom.popShare))
      : Math.max(20000, Math.round(meta.populationM * 1_000_000 * geom.areaShare));

    popByOwner[ownerId] = (popByOwner[ownerId] ?? 0) + provPop;

    const provWeather = computeProvinceWeather(geom.centroid, initialSeason, 1, provIdx);
    const initialWarming = scenario.isModern ? 28 : 8;
    const provTempC = computeProvinceTemperatureC({
      centroid: geom.centroid,
      season: initialSeason,
      weather: provWeather,
      globalWarmingIndex: initialWarming,
      nuclearWinterLevel: 0,
      provSeedIndex: provIdx,
      totalDays: 1,
    });
    provIdx++;

    const demo =
      customNation && ownerId === customNation.id
        ? {
            religion: customNation.religion,
            adherence: 88,
            culture: customNation.culture,
            resource: getCountryDemographics(geom.countryOrigId).resource,
          }
        : getCountryDemographics(geom.countryOrigId);

    const planetaryBloc = scenarioId === 'planetary_worlds' ? blocByTargetId[ownerId] : undefined;
    const ownerProvIdx = Math.max(0, ownerProvs.indexOf(geom));
    const resolvedProvName = planetaryBloc
      ? `${loc(planetaryBloc.name, lang).split('(')[0].trim()} · S${ownerProvIdx + 1}`
      : geom.name;

    const resolvedCapitalCity =
      customNation && ownerId === customNation.id && isCapital
        ? customNation.capitalName
        : planetaryBloc
        ? isCapital
          ? planetaryBloc.capitalName
          : undefined
        : geom.capitalCity ?? (isCapital ? meta.provinceNames?.[0] ?? loc(ownerMeta.name, lang) : undefined);

    provinces[geom.id] = {
      id: geom.id,
      countryOrigId: geom.countryOrigId,
      name: resolvedProvName,
      capitalCity: resolvedCapitalCity,
      ownerId,
      originalCountryId: geom.countryOrigId,
      areaKm2: provArea,
      population: provPop,
      economy: provEconomy,
      development: isCapital ? 2 : 1,
      happiness: 80,
      assimilationProgress: 100,
      religion: demo.religion,
      religionAdherence: demo.adherence,
      culture: demo.culture,
      resource: demo.resource,
      buildings: isCapital ? ['barracks'] : [],
      units,
      neighbors: [...(mapData.neighbors[geom.id] ?? [])],
      seaNeighbors: [...(mapData.seaNeighbors[geom.id] ?? [])],
      centroid: geom.centroid,
      isCapital,
      assimilated: true,
      weather: provWeather,
      temperatureC: provTempC,
      nuclearDevastation: 0,
      graffitiTag: null,
    };
  }

  // Link all planetary bloc capitals mutually for interplanetary fleet marches in planetary_worlds
  if (scenarioId === 'planetary_worlds') {
    const planetCapitalIds = Object.values(provinces)
      .filter((p) => p.isCapital)
      .map((p) => p.id);
    for (const srcId of planetCapitalIds) {
      const p = provinces[srcId];
      if (!p) continue;
      for (const dstId of planetCapitalIds) {
        if (dstId !== srcId && !p.seaNeighbors.includes(dstId)) {
          p.seaNeighbors.push(dstId);
        }
      }
    }
  }

  // Eliminate any country left with 0 provinces after custom scenario/nation transfers
  for (const c of Object.values(countries)) {
    if ((provsByOwner[c.id]?.length ?? 0) === 0) c.eliminated = true;
  }

  for (const [cId, pop] of Object.entries(popByOwner)) {
    const c = countries[cId];
    if (!c || c.eliminated) continue;
    const estPopManpower = Math.round(pop * 0.015);
    const estPopMax = Math.round(pop * 0.045);
    c.manpower = Math.max(c.manpower, Math.min(2_500_000, estPopManpower));
    c.maxManpower = Math.max(c.manpower * 1.5, Math.min(6_000_000, estPopMax));
  }

  // Reconcile area rounding remainder on original country's first province so total km2 is exact
  if (!customScenario && !customNation) {
    const origGroups: Record<string, ProvinceState[]> = {};
    for (const p of Object.values(provinces)) {
      if (!origGroups[p.originalCountryId]) origGroups[p.originalCountryId] = [];
      origGroups[p.originalCountryId].push(p);
    }
    for (const [origId, list] of Object.entries(origGroups)) {
      const meta = mapData.countryMetas[origId];
      if (!meta || list.length === 0) continue;
      const sum = list.reduce((acc, p) => acc + p.areaKm2, 0);
      const diff = meta.areaKm2 - sum;
      if (diff !== 0) list[0].areaKm2 += diff;
    }
  }

  const alliancesToApply = customScenario ? customScenario.alliances : scenario.initialAlliances ?? [];
  const warsToApply = customScenario ? customScenario.wars : scenario.initialWars ?? [];

  for (const [a, b] of alliancesToApply) {
    if (countries[a] && countries[b] && !countries[a].eliminated && !countries[b].eliminated) {
      if (!countries[a].allies.includes(b)) countries[a].allies.push(b);
      if (!countries[b].allies.includes(a)) countries[b].allies.push(a);
      countries[a].relations[b] = 75;
      countries[b].relations[a] = 75;
    }
  }
  for (const [a, b] of warsToApply) {
    // Respect Peaceful Start & War Acceptance toggle for non-custom scenarios involving player
    if (
      !customScenario &&
      peacefulStartEnabled &&
      gameMode === 'player' &&
      (a === effectivePlayerId || b === effectivePlayerId) &&
      openingWarTargetId !== a &&
      openingWarTargetId !== b
    ) {
      continue;
    }
    if (countries[a] && countries[b] && !countries[a].eliminated && !countries[b].eliminated) {
      if (!countries[a].atWarWith.includes(b)) countries[a].atWarWith.push(b);
      if (!countries[b].atWarWith.includes(a)) countries[b].atWarWith.push(a);
      countries[a].relations[b] = -90;
      countries[b].relations[a] = -90;
    }
  }

  for (const [a, b, relVal] of scenario.initialFriendlyRelations ?? []) {
    if (countries[a] && countries[b] && !countries[a].eliminated && !countries[b].eliminated) {
      countries[a].relations[b] = relVal;
      countries[b].relations[a] = relVal;
    }
  }

  if (
    gameMode === 'player' &&
    openingWarTargetId &&
    openingWarTargetId !== effectivePlayerId &&
    countries[effectivePlayerId] &&
    countries[openingWarTargetId] &&
    !countries[openingWarTargetId].eliminated
  ) {
    const pc = countries[effectivePlayerId];
    const tc = countries[openingWarTargetId];
    pc.allies = pc.allies.filter((id) => id !== tc.id);
    tc.allies = tc.allies.filter((id) => id !== pc.id);
    if (!pc.atWarWith.includes(tc.id)) pc.atWarWith.push(tc.id);
    if (!tc.atWarWith.includes(pc.id)) tc.atWarWith.push(pc.id);
    pc.relations[tc.id] = -100;
    tc.relations[pc.id] = -100;
  }

  const startChronicle: ChronicleEntry = {
    id: `chr_init_${scenarioId}`,
    turn: 1,
    day: 1,
    year: resolvedStartYear,
    monthIndex: scenario.startMonthIndex,
    type: 'event',
    title:
      lang === 'pl'
        ? `Początek epoki ${resolvedStartYear}`
        : `Epoch ${resolvedStartYear} Begins`,
    detail:
      gameMode === 'bot_spectator'
        ? lang === 'pl'
          ? 'Wszystkie państwa świata pod autonomicznym dowództwem AI.'
          : 'All world nations under autonomous AI command.'
        : `${countries[effectivePlayerId]?.displayName ?? ''} — ${
            lang === 'pl' ? 'kampania rozpoczęta.' : 'real-time campaign initiated.'
          }`,
    countryIds: gameMode === 'player' ? [effectivePlayerId] : [],
  };

  // VERSION 7.0: No-Oceans land bridges & Global Hegemony preset handling
  const modBonusesInit = getActiveModBonuses(v4Options?.activeMods);
  const isNoOceansActive = scenarioId === 'no_oceans' || modBonusesInit.mapPreset === 'no_oceans';
  if (isNoOceansActive) {
    for (const p of Object.values(provinces)) {
      if (p.seaNeighbors.length > 0) {
        const merged = new Set([...p.neighbors, ...p.seaNeighbors]);
        p.neighbors = Array.from(merged);
      }
    }
  }

  if (scenarioId === 'global_hegemony' && gameMode === 'player' && countries[effectivePlayerId]) {
    let keptMainCap = false;
    for (const p of Object.values(provinces)) {
      const wasCap = p.isCapital;
      if (p.ownerId === effectivePlayerId && wasCap && !keptMainCap) {
        keptMainCap = true;
        p.isCapital = true;
        p.isRegionalCapital = false;
      } else if (wasCap) {
        p.isCapital = false;
        p.isRegionalCapital = true;
      }
      p.ownerId = effectivePlayerId;
      p.assimilated = true;
      p.assimilationProgress = 100;
    }
    if (!keptMainCap) {
      const firstPlayerProv = Object.values(provinces)[0];
      if (firstPlayerProv) {
        firstPlayerProv.isCapital = true;
        firstPlayerProv.isRegionalCapital = false;
      }
    }
    for (const c of Object.values(countries)) {
      c.eliminated = c.id !== effectivePlayerId;
      c.atWarWith = [];
    }
  }

  // Track mainCapitalProvinceId and initialize Supply Network
  for (const p of Object.values(provinces)) {
    if (p.isCapital && countries[p.ownerId] && !countries[p.ownerId].mainCapitalProvinceId) {
      countries[p.ownerId].mainCapitalProvinceId = p.id;
    }
  }
  for (const c of Object.values(countries)) {
    if (!c.mainCapitalProvinceId && !c.eliminated) {
      const firstProv = Object.values(provinces).find((p) => p.ownerId === c.id);
      if (firstProv) {
        firstProv.isCapital = true;
        c.mainCapitalProvinceId = firstProv.id;
      }
    }
  }
  recomputeSupplyNetwork(provinces);

  const waterAlerts = generateWaterAlerts(provinces, initialSeason, 1);
  const initialOwnersSnapshot: Record<string, string> = {};
  for (const p of Object.values(provinces)) initialOwnersSnapshot[p.id] = p.ownerId;

  const autoPilotByDefault =
    gameMode === 'player' && (difficulty === 'auto_pilot' || difficulty === 'world_conquest');

  let initialState: GameState = {
    gameId: createUniqueId('game'),
    gameMode,
    scenarioId,
    difficulty,
    aiAggressiveness,
    uiMode,
    provinceScaleMode,
    continentModelId,
    quietCornerAlerts,
    peacefulStartEnabled,
    natoArticle5Enabled,
    eternalEmpireMode: scenarioId === 'global_hegemony',
    autoPilotEnabled: autoPilotByDefault,
    autoPilotLastAirliftAt: 0,
    autoPilotNextAirliftAt: autoPilotByDefault ? Date.now() + 5000 : 0,
    comebackTriggeredCount: 0,
    lastComebackDay: -100,
    turn: 1,
    totalDays: 1,
    day: 1,
    monthIndex: scenario.startMonthIndex,
    year: resolvedStartYear,
    season: initialSeason,
    simPaused: gameMode === 'player',
    simSpeed: 1,
    playerCountryId: effectivePlayerId,
    provinces,
    countries,
    orders: [],
    recentBattles: [],
    recentMissiles: [],
    mapPulses: [],
    airliftVisuals: [],
    graffitiVisuals: [],
    xpPopups: [],
    commanderXp: 0,
    commanderLevel: 1,
    commanderRankId: 'cadet',
    waterAlerts,
    nuclearWinterLevel: 0,
    globalWarmingIndex: scenario.isModern ? 28 : 8,
    customBlueprints: [],
    activeSatellites: [],
    blockadedStraits: {},
    worldCouncil: {
      activeResolutionId: WORLD_COUNCIL_RESOLUTIONS[0].id,
      yesVotes: 4,
      noVotes: 2,
      playerVoted: null,
      passedEffects: [],
      nextVoteDay: 60,
    },
    globalMarket: {
      prices: { ...COMMODITY_BASE_PRICES },
      trends: {
        energy: 'flat',
        oil: 'up',
        gas: 'flat',
        steel: 'flat',
        uranium: 'up',
        lithium: 'up',
        rare_earths: 'up',
        grain: 'flat',
      },
    },
    tradeLog: [],
    aiSpeechBubbles: [],
    convoyVisuals: [],
    orbitalExplosions: [],
    provinceBattleHeat: {},
    romaniaConvoyUsed: false,
    peaceReparations: [],
    timelapseSnapshots: [
      {
        totalDays: 1,
        year: resolvedStartYear,
        monthIndex: scenario.startMonthIndex,
        owners: initialOwnersSnapshot,
      },
    ],
    chronicle: [startChronicle],
    pendingEvent: null,
    pendingWarPrompt: null,
    notifications: [],
    breakingNews: [],
    outcome: 'ongoing',
    peakAreaKm2: 0,
    warsWon: 0,
    battlesFought: 0,
    customNation,
    activeMods: v4Options?.activeMods ?? [],
  };

  for (const mod of v4Options?.activeMods ?? []) {
    if (mod.status === 'approved' && mod.enabled && mod.customCountries) {
      for (const seed of mod.customCountries) {
        const injected = addSandboxCountryToState(initialState, seed, lang);
        initialState = injected.state;
      }
    }
  }

  const summaries = computeCountrySummaries(initialState);
  initialState.peakAreaKm2 = summaries[effectivePlayerId]?.areaKm2 ?? 0;

  return initialState;
}

export function recomputeSupplyNetwork(provinces: Record<string, ProvinceState>): void {
  const byOwner: Record<string, ProvinceState[]> = {};
  for (const p of Object.values(provinces)) {
    if (!byOwner[p.ownerId]) byOwner[p.ownerId] = [];
    byOwner[p.ownerId].push(p);
  }

  for (const list of Object.values(byOwner)) {
    const ownedSet = new Set(list.map((p) => p.id));
    const hasOwnedPort = list.some((p) => p.buildings.includes('port') || p.isCapital);
    const queue: string[] = [];
    const visited = new Set<string>();

    for (const p of list) {
      if (
        p.isCapital ||
        p.isRegionalCapital ||
        p.buildings.includes('port') ||
        p.buildings.includes('airbase')
      ) {
        visited.add(p.id);
        queue.push(p.id);
      }
    }

    if (queue.length === 0 && list.length > 0) {
      visited.add(list[0].id);
      queue.push(list[0].id);
    }

    let head = 0;
    while (head < queue.length) {
      const curId = queue[head++];
      const cur = provinces[curId];
      if (!cur) continue;
      for (const nId of cur.neighbors) {
        if (ownedSet.has(nId) && !visited.has(nId)) {
          visited.add(nId);
          queue.push(nId);
        }
      }
      if (hasOwnedPort && (cur.buildings.includes('port') || cur.isCapital || cur.isRegionalCapital)) {
        for (const sId of cur.seaNeighbors) {
          if (ownedSet.has(sId) && !visited.has(sId)) {
            visited.add(sId);
            queue.push(sId);
          }
        }
      }
    }

    for (const p of list) {
      if (visited.has(p.id)) {
        p.supplied = true;
        p.encircledDays = 0;
      } else {
        p.supplied = false;
        p.encircledDays = (p.encircledDays ?? 0) + 1;
      }
    }
  }
}

export function getRecruitCost(
  state: GameState,
  provinceId: string,
  unitType: UnitType,
  count: number,
): number {
  const prov = state.provinces[provinceId];
  const country = prov ? state.countries[prov.ownerId] : undefined;
  const spec = getUnitSpec(state.scenarioId, unitType);
  const barracksDiscount = prov?.buildings.includes('barracks') ? 0.8 : 1.0;
  const logisticsDiscount = Math.max(0.65, 1 - (country?.tech.logistics ?? 0) * 0.08);
  return Number(((count / 1000) * spec.costPln * barracksDiscount * logisticsDiscount).toFixed(1));
}

export function recruitUnits(
  state: GameState,
  provinceId: string,
  unitType: UnitType,
  count: number,
): { state: GameState; error?: string } {
  const prov = state.provinces[provinceId];
  if (!prov || prov.ownerId !== state.playerCountryId) {
    return { state, error: 'Province is not under your command.' };
  }
  if ((unitType === 'naval_fleet' || unitType === 'nuclear_submarines') && prov.seaNeighbors.length === 0 && !prov.buildings.includes('port')) {
    return { state, error: 'Naval Fleets & Nuclear Submarines require a coastal province or Port.' };
  }
  if (unitType === 'armored_train' && !prov.buildings.includes('railway')) {
    return { state, error: 'Armored Trains require a Strategic Railway in this province.' };
  }
  if (count < 500) {
    return { state, error: 'Minimum recruitment batch is 500 units.' };
  }
  const country = state.countries[state.playerCountryId];
  if (country.movementPoints < 1) {
    return { state, error: 'Not enough Movement Points (MP) — unpause to replenish.' };
  }
  if (country.manpower < count) {
    return {
      state,
      error: `Insufficient manpower reserves (${country.manpower.toLocaleString('en-US')}).`,
    };
  }
  const cost = getRecruitCost(state, provinceId, unitType, count);
  if (country.treasury < cost) {
    return { state, error: 'Insufficient treasury funds (PLN).' };
  }

  const nextCountry: CountryState = {
    ...country,
    treasury: Number((country.treasury - cost).toFixed(1)),
    manpower: Math.max(0, country.manpower - count),
    movementPoints: country.movementPoints - 1,
  };
  const nextProv: ProvinceState = {
    ...prov,
    units: {
      ...prov.units,
      [unitType]: (prov.units[unitType] ?? 0) + count,
    },
  };

  const now = Date.now();
  const pulse: MapPulseEvent = {
    id: createUniqueId('pulse_rec'),
    kind: 'recruit',
    centroid: prov.centroid,
    color: '#22C55E',
    label: `+${count >= 1000 ? `${(count / 1000).toFixed(1)}k` : count}`,
    createdAt: now,
  };

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: { ...state.countries, [country.id]: nextCountry },
        provinces: { ...state.provinces, [prov.id]: nextProv },
        mapPulses: [pulse, ...(state.mapPulses ?? [])].slice(0, 14),
      },
      6,
      'Unit Mobilization',
    ),
  };
}

export function constructBuilding(
  state: GameState,
  provinceId: string,
  buildingType: BuildingType,
): { state: GameState; error?: string } {
  const prov = state.provinces[provinceId];
  if (!prov || prov.ownerId !== state.playerCountryId) {
    return { state, error: 'Province does not belong to you.' };
  }
  if (prov.buildings.includes(buildingType)) {
    return { state, error: 'This building is already constructed here.' };
  }
  const country = state.countries[state.playerCountryId];
  if (buildingType === 'coastal_defense' && prov.seaNeighbors.length === 0) {
    return { state, error: 'Coastal Defense requires a coastal province.' };
  }
  if (buildingType === 'missile_silo' && !country.unlockedTechs.includes('mil_missiles')) {
    return { state, error: 'Research "Precision Ballistic Silos" in the Tech Tree first.' };
  }
  if (buildingType === 'spaceport' && !country.unlockedTechs.includes('eco_fusion')) {
    return { state, error: 'Research "Compact Fusion Reactors" in the Tech Tree first.' };
  }
  if (buildingType === 'nuclear_reactor' && !country.unlockedTechs.includes('eco_fusion')) {
    return { state, error: 'Research "Compact Fusion Reactors" in the Tech Tree first.' };
  }

  const cost = BUILDING_COSTS[buildingType];
  if (country.treasury < cost) {
    return { state, error: 'Insufficient treasury funds (PLN).' };
  }
  if (country.movementPoints < 1) {
    return { state, error: 'Not enough Movement Points (MP).' };
  }

  const nextProvs: Record<string, ProvinceState> = {
    ...state.provinces,
    [prov.id]: {
      ...prov,
      buildings: [...prov.buildings, buildingType],
    },
  };
  if (buildingType === 'port' || buildingType === 'airbase') {
    recomputeSupplyNetwork(nextProvs);
  }

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [country.id]: {
            ...country,
            treasury: Number((country.treasury - cost).toFixed(1)),
            movementPoints: country.movementPoints - 1,
          },
        },
        provinces: nextProvs,
      },
      10,
      `Constructed ${buildingType}`,
    ),
  };
}

export function assimilateProvince(
  state: GameState,
  provinceId: string,
): { state: GameState; error?: string } {
  const prov = state.provinces[provinceId];
  if (!prov || prov.ownerId !== state.playerCountryId) {
    return { state, error: 'Province does not belong to you.' };
  }
  if (prov.assimilated) {
    return { state, error: 'Province is already assimilated.' };
  }
  const player = state.countries[state.playerCountryId];
  const cost = 10;
  if (player.treasury < cost) {
    return { state, error: 'Assimilation requires 10 PLN.' };
  }

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            stability: Math.min(100, player.stability + 1),
          },
        },
        provinces: {
          ...state.provinces,
          [prov.id]: {
            ...prov,
            assimilated: true,
            assimilationProgress: 100,
          },
        },
      },
      12,
      `Assimilated ${prov.name}`,
    ),
  };
}

export function setTaxRate(state: GameState, taxRate: number): GameState {
  const player = state.countries[state.playerCountryId];
  if (!player) return state;
  const clamped = Math.max(5, Math.min(45, Math.round(taxRate)));
  return {
    ...state,
    countries: {
      ...state.countries,
      [player.id]: {
        ...player,
        taxRate: clamped,
        budgetSliders: { ...player.budgetSliders, taxRate: clamped },
      },
    },
  };
}

export function takeBankLoan(
  state: GameState,
  principal: 60 | 150,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  if (player.loans.length >= 3) {
    return { state, error: 'Maximum active loan limit (3) reached.' };
  }
  const totalRepay = Number((principal * 1.15).toFixed(1));
  const turns = 10;
  const perTurnPayment = Number((totalRepay / turns).toFixed(1));
  const newLoan: LoanRecord = {
    id: createUniqueId(`loan_${state.totalDays}`),
    principal,
    remainingTotal: totalRepay,
    perTurnPayment,
    turnsLeft: turns,
  };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury + principal).toFixed(1)),
          loans: [...player.loans, newLoan],
        },
      },
    },
  };
}

export function repayLoan(
  state: GameState,
  loanId: string,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const loan = player.loans.find((l) => l.id === loanId);
  if (!loan) return { state, error: 'Loan not found.' };
  if (player.treasury < loan.remainingTotal) {
    return { state, error: 'Insufficient treasury to repay loan.' };
  }
  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - loan.remainingTotal).toFixed(1)),
          loans: player.loans.filter((l) => l.id !== loanId),
        },
      },
    },
  };
}

export function deploySpy(
  state: GameState,
  targetCountryId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id || target.eliminated) {
    return { state, error: 'Invalid espionage target.' };
  }
  const cost = player.cabinet.intelligence === 'min_int_shadow' ? 8 : 12;
  if (player.treasury < cost) {
    return { state, error: `Spy network costs ${cost} PLN.` };
  }
  if (player.diplomacyPoints < 1) {
    return { state, error: 'Not enough Diplomacy Points (DP).' };
  }
  const targetLabel = target.displayName || loc(target.name, lang);
  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            diplomacyPoints: player.diplomacyPoints - 1,
          },
          [target.id]: {
            ...target,
            spiedUntil: state.turn + 5,
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_spy'),
            type: 'intel' as const,
            title: lang === 'pl' ? 'Szpieg wysłany' : 'Spy Network Active',
            message:
              lang === 'pl'
                ? `Ujawniono garnizony państwa ${targetLabel} na 5 m-cy.`
                : `Garrisons of ${targetLabel} revealed for 5 months.`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      12,
      `Spy Deployed (${targetLabel})`,
    ),
  };
}

export function executeBlackOp(
  state: GameState,
  targetCountryId: string,
  op: BlackOpType,
  lang: Language = 'en',
  options?: { targetProvinceId?: string; customSlogan?: string },
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'Invalid player nation.' };

  const target = state.countries[targetCountryId];
  const isSelfCounterIntel = op === 'counter_intelligence';
  if (!isSelfCounterIntel && (!target || target.id === player.id || target.eliminated)) {
    return { state, error: 'Invalid target nation.' };
  }

  const cost =
    op === 'coup'
      ? 26
      : op === 'steal_tech'
      ? 24
      : op === 'bribe_general'
      ? 20
      : op === 'graffiti_vandalism' || op === 'counter_intelligence'
      ? 14
      : 18;
  if (player.treasury < cost) return { state, error: `Black Op requires ${cost} PLN.` };
  if (player.diplomacyPoints < 1) return { state, error: 'Requires 1 Diplomacy Point (DP).' };

  const targetProvs = isSelfCounterIntel
    ? Object.values(state.provinces).filter((p) => p.ownerId === player.id)
    : Object.values(state.provinces).filter((p) => p.ownerId === target!.id);
  if (targetProvs.length === 0) return { state, error: 'Target has no provinces.' };

  const nextCountries = { ...state.countries };
  const nextProvs = { ...state.provinces };
  const nextPulses = [...(state.mapPulses ?? [])];
  const nextGraffiti = [...(state.graffitiVisuals ?? [])];
  const nextChronicle = [...state.chronicle];
  let nextBreaking = state.breakingNews ?? [];
  const now = Date.now();
  let message = '';

  if (op === 'counter_intelligence') {
    let cleanedTags = 0;
    for (const p of targetProvs) {
      if (p.graffitiTag) {
        nextProvs[p.id] = { ...p, graffitiTag: null, happiness: Math.min(100, (p.happiness ?? 80) + 5) };
        cleanedTags += 1;
      }
    }
    const homeCap = targetProvs.find((p) => p.isCapital) ?? targetProvs[0];
    nextCountries[player.id] = {
      ...player,
      spiedUntil: 0,
      stability: Math.min(100, player.stability + 4),
    };
    message =
      lang === 'pl'
        ? `KTO: ${player.displayName} • GDZIE: ${homeCap.name} • DLACZEGO: Kontrwywiad rozbił obce siatki szpiegowskie (+4% stab., usunięto ${cleanedTags} graffiti).`
        : `WHO: ${player.displayName} • WHERE: ${homeCap.name} • WHY: Counter-intelligence purged hostile spy rings (+4% stability, cleared ${cleanedTags} graffiti tags).`;
    nextChronicle.unshift({
      id: createUniqueId(`chr_cintel_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'event',
      title: lang === 'pl' ? 'Kontrwywiad: Czystka Agentów' : 'Counter-Intelligence Sweep',
      detail: message,
      countryIds: [player.id],
    });
  } else if (op === 'bribe_general' && target) {
    const targetProv =
      (options?.targetProvinceId && nextProvs[options.targetProvinceId]?.ownerId === target.id
        ? nextProvs[options.targetProvinceId]
        : undefined) ??
      targetProvs.find((p) => p.isCapital) ??
      targetProvs[0];
    nextProvs[targetProv.id] = {
      ...targetProv,
      units: scaleUnits(targetProv.units, 0.8),
    };
    nextCountries[target.id] = {
      ...target,
      stability: Math.max(15, target.stability - 6),
      spiedUntil: Math.max(target.spiedUntil, state.turn + 4),
    };
    nextPulses.unshift({
      id: createUniqueId('pulse_bribe'),
      kind: 'battle',
      centroid: targetProv.centroid,
      color: '#FBBF24',
      label: 'BRIBED',
      createdAt: now,
    });
    message =
      lang === 'pl'
        ? `KTO: ${player.displayName} • GDZIE: ${targetProv.name} (${target.displayName}) • DLACZEGO: Przekupstwo dowódców (-20% garnizonu, ujawniono pozycje na 4 m-ce).`
        : `WHO: ${player.displayName} • WHERE: ${targetProv.name} (${target.displayName}) • WHY: Bribed garrison commanders (-20% garrison, intel exposed for 4 mo).`;
    nextChronicle.unshift({
      id: createUniqueId(`chr_bribe_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'event',
      title: lang === 'pl' ? 'Przekupstwo Generała' : 'General Bribed',
      detail: message,
      countryIds: [player.id, target.id],
    });
  } else if (op === 'sabotage' && target) {
    const p = targetProvs[0];
    nextProvs[p.id] = {
      ...p,
      buildings: p.buildings.filter((b) => b !== 'fort'),
      units: scaleUnits(p.units, 0.88),
    };
    message =
      lang === 'pl'
        ? `Sabotaż w ${p.name} zniszczył umocnienia i 12% garnizonu.`
        : `Covert sabotage in ${p.name} disabled fortifications and weakened garrison by 12%.`;
  } else if (op === 'foment_rebels' && target) {
    nextCountries[target.id] = {
      ...target,
      stability: Math.max(15, target.stability - 14),
    };
    const p = targetProvs[targetProvs.length - 1];
    nextProvs[p.id] = { ...p, assimilated: false, assimilationProgress: 40 };
    message =
      lang === 'pl'
        ? `Powstanie w ${p.name}: stabilność ${target.displayName} spadła o 14%.`
        : `Insurgency sparked in ${p.name}: ${target.displayName} stability dropped -14%.`;
  } else if (op === 'coup' && target) {
    const capProv = targetProvs.find((p) => p.isCapital) ?? targetProvs[0];
    const coupRegimeNames = [
      'Marshal Viktor Krawczyk',
      'Director Elena Vance',
      'Generalisimo Mateo Silva',
      'Chancellor Henrik Lindqvist',
      'Archon Darius Vane',
    ];
    const idx = (state.totalDays + target.id.charCodeAt(0) + targetProvs.length) % coupRegimeNames.length;
    const newLeaderName = coupRegimeNames[idx];
    const newTitle =
      state.scenarioId === 'planetary_worlds'
        ? lang === 'pl'
          ? 'Regent Junty Orbitalnej'
          : 'Orbital Junta Regent'
        : target.ideology === 'democracy'
        ? lang === 'pl'
          ? 'Szef Tymczasowej Rady Wojskowej'
          : 'Provisional Junta Chairman'
        : lang === 'pl'
        ? 'Kanclerz Odrodzenia'
        : 'Provisional Chancellor';
    const nextIdeology: IdeologyId =
      target.ideology === 'democracy' ? 'autocracy' : 'democracy';
    nextCountries[target.id] = {
      ...target,
      leaderId: 'coup_regime',
      customPresidentName: newLeaderName,
      customPresidentTitle: newTitle,
      customPresidentPortraitUrl: undefined,
      ideology: nextIdeology,
      stability: Math.max(20, target.stability - 16),
      relations: {
        ...target.relations,
        [player.id]: Math.min(100, (target.relations?.[player.id] ?? 0) + 35),
      },
    };
    nextPulses.unshift({
      id: createUniqueId('pulse_coup'),
      kind: 'battle',
      centroid: capProv.centroid,
      color: '#EF4444',
      label: lang === 'pl' ? 'PRZEWRÓT!' : 'COUP!',
      createdAt: now,
    });
    message =
      lang === 'pl'
        ? `Przewrót pałacowy w ${target.displayName}! ${newLeaderName} (${newTitle}) przejął władzę i ocieplił relacje (+35).`
        : `Political Coup in ${target.displayName}! ${newLeaderName} (${newTitle}) seized power (+35 relations, -16% target stability).`;
    nextChronicle.unshift({
      id: createUniqueId(`chr_coup_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'event',
      title: lang === 'pl' ? 'Przewrót Polityczny!' : 'Political Coup Executed!',
      detail: `${player.displayName} → ${target.displayName}: ${newLeaderName} (${newTitle})`,
      countryIds: [player.id, target.id],
    });
    nextBreaking = pushBreakingNews(
      nextBreaking,
      'coup',
      lang === 'pl'
        ? `PRZEWRÓT W ${target.displayName.toUpperCase()}: ${newLeaderName} przejął rządy!`
        : `REGIME CHANGE IN ${target.displayName.toUpperCase()}: ${newLeaderName} seizes power!`,
      state,
    );
  } else if (op === 'graffiti_vandalism' && target) {
    const capProv =
      (options?.targetProvinceId && nextProvs[options.targetProvinceId]?.ownerId === target.id
        ? nextProvs[options.targetProvinceId]
        : undefined) ??
      targetProvs.find((p) => p.isCapital) ??
      targetProvs[0];
    const slogan = getCountryGraffitiSlogan(player.id, player.displayName, options?.customSlogan);
    const cityName = capProv.capitalCity || capProv.name;
    nextProvs[capProv.id] = {
      ...capProv,
      happiness: Math.max(20, (capProv.happiness ?? 80) - 10),
      graffitiTag: {
        slogan,
        attackerId: player.id,
        timestamp: now,
      },
    };
    const curRel = target.relations?.[player.id] ?? 0;
    nextCountries[target.id] = {
      ...target,
      stability: Math.max(15, target.stability - 8),
      relations: { ...target.relations, [player.id]: Math.max(-100, curRel - 25) },
    };
    nextGraffiti.unshift({
      id: createUniqueId(`graf_${capProv.id}`),
      provinceId: capProv.id,
      cityName,
      attackerId: player.id,
      slogan,
      centroid: capProv.centroid,
      createdAt: now,
    });
    nextPulses.unshift({
      id: createUniqueId('pulse_graf'),
      kind: 'graffiti',
      centroid: capProv.centroid,
      color: player.color,
      label: slogan,
      createdAt: now,
    });
    message =
      lang === 'pl'
        ? `Tajna ekipa zostawiła napis „${slogan}” na murach w ${cityName} (-8% Stabilności ${target.displayName})!`
        : `Covert operatives painted "${slogan}" across ${cityName} walls (-8% ${target.displayName} Stability)!`;
    nextChronicle.unshift({
      id: createUniqueId(`chr_graf_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'graffiti',
      title: lang === 'pl' ? 'Akcja Specjalna: Graffiti' : 'Covert Graffiti Operation',
      detail: `${player.displayName} → ${cityName}: "${slogan}"`,
      countryIds: [player.id, target.id],
    });
  } else {
    nextCountries[player.id] = {
      ...player,
      researchPoints: Number((player.researchPoints + 18).toFixed(1)),
    };
    message =
      lang === 'pl'
        ? `Wykradziono plany technologiczne (+18 PB).`
        : `Classified schematics extracted (+18 Research Points).`;
  }

  nextCountries[player.id] = {
    ...(nextCountries[player.id] ?? player),
    treasury: Number(((nextCountries[player.id] ?? player).treasury - cost).toFixed(1)),
    diplomacyPoints: (nextCountries[player.id] ?? player).diplomacyPoints - 1,
  };

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: nextCountries,
        provinces: nextProvs,
        mapPulses: nextPulses.slice(0, 14),
        graffitiVisuals: nextGraffiti.slice(0, 16),
        chronicle: nextChronicle.slice(0, 120),
        breakingNews: nextBreaking,
        notifications: [
          {
            id: createUniqueId('notif_blackop'),
            type: 'intel' as const,
            title:
              op === 'coup'
                ? lang === 'pl'
                  ? 'Przewrót Polityczny!'
                  : 'Political Coup Success!'
                : op === 'graffiti_vandalism'
                ? lang === 'pl'
                  ? 'Operacja Graffiti!'
                  : 'Covert Graffiti Strike!'
                : op === 'counter_intelligence'
                ? lang === 'pl'
                  ? 'Kontrwywiad Aktywny'
                  : 'Counter-Intelligence Sweep'
                : op === 'bribe_general'
                ? lang === 'pl'
                  ? 'Przekupstwo Dowództwa'
                  : 'Commander Bribed'
                : lang === 'pl'
                ? 'Operacja Specjalna'
                : 'Black Ops Executed',
            message,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      op === 'coup' ? 35 : op === 'graffiti_vandalism' ? 22 : 18,
      op === 'coup' ? 'Political Coup' : op === 'graffiti_vandalism' ? 'Covert Graffiti Raid' : `Black Op (${op})`,
    ),
  };
}

export function issueArmyOrder(
  state: GameState,
  fromProvinceId: string,
  toProvinceId: string,
  units: UnitBreakdown,
): { state: GameState; error?: string } {
  const from = state.provinces[fromProvinceId];
  const to = state.provinces[toProvinceId];
  if (!from || !to) return { state, error: 'Invalid province.' };
  if (from.ownerId !== state.playerCountryId) return { state, error: 'You do not command this province.' };

  const isLandNeighbor = from.neighbors.includes(toProvinceId);
  const isSeaNeighbor = from.seaNeighbors.includes(toProvinceId);
  if (!isLandNeighbor && !isSeaNeighbor) {
    return { state, error: 'Destination must be an adjacent land or sea-lane province.' };
  }

  const player = state.countries[state.playerCountryId];
  const mpCost = 1 + WEATHER_EFFECTS[from.weather ?? 'sunny'].marchCostExtra;
  if (player.movementPoints < mpCost) {
    return {
      state,
      error:
        mpCost > 1
          ? `Blizzard in province requires ${mpCost} MP to march!`
          : 'Not enough Movement Points (MP).',
    };
  }

  const isSameOwner = to.ownerId === state.playerCountryId;
  const hasMilitaryAccess = player.militaryAccessWith.includes(to.ownerId);

  if (!isSameOwner && !hasMilitaryAccess && player.allies.includes(to.ownerId)) {
    return {
      state,
      error: 'Allied Peace Lock: Break Alliance first before attacking an ally!',
    };
  }
  if (!isSameOwner && !hasMilitaryAccess && (player.truceWith?.[to.ownerId] ?? 0) > 0) {
    return {
      state,
      error: `Truce active (${player.truceWith[to.ownerId]} mo remaining)!`,
    };
  }
  if (!isSameOwner && !hasMilitaryAccess && player.nonAggressionWith[to.ownerId]) {
    return {
      state,
      error: 'Non-Aggression Pact active with this nation!',
    };
  }

  const requestedTotal = getTotalUnits(units);
  if (requestedTotal <= 0) return { state, error: 'Select at least 1 unit.' };

  const clamped: UnitBreakdown = {};
  for (const [k, v] of Object.entries(units)) {
    const key = k as UnitType;
    const avail = from.units[key] ?? 0;
    const val = Math.min(avail, Math.round(v ?? 0));
    if (val > 0) clamped[key] = val;
  }
  if (getTotalUnits(clamped) <= 0) {
    return { state, error: 'No available units in this province.' };
  }

  const isAttack = !isSameOwner && !hasMilitaryAccess;
  const isNaval = !isLandNeighbor && isSeaNeighbor;
  const hasStormDelay =
    isNaval && state.waterAlerts.some((w) => w.affectedProvinceIds.includes(to.id));
  const isRail = !isNaval && (from.buildings.includes('railway') || to.buildings.includes('railway'));
  const baseDuration = Math.max(
    2,
    (isNaval ? 6 : 4) + (hasStormDelay ? 3 : 0) - Math.min(2, Math.floor(player.tech.logistics / 2)),
  );
  const durationDays = isRail ? Math.max(1, Math.ceil(baseDuration / 3)) : baseDuration;

  const nextCountries = { ...state.countries };
  const nextChronicle = [...state.chronicle];
  const nextNotifications = [...state.notifications];

  if (isAttack && !player.atWarWith.includes(to.ownerId)) {
    const targetCountry = nextCountries[to.ownerId];
    if (targetCountry) {
      nextCountries[player.id] = {
        ...player,
        movementPoints: player.movementPoints - mpCost,
        allies: player.allies.filter((id) => id !== targetCountry.id),
        atWarWith: [...player.atWarWith, targetCountry.id],
      };
      nextCountries[targetCountry.id] = {
        ...targetCountry,
        allies: targetCountry.allies.filter((id) => id !== player.id),
        atWarWith: targetCountry.atWarWith.includes(player.id)
          ? targetCountry.atWarWith
          : [...targetCountry.atWarWith, player.id],
      };
      triggerArticle5AndBreakPacts(
        state,
        nextCountries,
        player.id,
        targetCountry.id,
        'en',
        nextChronicle,
        nextNotifications,
      );
      nextChronicle.unshift({
        id: createUniqueId(`chr_war_ord_${state.totalDays}`),
        turn: state.turn,
        day: state.day,
        year: state.year,
        monthIndex: state.monthIndex,
        type: 'war',
        title: 'War Outbreak',
        detail: `${player.displayName} ⚔️ ${targetCountry.displayName}`,
        countryIds: [player.id, targetCountry.id],
      });
    }
  } else {
    nextCountries[player.id] = {
      ...player,
      movementPoints: player.movementPoints - mpCost,
    };
  }

  const order: ArmyOrder = {
    id: createUniqueId(`ord_${state.totalDays}`),
    countryId: state.playerCountryId,
    fromProvinceId,
    toProvinceId,
    units: clamped,
    isAttack,
    isNaval,
    isRail,
    startDay: state.totalDays,
    durationDays,
    progress: 0,
  };

  return {
    state: {
      ...state,
      countries: nextCountries,
      provinces: {
        ...state.provinces,
        [fromProvinceId]: {
          ...from,
          units: subtractUnits(from.units, clamped),
        },
      },
      orders: [...state.orders, order],
      notifications: nextNotifications.slice(0, 10),
      chronicle: nextChronicle.slice(0, 120),
    },
  };
}

export function cancelOrder(state: GameState, orderId: string): GameState {
  const target = state.orders.find((o) => o.id === orderId);
  if (!target) return state;
  const from = state.provinces[target.fromProvinceId];
  const mpRefund = 1 + (from ? WEATHER_EFFECTS[from.weather ?? 'sunny'].marchCostExtra : 0);
  const player = state.countries[state.playerCountryId];
  if (!player) return state;

  const nextProvs = { ...state.provinces };
  if (from && from.ownerId === target.countryId) {
    nextProvs[from.id] = {
      ...from,
      units: addUnits(from.units, target.units),
    };
  }

  return {
    ...state,
    provinces: nextProvs,
    countries: {
      ...state.countries,
      [player.id]: {
        ...player,
        movementPoints: Math.min(player.maxMovementPoints, player.movementPoints + mpRefund),
      },
    },
    orders: state.orders.filter((o) => o.id !== orderId),
  };
}

// Legacy simple branch upgrade (still supported cleanly from ProvinceDock quick research)
export function spendResearch(
  state: GameState,
  branch: 'military' | 'economy' | 'logistics',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const cost = 25;
  if (player.researchPoints < cost) {
    return { state, error: 'Requires 25 Research Points.' };
  }
  const nextTech = { ...player.tech, [branch]: player.tech[branch] + 1 };
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            researchPoints: player.researchPoints - cost,
            tech: nextTech,
            maxMovementPoints: 8 + nextTech.logistics,
          },
        },
      },
      20,
      `Research ${branch}`,
    ),
  };
}

// Visual Tech Tree Node Unlock
export function researchTechNode(
  state: GameState,
  nodeId: TechNodeId,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const def = TECH_NODE_MAP[nodeId];
  if (!def) return { state, error: 'Unknown technology node.' };
  if (player.unlockedTechs.includes(nodeId)) {
    return { state, error: 'Technology already unlocked.' };
  }
  if (!canUnlockTechNode(player.unlockedTechs, nodeId)) {
    return { state, error: 'Prerequisites not met yet — use Plan Path to queue them.' };
  }
  if (player.researchPoints < def.costRp) {
    return { state, error: `Requires ${def.costRp} Research Points.` };
  }

  const nextTech = {
    military: player.tech.military + (def.militaryLevelGain ?? 0),
    economy: player.tech.economy + (def.economyLevelGain ?? 0),
    logistics: player.tech.logistics + (def.logisticsLevelGain ?? 0),
  };

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            researchPoints: Number((player.researchPoints - def.costRp).toFixed(1)),
            tech: nextTech,
            maxMovementPoints:
              8 +
              nextTech.logistics +
              (player.megaprojects.includes('transcontinental_rail') ? 2 : 0) +
              (nodeId === 'log_dyson_900099' ? 4 : player.unlockedTechs.includes('log_dyson_900099') ? 4 : 0),
            unlockedTechs: [...player.unlockedTechs, nodeId],
            techQueue: player.techQueue.filter((q) => q !== nodeId),
            orbitalShieldActive:
              player.orbitalShieldActive || nodeId === 'log_orbital_shields',
          },
        },
      },
      25,
      `Researched ${def.title.en}`,
    ),
  };
}

export function planTechTreePath(
  state: GameState,
  targetNodeId: TechNodeId,
): { state: GameState; path: TechNodeId[] } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, path: [] };
  const chain = planTechResearchPath(player.unlockedTechs, targetNodeId);
  if (chain.length === 0) return { state, path: [] };

  let nextState: GameState = {
    ...state,
    countries: {
      ...state.countries,
      [player.id]: {
        ...player,
        techQueue: chain,
      },
    },
  };

  // Immediately unlock head of queue if affordable
  while (true) {
    const p = nextState.countries[nextState.playerCountryId];
    const nextId = p.techQueue[0];
    if (!nextId) break;
    const def = TECH_NODE_MAP[nextId];
    if (!def || !canUnlockTechNode(p.unlockedTechs, nextId) || p.researchPoints < def.costRp) {
      break;
    }
    const res = researchTechNode(nextState, nextId);
    if (res.error) break;
    nextState = res.state;
  }

  return { state: nextState, path: chain };
}

export function clearTechQueue(state: GameState): GameState {
  const player = state.countries[state.playerCountryId];
  if (!player) return state;
  return {
    ...state,
    countries: {
      ...state.countries,
      [player.id]: { ...player, techQueue: [] },
    },
  };
}

// Strategic Arsenal & Strikes
export function buildThermonuclearWarhead(
  state: GameState,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  if (player.nptSignatory && !player.nptWithdrawn) {
    return {
      state,
      error: 'NPT Treaty prohibits building nuclear warheads — withdraw from NPT in Diplomacy first!',
    };
  }
  if (!player.unlockedTechs.includes('mil_thermonuclear')) {
    return { state, error: 'Research "Thermonuclear Deterrence" in the Tech Tree first.' };
  }
  const hasSilo = Object.values(state.provinces).some(
    (p) => p.ownerId === player.id && p.buildings.includes('missile_silo'),
  );
  if (!hasSilo) {
    return { state, error: 'Build a Missile Silo in any province first.' };
  }
  const cost = 55;
  if (player.treasury < cost) return { state, error: 'Requires 55 PLN.' };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - cost).toFixed(1)),
          nuclearWarheads: player.nuclearWarheads + 1,
        },
      },
    },
  };
}

export function launchStrategicStrike(
  state: GameState,
  targetProvinceId: string,
  isNuclear: boolean,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.provinces[targetProvinceId];
  if (!player || !target) return { state, error: 'Invalid target province.' };
  if (target.ownerId === player.id) return { state, error: 'Cannot strike own territory.' };

  const siloProv = Object.values(state.provinces).find(
    (p) => p.ownerId === player.id && p.buildings.includes('missile_silo'),
  );
  if (!siloProv) return { state, error: 'Requires at least one Missile Silo.' };

  if (isNuclear) {
    if (player.nuclearWarheads < 1) return { state, error: 'No Thermonuclear Warheads in arsenal.' };
  } else {
    if (player.treasury < 18) return { state, error: 'Cruise missile strike costs 18 PLN.' };
  }

  const targetOwner = state.countries[target.ownerId];
  const intercepted = Boolean(
    targetOwner?.orbitalShieldActive || targetOwner?.megaprojects?.includes('orbital_defense_grid'),
  );

  const nextCountries = { ...state.countries };
  const nextProvs = { ...state.provinces };

  nextCountries[player.id] = {
    ...player,
    treasury: isNuclear ? player.treasury : Number((player.treasury - 18).toFixed(1)),
    nuclearWarheads: isNuclear ? player.nuclearWarheads - 1 : player.nuclearWarheads,
    atWarWith: player.atWarWith.includes(target.ownerId)
      ? player.atWarWith
      : [...player.atWarWith, target.ownerId],
  };

  if (targetOwner && !targetOwner.atWarWith.includes(player.id)) {
    nextCountries[targetOwner.id] = {
      ...targetOwner,
      atWarWith: [...targetOwner.atWarWith, player.id],
    };
  }

  let nextWinter = state.nuclearWinterLevel;
  const now = Date.now();
  const visual: MissileStrikeVisual = {
    id: createUniqueId('msl'),
    fromCentroid: siloProv.centroid,
    toCentroid: target.centroid,
    isNuclear,
    intercepted,
    createdAt: now,
  };

  if (!intercepted) {
    nextProvs[target.id] = {
      ...target,
      units: scaleUnits(target.units, isNuclear ? 0.35 : 0.72),
      nuclearDevastation: isNuclear
        ? Math.min(100, (target.nuclearDevastation ?? 0) + 45)
        : target.nuclearDevastation,
    };
    if (isNuclear) {
      nextWinter = Math.min(100, state.nuclearWinterLevel + 18);
    }
  }

  const title = intercepted
    ? lang === 'pl'
      ? 'Tarcza Orbitalna Przechwyciła Atak!'
      : 'Orbital Shield Intercepted Strike!'
    : isNuclear
    ? lang === 'pl'
      ? 'Uderzenie Termojądrowe!'
      : 'Thermonuclear Impact!'
    : lang === 'pl'
    ? 'Uderzenie Rakietowe'
    : 'Ballistic Strike Hit';

  const detail =
    lang === 'pl'
      ? `KTO: ${player.displayName} (${siloProv.name}) → GDZIE: ${target.name} (${targetOwner?.displayName ?? target.ownerId}) • DLACZEGO: ${
          intercepted
            ? 'Przechwycone przez Tarczę Orbitalną'
            : isNuclear
            ? 'Uderzenie termojądrowe na garnizon (-65% sił)'
            : 'Prewencyjny atak rakietowy (-28% sił)'
        }`
      : `WHO: ${player.displayName} (${siloProv.name}) → WHERE: ${target.name} (${targetOwner?.displayName ?? target.ownerId}) • WHY: ${
          intercepted
            ? 'Orbital Defense Grid Intercepted'
            : isNuclear
            ? 'Thermonuclear Strike (-65% garrison)'
            : 'Ballistic Deterrence Strike (-28% garrison)'
        }`;

  const strikePulse: MapPulseEvent = {
    id: createUniqueId('pulse_msl'),
    kind: intercepted ? 'nuclear' : 'explosion',
    centroid: target.centroid,
    color: intercepted ? '#38BDF8' : isNuclear ? '#EF4444' : '#F97316',
    label: intercepted ? 'SHIELD' : isNuclear ? 'NUCLEAR' : 'BLAST',
    createdAt: now,
  };

  return {
    state: {
      ...state,
      countries: nextCountries,
      provinces: nextProvs,
      nuclearWinterLevel: nextWinter,
      globalWarmingIndex: isNuclear && !intercepted ? Math.min(100, (state.globalWarmingIndex ?? 20) + 5) : state.globalWarmingIndex,
      recentMissiles: [visual, ...state.recentMissiles].slice(0, 6),
      mapPulses: [strikePulse, ...(state.mapPulses ?? [])].slice(0, 14),
      breakingNews: pushBreakingNews(
        state.breakingNews,
        'nuclear',
        `${player.displayName}: ${title} → ${target.name}`,
        state,
      ),
      chronicle: [
        {
          id: createUniqueId('chr_msl'),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'nuclear' as const,
          title,
          detail,
          countryIds: [player.id, target.ownerId],
        },
        ...state.chronicle,
      ].slice(0, 120),
      notifications: [
        {
          id: createUniqueId('notif_msl'),
          type: (intercepted ? 'info' : 'war') as GameNotification['type'],
          title,
          message: detail,
          createdAt: now,
        },
        ...state.notifications,
      ].slice(0, 10),
    },
  };
}

// Cabinet, Ideology, World Council, Market, Megaprojects, Space & Ocean Agency
export function appointMinister(
  state: GameState,
  role: MinisterRole,
  ministerId: string,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const min = CABINET_MINISTERS.find((m) => m.id === ministerId && m.role === role);
  if (!min) return { state, error: 'Invalid minister.' };
  if (player.treasury < 8) return { state, error: 'Appointing a minister costs 8 PLN.' };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - 8).toFixed(1)),
          cabinet: { ...player.cabinet, [role]: ministerId },
        },
      },
    },
  };
}

export function changeIdeology(
  state: GameState,
  ideology: IdeologyId,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  if (player.ideology === ideology) return { state };
  if (player.treasury < 15) return { state, error: 'Reform costs 15 PLN.' };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - 15).toFixed(1)),
          ideology,
          stability: Math.max(30, player.stability - 4),
        },
      },
    },
  };
}

export function voteWorldCouncil(
  state: GameState,
  vote: 'yes' | 'no',
): GameState {
  if (state.worldCouncil.playerVoted) return state;
  const resId = state.worldCouncil.activeResolutionId;
  const nextYes = state.worldCouncil.yesVotes + (vote === 'yes' ? 2 : 0);
  const nextNo = state.worldCouncil.noVotes + (vote === 'no' ? 2 : 0);
  const passed = nextYes > nextNo;

  const player = state.countries[state.playerCountryId];
  const nextCountries = { ...state.countries };
  let nextWinter = state.nuclearWinterLevel;

  if (passed && player) {
    if (resId === 'res_green_maritime') {
      nextCountries[player.id] = { ...player, stability: Math.min(100, player.stability + 4) };
    } else if (resId === 'res_nuclear_restraint') {
      nextWinter = Math.max(0, state.nuclearWinterLevel - 15);
      nextCountries[player.id] = { ...player, researchPoints: player.researchPoints + 10 };
    } else if (resId === 'res_space_charter') {
      nextCountries[player.id] = {
        ...player,
        researchPoints: player.researchPoints + 18,
        treasury: Number((player.treasury + 12).toFixed(1)),
      };
    }
  }

  return {
    ...state,
    countries: nextCountries,
    nuclearWinterLevel: nextWinter,
    worldCouncil: {
      ...state.worldCouncil,
      yesVotes: nextYes,
      noVotes: nextNo,
      playerVoted: vote,
      passedEffects: passed
        ? [...new Set([...state.worldCouncil.passedEffects, resId])]
        : state.worldCouncil.passedEffects,
    },
  };
}

export function tradeMarketResource(
  state: GameState,
  commodity: CommodityId,
  side: 'buy' | 'sell',
  qty = 5,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const unitPrice = state.globalMarket.prices[commodity];
  const totalValue = Number((unitPrice * qty).toFixed(1));
  const tradeEntry: TradeLogEntry = {
    id: createUniqueId('tr'),
    commodity,
    side,
    qty,
    unitPrice,
    totalPln: totalValue,
    turn: state.turn,
    year: state.year,
    monthIndex: state.monthIndex,
  };

  if (side === 'buy') {
    if (player.treasury < totalValue) {
      return { state, error: `Requires ${totalValue} PLN.` };
    }
    return {
      state: {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - totalValue).toFixed(1)),
            stockpiles: {
              ...player.stockpiles,
              [commodity]: (player.stockpiles[commodity] ?? 0) + qty,
            },
          },
        },
        globalMarket: {
          ...state.globalMarket,
          prices: {
            ...state.globalMarket.prices,
            [commodity]: Number(Math.min(45, unitPrice * 1.04).toFixed(2)),
          },
          trends: { ...state.globalMarket.trends, [commodity]: 'up' },
        },
        tradeLog: [tradeEntry, ...(state.tradeLog ?? [])].slice(0, 50),
      },
    };
  }

  if ((player.stockpiles[commodity] ?? 0) < qty) {
    return { state, error: `Not enough ${commodity} stockpile.` };
  }
  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury + totalValue).toFixed(1)),
          stockpiles: {
            ...player.stockpiles,
            [commodity]: (player.stockpiles[commodity] ?? 0) - qty,
          },
        },
      },
      globalMarket: {
        ...state.globalMarket,
        prices: {
          ...state.globalMarket.prices,
          [commodity]: Number(Math.max(2, unitPrice * 0.96).toFixed(2)),
        },
        trends: { ...state.globalMarket.trends, [commodity]: 'down' },
      },
      tradeLog: [tradeEntry, ...(state.tradeLog ?? [])].slice(0, 50),
    },
  };
}

export function buildMegaproject(
  state: GameState,
  megaprojectId: MegaprojectId,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const def = MEGAPROJECTS.find((m) => m.id === megaprojectId);
  if (!def) return { state, error: 'Unknown megaproject.' };
  if (player.megaprojects.includes(megaprojectId)) return { state, error: 'Already constructed.' };
  if (!player.unlockedTechs.includes(def.requiredTech)) {
    return { state, error: `Requires Tech Tree node: ${TECH_NODE_MAP[def.requiredTech].title.en}` };
  }
  if (player.treasury < def.costPln) return { state, error: `Requires ${def.costPln} PLN.` };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - def.costPln).toFixed(1)),
          megaprojects: [...player.megaprojects, megaprojectId],
          maxMovementPoints:
            player.maxMovementPoints + (megaprojectId === 'transcontinental_rail' ? 2 : 0),
          orbitalShieldActive:
            player.orbitalShieldActive || megaprojectId === 'orbital_defense_grid',
        },
      },
    },
  };
}

export function fundSpaceOceanColony(
  state: GameState,
  nodeId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const node = SPACE_OCEAN_NODES.find((n) => n.id === nodeId);
  if (!node) return { state, error: 'Unknown frontier node.' };
  if (player.spaceColonies.includes(nodeId)) return { state, error: 'Colony already operational.' };
  if (!player.unlockedTechs.includes(node.requiredTech)) {
    return {
      state,
      error: `Unlock "${loc(TECH_NODE_MAP[node.requiredTech].title, lang)}" in the Tech Tree first.`,
    };
  }
  const hasSpaceport = Object.values(state.provinces).some(
    (p) => p.ownerId === player.id && p.buildings.includes('spaceport'),
  );
  if (!hasSpaceport && node.stage !== 'deep_ocean_europa') {
    return { state, error: 'Construct a Spaceport in one of your provinces first.' };
  }
  if (player.treasury < node.costPln) return { state, error: `Requires ${node.costPln} PLN.` };

  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - node.costPln).toFixed(1)),
            spaceColonies: [...player.spaceColonies, nodeId],
          },
        },
        breakingNews: pushBreakingNews(
          state.breakingNews,
          'space',
          `${player.displayName}: ${loc(node.name, lang)}`,
          state,
        ),
        chronicle: [
          {
            id: createUniqueId('chr_space'),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'space' as const,
            title: lang === 'pl' ? 'Ekspansja Kosmosu i Oceanów' : 'Frontier Colony Established',
            detail: `${player.displayName}: ${loc(node.name, lang)}`,
            countryIds: [player.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
      },
      50,
      `Colony: ${node.name.en}`,
    ),
  };
}

export type DiplomacyAction =
  | 'war'
  | 'alliance'
  | 'break_alliance'
  | 'nap'
  | 'cancel_nap'
  | 'access'
  | 'ultimatum'
  | 'vassalize'
  | 'aid25'
  | 'aid50'
  | 'peace';

export function proposeDiplomacy(
  state: GameState,
  targetCountryId: string,
  action: DiplomacyAction,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id || target.eliminated) {
    return { state, error: 'Invalid target nation.' };
  }
  if (player.diplomacyPoints < 1) {
    return { state, error: 'Not enough Diplomacy Points (DP).' };
  }

  const nextCountries = { ...state.countries };
  const nextNotifications: GameNotification[] = [...state.notifications];
  const nextChronicle: ChronicleEntry[] = [...state.chronicle];
  let nextBreaking = state.breakingNews ?? [];
  const now = Date.now();
  const targetLabel = target.displayName || loc(target.name, lang);
  let xpGain = 0;
  let xpReason = '';

  if (action === 'war') {
    if (player.atWarWith.includes(target.id)) return { state, error: 'Already at war with this nation.' };
    if (player.allies.includes(target.id)) {
      return {
        state,
        error:
          lang === 'pl'
            ? 'Blokada Sojuszu: Najpierw zerwij sojusz i odczekaj rozejm!'
            : 'Allied Peace Lock: Break Alliance first and wait out the truce!',
      };
    }
    if ((player.truceWith?.[target.id] ?? 0) > 0) {
      return {
        state,
        error:
          lang === 'pl'
            ? `Trwa rozejm (${player.truceWith[target.id]} m-cy).`
            : `Active truce (${player.truceWith[target.id]} mo remaining).`,
      };
    }
    const nextNapPlayer = { ...player.nonAggressionWith };
    delete nextNapPlayer[target.id];
    const nextNapTarget = { ...target.nonAggressionWith };
    delete nextNapTarget[player.id];

    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      allies: player.allies.filter((id) => id !== target.id),
      militaryAccessWith: player.militaryAccessWith.filter((id) => id !== target.id),
      nonAggressionWith: nextNapPlayer,
      atWarWith: [...player.atWarWith, target.id],
    };
    nextCountries[target.id] = {
      ...target,
      allies: target.allies.filter((id) => id !== player.id),
      militaryAccessWith: target.militaryAccessWith.filter((id) => id !== player.id),
      nonAggressionWith: nextNapTarget,
      atWarWith: [...target.atWarWith, player.id],
    };
    triggerArticle5AndBreakPacts(
      state,
      nextCountries,
      player.id,
      target.id,
      lang,
      nextChronicle,
      nextNotifications,
    );
    nextNotifications.unshift({
      id: createUniqueId('notif_war'),
      type: 'war',
      title: lang === 'pl' ? 'Wypowiedziano wojnę' : 'War Declared',
      message: `${player.displayName} ⚔️ ${targetLabel}`,
      createdAt: now,
    });
    nextChronicle.unshift({
      id: createUniqueId(`chr_war_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'war',
      title: lang === 'pl' ? 'Wypowiedziano wojnę' : 'War Declared',
      detail: `${player.displayName} ⚔️ ${targetLabel}`,
      countryIds: [player.id, target.id],
    });
    nextBreaking = pushBreakingNews(
      nextBreaking,
      'war',
      `${player.displayName} ⚔️ ${targetLabel}`,
      state,
    );
    xpGain = 15;
    xpReason = `War Declared (${targetLabel})`;
  } else if (action === 'alliance') {
    if (player.atWarWith.includes(target.id)) {
      return { state, error: 'Cannot form an alliance while at war.' };
    }
    if (player.allies.includes(target.id)) {
      return { state, error: 'Already allied with this nation.' };
    }
    const summaries = computeCountrySummaries(state);
    const myArmy = summaries[player.id]?.totalArmy ?? 0;
    const targetArmy = summaries[target.id]?.totalArmy ?? 0;
    const accepted =
      player.stability >= 65 && (myArmy >= targetArmy * 0.25 || player.treasury >= 25);
    if (!accepted) {
      return {
        state,
        error: `${targetLabel} declined alliance (strengthen army or stability).`,
      };
    }
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      allies: [...player.allies, target.id],
      relations: { ...player.relations, [target.id]: Math.min(100, (player.relations?.[target.id] ?? 0) + 35) },
    };
    nextCountries[target.id] = {
      ...target,
      allies: [...target.allies, player.id],
      relations: { ...target.relations, [player.id]: Math.min(100, (target.relations?.[player.id] ?? 0) + 35) },
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_ally'),
      type: 'alliance',
      title: lang === 'pl' ? 'Zawarto sojusz' : 'Alliance Signed',
      message: `${player.displayName} 🤝 ${targetLabel}`,
      createdAt: now,
    });
    nextChronicle.unshift({
      id: createUniqueId(`chr_ally_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'alliance',
      title: lang === 'pl' ? 'Zawarto sojusz' : 'Alliance Signed',
      detail: `${player.displayName} 🤝 ${targetLabel}`,
      countryIds: [player.id, target.id],
    });
    nextBreaking = pushBreakingNews(
      nextBreaking,
      'alliance',
      `${player.displayName} 🤝 ${targetLabel}`,
      state,
    );
    xpGain = 24;
    xpReason = `Alliance Signed (${targetLabel})`;
  } else if (action === 'break_alliance') {
    if (!player.allies.includes(target.id)) {
      return { state, error: 'No active alliance with this nation.' };
    }
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      allies: player.allies.filter((id) => id !== target.id),
      truceWith: { ...player.truceWith, [target.id]: 3 },
      relations: { ...player.relations, [target.id]: Math.max(-100, (player.relations?.[target.id] ?? 0) - 35) },
    };
    nextCountries[target.id] = {
      ...target,
      allies: target.allies.filter((id) => id !== player.id),
      truceWith: { ...target.truceWith, [player.id]: 3 },
      relations: { ...target.relations, [player.id]: Math.max(-100, (target.relations?.[player.id] ?? 0) - 35) },
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_brk_ally'),
      type: 'alert',
      title: lang === 'pl' ? 'Sojusz zerwany (3 m-ce rozejmu)' : 'Alliance Dissolved (3 mo truce)',
      message: `${player.displayName} ✕ ${targetLabel}`,
      createdAt: now,
    });
    nextChronicle.unshift({
      id: createUniqueId(`chr_brk_ally_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'alliance',
      title: lang === 'pl' ? 'Zerwanie sojuszu' : 'Alliance Broken',
      detail: `${player.displayName} ✕ ${targetLabel}`,
      countryIds: [player.id, target.id],
    });
    xpGain = 8;
    xpReason = `Alliance Dissolved (${targetLabel})`;
  } else if (action === 'nap') {
    if (player.atWarWith.includes(target.id)) {
      return { state, error: 'Sign a peace treaty before signing a Non-Aggression Pact.' };
    }
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      nonAggressionWith: { ...player.nonAggressionWith, [target.id]: 60 },
    };
    nextCountries[target.id] = {
      ...target,
      nonAggressionWith: { ...target.nonAggressionWith, [player.id]: 60 },
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_nap'),
      type: 'peace',
      title: lang === 'pl' ? 'Pakt o nieagresji (60 m-cy)' : 'Non-Aggression Pact (60 mo)',
      message: `${player.displayName} 🛡️ ${targetLabel}`,
      createdAt: now,
    });
    xpGain = 15;
    xpReason = 'Non-Aggression Pact (5Y)';
  } else if (action === 'cancel_nap') {
    if (!player.nonAggressionWith?.[target.id]) {
      return { state, error: 'No active Non-Aggression Pact with this nation.' };
    }
    const nextNapP = { ...player.nonAggressionWith };
    delete nextNapP[target.id];
    const nextNapT = { ...target.nonAggressionWith };
    delete nextNapT[player.id];
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      nonAggressionWith: nextNapP,
      truceWith: { ...player.truceWith, [target.id]: Math.max(player.truceWith?.[target.id] ?? 0, 2) },
      relations: { ...player.relations, [target.id]: Math.max(-100, (player.relations?.[target.id] ?? 0) - 15) },
    };
    nextCountries[target.id] = {
      ...target,
      nonAggressionWith: nextNapT,
      truceWith: { ...target.truceWith, [player.id]: Math.max(target.truceWith?.[player.id] ?? 0, 2) },
      relations: { ...target.relations, [player.id]: Math.max(-100, (target.relations?.[player.id] ?? 0) - 15) },
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_cnap'),
      type: 'alert',
      title: lang === 'pl' ? 'Anulowano Pakt o Nieagresji' : 'Non-Aggression Pact Cancelled',
      message: `${player.displayName} ✕ ${targetLabel}`,
      createdAt: now,
    });
    xpGain = 5;
    xpReason = 'NAP Cancelled';
  } else if (action === 'access') {
    if (player.atWarWith.includes(target.id)) {
      return { state, error: 'Cannot request military access during war.' };
    }
    if (player.militaryAccessWith.includes(target.id)) {
      return { state, error: 'Military access already active.' };
    }
    const accepted = player.allies.includes(target.id) || player.stability >= 70;
    if (!accepted) {
      return { state, error: `${targetLabel} declined military access.` };
    }
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      militaryAccessWith: [...player.militaryAccessWith, target.id],
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_acc'),
      type: 'info',
      title: lang === 'pl' ? 'Dostęp wojskowy' : 'Military Access Granted',
      message: `${player.displayName} 🥾 ${targetLabel}`,
      createdAt: now,
    });
    xpGain = 10;
    xpReason = 'Military Access';
  } else if (action === 'ultimatum' || action === 'vassalize') {
    if (target.vassalOf === player.id) {
      return { state, error: `${targetLabel} is already your vassal.` };
    }
    const summaries = computeCountrySummaries(state);
    const myArmy = summaries[player.id]?.totalArmy ?? 0;
    const targetArmy = summaries[target.id]?.totalArmy ?? 0;
    const requiredRatio = action === 'ultimatum' ? 2.1 : 1.75;

    if (myArmy < targetArmy * requiredRatio) {
      if (action === 'ultimatum' && !player.atWarWith.includes(target.id)) {
        nextCountries[player.id] = {
          ...player,
          diplomacyPoints: player.diplomacyPoints - 1,
          atWarWith: [...player.atWarWith, target.id],
        };
        nextCountries[target.id] = {
          ...target,
          atWarWith: [...target.atWarWith, player.id],
        };
        triggerArticle5AndBreakPacts(
          state,
          nextCountries,
          player.id,
          target.id,
          lang,
          nextChronicle,
          nextNotifications,
        );
        nextNotifications.unshift({
          id: createUniqueId('notif_ult_war'),
          type: 'war',
          title: lang === 'pl' ? 'Ultimatum odrzucone — Wojna!' : 'Ultimatum Rejected — War!',
          message: `${targetLabel} refused to yield to ${player.displayName}!`,
          createdAt: now,
        });
        nextChronicle.unshift({
          id: createUniqueId(`chr_ult_${state.totalDays}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'war',
          title: lang === 'pl' ? 'Wojna po ultimatum' : 'Ultimatum War',
          detail: `${player.displayName} ⚔️ ${targetLabel}`,
          countryIds: [player.id, target.id],
        });
      } else {
        return {
          state,
          error: `${targetLabel} refused — you need ~${requiredRatio}x military superiority.`,
        };
      }
    } else {
      nextCountries[player.id] = {
        ...player,
        diplomacyPoints: player.diplomacyPoints - 1,
        atWarWith: player.atWarWith.filter((id) => id !== target.id),
        vassals: player.vassals.includes(target.id)
          ? player.vassals
          : [...player.vassals, target.id],
      };
      nextCountries[target.id] = {
        ...target,
        atWarWith: target.atWarWith.filter((id) => id !== player.id),
        vassalOf: player.id,
      };
      nextNotifications.unshift({
        id: createUniqueId('notif_vas'),
        type: 'alliance',
        title: lang === 'pl' ? 'Nowy Wasal!' : 'Vassal Subjugated!',
        message: `${targetLabel} now pays ${target.vassalTributePct ?? 22}% tribute to ${player.displayName}.`,
        createdAt: now,
      });
      nextChronicle.unshift({
        id: createUniqueId(`chr_vas_${state.totalDays}`),
        turn: state.turn,
        day: state.day,
        year: state.year,
        monthIndex: state.monthIndex,
        type: 'vassal',
        title: lang === 'pl' ? 'Hołd lenny' : 'Vassalization',
        detail: `${targetLabel} became a vassal of ${player.displayName}.`,
        countryIds: [player.id, target.id],
      });
      xpGain = 35;
      xpReason = `Vassal Subjugated (${targetLabel})`;
    }
  } else if (action === 'aid25' || action === 'aid50') {
    const fraction = action === 'aid25' ? 0.25 : 0.5;
    const amount = Number((player.treasury * fraction).toFixed(1));
    if (amount < 1) return { state, error: 'Treasury too low for financial aid.' };
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      treasury: Number((player.treasury - amount).toFixed(1)),
      relations: { ...player.relations, [target.id]: Math.min(100, (player.relations?.[target.id] ?? 0) + 20) },
    };
    nextCountries[target.id] = {
      ...target,
      treasury: Number((target.treasury + amount).toFixed(1)),
      relations: { ...target.relations, [player.id]: Math.min(100, (target.relations?.[player.id] ?? 0) + 20) },
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_aid'),
      type: 'aid',
      title: lang === 'pl' ? 'Wysłano wsparcie' : 'Economic Aid Sent',
      message: `${amount} PLN → ${targetLabel}`,
      createdAt: now,
    });
    xpGain = 10;
    xpReason = 'Foreign Aid';
  } else if (action === 'peace') {
    if (!player.atWarWith.includes(target.id)) {
      return { state, error: 'Not at war with this nation.' };
    }
    const summaries = computeCountrySummaries(state);
    const myArmy = summaries[player.id]?.totalArmy ?? 0;
    const enemyArmy = summaries[target.id]?.totalArmy ?? 0;
    const peaceAccepted = myArmy >= enemyArmy * 0.45 || player.treasury >= 25;
    if (!peaceAccepted) {
      return {
        state,
        error: `${targetLabel} rejected peace — enemy advantage is too high!`,
      };
    }
    const indemnity = myArmy < enemyArmy ? Math.min(player.treasury, 18) : 0;
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      treasury: Number((player.treasury - indemnity).toFixed(1)),
      atWarWith: player.atWarWith.filter((id) => id !== target.id),
      truceWith: { ...player.truceWith, [target.id]: 4 },
    };
    nextCountries[target.id] = {
      ...target,
      treasury: Number((target.treasury + indemnity).toFixed(1)),
      atWarWith: target.atWarWith.filter((id) => id !== player.id),
      truceWith: { ...target.truceWith, [player.id]: 4 },
    };
    nextNotifications.unshift({
      id: createUniqueId('notif_peace'),
      type: 'peace',
      title: lang === 'pl' ? 'Podpisano pokój' : 'Peace Treaty Signed',
      message: `${player.displayName} 🕊️ ${targetLabel}`,
      createdAt: now,
    });
    nextChronicle.unshift({
      id: createUniqueId(`chr_peace_${state.totalDays}`),
      turn: state.turn,
      day: state.day,
      year: state.year,
      monthIndex: state.monthIndex,
      type: 'peace',
      title: lang === 'pl' ? 'Traktat pokojowy' : 'Peace Treaty',
      detail: `${player.displayName} 🕊️ ${targetLabel}`,
      countryIds: [player.id, target.id],
    });
    nextBreaking = pushBreakingNews(
      nextBreaking,
      'peace',
      `${player.displayName} 🕊️ ${targetLabel}`,
      state,
    );
    xpGain = 25;
    xpReason = `Peace Treaty (${targetLabel})`;
  }

  let resultState: GameState = grantCommanderXp(
    {
      ...state,
      countries: nextCountries,
      notifications: nextNotifications.slice(0, 10),
      chronicle: nextChronicle.slice(0, 120),
      breakingNews: nextBreaking,
    },
    xpGain,
    xpReason,
  );

  // Instant Auto-Pilot War Mobilization & Immediate 5-second Airlift Countdown!
  if (action === 'war' && resultState.autoPilotEnabled && resultState.gameMode === 'player') {
    const mob = runAutoPilotCommand(resultState, lang, { allowAirlift: false });
    resultState = {
      ...mob.state,
      autoPilotNextAirliftAt: Date.now() + 5000,
    };
  }

  return { state: resultState };
}

export function toggleAutoPilot(state: GameState): GameState {
  if (state.gameMode !== 'player') return state;
  const enabling = !state.autoPilotEnabled;
  return {
    ...state,
    autoPilotEnabled: enabling,
    autoPilotNextAirliftAt: enabling ? Date.now() + 5000 : 0,
  };
}

export function triggerAutoPilotAirliftNow(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; summaryAction?: string; didAirlift: boolean } {
  if (!state.autoPilotEnabled || state.gameMode !== 'player' || state.outcome !== 'ongoing') {
    return { state, didAirlift: false };
  }
  const res = runAutoPilotCommand(state, lang, { allowAirlift: true });
  return {
    state: {
      ...res.state,
      autoPilotNextAirliftAt: Date.now() + 5000,
    },
    summaryAction: res.summaryAction,
    didAirlift: res.didAirlift,
  };
}

// VERSION 3.0 Custom Military Unit Designer
export function designCustomUnit(
  state: GameState,
  params: { name: string; category: CustomUnitCategory; armor: number; speed: number; firepower: number },
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const cost = 18;
  if (player.treasury < cost) {
    return { state, error: `Designing a custom blueprint requires ${cost} PLN.` };
  }
  const trimmedName = params.name.trim().slice(0, 32) || 'APEX Prototype Mk.I';
  const bp: CustomUnitBlueprint = {
    id: createUniqueId('bp'),
    name: trimmedName,
    category: params.category,
    armor: Math.max(1, Math.min(10, Math.round(params.armor))),
    speed: Math.max(1, Math.min(10, Math.round(params.speed))),
    firepower: Math.max(1, Math.min(10, Math.round(params.firepower))),
    createdAt: Date.now(),
  };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - cost).toFixed(1)),
        },
      },
      customBlueprints: [bp, ...(state.customBlueprints ?? [])].slice(0, 8),
      notifications: [
        {
          id: createUniqueId('notif_bp'),
          type: 'info' as const,
          title: lang === 'pl' ? 'Nowy Projekt Wojskowy' : 'Custom Blueprint Commissioned',
          message: `${bp.name} (ATK ${bp.firepower} · ARM ${bp.armor} · SPD ${bp.speed})`,
          createdAt: Date.now(),
        },
        ...state.notifications,
      ].slice(0, 10),
    },
  };
}

// VERSION 3.0 Orbital Spy Satellites (Reveals Fog of War & Orbits Target Nation)
export function launchSpySatellite(
  state: GameState,
  targetCountryId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.eliminated || target.id === player.id) {
    return { state, error: 'Invalid satellite target nation.' };
  }
  const cost = 22;
  if (player.treasury < cost) {
    return { state, error: `Orbital Spy Satellite launch costs ${cost} PLN.` };
  }
  const targetCap =
    Object.values(state.provinces).find((p) => p.ownerId === target.id && p.isCapital) ??
    Object.values(state.provinces).find((p) => p.ownerId === target.id);
  if (!targetCap) return { state, error: 'Target nation controls no territory.' };

  const now = Date.now();
  const sat = {
    id: createUniqueId(`sat_${target.id}`),
    ownerCountryId: player.id,
    targetCountryId: target.id,
    centroid: targetCap.centroid,
    expiresDay: state.totalDays + 90,
  };

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - cost).toFixed(1)),
        },
        [target.id]: {
          ...target,
          spiedUntil: Math.max(target.spiedUntil, state.turn + 8),
        },
      },
      activeSatellites: [
        sat,
        ...(state.activeSatellites ?? []).filter((s) => s.targetCountryId !== target.id),
      ].slice(0, 10),
      mapPulses: [
        {
          id: createUniqueId('pulse_sat'),
          kind: 'airlift' as const,
          centroid: targetCap.centroid,
          color: '#38BDF8',
          label: '🛰️ ORBITAL SCAN',
          createdAt: now,
        },
        ...(state.mapPulses ?? []),
      ].slice(0, 14),
      notifications: [
        {
          id: createUniqueId('notif_sat'),
          type: 'intel' as const,
          title: lang === 'pl' ? 'Satelita Szpiegowski na Orbicie!' : 'Orbital Spy Satellite Active!',
          message:
            lang === 'pl'
              ? `Stały zwiad satelitarny nad ${target.displayName} (90 dni).`
              : `Continuous orbital reconnaissance sweeping ${target.displayName} (90 days).`,
          createdAt: now,
        },
        ...state.notifications,
      ].slice(0, 10),
    },
  };
}

// VERSION 3.0 Maritime Strait Blockades
export function toggleStraitBlockade(
  state: GameState,
  straitId: StraitBlockadeId,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };

  const existingBlocker = state.blockadedStraits?.[straitId];
  if (existingBlocker === player.id) {
    const nextStraits = { ...(state.blockadedStraits ?? {}) };
    delete nextStraits[straitId];
    return {
      state: {
        ...state,
        blockadedStraits: nextStraits,
      },
    };
  }

  const hasFleetOrPort = Object.values(state.provinces).some(
    (p) =>
      p.ownerId === player.id &&
      ((p.units.naval_fleet ?? 0) >= 500 || p.buildings.includes('port')),
  );
  if (!hasFleetOrPort) {
    return { state, error: 'Blockading a strategic strait requires a Naval Port or Naval Fleet.' };
  }
  if (player.treasury < 15) {
    return { state, error: 'Deploying naval blockade squadron requires 15 PLN.' };
  }

  const strait = STRATEGIC_STRAITS.find((s) => s.id === straitId);
  const now = Date.now();
  const pt: [number, number] =
    (strait ? projectLonLat(strait.lon, strait.lat) : null) ?? [1200, 500];

  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - 15).toFixed(1)),
        },
      },
      blockadedStraits: {
        ...(state.blockadedStraits ?? {}),
        [straitId]: player.id,
      },
      mapPulses: [
        {
          id: createUniqueId('pulse_blk'),
          kind: 'battle' as const,
          centroid: pt,
          color: '#38BDF8',
          label: '⚓ BLOCKADE',
          createdAt: now,
        },
        ...(state.mapPulses ?? []),
      ].slice(0, 14),
      notifications: [
        {
          id: createUniqueId('notif_blk'),
          type: 'war' as const,
          title: lang === 'pl' ? 'Blokada Morska Cieśniny!' : 'Maritime Strait Blockaded!',
          message:
            lang === 'pl'
              ? `Flota zablokowała ${strait?.name.pl ?? straitId} (-35% handlu wrogów).`
              : `Navy sealed ${strait?.name.en ?? straitId} (-35% enemy wartime trade).`,
          createdAt: now,
        },
        ...state.notifications,
      ].slice(0, 10),
    },
  };
}

// VERSION 3.0 City & Province Reconstruction
export function reconstructProvinceCity(
  state: GameState,
  provinceId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const prov = state.provinces[provinceId];
  if (!player || !prov || prov.ownerId !== player.id) {
    return { state, error: 'Province is not under your command.' };
  }
  const cost = 14;
  if (player.treasury < cost) {
    return { state, error: `City Reconstruction requires ${cost} PLN.` };
  }

  const now = Date.now();
  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: {
          ...player,
          treasury: Number((player.treasury - cost).toFixed(1)),
          stability: Math.min(100, player.stability + 2),
        },
      },
      provinces: {
        ...state.provinces,
        [prov.id]: {
          ...prov,
          nuclearDevastation: 0,
          assimilated: true,
          economy: Number((prov.economy + 0.85).toFixed(2)),
        },
      },
      mapPulses: [
        {
          id: createUniqueId('pulse_recity'),
          kind: 'recruit' as const,
          centroid: prov.centroid,
          color: '#FBBF24',
          label: '🏙️ REBUILT',
          createdAt: now,
        },
        ...(state.mapPulses ?? []),
      ].slice(0, 14),
      chronicle: [
        {
          id: createUniqueId(`chr_rebuilt_${state.totalDays}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'event' as const,
          title: lang === 'pl' ? 'Odbudowa Miasta' : 'City Reconstruction',
          detail: `${player.displayName}: ${prov.name} (+0.85 Eco, +2% Stab.)`,
          countryIds: [player.id],
        },
        ...state.chronicle,
      ].slice(0, 120),
    },
  };
}

export function resolveRandomEvent(state: GameState, choiceId: string): GameState {
  const evt = state.pendingEvent;
  if (!evt) return state;
  const choice = evt.choices.find((c) => c.id === choiceId) ?? evt.choices[0];
  const player = state.countries[state.playerCountryId];
  if (!choice || !player) {
    return { ...state, pendingEvent: null };
  }

  const nextCountry: CountryState = {
    ...player,
    treasury: Math.max(0, Number((player.treasury + (choice.treasuryDelta ?? 0)).toFixed(1))),
    stability: Math.max(15, Math.min(100, player.stability + (choice.stabilityDelta ?? 0))),
    manpower: Math.max(0, Math.min(player.maxManpower, player.manpower + (choice.manpowerDelta ?? 0))),
    researchPoints: Math.max(0, Number((player.researchPoints + (choice.researchDelta ?? 0)).toFixed(1))),
    goldenAgeDaysLeft: player.goldenAgeDaysLeft + (choice.goldenAgeDays ?? 0),
  };

  let nextProvs = state.provinces;
  const nextPulses = [...(state.mapPulses ?? [])];
  if (evt.targetProvinceId && state.provinces[evt.targetProvinceId]) {
    const tp = state.provinces[evt.targetProvinceId];
    nextProvs = {
      ...state.provinces,
      [tp.id]: {
        ...tp,
        economy: Math.max(0.5, Number((tp.economy + (choice.provinceEconomyDelta ?? 0)).toFixed(2))),
        weather: choice.weatherShift ?? tp.weather,
      },
    };
    if (evt.isClimateEvent) {
      nextPulses.unshift({
        id: createUniqueId(`pulse_clim_${tp.id}`),
        kind: 'climate',
        centroid: tp.centroid,
        color: '#F59E0B',
        label: tp.name,
        createdAt: Date.now(),
      });
    }
  }

  const nextWarming = Math.max(
    0,
    Math.min(100, Number(((state.globalWarmingIndex ?? 24) + (choice.climateDelta ?? 0)).toFixed(1))),
  );

  const entry: ChronicleEntry = {
    id: `chr_evt_${state.totalDays}_${evt.id}`,
    turn: state.turn,
    day: state.day,
    year: state.year,
    monthIndex: state.monthIndex,
    type: 'event',
    title: evt.title,
    detail: `${player.displayName}: ${choice.label}`,
    countryIds: [player.id],
  };

  return {
    ...state,
    provinces: nextProvs,
    countries: {
      ...state.countries,
      [player.id]: nextCountry,
    },
    globalWarmingIndex: nextWarming,
    mapPulses: nextPulses.slice(0, 14),
    pendingEvent: null,
    chronicle: [entry, ...state.chronicle].slice(0, 120),
  };
}

function cloneState(prevState: GameState): GameState {
  const now = Date.now();
  return {
    ...prevState,
    provinces: Object.fromEntries(
      Object.entries(prevState.provinces).map(([k, p]) => [
        k,
        {
          ...p,
          buildings: [...p.buildings],
          units: { ...p.units },
          graffitiTag: p.graffitiTag ? { ...p.graffitiTag } : null,
        },
      ]),
    ),
    countries: Object.fromEntries(
      Object.entries(prevState.countries).map(([k, c]) => [
        k,
        {
          ...c,
          allies: [...c.allies],
          atWarWith: [...c.atWarWith],
          nonAggressionWith: { ...c.nonAggressionWith },
          militaryAccessWith: [...c.militaryAccessWith],
          truceWith: { ...c.truceWith },
          relations: { ...(c.relations ?? {}) },
          guarantees: [...(c.guarantees ?? [])],
          sanctionedBy: [...(c.sanctionedBy ?? [])],
          lendLeaseTo: [...(c.lendLeaseTo ?? [])],
          vassals: [...c.vassals],
          loans: c.loans.map((l) => ({ ...l })),
          tech: { ...c.tech },
          unlockedTechs: [...c.unlockedTechs],
          techQueue: [...c.techQueue],
          budgetSliders: { ...(c.budgetSliders ?? { taxRate: c.taxRate, goodsSpending: 8, investmentsSpending: 6, researchSpending: 8, militarySpending: 100 }) },
          laws: c.laws ? { ...c.laws } : { ...DEFAULT_NATIONAL_LAWS },
          cabinet: { ...c.cabinet },
          stockpiles: { ...c.stockpiles },
          megaprojects: [...c.megaprojects],
          spaceColonies: [...c.spaceColonies],
          generals: (c.generals ?? []).map((g) => ({ ...g })),
          unlockedLegacyPerks: [...(c.unlockedLegacyPerks ?? [])],
        },
      ]),
    ),
    activeMods: prevState.activeMods ? [...prevState.activeMods] : undefined,
    orders: prevState.orders.map((o) => ({ ...o, units: { ...o.units } })),
    recentBattles: [...prevState.recentBattles].slice(0, 24),
    recentMissiles: prevState.recentMissiles.filter((m) => now - m.createdAt < 3500),
    mapPulses: (prevState.mapPulses ?? []).filter((p) => now - p.createdAt < 4600),
    airliftVisuals: (prevState.airliftVisuals ?? []).filter((a: AirliftOrderVisual) => now - a.createdAt < 4800),
    graffitiVisuals: (prevState.graffitiVisuals ?? []).filter((g) => now - g.createdAt < 9000),
    xpPopups: (prevState.xpPopups ?? []).filter((x) => now - x.createdAt < 4500),
    customBlueprints: [...(prevState.customBlueprints ?? [])],
    activeSatellites: (prevState.activeSatellites ?? []).filter((s) => s.expiresDay >= prevState.totalDays),
    blockadedStraits: { ...(prevState.blockadedStraits ?? {}) },
    tradeLog: [...(prevState.tradeLog ?? [])],
    aiSpeechBubbles: (prevState.aiSpeechBubbles ?? []).filter((b) => now - b.createdAt < 8500),
    convoyVisuals: (prevState.convoyVisuals ?? []).filter((c) => now - c.createdAt < 5500),
    orbitalExplosions: (prevState.orbitalExplosions ?? []).filter((e) => now - e.createdAt < 4500),
    provinceBattleHeat: { ...(prevState.provinceBattleHeat ?? {}) },
    chronicle: [...prevState.chronicle],
    notifications: [...prevState.notifications],
    timelapseSnapshots: [...prevState.timelapseSnapshots],
  };
}

// Real-Time Daily Simulation Tick (Age of History III style continuous real-time with active pause)
export function advanceDay(prevState: GameState, lang: Language = 'en'): GameState {
  if (prevState.outcome !== 'ongoing') return prevState;

  const isSpectator = prevState.gameMode === 'bot_spectator';
  let state = cloneState(prevState);
  const hardcore = isHardcoreGeopolitics(state.difficulty, state.uiMode);

  state.totalDays += 1;
  state.day += 1;

  // 1. Advance active marching orders & resolve arrivals/battles smoothly
  const remainingOrders: ArmyOrder[] = [];
  const battles: BattleEvent[] = [];
  let warsWonDelta = 0;
  let pendingXpAmount = 0;
  let pendingXpReason = '';

  for (const order of state.orders) {
    const elapsed = state.totalDays - order.startDay;
    const progress = Math.min(1, elapsed / Math.max(1, order.durationDays));
    if (progress < 1) {
      remainingOrders.push({ ...order, progress });
      continue;
    }

    const from = state.provinces[order.fromProvinceId];
    const to = state.provinces[order.toProvinceId];
    if (!to) continue;

    const attackerCountry = state.countries[order.countryId];
    if (
      to.ownerId === order.countryId ||
      (!order.isAttack && attackerCountry?.militaryAccessWith.includes(to.ownerId))
    ) {
      if (to.ownerId === order.countryId) {
        to.units = addUnits(to.units, order.units);
      } else if (from && from.ownerId === order.countryId) {
        from.units = addUnits(from.units, order.units);
      }
    } else {
      const defenderCountry = state.countries[to.ownerId];
      if (!attackerCountry || !defenderCountry) continue;

      // Automatic Adjacent Border Reserve Reinforcement:
      let reserveTotal = 0;
      let reinforcingNeighbors = 0;
      for (const nId of to.neighbors) {
        if (reinforcingNeighbors >= 2) break;
        const adj = state.provinces[nId];
        if (!adj || adj.id === from?.id || adj.ownerId !== to.ownerId) continue;
        if (getTotalUnits(adj.units) < 3000) continue;
        const reserve = splitUnitsByRatio(adj.units, 0.25);
        const rCount = getTotalUnits(reserve);
        if (rCount >= 500) {
          adj.units = subtractUnits(adj.units, reserve);
          to.units = addUnits(to.units, reserve);
          reserveTotal += rCount;
          reinforcingNeighbors += 1;
        }
      }
      if (reserveTotal > 0 && (to.ownerId === state.playerCountryId || order.countryId === state.playerCountryId)) {
        state.chronicle.unshift({
          id: `chr_res_${state.totalDays}_${to.id}_${battles.length}`,
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'war',
          title: lang === 'pl' ? 'Posiłki przygraniczne' : 'Border Reserve Reinforcement',
          detail: `${defenderCountry.displayName}: +${reserveTotal.toLocaleString()} → ${to.name}`,
          countryIds: [to.ownerId],
        });
      }

      const attMinBonus = attackerCountry.cabinet.defense
        ? CABINET_MINISTERS.find((m) => m.id === attackerCountry.cabinet.defense)?.attackBonus ?? 0
        : 0;
      const genBonus =
        attackerCountry.generals && attackerCountry.generals.length > 0
          ? attackerCountry.generals.reduce((b, g) => Math.max(b, g.attackBonus * (1 + (g.level - 1) * 0.12)), 0)
          : 0;
      const hasWaterStorm = state.waterAlerts.some((w) =>
        w.affectedProvinceIds.includes(to.id),
      );

      const battleResult = resolveProvinceBattle({
        scenarioId: state.scenarioId,
        difficulty: state.difficulty,
        playerCountryId: state.playerCountryId,
        isSpectator,
        attackerId: order.countryId,
        attackerUnits: order.units,
        attackerMilTech: attackerCountry.tech.military,
        attackerLogTech: attackerCountry.tech.logistics,
        defenderProvince: to,
        defenderMilTech: defenderCountry.tech.military,
        battleId: `btl_${state.totalDays}_${order.fromProvinceId}_${to.id}_${battles.length}`,
        isNavalAssault: order.isNaval,
        hasWaterStorm,
        attackerMinisterBonus: attMinBonus + genBonus,
        customBlueprints: state.customBlueprints,
        attackerLaws: attackerCountry.laws,
        defenderLaws: defenderCountry.laws,
        attackerWarExhaustion: attackerCountry.warExhaustion,
        defenderWarExhaustion: defenderCountry.warExhaustion,
        activeMods: state.activeMods,
        attackerHyperMechs: attackerCountry.unlockedTechs.includes('mil_mechs_900099'),
      });

      const hasExplosiveOrdnance =
        (order.units.explosive_artillery ?? 0) +
          (order.units.thermobaric_artillery ?? 0) +
          (order.units.mlrs_launchers ?? 0) >=
        500;
      battles.push(battleResult.event);
      if (!state.provinceBattleHeat) state.provinceBattleHeat = {};
      state.provinceBattleHeat[to.id] = Math.min(100, (state.provinceBattleHeat[to.id] ?? 0) + 28);
      state.mapPulses = [
        {
          id: `pulse_btl_${battleResult.event.id}`,
          kind: hasExplosiveOrdnance ? ('explosion' as const) : ('battle' as const),
          centroid: battleResult.event.centroid,
          color: hasExplosiveOrdnance ? '#FB7185' : battleResult.captured ? '#F59E0B' : '#EF4444',
          label: hasExplosiveOrdnance ? `💥 ${to.name}` : to.name,
          createdAt: Date.now(),
        },
        ...(state.mapPulses ?? []),
      ].slice(0, 14);

      if (battleResult.captured) {
        const oldOwnerId = to.ownerId;
        const wasForeignCapital = to.isCapital;
        if (wasForeignCapital && oldOwnerId !== order.countryId) {
          to.isCapital = false;
          to.isRegionalCapital = true;
        }
        const origAlly =
          (hardcore || state.natoArticle5Enabled !== false) &&
          to.originalCountryId !== order.countryId &&
          attackerCountry.allies.includes(to.originalCountryId) &&
          state.countries[to.originalCountryId] &&
          !state.countries[to.originalCountryId].eliminated
            ? state.countries[to.originalCountryId]
            : null;

        if (origAlly) {
          // Allied Liberation Transfer: returning liberated core territory to living allied owner
          to.ownerId = origAlly.id;
          to.assimilated = true;
          to.assimilationProgress = 100;
          if (from && from.ownerId === order.countryId) {
            from.units = addUnits(from.units, battleResult.survivingAttackers);
          } else {
            to.units = battleResult.survivingAttackers;
          }
          state.chronicle.unshift({
            id: `chr_lib_${state.totalDays}_${to.id}_${battles.length}`,
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'alliance',
            title: lang === 'pl' ? 'Wyzwolenie Terytorium Sojusznika' : 'Allied Liberation Transfer',
            detail: `${attackerCountry.displayName} → ${to.name} returned to ${origAlly.displayName}`,
            countryIds: [order.countryId, origAlly.id],
          });
        } else {
          to.ownerId = order.countryId;
          to.units = battleResult.survivingAttackers;
          to.assimilated = to.originalCountryId === order.countryId;
          to.assimilationProgress = to.assimilated ? 100 : 12;
        }

        // If the defender lost their main capital but still owns provinces, relocate defender's main capital
        if (wasForeignCapital) {
          const remainingDefProvs = Object.values(state.provinces).filter(
            (p) => p.ownerId === oldOwnerId && p.id !== to.id,
          );
          if (remainingDefProvs.length > 0 && state.countries[oldOwnerId]) {
            const newCap = remainingDefProvs.sort((a, b) => b.areaKm2 - a.areaKm2)[0];
            newCap.isCapital = true;
            newCap.isRegionalCapital = false;
            state.countries[oldOwnerId].mainCapitalProvinceId = newCap.id;
          }
        }

        // General leveling on victory
        if (attackerCountry.generals && attackerCountry.generals.length > 0) {
          const gen = attackerCountry.generals[0];
          gen.xp += 15;
          if (gen.xp >= gen.level * 60) {
            gen.xp -= gen.level * 60;
            gen.level += 1;
            gen.attackBonus = Number((gen.attackBonus + 0.02).toFixed(2));
            gen.defenseBonus = Number((gen.defenseBonus + 0.02).toFixed(2));
          }
        }

        if (order.countryId === state.playerCountryId) {
          pendingXpAmount += 35;
          pendingXpReason = `Captured ${to.name}`;
          attackerCountry.legacyPoints = (attackerCountry.legacyPoints ?? 0) + 5;
        }

        const attName = attackerCountry.displayName || loc(attackerCountry.name, lang);
        const defName = defenderCountry.displayName || loc(defenderCountry.name, lang);

        if (order.countryId === state.playerCountryId || oldOwnerId === state.playerCountryId) {
          const now = Date.now();
          state.notifications.unshift({
            id: `notif_cap_${now}_${battles.length}`,
            type: oldOwnerId === state.playerCountryId ? 'defeat' : 'conquest',
            title:
              oldOwnerId === state.playerCountryId
                ? lang === 'pl'
                  ? 'Utracono prowincję!'
                  : 'Province Lost!'
                : origAlly
                ? lang === 'pl'
                  ? 'Wyzwolono Sojusznika!'
                  : 'Allied Territory Liberated!'
                : lang === 'pl'
                ? 'Zdobyto prowincję!'
                : 'Province Captured!',
            message: origAlly ? `${to.name} → ${origAlly.displayName}` : `${attName} → ${to.name} (${defName})`,
            createdAt: now,
          });
        }

        if (
          order.countryId === state.playerCountryId ||
          oldOwnerId === state.playerCountryId ||
          isSpectator ||
          battles.length <= 4
        ) {
          state.chronicle.unshift({
            id: `chr_cap_${state.totalDays}_${to.id}_${battles.length}`,
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'conquest',
            title: lang === 'pl' ? 'Podbój prowincji' : 'Province Captured',
            detail: `${attName} → ${to.name} (${defName})`,
            countryIds: [order.countryId, oldOwnerId],
          });
        }
      } else {
        to.units = battleResult.survivingDefenders;
        if (from && from.ownerId === order.countryId) {
          from.units = addUnits(from.units, battleResult.survivingAttackers);
        }
        if (to.ownerId === state.playerCountryId && !battleResult.event.attackerWon) {
          pendingXpAmount += 18;
          pendingXpReason = `Defended ${to.name}`;
        }
        if (order.countryId === state.playerCountryId) {
          const defName = defenderCountry.displayName || loc(defenderCountry.name, lang);
          state.notifications.unshift({
            id: createUniqueId('notif_repel'),
            type: 'war',
            title: lang === 'pl' ? 'Atak odparty!' : 'Attack Repelled!',
            message: `${defName} defended ${to.name} (-${battleResult.event.attackerLosses.toLocaleString()} troops)`,
            createdAt: Date.now(),
          });
        }
      }
    }
  }

  state.orders = remainingOrders;
  if (battles.length > 0 || state.totalDays % 5 === 0) {
    recomputeSupplyNetwork(state.provinces);
  }
  if (state.totalDays % 10 === 0) {
    for (const p of Object.values(state.provinces)) {
      if (p.supplied === false && (p.encircledDays ?? 0) >= 8 && getTotalUnits(p.units) > 500) {
        p.units = scaleUnits(p.units, 0.97);
      }
    }
  }
  if (pendingXpAmount > 0) {
    state = grantCommanderXp(state, pendingXpAmount, pendingXpReason);
  }

  // Daily passive MP recharge, Golden Age countdown, & queued Tech Tree auto-unlock
  for (const c of Object.values(state.countries)) {
    if (c.eliminated) continue;
    if (c.goldenAgeDaysLeft > 0) c.goldenAgeDaysLeft -= 1;
    if (state.totalDays % 6 === 0 && c.movementPoints < c.maxMovementPoints) {
      c.movementPoints = Math.min(c.maxMovementPoints, c.movementPoints + 1);
    }
    if (c.isPlayer && c.techQueue.length > 0) {
      const nextId = c.techQueue[0];
      const def = TECH_NODE_MAP[nextId];
      if (def && canUnlockTechNode(c.unlockedTechs, nextId) && c.researchPoints >= def.costRp) {
        c.researchPoints = Number((c.researchPoints - def.costRp).toFixed(1));
        c.unlockedTechs.push(nextId);
        c.techQueue.shift();
        if (def.militaryLevelGain) c.tech.military += def.militaryLevelGain;
        if (def.economyLevelGain) c.tech.economy += def.economyLevelGain;
        if (def.logisticsLevelGain) {
          c.tech.logistics += def.logisticsLevelGain;
          c.maxMovementPoints = 8 + c.tech.logistics + (c.megaprojects.includes('transcontinental_rail') ? 2 : 0);
        }
        if (nextId === 'log_orbital_shields') c.orbitalShieldActive = true;
      }
    }
  }

  // Periodic AI operations (every 10 days)
  if (state.totalDays % 10 === 0) {
    const aiResult = generateAiOrdersAndActions(state, lang);
    for (let i = aiResult.chronicleEntries.length - 1; i >= 0; i--) {
      const entry = aiResult.chronicleEntries[i];
      state.chronicle.unshift(entry);
      if (entry.type === 'war' || entry.type === 'peace') {
        state.breakingNews = pushBreakingNews(state.breakingNews, entry.type, entry.detail, state);
      }
    }
    state.orders.push(...aiResult.orders);
    if (aiResult.pendingWarPrompt && state.peacefulStartEnabled && state.gameMode === 'player' && !state.pendingWarPrompt) {
      state.pendingWarPrompt = aiResult.pendingWarPrompt;
      state.simPaused = true;
    }
  }

  // Periodic Smart Auto-Pilot daily strategic oversight (every 6 days)
  if (state.autoPilotEnabled && state.gameMode === 'player' && state.totalDays % 6 === 0) {
    const apRes = runAutoPilotCommand(state, lang, { allowAirlift: false });
    Object.assign(state, apRes.state);
  }

  // Periodic Maritime Water Alerts update (every 18 days)
  if (state.totalDays % 18 === 0) {
    state.waterAlerts = generateWaterAlerts(state.provinces, state.season, state.totalDays);
    const playerAffected = state.waterAlerts.some((wa) =>
      wa.affectedProvinceIds.some((pid) => state.provinces[pid]?.ownerId === state.playerCountryId),
    );
    if (playerAffected && state.gameMode === 'player') {
      state.notifications.unshift({
        id: createUniqueId('notif_walert'),
        type: 'alert',
        title: lang === 'pl' ? 'ALERT WODNY' : 'WATER ALERT: Storm Warning',
        message:
          lang === 'pl'
            ? 'Silny sztorm na wybrzeżu opóźnia operacje morskie!'
            : 'Severe maritime storm delays coastal & amphibious operations!',
        createdAt: Date.now(),
      });
    }
  }

  // 2. Monthly economy, Budget Sliders, Research, Assimilation, Manpower, Loans, Weather & Date rollover
  let nextPendingEvent = state.pendingEvent;
  if (state.day > 30) {
    state.day = 1;
    const scenario = SCENARIOS[state.scenarioId];
    const totalMonths = state.monthIndex + scenario.monthsPerTurn;
    state.year = state.year + Math.floor(totalMonths / 12);
    state.monthIndex = totalMonths % 12;
    state.season = getSeasonFromMonth(state.monthIndex);
    state.turn += 1;

    const summaries = computeCountrySummaries(state);
    const uniCountByCountry: Record<string, number> = {};
    const libCountByCountry: Record<string, number> = {};
    for (const prov of Object.values(state.provinces)) {
      if (prov.buildings.includes('university')) {
        uniCountByCountry[prov.ownerId] = (uniCountByCountry[prov.ownerId] ?? 0) + 1;
      }
      if (prov.buildings.includes('library')) {
        libCountByCountry[prov.ownerId] = (libCountByCountry[prov.ownerId] ?? 0) + 1;
      }
    }

    for (const country of Object.values(state.countries)) {
      const sum = summaries[country.id];
      if (!sum || sum.provinceCount === 0) {
        if (!country.eliminated && country.id !== state.playerCountryId) {
          if (state.countries[state.playerCountryId]?.atWarWith.includes(country.id)) {
            warsWonDelta += 1;
          }
          state.chronicle.unshift({
            id: `chr_elim_${state.totalDays}_${country.id}`,
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'conquest',
            title: lang === 'pl' ? 'Upadek państwa' : 'Nation Fallen',
            detail: `${country.displayName || loc(country.name, lang)} lost its final provinces.`,
            countryIds: [country.id],
          });
        }
        country.eliminated = true;
        country.manpower = 0;
        continue;
      }

      const lawBonuses = getNationalLawBonuses(country.laws);
      const modResearchMult = country.isPlayer && state.activeMods ? getActiveModBonuses(state.activeMods).researchMult : 1.0;

      country.treasury = Math.max(0, Number((country.treasury + sum.incomePerTurn).toFixed(1)));
      country.legacyPoints = (country.legacyPoints ?? 0) + 4;

      const sciMin = country.cabinet.science
        ? CABINET_MINISTERS.find((m) => m.id === country.cabinet.science)?.researchBonus ?? 0
        : 0;
      const legacyRpMult = country.unlockedLegacyPerks?.includes('leg_academy_patron') ? 1.25 : 1.0;
      const faithRpMult = country.resurrectedFaithId === 'hellenic' ? 1.15 : 1.0;
      const sliderRpMult = 1 + ((country.budgetSliders?.researchSpending ?? 8) - 8) * 0.025;
      const spaceRp = country.spaceColonies.reduce((acc, nid) => {
        const sn = SPACE_OCEAN_NODES.find((x) => x.id === nid);
        return acc + (sn?.researchPerMonth ?? 0);
      }, 0);
      const megaRp = country.megaprojects.includes('fusion_core') ? 12 : 0;
      const uniResearch = (uniCountByCountry[country.id] ?? 0) * 3.5 + (libCountByCountry[country.id] ?? 0) * 1.8;
      const rawRp =
        (6 + Math.floor(sum.provinceCount * 1.5) + uniResearch + spaceRp + megaRp) *
        (1 + sciMin) *
        legacyRpMult *
        faithRpMult *
        sliderRpMult *
        lawBonuses.researchMult *
        modResearchMult;
      country.researchPoints = Number((country.researchPoints + rawRp).toFixed(1));

      const dysonMp = country.unlockedTechs.includes('log_dyson_900099') ? 4 : 0;
      country.maxMovementPoints =
        8 + country.tech.logistics + (country.megaprojects.includes('transcontinental_rail') ? 2 : 0) + dysonMp;
      country.movementPoints = country.maxMovementPoints;
      country.diplomacyPoints = country.maxDiplomacyPoints;

      const manpowerRecovery = Math.max(1100, Math.round(sum.population * 0.0008 * lawBonuses.manpowerMult));
      country.maxManpower = Math.max(35000, Math.min(6_500_000, Math.round(sum.population * 0.045 * lawBonuses.manpowerMult)));
      country.manpower = Math.min(country.maxManpower, country.manpower + manpowerRecovery);

      const effTax = country.budgetSliders?.taxRate ?? country.taxRate;
      const goodsSlider = country.budgetSliders?.goodsSpending ?? 8;
      let stabDelta = lawBonuses.stabilityMonthlyDelta;
      if (effTax > 25) stabDelta -= Math.ceil((effTax - 25) / 5);
      else if (effTax <= 14) stabDelta += 1;
      if (goodsSlider >= 14) stabDelta += goodsSlider >= 22 ? 2 : 1;
      country.stability = Math.max(15, Math.min(100, Number((country.stability + stabDelta).toFixed(1))));

      const warExDelta =
        country.atWarWith.length > 0
          ? 1.5 + lawBonuses.warExhaustionMonthlyDelta
          : -3 + lawBonuses.warExhaustionMonthlyDelta;
      country.warExhaustion = Math.max(0, Math.min(100, Number(((country.warExhaustion ?? 0) + warExDelta).toFixed(1))));

      // Separatist rebel unrest if stability falls critically low (<24%)
      if (country.stability < 24 && state.turn % 2 === 0 && sum.provinceCount > 1) {
        const unrestProv = Object.values(state.provinces).find(
          (p) => p.ownerId === country.id && !p.isCapital && (!p.assimilated || sum.provinceCount > 3),
        );
        if (unrestProv) {
          unrestProv.units = scaleUnits(unrestProv.units, 0.78);
          unrestProv.happiness = Math.max(10, (unrestProv.happiness ?? 60) - 18);
          if (country.isPlayer) {
            state.notifications.unshift({
              id: createUniqueId(`notif_rebel_${country.id}`),
              type: 'alert',
              title: lang === 'pl' ? 'Bunt Separatystów!' : 'Separatist Rebel Uprising!',
              message: `${unrestProv.name}: -22% garrison due to low stability (${Math.round(country.stability)}%).`,
              createdAt: Date.now(),
            });
          }
        }
      }

      country.loans = country.loans
        .map((l) => ({
          ...l,
          remainingTotal: Math.max(0, Number((l.remainingTotal - l.perTurnPayment).toFixed(1))),
          turnsLeft: l.turnsLeft - 1,
        }))
        .filter((l) => l.turnsLeft > 0 && l.remainingTotal > 0.1);

      for (const [otherId, rem] of Object.entries(country.truceWith)) {
        if (rem <= 1) delete country.truceWith[otherId];
        else country.truceWith[otherId] = rem - 1;
      }
      for (const [otherId, rem] of Object.entries(country.nonAggressionWith)) {
        if (rem <= 1) delete country.nonAggressionWith[otherId];
        else country.nonAggressionWith[otherId] = rem - 1;
      }
    }

    // Monthly 5-year (60 mo) peace war reparations transfer
    if ((state.peaceReparations?.length ?? 0) > 0) {
      const nextReps = [];
      for (const pact of state.peaceReparations!) {
        const payer = state.countries[pact.payerId];
        const receiver = state.countries[pact.receiverId];
        if (!payer || !receiver || payer.eliminated || receiver.eliminated || payer.atWarWith.includes(receiver.id)) {
          continue;
        }
        const paid = Math.min(payer.treasury, pact.amountPerTurn);
        payer.treasury = Math.max(0, Number((payer.treasury - paid).toFixed(1)));
        receiver.treasury = Number((receiver.treasury + paid).toFixed(1));
        if (pact.turnsLeft > 1) {
          nextReps.push({ ...pact, turnsLeft: pact.turnsLeft - 1 });
        }
      }
      state.peaceReparations = nextReps;
    }

    // Commodity price drift
    for (const key of Object.keys(state.globalMarket.prices) as CommodityId[]) {
      const wave = Math.sin(state.turn * 1.3 + key.length * 2.1);
      const nextPrice = Number(
        Math.max(2.5, Math.min(35, state.globalMarket.prices[key] * (1 + wave * 0.07))).toFixed(2),
      );
      state.globalMarket.trends[key] =
        nextPrice > state.globalMarket.prices[key]
          ? 'up'
          : nextPrice < state.globalMarket.prices[key]
          ? 'down'
          : 'flat';
      state.globalMarket.prices[key] = nextPrice;
    }

    // Rotate World Council resolution every 2 months
    if (state.turn % 2 === 0) {
      const nextRes = WORLD_COUNCIL_RESOLUTIONS[state.turn % WORLD_COUNCIL_RESOLUTIONS.length];
      state.worldCouncil = {
        ...state.worldCouncil,
        activeResolutionId: nextRes.id,
        yesVotes: 3 + (state.turn % 4),
        noVotes: 2 + (state.turn % 3),
        playerVoted: null,
        nextVoteDay: state.totalDays + 60,
      };
    }

    // Natural nuclear winter cooling & Global Warming Index update + province Happiness / Assimilation / Dev
    if (state.nuclearWinterLevel > 0) {
      state.nuclearWinterLevel = Math.max(0, state.nuclearWinterLevel - 2);
    }

    let factoryCount = 0;
    let ecoWarmingOffset = 0;
    let idx = 0;
    for (const prov of Object.values(state.provinces)) {
      if (prov.buildings.includes('factory')) factoryCount += 1;
      if (prov.buildings.includes('nuclear_reactor')) ecoWarmingOffset += 0.12;
      const growth = prov.buildings.includes('farm') ? 1.008 : 1.002;
      prov.population = Math.round(prov.population * growth);
      prov.weather = computeProvinceWeather(prov.centroid, state.season, state.turn, idx);
      prov.temperatureC = computeProvinceTemperatureC({
        centroid: prov.centroid,
        season: state.season,
        weather: prov.weather,
        globalWarmingIndex: state.globalWarmingIndex,
        nuclearWinterLevel: state.nuclearWinterLevel,
        provSeedIndex: idx,
        totalDays: state.totalDays,
      });
      idx++;
      if (prov.nuclearDevastation && prov.nuclearDevastation > 0) {
        prov.nuclearDevastation = Math.max(0, prov.nuclearDevastation - 4);
      }

      const owner = state.countries[prov.ownerId];
      if (owner) {
        // Assimilation progress & happiness drift
        if (!prov.assimilated) {
          const step = owner.unlockedLegacyPerks?.includes('leg_civic_harmony') ? 18 : 9;
          prov.assimilationProgress = Math.min(100, (prov.assimilationProgress ?? 10) + step);
          if (prov.assimilationProgress >= 100) prov.assimilated = true;
        }
        const targetHappy = Math.max(
          25,
          Math.min(
            99,
            Math.round(64 + (owner.budgetSliders?.goodsSpending ?? 8) * 1.4 - (owner.budgetSliders?.taxRate ?? owner.taxRate) * 0.45),
          ),
        );
        prov.happiness = Math.round(((prov.happiness ?? 75) * 0.7 + targetHappy * 0.3));
        if ((owner.budgetSliders?.investmentsSpending ?? 6) >= 12 && prov.isCapital) {
          prov.economy = Number((prov.economy + 0.04).toFixed(2));
        }

        // Extreme Cold or Extreme Heat attrition
        if (owner.atWarWith.length > 0 && !prov.assimilated && owner.resurrectedFaithId !== 'norse_asatru') {
          const attr = getExtremeClimateAttrition(
            prov.temperatureC,
            owner.tech.logistics,
            owner.isPlayer && (state.difficulty === 'world_conquest' || state.difficulty === 'very_easy_plus'),
          );
          if (attr.attritionRate > 0 && getTotalUnits(prov.units) > 1200) {
            prov.units = scaleUnits(prov.units, 1 - attr.attritionRate * 0.45);
          }
        }
      }
    }
    for (const c of Object.values(state.countries)) {
      if (c.eliminated) continue;
      if (c.unlockedTechs.includes('eco_fusion')) ecoWarmingOffset += 0.35;
      if (c.megaprojects.includes('fusion_core')) ecoWarmingOffset += 0.45;
      if (c.megaprojects.includes('deep_ocean_arcology')) ecoWarmingOffset += 0.3;
    }
    const greenCouncil = state.worldCouncil.passedEffects.includes('res_green_maritime') ? 0.5 : 0;
    const rawWarmDelta = factoryCount * 0.045 - ecoWarmingOffset - greenCouncil + (state.nuclearWinterLevel > 20 ? -0.4 : 0.15);
    state.globalWarmingIndex = Math.max(
      0,
      Math.min(100, Number(((state.globalWarmingIndex ?? 24) + rawWarmDelta).toFixed(1))),
    );

    // Record Timelapse Snapshot
    const owners: Record<string, string> = {};
    for (const p of Object.values(state.provinces)) owners[p.id] = p.ownerId;
    state.timelapseSnapshots.push({
      totalDays: state.totalDays,
      year: state.year,
      monthIndex: state.monthIndex,
      owners,
    });
    if (state.timelapseSnapshots.length > 60) {
      state.timelapseSnapshots.shift();
    }

    // Decay War Intensity Heatmap
    if (state.provinceBattleHeat) {
      for (const pid of Object.keys(state.provinceBattleHeat)) {
        const nextVal = Number((state.provinceBattleHeat[pid] * 0.86).toFixed(1));
        if (nextVal < 1) delete state.provinceBattleHeat[pid];
        else state.provinceBattleHeat[pid] = nextVal;
      }
    }

    // Historical 1939 Romania -> Poland Ammunition & Gold Transit Convoy
    if (
      state.scenarioId === '1939' &&
      !state.romaniaConvoyUsed &&
      state.year === 1939 &&
      state.monthIndex >= 8 &&
      state.countries['616'] &&
      !state.countries['616'].eliminated &&
      state.countries['642'] &&
      !state.countries['642'].eliminated
    ) {
      const convoyApplied = requestRomanianConvoy(state, lang);
      if (!convoyApplied.error) {
        state = convoyApplied.state;
      }
    }

    // Dynamic AI Speech Bubbles when player grows large or overtakes major rivals
    if (!isSpectator && state.turn % 4 === 0) {
      const playerSum = summaries[state.playerCountryId];
      if (playerSum && playerSum.provinceCount > 0) {
        const rivals = Object.values(summaries)
          .filter((s) => s.countryId !== state.playerCountryId && s.provinceCount >= 2 && s.areaKm2 > 0)
          .sort((a, b) => b.areaKm2 - a.areaKm2)
          .slice(0, 6);
        const targetRival = rivals[state.turn % Math.max(1, rivals.length)];
        if (targetRival && playerSum.areaKm2 > targetRival.areaKm2 * 0.85) {
          const capProv = Object.values(state.provinces).find(
            (p) => p.ownerId === targetRival.countryId && p.isCapital,
          );
          if (capProv) {
            const pName = state.countries[state.playerCountryId]?.displayName ?? 'Player';
            const line =
              lang === 'pl'
                ? `${pName} rośnie zbyt szybko!`
                : `${pName} is expanding too fast!`;
            const bubble: AiSpeechBubble = {
              id: createUniqueId(`bbl_${state.turn}_${targetRival.countryId}`),
              countryId: targetRival.countryId,
              centroid: capProv.centroid,
              text: line,
              createdAt: Date.now(),
            };
            state.aiSpeechBubbles = [bubble, ...(state.aiSpeechBubbles ?? [])].slice(0, 4);
          }
        }
      }
    }

    // Random & Climate Events every 3 months (Quiet Corner Alerts by default -> non-blocking corner toast)
    if (state.turn % 3 === 0) {
      const playerOwnedList = Object.values(state.provinces).filter(
        (p) => p.ownerId === state.playerCountryId,
      );
      const eventTargetProv =
        playerOwnedList[state.turn % Math.max(1, playerOwnedList.length)] ??
        Object.values(state.provinces)[state.turn % Object.keys(state.provinces).length];
      const forceClimate = (state.globalWarmingIndex ?? 0) >= 34 && state.turn % 6 === 0;
      const evt = buildPendingEvent(state.turn, lang, eventTargetProv, forceClimate);
      if (isSpectator) {
        state.chronicle.unshift({
          id: createUniqueId(`chr_gevt_${state.turn}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'event',
          title: evt.title,
          detail: evt.description,
          countryIds: [],
        });
      } else if (state.quietCornerAlerts !== false) {
        const autoChoice = evt.choices[0];
        const pCountry = state.countries[state.playerCountryId];
        if (pCountry && autoChoice) {
          pCountry.treasury = Math.max(0, Number((pCountry.treasury + (autoChoice.treasuryDelta ?? 0)).toFixed(1)));
          pCountry.stability = Math.max(15, Math.min(100, pCountry.stability + (autoChoice.stabilityDelta ?? 0)));
          pCountry.manpower = Math.min(pCountry.maxManpower, pCountry.manpower + (autoChoice.manpowerDelta ?? 0));
          pCountry.researchPoints = Number((pCountry.researchPoints + (autoChoice.researchDelta ?? 0)).toFixed(1));
          pCountry.goldenAgeDaysLeft = pCountry.goldenAgeDaysLeft + (autoChoice.goldenAgeDays ?? 0);
          state.globalWarmingIndex = Math.max(
            0,
            Math.min(100, Number(((state.globalWarmingIndex ?? 24) + (autoChoice.climateDelta ?? 0)).toFixed(1))),
          );
          if (evt.targetProvinceId && state.provinces[evt.targetProvinceId]) {
            const tp = state.provinces[evt.targetProvinceId];
            tp.economy = Math.max(0.5, Number((tp.economy + (autoChoice.provinceEconomyDelta ?? 0)).toFixed(2)));
            if (autoChoice.weatherShift) tp.weather = autoChoice.weatherShift;
          }
          state.notifications.unshift({
            id: createUniqueId(`notif_qevt_${state.turn}`),
            type: evt.isClimateEvent ? 'alert' : 'info',
            title: evt.title,
            message: `${autoChoice.label} · ${evt.targetProvinceName ?? pCountry.displayName}`,
            createdAt: Date.now(),
          });
          state.chronicle.unshift({
            id: createUniqueId(`chr_qevt_${state.turn}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'event',
            title: evt.title,
            detail: `${pCountry.displayName}: ${autoChoice.label}`,
            countryIds: [pCountry.id],
          });
        }
      } else if (!nextPendingEvent) {
        nextPendingEvent = evt;
      }
    }
  }

  // 3. Check Victory / Defeat conditions & VERY EASY+ / EXTREMELY EASY+ Comeback Protocol
  let summariesNow = computeCountrySummaries(state);
  const totalProvs = Object.keys(state.provinces).length;
  let outcome: GameState['outcome'] = 'ongoing';
  let peakAreaKm2 = prevState.peakAreaKm2;

  if (!isSpectator && (state.difficulty === 'very_easy_plus' || state.difficulty === 'extremely_easy_plus')) {
    const player = state.countries[state.playerCountryId];
    const playerSum = summariesNow[state.playerCountryId];
    const playerProvs = Object.values(state.provinces).filter((p) => p.ownerId === state.playerCountryId);
    const originalCount = Math.max(
      1,
      Object.values(state.provinces).filter((p) => p.originalCountryId === state.playerCountryId).length,
    );
    const lostThreshold = Math.max(2, Math.floor(originalCount * 0.15));
    const severelyReduced =
      playerProvs.length > 0 &&
      (playerProvs.length <= lostThreshold || (playerSum?.totalArmy ?? 0) < 4000);

    if (
      player &&
      !player.eliminated &&
      player.atWarWith.length > 0 &&
      severelyReduced &&
      state.totalDays - (state.lastComebackDay ?? -100) >= 30
    ) {
      const bastion = playerProvs.find((p) => p.isCapital) ?? playerProvs[0];
      const scenario = SCENARIOS[state.scenarioId];
      const primaryUnit = scenario.unitRoster[0]?.id ?? 'infantry';
      const armorUnit = scenario.unitRoster[1]?.id ?? primaryUnit;
      bastion.units[primaryUnit] = (bastion.units[primaryUnit] ?? 0) + 10000;
      bastion.units[armorUnit] = (bastion.units[armorUnit] ?? 0) + 4000;

      player.treasury = Number((player.treasury + 140).toFixed(1));
      player.manpower = Math.min(player.maxManpower, player.manpower + 35000);
      player.stability = Math.min(100, player.stability + 20);
      player.movementPoints = player.maxMovementPoints;

      state.comebackTriggeredCount = (state.comebackTriggeredCount ?? 0) + 1;
      state.lastComebackDay = state.totalDays;
      const now = Date.now();
      state.mapPulses = [
        {
          id: createUniqueId('pulse_comeback'),
          kind: 'comeback' as const,
          centroid: bastion.centroid,
          color: '#34D399',
          label: 'COMEBACK +14K',
          createdAt: now,
        },
        ...(state.mapPulses ?? []),
      ].slice(0, 14);
      state.notifications.unshift({
        id: createUniqueId('notif_comeback'),
        type: 'conquest',
        title: lang === 'pl' ? 'Protokół Ratunkowy VERY EASY+!' : 'Emergency Comeback Protocol Activated!',
        message:
          lang === 'pl'
            ? `+140 PLN, +35 000 rezerw oraz 14 000 elitarnych jednostek w ${bastion.name}!`
            : `+140 PLN, +35,000 Manpower & 14,000 Elite Divisions deployed in ${bastion.name}!`,
        createdAt: now,
      });
      state.chronicle.unshift({
        id: `chr_comeback_${state.totalDays}`,
        turn: state.turn,
        day: state.day,
        year: state.year,
        monthIndex: state.monthIndex,
        type: 'event',
        title: lang === 'pl' ? 'Kontrofensywa Ratunkowa' : 'Emergency Comeback Protocol',
        detail: `${player.displayName}: +14,000 elite troops & +140 PLN in ${bastion.name}`,
        countryIds: [player.id],
      });
      summariesNow = computeCountrySummaries(state);
    }
  }

  if (isSpectator) {
    const leader = Object.values(summariesNow)
      .filter((s) => s.provinceCount > 0)
      .sort((a, b) => b.provinceCount - a.provinceCount)[0];
    if (leader && leader.provinceCount === totalProvs && !state.eternalEmpireMode) {
      outcome = 'victory';
    }
    peakAreaKm2 = Math.max(prevState.peakAreaKm2, leader?.areaKm2 ?? 0);
  } else {
    const playerSum = summariesNow[state.playerCountryId];
    const playerProvs = playerSum?.provinceCount ?? 0;
    if (playerProvs === 0) {
      outcome = 'defeat';
    } else if (totalProvs > 0 && playerProvs === totalProvs && !state.eternalEmpireMode) {
      // True 100% World Conquest requirement!
      outcome = 'victory';
    }
    peakAreaKm2 = Math.max(prevState.peakAreaKm2, playerSum?.areaKm2 ?? 0);
  }

  return {
    ...state,
    recentBattles: [...battles, ...state.recentBattles].slice(0, 24),
    chronicle: state.chronicle.slice(0, 120),
    pendingEvent: outcome === 'ongoing' ? nextPendingEvent : null,
    notifications: state.notifications.slice(0, 10),
    outcome,
    peakAreaKm2,
    warsWon: prevState.warsWon + warsWonDelta,
    battlesFought: prevState.battlesFought + battles.length,
  };
}

export function advanceDays(prevState: GameState, days: number, lang: Language = 'en'): GameState {
  let curr = prevState;
  for (let i = 0; i < days; i++) {
    if (curr.outcome !== 'ongoing') break;
    curr = advanceDay(curr, lang);
  }
  return curr;
}

// Execute a full 30-day economic & military simulation cycle
export function executeTurn(prevState: GameState, lang: Language = 'en'): GameState {
  return advanceDays(prevState, 30, lang);
}

// ============================================================
// VERSION 4.0 GAMEPLAY & DIPLOMACY ACTIONS
// ============================================================

export function continueEternalEmpire(state: GameState): GameState {
  return {
    ...state,
    outcome: 'ongoing',
    eternalEmpireMode: true,
    simPaused: false,
  };
}

export function togglePeacefulStart(state: GameState, enabled: boolean): GameState {
  return {
    ...state,
    peacefulStartEnabled: enabled,
  };
}

export function resolveWarPrompt(
  state: GameState,
  acceptWar: boolean,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const prompt = state.pendingWarPrompt;
  if (!prompt) return { state };
  const player = state.countries[state.playerCountryId];
  const attacker = state.countries[prompt.attackerId];
  if (!player || !attacker) {
    return { state: { ...state, pendingWarPrompt: null } };
  }

  if (!acceptWar) {
    if (!prompt.vetoAllowed) {
      return {
        state,
        error:
          lang === 'pl'
            ? 'W trybie EXTREME ULTRA IMPOSSIBLE weta dyplomatyczne są zablokowane!'
            : 'Diplomatic Veto is disabled in EXTREME ULTRA IMPOSSIBLE mode!',
      };
    }
    if (player.diplomacyPoints < prompt.vetoDpCost) {
      return {
        state,
        error: `Diplomatic Veto requires ${prompt.vetoDpCost} Diplomacy Points (DP).`,
      };
    }
    const nextCountries = { ...state.countries };
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - prompt.vetoDpCost,
      truceWith: { ...player.truceWith, [attacker.id]: 4 },
    };
    nextCountries[attacker.id] = {
      ...attacker,
      truceWith: { ...attacker.truceWith, [player.id]: 4 },
    };
    return {
      state: grantCommanderXp(
        {
          ...state,
          countries: nextCountries,
          pendingWarPrompt: null,
          chronicle: [
            {
              id: createUniqueId(`chr_veto_${state.totalDays}`),
              turn: state.turn,
              day: state.day,
              year: state.year,
              monthIndex: state.monthIndex,
              type: 'peace' as const,
              title: lang === 'pl' ? 'Weto Dyplomatyczne' : 'Diplomatic Veto Enforced',
              detail: `${player.displayName} averted war with ${attacker.displayName} (4-mo truce).`,
              countryIds: [player.id, attacker.id],
            },
            ...state.chronicle,
          ].slice(0, 120),
        },
        15,
        'Diplomatic Veto',
      ),
    };
  }

  // Player accepted war: formalize state of war & trigger Article 5 collective defense for defender's allies
  const nextCountries = cloneState(state).countries;
  const p = nextCountries[player.id];
  const a = nextCountries[attacker.id];
  const nextChronicle = [...state.chronicle];
  const nextNotifications = [...state.notifications];

  if (!p.atWarWith.includes(a.id)) p.atWarWith.push(a.id);
  if (!a.atWarWith.includes(p.id)) a.atWarWith.push(p.id);
  p.relations = { ...p.relations, [a.id]: -100 };
  a.relations = { ...a.relations, [p.id]: -100 };

  triggerArticle5AndBreakPacts(state, nextCountries, a.id, p.id, lang, nextChronicle, nextNotifications);

  nextChronicle.unshift({
    id: createUniqueId(`chr_war_acc_${state.totalDays}`),
    turn: state.turn,
    day: state.day,
    year: state.year,
    monthIndex: state.monthIndex,
    type: 'war',
    title: lang === 'pl' ? 'Wybuch Wojny' : 'War Accepted',
    detail: `${a.displayName} ⚔️ ${p.displayName}`,
    countryIds: [a.id, p.id],
  });

  return {
    state: {
      ...state,
      countries: nextCountries,
      pendingWarPrompt: null,
      chronicle: nextChronicle.slice(0, 120),
      notifications: nextNotifications.slice(0, 10),
      breakingNews: pushBreakingNews(state.breakingNews, 'war', `${a.displayName} ⚔️ ${p.displayName}`, state),
    },
  };
}

export function adjustRelations(
  state: GameState,
  targetCountryId: string,
  direction: 'improve' | 'insult',
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id) {
    return { state, error: 'Invalid target nation.' };
  }
  if (player.diplomacyPoints < 1) {
    return { state, error: 'Requires 1 Diplomacy Point (DP).' };
  }

  const delta = direction === 'improve' ? 18 : -24;
  const curRel = player.relations?.[target.id] ?? 0;
  const nextRel = Math.max(-100, Math.min(100, curRel + delta));

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            diplomacyPoints: player.diplomacyPoints - 1,
            relations: { ...player.relations, [target.id]: nextRel },
          },
          [target.id]: {
            ...target,
            relations: { ...target.relations, [player.id]: nextRel },
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_rel'),
            type: direction === 'improve' ? ('alliance' as const) : ('war' as const),
            title:
              direction === 'improve'
                ? lang === 'pl'
                  ? 'Poprawiono Relacje'
                  : 'Relations Improved'
                : lang === 'pl'
                ? 'Zniewaga Dyplomatyczna'
                : 'Diplomatic Insult Sent',
            message: `${target.displayName}: ${curRel} → ${nextRel}`,
            createdAt: Date.now(),
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      10,
      direction === 'improve' ? 'Improved Relations' : 'Diplomatic Insult',
    ),
  };
}

export function proposeExtendedDiplomacy(
  state: GameState,
  targetCountryId: string,
  action: 'guarantee' | 'sanctions' | 'lend_lease',
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id || target.eliminated) {
    return { state, error: 'Invalid target nation.' };
  }
  if (player.diplomacyPoints < 1) return { state, error: 'Requires 1 Diplomacy Point (DP).' };

  const now = Date.now();
  const nextCountries = { ...state.countries };

  if (action === 'guarantee') {
    const active = player.guarantees?.includes(target.id);
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      guarantees: active
        ? player.guarantees.filter((id) => id !== target.id)
        : [...(player.guarantees ?? []), target.id],
      relations: { ...player.relations, [target.id]: Math.min(100, (player.relations?.[target.id] ?? 0) + (active ? -10 : 20)) },
    };
  } else if (action === 'sanctions') {
    const already = target.sanctionedBy?.includes(player.id);
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      relations: { ...player.relations, [target.id]: Math.max(-100, (player.relations?.[target.id] ?? 0) - 25) },
    };
    nextCountries[target.id] = {
      ...target,
      sanctionedBy: already
        ? target.sanctionedBy.filter((id) => id !== player.id)
        : [...(target.sanctionedBy ?? []), player.id],
    };
  } else if (action === 'lend_lease') {
    if (player.treasury < 20) return { state, error: 'Lend-Lease package requires 20 PLN.' };
    nextCountries[player.id] = {
      ...player,
      diplomacyPoints: player.diplomacyPoints - 1,
      treasury: Number((player.treasury - 20).toFixed(1)),
      lendLeaseTo: player.lendLeaseTo?.includes(target.id)
        ? player.lendLeaseTo
        : [...(player.lendLeaseTo ?? []), target.id],
      relations: { ...player.relations, [target.id]: Math.min(100, (player.relations?.[target.id] ?? 0) + 25) },
    };
    nextCountries[target.id] = {
      ...target,
      treasury: Number((target.treasury + 20).toFixed(1)),
      manpower: Math.min(target.maxManpower, target.manpower + 8000),
      relations: { ...target.relations, [player.id]: Math.min(100, (target.relations?.[player.id] ?? 0) + 25) },
    };
  }

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: nextCountries,
        notifications: [
          {
            id: createUniqueId('notif_ext'),
            type: 'info' as const,
            title:
              action === 'guarantee'
                ? lang === 'pl'
                  ? 'Gwarancja Niepodległości'
                  : 'Independence Guaranteed'
                : action === 'sanctions'
                ? lang === 'pl'
                  ? 'Nałożono Sankcje'
                  : 'Economic Sanctions Enacted'
                : lang === 'pl'
                ? 'Pakiet Lend-Lease'
                : 'Lend-Lease Delivered',
            message: `${target.displayName}`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      15,
      `Diplomacy: ${action}`,
    ),
  };
}

export function setVassalTribute(
  state: GameState,
  vassalId: string,
  tributePct: number,
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const vassal = state.countries[vassalId];
  if (!player || !vassal || vassal.vassalOf !== player.id) {
    return { state, error: 'Target nation is not your vassal.' };
  }
  const clamped = Math.max(0, Math.min(45, Math.round(tributePct)));
  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [vassal.id]: {
          ...vassal,
          vassalTributePct: clamped,
        },
      },
    },
  };
}

export function resolvePeaceConference(
  state: GameState,
  draft: PeaceTreatyDraft,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const enemy = state.countries[draft.enemyId];
  if (!player || !enemy || !player.atWarWith.includes(enemy.id)) {
    return { state, error: 'You are not at war with this nation.' };
  }
  if (player.diplomacyPoints < 1) {
    return { state, error: 'Requires 1 Diplomacy Point (DP).' };
  }

  const summaries = computeCountrySummaries(state);
  const myScore = summaries[player.id]?.powerScore ?? 1000;
  const enemyScore = Math.max(1000, summaries[enemy.id]?.powerScore ?? 1000);
  const scoreRatio = myScore / enemyScore;

  const treatyCost =
    draft.demandedProvinceIds.length * 0.45 +
    (draft.warReparations ? 0.5 : 0) +
    (draft.demilitarize ? 0.5 : 0) +
    (draft.forceVassalize ? 1.4 : 0);

  if (treatyCost > scoreRatio * 1.45 && treatyCost > 0.6) {
    return {
      state,
      error: `${enemy.displayName} rejected peace conference demands — reduce territorial claims or defeat more armies.`,
    };
  }

  const nextProvs = { ...state.provinces };
  for (const pid of draft.demandedProvinceIds) {
    const prov = nextProvs[pid];
    if (prov && prov.ownerId === enemy.id) {
      nextProvs[pid] = {
        ...prov,
        ownerId: player.id,
        assimilated: prov.originalCountryId === player.id,
        assimilationProgress: prov.originalCountryId === player.id ? 100 : 18,
      };
    }
  }

  const repAmount = draft.warReparations ? Math.min(enemy.treasury, Math.round(25 + draft.demandedProvinceIds.length * 4)) : 0;
  if (draft.demilitarize) {
    for (const p of Object.values(nextProvs)) {
      if (p.ownerId === enemy.id) {
        nextProvs[p.id] = { ...p, units: scaleUnits(p.units, 0.35) };
      }
    }
  }

  const nextCountries = { ...state.countries };
  nextCountries[player.id] = {
    ...player,
    diplomacyPoints: player.diplomacyPoints - 1,
    treasury: Number((player.treasury + repAmount).toFixed(1)),
    atWarWith: player.atWarWith.filter((id) => id !== enemy.id),
    truceWith: { ...player.truceWith, [enemy.id]: 6 },
    vassals: draft.forceVassalize && !player.vassals.includes(enemy.id) ? [...player.vassals, enemy.id] : player.vassals,
    legacyPoints: (player.legacyPoints ?? 0) + 20,
  };
  nextCountries[enemy.id] = {
    ...enemy,
    treasury: Math.max(0, Number((enemy.treasury - repAmount).toFixed(1))),
    atWarWith: enemy.atWarWith.filter((id) => id !== player.id),
    truceWith: { ...enemy.truceWith, [player.id]: 6 },
    vassalOf: draft.forceVassalize ? player.id : enemy.vassalOf,
  };

  const nextReps = [...(state.peaceReparations ?? [])].filter(
    (r) => !(r.payerId === enemy.id && r.receiverId === player.id),
  );
  if (draft.warReparations) {
    nextReps.push({
      payerId: enemy.id,
      receiverId: player.id,
      amountPerTurn: Math.max(2, Number((2.5 + draft.demandedProvinceIds.length * 0.8).toFixed(1))),
      turnsLeft: 60,
    });
  }

  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        provinces: nextProvs,
        countries: nextCountries,
        peaceReparations: nextReps,
        breakingNews: pushBreakingNews(
          state.breakingNews,
          'peace',
          `${player.displayName} 🕊️ ${enemy.displayName} (+${draft.demandedProvinceIds.length} provs)`,
          state,
        ),
        chronicle: [
          {
            id: createUniqueId(`chr_pconf_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'peace' as const,
            title: lang === 'pl' ? 'Konferencja Pokojowa' : 'Peace Conference Signed',
            detail: `${player.displayName} 🕊️ ${enemy.displayName} (+${draft.demandedProvinceIds.length} provs)`,
            countryIds: [player.id, enemy.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_pconf'),
            type: 'peace' as const,
            title: lang === 'pl' ? 'Traktat Konferencji Pokojowej' : 'Peace Conference Concluded',
            message: `${enemy.displayName} signed treaty (${draft.demandedProvinceIds.length} provinces ceded).`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      45,
      'Peace Conference Treaty',
    ),
  };
}

export function updateBudgetSliders(
  state: GameState,
  sliders: Partial<BudgetSliders>,
): GameState {
  const player = state.countries[state.playerCountryId];
  if (!player) return state;
  const cur = player.budgetSliders ?? {
    taxRate: player.taxRate,
    goodsSpending: 8,
    investmentsSpending: 6,
    researchSpending: 8,
    militarySpending: 100,
  };
  const next: BudgetSliders = {
    taxRate: Math.max(5, Math.min(40, Math.round(sliders.taxRate ?? cur.taxRate))),
    goodsSpending: Math.max(0, Math.min(30, Math.round(sliders.goodsSpending ?? cur.goodsSpending))),
    investmentsSpending: Math.max(0, Math.min(30, Math.round(sliders.investmentsSpending ?? cur.investmentsSpending))),
    researchSpending: Math.max(0, Math.min(30, Math.round(sliders.researchSpending ?? cur.researchSpending))),
    militarySpending: Math.max(50, Math.min(150, Math.round(sliders.militarySpending ?? cur.militarySpending))),
  };
  return {
    ...state,
    countries: {
      ...state.countries,
      [player.id]: {
        ...player,
        taxRate: next.taxRate,
        budgetSliders: next,
      },
    },
  };
}

export function developProvince(
  state: GameState,
  provinceId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const prov = state.provinces[provinceId];
  if (!player || !prov || prov.ownerId !== player.id) {
    return { state, error: 'You do not control this province.' };
  }
  const cost = 12;
  if (player.treasury < cost) return { state, error: `Requires ${cost} PLN.` };
  if (player.movementPoints < 1) return { state, error: 'Requires 1 Movement Point.' };

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            movementPoints: player.movementPoints - 1,
          },
        },
        provinces: {
          ...state.provinces,
          [prov.id]: {
            ...prov,
            development: Number(((prov.development ?? 1) + 0.5).toFixed(2)),
            economy: Number((prov.economy + 0.45).toFixed(2)),
            happiness: Math.min(100, (prov.happiness ?? 75) + 4),
          },
        },
        mapPulses: [
          {
            id: createUniqueId('pulse_dev'),
            kind: 'recruit' as const,
            centroid: prov.centroid,
            color: '#FBBF24',
            label: lang === 'pl' ? '+ROZWÓJ' : '+DEV',
            createdAt: Date.now(),
          },
          ...(state.mapPulses ?? []),
        ].slice(0, 14),
      },
      15,
      `Developed ${prov.name}`,
    ),
  };
}

export function plunderProvince(
  state: GameState,
  provinceId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const prov = state.provinces[provinceId];
  if (!player || !prov || prov.ownerId !== player.id) {
    return { state, error: 'Occupy the province before plundering it.' };
  }
  if (prov.assimilated) {
    return { state, error: 'Cannot plunder assimilated core territory!' };
  }
  if ((prov.plunderCooldownDay ?? -100) + 30 > state.totalDays) {
    return { state, error: 'Province was recently plundered.' };
  }

  const loot = Number(Math.max(8, Math.min(45, prov.economy * 5.2)).toFixed(1));
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury + loot).toFixed(1)),
            stability: Math.max(15, player.stability - 2),
          },
        },
        provinces: {
          ...state.provinces,
          [prov.id]: {
            ...prov,
            economy: Math.max(0.5, Number((prov.economy * 0.78).toFixed(2))),
            happiness: Math.max(10, (prov.happiness ?? 65) - 25),
            plunderCooldownDay: state.totalDays,
          },
        },
        chronicle: [
          {
            id: createUniqueId(`chr_plunder_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'war' as const,
            title: lang === 'pl' ? 'Złupiono Prowincję' : 'Province Plundered',
            detail: `${player.displayName} seized ${loot} PLN from ${prov.name}.`,
            countryIds: [player.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
      },
      12,
      `Plundered ${prov.name}`,
    ),
  };
}

export function sendMissionaries(
  state: GameState,
  provinceId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const prov = state.provinces[provinceId];
  if (!player || !prov || prov.ownerId !== player.id) {
    return { state, error: 'You do not control this province.' };
  }
  if (player.treasury < 10) return { state, error: 'Requires 10 PLN.' };

  const nextAdh = prov.religion === player.religion ? Math.min(100, (prov.religionAdherence ?? 60) + 25) : 55;
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - 10).toFixed(1)),
          },
        },
        provinces: {
          ...state.provinces,
          [prov.id]: {
            ...prov,
            religion: player.religion,
            religionAdherence: nextAdh,
            happiness: Math.min(100, (prov.happiness ?? 70) + 3),
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_miss'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Misjonarze Wysłani' : 'Missionaries Deployed',
            message: `${prov.name}: ${nextAdh}% conversion progress.`,
            createdAt: Date.now(),
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      12,
      `Missionaries in ${prov.name}`,
    ),
  };
}

export function resurrectAncientFaith(
  state: GameState,
  religionId: ReligionId,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const decision = ANCIENT_FAITH_DECISIONS.find((d) => d.religionId === religionId);
  if (!decision) return { state, error: 'Unknown ancient faith.' };
  if (player.resurrectedFaithId === religionId) return { state, error: 'Ancient faith already adopted!' };
  if (player.treasury < decision.costPln) return { state, error: `Requires ${decision.costPln} PLN.` };
  if (player.diplomacyPoints < decision.costDp) return { state, error: `Requires ${decision.costDp} DP.` };

  const nextProvs = { ...state.provinces };
  for (const p of Object.values(nextProvs)) {
    if (p.ownerId === player.id) {
      nextProvs[p.id] = {
        ...p,
        religion: religionId,
        religionAdherence: p.isCapital ? 92 : 76,
      };
    }
  }

  return {
    state: grantCommanderXp(
      {
        ...state,
        provinces: nextProvs,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - decision.costPln).toFixed(1)),
            diplomacyPoints: player.diplomacyPoints - decision.costDp,
            religion: religionId,
            religionAdherence: 88,
            resurrectedFaithId: religionId,
            stability: Math.min(100, player.stability + 8),
            legacyPoints: (player.legacyPoints ?? 0) + (religionId === 'roman_pantheon' ? 50 : 25),
          },
        },
        chronicle: [
          {
            id: createUniqueId(`chr_faith_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'event' as const,
            title: loc(decision.name, lang),
            detail: `${player.displayName} revived an ancient civilization faith!`,
            countryIds: [player.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
      },
      60,
      decision.name.en,
    ),
  };
}

export function reformHistoricEmpire(
  state: GameState,
  empireId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const def = REFORMABLE_EMPIRES.find((e) => e.id === empireId);
  if (!def) return { state, error: 'Unknown historic empire.' };
  if (player.reformedEmpireId === empireId) return { state, error: 'Empire already proclaimed!' };
  const ownedCount = Object.values(state.provinces).filter((p) => p.ownerId === player.id).length;
  if (ownedCount < def.requiredProvincesOwned) {
    return {
      state,
      error: `Requires controlling at least ${def.requiredProvincesOwned} provinces (you have ${ownedCount}).`,
    };
  }
  if (player.treasury < def.costPln) return { state, error: `Requires ${def.costPln} PLN.` };
  if (player.diplomacyPoints < def.costDp) return { state, error: `Requires ${def.costDp} DP.` };

  const localizedEmpireTitle = loc(def.name, lang);
  const proclaimedName = localizedEmpireTitle.replace(/^(Form|Restore|Reform|Unite|Proclaim|Odtwórz|Ogłoś|Przywróć|Zjednocz)\s+/i, '');
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            displayName: proclaimedName,
            color: def.newColorHex,
            treasury: Number((player.treasury - def.costPln).toFixed(1)),
            diplomacyPoints: player.diplomacyPoints - def.costDp,
            stability: Math.min(100, player.stability + 15),
            manpower: Math.min(player.maxManpower, player.manpower + 55000),
            legacyPoints: (player.legacyPoints ?? 0) + 100,
            reformedEmpireId: empireId,
          },
        },
        chronicle: [
          {
            id: createUniqueId(`chr_emp_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'event' as const,
            title: localizedEmpireTitle,
            detail: `${player.displayName} proclaimed a grand historic empire!`,
            countryIds: [player.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        breakingNews: pushBreakingNews(
          state.breakingNews,
          'event',
          lang === 'pl' ? `${proclaimedName} ogłoszone imperium!` : `${proclaimedName} proclaimed!`,
          state,
        ),
      },
      120,
      def.name.en,
    ),
  };
}

export function recruitGeneral(
  state: GameState,
  specialty: MilitaryGeneral['specialty'],
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const cost = 22;
  if (player.treasury < cost) return { state, error: `Commissioning a general requires ${cost} PLN.` };

  const gen = generateGeneralForCountry(player.id, specialty, (player.generals?.length ?? 0) + state.turn);
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            generals: [...(player.generals ?? []), gen],
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_gen'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Mianowano Generała' : 'General Commissioned',
            message: `${gen.name} (${specialty.toUpperCase()} Lv.1)`,
            createdAt: Date.now(),
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      18,
      `Commissioned ${gen.name}`,
    ),
  };
}

export function unlockLegacyPerk(
  state: GameState,
  perkId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const def = CIVILIZATION_LEGACY_PERKS.find((p) => p.id === perkId);
  if (!def) return { state, error: 'Unknown legacy perk.' };
  if (player.unlockedLegacyPerks?.includes(perkId)) return { state, error: 'Legacy perk already unlocked.' };
  if ((player.legacyPoints ?? 0) < def.costLegacy) {
    return { state, error: `Requires ${def.costLegacy} Civilization Legacy Points.` };
  }

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            legacyPoints: (player.legacyPoints ?? 0) - def.costLegacy,
            unlockedLegacyPerks: [...(player.unlockedLegacyPerks ?? []), perkId],
            stability: perkId === 'leg_civic_harmony' ? Math.min(100, player.stability + 6) : player.stability,
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_leg'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Odblokowano Dziedzictwo' : 'Legacy Perk Unlocked',
            message: loc(def.name, lang),
            createdAt: Date.now(),
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      30,
      `Legacy: ${def.name.en}`,
    ),
  };
}

// ============================================================
// VERSION 6.0 AGE OF HISTORY 3 & BLOCKS™ ACTIONS
// ============================================================

export function setNationalLaw<K extends keyof NationalLaws>(
  state: GameState,
  lawKey: K,
  value: NationalLaws[K],
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const curLaws = player.laws ?? { ...DEFAULT_NATIONAL_LAWS };
  if (curLaws[lawKey] === value) return { state };

  const cost = 10;
  if (player.treasury < cost) {
    return { state, error: `Enacting a National Law requires ${cost} PLN.` };
  }

  const nextLaws: NationalLaws = { ...curLaws, [lawKey]: value };
  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            laws: nextLaws,
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_law'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Uchwalono Prawo Państwowe' : 'National Law Enacted',
            message: `${String(lawKey).toUpperCase()}: ${String(value).replace(/_/g, ' ')}`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      12,
      `Law: ${String(value)}`,
    ),
  };
}

export function toggleNatoArticle5(state: GameState, enabled?: boolean): GameState {
  const nextVal = enabled !== undefined ? enabled : !(state.natoArticle5Enabled !== false);
  return {
    ...state,
    natoArticle5Enabled: nextVal,
  };
}

export function holdMilitaryParade(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  const cost = 14;
  if (player.treasury < cost) return { state, error: `Military Parade requires ${cost} PLN.` };
  const cap =
    Object.values(state.provinces).find((p) => p.ownerId === player.id && p.isCapital) ??
    Object.values(state.provinces).find((p) => p.ownerId === player.id);
  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            stability: Math.min(100, player.stability + 8),
            warExhaustion: Math.max(0, (player.warExhaustion ?? 0) - 12),
            manpower: Math.min(player.maxManpower, player.manpower + 12000),
          },
        },
        mapPulses: cap
          ? [
              {
                id: createUniqueId('pulse_parade'),
                kind: 'recruit' as const,
                centroid: cap.centroid,
                color: '#FACC15',
                label: lang === 'pl' ? 'PARADA +8% STAB' : 'PARADE +8% STAB',
                createdAt: now,
              },
              ...(state.mapPulses ?? []),
            ].slice(0, 14)
          : state.mapPulses,
        notifications: [
          {
            id: createUniqueId('notif_parade'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Parada Wojskowa!' : 'Grand Military Parade!',
            message:
              lang === 'pl'
                ? '+8% Stabilności, -12% Wyczerpania Wojną, +12 000 Rezerw!'
                : '+8% Stability, -12% War Exhaustion, +12,000 Manpower!',
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      18,
      'Military Parade',
    ),
  };
}

export function declareWarOnAll(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; warsDeclared: number; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, warsDeclared: 0, error: 'No active player nation.' };

  const nextCountries = cloneState(state).countries;
  const p = nextCountries[player.id];
  let warsDeclared = 0;

  for (const target of Object.values(nextCountries)) {
    if (target.id === p.id || target.eliminated) continue;
    if (!p.atWarWith.includes(target.id)) {
      p.atWarWith.push(target.id);
      warsDeclared += 1;
    }
    if (!target.atWarWith.includes(p.id)) {
      target.atWarWith.push(p.id);
    }
    p.allies = p.allies.filter((id) => id !== target.id);
    target.allies = target.allies.filter((id) => id !== p.id);
    p.relations[target.id] = -100;
    target.relations[p.id] = -100;
  }

  const now = Date.now();
  const targetLabel = getWarAllTargetLabel(state.scenarioId, lang);
  let resultState: GameState = grantCommanderXp(
    {
      ...state,
      countries: nextCountries,
      chronicle: [
        {
          id: createUniqueId(`chr_war_all_${state.totalDays}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'war' as const,
          title: lang === 'pl' ? 'WOJNA TOTALNA ZE ŚWIATEM!' : 'TOTAL GLOBAL WAR DECLARED!',
          detail: `${p.displayName} declared war on ${warsDeclared} nations simultaneously!`,
          countryIds: [p.id],
        },
        ...state.chronicle,
      ].slice(0, 120),
      notifications: [
        {
          id: createUniqueId('notif_war_all'),
          type: 'war' as const,
          title: lang === 'pl' ? `WOJNA: ${targetLabel}!` : `WAR DECLARED ON ${targetLabel}!`,
          message:
            lang === 'pl'
              ? `${p.displayName} walczy z ${warsDeclared} frakcjami jednocześnie!`
              : `${p.displayName} is now at war with ${warsDeclared} targets simultaneously!`,
          createdAt: now,
        },
        ...state.notifications,
      ].slice(0, 10),
      breakingNews: pushBreakingNews(
        state.breakingNews,
        'war',
        lang === 'pl'
          ? `PILNE: ${p.displayName} wypowiedział wojnę ${targetLabel} (${warsDeclared})!`
          : `FLASH: ${p.displayName} declared Total War on ${targetLabel} (${warsDeclared})!`,
        state,
      ),
    },
    100,
    'Total Global War',
  );

  if (resultState.autoPilotEnabled && resultState.gameMode === 'player') {
    const mob = runAutoPilotCommand(resultState, lang, { allowAirlift: false });
    resultState = {
      ...mob.state,
      autoPilotNextAirliftAt: Date.now() + 5000,
    };
  }

  return { state: resultState, warsDeclared };
}

export function syncActiveMods(state: GameState, mods: CommunityMod[]): GameState {
  let nextState: GameState = {
    ...state,
    activeMods: [...mods],
  };
  const modBonuses = getActiveModBonuses(mods);
  if (modBonuses.mapPreset === 'no_oceans') {
    const nextProvs = { ...nextState.provinces };
    for (const [id, p] of Object.entries(nextProvs)) {
      if (p.seaNeighbors.length > 0) {
        nextProvs[id] = {
          ...p,
          neighbors: Array.from(new Set([...p.neighbors, ...p.seaNeighbors])),
        };
      }
    }
    nextState = { ...nextState, provinces: nextProvs };
  }
  return nextState;
}

// ============================================================
// VERSION 7.0 COMMANDER CAPITALS, MASS BUILD, RALLY, CUSTOMIZE & SANDBOX
// ============================================================

export function moveMainCapital(
  state: GameState,
  provinceId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.provinces[provinceId];
  if (!player || !target || target.ownerId !== player.id) {
    return { state, error: 'You must own this province to make it your Main Capital.' };
  }
  if (target.isCapital) {
    return { state, error: 'This province is already your Main Capital.' };
  }
  const cost = 15;
  if (player.treasury < cost) {
    return { state, error: `Moving Main Capital costs ${cost} PLN.` };
  }

  const nextProvs: Record<string, ProvinceState> = {};
  for (const [id, p] of Object.entries(state.provinces)) {
    if (p.ownerId === player.id && p.isCapital) {
      nextProvs[id] = { ...p, isCapital: false, isRegionalCapital: true };
    } else if (id === provinceId) {
      nextProvs[id] = { ...p, isCapital: true, isRegionalCapital: false };
    } else {
      nextProvs[id] = p;
    }
  }
  recomputeSupplyNetwork(nextProvs);
  const now = Date.now();
  const capCity = target.capitalCity || target.name;

  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
            capitalName: capCity,
            mainCapitalProvinceId: provinceId,
          },
        },
        provinces: nextProvs,
        mapPulses: [
          {
            id: createUniqueId('pulse_cap'),
            kind: 'recruit' as const,
            centroid: target.centroid,
            color: '#FACC15',
            label: `👑 ${capCity}`,
            createdAt: now,
          },
          ...(state.mapPulses ?? []),
        ].slice(0, 14),
        notifications: [
          {
            id: createUniqueId('notif_cap_move'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Przeniesiono Stolicę Główną 👑' : 'Main Capital Relocated 👑',
            message: `${capCity} (${target.name})`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      15,
      'Relocated Main Capital',
    ),
  };
}

export function rallyAllArmiesToProvince(
  state: GameState,
  targetProvinceId: string,
  lang: Language = 'en',
): { state: GameState; ralliedUnits: number; ordersCreated: number; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.provinces[targetProvinceId];
  if (!player || !target || target.ownerId !== player.id) {
    return { state, ralliedUnits: 0, ordersCreated: 0, error: 'Target must be an owned province.' };
  }
  if (player.movementPoints < 1) {
    return { state, ralliedUnits: 0, ordersCreated: 0, error: 'Requires at least 1 Movement Point (MP).' };
  }

  const nextProvs = { ...state.provinces };
  const newOrders: ArmyOrder[] = [];
  let ralliedUnits = 0;

  for (const prov of Object.values(state.provinces)) {
    if (prov.ownerId !== player.id || prov.id === targetProvinceId) continue;
    const total = getTotalUnits(prov.units);
    if (total <= 0) continue;

    ralliedUnits += total;
    newOrders.push({
      id: createUniqueId(`ord_rally_${state.totalDays}_${prov.id}`),
      countryId: player.id,
      fromProvinceId: prov.id,
      toProvinceId: targetProvinceId,
      units: { ...prov.units },
      progress: 0,
      startDay: state.totalDays,
      durationDays: 2,
      isAttack: false,
      isNaval: false,
      isRail: true,
      isRally: true,
    });
    nextProvs[prov.id] = {
      ...prov,
      units: {},
    };
  }

  if (newOrders.length === 0 || ralliedUnits === 0) {
    return { state, ralliedUnits: 0, ordersCreated: 0, error: 'No troops in other provinces to rally.' };
  }

  const now = Date.now();
  return {
    ralliedUnits,
    ordersCreated: newOrders.length,
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            movementPoints: player.movementPoints - 1,
          },
        },
        provinces: nextProvs,
        orders: [...state.orders, ...newOrders],
        mapPulses: [
          {
            id: createUniqueId('pulse_rally'),
            kind: 'airlift' as const,
            centroid: target.centroid,
            color: '#38BDF8',
            label: `RALLY ${(ralliedUnits / 1000).toFixed(1)}k`,
            createdAt: now,
          },
          ...(state.mapPulses ?? []),
        ].slice(0, 14),
        notifications: [
          {
            id: createUniqueId('notif_rally'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Mobilizacja Generalna do Celu!' : 'All Armies Rallying!',
            message:
              lang === 'pl'
                ? `${ralliedUnits.toLocaleString()} żołnierzy z ${newOrders.length} prowincji maszeruje do ${target.capitalCity || target.name}.`
                : `${ralliedUnits.toLocaleString()} troops from ${newOrders.length} provinces marching to ${target.capitalCity || target.name}.`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      20,
      `Rally ${newOrders.length} divisions`,
    ),
  };
}

export function getMassBuildPreview(
  state: GameState,
  buildingType: BuildingType,
): { eligibleIds: string[]; unitCost: number; totalCost: number; blockedReason?: string } {
  const player = state.countries[state.playerCountryId];
  const unitCost = BUILDING_COSTS[buildingType];
  if (!player) return { eligibleIds: [], unitCost, totalCost: 0, blockedReason: 'No active player nation.' };

  if (buildingType === 'missile_silo' && !player.unlockedTechs.includes('mil_missiles')) {
    return { eligibleIds: [], unitCost, totalCost: 0, blockedReason: 'Requires Precision Ballistic Silos tech.' };
  }
  if (
    (buildingType === 'spaceport' || buildingType === 'nuclear_reactor') &&
    !player.unlockedTechs.includes('eco_fusion')
  ) {
    return { eligibleIds: [], unitCost, totalCost: 0, blockedReason: 'Requires Compact Fusion Reactors tech.' };
  }

  const eligibleIds = Object.values(state.provinces)
    .filter((p) => {
      if (p.ownerId !== player.id) return false;
      if (p.buildings.includes(buildingType)) return false;
      if (buildingType === 'coastal_defense' && p.seaNeighbors.length === 0) return false;
      return true;
    })
    .map((p) => p.id);

  return {
    eligibleIds,
    unitCost,
    totalCost: Number((eligibleIds.length * unitCost).toFixed(1)),
  };
}

export function massBuildCountry(
  state: GameState,
  buildingType: BuildingType,
  lang: Language = 'en',
): { state: GameState; builtCount: number; totalSpent: number; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, builtCount: 0, totalSpent: 0, error: 'No active player nation.' };

  const preview = getMassBuildPreview(state, buildingType);
  if (preview.blockedReason) {
    return { state, builtCount: 0, totalSpent: 0, error: preview.blockedReason };
  }
  if (preview.eligibleIds.length === 0) {
    return { state, builtCount: 0, totalSpent: 0, error: 'All eligible provinces already have this building.' };
  }
  if (player.treasury < preview.unitCost) {
    return {
      state,
      builtCount: 0,
      totalSpent: 0,
      error: `Requires at least ${preview.unitCost} PLN to start Mass Build.`,
    };
  }

  const maxAffordable = Math.min(
    preview.eligibleIds.length,
    Math.floor(player.treasury / preview.unitCost),
  );
  const toBuildIds = preview.eligibleIds.slice(0, maxAffordable);
  const totalSpent = Number((toBuildIds.length * preview.unitCost).toFixed(1));

  const nextProvs = { ...state.provinces };
  for (const pid of toBuildIds) {
    const p = nextProvs[pid];
    nextProvs[pid] = {
      ...p,
      buildings: [...p.buildings, buildingType],
    };
  }
  if (buildingType === 'port' || buildingType === 'airbase') {
    recomputeSupplyNetwork(nextProvs);
  }

  const now = Date.now();
  return {
    builtCount: toBuildIds.length,
    totalSpent,
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - totalSpent).toFixed(1)),
          },
        },
        provinces: nextProvs,
        notifications: [
          {
            id: createUniqueId('notif_massbuild'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Rozbudowa Całego Kraju!' : 'Mass Country Construction!',
            message:
              lang === 'pl'
                ? `Zbudowano ${buildingType} w ${toBuildIds.length} prowincjach (-${totalSpent} PLN).`
                : `Built ${buildingType} across ${toBuildIds.length} provinces (-${totalSpent} PLN).`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      Math.min(60, toBuildIds.length * 6),
      `Mass Build ${buildingType} x${toBuildIds.length}`,
    ),
  };
}

export function customizePlayerNationLive(
  state: GameState,
  updates: {
    displayName?: string;
    color?: string;
    flag?: FlagPattern;
    customPresidentName?: string;
    customPresidentTitle?: string;
    customPresidentPortraitUrl?: string;
  },
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };

  const cleanName = updates.displayName?.trim();
  if (updates.displayName !== undefined && (!cleanName || cleanName.length < 2)) {
    return { state, error: 'Country name must be at least 2 characters.' };
  }

  const nextDisplayName = cleanName ?? player.displayName;
  const nextCountry: CountryState = {
    ...player,
    displayName: nextDisplayName,
    name: cleanName
      ? {
          ...player.name,
          [lang]: nextDisplayName,
          en: nextDisplayName,
          pl: nextDisplayName,
        }
      : player.name,
    color: updates.color ?? player.color,
    flag: updates.flag ?? player.flag,
    customPresidentName:
      updates.customPresidentName !== undefined
        ? updates.customPresidentName.trim() || undefined
        : player.customPresidentName,
    customPresidentTitle:
      updates.customPresidentTitle !== undefined
        ? updates.customPresidentTitle.trim() || undefined
        : player.customPresidentTitle,
    customPresidentPortraitUrl:
      updates.customPresidentPortraitUrl !== undefined
        ? updates.customPresidentPortraitUrl.trim() || undefined
        : player.customPresidentPortraitUrl,
  };

  const now = Date.now();
  return {
    state: {
      ...state,
      countries: {
        ...state.countries,
        [player.id]: nextCountry,
      },
      chronicle: [
        {
          id: createUniqueId(`chr_cust_${state.totalDays}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'event' as const,
          title: lang === 'pl' ? 'Reforma Państwa i Symboli' : 'National Identity Updated',
          detail: `${nextCountry.displayName}${
            nextCountry.customPresidentName ? ` — ${nextCountry.customPresidentTitle ?? 'Leader'} ${nextCountry.customPresidentName}` : ''
          }`,
          countryIds: [player.id],
        },
        ...state.chronicle,
      ].slice(0, 120),
      notifications: [
        {
          id: createUniqueId('notif_cust'),
          type: 'info' as const,
          title: lang === 'pl' ? 'Zaktualizowano Kraj i Prezydenta' : 'Nation & Leader Updated',
          message: `${nextCountry.displayName}`,
          createdAt: now,
        },
        ...state.notifications,
      ].slice(0, 10),
    },
  };
}

export function addSandboxCountryToState(
  state: GameState,
  seed: {
    id?: string;
    name: string;
    capitalName: string;
    colorHex: string;
    flag: FlagPattern;
    lon: number;
    lat: number;
    areaKm2: number;
    troops?: number;
  },
  lang: Language = 'en',
): { state: GameState; countryId: string; provinceId: string; error?: string } {
  const cleanName = seed.name.trim();
  if (cleanName.length < 2) {
    return { state, countryId: '', provinceId: '', error: 'Country name must be at least 2 characters.' };
  }
  const lon = Math.max(-175, Math.min(175, Number.isFinite(seed.lon) ? seed.lon : 0));
  const lat = Math.max(-78, Math.min(82, Number.isFinite(seed.lat) ? seed.lat : 55));
  const areaKm2 = clampSandboxAreaKm2(seed.areaKm2);
  const troops = Math.max(2000, Math.round(seed.troops ?? 18000));

  const countryId = seed.id || createUniqueId('SBX');
  const provinceId = `${countryId}_P0`;
  const projectedCentroid = projectLonLat(lon, lat) ?? [400, 220];
  const [cx, cy] = projectedCentroid;

  // Build clickable octagon polygon around [lon, lat]
  const rx = 22;
  const ry = 16;
  const sandboxPolygon: Array<[number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    sandboxPolygon.push([
      Number((cx + Math.cos(a) * rx).toFixed(1)),
      Number((cy + Math.sin(a) * ry).toFixed(1)),
    ]);
  }

  // Link to 3 nearest existing provinces so it can be invaded or marched from immediately
  const nearest = Object.values(state.provinces)
    .map((p) => {
      const dx = p.centroid[0] - cx;
      const dy = p.centroid[1] - cy;
      return { id: p.id, d: dx * dx + dy * dy };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map((x) => x.id);

  const nextProvs: Record<string, ProvinceState> = { ...state.provinces };
  for (const nId of nearest) {
    const np = nextProvs[nId];
    if (np) {
      nextProvs[nId] = {
        ...np,
        neighbors: np.neighbors.includes(provinceId) ? np.neighbors : [...np.neighbors, provinceId],
        seaNeighbors: np.seaNeighbors.includes(provinceId) ? np.seaNeighbors : [...np.seaNeighbors, provinceId],
      };
    }
  }

  const demo = getCountryDemographics('616');
  const tempC = computeProvinceTemperatureC({
    centroid: [cx, cy],
    season: state.season,
    weather: 'sunny',
    globalWarmingIndex: state.globalWarmingIndex,
    nuclearWinterLevel: state.nuclearWinterLevel,
    provSeedIndex: 7,
    totalDays: state.totalDays,
  });

  nextProvs[provinceId] = {
    id: provinceId,
    countryOrigId: countryId,
    originalCountryId: countryId,
    name: seed.capitalName.trim() || `${cleanName} Heartland`,
    capitalCity: seed.capitalName.trim() || cleanName,
    isCapital: true,
    isRegionalCapital: false,
    ownerId: countryId,
    population: 1_500_000,
    economy: 24,
    development: 3,
    happiness: 90,
    assimilationProgress: 100,
    religion: demo.religion,
    religionAdherence: 90,
    culture: demo.culture,
    resource: demo.resource,
    areaKm2,
    assimilated: true,
    supplied: true,
    encircledDays: 0,
    sandboxPolygon,
    weather: 'sunny',
    temperatureC: tempC,
    buildings: ['barracks', 'fort', 'port'],
    units: {
      infantry: Math.round(troops * 0.6),
      tanks: Math.round(troops * 0.25),
      explosive_artillery: Math.max(500, Math.round(troops * 0.15)),
    },
    neighbors: nearest,
    seaNeighbors: nearest,
    centroid: [cx, cy],
    nuclearDevastation: 0,
    graffitiTag: null,
  };

  const newCountry: CountryState = {
    id: countryId,
    name: { en: cleanName, pl: cleanName, szl: cleanName, csb: cleanName },
    displayName: cleanName,
    capitalName: seed.capitalName.trim() || cleanName,
    mainCapitalProvinceId: provinceId,
    color: seed.colorHex || '#10B981',
    ideology: 'monarchy',
    flag: seed.flag,
    isPlayer: false,
    treasury: 120,
    manpower: 45000,
    maxManpower: 150000,
    researchPoints: 35,
    stability: 95,
    warExhaustion: 0,
    taxRate: 18,
    budgetSliders: {
      taxRate: 18,
      goodsSpending: 8,
      investmentsSpending: 6,
      researchSpending: 8,
      militarySpending: 100,
    },
    laws: { ...DEFAULT_NATIONAL_LAWS },
    movementPoints: 10,
    maxMovementPoints: 10,
    diplomacyPoints: 6,
    maxDiplomacyPoints: 6,
    tech: { military: 1, economy: 1, logistics: 1 },
    unlockedTechs: [],
    techQueue: [],
    loans: [],
    spiedUntil: 0,
    atWarWith: [],
    allies: [],
    truceWith: {},
    nonAggressionWith: {},
    militaryAccessWith: [],
    relations: {},
    guarantees: [],
    sanctionedBy: [],
    lendLeaseTo: [],
    vassalOf: null,
    vassals: [],
    vassalTributePct: 22,
    eliminated: false,
    nuclearWarheads: 0,
    orbitalShieldActive: false,
    spaceColonies: [],
    megaprojects: [],
    cabinet: { defense: null, finance: null, science: null, intelligence: null },
    stockpiles: {
      energy: 10,
      oil: 8,
      gas: 8,
      steel: 10,
      uranium: 2,
      lithium: 3,
      rare_earths: 4,
      grain: 14,
    },
    goldenAgeDaysLeft: 0,
    generals: [generateGeneralForCountry(countryId, 'infantry', 1)],
    religion: demo.religion,
    religionAdherence: 90,
    culture: demo.culture,
    legacyPoints: 15,
    unlockedLegacyPerks: [],
  };

  recomputeSupplyNetwork(nextProvs);
  const now = Date.now();
  return {
    countryId,
    provinceId,
    state: {
      ...state,
      outcome: 'ongoing',
      countries: {
        ...state.countries,
        [countryId]: newCountry,
      },
      provinces: nextProvs,
      mapPulses: [
        {
          id: createUniqueId('pulse_sbx'),
          kind: 'comeback' as const,
          centroid: [cx, cy] as [number, number],
          color: seed.colorHex || '#10B981',
          label: cleanName,
          createdAt: now,
        },
        ...(state.mapPulses ?? []),
      ].slice(0, 14),
      chronicle: [
        {
          id: createUniqueId(`chr_sbx_${state.totalDays}`),
          turn: state.turn,
          day: state.day,
          year: state.year,
          monthIndex: state.monthIndex,
          type: 'event' as const,
          title: lang === 'pl' ? 'Nowe Państwo Sandbox' : 'New Sandbox Nation Spawned',
          detail: `${cleanName} (${formatAreaKm2(areaKm2)})`,
          countryIds: [countryId],
        },
        ...state.chronicle,
      ].slice(0, 120),
    },
  };
}

// ============================================================
// VERSION 8.0 GEOPOLITICS, NPT, UNIONS, CONVOY, ORBITAL & 1-CLICK UPGRADE
// ============================================================

export function withdrawFromNpt(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  if (!player.nptSignatory || player.nptWithdrawn) {
    return { state, error: 'Nuclear program is already unrestricted.' };
  }
  if (player.diplomacyPoints < 2) {
    return { state, error: 'Requires 2 Diplomacy Points (DP) to withdraw from NPT.' };
  }

  const nextCountries = { ...state.countries };
  const nextRelations = { ...player.relations };
  for (const c of Object.values(nextCountries)) {
    if (c.id === player.id || c.eliminated) continue;
    nextRelations[c.id] = Math.max(-100, (nextRelations[c.id] ?? 0) - 12);
    nextCountries[c.id] = {
      ...c,
      relations: { ...c.relations, [player.id]: Math.max(-100, (c.relations?.[player.id] ?? 0) - 12) },
    };
  }
  nextCountries[player.id] = {
    ...player,
    diplomacyPoints: player.diplomacyPoints - 2,
    nptWithdrawn: true,
    stability: Math.max(15, player.stability - 4),
    relations: nextRelations,
  };

  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: nextCountries,
        chronicle: [
          {
            id: createUniqueId(`chr_npt_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'nuclear' as const,
            title: lang === 'pl' ? 'Wypowiedzenie Traktatu NPT' : 'Withdrew from Nuclear Non-Proliferation Treaty',
            detail: `${player.displayName} withdrew from the NPT to authorize strategic nuclear deterrence.`,
            countryIds: [player.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_npt'),
            type: 'alert' as const,
            title: lang === 'pl' ? 'Wycofano z NPT!' : 'NPT Treaty Withdrawn!',
            message:
              lang === 'pl'
                ? 'Program jądrowy odblokowany (-12 relacji światowych).'
                : 'Nuclear warhead assembly unlocked (-12 global relations).',
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
        breakingNews: pushBreakingNews(
          state.breakingNews,
          'nuclear',
          lang === 'pl'
            ? `ALARM NUKLEARNY: ${player.displayName} wypowiedział traktat NPT!`
            : `NUCLEAR ALERT: ${player.displayName} withdrew from the NPT!`,
          state,
        ),
      },
      25,
      'Withdrew from NPT',
    ),
  };
}

export function requestRomanianConvoy(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const poland = state.countries['616'];
  const romania = state.countries['642'];
  if (!poland || poland.eliminated || !romania || romania.eliminated) {
    return { state, error: 'Romania–Poland corridor unavailable.' };
  }
  if (state.romaniaConvoyUsed) {
    return { state, error: 'Romanian ammunition convoy already delivered this campaign.' };
  }

  const polProvs = Object.values(state.provinces).filter((p) => p.ownerId === '616');
  const romProvs = Object.values(state.provinces).filter((p) => p.ownerId === '642');
  const polTarget = polProvs.find((p) => p.isCapital) ?? polProvs[0];
  const romOrigin = romProvs.find((p) => p.isCapital) ?? romProvs[0];
  if (!polTarget || !romOrigin) {
    return { state, error: 'Missing corridor provinces.' };
  }

  const now = Date.now();
  const convoy: SupplyConvoyVisual = {
    id: createUniqueId('conv_ro_pl'),
    fromCountryId: '642',
    toCountryId: '616',
    fromCentroid: romOrigin.centroid,
    toCentroid: polTarget.centroid,
    label: lang === 'pl' ? 'Konwój Amunicyjny RO→PL' : 'Romania → Poland Ammo Convoy',
    createdAt: now,
  };

  return {
    state: grantCommanderXp(
      {
        ...state,
        romaniaConvoyUsed: true,
        countries: {
          ...state.countries,
          '616': {
            ...poland,
            treasury: Number((poland.treasury + 28).toFixed(1)),
            manpower: Math.min(poland.maxManpower, poland.manpower + 12000),
            stockpiles: {
              ...poland.stockpiles,
              steel: (poland.stockpiles.steel ?? 0) + 10,
              oil: (poland.stockpiles.oil ?? 0) + 8,
            },
            relations: { ...poland.relations, '642': Math.min(100, (poland.relations?.['642'] ?? 0) + 25) },
          },
          '642': {
            ...romania,
            relations: { ...romania.relations, '616': Math.min(100, (romania.relations?.['616'] ?? 0) + 25) },
          },
        },
        provinces: {
          ...state.provinces,
          [polTarget.id]: {
            ...polTarget,
            units: {
              ...polTarget.units,
              infantry: (polTarget.units.infantry ?? 0) + 8500,
              artillery: (polTarget.units.artillery ?? 0) + 2500,
            },
          },
        },
        convoyVisuals: [convoy, ...(state.convoyVisuals ?? [])].slice(0, 8),
        mapPulses: [
          {
            id: createUniqueId('pulse_convoy'),
            kind: 'airlift' as const,
            centroid: polTarget.centroid,
            color: '#FBBF24',
            label: 'RO → PL +11k',
            createdAt: now,
          },
          ...(state.mapPulses ?? []),
        ].slice(0, 14),
        chronicle: [
          {
            id: createUniqueId(`chr_convoy_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'alliance' as const,
            title: lang === 'pl' ? 'Rumuński Konwój Amunicji (1939)' : 'Romanian Bridgehead Supply Convoy',
            detail:
              lang === 'pl'
                ? 'Rumunia przesłała amunicję, złoto (+28 PLN) i 11 000 żołnierzy do Polski!'
                : 'Romania delivered emergency munitions (+11,000 troops, +28 PLN) via the Romanian Bridgehead!',
            countryIds: ['642', '616'],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_convoy'),
            type: 'aid' as const,
            title: lang === 'pl' ? 'Konwój z Rumunii! 🇷🇴→🇵🇱' : 'Romanian Ammo Convoy! 🇷🇴→🇵🇱',
            message: '+11,000 troops & +28 PLN delivered to Poland!',
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      25,
      'Romanian Supply Convoy',
    ),
  };
}

export function secedeFromUnion(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, error: 'No active player nation.' };
  if (!player.unionId) return { state, error: 'Your nation is not part of a supranational union.' };
  if (player.diplomacyPoints < 1) return { state, error: 'Requires 1 Diplomacy Point (DP).' };

  const oldUnion = player.unionName ?? player.unionId;
  const now = Date.now();
  return {
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            diplomacyPoints: player.diplomacyPoints - 1,
            unionId: undefined,
            unionName: undefined,
            stability: Math.min(100, player.stability + 4),
          },
        },
        chronicle: [
          {
            id: createUniqueId(`chr_secede_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'event' as const,
            title: lang === 'pl' ? 'Wystąpienie z Unii' : 'Seceded from Supranational Union',
            detail: `${player.displayName} declared sovereign independence from ${oldUnion}.`,
            countryIds: [player.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_secede'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Opuszczono Unię' : 'Seceded from Union',
            message: `${player.displayName} ← ${oldUnion}`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      15,
      'Union Secession',
    ),
  };
}

export function getUnionInviteChancePct(state: GameState, targetCountryId: string): number {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.eliminated || player.atWarWith.includes(target.id)) return 0;
  const rel = player.relations?.[target.id] ?? 0;
  const allyBonus = player.allies.includes(target.id) ? 25 : 0;
  const summaryMap = computeCountrySummaries(state);
  const playerScore = summaryMap[player.id]?.powerScore ?? 1000;
  const targetScore = Math.max(100, summaryMap[target.id]?.powerScore ?? 1000);
  const powerBonus = playerScore >= targetScore * 1.5 ? 20 : playerScore >= targetScore ? 10 : -15;
  const raw = 35 + Math.round(rel * 0.4) + allyBonus + powerBonus;
  return Math.max(5, Math.min(95, raw));
}

export function inviteToUnion(
  state: GameState,
  targetCountryId: string,
  lang: Language = 'en',
): { state: GameState; accepted: boolean; chancePct: number; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id || target.eliminated) {
    return { state, accepted: false, chancePct: 0, error: 'Invalid target nation.' };
  }
  if (player.atWarWith.includes(target.id)) {
    return { state, accepted: false, chancePct: 0, error: 'Cannot invite an enemy at war into your union.' };
  }
  if (player.diplomacyPoints < 1) {
    return { state, accepted: false, chancePct: 0, error: 'Requires 1 Diplomacy Point (DP).' };
  }

  const chancePct = getUnionInviteChancePct(state, targetCountryId);
  const accepted = chancePct >= 50 || player.allies.includes(target.id);
  const unionId = player.unionId || `union_${player.id}`;
  const unionName = player.unionName || `${player.displayName} Union`;
  const now = Date.now();

  if (!accepted) {
    return {
      accepted: false,
      chancePct,
      error:
        lang === 'pl'
          ? `${target.displayName} odrzucił zaproszenie do Unii (${chancePct}% szans — popraw relacje lub zawrzyj sojusz).`
          : `${target.displayName} declined Union invitation (${chancePct}% chance — improve relations or ally first).`,
      state: {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            diplomacyPoints: player.diplomacyPoints - 1,
          },
        },
      },
    };
  }

  return {
    accepted: true,
    chancePct,
    state: grantCommanderXp(
      {
        ...state,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            diplomacyPoints: player.diplomacyPoints - 1,
            unionId,
            unionName,
            allies: player.allies.includes(target.id) ? player.allies : [...player.allies, target.id],
            relations: { ...player.relations, [target.id]: Math.min(100, (player.relations?.[target.id] ?? 0) + 25) },
          },
          [target.id]: {
            ...target,
            unionId,
            unionName,
            allies: target.allies.includes(player.id) ? target.allies : [...target.allies, player.id],
            relations: { ...target.relations, [player.id]: Math.min(100, (target.relations?.[player.id] ?? 0) + 25) },
          },
        },
        chronicle: [
          {
            id: createUniqueId(`chr_uinv_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'alliance' as const,
            title: lang === 'pl' ? 'Nowy Członek Unii' : 'Joined Supranational Union',
            detail: `${target.displayName} joined ${unionName} (${chancePct}% probability).`,
            countryIds: [player.id, target.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_uinv'),
            type: 'alliance' as const,
            title: lang === 'pl' ? 'Dołączono do Unii!' : 'Union Member Admitted!',
            message: `${target.displayName} → ${unionName} (${chancePct}%)`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      25,
      `Union Invited ${target.displayName}`,
    ),
  };
}

export function launchOrbitalMeteorStrike(
  state: GameState,
  targetCountryId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id || target.eliminated) {
    return { state, error: 'Select a valid active target nation.' };
  }
  const hasOrbital =
    player.unlockedTechs.includes('log_orbital_shields') ||
    player.unlockedTechs.includes('eco_offworld_mining') ||
    player.spaceColonies.length > 0;
  if (!hasOrbital) {
    return { state, error: 'Unlock Orbital Laser Shields / Off-World Mining or fund a Space Colony first.' };
  }
  const cost = 95;
  if (player.treasury < cost) {
    return { state, error: `Orbital Meteor Strike requires ${cost} PLN.` };
  }

  const targetProvs = Object.values(state.provinces).filter((p) => p.ownerId === target.id);
  const centerProv = targetProvs.find((p) => p.isCapital) ?? targetProvs[0];
  if (!centerProv) return { state, error: 'Target has no provinces.' };

  const nextProvs = { ...state.provinces };
  for (const tp of targetProvs.slice(0, 4)) {
    nextProvs[tp.id] = {
      ...tp,
      units: scaleUnits(tp.units, 0.45),
      economy: Math.max(0.5, Number((tp.economy * 0.85).toFixed(2))),
    };
  }

  const now = Date.now();
  const explosion: OrbitalExplosionVisual = {
    id: createUniqueId('orb_met'),
    kind: 'meteor',
    centroid: centerProv.centroid,
    targetCountryId: target.id,
    label: lang === 'pl' ? 'METEOR ORBITALNY!' : 'ORBITAL METEOR!',
    createdAt: now,
  };

  return {
    state: grantCommanderXp(
      {
        ...state,
        provinces: nextProvs,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number((player.treasury - cost).toFixed(1)),
          },
          [target.id]: {
            ...target,
            stability: Math.max(15, target.stability - 18),
          },
        },
        orbitalExplosions: [explosion, ...(state.orbitalExplosions ?? [])].slice(0, 6),
        mapPulses: [
          {
            id: createUniqueId('pulse_met'),
            kind: 'explosion' as const,
            centroid: centerProv.centroid,
            color: '#F97316',
            label: '☄️ METEOR',
            createdAt: now,
          },
          ...(state.mapPulses ?? []),
        ].slice(0, 14),
        chronicle: [
          {
            id: createUniqueId(`chr_met_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'space' as const,
            title: lang === 'pl' ? 'Uderzenie Meteorytem Orbitalnym!' : 'Orbital Kinetic Meteor Impact!',
            detail: `${player.displayName} dropped kinetic tungsten/asteroid barrage on ${target.displayName} (-55% garrisons).`,
            countryIds: [player.id, target.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_met'),
            type: 'war' as const,
            title: lang === 'pl' ? 'Meteor Orbitalny Uderzył! ☄️' : 'Orbital Meteor Impact! ☄️',
            message: `${target.displayName} garrisons shattered (-55%)!`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
        breakingNews: pushBreakingNews(
          state.breakingNews,
          'space',
          lang === 'pl'
            ? `ORBITA: ${player.displayName} zrzucił meteor na ${target.displayName}!`
            : `ORBITAL STRIKE: ${player.displayName} bombarded ${target.displayName} with kinetic meteors!`,
          state,
        ),
      },
      65,
      `Orbital Meteor (${target.displayName})`,
    ),
  };
}

export function launchCosmicMegaBomb(
  state: GameState,
  targetCountryId: string,
  lang: Language = 'en',
): { state: GameState; error?: string } {
  const player = state.countries[state.playerCountryId];
  const target = state.countries[targetCountryId];
  if (!player || !target || target.id === player.id || target.eliminated) {
    return { state, error: 'Select a valid active target nation.' };
  }
  const hasCosmic =
    player.unlockedTechs.includes('eco_antimatter_900099') ||
    player.unlockedTechs.includes('mil_mechs_900099') ||
    player.unlockedTechs.includes('log_lunar_mars') ||
    player.spaceColonies.length >= 2;
  if (!hasCosmic) {
    return { state, error: 'Unlock Lunar/Mars Colonization or 2+ Space Colonies first.' };
  }
  const cost = 180;
  if (player.treasury < cost) {
    return { state, error: `Cosmic Mega-Bomb requires ${cost} PLN.` };
  }

  const targetProvs = Object.values(state.provinces).filter((p) => p.ownerId === target.id);
  const centerProv = targetProvs.find((p) => p.isCapital) ?? targetProvs[0];
  if (!centerProv) return { state, error: 'Target has no provinces.' };

  const nextProvs = { ...state.provinces };
  for (const tp of targetProvs) {
    nextProvs[tp.id] = {
      ...tp,
      ownerId: player.id,
      isCapital: false,
      isRegionalCapital: tp.isCapital ? true : tp.isRegionalCapital,
      assimilated: tp.originalCountryId === player.id,
      units: scaleUnits(tp.units, 0.25),
      nuclearDevastation: Math.min(100, (tp.nuclearDevastation ?? 0) + 45),
    };
  }
  recomputeSupplyNetwork(nextProvs);

  const nextCountries = cloneState(state).countries;
  const updatedPlayer = nextCountries[player.id];
  const eliminatedTarget = nextCountries[target.id];
  if (updatedPlayer) {
    updatedPlayer.treasury = Number((updatedPlayer.treasury - cost).toFixed(1));
    updatedPlayer.atWarWith = updatedPlayer.atWarWith.filter((id) => id !== target.id);
    updatedPlayer.allies = updatedPlayer.allies.filter((id) => id !== target.id);
    updatedPlayer.vassals = updatedPlayer.vassals.filter((id) => id !== target.id);
  }
  if (eliminatedTarget) {
    eliminatedTarget.eliminated = true;
    eliminatedTarget.atWarWith = [];
    eliminatedTarget.allies = [];
    eliminatedTarget.stability = 0;
  }
  for (const other of Object.values(nextCountries)) {
    if (other.id !== target.id) {
      other.atWarWith = other.atWarWith.filter((id) => id !== target.id);
      other.allies = other.allies.filter((id) => id !== target.id);
      other.vassals = other.vassals.filter((id) => id !== target.id);
    }
  }

  const totalAfter = Object.keys(nextProvs).length;
  const playerOwnedAfter = Object.values(nextProvs).filter((p) => p.ownerId === player.id).length;
  const outcomeAfter =
    state.gameMode === 'player' && totalAfter > 0 && playerOwnedAfter >= totalAfter
      ? 'victory'
      : state.outcome;

  const now = Date.now();
  const explosion: OrbitalExplosionVisual = {
    id: createUniqueId('orb_mega'),
    kind: 'mega_bomb',
    centroid: centerProv.centroid,
    targetCountryId: target.id,
    label: lang === 'pl' ? 'MEGA BOMBA KOSMICZNA!' : 'COSMIC MEGA-BOMB!',
    createdAt: now,
  };

  return {
    state: grantCommanderXp(
      {
        ...state,
        provinces: nextProvs,
        nuclearWinterLevel: Math.min(100, state.nuclearWinterLevel + 15),
        countries: nextCountries,
        outcome: outcomeAfter,
        orbitalExplosions: [explosion, ...(state.orbitalExplosions ?? [])].slice(0, 6),
        mapPulses: [
          {
            id: createUniqueId('pulse_mega'),
            kind: 'nuclear' as const,
            centroid: centerProv.centroid,
            color: '#C084FC',
            label: '💥 100% ANNEX',
            createdAt: now,
          },
          ...(state.mapPulses ?? []),
        ].slice(0, 14),
        chronicle: [
          {
            id: createUniqueId(`chr_mega_${state.totalDays}`),
            turn: state.turn,
            day: state.day,
            year: state.year,
            monthIndex: state.monthIndex,
            type: 'nuclear' as const,
            title: lang === 'pl' ? 'Kosmiczna Mega Bomba — 100% Aneksji!' : 'Cosmic Mega-Bomb — Total Annexation!',
            detail: `${player.displayName} annexed 100% of ${target.displayName} (${targetProvs.length} provinces) in one cosmic strike!`,
            countryIds: [player.id, target.id],
          },
          ...state.chronicle,
        ].slice(0, 120),
        notifications: [
          {
            id: createUniqueId('notif_mega'),
            type: 'war' as const,
            title: lang === 'pl' ? 'Kosmiczna Mega Bomba — Podbój 100%! 💥' : 'Cosmic Mega-Bomb — 100% Annexed! 💥',
            message:
              lang === 'pl'
                ? `${target.displayName} skapitulował natychmiast (${targetProvs.length} prowincji przejętych)!`
                : `${target.displayName} annexed in full (${targetProvs.length} provinces captured)!`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
        breakingNews: pushBreakingNews(
          state.breakingNews,
          'space',
          lang === 'pl'
            ? `SUPERBROŃ: ${player.displayName} anektował 100% ${target.displayName} Kosmiczną Mega Bombą!`
            : `SUPERWEAPON: ${player.displayName} annexed 100% of ${target.displayName} with a Cosmic Mega-Bomb!`,
          state,
        ),
      },
      120,
      `Cosmic Mega-Bomb (${target.displayName})`,
    ),
  };
}

export function upgradeEverythingCountry(
  state: GameState,
  lang: Language = 'en',
): { state: GameState; upgradedCount: number; totalSpent: number; error?: string } {
  const player = state.countries[state.playerCountryId];
  if (!player) return { state, upgradedCount: 0, totalSpent: 0, error: 'No active player nation.' };

  const owned = Object.values(state.provinces).filter((p) => p.ownerId === player.id);
  if (owned.length === 0) return { state, upgradedCount: 0, totalSpent: 0, error: 'No provinces owned.' };

  let budget = player.treasury;
  let upgradedCount = 0;
  let totalSpent = 0;
  const nextProvs = { ...state.provinces };

  const priorityBuildings: BuildingType[] = ['factory', 'workshop', 'farm', 'barracks', 'railway', 'university'];

  for (const prov of owned) {
    let p = { ...prov, buildings: [...prov.buildings] };
    let changed = false;

    if (budget >= 10) {
      budget -= 10;
      totalSpent += 10;
      p.development = Number(((p.development ?? 1) + 0.5).toFixed(2));
      p.economy = Number((p.economy + 0.45).toFixed(2));
      p.happiness = Math.min(100, (p.happiness ?? 75) + 5);
      changed = true;
    }

    for (const b of priorityBuildings) {
      if (p.buildings.includes(b)) continue;
      const bCost = BUILDING_COSTS[b];
      if (budget >= bCost) {
        budget -= bCost;
        totalSpent += bCost;
        p.buildings.push(b);
        changed = true;
        break;
      }
    }

    if (changed) {
      nextProvs[p.id] = p;
      upgradedCount += 1;
    }
  }

  if (upgradedCount === 0) {
    return { state, upgradedCount: 0, totalSpent: 0, error: 'Insufficient treasury (PLN) to upgrade provinces.' };
  }

  const now = Date.now();
  return {
    upgradedCount,
    totalSpent: Number(totalSpent.toFixed(1)),
    state: grantCommanderXp(
      {
        ...state,
        provinces: nextProvs,
        countries: {
          ...state.countries,
          [player.id]: {
            ...player,
            treasury: Number(budget.toFixed(1)),
          },
        },
        notifications: [
          {
            id: createUniqueId('notif_upgall'),
            type: 'info' as const,
            title: lang === 'pl' ? 'Ulepszono Wszystko! ⚡' : 'Empire-Wide Upgrade Complete! ⚡',
            message:
              lang === 'pl'
                ? `Zmodernizowano ${upgradedCount} prowincji (-${totalSpent.toFixed(1)} PLN).`
                : `Upgraded ${upgradedCount} provinces (-${totalSpent.toFixed(1)} PLN).`,
            createdAt: now,
          },
          ...state.notifications,
        ].slice(0, 10),
      },
      Math.min(80, upgradedCount * 5),
      `Upgrade Everything x${upgradedCount}`,
    ),
  };
}

