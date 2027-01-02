/** Kartenspiel mit 52 Blatt. Eine Karte ist eine Zahl: Wert `k % 13` von 0 (Zwei) bis 12 (Ass), Farbe `k / 13` (Kreuz, Karo, Herz, Pik), 52 ist der Joker. */
import type { Zufall } from '../zufall.ts';

export const JOKER = 52;
export const wert = (k: number) => k % 13, farbe = (k: number) => Math.floor(k / 13);
export const BLATT = ['Höchste Karte', 'Ein Paar', 'Zwei Paare', 'Drilling', 'Straße', 'Flush', 'Full House', 'Vierling', 'Straight Flush', 'Royal Flush'] as const;
/** Gemischter Stapel aus `n` Kartenspielen. Gezogen wird mit `pop`. */
export function mische(z: Zufall, n = 1, joker = false): number[] {
  const l = Array.from({ length: 52 * n }, (_, i) => i % 52); if (joker) l.push(JOKER);
  for (let i = l.length - 1; i > 0; i--) { const j = z.zahl(0, i), x = l[i]; l[i] = l[j]; l[j] = x; } return l;
}
/** Zählt den Rang einer Hand: zuerst das Blatt, dann die entscheidenden Karten. Größer ist besser. */
const rang = (art: number, k: number[]) => { let r = art; for (let i = 0; i < 5; i++) r = r * 13 + (k[i] ?? 0); return r; };
export const blatt = (r: number) => Math.floor(r / 371293);
const anzahl = new Uint8Array(13);
/** Bewertet zwei, drei oder fünf Karten. Straße und Flush gibt es nur mit fünf Karten. */
export function bewerte(h: readonly number[]): number {
  anzahl.fill(0); let flush = h.length === 5; const f = farbe(h[0]); for (const k of h) { anzahl[k % 13]++; if (farbe(k) !== f) flush = false; }
  const w = h.map(wert).sort((a, b) => anzahl[b] - anzahl[a] || b - a), a = anzahl[w[0]], b = w[a] === undefined ? 0 : anzahl[w[a]], e: number[] = []; for (const x of w) if (e.at(-1) !== x) e.push(x);
  if (e.length === 5) {
    const oben = w[0] - w[4] === 4 ? w[0] : w[0] === 12 && w[1] === 3 ? 3 : -1; // Das Ass zählt auch als Eins.
    if (oben >= 0) return flush ? rang(oben === 12 ? 9 : 8, [oben]) : rang(4, [oben]); return rang(flush ? 5 : 0, e);
  }
  return rang(a >= 4 ? 7 : a === 3 ? b >= 2 ? 6 : 3 : a === 2 ? b === 2 ? 2 : 1 : 0, e);
}
export function auswahlen<T>(l: readonly T[], k: number): T[][] { if (!k) return [[]]; const r: T[][] = []; for (let i = 0; i <= l.length - k; i++) for (const x of auswahlen(l.slice(i + 1), k - 1)) r.push([l[i], ...x]); return r; }
const FUENF_AUS_SIEBEN = auswahlen([0, 1, 2, 3, 4, 5, 6], 5), PAARE = auswahlen([0, 1, 2, 3], 2), DREI = auswahlen([0, 1, 2, 3, 4], 3);
/** Bestes Blatt aus den eigenen und den offenen Karten. In Omaha zählen genau zwei eigene und drei offene. */
export function bestes(hand: readonly number[], tisch: readonly number[], omaha = false): { rang: number; karten: number[] } {
  let r = -1, k: number[] = []; const nimm = (l: number[]) => { const x = bewerte(l); if (x > r) { r = x; k = l; } };
  if (omaha) { for (const p of PAARE) for (const d of tisch.length === 5 ? DREI : auswahlen(tisch.map((_, i) => i), 3)) nimm([hand[p[0]], hand[p[1]], tisch[d[0]], tisch[d[1]], tisch[d[2]]]); return { rang: r, karten: k }; }
  const alle = [...hand, ...tisch]; for (const x of alle.length === 7 ? FUENF_AUS_SIEBEN : auswahlen(alle.map((_, i) => i), Math.min(5, alle.length))) nimm(x.map(i => alle[i])); return { rang: r, karten: k };
}
/** Rang eines Blatts mit drei Karten: Hier schlägt der Drilling die Straße und die Straße den Flush. 0 hohe Karte, 1 Paar, 2 Flush, 3 Straße, 4 Drilling, 5 Straight Flush */
export function bewerteDrei(h: readonly number[]): number {
  const w = h.map(wert).sort((a, b) => b - a), flush = h.every(k => farbe(k) === farbe(h[0])), oben = w[0] - w[2] === 2 && w[0] !== w[1] && w[1] !== w[2] ? w[0] : w[0] === 12 && w[1] === 1 && w[2] === 0 ? 1 : -1;
  if (w[0] === w[2]) return rang(4, w); if (oben >= 0) return rang(flush ? 5 : 3, [oben]); if (flush) return rang(2, w);
  return w[0] === w[1] ? rang(1, [w[0], w[2]]) : w[1] === w[2] ? rang(1, [w[1], w[0]]) : rang(0, w);
}
export const DREIBLATT = ['Höchste Karte', 'Paar', 'Flush', 'Straße', 'Drilling', 'Straight Flush'] as const;
/** Mit Joker (Pai Gow): Er ergänzt eine Straße oder einen Flush, sonst zählt er als Ass. */
export function bewerteJoker(h: readonly number[]): number {
  const i = h.indexOf(JOKER); if (i < 0) return bewerte(h); let r = 0;
  for (let k = 0; k < 52; k++) { if (h.includes(k) && wert(k) !== 12) continue; const x = [...h]; x[i] = k; const b = bewerte(x); if (b > r && (wert(k) === 12 || [4, 5, 8, 9].includes(blatt(b)))) r = b; } return r;
}
