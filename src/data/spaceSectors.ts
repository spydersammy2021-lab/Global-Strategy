import type {
  CommodityId,
  LocalizedText,
  MegaprojectId,
  MinisterChoice,
  StraitBlockadeId,
  TechNodeId,
} from '../game/types';

export const COMMODITY_BASE_PRICES: Record<CommodityId, number> = {
  energy: 9.5,
  oil: 11.4,
  gas: 8.9,
  steel: 8.2,
  uranium: 18.6,
  lithium: 15.2,
  rare_earths: 14.8,
  grain: 6.4,
};

export const CABINET_MINISTERS: MinisterChoice[] = [
  {
    id: 'min_def_marshal',
    role: 'defense',
    name: { en: 'Marshal Aleksander Orłowski', pl: 'Marszałek Aleksander Orłowski', szl: 'Marszołek Ôrłowski', csb: 'Marszôłk Òrłowsczi' },
    bonusText: { en: '+10% Military Attack Power', pl: '+10% Siły Ataku Armii', szl: '+10% Ataku', csb: '+10% Ataku' },
    attackBonus: 0.1,
  },
  {
    id: 'min_def_logistics',
    role: 'defense',
    name: { en: 'Gen. Clara Lindqvist', pl: 'Gen. Clara Lindqvist', szl: 'Gyneroł Lindqvist', csb: 'Generôł Lindqvist' },
    bonusText: { en: '+6% Attack & Mobilization Discipline', pl: '+6% Ataku i Dyscypliny', szl: '+6% Ataku', csb: '+6% Ataku' },
    attackBonus: 0.06,
  },
  {
    id: 'min_fin_growth',
    role: 'finance',
    name: { en: 'Dr. Marek Grabowski', pl: 'Dr Marek Grabowski', szl: 'Dr Grabowski', csb: 'Dr Grabòwsczi' },
    bonusText: { en: '+14% Tax & Treasury Growth', pl: '+14% Wzrostu Podatków i Skarbca', szl: '+14% Skarbca', csb: '+14% Skarbca' },
    economyBonus: 0.14,
  },
  {
    id: 'min_fin_trade',
    role: 'finance',
    name: { en: 'Elena Vance-Kowalska', pl: 'Elena Vance-Kowalska', szl: 'Elena Kowalsko', csb: 'Elena Kòwalskô' },
    bonusText: { en: '+10% Commerce & Port Tariffs', pl: '+10% Handlu Morskiego', szl: '+10% Handlu', csb: '+10% Handlu' },
    economyBonus: 0.1,
  },
  {
    id: 'min_sci_quantum',
    role: 'science',
    name: { en: 'Prof. Helena Skłodowska-V', pl: 'Prof. Helena Skłodowska-V', szl: 'Prof. Skłodowsko', csb: 'Prof. Skłodowskô' },
    bonusText: { en: '+22% Monthly Research Points', pl: '+22% Punktów Badań na Turę', szl: '+22% Badań', csb: '+22% Badérowaniô' },
    researchBonus: 0.22,
  },
  {
    id: 'min_int_shadow',
    role: 'intelligence',
    name: { en: 'Director K. Sikorski', pl: 'Dyrektor K. Sikorski', szl: 'Dyrektōr Sikorski', csb: 'Direktór Sikòrsczi' },
    bonusText: { en: '+35% Covert Ops & Spy Shielding', pl: '+35% Operacji Wywiadu', szl: '+35% Wywiadu', csb: '+35% Wëwiadu' },
    spyBonus: 0.35,
  },
];

export interface MegaprojectDef {
  id: MegaprojectId;
  costPln: number;
  requiredTech: TechNodeId;
  name: LocalizedText;
  effect: LocalizedText;
}

export const MEGAPROJECTS: MegaprojectDef[] = [
  {
    id: 'transcontinental_rail',
    costPln: 95,
    requiredTech: 'log_supply',
    name: { en: 'CPK & Transcontinental Hyper-Rail', pl: 'CPK i Kolej Transkontynentalna', szl: 'Kolej Transkontynyntalno', csb: 'Transkòntinentalnô Kòléj' },
    effect: { en: '+2 Max Movement Points & Faster Logistics', pl: '+2 Maks. Pkt Ruchu i Szybsza Logistyka', szl: '+2 Pkt Ruchu', csb: '+2 Pkt Rëchù' },
  },
  {
    id: 'orbital_defense_grid',
    costPln: 125,
    requiredTech: 'log_orbital_shields',
    name: { en: 'Baltic & Orbital Laser Shield Grid', pl: 'Orbitalna Tarcza Obronna', szl: 'Orbitalno Tarcza', csb: 'Òrbitalnô Tarcza' },
    effect: { en: 'Activates Orbital Missile Interception', pl: 'Aktywuje Przechwytywanie Rakiet z Orbity', szl: 'Obrona Rakietowo', csb: 'Òbrona Raketowô' },
  },
  {
    id: 'fusion_core',
    costPln: 140,
    requiredTech: 'eco_fusion',
    name: { en: 'National Tokamak Fusion Core', pl: 'Narodowy Reaktor Fuzyjny Tokamak', szl: 'Reaktor Fuzyjny', csb: 'Fùzjowi Reaktór' },
    effect: { en: '+12 Research/mo & Cools Global Warming', pl: '+12 Badań/mies. i Chłodzi Klimat', szl: '+12 Badań i Chłodzynie', csb: '+12 Badérowaniô' },
  },
  {
    id: 'deep_ocean_arcology',
    costPln: 160,
    requiredTech: 'log_europa_ocean',
    name: { en: 'Deep Ocean Bio-Arcology', pl: 'Głębinowa Bio-Arkologia', szl: 'Głymbinowo Arkologijo', csb: 'Głãbinowô Arkòlogiô' },
    effect: { en: '+18 PLN/mo Ocean Yield & Climate Relief', pl: '+18 PLN/mies. i Ochrona Klimatu', szl: '+18 PLN/mies.', csb: '+18 PLN/mies.' },
  },
];

