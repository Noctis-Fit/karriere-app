/**
 * Ablauf der Jugendwettbewerbe. Termine, Ergebnisse und Tabellen folgen vollständig aus Startwert, Saison und Mannschaftsstärken.
 * Gespeichert werden nur die Spiele des eigenen Vereins. So kosten Hunderte Ligen im Spielverlauf weder Rechenzeit noch Speicherplatz.
 */
import { plusTage, wochentag } from './datum.ts';
import { formVon, REGIONAL, YOUTH_LEAGUE, type Jugendalter } from './jugendformen.ts';
import { paarungen } from './spielplan.ts';
import { tabelle } from './tabelle.ts';
import type { Jugendliga, Spiel, TabellenZeile, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

export const YL = 'YL';
export interface JSpiel { id: string; datum: string; h: string; a: string; erg: [number, number] | null; elfer?: [number, number]; tag: number; runde: string; paar?: string; /** Ergebnis des Hinspiels aus Sicht des Hinspiels */ hin?: [number, number] | null; neutral?: boolean }
export interface JGruppe { name: string; phase: string; /** Hier fällt die Entscheidung um den Titel */ oben: boolean; spiele: JSpiel[]; tabelle: TabellenZeile[] }
export interface JStand { gruppen: JGruppe[]; ko: { name: string; spiele: JSpiel[] }[]; meister?: string; /** Einteilung der nächsten Saison bei Ligen mit Halbjahren */ stufen?: string[][] }
export interface Jugendspiel extends JSpiel { liga: string; alter: Jugendalter; wettbewerb: string; namen: [string, string]; st: [number, number]; ko: boolean; erwartet: (st: [number, number]) => [number, number] }

const tagIn = (saison: number, mt: string) => { const d = `${mt >= '07' ? 2026 : 2027}-${mt}`; return plusTage(d, (saison - 2026) * 364 + Math.floor((saison - 2026) / 6) * 7); };
/** Gleichmäßig verteilte Wochenenden ohne Winterpause. Reichen sie nicht, kommen Mittwoche dazu. */
export function jugendtermine(saison: number, anzahl: number, [von, bis]: [string, string]): string[] {
  const a = tagIn(saison, von), b = tagIn(saison, bis), pause = [tagIn(saison, '12-20'), tagIn(saison, '01-16')], frei = (d: string) => d < pause[0] || d > pause[1]; let d = a; while (wochentag(d) !== 6 && wochentag(d) !== 0) d = plusTage(d, 1);
  const wochenenden: string[] = [], mittwoche: string[] = []; for (; d <= b; d = plusTage(d, 7)) { if (frei(d)) wochenenden.push(d); const m = plusTage(d, wochentag(d) === 0 ? 3 : 4); if (frei(m) && m < b) mittwoche.push(m); }
  if (anzahl <= wochenenden.length) return Array.from({ length: anzahl }, (_, i) => wochenenden[anzahl === 1 ? 0 : Math.round(i * (wochenenden.length - 1) / (anzahl - 1))]);
  const n = anzahl - wochenenden.length; 
  // Ältere Spielstände können zu große Staffeln enthalten. Dann wird an allen Tagen gespielt, notfalls mehrmals am Tag.
  if (n > mittwoche.length) { const tage: string[] = []; for (let x = a; x <= b; x = plusTage(x, 1)) if (frei(x)) tage.push(x); return Array.from({ length: anzahl }, (_, i) => tage[Math.floor(i * tage.length / anzahl)]); }
  return [...wochenenden, ...Array.from({ length: n }, (_, i) => mittwoche[Math.floor((i + 0.5) * mittwoche.length / n)])].sort();
}
/** Erwartete Tore. Im Jugendfußball fallen etwas mehr Tore als bei den Profis. */
export const erwartet = ([a, b]: [number, number], neutral = false): [number, number] => { const d = Math.max(-28, Math.min(28, a - b)) * 0.035; return [Math.exp(0.42 + (neutral ? 0.07 : 0.14) + d), Math.exp(0.42 + (neutral ? 0.07 : 0) - d)]; };
export const toreAus = (z: Zufall, e: number) => { let n = 0, p = Math.exp(-e), s = p; const u = z.next(); while (u > s && n < 12) { n++; p *= e / n; s += p; } return n; };
const nachPlatz = (x: TabellenZeile, y: TabellenZeile) => y.punkte / Math.max(1, y.sp) - x.punkte / Math.max(1, x.sp) || (y.tore - y.gegen) / Math.max(1, y.sp) - (x.tore - x.gegen) / Math.max(1, x.sp) || y.tore - x.tore || x.verein.localeCompare(y.verein);

/** Rechnet einen Wettbewerb bis zum Tag `heute` (ausschließlich) durch. */
class Lauf {
  r: JStand = { gruppen: [], ko: [] }; w: Welt; id: string; st: Record<string, number>; heute: string;
  constructor(w: Welt, id: string, st: Record<string, number>, heute: string) { this.w = w; this.id = id; this.st = st; this.heute = heute; }
  z(was: string) { return new Zufall(streuwert(`${this.w.saat}/${this.w.saison}/${this.id}/${was}`)); }
  werte(s: JSpiel) {
    // Ein heute live gespieltes Ergebnis zählt sofort, alle anderen erst am nächsten Tag.
    const eigenes = this.w.jugend!.spiele[`${this.id}/${s.id}`]; if (eigenes) { s.erg = eigenes.e; if (eigenes.elfer) s.elfer = eigenes.elfer; return s; } if (s.datum >= this.heute) return s;
    const z = this.z(s.id), [a, b] = erwartet([this.st[s.h], this.st[s.a]], s.neutral); s.erg = [toreAus(z, a), toreAus(z, b)];
    if (s.paar && s.hin !== null && (s.hin ? s.erg[0] + s.hin[1] === s.erg[1] + s.hin[0] : s.erg[0] === s.erg[1])) s.elfer = z.chance(0.5) ? [z.zahl(4, 5), 3] : [3, z.zahl(4, 5)]; return s;
  }
  gruppe(name: string, phase: string, oben: boolean, teams: string[], zeit: [string, string], nr: string) {
    const p = paarungen(teams, this.z(`plan/${nr}`)), t = jugendtermine(this.w.saison, p.length, zeit), spiele = p.flatMap((tag, i) => tag.map(([h, a], k) => this.werte({ id: `${nr}-${i}-${k}`, datum: t[i], h, a, erg: null, tag: i + 1, runde: `${phase ? `${phase}, ` : ''}${i + 1}. Spieltag` })));
    const g = { name, phase, oben, spiele, tabelle: tabelle(teams, spiele as unknown as Spiel[]) }; this.r.gruppen.push(g); return g;
  }
  sieger(s: JSpiel) { const d = s.erg![0] - s.erg![1] + (s.hin ? s.hin[1] - s.hin[0] : 0); return d > 0 || (d === 0 && s.elfer![0] > s.elfer![1]) ? s.h : s.a; }
  /** Eine Runde mit Hin- und Rückspiel oder mit einem Spiel. Liefert die Sieger, sobald alles gespielt ist. */
  runde(name: string, nr: string, paare: [string, string][], daten: string[], neutral = false): string[] | null {
    const spiele = paare.flatMap(([h, a], i): JSpiel[] => {
      const basis = { paar: `${nr}-${i}`, tag: 1, runde: name, erg: null }; if (daten.length === 1) return [this.werte({ ...basis, id: `${nr}-${i}`, datum: daten[0], h, a, ...(neutral && { neutral }) })];
      const eins = this.werte({ ...basis, id: `${nr}-${i}-1`, runde: `${name}, Hinspiel`, datum: daten[0], h: a, a: h, hin: null }); return [eins, this.werte({ ...basis, id: `${nr}-${i}-2`, tag: 2, runde: `${name}, Rückspiel`, datum: daten[1], h, a, hin: eins.erg })];
    });
    this.r.ko.push({ name, spiele }); const letzte = spiele.filter(s => s.hin !== null || daten.length === 1); return letzte.every(s => s.erg) && spiele.every(s => s.erg) ? letzte.map(s => this.sieger(s)) : null;
  }
  /** Endrunde nach Setzliste. Fehlen Mannschaften zur vollen Zweierpotenz, haben die Besten ein Freilos. */
  endrunde(teams: string[], daten: string[], neutral = false) {
    const NAME: Record<number, string> = { 2: 'Finale', 4: 'Halbfinale', 8: 'Viertelfinale', 16: 'Achtelfinale' }; let l = teams, plaetze = 2 ** Math.ceil(Math.log2(teams.length)), i = daten.length - Math.log2(plaetze);
    for (; plaetze > 1; plaetze /= 2, i++) {
      const frei = l.slice(0, plaetze - l.length), spielt = l.slice(frei.length), paare = Array.from({ length: spielt.length / 2 }, (_, k): [string, string] => [spielt[k], spielt[spielt.length - 1 - k]]), s = this.runde(NAME[plaetze], `ko${plaetze}`, paare, [tagIn(this.w.saison, daten[i])], neutral && plaetze === 2);
      if (!s) return; l = [...frei, ...s];
    }
    this.r.meister = l[0];
  }
}
const fertig = (g: JGruppe[]) => g.every(x => x.spiele.every(s => s.erg));
function ligalauf(w: Welt, l: Jugendliga, heute: string): JStand {
  const f = l.regional ? REGIONAL(l.alter) : formVon(l.land, l.alter), k = new Lauf(w, l.id, l.st, heute), stufen = Array.isArray(f.groesse), buchstabe = (i: number, n: number) => n > 1 ? stufen ? `${i + 1}. Stufe${f.tausch && i ? ` ${'AB'[i - 1] ?? ''}` : ''}` : `Gruppe ${String.fromCharCode(65 + i)}` : '';
  const eins = l.gruppen.map((g, i) => k.gruppe(f.tausch && i ? `2. Stufe, Gruppe ${'ABC'[i - 1]}` : buchstabe(i, l.gruppen.length), f.erstename ?? '', !f.zweite && (!stufen || !i), g, f.erste, `g${i}`)); if (!fertig(eins)) return k.r;
  let end = eins;
  if (f.halbjahre) {
    const h = f.halbjahre, t = eins.map(g => g.tabelle.map(z => z.verein)), neu = grenztausch(t, h.tausch), zwei = neu.map((g, i) => k.gruppe(buchstabe(i, neu.length), 'Frühjahrsrunde', !i, g, h.zeit, `f${i}`)); if (!fertig(zwei)) return k.r;
    k.r.stufen = grenztausch(zwei.map(g => g.tabelle.map(z => z.verein)), h.tausch); const a = t[0][0], b = zwei[0].tabelle[0].verein; if (a === b) k.r.meister = a; else k.endrunde([a, b], [h.finale]); return k.r;
  }
  if (f.zweite) {
    const x = f.zweite, oben: string[] = eins.flatMap(g => g.tabelle.slice(0, x.je).map(z => z.verein)), dritte = eins.flatMap(g => g.tabelle.slice(x.je, x.je + 1)).sort(nachPlatz).slice(0, x.beste).map(z => z.verein); oben.push(...dritte);
    const rang = new Map(eins.flatMap(g => g.tabelle.map((z, i) => [z.verein, i] as const))), rest = l.gruppen.flat().filter(t => !oben.includes(t)), z = k.z('hauptrunde');
    // Schlange: Die Gruppen der Meisterrunde sind nach der Vorrunde gleich stark besetzt.
    const verteile = (t: string[], n: number, los: boolean) => { const g: string[][] = Array.from({ length: n }, () => []); (los ? t.map(v => [v, z.next()] as const).sort((a, b) => rang.get(a[0])! - rang.get(b[0])! || a[1] - b[1]).map(v => v[0]) : t).forEach((v, i) => g[los ? (Math.floor(i / n) % 2 ? n - 1 - i % n : i % n) : Math.floor(i * n / t.length)].push(v)); return g.filter(g => g.length > 1); };
    end = verteile(oben, Math.max(1, Math.min(x.gruppen, Math.floor(oben.length / 4))), true).map((g, i, l) => k.gruppe(l.length > 1 ? `${x.oben} ${String.fromCharCode(65 + i)}` : x.oben, x.oben, true, g, x.zeit, `m${i}`));
    verteile(rest, Math.max(1, Math.min(x.unterteilt, Math.floor(rest.length / 4))), false).forEach((g, i, l) => k.gruppe(l.length > 1 ? `${x.unten} ${String.fromCharCode(65 + i)}` : x.unten, x.unten, false, g, x.zeit, `u${i}`)); if (!fertig(end)) return k.r;
  }
  if (!f.ko || end.length * f.ko.je < 2) { if (end.length === 1 || (stufen && !f.ko)) k.r.meister = end[0].tabelle[0].verein; else if (!f.ko) k.endrunde(end.map(g => g.tabelle[0]).sort(nachPlatz).slice(0, 2 ** Math.floor(Math.log2(end.length))).map(z => z.verein), ['05-22', '05-26', '05-30', '06-06'].slice(-Math.floor(Math.log2(end.length)))); else k.r.meister = end[0].tabelle[0].verein; return k.r; }
  const q = end.slice(0, f.ko.nur ?? end.length), sicher: string[] = []; for (let p = 0; p < f.ko.je; p++) sicher.push(...q.flatMap(g => g.tabelle.slice(p, p + 1)).sort(nachPlatz).map(z => z.verein));
  sicher.push(...q.flatMap(g => g.tabelle.slice(f.ko!.je, f.ko!.je + 1)).sort(nachPlatz).slice(0, f.ko.beste ?? 0).map(z => z.verein)); k.endrunde(sicher.slice(0, 2 ** f.ko.daten.length), f.ko.daten, f.ko.neutral); return k.r;
}
/** Zwischen benachbarten Stufen tauschen die letzten und die ersten `n` Mannschaften. */
function grenztausch(g: string[][], n: number) { const r = g.map(x => [...x]); for (let i = 0; i + 1 < r.length; i++) { const m = Math.min(n, g[i + 1].length - 1), ab = g[i].slice(-m), auf = g[i + 1].slice(0, m); r[i] = [...r[i].filter(t => !ab.includes(t)), ...auf]; r[i + 1] = [...ab, ...r[i + 1].filter(t => !auf.includes(t))]; } return r; }

function youthLeague(w: Welt, heute: string): JStand {
  const y = w.jugend!.yl!, k = new Lauf(w, YL, y.st, heute), n = y.teilnehmer.length;
  // Die Ligaphase spiegelt die ersten sechs Spieltage der Champions League.
  const spiele = w.spiele.filter(s => s.liga === 'pokal-cl' && !s.paar && s.tag <= 6).map(s => k.werte({ id: `L-${s.id}`, datum: s.datum, h: s.h, a: s.a, erg: null, tag: s.tag, runde: `Ligaphase, ${s.tag}. Spieltag` })), t = tabelle(y.teilnehmer, spiele as unknown as Spiel[]);
  k.r.gruppen.push({ name: 'Ligaphase', phase: 'Ligaphase', oben: true, spiele, tabelle: t });
  // Meisterweg: Nach drei Runden bleiben zehn übrig. Die schwächsten Länder beginnen in der ersten Runde.
  let m: string[] | null = y.meister; YOUTH_LEAGUE.meisterweg.forEach(([name, a, b], i) => {
    if (!m) return; const ziel = 40 / 2 ** i, zuviel = m.length - ziel; if (zuviel <= 0) return; const spielt = m.slice(-zuviel * 2), z = k.z(`weg${i}`), l = spielt.map(v => [v, z.next()] as const).sort((p, q) => p[1] - q[1]).map(v => v[0]), frei = m.slice(0, m.length - zuviel * 2);
    const s = k.runde(name, `w${i}`, Array.from({ length: zuviel }, (_, j): [string, string] => [l[j * 2], l[j * 2 + 1]]), [tagIn(w.saison, a), tagIn(w.saison, b)]); m = s && [...frei, ...s].sort((p, q) => y.meister.indexOf(p) - y.meister.indexOf(q));
  });
  if (!m || !spiele.length || spiele.some(s => !s.erg)) return k.r;
  const zusammen = Math.min(32, 2 ** Math.floor(Math.log2(m.length + n))), oben = t.slice(0, Math.max(0, zusammen - m.length)).map(z => z.verein), z = k.z('ko'), misch = (l: string[]) => l.map(v => [v, z.next()] as const).sort((a, b) => a[1] - b[1]).map(v => v[0]);
  // Platz 1 bis 6 gegen 17 bis 22, Platz 7 bis 16 gegen die Sieger des Meisterwegs.
  const halb = zusammen / 2, gesetzt = [...oben, ...m].slice(0, halb), gast = [...misch(oben.slice(halb)), ...misch(m.slice(Math.max(0, halb - oben.length)))].slice(0, halb); let l = gesetzt.map((v, i): [string, string] => [v, gast[i]]);
  for (let i = 5 - Math.log2(zusammen); i < 5; i++) {
    const [name, d] = YOUTH_LEAGUE.ko[i], s = k.runde(name, `k${i}`, l, [tagIn(w.saison, d)], i > 2); if (!s) return k.r; if (s.length === 1) { k.r.meister = s[0]; break; }
    const neu = misch(s); l = Array.from({ length: neu.length / 2 }, (_, j): [string, string] => [neu[j * 2], neu[j * 2 + 1]]);
  }
  return k.r;
}
const speicher = new WeakMap<object, { schluessel: string; je: Map<string, JStand> }>();
/** Stand eines Wettbewerbs zu Beginn des Tages `heute`. Innerhalb eines Tages wird er nur einmal berechnet. */
export function stand(w: Welt, l: Jugendliga | typeof YL, heute = w.datum): JStand {
  const j = w.jugend!, schluessel = `${heute}/${w.saison}/${Object.keys(j.spiele).length}`; let s = speicher.get(j); if (s?.schluessel !== schluessel) speicher.set(j, s = { schluessel, je: new Map() });
  const id = l === YL ? YL : (l as Jugendliga).id; let r = s.je.get(id); if (!r) s.je.set(id, r = l === YL ? youthLeague(w, heute) : ligalauf(w, l as Jugendliga, heute)); return r;
}
export const teamName = (w: Welt, t: string) => t.startsWith('~') ? t.slice(1) : w.vereine[t]?.name ?? t;
export const ligaName = (l: Jugendliga) => (l.regional ? REGIONAL(l.alter) : formVon(l.land, l.alter)).name;
/** Alle angesetzten Spiele der eigenen U19 und U17, nach Datum */
export function eigeneJugendspiele(w: Welt): Jugendspiel[] {
  const j = w.jugend!, v = j.verein, r: Jugendspiel[] = []; if (!v) return r;
  const nimm = (liga: string, alter: Jugendalter, wettbewerb: string, st: Record<string, number>, s: JStand) => { for (const [ko, l] of [[false, s.gruppen], [true, s.ko]] as const) for (const g of l) for (const x of g.spiele) if (x.h === v || x.a === v) r.push({ ...x, id: `${liga}/${x.id}`, liga, alter, wettbewerb, namen: [teamName(w, x.h), teamName(w, x.a)], st: [st[x.h], st[x.a]], ko: ko && x.hin !== null, erwartet: y => erwartet(y, x.neutral) }); };
  for (const l of j.ligen) if (l.st[v] !== undefined) nimm(l.id, l.alter, ligaName(l), l.st, stand(w, l));
  if (j.yl?.st[v] !== undefined) nimm(YL, 'U19', 'UEFA Youth League', j.yl.st, stand(w, YL));
  return r.sort((a, b) => a.datum.localeCompare(b.datum));
}
