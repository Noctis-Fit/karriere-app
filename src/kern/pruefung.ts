/** Prüft eine geladene Spielwelt auf Schäden, die eine Prüfsumme nicht erkennt, und entfernt doppelte Datensätze. */
import type { Welt } from './typen.ts';

/** Wirft einen Fehler, wenn sich mit dieser Spielwelt nicht weiterspielen lässt. Dann wird eine ältere Fassung versucht. */
export function pruefeWelt(w: Welt) {
  const nein = (t: string) => { throw new Error(`Der Spielstand ist unvollständig: ${t}.`); };
  if (!/^\d{4}-\d\d-\d\d$/.test(w.datum)) nein('Das Datum fehlt');
  if (!Array.isArray(w.spiele)) nein('Der Spielplan fehlt');
  if (!Object.keys(w.spieler).length) nein('Die Spieler fehlen');
  if (w.verein && !w.vereine[w.verein]) nein('Dein Verein fehlt');
}
/** Behält von jedem Spiel und jeder Nachricht mit derselben Kennung nur einen Eintrag. Liefert, wie viele wegfielen. */
export function entferneDoppelte(w: Welt): number {
  const einmal = <T extends { id: string | number }>(l: T[], besser: (a: T, b: T) => boolean = () => false): T[] => {
    const m = new Map<string | number, T>(); for (const x of l) { const da = m.get(x.id); if (!da || besser(x, da)) m.set(x.id, x); } return m.size === l.length ? l : [...m.values()];
  };
  // Steht ein Spiel mit und ohne Ergebnis da, zählt das gespielte.
  const vorher = w.spiele.length + w.post.length; w.spiele = einmal(w.spiele, (a, b) => !!a.erg && !b.erg); w.post = einmal(w.post);
  return vorher - w.spiele.length - w.post.length;
}
