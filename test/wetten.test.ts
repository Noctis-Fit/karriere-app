import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { plusTage } from '../src/kern/datum.ts';
import { bucheprivat, ergaenzePrivat, monatsgeld, setzeEinsatz, setzeLimit, zahleGewinn } from '../src/kern/privat.ts';
import { beantwortePost } from '../src/kern/post.ts';
import { einsatzbereit } from '../src/kern/aufstellung.ts';
import { nimmAngebotAn, type Spielerwahl } from '../src/kern/spielerkarriere.ts';
import { coacht, meinSpieler } from '../src/kern/trainerteam.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Welt, Wettmarkt } from '../src/kern/typen.ts';
import { auszahlungswert, finde, gibAb, hoechstgewinn, MAERKTE, maerkteFuer, quoten, reihen, trifft, vereinsspiele, werteWetten, zahleAus } from '../src/kern/wetten.ts';
import { antworteErmittlung, enthuelleWetten, merkeVerstoss, schwere, wettaufsicht, wettsperre } from '../src/kern/wettskandal.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const bis = (w: Welt, wann: () => boolean, max = 80) => { for (let i = 0; i < max && !wann(); i++) { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); } }, tag = (w: Welt) => { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); };
const mitSpielen = (modus: 'trainer' | 'sportdirektor' = 'sportdirektor') => { const w = testwelt(modus, 3); bis(w, () => vereinsspiele(w).length > 5); return w; };
const fremd = (w: Welt) => vereinsspiele(w).filter(s => s.h !== w.verein && s.a !== w.verein && s.datum >= w.datum), tipp = (s: { liga: string; id: string }, wahl = '1', markt: Wettmarkt = 'sieger') => ({ art: 'verein' as const, liga: s.liga, spiel: s.id, markt, wahl });

