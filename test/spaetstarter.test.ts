import { expect, test } from 'vitest';
import { entwickle, spaetstarter } from '../src/kern/entwicklung.ts';
import { staerke } from '../src/kern/staerke.ts';
import type { Spieler, Welt } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';

const spieler = (id: string, verein: string, geb: string, sp = 30, note = 7.1) =>
  ({ id, name: id, verein, geb, pos: 'ST', attr: Array(29).fill(50), pot: 54, stat: { sp, min: sp * 85, tore: 9, vor: 2, gelb: 0, rot: 0, note: note * sp }, hist: [] }) as unknown as Spieler;
const liga = (stufe: number, v: string) => ({ id: `l${stufe}`, name: '', land: 'GER', stufe, vereine: [v] });
const welt = (l: Spieler[]) => ({ datum: '2027-06-30', saison: 2026, ligen: [liga(1, 'oben'), liga(4, 'unten')], spieler: Object.fromEntries(l.map(s => [s.id, s])) }) as unknown as Welt;

test('Spätstarter sind selten, jung, Stammspieler und kommen nur aus unteren Ligen', () => {
  const viele = (verein: string, geb: string, sp?: number, note?: number) => spaetstarter(welt(Array.from({ length: 4000 }, (_, i) => spieler(`x${i}`, verein, geb, sp, note))), new Zufall(5)).length;
  const zahl = viele('unten', '2003-03-01'); expect(zahl).toBeGreaterThan(10); expect(zahl).toBeLessThan(50);
  expect(viele('oben', '2003-03-01')).toBe(0); expect(viele('unten', '1998-03-01')).toBe(0);
  expect(viele('unten', '2003-03-01', 9)).toBe(0); expect(viele('unten', '2003-03-01', 30, 6)).toBe(0);
});
test('Ein Spätstarter wird in wenigen Jahren zum Profi, ein gewöhnlicher Amateur nicht', () => {
  const lauf = (durchbruch: boolean) => { const s = spieler('a', 'unten', '2003-03-01'), z = new Zufall(8); if (durchbruch) { s.durchbruch = 2026; s.pot = 80; } for (let m = 0; m < 48; m++) entwickle(s, `${2027 + Math.floor(m / 12)}-07-01`, z); return staerke(s); };
  expect(lauf(true)).toBeGreaterThan(66); expect(lauf(false)).toBeLessThan(57);
});
