import React, { useState } from 'react';
import { Download, KeyRound, ShieldCheck, Upload, UserCheck, X } from 'lucide-react';
import {
  createGuestAccount,
  exportAccountBundle,
  getRankForStats,
  importAccountBundle,
  loadSavesForAccount,
  loadStoredAccounts,
  registerBlocksAccount,
  setActiveAccountId,
  verifyAccountSecret,
} from '../game/account';
import { glassClass } from '../game/performance';
import type { AuthMethod, BlocksAccount, EffectiveTier, Language } from '../game/types';
import { RANK_NAMES, type Translations } from '../i18n/translations';
import { AvatarIcon } from './BlocksLogo';

const AVATARS = ['shield', 'crown', 'eagle', 'globe', 'sword'];

export function AccountModal({
  isOpen,
  onClose,
  account,
  onAccountChange,
  t,
  lang,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: BlocksAccount;
  onAccountChange: (acc: BlocksAccount) => void;
  t: Translations;
  lang: Language;
  effectiveTier: EffectiveTier;
}) {
  const [tab, setTab] = useState<'profile' | 'register' | 'switch' | 'backup'>('profile');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [avatarId, setAvatarId] = useState('crown');
  const [authMethod, setAuthMethod] = useState<AuthMethod>('pin');
  const [secret, setSecret] = useState('');
  const [backupSecret, setBackupSecret] = useState('');
  const [bundleText, setBundleText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [switchSecrets, setSwitchSecrets] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const rankId = getRankForStats(account.stats);
  const rankLabel = RANK_NAMES[lang][rankId];
  const storedAccounts = loadStoredAccounts();

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const res = registerBlocksAccount({
      nickname,
      email,
      avatarId,
      authMethod,
      secret,
    });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    onAccountChange(res.account);
    setSecret('');
    setStatusMsg(`Registered ${res.account.nickname} (${res.account.id})`);
    setTab('profile');
  };

  const handleExport = () => {
    setErrorMsg(null);
    const saves = loadSavesForAccount(account.id);
    const res = exportAccountBundle(account, saves, backupSecret);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setBundleText(res.payload);
    setStatusMsg('Bundle exported below (copy JSON to keep safe).');
  };

  const handleImport = () => {
    setErrorMsg(null);
    const res = importAccountBundle(bundleText, backupSecret);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    onAccountChange(res.account);
    setStatusMsg(`Restored ${res.account.nickname} (${res.saves.length} saves).`);
    setTab('profile');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-title"
    >
      <div className={`w-full max-w-lg rounded-2xl border overflow-hidden flex flex-col max-h-[88vh] ${glassClass(effectiveTier)}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <AvatarIcon avatarId={account.avatarId} size={20} />
            <div>
              <h2 id="account-title" className="font-display text-base font-bold text-white">
                Blocks™ Account Center
              </h2>
              <div className="text-[11px] font-mono-num text-amber-300">
                {account.nickname} · {account.id} · {rankLabel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-1 px-6 pt-3 border-b border-slate-800/70 bg-slate-950/40">
          {(['profile', 'register', 'switch', 'backup'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setErrorMsg(null);
                setStatusMsg(null);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-t-lg border-b-2 cursor-pointer capitalize ${
                tab === id
                  ? 'border-amber-400 text-amber-200 bg-slate-900/70'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {id}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4 overflow-y-auto gs-scroll text-xs">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/50 bg-rose-950/70 px-3 py-2 text-rose-200 font-semibold">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="rounded-lg border border-emerald-500/50 bg-emerald-950/70 px-3 py-2 text-emerald-200 font-semibold">
              {statusMsg}
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[10px] uppercase text-slate-400">Rank</div>
                  <div className="text-sm font-bold text-amber-300">{rankLabel}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[10px] uppercase text-slate-400">Turns / Wars Won</div>
                  <div className="text-sm font-mono-num font-bold text-white">
                    {account.stats.turnsPlayed} / {account.stats.warsWon}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[10px] uppercase text-slate-400">Peak Area</div>
                  <div className="text-sm font-mono-num font-bold text-cyan-300">
                    {account.stats.largestAreaKm2.toLocaleString('en-US')} km²
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="text-[10px] uppercase text-slate-400">Campaigns Won</div>
                  <div className="text-sm font-mono-num font-bold text-emerald-300">
                    {account.stats.campaignsCompleted}
                  </div>
                </div>
              </div>

              {!account.isGuest && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveAccountId(null);
                    onAccountChange(createGuestAccount());
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold cursor-pointer"
                >
                  {t.playAsGuest}
                </button>
              )}
            </div>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Commander Nickname</label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Marszałek Mateusz"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="commander@blocks.tech"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <div className="flex gap-2">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatarId(av)}
                    className={`p-2 rounded-lg border cursor-pointer ${
                      avatarId === av ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-slate-950'
                    }`}
                  >
                    <AvatarIcon avatarId={av} size={18} />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMethod('pin')}
                  className={`py-2 rounded-lg border font-bold cursor-pointer ${
                    authMethod === 'pin' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'
                  }`}
                >
                  PIN (4 or 6 digits)
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMethod('password')}
                  className={`py-2 rounded-lg border font-bold cursor-pointer ${
                    authMethod === 'password' ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200' : 'border-slate-800 text-slate-400'
                  }`}
                >
                  Password
                </button>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  {authMethod === 'pin' ? 'Security PIN (4 or 6 digits)' : 'Password (min 4 chars)'}
                </label>
                <input
                  type="password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono-num"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
              >
                <UserCheck size={15} />
                Create Blocks™ Account
              </button>
            </form>
          )}

          {tab === 'switch' && (
            <div className="space-y-2.5">
              {storedAccounts.length === 0 ? (
                <div className="text-slate-400 py-4 text-center">No saved local accounts yet. Register one first.</div>
              ) : (
                storedAccounts.map((acc) => (
                  <div key={acc.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarIcon avatarId={acc.avatarId} size={16} />
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{acc.nickname}</div>
                        <div className="text-[10px] font-mono-num text-slate-400">{acc.id}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="password"
                        placeholder={acc.authMethod === 'pin' ? 'PIN' : 'Password'}
                        value={switchSecrets[acc.id] ?? ''}
                        onChange={(e) => setSwitchSecrets((prev) => ({ ...prev, [acc.id]: e.target.value }))}
                        className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!verifyAccountSecret(acc, switchSecrets[acc.id] ?? '')) {
                            setErrorMsg('Incorrect PIN/Password.');
                            return;
                          }
                          setActiveAccountId(acc.id);
                          onAccountChange(acc);
                          setStatusMsg(`Signed in as ${acc.nickname}`);
                          setTab('profile');
                        }}
                        className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
                      >
                        Login
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'backup' && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                  <KeyRound size={12} className="text-amber-400" />
                  Account PIN / Password
                </label>
                <input
                  type="password"
                  value={backupSecret}
                  onChange={(e) => setBackupSecret(e.target.value)}
                  placeholder="Enter your PIN or Password"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                />
              </div>
              <textarea
                rows={4}
                value={bundleText}
                onChange={(e) => setBundleText(e.target.value)}
                placeholder="Paste exported JSON bundle here to import, or click Export..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-[11px] font-mono-num text-slate-200"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  <Download size={14} /> Export Bundle
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                >
                  <Upload size={14} /> Import Bundle
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400">
                <ShieldCheck size={13} className="text-emerald-400" />
                Zero external servers — encrypted local storage & portable JSON.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
