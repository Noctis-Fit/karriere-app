/**
 * Verzeichnis der Spiele nach Tag, Wettbewerb und Verein. Große Spielwelten haben über 40.000 Spiele je Saison, und viele Stellen
 * brauchen täglich nur eine Handvoll davon. Das Verzeichnis steht nicht im Spielstand. Es merkt selbst, wenn die Liste ausgetauscht
 * oder hinten ergänzt wurde. Wer die Liste umsortiert, muss `sortiereSpiele` benutzen.
 */
import type { Spiel, Welt } from './typen.ts';

type Fach = Map<string, Spiel[]>;
let buch: { liste: Spiel[]; laenge: number; letztes: Spiel | undefined; tag: Fach; liga: Fach; verein: Fach } | null = null;
const lege = (f: Fach, k: string, s: Spiel) => { const l = f.get(k); if (l) l.push(s); else f.set(k, [s]); };
function verzeichnis(liste: Spiel[]) {
  if (buch?.liste !== liste || liste.length < buch.laenge || liste[buch.laenge - 1] !== buch.letztes) buch = { liste, laenge: 0, letztes: undefined, tag: new Map(), liga: new Map(), verein: new Map() };
  for (; buch.laenge < liste.length; buch.laenge++) { const s = liste[buch.laenge]; lege(buch.tag, s.datum, s); lege(buch.liga, s.liga, s); lege(buch.verein, s.h, s); lege(buch.verein, s.a, s); }
  buch.letztes = liste.at(-1); return buch;
}
/** Kleine Listen, etwa die eines Turniers, sind ohne Verzeichnis schneller durchsucht und sollen das große nicht verdrängen. */
const KLEIN = 400, LEER: readonly Spiel[] = [];
const suche = (liste: Spiel[], fach: 'tag' | 'liga' | 'verein', k: string, passt: (s: Spiel) => boolean): readonly Spiel[] => liste.length < KLEIN ? liste.filter(passt) : verzeichnis(liste)[fach].get(k) ?? LEER;
/** Alle Spiele eines Tages, einer Liga oder eines Vereins in der Reihenfolge der Liste. Nur lesen. */
export const spieleAm = (w: Welt, datum: string) => suche(w.spiele, 'tag', datum, s => s.datum === datum);
export const spieleDerLiga = (spiele: Spiel[], liga: string) => suche(spiele, 'liga', liga, s => s.liga === liga);
export const spieleVonVerein = (w: Welt, verein: string) => suche(w.spiele, 'verein', verein, s => s.h === verein || s.a === verein);
/** Ordnet nach Datum, zum Beispiel nachdem Pokalspiele dazugekommen sind. */
export function sortiereSpiele(w: Welt) { w.spiele.sort((a, b) => a.datum.localeCompare(b.datum)); buch = null; }
