import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { istDerby } from '../src/kern/derbys.ts';
import { interesse } from '../src/kern/finanzen.ts';
import { INTERIM } from '../src/kern/karriere.ts';
import { bieteSpieler, vereinbare } from '../src/kern/markt.ts';
import { beantworteFrage, ergaenzeMedien, medienspiel, medientag, medienthema, medienwoche, serie, themen, veroeffentliche } from '../src/kern/medien.ts';
import { TEXTE } from '../src/kern/medientexte.ts';
import { staerke } from '../src/kern/staerke.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Fragenart, Welt } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const spiele = (w: Welt, n: number) => { while (n--) { weiter(w, 'spiel'); if (eigenesSpielHeute(w)) spieleDesTages(w); } };
/** Trägt für die letzten n eigenen Spiele ein festes Ergebnis ein, aus eigener Sicht. */
const ergebnis = (w: Welt, n: number, ich: number, er: number) => { for (const s of w.spiele.filter(s => s.erg && (s.h === w.verein || s.a === w.verein)).slice(-n)) s.erg = s.h === w.verein ? [ich, er] : [er, ich]; };
const frage = (w: Welt, art: Fragenart, spieler?: string) => { const m = w.medien!, id = m.nr++; m.fragen.unshift({ id, art, datum: w.datum, frist: plusTage(w.datum, 14), name: 'Test', text: 'Test?', antworten: ['a', 'b', 'c'], ...(spieler && { spieler }) }); return id; };

