import { ATTRIBUTE, type Attribut, type Pos, type Spieler } from './typen.ts';

/** Welche Attribute auf welcher Position zählen. */
const G: Record<Pos, Partial<Record<Attribut, number>>> = {
  TW: { Reflexe: 5, 'TW-Stellungsspiel': 4, Strafraumbeherrschung: 3, 'Eins-gegen-eins': 3, Fangtechnik: 3, Abschläge: 2, Konzentration: 2, Passspiel: 1 },
  IV: { Zweikampf: 5, Stellungsspiel: 5, Kopfball: 4, Kraft: 3, Konzentration: 3, Geschwindigkeit: 2, Passspiel: 2, Entscheidungen: 2, Aggressivität: 1 },
  RV: { Zweikampf: 3, Stellungsspiel: 3, Geschwindigkeit: 4, Ausdauer: 4, Flanken: 4, Passspiel: 2, Ballkontrolle: 2, Teamwork: 2 },
  LV: { Zweikampf: 3, Stellungsspiel: 3, Geschwindigkeit: 4, Ausdauer: 4, Flanken: 4, Passspiel: 2, Ballkontrolle: 2, Teamwork: 2 },
  DM: { Zweikampf: 4, Stellungsspiel: 4, Passspiel: 4, Entscheidungen: 3, Spielintelligenz: 3, Ausdauer: 2, 'Technik unter Druck': 2, Kraft: 1 },
  ZM: { Passspiel: 5, Spielintelligenz: 3, Ballkontrolle: 3, Ausdauer: 3, Übersicht: 3, Entscheidungen: 3, 'Technik unter Druck': 2, Zweikampf: 2 },
  OM: { Passspiel: 4, Übersicht: 5, Ballkontrolle: 4, Dribbling: 3, Abschluss: 3, 'Technik unter Druck': 3, Spielintelligenz: 2 },
  RA: { Dribbling: 5, Geschwindigkeit: 4, Beschleunigung: 3, Flanken: 3, Ballkontrolle: 3, Abschluss: 3, Beweglichkeit: 2 },
  LA: { Dribbling: 5, Geschwindigkeit: 4, Beschleunigung: 3, Flanken: 3, Ballkontrolle: 3, Abschluss: 3, Beweglichkeit: 2 },
  ST: { Abschluss: 6, Stellungsspiel: 2, Kopfball: 3, Ballkontrolle: 3, Nervenstärke: 3, Beschleunigung: 2, Kraft: 2, Geschwindigkeit: 2 },
};
export const GEWICHTE = Object.fromEntries(Object.entries(G).map(([p, g]) => {
  const paare = Object.entries(g).map(([a, w]) => [ATTRIBUTE.indexOf(a as Attribut), w as number] as const);
  const summe = paare.reduce((s, [, w]) => s + w, 0);
  return [p, paare.map(([i, w]) => [i, w / summe] as const)];
})) as unknown as Record<Pos, (readonly [number, number])[]>;

/** Abzug, wenn ein Spieler auf fremder Position spielt. */
const NAH: Record<Pos, Partial<Record<Pos, number>>> = {
  TW: {}, IV: { DM: 7, RV: 7, LV: 7 }, RV: { LV: 4, IV: 7, RA: 7, DM: 9 }, LV: { RV: 4, IV: 7, LA: 7, DM: 9 },
  DM: { ZM: 2, IV: 6, OM: 8 }, ZM: { DM: 3, OM: 3, RA: 9, LA: 9 }, OM: { ZM: 3, RA: 4, LA: 4, ST: 6, DM: 9 },
  RA: { LA: 1, OM: 4, ST: 5, RV: 9 }, LA: { RA: 1, OM: 4, ST: 5, LV: 9 }, ST: { RA: 5, LA: 5, OM: 6 },
};
export const abzug = (von: Pos, nach: Pos) => von === nach ? 0 : von === 'TW' || nach === 'TW' ? 55 : NAH[von][nach] ?? 14;

/** Rohwert auf einer Position, nur aus den Attributen. */
export function rohwert(attr: number[], pos: Pos) { let s = 0; for (const [i, w] of GEWICHTE[pos]) s += attr[i] * w; return s; }
export const staerkeAuf = (s: Spieler, pos: Pos) => rohwert(s.attr, pos) - abzug(s.pos, pos);
export const staerke = (s: Spieler) => Math.round(rohwert(s.attr, s.pos));
