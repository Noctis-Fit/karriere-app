/**
 * Marktwerte nach den Kriterien, die Transfermarkt und Football Benchmark (früher KPMG) nennen.
 *
 * Football Benchmark (footballbenchmark.com/player-valuation-methodology): Position, Spielerprofil, Alter, Vertragslage, Leistung über 365 Tage ab 450 Minuten,
 * Länderspiele, Leistung und Wirtschaftskraft des Vereins, Liga, Zeitpunkt. Neue Werte vier- bis fünfmal je Saison.
 * Transfermarkt: keine Formel, sondern Schätzungen der Community nach Leistung, Alter, Vertrag, Verletzungen, Lage des Spielers und Nachfrage.
 * Beide veröffentlichen keine Gewichte. Die Zahlen hier sind deshalb gewählt und an der Größenordnung ganzer Ligen und der weltweit höchsten Werte geeicht.
 * Kein Wert eines einzelnen Spielers ist übernommen.
 *
 * Der Marktwert ist keine Ablöse. Wie viel ein Verein verlangt, steht in markt.ts (preis).
 */
import { tageZwischen } from './datum.ts';
import { rohwert } from './staerke.ts';
import type { Pos, Spieler, Statistik, Verein, Welt } from './typen.ts';
import { kader } from './aufstellung.ts';

const MIO = 1e6;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
type Stuetzen = readonly (readonly [number, number])[];
/** Zwischen Stützstellen gleichmäßig im Verhältnis wachsend. */
export function kurve(p: Stuetzen, x: number) {
  if (x <= p[0][0]) return p[0][1] * Math.exp((x - p[0][0]) * 0.2);
  return zwischen(p, x);
}
/** Wie `kurve`, aber vor der ersten Stützstelle gleichbleibend */
function zwischen(p: Stuetzen, x: number) {
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, u] = p[i - 1], [b, v] = p[i]; return u * (v / u) ** ((x - a) / (b - a)); }
  return p[p.length - 1][1];
}
export const runde = (x: number) => { const s = x >= 20 * MIO ? MIO : x >= 2 * MIO ? 250_000 : x >= 500_000 ? 50_000 : 10_000; return Math.max(10_000, Math.round(x / s) * s); };

/** Wert in Mio. Euro für einen Mittelfeldspieler von 26 Jahren mit langem Vertrag in einer der großen Ligen */
const WERT: Stuetzen = [[55, 0.2], [60, 0.55], [65, 1.6], [70, 4.2], [75, 10.5], [80, 26], [85, 62], [88, 105], [90, 145], [92, 190], [96, 250]];
const ALTER: Stuetzen = [[17, 1.1], [19, 1.2], [21, 1.2], [24, 1.1], [26, 1], [28, 0.85], [29, 0.73], [30, 0.6], [31, 0.47], [32, 0.35], [33, 0.25], [34, 0.18], [36, 0.1], [39, 0.05]];
/** Welcher Teil des noch möglichen Fortschritts schon bezahlt wird */
const PERSPEKTIVE = (a: number) => klemme((27 - a) * 0.045, 0, 0.35);
/** Offensive Spieler werden am höchsten gehandelt, Torhüter am niedrigsten. */
const POSITION: Record<Pos, number> = { TW: 0.5, IV: 0.85, RV: 0.8, LV: 0.8, DM: 0.95, ZM: 1, OM: 1.1, RA: 1.15, LA: 1.15, ST: 1.15 };
/** Torhüter und Innenverteidiger bleiben länger auf ihrem Niveau. */
const SPAETER: Partial<Record<Pos, number>> = { TW: 4, IV: 1 };
/** Tore und halb gezählte Vorlagen je 90 Minuten, die auf der Position üblich sind */
const SCORER: Partial<Record<Pos, number>> = { DM: 0.1, ZM: 0.18, OM: 0.35, RA: 0.35, LA: 0.35, ST: 0.5 };
/**
 * Ruf und Kaufkraft der ersten Liga eines Landes, übrige 1. Das Niveau einer Liga steckt schon in der Stärke der Spieler, hier steht nur,
 * was darüber hinausgeht. In England wird für gleich gute Spieler deutlich mehr bezahlt.
 */
const LIGA: Record<string, number> = { ENG: 1.45, ESP: 0.95, ITA: 1.05, POR: 1.1, NED: 1.1, BEL: 1.05, TUR: 1.1, KSA: 0.9 };

/** Tage im Jahr, an denen neue Marktwerte erscheinen: in der Hinrunde, vor und nach dem Winter, im Endspurt und nach der Saison */
const TERMINE = new Set(['09-15', '12-15', '02-15', '04-15', '06-15']);
export const istWerttag = (datum: string) => TERMINE.has(datum.slice(5));

