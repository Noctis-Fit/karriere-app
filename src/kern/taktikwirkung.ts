/**
 * Was die taktischen Vorgaben im Spiel bewirken. Jede Vorgabe hat Vorteile und Risiken, und sie funktioniert nur so gut, wie die Spieler dazu
 * passen: Eine hohe Linie braucht schnelle Verteidiger, hohes Pressing braucht Ausdauer. Passt es nicht, macht die Mannschaft mehr Fehler.
 * Ohne Vorgaben ist jede Wirkung null. Alle Zahlen sind gewählt und am Torschnitt geeicht, nicht gemessen.
 */
import { staerkeAuf } from './staerke.ts';
import { ATTRIBUTE, type Attribut, type Pos, type Spieler } from './typen.ts';

type Stufe = -1 | 0 | 1;
export interface Taktikwerte { pressing: Stufe; linie: Stufe; tempo: Stufe; passweg: Stufe; risiko: Stufe; breite: Stufe; fokus: Stufe; umschalten: Stufe; gegenpressing: Stufe; haerte: Stufe; abseitsfalle: 0 | 1; deckung: 0 | 1 }
export const OHNE_VORGABEN: Omit<Taktikwerte, 'pressing'> = { linie: 0, tempo: 0, passweg: 0, risiko: 0, breite: 0, fokus: 0, umschalten: 0, gegenpressing: 0, haerte: 0, abseitsfalle: 0, deckung: 0 };

const ABWEHR: Pos[] = ['IV', 'RV', 'LV'], MITTE: Pos[] = ['DM', 'ZM', 'OM'], AUSSEN: Pos[] = ['RV', 'LV', 'RA', 'LA'], ANGRIFF: Pos[] = ['OM', 'RA', 'LA', 'ST'], FELD: Pos[] = ['IV', 'RV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'];
/**
 * Wer eine Vorgabe tragen muss und womit. `mittel` und `streuung` beschreiben, wie weit diese Attribute bei den 752 Vereinen der obersten Ligen
 * üblicherweise über der Spielstärke liegen. Darüber passt die Vorgabe besser als üblich, darunter schlechter.
 */
