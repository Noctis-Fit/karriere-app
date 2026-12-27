/** Von Lennard festgelegte Spielregeln für Saison, Transfers und Auf-/Abstieg. */
import type { Liga, TabellenZeile, Verein } from './typen.ts';

export const saisonStart = (saison: number) => `${saison}-07-01`;
export const saisonEnde = (saison: number) => `${saison + 1}-06-30`;
export const saisonName = (saison: number) => `${saison}/${String((saison + 1) % 100).padStart(2, '0')}`;

/** Wechsel werden nur am 1. Januar und 1. Juli wirksam. Vereinbart werden dürfen sie jederzeit vorher. */
export function naechsterWechseltermin(datum: string): string {
  const jahr = +datum.slice(0, 4), tag = datum.slice(5);
  return tag <= '01-01' ? `${jahr}-01-01` : tag <= '07-01' ? `${jahr}-07-01` : `${jahr + 1}-01-01`;
}
/** Ab 1. Januar dürfen Spieler, deren Vertrag am 30. Juni endet, ablösefrei für den Sommer verpflichtet werden. */
export const vorvertragErlaubt = (datum: string, vertragBis: string) => vertragBis.slice(5) === '06-30' && datum >= `${vertragBis.slice(0, 4)}-01-01` && datum <= vertragBis;

/** Direkte Auf- und Absteiger zwischen zwei benachbarten Stufen eines Landes. */
export const AUFSTEIGER: Record<string, number> = { GER: 2 };

/**
 * Verschiebt Auf- und Absteiger. Aus der untersten enthaltenen Liga steigt niemand ab,
 * Zweitvertretungen steigen nicht auf (der nächstbeste Verein rückt nach).
 */
export function aufUndAbstieg(ligen: Liga[], tabellen: Record<string, TabellenZeile[]>, vereine: Record<string, Pick<Verein, 'hauptverein'>>): { auf: string[]; ab: string[] } {
  const auf: string[] = [], ab: string[] = [];
  const neu = new Map(ligen.map(l => [l.id, [...l.vereine]]));
  for (const oben of ligen) {
    const unten = ligen.find(l => l.land === oben.land && l.stufe === oben.stufe + 1);
    if (!unten) continue;
    const hoch = tabellen[unten.id].map(z => z.verein).filter(v => !vereine[v].hauptverein).slice(0, AUFSTEIGER[oben.land] ?? 3);
    const runter = tabellen[oben.id].slice(-hoch.length).map(z => z.verein);
    neu.set(oben.id, neu.get(oben.id)!.filter(v => !runter.includes(v)).concat(hoch));
    neu.set(unten.id, neu.get(unten.id)!.filter(v => !hoch.includes(v)).concat(runter));
    auf.push(...hoch); ab.push(...runter);
  }
  for (const l of ligen) l.vereine = neu.get(l.id)!;
  return { auf, ab };
}
