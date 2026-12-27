import { expect, test } from 'vitest';
import { tageZwischen } from '../src/kern/datum.ts';
import { paarungen, spieltermine } from '../src/kern/spielplan.ts';
import { tabelle } from '../src/kern/tabelle.ts';
import type { Spiel } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';

test.each([12, 14, 18, 20, 22, 24])('Doppelrunde mit %i Vereinen ist vollständig und ausgeglichen', n => {
  const v = Array.from({ length: n }, (_, i) => `v${i}`), r = paarungen(v, new Zufall(3));
  expect(r.length).toBe(2 * (n - 1));
  const alle = r.flat().map(([h, a]) => `${h}-${a}`);
  expect(new Set(alle).size).toBe(n * (n - 1)); expect(alle.length).toBe(n * (n - 1));
  for (const tag of r) expect(new Set(tag.flat()).size).toBe(n);
  for (const x of v) { let reihe = 0, max = 0, vor = ''; for (const tag of r) { const o = tag.some(([h]) => h === x) ? 'h' : 'a'; reihe = o === vor ? reihe + 1 : 1; vor = o; max = Math.max(max, reihe); } expect(max).toBeLessThanOrEqual(3); }
  const t = spieltermine(2031, r.length);
  expect(t.length).toBe(r.length); expect(t.at(-1)! <= '2032-05-24').toBe(true);
  for (let i = 1; i < t.length; i++) expect(tageZwischen(t[i - 1], t[i])).toBeGreaterThanOrEqual(3);
});
test('Tabelle: Punkte, Tordifferenz, direkter Vergleich', () => {
  const s = (h: string, a: string, x: number, y: number) => ({ id: h + a, liga: 'l', tag: 1, datum: '', h, a, erg: [x, y] }) as Spiel;
  const t = tabelle(['a', 'b', 'c'], [s('a', 'b', 1, 0), s('b', 'c', 1, 0), s('c', 'a', 1, 0), s('b', 'a', 0, 0), s('c', 'b', 0, 0), s('a', 'c', 0, 0)]);
  expect(t.map(z => z.punkte)).toEqual([5, 5, 5]);
  expect(tabelle(['a', 'b'], [s('a', 'b', 2, 1), s('b', 'a', 1, 0)]).map(z => z.verein)).toEqual(['b', 'a']); // gleiche Tore, b traf auswärts
});
