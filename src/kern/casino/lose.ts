/** Zahlen- und Glücksspiele: Keno, Bingo, Glücksrad, Pferderennen und Rubbellose. Das Lotto folgt dem Kalender und steht in lotto.ts. */
import type { Zufall } from '../zufall.ts';
import { cent, fehler, type Casinospiel } from './spiel.ts';

export const zieheAus = (z: Zufall, von: number, anzahl: number): number[] => { const l = Array.from({ length: von }, (_, i) => i + 1), r: number[] = []; while (r.length < anzahl) r.push(l.splice(z.zahl(0, l.length - 1), 1)[0]); return r; };

/* ---------- Keno: 20 aus 80, der Spieler wählt eine bis zehn Zahlen ---------- */
/** Auszahlung je Anzahl gewählter Zahlen und Treffer, alles mit Einsatz */
export const KENO: number[][] = [[], [0, 3.6], [0, 0, 15], [0, 0, 2, 43], [0, 0, 1, 5, 150], [0, 0, 0, 3, 18, 700], [0, 0, 0, 2, 7, 80, 1600], [0, 0, 0, 1, 5, 20, 180, 6000], [0, 0, 0, 0, 3, 12, 90, 1300, 20000], [0, 0, 0, 0, 1.5, 6, 40, 330, 4500, 40000], [0, 0, 0, 0, 0, 5, 25, 140, 1000, 7000, 100000]];
export const keno: Casinospiel = { start(z, einsatz, wahl) {
  const l = wahl as number[]; if (!Array.isArray(l) || !l.length || l.length > 10 || new Set(l).size < l.length || l.some(n => !Number.isInteger(n) || n < 1 || n > 80)) fehler('Wähle eine bis zehn Zahlen.');
  const gezogen = zieheAus(z, 80, 20), treffer = l.filter(n => gezogen.includes(n)), f = KENO[l.length][treffer.length]; return { einsatz, gewinn: cent(einsatz * f), sicht: { gezogen, treffer, faktor: f } };
} };

/* ---------- Bingo: Karte mit 5 × 5 Feldern, 40 von 75 Kugeln ---------- */
export const KUGELN = 40, /** Auszahlung je Zahl voller Reihen */ BINGO = [0, 1, 2, 7, 25, 80, 250, 700, 1500, 2500, 4000, 6000, 10000];
export function bingokarte(z: Zufall) { const k = [0, 1, 2, 3, 4].map(s => zieheAus(z, 15, 5).map(n => n + s * 15)); k[2][2] = 0; return k; }
export const volleReihen = (k: number[][], da: Set<number>) => { const x = (s: number, r: number) => !k[s][r] || da.has(k[s][r]), l = [0, 1, 2, 3, 4], r: [number, number][][] = [...l.map(s => l.map(i => [s, i] as [number, number])), ...l.map(i => l.map(s => [s, i] as [number, number])), l.map(i => [i, i] as [number, number]), l.map(i => [i, 4 - i] as [number, number])]; return r.filter(a => a.every(([s, i]) => x(s, i))); };
export const bingo: Casinospiel = { start(z, einsatz, wahl) {
  const n = Math.min(4, Math.max(1, Math.trunc(Number((wahl as { karten?: number } | undefined)?.karten) || 1))), kugeln = zieheAus(z, 75, KUGELN), da = new Set(kugeln);
  const karten = Array.from({ length: n }, () => { const k = bingokarte(z), v = volleReihen(k, da); return { felder: k, reihen: v, faktor: BINGO[v.length] }; }); return { einsatz: cent(einsatz * n), gewinn: cent(karten.reduce((s, k) => s + k.faktor * einsatz, 0)), sicht: { kugeln, karten } };
} };

/* ---------- Glücksrad mit 54 Feldern ---------- */
export type Radfeld = '1' | '2' | '5' | '10' | '20' | 'sonne' | 'mond';
export const RAD: Record<Radfeld, { felder: number; zahlt: number }> = { 1: { felder: 24, zahlt: 1 }, 2: { felder: 15, zahlt: 2 }, 5: { felder: 7, zahlt: 5 }, 10: { felder: 4, zahlt: 10 }, 20: { felder: 2, zahlt: 20 }, sonne: { felder: 1, zahlt: 47 }, mond: { felder: 1, zahlt: 47 } };
/** Reihenfolge auf dem Rad: gleichmäßig verteilt, die hohen Felder liegen weit auseinander */
export const RADFELDER: Radfeld[] = (() => { const r: (Radfeld | null)[] = Array(54).fill(null); for (const k of ['sonne', 'mond', '20', '10', '5', '2', '1'] as Radfeld[]) { const n = RAD[k].felder; for (let i = 0; i < n; i++) { let p = Math.floor((i + (k === 'mond' ? 0.5 : k === '20' ? 0.25 : 0)) * 54 / n) % 54; while (r[p]) p = (p + 1) % 54; r[p] = k; } } return r as Radfeld[]; })();
export const gluecksrad: Casinospiel = { start(z, _, wahl) {
  const l = Object.entries((wahl ?? {}) as Record<string, number>).filter(([k, n]) => k in RAD && n > 0); if (!l.length) fehler('Setze zuerst auf ein Feld.'); const nr = z.zahl(0, 53), feld = RADFELDER[nr], g = l.find(([k]) => k === feld);
  return { einsatz: l.reduce((n, x) => n + x[1], 0), gewinn: g ? cent(g[1] * (RAD[feld].zahlt + 1)) : 0, sicht: { nr, feld } };
} };

