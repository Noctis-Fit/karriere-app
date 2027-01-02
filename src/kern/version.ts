/**
 * Version des Spielstandformats. Ändert sich das Format, wird die Zahl erhöht und
 * eine Umstellung ergänzt, damit ältere Spielstände weiter funktionieren.
 */
import type { Spieler, Welt } from './typen.ts';
import { kurzeZahl, saisonwerte } from './welt.ts';
import { ergaenzeMarkt } from './markt.ts';
import { benenneUm } from './umbenennung.ts';
export const VERSION = 4;
/** Der Spielstand ist heil, nur die App ist zu alt für ihn. */
export class ZuNeu extends Error {}
/** UMSTELLUNGEN[n] macht aus Version n die Version n + 1. */
export const UMSTELLUNGEN: Record<number, (w: any) => void> = {
  1: w => ergaenzeMarkt(w), // Transfermarkt, Gehälter und Budgets
  // Lebensläufe stehen kürzer im Speicher. Lange Nachkommastellen fallen weg, sie machten einen großen Teil des Spielstands aus.
  2: w => { for (const s of [...Object.values(w.spieler), ...(w.jugend?.kader ?? [])] as Spieler[]) { s.pot = kurzeZahl(s.pot); s.form = kurzeZahl(s.form); s.hist = s.hist.map(h => ({ ...h, ...saisonwerte(h), ...(h.pokal && { pokal: saisonwerte(h.pokal) }) })); } },
  3: benenneUm, // Neue Namen für Medien, Netzwerke und erfundene Personen
};

export function stelleUm(roh: any, ziel = VERSION, schritte = UMSTELLUNGEN): Welt {
  if (!roh || typeof roh.version !== 'number' || !roh.spieler || !roh.vereine) throw new Error('Das ist kein gültiger Spielstand.');
  if (roh.version > ziel) throw new ZuNeu('Der Spielstand stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.');
  while (roh.version < ziel) { const f = schritte[roh.version]; if (!f) throw new Error(`Spielstand-Version ${roh.version} lässt sich nicht umstellen.`); f(roh); roh.version++; }
  return roh as Welt;
}
