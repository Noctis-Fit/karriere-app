/** Datumsangaben sind Texte im Format JJJJ-MM-TT und damit direkt vergleichbar. */
const ms = (d: string) => Date.parse(d + 'T00:00:00Z');
export const plusTage = (d: string, n: number) => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10);
export const tageZwischen = (a: string, b: string) => Math.round((ms(b) - ms(a)) / 864e5);
/** 0 = Sonntag bis 6 = Samstag */
export const wochentag = (d: string) => new Date(ms(d)).getUTCDay();
export function alter(geb: string, am: string) {
  const j = +am.slice(0, 4) - +geb.slice(0, 4);
  return am.slice(5) < geb.slice(5) ? j - 1 : j;
}
const TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const zeige = (d: string) => `${+d.slice(8)}.${+d.slice(5, 7)}.${d.slice(0, 4)}`;
export const zeigeMitTag = (d: string) => `${TAGE[wochentag(d)]}, ${zeige(d)}`;
