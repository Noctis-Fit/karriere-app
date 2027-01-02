/**
 * Vertragsbestandteile neben Gehalt und Ablöse: Ausstiegsklausel, Beteiligung am Weiterverkauf und Provision der Berater.
 *
 * Belegt ist nur die Größenordnung: In Spanien gehört eine Ausstiegssumme seit 1985 in jeden Profivertrag (en.wikipedia.org/wiki/Buyout_clause).
 * Bei 44 % der internationalen Wechsel mit Ablöse gab es 2016 bis 2020 eine Weiterverkaufsbeteiligung (FIFA, Ten Years of International Transfers).
 * Die Honorare der Klubvermittler lagen 2011 bis 2020 bei rund 7 % und 2025 bei rund 10 % der Ablösen (FIFA: 1,37 von 13,1 Mrd. US-Dollar).
 * Höhe und Verteilung der Klauseln einzelner Spieler sind nicht bekannt. Im Spiel sind sie geschätzt oder entstehen mit neuen Verträgen.
 */
import { buche } from './finanzen.ts';
import { alter } from './datum.ts';
import { landVon } from './lebenslauf.ts';
import { marktwert, runde } from './marktwert.ts';
import { niveau } from './markt.ts';
import { staerke } from './staerke.ts';
import { linie } from './transferstrategie.ts';
import type { Spieler, Wechsel, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

/* ---------- Ausstiegsklausel ---------- */
export const klauselPflicht = (w: Welt, verein: string) => landVon(w, verein) === 'ESP';
/** In Frankreich sind solche Klauseln unüblich, deshalb vereinbaren KI-Vereine dort keine. Das ist unsere Annahme. */
const OHNE = new Set(['FRA']);
/** Klausel, die KI-Vereine in einen neuen Vertrag schreiben. Spieler, die für den Verein eigentlich zu gut sind, setzen sie öfter durch. */
export function neueKlausel(w: Welt, s: Spieler, verein: string, z: Zufall): number | undefined {
  const wert = marktwert(w, s), land = landVon(w, verein); if (klauselPflicht(w, verein)) return runde(wert * (alter(s.geb, w.datum) < 24 ? 3 + z.next() * 2.5 : 1.9 + z.next() * 1.8));
  if (OHNE.has(land ?? '') || wert < 1e6 || !z.chance(will(w, s, verein) ? 0.3 : 0.05)) return undefined; return runde(wert * (1.25 + z.next() * 0.7));
}
/** Verlangt der Spieler bei diesem Verein von sich aus eine Klausel? */
const will = (w: Welt, s: Spieler, verein: string) => staerke(s) >= niveau(w, verein) + 2 && alter(s.geb, w.datum) <= 30;
export interface Klauselwahl { pflicht: boolean; wunsch: boolean; stufen: { summe: number | null; faktor: number }[] }
/** Wie sich eine Klausel auf die Gehaltsforderung auswirkt. Je niedriger sie ist, desto mehr Freiheit gewinnt der Spieler und desto weniger Geld verlangt er. */
export function klauselfaktor(w: Welt, s: Spieler, verein: string, summe?: number | null): number {
  const w0 = will(w, s, verein); if (!summe) return w0 ? 1.06 : 1; const r = summe / marktwert(w, s); return r < 1.05 ? 0.9 : r < 1.45 ? 0.93 : r < 2 ? 0.96 : r < 3 ? 0.99 : w0 ? 1.03 : 1;
}
export function klauselwahl(w: Welt, s: Spieler, verein: string): Klauselwahl {
  const pflicht = klauselPflicht(w, verein), wert = marktwert(w, s); return { pflicht, wunsch: will(w, s, verein), stufen: [...(pflicht ? [] : [null]), ...[1.3, 1.8, 2.5, 4, ...(pflicht ? [8] : [])].map(f => runde(wert * f))].map(summe => ({ summe, faktor: klauselfaktor(w, s, verein, summe) })) };
}
/** Verträge spanischer Vereine zu Beginn einer Karriere und in älteren Spielständen. Die Summen sind geschätzt. Für andere Länder ist nichts bekannt, dort steht anfangs keine Klausel. */
export function ergaenzeKlauseln(w: Welt) {
  if (w.klauseln) return; w.klauseln = true;
  for (const s of Object.values(w.spieler)) { const v = s.leiheVon ?? s.verein; if (v && w.vereine[v] && !s.klausel && klauselPflicht(w, v)) s.klausel = neueKlausel(w, s, v, new Zufall(streuwert(`${w.saat}/${s.id}/klausel`))); }
}

/* ---------- Beteiligung am Weiterverkauf ---------- */
export const MAX_ANTEIL = 0.3;
/** Um so viel senkt eine Beteiligung die geforderte Ablöse: Bei 20 % Beteiligung ist der Verein mit 8 % weniger zufrieden. */
export const nachlass = (anteil: number) => 1 - anteil * 0.4;
/** Beteiligung, die ein KI-Verein beim Verkauf aushandelt */
export function neueBeteiligung(w: Welt, s: Spieler, von: string, z: Zufall): number {
  const a = alter(s.geb, w.datum); return z.chance((a <= 23 ? 0.62 : a <= 27 ? 0.42 : a <= 30 ? 0.2 : 0.05) * linie(w, von).beteiligung) ? z.aus([0.1, 0.1, 0.15, 0.2, 0.2, 0.25]) : 0;
}
/** Beim Verkauf bekommt der frühere Verein seinen Anteil am Gewinn. Bucht das Geld und merkt es am Wechsel. */
export function zahleBeteiligung(w: Welt, s: Spieler, x: Wechsel) {
  const b = s.weiter; if (!b || x.leihe || !x.von || !w.vereine[b.an]) return; const summe = Math.round(Math.max(0, x.abloese - b.basis) * b.anteil); if (!summe) return;
  buche(w.vereine[x.von], 'verkaeufe', -summe); buche(w.vereine[b.an], 'verkaeufe', summe); x.beteiligt = { an: b.an, summe };
}

/* ---------- Berater ---------- */
/** Honorar der Berater. Bei ablösefreien Wechseln verdienen sie stärker am Gehalt. */
export const provision = (abloese: number, gehalt: number, leihe = false) => leihe ? 0 : runde(abloese * 0.06 + gehalt * honorarsatz(abloese));
/** Anteil des Jahresgehalts, den die Berater zusätzlich zu 6 % der Ablöse bekommen */
export const honorarsatz = (abloese: number) => abloese ? 0.05 : 0.12;
