export interface CityReconSpot {
  id: string;
  provinceId: string;
  provinceIdMatch?: string;
  countryCode: string;
  countryIso: string;
  city: string;
  countryName: string;
  lat: number;
  lon: number;
  lng: number;
  populationLabel: string;
  landmarks: string[];
  trivia: string;
  tier: 'major' | 'capital' | 'tactical';
}

function spot(
  id: string,
  provinceId: string,
  countryIso: string,
  city: string,
  countryName: string,
  lat: number,
  lon: number,
  populationLabel: string,
  landmarks: string[],
  tier: 'major' | 'capital' | 'tactical',
  trivia: string,
): CityReconSpot {
  return {
    id,
    provinceId,
    provinceIdMatch: provinceId,
    countryCode: countryIso,
    countryIso,
    city,
    countryName,
    lat,
    lon,
    lng: lon,
    populationLabel,
    landmarks,
    trivia,
    tier,
  };
}

export const CITY_RECON_SPOTS: CityReconSpot[] = [
  spot('warsaw', '616_p0', '616', 'Warsaw', 'Poland', 52.2297, 21.0122, '1.86M (Metro 3.1M)', ['Royal Castle', 'Palace of Culture & Science', 'Vistula Boulevards'], 'capital', 'Rebuilt stone-by-stone after 1945; today one of Europe\'s fastest-growing skyline & tech hubs.'),
  spot('jastrzebie_zdroj', '616_p1', '616', 'Jastrzębie-Zdrój', 'Poland', 49.9489, 18.5997, '84,000', ['Spa Park (Park Zdrojowy)', 'Silesian Coal & Steel Hub', 'Southern Rail Gate'], 'tactical', 'Historic Silesian spa town that transformed into an industrial powerhouse and birthplace of the 1980 Jastrzębie Agreements.'),
  spot('gdansk', '616_p5', '616', 'Gdańsk', 'Poland', 54.352, 18.6466, '486,000', ['Baltic Deepwater Terminal', 'Long Market', 'Westerplatte'], 'major', 'Millennium-old Baltic maritime port and cradle of the Solidarity freedom movement.'),
  spot('krakow', '616_p2', '616', 'Kraków', 'Poland', 50.0647, 19.945, '804,000', ['Wawel Royal Castle', 'Main Market Square', 'Vistula Bend'], 'major', 'Former royal capital of Poland housing one of the oldest universities in Europe (1364).'),
  spot('wroclaw', '616_p4', '616', 'Wrocław', 'Poland', 51.1079, 17.0385, '674,000', ['Centennial Hall', 'Ostrów Tumski', 'Odra Bridges'], 'major', 'City of 100+ bridges across the Odra river and famous bronze dwarf statues.'),
  spot('poznan', '616_p3', '616', 'Poznań', 'Poland', 52.4064, 16.9252, '541,000', ['Imperial Castle', 'Old Market', 'Warta Crossing'], 'major', 'Heartland of Greater Poland where the Polish state was founded in 966.'),
  spot('nuuk', '304_p0', '304', 'Nuuk', 'Greenland', 64.1814, -51.6941, '19,800', ['Nuuk Deep Fjord Port', 'Arctic Air Strip', 'Rare-Earth Terminal'], 'capital', 'Northernmost capital in the world guarded by dramatic sub-arctic fjords.'),
  spot('berlin', '276_p0', '276', 'Berlin', 'Germany', 52.52, 13.405, '3.75M', ['Brandenburg Gate', 'Reichstag', 'Spree Rail Axis'], 'capital', 'Has more bridges than Venice and stands as a major European science & rail nexus.'),
  spot('kyiv', '804_p0', '804', 'Kyiv', 'Ukraine', 50.4501, 30.5234, '2.95M', ['Dnieper Crossing', 'Independence Square', 'Kyiv Pechersk'], 'capital', 'Founded over 1,500 years ago on the Dnieper heights; capital of historic Kyivan Rus.'),
  spot('minsk', '112_p0', '112', 'Minsk', 'Belarus', 53.9006, 27.559, '2.0M', ['Independence Avenue', 'Svislach Junction'], 'capital', 'Major Eastern European rail & heavy machinery corridor crossroads.'),
  spot('paris', '250_p0', '250', 'Paris', 'France', 48.8566, 2.3522, '2.1M (Metro 11M)', ['Eiffel Tower', 'Seine Bridges', 'Île de la Cité'], 'capital', 'Global diplomacy and aerospace center connected by radial high-speed TGV corridors.'),
  spot('london', '826_p0', '826', 'London', 'United Kingdom', 51.5072, -0.1276, '8.9M', ['Thames Estuary', 'Westminster', 'Tower Bridge'], 'capital', 'Prime Meridian (0° longitude) home and historic maritime trade capital.'),
  spot('washington', '840_p0', '840', 'Washington, D.C.', 'United States', 38.9072, -77.0369, '678,000 (Metro 6.3M)', ['National Mall', 'Potomac Command', 'Arlington'], 'capital', 'Planned federal capital designed by Pierre Charles L\'Enfant along the Potomac River.'),
  spot('new_york', '840_p0', '840', 'New York', 'United States', 40.7128, -74.006, '8.3M', ['Manhattan Harbor', 'Atlantic Sea Hub'], 'major', 'World financial hub anchored by one of the deepest natural harbors on the Atlantic.'),
  spot('tokyo', '392_p0', '392', 'Tokyo', 'Japan', 35.6762, 139.6503, '14.0M', ['Tokyo Bay', 'Imperial Palace', 'Shinkansen Hub'], 'capital', 'World\'s largest metropolitan economy powered by high-speed Shinkansen rail.'),
  spot('beijing', '156_p0', '156', 'Beijing', 'China', 39.9042, 116.4074, '21.8M', ['Forbidden City', 'North China Rail Corridor'], 'capital', 'Ancient imperial capital spanning three millennia of Grand Strategy history.'),
  spot('new_delhi', '356_p0', '356', 'New Delhi', 'India', 28.6139, 77.209, '32.9M Metro', ['India Gate', 'Yamuna Corridor'], 'capital', 'Command center of South Asia linking Himalayan frontiers to Indian Ocean ports.'),
  spot('cairo', '818_p0', '818', 'Cairo', 'Egypt', 30.0444, 31.2357, '22.1M Metro', ['Giza Plateau', 'Nile Delta', 'Suez Gateway'], 'capital', 'Controls access between the Mediterranean and Red Sea via the Suez Corridor.'),
  spot('rio', '076_p0', '076', 'Brasília / Rio', 'Brazil', -22.9068, -43.1729, '6.7M', ['Guanabara Bay', 'South Atlantic Port'], 'major', 'Primary South Atlantic naval gateway and aerospace hub.'),
  spot('sydney', '036_p0', '036', 'Sydney', 'Australia', -33.8688, 151.2093, '5.3M', ['Sydney Harbour', 'Pacific Port'], 'major', 'Anchor port of the South Pacific linking Oceania island chains.'),
  spot('monaco', '492_p0', '492', 'Monaco', 'Monaco', 43.7384, 7.4246, '39,000', ['Port Hercule', 'Monte Carlo'], 'capital', 'Second-smallest sovereign state on Earth with the highest GDP per capita density.'),
  spot('valletta', '470_p0', '470', 'Valletta', 'Malta', 35.8989, 14.5146, '530,000 (Nation)', ['Grand Harbour', 'St. John\'s Fortifications'], 'capital', 'Fortress crossroads of the Central Mediterranean since the Knights of St. John.'),
  spot('singapore', '702_p0', '702', 'Singapore', 'Singapore', 1.3521, 103.8198, '5.9M', ['Strait of Malacca Port', 'Marina Bay'], 'capital', 'World\'s busiest transshipment chokepoint guarding the Strait of Malacca.'),
  spot('honolulu', '840_p4', '840', 'Honolulu', 'United States (Hawaii)', 21.3069, -157.8583, '350,000', ['Pearl Harbor', 'Waikiki Pacific Hub'], 'tactical', 'Central Pacific strategic naval & air logistics stepping stone.'),
  spot('auckland', '554_p0', '554', 'Wellington / Auckland', 'New Zealand', -41.2865, 174.7762, '1.7M', ['Cook Strait', 'Tasman Port'], 'capital', 'Southernmost sovereign national capital on Earth.'),
];

