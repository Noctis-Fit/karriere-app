/**
 * Version des Spielstandformats. Ändert sich das Format, wird die Zahl erhöht und
 * eine Umstellung ergänzt, damit ältere Spielstände weiter funktionieren.
 */
import type { Welt } from './typen.ts';
import { ergaenzeMarkt } from './markt.ts';
export const VERSION = 2;
/** UMSTELLUNGEN[n] macht aus Version n die Version n + 1. */
export const UMSTELLUNGEN: Record<number, (w: any) => void> = {
  1: w => ergaenzeMarkt(w), // Transfermarkt, Gehälter und Budgets
};

export function stelleUm(roh: any, ziel = VERSION, schritte = UMSTELLUNGEN): Welt {
  if (!roh || typeof roh.version !== 'number' || !roh.spieler || !roh.vereine) throw new Error('Das ist kein gültiger Spielstand.');
  if (roh.version > ziel) throw new Error('Der Spielstand stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.');
  while (roh.version < ziel) { const f = schritte[roh.version]; if (!f) throw new Error(`Spielstand-Version ${roh.version} lässt sich nicht umstellen.`); f(roh); roh.version++; }
  return roh as Welt;
}
