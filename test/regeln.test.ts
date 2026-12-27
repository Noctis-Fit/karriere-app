import { expect, test } from 'vitest';
import { aufUndAbstieg, naechsterWechseltermin, vorvertragErlaubt } from '../src/kern/regeln.ts';
import type { Liga, TabellenZeile } from '../src/kern/typen.ts';

test('Wechsel werden nur am 1. Januar und 1. Juli wirksam', () => {
  expect(naechsterWechseltermin('2026-07-01')).toBe('2026-07-01');
  expect(naechsterWechseltermin('2026-07-02')).toBe('2027-01-01');
  expect(naechsterWechseltermin('2027-01-01')).toBe('2027-01-01');
  expect(naechsterWechseltermin('2027-03-10')).toBe('2027-07-01');
});
test('Vorverträge erst ab 1. Januar des Jahres, in dem der Vertrag endet', () => {
  expect(vorvertragErlaubt('2026-12-31', '2027-06-30')).toBe(false);
  expect(vorvertragErlaubt('2027-01-01', '2027-06-30')).toBe(true);
  expect(vorvertragErlaubt('2027-01-01', '2028-06-30')).toBe(false);
});
test('Zweitvertretungen steigen nicht auf und aus der untersten Liga steigt niemand ab', () => {
  const liga = (id: string, stufe: number, v: string[]) => ({ id, name: id, land: 'GER', stufe, vereine: v });
  const ligen = [liga('1', 1, ['a', 'b', 'c', 'd']), liga('2', 2, ['e', 'f', 'g', 'h']), liga('3', 3, ['i2', 'j', 'k', 'l'])];
  const t = Object.fromEntries(ligen.map(l => [l.id, l.vereine.map(v => ({ verein: v }) as TabellenZeile)]));
  const vereine = Object.fromEntries(ligen.flatMap(l => l.vereine).map(v => [v, v === 'i2' ? { hauptverein: 'a' } : {}]));
  aufUndAbstieg(ligen, t, vereine);
  expect(ligen.map(l => [...l.vereine].sort())).toEqual([['a', 'b', 'e', 'f'], ['c', 'd', 'j', 'k'], ['g', 'h', 'i2', 'l']]);
});

