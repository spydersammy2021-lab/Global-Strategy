import React, { useEffect, useMemo, useRef } from 'react';
import { Brush, Crosshair, Maximize2, Minus, Plus } from 'lucide-react';
import { MAJOR_CITIES } from '../data/cities';
import {
  CULTURE_LABELS,
  RELIGION_LABELS,
  RESOURCE_LABELS,
} from '../data/leadersAndDemographics';
import { STRATEGIC_STRAITS } from '../data/spaceSectors';
import { getExactCountryArmy, getTotalUnits } from '../game/combat';
import { WORLD_HEIGHT, WORLD_WIDTH, buildWorldMapData, projectLonLat } from '../game/mapGen';
import { type FpsCap, getFpsCapIntervalMs } from '../game/performance';
import type {
  BattleEvent,
  EffectiveTier,
  FlagPattern,
  GameState,
  Language,
  LocalizedText,
  MapOverlayMode,
  PerformanceMode,
  StraitBlockadeId,
} from '../game/types';
import { temperatureToHex } from '../game/weather';
import { loc } from '../i18n/translations';
import { drawCanvasFlag } from './FlagBadge';

interface Camera {
  x: number;
  y: number;
  zoom: number;
}

const PARTICLE_COUNT = 44;
const PARTICLE_SEED = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  xFrac: ((i * 73 + 17) % 100) / 100,
  yFrac: ((i * 41 + 29) % 100) / 100,
  speed: 0.7 + ((i * 19) % 10) * 0.08,
  size: 1.5 + (i % 3) * 0.65,
}));

const OCEAN_AND_SEA_LABELS: Array<{
  id: string;
  kind: 'ocean' | 'sea';
  lon: number;
  lat: number;
  label: LocalizedText;
}> = [
  { id: 'pacific_w', kind: 'ocean', lon: -148, lat: 4, label: { en: 'PACIFIC OCEAN', pl: 'OCEAN SPOKOJNY', szl: 'SPOKOJNY ÔCEAN', csb: 'SPÒKÓJNY ÒCEAN', de: 'PAZIFISCHER OZEAN', uk: 'ТИХИЙ ОКЕАН', fr: 'OCÉAN PACIFIQUE', es: 'OCÉANO PACÍFICO' } },
  { id: 'atlantic', kind: 'ocean', lon: -36, lat: 18, label: { en: 'ATLANTIC OCEAN', pl: 'OCEAN ATLANTYCKI', szl: 'ATLANTYCKI ÔCEAN', csb: 'ATLANTICZNY ÒCEAN', de: 'ATLANTISCHER OZEAN', uk: 'АТЛАНТИЧНИЙ ОКЕАН', fr: 'OCÉAN ATLANTIQUE', es: 'OCÉANO ATLÁNTICO' } },
  { id: 'indian', kind: 'ocean', lon: 78, lat: -18, label: { en: 'INDIAN OCEAN', pl: 'OCEAN INDYJSKI', szl: 'INDYJSKI ÔCEAN', csb: 'INDYJSCZI ÒCEAN', de: 'INDISCHER OZEAN', uk: 'ІНДІЙСЬКИЙ ОКЕАН', fr: 'OCÉAN INDIEN', es: 'OCÉANO ÍNDICO' } },
  { id: 'arctic', kind: 'ocean', lon: 15, lat: 79, label: { en: 'ARCTIC OCEAN', pl: 'OCEAN ARKTYCZNY', szl: 'ARKTYCZNY ÔCEAN', csb: 'ARKTICZNY ÒCEAN', de: 'ARKTISCHER OZEAN', uk: 'ПІВНІЧНИЙ ЛЬОДОВИТИЙ ОКЕАН', fr: 'OCÉAN ARCTIQUE', es: 'OCÉANO ÁRTICO' } },
  { id: 'southern', kind: 'ocean', lon: 20, lat: -62, label: { en: 'SOUTHERN OCEAN', pl: 'OCEAN POŁUDNIOWY', szl: 'POŁEDNIOWY ÔCEAN', csb: 'PÔŁNIOWI ÒCEAN', de: 'SÜDLICHER OZEAN', uk: 'ПІВДЕННИЙ ОКЕАН', fr: 'OCÉAN AUSTRAL', es: 'OCÉANO ANTÁRTICO' } },
  { id: 'baltic', kind: 'sea', lon: 19.2, lat: 57.6, label: { en: 'Baltic Sea', pl: 'Morze Bałtyckie', szl: 'Bałtycke Morze', csb: 'Bôłt', de: 'Ostsee', uk: 'Балтійське море', fr: 'Mer Baltique', es: 'Mar Báltico' } },
  { id: 'mediterranean', kind: 'sea', lon: 17.5, lat: 35.4, label: { en: 'Mediterranean Sea', pl: 'Morze Śródziemne', szl: 'Strzōdziymne Morze', csb: 'Strzódzemnô Mòrze', de: 'Mittelmeer', uk: 'Середземне море', fr: 'Mer Méditerranée', es: 'Mar Mediterráneo' } },
  { id: 'black_sea', kind: 'sea', lon: 34.2, lat: 43.3, label: { en: 'Black Sea', pl: 'Morze Czarne', szl: 'Czŏrne Morze', csb: 'Czôrné Mòrze', de: 'Schwarzes Meer', uk: 'Чорне море', fr: 'Mer Noire', es: 'Mar Negro' } },
  { id: 'north_sea', kind: 'sea', lon: 3.4, lat: 56.5, label: { en: 'North Sea', pl: 'Morze Północne', szl: 'Pōłnocne Morze', csb: 'Nordowé Mòrze', de: 'Nordsee', uk: 'Північне море', fr: 'Mer du Nord', es: 'Mar del Norte' } },
  { id: 'red_sea', kind: 'sea', lon: 38.4, lat: 20.5, label: { en: 'Red Sea', pl: 'Morze Czerwone', szl: 'Czyrwōne Morze', csb: 'Czerwioné Mòrze', de: 'Rotes Meer', uk: 'Червоне море', fr: 'Mer Rouge', es: 'Mar Rojo' } },
  { id: 'south_china', kind: 'sea', lon: 114.2, lat: 13.5, label: { en: 'South China Sea', pl: 'Morze Południowochińskie', szl: 'Połedniowochińske Morze', csb: 'Pôłniowòchińsczé Mòrze', de: 'Südchinesisches Meer', uk: 'Південнокитайське море', fr: 'Mer de Chine méridionale', es: 'Mar de la China Meridional' } },
  { id: 'caribbean', kind: 'sea', lon: -75.5, lat: 15.8, label: { en: 'Caribbean Sea', pl: 'Morze Karaibskie', szl: 'Karaibske Morze', csb: 'Karaibsczé Mòrze', de: 'Karibisches Meer', uk: 'Карибське море', fr: 'Mer des Caraïbes', es: 'Mar Caribe' } },
];

function getBiomeReliefFill(provId: string, centroidY: number, centroidX: number): { fill: string; isMountain: boolean } | null {
  const latApprox = 90 - (centroidY / WORLD_HEIGHT) * 180;
  const lonApprox = (centroidX / WORLD_WIDTH) * 360 - 180;
  // Polar ice & high Arctic/Antarctica
  if (provId.startsWith('010_') || Math.abs(latApprox) > 64) {
    return { fill: 'rgba(203, 213, 225, 0.22)', isMountain: false };
  }
  // Major mountain ranges: Himalayas/Tibet, Andes, Rockies, Alps/Carpathians, Caucasus/Urals
  const isHimalayas = latApprox > 25 && latApprox < 44 && lonApprox > 68 && lonApprox < 104;
  const isAndes = latApprox > -46 && latApprox < 11 && lonApprox > -79 && lonApprox < -63;
  const isRockies = latApprox > 31 && latApprox < 62 && lonApprox > -126 && lonApprox < -104;
  const isAlpsCarpathians = latApprox > 43 && latApprox < 50 && lonApprox > 5 && lonApprox < 27;
  const isUralsCaucasus = (latApprox > 40 && latApprox < 44 && lonApprox > 39 && lonApprox < 49) || (latApprox > 51 && latApprox < 68 && lonApprox > 56 && lonApprox < 63);
  if (isHimalayas || isAndes || isRockies || isAlpsCarpathians || isUralsCaucasus) {
    return { fill: 'rgba(15, 23, 42, 0.28)', isMountain: true };
  }
  // Great deserts: Sahara, Arabian, Mojave/Sonora, Outback, Gobi
  if (
    (Math.abs(latApprox) >= 16 && Math.abs(latApprox) <= 34 && ((lonApprox > -16 && lonApprox < 62) || (lonApprox > 114 && lonApprox < 148) || (lonApprox > -118 && lonApprox < -102))) ||
    (latApprox > 37 && latApprox < 46 && lonApprox > 86 && lonApprox < 112)
  ) {
    return { fill: 'rgba(217, 119, 6, 0.16)', isMountain: false };
  }
  // Tropical rainforests: Amazon, Congo, Maritime SE Asia
  if (Math.abs(latApprox) < 12) {
    return { fill: 'rgba(5, 150, 105, 0.14)', isMountain: false };
  }
  // Temperate plains/steppe slight depth
  return { fill: 'rgba(30, 41, 59, 0.08)', isMountain: false };
}

interface SolarPlanetNode {
  blocCountryId: string;
  orbitR: number;
  wx: number;
  wy: number;
  radius: number;
  planetColor: string;
  highlightColor: string;
  atmosphereColor: string;
  hasRings?: boolean;
  label: LocalizedText;
}

const SOLAR_SUN_POS: [number, number] = [210, 480];

const SOLAR_PLANET_NODES: SolarPlanetNode[] = [
  {
    blocCountryId: '616',
    orbitR: 410,
    wx: 615,
    wy: 455,
    radius: 56,
    planetColor: '#1d4ed8',
    highlightColor: '#22c55e',
    atmosphereColor: 'rgba(56, 189, 248, 0.55)',
    label: { en: 'TERRA PRIME (EARTH)', pl: 'ZIEMIA PRIME', szl: 'ZIYMIA PRIME', csb: 'ZEMIA PRIME', de: 'TERRA PRIME', uk: 'ЗЕМЛЯ PRIME', fr: 'TERRE PRIME', es: 'TIERRA PRIME' },
  },
  {
    blocCountryId: '840',
    orbitR: 530,
    wx: 735,
    wy: 305,
    radius: 28,
    planetColor: '#94a3b8',
    highlightColor: '#e2e8f0',
    atmosphereColor: 'rgba(226, 232, 240, 0.38)',
    label: { en: 'LUNA (ARTEMIS)', pl: 'KSIĘŻYC (ARTEMIS)', szl: 'MIESIŌNCZEK', csb: 'MIESĄDZ', de: 'MOND (ARTEMIS)', uk: 'МІСЯЦЬ', fr: 'LUNE (ARTÉMIS)', es: 'LUNA (ARTEMIS)' },
  },
  {
    blocCountryId: '643',
    orbitR: 775,
    wx: 975,
    wy: 535,
    radius: 47,
    planetColor: '#c2410c',
    highlightColor: '#fb923c',
    atmosphereColor: 'rgba(249, 115, 22, 0.48)',
    label: { en: 'MARS (OLYMPUS)', pl: 'MARS (OLYMPUS)', szl: 'MARS', csb: 'MARS', de: 'MARS', uk: 'МАРС', fr: 'MARS', es: 'MARTE' },
  },
  {
    blocCountryId: '156',
    orbitR: 1060,
    wx: 1265,
    wy: 395,
    radius: 36,
    planetColor: '#6d28d9',
    highlightColor: '#c084fc',
    atmosphereColor: 'rgba(168, 85, 247, 0.45)',
    label: { en: 'CERES & BELT', pl: 'CERES I PAS PLANETOID', szl: 'CERES', csb: 'CERES', de: 'CERES-GÜRTEL', uk: 'ЦЕРЕРА', fr: 'CÉRÈS', es: 'CERES' },
  },
  {
    blocCountryId: '036',
    orbitR: 1320,
    wx: 1525,
    wy: 575,
    radius: 45,
    planetColor: '#0284c7',
    highlightColor: '#67e8f9',
    atmosphereColor: 'rgba(34, 211, 238, 0.5)',
    label: { en: 'EUROPA (JOVIAN)', pl: 'EUROPA (JOWISZ)', szl: 'OJROPA', csb: 'EÙROPA', de: 'EUROPA', uk: 'ЄВРОПА', fr: 'EUROPE', es: 'EUROPA' },
  },
  {
    blocCountryId: '076',
    orbitR: 1580,
    wx: 1785,
    wy: 375,
    radius: 52,
    planetColor: '#b45309',
    highlightColor: '#fbbf24',
    atmosphereColor: 'rgba(245, 158, 11, 0.52)',
    hasRings: true,
    label: { en: 'TITAN (SATURN)', pl: 'TYTAN (SATURN)', szl: 'TYTAN', csb: 'TYTAN', de: 'TITAN', uk: 'ТИТАН', fr: 'TITAN', es: 'TITÁN' },
  },
];

const COSMIC_STARS = Array.from({ length: 160 }, (_, i) => ({
  x: ((i * 317 + 43) % WORLD_WIDTH),
  y: ((i * 193 + 71) % WORLD_HEIGHT),
  r: 0.65 + (i % 4) * 0.45,
  alpha: 0.25 + (i % 5) * 0.14,
}));

const BELT_ASTEROIDS = Array.from({ length: 78 }, (_, i) => {
  const ang = -0.34 + (i / 78) * 0.68;
  const dist = 1025 + ((i * 37) % 72);
  return {
    x: SOLAR_SUN_POS[0] + Math.cos(ang) * dist,
    y: SOLAR_SUN_POS[1] + Math.sin(ang) * dist * 0.85,
    r: 1.5 + (i % 3) * 1.1,
  };
});

function formatCounterTroops(troops: number): string {
  if (troops >= 1_000_000) return `${(troops / 1_000_000).toFixed(2)}M`;
  if (troops >= 1000) return `${(troops / 1000).toFixed(1)}k`;
  return `${Math.round(troops)}`;
}

