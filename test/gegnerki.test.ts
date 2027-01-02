import { expect, test, vi } from 'vitest';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { beruhige, laune, nachTreffer, stimmungsbild } from '../src/kern/emotion.ts';
import { FORMATIONEN } from '../src/kern/formationen.ts';
import { gangart, schalte } from '../src/kern/gegnerki.ts';
import { aendereTaktik, berechneKomplett, frische, neuePartie, passePartieAn, schritt, type Partie } from '../src/kern/spiel.ts';
import { gegenmittel, vorteil, wechselspiel } from '../src/kern/taktikwirkung.ts';
import { NEUTRAL } from '../src/kern/taktiken.ts';
import { beobachtet, matchplan } from '../src/kern/trainertaktik.ts';
import type { Spiel, Spielanalyse, Welt } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const paar = (i: number, h = 'v8', a = 'v9'): Spiel => ({ id: `g${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h, a, erg: null });
const welt = (...v: string[]) => { const w = testwelt(); w.verein = ''; for (const x of v.length ? v : ['v8', 'v9']) bereiteVor(w, w.vereine[x]); return w; };
const zuEnde = (w: Welt, p: Partie) => { while (schritt(w, p)); return p; };

test('die Gangart folgt Spielstand, Zeit und Kräfteverhältnis', () => {
  expect([gangart(30, -1, 0), gangart(65, -1, 0), gangart(80, -1, 0), gangart(88, -1, 0)]).toEqual([0, 1, 2, 3]);
  expect([gangart(60, 1, 0), gangart(80, 1, 0), gangart(88, 1, 0)]).toEqual([0, -1, -2]);
  expect(gangart(80, 0, 10)).toBe(2); expect(gangart(80, 0, -10)).toBe(-1); expect(gangart(80, 0, 10, true)).toBe(0); // im K.-o.-Spiel ist ein Unentschieden nichts wert
  expect(gangart(70, -4, -10)).toBe(-1); expect(gangart(70, 4, 0)).toBe(0); expect(gangart(118, -1, 0)).toBe(3); expect(gangart(100, -1, 0)).toBe(0);
});

test('ein Trainer, der auf das Spiel reagiert, holt mehr Punkte als einer, der nichts tut', () => {
  const w = welt(), punkte = [0, 0], N = 700;
  for (let i = 0; i < N * 2; i++) { const wach = (i % 2) as 0 | 1, p = neuePartie(w, paar(i)); delete p.teams[1 - wach].coach; p.teams[wach].coach!.blick = 0.9; zuEnde(w, p); const d = p.tore[wach] - p.tore[1 - wach]; punkte[0] += d > 0 ? 3 : d ? 0 : 1; punkte[1] += d < 0 ? 3 : d ? 0 : 1; }
  console.log('Punkte je Spiel, wach und starr', punkte.map(x => (x / N / 2).toFixed(3))); expect(punkte[0]).toBeGreaterThan(punkte[1] * 1.04);
});

test('alles nach vorn bringt mehr Torgefahr auf beiden Seiten, Verteidigen senkt sie', () => {
  const w = welt(), N = 500, messe = (gang: 3 | 0 | -2) => { const xg = [0, 0]; for (let i = 0; i < N; i++) { const p = neuePartie(w, paar(i)); for (let k = 0; k < 220; k++) schritt(w, p); delete p.teams[1].coach; p.teams[0].coach!.naechster = 9999; const vor = p.werte.map(x => x.xg); schalte(w, p, 0, gang, gang > 0 ? -1 : 1); zuEnde(w, p); p.werte.forEach((x, t) => { xg[t] += (x.xg - vor[t]) / N; }); } return xg; };
  const vorn = messe(3), normal = messe(0), hinten = messe(-2); console.log('xG ab der 73. Minute, eigenes und gegnerisches', { vorn, normal, hinten });
  expect(vorn[0]).toBeGreaterThan(normal[0] * 1.1); expect(vorn[1]).toBeGreaterThan(normal[1]); expect(hinten[1]).toBeLessThan(normal[1]); expect(hinten[0]).toBeLessThan(normal[0]);
});

test('Wechsel und Umbauten halten die Regeln ein, auch in Unterzahl', () => {
  const w = welt('v0', 'v1', 'v8', 'v9'); let umstellungen = 0, unterzahl = 0;
  for (let i = 0; i < 300; i++) {
    const p = zuEnde(w, neuePartie(w, i % 2 ? paar(i) : paar(i, 'v0', 'v1'))); umstellungen += p.ereignisse.filter(e => e.art === 'taktik').length;
    for (const t of p.teams) {
      expect(t.wechsel).toBeLessThanOrEqual(6); /* fünf, dazu bei Kopfverletzungen einer */ expect(t.coach!.fenster).toBeLessThanOrEqual(4); expect(t.coach!.antworten).toBeLessThanOrEqual(4);
      expect(new Set(t.elf.map(m => m.platz)).size).toBe(t.elf.length); expect(new Set([...t.elf.map(m => m.id), ...t.bank, ...t.raus]).size).toBe(t.elf.length + t.bank.length + t.raus.length);
      for (const m of t.elf) expect(FORMATIONEN[t.formation][m.platz]).toBeDefined();
      if (t.formation === '4-4-1-1' && t.elf.length === 10 && t.coach!.basis.formation === '4-4-1-1') { unterzahl++; expect(t.elf.filter(m => ['IV', 'LV', 'RV'].includes(FORMATIONEN[t.formation][m.platz].pos)).length).toBeGreaterThanOrEqual(3); expect(t.elf.some(m => FORMATIONEN[t.formation][m.platz].pos === 'TW')).toBe(true); }
    }
    expect(p.ereignisse.filter(e => e.art === 'emotion').length).toBeLessThanOrEqual(3);
  }
  expect(umstellungen).toBeGreaterThan(300); expect(umstellungen).toBeLessThan(300 * 12); expect(unterzahl).toBeGreaterThan(5);
});

test('Taktiken treffen aufeinander, ohne Vorgaben ist alles null', () => {
  const n = { ...NEUTRAL, pressing: 0 as const }; for (const x of Object.values(wechselspiel(n, n))) expect(Math.abs(x)).toBe(0); expect(gegenmittel(n, n)).toBeNull();
  const hoch = { ...n, linie: 1 as const, pressing: 1 as const }, block = { ...n, linie: -1 as const, breite: -1 as const };
  expect(vorteil({ ...n, umschalten: 1 }, hoch)).toBeGreaterThan(0); expect(vorteil({ ...n, umschalten: 1 }, block)).toBeLessThan(0); expect(wechselspiel({ ...n, passweg: 1 }, hoch).aufbau).toBeGreaterThan(0); expect(wechselspiel({ ...n, passweg: -1 }, hoch).aufbau).toBeLessThan(0);
  expect(gegenmittel(n, block)!.neu).toEqual({ breite: 1, fokus: 1 }); const g = gegenmittel(n, hoch)!; expect(vorteil({ ...n, ...g.neu }, hoch)).toBeGreaterThan(vorteil(n, hoch));
});

test('der Matchplan ist für dasselbe Spiel immer gleich und kennt von dir nur gespielte Spiele', () => {
  const w = testwelt('trainer'), ich = w.verein, s = w.spiele.find(x => x.h === ich || x.a === ich)!, er = w.vereine[s.h === ich ? s.a : s.h]; er.taktik.spiele = 9;
  // Vor dem ersten Spiel weiß niemand, wie du spielen lässt, auch wenn du schon etwas eingestellt hast.
  w.vereine[ich].taktik.auto = false; w.vereine[ich].taktik.vorgaben = { ...NEUTRAL, linie: 1 }; expect(beobachtet(w, ich)).toBeNull(); expect(matchplan(w, er, s)).toBeNull();
  const seite = { pressing: 1 as const, vorgaben: { ...NEUTRAL, linie: 1 as const } }, alt = w.spiele.filter(x => x !== s && (x.h === ich || x.a === ich)).slice(0, 5);
  alt.forEach((x, i) => { x.erg = [1, 0]; x.analyse = { anfang: [seite, seite], taktik: [seite, seite] } as unknown as Spielanalyse; expect(beobachtet(w, ich)!.klar).toBeCloseTo((i + 1) / 5); });
  expect(beobachtet(w, ich)!.linie).toBe(1); expect(matchplan(w, er, s)).toEqual(matchplan(w, er, s));
});

test('Müdigkeit: erst langsam, dann deutlich, der Torwart bleibt frisch', () => {
  expect(frische(95)).toBeCloseTo(1); expect(frische(90) - frische(75)).toBeLessThan(frische(60) - frische(45)); for (let f = 1; f < 100; f++) expect(frische(f)).toBeGreaterThanOrEqual(frische(f - 1));
  const w = welt(), fit: Record<string, number[]> = {}; for (let i = 0; i < 60; i++) { const p = zuEnde(w, neuePartie(w, paar(i))); for (const t of p.teams) for (const m of t.elf) if (!m.seit) (fit[FORMATIONEN[t.formation][m.platz].pos] ??= []).push(m.fit); }
  const d = (pos: string) => fit[pos].reduce((a, b) => a + b, 0) / fit[pos].length; expect(d('TW')).toBeGreaterThan(d('IV') + 5); expect(d('IV')).toBeGreaterThan(d('ZM'));
});

test('Gefühle: Tore machen sicherer, klingen ab, und Minderjährige werden nicht beurteilt', () => {
  const w = welt(), p = neuePartie(w, paar(1)), m = p.teams[0].elf[9]; p.tore = [1, 0]; nachTreffer(w, p, 0, m.id);
  expect(m.mut).toBeGreaterThan(0.4); expect(p.teams[0].elf[2].mut).toBeLessThan(m.mut!); expect(new Set(p.teams[1].elf.map(x => x.mut?.toFixed(3))).size).toBeGreaterThan(1); // nicht jeder reagiert gleich
  m.mut = 0.8; expect(laune(w, m)).toBe('beflügelt'); p.stumm = true; expect(stimmungsbild(w, p, 0)).toBeNull(); delete p.stumm; expect(stimmungsbild(w, p, 0)!.spieler).toBe(m.id); expect(stimmungsbild(w, p, 0)).toBeNull();
  w.spieler[m.id].geb = '2010-05-01'; expect(laune(w, m)).toBeNull(); for (let i = 0; i < 90; i++) beruhige(m); expect(Math.abs(m.mut ?? 0)).toBeLessThan(0.05);
});

test('ein laufendes Spiel aus einer älteren Fassung geht weiter, Speichern ändert den Ausgang nicht', () => {
  const w = welt(), a = neuePartie(w, paar(5)); for (let i = 0; i < 180; i++) schritt(w, a); const b: Partie = JSON.parse(JSON.stringify(a)); zuEnde(w, a); zuEnde(w, passePartieAn(w, b)!); const roh = (x: Partie) => JSON.parse(JSON.stringify(x)); expect(roh(b)).toEqual(roh(a));
  const alt = neuePartie(w, paar(6)); for (let i = 0; i < 180; i++) schritt(w, alt); for (const t of alt.teams) { delete t.coach; for (const m of t.elf) { delete m.mut; delete m.wut; } } delete alt.bild; delete alt.launen; delete alt.hitze;
  passePartieAn(w, alt); for (const t of alt.teams) expect(t.coach).toBeDefined(); zuEnde(w, alt); expect(alt.fertig).toBe(true); expect(berechneKomplett(w, paar(7)).tore).toEqual(berechneKomplett(w, paar(7)).tore);
});

test('als Fußballer: Wem der Trainer vertraut, der bleibt länger auf dem Platz, und eigene Anweisungen stören den Trainer nicht', () => {
  const w = testwelt('trainer'); w.amt = 'spieler'; for (const v of ['v0', 'v9']) bereiteVor(w, w.vereine[v]); w.verein = 'v0';
  const id = w.vereine.v0.taktik.elf[1]!, minuten = (trainer: number) => { w.ich = { id, trainer } as Welt['ich']; let n = 0; for (let i = 0; i < 250; i++) { const p = neuePartie(w, paar(i, 'v0', 'v9')); while (schritt(w, p)) if (p.teams[0].elf.some(m => m.id === id)) n++; } return n / 750; };
  const wenig = minuten(5), viel = minuten(95); console.log('Minuten bei wenig und viel Vertrauen', wenig, viel); expect(viel).toBeGreaterThan(wenig + 4);
  const p = neuePartie(w, paar(1, 'v0', 'v9')); expect(p.teams[0].coach).toBeDefined(); p.teams[0].coach!.gang = 2; aendereTaktik(w, p, 0, { anweisungen: { [id]: 'offensiver' } }); expect(p.teams[0].coach!.gang).toBe(2); aendereTaktik(w, p, 0, { pressing: 1 }); expect(p.teams[0].coach!.gang).toBe(0);
});
