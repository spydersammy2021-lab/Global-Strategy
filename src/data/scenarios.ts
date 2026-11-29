import type {
  AiAggressiveness,
  ContinentModelId,
  DifficultyId,
  FlagPattern,
  LocalizedText,
  ScenarioId,
  UiMode,
  UnitType,
} from '../game/types';

export interface DifficultyConfig {
  id: DifficultyId;
  color: string;
  playerIncomeMult: number;
  playerAttackMult: number;
  aiBudgetMult: number;
  aiDefenseMult: number;
  aiEconomyMult: number;
  aiWarAggrMult: number;
  aiStartBudgetMult: number;
  antiPlayerCoalitionBias: number;
}

export const V4_DIFFICULTY_ORDER: DifficultyId[] = [
  'very_easy_plus',
  'very_easy',
  'easy',
  'normal',
  'hard',
  'extreme',
  'extreme_plus',
  'impossible',
  'extreme_ultra_impossible',
];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  very_easy_plus: {
    id: 'very_easy_plus',
    color: '#FBBF24',
    playerIncomeMult: 2.5,
    playerAttackMult: 1.8,
    aiBudgetMult: 0.6,
    aiDefenseMult: 0.72,
    aiEconomyMult: 0.6,
    aiWarAggrMult: 0.2,
    aiStartBudgetMult: 0.6,
    antiPlayerCoalitionBias: 0,
  },
  very_easy: {
    id: 'very_easy',
    color: '#34D399',
    playerIncomeMult: 2.0,
    playerAttackMult: 1.5,
    aiBudgetMult: 0.7,
    aiDefenseMult: 0.8,
    aiEconomyMult: 0.7,
    aiWarAggrMult: 0.35,
    aiStartBudgetMult: 0.7,
    antiPlayerCoalitionBias: 0,
  },
  easy: {
    id: 'easy',
    color: '#4ADE80',
    playerIncomeMult: 1.45,
    playerAttackMult: 1.25,
    aiBudgetMult: 0.85,
    aiDefenseMult: 0.9,
    aiEconomyMult: 0.85,
    aiWarAggrMult: 0.65,
    aiStartBudgetMult: 0.85,
    antiPlayerCoalitionBias: 0,
  },
  normal: {
    id: 'normal',
    color: '#38BDF8',
    playerIncomeMult: 1.0,
    playerAttackMult: 1.0,
    aiBudgetMult: 1.0,
    aiDefenseMult: 1.0,
    aiEconomyMult: 1.0,
    aiWarAggrMult: 1.0,
    aiStartBudgetMult: 1.0,
    antiPlayerCoalitionBias: 0,
  },
  hard: {
    id: 'hard',
    color: '#FB923C',
    playerIncomeMult: 0.88,
    playerAttackMult: 0.92,
    aiBudgetMult: 1.25,
    aiDefenseMult: 1.12,
    aiEconomyMult: 1.25,
    aiWarAggrMult: 1.35,
    aiStartBudgetMult: 1.25,
    antiPlayerCoalitionBias: 0.2,
  },
  extreme: {
    id: 'extreme',
    color: '#F43F5E',
    playerIncomeMult: 0.75,
    playerAttackMult: 0.85,
    aiBudgetMult: 1.5,
    aiDefenseMult: 1.35,
    aiEconomyMult: 1.5,
    aiWarAggrMult: 1.75,
    aiStartBudgetMult: 1.5,
    antiPlayerCoalitionBias: 0.55,
  },
  extreme_plus: {
    id: 'extreme_plus',
    color: '#C084FC',
    playerIncomeMult: 0.65,
    playerAttackMult: 0.78,
    aiBudgetMult: 1.85,
    aiDefenseMult: 1.55,
    aiEconomyMult: 1.85,
    aiWarAggrMult: 2.2,
    aiStartBudgetMult: 1.8,
    antiPlayerCoalitionBias: 1.0,
  },
  impossible: {
    id: 'impossible',
    color: '#DC2626',
    playerIncomeMult: 0.55,
    playerAttackMult: 0.72,
    aiBudgetMult: 2.2,
    aiDefenseMult: 1.75,
    aiEconomyMult: 2.15,
    aiWarAggrMult: 2.6,
    aiStartBudgetMult: 2.1,
    antiPlayerCoalitionBias: 1.25,
  },
  extreme_ultra_impossible: {
    id: 'extreme_ultra_impossible',
    color: '#9F1239',
    playerIncomeMult: 0.45,
    playerAttackMult: 0.65,
    aiBudgetMult: 2.65,
    aiDefenseMult: 2.0,
    aiEconomyMult: 2.6,
    aiWarAggrMult: 3.2,
    aiStartBudgetMult: 2.5,
    antiPlayerCoalitionBias: 1.65,
  },
  // Legacy V3.0 save-file compatibility aliases
  world_conquest: {
    id: 'world_conquest',
    color: '#F59E0B',
    playerIncomeMult: 4.0,
    playerAttackMult: 2.5,
    aiBudgetMult: 0.55,
    aiDefenseMult: 0.65,
    aiEconomyMult: 0.6,
    aiWarAggrMult: 0.3,
    aiStartBudgetMult: 0.6,
    antiPlayerCoalitionBias: 0,
  },
  auto_pilot: {
    id: 'auto_pilot',
    color: '#22D3EE',
    playerIncomeMult: 1.45,
    playerAttackMult: 1.25,
    aiBudgetMult: 0.9,
    aiDefenseMult: 0.95,
    aiEconomyMult: 0.9,
    aiWarAggrMult: 0.75,
    aiStartBudgetMult: 0.9,
    antiPlayerCoalitionBias: 0,
  },
  extremely_easy_plus: {
    id: 'extremely_easy_plus',
    color: '#FBBF24',
    playerIncomeMult: 2.2,
    playerAttackMult: 1.65,
    aiBudgetMult: 0.65,
    aiDefenseMult: 0.75,
    aiEconomyMult: 0.65,
    aiWarAggrMult: 0.25,
    aiStartBudgetMult: 0.65,
    antiPlayerCoalitionBias: 0,
  },
  extremely_easy: {
    id: 'extremely_easy',
    color: '#34D399',
    playerIncomeMult: 2.0,
    playerAttackMult: 1.5,
    aiBudgetMult: 0.7,
    aiDefenseMult: 0.8,
    aiEconomyMult: 0.7,
    aiWarAggrMult: 0.35,
    aiStartBudgetMult: 0.7,
    antiPlayerCoalitionBias: 0,
  },
};

