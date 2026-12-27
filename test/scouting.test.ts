import { expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { plusTage } from '../src/kern/datum.ts';
import { niveau } from '../src/kern/markt.ts';
import { beauftrage, beobachte, besuchbar, entlasse, ergaenzeScouting, gutachten, kenntnis, maxScouts, nachBesuch, plane, schaetzePotenzial, schaetzeStaerke, scoutwoche, stelleEin, SUCHWOCHEN } from '../src/kern/scouting.ts';
import { staerke } from '../src/kern/staerke.ts';
import type { Welt } from '../src/kern/typen.ts';
import { weiter } from '../src/kern/tag.ts';
import { testdaten, testwelt } from './hilfe.ts';

const wochen = (w: Welt, n: number) => { for (let i = 0; i < n; i++) { w.datum = plusTage(w.datum, 7); scoutwoche(w); } };
const welt = (modus: 'trainer' | 'sportdirektor' = 'sportdirektor') => testwelt(modus, 7, testdaten());

test('Die Spanne enthält immer den wahren Wert, eigene Spieler sind genau bekannt', () => {
  const w = welt(); let breit = 0;
  for (const s of Object.values(w.spieler)) {
    const e = schaetzeStaerke(w, s); expect(Math.abs(e.wert - staerke(s))).toBeLessThanOrEqual(e.u); if (s.verein === w.verein) expect(e.u).toBe(0); else breit += e.u;
    const p = schaetzePotenzial(w, s); if (p) { const wahr = Math.max(Math.round(s.pot), staerke(s)); expect(p[0]).toBeLessThanOrEqual(wahr); expect(p[1]).toBeGreaterThanOrEqual(Math.min(99, wahr)); }
  }
  expect(breit / Object.keys(w.spieler).length).toBeGreaterThan(1.5);
  const fremd = Object.values(w.spieler).find(s => s.verein === 'v17' && s.pos === 'ST')!, d = ansichten.spieler(w, fremd.id); expect(d.unsicher).toBeGreaterThan(0); expect(d.gruppen[0].werte.every((x, i) => Math.abs(x.wert - Math.round(fremd.attr[i])) <= x.u)).toBe(true);
});
test('Ein Scout beobachtet einen Spieler, bis der Bericht fertig ist', () => {
  const w = welt(), s = Object.values(w.spieler).find(s => s.verein === 'v17')!, c = w.scouting!.scouts[0]; expect(gutachten(w, s)).toBeNull();
  beauftrage(w, c.id, { art: 'spieler', ziel: s.id }); expect(() => beauftrage(w, w.scouting!.scouts[1].id, { art: 'spieler', ziel: s.id })).toThrow('schon');
  let n = 0; while (c.auftrag && n < 12) { wochen(w, 1); n++; } expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(5);
  expect(kenntnis(w, s)).toBeGreaterThanOrEqual(90); expect(schaetzeStaerke(w, s)).toEqual({ wert: staerke(s), u: 0 }); expect(w.post[0].titel).toBe(`Scoutbericht: ${s.name}`); expect(w.scouting!.berichte[0].funde).toEqual([s.id]); expect(gutachten(w, s)).toContain('Stärken');
  expect(() => beauftrage(w, c.id, { art: 'spieler', ziel: s.id })).toThrow('wissen wir schon alles');
});
test('Suchauftrag hält die Vorgaben ein, bessere Scouts finden bessere Spieler', () => {
  const lauf = (blick: number, art: 'sofort' | 'talent') => { let summe = 0, zahl = 0; for (let saat = 1; saat <= 8; saat++) {
    const w = testwelt('trainer', saat, testdaten()); w.verein = 'v9'; w.scouting = undefined; ergaenzeScouting(w); const c = w.scouting!.scouts[0]; c.urteil = c.talent = blick;
    beauftrage(w, c.id, { art: 'suche', suche: { pos: 'IV', art, land: null, alter: 29, wert: 60e6 } }); wochen(w, SUCHWOCHEN); expect(c.auftrag).toBeUndefined();
    const b = w.scouting!.berichte[0]; expect(new Set(b.funde).size).toBe(b.funde.length); for (const i of b.funde) { const s = w.spieler[i]; expect(s.pos).toBe('IV'); expect(s.verein).not.toBe('v9'); expect(+w.datum.slice(0, 4) - +s.geb.slice(0, 4)).toBeLessThanOrEqual(30); summe += art === 'sofort' ? staerke(s) : s.pot; zahl++; } }
    expect(zahl).toBeGreaterThan(20); return summe / zahl; };
  expect(lauf(95, 'sofort')).toBeGreaterThan(lauf(25, 'sofort')); expect(lauf(95, 'talent')).toBeGreaterThan(lauf(25, 'talent'));
});
test('Freie Scouts arbeiten die Beobachtungsliste ab, Mannschaften lassen sich beobachten', () => {
  const w = welt(), l = Object.values(w.spieler).filter(s => s.verein === 'v16').slice(0, 2), vorher = l.map(s => kenntnis(w, s)); for (const s of l) beobachte(w, s.id, true); wochen(w, 1); l.forEach((s, i) => expect(kenntnis(w, s)).toBeGreaterThan(vorher[i] + 10));
  const t = Object.values(w.spieler).find(s => s.verein === 'v12')!, k = kenntnis(w, t); beauftrage(w, w.scouting!.scouts[0].id, { art: 'verein', ziel: 'v12' }); wochen(w, 3); expect(kenntnis(w, t)).toBeGreaterThan(k + 20); expect(w.scouting!.berichte.some(b => b.art === 'verein')).toBe(true);
  expect(() => beobachte(w, Object.values(w.spieler).find(s => s.verein === 'v0')!.id, true)).toThrow();
});
test('Selbst besuchtes Spiel: Alle eingesetzten Spieler sind danach besser bekannt', () => {
  const w = welt(); w.datum = plusTage(w.spiele[0].datum, -3); const frei = w.spiele.find(s => s.h !== 'v0' && s.a !== 'v0' && besuchbar(w, s.h)); 
  if (!frei) { const s = w.spiele.find(s => s.h !== 'v0' && s.a !== 'v0')!; s.datum = plusTage(s.datum, 1); }
  const spiel = Object.keys(w.vereine).map(v => besuchbar(w, v)).find(s => !!s)!; plane(w, spiel.h); expect(w.scouting!.reise).toBe(spiel.id); expect(w.spiele.some(s => s.datum === spiel.datum && (s.h === 'v0' || s.a === 'v0'))).toBe(false);
  spiel.erg = [1, 0]; const s = Object.values(w.spieler).find(s => s.verein === spiel.h)!, k = kenntnis(w, s); nachBesuch(w, spiel, [s.id]); expect(kenntnis(w, s)).toBeGreaterThan(k + 15); expect(w.scouting!.reise).toBeUndefined(); expect(w.post[0].titel).toContain('Dein Spielbesuch');
});
test('Personal: Einstellen bis zur Grenze, Mehrkosten im Haushalt, Entlassung kostet', () => {
  const w = welt(), a = () => w.scouting!, v = w.vereine.v0; v.konto = 50e6; while (a().scouts.length < maxScouts(w)) stelleEin(w, a().bewerber[0].id); expect(() => stelleEin(w, a().bewerber[0].id)).toThrow('höchstens');
  w.datum = '2026-08-01'; const vorher = v.finanzen!.buch.betrieb; scoutwoche(w); expect(v.finanzen!.buch.betrieb).toBeLessThan(vorher); const n = v.konto; entlasse(w, a().scouts[0].id); expect(v.konto).toBeLessThan(n); while (a().scouts.length > 1) entlasse(w, a().scouts[0].id); expect(() => entlasse(w, a().scouts[0].id)).toThrow('bleiben');
});
test('Vereinswechsel, älterer Spielstand und Wissen über frühere Spieler', () => {
  const w = welt('trainer'), alt = Object.values(w.spieler).find(s => s.verein === 'v0')!; w.verein = 'v5'; ergaenzeScouting(w); expect(w.scouting!.verein).toBe('v5'); expect(kenntnis(w, alt)).toBeGreaterThanOrEqual(80);
  delete w.scouting; ergaenzeScouting(w); expect(w.scouting!.scouts.length).toBeGreaterThan(1); expect(ansichten.scouting(w)!.scouts.length).toBe(w.scouting!.scouts.length); w.verein = ''; ergaenzeScouting(w); expect(ansichten.scouting(w)).toBeNull(); weiter(w, 'woche'); expect(niveau(w, 'v0')).toBeGreaterThan(50);
});
