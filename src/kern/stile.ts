/**
 * Spielstile: Wie ein Spieler seine Stärke auf den Platz bringt. Ein Stil verschiebt die Attribute bei gleicher Gesamtstärke
 * und bestimmt, welche Aktionen der Spieler sucht und wie er sich in der 2D-Ansicht bewegt.
 */
import { rohwert, GEWICHTE } from './staerke.ts';
import { ATTRIBUTE, type Attribut, type Pos, type Spieler } from './typen.ts';

/** Was ein Spieler am Ball versucht. Werte sind Faktoren, 1 ist normal. */
export interface Neigung { pass: number; steil: number; dribbling: number; flanke: number; fern: number; lang: number }
export interface Stil {
  name: string; text: string; pos: Pos[]; attr: Partial<Record<Attribut, number>>; neigung: Partial<Neigung>;
  /** Wie oft er in die Tiefe startet und wie oft er im Strafraum als Abnehmer auftaucht. */
  tiefe?: number; box?: number;
  /** Verschiebung der Grundposition im Ballbesitz: x nach vorn, y nach innen (negativ: zur Außenlinie). */
  x?: number; innen?: number;
}
const AV: Pos[] = ['RV', 'LV'], FL: Pos[] = ['RA', 'LA'];
export const STILE: Record<string, Stil> = {
  mitspielend: { name: 'Mitspielender Torwart', text: 'Eröffnet das Spiel mit präzisen Pässen und steht hoch.', pos: ['TW'], attr: { Passspiel: 16, Abschläge: 8, 'Eins-gegen-eins': 4, Reflexe: -3, Strafraumbeherrschung: -2 }, neigung: { pass: 1.4 }, x: 0.03 },
  linie: { name: 'Reflextorwart', text: 'Stark auf der Linie, bleibt bei Flanken lieber im Tor.', pos: ['TW'], attr: { Reflexe: 7, 'TW-Stellungsspiel': 2, Strafraumbeherrschung: -8, Abschläge: -4 }, neigung: { lang: 1.4 } },
  strafraum: { name: 'Strafraumbeherrscher', text: 'Fängt Flanken ab und dirigiert die Abwehr.', pos: ['TW'], attr: { Strafraumbeherrschung: 8, Fangtechnik: 5, Reflexe: -5, 'Eins-gegen-eins': -3 }, neigung: { lang: 1.2 } },

  aufbau: { name: 'Aufbauverteidiger', text: 'Eröffnet das Spiel von hinten mit Pässen und langen Bällen.', pos: ['IV'], attr: { Passspiel: 10, Übersicht: 12, 'Technik unter Druck': 11, Ballkontrolle: 8, Kopfball: -4, Kraft: -5 }, neigung: { pass: 1.2, steil: 1.6, lang: 1.5 } },
  zweikampf: { name: 'Zweikämpfer', text: 'Kopfballstark und hart im Duell, am Ball einfach.', pos: ['IV'], attr: { Zweikampf: 5, Kopfball: 7, Kraft: 7, Sprungkraft: 9, Aggressivität: 8, Geschwindigkeit: -9, Beschleunigung: -8, Passspiel: -8 }, neigung: { steil: 0.5 }, box: 1.7 },
  schnell: { name: 'Schneller Verteidiger', text: 'Läuft Konter ab und verteidigt weit vorne.', pos: ['IV'], attr: { Geschwindigkeit: 11, Beschleunigung: 13, Beweglichkeit: 7, Kopfball: -5, Konzentration: -4 }, neigung: { dribbling: 1.5 }, x: 0.02 },

  schiene: { name: 'Offensiver Außenverteidiger', text: 'Marschiert die Linie entlang und flankt.', pos: AV, attr: { Flanken: 7, Geschwindigkeit: 4, Ausdauer: 4, Dribbling: 7, Stellungsspiel: -8, Zweikampf: -6 }, neigung: { flanke: 1.5, dribbling: 1.2 }, tiefe: 1.4, x: 0.09, innen: -0.02 },
  absicherer: { name: 'Defensiver Außenverteidiger', text: 'Sichert ab und geht selten mit nach vorne.', pos: AV, attr: { Zweikampf: 7, Stellungsspiel: 7, Kraft: 6, Kopfball: 7, Flanken: -9, Dribbling: -8 }, neigung: { flanke: 0.7, dribbling: 0.5 }, tiefe: 0.5, x: -0.05 },
  einrueckend: { name: 'Einrückender Außenverteidiger', text: 'Zieht ins Mittelfeld und hilft im Aufbau.', pos: AV, attr: { Passspiel: 10, Ballkontrolle: 7, 'Technik unter Druck': 10, Übersicht: 9, Geschwindigkeit: -6, Flanken: -5 }, neigung: { pass: 1.3, steil: 1.3, flanke: 0.6 }, innen: 0.17, x: 0.03 },

  abraeumer: { name: 'Abräumer', text: 'Gewinnt Bälle und hält dem Rest den Rücken frei.', pos: ['DM', 'ZM'], attr: { Zweikampf: 9, Aggressivität: 10, Kraft: 8, Stellungsspiel: 3, Passspiel: -6, Übersicht: -8, Ballkontrolle: -5 }, neigung: { steil: 0.4, dribbling: 0.6, fern: 0.6 }, x: -0.03 },
  regisseur: { name: 'Tiefer Spielmacher', text: 'Holt sich den Ball hinten ab und verteilt ihn.', pos: ['DM', 'ZM'], attr: { Passspiel: 9, Übersicht: 13, 'Technik unter Druck': 7, Ballkontrolle: 5, Zweikampf: -8, Kraft: -8, Geschwindigkeit: -6 }, neigung: { pass: 1.3, steil: 1.7, lang: 1.6, dribbling: 0.5 }, x: -0.04 },
  boxtobox: { name: 'Dauerläufer', text: 'Pendelt zwischen beiden Strafräumen und stößt nach.', pos: ['ZM', 'DM'], attr: { Ausdauer: 10, Abschluss: 9, Kraft: 5, Geschwindigkeit: 5, Sprungkraft: 4, Übersicht: -6, 'Technik unter Druck': -5 }, neigung: { dribbling: 1.1, fern: 1.4 }, tiefe: 1.6, box: 2, x: 0.05 },
  taktgeber: { name: 'Spielmacher', text: 'Sucht den tödlichen Pass aus dem Mittelfeld.', pos: ['ZM', 'OM'], attr: { Passspiel: 7, Übersicht: 9, Ballkontrolle: 5, Flanken: 6, Zweikampf: -9, Kraft: -7, Geschwindigkeit: -6 }, neigung: { steil: 2, fern: 1.2 }, box: 0.8 },

  zehner: { name: 'Kreativer Zehner', text: 'Lebt von Übersicht und dem letzten Pass.', pos: ['OM'], attr: { Passspiel: 6, Übersicht: 8, Abschluss: -4, Geschwindigkeit: -8, Beschleunigung: -5 }, neigung: { steil: 1.9, pass: 1.2, dribbling: 0.7 }, box: 0.7, x: -0.02 },
  schatten: { name: 'Hängende Spitze', text: 'Startet aus der Tiefe in den Strafraum und sucht den Abschluss.', pos: ['OM', 'ST'], attr: { Abschluss: 9, Beschleunigung: 7, Stellungsspiel: 6, Kopfball: 4, Passspiel: -4, Übersicht: -6 }, neigung: { fern: 1.4, steil: 0.7 }, tiefe: 1.7, box: 1.5, x: 0.05 },
  dribbler: { name: 'Dribbler', text: 'Sucht das Duell und löst Situationen allein.', pos: ['OM', 'LA', 'RA'], attr: { Dribbling: 9, Beweglichkeit: 10, Beschleunigung: 7, Ballkontrolle: 5, Flanken: -5, Passspiel: -4, Kraft: -7, Kopfball: -8 }, neigung: { dribbling: 2.1, flanke: 0.7 }, innen: 0.04 },

  fluegel: { name: 'Klassischer Flügelspieler', text: 'Bleibt an der Linie, geht außen vorbei und flankt.', pos: FL, attr: { Flanken: 10, Geschwindigkeit: 6, Beschleunigung: 4, Abschluss: -9, Passspiel: 3 }, neigung: { flanke: 2, dribbling: 1.2, fern: 0.4 }, tiefe: 1.2, box: 0.6, innen: -0.05 },
  invers: { name: 'Inverser Flügelstürmer', text: 'Zieht nach innen und schließt selbst ab.', pos: FL, attr: { Abschluss: 9, Dribbling: 3, Beweglichkeit: 3, Flanken: -11, Kraft: -3 }, neigung: { fern: 1.9, dribbling: 1.4, flanke: 0.45 }, box: 1.5, innen: 0.12 },
  halbraum: { name: 'Spielmachender Flügelspieler', text: 'Kommt in den Halbraum und legt auf.', pos: FL, attr: { Passspiel: 11, Übersicht: 11, Ballkontrolle: 4, Flanken: 4, Geschwindigkeit: -9, Beschleunigung: -6 }, neigung: { steil: 1.9, pass: 1.3, dribbling: 0.8 }, innen: 0.14, x: -0.04, box: 0.7 },
  sprinter: { name: 'Tempospieler', text: 'Wartet auf Räume und läuft hinter die Abwehr.', pos: [...FL, 'ST'], attr: { Geschwindigkeit: 11, Beschleunigung: 11, Ballkontrolle: -6, Passspiel: -7, Kopfball: -7, Dribbling: -2 }, neigung: { dribbling: 1.3, steil: 0.6 }, tiefe: 2.4, x: 0.05 },

  strafraumstuermer: { name: 'Strafraumstürmer', text: 'Kaum am Ball, aber im Strafraum da, wo es zählt.', pos: ['ST'], attr: { Abschluss: 6, Stellungsspiel: 7, Nervenstärke: 3, Ballkontrolle: -6, Geschwindigkeit: -5, Passspiel: -9, Dribbling: -9 }, neigung: { dribbling: 0.5, fern: 0.6, steil: 0.5 }, box: 1.6, x: 0.04 },
  zielspieler: { name: 'Zielspieler', text: 'Behauptet lange Bälle und ist bei Flanken gefährlich.', pos: ['ST'], attr: { Kopfball: 11, Kraft: 11, Sprungkraft: 9, Geschwindigkeit: -9, Beschleunigung: -10, Dribbling: -9 }, neigung: { dribbling: 0.4, pass: 1.2 }, tiefe: 0.5, box: 1.4, x: 0.02 },
  mitspieler: { name: 'Mitspielender Stürmer', text: 'Lässt sich fallen, verteilt Bälle und schließt selbst ab.', pos: ['ST'], attr: { Passspiel: 12, Übersicht: 13, Ballkontrolle: 6, 'Technik unter Druck': 8, Kopfball: -4, Geschwindigkeit: -6, Beschleunigung: -4 }, neigung: { steil: 2, pass: 1.3, fern: 1.4 }, tiefe: 0.7, x: -0.09 },
};
const NR = Object.fromEntries(ATTRIBUTE.map((a, i) => [a, i])) as Record<Attribut, number>;
const FUER = {} as Record<Pos, string[]>;
for (const [id, s] of Object.entries(STILE)) for (const p of s.pos) (FUER[p] ??= []).push(id);
export const stileFuer = (pos: Pos) => FUER[pos];