export const AI_AGGRESSIVENESS_CONFIG: Record<
  AiAggressiveness,
  { id: AiAggressiveness; warFreqMult: number; attackRatioMult: number; graffitiChance: number; color: string }
> = {
  friendly: { id: 'friendly', warFreqMult: 0.25, attackRatioMult: 0.65, graffitiChance: 0.04, color: '#34D399' },
  normal: { id: 'normal', warFreqMult: 1.0, attackRatioMult: 1.0, graffitiChance: 0.14, color: '#38BDF8' },
  aggressive: { id: 'aggressive', warFreqMult: 2.1, attackRatioMult: 1.45, graffitiChance: 0.3, color: '#FB923C' },
  hyper: { id: 'hyper', warFreqMult: 3.8, attackRatioMult: 2.1, graffitiChance: 0.55, color: '#F43F5E' },
};

export function isHardcoreGeopolitics(difficulty: DifficultyId, uiMode?: UiMode): boolean {
  return (
    difficulty === 'extreme' ||
    difficulty === 'extreme_plus' ||
    difficulty === 'impossible' ||
    difficulty === 'extreme_ultra_impossible' ||
    uiMode === 'ultra_realistic'
  );
}

export function getDifficultyConfig(diff?: DifficultyId | string): DifficultyConfig {
  if (!diff) return DIFFICULTIES.normal;
  return DIFFICULTIES[diff as DifficultyId] ?? DIFFICULTIES.normal;
}

export interface UnitSpec {
  id: UnitType;
  costPln: number;
  attack: number;
  defense: number;
  speedWeight: number;
  icon: 'infantry' | 'tank' | 'rocket' | 'antiair' | 'air' | 'naval' | 'train' | 'archer' | 'cavalry' | 'cannon' | 'mech' | 'antimatter';
}

export interface ScenarioConfig {
  id: ScenarioId;
  startYear: number;
  startMonthIndex: number; // 0..11 (10 = November)
  monthsPerTurn: number;
  isModern: boolean;
  unitRoster: UnitSpec[];
  territoryTransfers?: Record<string, string>;
  countryNameOverrides?: Record<string, string>;
  initialWars?: Array<[string, string]>;
  initialAlliances?: Array<[string, string]>;
  initialFriendlyRelations?: Array<[string, string, number]>;
  armyScale: number;
  strengthOverrides?: Record<string, number>;
}

export const MODERN_UNITS: UnitSpec[] = [
  { id: 'infantry', costPln: 1.0, attack: 1.0, defense: 1.15, speedWeight: 1, icon: 'infantry' },
  { id: 'tanks', costPln: 2.2, attack: 2.6, defense: 1.9, speedWeight: 1.2, icon: 'tank' },
  { id: 'heavy_tanks', costPln: 2.9, attack: 3.4, defense: 2.8, speedWeight: 1.0, icon: 'tank' },
  { id: 'rocket_artillery', costPln: 2.5, attack: 3.1, defense: 1.4, speedWeight: 1, icon: 'rocket' },
  { id: 'explosive_artillery', costPln: 2.7, attack: 3.9, defense: 1.3, speedWeight: 0.95, icon: 'cannon' },
  { id: 'thermobaric_artillery', costPln: 3.3, attack: 4.8, defense: 1.4, speedWeight: 0.9, icon: 'rocket' },
  { id: 'mlrs_launchers', costPln: 3.0, attack: 4.2, defense: 1.5, speedWeight: 1.1, icon: 'rocket' },
  { id: 'anti_air', costPln: 1.8, attack: 1.4, defense: 2.7, speedWeight: 1, icon: 'antiair' },
  { id: 'combat_drones', costPln: 2.1, attack: 3.0, defense: 1.7, speedWeight: 1.6, icon: 'air' },
  { id: 'aviation', costPln: 3.2, attack: 3.8, defense: 2.1, speedWeight: 1.4, icon: 'air' },
  { id: 'stealth_fighters', costPln: 4.1, attack: 5.0, defense: 2.7, speedWeight: 1.8, icon: 'air' },
  { id: 'naval_fleet', costPln: 3.0, attack: 3.4, defense: 2.9, speedWeight: 1.3, icon: 'naval' },
  { id: 'nuclear_submarines', costPln: 4.4, attack: 5.2, defense: 4.0, speedWeight: 1.5, icon: 'naval' },
  { id: 'armored_train', costPln: 3.4, attack: 4.1, defense: 3.6, speedWeight: 2.6, icon: 'train' },
];