const ligen = new WeakMap<object, Map<string, { land: string; stufe: number }>>();
function ligaVon(w: Welt, v: Verein) {
  let m = ligen.get(w.ligen); if (!m) ligen.set(w.ligen, m = new Map(w.ligen.map(l => [l.id, { land: l.land, stufe: l.stufe }])));
  // Spieler der zweiten Mannschaft werden nach dem Land bewertet, nicht nach der Spielklasse der Reserve.
  const haupt = v.hauptverein ? w.vereine[v.hauptverein] : undefined; return m.get((haupt ?? v).liga) ?? (v.land ? { land: v.land, stufe: 1 } : null);
}
/** Je tiefer die Liga, desto weniger zählt der Ruf der ersten Liga. Um Weltstars bieten ohnehin alle Topvereine, bei ihnen zählt die Liga kaum. */
function ligafaktor(w: Welt, v: Verein, st: number) { const l = ligaVon(w, v); return l ? (LIGA[l.land] ?? 1) ** (klemme(1 - (st - 80) / 16, 0.25, 1) / l.stufe) : 1; }

/**
 * Einfluss der Restlaufzeit auf die Ablöse. Eine Auswertung von Transfers der großen Ligen (Poli, Besson und Ravenel 2021, mdpi.com/2227-7099/10/1/4)
 * findet rund 22 % mehr Ablöse bei drei statt zwei Jahren Vertrag.
 */
const VERTRAG: Stuetzen = [[0, 0.35], [0.5, 0.48], [1, 0.64], [2, 0.82], [3, 1], [4, 1.1], [5, 1.15]];
/** Im Marktwert steckt nur ein Teil davon, den Rest bestimmt die Verhandlung. */
const IM_WERT = 0.35;
const restjahre = (s: Spieler, datum: string) => Math.max(0, tageZwischen(datum, s.vertragBis) / 365);
/** Zu- oder Abschlag des abgebenden Vereins auf den Marktwert wegen der Restlaufzeit */
export const vertragsaufschlag = (s: Spieler, datum: string) => zwischen(VERTRAG, restjahre(s, datum)) ** (1 - IM_WERT);

const LEER: Statistik = { sp: 0, min: 0, tore: 0, vor: 0, gelb: 0, rot: 0, note: 0 };
/** Leistung der letzten zwölf Monate: die laufende Saison, aufgefüllt mit der vorigen */
function leistung(s: Spieler, saison: number) {
  const h = s.hist.at(-1), alt = h && h.saison === saison - 1 ? [h, h.pokal ?? LEER] : [], neu = [s.stat, s.pokal ?? LEER];
  const min = (l: Statistik[]) => l.reduce((a, x) => a + x.min, 0), m = min(neu), q = min(alt) ? klemme((2400 - m) / min(alt), 0, 1) : 0;
  const summe = (f: 'sp' | 'min' | 'tore' | 'vor' | 'note') => neu.reduce((a, x) => a + x[f], 0) + q * alt.reduce((a, x) => a + x[f], 0);
  return { min: summe('min'), sp: summe('sp'), note: summe('note'), scorer: summe('tore') + summe('vor') * 0.5 };
}
/** Durchschnittliche Note der Simulation */
const NOTE = 6.6;

export type Einfluss = 'alter' | 'perspektive' | 'position' | 'liga' | 'verein' | 'vertrag' | 'leistung' | 'einsatz' | 'form' | 'national' | 'verletzung' | 'nachfrage';
export const EINFLUESSE: Record<Einfluss, string> = { alter: 'Alter', perspektive: 'Entwicklungspotenzial', position: 'Position', liga: 'Liga', verein: 'Verein', vertrag: 'Restlaufzeit des Vertrags', leistung: 'Leistung', einsatz: 'Einsatzzeit', form: 'Form', national: 'Länderspiele', verletzung: 'Verletzungen', nachfrage: 'Nachfrage' };

/** Spieler, um die sich andere Vereine nachweislich bemühen */
function umworben(w: Welt) { return new Set([...w.angebote.map(a => a.spieler), ...(w.medien?.geruechte ?? []).flatMap(g => g.spieler && g.wahr && !g.ausgang && g.art !== 'unruhe' ? [g.spieler] : [])]); }

/** Ganz oben gibt es kaum noch Käufer. Darum wächst der Wert dort langsamer. */
const SPITZE = 200 * MIO, bremse = (x: number) => x <= SPITZE ? x : Math.sqrt(x * SPITZE);