test('Quoten: jeder Ausgang zahlt weniger als fair, und kein sicherer Gewinn ist möglich', () => {
  const w = mitSpielen(); for (const s of fremd(w).slice(0, 5)) for (const m of quoten(w, finde(w, 'verein', s.liga, s.id)!)) {
    expect(m.quoten.every(q => q.quote >= 1.01 && q.quote <= 500)).toBe(true); if (m.markt === 'sieger' || m.markt === 'halbzeit' || m.markt === 'beide') { const buch = m.quoten.reduce((n, q) => n + 1 / q.quote, 0); expect(buch).toBeGreaterThan(1.03); expect(buch).toBeLessThan(1.16); }
  } expect(maerkteFuer('jugend')).not.toContain('halbzeit');
});
test('Märkte: genau die richtigen Tipps treffen', () => {
  expect(trifft('sieger', 'X', 1, 1)).toBe(true); expect(trifft('doppelt', '1X', 0, 1)).toBe(false); expect(trifft('tore', '+2.5', 2, 1)).toBe(true); expect(trifft('tore', '-2.5', 2, 1)).toBe(false); expect(trifft('beide', 'nein', 3, 0)).toBe(true); expect(trifft('vorsprung', 'X-1', 2, 1)).toBe(true); expect(trifft('ergebnis', '2:1', 2, 1)).toBe(true);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (const [m, wahl] of [['sieger', ['1', 'X', '2']], ['vorsprung', ['1-1', 'X-1', '2-1']], ['beide', ['ja', 'nein']]] as [Wettmarkt, string[]][]) expect(wahl.filter(x => trifft(m, x, i, j)).length).toBe(1); expect(MAERKTE.ergebnis.wahl.length).toBe(24);
});
test('Systemwetten rechnen über alle Reihen', () => { expect(reihen(4, 2)).toBe(6); expect(hoechstgewinn(6, [2, 2, 2, 2], 2)).toBe(24); expect(hoechstgewinn(10, [2, 3], 2)).toBe(60); });
test('Kombiwette: Einsatz geht vom Konto ab, nach den Spielen wird genau abgerechnet', () => {
  const w = mitSpielen(), p = ergaenzePrivat(w), l = fremd(w).slice(0, 3); w.ruf = 60; bucheprivat(w, 5000, 'Test'); const vorher = p.konto, id = gibAb(w, { einsatz: 100, tipps: l.map(s => tipp(s)) }), s = p.scheine[0]; expect(s.id).toBe(id); expect(p.konto).toBe(vorher - 100); expect(auszahlungswert(w, s)).toBeGreaterThan(20);
  expect(() => gibAb(w, { einsatz: 10, tipps: [tipp(l[0]), tipp(l[0], 'X')] })).toThrow(/nur einmal/); expect(() => gibAb(w, { einsatz: 1e6, tipps: [tipp(l[0])] })).toThrow(); expect(() => gibAb(w, { einsatz: 0, tipps: [tipp(l[0])] })).toThrow();
  // Ergebnisse festlegen, damit der Ausgang bekannt ist.
  for (const x of l) x.erg = [2, 0]; w.datum = plusTage(l.reduce((d, x) => x.datum > d ? x.datum : d, ''), 1); const k = p.konto; werteWetten(w); expect(s.stand).toBe('gewonnen'); expect(p.konto).toBeCloseTo(k + hoechstgewinn(100, s.tipps.map(t => t.quote), 3), 2); werteWetten(w); expect(p.konto).toBeCloseTo(k + s.auszahlung!, 2);
});
test('verlorene Tipps, ausgefallene Spiele und vorzeitige Auszahlung', () => {
  const w = mitSpielen(), p = ergaenzePrivat(w), [a, b, c] = fremd(w); gibAb(w, { einsatz: 50, tipps: [tipp(a)] }); gibAb(w, { einsatz: 50, tipps: [tipp(b)] }); const id = gibAb(w, { einsatz: 50, tipps: [tipp(c)] }), k = p.konto, n = zahleAus(w, id); expect(p.konto).toBeCloseTo(k + n, 2); expect(n).toBeLessThan(50); expect(() => zahleAus(w, id)).toThrow();
  a.erg = [0, 1]; w.spiele = w.spiele.filter(s => s !== b); w.datum = plusTage(w.datum, 20); const vorher = p.konto; werteWetten(w); expect(p.scheine.map(s => s.stand)).toEqual(['ausgezahlt', 'storno', 'verloren']); expect(p.konto).toBeCloseTo(vorher + 50, 2);
});
test('Gehalt kommt am Monatsersten, das Limit begrenzt den Verlust, das Konto wird nie negativ', () => {
  const w = testwelt('sportdirektor', 3), p = ergaenzePrivat(w), m = monatsgeld(w), k = p.konto; bis(w, () => w.datum === '2026-08-01', 40); expect(p.konto).toBeCloseTo(k + m.netto - m.leben, 0);
  setzeLimit(w, 100); setzeEinsatz(w, 'casino', 90, 'Test'); expect(() => setzeEinsatz(w, 'wetten', 20, 'Test')).toThrow(/Monatslimit/); zahleGewinn(w, 'casino', 50, 'Test'); setzeEinsatz(w, 'wetten', 20, 'Test'); setzeLimit(w, null); expect(() => setzeEinsatz(w, 'casino', p.konto + 1, 'Test')).toThrow(/nicht auf dem Konto/); expect(() => setzeEinsatz(w, 'casino', NaN, 'Test')).toThrow(); setzeEinsatz(w, 'casino', p.konto, 'Test'); expect(p.konto).toBe(0);
});
test('je näher am eigenen Verein, desto schwerer der Verstoß', () => {
  const w = mitSpielen(), s = w.spiele.find(x => !x.erg && x.h === w.verein)!, f = fremd(w)[0]; expect(schwere(w, tipp(s, '1'), s)).toBe(2); expect(schwere(w, tipp(s, '2'), s)).toBe(3); expect(schwere(w, tipp(s, 'X2', 'doppelt'), s)).toBe(3); expect(schwere(w, tipp(s, '0:1', 'ergebnis'), s)).toBe(3); expect(schwere(w, tipp(f), f)).toBe(1); w.verein = ''; expect(schwere(w, tipp(f), f)).toBe(null);
});
test('Skandale sind selten: ohne Wetten nie, mit fremden Spielen kaum, gegen die eigene Mannschaft oft', () => {
  const anteil = (n: 0 | 1 | 2 | 3 | null) => { let auf = 0; const w = mitSpielen(), stand = structuredClone(w), RUNDEN = 40; for (let i = 0; i < RUNDEN; i++) { const x = structuredClone(stand), p = ergaenzePrivat(x); p.zufall = i * 7919 + 13; p.konto = 1e6; for (let t = 0; t < 364 && !p.ermittlung; t++) { x.datum = plusTage(x.datum, 1); if (n !== null && t % 7 === 0) { p.verstoesse[n]++; p.verdacht = Math.min(250, p.verdacht + [0.08, 0.6, 6, 30][n]); } wettaufsicht(x); } if (p.ermittlung) auf++; } return auf / RUNDEN; };
  expect(anteil(null)).toBe(0); expect(anteil(0)).toBeLessThan(0.1); const eigene = anteil(2), gegen = anteil(3); expect(eigene).toBeGreaterThan(0.1); expect(eigene).toBeLessThan(0.7); expect(gegen).toBeGreaterThan(eigene);
});
test('Skandal um die eigene Mannschaft: Ermittlung, Aussage, Urteil mit Sperre, Rückkehr', () => {
  let gesperrt = 0, entlassen = 0; for (let i = 0; i < 6; i++) {
    const w = mitSpielen('trainer'), p = ergaenzePrivat(w); w.saat += i * 101; p.verstoesse[2] = 3; enthuelleWetten(w); expect(p.ermittlung?.schwere).toBe(2); expect(wettsperre(w)).toMatch(/ermittelt/); expect(() => gibAb(w, { einsatz: 5, tipps: [tipp(fremd(w)[0])] })).toThrow();
    const post = w.post.find(x => x.titel === 'Ermittlung wegen Wetten')!; expect(beantwortePost(w, post.id, 0)).toMatch(/mildernd/); bis(w, () => !p.ermittlung, 30); expect(p.ermittlung).toBeUndefined(); expect(p.akte.length).toBeGreaterThan(1);
    if (!w.verein) { entlassen++; continue; } if (!p.sperre) continue; gesperrt++; expect(coacht(w)).toBe(false); expect(w.vereine[w.verein].taktik.auto).toBe(true); const verein = w.verein; for (let t = 0; t < 14; t++) tag(w); if (w.verein !== verein) continue; w.datum = p.sperre.bis; wettaufsicht(w); expect(p.sperre).toBeUndefined(); expect(coacht(w)).toBe(true);
  } expect(gesperrt).toBeGreaterThan(0); expect(gesperrt + entlassen).toBeGreaterThan(2);
});
test('Wetten gegen die eigene Mannschaft kosten den Vertrag, während der Sperre kommt kein Angebot', () => {
  const w = mitSpielen(), p = ergaenzePrivat(w); p.verstoesse[3] = 2; enthuelleWetten(w); bis(w, () => !p.ermittlung, 30); if (!p.sperre) return; expect(w.verein).toBe(''); for (let t = 0; t < 40; t++) weiter(w, 'tag'); expect(p.sperre).toBeDefined(); expect(w.jobs ?? []).toEqual([]);
});
test('Ansichten der Wett-App ändern nichts und nennen offene Spiele', () => {
  const w = mitSpielen(); delete w.privat; const vorher = JSON.stringify(w), d = ansichten.wettstart(w); expect(d.gesamt).toBeGreaterThan(5); expect(d.konto).toBeGreaterThanOrEqual(12000); expect(d.verboten).toBe(true); const l = ansichten.wettspiele(w, 'verein', 'de1'); expect(l.spiele.length).toBeGreaterThan(5); expect(ansichten.wettspiel(w, 'verein', 'de1', l.spiele[0].id)!.maerkte.length).toBe(7); ansichten.wettscheine(w); ansichten.privatkonto(w); ansichten.casino(w); expect(JSON.stringify(w)).toBe(vorher);
});
test('merkt Verstöße mit begrenzter Auffälligkeit', () => { const w = mitSpielen(), s = w.spiele.find(x => !x.erg && x.h === w.verein)!; for (let i = 0; i < 50; i++) merkeVerstoss(w, { ...tipp(s, '2'), datum: s.datum, h: '', a: '', quote: 2 }, finde(w, 'verein', s.liga, s.id)!, 1e5); expect(w.privat!.verdacht).toBe(250); });

