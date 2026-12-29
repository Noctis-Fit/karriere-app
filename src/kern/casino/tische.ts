/** Kartentische gegen die Bank: Blackjack, Punto Banco, Baccarat, Caribbean Stud, Three Card Poker, Pai Gow Poker und Video Poker. */
import type { Zufall } from '../zufall.ts';
import { auswahlen, bewerte, bewerteDrei, bewerteJoker, blatt, BLATT, DREIBLATT, JOKER, mische, wert } from './karten.ts';
import { cent, fehler, type Casinospiel, type Tisch } from './spiel.ts';

/* ---------- Blackjack: sechs Kartenspiele, die Bank bleibt bei 17 stehen, Blackjack zahlt 3 zu 2 ---------- */
export function augen(h: readonly number[]): { summe: number; weich: boolean } { let s = 0, asse = 0; for (const k of h) { const w = wert(k); if (w === 12) asse++; s += w === 12 ? 11 : Math.min(10, w + 2); } while (s > 21 && asse) { s -= 10; asse--; } return { summe: s, weich: asse > 0 }; }
interface Bjhand { karten: number[]; einsatz: number; fertig: boolean; geteilt?: boolean; ergebnis?: string; gewinn?: number }
interface Bjtisch extends Tisch { stapel: number[]; bank: number[]; haende: Bjhand[]; an: number }
const istBlackjack = (h: Bjhand) => h.karten.length === 2 && !h.geteilt && augen(h.karten).summe === 21;
const bjSicht = (t: Bjtisch, offen: boolean) => ({ bank: offen ? [t.bank[0], null] : t.bank, bankAugen: augen(offen ? t.bank.slice(0, 1) : t.bank).summe, an: offen ? t.an : -1, haende: t.haende.map(h => ({ ...h, augen: augen(h.karten).summe })), kann: offen ? { doppeln: t.haende[t.an].karten.length === 2, teilen: t.haende.length < 4 && t.haende[t.an].karten.length === 2 && augen([t.haende[t.an].karten[0]]).summe === augen([t.haende[t.an].karten[1]]).summe } : null });
function bjWeiter(t: Bjtisch, einsatz: number) {
  while (t.an < t.haende.length && (t.haende[t.an].fertig || augen(t.haende[t.an].karten).summe >= 21)) t.haende[t.an++].fertig = true;
  if (t.an < t.haende.length) return { tisch: t, einsatz, gewinn: 0, sicht: bjSicht(t, true) };
  const lebt = t.haende.some(h => augen(h.karten).summe <= 21 && !istBlackjack(h)); while (lebt && augen(t.bank).summe < 17) t.bank.push(t.stapel.pop()!);
  const b = augen(t.bank).summe, bb = t.bank.length === 2 && b === 21; let gewinn = 0;
  for (const h of t.haende) {
    const s = augen(h.karten).summe, bj = istBlackjack(h), f = s > 21 ? 0 : bj ? bb ? 1 : 2.5 : bb ? 0 : b > 21 || s > b ? 2 : s === b ? 1 : 0;
    h.ergebnis = s > 21 ? 'Überkauft' : bj && f > 1 ? 'Blackjack' : f > 1 ? 'Gewonnen' : f ? 'Unentschieden' : 'Verloren'; h.gewinn = cent(h.einsatz * f); gewinn += h.gewinn;
  }
  return { einsatz, gewinn, sicht: bjSicht(t, false) };
}
export const blackjack: Casinospiel = {
  start(z, einsatz) { const stapel = mische(z, 6), t: Bjtisch = { stapel: stapel.slice(-60), bank: [], haende: [], an: 0 }; const zieh = () => t.stapel.pop()!; t.haende = [{ karten: [zieh(), zieh()], einsatz, fertig: false }]; t.bank = [zieh(), zieh()]; if (augen(t.bank).summe === 21) t.haende[0].fertig = true; return bjWeiter(t, einsatz); },
  zug(_, t0, was) {
    const t = t0 as Bjtisch, h = t.haende[t.an], kann = bjSicht(t, true).kann!; let e = 0;
    if (was === 'karte') h.karten.push(t.stapel.pop()!); else if (was === 'halten') h.fertig = true;
    else if (was === 'doppeln' && kann.doppeln) { e = h.einsatz; h.einsatz *= 2; h.karten.push(t.stapel.pop()!); h.fertig = true; }
    else if (was === 'teilen' && kann.teilen) { e = h.einsatz; const k = h.karten.pop()!, ass = wert(k) === 12; h.geteilt = true; h.karten.push(t.stapel.pop()!); const neu: Bjhand = { karten: [k, t.stapel.pop()!], einsatz: h.einsatz, fertig: ass, geteilt: true }; h.fertig = ass; t.haende.splice(t.an + 1, 0, neu); }
    else fehler(); return bjWeiter(t, e);
  },
  sicht: t => bjSicht(t as Bjtisch, true),
};

