import React, { useMemo, useState } from 'react';
import { Compass, ExternalLink, Landmark, MapPin, Satellite, Users, X } from 'lucide-react';
import {
  type CityReconSpot,
  buildZeroKeyCityUrls,
  getEsriTileUrl,
  latLngToEsriTile,
} from '../data/cities';
import { glassClass } from '../game/performance';
import type { EffectiveTier, Language } from '../game/types';
import type { Translations } from '../i18n/translations';

export function CityReconModal({
  city,
  onClose,
  lang,
  t,
  effectiveTier,
}: {
  city: CityReconSpot | null;
  onClose: () => void;
  lang: Language;
  t: Translations;
  effectiveTier: EffectiveTier;
}) {
  const [tileFailed, setTileFailed] = useState(false);

  const reconData = useMemo(() => {
    if (!city) return null;
    const tile = latLngToEsriTile(city.lat, city.lon, 13);
    const tileUrl = getEsriTileUrl(tile.z, tile.x, tile.y);
    const links = buildZeroKeyCityUrls(city.lat, city.lon);
    return { tileUrl, links };
  }, [city]);

  if (!city || !reconData) return null;

  return (
    <div
      data-testid="city-recon-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${city.city} Satellite Recon`}
    >
      <div className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${glassClass(effectiveTier)}`}>
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/75">
          <div className="flex items-center gap-2">
            <Satellite size={18} className="text-cyan-400" />
            <div>
              <h2 className="font-display text-base font-extrabold text-white">
                {city.city} · {city.countryName}
              </h2>
              <p className="text-[11px] font-mono-num text-cyan-300">
                {city.lat.toFixed(4)}° N, {city.lon.toFixed(4)}° E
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

        <div className="p-5 space-y-4">
          <div className="relative h-48 rounded-xl overflow-hidden border border-cyan-500/35 bg-slate-900 flex items-center justify-center">
            {!tileFailed ? (
              <img
                src={reconData.tileUrl}
                alt={`${city.city} orbital satellite imagery`}
                onError={() => setTileFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center px-4 space-y-1">
                <Compass size={28} className="mx-auto text-cyan-400" />
                <div className="text-xs font-bold text-slate-200">{city.city} Recon Telemetry</div>
                <div className="text-[11px] font-mono-num text-slate-400">
                  Grid {city.lat.toFixed(2)} / {city.lon.toFixed(2)}
                </div>
              </div>
            )}
            <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded bg-slate-950/85 border border-cyan-400/40 text-[10px] font-mono-num text-cyan-200">
              ORBITAL RECON LOCK · ZERO-KEY IMAGERY
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-2.5">
              <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
                <Users size={11} className="text-sky-400" />
                {t.population}
              </div>
              <div className="font-mono-num font-bold text-white mt-0.5">{city.populationLabel}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/75 p-2.5">
              <div className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
                <MapPin size={11} className="text-amber-400" />
                Tier
              </div>
              <div className="font-bold uppercase text-amber-300 mt-0.5">{city.tier}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Landmark size={13} /> Strategic Landmarks &amp; City Trivia
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{city.trivia}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {city.landmarks.map((lm) => (
                <span
                  key={lm}
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10.5px] text-slate-200"
                >
                  {lm}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={reconData.links.esriSatelliteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-sky-500/30"
            >
              <ExternalLink size={13} /> Esri Satellite Map
            </a>
            <a
              href={reconData.links.streetViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-500/30"
            >
              <ExternalLink size={13} /> {lang === 'pl' ? 'Widok Ulicy (Street View)' : 'Google Street View'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