export const HYPER_900099_UNITS: UnitSpec[] = [
  ...MODERN_UNITS,
  { id: 'railgun', costPln: 4.0, attack: 5.6, defense: 3.2, speedWeight: 1.4, icon: 'cannon' },
  { id: 'orbital_mech', costPln: 4.6, attack: 6.4, defense: 5.5, speedWeight: 2.0, icon: 'mech' },
  { id: 'antimatter_lance', costPln: 6.0, attack: 8.8, defense: 6.2, speedWeight: 2.4, icon: 'antimatter' },
];

export const HISTORICAL_UNITS: UnitSpec[] = [
  { id: 'infantry', costPln: 0.9, attack: 1.0, defense: 1.2, speedWeight: 1, icon: 'infantry' },
  { id: 'archers', costPln: 1.2, attack: 1.4, defense: 1.6, speedWeight: 1, icon: 'archer' },
  { id: 'cavalry', costPln: 2.0, attack: 2.6, defense: 1.5, speedWeight: 1.3, icon: 'cavalry' },
  { id: 'artillery', costPln: 2.4, attack: 2.9, defense: 1.7, speedWeight: 0.9, icon: 'cannon' },
  { id: 'naval_fleet', costPln: 2.5, attack: 2.6, defense: 2.4, speedWeight: 1.2, icon: 'naval' },
];