test('Beiträge richten sich nach dem Ergebnis, alle Texte sind vollständig gefüllt', () => {
  const w = testwelt(); spiele(w, 1); const s = w.spiele.find(s => s.erg && (s.h === w.verein || s.a === w.verein))!, m = w.medien!, wirkung = (ich: number, er: number) => { ergebnis(w, 1, ich, er); m.beitraege = []; m.stimmung = 60; medienspiel(w, s); return { texte: m.beitraege.map(b => b.text), d: m.stimmung - 60 }; };
  const sieg = wirkung(3, 0), pleite = wirkung(0, 5); expect(sieg.d).toBeGreaterThan(0); expect(pleite.d).toBeLessThan(-4); expect(sieg.texte.length).toBeGreaterThanOrEqual(2); expect(sieg.texte.some(t => pleite.texte.includes(t))).toBe(false);
});
test('eine ganze Saison: Beiträge im Rahmen, keine offenen Platzhalter, gleicher Startwert ergibt dasselbe', () => {
  const lauf = () => { const w = testwelt('sportdirektor', 3), alle = new Map<number, string>(); let fragen = 0; for (let i = 0; i < 48; i++) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) { spieleDesTages(w); weiter(w, 'woche'); } for (const b of w.medien!.beitraege) alle.set(b.id, `${b.name}: ${b.text} ${b.kommentare.map(k => k.text).join(' ')}`); fragen = Math.max(fragen, w.medien!.fragen[0]?.id ?? 0); } return { w, alle: [...alle.values()] }; };
  const a = lauf(); expect(a.alle.length).toBeGreaterThan(60); expect(a.w.medien!.beitraege.filter(b => !b.netz).length).toBeLessThanOrEqual(120); expect(a.alle.filter(t => /[{}]|undefined|null|NaN/.test(t))).toEqual([]); expect(lauf().alle).toEqual(a.alle);
});
test('nicht jede Woche bringt einen Aufreger: ohne Anlass gibt es keine Debatte und keinen Streit', () => {
  const w = testwelt(); spiele(w, 8); ergebnis(w, 8, 2, 0); for (const s of kader(w, w.verein)) s.zufrieden = 75; const m = w.medien!; m.beitraege = []; m.fragen = [];
  for (let i = 0; i < 10; i++) { w.datum = plusTage(w.datum, 7); medienwoche(w); } expect(m.fragen.filter(f => ['krise', 'trainer', 'forderung', 'streit', 'disziplin'].includes(f.art))).toEqual([]);
});
test('Niederlagenserie führt zur Trainerfrage, eine Zusage bindet und ein Bruch kostet Glaubwürdigkeit', () => {
  const w = testwelt(); spiele(w, 8); ergebnis(w, 8, 0, 2); expect(serie(w).niederlagen).toBeGreaterThan(5); const m = w.medien!; m.fragen = []; m.zuletzt = {};
  for (let i = 0; i < 12 && !m.fragen.some(f => f.art === 'trainer'); i++) { m.fragen = []; w.datum = plusTage(w.datum, 7); medienwoche(w); } const f = m.fragen.find(f => f.art === 'trainer')!; expect(f).toBeTruthy();
  medientag(w); expect(beantworteFrage(w, f.id, 0)).toContain('Glaubwürdigkeit'); expect(() => beantworteFrage(w, f.id, 1)).toThrow('schon beantwortet'); const vorher = m.glaube; w.vereine[w.verein].trainer = INTERIM; w.datum = plusTage(w.datum, 1); medientag(w); expect(m.glaube).toBeLessThan(vorher - 10); expect(w.post[0].titel).toBe('Deine Glaubwürdigkeit leidet');
});
test('jede Antwort auf jede Frage hat eine Folge', () => {
  const arten: Fragenart[] = ['geruecht', 'forderung', 'krise', 'trainer', 'disziplin', 'streit', 'interview', 'provokation'];
  for (const art of arten) for (let nr = 0; nr < 3; nr++) { const w = testwelt(), s = kader(w, w.verein)[5], id = frage(w, art, ['geruecht', 'forderung', 'disziplin', 'streit'].includes(art) ? s.id : undefined); expect(beantworteFrage(w, id, nr).length, `${art}/${nr}`).toBeGreaterThan(10); }
  const w = testwelt(), s = kader(w, w.verein)[5], id = frage(w, 'disziplin', s.id); beantworteFrage(w, id, 2); expect(s.sperre).toBe(1);
});
test('unbeantwortete Fragen verfallen', () => { const w = testwelt(), id = frage(w, 'krise'); w.datum = plusTage(w.datum, 15); medientag(w); expect(w.medien!.fragen.find(f => f.id === id)!.gewaehlt).toBe(-1); });
test('eigener Beitrag: Lob hilft, Kritik schadet, Wiederholung nutzt sich ab, höchstens einer am Tag', () => {
  const w = testwelt(); spiele(w, 5); const [a, b] = kader(w, w.verein).filter(s => s.pos === 'ZM'); a.form = 5; b.form = 4; a.zufrieden = b.zufrieden = 50; w.medien!.eigene = [];
  veroeffentliche(w, { thema: 'lob', ton: 'emotional', spieler: a.id }); const erstes = a.zufrieden - 50; expect(erstes).toBeGreaterThan(3); expect(() => veroeffentliche(w, { thema: 'fans', ton: 'sachlich' })).toThrow('Heute hast du schon');
  w.datum = plusTage(w.datum, 1); a.zufrieden = 50; veroeffentliche(w, { thema: 'lob', ton: 'emotional', spieler: a.id }); expect(a.zufrieden - 50).toBeLessThan(erstes * 0.6);
  w.datum = plusTage(w.datum, 1); expect(veroeffentliche(w, { thema: 'kritik', ton: 'provokant', spieler: b.id, text: 'Mein Text' })).toContain('unfair'); expect(b.zufrieden).toBeLessThan(42); expect(w.medien!.beitraege[0]).toMatchObject({ text: 'Mein Text', art: 'ich' }); expect(w.medien!.beitraege[0].kommentare.length).toBeGreaterThan(2);
});
test('unpassende Themen und zu lange Texte werden abgelehnt', () => {
  const w = testwelt(); expect(themen(w).map(t => t.id)).not.toContain('sieg'); expect(() => veroeffentliche(w, { thema: 'sieg', ton: 'sachlich' })).toThrow('passt gerade nicht'); expect(() => veroeffentliche(w, { thema: 'fans', ton: 'sachlich', text: 'x'.repeat(281) })).toThrow('280'); expect(themen(testwelt('trainer')).map(t => t.id)).not.toContain('trainer');
});
test('öffentliches Ziel wird am Saisonende abgerechnet', () => {
  const w = testwelt(); spiele(w, 6); w.medien!.ansage = { saison: w.saison, platz: 1 }; w.ziel = 3; ergebnis(w, 6, 0, 3); w.datum = '2027-06-30'; const vorher = w.medien!.glaube; medientag(w); expect(w.medien!.glaube).toBeLessThan(vorher); expect(w.medien!.ansage).toBeUndefined(); expect(w.medien!.beitraege.some(b => b.text.startsWith('Große Worte'))).toBe(true);
});
test('Wechsel, Vertrag und Entscheidungen des Vereins werden aufgegriffen', () => {
  const w = testwelt(); medientag(w); const m = w.medien!, star = kader(w, w.verein).sort((a, b) => staerke(b) - staerke(a))[0]; m.beitraege = []; m.stimmung = 60;
  vereinbare(w, star, 'v5', { abloese: 1e6, gehalt: star.gehalt, handgeld: 0, jahre: 3 }); w.datum = plusTage(w.datum, 1); medientag(w); expect(m.beitraege.some(b => b.art === 'verein' && b.text.includes(star.name))).toBe(true); expect(m.stimmung).toBeLessThan(55); const n = m.beitraege.length; medientag(w); expect(m.beitraege.length).toBe(n);
  const s = kader(w, w.verein).sort((a, b) => staerke(b) - staerke(a))[0]; m.beitraege = []; const r = bieteSpieler(w, s.id, { gehalt: s.gehalt * 3, handgeld: 1e6, jahre: 3 }); expect(r.ok).toBe(true); expect(m.beitraege[0].spieler).toBe(s.id);
  const vor = m.stimmung; medienthema(w, 'preis'); expect(m.stimmung).toBeLessThan(vor);
});
test('die Stimmung der Fans wirkt auf die Nachfrage nach Karten', () => { const w = testwelt(), s = w.spiele.find(s => s.h === w.verein)!; w.medien!.stimmung = 90; const hoch = interesse(w, s); w.medien!.stimmung = 20; expect(interesse(w, s)).toBeLessThan(hoch * 0.95); });
test('ältere Spielstände, Vereinswechsel und Zeit ohne Verein', () => {
  const w = testwelt(); delete w.medien; ergaenzeMedien(w); expect(w.medien!.stimmung).toBe(60); w.medien!.stimmung = 20; frage(w, 'krise'); w.verein = ''; w.letzteLiga = 'de1'; weiter(w, 'woche'); expect(w.medien!.stimmung).toBe(60); expect(w.medien!.fragen).toEqual([]); expect(ansichten.medien(w).dabei).toBe(false); expect(ansichten.beitragswahl(w).themen).toEqual([]);
});
test('Derbys gelten in beide Richtungen, jeder Text nutzt nur bekannte Platzhalter', () => { expect(istDerby('schalke', 'dortmund') && istDerby('dortmund', 'schalke')).toBe(true); expect(istDerby('bayern', 'verl')).toBe(false); for (const l of Object.values(TEXTE)) for (const t of l) expect(t.replace(/\{[svgetnx]\}/g, '')).not.toMatch(/[{}]/); });