interface Anforderung { pos: Pos[]; attr: Attribut[]; mittel: number; streuung: number }
export const ANFORDERUNG: Record<string, Anforderung> = {
  'pressing+': { pos: FELD, attr: ['Ausdauer', 'Aggressivität', 'Geschwindigkeit'], mittel: -3.9, streuung: 1.7 },
  'gegenpressing+': { pos: [...MITTE, 'RA', 'LA', 'ST'], attr: ['Ausdauer', 'Aggressivität', 'Beschleunigung'], mittel: -4.5, streuung: 2.2 },
  'linie+': { pos: ABWEHR, attr: ['Geschwindigkeit', 'Beschleunigung', 'Stellungsspiel'], mittel: -2.4, streuung: 2.8 },
  'linie-': { pos: ABWEHR, attr: ['Kopfball', 'Zweikampf', 'Konzentration'], mittel: -2.6, streuung: 2.0 },
  'passweg-': { pos: FELD, attr: ['Passspiel', 'Ballkontrolle', 'Technik unter Druck'], mittel: -2.9, streuung: 2.0 },
  'passweg+': { pos: ['IV', 'DM', 'ST'], attr: ['Passspiel', 'Kopfball', 'Kraft'], mittel: -1.7, streuung: 1.9 },
  'tempo+': { pos: [...MITTE, 'RA', 'LA'], attr: ['Technik unter Druck', 'Beschleunigung', 'Entscheidungen'], mittel: -3.7, streuung: 2.2 },
  'tempo-': { pos: [...ABWEHR, ...MITTE], attr: ['Ballkontrolle', 'Technik unter Druck', 'Entscheidungen'], mittel: -2.9, streuung: 1.9 },
  'risiko-': { pos: [...ABWEHR, ...MITTE], attr: ['Konzentration', 'Entscheidungen', 'Passspiel'], mittel: -2.4, streuung: 1.9 },
  'risiko+': { pos: [...MITTE, 'RA', 'LA'], attr: ['Übersicht', 'Passspiel', 'Dribbling'], mittel: -3.1, streuung: 2.9 },
  'umschalten+': { pos: ANGRIFF, attr: ['Geschwindigkeit', 'Beschleunigung', 'Dribbling'], mittel: -1.9, streuung: 3.4 },
  'umschalten-': { pos: [...MITTE, 'IV'], attr: ['Passspiel', 'Entscheidungen', 'Ballkontrolle'], mittel: -1.3, streuung: 2.3 },
  'breite+': { pos: AUSSEN, attr: ['Flanken', 'Geschwindigkeit', 'Ausdauer'], mittel: -1.6, streuung: 2.4 },
  'fokus+': { pos: AUSSEN, attr: ['Flanken', 'Dribbling', 'Geschwindigkeit'], mittel: -2.3, streuung: 2.8 },
  'fokus-': { pos: [...MITTE, 'ST'], attr: ['Technik unter Druck', 'Passspiel', 'Ballkontrolle'], mittel: -2.5, streuung: 2.6 },
  'haerte+': { pos: [...ABWEHR, 'DM'], attr: ['Zweikampf', 'Aggressivität', 'Kraft'], mittel: -1.3, streuung: 2.2 },
  'abseitsfalle+': { pos: ABWEHR, attr: ['Konzentration', 'Stellungsspiel', 'Entscheidungen'], mittel: -2.8, streuung: 2.2 },
  'deckung+': { pos: [...ABWEHR, 'DM', 'ZM'], attr: ['Zweikampf', 'Ausdauer', 'Konzentration'], mittel: -2.5, streuung: 1.8 },
};
const NR = Object.fromEntries(ATTRIBUTE.map((a, i) => [a, i])) as Record<Attribut, number>;
export interface Besetzung { s: Spieler; pos: Pos; /** Frische von 0 bis 100 */ fit: number }
/** Durchschnittlicher Vorsprung der gefragten Attribute vor der Spielstärke. */
export function vorsprung(elf: Besetzung[], a: Anforderung): number | null {
  let x = 0, n = 0; for (const { s, pos, fit } of elf) if (a.pos.includes(pos)) { x += a.attr.reduce((r, k) => r + s.attr[NR[k]], 0) / a.attr.length - staerkeAuf(s, pos) - Math.max(0, 75 - fit) * 0.12; n++; } return n ? x / n : null;
}
/** Wie gut eine Vorgabe zu den Spielern passt: -1 überfordert sie, 0 ist üblich, 1 ist wie für sie gemacht. */
export function eignung(elf: Besetzung[], vorgabe: string): number {
  const a = ANFORDERUNG[vorgabe], v = a && vorsprung(elf, a); return v === null || v === undefined ? 0 : Math.max(-1, Math.min(1, (v - a.mittel) / a.streuung / 1.6));
}
/** Alle gesetzten Vorgaben mit ihrer Eignung, zum Beispiel für die Taktikseite und die Taktikwahl der Trainer. */
export function passung(elf: Besetzung[], t: Partial<Taktikwerte>): Record<string, number> {
  const r: Record<string, number> = {}; for (const [k, x] of Object.entries(t)) { const id = `${k}${x > 0 ? '+' : '-'}`; if (x && ANFORDERUNG[id]) r[id] = eignung(elf, id); } return r;
}

