export function formatAreaKm2(areaKm2: number): string {
  if (!Number.isFinite(areaKm2) || areaKm2 < 0) return '0 km²';
  if (areaKm2 >= 1e9) {
    return `${areaKm2.toExponential(2)} km²`;
  }
  return `${Math.round(areaKm2).toLocaleString()} km²`;
}

export function isScientificNotationArea(areaKm2: number): boolean {
  return Number.isFinite(areaKm2) && areaKm2 >= 1e9;
}

export function clampSandboxAreaKm2(areaKm2: number): number {
  if (!Number.isFinite(areaKm2) || areaKm2 <= 0) return 1000;
  return Math.min(1e50, Math.max(1, areaKm2));
}

export const AREA_SCI_TOOLTIP = {
  en: "Don't worry if this looks like a strange number! It's scientific notation meaning an astronomical, nearly infinite size!",
  pl: 'Nie martw się, jeśli ta liczba wygląda dziwnie! To notacja naukowa oznaczająca astronomiczną, niemal nieskończoną wielkość!',
  szl: 'Niy bōj sie tyj liczby! To naukowy zapis ôznaczajōncy ôgrōmno, bezmała nieskōńczōno wielgość!',
  csb: 'Nie bój sã ti liczbë! To je naùkòwô nótacjô, co òznôczô astronomiczną, bezma nieskùńczoną wiôlgòsc!',
  de: 'Keine Sorge wegen der Zahl! Das ist wissenschaftliche Notation für eine astronomisch riesige Größe!',
  uk: 'Не хвилюйтеся через це число! Це наукова нотація, що означає астрономічний, майже безмежний розмір!',
  fr: "Ne vous inquiétez pas de ce nombre ! C'est une notation scientifique désignant une taille astronomique !",
  es: '¡No te preocupes por este número! Es notación científica que significa un tamaño astronómico casi infinito.',
} as const;
