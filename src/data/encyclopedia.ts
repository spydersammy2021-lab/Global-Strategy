import type { Language } from '../game/types';

export interface CountryEncyclopediaEntry {
  capital: string;
  regionLabel: string;
  facts: string[];
}

const CAPITALS: Record<string, string> = {
  '616': 'Warszawa',
  '276': 'Berlin',
  '250': 'Paris',
  '826': 'London',
  '840': 'Washington, D.C.',
  '804': 'Kyiv',
  '156': 'Beijing',
  '356': 'New Delhi',
  '392': 'Tokyo',
  '643': 'Moscow',
  '380': 'Rome',
  '724': 'Madrid',
  '076': 'Brasília',
  '124': 'Ottawa',
  '036': 'Canberra',
  '304': 'Nuuk',
  '499': 'Podgorica',
  '196': 'Nicosia',
  '702': 'Singapore',
  '492': 'Monaco',
  '020': 'Andorra la Vella',
  '336': 'Vatican City',
  '674': 'San Marino',
  '438': 'Vaduz',
  '470': 'Valletta',
  '048': 'Manama',
  '462': 'Malé',
  '690': 'Victoria',
  '744': 'Longyearbyen',
  '234': 'Tórshavn',
  '010_arctowski': 'Arctowski Research Station',
};

export function getCountryEncyclopedia(
  countryId: string,
  name: string,
  areaKm2: number,
  population: number,
  lang: Language,
): CountryEncyclopediaEntry {
  const isPl = lang === 'pl' || lang === 'szl' || lang === 'csb';
  const capital = CAPITALS[countryId] ?? name;
  const regionLabel =
    countryId === '643'
      ? 'Europe / Asia (Eurasia)'
      : countryId.startsWith('010')
      ? 'Antarctica'
      : 'Sovereign Nation';
  const popM = (population / 1_000_000).toFixed(2);
  const areaStr = Math.round(areaKm2).toLocaleString(isPl ? 'pl-PL' : 'en-US');
  return {
    capital,
    regionLabel,
    facts: isPl
      ? [
          `Stolica / Ośrodek Naczelny: ${capital} · Region: ${regionLabel}`,
          `Powierzchnia kontrolowana: ${areaStr} km² · Ludność: ${popM} mln`,
          `Strategia: Rozbuduj infrastrukturę kolejową, przemysł i sojusze kontynentalne.`,
        ]
      : [
          `Capital / Sovereign HQ: ${capital} · Region: ${regionLabel}`,
          `Controlled Territory: ${areaStr} km² · Population: ${popM}M`,
          `Doctrine: Expand railways, industry, and diplomatic coalitions to dominate the era.`,
        ],
  };
}

export interface WorldNewsHeadline {
  id: string;
  continent: 'Europe' | 'Asia' | 'Americas' | 'Africa' | 'Oceania & Polar';
  headline: string;
  memeCaption: string;
}

export function getContinentWorldNewsAndMemes(
  turn: number,
  year: number,
  warmingIndex: number,
  lang: Language,
): WorldNewsHeadline[] {
  const isPl = lang === 'pl' || lang === 'szl' || lang === 'csb';
  const news: WorldNewsHeadline[] = isPl
    ? [
        {
          id: 'eu',
          continent: 'Europe',
          headline: `[${year}] Kolej CPK i korytarz bałtycki przyspieszają mobilizację w Europie Środkowej (Tura ${turn}).`,
          memeCaption: '😂 Mem Sztabu: Gdy AI wypowiada Ci wojnę w 1939, ale masz włączony Spokojny Start: "Nie dziś, kolego!"',
        },
        {
          id: 'as',
          continent: 'Asia',
          headline: `[${year}] Cieśnina Malakka i szlaki Pacyfiku notują rekordowy ruch flot handlowych.`,
          memeCaption: '😂 Mem Sztabu: Budujesz 12 fabryk w jednej prowincji -> Licznik Ocieplenia: "Piec włączony na 100%!"',
        },
        {
          id: 'am',
          continent: 'Americas',
          headline: `[${year}] Przesmyk Panamski i baza kosmiczna zwiększają globalną projekcję sił na Atlantyku i Pacyfiku.`,
          memeCaption: '😂 Mem Sztabu: Dowódca kliknął "Zjedz Marchewkę (+25% Wzroku)" — teraz widzi każdy atol na Pacyfiku!',
        },
        {
          id: 'af',
          continent: 'Africa',
          headline: `[${year}] Sojusze energetyczne i wydobycie metali rzadkich napędzają wzrost gospodarczy kontynentu.`,
          memeCaption: '😂 Mem Sztabu: 100k armii AI utknęło na pustyni bez Logistyki Lv.1: "Gdzie moja woda?!"',
        },
        {
          id: 'oc',
          continent: 'Oceania & Polar',
          headline: `[${year}] Cieśnina Beringa (Alaska ↔ Czukotka) otwarta dla operacji morsko-powietrznych · Klimat: ${Math.round(warmingIndex)}/100.`,
          memeCaption: '😂 Mem Sztabu: Pingwiny w Sektorze Arctowskiego podpisują pakt z Grenlandią — Nowy Biegunowy Porządek Świata!',
        },
      ]
    : [
        {
          id: 'eu',
          continent: 'Europe',
          headline: `[${year}] Central European high-speed rail & Baltic corridors accelerate regional mobilization (Turn ${turn}).`,
          memeCaption: '😂 Strategy Meme: When AI declares war in 1939, but Peaceful Start + Veto is ON: "Not today, pal!"',
        },
        {
          id: 'as',
          continent: 'Asia',
          headline: `[${year}] Strait of Malacca & Pacific archipelago lanes report surge in maritime commerce.`,
          memeCaption: '😂 Strategy Meme: Spamming 12 factories in one province -> Global Warming Meter: "Overdrive!"',
        },
        {
          id: 'am',
          continent: 'Americas',
          headline: `[${year}] Panama Canal & orbital launch telemetry reshape Atlantic-Pacific naval doctrine.`,
          memeCaption: '😂 Strategy Meme: Commander clicked "Eat a Carrot (+25% Vision)" — spots every Pacific atoll at 4K zoom!',
        },
        {
          id: 'af',
          continent: 'Africa',
          headline: `[${year}] Rare-earth corridors & solar megagrids boost continental industrial capacity.`,
          memeCaption: '😂 Strategy Meme: 100k army marches into Sahara without Logistics Lv.1: "Wait, where is the AC?"',
        },
        {
          id: 'oc',
          continent: 'Oceania & Polar',
          headline: `[${year}] Bering Strait (Alaska ↔ Chukotka) bridge active · Warming Index: ${Math.round(warmingIndex)}/100.`,
          memeCaption: '😂 Strategy Meme: Penguins at Arctowski Station sign a trade pact with Greenland — Polar Hegemony!',
        },
      ];
  return news;
}
