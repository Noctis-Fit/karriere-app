/**
 * Spielautomaten. Alle Namen, Symbole und Regeltexte sind eigene. Gewinne stehen als Vielfaches des Einsatzes. `skala` gleicht jeden Automaten auf
 * eine Auszahlung von rund 96 Prozent ab, gemessen mit je rund zwei Millionen Drehungen (test/casino.test.ts prüft das im Kleinen).
 */
import type { Zufall } from '../zufall.ts';
import { cent, type Casinospiel } from './spiel.ts';

export interface Symbol { /** Häufigkeit auf den Walzen */ g: number; /** Gewinn je Anzahl, siehe `stufen` */ z?: number[] }
type Feld = string[][];
/** Ein Bild der Drehung. `feld` ist spaltenweise, Symbole mit Wert heißen zum Beispiel `muenze:5`. */
export interface Schritt { feld: Feld; treffer: [number, number][]; gewinn: number; faktor?: number; text?: string; /** Verbleibende Freispiele */ frei?: number; /** Neue Drehung oder nachrückende Symbole */ art: 'dreh' | 'fall' | 'zeigt' }
export interface Automat {
  name: string; art: 'linien' | 'haufen' | 'ueberall'; spalten: number; zeilen: number; linien?: number; skala: number; schwankung: 1 | 2 | 3 | 4 | 5; motto: string; regeln: string[]; symbole: Record<string, Symbol>;
  /** Farben des Hintergrunds */ farben: [string, string]; spiel: (l: Lauf) => void;
}
export const HOECHSTFAKTOR = 10_000;
/* ---------- Werkzeug ---------- */
const FORMEN = [[0, 0, 0, 0, 0], [0, 1, 2, 1, 0], [0, -1, -2, -1, 0], [0, 1, 0, 1, 0], [0, -1, 0, -1, 0], [0, 1, 1, 1, 0], [0, -1, -1, -1, 0], [0, 0, 1, 0, 0], [0, 0, -1, 0, 0], [0, 0, 1, 1, 1], [0, 0, -1, -1, -1], [0, 1, 1, 1, 1], [0, -1, -1, -1, -1]], gemerkt = new Map<string, number[][]>();
/** Gewinnlinien: Zeile je Spalte */
export function linien(spalten: number, zeilen: number, n: number): number[][] {
  const k = `${spalten}/${zeilen}/${n}`; let r = gemerkt.get(k); if (r) return r; r = []; if (spalten === 3) r = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]]; else for (const f of FORMEN) for (let s = 0; s < zeilen; s++) { const l = f.map(d => s + d); if (l.every(x => x >= 0 && x < zeilen)) r.push(l); } r = r.slice(0, n); gemerkt.set(k, r); return r;
}
const kern = (s: string) => { const i = s.indexOf(':'); return i < 0 ? s : s.slice(0, i); }, zahl = (s: string) => +s.slice(s.indexOf(':') + 1);
class Lauf {
  z: Zufall; a: Automat; schritte: Schritt[] = []; summe = 0; /** Für lange Messungen: keine Bilder aufheben */ still: boolean; private namen: string[]; private grenze: number[]; private ges: number;
  constructor(a: Automat, z: Zufall, still = false) { this.a = a; this.z = z; this.still = still; this.namen = Object.keys(a.symbole); let s = 0; this.grenze = this.namen.map(n => s += a.symbole[n].g); this.ges = s; }
  symbol(ohne?: readonly string[]): string { for (;;) { const r = this.z.next() * this.ges; let i = 0; while (this.grenze[i] < r) i++; const n = this.namen[i]; if (!ohne?.includes(n)) return n; } }
  neu(ohne?: readonly string[]): Feld { const f: Feld = []; for (let s = 0; s < this.a.spalten; s++) { const l: string[] = []; for (let r = 0; r < this.a.zeilen; r++) l.push(this.symbol(ohne)); f.push(l); } return f; }
  zeig(feld: Feld, gewinn = 0, treffer: [number, number][] = [], x: Partial<Schritt> = {}) { gewinn *= this.a.skala; this.summe += gewinn; if (!this.still) this.schritte.push({ feld: feld.map(l => [...l]), treffer, gewinn, art: 'dreh', ...x }); }
  zaehle(f: Feld, was: string) { let n = 0; for (const l of f) for (const s of l) if (kern(s) === was) n++; return n; }
  wo(f: Feld, was: string) { const r: [number, number][] = []; f.forEach((l, s) => l.forEach((x, i) => { if (kern(x) === was) r.push([s, i]); })); return r; }
  /** Gewinne auf Linien von links. `wild` ersetzt alles außer Sondersymbolen, `mal` liefert den Faktor einer Linie aus ihren Spalten. */
  werte(f: Feld, mal?: (spalten: number[]) => number): { gewinn: number; treffer: [number, number][] } {
    let gewinn = 0; const da = new Set<number>();
    for (const l of linien(this.a.spalten, this.a.zeilen, this.a.linien!)) {
      let s: string | null = null, n = 0; for (; n < l.length; n++) { const x = kern(f[n][l[n]]); if (x === 'wild') continue; if (s === null) { if (!this.a.symbole[x]?.z) break; s = x; } else if (x !== s) break; }
      const t = s === null ? this.a.symbole.wild?.z : this.a.symbole[s].z, g = n >= 3 ? t?.[n - 3] ?? 0 : 0; if (!g) continue; gewinn += g * (mal ? mal(Array.from({ length: n }, (_, i) => i).filter(i => kern(f[i][l[i]]) === 'wild')) : 1); for (let i = 0; i < n; i++) da.add(i * 10 + l[i]);
    }
    return { gewinn, treffer: [...da].map(x => [Math.floor(x / 10), x % 10]) };
  }
  /** Entfernt Felder, lässt den Rest fallen und füllt oben auf. */
  falle(f: Feld, weg: Set<number>) { f.forEach((l, s) => { const bleibt = l.filter((_, r) => !weg.has(s * 10 + r)); while (bleibt.length < l.length) bleibt.unshift(this.symbol()); f[s] = bleibt; }); }
  get voll() { return this.summe >= HOECHSTFAKTOR; }
}
/** Freispiele: `dreh` liefert zusätzliche Drehungen. */
function freispiele(l: Lauf, n: number, dreh: (rest: number, nr: number) => number | void) { for (let i = 0, rest = n; rest > 0 && i < 60 && !l.voll; i++) { rest--; rest += dreh(rest, i) || 0; } }
const wertAus = (l: Lauf, t: [number, number][]) => l.z.gewichtet(t, x => x[1])[0];
const KARTEN = (a = 1): Record<string, Symbol> => ({ A: { g: 9, z: [0.4, 1, 2.5].map(x => x * a) }, K: { g: 9, z: [0.4, 1, 2.5].map(x => x * a) }, D: { g: 10, z: [0.2, 0.6, 1.5].map(x => x * a) }, B: { g: 10, z: [0.2, 0.6, 1.5].map(x => x * a) } });