/* ---------- Punto Banco und Baccarat ---------- */
export const punkte = (h: readonly number[]) => h.reduce((s, k) => { const w = wert(k); return s + (w === 12 ? 1 : w >= 8 ? 0 : w + 2); }, 0) % 10;
/** Zieht die Bank eine dritte Karte? `dritte`: Punktwert der dritten Karte des Spielers */
export const bankZieht = (b: number, dritte: number | null) => dritte === null ? b <= 5 : b <= 2 || (b === 3 && dritte !== 8) || (b === 4 && dritte >= 2 && dritte <= 7) || (b === 5 && dritte >= 4 && dritte <= 7) || (b === 6 && (dritte === 6 || dritte === 7));
export type Puntofeld = 'spieler' | 'bank' | 'gleich' | 'spielerpaar' | 'bankpaar';
export const PUNTO: Record<Puntofeld, number> = { spieler: 2, bank: 1.95, gleich: 9, spielerpaar: 12, bankpaar: 12 };
export const puntobanco: Casinospiel = {
  start(z, _, wahl) {
    const setzt = Object.entries((wahl ?? {}) as Record<Puntofeld, number>).filter(([k, n]) => k in PUNTO && n > 0) as [Puntofeld, number][]; if (!setzt.length) fehler('Setze zuerst auf ein Feld.');
    const s = mische(z, 8), p = [s.pop()!, s.pop()!], b = [s.pop()!, s.pop()!]; let dritte: number | null = null;
    if (punkte(p) < 8 && punkte(b) < 8) { if (punkte(p) <= 5) { p.push(s.pop()!); dritte = punkte([p[2]]); } if (bankZieht(punkte(b), dritte)) b.push(s.pop()!); }
    const x = punkte(p), y = punkte(b), aus = x > y ? 'spieler' : y > x ? 'bank' : 'gleich', treffer = new Set<string>([aus]); if (wert(p[0]) === wert(p[1])) treffer.add('spielerpaar'); if (wert(b[0]) === wert(b[1])) treffer.add('bankpaar');
    const gewinn = setzt.reduce((n, [k, e]) => n + (treffer.has(k) ? e * PUNTO[k] : aus === 'gleich' && (k === 'spieler' || k === 'bank') ? e : 0), 0);
    return { einsatz: setzt.reduce((n, x) => n + x[1], 0), gewinn: cent(gewinn), sicht: { spieler: p, bank: b, punkte: [x, y], aus, treffer: [...treffer] } };
  },
};
interface Bactisch extends Tisch { stapel: number[]; spieler: number[]; bank: number[]; einsatz: number }
const bacSicht = (t: Bactisch) => ({ spieler: t.spieler, bank: [null, null], punkte: [punkte(t.spieler), null] });
const bacEnde = (t: Bactisch, einsatz: number, zieht: boolean, natur = false) => {
  let dritte: number | null = null; if (zieht) { t.spieler.push(t.stapel.pop()!); dritte = punkte([t.spieler[2]]); } if (!natur && bankZieht(punkte(t.bank), dritte)) t.bank.push(t.stapel.pop()!);
  const x = punkte(t.spieler), y = punkte(t.bank); return { einsatz, gewinn: cent(t.einsatz * (x > y ? 1.95 : x === y ? 1 : 0)), sicht: { spieler: t.spieler, bank: t.bank, punkte: [x, y], aus: x > y ? 'spieler' : x < y ? 'bank' : 'gleich' } };
};
/** Die ältere Form: Der Spieler hält die Karten selbst und entscheidet über die dritte. Vom Gewinn gehen fünf Prozent an das Haus. */
export const baccarat: Casinospiel = {
  start(z, einsatz) { const s = mische(z, 6).slice(-12), t: Bactisch = { stapel: s, spieler: [s.pop()!, s.pop()!], bank: [s.pop()!, s.pop()!], einsatz }; return punkte(t.spieler) >= 8 || punkte(t.bank) >= 8 ? bacEnde(t, einsatz, false, true) : { tisch: t, einsatz, gewinn: 0, sicht: bacSicht(t) }; },
  zug(_, t, was) { if (was !== 'karte' && was !== 'halten') fehler(); return bacEnde(t as Bactisch, 0, was === 'karte'); }, sicht: t => bacSicht(t as Bactisch),
};

