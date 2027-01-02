import { describe, expect, test } from 'vitest';
import { kader, rangImKader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { ergaenzeKlauseln, klauselfaktor, klauselwahl, nachlass, provision } from '../src/kern/klauseln.ts';
import { beantworte, bieteSpieler, bieteVerein, einigung, forderung, marktwert, marktwoche, preis, vereinbare, wechseltag } from '../src/kern/markt.ts';
import { hoechstens, kaderplanung, linieVon, passung, wechselgrund } from '../src/kern/transferstrategie.ts';
import type { Spieler, Welt } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten, testwelt } from './hilfe.ts';

const reich = (w: Welt) => { const v = w.vereine[w.verein]; v.konto = 5e8; v.lohnrahmen = 5e8; return v; };
const ziel = (w: Welt, v = 'v5') => kader(w, v).filter(s => s.pos !== 'TW' && s.vertragBis > '2027-07-01').sort((a, b) => marktwert(w, a) - marktwert(w, b))[8];
const spanisch = () => { const d = testdaten(); d.wettbewerbe[0].land = 'ESP'; return testwelt('sportdirektor', 7, d); };
const geldsumme = (w: Welt) => Object.values(w.vereine).reduce((n, v) => n + v.konto, 0);
const angebot = (w: Welt, s: Spieler, von: string, mehr: object = {}) => { const a = { id: w.zaehler++, spieler: s.id, von, abloese: 10e6, grenze: 12e6, frist: plusTage(w.datum, 10), leihe: false, ...mehr }; w.angebote.push(a); return a; };

describe('Transferlinien', () => {
  test('folgen aus Ziel, Geldgeber und Notlage', () => {
    const w = testwelt('trainer'), g = w.vereine.v3.weg!; g.ziel = 'titel'; expect(linieVon(w, 'v3')).toBe('stars'); g.ziel = 'talente'; expect(linieVon(w, 'v3')).toBe('handel'); g.ziel = 'sanieren'; expect(linieVon(w, 'v3')).toBe('ausverkauf');
  });
  test('der Sportdirektor bestimmt mit seiner Strategie die Linie', () => {
    const w = testwelt(); w.fuehrung = { strategie: 'jugend', anspruch: 0, delegiert: false, freigaben: [] }; expect(linieVon(w, 'v0')).toBe('handel'); w.fuehrung.strategie = 'sparen'; expect(linieVon(w, 'v0')).toBe('sparsam');
  });
  test('Talente passen zu Vereinen, die entwickeln und verkaufen, Erfahrene zu Vereinen, die sofort Hilfe brauchen', () => {
    const w = testwelt('trainer'), v = w.vereine.v3, l = Object.values(w.spieler).filter(s => s.verein !== 'v3'), jung = l.find(s => s.geb > '2005')!, alt = l.find(s => s.geb < '1996')!, vorzug = () => passung(w, v, jung, 70, false) - passung(w, v, alt, 70, false);
    jung.pot = 85; v.weg!.ziel = 'talente'; const handel = vorzug(); v.weg!.ziel = 'titel'; expect(handel).toBeGreaterThan(vorzug());
  });
  test('für die teuersten Spieler zahlt niemand weit über Wert', () => { const w = testwelt('trainer'); expect(hoechstens(w, 'v3', 250e6)).toBeLessThan(hoechstens(w, 'v3', 10e6)); expect(hoechstens(w, 'v3', 250e6)).toBeGreaterThanOrEqual(1); });
});