export const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  '900099': {
    id: '900099',
    startYear: 900099,
    startMonthIndex: 0,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: HYPER_900099_UNITS,
    armyScale: 3.2,
    countryNameOverrides: {
      '616': 'Imperium Lechia Nova',
      '840': 'Terran Directorate',
      '156': 'Celestial Dyson Hegemony',
      '276': 'Euro-Orbital Federation',
      '392': 'Neo-Kyoto Singularity',
    },
    initialAlliances: [
      ['616', '276'],
      ['616', '440'],
      ['616', '250'],
      ['840', '826'],
    ],
    initialWars: [],
  },
  '2077': {
    id: '2077',
    startYear: 2077,
    startMonthIndex: 4,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: HYPER_900099_UNITS,
    armyScale: 1.6,
    countryNameOverrides: {
      '616': 'Visegrád Cyber-Union',
      '840': 'Pacific Corporate Bloc',
      '156': 'Eastern Orbital Syndicate',
      '276': 'Central Euro Combine',
    },
    initialAlliances: [
      ['616', '203'],
      ['616', '703'],
      ['616', '440'],
      ['840', '392'],
    ],
    initialWars: [],
  },
  '2026': {
    id: '2026',
    startYear: 2026,
    startMonthIndex: 10,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.0,
    initialAlliances: [
      ['616', '276'],
      ['616', '440'],
      ['616', '428'],
      ['616', '233'],
      ['616', '250'],
      ['616', '826'],
      ['616', '840'],
      ['616', '203'],
      ['616', '246'],
      ['616', '752'],
      ['616', '642'], // Romania (NATO Eastern Flank)
      ['616', '380'],
      ['616', '724'],
      ['616', '528'],
      ['616', '578'],
      ['616', '208'],
      ['276', '250'],
      ['840', '826'],
      ['840', '124'],
      ['840', '250'],
      ['840', '276'],
      ['840', '380'],
      ['840', '724'],
      ['840', '036'], // ANZUS
      ['840', '392'], // US-Japan Security Treaty
      ['840', '410'], // US-South Korea Mutual Defense Treaty
      ['826', '250'],
      ['826', '276'],
      ['826', '124'],
      ['826', '036'], // AUKUS
      ['246', '752'],
      ['643', '112'], // Russia–Belarus CSTO Alliance
    ],
    initialWars: [
      ['643', '804'],
    ],
    initialFriendlyRelations: [
      ['643', '156', 65],
    ],
  },
  world_unions: {
    id: 'world_unions',
    startYear: 2028,
    startMonthIndex: 2,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.25,
    countryNameOverrides: {
      '616': 'Związek Europejski (EU Federation)',
      '840': 'Związek Amerykański (Pan-America)',
      '156': 'Związek Azjatycki (Asian Union)',
      '710': 'Unia Afrykańska (African Union)',
      '010_arctowski': 'Związek Antarktyczny (Antarctic Union)',
      '036': 'Unia Pacyfiku i Australii',
    },
    initialAlliances: [
      ['616', '036'],
    ],
    initialWars: [],
  },
  ussr_vs_polish_union: {
    id: 'ussr_vs_polish_union',
    startYear: 1989,
    startMonthIndex: 8,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.3,
    territoryTransfers: {
      '440': '616',
      '428': '616',
      '233': '616',
      '203': '616',
      '703': '616',
      '348': '616',
      '642': '616',
      '112': '643',
      '804': '643',
      '398': '643',
      '860': '643',
      '268': '643',
      '031': '643',
      '051': '643',
      '762': '643',
      '417': '643',
      '795': '643',
      '498': '643',
    },
    countryNameOverrides: {
      '616': 'Royal Polish Union',
      '643': 'USSR (Soviet Union)',
      '276': 'West Germany',
    },
    initialAlliances: [
      ['616', '826'],
      ['616', '840'],
    ],
    initialWars: [
      ['643', '616'],
    ],
    strengthOverrides: {
      '616': 720000,
      '643': 980000,
    },
  },
  battle_of_continents: {
    id: 'battle_of_continents',
    startYear: 2026,
    startMonthIndex: 0,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.35,
    initialAlliances: [],
    initialWars: [],
  },
  planetary_worlds: {
    id: 'planetary_worlds',
    startYear: 2180,
    startMonthIndex: 0,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: HYPER_900099_UNITS,
    armyScale: 1.5,
    initialAlliances: [],
    initialWars: [],
  },
  sandbox: {
    id: 'sandbox',
    startYear: 2026,
    startMonthIndex: 0, // January 2026 Open Sandbox
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.0,
    initialAlliances: [],
    initialWars: [],
  },
  no_oceans: {
    id: 'no_oceans',
    startYear: 2026,
    startMonthIndex: 0,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.1,
    initialAlliances: [],
    initialWars: [],
  },
  global_hegemony: {
    id: 'global_hegemony',
    startYear: 2026,
    startMonthIndex: 0,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: HYPER_900099_UNITS,
    armyScale: 1.5,
    initialAlliances: [],
    initialWars: [],
  },
  '1989': {
    id: '1989',
    startYear: 1989,
    startMonthIndex: 5,
    monthsPerTurn: 1,
    isModern: true,
    unitRoster: MODERN_UNITS,
    armyScale: 1.1,
    territoryTransfers: {
      '112': '643',
      '804': '643',
      '398': '643',
      '860': '643',
      '703': '203',
    },
    countryNameOverrides: {
      '616': 'Polska (Solidarność 1989)',
      '643': 'ZSRR',
      '203': 'Czechosłowacja',
    },
    initialAlliances: [
      ['840', '826'],
      ['840', '276'],
      ['276', '250'],
    ],
    initialWars: [],
  },
  '1939': {
    id: '1939',
    startYear: 1939,
    startMonthIndex: 8,
    monthsPerTurn: 1,
    isModern: false,
    unitRoster: HISTORICAL_UNITS,
    armyScale: 1.0,
    territoryTransfers: {
      '040': '276',
      '203': '276',
      '112': '643',
      '804': '643',
      '398': '643',
      '860': '643',
    },
    countryNameOverrides: {
      '616': 'II Rzeczpospolita',
      '276': 'III Rzesza',
      '643': 'ZSRR',
      '380': 'Królestwo Włoch',
      '392': 'Cesarstwo Japonii',
    },
    initialAlliances: [
      ['616', '250'],
      ['616', '826'],
      ['250', '826'],
      ['276', '380'],
    ],
    initialWars: [
      ['276', '616'],
      ['276', '250'],
      ['276', '826'],
    ],
    strengthOverrides: {
      '616': 340000,
      '276': 1250000,
      '643': 1850000,
      '250': 820000,
      '826': 680000,
      '840': 900000,
      '392': 850000,
      '380': 520000,
    },
  },
  '1918': {
    id: '1918',
    startYear: 1918,
    startMonthIndex: 10,
    monthsPerTurn: 2,
    isModern: false,
    unitRoster: HISTORICAL_UNITS,
    armyScale: 0.65,
    territoryTransfers: {
      '703': '203',
    },
    countryNameOverrides: {
      '616': 'II Rzeczpospolita',
      '276': 'Republika Weimarska',
      '643': 'Rosja Radziecka',
      '203': 'Czechosłowacja',
    },
    initialAlliances: [
      ['616', '250'],
      ['250', '826'],
      ['826', '840'],
    ],
    strengthOverrides: {
      '616': 160000,
      '276': 220000,
      '643': 650000,
      '250': 540000,
      '826': 480000,
      '840': 620000,
    },
  },
  '1914': {
    id: '1914',
    startYear: 1914,
    startMonthIndex: 6,
    monthsPerTurn: 1,
    isModern: false,
    unitRoster: HISTORICAL_UNITS,
    armyScale: 0.9,
    territoryTransfers: {
      '703': '348',
      '203': '040',
      '112': '643',
      '804': '643',
      '440': '643',
    },
    countryNameOverrides: {
      '276': 'Cesarstwo Niemieckie',
      '040': 'Austro-Węgry',
      '643': 'Imperium Rosyjskie',
      '792': 'Imperium Osmańskie',
    },
    initialAlliances: [
      ['276', '040'],
      ['250', '826'],
      ['250', '643'],
    ],
    initialWars: [
      ['276', '250'],
      ['276', '643'],
    ],
    strengthOverrides: {
      '276': 950000,
      '040': 620000,
      '643': 1100000,
      '250': 820000,
      '826': 540000,
    },
  },
  '1619': {
    id: '1619',
    startYear: 1619,
    startMonthIndex: 4,
    monthsPerTurn: 3,
    isModern: false,
    unitRoster: HISTORICAL_UNITS,
    armyScale: 0.22,
    territoryTransfers: {
      '440': '616',
      '112': '616',
      '804': '616',
      '428': '616',
      '233': '752',
      '246': '752',
      '703': '348',
    },
    countryNameOverrides: {
      '616': 'Rzeczpospolita Obojga Narodów',
      '643': 'Carstwo Rosyjskie',
      '792': 'Imperium Osmańskie',
      '276': 'Święte Cesarstwo',
      '752': 'Królestwo Szwecji',
      '724': 'Imperium Hiszpańskie',
    },
    initialAlliances: [
      ['616', '040'],
    ],
    initialWars: [
      ['616', '792'],
    ],
    strengthOverrides: {
      '616': 78000,
      '792': 110000,
      '752': 52000,
      '643': 82000,
      '250': 85000,
      '724': 90000,
      '156': 210000,
    },
  },
  '1410': {
    id: '1410',
    startYear: 1410,
    startMonthIndex: 6,
    monthsPerTurn: 3,
    isModern: false,
    unitRoster: HISTORICAL_UNITS,
    armyScale: 0.14,
    territoryTransfers: {
      '112': '440',
      '804': '440',
      '703': '348',
    },
    countryNameOverrides: {
      '616': 'Korona Polska',
      '440': 'W. Ks. Litewskie',
      '276': 'Zakon Krzyżacki / Rzesza',
      '643': 'W. Ks. Moskiewskie',
      '792': 'Imperium Osmańskie',
      '826': 'Królestwo Anglii',
      '250': 'Królestwo Francji',
      '156': 'Dynastia Ming',
    },
    initialAlliances: [
      ['616', '440'],
      ['203', '616'],
    ],
    initialWars: [
      ['616', '276'],
      ['440', '276'],
    ],
    strengthOverrides: {
      '616': 32000,
      '440': 28000,
      '276': 34000,
      '250': 42000,
      '826': 36000,
      '792': 65000,
      '156': 160000,
    },
  },
  '966': {
    id: '966',
    startYear: 966,
    startMonthIndex: 3,
    monthsPerTurn: 6,
    isModern: false,
    unitRoster: HISTORICAL_UNITS,
    armyScale: 0.09,
    territoryTransfers: {
      '112': '804',
      '643': '804',
      '703': '348',
      '040': '276',
    },
    countryNameOverrides: {
      '616': 'Państwo Polan (Mieszko I)',
      '276': 'Święte Cesarstwo Rzymskie',
      '203': 'Księstwo Czech',
      '804': 'Ruś Kijowska',
      '348': 'Księstwo Węgier',
      '208': 'Królestwo Danii',
      '752': 'Królestwo Szwecji',
      '792': 'Cesarstwo Bizantyńskie',
      '250': 'Królestwo Francji',
      '826': 'Królestwo Anglii',
      '156': 'Dynastia Song',
    },
    initialAlliances: [
      ['616', '203'],
    ],
    initialWars: [],
    strengthOverrides: {
      '616': 16000,
      '203': 11000,
      '276': 26000,
      '804': 24000,
      '348': 14000,
      '208': 10000,
      '752': 11000,
      '792': 38000,
      '250': 22000,
      '826': 18000,
      '156': 95000,
    },
  },
};