/* ---------- Caribbean Stud: fünf Karten, die Bank braucht mindestens Ass und König ---------- */
export const STUDZAHLT = [1, 1, 2, 3, 4, 5, 7, 20, 50, 100];
const ASSKOENIG = bewerte([12, 11 + 13, 0, 1, 2]);
interface Studtisch extends Tisch { ich: number[]; bank: number[]; einsatz: number }
const studSicht = (t: Studtisch) => ({ einsatz: t.einsatz, ich: t.ich, bank: [t.bank[0], null, null, null, null], blatt: BLATT[blatt(bewerte(t.ich))] });
export const caribbean: Casinospiel = {
  start(z, einsatz) { const s = mische(z), t: Studtisch = { ich: s.splice(-5), bank: s.splice(-5), einsatz }; return { tisch: t, einsatz, gewinn: 0, sicht: studSicht(t) }; },
  zug(_, t0, was) {
    const t = t0 as Studtisch, a = bewerte(t.ich), b = bewerte(t.bank), sicht = { ich: t.ich, bank: t.bank, blatt: BLATT[blatt(a)], bankblatt: BLATT[blatt(b)] }; if (was === 'passen') return { einsatz: 0, gewinn: 0, sicht: { ...sicht, text: 'Du steigst aus.' } }; if (was !== 'mitgehen') fehler();
    const e = t.einsatz, dabei = b >= ASSKOENIG, g = !dabei ? e * 2 + e * 2 : a > b ? e * 2 + e * 2 * (1 + STUDZAHLT[blatt(a)]) : a === b ? e * 3 : 0;
    return { einsatz: e * 2, gewinn: cent(g), sicht: { ...sicht, text: !dabei ? 'Die Bank qualifiziert sich nicht. Nur der Ante zahlt.' : a > b ? 'Du schlägst die Bank.' : a === b ? 'Gleichstand.' : 'Die Bank gewinnt.' } };
  },
  sicht: t => studSicht(t as Studtisch),
};

