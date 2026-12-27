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
const halbfinale = (runde: string, a: Teilnehmer, d: Teilnehmer, b: Teilnehmer, c: Teilnehmer, spiele: 1 | 2 = 2): Paarung[] => [{ id: 'A', runde, heim: a, gast: d, spiele }, { id: 'B', runde, heim: b, gast: c, spiele }];
const finale = (mehr: Partial<Paarung> = {}): Paarung[] => [einmal('F', 'Aufstiegsspiele, Finale', 'besser:A,B', 'schlechter:A,B', mehr)];
const vier = (von: number, spiele: 1 | 2 = 2, mehr: Partial<Paarung> = {}): Paarung[][] => [halbfinale('Aufstiegsspiele, Halbfinale', von, von + 3, von + 1, von + 2, spiele), finale(mehr)];
const relegation = (platz: number): Paarung[][] => [[zweimal('R', 'Relegation', platz, 'oben')]];
/**
 * Regeln der Saison 2026/27 laut den Ligaartikeln der Wikipedia. Die Zahl hinter dem Land ist die Stufe der oberen Liga, ohne Zahl die erste.
 * Hat die untere Ebene mehrere Staffeln, zählen zuerst alle Meister, dann alle Zweiten und so weiter (je Gruppe nach Punkten je Spiel).
 * Vereinfacht sind Spanien ab der dritten Ebene (die Zweiten steigen direkt auf) und die Zahl der Aufsteiger in die Regionalligen.
 */
