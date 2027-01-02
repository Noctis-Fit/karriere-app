/**
 * Die beiden Trainerämter unter dem Cheftrainer: Co-Trainer und Jugendtrainer.
 * `modus` bleibt bei beiden „trainer“, weil sie keine Vereinsführung sind. Ob jemand die Profis aufstellt, sagt `coacht`.
 * Diese Datei hängt von keinem anderen Teil des Spielkerns ab, damit ihn alle benutzen können.
 */
import type { Amt, Bereich, Schwerpunkt, Spieler, Trainerarbeit, Welt } from './typen.ts';

export const amtVonNutzer = (w: Pick<Welt, 'amt' | 'modus'>): Amt => w.amt ?? w.modus;
/** Auch im gemeinsamen Modus ist der Nutzer Cheftrainer, obwohl sein Amt `sportdirektor` heißt. */
export const istCheftrainer = (w: Welt) => amtVonNutzer(w) === 'trainer' || !!w.vereint;
/** Reiner Fußballer: Der Trainer stellt auf, der Verein entscheidet. Gilt auch ohne Verein. */
export const istSpieler = (w: Pick<Welt, 'amt' | 'modus'>) => amtVonNutzer(w) === 'spieler';
/** Ist das der Spieler, den der Nutzer verkörpert? */
export const binIch = (w: Pick<Welt, 'ich'>, id: string | null | undefined) => !!w.ich && w.ich.id === id;
export const meinSpieler = (w: Welt): Spieler | null => (w.ich && w.spieler[w.ich.id]) ?? null;
export const istCoTrainer = (w: Welt) => !!w.verein && amtVonNutzer(w) === 'cotrainer';
export const istJugendtrainer = (w: Welt) => !!w.verein && amtVonNutzer(w) === 'jugendtrainer';
/** Vorsprung oder Rückstand des eigenen Spielers in den Augen des Trainers, in Stärkepunkten. Eine Zusage zählt extra. */
export const zuneigung = (w: Welt) => w.ich && istSpieler(w) ? Math.min(3.5, Math.max(-3.5, (w.ich.trainer - 50) * 0.08)) + (w.ich.versprochen && w.ich.versprochen >= w.datum ? 2.5 : 0) : 0;
/** Co-Trainer, Jugendtrainer oder Spieler. Über ihnen steht ein Cheftrainer, den der Computer führt. */
export const unterChef = (w: Welt) => istCoTrainer(w) || istJugendtrainer(w) || (!!w.verein && istSpieler(w));
/** Hat das Sportgericht den Nutzer gesperrt? Dann ruht sein Amt (wettskandal.ts). */
export const gesperrt = (w: Welt) => !!w.privat?.sperre && w.privat.sperre.bis > w.datum;
/** Wo 50+1 gilt, behalten die Mitglieder die Mehrheit der Stimmen. Verliert der Besitzer ihren Rückhalt, sperren sie sich gegen große Entscheidungen. */
export const BLOCKADE = 30;
export const blockiert = (w: Welt) => !!w.verein && !!w.besitz?.mitglieder && (w.vorstand?.vertrauen ?? 50) < BLOCKADE;
export const pruefeMitglieder = (w: Welt) => { if (blockiert(w)) throw new Error(`Die Mitglieder blockieren diese Entscheidung, bis dein Rückhalt wieder bei ${BLOCKADE} von 100 liegt.`); };
/** Der Besitzer ist absetzbar, wenn er weniger als die Hälfte hält. Unter 50+1 erst, wenn ein anderer Investor mehr hält als er, denn die Mehrheit haben dort immer die Mitglieder. */
export const absetzbar = (w: Welt) => { const b = w.besitz; return !b || (b.mitglieder ? b.andere.some(x => x.art !== 'verein' && x.anteil > b.anteil) : b.anteil < 50); };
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
