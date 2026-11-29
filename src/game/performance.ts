import type { EffectiveTier, FpsLimit, PerformanceMode } from './types';

export type FpsCap = FpsLimit;

export interface HardwareProfile {
  cores: number;
  memoryGb: number;
  reducedMotion: boolean;
  recommendedTier: EffectiveTier;
}

export function detectHardwareProfile(): HardwareProfile {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  const cores = nav?.hardwareConcurrency ?? 8;
  const memoryGb = nav?.deviceMemory ?? 8;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let recommendedTier: EffectiveTier = 'ultra';
  if (reducedMotion || cores <= 2 || memoryGb <= 2) {
    recommendedTier = 'light';
  } else if (cores <= 4 || memoryGb <= 4) {
    recommendedTier = 'medium';
  }
  return { cores, memoryGb, reducedMotion, recommendedTier };
}

export function resolveEffectiveTier(
  mode: PerformanceMode,
  autoDowngradeSteps: number,
  hw: HardwareProfile,
): EffectiveTier {
  if (mode !== 'auto') return mode;
  const order: EffectiveTier[] = ['ultra', 'medium', 'light'];
  const startIdx = order.indexOf(hw.recommendedTier);
  const clamped = Math.min(order.length - 1, Math.max(0, startIdx + Math.max(0, autoDowngradeSteps)));
  return order[clamped];
}

export function getFpsCapIntervalMs(cap: FpsCap): number {
  if (cap === 'unlimited') return 0;
  return 1000 / cap;
}

export function glassClass(tier: EffectiveTier): string {
  if (tier === 'light') {
    return 'bg-[#0f1218] border-[#c8a24a]/35';
  }
  if (tier === 'medium') {
    return 'bg-[#121620] border-[#c8a24a]/45 shadow-[0_12px_32px_rgba(0,0,0,0.85)]';
  }
  return 'bg-[#0f1218] border-[#c8a24a]/55 shadow-[0_18px_44px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(200,162,74,0.22)]';
}
