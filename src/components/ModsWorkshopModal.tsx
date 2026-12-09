import React, { useState } from 'react';
import { Check, Clock, PackagePlus, ShieldAlert, ToggleLeft, ToggleRight, Trash2, X } from 'lucide-react';
import {
  moderateCommunityMod,
  submitCustomModForApproval,
  toggleApprovedMod,
} from '../game/mods';
import { glassClass } from '../game/performance';
import type { CommunityMod, EffectiveTier, Language } from '../game/types';
import type { Translations } from '../i18n/translations';

export function ModsWorkshopModal({
  isOpen,
  onClose,
  mods,
  onChangeMods,
  lang,
  t,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  mods: CommunityMod[];
  onChangeMods: (nextMods: CommunityMod[]) => void;
  lang: Language;
  t: Translations;
  effectiveTier: EffectiveTier;
}) {
  const [tab, setTab] = useState<'browse' | 'queue' | 'submit'>('browse');
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<CommunityMod['category']>('overhaul');
  const [description, setDescription] = useState('');
  const [payloadJson, setPayloadJson] = useState('{"incomeBonusPct": 15, "attackBonusPct": 10}');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const approvedMods = mods.filter((m) => m.status === 'approved');
  const pendingMods = mods.filter((m) => m.status === 'pending_approval');

  const handleSubmitMod = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    let parsedIncome = 10;
    let parsedAttack = 8;
    let parsedResearch = 10;
    try {
      if (payloadJson.trim()) {
        const obj = JSON.parse(payloadJson) as Record<string, number>;
        if (typeof obj.incomeBonusPct === 'number') parsedIncome = obj.incomeBonusPct;
        if (typeof obj.attackBonusPct === 'number') parsedAttack = obj.attackBonusPct;
        if (typeof obj.researchBonusPct === 'number') parsedResearch = obj.researchBonusPct;
      }
    } catch {
      // let validator catch invalid JSON cleanly
    }

    const res = submitCustomModForApproval(mods, {
      name,
      author,
      category,
      description,
      payloadJson,
      incomeBonusPct: parsedIncome,
      attackBonusPct: parsedAttack,
      researchBonusPct: parsedResearch,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onChangeMods(res.mods);
    setName('');
    setDescription('');
    setSuccessMsg(
      lang === 'pl'
        ? 'Mod wysłany! Oczekuje w kolejce: Pending Creator Approval.'
        : 'Mod submitted! Added to queue: Pending Creator Approval.',
    );
    setTab('queue');
  };

  return (
    <div
      data-testid="mods-workshop-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Community Mods Workshop"
    >
      <div className={`w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${glassClass(effectiveTier)}`}>
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/75">
          <div className="flex items-center gap-2">
            <PackagePlus size={18} className="text-amber-400" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                {lang === 'pl' ? 'Warsztat Modów Społeczności (V8.2)' : 'Community Mods Workshop (V8.2)'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {approvedMods.filter((m) => m.enabled).length} Active · {pendingMods.length} Pending Creator Approval
              </p>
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

        <div className="px-5 py-2.5 border-b border-slate-800/60 bg-slate-950/40 flex gap-2 flex-wrap">
          <button
            type="button"
            data-testid="mods-tab-browse"
            onClick={() => setTab('browse')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'browse' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300'
            }`}
          >
            Approved Workshop ({approvedMods.length})
          </button>
          <button
            type="button"
            data-testid="mods-tab-queue"
            onClick={() => setTab('queue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'queue' ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 text-slate-300'
            }`}
          >
            <Clock size={12} /> Creator Approval Queue ({pendingMods.length})
          </button>
          <button
            type="button"
            data-testid="mods-tab-submit"
            onClick={() => setTab('submit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'submit' ? 'bg-emerald-400 text-slate-950' : 'bg-slate-900 text-slate-300'
            }`}
          >
            + Upload Custom Mod (JSON)
          </button>
        </div>

        <div className="p-5 overflow-y-auto gs-scroll space-y-3 text-xs">
          {successMsg && (
            <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-emerald-200 font-semibold">
              {successMsg}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3.5 py-2 text-rose-200 font-semibold">
              {error}
            </div>
          )}

          {tab === 'browse' && (
            <div className="space-y-2.5">
              {approvedMods.map((mod) => (
                <div
                  key={mod.id}
                  data-testid={`workshop-mod-${mod.id}`}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                    mod.enabled ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/75'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{mod.name}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono-num text-amber-300 uppercase">
                        {mod.category} · v{mod.version}
                      </span>
                    </div>
                    <p className="text-slate-300">{mod.description}</p>
                    <div className="text-[10.5px] font-mono-num text-sky-300">
                      By {mod.author} · {mod.incomeBonusPct ? `+${mod.incomeBonusPct}% Eco ` : ''}
                      {mod.attackBonusPct ? `+${mod.attackBonusPct}% Atk ` : ''}
                      {mod.researchBonusPct ? `+${mod.researchBonusPct}% RP` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`toggle-mod-${mod.id}`}
                    onClick={() => onChangeMods(toggleApprovedMod(mods, mod.id))}
                    className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      mod.enabled
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {mod.enabled ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                    {mod.enabled ? 'Enabled' : 'Enable'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'queue' && (
            <div className="space-y-2.5">
              {pendingMods.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-slate-400">
                  No mods awaiting Creator Approval. Submit a custom mod JSON to test the moderation queue.
                </div>
              ) : (
                pendingMods.map((mod) => (
                  <div
                    key={mod.id}
                    data-testid={`pending-mod-${mod.id}`}
                    className="rounded-xl border border-amber-400/40 bg-slate-950/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm">{mod.name}</span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                          Pending Creator Approval
                        </span>
                      </div>
                      <p className="text-slate-300">{mod.description}</p>
                      <div className="text-[10.5px] font-mono-num text-slate-400">
                        Author: {mod.author} · Category: {mod.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid={`approve-mod-${mod.id}`}
                        onClick={() => onChangeMods(moderateCommunityMod(mods, mod.id, 'approve'))}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check size={13} /> APPROVE MOD
                      </button>
                      <button
                        type="button"
                        data-testid={`reject-mod-${mod.id}`}
                        onClick={() => onChangeMods(moderateCommunityMod(mods, mod.id, 'reject'))}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/25 border border-rose-500/50 hover:bg-rose-500/40 text-rose-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} /> REJECT
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'submit' && (
            <form onSubmit={handleSubmitMod} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <ShieldAlert size={14} /> Custom Community Mod Submission (Requires Creator Approval before activation)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  data-testid="mod-submit-name"
                  placeholder="Mod Title (min 3 chars)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
                <input
                  type="text"
                  placeholder="Creator Nickname"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CommunityMod['category'])}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                >
                  <option value="overhaul">Total Overhaul</option>
                  <option value="units">Units</option>
                  <option value="economy">Economy</option>
                  <option value="laws">Laws</option>
                  <option value="events">Events</option>
                  <option value="nations">Nations</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Description of your mod..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Mod Config JSON</label>
                <textarea
                  rows={3}
                  data-testid="mod-submit-json"
                  value={payloadJson}
                  onChange={(e) => setPayloadJson(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-cyan-200 font-mono-num"
                />
              </div>
              <button
                type="submit"
                data-testid="mod-submit-btn"
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold cursor-pointer"
              >
                Submit Mod to Pending Creator Approval Queue
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
