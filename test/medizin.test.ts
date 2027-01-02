import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { belaste, belastung, risiko } from '../src/kern/belastung.ts';
import { plusTage, tageZwischen } from '../src/kern/datum.ts';
import { geschont, heiltag, holeSpezialist, holeZurueck, medizinVon, medizinwoche, phase, schone, schonentwicklung, schonerholung, setzeReha, verletze } from '../src/kern/medizin.ts';
import { weiter } from '../src/kern/tag.ts';
import type { Welt } from '../src/kern/typen.ts';
import { entpackeWelt, packeWelt } from '../src/speicher/packen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 120000 });
/** Verletzt Spieler des eigenen Vereins an wechselnden Tagen, bis eine längere Verletzung mit offener Diagnose entsteht */
function verletzter(w: Welt) {
  for (let i = 0; i < 60; i++) { const s = kader(w, w.verein)[5]; s.verletzt = null; delete s.anfaellig; w.datum = plusTage(w.datum, 1); verletze(w, s); if (s.verletzt!.echt && tageZwischen(w.datum, s.verletzt!.echt.bis) > 25 && tageZwischen(w.datum, s.verletzt!.echt.bis) < 100) return s; } throw new Error('keine');
}
const klaere = (w: Welt, s: ReturnType<typeof verletzter>) => { while (s.verletzt!.echt) { w.datum = plusTage(w.datum, 1); heiltag(w, s); } };

