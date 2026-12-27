import { expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { plusTage, tageZwischen, wochentag } from '../src/kern/datum.ts';
import { inSaison, ligaphase, neuePokale, planePokale } from '../src/kern/pokal.ts';
import { alleTabellen, entscheideRueckspiel, siegerVon } from '../src/kern/relegation.ts';
import type { Pokal, Spiel, Startdaten, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten } from './hilfe.ts';

const LAENDER = { GER: [18, 18, 20], ENG: [20, 24], ESP: [20, 22], ITA: [20], FRA: [18], SUI: [12] } as Record<string, number[]>;
/** Kleine Kader reichen, weil die Ergebnisse ausgelost werden. */
function daten(): Startdaten {
  const basis = testdaten(24), r: Startdaten = { ...basis, wettbewerbe: [], vereine: [], spieler: [] };
  const dazu = (k: string, liga: string, n: number, minus: number, land?: string) => { for (const v of basis.vereine.slice(0, n)) { const id = `${k}${v.id}`; r.vereine.push({ ...v, id, name: `${k} ${v.name}`, liga, staerke: v.staerke - minus, ...(land && { land }) }); for (const s of basis.spieler.filter(s => s.verein === v.id).slice(0, land ? 3 : 25)) r.spieler.push({ ...s, name: `${k}${s.name}`, verein: id, nat: land ?? 'GER' }); } };
  for (const [land, l] of Object.entries(LAENDER)) l.forEach((n, i) => { r.wettbewerbe.push({ id: `${land}${i + 1}`, name: `${land} ${i + 1}`, land, stufe: i + 1 }); dazu(`${land}${i + 1}`, `${land}${i + 1}`, n, i * 8); });
  dazu('GA', 'gast', 14, 30, 'GER'); dazu('NO', 'gast', 12, 15, 'NOR'); r.vereine.find(v => v.id === 'GER3v0')!.hauptverein = 'GER1v0'; return r;
}
const alles = daten(), welt = () => neueWelt(alles, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: 'GER1v0', saat: 5 });
function saison(w: Welt, saat = 1) {
  const z = new Zufall(saat), ende = `${w.saison + 1}-06-30`;
  while (w.datum < ende) { for (const s of w.spiele) if (s.datum === w.datum && !s.erg) { s.erg = [z.zahl(0, 3), z.zahl(0, 2)]; entscheideRueckspiel(w, s, z); } w.datum = plusTage(w.datum, 1); planePokale(w); }
}
const von = (w: Welt, id: string) => w.spiele.filter(s => s.liga === `pokal-${id}`), pokal = (w: Welt, id: string) => w.pokale!.find(p => p.id === id)!;
function pruefeTermine(w: Welt) {
  const je = new Map<string, string[]>(); for (const s of w.spiele) for (const v of [s.h, s.a]) je.set(v, [...(je.get(v) ?? []), s.datum]);
  for (const [v, l] of je) { l.sort(); for (let i = 1; i < l.length; i++) if (l[i] === l[i - 1]) throw new Error(`${v} spielt am ${l[i]} zweimal`); }
}
function pruefeKo(w: Welt, p: Pokal) {
  const paare = new Map<string, Spiel[]>(); for (const s of von(w, p.id)) if (s.paar) paare.set(s.paar, [...(paare.get(s.paar) ?? []), s]);
  let raus = new Set<string>();
  for (const [, l] of [...paare].sort(([a], [b]) => +a.split('-')[0] - +b.split('-')[0])) { const s = siegerVon(l, l.length)!; for (const v of [l[0].h, l[0].a]) { expect(raus.has(v)).toBe(false); if (v !== s) raus.add(v); } if (l.length === 2) expect([l[0].h, l[0].a]).toEqual([l[1].a, l[1].h]); }
  expect(p.sieger).toBeTruthy(); expect(raus.has(p.sieger!)).toBe(false); return raus.size;
}

