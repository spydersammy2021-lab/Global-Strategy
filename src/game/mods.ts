import type { CommunityMod, SandboxCountrySeed } from './types';
import { clampSandboxAreaKm2 } from './format';
import { createUniqueId } from './id';

const MODS_STORAGE_KEY = 'blocks_gs_v7_mods';

export const BUILTIN_WORKSHOP_MODS: CommunityMod[] = [
  {
    id: 'mod_anno_900099_dyson',
    name: 'Anno 900099: Dyson & Orbital Mechs',
    author: 'by Blocks™ Official Lab',
    version: '7.0.0',
    category: 'overhaul',
    description: '+25% Research speed & +15% Attack power for futuristic campaigns.',
    status: 'approved',
    enabled: false,
    researchBonusPct: 25,
    attackBonusPct: 15,
    mapPreset: 'standard',
    submittedAt: 1730000000000,
  },
  {
    id: 'mod_no_oceans_pangaea',
    name: 'Drained Oceans — All-Land Pangaea',
    author: 'by Blocks™ World Architect',
    version: '7.0.0',
    category: 'overhaul',
    description: 'Drains ocean basins into crossable seabed bridges across every continent & island.',
    status: 'approved',
    enabled: false,
    incomeBonusPct: 12,
    mapPreset: 'no_oceans',
    submittedAt: 1730050000000,
  },
  {
    id: 'mod_global_prosperity',
    name: 'Sovereign Trade Boom (Economy+)',
    author: 'by Mateusz_StrategyPL',
    version: '2.5',
    category: 'economy',
    description: '+20% National tax & maritime commerce efficiency across all provinces.',
    status: 'approved',
    enabled: false,
    incomeBonusPct: 20,
    mapPreset: 'standard',
    submittedAt: 1730100000000,
  },
  {
    id: 'mod_grand_banners',
    name: 'Kaiserreich & Commonwealth Flavor Pack',
    author: 'by SilesiaModder',
    version: '1.9',
    category: 'events',
    description: 'Adds +10% Army morale & +10% Treasury mobilization during wars.',
    status: 'pending_approval',
    enabled: false,
    attackBonusPct: 10,
    incomeBonusPct: 10,
    submittedAt: 1730200000000,
  },
  {
    id: 'mod_arctic_pioneers',
    name: 'Królestwo Renifera & Arctic Micro-States',
    author: 'by NordicCartographer',
    version: '3.2',
    category: 'nations',
    description: 'Adds Arctic nations & island supply efficiency (+15% Research, +10% Economy).',
    status: 'pending_approval',
    enabled: false,
    researchBonusPct: 15,
    incomeBonusPct: 10,
    submittedAt: 1730300000000,
  },
];

export function loadWorkshopMods(): CommunityMod[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(MODS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CommunityMod[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
  } catch {
    // fallback to defaults
  }
  return BUILTIN_WORKSHOP_MODS.map((m) => ({ ...m }));
}

export function saveWorkshopMods(mods: CommunityMod[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MODS_STORAGE_KEY, JSON.stringify(mods));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function submitCustomModForApproval(
  mods: CommunityMod[],
  input: {
    name: string;
    author: string;
    category: CommunityMod['category'];
    description: string;
    payloadJson?: string;
    incomeBonusPct?: number;
    attackBonusPct?: number;
    researchBonusPct?: number;
    mapPreset?: CommunityMod['mapPreset'];
    customCountries?: SandboxCountrySeed[];
    areaScaleKm2?: number;
  },
): { ok: true; mods: CommunityMod[]; created: CommunityMod } | { ok: false; error: string } {
  const name = input.name.trim();
  if (name.length < 3) return { ok: false, error: 'Mod name must be at least 3 characters.' };
  if (input.payloadJson && input.payloadJson.trim().length > 0) {
    try {
      JSON.parse(input.payloadJson);
    } catch {
      return { ok: false, error: 'Custom mod JSON must be valid JSON.' };
    }
  }
  const rawAuthor = input.author.trim() || 'Blocks™ Creator';
  const author = rawAuthor.toLowerCase().startsWith('by ') ? rawAuthor : `by ${rawAuthor}`;
  const created: CommunityMod = {
    id: createUniqueId('mod_user'),
    name,
    author,
    version: '7.0.0',
    category: input.category,
    description: input.description.trim() || 'Custom grand strategy sandbox & balance mod.',
    status: 'pending_approval',
    enabled: false,
    incomeBonusPct: Math.max(0, Math.min(50, input.incomeBonusPct ?? 10)),
    attackBonusPct: Math.max(0, Math.min(50, input.attackBonusPct ?? 8)),
    researchBonusPct: Math.max(0, Math.min(50, input.researchBonusPct ?? 10)),
    mapPreset: input.mapPreset ?? 'standard',
    customCountries: input.customCountries?.map((c) => ({
      ...c,
      areaKm2: clampSandboxAreaKm2(c.areaKm2),
    })),
    areaScaleKm2: input.areaScaleKm2 ? clampSandboxAreaKm2(input.areaScaleKm2) : undefined,
    payloadJson: input.payloadJson?.trim() || undefined,
    submittedAt: Date.now(),
  };
  const next = [created, ...mods];
  saveWorkshopMods(next);
  return { ok: true, mods: next, created };
}

export function moderateCommunityMod(
  mods: CommunityMod[],
  modId: string,
  decision: 'approve' | 'reject',
): CommunityMod[] {
  const next = mods.map((m) =>
    m.id === modId
      ? {
          ...m,
          status: decision === 'approve' ? ('approved' as const) : ('rejected' as const),
          enabled: decision === 'approve' ? m.enabled : false,
        }
      : m,
  );
  saveWorkshopMods(next);
  return next;
}

export function toggleApprovedMod(mods: CommunityMod[], modId: string): CommunityMod[] {
  const next = mods.map((m) =>
    m.id === modId && m.status === 'approved' ? { ...m, enabled: !m.enabled } : m,
  );
  saveWorkshopMods(next);
  return next;
}

export function getActiveModBonuses(mods?: CommunityMod[]): {
  incomeMult: number;
  attackMult: number;
  researchMult: number;
  mapPreset: 'standard' | 'no_oceans' | 'europe_only' | 'fantasy';
} {
  if (!mods || mods.length === 0) {
    return { incomeMult: 1, attackMult: 1, researchMult: 1, mapPreset: 'standard' };
  }
  let inc = 0;
  let atk = 0;
  let res = 0;
  let mapPreset: 'standard' | 'no_oceans' | 'europe_only' | 'fantasy' = 'standard';
  for (const m of mods) {
    if (m.status === 'approved' && m.enabled) {
      inc += m.incomeBonusPct ?? 0;
      atk += m.attackBonusPct ?? 0;
      res += m.researchBonusPct ?? 0;
      if (m.mapPreset && m.mapPreset !== 'standard') mapPreset = m.mapPreset;
    }
  }
  return {
    incomeMult: 1 + inc / 100,
    attackMult: 1 + atk / 100,
    researchMult: 1 + res / 100,
    mapPreset,
  };
}