export const MAJOR_CITIES = CITY_RECON_SPOTS;

export function getCityById(cityId: string): CityReconSpot | null {
  return CITY_RECON_SPOTS.find((c) => c.id === cityId) ?? null;
}

export function getCitiesForProvince(provinceId: string, ownerId?: string): CityReconSpot[] {
  const direct = CITY_RECON_SPOTS.filter((c) => c.provinceId === provinceId || c.provinceIdMatch === provinceId);
  if (direct.length > 0) return direct;
  if (ownerId) {
    return CITY_RECON_SPOTS.filter((c) => c.countryIso === ownerId).slice(0, 2);
  }
  return [];
}

export function latLngToEsriTile(lat: number, lng: number, zoom = 14): { z: number; x: number; y: number } {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { z: zoom, x: Math.max(0, Math.min(n - 1, x)), y: Math.max(0, Math.min(n - 1, y)) };
}

export function getEsriTileUrl(z: number, x: number, y: number): string {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
}

export function getGoogleMapsStreetViewUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(4)},${lng.toFixed(4)}`;
}

export function buildZeroKeyCityUrls(lat: number, lon: number): {
  esriSatelliteUrl: string;
  streetViewUrl: string;
  osmUrl: string;
} {
  const esriSatelliteUrl = `https://www.arcgis.com/apps/mapviewer/index.html?center=${lon.toFixed(4)},${lat.toFixed(4)}&level=14&basemapUrl=https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer`;
  const streetViewUrl = getGoogleMapsStreetViewUrl(lat, lon);
  const osmUrl = `https://www.openstreetmap.org/#map=14/${lat.toFixed(4)}/${lon.toFixed(4)}`;
  return { esriSatelliteUrl, streetViewUrl, osmUrl };
}

export function getCityReconForProvince(
  provinceId: string,
  countryIso: string,
  fallbackName: string,
  lon: number,
  lat: number,
): CityReconSpot {
  const exact = CITY_RECON_SPOTS.find(
    (c) => c.provinceId === provinceId || c.provinceIdMatch === provinceId || (c.countryIso === countryIso && c.tier === 'capital'),
  );
  if (exact) return exact;
  return spot(
    `spot_${provinceId}`,
    provinceId,
    countryIso,
    fallbackName,
    fallbackName,
    lat,
    lon,
    'Regional Center',
    ['Civic Citadel', 'Strategic Rail & Air Hub'],
    'tactical',
    `${fallbackName} serves as a key regional logistics and defense command node.`,
  );
}