const REGEL: Record<string, Aufstiegsregel> = {
  GER3: { direkt: 3, runden: [[zweimal('R', 'Aufstiegsspiele zur 3. Liga', 4, 5)]] },
  ENG2: { direkt: 2, runden: vier(3, 2, { neutral: true }) }, ENG3: { direkt: 3, runden: vier(4, 2, { neutral: true }) }, ENG4: { direkt: 1, runden: vier(2, 1, { neutral: true }) }, ENG5: { direkt: 2, runden: vier(3, 1) },
  ESP2: { direkt: 4, runden: [] }, ESP3: { direkt: 5, runden: [] }, ITA2: { direkt: 3, runden: vier(4) }, FRA2: { direkt: 2, runden: relegation(3) },
  NED: { direkt: 2, runden: vier(3) }, POR: { direkt: 2, runden: relegation(3) }, BEL: { direkt: 1, runden: [] }, AUT: { direkt: 1, runden: [] }, SUI: { direkt: 1, runden: relegation(2) }, TUR: { direkt: 2, runden: vier(3) }, POL: { direkt: 2, runden: vier(3, 1) },
  SCO4: { direkt: 1, runden: [] }, POR2: { direkt: 2, runden: [] }, MDA: { direkt: 1, runden: [] }, HUN2: { direkt: 2, runden: [] }, ROU2: { direkt: 5, runden: [] }, GRE2: { direkt: 4, runden: [] },
  SCO: { direkt: 1, runden: relegation(2) }, DEN: { direkt: 2, runden: [] }, SWE: { direkt: 2, runden: relegation(3) }, NOR: { direkt: 2, runden: relegation(3) }, GRE: { direkt: 2, runden: [] },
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
/** Die Premier League 2 spielt 20 Runden, obwohl 31 Vereine dabei sind. Bei ungerader Zahl kommt eine Runde für alle dazu, die einmal frei hatten. */
export const U21_SPIELE = 20;
type Ligaart = Pick<Liga, 'land' | 'stufe'> & { vereine?: string[]; ueber?: string[] };
/** Alle Staffeln der nächsttieferen Ebene, aus denen man in diese Liga aufsteigt. Regionalligen haben zum Beispiel nur die Oberligen ihres Gebiets. */
export const darunter = <L extends Ligaart>(ligen: L[], oben: Ligaart & { id: string }): L[] => ligen.filter(l => l.land === oben.land && l.stufe === oben.stufe + 1 && (!l.ueber || l.ueber.includes(oben.id)));
/** Untere Ligen spielen auf Wunsch nur im eigenen Land mit: ab der dritten Ebene, in Deutschland ab der Regionalliga */
export const untereLiga = (l: { land: string; stufe: number; art?: 'u21' }) => l.art !== 'u21' && l.stufe > (l.land === 'GER' ? 3 : 2);
/** Ligen, in die man aus dieser Liga aufsteigt */
export const darueber = <L extends Ligaart & { id: string }>(ligen: L[], unten: Ligaart): L[] => ligen.filter(l => l.land === unten.land && l.stufe === unten.stufe - 1 && (!unten.ueber || unten.ueber.includes(l.id)));
/** Regel für den Aufstieg in die angegebene Liga. Ohne eigenen Eintrag steigen je nach Größe ein bis drei Vereine auf, bei mehreren Staffeln alle Meister. */
export function aufstiegsregel(oben: Ligaart, staffeln = 1): Aufstiegsregel {
  const r = REGEL[oben.land + (oben.stufe > 1 ? oben.stufe : '')] ?? (oben.land === 'GER' && oben.stufe === 2 ? REGEL.GER : undefined); if (r) return r;
  const n = oben.vereine?.length ?? 18; return { direkt: staffeln > 1 ? staffeln : n >= 18 ? 3 : n >= 12 ? 2 : 1, runden: [] };
}
/** Regel für den Aufstieg in diese Liga. Führen dieselben Staffeln in mehrere höhere Ligen (Serie D in drei Gruppen der Serie C), teilen sich diese die Meister. */
export const regelFuer = (ligen: Liga[], oben: Liga): Aufstiegsregel => aufstiegsregel(oben, Math.max(1, Math.ceil(darunter(ligen, oben).reduce((n, l) => n + 1 / darueber(ligen, l).length, 0) - 1e-9)));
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
/** Wie oft in kleinen Ligen ohne Teilung jeder gegen jeden spielt. Sonst zweimal. */
const DURCHGAENGE: Record<string, number> = { AND: 3, ARM: 3, AND2: 4, AZE: 3, FRO: 3, HUN: 3, MDA: 4, MDA2: 4, BIH: 4, EST: 4, GEO: 4, KVX: 4, CRO: 4, LVA: 4, LTU: 4, MNE: 4, MKD: 4, IRL: 4, SVN: 4, SCO2: 4, SCO3: 4, SCO4: 4, SUI2: 4, IRL2: 4, EST2: 4, MNE2: 4, DEN2: 3, DEN3: 3, FIN2: 3, CRO2: 3, NIR2: 3 };
export const durchgaenge = (l: Pick<Liga, 'land' | 'stufe' | 'vereine'>) => teilung(l)?.durchgaenge ?? (l.vereine.length > 12 ? 2 : DURCHGAENGE[l.land + (l.stufe > 1 ? l.stufe : '')] ?? 2);
/** Bei ungerader Vereinszahl hat an jedem Spieltag ein Verein frei. */
const tageJe = (n: number) => n % 2 ? n : n - 1;
export const hauptrunde = (t: Teilung) => tageJe(t.anzahl) * t.durchgaenge;
export const alleSpieltage = (t: Teilung) => hauptrunde(t) + Math.max(...t.gruppen.map(g => gruppentage(g)));
export const gruppentage = (g: Teilung['gruppen'][number]) => tageJe(g.plaetze) * g.durchgaenge;
/** Zahl der Spieltage einer Liga in einer Saison */
export const spieltage = (l: Pick<Liga, 'land' | 'stufe' | 'vereine' | 'art'>) => { if (l.art === 'u21' && l.vereine.length > U21_SPIELE + 1) return U21_SPIELE + l.vereine.length % 2; const t = teilung(l); return t ? alleSpieltage(t) : tageJe(l.vereine.length) * durchgaenge(l); };

type Vereine = Record<string, Pick<Verein, 'hauptverein'> & { liga?: string; ort?: [number, number] }>;
/**
 * Aufstiegsberechtigte in Tabellenreihenfolge. Zweitvertretungen steigen nicht in die beiden höchsten Ligen auf und nie in die Liga
 * ihrer ersten Mannschaft. Der nächstbeste Verein rückt nach.
 */
export const aufstiegsplaetze = (t: TabellenZeile[], vereine: Vereine, ziel = 2, ligen: Pick<Liga, 'id' | 'stufe'>[] = []) => t.map(z => z.verein).filter(v => { const h = vereine[v].hauptverein; return !h || (ziel > 2 && (ligen.find(l => l.id === vereine[h]?.liga)?.stufe ?? 9) < ziel); });
/** Welche Regionalliga ihren Meister direkt in die 3. Liga schickt: West und Südwest immer, der dritte Platz wechselt (2026/27 Nordost, danach angenommen). */
const DIREKTPLATZ = ['de4no', 'de4b', 'de4n'];
/** Reihenfolge der Aufstiegsberechtigten über alle Staffeln: erst die Meister, dann die Zweiten, jeweils nach Punkten je Spiel. */
export function aufstiegsreihe(ligen: Liga[], oben: Liga, tabellen: Record<string, TabellenZeile[]>, vereine: Vereine, saison = 2026): string[] {
  const staffeln = darunter(ligen, oben), je = staffeln.map(l => { const w = new Map(tabellen[l.id].map(z => [z.verein, (z.punkte + (z.tore - z.gegen) / 1000) / Math.max(1, z.sp)])); return aufstiegsplaetze(tabellen[l.id], vereine, oben.stufe, ligen).map(v => ({ v, w: w.get(v)!, l: l.id })); });
  if (je.length === 1) return je[0].map(x => x.v);
  const direkt = oben.id === 'de3' ? ['de4w', 'de4sw', DIREKTPLATZ[(((saison - 2026) % 3) + 3) % 3]] : [], r: string[] = [];
  for (let i = 0; je.some(l => l[i]); i++) r.push(...je.flatMap(l => l[i] ? [l[i]] : []).sort((a, b) => (i ? 0 : +direkt.includes(b.l) - +direkt.includes(a.l)) || b.w - a.w).map(x => x.v));
  return r;
}
export interface Ligatausch { liga: string; auf: string[]; ab: string[] }
const weg = (a: [number, number], b: [number, number]) => Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 70);
/** Verteilt Absteiger auf die Staffeln darunter: möglichst nah an der Heimat, aber so, dass keine Staffel zu groß oder zu klein wird. */
function verteile(ab: string[], staffeln: string[][], vereine: Vereine) {
  const mitte = staffeln.map(l => { const o = l.flatMap(v => vereine[v].ort ? [vereine[v].ort!] : []); return o.length ? [o.reduce((n, x) => n + x[0], 0) / o.length, o.reduce((n, x) => n + x[1], 0) / o.length] as [number, number] : null; });
  const soll = (staffeln.reduce((n, l) => n + l.length, 0) + ab.length) / staffeln.length;
  for (const v of ab) { const o = vereine[v].ort, kosten = staffeln.map((l, i) => (o && mitte[i] ? weg(o, mitte[i]!) : 0) + (l.length + 1 > soll + 2 ? 1e5 : 0) + (l.length - soll) * 40), i = kosten.indexOf(Math.min(...kosten)); staffeln[i].push(v); }
}
/** Verschiebt Auf- und Absteiger. Aus der untersten enthaltenen Liga eines Landes steigt niemand ab. */
export function aufUndAbstieg(ligen: Liga[], tabellen: Record<string, TabellenZeile[]>, vereine: Vereine, sieger: Record<string, string> = {}, saison = 2026): Ligatausch[] {
  const erg: Ligatausch[] = [], neu = new Map(ligen.map(l => [l.id, [...l.vereine]]));
  // Manche Staffel führt in zwei höhere Ligen. Wer schon aufgestiegen ist, zählt für die zweite nicht mehr.
  const oberhalb = new Set<string>();
  for (const oben of [...ligen].sort((a, b) => a.stufe - b.stufe)) {
    const unten = darunter(ligen, oben); if (!unten.length) continue;
    const r = regelFuer(ligen, oben), spieltHier = (v: string) => { const h = vereine[v].hauptverein; return !!h && neu.get(oben.id)!.includes(h); };
    // Steigt die erste Mannschaft in die Liga ihrer zweiten ab, muss die zweite weichen und darf dorthin auch nicht aufsteigen.
    const reihe = aufstiegsreihe(ligen, oben, tabellen, vereine, saison).filter(v => !spieltHier(v) && !oberhalb.has(v)), auf = reihe.slice(0, r.direkt), letzte = [...tabellen[oben.id]].reverse().map(z => z.verein);
    const ab = [...letzte.filter(spieltHier), ...letzte.filter(v => !spieltHier(v))].slice(0, auf.length);
    if (r.runden.length) {
      // Ohne ausgespielten Sieger bleibt bei der Relegation der obere Verein drin, bei Aufstiegsspielen rückt der Nächste auf.
      const letzter = letzte.find(v => !ab.includes(v)), dritter = sieger[oben.id] ?? (mitOberem(r) ? letzter : reihe[r.direkt]);
      if (letzter && dritter && dritter !== letzter) { auf.push(dritter); ab.push(letzter); }
    }
    for (const v of auf) oberhalb.add(v);
    neu.set(oben.id, neu.get(oben.id)!.filter(v => !ab.includes(v)).concat(auf)); for (const l of unten) neu.set(l.id, neu.get(l.id)!.filter(v => !auf.includes(v)));
    verteile(ab, unten.map(l => neu.get(l.id)!), vereine);
    erg.push({ liga: oben.id, auf, ab });
  }
  for (const l of ligen) l.vereine = neu.get(l.id)!;
  return erg;
}
