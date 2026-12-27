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

/**
 * Wer in einem Entscheidungsspiel steht: Tabellenplatz in der unteren Liga (Zahl), `oben` für den am besten platzierten
 * Abstiegskandidaten der oberen Liga oder der Sieger früherer Paarungen. `besser:A,B` meint den in der Tabelle
 * besser platzierten der beiden Sieger, `schlechter:A,B` den anderen.
 */
export type Teilnehmer = number | 'oben' | `sieger:${string}` | `besser:${string}` | `schlechter:${string}`;
export interface Paarung {
  id: string; runde: string;
  /** Heimrecht im einzigen Spiel oder im Rückspiel */
  heim: Teilnehmer; gast: Teilnehmer; spiele: 1 | 2;
  /** Bei Gleichstand kommt der besser platzierte Verein weiter statt Elfmeterschießen. */
  vorteil?: boolean; neutral?: boolean;
}
export interface Aufstiegsregel {
  /** Plätze, die direkt auf- und absteigen */
  direkt: number;
  /** Runden der Relegation oder der Aufstiegsspiele. Der Sieger der letzten Paarung spielt nächste Saison oben. */
  runden: Paarung[][];
}
const zweimal = (id: string, runde: string, heim: Teilnehmer, gast: Teilnehmer, vorteil = false): Paarung => ({ id, runde, heim, gast, spiele: 2, ...(vorteil && { vorteil }) });
const einmal = (id: string, runde: string, heim: Teilnehmer, gast: Teilnehmer, mehr: Partial<Paarung> = {}): Paarung => ({ id, runde, heim, gast, spiele: 1, ...mehr });
/** Regeln der Saison 2026/27 laut den Ligaartikeln der Wikipedia. */
const REGEL: Record<string, Aufstiegsregel> = {
  GER: { direkt: 2, runden: [[zweimal('R', 'Relegation', 3, 'oben')]] },
  ENG: { direkt: 2, runden: [
    [einmal('A', 'Aufstiegsspiele, 1. Runde', 5, 8), einmal('B', 'Aufstiegsspiele, 1. Runde', 6, 7)],
    [zweimal('C', 'Aufstiegsspiele, Halbfinale', 3, 'schlechter:A,B'), zweimal('D', 'Aufstiegsspiele, Halbfinale', 4, 'besser:A,B')],
    [einmal('F', 'Aufstiegsspiele, Finale', 'besser:C,D', 'schlechter:C,D', { neutral: true })]] },
  ESP: { direkt: 2, runden: [
    [zweimal('A', 'Aufstiegsspiele, Halbfinale', 3, 6, true), zweimal('B', 'Aufstiegsspiele, Halbfinale', 4, 5, true)],
    [zweimal('F', 'Aufstiegsspiele, Finale', 'besser:A,B', 'schlechter:A,B', true)]] },
  ITA: { direkt: 2, runden: [
    [einmal('A', 'Aufstiegsspiele, 1. Runde', 5, 8, { vorteil: true }), einmal('B', 'Aufstiegsspiele, 1. Runde', 6, 7, { vorteil: true })],
    [zweimal('C', 'Aufstiegsspiele, Halbfinale', 3, 'sieger:B', true), zweimal('D', 'Aufstiegsspiele, Halbfinale', 4, 'sieger:A', true)],
    [zweimal('F', 'Aufstiegsspiele, Finale', 'besser:C,D', 'schlechter:C,D', true)]] },
  FRA: { direkt: 2, runden: [
    [einmal('A', 'Aufstiegsspiele, 1. Runde', 4, 5)], [einmal('B', 'Aufstiegsspiele, 2. Runde', 3, 'sieger:A')],
    [zweimal('F', 'Relegation', 'oben', 'sieger:B')]] },
};
export const aufstiegsregel = (land: string): Aufstiegsregel => REGEL[land] ?? { direkt: 3, runden: [] };
/** Spielt auch ein Verein der oberen Liga mit? Wenn nicht, steigt dessen Platz in jedem Fall ab. */
export const mitOberem = (r: Aufstiegsregel) => r.runden.some(x => x.some(p => p.heim === 'oben' || p.gast === 'oben'));
/** Tabellenplätze der unteren Liga, die an den Entscheidungsspielen teilnehmen. */
export const spielplaetze = (r: Aufstiegsregel) => r.runden.flat().flatMap(p => [p.heim, p.gast]).filter((x): x is number => typeof x === 'number');

