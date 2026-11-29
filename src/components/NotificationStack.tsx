import React, { useEffect } from 'react';
import { AlertTriangle, Award, Flame, Handshake, Info, Swords, X } from 'lucide-react';
import type { BattleEvent, GameNotification } from '../game/types';

function TimedNotificationItem({
  item,
  onDismiss,
}: {
  item: GameNotification;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss]);

  const icon =
    item.type === 'war' ? (
      <Swords size={12} className="text-rose-400 shrink-0" />
    ) : item.type === 'alliance' || item.type === 'peace' ? (
      <Handshake size={12} className="text-emerald-400 shrink-0" />
    ) : item.type === 'xp' ? (
      <Award size={12} className="text-amber-300 shrink-0" />
    ) : item.type === 'alert' || item.type === 'defeat' ? (
      <AlertTriangle size={12} className="text-orange-400 shrink-0" />
    ) : (
      <Info size={12} className="text-sky-400 shrink-0" />
    );

  return (
    <div
      role="status"
      data-testid="corner-toast"
      className="pointer-events-auto rounded-lg border border-amber-400/30 bg-[#060D1C]/95 px-2.5 py-1.5 shadow-lg flex items-start gap-2 text-[11px] max-w-[255px]"
    >
      <div className="mt-0.5">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="font-bold text-white truncate leading-tight">{item.title}</div>
        <div className="text-[10px] text-slate-300 leading-snug line-clamp-2">{item.message}</div>
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(item.id)}
        className="text-slate-400 hover:text-white p-0.5 cursor-pointer shrink-0"
      >
        <X size={11} />
      </button>
    </div>
  );
}

export function NotificationStack({
  notifications,
  activeBattles,
  onDismiss,
  pauseHint,
}: {
  notifications: GameNotification[];
  activeBattles: BattleEvent[];
  onDismiss: (id: string) => void;
  pauseHint: string;
}) {
  const seen = new Set<string>();
  const visible: GameNotification[] = [];
  for (const n of notifications) {
    if (!n?.id || seen.has(n.id)) continue;
    seen.add(n.id);
    visible.push(n);
    if (visible.length >= 3) break;
  }
  if (visible.length === 0 && activeBattles.length === 0) return null;

  return (
    <div
      data-testid="corner-notification-stack"
      className="pointer-events-none fixed bottom-3 right-3 z-20 flex flex-col-reverse gap-1.5 items-end max-w-[260px]"
    >
      {activeBattles.length > 0 && (
        <div className="pointer-events-auto rounded-md border border-rose-500/45 bg-rose-950/95 px-2.5 py-1 text-[10px] font-bold text-rose-100 flex items-center gap-1.5 shadow-md">
          <Flame size={11} className="text-amber-300 animate-pulse shrink-0" />
          <span>{activeBattles.length} Active · {pauseHint}</span>
        </div>
      )}
      {visible.map((n) => (
        <TimedNotificationItem key={n.id} item={n} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
