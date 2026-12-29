/** Die Sonne Lacht: Verzeichnis aller Spiele und die einzige Stelle, an der ein Zug Geld bewegt. Alles ist Spielgeld der eigenen Figur. */
import { ergaenzePrivat, euro, setzeEinsatz, zahleGewinn } from '../privat.ts';
import type { Welt } from '../typen.ts';
import { Zufall } from '../zufall.ts';
import { bingo, gluecksrad, keno, pferde, rubbellos } from './lose.ts';
import { tippeLotto } from './lotto.ts';
import { holdem, omaha } from './poker.ts';
import { AUTOMATEN, automat } from './slots.ts';
import { cent, fehler, type Casinospiel } from './spiel.ts';
import { baccarat, blackjack, caribbean, dreikarten, paigow, puntobanco, videopoker } from './tische.ts';

export type Gruppe = 'slots' | 'tische' | 'poker' | 'lose';
export interface Spieleintrag { name: string; gruppe: Gruppe; motto: string; min: number; max: number; spiel?: Casinospiel }
const slot = (id: string): Spieleintrag => ({ name: AUTOMATEN[id].name, gruppe: 'slots', motto: AUTOMATEN[id].motto, min: 0.2, max: 5000, spiel: automat(id) });
export const SPIELE: Record<string, Spieleintrag> = {
  ...Object.fromEntries(Object.keys(AUTOMATEN).map(id => [id, slot(id)])),
  blackjack: { name: 'Blackjack', gruppe: 'tische', motto: 'Näher an die 21 als die Bank', min: 1, max: 50_000, spiel: blackjack },
  puntobanco: { name: 'Punto Banco', gruppe: 'tische', motto: 'Spieler, Bank oder Gleichstand', min: 1, max: 50_000, spiel: puntobanco },
  baccarat: { name: 'Baccarat', gruppe: 'tische', motto: 'Du entscheidest über die dritte Karte', min: 1, max: 50_000, spiel: baccarat },
  gluecksrad: { name: 'Glücksrad', gruppe: 'tische', motto: '54 Felder, zwei davon zahlen 47 zu 1', min: 1, max: 20_000, spiel: gluecksrad },
  holdem: { name: "Texas Hold'em", gruppe: 'poker', motto: 'Zwei eigene Karten, fünf Gegner', min: 1, max: 1000, spiel: holdem },
  omaha: { name: 'Omaha', gruppe: 'poker', motto: 'Vier eigene Karten, genau zwei zählen', min: 1, max: 1000, spiel: omaha },
  caribbean: { name: 'Caribbean Stud', gruppe: 'poker', motto: 'Fünf Karten gegen die Bank', min: 1, max: 20_000, spiel: caribbean },
  dreikarten: { name: 'Three Card Poker', gruppe: 'poker', motto: 'Drei Karten und eine schnelle Entscheidung', min: 1, max: 20_000, spiel: dreikarten },
  paigow: { name: 'Pai Gow Poker', gruppe: 'poker', motto: 'Sieben Karten, zwei Hände', min: 1, max: 50_000, spiel: paigow },
  videopoker: { name: 'Video Poker', gruppe: 'poker', motto: 'Buben oder besser', min: 0.5, max: 5000, spiel: videopoker },
  keno: { name: 'Keno', gruppe: 'lose', motto: 'Bis zu zehn Zahlen, 20 werden gezogen', min: 1, max: 1000, spiel: keno },
  bingo: { name: 'Bingo', gruppe: 'lose', motto: 'Bis zu vier Karten, 40 Kugeln', min: 1, max: 1000, spiel: bingo },
  pferde: { name: 'Pferderennen', gruppe: 'lose', motto: 'Sieg, Platz oder Zweierwette', min: 1, max: 20_000, spiel: pferde },
  lotto: { name: 'Sonnenlotto', gruppe: 'lose', motto: 'Ziehung mittwochs und samstags', min: 1.5, max: 18 },
  rubbellos: { name: 'Rubbellose', gruppe: 'lose', motto: 'Dreimal derselbe Betrag gewinnt', min: 1, max: 20, spiel: rubbellos },
};
/** Was die Oberfläche schickt. Ohne `was` beginnt eine neue Runde. */
export interface Zug { spiel: string; was?: string; einsatz?: number; wahl?: unknown }
export interface Zugergebnis { konto: number; /** Was der Zug gekostet und gebracht hat */ einsatz: number; gewinn: number; /** Wartet die Runde auf den nächsten Zug? */ offen: boolean; sicht: any }