/** Was der Markt heute für angemessen hält, mit allen Einflüssen als Faktoren. 1 heißt: kein Einfluss. */
export function schaetzung(w: Welt, s: Spieler, gefragt = umworben(w)): { wert: number; einfluss: Record<Einfluss, number> } {
  const st = rohwert(s.attr, s.pos), a = tageZwischen(s.geb, w.datum) / 365.25, v = s.verein ? w.vereine[s.verein] : undefined, basis = kurve(WERT, st), l = leistung(s, w.saison), spaeter = SPAETER[s.pos] ?? 0;
  // Bis zum besten Alter zählt das echte Alter, danach verschiebt sich der Rückgang je nach Position.
  const reife = a <= 26 ? a : Math.max(26, a - spaeter);
  const scorer = SCORER[s.pos], gewicht = l.min >= 450 ? klemme(l.min / 1500, 0.3, 1) : 0;
  const leistet = gewicht ? klemme((l.note / l.sp - NOTE) * 0.2, -0.2, 0.2) + (scorer ? klemme(((l.scorer * 90) / l.min / scorer - 1) * 0.1, -0.08, 0.14) : 0) : 0;
  // Die Einsatzzeit zählt erst, wenn genug von der Saison gespielt ist. Von jungen Spielern erwartet niemand, dass sie immer spielen.
  const tage = tageZwischen(`${w.saison}-08-20`, w.datum), soll = klemme(tage / 270, 0, 1) * 2700, anteil = tage > 60 ? (s.stat.min + (s.pokal?.min ?? 0)) / soll : null;
  const pause = s.verletzt ? tageZwischen(w.datum, s.verletzt.bis) : 0, caps = s.laenderspiele ?? 0;
  const einfluss: Record<Einfluss, number> = {
    alter: zwischen(ALTER, reife), perspektive: kurve(WERT, st + Math.max(0, s.pot - st) * PERSPEKTIVE(a)) / basis, position: POSITION[s.pos],
    liga: v ? ligafaktor(w, v, st) : 1, verein: v ? klemme(Math.exp((v.niveau - 72) * 0.006), 0.92, 1.1) : 0.8,
    vertrag: v ? zwischen(VERTRAG, restjahre(s, w.datum)) ** IM_WERT : 1,
    leistung: Math.exp(leistet * gewicht), einsatz: anteil === null || s.verletzt ? 1 : anteil < 0.35 ? 1 - (0.35 - anteil) * (a < 21 ? 0.15 : 0.45) : anteil > 0.7 ? 1.04 : 1,
    form: Math.exp((s.phase?.kraft ?? 0) * 0.012), national: caps >= 40 ? 1.08 : caps >= 10 ? 1.05 : caps > 0 ? 1.02 : 1,
    verletzung: (pause > 150 ? 0.85 : pause > 60 ? 0.93 : 1) * Math.max(0.85, 1 - (s.schwere ?? 0) * 0.05), nachfrage: (gefragt.has(s.id) ? 1.05 : 1) * (s.liste ? 0.93 : 1),
  };
  return { wert: bremse(Object.values(einfluss).reduce((x, f) => x * f, basis * MIO)), einfluss };
}

/** Der zuletzt veröffentlichte Marktwert. Wer neu dazukommt, wird sofort geschätzt. */
export const marktwert = (w: Welt, s: Spieler): number => s.wert ?? runde(schaetzung(w, s, KEINE).wert);
const KEINE = new Set<string>();

/** Ein neuer Wert folgt der Schätzung nicht sofort ganz, denn der Markt wartet ab, ob eine Entwicklung anhält. */
const TEMPO = 0.7;
/** Ab diesem Wert wird der Verlauf für alle Spieler gespeichert, darunter nur für den eigenen Verein. */
const VERLAUF_AB = 5 * MIO, VERLAUF_MAX = 25;
function merke(w: Welt, s: Spieler) { if (s.wert! >= VERLAUF_AB || s.werte || (w.verein && s.verein === w.verein)) { (s.werte ??= []).push([w.datum, s.wert!]); if (s.werte.length > VERLAUF_MAX) s.werte.shift(); } }
/** Erste Werte einer neuen Karriere und älterer Spielstände */
export function ergaenzeWerte(w: Welt) { for (const s of Object.values(w.spieler)) if (s.wert === undefined) { s.wert = runde(schaetzung(w, s, KEINE).wert); merke(w, s); } }
export interface Bewegung { s: Spieler; vorher: number; jetzt: number }
/** Neue Marktwerte für alle Spieler. Gibt die Veränderungen im eigenen Kader zurück, die größten zuerst. */
export function werttag(w: Welt): Bewegung[] {
  const gefragt = umworben(w), eigene: Bewegung[] = [];
  for (const s of Object.values(w.spieler)) {
    const vorher = s.wert, ziel = schaetzung(w, s, gefragt).wert, jetzt = s.wert = runde(vorher === undefined ? ziel : vorher * (ziel / vorher) ** TEMPO); merke(w, s);
    if (w.verein && s.verein === w.verein && vorher !== undefined && vorher !== jetzt) eigene.push({ s, vorher, jetzt });
  }
  return eigene.sort((a, b) => Math.abs(b.jetzt - b.vorher) - Math.abs(a.jetzt - a.vorher));
}
export const kaderwert = (w: Welt, v: string) => kader(w, v).filter(s => !s.leiheVon).reduce((x, s) => x + marktwert(w, s), 0);
