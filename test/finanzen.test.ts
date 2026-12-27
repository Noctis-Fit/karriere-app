import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { plusTage } from '../src/kern/datum.ts';
import { baue, baufortschritt, bauhindernis, ergaenzeFinanzen, finanzjahr, interesse, jeBesucher, kosten, leeresBuch, monatsbuchung, plaetze, schichteUm, spieltag, stufe, tilge } from '../src/kern/finanzen.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Modus, Posten } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const welt = (modus: Modus = 'sportdirektor') => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus, verein: 'v5', saat: 3 });

test('Ein volles Jahr: jede Buchung steht im Buch, Einnahmen liegen nahe am Haushalt', () => {
  const w = welt(); for (const v of Object.values(w.vereine)) v.finanzen!.buch = leeresBuch(); // Pokalprämien vor dem Start zählen nicht mit
  const start = Object.fromEntries(Object.values(w.vereine).map(v => [v.id, v.konto + v.finanzen!.ruecklage - v.finanzen!.schulden]));
  while (w.datum < '2027-06-30') { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); }
  for (const v of Object.values(w.vereine)) {
    const x = v.finanzen!, b = x.buch, summe = Object.values(b).reduce((a, n) => a + n, 0); expect(Math.abs(v.konto + x.ruecklage - x.schulden - start[v.id] - summe)).toBeLessThan(60); // nur Rundung
    const laufend = b.tv + b.sponsoren + b.spieltag; expect(laufend / v.einnahmen).toBeGreaterThan(0.8); expect(laufend / v.einnahmen).toBeLessThan(1.25); expect(b.gehaelter).toBeLessThan(0);
  }
  for (const s of w.spiele.filter(s => s.erg && s.liga === 'de1')) { expect(s.zuschauer!).toBeGreaterThan(0); expect(s.zuschauer!).toBeLessThanOrEqual(w.vereine[s.h].kapazitaet); }
});
test('Stadionausbau: bezahlt, sperrt Plätze, wird fertig und bringt mehr Einnahmen, wenn Interesse da ist', () => {
  const w = welt(), v = w.vereine.v5, x = v.finanzen!, s = w.spiele.find(s => s.h === 'v5' && s.liga === 'de1')!; x.nachfrage = 60000; x.ruecklage = 200e6; const vorher = v.kapazitaet, k = kosten(v, { art: 'stadion', plaetze: 5000 });
  spieltag(w, s); const alt = s.zuschauer!; expect(alt).toBe(vorher); baue(w, v, { art: 'stadion', plaetze: 5000 }); expect(x.ruecklage).toBe(200e6 - k.kosten); expect(plaetze(v)).toBe(vorher - k.gesperrt); expect(bauhindernis(w, v, { art: 'stadion', plaetze: 1000 }, false)).toContain('schon gebaut');
  w.datum = plusTage(w.datum, k.tage - 1); baufortschritt(w); expect(v.kapazitaet).toBe(vorher); w.datum = plusTage(w.datum, 1); baufortschritt(w); expect(v.kapazitaet).toBe(vorher + 5000); expect(x.bau).toEqual([]); expect(w.post[0].titel).toBe('Der Stadionausbau ist fertig');
  x.buch = leeresBuch(); spieltag(w, s); expect(s.zuschauer).toBe(vorher + 5000); expect(x.buch.spieltag).toBe(Math.round((vorher + 5000) * jeBesucher(w, v)));
});
test('Höhere Preise bringen mehr je Besucher und weniger Interesse', () => { const w = welt(), v = w.vereine.v5, s = w.spiele.find(s => s.h === 'v5')!, a = [interesse(w, s), jeBesucher(w, v)]; v.finanzen!.preis = 1.4; expect(interesse(w, s)).toBeLessThan(a[0]); expect(jeBesucher(w, v)).toBeGreaterThan(a[1]); });
test('Ohne Geld wird nicht gebaut, Kredit hat Grenzen, Zinsen und Tilgung', () => {
  const w = welt(), v = w.vereine.v5, x = v.finanzen!; x.ruecklage = 0; v.konto = 1000; x.stufen.training = 1; expect(() => baue(w, v, { art: 'training' })).toThrow('reichen dafür nicht'); expect(() => baue(w, v, { art: 'stadion', plaetze: 25000 }, true)).toThrow('Bank');
  baue(w, v, { art: 'training' }, true); expect(x.schulden).toBe(1.5e6); expect(v.konto).toBe(1000); monatsbuchung(w); expect(x.buch.zinsen).toBe(-6250); expect(x.schulden).toBe(1.5e6 - 12500); v.konto = 10e6; tilge(v, 99e6); expect(x.schulden).toBe(0);
  expect(() => schichteUm(v, 1e9)).toThrow('Transferbudget'); schichteUm(v, 1e6); expect(x.ruecklage).toBe(1e6); expect(() => schichteUm(v, -2e6)).toThrow('Rücklage');
});
test('Als Trainer entscheidet der Vorstand mit', () => {
  const w = welt('trainer'), v = w.vereine.v5; v.finanzen!.ruecklage = 100e6; w.vorstand!.vertrauen = 40; expect(bauhindernis(w, v, { art: 'medizin' }, false)).toContain('Vorstand'); w.vorstand!.vertrauen = 70; expect(bauhindernis(w, v, { art: 'medizin' }, false)).toBeNull();
  v.finanzen!.ruecklage = 0; v.konto = 100e6; expect(bauhindernis(w, v, { art: 'medizin' }, false)).toContain('Rücklage reicht');
});
test('Leeres Konto: Rücklage, Kredit, dann muss der Verein sparen', () => {
  const w = welt(), v = w.vereine.v5, rahmen = v.lohnrahmen; v.finanzen!.ruecklage = 1e6; v.konto = -30e6; monatsbuchung(w); expect(v.finanzen!.ruecklage).toBe(0); expect(v.finanzen!.schulden).toBeGreaterThan(0); expect(v.konto).toBeGreaterThanOrEqual(0); expect(v.lohnrahmen).toBeLessThan(rahmen); expect(w.post[0].titel).toBe('Finanzielle Schieflage');
});
test('Fertige Anlagen wirken, KI-Vereine investieren, ältere Spielstände werden ergänzt', () => {
  const w = welt(), v = w.vereine.v5; v.finanzen!.ruecklage = 500e6; const alt = stufe(w, 'v5', 'jugend'); baue(w, v, { art: 'jugend' }); w.datum = plusTage(w.datum, 400); baufortschritt(w); expect(stufe(w, 'v5', 'jugend')).toBe(alt + 1);
  for (const x of Object.values(w.vereine)) x.finanzen!.ruecklage = 300e6; finanzjahr(w, new Map(), new Zufall(2)); expect(Object.values(w.vereine).filter(x => x.id !== 'v5' && x.finanzen!.bau.length).length).toBeGreaterThan(2); expect(v.finanzen!.bau).toEqual([]); expect(v.finanzen!.vorjahr!.bau).toBeLessThan(0);
  for (const x of Object.values(w.vereine)) delete x.finanzen; ergaenzeFinanzen(w); const d = ansichten.finanzen(w)!; expect(d.anlagen.length).toBe(5); expect((Object.keys(d.buch) as Posten[]).every(p => d.buch[p] === 0)).toBe(true);
});