test('erst Verdacht, dann Diagnose, am Ende gesund mit Akte und Nachwirkung', () => {
  const w = testwelt('trainer'), s = verletzter(w), echt = { ...s.verletzt!.echt! }; expect(s.verletzt!.art).toMatch(/verletzung|Verletzung/); expect(w.post[0].text).toContain('Erster Befund'); expect(() => setzeReha(w, s.id, 'zuegig')).toThrow(/Diagnose/);
  klaere(w, s); expect(s.verletzt).toMatchObject({ art: echt.art, bis: echt.bis }); expect(w.post[0].titel).toContain('Diagnose');
  let n = 0; while (s.verletzt && n++ < 200) { w.datum = plusTage(w.datum, 1); heiltag(w, s); } expect(w.datum).toBe(echt.bis); expect(s.anfaellig?.art).toBe(echt.art); expect(medizinVon(w).akte[0]).toMatchObject({ id: s.id, art: echt.art });
  expect(risiko(s, w.datum, 90)).toBeGreaterThan(risiko({ ...s, anfaellig: undefined }, w.datum, 90)); expect(risiko(s, plusTage(w.datum, 61), 90)).toBeCloseTo(risiko({ ...s, anfaellig: undefined }, plusTage(w.datum, 61), 90));
});
test('Reha: Tempo verändert Dauer und Rückfallrisiko, Spezialist kostet Geld, vorzeitige Rückkehr erst am Ende', () => {
  const nach = (plan: 'vorsichtig' | 'normal' | 'zuegig') => { const w = testwelt('trainer'), s = verletzter(w); klaere(w, s); if (plan !== 'normal') setzeReha(w, s.id, plan); const tage = tageZwischen(w.datum, s.verletzt!.bis); w.datum = s.verletzt!.bis; heiltag(w, s); return { tage, k: s.anfaellig!.k }; };
  const a = nach('vorsichtig'), b = nach('normal'), c = nach('zuegig'); expect(a.tage).toBeGreaterThan(b.tage); expect(c.tage).toBeLessThan(b.tage); expect(a.k).toBeLessThan(b.k); expect(c.k).toBeGreaterThan(b.k);
  const w = testwelt('trainer'), s = verletzter(w); klaere(w, s); setzeReha(w, s.id, 'zuegig'); expect(() => setzeReha(w, s.id, 'vorsichtig')).toThrow(/schon geändert/);
  const konto = w.vereine[w.verein].konto, bis = s.verletzt!.bis; if (tageZwischen(w.datum, bis) >= 21) { holeSpezialist(w, s.id); expect(w.vereine[w.verein].konto).toBeLessThan(konto); expect(s.verletzt!.bis < bis).toBe(true); expect(() => holeSpezialist(w, s.id)).toThrow(); }
  expect(() => holeZurueck(w, s.id)).toThrow(); while (phase(w, s.verletzt!) < 3) w.datum = plusTage(w.datum, 1); holeZurueck(w, s.id); expect(s.verletzt).toBe(null); expect(s.fit).toBeLessThanOrEqual(62);
});
test('Rückfälle entstehen vor allem, solange die alte Verletzung nachwirkt', () => {
  const w = testwelt('trainer'), s = kader(w, 'v3')[4]; let n = 0; for (let i = 0; i < 400; i++) { w.saat = i; s.verletzt = null; delete s.karriereende; s.anfaellig = { art: 'Muskelfaserriss', teil: 'wade', k: 0.14, bis: plusTage(w.datum, 30) }; verletze(w, s); if (s.verletzt!.rueckfall) { n++; expect(s.verletzt!.teil).toBe('wade'); } } expect(n / 400).toBeGreaterThan(0.33); expect(n / 400).toBeLessThan(0.52);
  for (let i = 0; i < 100; i++) { w.saat = i; s.verletzt = null; s.anfaellig = { art: 'Muskelfaserriss', teil: 'wade', k: 0.5, bis: w.datum }; verletze(w, s); expect(s.verletzt!.rueckfall).toBeUndefined(); }
});
test('Belastung steigt mit Spielen und klingt ab, Schonen wirkt auf Erholung und Entwicklung', () => {
  const w = testwelt('trainer'), s = kader(w, 'v0')[6]; for (let i = 0; i < 12; i++) belaste(s, 90, plusTage(w.datum, i * 7)); const ein = belastung(s, plusTage(w.datum, 77)); expect(ein).toBeCloseTo(1.99, 1); for (let i = 0; i < 20; i++) belaste(s, 90, plusTage(w.datum, 77 + i * 3)); expect(belastung(s, plusTage(w.datum, 134))).toBeGreaterThan(3.3); expect(belastung(s, plusTage(w.datum, 174))).toBeLessThan(0.1);
  schone(w, s.id, true); expect(geschont(w, s.id)).toBe(true); expect(schonerholung(w, s)).toBeGreaterThan(0); expect(schonentwicklung(w, s)).toBeLessThan(1); for (const x of kader(w, 'v0').filter(x => x !== s).slice(0, 5)) schone(w, x.id, true); expect(() => schone(w, kader(w, 'v0').find(x => !geschont(w, x.id))!.id, true)).toThrow(/höchstens/); schone(w, s.id, false); expect(schonerholung(w, s)).toBe(0); expect(() => schone(w, kader(w, 'v1')[0].id, true)).toThrow();
});
test('Trainingsverletzungen treffen alle Vereine, geschonte und ausgeruhte Spieler seltener', () => {
  const zaehle = (an: boolean) => { const w = testwelt('trainer'), k = kader(w, 'v0').slice(0, 6); if (an) for (const s of k) schone(w, s.id, true); let n = 0, alle = 0; for (let i = 0; i < 700; i++) { w.saat = i; medizinwoche(w); for (const s of Object.values(w.spieler)) if (s.verletzt) { alle++; if (k.includes(s)) n++; s.verletzt = null; delete s.karriereende; delete s.anfaellig; delete s.absturz; } } return { n, alle }; };
  const ohne = zaehle(false), mit = zaehle(true); expect(mit.n).toBeLessThan(ohne.n * 0.75); expect(ohne.alle / 700 / 450).toBeGreaterThan(0.005); expect(ohne.alle / 700 / 450).toBeLessThan(0.013);
});
test('ältere Spielstände ohne die neuen Angaben laufen weiter, Ansicht und Speichern stimmen', () => {
  const w = testwelt('trainer'), s = kader(w, 'v0')[7]; s.verletzt = { art: 'Muskelfaserriss', bis: plusTage(w.datum, 3) }; const d = ansichten.medizin(w)!; expect(d.verletzte[0]).toMatchObject({ id: s.id, teil: null }); expect(d.verletzte[0].grund).toBeTruthy(); for (let i = 0; i < 4; i++) weiter(w, 'tag'); expect(s.verletzt).toBe(null);
  verletzter(w); const neu = entpackeWelt(JSON.parse(JSON.stringify(packeWelt(w)))) as Welt; expect(neu.medizin).toEqual(w.medizin); expect(Object.values(neu.spieler).filter(x => x.verletzt).map(x => x.verletzt)).toEqual(Object.values(w.spieler).filter(x => x.verletzt).map(x => x.verletzt));
  const sicht = ansichten.medizin(w)!, zeile = sicht.verletzte[0]; expect(zeile.klar).toBeTruthy(); expect(JSON.stringify(sicht)).not.toContain('"echt"'); expect(ansichten.spieler(w, zeile.id).medizin!.reha!.id).toBe(zeile.id); expect(sicht.kader.length + sicht.verletzte.length).toBe(kader(w, 'v0').length);
});
