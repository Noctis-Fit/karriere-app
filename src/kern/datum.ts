/** Datumsangaben sind Texte im Format JJJJ-MM-TT und damit direkt vergleichbar. */
const ms = (d: string) => tagNr(d) * 864e5;
const ziffern = (d: string, von: number, bis: number) => { let n = 0; for (let i = von; i < bis; i++) n = n * 10 + d.charCodeAt(i) - 48; return n; };
/** Tage seit dem 1. Januar 1970, nur mit ganzen Zahlen gerechnet. Das ist viel schneller, als jedes Datum einlesen zu lassen. */
function tagNr(d: string) {
  const m = ziffern(d, 5, 7), j = ziffern(d, 0, 4) - (m < 3 ? 1 : 0), jh = Math.floor(j / 100); // Das Jahr beginnt im März, dann steht der Schalttag am Ende.
  return 365 * j + Math.floor(j / 4) - jh + Math.floor(jh / 4) + Math.floor((153 * ((m + 9) % 12) + 2) / 5) + ziffern(d, 8, 10) - 719469;
}
/** Dieselben Rechnungen fallen je Spieltag tausendfach an, deshalb werden Ergebnisse gemerkt. */
const gemerkt = new Map<string, string>();
export function plusTage(d: string, n: number): string {
  const k = `${d}${n}`; let r = gemerkt.get(k); if (r) return r;
  if (gemerkt.size > 5000) gemerkt.clear(); r = new Date(ms(d) + n * 864e5).toISOString().slice(0, 10); gemerkt.set(k, r); return r;
}
export const tageZwischen = (a: string, b: string) => tagNr(b) - tagNr(a);
/** 0 = Sonntag bis 6 = Samstag */
export const wochentag = (d: string) => new Date(ms(d)).getUTCDay();
export function alter(geb: string, am: string) {
  const j = +am.slice(0, 4) - +geb.slice(0, 4);
  return am.slice(5) < geb.slice(5) ? j - 1 : j;
}
const TAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const zeige = (d: string) => `${+d.slice(8)}.${+d.slice(5, 7)}.${d.slice(0, 4)}`;
export const zeigeMitTag = (d: string) => `${TAGE[wochentag(d)]}, ${zeige(d)}`;