/* ---------- Die Mechaniken ---------- */
/** Bewachsene Walzen: Der Tang deckt überall dasselbe Symbol auf, rutscht eine Reihe tiefer und dreht den Rest neu, bis er verschwunden ist. */
function tang(chance: number, werte: [number, number][], steigt: boolean) { return (l: Lauf) => {
  const { spalten: n, zeilen: h } = l.a, runde = (start: number[], frei: boolean) => {
    const tief: number[] = Array(n).fill(h); for (const s of start) tief[s] = 0; let faktor = 1;
    for (let i = 0; i < 40; i++) {
      for (let s = 0; s < n; s++) if (tief[s] >= h && l.z.chance(i ? chance * 0.35 : chance)) tief[s] = 0;
      const f = l.neu(i || frei ? ['flosse'] : undefined), bedeckt = tief.some(t => t < h), was = l.z.chance(0.14) ? 'perle' : l.symbol(['flosse', 'wild']); let gold = 0; const orte: [number, number][] = [];
      if (bedeckt && !l.still) { const v = f.map((x, s) => x.map((y, r) => r >= tief[s] ? 'tang' : y)); l.zeig(v, 0, [], { faktor, ...(frei && { frei: 1 }) }); }
      for (let s = 0; s < n; s++) for (let r = tief[s]; r < h; r++) if (was === 'perle') { const w = wertAus(l, werte); gold += w; f[s][r] = `perle:${w}`; orte.push([s, r]); } else f[s][r] = was;
      const e = l.werte(f); l.zeig(f, (e.gewinn + gold) * faktor, [...e.treffer, ...orte], { art: bedeckt ? 'zeigt' : 'dreh', faktor, ...(frei && { frei: 1 }), ...(gold && { text: 'Perlen im Tang!' }) });
      if (!i && !frei && l.zaehle(f, 'flosse') >= 3) { l.zeig(f, 0, l.wo(f, 'flosse'), { art: 'zeigt', text: 'Freispiele! Der Tang kommt.' }); runde([1, 3], true); return; }
      let noch = false; for (let s = 0; s < n; s++) if (tief[s] < h) { tief[s]++; noch ||= tief[s] < h; } if (!noch || l.voll) return; if (frei || steigt) faktor++;
    }
  }; runde([], false);
}; }
/** Verdeckte Felder decken gemeinsam dasselbe Symbol auf, manchmal Münzen. */
const bambus = (l: Lauf) => {
  const dreh = (p: number, frei?: number) => {
    const f = l.neu(frei === undefined ? undefined : ['panda']), orte: [number, number][] = []; f.forEach((x, s) => x.forEach((y, r) => { if (y !== 'panda' && l.z.chance(p)) orte.push([s, r]); })); if (orte.length && !l.still) { const v = f.map(x => [...x]); for (const [s, r] of orte) v[s][r] = 'bambus'; l.zeig(v, 0, [], { frei }); }
    const gold = orte.length > 2 && l.z.chance(0.2), was = l.symbol(['panda', 'wild']); let summe = 0, mal = 1; for (const [s, r] of orte) if (!gold) f[s][r] = was; else if (l.z.chance(0.07)) { const m = l.z.aus([2, 2, 3, 5]); mal *= m; f[s][r] = `mal:${m}`; } else { const w = wertAus(l, [[0.2, 40], [0.5, 28], [1, 18], [2, 8], [5, 4], [15, 1.5], [50, 0.3], [250, 0.03]]); summe += w; f[s][r] = `muenze:${w}`; }
    const e = l.werte(f); l.zeig(f, e.gewinn + summe * mal, [...e.treffer, ...(gold ? orte : [])], { art: orte.length ? 'zeigt' : 'dreh', frei, ...(gold && { text: mal > 1 ? `Goldener Bambus, mal ${mal}!` : 'Goldener Bambus!' }) }); return f;
  };
  const f = dreh(0.05); if (l.zaehle(f, 'panda') >= 3) { l.zeig(f, 0, l.wo(f, 'panda'), { art: 'zeigt', text: '8 Freispiele mit dichtem Bambus!' }); freispiele(l, 8, r => { dreh(0.16, r); }); }
};
/** Gruppen ab fünf gleichen Früchten verschwinden, neue rücken nach. Discokugeln passen überall und werden mit jedem Gewinn wertvoller. */
const disco = (l: Lauf) => {
  const N = 7, kette = (f: Feld, fest: boolean, frei?: number) => {
    let erst = true; for (let i = 0; i < 30 && !l.voll; i++) {
      const weg = new Set<number>(); let gewinn = 0; const kugeln = new Set<number>(), gesehen = new Set<number>();
      for (let s = 0; s < N; s++) for (let r = 0; r < N; r++) {
        const was = kern(f[s][r]); if (was === 'disco' || gesehen.has(s * 10 + r)) continue; const da = new Set<number>([s * 10 + r]), offen = [s * 10 + r]; let mal = 0;
        while (offen.length) { const x = offen.pop()!, a = Math.floor(x / 10), b = x % 10; for (const [c, d] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) { const y = c * 10 + d; if (c < 0 || d < 0 || c >= N || d >= N || da.has(y)) continue; const k = kern(f[c][d]); if (k === was || k === 'disco') { da.add(y); offen.push(y); } } }
        for (const y of da) if (kern(f[Math.floor(y / 10)][y % 10]) === was) gesehen.add(y); if (da.size < 5) continue; const z = l.a.symbole[was].z!;
        for (const y of da) { const k = f[Math.floor(y / 10)][y % 10]; if (kern(k) === 'disco') { mal = Math.max(mal, zahl(k)); kugeln.add(y); } else weg.add(y); } gewinn += z[da.size >= 15 ? 4 : da.size >= 11 ? 3 : da.size >= 8 ? 2 : da.size >= 6 ? 1 : 0] * Math.max(1, mal);
      }
      l.zeig(f, gewinn, [...weg, ...kugeln].map(x => [Math.floor(x / 10), x % 10]), { art: erst ? 'dreh' : 'fall', frei, ...(gewinn && kugeln.size && { text: 'Die Discokugel tanzt mit!' }) }); erst = false; if (!gewinn) return;
      // Jede beteiligte Kugel wächst um eins und springt auf ein Nachbarfeld, das gerade frei wurde.
      for (const y of kugeln) { const s = Math.floor(y / 10), r = y % 10, w = Math.min(10, zahl(f[s][r]) + 1), ziele = [[s + 1, r], [s - 1, r], [s, r + 1], [s, r - 1]].filter(([c, d]) => weg.has(c * 10 + d)); if (ziele.length) { const [c, d] = l.z.aus(ziele); weg.delete(c * 10 + d); f[c][d] = `disco:${w}`; weg.add(y); } else f[s][r] = `disco:${w}`; } l.falle(f, weg); let da = l.zaehle(f, 'disco'); f.forEach(x => x.forEach((y, r) => { if (y === 'disco') x[r] = da > 4 ? (da--, 'kirsche') : 'disco:1'; }));
    }
    if (fest) return;
  }, neu = () => { const f = l.neu(); for (const x of f) for (let r = 0; r < N; r++) if (x[r] === 'disco') x[r] = 'disco:1'; return f; };
  const f = neu(); kette(f, false); if (l.zaehle(f, 'disco') < 3) return; l.zeig(f, 0, l.wo(f, 'disco'), { art: 'zeigt', text: '5 Freispiele! Die Kugeln bleiben.' });
  let alt = f; freispiele(l, 5, r => { const g = neu(); for (const [s, i] of l.wo(g, 'disco')) g[s][i] = 'kirsche'; for (const [s, i] of l.wo(alt, 'disco')) g[s][i] = alt[s][i]; kette(g, true, r); alt = g; });
};
/** Vitrinen öffnen sich gemeinsam. Zeigen genug Walzen denselben Schatz, füllt er sie ganz und zahlt, egal wo sie stehen. */
const vitrine = (l: Lauf) => {
  const dreh = (p: number, frei?: number) => {
    const f = l.neu(frei === undefined ? undefined : ['schluessel']), auf: number[] = []; for (let s = 0; s < 5; s++) if (l.z.chance(p)) auf.push(s); const was = l.symbol(['schluessel', 'wild']); if (auf.length) { if (!l.still) { const v = f.map((x, s) => auf.includes(s) ? x.map(() => 'vitrine') : [...x]); l.zeig(v, 0, [], { frei }); } }
    const e = l.werte(f); if (!auf.length) { l.zeig(f, e.gewinn, e.treffer, { frei }); return f; } for (const s of auf) f[s] = f[s].map(() => was); const n = auf.length, g = n >= 3 ? l.a.symbole[was].z![n - 3] * l.a.linien! : l.werte(f).gewinn;
    l.zeig(f, g, n >= 3 ? auf.flatMap(s => [0, 1, 2].map(r => [s, r] as [number, number])) : l.werte(f).treffer, { art: 'zeigt', frei, ...(n >= 3 && { text: `${n} Vitrinen mit demselben Schatz!` }) }); return f;
  };
  const f = dreh(0.075); if (l.zaehle(f, 'schluessel') >= 3) { l.zeig(f, 0, l.wo(f, 'schluessel'), { art: 'zeigt', text: '10 Freispiele in der Sonderausstellung!' }); freispiele(l, 10, r => { dreh(0.2, r); }); }
};
/** Tropfen tragen Beträge. Erscheint der Graf, trinkt er sie alle. In den Freispielen bleibt er und wird größer. */
const graf = (l: Lauf) => {
  const WERTE: [number, number][] = [[0.2, 40], [0.5, 30], [1, 18], [2, 8], [5, 3], [10, 1], [50, 0.15], [200, 0.02]], tropfen = (f: Feld) => { for (const x of f) for (let r = 0; r < x.length; r++) if (x[r] === 'tropfen') x[r] = `tropfen:${wertAus(l, WERTE)}`; };
  const f = l.neu(); tropfen(f); const g = l.zaehle(f, 'graf'), e = l.werte(f), t = l.wo(f, 'tropfen'), s = g ? t.reduce((n, [a, b]) => n + zahl(f[a][b]), 0) * g : 0; l.zeig(f, e.gewinn + s, [...e.treffer, ...(s ? [...t, ...l.wo(f, 'graf')] : [])], s ? { text: 'Der Graf hat Durst!' } : {});
  if (l.zaehle(f, 'sarg') < 3) return; l.zeig(f, 0, l.wo(f, 'sarg'), { art: 'zeigt', text: '8 Freispiele! Der Graf bleibt wach.' }); let satt = 0, faktor = 1;
  freispiele(l, 8, r => { const f = l.neu(['sarg', 'graf']); tropfen(f); f[2][1] = 'graf'; const t = l.wo(f, 'tropfen'), s = t.reduce((n, [a, b]) => n + zahl(f[a][b]), 0), e = l.werte(f); l.zeig(f, e.gewinn + s * faktor, [...e.treffer, ...(s ? [...t, [2, 1] as [number, number]] : [])], { frei: r, faktor }); satt += t.length; if (satt >= faktor * 8 && faktor < 10) { faktor++; return 2; } });
};
/** Ab drei Truhen beginnt der Überfall: Münzen bleiben liegen, drei Versuche, jede neue Münze füllt sie wieder auf. */
const express = (l: Lauf) => {
  const f = l.neu(), e = l.werte(f), t = l.wo(f, 'truhe'); l.zeig(f, e.gewinn, e.treffer); if (t.length < 3) return; l.zeig(f, 0, t, { art: 'zeigt', text: 'Der Tresorwagen rollt ein!' });
  const wert = () => wertAus(l, [[1, 50], [2, 26], [3, 12], [5, 7], [10, 3], [25, 0.7], [100, 0.08]]), g: Feld = f.map(x => x.map(() => 'leer')); for (const [s, r] of t) g[s][r] = `muenze:${wert()}`; let rest = 3; l.zeig(g, 0, [], { frei: rest });
  while (rest && l.zaehle(g, 'leer')) {
    rest--; const neu: [number, number][] = []; let text: string | undefined; g.forEach((x, s) => x.forEach((y, r) => { if (y === 'leer' && l.z.chance(0.045)) neu.push([s, r]); })); const belegt = () => g.flatMap((x, s) => x.map((y, r) => [s, r, y] as const)).filter(x => x[2] !== 'leer');
    for (const [s, r] of neu) { const q = l.z.next(); if (q < 0.045) { const n = belegt().reduce((a, x) => a + zahl(x[2]), 0); g[s][r] = `sammler:${n}`; text = 'Der Schaffner sammelt alles ein!'; } else if (q < 0.08) { for (const [a, b, y] of belegt()) g[a][b] = `${kern(y)}:${zahl(y) * 2}`; g[s][r] = `doppler:${wert()}`; text = 'Dynamit verdoppelt alle Werte!'; } else g[s][r] = `muenze:${wert()}`; }
    if (neu.length) rest = 3; l.zeig(g, 0, neu, { frei: rest, text }); const n = belegt().reduce((a, x) => a + zahl(x[2]), 0); if (n * l.a.skala > HOECHSTFAKTOR) break;
  }
  const alle = g.flatMap((x, s) => x.flatMap((y, r) => y === 'leer' ? [] : [[s, r] as [number, number]])); l.zeig(g, alle.reduce((a, [s, r]) => a + zahl(g[s][r]), 0), alle, { art: 'zeigt', text: 'Beute gesichert!' });
};
/** Duelle verwandeln eine ganze Walze in Joker mit Faktor. */
const duell = (l: Lauf) => {
  const dreh = (p: number, frei?: number) => {
    const f = l.neu(frei === undefined ? undefined : ['stern']), mal: Record<number, number> = {}; for (let s = 0; s < 5; s++) if (l.z.chance(p)) mal[s] = wertAus(l, [[2, 45], [3, 25], [5, 15], [10, 9], [25, 4], [50, 1.5], [100, 0.5]]); const d = Object.keys(mal).map(Number);
    if (d.length) { if (!l.still) { const v = f.map((x, s) => mal[s] ? x.map((y, r) => r === 2 ? 'duell' : y) : [...x]); l.zeig(v, 0, [], { frei }); } for (const s of d) f[s] = f[s].map(() => `wild:${mal[s]}`); } const scheriff = l.zaehle(f, 'stern'), e = l.werte(f, s => s.reduce((n, i) => n + (mal[i] ?? 0), 0) || 1); l.zeig(f, e.gewinn, e.treffer, { art: d.length ? 'zeigt' : 'dreh', frei, ...(e.gewinn && d.length && { text: 'Duell gewonnen!' }) }); return [f, scheriff] as const;
  };
  const [f, n] = dreh(0.022); if (n >= 3) { l.zeig(f, 0, l.wo(f, 'stern'), { art: 'zeigt', text: '10 Freispiele um zwölf Uhr mittags!' }); freispiele(l, 10, r => { dreh(0.075, r); }); }
};
/** In den Freispielen holt jeder Angler alle Fische samt Betrag an Land. Je vier Angler steigt der Faktor. */
const angler = (l: Lauf) => {
  const WERTE: [number, number][] = [[2, 45], [3, 24], [5, 16], [10, 8], [15, 4], [25, 2], [50, 0.7], [250, 0.04]], fische = (f: Feld) => { for (const x of f) for (let r = 0; r < x.length; r++) if (x[r] === 'fisch') x[r] = `fisch:${wertAus(l, WERTE)}`; };
  const f = l.neu(['angler']); fische(f); const e = l.werte(f); l.zeig(f, e.gewinn, e.treffer); const n = l.zaehle(f, 'steg'); if (n < 3) return; l.zeig(f, 0, l.wo(f, 'steg'), { art: 'zeigt', text: `${n === 3 ? 10 : n === 4 ? 15 : 20} Freispiele am See!` }); let da = 0, stufe = 0;
  freispiele(l, n === 3 ? 10 : n === 4 ? 15 : 20, r => { const f = l.neu(['steg']); fische(f); const a = l.wo(f, 'angler'), t = l.wo(f, 'fisch'), faktor = [1, 2, 3, 10][stufe], s = a.length ? t.reduce((x, [c, d]) => x + zahl(f[c][d]), 0) * a.length * faktor : 0; for (const [c, d] of a) f[c][d] = 'wild'; const e = l.werte(f); for (const [c, d] of a) f[c][d] = 'angler'; l.zeig(f, e.gewinn + s, [...e.treffer, ...(s ? [...t, ...a] : [])], { frei: r, faktor, ...(s && { text: 'Alle Fische an Land!' }) }); da += a.length; if (stufe < 3 && da >= (stufe + 1) * 4) { stufe++; return 6; } });
};
/** Acht gleiche irgendwo zahlen und verschwinden. Donnerkugeln vervielfachen den Gewinn der ganzen Drehung. */
const donner = (l: Lauf) => {
  let sammel = 0; const dreh = (frei?: number) => {
    const f = l.neu(), setze = () => { for (const x of f) for (let r = 0; r < x.length; r++) if (x[r] === 'kugel') x[r] = `kugel:${wertAus(l, [[2, 45], [3, 25], [5, 15], [10, 8], [25, 3], [50, 1], [100, 0.3], [500, 0.02]])}`; }; setze(); let summe = 0, erst = true;
    for (let i = 0; i < 30; i++) {
      const n = new Map<string, number>(); for (const x of f) for (const y of x) n.set(y, (n.get(y) ?? 0) + 1); let g = 0; const weg = new Set<number>(); for (const [k, v] of n) { const z = l.a.symbole[k]?.z; if (!z || v < 8) continue; g += z[v >= 12 ? 2 : v >= 10 ? 1 : 0]; for (const [s, r] of l.wo(f, k)) weg.add(s * 10 + r); }
      summe += g; l.zeig(f, g, [...weg].map(x => [Math.floor(x / 10), x % 10]), { art: erst ? 'dreh' : 'fall', frei }); erst = false; if (!g) break; l.falle(f, weg); setze();
    }
    const k = l.wo(f, 'kugel'), m = k.reduce((n, [s, r]) => n + zahl(f[s][r]), 0); if (summe && m) { if (frei !== undefined) sammel += m; const mal = frei !== undefined ? sammel : m; l.zeig(f, summe * (mal - 1), k, { art: 'zeigt', frei, faktor: mal, text: `Donnerkugeln: mal ${mal}!` }); } return l.zaehle(f, 'blitz');
  };
  const n = dreh(); if (n >= 4) { if (!l.still) l.schritte.push({ ...l.schritte.at(-1)!, gewinn: 0, art: 'zeigt', treffer: l.wo(l.schritte.at(-1)!.feld, 'blitz'), text: '12 Freispiele! Der Berg merkt sich jeden Faktor.' }); freispiele(l, 12, r => { if (dreh(r) >= 3) return 4; }); }
};
/** Freispiele führen in die Tiefe: Taucher bleiben als Joker stehen, alle drei Meter steigt der Faktor. */
const tauchen = (l: Lauf) => {
  const f = l.neu(), e = l.werte(f); l.zeig(f, e.gewinn, e.treffer); if (l.zaehle(f, 'muschel') < 3) return; l.zeig(f, 0, l.wo(f, 'muschel'), { art: 'zeigt', text: '9 Freispiele! Es geht abwärts.' }); const fest: [number, number][] = [];
  freispiele(l, 9, (r, i) => { const f = l.neu(['muschel']), faktor = 1 + Math.floor(i / 3); for (const [s, z] of fest) f[s][z] = 'wild'; for (const w of l.wo(f, 'wild')) if (!fest.some(x => x[0] === w[0] && x[1] === w[1])) fest.push(w); const e = l.werte(f); l.zeig(f, e.gewinn * faktor, e.treffer, { frei: r, faktor, text: `${(i + 1) * 10} Meter tief` }); });
};
const einfach = (l: Lauf) => { const f = l.neu(), e = l.werte(f); l.zeig(f, e.gewinn, e.treffer); };
const video = (l: Lauf) => { const f = l.neu(), e = l.werte(f); l.zeig(f, e.gewinn, e.treffer); const n = l.zaehle(f, 'pfeife'); if (n < 3) return; l.zeig(f, 0, l.wo(f, 'pfeife'), { art: 'zeigt', text: '10 Freispiele mit doppeltem Gewinn!' }); freispiele(l, 10, r => { const f = l.neu(), e = l.werte(f); l.zeig(f, e.gewinn * 2, e.treffer, { frei: r, faktor: 2 }); if (l.zaehle(f, 'pfeife') >= 3) return 5; }); };