// Draw authentic Age of History III rectangular [Flag | Troop Count] counter
function drawRectangularArmyCounter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  flag: FlagPattern,
  label: string,
  borderColor: string,
  textColor: string,
  fontSize: number,
  baseScale: number,
): { x1: number; y1: number; x2: number; y2: number } {
  ctx.save();
  const padX = 2.6 / baseScale;
  const flagW = fontSize * 1.42;
  const flagH = fontSize * 0.96;
  ctx.font = `800 ${fontSize}px "JetBrains Mono", monospace`;
  const textW = ctx.measureText(label).width;
  const gap = 2.2 / baseScale;
  const boxW = padX + flagW + gap + textW + padX;
  const boxH = Math.max(flagH + 2.6 / baseScale, fontSize * 1.38);
  const bx1 = cx - boxW * 0.5;
  const by1 = cy;

  ctx.fillStyle = 'rgba(2, 6, 16, 0.76)';
  ctx.fillRect(bx1 + 0.9 / baseScale, by1 + 0.9 / baseScale, boxW, boxH);

  ctx.fillStyle = 'rgba(6, 11, 24, 0.95)';
  ctx.fillRect(bx1, by1, boxW, boxH);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fillRect(bx1, by1, boxW, boxH * 0.42);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 0.85 / baseScale;
  ctx.strokeRect(bx1, by1, boxW, boxH);

  const fx = bx1 + padX;
  const fy = by1 + (boxH - flagH) * 0.5;
  drawCanvasFlag(ctx, flag, fx, fy, flagW, flagH);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
  ctx.lineWidth = 0.55 / baseScale;
  ctx.beginPath();
  ctx.moveTo(fx + flagW + gap * 0.5, by1 + 1.2 / baseScale);
  ctx.lineTo(fx + flagW + gap * 0.5, by1 + boxH - 1.2 / baseScale);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.fillText(label, fx + flagW + gap, by1 + boxH * 0.53);
  ctx.restore();

  return { x1: bx1, y1: by1, x2: bx1 + boxW, y2: by1 + boxH };
}