export interface SpaceOceanNodeDef {
  id: string;
  stage: 'leo_orbit' | 'moon' | 'mars' | 'asteroid_belt' | 'deep_ocean_europa' | 'titan';
  costPln: number;
  requiredTech: TechNodeId;
  incomePerMonth: number;
  researchPerMonth: number;
  attackBonusPct: number;
  name: LocalizedText;
  description: LocalizedText;
}

export const SPACE_OCEAN_NODES: SpaceOceanNodeDef[] = [
  {
    id: 'leo_blocks_station',
    stage: 'leo_orbit',
    costPln: 55,
    requiredTech: 'log_orbital_shields',
    incomePerMonth: 8,
    researchPerMonth: 4,
    attackBonusPct: 4,
    name: { en: 'Orbital Spy & Laser Constellation', pl: 'Konstelacja Satelitów Szpiegowskich', szl: 'Satelity Szpiegowskie', csb: 'Szpiegòwsczé Satelitë' },
    description: { en: 'Spy satellite telemetry, orbital recon & +8 PLN/mo', pl: 'Satelity zwiadowcze, lasery i +8 PLN/mies.', szl: 'Satelity +8 PLN', csb: 'Satelitë +8 PLN' },
  },
  {
    id: 'lunar_helium3_base',
    stage: 'moon',
    costPln: 90,
    requiredTech: 'log_lunar_mars',
    incomePerMonth: 15,
    researchPerMonth: 7,
    attackBonusPct: 6,
    name: { en: 'Moon Base (Artemis Helium-3)', pl: 'Baza Księżycowa (Hel-3)', szl: 'Baza na Ksiynżycu', csb: 'Baza na Miesądzù' },
    description: { en: 'Lunar Helium-3 reactor outpost (+15 PLN/mo)', pl: 'Księżycowa kopalnia Helu-3 (+15 PLN/mies.)', szl: '+15 PLN/mies.', csb: '+15 PLN/mies.' },
  },
  {
    id: 'mars_colony_ares',
    stage: 'mars',
    costPln: 130,
    requiredTech: 'log_lunar_mars',
    incomePerMonth: 24,
    researchPerMonth: 11,
    attackBonusPct: 10,
    name: { en: 'Mars Colony (New Warsaw Dome)', pl: 'Kolonia na Marsie (Nowa Warszawa)', szl: 'Kolōnijo na Marsie', csb: 'Kòlonijô na Marse' },
    description: { en: 'Permanent Martian dome city (+24 PLN/mo)', pl: 'Stała kolonia marsjańska (+24 PLN/mies.)', szl: '+24 PLN/mies.', csb: '+24 PLN/mies.' },
  },
  {
    id: 'asteroid_mining_psyche',
    stage: 'asteroid_belt',
    costPln: 155,
    requiredTech: 'eco_offworld_mining',
    incomePerMonth: 34,
    researchPerMonth: 9,
    attackBonusPct: 8,
    name: { en: 'Asteroid Mining (16 Psyche)', pl: 'Górnictwo Asteroid (16 Psyche)', szl: 'Kopalnia Asteroid', csb: 'Górnictwò Asteroidów' },
    description: { en: 'Rare-metal asteroid extraction (+34 PLN/mo)', pl: 'Wydobycie metali rzadkich z asteroid (+34 PLN/mies.)', szl: '+34 PLN/mies.', csb: '+34 PLN/mies.' },
  },
  {
    id: 'europa_abyss_station',
    stage: 'deep_ocean_europa',
    costPln: 120,
    requiredTech: 'log_europa_ocean',
    incomePerMonth: 20,
    researchPerMonth: 14,
    attackBonusPct: 8,
    name: { en: 'Deep Ocean & Europa Sub-Ice Hub', pl: 'Stacja Głębinowa Ocean & Europa', szl: 'Stacyjo Głymbinowo', csb: 'Głãbinowô Stacjô' },
    description: { en: 'Autonomous oceanic & Europa science dome (+20 PLN/mo)', pl: 'Podmorska baza badawcza i Europa (+20 PLN/mies.)', szl: '+20 PLN/mies.', csb: '+20 PLN/mies.' },
  },
  {
    id: 'titan_methane_base',
    stage: 'titan',
    costPln: 175,
    requiredTech: 'log_dyson_900099',
    incomePerMonth: 38,
    researchPerMonth: 18,
    attackBonusPct: 12,
    name: { en: 'Titan Methane Colony (Saturn)', pl: 'Kolonia Metanowa Tytan (Saturn)', szl: 'Kolōnijo na Tytanie', csb: 'Kòlonijô na Titanie' },
    description: { en: 'Cryogenic hydrocarbon refineries & deep-space shipyard (+38 PLN/mo)', pl: 'Kriogeniczne rafinerie i stocznia Saturn (+38 PLN/mies.)', szl: '+38 PLN/mies.', csb: '+38 PLN/mies.' },
  },
];

