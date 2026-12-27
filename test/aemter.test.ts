import { expect, test, vi } from 'vitest';
import { aendereRahmen, amtshindernis, bewirbIntern, delegiere, entscheideFreigabe, holeInvestor, setzeAmt, setzeAnspruch, setzeStrategie, sponsoren, suchbar, unterschreibeSponsor, zielwunsch } from '../src/kern/aemter.ts';
import { ansichten } from '../src/ansichten.ts';
import { plusTage } from '../src/kern/datum.ts';
import { INTERIM, karrierewoche, nimmAn, tritZurueck } from '../src/kern/karriere.ts';
import { marktwoche, selbst } from '../src/kern/markt.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { besetzeRolle, bewerber, darfBesetzen, einfluss, entlasseTrainer, ergaenzeStab, profil, ROLLENLISTE, trainerbonus, trainerkandidaten, verpflichteTrainer } from '../src/kern/stab.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Amt, Modus, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const welt = (modus: Modus = 'sportdirektor', verein = 'v5', saat = 3) => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus, verein, saat });
function tag(w: Welt) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); }
/** Bewirbt sich im eigenen Verein und nimmt das neue Amt an. */
function steigAuf(w: Welt, a: Amt) {
  w.laufbahn!.at(-1)!.von = plusTage(w.datum, -400); w.vorstand!.vertrauen = 100; delete w.sperre; bewirbIntern(w, a); w.datum = w.anfrage!.am;
  for (let i = 0; i < 20 && !w.jobs!.some(j => j.verein === w.verein); i++) { w.vorstand!.vertrauen = 100; w.anfrage ??= { amt: a, am: w.datum }; w.jobs = []; karrierewoche(w, new Zufall(i)); }
  nimmAn(w, w.jobs!.find(j => j.verein === w.verein)!.id);
}

