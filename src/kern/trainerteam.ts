/**
 * Die beiden Trainerämter unter dem Cheftrainer: Co-Trainer und Jugendtrainer.
 * `modus` bleibt bei beiden „trainer“, weil sie keine Vereinsführung sind. Ob jemand die Profis aufstellt, sagt `coacht`.
 * Diese Datei hängt von keinem anderen Teil des Spielkerns ab, damit ihn alle benutzen können.
 */
import type { Amt, Bereich, Schwerpunkt, Trainerarbeit, Welt } from './typen.ts';

export const amtVonNutzer = (w: Pick<Welt, 'amt' | 'modus'>): Amt => w.amt ?? w.modus;
export const istCheftrainer = (w: Welt) => amtVonNutzer(w) === 'trainer';
export const istCoTrainer = (w: Welt) => !!w.verein && amtVonNutzer(w) === 'cotrainer';
export const istJugendtrainer = (w: Welt) => !!w.verein && amtVonNutzer(w) === 'jugendtrainer';
/** Co-Trainer oder Jugendtrainer. Über ihnen steht ein Cheftrainer, den der Computer führt. */
export const unterChef = (w: Welt) => istCoTrainer(w) || istJugendtrainer(w);
/** Hat das Sportgericht den Nutzer gesperrt? Dann ruht sein Amt (wettskandal.ts). */
export const gesperrt = (w: Welt) => !!w.privat?.sperre && w.privat.sperre.bis > w.datum;
/** Stellt der Nutzer die Mannschaft auf? Das gilt für Cheftrainer und für Co-Trainer, die gerade als Interimstrainer einspringen. */
export const coacht = (w: Welt) => !gesperrt(w) && (istCheftrainer(w) || (istCoTrainer(w) && !!w.interim));

export const BEREICHE: Record<Bereich, { name: string; von: number; bis: number }> = {
  technik: { name: 'Technik', von: 0, bis: 8 }, athletik: { name: 'Athletik', von: 8, bis: 14 }, kopf: { name: 'Spielverständnis', von: 14, bis: 23 }, tor: { name: 'Torwartspiel', von: 23, bis: 29 },
};
export const SCHWERPUNKTE: Record<Schwerpunkt, { name: string; text: string }> = {
  ausgewogen: { name: 'Ausgewogen', text: 'Von allem etwas, ohne besonderen Schwerpunkt.' },
  technik: { name: 'Technik', text: 'Ballkontrolle, Passspiel und Abschluss wachsen schneller, Athletik und Spielverständnis langsamer.' },
  athletik: { name: 'Athletik', text: 'Tempo, Ausdauer und Kraft wachsen schneller. Die Spieler erholen sich dafür langsamer.' },
  kopf: { name: 'Taktik', text: 'Stellungsspiel, Entscheidungen und Übersicht wachsen schneller, Technik und Athletik langsamer.' },
  erholung: { name: 'Erholung', text: 'Die Spieler sind schneller wieder fit, entwickeln sich aber langsamer.' },
};
export const MAX_FOERDERN = 3;
/** Arbeitsstand im jetzigen Amt. Nach einem Wechsel von Verein oder Amt beginnt er neu. */
export function arbeitVon(w: Welt): Trainerarbeit {
  const amt = amtVonNutzer(w), a = w.arbeit; if (a && a.verein === w.verein && a.amt === amt) return a;
  return w.arbeit = { verein: w.verein, amt, seit: w.datum, schwerpunkt: 'ausgewogen', foerdern: [], team: 'U19', aufgerueckt: 0 };
}
