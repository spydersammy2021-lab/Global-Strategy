import type { LocalizedText, TechBranch, TechNodeId } from '../game/types';

export interface TechNodeDef {
  id: TechNodeId;
  branch: TechBranch;
  tier: number; // 1..6 (6 = Anno 900099 Hyper-Tech)
  costRp: number;
  prereq: TechNodeId | null;
  militaryLevelGain?: number;
  economyLevelGain?: number;
  logisticsLevelGain?: number;
  title: LocalizedText;
  summary: LocalizedText;
}

export const TECH_TREE_NODES: TechNodeDef[] = [
  // MILITARY BRANCH
  {
    id: 'mil_doctrine',
    branch: 'military',
    tier: 1,
    costRp: 20,
    prereq: null,
    title: { en: 'Combined Arms Doctrine', pl: 'Doktryna Połączonych Sił', szl: 'Doktryna Wojsko', csb: 'Dòktrina Wòjskô' },
    summary: { en: '+10% Attack & +1 Military Tech', pl: '+10% Ataku i +1 Tech Militarny', szl: '+10% Ataku', csb: '+10% Ataku' },
  },
  {
    id: 'mil_armor',
    branch: 'military',
    tier: 2,
    costRp: 35,
    prereq: 'mil_doctrine',
    title: { en: 'Composite Heavy Armor', pl: 'Pancerz Kompozytowy', szl: 'Ciynżki Pancerz', csb: 'Cãżczi Pancerz' },
    summary: { en: '+12% Armored & Frontline Defense', pl: '+12% Siły Pancernej i Obrony', szl: '+12% Pancerza', csb: '+12% Pancerza' },
  },
  {
    id: 'mil_aerospace',
    branch: 'military',
    tier: 3,
    costRp: 50,
    prereq: 'mil_armor',
    title: { en: 'Supersonic Aerospace Wing', pl: 'Lotnictwo Naddźwiękowe', szl: 'Lotnictwo', csb: 'Lotnictwò' },
    summary: { en: '+15% Aviation & Airlift Capacity', pl: '+15% Lotnictwa i Desantu', szl: '+15% Lotnictwa', csb: '+15% Lotnictwa' },
  },
  {
    id: 'mil_missiles',
    branch: 'military',
    tier: 4,
    costRp: 70,
    prereq: 'mil_aerospace',
    title: { en: 'Precision Ballistic Missiles', pl: 'Rakiety Balistyczne', szl: 'Rakiety', csb: 'Raketë' },
    summary: { en: 'Unlocks Missile Silos & Precision Strikes', pl: 'Odblokowuje Silosy Rakietowe', szl: 'Silosy Rakietowe', csb: 'Silosë Raketowé' },
  },
  {
    id: 'mil_thermonuclear',
    branch: 'military',
    tier: 5,
    costRp: 100,
    prereq: 'mil_missiles',
    title: { en: 'Thermonuclear Deterrence', pl: 'Broń Termojądrowa', szl: 'Bronia Jōndrowo', csb: 'Jądrzënowô Broń' },
    summary: { en: 'Unlocks Strategic Warhead Assembly', pl: 'Odblokowuje Głowice Termojądrowe', szl: 'Głowice Jōndrowe', csb: 'Jądrzënowé Głowicë' },
  },
  {
    id: 'mil_mechs_900099',
    branch: 'military',
    tier: 6,
    costRp: 140,
    prereq: 'mil_thermonuclear',
    title: { en: '900099: Orbital War Mechs', pl: '900099: Orbitalne Mechy Bojowe', szl: '900099: Mechy Bojowe', csb: '900099: Òrbitalné Mechë' },
    summary: { en: '+35% All Unit Attack & Antimatter Lances', pl: '+35% Ataku Armii i Lance Antymaterii', szl: '+35% Ataku Mechōw', csb: '+35% Ataku Mechów' },
  },

  // ECONOMY BRANCH
  {
    id: 'eco_guilds',
    branch: 'economy',
    tier: 1,
    costRp: 20,
    prereq: null,
    title: { en: 'Industrial Guilds & Tax Reform', pl: 'Gildie Przemysłowe', szl: 'Gildije Przymysłowe', csb: 'Przemësłowé Gildie' },
    summary: { en: '+10% Economy Output & +1 Eco Tech', pl: '+10% Produkcji i +1 Tech Gospodarki', szl: '+10% Gospodarki', csb: '+10% Gòspòdarkczi' },
  },
  {
    id: 'eco_banking',
    branch: 'economy',
    tier: 2,
    costRp: 32,
    prereq: 'eco_guilds',
    title: { en: 'Central Reserve Banking', pl: 'Bankowość Centralna', szl: 'Bankowość', csb: 'Bankòwòsc' },
    summary: { en: 'Lower loan interest & +12% Trade', pl: 'Tańsze pożyczki i +12% Handlu', szl: '+12% Handlu', csb: '+12% Handlu' },
  },
  {
    id: 'eco_automation',
    branch: 'economy',
    tier: 3,
    costRp: 48,
    prereq: 'eco_banking',
    title: { en: 'Automated Giga-Factories', pl: 'Automatyzacja Fabryk', szl: 'Automatyzacyjo', csb: 'Aùtomatizacjô' },
    summary: { en: '+18% Factory Yield & -15% Warming', pl: '+18% Wydajności Fabryk', szl: '+18% Fabryk', csb: '+18% Fabrików' },
  },
  {
    id: 'eco_fusion',
    branch: 'economy',
    tier: 4,
    costRp: 72,
    prereq: 'eco_automation',
    title: { en: 'Clean Tokamak Fusion', pl: 'Czysta Fuzja Jądrowa', szl: 'Fuzyjo Jōndrowo', csb: 'Czystô Fùzjô' },
    summary: { en: 'Unlocks Fusion Core & Clean Energy', pl: 'Odblokowuje Reaktor Fuzyjny', szl: 'Reaktor Fuzyjny', csb: 'Fùzjowi Reaktór' },
  },
  {
    id: 'eco_offworld_mining',
    branch: 'economy',
    tier: 5,
    costRp: 95,
    prereq: 'eco_fusion',
    title: { en: 'Asteroid Rare-Earth Mining', pl: 'Górnictwo Asteroidowe', szl: 'Gōrnictwo Kosmiczne', csb: 'Kòsmiczné Górnictwò' },
    summary: { en: 'Unlocks Asteroid Mining & +25% Space Yield', pl: 'Odblokowuje Kopalnie Asteroid', szl: 'Kopalnie Asteroid', csb: 'Kòpalnie Asteroidów' },
  },
  {
    id: 'eco_antimatter_900099',
    branch: 'economy',
    tier: 6,
    costRp: 135,
    prereq: 'eco_offworld_mining',
    title: { en: '900099: Antimatter Reactors', pl: '900099: Reaktory Antymaterii', szl: '900099: Reaktory Antymateryje', csb: '900099: Reaktórë Antëmaterëji' },
    summary: { en: '+40% Treasury & Zero Climate Penalty', pl: '+40% Skarbca i Zero Emisji Klimatycznej', szl: '+40% Skarbca', csb: '+40% Skarbca' },
  },

  // LOGISTICS & SPACE BRANCH
  {
    id: 'log_supply',
    branch: 'logistics',
    tier: 1,
    costRp: 20,
    prereq: null,
    title: { en: 'Modern Field Logistics', pl: 'Logistyka Polowa', szl: 'Logistyka', csb: 'Logistika' },
    summary: { en: 'Arctic/Desert Attrition Immunity & +1 MP', pl: 'Odporność na Mróz/Upał i +1 Ruch', szl: 'Ôdporność na Klimat', csb: 'Òdpornosc na Klimat' },
  },
  {
    id: 'log_naval_corridors',
    branch: 'logistics',
    tier: 2,
    costRp: 34,
    prereq: 'log_supply',
    title: { en: 'Global Naval Corridors', pl: 'Korytarze Morskie', szl: 'Korytarze Morske', csb: 'Mòrsczé Kòrëtarze' },
    summary: { en: 'Faster Sea Landings & Strait Mastery', pl: 'Szybsze Desanty Morskie i Cieśniny', szl: 'Szybsze Desanty', csb: 'Chùtszé Desantë' },
  },
  {
    id: 'log_orbital_shields',
    branch: 'logistics',
    tier: 3,
    costRp: 52,
    prereq: 'log_naval_corridors',
    title: { en: 'Orbital Laser Defense Grid', pl: 'Orbitalna Tarcza Laserowa', szl: 'Orbitalno Tarcza', csb: 'Òrbitalnô Tarcza' },
    summary: { en: 'Intercepts Enemy Nuclear Missiles', pl: 'Przechwytuje Rakiety Jądrowe', szl: 'Przechwytuje Rakiety', csb: 'Przechwëcô Raketë' },
  },
  {
    id: 'log_lunar_mars',
    branch: 'logistics',
    tier: 4,
    costRp: 76,
    prereq: 'log_orbital_shields',
    title: { en: 'Lunar & Martian Colonization', pl: 'Kolonizacja Księżyca i Marsa', szl: 'Kolōnijo Marsa', csb: 'Kòlonizacjô Marsa' },
    summary: { en: 'Unlocks Moon Base & Mars Colony', pl: 'Odblokowuje Bazy na Księżycu i Marsie', szl: 'Baza na Marsie', csb: 'Baza na Marse' },
  },
  {
    id: 'log_europa_ocean',
    branch: 'logistics',
    tier: 5,
    costRp: 105,
    prereq: 'log_lunar_mars',
    title: { en: 'Deep Ocean & Europa Habitats', pl: 'Bazy Głębinowe i Europa', szl: 'Bazy Głymbinowe', csb: 'Głãbinowé Bazë' },
    summary: { en: 'Unlocks Deep Ocean & Europa Ice Stations', pl: 'Odblokowuje Stacje Głębinowe i Europę', szl: 'Stacyje Głymbinowe', csb: 'Głãbinowé Stacje' },
  },
  {
    id: 'log_dyson_900099',
    branch: 'logistics',
    tier: 6,
    costRp: 150,
    prereq: 'log_europa_ocean',
    title: { en: '900099: Dyson Grid Energy', pl: '900099: Sieć Sfery Dysona', szl: '900099: Sfera Dysōna', csb: '900099: Sfera Dysóna' },
    summary: { en: '+4 Movement Pts & Galactic Sovereignty', pl: '+4 Pkt Ruchu i Energia Dysona', szl: '+4 Pkt Ruchu', csb: '+4 Pkt Rëchù' },
  },
];