export function getUnitSpec(scenarioId: ScenarioId, unitType: UnitType): UnitSpec {
  const roster = SCENARIOS[scenarioId].unitRoster;
  return (
    roster.find((u) => u.id === unitType) ??
    HYPER_900099_UNITS.find((u) => u.id === unitType) ??
    roster[0]
  );
}

// Nuclear Non-Proliferation Treaty (NPT) Non-Nuclear Signatories
export const NPT_NON_NUCLEAR_SIGNATORIES = new Set<string>([
  '616', '276', '804', '203', '703', '440', '428', '233', '642', '348',
  '380', '724', '620', '528', '056', '756', '040', '100', '300', '752',
  '578', '246', '208', '372', '124', '484', '076', '032', '392', '410',
  '036', '554', '818', '710', '566', '360', '704', '764', '608', '792',
]);

export interface MegaBlocSpec {
  targetCountryId: string;
  leaderId: string;
  name: LocalizedText;
  capitalName: string;
  color: string;
  flag: FlagPattern;
}

const EUROPE_IDS = new Set([
  '616', '276', '250', '826', '380', '724', '620', '528', '056', '756', '040', '348',
  '642', '100', '300', '752', '578', '246', '208', '372', '203', '703', '440', '428',
  '233', '804', '112', '688', '191', '705', '498', '008', '442', '352', '070', '807',
  '499', '196', '492', '336', '234', '744', 'Kosovo', 'N. Cyprus', '304',
]);
const EU_CORE_IDS = new Set([
  '616', '276', '250', '826', '380', '724', '620', '528', '056', '756', '040', '348',
  '642', '100', '300', '752', '578', '246', '208', '372', '203', '703', '440', '428',
  '233', '804', '191', '705', '498', '008', '442', '352', '070', '807', '499', '196',
  '492', '336', '234', '744', 'Kosovo', '304', '688',
]);
const NORTH_AMERICA_IDS = new Set([
  '840', '124', '484', '332', '214', '044', '591', '188', '558', '340', '222', '320',
  '084', '630', '388', '192', '780', '304',
]);
const SOUTH_AMERICA_IDS = new Set([
  '076', '032', '170', '604', '152', '862', '858', '068', '328', '740', '218', '600', '238',
]);
const AFRICA_IDS = new Set([
  '818', '710', '566', '012', '504', '231', '180', '729', '434', '834', '732', '706',
  '404', '148', '426', '716', '072', '516', '686', '466', '478', '204', '562', '120',
  '768', '288', '384', '324', '624', '430', '694', '854', '140', '178', '266', '226',
  '894', '454', '508', '748', '024', '108', '450', '270', '788', '232', '262', '800',
  '646', '728', 'Somaliland',
]);
const OCEANIA_AUS_IDS = new Set(['036', '554', '598', '242', '548', '540', '090']);
const PACIFIC_ISLAND_IDS = new Set(['598', '242', '548', '540', '090', '554']);
const ANTARCTICA_IDS = new Set(['010', '010_arctowski', '010_amundsen', '010_vostok', '010_concordia', '260']);