const begrenze = (x: number) => Math.max(5, Math.min(99, x));
/** Verschiebt einzelne Attribute und gleicht so aus, dass die Gesamtstärke auf der Position erhalten bleibt. */
export function verschiebe(attr: number[], pos: Pos, d: Partial<Record<Attribut, number>>, mal = 1): number[] {
  const soll = rohwert(attr, pos), a = [...attr], wichtig = GEWICHTE[pos];
  for (const [n, x] of Object.entries(d) as [Attribut, number][]) a[NR[n]] = begrenze(a[NR[n]] + x * mal);
  // Mehrere Durchgänge, weil einzelne Werte an die Grenze von 99 stoßen können.
  for (let i = 0; i < 6; i++) { const f = soll - rohwert(a, pos); if (Math.abs(f) < 0.01) break; for (const [j] of wichtig) a[j] = begrenze(a[j] + f); }
  return a.map(x => Math.round(x * 100) / 100);
}

/** Bestimmt den Stil, der am besten zu den Attributen passt. Gilt für alle Spieler ohne hinterlegten Stil. */
export function abgeleiteterStil(attr: number[], pos: Pos): string {
  const mittel = MITTEL[pos], st = rohwert(attr, pos); let best = FUER[pos][0], hoch = -Infinity;
  for (const id of FUER[pos]) {
    let s = 0, n = 0; for (const [i, x] of RICHTUNG[id]) { s += x * (attr[i] - st - mittel[i]); n += x * x; }
    const w = s / Math.sqrt(n); if (w > hoch) { hoch = w; best = id; }
  }
  return best;
}
const RICHTUNG = Object.fromEntries(Object.entries(STILE).map(([id, s]) => [id, (Object.entries(s.attr) as [Attribut, number][]).map(([a, x]) => [NR[a], x] as const)]));
/** Üblicher Abstand eines Attributs zur Gesamtstärke je Position. */
const MITTEL = Object.fromEntries(Object.entries(GEWICHTE).map(([p, g]) => { const w = new Set(g.map(x => x[0])); return [p, ATTRIBUTE.map((_, i) => w.has(i) ? 0 : p === 'TW' && i < 8 ? -42 : p === 'TW' ? -18 : -9)]; })) as Record<Pos, number[]>;
export const ueblich = (pos: Pos, attribut: number) => MITTEL[pos][attribut];
export const stilId = (s: Spieler) => s.stil && STILE[s.stil] ? s.stil : abgeleiteterStil(s.attr, s.pos);
export const stilVon = (s: Spieler) => STILE[stilId(s)];

