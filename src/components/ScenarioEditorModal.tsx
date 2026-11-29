import React, { useMemo, useState } from 'react';
import { Calendar, Paintbrush, Play, Sliders, Swords, X } from 'lucide-react';
import { SCENARIOS } from '../data/scenarios';
import { createUniqueId } from '../game/id';
import { buildWorldMapData } from '../game/mapGen';
import { glassClass } from '../game/performance';
import type { CustomScenarioConfig, EffectiveTier, Language, ScenarioId } from '../game/types';
import { SCENARIO_TEXT, type Translations } from '../i18n/translations';

export function ScenarioEditorModal({
  isOpen,
  onClose,
  baseScenarioId,
  onLaunchCustom,
  t,
  lang,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  baseScenarioId: ScenarioId;
  onLaunchCustom: (cfg: CustomScenarioConfig) => void;
  t: Translations;
  lang: Language;
  effectiveTier: EffectiveTier;
}) {
  const mapData = useMemo(() => buildWorldMapData(), []);
  const countryList = useMemo(
    () =>
      Object.values(mapData.countryMetas).sort((a, b) =>
        (a.name[lang] ?? a.name.en).localeCompare(b.name[lang] ?? b.name.en),
      ),
    [mapData, lang],
  );

  const [name, setName] = useState('Custom Grand Campaign');
  const [baseId, setBaseId] = useState<ScenarioId>(baseScenarioId);
  const [customYearInput, setCustomYearInput] = useState<number>(SCENARIOS[baseScenarioId].startYear);
  const [brushOwnerId, setBrushOwnerId] = useState<string>('616');
  const [provinceSearch, setProvinceSearch] = useState<string>('');
  const [selectedProvId, setSelectedProvId] = useState<string>('616_p0');
  const [ownerOverrides, setOwnerOverrides] = useState<Record<string, string>>({});
  const [warA, setWarA] = useState<string>('616');
  const [warB, setWarB] = useState<string>('643');
  const [wars, setWars] = useState<Array<[string, string]>>([]);
  const [alliances, setAlliances] = useState<Array<[string, string]>>([]);

  const filteredProvinces = useMemo(() => {
    const q = provinceSearch.trim().toLowerCase();
    if (!q) return mapData.provinces;
    return mapData.provinces.filter(
      (p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q),
    );
  }, [mapData.provinces, provinceSearch]);

  if (!isOpen) return null;

  const handleBaseChange = (nextId: ScenarioId) => {
    setBaseId(nextId);
    setCustomYearInput(SCENARIOS[nextId].startYear);
  };

  const handlePaintProvince = () => {
    setOwnerOverrides((prev) => ({ ...prev, [selectedProvId]: brushOwnerId }));
  };

  const handleAddWar = () => {
    if (warA === warB) return;
    setWars((prev) => [...prev, [warA, warB]]);
  };

  const handleAddAlliance = () => {
    if (warA === warB) return;
    setAlliances((prev) => [...prev, [warA, warB]]);
  };

  const handleLaunch = () => {
    const clampedYear = Math.max(-5000, Math.min(999999, Math.round(Number(customYearInput) || 2026)));
    onLaunchCustom({
      id: createUniqueId('custom_scen'),
      name: name.trim() || 'Custom Scenario',
      baseScenarioId: baseId,
      customStartYear: clampedYear,
      provinceOwnerOverrides: ownerOverrides,
      treasuryOverrides: {},
      armyMultipliers: {},
      wars,
      alliances,
      createdAt: Date.now(),
    });
  };

  return (
    <div
      data-testid="scenario-editor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.scenarioEditorBtn}
    >
      <div className={`w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${glassClass(effectiveTier)}`}>
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/75">
          <div className="flex items-center gap-2">
            <Sliders size={18} className="text-amber-400" />
            <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
              {t.scenarioEditorBtn} — World Sandbox &amp; Year Editor (-5000..999999)
            </h2>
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

        <div className="p-5 overflow-y-auto gs-scroll space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">Scenario Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">Base Historical Era</label>
              <select
                value={baseId}
                onChange={(e) => handleBaseChange(e.target.value as ScenarioId)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
              >
                {(Object.keys(SCENARIOS) as ScenarioId[]).map((sid) => (
                  <option key={sid} value={sid}>
                    {SCENARIO_TEXT[lang]?.[sid]?.title ?? SCENARIO_TEXT.en[sid]?.title ?? sid}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-bold text-amber-300 mb-1">
                <Calendar size={12} /> Custom Start Year (-5000 .. 999999)
              </label>
              <input
                type="number"
                data-testid="scenario-custom-year-input"
                min={-5000}
                max={999999}
                value={customYearInput}
                onChange={(e) => setCustomYearInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/50 text-amber-200 font-mono-num font-bold"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-sky-300">
                <Paintbrush size={13} /> Province Border Paint Brush ({Object.keys(ownerOverrides).length} changes · {filteredProvinces.length}/{mapData.provinces.length} provs)
              </div>
              <input
                type="text"
                data-testid="scenario-province-search"
                value={provinceSearch}
                onChange={(e) => {
                  const next = e.target.value;
                  setProvinceSearch(next);
                  const q = next.trim().toLowerCase();
                  const firstMatch = q
                    ? mapData.provinces.find((p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
                    : mapData.provinces[0];
                  if (firstMatch) setSelectedProvId(firstMatch.id);
                }}
                placeholder="Filter provinces..."
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white w-48"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={selectedProvId}
                onChange={(e) => setSelectedProvId(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                {filteredProvinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
              <select
                value={brushOwnerId}
                onChange={(e) => setBrushOwnerId(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                {countryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[lang] ?? c.name.en}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handlePaintProvince}
                className="py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
              >
                Assign Province Owner
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-rose-300">
              <Swords size={13} /> Starting Wars ({wars.length}) &amp; Alliances ({alliances.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select
                value={warA}
                onChange={(e) => setWarA(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                {countryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[lang] ?? c.name.en}
                  </option>
                ))}
              </select>
              <select
                value={warB}
                onChange={(e) => setWarB(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                {countryList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[lang] ?? c.name.en}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddWar}
                className="py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold cursor-pointer"
              >
                + Add War
              </button>
              <button
                type="button"
                onClick={handleAddAlliance}
                className="py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
              >
                + Add Alliance
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="launch-custom-scenario-btn"
            onClick={handleLaunch}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <Play size={16} fill="currentColor" /> Launch Custom Scenario ({customYearInput})
          </button>
        </div>
      </div>
    </div>
  );
}