export interface StrategicStraitDef {
  id: StraitBlockadeId;
  lon: number;
  lat: number;
  name: LocalizedText;
}

export const STRATEGIC_STRAITS: StrategicStraitDef[] = [
  { id: 'baltic', lon: 11.2, lat: 55.6, name: { en: 'Danish / Baltic Straits', pl: 'Cieśniny Duńskie (Bałtyk)', szl: 'Ciyśniny Bałtycke', csb: 'Bôłtëcczé Cësëně' } },
  { id: 'gibraltar', lon: -5.5, lat: 36.0, name: { en: 'Strait of Gibraltar', pl: 'Cieśnina Gibraltarska', szl: 'Gibraltar', csb: 'Gibraltar' } },
  { id: 'suez', lon: 32.55, lat: 30.2, name: { en: 'Suez Canal', pl: 'Kanał Sueski', szl: 'Kanał Sueski', csb: 'Suesczi Kanał' } },
  { id: 'bosporus', lon: 29.05, lat: 41.15, name: { en: 'Bosporus Strait (Black Sea)', pl: 'Cieśnina Bosfor (Morze Czarne)', szl: 'Ciyśnina Bosfor', csb: 'Cësëna Bòsfòr' } },
  { id: 'malacca', lon: 101.8, lat: 2.2, name: { en: 'Strait of Malacca', pl: 'Cieśnina Malakka', szl: 'Malakka', csb: 'Malakka' } },
  { id: 'panama', lon: -79.9, lat: 9.1, name: { en: 'Panama Canal', pl: 'Kanał Panamski', szl: 'Kanał Panamski', csb: 'Panamsczi Kanał' } },
  { id: 'bering', lon: -169.0, lat: 65.7, name: { en: 'Bering Strait (AK ↔ RU)', pl: 'Cieśnina Beringa (Alaska ↔ Rosja)', szl: 'Ciyśnina Beringa', csb: 'Cësëna Beringa' } },
];

export interface WorldCouncilResolutionDef {
  id: string;
  effectKey: string;
  title: LocalizedText;
  description: LocalizedText;
}

export const WORLD_COUNCIL_RESOLUTIONS: WorldCouncilResolutionDef[] = [
  {
    id: 'res_green_maritime',
    effectKey: 'res_green_maritime',
    title: { en: 'Global Green Climate Accord', pl: 'Globalny Pakt Klimatyczny', szl: 'Pakt Klimatyczny', csb: 'Klimatëczny Pakt' },
    description: { en: 'Reduces Global Warming rise & promotes clean fusion grids.', pl: 'Hamuje wzrost ocieplenia i wspiera czystą energię.', szl: 'Chłodzi klimat.', csb: 'Chłodzy klimat.' },
  },
  {
    id: 'res_free_trade',
    effectKey: 'res_free_trade',
    title: { en: 'Open Oceans Maritime Charter', pl: 'Karta Wolnego Handlu Morskiego', szl: 'Karta Handlu', csb: 'Kôrta Handlu' },
    description: { en: '+12% Maritime Trade revenue for all member states.', pl: '+12% Dochodów z handlu morskiego dla sygnatariuszy.', szl: '+12% Handlu', csb: '+12% Handlu' },
  },
  {
    id: 'res_non_proliferation',
    effectKey: 'res_non_proliferation',
    title: { en: 'Orbital & Nuclear Restraint Treaty', pl: 'Traktat o Ograniczeniu Zbrojeń', szl: 'Traktat Pokojowy', csb: 'Pòkòjowi Traktat' },
    description: { en: '+4 Stability for nations at peace; condemns warmongers.', pl: '+4 Stabilności dla państw żyjących w pokoju.', szl: '+4 Stabilności', csb: '+4 Stabilnoscë' },
  },
];