// Draw two armored gauntleted warrior hands clashing steel blades + twin morale bars
function drawArmoredBattleClash(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  battle: BattleEvent,
  now: number,
  baseScale: number,
) {
  const phase = (now % 900) / 900;
  const strike = Math.abs(Math.sin(phase * Math.PI * 3));
  const swingAngle = (1 - strike) * 0.52;
  const s = 18 / baseScale;

  ctx.save();
  ctx.translate(bx, by);

  const glow = ctx.createRadialGradient(0, 0, s * 0.15, 0, 0, s * 1.65);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
  glow.addColorStop(0.5, 'rgba(239, 68, 68, 0.25)');
  glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, s * 1.65, 0, Math.PI * 2);
  ctx.fill();

  const totalPow = Math.max(1, battle.attackerPower + battle.defenderPower);
  const attFrac = Math.max(0.14, Math.min(0.86, battle.attackerPower / totalPow));
  const barW = s * 2.55;
  const barH = s * 0.3;
  const barX = -barW * 0.5;
  const barY = -s * 1.38;

  ctx.fillStyle = 'rgba(5, 9, 20, 0.94)';
  ctx.fillRect(barX - 1.5 / baseScale, barY - 1.5 / baseScale, barW + 3 / baseScale, barH + 3 / baseScale);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 0.7 / baseScale;
  ctx.strokeRect(barX - 1.5 / baseScale, barY - 1.5 / baseScale, barW + 3 / baseScale, barH + 3 / baseScale);

  ctx.fillStyle = '#10B981';
  ctx.fillRect(barX, barY, barW * attFrac, barH);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(barX + barW * attFrac, barY, barW * (1 - attFrac), barH);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(barX + barW * attFrac - 0.8 / baseScale, barY - 0.8 / baseScale, 1.6 / baseScale, barH + 1.6 / baseScale);

  // Left Armored Gauntlet + Steel Sword
  ctx.save();
  ctx.translate(-s * 0.58, s * 0.24);
  ctx.rotate(-0.56 + swingAngle);
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 0.8 / baseScale;
  ctx.fillRect(-s * 0.72, -s * 0.16, s * 0.45, s * 0.32);
  ctx.strokeRect(-s * 0.72, -s * 0.16, s * 0.45, s * 0.32);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(-s * 0.28, -s * 0.18, s * 0.28, s * 0.36);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, -s * 0.26, s * 0.11, s * 0.52);
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(s * 0.11, -s * 0.085);
  ctx.lineTo(s * 1.12, -s * 0.04);
  ctx.lineTo(s * 1.24, 0);
  ctx.lineTo(s * 1.12, s * 0.04);
  ctx.lineTo(s * 0.11, s * 0.085);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Right Armored Gauntlet + Steel Sword
  ctx.save();
  ctx.translate(s * 0.58, s * 0.24);
  ctx.rotate(0.56 - swingAngle);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 0.8 / baseScale;
  ctx.fillRect(s * 0.27, -s * 0.16, s * 0.45, s * 0.32);
  ctx.strokeRect(s * 0.27, -s * 0.16, s * 0.45, s * 0.32);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, -s * 0.18, s * 0.28, s * 0.36);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-s * 0.11, -s * 0.26, s * 0.11, s * 0.52);
  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(-s * 0.11, -s * 0.085);
  ctx.lineTo(-s * 1.12, -s * 0.04);
  ctx.lineTo(-s * 1.24, 0);
  ctx.lineTo(-s * 1.12, s * 0.04);
  ctx.lineTo(-s * 0.11, s * 0.085);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (strike > 0.68) {
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.3 / baseScale;
    for (let sp = 0; sp < 7; sp++) {
      const ang = (sp / 7) * Math.PI * 2 + phase * 5;
      const r1 = s * 0.18;
      const r2 = s * (0.45 + (strike - 0.68) * 2.1);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, -s * 0.25 + Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, -s * 0.25 + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -s * 0.25, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function WorldMapCanvas({
  state,
  lang,
  selectedProvinceId,
  marchSourceProvinceId,
  mapOverlayMode = 'political',
  brushSelectMode = false,
  onToggleBrushSelect,
  onBrushQueueMove,
  onSelectProvince,
  onSelectCity,
  onToggleStraitBlockade,
  activeBattles,
  perfMode,
  effectiveTier,
  onLowFpsDetected,
  focusTarget,
  fpsDomRef,
  fpsCap = 'unlimited',
  modalOpen = false,
}: {
  state: GameState;
  lang: Language;
  selectedProvinceId: string | null;
  marchSourceProvinceId: string | null;
  mapOverlayMode?: MapOverlayMode;
  brushSelectMode?: boolean;
  onToggleBrushSelect?: () => void;
  onBrushQueueMove?: (fromProvinceId: string, toProvinceId: string) => void;
  onSelectProvince: (provinceId: string) => void;
  onSelectCity?: (cityId: string) => void;
  onToggleStraitBlockade?: (straitId: StraitBlockadeId) => void;
  activeBattles: BattleEvent[];
  perfMode: PerformanceMode;
  effectiveTier: EffectiveTier;
  onLowFpsDetected?: () => void;
  focusTarget?: [number, number] | null;
  fpsDomRef?: React.RefObject<HTMLSpanElement | null>;
  fpsCap?: FpsCap;
  modalOpen?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localFpsRef = useRef<HTMLSpanElement>(null);
  const brushTrailRef = useRef<string[]>([]);
  const brushQueuedPairsRef = useRef<Set<string>>(new Set());
  const brushModeRef = useRef(brushSelectMode);
  brushModeRef.current = brushSelectMode;

  const mapData = useMemo(() => buildWorldMapData(), []);
  const projectedCities = useMemo(
    () =>
      MAJOR_CITIES.map((c) => {
        const pt = projectLonLat(c.lng, c.lat);
        return pt ? { city: c, wx: pt[0], wy: pt[1] } : null;
      }).filter((item): item is { city: (typeof MAJOR_CITIES)[number]; wx: number; wy: number } => item !== null),
    [],
  );
  const projectedStraits = useMemo(
    () =>
      STRATEGIC_STRAITS.map((s) => {
        const pt = projectLonLat(s.lon, s.lat);
        return pt ? { strait: s, wx: pt[0], wy: pt[1] } : null;
      }).filter(
        (item): item is { strait: (typeof STRATEGIC_STRAITS)[number]; wx: number; wy: number } =>
          item !== null,
      ),
    [],
  );
  const projectedWaterLabels = useMemo(
    () =>
      OCEAN_AND_SEA_LABELS.map((w) => {
        const pt = projectLonLat(w.lon, w.lat);
        return pt ? { ...w, wx: pt[0], wy: pt[1] } : null;
      }).filter(
        (item): item is (typeof OCEAN_AND_SEA_LABELS)[number] & { wx: number; wy: number } =>
          item !== null,
      ),
    [],
  );

  const cityHitBoxesRef = useRef<Array<{ id: string; wx: number; wy: number; radius: number }>>([]);
  const straitHitBoxesRef = useRef<Array<{ id: StraitBlockadeId; wx: number; wy: number; radius: number }>>([]);
  const hoveredCityIdRef = useRef<string | null>(null);

  const terrainPattern = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 96;
    pCanvas.height = 96;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return null;

    pCtx.clearRect(0, 0, 96, 96);
    for (let y = 0; y < 96; y += 3) {
      for (let x = 0; x < 96; x += 3) {
        const hash = ((x * 37 + y * 91) % 29) / 29;
        if (hash > 0.55) {
          pCtx.fillStyle = hash > 0.8 ? 'rgba(255,255,255,0.045)' : 'rgba(2,6,23,0.08)';
          pCtx.fillRect(x, y, 2, 2);
        }
      }
    }
    return pCanvas;
  }, []);

  const cachedPaths = useMemo(() => {
    const provPaths = new Map<string, Path2D>();
    const provBBoxes = new Map<string, { minX: number; maxX: number; minY: number; maxY: number }>();

    if (typeof Path2D === 'undefined') {
      return { provPaths, provBBoxes, antarcticaPath: null as Path2D | null };
    }

    for (const geom of mapData.provinces) {
      const p = new Path2D();
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      for (const ring of geom.rings) {
        if (ring.length < 3) continue;
        p.moveTo(ring[0][0], ring[0][1]);
        for (let i = 0; i < ring.length; i++) {
          const [rx, ry] = ring[i];
          if (i > 0) p.lineTo(rx, ry);
          if (rx < minX) minX = rx;
          if (rx > maxX) maxX = rx;
          if (ry < minY) minY = ry;
          if (ry > maxY) maxY = ry;
        }
        p.closePath();
      }
      provPaths.set(geom.id, p);
      provBBoxes.set(geom.id, { minX, maxX, minY, maxY });
    }

    const antPath = new Path2D();
    for (const ring of mapData.antarcticaRings) {
      if (ring.length < 3) continue;
      antPath.moveTo(ring[0][0], ring[0][1]);
      for (let i = 1; i < ring.length; i++) antPath.lineTo(ring[i][0], ring[i][1]);
      antPath.closePath();
    }

    return { provPaths, provBBoxes, antarcticaPath: antPath };
  }, [mapData]);

  const initialCam = useMemo<Camera>(() => {
    if (state.scenarioId === 'planetary_worlds') {
      return { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.49, zoom: 1.06 };
    }
    if (state.gameMode === 'bot_spectator') {
      const warsaw = state.provinces['616_p0'];
      if (warsaw) return { x: warsaw.centroid[0], y: warsaw.centroid[1], zoom: 2.35 };
      return { x: WORLD_WIDTH * 0.52, y: WORLD_HEIGHT * 0.34, zoom: 2.2 };
    }
    const cap = Object.values(state.provinces).find(
      (p) => p.ownerId === state.playerCountryId && p.isCapital,
    );
    const anyOwned = Object.values(state.provinces).find((p) => p.ownerId === state.playerCountryId);
    const target = cap ?? anyOwned;
    if (target) {
      return { x: target.centroid[0], y: target.centroid[1], zoom: 5.0 };
    }
    return { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.45, zoom: 1.0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.gameId, state.scenarioId, state.playerCountryId, state.gameMode]);

  const camRef = useRef<Camera>(initialCam);
  const hoveredIdRef = useRef<string | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    camX: 0,
    camY: 0,
  });
  const dirtyRef = useRef<boolean>(true);
  const staticCacheCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticCacheKeyRef = useRef<string>('');
  const stateRef = useRef(state);
  const selectedRef = useRef(selectedProvinceId);
  const marchSrcRef = useRef(marchSourceProvinceId);
  const overlayRef = useRef<MapOverlayMode>(mapOverlayMode);
  const battlesRef = useRef(activeBattles);
  const langRef = useRef(lang);
  const effectiveTierRef = useRef(effectiveTier);
  const fpsCapRef = useRef(fpsCap);
  const modalOpenRef = useRef(modalOpen);

  stateRef.current = state;
  selectedRef.current = selectedProvinceId;
  marchSrcRef.current = marchSourceProvinceId;
  overlayRef.current = mapOverlayMode;
  battlesRef.current = activeBattles;
  langRef.current = lang;
  effectiveTierRef.current = effectiveTier;
  fpsCapRef.current = fpsCap;
  modalOpenRef.current = modalOpen;

  useEffect(() => {
    dirtyRef.current = true;
  }, [
    state.provinces,
    state.countries,
    state.orders,
    state.recentMissiles,
    state.mapPulses,
    state.orbitalExplosions,
    state.simPaused,
    selectedProvinceId,
    marchSourceProvinceId,
    mapOverlayMode,
    activeBattles,
    lang,
    effectiveTier,
  ]);

  useEffect(() => {
    if (focusTarget) {
      camRef.current = {
        x: focusTarget[0],
        y: focusTarget[1],
        zoom: Math.max(camRef.current.zoom, 3.6),
      };
      dirtyRef.current = true;
    }
  }, [focusTarget]);

  useEffect(() => {
    camRef.current = initialCam;
    staticCacheKeyRef.current = '';
    dirtyRef.current = true;
  }, [initialCam]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const patternObj = terrainPattern ? ctx.createPattern(terrainPattern, 'repeat') : null;

    let animId = 0;
    let width = container.clientWidth || 1280;
    let height = container.clientHeight || 720;

    const updateCanvasSize = () => {
      const tierNow = effectiveTierRef.current;
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        tierNow === 'light' ? 1 : tierNow === 'medium' ? 1.5 : 2,
      );
      width = container.clientWidth || 1280;
      height = container.clientHeight || 720;
      const nextW = Math.floor(width * dpr);
      const nextH = Math.floor(height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      dirtyRef.current = true;
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    ro.observe(container);

    let frameCount = 0;
    let lastFpsTick = performance.now();
    let lastAnimDrawEnd = 0;
    let lastDrawDuration = 0;
    let lowFpsStrike = 0;

    const renderFrame = (now: number) => {
      animId = requestAnimationFrame(renderFrame);

      frameCount += 1;
      const elapsed = now - lastFpsTick;
      if (elapsed >= 500) {
        const currentFps = Math.max(1, Math.round((frameCount * 1000) / elapsed));
        const fpsLabel = `${currentFps} FPS`;
        if (fpsDomRef?.current && frameCount >= 2) {
          fpsDomRef.current.textContent = fpsLabel;
        }
        if (localFpsRef.current && frameCount >= 2) {
          localFpsRef.current.textContent = fpsLabel;
        }
        if (currentFps < 28 && perfMode === 'auto') {
          lowFpsStrike += 1;
          if (lowFpsStrike >= 3) {
            lowFpsStrike = 0;
            onLowFpsDetected?.();
          }
        } else {
          lowFpsStrike = 0;
        }
        frameCount = 0;
        lastFpsTick = now;
      }

      if (modalOpenRef.current && !dirtyRef.current) {
        return;
      }

      const st = stateRef.current;
      const activeTier = effectiveTierRef.current;
      const overlay = overlayRef.current;
      const nowMs = Date.now();
      const activeMissiles = st.recentMissiles.filter((m) => nowMs - m.createdAt < 4500);
      const activePulses = (st.mapPulses ?? []).filter((p) => nowMs - p.createdAt < 4600);
      const activeAirlifts = (st.airliftVisuals ?? []).filter((a) => nowMs - a.createdAt < 4800);
      const activeSats = (st.activeSatellites ?? []).filter((s) => s.expiresDay >= st.totalDays);
      const activeConvoys = (st.convoyVisuals ?? []).filter((c) => nowMs - c.createdAt < 9000);
      const activeExplosions = (st.orbitalExplosions ?? []).filter((ex) => nowMs - ex.createdAt < 6500);
      const activeBubbles = (st.aiSpeechBubbles ?? []).filter((b) => nowMs - b.createdAt < 8500);

      const hasContinuousEffects =
        battlesRef.current.length > 0 ||
        st.orders.length > 0 ||
        activeMissiles.length > 0 ||
        activePulses.length > 0 ||
        activeAirlifts.length > 0 ||
        activeSats.length > 0 ||
        activeConvoys.length > 0 ||
        activeExplosions.length > 0 ||
        activeBubbles.length > 0 ||
        overlay === 'logistics' ||
        !st.simPaused;
      const hasActiveWars =
        !st.simPaused &&
        activeTier !== 'light' &&
        Object.values(st.countries).some((c) => !c.eliminated && c.atWarWith.length > 0);
      const hasWaterAlerts = !st.simPaused && st.waterAlerts.length > 0;
      const capMs = getFpsCapIntervalMs(fpsCapRef.current);
      // On GPU/fast hardware drawMs <= 8ms -> effectiveCap = capMs (0 = uncapped native Hz).
      // On software CPU rasterizers where a single draw takes > 8ms, yield cleanly AFTER draw end so UI & compositor stay responsive.
      const cpuYieldMs =
        capMs === 0 && lastDrawDuration > 8
          ? Math.min(200, Math.max(70, lastDrawDuration * 2.2))
          : capMs;

      if (!dirtyRef.current) {
        if (hasContinuousEffects) {
          if (cpuYieldMs > 0 && now - lastAnimDrawEnd < cpuYieldMs - 0.5) return;
        } else if (hasActiveWars || hasWaterAlerts) {
          const ambientStep = cpuYieldMs > 0 ? Math.max(120, cpuYieldMs) : 120;
          if (now - lastAnimDrawEnd < ambientStep) return;
        } else {
          return;
        }
      }
      dirtyRef.current = false;
      const frameStartPerf = performance.now();

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        activeTier === 'light' ? 1 : activeTier === 'medium' ? 1.5 : 2,
      );
      const cam = camRef.current;
      const baseScale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT) * cam.zoom;
      const isSpectator = st.gameMode === 'bot_spectator';

      // Zero-lag Viewport Culling Bounds in world space
      const halfW = (width * 0.5) / baseScale;
      const halfH = (height * 0.5) / baseScale;
      const cullMargin = 48 / baseScale;
      const viewMinX = cam.x - halfW - cullMargin;
      const viewMaxX = cam.x + halfW + cullMargin;
      const viewMinY = cam.y - halfH - cullMargin;
      const viewMaxY = cam.y + halfH + cullMargin;
      const inView = (x: number, y: number) =>
        x >= viewMinX && x <= viewMaxX && y >= viewMinY && y <= viewMaxY;

      const selId = selectedRef.current;
      const hoverId = hoveredIdRef.current;
      const marchSrc = marchSrcRef.current ? st.provinces[marchSrcRef.current] : null;
      const selProv = selId ? st.provinces[selId] : null;
      const highlightSrc =
        marchSrc ??
        (st.gameMode === 'player' && selProv && selProv.ownerId === st.playerCountryId
          ? selProv
          : null);
      const reachableSet = new Set<string>(
        highlightSrc ? [...highlightSrc.neighbors, ...highlightSrc.seaNeighbors] : [],
      );
      const battleProvSet = new Set<string>(battlesRef.current.map((b) => b.provinceId));
      const provList = mapData.provinces;
      const visibleProvs: Array<(typeof st.provinces)[string]> = [];

      // DEDICATED SOLAR SYSTEM COSMIC MAP FOR 'planetary_worlds' SCENARIO
      if (st.scenarioId === 'planetary_worlds') {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const spaceBg = ctx.createRadialGradient(width * 0.18, height * 0.5, 20, width * 0.55, height * 0.5, Math.max(width, height) * 0.85);
        spaceBg.addColorStop(0, '#18142c');
        spaceBg.addColorStop(0.45, '#090d1a');
        spaceBg.addColorStop(1, '#04060c');
        ctx.fillStyle = spaceBg;
        ctx.fillRect(0, 0, width, height);

        ctx.translate(width * 0.5, height * 0.5);
        ctx.scale(baseScale, baseScale);
        ctx.translate(-cam.x, -cam.y);

        // Starfield
        for (const star of COSMIC_STARS) {
          ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.r / baseScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Orbital paths around the Sun
        for (const node of SOLAR_PLANET_NODES) {
          ctx.strokeStyle = 'rgba(200, 162, 74, 0.16)';
          ctx.lineWidth = 1.0 / baseScale;
          ctx.setLineDash([4 / baseScale, 5 / baseScale]);
          ctx.beginPath();
          ctx.ellipse(SOLAR_SUN_POS[0], SOLAR_SUN_POS[1], node.orbitR, node.orbitR * 0.86, 0, -0.55, 0.55);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Asteroid Belt
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        for (const ast of BELT_ASTEROIDS) {
          ctx.beginPath();
          ctx.arc(ast.x, ast.y, ast.r / baseScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Glowing Sun
        const sunGlow = ctx.createRadialGradient(SOLAR_SUN_POS[0], SOLAR_SUN_POS[1], 16, SOLAR_SUN_POS[0], SOLAR_SUN_POS[1], 165);
        sunGlow.addColorStop(0, '#FEF08A');
        sunGlow.addColorStop(0.38, 'rgba(251, 146, 60, 0.72)');
        sunGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(SOLAR_SUN_POS[0], SOLAR_SUN_POS[1], 165, 0, Math.PI * 2);
        ctx.fill();

        const sunCore = ctx.createRadialGradient(SOLAR_SUN_POS[0] - 18, SOLAR_SUN_POS[1] - 18, 8, SOLAR_SUN_POS[0], SOLAR_SUN_POS[1], 76);
        sunCore.addColorStop(0, '#FFFBEB');
        sunCore.addColorStop(0.65, '#F59E0B');
        sunCore.addColorStop(1, '#C2410C');
        ctx.fillStyle = sunCore;
        ctx.beginPath();
        ctx.arc(SOLAR_SUN_POS[0], SOLAR_SUN_POS[1], 76, 0, Math.PI * 2);
        ctx.fill();

        // Lunar sub-orbit around Earth
        const earthNode = SOLAR_PLANET_NODES[0];
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 0.9 / baseScale;
        ctx.beginPath();
        ctx.arc(earthNode.wx, earthNode.wy, 190, 0, Math.PI * 2);
        ctx.stroke();

        // Map each planet bloc to its current controller & aggregate forces
        const blocPosMap: Record<string, [number, number]> = {};
        const selectedOwnerId = selProv?.ownerId ?? null;
        for (const node of SOLAR_PLANET_NODES) {
          blocPosMap[node.blocCountryId] = [node.wx, node.wy];
        }

        // Interplanetary supply/fleet corridors
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 1.1 / baseScale;
        ctx.setLineDash([5 / baseScale, 5 / baseScale]);
        for (let i = 0; i < SOLAR_PLANET_NODES.length - 1; i++) {
          const a = SOLAR_PLANET_NODES[i];
          const b = SOLAR_PLANET_NODES[i + 1];
          ctx.beginPath();
          ctx.moveTo(a.wx, a.wy);
          ctx.lineTo(b.wx, b.wy);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Active orbital fleet orders between worlds
        const pulseP = (now % 1200) / 1200;
        for (const order of st.orders) {
          const fp = st.provinces[order.fromProvinceId];
          const tp = st.provinces[order.toProvinceId];
          if (!fp || !tp) continue;
          const pFrom = blocPosMap[fp.ownerId] ?? blocPosMap[order.countryId] ?? [SOLAR_PLANET_NODES[0].wx, SOLAR_PLANET_NODES[0].wy];
          const pTo = blocPosMap[tp.ownerId] ?? [SOLAR_PLANET_NODES[2].wx, SOLAR_PLANET_NODES[2].wy];
          if (Math.hypot(pTo[0] - pFrom[0], pTo[1] - pFrom[1]) < 4) continue;
          const midX = (pFrom[0] + pTo[0]) * 0.5;
          const midY = (pFrom[1] + pTo[1]) * 0.5 - 65;
          ctx.strokeStyle = order.isAttack ? '#EF4444' : '#38BDF8';
          ctx.lineWidth = 2.6 / baseScale;
          ctx.beginPath();
          ctx.moveTo(pFrom[0], pFrom[1]);
          ctx.quadraticCurveTo(midX, midY, pTo[0], pTo[1]);
          ctx.stroke();
          const tFrac = Math.max(0.08, Math.min(0.92, order.progress || pulseP));
          const invT = 1 - tFrac;
          const fx = invT * invT * pFrom[0] + 2 * invT * tFrac * midX + tFrac * tFrac * pTo[0];
          const fy = invT * invT * pFrom[1] + 2 * invT * tFrac * midY + tFrac * tFrac * pTo[1];
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(fx, fy, 5.5 / baseScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw each shaded planet/moon node
        for (const node of SOLAR_PLANET_NODES) {
          const blocProvs = Object.values(st.provinces).filter((p) => p.ownerId === node.blocCountryId || p.originalCountryId === node.blocCountryId);
          // Majority controller of the planet's provinces
          const ownerCounts: Record<string, number> = {};
          let planetTroops = 0;
          for (const bp of blocProvs) {
            ownerCounts[bp.ownerId] = (ownerCounts[bp.ownerId] ?? 0) + 1;
            planetTroops += getTotalUnits(bp.units);
          }
          const controllerId =
            Object.entries(ownerCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? node.blocCountryId;
          const controller = st.countries[controllerId] ?? st.countries[node.blocCountryId];
          const isSelectedWorld = selectedOwnerId === node.blocCountryId || (selProv && blocProvs.some((p) => p.id === selProv.id));
          const isPlayerWorld = controllerId === st.playerCountryId;

          // Saturn-style ring back half
          if (node.hasRings) {
            ctx.save();
            ctx.translate(node.wx, node.wy);
            ctx.rotate(-0.32);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
            ctx.lineWidth = 7 / baseScale;
            ctx.beginPath();
            ctx.ellipse(0, 0, node.radius * 1.9, node.radius * 0.45, 0, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Planet atmosphere glow
          const atmo = ctx.createRadialGradient(node.wx, node.wy, node.radius * 0.78, node.wx, node.wy, node.radius * 1.5);
          atmo.addColorStop(0, node.atmosphereColor);
          atmo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = atmo;
          ctx.beginPath();
          ctx.arc(node.wx, node.wy, node.radius * 1.5, 0, Math.PI * 2);
          ctx.fill();

          // Shaded 3D sphere
          const sphereGrad = ctx.createRadialGradient(
            node.wx - node.radius * 0.35,
            node.wy - node.radius * 0.35,
            node.radius * 0.12,
            node.wx,
            node.wy,
            node.radius,
          );
          sphereGrad.addColorStop(0, node.highlightColor);
          sphereGrad.addColorStop(0.58, controller?.color ?? node.planetColor);
          sphereGrad.addColorStop(1, '#090d14');
          ctx.fillStyle = sphereGrad;
          ctx.beginPath();
          ctx.arc(node.wx, node.wy, node.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isSelectedWorld ? '#FACC15' : isPlayerWorld ? '#c8a24a' : 'rgba(226, 232, 240, 0.45)';
          ctx.lineWidth = (isSelectedWorld ? 3.2 : 1.6) / baseScale;
          ctx.beginPath();
          ctx.arc(node.wx, node.wy, node.radius, 0, Math.PI * 2);
          ctx.stroke();

          // Saturn-style ring front half
          if (node.hasRings) {
            ctx.save();
            ctx.translate(node.wx, node.wy);
            ctx.rotate(-0.32);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
            ctx.lineWidth = 7 / baseScale;
            ctx.beginPath();
            ctx.ellipse(0, 0, node.radius * 1.9, node.radius * 0.45, 0, 0, Math.PI);
            ctx.stroke();
            ctx.restore();
          }

          // Planet Title + Flag + Garrison Counter
          const pFont = Math.max(8, 12.5 / Math.pow(cam.zoom, 0.65));
          ctx.font = `800 ${pFont}px "Cinzel", "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          const planetTitle = controller?.displayName?.toUpperCase() || loc(node.label, langRef.current);
          ctx.lineWidth = 3 / baseScale;
          ctx.strokeStyle = '#04060c';
          ctx.strokeText(planetTitle, node.wx, node.wy - node.radius - 10 / baseScale);
          ctx.fillStyle = isPlayerWorld ? '#FEF08A' : '#F8FAFC';
          ctx.fillText(planetTitle, node.wx, node.wy - node.radius - 10 / baseScale);

          if (controller) {
            drawRectangularArmyCounter(
              ctx,
              node.wx,
              node.wy + node.radius + 10 / baseScale,
              controller.flag,
              formatCounterTroops(Math.max(1000, planetTroops)),
              isSelectedWorld ? '#FACC15' : isPlayerWorld ? '#c8a24a' : '#64748b',
              isPlayerWorld ? '#FDE68A' : '#F8FAFC',
              Math.max(7.5, pFont * 0.78),
              baseScale,
            );
          }
        }

        ctx.restore();
        lastAnimDrawEnd = performance.now();
        lastDrawDuration = lastAnimDrawEnd - frameStartPerf;
        return;
      }

      const isNoOceans =
        st.scenarioId === 'no_oceans' ||
        (st.activeMods ?? []).some((m) => m.status === 'approved' && m.enabled && m.mapPreset === 'no_oceans');

      // Compute fast map static fingerprint (invalidated cleanly on campaign, scenario, scale, continent model, overlay, ownership, or thermal change)
      let staticHash = 17;
      for (let i = 0; i < provList.length; i++) {
        const ps = st.provinces[provList[i].id];
        if (!ps) continue;
        const oId = ps.ownerId;
        for (let k = 0; k < oId.length; k++) {
          staticHash = (staticHash * 31 + oId.charCodeAt(k)) | 0;
        }
        const ownerCol = st.countries[oId]?.color ?? '';
        staticHash = (staticHash * 13 + (ownerCol.charCodeAt(1) || 0) + (ownerCol.charCodeAt(3) || 0) * 3 + ps.neighbors.length + (ps.isCapital ? 7 : 0)) | 0;
        if (overlay === 'thermal') {
          staticHash = (staticHash * 31 + Math.round(ps.temperatureC ?? 14)) | 0;
        }
      }
      if (overlay === 'war_intensity') {
        staticHash = (staticHash * 31 + st.totalDays) | 0;
      }
      const staticKey = `${canvas.width}x${canvas.height}|${cam.x.toFixed(2)},${cam.y.toFixed(2)},${cam.zoom.toFixed(4)}|${overlay}|${st.season}|${activeTier}|${langRef.current}|${st.gameId ?? ''}|${st.scenarioId}|${st.continentModelId ?? ''}|${st.provinceScaleMode ?? ''}|${isNoOceans ? 1 : 0}|${staticHash}`;

      if (!staticCacheCanvasRef.current && typeof document !== 'undefined') {
        staticCacheCanvasRef.current = document.createElement('canvas');
      }
      const staticCanvas = staticCacheCanvasRef.current;

      if (staticCanvas && staticCacheKeyRef.current !== staticKey) {
        if (staticCanvas.width !== canvas.width || staticCanvas.height !== canvas.height) {
          staticCanvas.width = canvas.width;
          staticCanvas.height = canvas.height;
        }
        const sCtx = staticCanvas.getContext('2d', { alpha: false });
        if (sCtx) {
          staticCacheKeyRef.current = staticKey;
          sCtx.save();
          sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // 1. Cartographic Deep-Navy Bathymetry Ocean OR Drained Seabed (No Oceans)
          const oceanGrad = sCtx.createRadialGradient(
            width * 0.5,
            height * 0.45,
            40,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.78,
          );
          if (isNoOceans) {
            oceanGrad.addColorStop(0, '#2a2620');
            oceanGrad.addColorStop(0.68, '#1b1915');
            oceanGrad.addColorStop(1, '#100f0d');
          } else {
            oceanGrad.addColorStop(0, overlay === 'thermal' ? '#091426' : '#10243d');
            oceanGrad.addColorStop(0.68, '#081426');
            oceanGrad.addColorStop(1, '#050a14');
          }
          sCtx.fillStyle = oceanGrad;
          sCtx.fillRect(0, 0, width, height);

          sCtx.translate(width * 0.5, height * 0.5);
          sCtx.scale(baseScale, baseScale);
          sCtx.translate(-cam.x, -cam.y);

          // Subtle Bronze Meridian Graticule Grid (Viewport-clamped)
          sCtx.strokeStyle = isNoOceans ? 'rgba(200, 162, 74, 0.1)' : 'rgba(200, 162, 74, 0.06)';
          sCtx.lineWidth = 0.9 / baseScale;
          sCtx.beginPath();
          const gxStart = Math.max(0, Math.floor(viewMinX / 200) * 200);
          const gxEnd = Math.min(WORLD_WIDTH, Math.ceil(viewMaxX / 200) * 200);
          const gyStart = Math.max(0, Math.floor(viewMinY / 200) * 200);
          const gyEnd = Math.min(WORLD_HEIGHT, Math.ceil(viewMaxY / 200) * 200);
          for (let gx = gxStart; gx <= gxEnd; gx += 200) {
            sCtx.moveTo(gx, gyStart);
            sCtx.lineTo(gx, gyEnd);
          }
          for (let gy = gyStart; gy <= gyEnd; gy += 200) {
            sCtx.moveTo(gxStart, gy);
            sCtx.lineTo(gxEnd, gy);
          }
          sCtx.stroke();

          if (cachedPaths.antarcticaPath && viewMaxY > WORLD_HEIGHT * 0.78) {
            sCtx.fillStyle = overlay === 'thermal' ? '#1E3A8A' : isNoOceans ? '#26231d' : '#131d30';
            sCtx.fill(cachedPaths.antarcticaPath);
          }

          // 1b. Bathymetric Single-Language Ocean & Major Sea Labels (hidden in No Oceans)
          if (!isNoOceans) {
            for (const wLbl of projectedWaterLabels) {
              if (wLbl.kind === 'sea' && cam.zoom < 1.25) continue;
              if (wLbl.kind === 'ocean' && cam.zoom > 4.2) continue;
              if (!inView(wLbl.wx, wLbl.wy)) continue;
              const wFont =
                wLbl.kind === 'ocean'
                  ? Math.max(5.5, 13.5 / Math.pow(cam.zoom, 0.74))
                  : Math.max(3.0, 7.8 / Math.pow(cam.zoom, 0.78));
              sCtx.save();
              sCtx.font =
                wLbl.kind === 'ocean'
                  ? `italic 700 ${wFont}px "Cinzel", "Plus Jakarta Sans", sans-serif`
                  : `italic 600 ${wFont}px "Plus Jakarta Sans", sans-serif`;
              sCtx.textAlign = 'center';
              sCtx.textBaseline = 'middle';
              sCtx.fillStyle =
                wLbl.kind === 'ocean' ? 'rgba(148, 197, 232, 0.25)' : 'rgba(186, 230, 253, 0.32)';
              sCtx.fillText(loc(wLbl.label, langRef.current), wLbl.wx, wLbl.wy);
              sCtx.restore();
            }
          }

          // 2. Static Sea Lanes / Drained Land-Bridge Corridors
          if (isNoOceans || cam.zoom >= 1.4 || overlay === 'logistics') {
            sCtx.save();
            sCtx.setLineDash(isNoOceans ? [8 / baseScale, 4 / baseScale] : [6 / baseScale, 6 / baseScale]);
            sCtx.strokeStyle = isNoOceans
              ? 'rgba(200, 162, 74, 0.34)'
              : overlay === 'logistics'
              ? 'rgba(56, 189, 248, 0.45)'
              : 'rgba(56, 189, 248, 0.2)';
            sCtx.lineWidth = (isNoOceans ? 1.8 : overlay === 'logistics' ? 1.3 : 0.9) / baseScale;
            sCtx.beginPath();
            for (const p of Object.values(st.provinces)) {
              if (!inView(p.centroid[0], p.centroid[1])) continue;
              for (const sId of p.seaNeighbors) {
                if (p.id < sId) {
                  const target = st.provinces[sId];
                  if (target && Math.abs(p.centroid[0] - target.centroid[0]) < 950) {
                    sCtx.moveTo(p.centroid[0], p.centroid[1]);
                    sCtx.lineTo(target.centroid[0], target.centroid[1]);
                  }
                }
              }
            }
            sCtx.stroke();
            sCtx.restore();
          }

          // 3. Static Topographic Shaded Relief + Muted Atmospheric Political Fills & Crisp Borders
          for (let i = 0; i < provList.length; i++) {
            const geom = provList[i];
            const bb = cachedPaths.provBBoxes.get(geom.id);
            if (bb && (bb.maxX < viewMinX || bb.minX > viewMaxX || bb.maxY < viewMinY || bb.minY > viewMaxY)) {
              continue;
            }
            const path = cachedPaths.provPaths.get(geom.id);
            const provState = st.provinces[geom.id];
            if (!path || !provState) continue;

            const owner = st.countries[provState.ownerId];
            const tempC = provState.temperatureC ?? 14;
            const hasRail = provState.buildings.includes('railway');
            const hasPort = provState.buildings.includes('port');

            // Physical base undercoat for realistic 3D terrain depth
            if (overlay === 'political') {
              sCtx.fillStyle = '#1b2432';
              sCtx.fill(path);
            }

            if (overlay === 'thermal') {
              sCtx.fillStyle = temperatureToHex(tempC);
              sCtx.globalAlpha = 0.88;
            } else if (overlay === 'religions') {
              sCtx.fillStyle = RELIGION_LABELS[provState.religion ?? 'secular']?.color ?? '#64748B';
              sCtx.globalAlpha = 0.82;
            } else if (overlay === 'cultures') {
              sCtx.fillStyle = CULTURE_LABELS[provState.culture ?? 'arctic_research']?.color ?? '#64748B';
              sCtx.globalAlpha = 0.82;
            } else if (overlay === 'economy') {
              const ecoScore = provState.economy + (provState.development ?? 1) * 0.45;
              sCtx.fillStyle =
                ecoScore >= 10
                  ? '#FACC15'
                  : ecoScore >= 6.5
                  ? '#22C55E'
                  : ecoScore >= 4.0
                  ? '#10B981'
                  : ecoScore >= 2.2
                  ? '#0EA5E9'
                  : '#1E293B';
              sCtx.globalAlpha = 0.86;
            } else if (overlay === 'resources') {
              sCtx.fillStyle = RESOURCE_LABELS[provState.resource ?? 'coal_steel']?.color ?? '#64748B';
              sCtx.globalAlpha = 0.84;
            } else if (overlay === 'diplomacy') {
              const viewer = st.countries[st.playerCountryId];
              if (!viewer || isSpectator) {
                sCtx.fillStyle = owner?.color ?? '#64748B';
              } else if (provState.ownerId === viewer.id) {
                sCtx.fillStyle = '#c8a24a';
              } else if (viewer.atWarWith.includes(provState.ownerId)) {
                sCtx.fillStyle = '#dc2626';
              } else if (viewer.allies.includes(provState.ownerId)) {
                sCtx.fillStyle = '#16a34a';
              } else if (owner?.vassalOf === viewer.id || viewer.vassalOf === provState.ownerId) {
                sCtx.fillStyle = '#9333ea';
              } else if (
                (viewer.nonAggressionWith[provState.ownerId] ?? 0) > 0 ||
                (viewer.truceWith[provState.ownerId] ?? 0) > 0
              ) {
                sCtx.fillStyle = '#0284c7';
              } else {
                const rel = viewer.relations?.[provState.ownerId] ?? 0;
                sCtx.fillStyle = rel >= 25 ? '#166534' : rel <= -25 ? '#7F1D1D' : '#334155';
              }
              sCtx.globalAlpha = 0.86;
            } else if (overlay === 'logistics') {
              sCtx.fillStyle = hasRail
                ? '#B45309'
                : hasPort
                ? '#0369A1'
                : provState.ownerId === st.playerCountryId
                ? '#1E293B'
                : '#0F172A';
              sCtx.globalAlpha = 0.9;
            } else if (overlay === 'war_intensity') {
              const heat = st.provinceBattleHeat?.[provState.id] ?? 0;
              const ownerAtWar = Boolean(owner && owner.atWarWith.length > 0);
              sCtx.fillStyle =
                heat >= 60
                  ? '#EF4444'
                  : heat >= 30
                  ? '#F97316'
                  : heat >= 10
                  ? '#F59E0B'
                  : ownerAtWar
                  ? '#7F1D1D'
                  : '#1E293B';
              sCtx.globalAlpha = 0.9;
            } else {
              // Muted Atmospheric Political Fill blended over physical terrain
              sCtx.fillStyle = owner?.color ?? '#64748B';
              sCtx.globalAlpha = 0.74;
            }
            sCtx.fill(path);
            sCtx.globalAlpha = 1;

            if (overlay === 'political') {
              const biome = getBiomeReliefFill(geom.id, provState.centroid[1], provState.centroid[0]);
              if (biome) {
                sCtx.fillStyle = biome.fill;
                sCtx.fill(path);
                if (biome.isMountain && cam.zoom >= 1.4) {
                  // Subtle topographic mountain ridge shading chevron
                  const [mx, my] = provState.centroid;
                  const ms = 5 / baseScale;
                  sCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
                  sCtx.lineWidth = 0.9 / baseScale;
                  sCtx.beginPath();
                  sCtx.moveTo(mx - ms, my + ms * 0.5);
                  sCtx.lineTo(mx, my - ms * 0.6);
                  sCtx.lineTo(mx + ms, my + ms * 0.5);
                  sCtx.stroke();
                }
              }
              if (patternObj && activeTier !== 'light' && cam.zoom >= 1.4) {
                sCtx.fillStyle = patternObj;
                sCtx.fill(path);
              }
            }

            if ((provState.nuclearDevastation ?? 0) > 0) {
              sCtx.fillStyle = 'rgba(249, 115, 22, 0.24)';
              sCtx.fill(path);
            }

            if (activeTier === 'ultra' && overlay !== 'thermal') {
              if (provState.weather === 'snow') {
                sCtx.fillStyle = 'rgba(224, 242, 254, 0.14)';
                sCtx.fill(path);
              } else if (provState.weather === 'rain') {
                sCtx.fillStyle = 'rgba(15, 23, 42, 0.14)';
                sCtx.fill(path);
              }
            }

            // Sharp dark internal borders
            sCtx.strokeStyle = overlay === 'thermal' ? 'rgba(5, 9, 20, 0.72)' : '#090d14';
            sCtx.lineWidth = Math.max(0.55, 1.25 / Math.sqrt(cam.zoom));
            sCtx.stroke(path);
          }

          sCtx.restore();
        }
      }

      // Blit cached static terrain + ocean + borders in <0.1ms!
      if (staticCanvas) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(staticCanvas, 0, 0);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(width * 0.5, height * 0.5);
      ctx.scale(baseScale, baseScale);
      ctx.translate(-cam.x, -cam.y);

      // 3a. Lightweight Dynamic Province Overlays (Reachable targets, Hover, Selected, Encircled War Fronts)
      const frontPulse = 0.55 + 0.45 * Math.sin(now * 0.005);
      for (let i = 0; i < provList.length; i++) {
        const geom = provList[i];
        const bb = cachedPaths.provBBoxes.get(geom.id);
        if (bb && (bb.maxX < viewMinX || bb.minX > viewMaxX || bb.maxY < viewMinY || bb.minY > viewMaxY)) {
          continue;
        }
        const path = cachedPaths.provPaths.get(geom.id);
        const provState = st.provinces[geom.id];
        if (!path || !provState) continue;
        visibleProvs.push(provState);

        const owner = st.countries[provState.ownerId];
        const isReachable = reachableSet.has(geom.id);
        const isReachableHostile = isReachable && provState.ownerId !== st.playerCountryId;
        if (isReachable) {
          ctx.fillStyle = isReachableHostile
            ? marchSrc
              ? 'rgba(239, 68, 68, 0.4)'
              : 'rgba(239, 68, 68, 0.25)'
            : marchSrc
            ? 'rgba(16, 185, 129, 0.36)'
            : 'rgba(16, 185, 129, 0.22)';
          ctx.fill(path);
          ctx.strokeStyle = isReachableHostile
            ? 'rgba(248, 113, 113, 0.92)'
            : 'rgba(52, 211, 153, 0.92)';
          ctx.lineWidth = (marchSrc ? 2.1 : 1.55) / baseScale;
          ctx.stroke(path);
        }
        if (geom.id === hoverId && geom.id !== selId) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fill(path);
        }
        if (geom.id === selId) {
          ctx.fillStyle = 'rgba(200, 162, 74, 0.26)';
          ctx.fill(path);
        }

        let hostileNeighborCount = 0;
        if (owner && owner.atWarWith.length > 0) {
          for (const nId of provState.neighbors) {
            const np = st.provinces[nId];
            if (np && owner.atWarWith.includes(np.ownerId)) {
              hostileNeighborCount += 1;
            }
          }
        }
        const isEncircled = hostileNeighborCount >= 2 || battleProvSet.has(geom.id);
        if (isEncircled) {
          ctx.save();
          ctx.setLineDash([4.5 / baseScale, 3 / baseScale]);
          ctx.lineDashOffset = -(now * 0.014) / baseScale;
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.65 + 0.35 * frontPulse})`;
          ctx.lineWidth = 2.4 / baseScale;
          ctx.stroke(path);
          ctx.restore();
        } else if (activeTier === 'ultra' && hostileNeighborCount > 0) {
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.48 + 0.42 * frontPulse})`;
          ctx.lineWidth = 2.0 / baseScale;
          ctx.stroke(path);
        }
      }

      // 3a. Dynamic Sandbox Nation Polygons (if spawned mid-campaign)
      for (const provState of Object.values(st.provinces)) {
        if (!provState.sandboxPolygon || provState.sandboxPolygon.length < 3) continue;
        if (!inView(provState.centroid[0], provState.centroid[1])) continue;
        visibleProvs.push(provState);
        const owner = st.countries[provState.ownerId];
        ctx.beginPath();
        provState.sandboxPolygon.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = owner?.color ?? '#10B981';
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = provState.id === selId ? '#FACC15' : '#050914';
        ctx.lineWidth = (provState.id === selId ? 2.4 : 1.3) / baseScale;
        ctx.stroke();
      }

      if (selId) {
        const selPath = cachedPaths.provPaths.get(selId);
        if (selPath) {
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2.6 / baseScale;
          ctx.stroke(selPath);
        }
      }

      // 3b. Strategic Railways Track Network (always shown in Logistics view or when zoomed >= 2.2)
      if (overlay === 'logistics' || cam.zoom >= 2.2) {
        ctx.save();
        for (const prov of visibleProvs) {
          if (!prov.buildings.includes('railway')) continue;
          for (const nId of prov.neighbors) {
            if (prov.id >= nId) continue;
            const np = st.provinces[nId];
            if (!np || !np.buildings.includes('railway')) continue;
            const [x1, y1] = prov.centroid;
            const [x2, y2] = np.centroid;
            ctx.strokeStyle = '#050914';
            ctx.lineWidth = 3.6 / baseScale;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 1.6 / baseScale;
            ctx.setLineDash([4 / baseScale, 3.5 / baseScale]);
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        ctx.restore();
      }

      // 3c. Animated Maritime Cargo Convoys (Logistics View or Sea Lanes zoomed >= 1.5)
      if (overlay === 'logistics' || (activeTier !== 'light' && cam.zoom >= 1.5)) {
        const convoyPulse = (now * 0.00028) % 1;
        let convoyDrawn = 0;
        for (const p of visibleProvs) {
          if (!p.buildings.includes('port') && overlay !== 'logistics') continue;
          if (convoyDrawn >= 14) break;
          for (const sId of p.seaNeighbors) {
            if (p.id >= sId) continue;
            const target = st.provinces[sId];
            if (!target || Math.abs(p.centroid[0] - target.centroid[0]) >= 900) continue;
            convoyDrawn += 1;
            const phase = (convoyPulse + convoyDrawn * 0.19) % 1;
            const sx = p.centroid[0] + (target.centroid[0] - p.centroid[0]) * phase;
            const sy = p.centroid[1] + (target.centroid[1] - p.centroid[1]) * phase;
            if (!inView(sx, sy)) continue;
            const sz = 4.2 / baseScale;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(Math.atan2(target.centroid[1] - p.centroid[1], target.centroid[0] - p.centroid[0]));
            ctx.fillStyle = '#38BDF8';
            ctx.strokeStyle = '#050914';
            ctx.lineWidth = 0.8 / baseScale;
            ctx.beginPath();
            ctx.moveTo(sz, 0);
            ctx.lineTo(-sz * 0.7, -sz * 0.45);
            ctx.lineTo(-sz * 0.7, sz * 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            break;
          }
        }
      }

      // 3d. Strategic Maritime Strait Blockade Nodes (clickable when in Logistics overlay)
      straitHitBoxesRef.current = [];
      const blockadedEntries = Object.keys(st.blockadedStraits ?? {});
      if (overlay === 'logistics' || blockadedEntries.length > 0) {
        for (const item of projectedStraits) {
          const blockerId = st.blockadedStraits?.[item.strait.id];
          const isBlockaded = Boolean(blockerId);
          if (overlay !== 'logistics' && !isBlockaded) continue;
          if (!inView(item.wx, item.wy)) continue;

          const r = Math.max(3.5, 9 / baseScale);
          straitHitBoxesRef.current.push({
            id: item.strait.id,
            wx: item.wx,
            wy: item.wy,
            radius: Math.max(6, 13 / baseScale),
          });

          ctx.save();
          ctx.strokeStyle = isBlockaded ? '#F43F5E' : '#38BDF8';
          ctx.lineWidth = 1.6 / baseScale;
          ctx.setLineDash([3.5 / baseScale, 2.5 / baseScale]);
          ctx.beginPath();
          ctx.arc(item.wx, item.wy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = isBlockaded ? 'rgba(244, 63, 94, 0.25)' : 'rgba(56, 189, 248, 0.16)';
          ctx.beginPath();
          ctx.arc(item.wx, item.wy, r, 0, Math.PI * 2);
          ctx.fill();

          if (cam.zoom >= 1.25 || overlay === 'logistics') {
            const sFont = Math.max(2.8, 6.4 / Math.pow(cam.zoom, 0.75));
            ctx.font = `800 ${sFont}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            const lbl = isBlockaded
              ? `⛔ ${loc(item.strait.name, langRef.current)}`
              : `⚓ ${loc(item.strait.name, langRef.current)}`;
            ctx.lineWidth = Math.max(0.6, 1.5 / baseScale);
            ctx.strokeStyle = 'rgba(4, 8, 18, 0.95)';
            ctx.strokeText(lbl, item.wx, item.wy + r + 1.5 / baseScale);
            ctx.fillStyle = isBlockaded ? '#FDA4AF' : '#7DD3FC';
            ctx.fillText(lbl, item.wx, item.wy + r + 1.5 / baseScale);
          }
          ctx.restore();
        }
      }

      // 4. Country Center Names & Strategic Rectangular Army Counters when zoomed out
      const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
      const overlapsPlaced = (x1: number, y1: number, x2: number, y2: number): boolean => {
        for (const b of placedBoxes) {
          if (x1 < b.x2 && x2 > b.x1 && y1 < b.y2 && y2 > b.y1) return true;
        }
        return false;
      };
      const liftAbovePlaced = (x1: number, y1: number, x2: number, y2: number, gap: number): number => {
        let shift = 0;
        for (const b of placedBoxes) {
          if (x1 < b.x2 && x2 > b.x1 && y1 < b.y2 && y2 > b.y1) {
            const needed = y2 - b.y1 + gap;
            if (needed > shift) shift = needed;
          }
        }
        return shift;
      };

      const countryCenters: Record<
        string,
        { x: number; y: number; count: number; capital?: [number, number]; area: number }
      > = {};
      for (const prov of Object.values(st.provinces)) {
        const entry = countryCenters[prov.ownerId] ?? { x: 0, y: 0, count: 0, area: 0 };
        entry.x += prov.centroid[0];
        entry.y += prov.centroid[1];
        entry.count += 1;
        entry.area += prov.areaKm2;
        if (prov.isCapital) entry.capital = prov.centroid;
        countryCenters[prov.ownerId] = entry;
      }

      const sortedCountries = Object.entries(countryCenters).sort(([idA, a], [idB, b]) => {
        if (idA === st.playerCountryId) return -1;
        if (idB === st.playerCountryId) return 1;
        return b.area - a.area;
      });

      const labelFontSize = Math.max(3.4, 10.2 / Math.pow(cam.zoom, 0.78));
      ctx.font = `800 ${labelFontSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      if (cam.zoom < 5.6) {
        for (const [cId, info] of sortedCountries) {
          const country = st.countries[cId];
          if (!country || country.eliminated) continue;
          const isImportant = cId === st.playerCountryId || info.area >= 40000;
          if (cam.zoom < 1.45 && info.area < 95000 && cId !== st.playerCountryId) continue;
          if (cam.zoom < 2.0 && !isImportant) continue;

          const cx =
            info.count > 1 && cId !== '643'
              ? info.x / info.count
              : info.capital?.[0] ?? info.x / info.count;
          const cy =
            info.count > 1 && cId !== '643'
              ? info.y / info.count
              : info.capital?.[1] ?? info.y / info.count;
          if (!inView(cx, cy)) continue;

          ctx.save();
          const fScale = 4;
          const bigFont = labelFontSize * fScale;
          ctx.font = `800 ${bigFont}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';

          const labelText = (country.displayName || loc(country.name, langRef.current)).toUpperCase();
          const flagW = labelFontSize * 1.42;
          const flagH = labelFontSize * 0.94;
          const textW = ctx.measureText(labelText).width / fScale;
          const gapW = 3.6 / baseScale;
          const totalW = flagW + gapW + textW;
          const startX = cx - totalW * 0.5;
          const labelY = cy;

          const pad = 2.5 / baseScale;
          const bx1 = startX - pad;
          const by1 = labelY - flagH * 0.65 - pad;
          const bx2 = startX + totalW + pad;
          const by2 = labelY + flagH * 0.65 + pad;

          if (cId !== st.playerCountryId && overlapsPlaced(bx1, by1, bx2, by2)) {
            ctx.restore();
            continue;
          }
          placedBoxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });

          drawCanvasFlag(ctx, country.flag, startX, labelY - flagH * 0.5, flagW, flagH);

          ctx.translate(startX + flagW + gapW, labelY);
          ctx.scale(1 / fScale, 1 / fScale);
          ctx.lineWidth = Math.max(0.9, 2.4 / baseScale) * fScale;
          ctx.strokeStyle = 'rgba(5, 9, 20, 0.94)';
          ctx.strokeText(labelText, 0, 0);
          ctx.fillStyle = cId === st.playerCountryId ? '#FEF08A' : '#FFFFFF';
          ctx.fillText(labelText, 0, 0);
          ctx.restore();

          if (cam.zoom < 2.0 && overlay !== 'thermal') {
            const totalArmy = getExactCountryArmy(st, cId);
            if (totalArmy > 0) {
              const isMe = cId === st.playerCountryId;
              const isWar = st.countries[st.playerCountryId]?.atWarWith.includes(cId);
              const isAlly = st.countries[st.playerCountryId]?.allies.includes(cId);
              const isSpied = country.spiedUntil >= st.turn;
              const borderCol = isMe
                ? '#EAB308'
                : isWar
                ? '#EF4444'
                : isAlly
                ? '#10B981'
                : isSpied
                ? '#38BDF8'
                : 'rgba(203, 213, 225, 0.55)';
              const txtCol = isMe ? '#FDE68A' : '#F8FAFC';
              const cBox = drawRectangularArmyCounter(
                ctx,
                cx,
                labelY + flagH * 0.85,
                country.flag,
                formatCounterTroops(totalArmy),
                borderCol,
                txtCol,
                Math.max(3.6, labelFontSize * 0.72),
                baseScale,
              );
              placedBoxes.push(cBox);
            }
          }
        }
      }

      // 5. Capital Golden Crowns, Province Labels, °C Thermal Badges & Rectangular Counters
      if (cam.zoom >= 1.9) {
        const fontSize = Math.max(2.0, Math.min(7.8, 7.2 / Math.pow(cam.zoom, 0.84)));

        const sortedProvs = [...visibleProvs].sort((a, b) => {
          if (a.id === selId) return -1;
          if (b.id === selId) return 1;
          if (a.ownerId === st.playerCountryId && a.isCapital) return -1;
          if (b.ownerId === st.playerCountryId && b.isCapital) return 1;
          if (a.isCapital && !b.isCapital) return -1;
          if (b.isCapital && !a.isCapital) return 1;
          if (a.ownerId === st.playerCountryId && b.ownerId !== st.playerCountryId) return -1;
          if (b.ownerId === st.playerCountryId && a.ownerId !== st.playerCountryId) return 1;
          return getTotalUnits(b.units) - getTotalUnits(a.units);
        });

        for (const prov of sortedProvs) {
          const [cx, cy] = prov.centroid;
          const ownerCountry = st.countries[prov.ownerId];

          if (prov.isCapital) {
            const r = Math.max(1.4, 4.3 / baseScale);
            const baseStarY = cy - 3.6 / baseScale;
            const starShift = liftAbovePlaced(
              cx - r * 1.15,
              baseStarY - r * 1.15,
              cx + r * 1.15,
              baseStarY + r * 1.15,
              1.8 / baseScale,
            );
            const starY = baseStarY - starShift;
            placedBoxes.push({
              x1: cx - r * 1.1,
              y1: starY - r * 1.1,
              x2: cx + r * 1.1,
              y2: starY + r * 1.1,
            });
            ctx.save();
            ctx.fillStyle = '#FACC15';
            ctx.strokeStyle = '#050914';
            ctx.lineWidth = 1.1 / baseScale;
            ctx.beginPath();
            for (let k = 0; k < 5; k++) {
              const outerAngle = (k * 2 * Math.PI) / 5 - Math.PI / 2;
              const innerAngle = outerAngle + Math.PI / 5;
              const ox = cx + Math.cos(outerAngle) * r;
              const oy = starY + Math.sin(outerAngle) * r;
              const ix = cx + Math.cos(innerAngle) * (r * 0.46);
              const iy = starY + Math.sin(innerAngle) * (r * 0.46);
              if (k === 0) ctx.moveTo(ox, oy);
              else ctx.lineTo(ox, oy);
              ctx.lineTo(ix, iy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            if (cam.zoom >= 3.0 && prov.capitalCity) {
              ctx.font = `800 ${fontSize * 0.92}px "Plus Jakarta Sans", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const capTxt = `👑 ${prov.capitalCity}`;
              const cw = ctx.measureText(capTxt).width;
              const ch = fontSize * 1.05;
              const capY = starY - r - ch * 0.65;
              const cx1 = cx - cw * 0.5;
              const cy1 = capY - ch * 0.5;
              const isOwnCap = prov.ownerId === st.playerCountryId;
              if (isOwnCap || !overlapsPlaced(cx1, cy1, cx1 + cw, cy1 + ch)) {
                placedBoxes.push({ x1: cx1, y1: cy1, x2: cx1 + cw, y2: cy1 + ch });
                ctx.lineWidth = Math.max(0.6, 1.8 / baseScale);
                ctx.strokeStyle = 'rgba(5, 9, 20, 0.95)';
                ctx.strokeText(capTxt, cx, capY);
                ctx.fillStyle = '#FEF08A';
                ctx.fillText(capTxt, cx, capY);
              }
            }
            ctx.restore();
          } else if (prov.isRegionalCapital) {
            const sr = Math.max(1.2, 3.3 / baseScale);
            const baseRegStarY = cy - 3.2 / baseScale;
            const regShift = liftAbovePlaced(
              cx - sr * 1.15,
              baseRegStarY - sr * 1.15,
              cx + sr * 1.15,
              baseRegStarY + sr * 1.15,
              1.6 / baseScale,
            );
            const regStarY = baseRegStarY - regShift;
            ctx.save();
            ctx.fillStyle = '#38BDF8';
            ctx.strokeStyle = '#050914';
            ctx.lineWidth = 0.9 / baseScale;
            ctx.beginPath();
            for (let k = 0; k < 5; k++) {
              const outerAngle = (k * 2 * Math.PI) / 5 - Math.PI / 2;
              const innerAngle = outerAngle + Math.PI / 5;
              const ox = cx + Math.cos(outerAngle) * sr;
              const oy = regStarY + Math.sin(outerAngle) * sr;
              const ix = cx + Math.cos(innerAngle) * (sr * 0.45);
              const iy = regStarY + Math.sin(innerAngle) * (sr * 0.45);
              if (k === 0) ctx.moveTo(ox, oy);
              else ctx.lineTo(ox, oy);
              ctx.lineTo(ix, iy);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (cam.zoom >= 3.2 && prov.capitalCity) {
              ctx.font = `700 ${fontSize * 0.82}px "Plus Jakarta Sans", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const regLbl = `★ ${prov.capitalCity}`;
              const rw = ctx.measureText(regLbl).width;
              const rh = fontSize * 0.95;
              const ry = regStarY - sr - rh * 0.65;
              if (prov.id === selId || !overlapsPlaced(cx - rw * 0.5, ry - rh * 0.5, cx + rw * 0.5, ry + rh * 0.5)) {
                placedBoxes.push({ x1: cx - rw * 0.5, y1: ry - rh * 0.5, x2: cx + rw * 0.5, y2: ry + rh * 0.5 });
                ctx.lineWidth = Math.max(0.5, 1.5 / baseScale);
                ctx.strokeStyle = 'rgba(5, 9, 20, 0.94)';
                ctx.strokeText(regLbl, cx, ry);
                ctx.fillStyle = '#BAE6FD';
                ctx.fillText(regLbl, cx, ry);
              }
            }
            ctx.restore();
          } else if (cam.zoom >= 4.7) {
            const pbb = cachedPaths.provBBoxes.get(prov.id);
            const screenProvW = pbb ? (pbb.maxX - pbb.minX) * baseScale : 60;
            if (prov.id === selId || screenProvW >= 42) {
              ctx.font = `600 ${fontSize * 0.8}px "Plus Jakarta Sans", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const pw = ctx.measureText(prov.name).width;
              const ph = fontSize * 0.95;
              const pad = 3.2 / baseScale;
              const py = cy - 5.8 / baseScale;
              const px1 = cx - pw * 0.5 - pad;
              const py1 = py - ph * 0.5 - pad * 0.5;
              if (prov.id === selId || !overlapsPlaced(px1, py1, px1 + pw + pad * 2, py1 + ph + pad)) {
                placedBoxes.push({ x1: px1, y1: py1, x2: px1 + pw + pad * 2, y2: py1 + ph + pad });
                ctx.lineWidth = Math.max(0.5, 1.4 / baseScale);
                ctx.strokeStyle = 'rgba(5, 9, 20, 0.94)';
                ctx.strokeText(prov.name, cx, py);
                ctx.fillStyle = '#E2E8F0';
                ctx.fillText(prov.name, cx, py);
              }
            }
          }

          if (overlay === 'thermal') {
            const tC = Math.round(prov.temperatureC ?? 14);
            const tLabel = `${tC}°C`;
            const tFont = Math.max(2.3, fontSize * 0.92);
            ctx.font = `800 ${tFont}px "JetBrains Mono", monospace`;
            const tw = ctx.measureText(tLabel).width;
            const th = tFont * 1.2;
            const ty = cy + 3.5 / baseScale;
            if (prov.id === selId || !overlapsPlaced(cx - tw * 0.5, ty, cx + tw * 0.5, ty + th)) {
              placedBoxes.push({ x1: cx - tw * 0.5, y1: ty, x2: cx + tw * 0.5, y2: ty + th });
              ctx.lineWidth = Math.max(0.6, 1.6 / baseScale);
              ctx.strokeStyle = 'rgba(4, 8, 18, 0.96)';
              ctx.strokeText(tLabel, cx, ty + th * 0.5);
              ctx.fillStyle = tC <= -15 ? '#7DD3FC' : tC >= 38 ? '#FCA5A5' : '#FEF08A';
              ctx.fillText(tLabel, cx, ty + th * 0.5);
            }
            continue;
          }

          // Rectangular AoH3 Army Counters [Mini Flag | 14.2k]
          const troops = getTotalUnits(prov.units);
          const isPlayerProv = prov.ownerId === st.playerCountryId;
          const isAllyProv = st.countries[st.playerCountryId]?.allies.includes(prov.ownerId);
          const isWarProv = st.countries[st.playerCountryId]?.atWarWith.includes(prov.ownerId);
          const isSpied = Boolean(ownerCountry && ownerCountry.spiedUntil >= st.turn);
          const isRevealed = isSpectator || isPlayerProv || isAllyProv || isSpied;

          if (troops > 0 && ownerCountry) {
            const label =
              isRevealed || cam.zoom >= 2.5 ? formatCounterTroops(troops) : '?';
            const counterFont = Math.max(2.1, fontSize * 0.92);
            const estW = label.length * counterFont * 0.65 + counterFont * 1.6 + 7 / baseScale;
            const estH = counterFont * 1.45;
            const badgeY = cy + 3.8 / baseScale;
            const bx1 = cx - estW * 0.5;
            const bx2 = cx + estW * 0.5;

            if (prov.id === selId || !overlapsPlaced(bx1, badgeY, bx2, badgeY + estH)) {
              const borderCol = isPlayerProv
                ? '#EAB308'
                : isWarProv
                ? '#EF4444'
                : isAllyProv
                ? '#10B981'
                : isSpied
                ? '#38BDF8'
                : 'rgba(148, 163, 184, 0.6)';
              const textCol = isPlayerProv ? '#FDE68A' : '#F8FAFC';
              const box = drawRectangularArmyCounter(
                ctx,
                cx,
                badgeY,
                ownerCountry.flag,
                label,
                borderCol,
                textCol,
                counterFont,
                baseScale,
              );
              placedBoxes.push(box);
            }
          }

          // Tiny crisp building pip strip on zoomed provinces (all 16 buildings)
          if (prov.buildings.length > 0 && cam.zoom >= 3.2) {
            const iconSz = 4.6 / baseScale;
            const totalW = prov.buildings.length * (iconSz + 1.1 / baseScale);
            let bx = cx - totalW * 0.5;
            const by = cy - 1.4 / baseScale;
            for (const b of prov.buildings) {
              ctx.fillStyle =
                b === 'factory'
                  ? '#F59E0B'
                  : b === 'workshop'
                  ? '#FB923C'
                  : b === 'farm'
                  ? '#22C55E'
                  : b === 'barracks'
                  ? '#EF4444'
                  : b === 'armory'
                  ? '#F87171'
                  : b === 'port'
                  ? '#38BDF8'
                  : b === 'university'
                  ? '#818CF8'
                  : b === 'library'
                  ? '#2DD4BF'
                  : b === 'railway'
                  ? '#FACC15'
                  : b === 'coastal_defense'
                  ? '#22D3EE'
                  : b === 'airbase'
                  ? '#7DD3FC'
                  : b === 'nuclear_reactor'
                  ? '#A3E635'
                  : b === 'missile_silo'
                  ? '#F43F5E'
                  : b === 'spaceport'
                  ? '#F97316'
                  : b === 'castle'
                  ? '#C084FC'
                  : '#A855F7';
              ctx.fillRect(bx, by, iconSz, iconSz);
              ctx.strokeStyle = '#050914';
              ctx.lineWidth = 0.5 / baseScale;
              ctx.strokeRect(bx, by, iconSz, iconSz);
              bx += iconSz + 1.1 / baseScale;
            }
          }

          // Dynamic Country-Aware Covert Graffiti Tags on vandalized provinces
          if (prov.graffitiTag && cam.zoom >= 1.55) {
            const gFont = Math.max(2.6, fontSize * 0.85);
            ctx.save();
            ctx.translate(cx, cy - 8.5 / baseScale);
            ctx.rotate(-0.08);
            ctx.font = `900 ${gFont}px "JetBrains Mono", monospace`;
            const gText = `🎨 ${prov.graffitiTag.slogan}`;
            const gw = ctx.measureText(gText).width + 5 / baseScale;
            const gh = gFont * 1.3;
            ctx.fillStyle = 'rgba(131, 24, 67, 0.88)';
            ctx.strokeStyle = '#F472B6';
            ctx.lineWidth = 0.9 / baseScale;
            ctx.fillRect(-gw * 0.5, -gh * 0.5, gw, gh);
            ctx.strokeRect(-gw * 0.5, -gh * 0.5, gw, gh);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FDF2F8';
            ctx.fillText(gText, 0, 0);
            ctx.restore();
          }
        }
      }

      // 6. Real-Time Curved Quadratic Bezier Battle Plans, Rail Trains & Naval Fleets
      const pulse = (now % 1200) / 1200;
      for (const order of st.orders) {
        const from = st.provinces[order.fromProvinceId];
        const to = st.provinces[order.toProvinceId];
        if (!from || !to) continue;
        const [x1, y1] = from.centroid;
        const [x2, y2] = to.centroid;
        if (!inView(x1, y1) && !inView(x2, y2)) continue;

        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const perpX = -dy / len;
        const perpY = dx / len;
        const arcOffset = Math.min(28 / baseScale, len * 0.22);
        const ctrlX = (x1 + x2) * 0.5 + perpX * arcOffset;
        const ctrlY = (y1 + y2) * 0.5 + perpY * arcOffset;

        const endDx = x2 - ctrlX;
        const endDy = y2 - ctrlY;
        const endLen = Math.hypot(endDx, endDy) || 1;
        const ux = endDx / endLen;
        const uy = endDy / endLen;

        const color = order.isRail
          ? '#FACC15'
          : order.isAttack
          ? '#EF4444'
          : order.isNaval
          ? '#38BDF8'
          : '#10B981';

        ctx.save();
        ctx.strokeStyle = 'rgba(5, 9, 20, 0.92)';
        ctx.lineWidth = 4.8 / baseScale;
        ctx.setLineDash(order.isNaval ? [5 / baseScale, 4 / baseScale] : []);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
        ctx.stroke();

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4 / baseScale;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        const headSize = 8.5 / baseScale;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - ux * headSize - uy * headSize * 0.55,
          y2 - uy * headSize + ux * headSize * 0.55,
        );
        ctx.lineTo(
          x2 - ux * headSize + uy * headSize * 0.55,
          y2 - uy * headSize - ux * headSize * 0.55,
        );
        ctx.closePath();
        ctx.fill();

        const frac = Math.max(0.06, Math.min(0.95, order.progress || pulse * 0.5));
        const invF = 1 - frac;
        const mx = invF * invF * x1 + 2 * invF * frac * ctrlX + frac * frac * x2;
        const my = invF * invF * y1 + 2 * invF * frac * ctrlY + frac * frac * y2;
        const tanX = 2 * invF * (ctrlX - x1) + 2 * frac * (x2 - ctrlX);
        const tanY = 2 * invF * (ctrlY - y1) + 2 * frac * (y2 - ctrlY);
        const angle = Math.atan2(tanY, tanX);
        const tokenSz = 7.6 / baseScale;

        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(angle);
        if (order.isRail) {
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#050914';
          ctx.lineWidth = 1.1 / baseScale;
          ctx.fillRect(-tokenSz * 1.1, -tokenSz * 0.42, tokenSz * 2.1, tokenSz * 0.84);
          ctx.strokeRect(-tokenSz * 1.1, -tokenSz * 0.42, tokenSz * 2.1, tokenSz * 0.84);
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(-tokenSz * 0.55, -tokenSz * 0.24, tokenSz * 0.9, tokenSz * 0.48);
        } else if (order.isNaval) {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
          ctx.lineWidth = 1.4 / baseScale;
          ctx.beginPath();
          ctx.moveTo(-tokenSz * 1.4, -tokenSz * 0.55);
          ctx.lineTo(-tokenSz * 0.2, 0);
          ctx.lineTo(-tokenSz * 1.4, tokenSz * 0.55);
          ctx.stroke();

          ctx.fillStyle = '#E0F2FE';
          ctx.strokeStyle = '#050914';
          ctx.lineWidth = 1.1 / baseScale;
          ctx.beginPath();
          ctx.moveTo(tokenSz * 1.15, 0);
          ctx.lineTo(-tokenSz * 0.8, -tokenSz * 0.5);
          ctx.lineTo(-tokenSz * 0.5, 0);
          ctx.lineTo(-tokenSz * 0.8, tokenSz * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = order.isAttack ? '#FCA5A5' : '#A7F3D0';
          ctx.strokeStyle = '#050914';
          ctx.lineWidth = 1.2 / baseScale;
          ctx.beginPath();
          ctx.arc(0, 0, tokenSz * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(tokenSz * 0.9, 0);
          ctx.lineTo(-tokenSz * 0.25, -tokenSz * 0.45);
          ctx.lineTo(-tokenSz * 0.25, tokenSz * 0.45);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        const ordCountry = st.countries[order.countryId];
        const ordTroops = getTotalUnits(order.units);
        if (ordCountry && ordTroops > 0) {
          drawRectangularArmyCounter(
            ctx,
            mx,
            my + 7.5 / baseScale,
            ordCountry.flag,
            formatCounterTroops(ordTroops),
            order.isRail ? '#FACC15' : order.isAttack ? '#EF4444' : '#EAB308',
            '#FFFFFF',
            Math.max(2.6, 5.2 / Math.pow(cam.zoom, 0.78)),
            baseScale,
          );
        }
        ctx.restore();
      }

      // 6a. Brush Select Battle Plan Trail
      if (brushTrailRef.current.length >= 2) {
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3.2 / baseScale;
        ctx.setLineDash([5 / baseScale, 4 / baseScale]);
        ctx.beginPath();
        brushTrailRef.current.forEach((pid, idx) => {
          const bp = st.provinces[pid];
          if (!bp) return;
          if (idx === 0) ctx.moveTo(bp.centroid[0], bp.centroid[1]);
          else ctx.lineTo(bp.centroid[0], bp.centroid[1]);
        });
        ctx.stroke();
        ctx.restore();
      }

      // 6b. Active Maritime Water Alerts
      for (const alert of st.waterAlerts) {
        const [wx, wy] = alert.centroid;
        if (!inView(wx, wy)) continue;
        const stormPhase = (now * 0.0022) % (Math.PI * 2);
        const r = (24 + 6 * Math.sin(now * 0.004)) / Math.sqrt(cam.zoom);
        ctx.save();
        ctx.translate(wx, wy);
        ctx.strokeStyle =
          alert.severity === 'storm' ? 'rgba(56, 189, 248, 0.72)' : 'rgba(34, 211, 238, 0.65)';
        ctx.lineWidth = 1.8 / baseScale;
        ctx.beginPath();
        ctx.arc(0, 0, r, stormPhase, stormPhase + Math.PI * 1.35);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, -stormPhase, -stormPhase + Math.PI * 1.25);
        ctx.stroke();
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6c. Orbital Spy Satellites (Sapphire Orbit & Radar Cone)
      for (const sat of activeSats) {
        const [tx, ty] = sat.centroid;
        if (!inView(tx, ty)) continue;
        const orbitAng = now * 0.0018;
        const orbitR = 24 / baseScale;
        const sx = tx + Math.cos(orbitAng) * orbitR;
        const sy = ty - 14 / baseScale + Math.sin(orbitAng) * orbitR * 0.42;

        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx - 16 / baseScale, ty);
        ctx.lineTo(tx + 16 / baseScale, ty);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 0.9 / baseScale;
        ctx.beginPath();
        ctx.ellipse(tx, ty - 14 / baseScale, orbitR, orbitR * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Satellite solar wing body
        const sz = 4.2 / baseScale;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(sx - sz * 1.8, sy - sz * 0.35, sz * 1.1, sz * 0.7);
        ctx.fillRect(sx + sz * 0.7, sy - sz * 0.35, sz * 1.1, sz * 0.7);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
        ctx.restore();
      }

      // 6d. Ballistic & Nuclear Missile Trajectories
      for (const m of activeMissiles) {
        const age = Math.min(1, (nowMs - m.createdAt) / 3600);
        const [fx, fy] = m.fromCentroid;
        const [tx, ty] = m.toCentroid;
        const midX = (fx + tx) * 0.5;
        const midY = (fy + ty) * 0.5 - Math.max(40, Math.hypot(tx - fx, ty - fy) * 0.38);
        const flightT = Math.min(1, age * 1.45);
        const invT = 1 - flightT;
        const curX = invT * invT * fx + 2 * invT * flightT * midX + flightT * flightT * tx;
        const curY = invT * invT * fy + 2 * invT * flightT * midY + flightT * flightT * ty;

        ctx.save();
        ctx.strokeStyle = m.isNuclear
          ? `rgba(251, 146, 60, ${1 - age * 0.65})`
          : `rgba(244, 63, 94, ${1 - age * 0.65})`;
        ctx.lineWidth = (m.isNuclear ? 3 : 2) / baseScale;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(midX, midY, curX, curY);
        ctx.stroke();

        if (flightT < 1) {
          ctx.fillStyle = m.isNuclear ? '#FDE047' : '#FDA4AF';
          ctx.beginPath();
          ctx.arc(curX, curY, 4.5 / baseScale, 0, Math.PI * 2);
          ctx.fill();
        } else if (m.intercepted) {
          const sr = (18 + age * 16) / baseScale;
          ctx.strokeStyle = `rgba(34, 211, 238, ${1 - age * 0.8})`;
          ctx.lineWidth = 2.4 / baseScale;
          ctx.beginPath();
          ctx.arc(tx, ty, sr, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          const er = ((m.isNuclear ? 34 : 18) * (0.4 + age * 0.8)) / baseScale;
          ctx.fillStyle = m.isNuclear
            ? `rgba(249, 115, 22, ${0.45 * (1 - age)})`
            : `rgba(239, 68, 68, ${0.38 * (1 - age)})`;
          ctx.beginPath();
          ctx.arc(tx, ty, er, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6e. Auto-Pilot 5-Second Strategic Airlift Vectors
      for (const al of activeAirlifts) {
        const age = Math.min(1, (nowMs - al.createdAt) / 4200);
        const [fx, fy] = al.fromCentroid;
        const [tx, ty] = al.toCentroid;
        const dist = Math.hypot(tx - fx, ty - fy);
        const midX = (fx + tx) * 0.5;
        const midY = (fy + ty) * 0.5 - Math.max(24, dist * 0.28);
        const flightT = Math.min(1, age * 1.45);
        const invT = 1 - flightT;
        const px = invT * invT * fx + 2 * invT * flightT * midX + flightT * flightT * tx;
        const py = invT * invT * fy + 2 * invT * flightT * midY + flightT * flightT * ty;

        ctx.save();
        ctx.setLineDash([4.5 / baseScale, 4.5 / baseScale]);
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.85 * (1 - age * 0.6)})`;
        ctx.lineWidth = 2.0 / baseScale;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(midX, midY, tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        if (flightT < 1) {
          const dxdt = 2 * invT * (midX - fx) + 2 * flightT * (tx - midX);
          const dydt = 2 * invT * (midY - fy) + 2 * flightT * (ty - midY);
          const ang = Math.atan2(dydt, dxdt);
          const js = 9.5 / baseScale;

          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = '#22D3EE';
          ctx.strokeStyle = '#050914';
          ctx.lineWidth = 1.1 / baseScale;
          ctx.beginPath();
          ctx.moveTo(js * 1.15, 0);
          ctx.lineTo(-js * 0.2, -js * 0.9);
          ctx.lineTo(-js * 0.5, -js * 0.22);
          ctx.lineTo(-js * 0.95, -js * 0.42);
          ctx.lineTo(-js * 0.75, 0);
          ctx.lineTo(-js * 0.95, js * 0.42);
          ctx.lineTo(-js * 0.5, js * 0.22);
          ctx.lineTo(-js * 0.2, js * 0.9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7. Battle Clash Animation
      for (const battle of battlesRef.current) {
        const [bx, by] = battle.centroid;
        if (!inView(bx, by)) continue;
        const ringPhase = (now % 900) / 900;
        const ringRadius = (14 + ringPhase * 28) / baseScale;
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.75 * (1 - ringPhase)})`;
        ctx.lineWidth = 2.2 / baseScale;
        ctx.beginPath();
        ctx.arc(bx, by, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawArmoredBattleClash(ctx, bx, by, battle, now, baseScale);
      }

      // 7a. Expanding Map Event Pulses
      for (const pulseItem of activePulses) {
        const [px, py] = pulseItem.centroid;
        if (!inView(px, py)) continue;
        const age = Math.min(1, (nowMs - pulseItem.createdAt) / 4200);
        const alpha = Math.max(0, 1 - age);
        const rgb =
          pulseItem.kind === 'recruit'
            ? '16, 185, 129'
            : pulseItem.kind === 'airlift'
            ? '34, 211, 238'
            : pulseItem.kind === 'climate'
            ? '251, 146, 60'
            : pulseItem.kind === 'nuclear'
            ? '249, 115, 22'
            : pulseItem.kind === 'comeback'
            ? '250, 204, 21'
            : pulseItem.kind === 'graffiti'
            ? '236, 72, 153'
            : '244, 63, 94';

        const r1 = (10 + age * 46) / baseScale;
        const r2 = (4 + ((age * 1.45) % 1) * 32) / baseScale;

        ctx.save();
        ctx.fillStyle = `rgba(${rgb}, ${alpha * 0.16})`;
        ctx.beginPath();
        ctx.arc(px, py, r1 * 0.55, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.92})`;
        ctx.lineWidth = 2.3 / baseScale;
        ctx.beginPath();
        ctx.arc(px, py, r1, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.65})`;
        ctx.lineWidth = 1.4 / baseScale;
        ctx.beginPath();
        ctx.arc(px, py, r2, 0, Math.PI * 2);
        ctx.stroke();

        if (pulseItem.label && cam.zoom >= 1.5) {
          const pFont = Math.max(3.2, 7.6 / Math.pow(cam.zoom, 0.75));
          ctx.font = `800 ${pFont}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          const ly = py - (10 + age * 14) / baseScale;
          ctx.lineWidth = Math.max(0.7, 1.8 / baseScale);
          ctx.strokeStyle = `rgba(4, 8, 18, ${alpha * 0.95})`;
          ctx.strokeText(pulseItem.label, px, ly);
          ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
          ctx.fillText(pulseItem.label, px, ly);
        }
        ctx.restore();
      }

      // 7b. Interactive Major City Pins
      cityHitBoxesRef.current = [];
      if (cam.zoom >= 2.1) {
        const hoveredCity = hoveredCityIdRef.current;
        const pinFont = Math.max(2.1, Math.min(7.2, 6.2 / Math.pow(cam.zoom, 0.8)));
        const r = Math.max(1.5, 4.4 / baseScale);
        for (const item of projectedCities) {
          if (!inView(item.wx, item.wy)) continue;
          const isHovered = item.city.id === hoveredCity;
          const pinX = item.wx;
          const pinY = item.wy;

          cityHitBoxesRef.current.push({
            id: item.city.id,
            wx: pinX,
            wy: pinY,
            radius: Math.max(4.5, 10.5 / baseScale),
          });

          ctx.save();
          ctx.strokeStyle = isHovered ? '#FDE047' : 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = (isHovered ? 1.5 : 0.95) / baseScale;
          ctx.beginPath();
          ctx.arc(pinX, pinY, r * (isHovered ? 1.45 : 1.15), 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = isHovered ? '#EAB308' : '#0EA5E9';
          ctx.strokeStyle = '#050914';
          ctx.lineWidth = 0.8 / baseScale;
          ctx.beginPath();
          ctx.moveTo(pinX, pinY - r * 0.82);
          ctx.lineTo(pinX + r * 0.82, pinY);
          ctx.lineTo(pinX, pinY + r * 0.82);
          ctx.lineTo(pinX - r * 0.82, pinY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          if (cam.zoom >= 2.8 || isHovered) {
            ctx.font = `700 ${pinFont * 0.82}px "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            const cityLabel = item.city.city;
            ctx.lineWidth = Math.max(0.5, 1.4 / baseScale);
            ctx.strokeStyle = 'rgba(5, 9, 20, 0.96)';
            ctx.strokeText(cityLabel, pinX, pinY + r * 1.15);
            ctx.fillStyle = isHovered ? '#FDE047' : '#BAE6FD';
            ctx.fillText(cityLabel, pinX, pinY + r * 1.15);
          }
          ctx.restore();
        }
      }

      // 7c. V8 Animated Supply Convoys, Orbital Meteor / Mega-Bomb Shockwaves & AI Speech Bubbles
      for (const conv of activeConvoys) {
        const [fx, fy] = conv.fromCentroid;
        const [tx, ty] = conv.toCentroid;
        if (!inView(fx, fy) && !inView(tx, ty)) continue;
        const age = Math.min(1, (nowMs - conv.createdAt) / 9000);
        const phase = (now * 0.00055) % 1;
        const cx = fx + (tx - fx) * phase;
        const cy = fy + (ty - fy) * phase;
        ctx.save();
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.85 * (1 - age * 0.45)})`;
        ctx.lineWidth = 2.4 / baseScale;
        ctx.setLineDash([5 / baseScale, 4 / baseScale]);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.8 / baseScale, 0, Math.PI * 2);
        ctx.fill();
        const cFont = Math.max(3.2, 7.2 / Math.pow(cam.zoom, 0.75));
        ctx.font = `800 ${cFont}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(conv.label, cx, cy - 8 / baseScale);
        ctx.restore();
      }

      for (const exp of activeExplosions) {
        const [ex, ey] = exp.centroid;
        if (!inView(ex, ey)) continue;
        const age = Math.min(1, (nowMs - exp.createdAt) / 6500);
        const alpha = Math.max(0, 1 - age);
        const isMega = exp.kind === 'mega_bomb';
        const r = ((isMega ? 30 : 18) + age * (isMega ? 68 : 42)) / baseScale;
        ctx.save();
        ctx.fillStyle = isMega
          ? `rgba(192, 132, 252, ${alpha * 0.34})`
          : `rgba(249, 115, 22, ${alpha * 0.34})`;
        ctx.beginPath();
        ctx.arc(ex, ey, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isMega
          ? `rgba(244, 63, 94, ${alpha * 0.95})`
          : `rgba(251, 146, 60, ${alpha * 0.95})`;
        ctx.lineWidth = 3 / baseScale;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.stroke();
        const eFont = Math.max(3.5, 8.2 / Math.pow(cam.zoom, 0.75));
        ctx.font = `900 ${eFont}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
        ctx.fillText(exp.label, ex, ey - r - 4 / baseScale);
        ctx.restore();
      }

      for (const bbl of activeBubbles) {
        const [bx, by] = bbl.centroid;
        if (!inView(bx, by)) continue;
        const age = Math.min(1, (nowMs - bbl.createdAt) / 8500);
        const alpha = age > 0.8 ? (1 - age) * 5 : 1;
        const bFont = Math.max(3.0, 7.0 / Math.pow(cam.zoom, 0.76));
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.font = `700 ${bFont}px "Plus Jakarta Sans", sans-serif`;
        const tw = ctx.measureText(bbl.text).width;
        const padX = 5 / baseScale;
        const padY = 3 / baseScale;
        const boxW = tw + padX * 2;
        const boxH = bFont * 1.45 + padY * 2;
        const rx = bx - boxW * 0.5;
        const ry = by - 22 / baseScale - boxH;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 1.1 / baseScale;
        ctx.fillRect(rx, ry, boxW, boxH);
        ctx.strokeRect(rx, ry, boxW, boxH);
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bbl.text, bx, ry + boxH * 0.52);
        ctx.restore();
      }

      ctx.restore();

      // 8. Ultra Weather Screen-Space Particles
      if (activeTier === 'ultra') {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const centerProv = selId ? st.provinces[selId] : st.provinces['616_p0'];
        const viewWeather = centerProv?.weather ?? (st.season === 'winter' ? 'snow' : 'sunny');
        const tSec = now * 0.001;

        if (viewWeather === 'snow' || viewWeather === 'rain') {
          const isSnow = viewWeather === 'snow';
          ctx.fillStyle = isSnow ? 'rgba(241, 245, 249, 0.52)' : 'rgba(125, 211, 252, 0.38)';
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            const p = PARTICLE_SEED[i];
            const px =
              ((p.xFrac * width + tSec * (isSnow ? 18 : 34) * p.speed) % width + width) % width;
            const py =
              ((p.yFrac * height + tSec * (isSnow ? 42 : 185) * p.speed) % height + height) %
              height;
            if (isSnow) {
              ctx.fillRect(px, py, p.size, p.size);
            } else {
              ctx.fillRect(px, py, 1.2, 9);
            }
          }
        }
        ctx.restore();
      }
      lastAnimDrawEnd = performance.now();
      lastDrawDuration = lastAnimDrawEnd - frameStartPerf;
    };

    animId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [cachedPaths, mapData, terrainPattern, perfMode, onLowFpsDetected, fpsDomRef, projectedCities, projectedStraits]);

  const screenToWorld = (clientX: number, clientY: number): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = camRef.current;
    const baseScale = Math.min(rect.width / WORLD_WIDTH, rect.height / WORLD_HEIGHT) * cam.zoom;
    const wx = (sx - rect.width * 0.5) / baseScale + cam.x;
    const wy = (sy - rect.height * 0.5) / baseScale + cam.y;
    return [wx, wy];
  };

  const hitTestProvince = (wx: number, wy: number): string | null => {
    const stNow = stateRef.current;
    if (stNow.scenarioId === 'planetary_worlds') {
      for (const node of SOLAR_PLANET_NODES) {
        if (Math.hypot(wx - node.wx, wy - node.wy) <= node.radius * 1.35) {
          const allProvs = Object.values(stNow.provinces);
          const matchOwned =
            allProvs.find((p) => p.ownerId === node.blocCountryId && p.isCapital) ??
            allProvs.find((p) => p.ownerId === node.blocCountryId) ??
            allProvs.find((p) => p.originalCountryId === node.blocCountryId);
          if (matchOwned) return matchOwned.id;
        }
      }
      return null;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return null;

    // Check dynamic sandbox provinces first
    for (const prov of Object.values(stNow.provinces)) {
      if (!prov.sandboxPolygon || prov.sandboxPolygon.length < 3) continue;
      if (Math.hypot(wx - prov.centroid[0], wy - prov.centroid[1]) <= 24) {
        return prov.id;
      }
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const geom of mapData.provinces) {
      const bb = cachedPaths.provBBoxes.get(geom.id);
      if (!bb || wx < bb.minX || wx > bb.maxX || wy < bb.minY || wy > bb.maxY) continue;
      const path = cachedPaths.provPaths.get(geom.id);
      if (path && ctx.isPointInPath(path, wx, wy)) {
        ctx.restore();
        return geom.id;
      }
    }
    ctx.restore();
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (brushModeRef.current && onBrushQueueMove) {
      const pt = screenToWorld(e.clientX, e.clientY);
      const hit = pt ? hitTestProvince(pt[0], pt[1]) : null;
      brushTrailRef.current = hit ? [hit] : [];
      brushQueuedPairsRef.current.clear();
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        camX: camRef.current.x,
        camY: camRef.current.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      dirtyRef.current = true;
      return;
    }

    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camX: camRef.current.x,
      camY: camRef.current.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (drag.active && brushModeRef.current && onBrushQueueMove) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        drag.moved = true;
      }
      const pt = screenToWorld(e.clientX, e.clientY);
      if (pt) {
        const hit = hitTestProvince(pt[0], pt[1]);
        if (hit) {
          const trail = brushTrailRef.current;
          const prev = trail[trail.length - 1];
          if (!prev) {
            trail.push(hit);
          } else if (prev !== hit) {
            const prevProv = stateRef.current.provinces[prev];
            if (
              prevProv &&
              prevProv.ownerId === stateRef.current.playerCountryId &&
              (prevProv.neighbors.includes(hit) || prevProv.seaNeighbors.includes(hit))
            ) {
              const pairKey = `${prev}->${hit}`;
              if (!brushQueuedPairsRef.current.has(pairKey)) {
                brushQueuedPairsRef.current.add(pairKey);
                onBrushQueueMove(prev, hit);
              }
            }
            trail.push(hit);
          }
          dirtyRef.current = true;
        }
      }
      return;
    }

    if (drag.active) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        drag.moved = true;
      }
      if (drag.moved && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const baseScale =
          Math.min(rect.width / WORLD_WIDTH, rect.height / WORLD_HEIGHT) * camRef.current.zoom;
        camRef.current = {
          ...camRef.current,
          x: Math.max(0, Math.min(WORLD_WIDTH, drag.camX - dx / baseScale)),
          y: Math.max(0, Math.min(WORLD_HEIGHT, drag.camY - dy / baseScale)),
        };
        dirtyRef.current = true;
      }
      return;
    }

    const pt = screenToWorld(e.clientX, e.clientY);
    if (!pt) return;
    let hitCity: string | null = null;
    if (camRef.current.zoom >= 2.1) {
      for (const cHit of cityHitBoxesRef.current) {
        if (Math.hypot(pt[0] - cHit.wx, pt[1] - cHit.wy) <= cHit.radius * 1.35) {
          hitCity = cHit.id;
          break;
        }
      }
    }
    if (hitCity !== hoveredCityIdRef.current) {
      hoveredCityIdRef.current = hitCity;
      dirtyRef.current = true;
    }
    const hit = hitTestProvince(pt[0], pt[1]);
    if (hit !== hoveredIdRef.current) {
      hoveredIdRef.current = hit;
      dirtyRef.current = true;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    drag.active = false;
    if (brushModeRef.current && drag.moved) {
      brushTrailRef.current = [];
      dirtyRef.current = true;
      return;
    }
    brushTrailRef.current = [];
    if (!drag.moved) {
      const pt = screenToWorld(e.clientX, e.clientY);
      if (pt) {
        if (overlayRef.current === 'logistics' && onToggleStraitBlockade) {
          for (const sHit of straitHitBoxesRef.current) {
            if (Math.hypot(pt[0] - sHit.wx, pt[1] - sHit.wy) <= sHit.radius * 1.5) {
              onToggleStraitBlockade(sHit.id);
              return;
            }
          }
        }
        // Single click ALWAYS selects the province beneath the pointer (city recon opens on double-click)
        const hit = hitTestProvince(pt[0], pt[1]);
        if (hit) {
          onSelectProvince(hit);
        }
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (!onSelectCity || camRef.current.zoom < 2.1) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    if (!pt) return;
    for (const cHit of cityHitBoxesRef.current) {
      if (Math.hypot(pt[0] - cHit.wx, pt[1] - cHit.wy) <= cHit.radius * 1.6) {
        onSelectCity(cHit.id);
        return;
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    const nextZoom = Math.max(0.42, Math.min(22, camRef.current.zoom * factor));
    const ptBefore = screenToWorld(e.clientX, e.clientY);
    camRef.current = { ...camRef.current, zoom: nextZoom };
    if (ptBefore && canvasRef.current) {
      const ptAfter = screenToWorld(e.clientX, e.clientY);
      if (ptAfter) {
        camRef.current.x = Math.max(
          0,
          Math.min(WORLD_WIDTH, camRef.current.x + (ptBefore[0] - ptAfter[0])),
        );
        camRef.current.y = Math.max(
          0,
          Math.min(WORLD_HEIGHT, camRef.current.y + (ptBefore[1] - ptAfter[1])),
        );
      }
    }
    dirtyRef.current = true;
  };

  const adjustZoom = (mult: number) => {
    camRef.current = {
      ...camRef.current,
      zoom: Math.max(0.42, Math.min(22, camRef.current.zoom * mult)),
    };
    dirtyRef.current = true;
  };

  const resetWorldView = () => {
    camRef.current =
      state.scenarioId === 'planetary_worlds'
        ? { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.49, zoom: 1.06 }
        : { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.45, zoom: 1.0 };
    dirtyRef.current = true;
  };

  const centerOnCapital = () => {
    if (state.scenarioId === 'planetary_worlds') {
      const node = SOLAR_PLANET_NODES.find((n) => n.blocCountryId === state.playerCountryId) ?? SOLAR_PLANET_NODES[0];
      camRef.current = { x: node.wx, y: node.wy, zoom: 2.0 };
      dirtyRef.current = true;
      return;
    }
    const cap =
      Object.values(state.provinces).find((p) => p.ownerId === state.playerCountryId && p.isCapital) ??
      Object.values(state.provinces).find((p) => p.ownerId === state.playerCountryId) ??
      state.provinces['616_p0'];
    if (cap) {
      camRef.current = { x: cap.centroid[0], y: cap.centroid[1], zoom: 5.5 };
      dirtyRef.current = true;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-[#0b0e14] select-none">
      <canvas
        ref={canvasRef}
        data-testid="world-map-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      {!fpsDomRef && <span ref={localFpsRef} className="sr-only">60 FPS</span>}

      {/* Right-Edge Compact Camera & Zoom Cluster */}
      <div className="pointer-events-auto absolute top-16 md:top-4 right-2.5 md:right-3 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => adjustZoom(1.4)}
          aria-label={lang === 'en' ? 'Zoom in map' : 'Przybliż mapę'}
          className="h-8 w-8 flex items-center justify-center rounded-lg border aoh-hud-panel text-slate-200 hover:border-amber-400/70 hover:text-white cursor-pointer"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(0.72)}
          aria-label={lang === 'en' ? 'Zoom out map' : 'Oddal mapę'}
          className="h-8 w-8 flex items-center justify-center rounded-lg border aoh-hud-panel text-slate-200 hover:border-amber-400/70 hover:text-white cursor-pointer"
        >
          <Minus size={15} />
        </button>
        <button
          type="button"
          onClick={centerOnCapital}
          aria-label={lang === 'en' ? 'Center on your capital' : 'Wyśrodkuj na swoim kraju'}
          title={lang === 'en' ? 'Center on capital' : 'Wyśrodkuj na stolicy'}
          className="h-8 w-8 flex items-center justify-center rounded-lg border aoh-hud-panel text-amber-400 hover:border-amber-400 cursor-pointer"
        >
          <Crosshair size={14} />
        </button>
        <button
          type="button"
          onClick={resetWorldView}
          aria-label={lang === 'en' ? 'Reset world view' : 'Widok całego świata'}
          title={lang === 'en' ? 'Whole world view' : 'Cały świat'}
          className="h-8 w-8 flex items-center justify-center rounded-lg border aoh-hud-panel text-sky-400 hover:border-sky-400 cursor-pointer"
        >
          <Maximize2 size={14} />
        </button>
        {onToggleBrushSelect && state.gameMode === 'player' && (
          <button
            type="button"
            data-testid="brush-select-btn"
            onClick={onToggleBrushSelect}
            aria-label="Brush Select Route Planning"
            title="Brush Select Route Planning (Drag across borders)"
            className={`h-8 w-8 flex items-center justify-center rounded-lg border cursor-pointer transition-colors ${
              brushSelectMode
                ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.5)]'
                : 'aoh-hud-panel text-amber-300 hover:border-amber-400'
            }`}
          >
            <Brush size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