const TANGWERTE: [number, number][] = [[0.2, 40], [0.5, 28], [1, 18], [2, 8], [5, 4], [15, 1.5], [50, 0.3], [500, 0.012]];
export const AUTOMATEN: Record<string, Automat> = {
  sieben: { name: 'Goldene Sieben', art: 'linien', spalten: 3, zeilen: 3, linien: 5, skala: 2.242, schwankung: 2, motto: 'Der Einarmige aus der Eckkneipe', farben: ['#5c1220', '#1d0509'], regeln: ['Drei gleiche Symbole auf einer der fünf Linien gewinnen.', 'Keine Sonderfunktionen, wie früher.'], spiel: einfach,
    symbole: { kirsche: { g: 13, z: [1] }, zitrone: { g: 12, z: [1.5] }, pflaume: { g: 11, z: [2] }, melone: { g: 8, z: [5] }, glocke: { g: 6, z: [10] }, bar: { g: 4, z: [25] }, sieben: { g: 2.5, z: [100] } } },
  flutlicht: { name: 'Flutlicht Gold', art: 'linien', spalten: 5, zeilen: 3, linien: 20, skala: 2.254, schwankung: 3, motto: 'Fünf Walzen, ein Abend im Stadion', farben: ['#123a2a', '#04110c'], regeln: ['Gewinne zählen auf 20 Linien von links nach rechts.', 'Der goldene Ball ist der Joker.', 'Drei Pfeifen starten 10 Freispiele mit doppeltem Gewinn.'], spiel: video,
    symbole: { ...KARTEN(), schuh: { g: 6, z: [0.8, 2.5, 8] }, handschuh: { g: 5, z: [1, 4, 12] }, trikot: { g: 4, z: [1.5, 6, 20] }, pokal: { g: 3, z: [2.5, 12, 50] }, wild: { g: 1.5, z: [2.5, 12, 50] }, pfeife: { g: 1.7 } } },
  haifischbucht: { name: 'Haifischbucht', art: 'linien', spalten: 5, zeilen: 4, linien: 20, skala: 1.13, schwankung: 5, motto: 'Was versteckt sich im Seetang?', farben: ['#0c4a5c', '#03141c'], regeln: ['Seetang bedeckt ganze Walzen und deckt überall dasselbe Symbol auf.', 'Danach rutscht er eine Reihe tiefer und der Rest dreht noch einmal, bis er verschwunden ist.', 'Manchmal liegen Perlen mit Sofortgewinnen darunter.', 'Drei Flossen starten den Tauchgang: Der Faktor steigt mit jeder Drehung.'], spiel: tang(0.028, TANGWERTE, false),
    symbole: { ...KARTEN(), qualle: { g: 6, z: [0.8, 2.5, 7] }, krake: { g: 5, z: [1, 4, 12] }, anker: { g: 4, z: [1.5, 6, 20] }, hai: { g: 3, z: [2.5, 12, 50] }, wild: { g: 1, z: [2.5, 12, 50] }, flosse: { g: 1.3 } } },
  tiefenrausch: { name: 'Haifischbucht Tiefenrausch', art: 'linien', spalten: 5, zeilen: 5, linien: 25, skala: 0.717, schwankung: 5, motto: 'Zurück in der Bucht, nur viel tiefer', farben: ['#1a2c6b', '#050920'], regeln: ['Wie in der Haifischbucht, aber mit fünf Reihen und 25 Linien.', 'Hier steigt der Faktor schon im normalen Spiel, solange Tang auf den Walzen liegt.', 'Drei Flossen starten den Tauchgang.'], spiel: tang(0.012, [...TANGWERTE, [2500, 0.001]], true),
    symbole: { ...KARTEN(), qualle: { g: 6, z: [0.8, 2.5, 7] }, krake: { g: 5, z: [1, 4, 12] }, anker: { g: 4, z: [1.5, 6, 20] }, hai: { g: 3, z: [2.5, 12, 50] }, wild: { g: 1, z: [2.5, 12, 50] }, flosse: { g: 0.9 } } },
  pandawald: { name: 'Pandawald', art: 'linien', spalten: 5, zeilen: 5, linien: 25, skala: 1.284, schwankung: 4, motto: 'Hinter dem Bambus wartet der Hunger', farben: ['#2e5a1e', '#0b1a07'], regeln: ['Bambusfelder decken gemeinsam dasselbe Symbol auf.', 'Goldener Bambus zeigt stattdessen Münzen und Faktoren.', 'Drei Pandas starten 8 Freispiele mit dichtem Bambus.'], spiel: bambus,
    symbole: { ...KARTEN(), laterne: { g: 6, z: [0.8, 2.5, 7] }, faecher: { g: 5, z: [1, 4, 12] }, tee: { g: 4, z: [1.5, 6, 20] }, wild: { g: 1, z: [2.5, 12, 40] }, panda: { g: 1 } } },
  discofrucht: { name: 'Früchtedisco', art: 'haufen', spalten: 7, zeilen: 7, skala: 1.85, schwankung: 5, motto: 'Obstsalat mit Lichtorgel', farben: ['#5a1670', '#16041f'], regeln: ['Mindestens fünf gleiche Früchte nebeneinander oder übereinander gewinnen und verschwinden, neue rücken nach.', 'Die Discokugel passt überall. Nach jedem Gewinn steigt ihr Faktor um eins (höchstens 10) und sie springt ein Feld weiter. Bei mehreren Kugeln zählt die beste.', 'Liegen am Ende drei Kugeln, folgen 5 Freispiele, in denen sie bleiben.'], spiel: disco,
    symbole: { kirsche: { g: 10, z: [0.2, 0.3, 0.7, 1.8, 5] }, orange: { g: 10, z: [0.2, 0.4, 0.8, 2, 6] }, pflaume: { g: 9, z: [0.3, 0.5, 1, 2.5, 8] }, apfel: { g: 9, z: [0.4, 0.6, 1.5, 3.5, 11] }, traube: { g: 8, z: [0.5, 0.8, 2, 5, 16] }, banane: { g: 9, z: [0.3, 0.5, 1, 2.5, 8] }, erdbeere: { g: 7, z: [0.8, 1.5, 4, 10, 30] }, disco: { g: 0.3 } } },
  vitrine: { name: 'Vitrine 13', art: 'linien', spalten: 5, zeilen: 3, linien: 10, skala: 3.835, schwankung: 4, motto: 'Nach Feierabend im Museum', farben: ['#6b4a16', '#1c1204'], regeln: ['Vitrinen verdecken ganze Walzen und öffnen sich alle mit demselben Schatz.', 'Ab drei Vitrinen zahlt der Schatz auf allen Linien, auch wenn Walzen dazwischen liegen.', 'Drei Schlüssel starten 10 Freispiele mit mehr Vitrinen.'], spiel: vitrine,
    symbole: { ...KARTEN(), vase: { g: 6, z: [0.8, 2.5, 8] }, maske: { g: 5, z: [1, 4, 15] }, krone: { g: 3.5, z: [2, 8, 40] }, wild: { g: 1, z: [2, 8, 40] }, schluessel: { g: 1.5 } } },
  graf: { name: 'Graf Nimmersatt', art: 'linien', spalten: 5, zeilen: 4, linien: 20, skala: 1.532, schwankung: 4, motto: 'Rund, blass und immer durstig', farben: ['#5e0f2c', '#17030a'], regeln: ['Tropfen tragen Beträge. Erscheint der Graf, trinkt er alle und zahlt sie aus.', 'Drei Särge starten 8 Freispiele, in denen der Graf bleibt.', 'Je mehr er trinkt, desto höher wird sein Faktor. Dazu gibt es jedes Mal zwei Drehungen.'], spiel: graf,
    symbole: { ...KARTEN(), fledermaus: { g: 6, z: [0.8, 2.5, 7] }, kerze: { g: 5, z: [1, 4, 12] }, burg: { g: 4, z: [1.5, 6, 20] }, wild: { g: 1, z: [2.5, 12, 40] }, tropfen: { g: 4 }, graf: { g: 0.55 }, sarg: { g: 1.2 } } },
  tresorwagen: { name: 'Der Tresorwagen', art: 'linien', spalten: 5, zeilen: 4, linien: 20, skala: 1.461, schwankung: 5, motto: 'Nächster Halt: die Schatzkammer', farben: ['#6b3a12', '#1b0d03'], regeln: ['Drei Truhen starten den Überfall. Münzen bleiben liegen, du hast drei Versuche.', 'Jede neue Münze füllt die Versuche wieder auf.', 'Der Schaffner sammelt alle Werte ein, Dynamit verdoppelt sie.'], spiel: express,
    symbole: { ...KARTEN(), hut: { g: 6, z: [0.8, 2.5, 7] }, hufeisen: { g: 5, z: [1, 4, 12] }, lok: { g: 4, z: [1.5, 6, 20] }, wild: { g: 1.2, z: [2.5, 12, 40] }, truhe: { g: 1.25 } } },
  staubstadt: { name: 'Kopfgeld in Staubstadt', art: 'linien', spalten: 5, zeilen: 5, linien: 15, skala: 0.589, schwankung: 5, motto: 'Zwei ziehen, einer kassiert', farben: ['#7a3b16', '#200d04'], regeln: ['Bei einem Duell wird die ganze Walze zum Joker mit einem Faktor von 2 bis 100.', 'Treffen mehrere Duelle auf eine Linie, zählen ihre Faktoren zusammen.', 'Drei Sterne starten 10 Freispiele mit deutlich mehr Duellen.'], spiel: duell,
    symbole: { ...KARTEN(), kaktus: { g: 6, z: [0.8, 2.5, 7] }, stiefel: { g: 5, z: [1, 4, 12] }, geldsack: { g: 4, z: [1.5, 6, 20] }, wild: { g: 0.8, z: [2.5, 12, 40] }, stern: { g: 0.9 } } },
  anglerglueck: { name: 'Anglerglück am Waldsee', art: 'linien', spalten: 5, zeilen: 3, linien: 10, skala: 2.116, schwankung: 4, motto: 'Petri Heil und dicke Beute', farben: ['#1d5a7a', '#06161f'], regeln: ['Drei oder mehr Stege starten 10, 15 oder 20 Freispiele.', 'Jeder Angler holt dann alle Fische samt Betrag an Land.', 'Nach je vier Anglern gibt es sechs weitere Drehungen und der Faktor steigt auf 2, 3 und 10.'], spiel: angler,
    symbole: { ...KARTEN(), koeder: { g: 6, z: [1, 3, 10] }, rute: { g: 5, z: [1.5, 5, 18] }, boot: { g: 4, z: [2.5, 10, 40] }, fisch: { g: 6, z: [0.5, 2, 8] }, angler: { g: 1 }, steg: { g: 2 } } },
  donnerberg: { name: 'Donnerberg', art: 'ueberall', spalten: 6, zeilen: 5, skala: 0.364, schwankung: 5, motto: 'Der alte Götterchef hat schlechte Laune', farben: ['#3a3f8f', '#0b0c26'], regeln: ['Acht gleiche Symbole gewinnen, egal wo sie liegen. Sie verschwinden und neue fallen nach.', 'Donnerkugeln vervielfachen am Ende den Gewinn der ganzen Drehung.', 'Vier Blitze starten 12 Freispiele, in denen sich die Faktoren addieren.'], spiel: donner,
    symbole: { rubin: { g: 14, z: [0.3, 0.7, 2] }, saphir: { g: 13, z: [0.4, 0.9, 3] }, smaragd: { g: 12, z: [0.5, 1.2, 5] }, topas: { g: 11, z: [0.8, 1.5, 8] }, kelch: { g: 9, z: [1.5, 4, 12] }, harfe: { g: 8, z: [2.5, 8, 20] }, helm: { g: 6.5, z: [5, 15, 40] }, kugel: { g: 0.45 }, blitz: { g: 1.8 } } },
  tauchfahrt: { name: 'Tauchfahrt', art: 'linien', spalten: 5, zeilen: 4, linien: 20, skala: 1.045, schwankung: 3, motto: 'Mit der gelben Kapsel zum Meeresgrund', farben: ['#0f5a8a', '#04182a'], regeln: ['Der Taucher ist der Joker.', 'Drei Muscheln starten 9 Freispiele. Jeder Taucher bleibt dann stehen.', 'Alle drei Drehungen geht es tiefer und der Faktor steigt um eins.'], spiel: tauchen,
    symbole: { ...KARTEN(), seestern: { g: 6, z: [0.8, 2.5, 7] }, schildkroete: { g: 5, z: [1, 4, 12] }, kapsel: { g: 4, z: [1.5, 6, 20] }, wild: { g: 1.3, z: [2.5, 12, 40] }, muschel: { g: 1.4 } } },
};
/** Eine Drehung. `still` lässt die Bilder weg und zählt nur. */
export function drehe(z: Zufall, a: Automat, still = false) { const l = new Lauf(a, z, still); a.spiel(l); return { faktor: Math.min(HOECHSTFAKTOR, l.summe), schritte: l.schritte }; }
/** Über den Berg der Anzahlen: Beschriftung der Gewinntabelle */
export const STUFEN: Record<Automat['art'], string[]> = { linien: ['3', '4', '5'], haufen: ['5', '6', '8', '11', '15'], ueberall: ['8', '10', '12'] };
export const automat = (id: string): Casinospiel => ({ start(z, einsatz) { const r = drehe(z, AUTOMATEN[id]); return { einsatz, gewinn: cent(einsatz * r.faktor), sicht: { faktor: r.faktor, schritte: r.schritte } }; } });