/* ---------- Three Card Poker ---------- */
export const PAARPLUS = [0, 1, 4, 6, 30, 40], ANTEBONUS = [0, 0, 0, 1, 4, 5], DAMEHOCH = bewerteDrei([10, 13, 14]);
interface Dreitisch extends Tisch { ich: number[]; bank: number[]; einsatz: number; paar: number }
const dreiSicht = (t: Dreitisch) => ({ einsatz: t.einsatz, ich: t.ich, bank: [null, null, null], blatt: DREIBLATT[blatt(bewerteDrei(t.ich))], paar: t.paar });
export const dreikarten: Casinospiel = {
  start(z, einsatz, wahl) { const s = mische(z), paar = Math.max(0, Number((wahl as { paar?: number } | undefined)?.paar) || 0), t: Dreitisch = { ich: s.splice(-3), bank: s.splice(-3), einsatz, paar }; return { tisch: t, einsatz: einsatz + paar, gewinn: 0, sicht: dreiSicht(t) }; },
  zug(_, t0, was) {
    const t = t0 as Dreitisch, a = bewerteDrei(t.ich), b = bewerteDrei(t.bank), art = blatt(a), e = t.einsatz, sicht = { ich: t.ich, bank: t.bank, blatt: DREIBLATT[art], bankblatt: DREIBLATT[blatt(b)], paar: t.paar }; if (was === 'passen') return { einsatz: 0, gewinn: 0, sicht: { ...sicht, text: 'Du steigst aus. Auch das Paar Plus ist verloren.' } }; if (was !== 'mitgehen') fehler();
    const plus = PAARPLUS[art] ? t.paar * (1 + PAARPLUS[art]) : 0, bonus = ANTEBONUS[art] * e, dabei = b >= DAMEHOCH, spiel = !dabei ? e * 3 : a > b ? e * 4 : a === b ? e * 2 : 0;
    return { einsatz: e, gewinn: cent(plus + bonus + spiel), sicht: { ...sicht, text: [!dabei ? 'Die Bank hat keine Dame und spielt nicht mit.' : a > b ? 'Du schlägst die Bank.' : a === b ? 'Gleichstand.' : 'Die Bank gewinnt.', plus ? 'Paar Plus zahlt.' : '', bonus ? 'Dazu kommt der Ante-Bonus.' : ''].filter(Boolean).join(' ') } };
  },
  sicht: t => dreiSicht(t as Dreitisch),
};