/* ---------- Pferderennen ---------- */
const ERSTE = ['Goldener', 'Wilder', 'Stiller', 'Schneller', 'Roter', 'Blauer', 'Müder', 'Lustiger', 'Tapferer', 'Kleiner'], ZWEITE = ['Donner', 'Hafer', 'Husar', 'Komet', 'Kiesel', 'Sturmwind', 'Klee', 'Galopp', 'Taifun', 'Zuckerwürfel', 'Morgentau', 'Feldmarschall'];
export interface Pferd { name: string; form: string; p: number; sieg: number; platz: number }
const wettquote = (p: number) => { const q = Math.min(150, 1 / (p * 1.12 + 0.002)); return q >= 10 ? Math.round(q) : Math.max(1.05, Math.floor(q * 20) / 20); };
/** Das nächste Rennen. Es steht fest, bevor gewettet wird, das Ergebnis erst danach. */
export function rennen(z: Zufall): Pferd[] {
  const n = 8, k = Array.from({ length: n }, () => Math.exp(z.normal() * 0.75)), s = k.reduce((a, b) => a + b, 0), p = k.map(x => x / s), namen = new Set<string>(); while (namen.size < n) { namen.add(`${z.aus(ERSTE)} ${z.aus(ZWEITE)}`); }
  // Chance auf Platz 1 bis 3: über alle Einläufe
  const platz = p.map((_, i) => { let q = p[i]; for (let a = 0; a < n; a++) { if (a === i) continue; q += p[a] * p[i] / (1 - p[a]); for (let b = 0; b < n; b++) if (b !== i && b !== a) q += p[a] * p[b] / (1 - p[a]) * p[i] / (1 - p[a] - p[b]); } return q; }), l = [...namen];
  return p.map((x, i) => ({ name: l[i], p: x, sieg: wettquote(x), platz: wettquote(platz[i]), form: Array.from({ length: 4 }, () => String(Math.max(1, Math.min(8, Math.round(4.5 - Math.log(k[i]) * 2.2 + z.normal() * 1.6))))).join('-') }));
}
export const zweierquote = (l: Pferd[], a: number, b: number) => { const p = l[a].p * l[b].p / (1 - l[a].p), q = Math.min(2000, 1 / (p * 1.18 + 0.0003)); return q >= 10 ? Math.round(q) : Math.floor(q * 10) / 10; };
export const pferde: Casinospiel = {
  start: z => { const l = rennen(z); return { tisch: { pferde: l }, einsatz: 0, gewinn: 0, sicht: rennsicht(l) }; },
  zug(z, t, was, wahl) {
    const l = t.pferde as Pferd[], x = wahl as { einsatz: number; a: number; b?: number }, e = cent(Number(x?.einsatz)); if (!['sieg', 'platz', 'zweier'].includes(was) || !l[x?.a] || !(e >= 1) || (was === 'zweier' && (!l[x.b!] || x.b === x.a))) fehler('Wähle ein Pferd und einen Einsatz.');
    const da = l.map((_, i) => i), einlauf: number[] = []; while (da.length) einlauf.push(da.splice(da.indexOf(z.gewichtet(da, i => l[i].p)), 1)[0]);
    const ok = was === 'sieg' ? einlauf[0] === x.a : was === 'platz' ? einlauf.indexOf(x.a) < 3 : einlauf[0] === x.a && einlauf[1] === x.b, q = was === 'sieg' ? l[x.a].sieg : was === 'platz' ? l[x.a].platz : zweierquote(l, x.a, x.b!);
    return { einsatz: e, gewinn: ok ? cent(e * q) : 0, sicht: { ...rennsicht(l), einlauf, tipp: { was, a: x.a, b: x.b ?? null, quote: q }, ok } };
  },
  sicht: t => rennsicht(t.pferde),
};
const rennsicht = (l: Pferd[]) => ({ pferde: l.map(({ p: _, ...x }) => x), zweier: l.map((_, a) => l.map((_, b) => a === b ? 0 : zweierquote(l, a, b))) });

/* ---------- Rubbellose: drei gleiche Beträge gewinnen ---------- */
export interface Los { name: string; preis: number; /** Vielfaches des Preises und Chance */ gewinne: [number, number][] }
export const LOSE: Record<string, Los> = {
  sonnenschein: { name: 'Sonnenschein', preis: 1, gewinne: [[1, 0.12], [2, 0.08], [5, 0.025], [10, 0.008], [50, 0.0012], [500, 0.00008], [10000, 0.000002]] },
  goldstrand: { name: 'Goldstrand', preis: 5, gewinne: [[1, 0.13], [2, 0.09], [4, 0.035], [10, 0.01], [40, 0.0018], [1000, 0.00005], [20000, 0.0000015]] },
  millionaer: { name: 'Sonnenkönig', preis: 20, gewinne: [[1, 0.14], [2, 0.1], [5, 0.035], [10, 0.011], [50, 0.0015], [500, 0.00012], [50000, 0.0000008]] },
};
export const rubbellos: Casinospiel = { start(z, _, wahl) {
  const l = LOSE[String(wahl)]; if (!l) fehler('Dieses Los gibt es nicht.'); let q = z.next(), f = 0; for (const [x, p] of l.gewinne) { if (q < p) { f = x; break; } q -= p; }
  const werte = l.gewinne.map(g => g[0]), felder: number[] = f ? [f, f, f] : [], zahl = (x: number) => felder.filter(y => y === x).length; while (felder.length < 9) { const x = z.gewichtet(werte, y => 1 / (1 + werte.indexOf(y) * 0.25)); if (zahl(x) < 2) felder.push(x); }
  for (let i = 8; i > 0; i--) { const j = z.zahl(0, i); [felder[i], felder[j]] = [felder[j], felder[i]]; } return { einsatz: l.preis, gewinn: l.preis * f, sicht: { felder: felder.map(x => x * l.preis), treffer: f * l.preis } };
} };