export function casinozug(w: Welt, zug: Zug): Zugergebnis {
  const e = SPIELE[zug.spiel] ?? fehler('Dieses Spiel gibt es nicht.'), p = ergaenzePrivat(w);
  if (!e.spiel) { const l = zug.wahl as { zahlen: number[][]; superzahl: number }; const vorher = p.konto; tippeLotto(w, l?.zahlen, l?.superzahl); return { konto: p.konto, einsatz: cent(vorher - p.konto), gewinn: 0, offen: false, sicht: null }; }
  const t = p.tisch; if (t && (t.spiel !== zug.spiel || !zug.was) && !(t.spiel === 'pferde' && !zug.was)) throw new Error(`Bei ${SPIELE[t.spiel].name} läuft noch eine Runde. Spiele sie zuerst zu Ende.`);
  // Erst auf Kopien rechnen: Reicht das Geld nicht, bleibt alles, wie es war.
  const z = new Zufall(p.zufall); let r;
  const zahlen = (x: unknown): number[] => typeof x === 'number' ? [x] : x && typeof x === 'object' && !Array.isArray(x) ? Object.values(x).filter(n => typeof n === 'number') : [];
  if (zug.was) {
    if (!t) throw new Error('Diese Runde ist schon zu Ende.'); r = e.spiel.zug!(z, structuredClone(t.stand), zug.was, zug.wahl); if (zug.spiel === 'pferde') pruefe(r.einsatz, e);
  } else {
    const frei = ['gluecksrad', 'puntobanco', 'pferde', 'rubbellos'].includes(zug.spiel), ein = cent(Number(zug.einsatz)); if (!frei) pruefe(ein, e); if (frei && zug.spiel !== 'pferde' && zahlen(zug.wahl).some(n => !Number.isFinite(n) || n < 0)) fehler('Bitte einen Einsatz wählen.');
    if (zug.spiel === 'dreikarten') { const x = Number((zug.wahl as { paar?: number } | undefined)?.paar) || 0; if (x) pruefe(x, e); }
    r = e.spiel.start(z, ein, zug.wahl); if (frei && zug.spiel !== 'pferde') pruefe(r.einsatz, e);
  }
  const text = `Die Sonne Lacht, ${e.name}`; r.einsatz = cent(r.einsatz); r.gewinn = cent(r.gewinn); if (r.einsatz) setzeEinsatz(w, 'casino', r.einsatz, text); p.zufall = z.s;
  const lief = zug.spiel === 'pferde' ? 0 : (t?.gesetzt as number) ?? 0, gesetzt = cent(lief + r.einsatz);
  if (r.tisch) p.tisch = { spiel: zug.spiel, stand: r.tisch, gesetzt }; else { delete p.tisch; const b = p.bilanz[zug.spiel] ??= [0, 0, 0, 0]; b[0]++; b[1] = cent(b[1] + gesetzt); b[2] = cent(b[2] + r.gewinn); b[3] = Math.max(b[3], r.gewinn); }
  if (r.gewinn) zahleGewinn(w, 'casino', r.gewinn, text);
  return { konto: p.konto, einsatz: r.einsatz, gewinn: r.gewinn, offen: !!r.tisch, sicht: r.sicht };
}
function pruefe(n: number, e: Spieleintrag) { if (!Number.isFinite(n) || n < e.min) throw new Error(`Der kleinste Einsatz ist ${euro(e.min)}.`); if (n > e.max) throw new Error(`Der höchste Einsatz ist ${euro(e.max)}.`); }
/** Angefangene Runde, wie der Spieler sie sehen darf */
export function offeneRunde(w: Welt) { const t = w.privat?.tisch; return t && SPIELE[t.spiel]?.spiel?.sicht ? { spiel: t.spiel as string, name: SPIELE[t.spiel].name, gesetzt: t.gesetzt as number, sicht: SPIELE[t.spiel].spiel!.sicht!(t.stand) } : null; }