export const WORLD_UNION_BLOC_MAP: Record<string, MegaBlocSpec> = {
  eu: {
    targetCountryId: '616',
    leaderId: 'union_eu',
    name: { en: 'European Union (EU)', pl: 'Związek Europejski (EU)', szl: 'Zwiōnzek Ojropejski', csb: 'Eùropejsczi Związk' },
    capitalName: 'Warszawa / Brussels',
    color: '#2563EB',
    flag: { type: 'circle', colors: ['#1E3A8A', '#FACC15'], emblemColor: '#FACC15' },
  },
  americas: {
    targetCountryId: '840',
    leaderId: 'union_americas',
    name: { en: 'American Union', pl: 'Związek Amerykański', szl: 'Zwiōnzek Amerykański', csb: 'Americczë Związk' },
    capitalName: 'Washington / Brasília',
    color: '#0EA5E9',
    flag: { type: 'canton', colors: ['#DC2626', '#FFFFFF', '#1E3A8A'], emblemColor: '#FACC15' },
  },
  africa: {
    targetCountryId: '710',
    leaderId: 'union_africa',
    name: { en: 'African Union', pl: 'Unia Afrykańska', szl: 'Unijo Afrykańsko', csb: 'Afrykańsczô Ùniô' },
    capitalName: 'Addis Ababa / Pretoria',
    color: '#16A34A',
    flag: { type: 'h3', colors: ['#15803D', '#FACC15', '#15803D'], emblemColor: '#111827' },
  },
  asia: {
    targetCountryId: '156',
    leaderId: 'union_asia',
    name: { en: 'Asian Union', pl: 'Związek Azjatycki', szl: 'Zwiōnzek Azjatycki', csb: 'Azjacczë Związk' },
    capitalName: 'Beijing / Tokyo / Delhi',
    color: '#DC2626',
    flag: { type: 'circle', colors: ['#B91C1C', '#FACC15'] },
  },
  oceania: {
    targetCountryId: '036',
    leaderId: 'cont_oceania',
    name: { en: 'Pacific Oceania Union', pl: 'Unia Pacyfiku i Australii', szl: 'Unijo Ôceanije', csb: 'Ùniô Òceanii' },
    capitalName: 'Canberra',
    color: '#0D9488',
    flag: { type: 'canton', colors: ['#0F766E', '#FFFFFF', '#0284C7'] },
  },
  antarctica: {
    targetCountryId: '010_arctowski',
    leaderId: 'union_antarctica',
    name: { en: 'Antarctic Union', pl: 'Związek Antarktyczny', szl: 'Zwiōnzek Antarktydy', csb: 'Antarkticczi Związk' },
    capitalName: 'Arctowski Polar HQ',
    color: '#38BDF8',
    flag: { type: 'h2', colors: ['#0284C7', '#F8FAFC'], emblemColor: '#0284C7' },
  },
};