/** Ligen, die nach der Hauptrunde in Gruppen geteilt werden. Alle Punkte bleiben erhalten. */
export interface Teilung { anzahl: number; durchgaenge: number; gruppen: { name: string; plaetze: number; durchgaenge: number }[] }
const halb = (anzahl: number, durchgaenge: number, oben: number, je: number, jeUnten = je): Teilung => ({ anzahl, durchgaenge, gruppen: [{ name: 'Meisterrunde', plaetze: oben, durchgaenge: je }, { name: 'Abstiegsrunde', plaetze: anzahl - oben, durchgaenge: jeUnten }] });
/** Laut den Ligaartikeln der Saison 2026/27 (Kalenderjahr-Ligen: 2026). Halbierte Punkte und Endrunden im K.-o.-System sind vereinfacht. */
const TEILUNG: Record<string, Teilung> = {
  SUI: halb(12, 3, 6, 1), SCO: halb(12, 3, 6, 1), NIR: halb(12, 3, 6, 1), ALB: halb(10, 3, 4, 1), DEN: halb(12, 2, 6, 2), SVK: halb(12, 2, 6, 2), WAL: halb(16, 2, 6, 1), GIB: halb(11, 2, 6, 1), MLT: halb(12, 2, 6, 1),
  FIN: halb(12, 2, 6, 1), ISL: halb(12, 2, 6, 1), ISR: halb(14, 2, 6, 2, 1), CYP: halb(14, 2, 6, 2, 1), ROU: halb(16, 2, 6, 2, 1),
  AUT: { anzahl: 12, durchgaenge: 2, gruppen: [{ name: 'Meistergruppe', plaetze: 6, durchgaenge: 2 }, { name: 'Qualifikationsgruppe', plaetze: 6, durchgaenge: 2 }] },
  GRE: { anzahl: 14, durchgaenge: 2, gruppen: [{ name: 'Meisterrunde', plaetze: 4, durchgaenge: 2 }, { name: 'Europarunde', plaetze: 4, durchgaenge: 2 }, { name: 'Abstiegsrunde', plaetze: 6, durchgaenge: 2 }] },
  BUL: { anzahl: 14, durchgaenge: 2, gruppen: [{ name: 'Meisterrunde', plaetze: 4, durchgaenge: 2 }, { name: 'Europarunde', plaetze: 4, durchgaenge: 2 }, { name: 'Abstiegsrunde', plaetze: 6, durchgaenge: 1 }] },
  CZE: { anzahl: 16, durchgaenge: 2, gruppen: [{ name: 'Meisterrunde', plaetze: 6, durchgaenge: 1 }, { name: 'Europarunde', plaetze: 4, durchgaenge: 1 }, { name: 'Abstiegsrunde', plaetze: 6, durchgaenge: 1 }] },
};
export const teilung = (l: Pick<Liga, 'land' | 'stufe' | 'vereine'>): Teilung | null => { const t = l.stufe === 1 ? TEILUNG[l.land] : undefined; return t && t.anzahl === l.vereine.length ? t : null; };
/** Wie oft in obersten Ligen ohne Teilung jeder gegen jeden spielt. Sonst zweimal, in sehr kleinen Ligen viermal. */
const DURCHGAENGE: Record<string, number> = { AND: 3, ARM: 3, AZE: 3, FRO: 3, HUN: 3, MDA: 4, BIH: 4, EST: 4, GEO: 4, KVX: 4, CRO: 4, LVA: 4, LTU: 4, MNE: 4, MKD: 4, IRL: 4, SVN: 4 };
export const durchgaenge = (l: Pick<Liga, 'land' | 'stufe' | 'vereine'>) => teilung(l)?.durchgaenge ?? (l.vereine.length > 12 ? 2 : (l.stufe === 1 && DURCHGAENGE[l.land]) || (l.vereine.length < 11 ? 4 : 2));
/** Bei ungerader Vereinszahl hat an jedem Spieltag ein Verein frei. */
const tageJe = (n: number) => n % 2 ? n : n - 1;
export const hauptrunde = (t: Teilung) => tageJe(t.anzahl) * t.durchgaenge;
export const alleSpieltage = (t: Teilung) => hauptrunde(t) + Math.max(...t.gruppen.map(g => gruppentage(g)));
export const gruppentage = (g: Teilung['gruppen'][number]) => tageJe(g.plaetze) * g.durchgaenge;
/** Zahl der Spieltage einer Liga in einer Saison */
export const spieltage = (l: Pick<Liga, 'land' | 'stufe' | 'vereine'>) => { const t = teilung(l); return t ? alleSpieltage(t) : tageJe(l.vereine.length) * durchgaenge(l); };

type Vereine = Record<string, Pick<Verein, 'hauptverein'>>;
/** Aufstiegsberechtigte in Tabellenreihenfolge. Zweitvertretungen steigen nicht auf, der nächstbeste Verein rückt nach. */
export const aufstiegsplaetze = (t: TabellenZeile[], vereine: Vereine) => t.map(z => z.verein).filter(v => !vereine[v].hauptverein);
export interface Ligatausch { liga: string; auf: string[]; ab: string[] }
/** Verschiebt Auf- und Absteiger. Aus der untersten enthaltenen Liga eines Landes steigt niemand ab. */
export function aufUndAbstieg(ligen: Liga[], tabellen: Record<string, TabellenZeile[]>, vereine: Vereine, sieger: Record<string, string> = {}): Ligatausch[] {
  const erg: Ligatausch[] = [], neu = new Map(ligen.map(l => [l.id, [...l.vereine]]));
  for (const oben of ligen) {
    const unten = ligen.find(l => l.land === oben.land && l.stufe === oben.stufe + 1); if (!unten) continue;
    const r = aufstiegsregel(oben.land), reihe = aufstiegsplaetze(tabellen[unten.id], vereine), auf = reihe.slice(0, r.direkt), ab = tabellen[oben.id].slice(-auf.length).map(z => z.verein);
    if (r.runden.length) {
      // Ohne ausgespielten Sieger bleibt bei der Relegation der obere Verein drin, bei Aufstiegsspielen rückt der Nächste auf.
      const letzter = tabellen[oben.id].at(-r.direkt - 1)?.verein, dritter = sieger[oben.id] ?? (mitOberem(r) ? letzter : reihe[r.direkt]);
      if (letzter && dritter && dritter !== letzter) { auf.push(dritter); ab.push(letzter); }
    }
    neu.set(oben.id, neu.get(oben.id)!.filter(v => !ab.includes(v)).concat(auf)); neu.set(unten.id, neu.get(unten.id)!.filter(v => !auf.includes(v)).concat(ab));
    erg.push({ liga: oben.id, auf, ab });
  }
  for (const l of ligen) l.vereine = neu.get(l.id)!;
  return erg;
}
