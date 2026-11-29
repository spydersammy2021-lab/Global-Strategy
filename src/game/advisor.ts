import { computeCountrySummaries } from './combat';
import type { GameState, Language } from './types';

export interface TacticalAdvice {
  headline: string;
  body: string;
  severity: 'info' | 'warning' | 'critical';
  action?: string;
}

export function analyzeTacticalSituation(state: GameState, lang: Language): TacticalAdvice {
  const isPl = lang === 'pl' || lang === 'szl' || lang === 'csb';
  if (state.gameMode === 'bot_spectator') {
    const warCount = Math.round(
      Object.values(state.countries).reduce((acc, c) => acc + c.atWarWith.length, 0) / 2,
    );
    return {
      headline: isPl ? 'Tryb Obserwatora AI Aktywny' : 'AI Spectator Mode Active',
      body: isPl
        ? `Obserwujesz ${warCount} aktywnych wojen globalnych. Użyj prędkości 5x lub 10x, aby śledzić podboje świata.`
        : `Observing ${warCount} active global wars. Use 5x or 10x speed to watch AI superpowers reshape borders.`,
      severity: 'info',
    };
  }

  const player = state.countries[state.playerCountryId];
  if (!player) {
    return {
      headline: isPl ? 'Gotowość Sztabu' : 'Command Ready',
      body: isPl ? 'Wybierz prowincję, aby wydać rozkazy.' : 'Select any province to begin operations.',
      severity: 'info',
    };
  }

  const sum = computeCountrySummaries(state)[player.id];
  const unassimilated = Object.values(state.provinces).filter(
    (p) => p.ownerId === player.id && !p.assimilated,
  ).length;

  if (player.atWarWith.length > 0) {
    const enemyNames = player.atWarWith
      .map((id) => state.countries[id]?.displayName ?? id)
      .slice(0, 2)
      .join(', ');
    if (player.treasury < 15) {
      return {
        headline: isPl ? 'Alarm Wojenny i Skarbiec' : 'War Alert & Low Treasury',
        body: isPl
          ? `Wojna z ${enemyNames}! Skarbiec wynosi ${player.treasury.toFixed(1)} PLN — rozważ ustawę podatkową lub pożyczkę.`
          : `At war with ${enemyNames}! Treasury is ${player.treasury.toFixed(1)} PLN — adjust taxes or mobilize reserves.`,
        severity: 'critical',
      };
    }
    return {
      headline: isPl ? `Operacja Frontowa: ${enemyNames}` : `Frontline Active: ${enemyNames}`,
      body: isPl
        ? `Armia ${sum?.totalArmy.toLocaleString('pl-PL') ?? 0}. Wyznacz zakrzywiony plan bitwy (Pędzel / Marsz) na słabsze prowincje graniczne.`
        : `Fielding ${sum?.totalArmy.toLocaleString('en-US') ?? 0} troops. Plot curved battle plans against exposed enemy border provinces.`,
      severity: 'warning',
    };
  }

  if (player.researchPoints >= 25 && player.techQueue.length === 0) {
    return {
      headline: isPl ? 'Gotowe Badania Technologiczne' : 'Research Points Ready',
      body: isPl
        ? `Masz ${Math.round(player.researchPoints)} RP. Odblokuj nowe technologie w Drzewku Badań (T), aby wzmocnić armię i gospodarkę.`
        : `You have ${Math.round(player.researchPoints)} RP available. Unlock new doctrines in the Tech Tree.`,
      severity: 'info',
    };
  }

  if (unassimilated > 0) {
    return {
      headline: isPl ? 'Asymilacja Nowych Ziem' : 'Integrate Conquered Provinces',
      body: isPl
        ? `${unassimilated} prowincji wymaga asymilacji lub wsparcia armii przed kolejną kampanią.`
        : `${unassimilated} conquered provinces still need assimilation for full tax & defense yield.`,
      severity: 'info',
    };
  }

  return {
    headline: isPl ? 'Sztab Operacyjny Stabilny' : 'Strategic Posture Strong',
    body: isPl
      ? `Bilans +${(sum?.incomePerTurn ?? 0).toFixed(1)} PLN/mies. Buduj fabryki, uniwersytety lub przygotuj sojusze przed ekspansją.`
      : `Net balance +${(sum?.incomePerTurn ?? 0).toFixed(1)} PLN/mo. Expand industry, national laws, or alliances before striking.`,
    severity: 'info',
  };
}

let lastSpokenAt = 0;

export function speakAdvisorLine(
  text: string,
  opts: { lang: Language; voiceEnabled: boolean; muted: boolean },
): void {
  if (!opts.voiceEnabled || opts.muted) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const now = Date.now();
  if (now - lastSpokenAt < 2800) return;
  lastSpokenAt = now;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langMap: Record<Language, string> = {
      pl: 'pl-PL',
      szl: 'pl-PL',
      csb: 'pl-PL',
      en: 'en-US',
      de: 'de-DE',
      uk: 'uk-UA',
      fr: 'fr-FR',
      es: 'es-ES',
    };
    utter.lang = langMap[opts.lang] ?? 'en-US';
    utter.volume = 0.35;
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful no-op in headless environments
  }
}
