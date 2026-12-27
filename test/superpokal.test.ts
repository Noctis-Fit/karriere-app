import { describe, expect, it } from 'vitest';
import { weiter, eigenesSpielHeute, spieleDesTages } from '../src/kern/tag.ts';
import { neueSuperpokale, planeSuperpokale, SUPERPOKALE, superteilnehmer } from '../src/kern/superpokal.ts';
import type { Spiel, TabellenZeile, Welt } from '../src/kern/typen.ts';
import { testdaten, testwelt } from './hilfe.ts';

const tab = (w: Welt): Record<string, TabellenZeile[]> => ({ de1: w.ligen[0].vereine.map(verein => ({ verein, sp: 0, s: 0, u: 0, n: 0, tore: 0, gegen: 0, punkte: 0 })) });
const finale = (w: Welt, sieger: string, zweiter: string) => { const p = w.pokale!.find(p => p.land === 'GER')!; p.sieger = sieger; w.spiele.push({ id: 'f', liga: `pokal-${p.id}`, tag: 2, runde: 'Finale', datum: '2027-05-29', h: zweiter, a: sieger, erg: [0, 1] } as Spiel); };
describe('Superpokale', () => {
  it('übernimmt die echte Ansetzung der ersten Saison und spielt sie zum Termin', () => {
    const d = testdaten(); d.superpokale = [{ land: 'GER', spiele: [{ datum: '2026-07-29', h: 'v1', a: 'v0' }] }]; const w = testwelt('sportdirektor', 7, d), p = w.pokale!.find(p => p.art === 'super')!;
    expect(w.spiele.find(s => s.liga === `pokal-${p.id}`)).toMatchObject({ datum: '2026-07-29', h: 'v1', a: 'v0' });
    while (w.datum < '2026-07-31') { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); }
    expect(['v0', 'v1']).toContain(p.sieger); const s = w.spiele.find(s => s.liga === `pokal-${p.id}`)!; expect(s.verlaengert).toBeUndefined(); if (s.erg![0] === s.erg![1]) expect(s.elfer).toBeDefined();
  });
  it('setzt Meister und Pokalsieger an, beim Double den Vizemeister oder den Finalisten', () => {
    const w = testwelt(), l = w.ligen[0]; w.spiele = []; finale(w, 'v5', 'v7'); expect(superteilnehmer(w, tab(w)).GER).toEqual(['v0', 'v5']);
    w.pokale!.find(p => p.land === 'GER')!.sieger = 'v0'; w.spiele = []; finale(w, 'v0', 'v7'); expect(superteilnehmer(w, tab(w)).GER).toEqual(['v0', 'v1']);
    for (const p of w.pokale!) if (p.land === 'GER') { p.land = 'ITA'; p.id = 'natITA'; } l.land = 'ITA'; w.spiele[0].liga = 'pokal-natITA'; expect(superteilnehmer(w, tab(w)).ITA).toEqual(['v0', 'v7']);
  });
  it('spielt mit vier Vereinen erst Halbfinals, dann das Finale', () => {
    const w = testwelt(); w.ligen[0].land = 'ESP'; w.spiele = []; w.pokale = []; w.saison = 2027; w.datum = '2027-07-01'; const f = superteilnehmer(w, tab(w)); expect(new Set(f.ESP).size).toBe(4);
    neueSuperpokale(w, f); expect(w.spiele).toHaveLength(2); expect(w.spiele.every(s => s.neutral && s.datum >= '2028-01-01' && s.datum < '2028-01-12')).toBe(true);
    for (const s of w.spiele) s.erg = [2, 1]; w.datum = w.spiele[1].datum; planeSuperpokale(w); expect(w.spiele).toHaveLength(3); const e = w.spiele.at(-1)!; expect(e.runde).toBe('Finale'); expect([e.h, e.a]).toEqual([w.spiele[0].h, w.spiele[1].h]); expect(e.datum > w.spiele[1].datum).toBe(true);
    e.erg = [0, 3]; planeSuperpokale(w); expect(w.pokale[0].sieger).toBe(e.a);
  });
  it('kennt für jede Austragung Termin und Namen', () => { for (const x of Object.values(SUPERPOKALE)) { expect(x.termin).toMatch(/^202[67]-\d\d-\d\d$/); expect(x.name.length).toBeGreaterThan(5); } });
});