describe('Ausstiegsklausel', () => {
  test('ist die Obergrenze des Preises und kann nicht abgelehnt werden', () => {
    const w = testwelt(), s = ziel(w); reich(w); s.klausel = 1e6; expect(preis(w, s, 'v0')).toBe(1e6);
    const r = bieteVerein(w, s.id, 1e6); expect(r.ok).toBe(true); expect(r.text).toContain('Ausstiegsklausel'); expect(einigung(w, s.id)!.klausel).toBe(true);
    const f = forderung(w, s, 'v0'); expect(bieteSpieler(w, s.id, { ...f, jahre: 3 }).ok).toBe(true); expect(w.wechsel[0].gezogen).toBe(true); expect(s.klausel).toBeUndefined();
  });
  test('je niedriger, desto weniger Gehalt verlangt der Spieler', () => {
    const w = testwelt(), s = ziel(w), k = klauselwahl(w, s, 'v0'); expect(k.pflicht).toBe(false); expect(k.stufen[0].summe).toBeNull();
    const l = k.stufen.slice(1).map(x => x.faktor); expect([...l].sort((a, b) => a - b)).toEqual(l); expect(klauselfaktor(w, s, 'v0', marktwert(w, s))).toBeLessThan(klauselfaktor(w, s, 'v0', marktwert(w, s) * 4));
  });
  test('gehört in Spanien in jeden Vertrag', () => {
    const w = spanisch(), s = ziel(w), f = forderung(w, s, 'v0'); reich(w); expect(klauselwahl(w, s, 'v0').pflicht).toBe(true);
    bieteVerein(w, s.id, preis(w, s, 'v0')!); expect(bieteSpieler(w, s.id, { gehalt: f.gehalt * 1.1, handgeld: f.handgeld * 1.1, jahre: 3 }).ok).toBe(true); expect(s.klausel).toBeGreaterThan(marktwert(w, s));
  });
  test('wird sie beim Nutzer gezogen, hilft nur ein neuer Vertrag', () => {
    const w = testwelt(), s = kader(w, 'v0').filter(x => x.pos !== 'TW').sort((a, b) => marktwert(w, a) - marktwert(w, b))[5]; reich(w); s.klausel = 10e6; const a = angebot(w, s, 'v1', { klausel: true });
    expect(beantworte(w, a.id, 'ablehnen').ok).toBe(false); expect(w.angebote).toContain(a); const f = forderung(w, s, 'v0'); expect(bieteSpieler(w, s.id, { gehalt: f.gehalt * 1.1, handgeld: f.handgeld * 1.1, jahre: 3 }).ok).toBe(true); expect(w.angebote).toHaveLength(0); expect(s.verein).toBe('v0'); expect(s.klausel).toBeUndefined();
  });
  test('ohne neuen Vertrag geht der Spieler nach Ablauf der Frist', () => {
    const w = testwelt(), s = kader(w, 'v0').filter(x => x.pos !== 'TW')[5]; reich(w); w.vereine.v1.konto = 1e8; s.klausel = 10e6; angebot(w, s, 'v1', { klausel: true, frist: w.datum });
    marktwoche(w, new Zufall(1)); const x = w.wechsel.find(y => y.spieler === s.id)!; expect(x.nach).toBe('v1'); expect(x.abloese).toBe(10e6); expect(x.gezogen).toBe(true);
  });
});