export const TECH_NODE_MAP: Record<TechNodeId, TechNodeDef> = TECH_TREE_NODES.reduce(
  (acc, node) => {
    acc[node.id] = {
      ...node,
      militaryLevelGain: node.militaryLevelGain ?? (node.branch === 'military' ? 1 : 0),
      economyLevelGain: node.economyLevelGain ?? (node.branch === 'economy' ? 1 : 0),
      logisticsLevelGain: node.logisticsLevelGain ?? (node.branch === 'logistics' ? 1 : 0),
    };
    return acc;
  },
  {} as Record<TechNodeId, TechNodeDef>,
);

export function canUnlockTechNode(unlocked: TechNodeId[], targetId: TechNodeId): boolean {
  if (unlocked.includes(targetId)) return false;
  const node = TECH_NODE_MAP[targetId];
  if (!node) return false;
  return node.prereq === null || unlocked.includes(node.prereq);
}

export function planTechResearchPath(unlocked: TechNodeId[], targetId: TechNodeId): TechNodeId[] {
  const path: TechNodeId[] = [];
  let cursor: TechNodeId | null = targetId;
  const seen = new Set<TechNodeId>();
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    if (!unlocked.includes(cursor)) {
      path.unshift(cursor);
    }
    cursor = TECH_NODE_MAP[cursor]?.prereq ?? null;
  }
  return path;
}
