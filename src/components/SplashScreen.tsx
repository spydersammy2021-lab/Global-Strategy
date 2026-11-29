import React, { useEffect } from 'react';
import { Globe2, Play, Shield, Sparkles } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { GlobalStrategyTitleLockup } from './BlocksLogo';

export function SplashScreen({
  t,
  onContinue,
}: {
  t: Translations;
  onContinue: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinue]);

  return (
    <div
      data-testid="splash-screen"
      className="relative w-full h-full flex flex-col items-center justify-center bg-[#0b0e14] text-slate-100 p-6 overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(200,162,74,0.12),rgba(153,27,27,0.06)_45%,transparent_75%)]" />
      <div className="relative z-10 w-full max-w-xl rounded-xl border-2 border-[#c8a24a]/65 bg-[#0f1218] p-8 sm:p-10 shadow-[0_24px_70px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(200,162,74,0.25)] flex flex-col items-center text-center gap-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-[#c8a24a]/65 bg-[#161c28] text-[11px] font-mono-num font-extrabold tracking-widest text-[#e4c271]">
          <Sparkles size={13} />
          <span>VERSION 8.1 · BLOCKS™ GRAND STRATEGY</span>
        </div>

        <GlobalStrategyTitleLockup />

        <p className="text-xs sm:text-sm text-slate-300 max-w-md leading-relaxed">
          {t.ecosystemSubtitle} · Natural Earth 50m Atlas, Imperial Relief Map Cache, Solar System Cosmic Map, Supply Lines &amp; Space Conquest.
        </p>

        <div className="grid grid-cols-3 gap-2.5 w-full text-[11px] font-mono-num">
          <div className="rounded-lg border border-[#c8a24a]/35 bg-[#141923] p-2.5 flex flex-col items-center gap-1">
            <Globe2 size={16} className="text-[#c8a24a]" />
            <span className="font-bold text-white">200+ Nations</span>
            <span className="text-[10px] text-slate-400">All Islands &amp; Unions</span>
          </div>
          <div className="rounded-lg border border-[#c8a24a]/35 bg-[#141923] p-2.5 flex flex-col items-center gap-1">
            <Shield size={16} className="text-amber-400" />
            <span className="font-bold text-white">Anno 900099</span>
            <span className="text-[10px] text-slate-400">Historical &amp; Cosmic</span>
          </div>
          <div className="rounded-lg border border-[#c8a24a]/35 bg-[#141923] p-2.5 flex flex-col items-center gap-1">
            <Sparkles size={16} className="text-emerald-400" />
            <span className="font-bold text-white">120+ FPS Cache</span>
            <span className="text-[10px] text-slate-400">Imperial Metal UI</span>
          </div>
        </div>

        <button
          type="button"
          data-testid="splash-continue-btn"
          onClick={onContinue}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-display font-extrabold text-sm sm:text-base shadow-lg cursor-pointer transition-transform active:scale-[0.99]"
        >
          <Play size={18} fill="currentColor" />
          <span>{t.splashContinue}</span>
        </button>

        <div className="text-[10px] text-slate-500 font-mono-num">
          Developed by Blocks™ (Mateusz Bednorz) • Copyright © 2026 Blocks™. All rights reserved.
        </div>
      </div>
    </div>
  );
}
