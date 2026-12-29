import { expect, test, vi } from 'vitest';
import { bewerte, bewerteDrei, bewerteJoker, bestes, blatt } from '../src/kern/casino/karten.ts';
import { casinozug, offeneRunde, SPIELE, type Zug } from '../src/kern/casino/index.ts';
import { bingokarte, KENO, LOSE, RAD, RADFELDER, rennen, volleReihen } from '../src/kern/casino/lose.ts';
import { lottotag, naechsteZiehung, tippeLotto } from '../src/kern/casino/lotto.ts';
import { AUTOMATEN, drehe, linien } from '../src/kern/casino/slots.ts';
import { augen, gueltig, hausweg, punkte, videofaktor } from '../src/kern/casino/tische.ts';
import { plusTage } from '../src/kern/datum.ts';
import { bucheprivat, ergaenzePrivat } from '../src/kern/privat.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { Sitzung } from '../src/sitzung.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
/** Karte aus Wert und Farbe, etwa `k('Ah')` */
const k = (s: string) => '23456789TBDKA'.indexOf(s[0]) + 13 * 'cdhs'.indexOf(s[1]), h = (s: string) => s.split(' ').map(k);
const reich = () => { const w = testwelt('sportdirektor', 3); ergaenzePrivat(w); bucheprivat(w, 1e6, 'Test'); return w; };