const alsSpieler = (ich: Spielerwahl = { art: 'neu', name: 'Max Muster', pos: 'ST', nat: 'GER', alter: 19, cm: 184, talent: 'gross' }, alles = false) => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus: alles ? 'sportdirektor' : 'trainer', ...(alles ? { vereint: true } : { amt: 'spieler' as const }), ich, verein: 'v5', saat: 3 });
test('Fußballer: Das Gehalt kommt aus dem Spielervertrag, im gemeinsamen Modus zusätzlich zum Amt', () => {
  const w = alsSpieler(), s = meinSpieler(w)!; expect(monatsgeld(w).brutto).toBe(Math.round(s.gehalt / 12)); const a = alsSpieler(undefined, true); expect(monatsgeld(a).brutto).toBe(Math.round((a.vertrag!.gehalt + meinSpieler(a)!.gehalt) / 12));
  const p = ergaenzePrivat(w), vorher = p.konto; w.ich!.angebote = [{ id: 900, verein: w.verein, art: 'verlaengerung', abloese: 0, gehalt: s.gehalt, handgeld: 10_000, jahre: 1, frist: plusTage(w.datum, 9), aussicht: 'stamm' }];
  const heute = w.spiele; w.spiele = []; nimmAngebotAn(w, 900); w.spiele = heute; expect(p.konto).toBe(vorher + 5400);
});
test('Fußballer: Wetten gegen die eigene Mannschaft kosten Vertrag und Spiele, nach der Sperre geht es weiter', () => {
  const w = alsSpieler(), s = meinSpieler(w)!, p = ergaenzePrivat(w), alt = w.verein; p.verstoesse[3] = 1; p.verdacht = 200; enthuelleWetten(w); expect(w.post[0].text).toContain('Spielern'); p.ermittlung!.urteil = w.datum;
  for (let i = 0; i < 40 && !p.sperre; i++) { p.ermittlung = { seit: w.datum, urteil: w.datum, schwere: 3 }; wettaufsicht(w); }
  expect(p.sperre).toBeTruthy(); expect(s.verein).toBeNull(); expect(w.verein).toBe(''); expect(w.vereine[alt].taktik.elf).not.toContain(s.id); expect(w.laufbahn!.at(-1)!.grund).toBe('Vertrag aufgelöst'); expect(w.ich!.angebote).toEqual([]); expect(s.sperre).toBeGreaterThan(0);
  for (let i = 0; i < 20; i++) tag(w); expect(w.ich!.angebote).toEqual([]); p.sperre!.bis = plusTage(w.datum, 1); tag(w); expect(p.sperre).toBeUndefined(); expect(s.sperre).toBe(0); bis(w, () => w.ich!.angebote.length > 0); expect(w.ich!.angebote.length).toBeGreaterThan(0);
});
test('Fußballer: Eine Sperre ohne Kündigung hält bis zum letzten Tag', () => {
  const w = alsSpieler(), s = meinSpieler(w)!; ergaenzePrivat(w).sperre = { seit: w.datum, bis: plusTage(w.datum, 110) }; let spiele = 0; wettaufsicht(w);
  while (w.privat!.sperre) { expect(einsatzbereit(s)).toBe(false); if (eigenesSpielHeute(w)) spiele++; tag(w); } expect(spiele).toBeGreaterThan(3); expect(s.stat.sp).toBe(0); expect(s.sperre).toBe(0);
});
test('Hat der Nutzer einen echten Spieler übernommen, nennt die Presse dessen Namen nicht', () => {
  const d = testdaten(), name = d.spieler.find(x => x.verein === 'v5' && x.pos === 'ST')!.name, w = alsSpieler({ art: 'echt', name }), p = ergaenzePrivat(w); meinSpieler(w)!.herkunft.staerke = 'geschätzt'; const da = w.medien!.beitraege.length; p.verstoesse[2] = 1; enthuelleWetten(w); antworteErmittlung(w, 'leugnen');
  const neu = w.medien!.beitraege.slice(0, w.medien!.beitraege.length - da); expect(neu.length).toBeGreaterThan(0); expect(JSON.stringify(w.medien!.beitraege.filter(b => /wett|Wett|WETT/.test(b.text)))).not.toContain(name);
});