describe('Weiterverkauf und Provision', () => {
  test('der frühere Verein bekommt seinen Anteil am Gewinn, kein Geld entsteht oder verschwindet', () => {
    const w = testwelt('trainer'), s = ziel(w), vorher = geldsumme(w), a = { gehalt: s.gehalt, handgeld: 0, jahre: 3 };
    vereinbare(w, s, 'v6', { ...a, abloese: 10e6, weiter: 0.2 }); expect(s.weiter).toEqual({ an: 'v5', anteil: 0.2, basis: 10e6 }); const fuenf = w.vereine.v5.konto;
    w.wechsel = []; const x = vereinbare(w, s, 'v7', { ...a, abloese: 30e6 }); expect(x.beteiligt).toEqual({ an: 'v5', summe: 4e6 }); expect(w.vereine.v5.konto).toBe(fuenf + 4e6); expect(s.weiter).toBeUndefined();
    expect(geldsumme(w)).toBe(vorher - provision(10e6, s.gehalt) - provision(30e6, s.gehalt));
  });
  test('ohne Gewinn fließt nichts', () => { const w = testwelt('trainer'), s = ziel(w); s.weiter = { an: 'v9', anteil: 0.3, basis: 20e6 }; expect(vereinbare(w, s, 'v6', { gehalt: 1e6, handgeld: 0, jahre: 3, abloese: 15e6 }).beteiligt).toBeUndefined(); });
  test('eine Beteiligung senkt die geforderte Ablöse', () => {
    const w = testwelt(), s = ziel(w), p = preis(w, s, 'v0')!; reich(w); expect(bieteVerein(w, s.id, Math.ceil(p * nachlass(0.3) * 1.03)).ok).toBe(false); expect(bieteVerein(w, s.id, Math.ceil(p * nachlass(0.3) * 1.03), false, 0.3).ok).toBe(true); expect(einigung(w, s.id)!.weiter).toBe(0.3); expect(bieteVerein(w, ziel(w, 'v6').id, p, false, 0.9).ok).toBe(false);
  });
  test('beim Verkauf lässt sich eine Beteiligung fordern', () => {
    const w = testwelt(), s = kader(w, 'v0').filter(x => x.pos !== 'TW')[5]; reich(w); w.vereine.v1.konto = 1e8; expect(beantworte(w, angebot(w, s, 'v1').id, 10e6, 0.2).ok).toBe(true); expect(s.weiter).toEqual({ an: 'v0', anteil: 0.2, basis: 10e6 });
  });
});

describe('Wechselwünsche und Kaderplanung', () => {
  test('unterbezahlte Leistungsträger wollen mehr Geld', () => { const w = testwelt('trainer'), s = kader(w, 'v5').find(x => rangImKader(w, x) < 11 && x.geb > '1996' && x.geb < '2005')!; expect(wechselgrund(w, s)).not.toBe('geld'); s.gehalt = 1000; expect(['geld', 'aufstieg']).toContain(wechselgrund(w, s)); });
  test('der Verein des Nutzers bleibt unberührt', () => {
    const w = testwelt(); for (const s of Object.values(w.spieler)) s.gehalt = 1000; w.datum = '2026-12-01'; kaderplanung(w); expect(kader(w, 'v0').some(s => s.wunsch || s.liste)).toBe(false); expect(Object.values(w.spieler).some(s => s.wunsch)).toBe(true);
  });
  test('ein Wunsch endet mit dem Wechsel', () => { const w = testwelt('trainer'), s = ziel(w); s.wunsch = 'geld'; vereinbare(w, s, 'v6', { gehalt: 1e6, handgeld: 0, jahre: 3, abloese: 1e6 }); wechseltag(w); expect(s.verein).toBe('v6'); expect(s.wunsch).toBeUndefined(); });
});

describe('Alte Spielstände', () => {
  test('laufen ohne die neuen Felder weiter', () => {
    const w = testwelt(); delete w.klauseln; for (const s of Object.values(w.spieler)) { delete s.klausel; delete s.weiter; delete s.wunsch; } for (const v of Object.values(w.vereine)) if (v.finanzen) for (const b of [v.finanzen.buch, v.finanzen.vorjahr]) if (b) delete (b as Partial<typeof b>).provision;
    reich(w); ergaenzeKlauseln(w); const s = ziel(w); bieteVerein(w, s.id, preis(w, s, 'v0')!); expect(bieteSpieler(w, s.id, { ...forderung(w, s, 'v0'), jahre: 3 }).ok).toBe(true); expect(w.vereine.v0.finanzen!.buch.provision).toBeLessThan(0); expect(Number.isFinite(w.vereine.v0.konto)).toBe(true);
  });
  test('spanische Verträge bekommen einmalig geschätzte Klauseln', () => {
    const w = spanisch(); delete w.klauseln; for (const s of Object.values(w.spieler)) delete s.klausel; ergaenzeKlauseln(w); const l = Object.values(w.spieler); expect(l.every(s => s.klausel! > marktwert(w, s))).toBe(true); delete l[0].klausel; ergaenzeKlauseln(w); expect(l[0].klausel).toBeUndefined();
  });
});
