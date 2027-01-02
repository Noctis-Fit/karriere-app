import 'fake-indexeddb/auto';
import { describe, expect, test } from 'vitest';
import { kader } from '../src/kern/aufstellung.ts';
import { beantworte, bieteSpieler, bieteVerein, forderung, gehaltssumme, hindernis, marktwert, MAX_KADER, MIN_KADER, preis, vereinbare, vereinbarung } from '../src/kern/markt.ts';
import { provision } from '../src/kern/klauseln.ts';
import { beantwortePost, spielerwoche } from '../src/kern/post.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import { stelleUm, VERSION } from '../src/kern/version.ts';
import type { Welt } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testwelt } from './hilfe.ts';

/** Lässt die Zeit bis zu einem Datum laufen und rechnet eigene Spiele sofort. */
function bis(w: Welt, datum: string, taeglich?: () => void) { while (w.datum < datum) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); } weiter(w, 'tag'); taeglich?.(); } }
const reich = (w: Welt) => { const v = w.vereine[w.verein]; v.konto = 5e8; v.lohnrahmen = 5e8; return v; };
/** Ersatzspieler eines schwächeren Vereins, den der eigene Verein bekommen kann. */
const ziel = (w: Welt, v = 'v5') => kader(w, v).filter(s => s.pos !== 'TW' && s.vertragBis > '2027-07-01').sort((a, b) => marktwert(w, a) - marktwert(w, b))[8];
const kaufe = (w: Welt, id: string, leihe = false) => { const p = preis(w, w.spieler[id], w.verein)!; expect(bieteVerein(w, id, leihe ? p * 0.07 : p, leihe).ok).toBe(true); const f = forderung(w, w.spieler[id], w.verein, leihe); return bieteSpieler(w, id, { ...f, jahre: 3 }); };