test('Mehrere Staffeln: Regionalliga mit fünf Meistern, Aufstiegsspiel und Verteilung der Absteiger nach Heimat', () => {
  const zeilen = (vs: string[]) => vs.map((v, i) => ({ verein: v, sp: 34, s: 0, u: 0, n: 0, tore: 0, gegen: 0, punkte: 80 - i * 2 })), je = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}${i}`);
  const gebiet: Record<string, [number, number]> = { n: [53.5, 10], no: [52, 13], w: [51.4, 7], sw: [49.5, 8.5], b: [48.5, 11.8] };
  const ligen: Liga[] = [{ id: 'de3', name: '3', land: 'GER', stufe: 3, vereine: je('d', 20) }, ...Object.keys(gebiet).map(k => ({ id: `de4${k}`, name: k, land: 'GER', stufe: 4, vereine: je(k, 18) })),
    { id: 'de5bn', name: 'Bayern Nord', land: 'GER', stufe: 5, ueber: ['de4b'], vereine: je('bn', 17) }, { id: 'de5bs', name: 'Bayern Süd', land: 'GER', stufe: 5, ueber: ['de4b'], vereine: je('bs', 17) }];
  const vereine: Record<string, any> = Object.fromEntries(ligen.flatMap(l => l.vereine.map(v => [v, { liga: l.id, ort: gebiet[l.id.slice(3).replace(/^b[ns]$/, 'b')] ?? gebiet.w }])));
  vereine.w0.hauptverein = 'd5'; for (const v of ['d16', 'd17', 'd18', 'd19']) vereine[v].ort = gebiet.b;
  const t = Object.fromEntries(ligen.map(l => [l.id, zeilen(l.vereine)])), tausch = aufUndAbstieg(ligen, t, vereine, { de3: 'n0' });
  // Die zweite Mannschaft w0 darf nicht in die Liga ihrer ersten, w1 rückt nach. Direkt steigen West, Südwest und Nordost auf.
  expect(tausch[0].auf.sort()).toEqual(['n0', 'no0', 'sw0', 'w1']); expect(tausch[0].ab.sort()).toEqual(['d16', 'd17', 'd18', 'd19']);
  const bayern = ligen.find(l => l.id === 'de4b')!; expect(bayern.vereine.filter(v => v.startsWith('d')).length).toBeGreaterThanOrEqual(1); expect(bayern.vereine).toEqual(expect.arrayContaining(['bn0', 'bs0'])); expect(tausch.find(x => x.liga === 'de4w')).toBeUndefined();
  for (const l of ligen) { expect(l.vereine.length).toBeGreaterThanOrEqual(16); expect(l.vereine.length).toBeLessThanOrEqual(21); } expect(new Set(ligen.flatMap(l => l.vereine)).size).toBe(20 + 90 + 34);
});
test('Steigt die erste Mannschaft in die Liga ihrer zweiten ab, muss die zweite weichen', () => {
  const liga = (id: string, stufe: number, v: string[]) => ({ id, name: id, land: 'NOR', stufe, vereine: v });
  const ligen = [liga('2', 2, ['a', 'b', 'c', 'd']), liga('3', 3, ['d2', 'f', 'g', 'h']), liga('4', 4, ['i', 'j', 'k', 'l'])];
  const t = Object.fromEntries(ligen.map(l => [l.id, l.vereine.map(v => ({ verein: v, sp: 6, tore: 0, gegen: 0, punkte: 9 }) as TabellenZeile)])), vereine = Object.fromEntries(ligen.flatMap(l => l.vereine.map(v => [v, { liga: l.id, ...(v === 'd2' && { hauptverein: 'd' }) }])));
  aufUndAbstieg(ligen, t, vereine);
  expect(ligen[1].vereine).toContain('d'); expect(ligen[1].vereine).not.toContain('d2'); expect(ligen[2].vereine).toContain('d2'); expect(ligen.map(l => l.vereine.length)).toEqual([4, 4, 4]);
});
test('Eine Staffel unter zwei höheren Ligen: Niemand steigt doppelt auf und jeder Verein bleibt genau einmal erhalten', () => {
  const je = (p: string) => Array.from({ length: 20 }, (_, i) => `${p}${i}`), liga = (id: string, stufe: number, ueber?: string[]): Liga => ({ id, name: id, land: 'ENG', stufe, vereine: je(id), ...(ueber && { ueber }) });
  const ligen = [liga('n', 6), liga('s', 6), liga('x', 7, ['n']), liga('y', 7, ['n', 's']), liga('z', 7, ['s'])], alle = ligen.flatMap(l => l.vereine).sort();
  const t = Object.fromEntries(ligen.map(l => [l.id, l.vereine.map((v, i) => ({ verein: v, sp: 38, tore: 0, gegen: 0, punkte: 90 - i }) as TabellenZeile)]));
  const tausch = aufUndAbstieg(ligen, t, Object.fromEntries(ligen.flatMap(l => l.vereine.map(v => [v, { liga: l.id }]))));
  const auf = tausch.flatMap(x => x.auf); expect(new Set(auf).size).toBe(auf.length); expect(ligen.flatMap(l => l.vereine).sort()).toEqual(alle); expect(ligen[0].vereine.length).toBe(20); expect(ligen[1].vereine.length).toBe(20);
});
test('Neun Staffeln unter drei Ligen: Jede obere Liga nimmt nur drei Aufsteiger, alle neun Meister steigen auf', () => {
  const je = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}${i}`), liga = (id: string, stufe: number, n: number): Liga => ({ id, name: id, land: 'ITA', stufe, vereine: je(id, n) });
  const ligen = [...['a', 'b', 'c'].map(x => liga(`o${x}`, 3, 20)), ...'abcdefghi'.split('').map(x => liga(`u${x}`, 4, 18))], t = Object.fromEntries(ligen.map(l => [l.id, l.vereine.map((v, i) => ({ verein: v, sp: 34, tore: 0, gegen: 0, punkte: 90 - i }) as TabellenZeile)]));
  const tausch = aufUndAbstieg(ligen, t, Object.fromEntries(ligen.flatMap(l => l.vereine.map(v => [v, { liga: l.id }]))));
  expect(tausch.map(x => x.auf.length)).toEqual([3, 3, 3]); expect(tausch.flatMap(x => x.auf).sort()).toEqual('abcdefghi'.split('').map(x => `u${x}0`)); expect(ligen.map(l => l.vereine.length)).toEqual([20, 20, 20, ...Array(9).fill(18)]);
});
