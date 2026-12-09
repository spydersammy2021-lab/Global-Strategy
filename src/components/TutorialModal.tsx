import React from 'react';
import { BookOpen, Globe2, ShieldCheck, Swords, X } from 'lucide-react';
import { glassClass } from '../game/performance';
import type { EffectiveTier } from '../game/types';
import type { Translations } from '../i18n/translations';

export function TutorialModal({
  isOpen,
  onClose,
  t,
  effectiveTier,
}: {
  isOpen: boolean;
  onClose: () => void;
  t: Translations;
  effectiveTier: EffectiveTier;
}) {
  if (!isOpen) return null;

  const cards = [
    {
      icon: <Globe2 size={16} className="text-cyan-400" />,
      title: '1. Map, 1-Click Islands & Supply Lines',
      text: 'Pan by dragging, zoom down to full globe view, single-click any province, micro-state or island to command/negotiate, and double-click a city pin for Satellite Recon. Watch for encircled supply pockets!',
    },
    {
      icon: <Swords size={16} className="text-amber-400" />,
      title: '2. Mass Build, Rally All Armies & Arsenal',
      text: 'Upgrade your entire nation in 1 click from the Left Dock, rally 100% of troops to your Main Capital (👑) or Regional Capitals (★), and field Explosive Artillery & Heavy Armor.',
    },
    {
      icon: <ShieldCheck size={16} className="text-emerald-400" />,
      title: '3. Customize Nation, Laws & Solar System',
      text: 'Rename your country, upload a custom flag & President portrait mid-game from the Right Dock, pass National Laws, use NATO Article 5, and colonize Moon, Mars, Europa & Titan.',
    },
    {
      icon: <BookOpen size={16} className="text-purple-400" />,
      title: '4. Hotkeys & Vision Accessibility',
      text: 'Space = Pause/Play · Enter = Start · Click your Top-Left Flag to center on your Main Capital · Use UI Zoom Slider (85%–150%) or "Eat a Carrot (+25%)" in Settings.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
    >
      <div className={`w-full max-w-2xl rounded-2xl border overflow-hidden ${glassClass(effectiveTier)}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/60">
          <h2 id="tutorial-title" className="font-display text-base font-bold text-white">
            {t.tutorial} — VERSION 8.2 | Blocks™
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[76vh] overflow-y-auto gs-scroll">
          {cards.map((c) => (
            <div key={c.title} className="rounded-xl border border-slate-800 bg-slate-950/65 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                {c.icon}
                <span>{c.title}</span>
              </div>
              <p className="text-[11.5px] text-slate-300 leading-relaxed">{c.text}</p>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-800/80 bg-slate-950/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