/** Kürzel im Daten-Repository für Stärken und Schwächen einzelner Spieler. */
export const PROFIL: Record<string, Attribut[]> = {
  tempo: ['Geschwindigkeit', 'Beschleunigung'], schuss: ['Abschluss', 'Nervenstärke'], passen: ['Passspiel', 'Übersicht'], dribbling: ['Dribbling', 'Ballkontrolle', 'Beweglichkeit'], flanken: ['Flanken'],
  kopfball: ['Kopfball', 'Sprungkraft'], defensive: ['Zweikampf', 'Stellungsspiel'], physis: ['Kraft', 'Aggressivität'], ausdauer: ['Ausdauer'], ruhe: ['Technik unter Druck', 'Konzentration', 'Entscheidungen'],
  reflexe: ['Reflexe'], strafraum: ['Strafraumbeherrschung', 'Fangtechnik'], eins: ['Eins-gegen-eins'], fuss: ['Passspiel', 'Abschläge'],
};
/** Wendet Stil und persönliches Profil auf einen Spieler an. */
export function praege(attr: number[], pos: Pos, stil: string, profil: Record<string, number> = {}): number[] {
  const d: Partial<Record<Attribut, number>> = { ...STILE[stil].attr };
  for (const [k, x] of Object.entries(profil)) for (const a of PROFIL[k] ?? []) d[a] = (d[a] ?? 0) + x;
  return verschiebe(attr, pos, d);
}

/** Sechs Kennwerte für den schnellen Überblick. */
export const KENNWERTE: [string, [Attribut, number][]][] = [
  ['Tempo', [['Geschwindigkeit', 0.55], ['Beschleunigung', 0.45]]], ['Schuss', [['Abschluss', 0.75], ['Nervenstärke', 0.25]]], ['Passen', [['Passspiel', 0.55], ['Übersicht', 0.25], ['Flanken', 0.2]]],
  ['Dribbling', [['Dribbling', 0.5], ['Ballkontrolle', 0.3], ['Beweglichkeit', 0.2]]], ['Defensive', [['Zweikampf', 0.5], ['Stellungsspiel', 0.35], ['Kopfball', 0.15]]], ['Physis', [['Kraft', 0.45], ['Ausdauer', 0.3], ['Sprungkraft', 0.25]]],
];
export const kennwerte = (s: Spieler) => KENNWERTE.map(([name, l]) => ({ name, wert: Math.round(l.reduce((x, [a, g]) => x + s.attr[NR[a]] * g, 0)) }));
