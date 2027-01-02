/** Angaben zum Karrierebeginn als Klubbesitzer. Eigene Datei, damit die Oberfläche nicht den ganzen Spielkern lädt. */
export interface Neugruendung { name: string; kurz: string; farbe: string; stadion: string }
/** `art`: einen Verein kaufen oder in der untersten Liga neu gründen */
export interface Besitzwahl { vermoegen: number; anteil: number; kredit?: boolean; neu?: Neugruendung }
/** Länder, in denen die Mitglieder die Mehrheit der Stimmen behalten müssen */
export const MITGLIEDERLAENDER = ['GER', 'AUT', 'SWE'];
/** So viel Kapital darf ein Investor dort höchstens halten. Der Rest bleibt beim Mutterverein. */
export const HOECHSTENS = 90;
export const PAKETE = { mitglieder: [49, 75, HOECHSTENS], frei: [51, 75, 100] } as const;
export const paketeIn = (land: string): readonly number[] => PAKETE[MITGLIEDERLAENDER.includes(land) ? 'mitglieder' : 'frei'];
export const VERMOEGEN = [10, 100, 1000, 5000].map(x => x * 1e6);
/** Aufschlag auf den Wert der Anteile, wenn der Eigentümer verkaufen will, und Kosten einer Gründung */
export const AUFSCHLAG = 1.25, GRUENDUNG = 250_000;
/** Mittlerer Wert nach Stärke in Mio. Euro, gemessen an 936 Vereinen der echten Kaderdatei */
const WERT: [number, number][] = [[40, 0.24], [45, 0.46], [50, 0.91], [55, 2.7], [60, 7.1], [65, 18.6], [70, 62], [75, 219], [80, 744], [85, 1576], [90, 2600]];
/** Grobe Schätzung für den Startbildschirm, wenn es die Spielwelt noch nicht gibt */
export function schaetzpreis(staerke: number, land: string, anteil: number) {
  const s = Math.min(89.9, Math.max(40, staerke)), i = WERT.findIndex(x => x[0] > s), [a, b] = [WERT[i - 1], WERT[i]], wert = a[1] * (b[1] / a[1]) ** ((s - a[0]) / (b[0] - a[0]));
  return Math.round(wert * 1e6 * (MITGLIEDERLAENDER.includes(land) ? 0.85 : 1) * AUFSCHLAG * anteil / 100 / 1e4) * 1e4;
}