test('Termine behalten in späteren Jahren Wochentag und Jahreszeit', () => {
  for (let j = 2026; j < 2050; j++) { const d = inSaison('2026-09-08', j); expect(wochentag(d)).toBe(2); expect(Math.abs(tageZwischen(d, `${j}-09-08`))).toBeLessThanOrEqual(3); }
});
test('Nationale Pokale laufen bis zum Finale, der DFB-Pokal mit 64 Vereinen', () => {
  const w = welt(), dfb = pokal(w, 'natGER'); expect(dfb.name).toBe('DFB-Pokal'); expect(dfb.teilnehmer.length).toBe(64); expect(dfb.teilnehmer).not.toContain('GER3v0');
  const r1 = von(w, 'natGER'); expect(r1.length).toBe(32); for (const s of r1) expect(+w.vereine[s.h].liga.replace(/\D/g, '') || 9).toBeGreaterThanOrEqual(2); // kleiner Verein hat Heimrecht
  expect(pokal(w, 'natENG').frei!.length).toBe(20); expect(von(w, 'natENG').length).toBe(12);
  saison(w); pruefeTermine(w);
  for (const p of w.pokale!) { expect(pruefeKo(w, p)).toBe(p.teilnehmer.length - 1); const f = von(w, p.id).at(-1)!; expect(f.runde).toBe('Finale'); expect(f.neutral).toBe(true); expect(f.datum <= '2027-06-20').toBe(true); expect(w.spiele.find(s => s.id === f.id)!.erg).toBeTruthy(); }
  expect(ansichten.pokal(w, { id: 'natGER' }).runden).toEqual(['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale']);
});
test('Europapokale: Ligaphase, K.-o.-Runden und Qualifikation über die Vorsaison', () => {
  const w = welt(); w.europa = { plaetze: { cl: { GER: 5, ENG: 6, ESP: 5, ITA: 5, FRA: 4, SUI: 1 }, el: { GER: 2, ENG: 2, ESP: 2, ITA: 2, FRA: 2, SUI: 1 }, ecl: { GER: 1, ENG: 1, ESP: 1, ITA: 1, FRA: 1, SUI: 1 } }, gaeste: { cl: ['NOv0', 'NOv1', 'NOv2'], el: ['NOv3', 'NOv4'], ecl: ['NOv5', 'NOv6'] } };
  for (let j = 0; j < 2; j++) {
    saison(w, j + 1); const t = alleTabellen(w), alt = w.pokale!; w.saison++; w.datum = `${w.saison}-07-01`; w.spiele = []; neuePokale(w, t);
    const dfb = alt.find(p => p.id === 'natGER')!.sieger!, eu = ['cl', 'el', 'ecl'].map(id => pokal(w, id)); expect(eu.map(p => p.teilnehmer.length)).toEqual([36, 36, 36]);
    expect(new Set(eu.flatMap(p => p.teilnehmer)).size).toBe(108); for (const z of t.GER1.slice(0, 5)) expect(eu[0].teilnehmer).toContain(z.verein);
    if (w.vereine[dfb].liga !== 'gast') expect([...eu[0].teilnehmer, ...eu[1].teilnehmer]).toContain(dfb);
    if (j) for (const [i, id] of ['cl', 'el'].entries()) { const s = alt.find(p => p.id === id)!.sieger!; expect(eu[0].teilnehmer, `Titelträger ${i}`).toContain(s); }
    for (const p of eu) {
      const l = von(w, p.id), n = p.id === 'ecl' ? 6 : 8; expect(l.length).toBe(n * 18); const paare = new Set(l.map(s => [s.h, s.a].sort().join())); expect(paare.size).toBe(l.length);
      for (const v of p.teilnehmer) { expect(l.filter(s => s.h === v || s.a === v).length).toBe(n); expect(Math.abs(l.filter(s => s.h === v).length - n / 2)).toBeLessThanOrEqual(1); }
    }
  }
  const konto = w.vereine.GER1v0.konto; saison(w, 9); pruefeTermine(w); expect(Object.values(w.vereine).some(v => v.id === 'GER1v0' && v.konto !== konto)).toBe(true);
  for (const id of ['cl', 'el', 'ecl']) {
    const p = pokal(w, id), tab = ligaphase(w, p).map(z => z.verein), ko = von(w, id).filter(s => s.paar), runde1 = new Set(ko.filter(s => s.paar!.startsWith('1-')).flatMap(s => [s.h, s.a])); pruefeKo(w, p); expect(ko.length).toBe(16 + 16 + 8 + 4 + 1);
    expect([...runde1].sort()).toEqual(tab.slice(8, 24).sort()); for (const s of ko.filter(s => s.paar!.startsWith('1-') && s.tag === 2)) expect(tab.indexOf(s.h)).toBeLessThan(16);
    expect([...new Set(ko.filter(s => s.paar!.startsWith('2-')).flatMap(s => [s.h, s.a]))]).toEqual(expect.arrayContaining(tab.slice(0, 8)));
    const a = ansichten.pokal(w, { id }); expect(a.tabelle!.length).toBe(36); expect(a.sieger!.id).toBe(p.sieger); expect(a.runden.length).toBe((id === 'ecl' ? 6 : 8) + 5);
  }
});