describe('Kaufen', () => {
  test('am 1. Juli sofort, danach erst zum 1. Januar', () => {
    const w = testwelt(); reich(w); const a = ziel(w), b = ziel(w, 'v6');
    expect(kaufe(w, a.id).ok).toBe(true); expect(a.verein).toBe('v0');
    bis(w, '2026-09-10'); expect(kaufe(w, b.id).ok).toBe(true); expect(b.verein).toBe('v6'); expect(vereinbarung(w, b.id)!.termin).toBe('2027-01-01');
    bis(w, '2026-12-31'); expect(b.verein).toBe('v6'); bis(w, '2027-01-01'); expect(b.verein).toBe('v0'); expect(w.vereine.v6.taktik.elf).not.toContain(b.id);
  });
  test('Geld wird genau einmal gebucht, Rückennummer ist eindeutig', () => {
    const w = testwelt(), v = reich(w), s = ziel(w), p = preis(w, s, 'v0')!, f = forderung(w, s, 'v0'), dort = w.vereine.v5.konto; bieteVerein(w, s.id, p); bieteSpieler(w, s.id, { ...f, jahre: 2 });
    expect(v.konto).toBe(5e8 - p - f.handgeld - provision(p, f.gehalt)); expect(w.vereine.v5.konto).toBe(dort + p); expect(s.gehalt).toBe(f.gehalt); expect(s.vertragBis).toBe('2028-06-30');
    const n = kader(w, 'v0').map(x => x.nr); expect(new Set(n).size).toBe(n.length);
  });
  test('zu niedrige Angebote, leeres Budget und Gehaltsrahmen verhindern den Wechsel', () => {
    const w = testwelt(), v = reich(w), s = ziel(w), p = preis(w, s)!;
    expect(bieteVerein(w, s.id, p * 0.3).text).toContain('zu niedrig'); expect(bieteVerein(w, s.id, p * 0.9).text).toContain('fordert'); expect(bieteVerein(w, s.id, p * 0.9).text).toContain('bricht'); expect(bieteVerein(w, s.id, p * 5).text).toContain('zwei Wochen');
    bis(w, '2026-07-16'); expect(bieteVerein(w, s.id, p * 1.6).ok).toBe(true);
    v.lohnrahmen = gehaltssumme(w, 'v0'); expect(bieteSpieler(w, s.id, { gehalt: 9e6, handgeld: 1e6, jahre: 3 }).text).toContain('Rahmen');
    v.konto = 1; expect(bieteVerein(w, ziel(w, 'v7').id, 5e6).text).toContain('Transferbudget'); expect(bieteVerein(w, s.id, NaN).ok).toBe(false);
  });
  test('ohne Einigung mit dem Verein kein Vertrag, Stars gehen nicht zu schwachen Vereinen', () => {
    const w = testwelt(); reich(w); expect(bieteSpieler(w, ziel(w).id, { gehalt: 1e7, handgeld: 1e7, jahre: 3 }).text).toContain('Zuerst');
    const stark = kader(w, 'v0').sort((a, b) => b.gehalt - a.gehalt)[0]; expect(forderung(w, stark, 'v17').absage).toMatch(/Topverein|stärkeren/);
  });
});
test('ablösefrei: Vorvertrag ab 1. Januar mit höherem Handgeld, Wechsel am 1. Juli', () => {
  const w = testwelt(), imAmt = () => { w.vorstand!.vertrauen = 60; }; reich(w); bis(w, '2027-01-01', imAmt); reich(w);
  // Erst jetzt auswählen: Bis zum Winter kann jeder Spieler schon verkauft sein.
  const s = kader(w, 'v4').filter(x => x.pos !== 'TW' && x.vertragBis > '2027-07-01' && !hindernis(w, x, 'v0') && !forderung(w, x, 'v0').absage).sort((a, b) => marktwert(w, a) - marktwert(w, b))[4], vorher = forderung(w, s, 'v0').handgeld;
  s.vertragBis = '2027-06-30'; const konto = w.vereine.v4.konto, f = forderung(w, s, 'v0'); expect(f.handgeld).toBeGreaterThan(vorher * 2);
  expect(bieteSpieler(w, s.id, { ...f, jahre: 3 }).ok).toBe(true); expect(w.vereine.v4.konto).toBe(konto); expect(s.verein).toBe('v4'); expect(vereinbarung(w, s.id)).toMatchObject({ termin: '2027-07-01', abloese: 0, vertragBis: '2030-06-30' });
  bis(w, '2027-07-01', imAmt); expect(s.verein).toBe('v0'); expect(s.vertragBis).toBe('2030-06-30');
}, 20000);
test('Leihe endet am 30. Juni und der Spieler kehrt zurück', () => {
  const w = testwelt(); reich(w); const s = kader(w, 'v3').filter(x => x.pos !== 'TW' && x.vertragBis > '2028-01-01').sort((a, b) => a.gehalt - b.gehalt)[0], ende = s.vertragBis;
  expect(kaufe(w, s.id, true).ok).toBe(true); expect([s.verein, s.leiheVon]).toEqual(['v0', 'v3']); expect(s.vertragBis).toBe(ende);
  bis(w, '2027-07-01'); expect(s.leiheVon).toBeNull(); expect(w.spieler[s.id]?.verein === 'v3' || s.verein === null).toBe(true);
}, 20000);
test('eigener Vertrag: verlängern, sonst ist der Spieler am 1. Juli weg', () => {
  const w = testwelt(); reich(w); const [a, b] = kader(w, 'v0').filter(s => s.pos === 'IV'); a.vertragBis = b.vertragBis = '2027-06-30'; a.zufrieden = 70;
  const f = forderung(w, a, 'v0'); if (!f.absage) expect(bieteSpieler(w, a.id, { ...f, jahre: 3 }).ok).toBe(true); expect(a.vertragBis).toBe('2029-06-30');
  bis(w, '2027-07-01', () => { w.vorstand!.vertrauen = 60; }); expect(w.verein).toBe('v0'); expect(a.verein).toBe('v0'); expect(b.verein).not.toBe('v0');
}, 20000);
test('Angebote: annehmen, mehr fordern, ablehnen, Mindestkader', () => {
  const w = testwelt(), s = kader(w, 'v0')[8], neu = (id: number, spieler = s.id) => w.angebote.push({ id, spieler, von: 'v1', abloese: 5e6, grenze: 6e6, frist: '2026-08-01', leihe: false }); w.vereine.v1.konto = 1e8;
  neu(1); expect(beantworte(w, 1, 'ablehnen').ok).toBe(true); neu(2); expect(beantworte(w, 2, 7e6).text).toContain('höchstens'); expect(beantworte(w, 2, 'annehmen').ok).toBe(true); expect(s.verein).toBe('v1'); expect(w.vereine.v1.konto).toBeLessThan(1e8 - 6e6 + 1);
  neu(3, kader(w, 'v0')[9].id); expect(beantworte(w, 3, 9e6).text).toContain('zurück'); expect(w.angebote).toEqual([]);
  for (const x of kader(w, 'v0').slice(MIN_KADER)) delete w.spieler[x.id]; neu(4, kader(w, 'v0')[4].id); expect(beantworte(w, 4, 'annehmen').text).toContain('mindestens');
});
test('doppelte Verpflichtung ist ausgeschlossen', () => {
  const w = testwelt(); reich(w); bis(w, '2026-09-01'); const s = ziel(w); vereinbare(w, s, 'v1', { abloese: 1e6, gehalt: 1e6, handgeld: 0, jahre: 3 });
  expect(hindernis(w, s, 'v0')).toContain('bereits'); expect(() => vereinbare(w, s, 'v2', { abloese: 1, gehalt: 1, handgeld: 0, jahre: 1 })).toThrow();
});
test('zehn Jahre Markt ohne Eingriff: Kadergrößen, Konten und Zuordnung bleiben gültig', () => {
  const w = testwelt('trainer'); let geprueft = 0;
  for (let j = 0; j < 10; j++) { bis(w, `${2027 + j}-07-01`, () => { if (w.datum.endsWith('-01')) for (const v of Object.values(w.vereine)) { geprueft++; const k = kader(w, v.id); expect(k.length).toBeGreaterThanOrEqual(18); expect(k.length).toBeLessThanOrEqual(MAX_KADER); expect(k.filter(s => s.pos === 'TW').length).toBeGreaterThanOrEqual(2); expect(v.konto).toBeGreaterThan(-3e7); expect(Number.isFinite(v.konto)).toBe(true); } }); expect(w.wechsel.filter(x => !x.vollzogen && x.termin <= w.datum)).toEqual([]); }
  expect(geprueft).toBeGreaterThan(2000); expect(w.wechsel.length).toBeGreaterThan(50); expect(w.wechsel.every(x => /-(01|07)-01$/.test(x.termin))).toBe(true);
}, 60000);
test('Spielstand der ersten Version bekommt Markt und Gehälter ergänzt', () => {
  const w: any = JSON.parse(JSON.stringify(testwelt())); w.version = 1; for (const k of ['wechsel', 'angebote', 'wuensche', 'gespraeche']) delete w[k]; for (const s of Object.values<any>(w.spieler)) { delete s.gehalt; delete s.zufrieden; delete s.liste; } for (const v of Object.values<any>(w.vereine)) { delete v.konto; delete v.einnahmen; delete v.lohnrahmen; }
  const n = stelleUm(w); expect(n.version).toBe(VERSION); expect(n.vereine.v0.konto).toBeGreaterThan(0); expect(Object.values(n.spieler).every(s => s.gehalt > 0 && s.zufrieden === 70)).toBe(true); bis(n, '2026-10-01');
});
test('Postfach: unzufriedener Spieler, Antwort, gehaltenes und gebrochenes Versprechen', () => {
  const w = testwelt('trainer'); bis(w, '2026-11-01'); const n = w.spiele.filter(x => x.erg && (x.h === 'v0' || x.a === 'v0')).length; expect(n).toBeGreaterThan(5);
  const s = kader(w, 'v0').filter(x => x.pos !== 'TW' && !vereinbarung(w, x.id)).sort((a, b) => b.gehalt - a.gehalt)[0]; s.stat.min = 0; s.stat.sp = 0; s.zufrieden = 30; delete s.gemeldet; s.verletzt = null;
  for (let i = 0; i < 12 && !w.post.some(p => p.spieler === s.id && p.antworten); i++) spielerwoche(w, new Zufall(i));
  const p = w.post.find(p => p.spieler === s.id && p.antworten)!; expect(p.von).toBe(s.name); const vor = s.zufrieden; expect(beantwortePost(w, p.id, 0)).toContain('drei Einsätze'); expect(s.zufrieden).toBeGreaterThan(vor); expect(() => beantwortePost(w, p.id, 1)).toThrow('schon');
  const kopie: Welt = JSON.parse(JSON.stringify(w)), t = kopie.spieler[s.id]; t.stat.sp = 5; w.datum = kopie.datum = '2027-03-01'; const z0 = s.zufrieden; spielerwoche(w, new Zufall(1)); spielerwoche(kopie, new Zufall(1)); expect(s.zufrieden).toBeLessThan(z0); expect(t.zufrieden).toBeGreaterThan(z0);
});
