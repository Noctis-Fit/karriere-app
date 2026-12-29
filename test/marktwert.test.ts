import { describe, expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { preis } from '../src/kern/markt.ts';
import { ergaenzeWerte, istWerttag, marktwert, schaetzung, vertragsaufschlag, werttag } from '../src/kern/marktwert.ts';
import { staerke } from '../src/kern/staerke.ts';
import { weiter } from '../src/kern/tag.ts';
import type { Spieler, Welt } from '../src/kern/typen.ts';
import { echteDaten, testwelt } from './hilfe.ts';
import { neueWelt } from '../src/kern/welt.ts';

const feld = (w: Welt) => Object.values(w.spieler).find(s => s.pos === 'ZM' && s.verein === 'v3')!;
/** Wert desselben Spielers, wenn sich nur eine Angabe ändert */
const mit = (w: Welt, s: Spieler, x: Partial<Spieler>) => schaetzung(w, { ...s, geb: '2001-01-01', vertragBis: '2030-06-30', pot: 60, ...x }).wert;

describe('Einflüsse auf den Marktwert', () => {
  test('Alter: jung am teuersten, ab 30 fällt der Wert schnell, Torhüter später', () => {
    const w = testwelt(), s = feld(w), l = ['2005', '2000', '1996', '1993', '1990'].map(j => mit(w, s, { geb: `${j}-01-01` }));
    expect(l).toEqual([...l].sort((a, b) => b - a)); expect(l[4]).toBeLessThan(l[1] * 0.2);
    const tw = Object.values(w.spieler).find(x => x.pos === 'TW')!, faellt = (x: Spieler) => mit(w, x, { geb: '1994-01-01' }) / mit(w, x, { geb: '2000-01-01' }); expect(faellt(tw)).toBeGreaterThan(faellt(s));
  });
  test('Potenzial hebt nur junge Spieler', () => { const w = testwelt(), s = feld(w), plus = (geb: string) => mit(w, s, { geb, pot: 95 }) / mit(w, s, { geb }); expect(plus('2007-01-01')).toBeGreaterThan(1.1); expect(plus('1998-01-01')).toBe(1); });
  test('Vertrag: wirkt auf den Wert schwach, auf die Ablöse stark', () => {
    const w = testwelt(), s = feld(w), lang = mit(w, s, {}), kurz = mit(w, s, { vertragBis: '2027-06-30' }); expect(kurz).toBeLessThan(lang); expect(kurz).toBeGreaterThan(lang * 0.8);
    const auf = (j: number) => vertragsaufschlag({ ...s, vertragBis: `${j}-07-01` }, '2026-07-01') * mit(w, s, { vertragBis: `${j}-07-01` }); expect(auf(2029) / auf(2028)).toBeCloseTo(1.22, 1); expect(auf(2027) / auf(2029)).toBeLessThan(0.7);
  });
  test('Leistung zählt erst ab 450 Minuten, danach heben gute Noten und Tore', () => {
    const w = testwelt(), s = feld(w), st = (min: number, note: number, tore = 0) => ({ sp: min / 90, min, tore, vor: 0, gelb: 0, rot: 0, note: note * min / 90 }), normal = mit(w, s, { stat: st(1800, 6.6, 4) });
    expect(mit(w, s, { stat: st(360, 8) })).toBe(mit(w, s, {})); expect(mit(w, s, { stat: st(1800, 7.4, 4) })).toBeGreaterThan(normal); expect(mit(w, s, { stat: st(1800, 6, 4) })).toBeLessThan(normal); expect(mit(w, s, { stat: st(1800, 6.6, 15) })).toBeGreaterThan(normal);
  });
  test('lange Verletzung, Formtief und Verkaufsliste senken, Länderspiele und Interessenten heben', () => {
    const w = testwelt(), s = feld(w), n = mit(w, s, {});
    for (const x of [{ verletzt: { art: 'Kreuzbandriss', bis: '2027-03-01' } }, { phase: { kraft: -5, seit: w.datum, bis: '2027-01-01' } }, { liste: true }]) expect(mit(w, s, x)).toBeLessThan(n);
    expect(mit(w, s, { laenderspiele: 45 })).toBeGreaterThan(n); w.angebote.push({ id: 1, spieler: s.id, von: 'v1', abloese: 1, grenze: 1, frist: '2026-08-01', leihe: false }); expect(mit(w, s, {})).toBeGreaterThan(n);
  });
  test('gleiche Stärke ist in England mehr wert, bei Weltstars kaum', () => {
    const w = testwelt(), s = feld(w), eng = testwelt(); eng.ligen = eng.ligen.map(l => ({ ...l, land: 'ENG' })); const mehr = (x: Partial<Spieler>) => mit(eng, s, x) / mit(w, s, x);
    expect(mehr({ attr: s.attr.map(() => 70) })).toBeGreaterThan(1.3); expect(mehr({ attr: s.attr.map(() => 95) })).toBeLessThan(1.15);
  });
});

describe('Neue Werte im Lauf der Saison', () => {
  test('nur an fünf Tagen im Jahr, mit Nachricht und Verlauf', () => {
    const w = testwelt(), s = Object.values(w.spieler).find(x => x.verein === w.verein && x.pos === 'ST')!, vorher = s.wert!; expect(s.werte).toHaveLength(1);
    s.attr = s.attr.map(x => Math.min(99, x + 6)); w.datum = '2026-09-13'; w.spiele = []; weiter(w, 'tag'); expect(istWerttag(w.datum)).toBe(false); expect(marktwert(w, s)).toBe(vorher);
    weiter(w, 'tag'); expect(w.datum).toBe('2026-09-15'); expect(marktwert(w, s)).toBeGreaterThan(vorher); expect(s.werte!.at(-1)).toEqual(['2026-09-15', s.wert]);
    const p = w.post.find(x => x.titel === 'Neue Marktwerte')!; expect(p.von).toBe('Transferramsch'); expect(p.text).toContain(s.name);
  });
  test('der Wert folgt der Schätzung in Schritten und die Ablöse folgt dem Wert', () => {
    const w = testwelt(), s = feld(w), p = preis(w, s)!, vorher = s.wert!; s.attr = s.attr.map(x => x - 8); expect(marktwert(w, s)).toBe(vorher);
    werttag(w); const eins = s.wert!, ziel = schaetzung(w, s).wert; expect(eins).toBeLessThan(vorher); expect(eins).toBeGreaterThan(ziel); werttag(w); expect(s.wert!).toBeLessThan(eins); expect(preis(w, s) ?? 0).toBeLessThan(p);
  });
  test('ältere Spielstände bekommen Werte, vorhandene bleiben', () => { const w = testwelt(), [a, b] = Object.values(w.spieler); delete a.wert; delete a.werte; b.wert = 123; ergaenzeWerte(w); expect(a.wert).toBeGreaterThan(0); expect(b.wert).toBe(123); });
  test('das Potenzial fremder Spieler wird nicht verraten', () => {
    const w = testwelt(), jung = (v: string) => { const s = Object.values(w.spieler).find(x => x.verein === v)!; s.geb = '2008-01-01'; s.pot = 98; return ansichten.spieler(w, s.id).einfluesse.map(e => e.name); };
    expect(jung(w.verein)).toContain('Entwicklungspotenzial'); expect(jung('v9')).not.toContain('Entwicklungspotenzial');
  });
});

const d = echteDaten();
test.skipIf(!d)('echte Kader: Größenordnung der Ligen und der teuersten Spieler', () => {
  const w = neueWelt(d!, { id: 't', name: 'T', nutzer: 'T', modus: 'trainer', verein: d!.vereine.find(v => v.liga === 'de1')!.id, saat: 1, laender: ['GER', 'ENG', 'ESP', 'ITA', 'FRA'], unten: false }), alle = Object.values(w.spieler);
  const liga = (id: string) => alle.filter(s => s.verein && w.vereine[s.verein].liga === id).reduce((a, s) => a + marktwert(w, s), 0) / 1e9;
  // Öffentlich genannte Summen 2026: Premier League rund 12,5 Mrd., LaLiga und Serie A rund 5,4, Bundesliga rund 5, Ligue 1 rund 3,8.
  for (const [id, soll] of [['en1', 12.5], ['es1', 5.4], ['it1', 5.4], ['de1', 5], ['fr1', 3.8]] as const) { expect(liga(id)).toBeGreaterThan(soll * 0.8); expect(liga(id)).toBeLessThan(soll * 1.2); }
  const top = Math.max(...alle.map(s => marktwert(w, s))) / 1e6; expect(top).toBeGreaterThan(180); expect(top).toBeLessThan(270); expect(alle.filter(s => staerke(s) < 60).every(s => marktwert(w, s) < 25e6)).toBe(true);
}, 60_000);