/* ---------- Pai Gow Poker: sieben Karten auf zwei Hände verteilen ---------- */
interface Paitisch extends Tisch { ich: number[]; bank: number[]; einsatz: number }
export const zwei = (h: readonly number[]) => { const [a, b] = h.map(k => k === JOKER ? 12 : wert(k)).sort((x, y) => y - x); return (a === b ? 200 : 0) + a * 14 + b; };
/** Vergleicht die Hand aus zwei Karten mit den beiden wichtigsten Karten der großen Hand. Die kleine darf nicht besser sein. */
export function gueltig(klein: readonly number[], gross: readonly number[]) { const g = bewerteJoker(gross), a = blatt(g); if (a >= 2) return true; const h = Math.floor(g / 28561) % 13, n = Math.floor(g / 2197) % 13; return zwei(klein) <= (a === 1 ? 200 + h * 15 + 0.5 : h * 14 + n + 0.5); }
/** Aufteilung nach Art des Hauses: die beste Summe aus beiden Händen, die kleine zählt so viel wie die große */
export function hausweg(h: readonly number[]): [number[], number[]] {
  let best: [number[], number[]] | null = null, r = -1;
  for (const [i, j] of auswahlen([0, 1, 2, 3, 4, 5, 6], 2)) { const k = [h[i], h[j]], g = h.filter((_, x) => x !== i && x !== j); if (!gueltig(k, g)) continue; const z = zwei(k), b = bewerteJoker(g), a = blatt(b), s = (z >= 200 ? 0.8 + z / 2500 : z / 182 * 0.72) + [0, 0.25, 0.55, 0.68, 0.76, 0.82, 0.92, 0.97, 0.99, 1][a] + (Math.floor(b / 28561) % 13) / 13 * [0.2, 0.28, 0.12, 0.07, 0.05, 0.08, 0.04, 0.01, 0, 0][a]; if (s > r) { r = s; best = [k, g]; } }
  return best!;
}
const paiSicht = (t: Paitisch) => { const [k] = hausweg(t.ich); return { ich: t.ich, bank: Array(7).fill(null), vorschlag: k.map(x => t.ich.indexOf(x)) }; };
export const paigow: Casinospiel = {
  start(z, einsatz) { const s = mische(z, 1, true), nach = (l: number[]) => l.sort((a, b) => (b === JOKER ? 99 : wert(b)) - (a === JOKER ? 99 : wert(a))), t: Paitisch = { ich: nach(s.splice(-7)), bank: nach(s.splice(-7)), einsatz }; return { tisch: t, einsatz, gewinn: 0, sicht: paiSicht(t) }; },
  zug(_, t0, was, wahl) {
    const t = t0 as Paitisch, i = wahl as number[]; if (was !== 'legen' || !Array.isArray(i) || new Set(i).size !== 2 || i.some(x => !(x in t.ich))) fehler('Wähle zwei Karten für die kleine Hand.');
    const klein = i.map(x => t.ich[x]), gross = t.ich.filter((_, x) => !i.includes(x)); if (!gueltig(klein, gross)) fehler('Die große Hand muss besser sein als die kleine.');
    // Bei gleichen Händen gewinnt die Bank.
    const [bk, bg] = hausweg(t.bank), a = zwei(klein) > zwei(bk), b = bewerteJoker(gross) > bewerteJoker(bg), n = +a + +b;
    return { einsatz: 0, gewinn: cent(t.einsatz * [0, 1, 1.95][n]), sicht: { klein, gross, bankKlein: bk, bankGross: bg, blatt: BLATT[blatt(bewerteJoker(gross))], bankblatt: BLATT[blatt(bewerteJoker(bg))], siege: [a, b], text: ['Die Bank gewinnt beide Hände.', 'Eine Hand für dich, eine für die Bank. Du bekommst den Einsatz zurück.', 'Du gewinnst beide Hände.'][n] } };
  },
  sicht: t => paiSicht(t as Paitisch),
};

/* ---------- Video Poker: Buben oder besser ---------- */
export const VIDEOZAHLT: [string, number][] = [['Royal Flush', 250], ['Straight Flush', 50], ['Vierling', 25], ['Full House', 8], ['Flush', 5], ['Straße', 4], ['Drilling', 3], ['Zwei Paare', 2], ['Buben oder besser', 1]];
export function videofaktor(h: readonly number[]) { const r = bewerte(h), a = blatt(r); return a >= 2 ? VIDEOZAHLT[9 - a][1] : a === 1 && Math.floor(r / 28561) % 13 >= 9 ? 1 : 0; }
const videoname = (h: readonly number[]) => { const a = blatt(bewerte(h)); return a >= 2 ? BLATT[a] : videofaktor(h) ? 'Buben oder besser' : a ? 'Kleines Paar' : 'Kein Gewinn'; };
interface Videotisch extends Tisch { ich: number[]; neu: number[]; einsatz: number }
const videoSicht = (t: Videotisch) => ({ ich: t.ich, blatt: videoname(t.ich) });
export const videopoker: Casinospiel = {
  start(z, einsatz) { const s = mische(z), t: Videotisch = { ich: s.splice(-5), neu: s.splice(-5), einsatz }; return { tisch: t, einsatz, gewinn: 0, sicht: videoSicht(t) }; },
  zug(_, t0, was, wahl) { const t = t0 as Videotisch, halten = wahl as number[]; if (was !== 'ziehen' || !Array.isArray(halten)) fehler(); const ich = t.ich.map((k, i) => halten.includes(i) ? k : t.neu.pop()!), f = videofaktor(ich); return { einsatz: 0, gewinn: cent(t.einsatz * f), sicht: { ich, gehalten: halten, blatt: videoname(ich), faktor: f } }; },
  sicht: t => videoSicht(t as Videotisch),
};
export type { Zufall };