export function resolveCountryBlocForWorldUnions(origCountryId: string, centroidX?: number): MegaBlocSpec {
  if (ANTARCTICA_IDS.has(origCountryId)) return WORLD_UNION_BLOC_MAP.antarctica;
  if (EU_CORE_IDS.has(origCountryId)) return WORLD_UNION_BLOC_MAP.eu;
  if (origCountryId === '643' && centroidX !== undefined && centroidX < 1530) {
    return WORLD_UNION_BLOC_MAP.eu;
  }
  if (NORTH_AMERICA_IDS.has(origCountryId) || SOUTH_AMERICA_IDS.has(origCountryId)) return WORLD_UNION_BLOC_MAP.americas;
  if (AFRICA_IDS.has(origCountryId)) return WORLD_UNION_BLOC_MAP.africa;
  if (OCEANIA_AUS_IDS.has(origCountryId)) return WORLD_UNION_BLOC_MAP.oceania;
  return WORLD_UNION_BLOC_MAP.asia;
}

export const CONTINENT_MODEL_OPTIONS: Array<{ id: ContinentModelId; label: LocalizedText }> = [
  { id: '7_continents', label: { en: '7 Classic Continents', pl: '7 Kontynentów (Klasyczny)', szl: '7 Kōntynentōw', csb: '7 Kòntinentów' } },
  { id: '6_eurasia', label: { en: '6 Continents (Unified Eurasia)', pl: '6 Kontynentów (Eurazja)', szl: '6 Kōntynentōw (Eurazyjo)', csb: '6 Kòntinentów (Eùrazjô)' } },
  { id: '8_blocs', label: { en: '8 Super-Blocs (Australia + Pacific Islands)', pl: '8 Megabloków (Australia + Wyspy Pacyfiku)', szl: '8 Megablokōw', csb: '8 Megablòków' } },
  { id: '5_geo', label: { en: '5 Geo-Hemispheres', pl: '5 Super-Kontynentów', szl: '5 Super-Kōntynentōw', csb: '5 Super-Kòntinentów' } },
];

export function resolveCountryBlocForContinents(
  origCountryId: string,
  model: ContinentModelId = '7_continents',
  centroidX?: number,
): MegaBlocSpec {
  if (ANTARCTICA_IDS.has(origCountryId)) {
    return {
      targetCountryId: '010_arctowski',
      leaderId: 'cont_antarctica',
      name: { en: 'Antarctica Dominion', pl: 'Kontynent Antarktyda', szl: 'Antarktyda', csb: 'Antarktida' },
      capitalName: 'Arctowski Polar HQ',
      color: '#BAE6FD',
      flag: { type: 'h2', colors: ['#0369A1', '#F8FAFC'] },
    };
  }
  if (model === '8_blocs' && PACIFIC_ISLAND_IDS.has(origCountryId)) {
    return {
      targetCountryId: '554',
      leaderId: 'cont_pacific_isles',
      name: { en: 'Pacific Oceania Federation', pl: 'Federacja Wysp Pacyfiku', szl: 'Federacyjo Pacyfiku', csb: 'Federacjô Pacyfikù' },
      capitalName: 'Wellington / Suva',
      color: '#14B8A6',
      flag: { type: 'diagonal', colors: ['#0F766E', '#FACC15', '#0284C7'] },
    };
  }
  if (OCEANIA_AUS_IDS.has(origCountryId)) {
    return {
      targetCountryId: '036',
      leaderId: 'cont_oceania',
      name: { en: model === '8_blocs' ? 'Australian Continent' : 'Australia & Oceania', pl: model === '8_blocs' ? 'Kontynent Australia' : 'Australia i Oceania', szl: 'Australijo i Ôceanijo', csb: 'Aùstraliô i Òceaniô' },
      capitalName: 'Canberra',
      color: '#0EA5E9',
      flag: { type: 'canton', colors: ['#1E3A8A', '#FFFFFF', '#DC2626'] },
    };
  }
  if (NORTH_AMERICA_IDS.has(origCountryId) || (model === '5_geo' && SOUTH_AMERICA_IDS.has(origCountryId))) {
    return {
      targetCountryId: '840',
      leaderId: 'cont_north_america',
      name: { en: model === '5_geo' ? 'The Americas' : 'North America', pl: model === '5_geo' ? 'Kontynent Ameryka' : 'Ameryka Północna', szl: 'Ameryka Pōłnocno', csb: 'Nordowô Amerika' },
      capitalName: 'Washington / Ottawa',
      color: '#2563EB',
      flag: { type: 'canton', colors: ['#DC2626', '#FFFFFF', '#1E3A8A'] },
    };
  }
  if (SOUTH_AMERICA_IDS.has(origCountryId)) {
    return {
      targetCountryId: '076',
      leaderId: 'cont_south_america',
      name: { en: 'South America', pl: 'Ameryka Południowa', szl: 'Ameryka Połedniowo', csb: 'Pôłniowô Amerika' },
      capitalName: 'Brasília',
      color: '#22C55E',
      flag: { type: 'circle', colors: ['#16A34A', '#FACC15', '#1D4ED8'] },
    };
  }
  if (AFRICA_IDS.has(origCountryId)) {
    return {
      targetCountryId: '710',
      leaderId: 'cont_africa',
      name: { en: 'Africa', pl: 'Afryka', szl: 'Afryka', csb: 'Afrika' },
      capitalName: 'Pretoria / Cairo',
      color: '#EAB308',
      flag: { type: 'h3', colors: ['#15803D', '#FACC15', '#DC2626'] },
    };
  }
  if ((model === '6_eurasia' || model === '5_geo') && (EUROPE_IDS.has(origCountryId) || origCountryId === '643')) {
    return {
      targetCountryId: '616',
      leaderId: 'cont_eurasia',
      name: { en: 'Eurasia Super-Continent', pl: 'Superkontynent Eurazja', szl: 'Eurazyjo', csb: 'Eùrazjô' },
      capitalName: 'Warszawa / Eurasia Hub',
      color: '#6366F1',
      flag: { type: 'h3', colors: ['#1E3A8A', '#F8FAFC', '#DC2626'] },
    };
  }
  if (
    EUROPE_IDS.has(origCountryId) ||
    (origCountryId === '643' && centroidX !== undefined && centroidX < 1530)
  ) {
    return {
      targetCountryId: '616',
      leaderId: 'cont_europe',
      name: { en: 'Europe', pl: 'Europa', szl: 'Ojropa', csb: 'Eùropa' },
      capitalName: 'Warszawa',
      color: '#E11D48',
      flag: { type: 'circle', colors: ['#1D4ED8', '#FACC15'] },
    };
  }
  return {
    targetCountryId: '156',
    leaderId: 'cont_asia',
    name: { en: 'Asia', pl: 'Azja', szl: 'Azyjo', csb: 'Azjô' },
    capitalName: 'Beijing / New Delhi',
    color: '#DC2626',
    flag: { type: 'h2', colors: ['#DC2626', '#FACC15'] },
  };
}