test('Jeder Verein hat einen besetzten Stab, Mitarbeiter schreiben unter ihrem Namen', () => {
  const w = welt('trainer'); expect(Object.keys(w.stab!.personen).sort()).toEqual([...ROLLENLISTE].sort()); while (w.datum < '2026-10-02') tag(w);
  const namen = Object.values(w.stab!.personen).map(p => p.name); expect(w.post.some(p => /^(Co-Trainer|Jugendleiter|Torwarttrainer|Spielanalyst|Mannschaftsarzt) ./.test(p.von!) && namen.some(n => p.von!.endsWith(n)))).toBe(true);
  expect(darfBesetzen(w, 'cotrainer')).toBe(true); expect(darfBesetzen(w, 'arzt')).toBe(false); expect(() => besetzeRolle(w, 'sportdirektor', 0)).toThrow('jemand anderes');
});
test('Mitarbeiter wirken: bessere bringen mehr, ein Wechsel kostet Abfindung und laufend Gehalt', () => {
  const w = welt(), v = w.vereine.v5, p = w.stab!.personen; p.arzt!.koennen = w.stab!.norm + 30; expect(einfluss(w, 'v5', 'arzt')).toBe(1.5); expect(einfluss(w, 'v6', 'arzt')).toBe(0); p.arzt!.koennen = 1; expect(einfluss(w, 'v5', 'arzt')).toBe(-1);
  const k = v.konto, neu = bewerber(w, 'arzt')[1], halb = Math.round(p.arzt!.gehalt / 2); besetzeRolle(w, 'arzt', 1); expect(p.arzt).toEqual(neu); expect(v.konto).toBe(k - halb); expect(bewerber(w, 'arzt')).toEqual(bewerber(w, 'arzt'));
  const lauf = (gut: boolean) => { const x = welt('trainer', 'v5', 9); x.vereine.v5.taktik.auto = true; for (const q of Object.values(x.stab!.personen)) q.koennen = gut ? 97 : 20; const s = Object.values(x.spieler).filter(s => s.verein === 'v5' && s.geb > '2001'); const a = s.reduce((n, y) => n + y.attr.reduce((c, d) => c + d, 0), 0); for (let i = 0; i < 120; i++) tag(x); return s.reduce((n, y) => n + y.attr.reduce((c, d) => c + d, 0), 0) - a; };
  expect(lauf(true)).toBeGreaterThan(lauf(false));
});
test('Sportdirektor entlässt und verpflichtet Trainer, der andere Verein sucht dann selbst', () => {
  const w = welt(), v = w.vereine.v5, alt = v.trainer; v.konto = 90e6; entlasseTrainer(w); expect(v.trainer).toBe(INTERIM); expect(w.trainerfrei).toContain(alt); expect(() => entlasseTrainer(w)).toThrow('Interim');
  const k = trainerkandidaten(w).find(k => k.verein)!; expect(k).toBeTruthy(); const konto = v.konto; verpflichteTrainer(w, k.name); expect(v.trainer).toBe(k.name); expect(v.konto).toBe(konto - k.abloese); expect(v.taktik.formation).toBe(k.profil.formation); expect(w.vereine[k.verein!].trainer).toBe(INTERIM); expect(w.stellen!.some(s => s.verein === 'v5')).toBe(false); expect(w.stellen!.some(s => s.verein === k.verein)).toBe(true);
  entlasseTrainer(w); for (let i = 0; i < 45 && v.trainer === INTERIM; i++) tag(w); expect(v.trainer).not.toBe(INTERIM); expect(() => entlasseTrainer(welt('trainer'))).toThrow('Vereinsführung');
});
test('Aufstieg vom Trainer bis zum Präsidenten im selben Spielstand', () => {
  const w = welt('trainer'); expect(amtshindernis(w, 'sportdirektor')).toContain('Möglich ab'); w.laufbahn![0].von = '2025-01-01'; w.vorstand!.vertrauen = 50; expect(amtshindernis(w, 'sportdirektor')).toContain('65'); expect(amtshindernis(w, 'praesident')).toContain('Zuerst');
  steigAuf(w, 'sportdirektor'); expect(w.modus).toBe('sportdirektor'); expect(w.start).toBe('trainer'); expect(w.vereine.v5.trainer).toBe(INTERIM); expect(w.vereine.v5.taktik.auto).toBe(true); expect(w.stab!.personen.sportdirektor).toBeUndefined(); expect(selbst(w, 'v5')).toBe(true); expect(w.laufbahn!.map(l => l.amt)).toEqual(['trainer', 'sportdirektor']);
  steigAuf(w, 'sportvorstand'); expect(w.stab!.personen.sportdirektor).toBeTruthy(); steigAuf(w, 'geschaeftsfuehrer'); expect(selbst(w, 'v5')).toBe(false); steigAuf(w, 'praesident'); expect(ansichten.kopf(w).amt).toBe('Präsident'); expect(w.stab!.personen.praesident).toBeUndefined();
  expect(suchbar(w)).toEqual(['trainer', 'sportdirektor', 'sportvorstand', 'geschaeftsfuehrer']); ansichten.personal(w); ansichten.karriere(w); for (let i = 0; i < 60; i++) tag(w);
  steigAuf(w, 'trainer'); expect(w.modus).toBe('trainer'); expect(w.vereine.v5.trainer).toBe('Ich'); expect(Object.values(w.vereine).filter(v => v.trainer === 'Ich').length).toBe(1);
  w.jobs = []; steigAuf(w, 'sportdirektor'); tritZurueck(w); for (let i = 0; i < 20; i++) tag(w); ansichten.karriere(w); expect(ansichten.personal(w)).toBeNull();
});
test('Führung: Strategie, Anspruch, Gehaltsrahmen, Sponsor und Investor mit Grenzen', () => {
  const w = welt(), v = w.vereine.v5; expect(() => setzeStrategie(w, 'titel')).toThrow('Geschäftsführer Sport'); setzeAmt(w, 'praesident'); setzeStrategie(w, 'titel'); setzeAnspruch(w, 1); expect(zielwunsch(w)).toBe(-3); setzeStrategie(w, 'sparen'); setzeAnspruch(w, -1); expect(zielwunsch(w)).toBe(3);
  const r = v.lohnrahmen; v.einnahmen = r * 3; aendereRahmen(w, true); expect(v.lohnrahmen).toBe(Math.round(r * 1.1)); expect(() => aendereRahmen(w, true)).toThrow('einmal'); const s = sponsoren(w); expect(s.length).toBe(3); w.vorstand!.vertrauen = 80; unterschreibeSponsor(w, 2); expect(w.vorstand!.vertrauen).toBe(72); expect(() => unterschreibeSponsor(w, 0)).toThrow('gilt noch');
  const rueck = v.finanzen!.ruecklage; holeInvestor(w); expect(v.finanzen!.ruecklage).toBeGreaterThan(rueck); expect(w.vorstand!.vertrauen).toBe(57); expect(() => holeInvestor(w)).toThrow('erst ab');
});
test('Abgegebene Transfers: Große Summen brauchen die Freigabe des Nutzers', () => {
  const w = welt('sportdirektor', 'v1'); setzeAmt(w, 'geschaeftsfuehrer'); const v = w.vereine.v1; v.konto = 400e6; v.lohnrahmen *= 2; const z = new Zufall(5); w.datum = '2026-12-07'; let n = 0;
  for (let i = 0; i < 60 && !w.fuehrung!.freigaben.length; i++) { marktwoche(w, z); n++; } const f = w.fuehrung!.freigaben[0]; expect(f, `nach ${n} Wochen`).toBeTruthy(); expect(w.wechsel.some(x => x.spieler === f.spieler)).toBe(false); expect(ansichten.personal(w)!.fuehrung!.freigaben[0].id).toBe(f.id);
  const t = entscheideFreigabe(w, f.id, true); expect(t).toContain('freigegeben'); expect(w.wechsel.find(x => x.spieler === f.spieler)!.nach).toBe(f.nach); delegiere(w, false); expect(selbst(w, 'v1')).toBe(true);
});
test('Ältere Spielstände bekommen Stab und Amt nachträglich', () => { const w = welt('trainer'); for (const k of ['stab', 'trainer', 'amt', 'start', 'fuehrung'] as const) delete w[k]; ergaenzeStab(w); expect(w.amt).toBe('trainer'); expect(Object.keys(w.trainer!).length).toBe(17); for (let i = 0; i < 10; i++) tag(w); expect(ansichten.personal(w)!.stab.length).toBe(11); });
test('ein guter Trainer hilft im Spiel, ein schwacher schadet, der Nutzer selbst ist neutral', () => {
  const w = testwelt(), v = w.vereine.v3, p = profil(w, v.trainer);
  p.koennen = v.niveau + 20; expect(trainerbonus(w, v)).toBeCloseTo(0.8); p.koennen = v.niveau - 30; expect(trainerbonus(w, v)).toBeCloseTo(-0.8);
  v.trainer = w.nutzer; expect(trainerbonus(w, v)).toBe(0);
});