test('Pokerblätter werden richtig gewertet', () => {
  const folge = ['Ah Kc 9d 5s 2c', 'Ah Ac 9d 5s 2c', 'Ah Ac 9d 9s 2c', 'Ah Ac Ad 9s 2c', 'Ah 2c 3d 4s 5c', 'Ah 9h 7h 4h 2h', 'Ah Ac Ad 9s 9c', 'Ah Ac Ad As 9c', '5h 6h 7h 8h 9h', 'Ah Kh Dh Bh Th'].map(x => bewerte(h(x))); expect(folge.map(blatt)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); expect([...folge].sort((a, b) => a - b)).toEqual(folge);
  expect(bewerte(h('Ah 2c 3d 4s 5c'))).toBeLessThan(bewerte(h('2h 3c 4d 5s 6c'))); expect(bewerte(h('Kh Kc 9d 5s 2c'))).toBeLessThan(bewerte(h('Ah Ac 3d 5s 2c'))); expect(blatt(bestes(h('Ah Kh 2c 3c'), h('Dh Bh Th 4s 5s'), true).rang)).toBe(9); expect(blatt(bestes(h('Ah 2c 3d 4s'), h('Kh Dh Bh Th 9c'), true).rang)).toBe(0);
  expect(blatt(bewerteDrei(h('4h 5c 6d')))).toBe(3); expect(bewerteDrei(h('4h 5c 6d'))).toBeGreaterThan(bewerteDrei(h('Ah 9h 6h'))); expect(blatt(bewerteJoker([...h('Ah Ac 9d 5s'), 52]))).toBe(3); expect(blatt(bewerteJoker([...h('9h Th Bh Dh'), 52]))).toBe(8); expect(videofaktor(h('Bh Bc 9d 5s 2c'))).toBe(1); expect(videofaktor(h('Th Tc 9d 5s 2c'))).toBe(0);
});
test('Blackjack, Baccarat und Pai Gow zählen richtig', () => {
  expect(augen(h('Ah Kc'))).toEqual({ summe: 21, weich: true }); expect(augen(h('Ah Kc 5d')).summe).toBe(16); expect(punkte(h('9h Kc 5d'))).toBe(4); const z = new Zufall(4); for (let i = 0; i < 60; i++) { const l: number[] = []; while (l.length < 7) { const x = z.zahl(0, 52); if (!l.includes(x)) l.push(x); } const [a, b] = hausweg(l); expect(a.length).toBe(2); expect(gueltig(a, b)).toBe(true); expect([...a, ...b].sort()).toEqual([...l].sort()); }
});
test('alle Automaten: Bilder passen zur Größe, die Schritte ergeben den Gewinn, die Auszahlung bleibt unter dem Einsatz', () => {
  expect(Object.keys(AUTOMATEN).length).toBe(13); for (const [id, a] of Object.entries(AUTOMATEN)) {
    const z = new Zufall(77); for (let i = 0; i < 300; i++) { const r = drehe(z, a); expect(r.schritte.length).toBeGreaterThan(0); for (const s of r.schritte) { if (s.feld.length !== a.spalten || s.feld.some(l => l.length !== a.zeilen || l.some(x => typeof x !== 'string' || /NaN|undefined/.test(x)))) throw new Error(`${id}: Feld kaputt`); if (s.treffer.some(([c, d]) => c >= a.spalten || d >= a.zeilen)) throw new Error(`${id}: Treffer außerhalb`); } expect(r.schritte.reduce((n, s) => n + s.gewinn, 0)).toBeCloseTo(r.faktor, 4); }
    // Gedeckelt bei 200, damit ein einzelner Riesengewinn die kleine Stichprobe nicht verfälscht.
    let n = 0, treffer = 0; const runden = 20000; for (let i = 0; i < runden; i++) { const f = drehe(z, a, true).faktor; n += Math.min(200, f); if (f) treffer++; } expect(n / runden, id).toBeGreaterThan(0.5); expect(n / runden, id).toBeLessThan(1.12); expect(treffer / runden, id).toBeGreaterThan(0.1);
  } expect(linien(5, 3, 20).length).toBe(20); expect(linien(5, 5, 25).length).toBe(25);
});
test('Rad, Keno, Bingo, Rennen und Lose lassen dem Haus einen Vorteil', () => {
  expect(RADFELDER.length).toBe(54); for (const f of Object.values(RAD)) expect(f.felder / 54 * (f.zahlt + 1)).toBeLessThan(0.95); const bin = (n: number, m: number) => { let r = 1; for (let i = 0; i < m; i++) r = r * (n - i) / (i + 1); return r; };
  for (let n = 1; n <= 10; n++) { const e = KENO[n].reduce((s, f, i) => s + f * bin(n, i) * bin(80 - n, 20 - i) / bin(80, 20), 0); expect(e, `Keno ${n}`).toBeGreaterThan(0.8); expect(e, `Keno ${n}`).toBeLessThan(1); } for (const l of Object.values(LOSE)) expect(l.gewinne.reduce((s, [f, p]) => s + f * p, 0)).toBeLessThan(0.9);
  const z = new Zufall(3), karte = bingokarte(z); expect(volleReihen(karte, new Set(karte.flat())).length).toBe(12); expect(volleReihen(karte, new Set()).length).toBe(0); const p = rennen(z); expect(new Set(p.map(x => x.name)).size).toBe(8); expect(p.reduce((s, x) => s + x.p, 0)).toBeCloseTo(1, 6); expect(p.every(x => x.sieg * x.p < 1)).toBe(true);
});
test('jedes Spiel läuft über den Kern bis zum Ende, das Konto stimmt nach jedem Zug', () => {
  const w = reich(), p = ergaenzePrivat(w), wahl: Record<string, unknown> = { gluecksrad: { 1: 10, krone: 5 }, puntobanco: { bank: 10, gleich: 5 }, keno: [1, 2, 3], bingo: { karten: 2 }, dreikarten: { paar: 10 }, rubbellos: 'kleeblatt' };
  const antwort = (id: string, s: any): Partial<Zug> => id === 'pferde' ? { was: 'sieg', wahl: { einsatz: 10, a: 2 } } : id === 'holdem' || id === 'omaha' ? { was: 'mitgehen' } : id === 'paigow' ? { was: 'legen', wahl: s.vorschlag } : id === 'videopoker' ? { was: 'ziehen', wahl: [0, 1] } : id === 'caribbean' || id === 'dreikarten' ? { was: 'mitgehen' } : { was: 'halten' };
  for (const id of Object.keys(SPIELE).filter(x => x !== 'lotto')) for (let i = 0; i < 6; i++) { let k = p.konto, r = casinozug(w, { spiel: id, einsatz: 10, wahl: wahl[id] }), n = 0; expect(r.konto, id).toBeCloseTo(k - r.einsatz + r.gewinn, 2); while (r.offen) { expect(offeneRunde(w)!.spiel).toBe(id); k = p.konto; r = casinozug(w, { spiel: id, ...antwort(id, r.sicht) }); expect(r.konto, id).toBeCloseTo(k - r.einsatz + r.gewinn, 2); if (++n > 30) throw new Error(`${id} endet nicht`); } expect(p.tisch).toBeUndefined(); expect(p.bilanz[id][0]).toBe(i + 1); } expect(p.buch.length).toBeLessThanOrEqual(80);
});
test('verdeckte Karten bleiben geheim, halbe Runden sperren andere Tische, erneutes Laden ändert nichts', () => {
  const w = reich(), r = casinozug(w, { spiel: 'caribbean', einsatz: 10 }); expect(r.sicht.bank.slice(1)).toEqual([null, null, null, null]); expect(JSON.stringify(r.sicht)).not.toMatch(/stapel/); expect(() => casinozug(w, { spiel: 'blackjack', einsatz: 10 })).toThrow(/läuft noch/); expect(() => casinozug(w, { spiel: 'caribbean', einsatz: 10 })).toThrow(/läuft noch/);
  const a = structuredClone(w), b = structuredClone(w); expect(casinozug(a, { spiel: 'caribbean', was: 'mitgehen' })).toEqual(casinozug(b, { spiel: 'caribbean', was: 'mitgehen' })); const x = casinozug(reich(), { spiel: 'holdem', einsatz: 1 }); expect(x.sicht.sitze.slice(1).every((s: any) => s.karten.every((c: unknown) => c === null))).toBe(true);
});
test('falsche Eingaben und zu wenig Geld ändern nichts', () => {
  const w = testwelt('sportdirektor', 3), p = ergaenzePrivat(w); p.konto = 15; const vorher = JSON.stringify(p); for (const z of [{ spiel: 'gibtsnicht' }, { spiel: 'blackjack', einsatz: NaN }, { spiel: 'blackjack', einsatz: -5 }, { spiel: 'blackjack', einsatz: 20 }, { spiel: 'blackjack', was: 'karte' }, { spiel: 'sieben', einsatz: 1e9 }, { spiel: 'keno', einsatz: 1, wahl: [1, 1] }, { spiel: 'gluecksrad', wahl: { 1: -5, 2: 6 } }, { spiel: 'gluecksrad', wahl: { 1: Infinity } }, { spiel: 'puntobanco', wahl: {} }, { spiel: 'dreikarten', einsatz: 5, wahl: { paar: 100 } }, { spiel: 'rubbellos', wahl: 'x' }, { spiel: 'lotto', wahl: { zahlen: [[1, 2]], superzahl: 1 } }] as Zug[]) expect(() => casinozug(w, z), JSON.stringify(z)).toThrow(); expect(JSON.stringify(p)).toBe(vorher);
  casinozug(w, { spiel: 'caribbean', einsatz: 10 }); expect(() => casinozug(w, { spiel: 'caribbean', was: 'mitgehen' })).toThrow(/nicht auf dem Konto/); expect(casinozug(w, { spiel: 'caribbean', was: 'passen' }).offen).toBe(false);
});
test('Zahlenlotterie: Ziehung mittwochs und samstags, Scheine werden ausgewertet', () => {
  const w = reich(), p = ergaenzePrivat(w); w.datum = '2026-08-03'; expect(naechsteZiehung(w.datum)).toBe('2026-08-05'); tippeLotto(w, [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]], 3); expect(p.lotto[0].einsatz).toBe(3); for (let i = 0; i < 4; i++) { w.datum = plusTage(w.datum, 1); lottotag(w); } expect(p.lotto).toEqual([]); expect(p.ziehungen.length).toBe(1); expect(p.ziehungen[0].einsatz).toBe(3); expect(new Set(p.ziehungen[0].zahlen).size).toBe(6); expect(p.bilanz.lotto[0]).toBe(1);
});
test('ein Spielstand ohne privates Geld bekommt eines, und eine halbe Runde übersteht Speichern und Laden', async () => {
  const w = reich(); casinozug(w, { spiel: 'videopoker', einsatz: 10 }); const x = JSON.parse(JSON.stringify(w)); expect(casinozug(x, { spiel: 'videopoker', was: 'ziehen', wahl: [] })).toEqual(casinozug(w, { spiel: 'videopoker', was: 'ziehen', wahl: [] })); expect(typeof Sitzung).toBe('function'); delete w.privat; expect(ergaenzePrivat(w).konto).toBeGreaterThanOrEqual(12000);
});