/** Zuschläge auf die Erfolgsaussichten sind Werte vor der Umrechnung in eine Wahrscheinlichkeit, Häufigkeiten sind Faktoren. */
export interface Wirkung {
  /** Eigener Aufschlag auf Pässe im Aufbau und im Mittelfeld. Fehler durch unpassende Vorgaben stecken hier drin. */ sicherheit: number;
  /** Anteil ruhiger Ballstafetten und Zahl der kurzen Pässe */ geduld: number; lang: number; steil: number; flanke: number; dribbling: number; fern: number; fluegel: number;
  /** Störung des gegnerischen Aufbaus und Mittelfelds */ druck: number; enge: number;
  /** Raum hinter der eigenen Abwehr, den Steilpässe und Konter nutzen */ raum: number; /** Eigener Weg nach vorn: Wer tief steht, startet weiter weg vom gegnerischen Tor */ weg: number; /** Dichte vor dem eigenen Tor, senkt die Güte gegnerischer Chancen */ block: number;
  konter: number; nachsetzen: number; chance: number; mitteOffen: number; aussenOffen: number; abseits: number; graetsche: number; foul: number; kraft: number;
  /** Stärkepunkte aus guter oder schlechter Passung, für Angriff und Abwehr */ netto: number;
}
export function wirkung(elf: Besetzung[], t: Taktikwerte): Wirkung {
  const e = passung(elf, t), ja = (k: keyof Taktikwerte, s: 1 | -1 = 1) => t[k] === s ? 1 : 0, gut = (id: string) => 1 + 0.6 * (e[id] ?? 0), schlecht = (id: string) => 1 - 0.6 * (e[id] ?? 0);
  // Mehrere Vorgaben zugleich summieren sich, aber abnehmend: Vier perfekt passende Vorgaben sind nicht viermal so stark wie eine.
  const summe = Object.values(e).reduce((a, b) => a + b, 0), netto = 4.5 * Math.tanh(summe / 2.6), hoch = ja('pressing'), tief = ja('linie', -1), linie = ja('linie');
  return {
    sicherheit: 0.03 * netto + ja('risiko', -1) * 0.12 - ja('risiko') * 0.08 * schlecht('risiko+') - ja('tempo') * 0.07 * schlecht('tempo+') + ja('tempo', -1) * 0.06 + ja('passweg', -1) * 0.07 * gut('passweg-'),
    geduld: 1 - t.tempo * 0.3 - t.risiko * 0.25 - t.passweg * 0.2 - ja('umschalten') * 0.1, lang: t.passweg * 0.13 * (t.passweg > 0 ? 1 : 0.6),
    steil: Math.max(0.3, 1 + t.risiko * 0.4 + t.tempo * 0.2 + ja('umschalten') * 0.3), flanke: 1 + t.fokus * 0.4 + t.breite * 0.3, dribbling: 1 + t.risiko * 0.3 + ja('fokus') * 0.15, fern: 1 + t.tempo * 0.2 + t.risiko * 0.15, fluegel: 1 + t.fokus * 0.6 + t.breite * 0.35,
    druck: t.pressing * 0.24 * (hoch ? gut('pressing+') : 1), enge: t.pressing * 0.05 + linie * 0.14 * gut('linie+') - tief * 0.14 + ja('deckung') * 0.08 * gut('deckung+') - t.breite * 0.02,
    raum: linie * 0.34 * schlecht('linie+') - tief * 0.3 + hoch * 0.12 * schlecht('pressing+') + ja('abseitsfalle') * 0.12 * schlecht('abseitsfalle+') + ja('deckung') * 0.12 * schlecht('deckung+'), weg: linie * 0.05 - tief * 0.12, block: tief * 0.1 * gut('linie-') - linie * 0.03 - t.breite * 0.03,
    konter: t.umschalten * (t.umschalten > 0 ? 0.2 * gut('umschalten+') : 0.09), nachsetzen: ja('gegenpressing') * 0.3 * gut('gegenpressing+') - ja('gegenpressing', -1) * 0.12,
    chance: ja('risiko') * 0.09 * gut('risiko+') - ja('risiko', -1) * 0.05 + ja('tempo') * 0.09 * gut('tempo+') - ja('tempo', -1) * 0.03, mitteOffen: t.breite * 0.1, aussenOffen: -t.breite * 0.1,
    abseits: ja('abseitsfalle') * 0.16 * gut('abseitsfalle+') + linie * 0.05 - tief * 0.12, graetsche: 1 + t.haerte * 0.5, foul: 1 + t.haerte * (t.haerte > 0 ? 0.3 * schlecht('haerte+') : 0.22) + hoch * 0.06,
    kraft: 1 + t.pressing * 0.16 + ja('gegenpressing') * 0.09 + ja('tempo') * 0.05 + ja('deckung') * 0.05 - ja('tempo', -1) * 0.03, netto,
  };
}
