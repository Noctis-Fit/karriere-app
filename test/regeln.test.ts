import { expect, test } from 'vitest';
import { aufUndAbstieg, naechsterWechseltermin, vorvertragErlaubt } from '../src/kern/regeln.ts';
import type { TabellenZeile } from '../src/kern/typen.ts';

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
