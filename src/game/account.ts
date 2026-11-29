import { createUniqueId } from './id';
import type {
  AccountStats,
  AuthMethod,
  BlocksAccount,
  HallOfFameEntry,
  RankId,
  SaveSlot,
} from './types';

const ACCOUNTS_KEY = 'blocks_gs_v6_accounts';
const ACTIVE_ACCOUNT_KEY = 'blocks_gs_v6_active_account';
const SAVES_KEY = 'blocks_gs_v6_saves';
const HOF_KEY = 'blocks_gs_v6_hof';

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    return null;
  }
  return null;
}

export function hashSecret(raw: string): string {
  let h = 2166136261;
  const normalized = raw.trim();
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `blk_${(h >>> 0).toString(16)}`;
}

export function verifyAccountSecret(account: BlocksAccount, secret: string): boolean {
  return hashSecret(secret) === account.secretHash;
}

export function getRankForStats(stats: AccountStats): RankId {
  if (stats.campaignsCompleted >= 2 || stats.warsWon >= 6 || stats.turnsPlayed >= 60 || stats.largestAreaKm2 >= 3_000_000) {
    return 'marszalek';
  }
  if (stats.campaignsCompleted >= 1 || stats.warsWon >= 3 || stats.turnsPlayed >= 25 || stats.largestAreaKm2 >= 1_000_000) {
    return 'general';
  }
  if (stats.warsWon >= 1 || stats.turnsPlayed >= 10 || stats.largestAreaKm2 >= 400_000) {
    return 'kapitan';
  }
  return 'rekrut';
}

export function createGuestAccount(): BlocksAccount {
  return {
    id: 'BLK-GUEST',
    nickname: 'Guest Commander',
    avatarId: 'shield',
    authMethod: 'pin',
    secretHash: hashSecret('0000'),
    createdAt: Date.now(),
    isGuest: true,
    stats: {
      turnsPlayed: 0,
      warsWon: 0,
      largestAreaKm2: 0,
      campaignsCompleted: 0,
    },
  };
}

export function loadStoredAccounts(): BlocksAccount[] {
  const st = getStorage();
  if (!st) return [];
  try {
    const raw = st.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as BlocksAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredAccount(acc: BlocksAccount): void {
  const st = getStorage();
  if (!st || acc.isGuest) return;
  const list = loadStoredAccounts().filter((a) => a.id !== acc.id);
  list.unshift(acc);
  st.setItem(ACCOUNTS_KEY, JSON.stringify(list.slice(0, 20)));
  st.setItem(ACTIVE_ACCOUNT_KEY, acc.id);
}

export function setActiveAccountId(id: string | null): void {
  const st = getStorage();
  if (!st) return;
  if (!id) st.removeItem(ACTIVE_ACCOUNT_KEY);
  else st.setItem(ACTIVE_ACCOUNT_KEY, id);
}

export function loadActiveAccount(): BlocksAccount | null {
  const st = getStorage();
  if (!st) return null;
  try {
    const activeId = st.getItem(ACTIVE_ACCOUNT_KEY);
    if (!activeId) return null;
    return loadStoredAccounts().find((a) => a.id === activeId) ?? null;
  } catch {
    return null;
  }
}

export function registerBlocksAccount(params: {
  nickname: string;
  email?: string;
  avatarId: string;
  authMethod: AuthMethod;
  secret: string;
}): { ok: true; account: BlocksAccount } | { ok: false; error: string } {
  const nick = params.nickname.trim();
  const secret = params.secret.trim();
  if (nick.length < 2) {
    return { ok: false, error: 'Nickname must be at least 2 characters.' };
  }
  if (params.authMethod === 'pin' && !/^\d{4}$|^\d{6}$/.test(secret)) {
    return { ok: false, error: 'PIN must be exactly 4 or 6 digits.' };
  }
  if (params.authMethod === 'password' && secret.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const code = Math.floor(1000 + Math.random() * 9000);
  const account: BlocksAccount = {
    id: `BLK-${code}-GS`,
    nickname: nick,
    email: params.email?.trim() || undefined,
    avatarId: params.avatarId || 'shield',
    authMethod: params.authMethod,
    secretHash: hashSecret(secret),
    createdAt: Date.now(),
    isGuest: false,
    stats: {
      turnsPlayed: 0,
      warsWon: 0,
      largestAreaKm2: 0,
      campaignsCompleted: 0,
    },
  };
  saveStoredAccount(account);
  return { ok: true, account };
}

export function loadAllSaves(): SaveSlot[] {
  const st = getStorage();
  if (!st) return [];
  try {
    const raw = st.getItem(SAVES_KEY);
    return raw ? (JSON.parse(raw) as SaveSlot[]) : [];
  } catch {
    return [];
  }
}

export function loadSavesForAccount(accountId: string): SaveSlot[] {
  return loadAllSaves()
    .filter((s) => s.accountId === accountId)
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function saveGameSlot(slot: SaveSlot): void {
  const st = getStorage();
  if (!st) return;
  const existing = loadAllSaves().filter((s) => s.id !== slot.id);
  existing.unshift(slot);
  st.setItem(SAVES_KEY, JSON.stringify(existing.slice(0, 24)));
}

export function deleteGameSlot(slotId: string): void {
  const st = getStorage();
  if (!st) return;
  const next = loadAllSaves().filter((s) => s.id !== slotId);
  st.setItem(SAVES_KEY, JSON.stringify(next));
}

export function loadHallOfFame(): HallOfFameEntry[] {
  const st = getStorage();
  if (!st) return [];
  try {
    const raw = st.getItem(HOF_KEY);
    return raw ? (JSON.parse(raw) as HallOfFameEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordHallOfFameEntry(
  partial: Omit<HallOfFameEntry, 'id' | 'recordedAt'>,
): HallOfFameEntry[] {
  const entry: HallOfFameEntry = {
    ...partial,
    id: createUniqueId('hof'),
    recordedAt: Date.now(),
  };
  const existing = loadHallOfFame();
  const next = [entry, ...existing]
    .sort((a, b) => b.powerScore - a.powerScore || b.areaKm2 - a.areaKm2)
    .slice(0, 30);
  const st = getStorage();
  if (st) {
    st.setItem(HOF_KEY, JSON.stringify(next));
  }
  return next;
}

export function exportAccountBundle(
  account: BlocksAccount,
  saves: SaveSlot[],
  secret: string,
): { ok: true; payload: string } | { ok: false; error: string } {
  if (!verifyAccountSecret(account, secret)) {
    return { ok: false, error: 'Invalid Password or PIN.' };
  }
  const payload = JSON.stringify({
    version: '6.0',
    exportedAt: Date.now(),
    account,
    saves,
  });
  return { ok: true, payload };
}

export function importAccountBundle(
  payload: string,
  secret: string,
): { ok: true; account: BlocksAccount; saves: SaveSlot[] } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(payload) as {
      account?: BlocksAccount;
      saves?: SaveSlot[];
    };
    if (!parsed.account) {
      return { ok: false, error: 'Malformed Blocks bundle.' };
    }
    if (!verifyAccountSecret(parsed.account, secret)) {
      return { ok: false, error: 'Incorrect Password or PIN for bundle.' };
    }
    const account: BlocksAccount = { ...parsed.account, isGuest: false };
    saveStoredAccount(account);
    const saves = Array.isArray(parsed.saves) ? parsed.saves : [];
    for (const s of saves) {
      saveGameSlot({ ...s, accountId: account.id });
    }
    return { ok: true, account, saves };
  } catch {
    return { ok: false, error: 'Invalid JSON bundle format.' };
  }
}
