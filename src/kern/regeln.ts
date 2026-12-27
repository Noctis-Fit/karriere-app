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

/** Direkte Auf- und Absteiger zwischen zwei benachbarten Stufen eines Landes und ob es dazu eine Relegation gibt. */
const REGEL: Record<string, { direkt: number; relegation: boolean }> = { GER: { direkt: 2, relegation: true } };
export const aufstiegsregel = (land: string) => REGEL[land] ?? { direkt: 3, relegation: false };

type Vereine = Record<string, Pick<Verein, 'hauptverein'>>;
/** Aufstiegsberechtigte in Tabellenreihenfolge. Zweitvertretungen steigen nicht auf, der nächstbeste Verein rückt nach. */
export const aufstiegsplaetze = (t: TabellenZeile[], vereine: Vereine) => t.map(z => z.verein).filter(v => !vereine[v].hauptverein);
/** Drittletzter der oberen und Dritter der unteren Liga (bei zwei direkten Plätzen). */
export function relegationspaar(oben: TabellenZeile[], unten: TabellenZeile[], vereine: Vereine, land: string): [string, string] | null {
  const n = aufstiegsregel(land).direkt, o = oben.at(-n - 1)?.verein, u = aufstiegsplaetze(unten, vereine)[n]; return o && u ? [o, u] : null;
}
export interface Ligatausch { liga: string; auf: string[]; ab: string[] }
/** Verschiebt Auf- und Absteiger. Aus der untersten enthaltenen Liga eines Landes steigt niemand ab. */
export function aufUndAbstieg(ligen: Liga[], tabellen: Record<string, TabellenZeile[]>, vereine: Vereine, sieger: Record<string, string> = {}): Ligatausch[] {
  const erg: Ligatausch[] = [], neu = new Map(ligen.map(l => [l.id, [...l.vereine]]));
  for (const oben of ligen) {
    const unten = ligen.find(l => l.land === oben.land && l.stufe === oben.stufe + 1); if (!unten) continue;
    const n = aufstiegsregel(oben.land).direkt, auf = aufstiegsplaetze(tabellen[unten.id], vereine).slice(0, n), ab = tabellen[oben.id].slice(-auf.length).map(z => z.verein);
    const paar = sieger[oben.id] ? relegationspaar(tabellen[oben.id], tabellen[unten.id], vereine, oben.land) : null;
    if (paar && sieger[oben.id] === paar[1]) { auf.push(paar[1]); ab.push(paar[0]); }
    neu.set(oben.id, neu.get(oben.id)!.filter(v => !ab.includes(v)).concat(auf)); neu.set(unten.id, neu.get(unten.id)!.filter(v => !auf.includes(v)).concat(ab));
    erg.push({ liga: oben.id, auf, ab });
  }
  for (const l of ligen) l.vereine = neu.get(l.id)!;
  return erg;
}