export function resolveCountryBlocForPlanetaryWorlds(origCountryId: string): MegaBlocSpec {
  if (ANTARCTICA_IDS.has(origCountryId) || AFRICA_IDS.has(origCountryId)) {
    return {
      targetCountryId: '643',
      leaderId: 'planet_mars',
      name: { en: 'Mars Red Directorate', pl: 'Mars (Czerwony Dyrektoriat)', szl: 'Mars', csb: 'Mars' },
      capitalName: 'Olympus Mons City',
      color: '#EA580C',
      flag: { type: 'v3', colors: ['#DC2626', '#15803D', '#2563EB'] },
    };
  }
  if (NORTH_AMERICA_IDS.has(origCountryId)) {
    return {
      targetCountryId: '840',
      leaderId: 'planet_moon',
      name: { en: 'Lunar Artemis Republic', pl: 'Księżyc (Republika Artemis)', szl: 'Miesiōnczek', csb: 'Miesądz' },
      capitalName: 'Tranquility Base',
      color: '#94A3B8',
      flag: { type: 'circle', colors: ['#0F172A', '#E2E8F0'] },
    };
  }
  if (SOUTH_AMERICA_IDS.has(origCountryId)) {
    return {
      targetCountryId: '076',
      leaderId: 'planet_titan',
      name: { en: 'Titan Saturnian League', pl: 'Tytan (Liga Saturniańska)', szl: 'Tytan', csb: 'Tytan' },
      capitalName: 'Kraken Mare Port',
      color: '#D97706',
      flag: { type: 'diagonal', colors: ['#78350F', '#FBBF24', '#0284C7'] },
    };
  }
  if (OCEANIA_AUS_IDS.has(origCountryId)) {
    return {
      targetCountryId: '036',
      leaderId: 'planet_europa',
      name: { en: 'Europa Ocean Guild', pl: 'Europa Jowiszowa (Oceany)', szl: 'Ojropa Jowiszowo', csb: 'Eùropa Jowiszowô' },
      capitalName: 'Conamara Abyss',
      color: '#06B6D4',
      flag: { type: 'h2', colors: ['#0284C7', '#67E8F9'] },
    };
  }
  if (EUROPE_IDS.has(origCountryId)) {
    return {
      targetCountryId: '616',
      leaderId: 'planet_earth',
      name: { en: 'United Earth (Terra Prime)', pl: 'Zjednoczona Ziemia (Terra)', szl: 'Zjednoczōno Ziymia', csb: 'Zjednónô Zemia' },
      capitalName: 'Warszawa / Orbital Hub',
      color: '#2563EB',
      flag: { type: 'circle', colors: ['#1D4ED8', '#38BDF8', '#FFFFFF'] },
    };
  }
  return {
    targetCountryId: '156',
    leaderId: 'planet_belt',
    name: { en: 'Ceres & Asteroid Belt Union', pl: 'Pas Planetoid i Ceres', szl: 'Pas Planetoidōw', csb: 'Pas Planetoidów' },
    capitalName: 'Ceres Station',
    color: '#A855F7',
    flag: { type: 'canton', colors: ['#581C87', '#FACC15', '#1E1B4B'] },
  };
}

