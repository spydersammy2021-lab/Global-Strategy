import type { ProvinceState, SeasonId, WaterAlert, WeatherKind } from './types';

export interface WeatherEffectSpec {
  id: WeatherKind;
  defenseMult: number;
  armorAirAttackMult: number;
  farmIncomeMult: number;
  marchCostExtra: number;
}

export const WEATHER_EFFECTS: Record<WeatherKind, WeatherEffectSpec> = {
  sunny: {
    id: 'sunny',
    defenseMult: 1.0,
    armorAirAttackMult: 1.0,
    farmIncomeMult: 1.1,
    marchCostExtra: 0,
  },
  rain: {
    id: 'rain',
    defenseMult: 1.05,
    armorAirAttackMult: 0.85,
    farmIncomeMult: 1.15,
    marchCostExtra: 1,
  },
  snow: {
    id: 'snow',
    defenseMult: 1.25,
    armorAirAttackMult: 0.88,
    farmIncomeMult: 0.85,
    marchCostExtra: 1,
  },
  fog: {
    id: 'fog',
    defenseMult: 1.12,
    armorAirAttackMult: 0.9,
    farmIncomeMult: 1.0,
    marchCostExtra: 0,
  },
};

export function getSeasonFromMonth(monthIndex: number): SeasonId {
  const m = ((monthIndex % 12) + 12) % 12;
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export function computeProvinceWeather(
  centroid: [number, number],
  season: SeasonId,
  turn: number,
  seedIndex: number,
): WeatherKind {
  // Map y ~ 0..1200 -> latitude approximation (equator ~620)
  const distFromEquator = Math.abs(centroid[1] - 620) / 580;
  const roll = Math.abs(Math.sin(turn * 1.7 + seedIndex * 0.91 + centroid[0] * 0.013));

  if (distFromEquator > 0.72) {
    return roll > 0.35 ? 'snow' : 'fog';
  }
  if (season === 'winter') {
    if (distFromEquator > 0.32 && roll > 0.35) return 'snow';
    if (roll > 0.7) return 'fog';
    return roll > 0.45 ? 'rain' : 'sunny';
  }
  if (season === 'autumn') {
    if (roll > 0.68) return 'rain';
    if (roll > 0.48) return 'fog';
    return 'sunny';
  }
  if (season === 'spring') {
    if (roll > 0.72) return 'rain';
    return 'sunny';
  }
  // Summer
  if (roll > 0.84) return 'rain';
  if (roll > 0.75) return 'fog';
  return 'sunny';
}

export function computeProvinceTemperatureC(params: {
  centroid: [number, number];
  season: SeasonId;
  weather: WeatherKind;
  globalWarmingIndex: number;
  nuclearWinterLevel: number;
  provSeedIndex: number;
  totalDays: number;
}): number {
  const { centroid, season, weather, globalWarmingIndex, nuclearWinterLevel, provSeedIndex, totalDays } = params;
  // Project Y (36..1164) into approximate latitude (-75 to +80)
  const latApprox = Math.max(-75, Math.min(82, 82 - (centroid[1] / 1200) * 155));
  const absLat = Math.abs(latApprox);

  let baseC = 29 - absLat * 0.56;
  const isNorth = latApprox >= 0;
  const seasonShift =
    season === 'summer'
      ? isNorth ? 8 : -7
      : season === 'winter'
      ? isNorth ? -11 : 7
      : season === 'spring'
      ? 1
      : -1;
  baseC += seasonShift;

  if (weather === 'snow') baseC -= 7;
  else if (weather === 'rain') baseC -= 2;
  else if (weather === 'sunny') baseC += 2;

  baseC += (globalWarmingIndex - 20) * 0.08;
  baseC -= nuclearWinterLevel * 0.35;
  baseC += Math.sin(provSeedIndex * 1.3 + totalDays * 0.05) * 1.6;

  return Math.round(Math.max(-48, Math.min(48, baseC)));
}

export function getExtremeClimateAttrition(
  tempC: number,
  logisticsLevel: number,
  hasImmunity: boolean,
): { isExtreme: boolean; attritionRate: number; combatMult: number; label: string } {
  if (hasImmunity) {
    return { isExtreme: false, attritionRate: 0, combatMult: 1.0, label: 'Immune' };
  }
  const isFreezing = tempC <= -15;
  const isScorching = tempC >= 36;
  if (!isFreezing && !isScorching) {
    return { isExtreme: false, attritionRate: 0, combatMult: 1.0, label: 'Temperate' };
  }
  if (logisticsLevel >= 1) {
    return {
      isExtreme: true,
      attritionRate: 0,
      combatMult: 0.96,
      label: isFreezing ? 'Polar Logistics Shielded' : 'Desert Logistics Shielded',
    };
  }
  return {
    isExtreme: true,
    attritionRate: isFreezing ? 0.06 : 0.05,
    combatMult: isFreezing ? 0.84 : 0.87,
    label: isFreezing ? 'Extreme Frost Attrition' : 'Extreme Heat Attrition',
  };
}

export function temperatureToHex(tempC: number): string {
  if (tempC <= -18) return '#1D4ED8';
  if (tempC <= -4) return '#2563EB';
  if (tempC <= 8) return '#0EA5E9';
  if (tempC <= 18) return '#10B981';
  if (tempC <= 26) return '#F59E0B';
  if (tempC <= 34) return '#EA580C';
  return '#DC2626';
}

export function generateWaterAlerts(
  provinces: Record<string, ProvinceState>,
  season: SeasonId,
  totalDays: number,
): WaterAlert[] {
  const alerts: WaterAlert[] = [];
  const all = Object.values(provinces);
  if (all.length === 0) return alerts;

  const pickNearest = (tx: number, ty: number) =>
    all
      .filter((p) => Math.hypot(p.centroid[0] - tx, p.centroid[1] - ty) < 160)
      .slice(0, 6)
      .map((p) => p.id);

  if (season === 'autumn' || season === 'winter') {
    const balticProvs = pickNearest(1285, 255);
    if (balticProvs.length > 0) {
      alerts.push({
        id: `wa_baltic_${totalDays}`,
        regionKey: 'baltic',
        severity: 'storm',
        affectedProvinceIds: balticProvs,
        expiresDay: totalDays + 24,
        centroid: [1285, 255],
      });
    }
  }
  if (totalDays % 60 < 30) {
    const atlProvs = pickNearest(960, 390);
    if (atlProvs.length > 0) {
      alerts.push({
        id: `wa_atl_${totalDays}`,
        regionKey: 'atlantic',
        severity: 'coastal_flood',
        affectedProvinceIds: atlProvs,
        expiresDay: totalDays + 24,
        centroid: [960, 390],
      });
    }
  }
  return alerts;
}
