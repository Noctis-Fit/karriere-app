import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { setzeStrategie } from '../src/kern/aemter.ts';
import { abgesetzt, beendeSanierung, besitzjahr, besitzmonat, besitzwoche, entnehmbar, entnimm, geheAnDieBoerse, gruende, handle, kaufe, kaufpreis, legeEin, nimmAngebotAn, nimmGeldgeber, pruefeNamen, rundenangebote, sanierungslage, setzeLangziel, starteBesitz, stockeAuf, sucheKaeufer, vereinswert } from '../src/kern/besitz.ts';
import { paketeIn, schaetzpreis } from '../src/kern/besitzwahl.ts';
import { karrierewoche, tritZurueck } from '../src/kern/karriere.ts';
import { entlasseTrainer } from '../src/kern/stab.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Startdaten, Welt } from '../src/kern/typen.ts';
import { krise } from '../src/kern/vereinswelt.ts';
import { insolvenz } from '../src/kern/wirtschaft.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { entpackeWelt, packeWelt } from '../src/speicher/packen.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const in_ = (land: string): Startdaten => { const d = testdaten(); d.wettbewerbe[0].land = land; return d; };
/** Klubbesitzer von Verein v0, im Land ohne oder mit 50+1 */
const welt = (land = 'ESP', o: Partial<Parameters<typeof starteBesitz>[1]> = {}) => { const w = testwelt('sportdirektor', 7, in_(land)); starteBesitz(w, { vermoegen: 5e9, anteil: paketeIn(land)[1], ...o }); return w; };
const summe = (w: Welt) => { const b = w.besitz!; return Math.round((b.anteil + (b.boerse?.streu ?? 0) + b.andere.reduce((s, x) => s + x.anteil, 0)) * 10) / 10; };
const mein = (w: Welt) => w.vereine[w.verein], konto = (w: Welt) => w.privat!.konto, tage = (w: Welt, bis: string) => { while (w.datum < bis) { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); } };

test('Kauf: Preis geht vom Vermögen ab, der Besitzer führt den Verein mit allen Befugnissen', () => {
  const w = welt(), b = w.besitz!, v = mein(w); expect(b).toMatchObject({ anteil: 75, mitglieder: false }); expect(konto(w)).toBe(5e9 - b.gezahlt); expect(summe(w)).toBe(100); expect(ansichten.kopf(w)).toMatchObject({ amt: 'Klubbesitzer', besitzer: true });
  expect(w.stab!.personen.sportdirektor).toBeTruthy(); expect(w.vertrag).toBeUndefined(); setzeStrategie(w, 'jugend'); expect(w.fuehrung!.strategie).toBe('jugend'); const t = v.trainer; v.konto = 1e9; entlasseTrainer(w); expect(v.trainer).not.toBe(t);
  expect(() => kaufe(w, 'v3', 51)).toThrow('nur einen Verein'); expect(() => tritZurueck(w)).toThrow('Anteile'); expect(ansichten.besitz(w)!.verein!.anteil).toBe(75); expect(ansichten.personal(w)).toMatchObject({ besitzer: true, aemter: [] });
});
test('Zu wenig Geld verhindert den Kauf, ein Kredit belastet den Verein', () => {
  const w = testwelt('sportdirektor', 7, in_('ESP')); expect(() => starteBesitz(w, { vermoegen: 1e7, anteil: 100 })).toThrow('reicht dein Vermögen nicht');
  const a = welt(), b = welt('ESP', { kredit: true }); expect(mein(b).finanzen!.schulden).toBeGreaterThan(0); expect(b.besitz!.gezahlt + mein(b).finanzen!.schulden).toBe(a.besitz!.gezahlt); expect(() => starteBesitz(testwelt(), { vermoegen: 123, anteil: 49 })).toThrow('Startvermögen');
});
test('50+1: höchstens 90 %, ohne Rückhalt blockieren die Mitglieder, absetzen können sie nicht', () => {
  const w = welt('GER', { anteil: 49 }), b = w.besitz!; expect(b.andere[0].art).toBe('verein'); stockeAuf(w, 'Mutterverein', 100); expect(b.anteil).toBe(90); expect(() => stockeAuf(w, 'Mutterverein', 5)).toThrow('keine weiteren'); legeEin(w, 5e8, 'ruecklage'); expect(b.anteil).toBe(90); expect(summe(w)).toBe(100);
  w.vorstand!.vertrauen = 5; expect(() => setzeStrategie(w, 'titel')).toThrow('Mitglieder blockieren'); expect(() => entlasseTrainer(w)).toThrow('Mitglieder blockieren'); for (let i = 0; i < 8; i++) karrierewoche(w, new Zufall(i)); expect(w.verein).toBe('v0');
});
test('Einlage: Geld kommt an, der Anteil wächst, Schulden sinken', () => {
  const w = welt('ESP', { anteil: 51 }), v = mein(w), k = v.konto, p = konto(w); legeEin(w, 2e7, 'konto'); expect(v.konto).toBe(k + 2e7); expect(konto(w)).toBe(p - 2e7); expect(v.finanzen!.buch.einlagen).toBe(2e7); expect(w.besitz!.anteil).toBeGreaterThan(51); expect(summe(w)).toBe(100);
  v.finanzen!.schulden = 3e6; const k2 = v.konto; legeEin(w, 9e6, 'schulden'); expect(v.finanzen!.schulden).toBe(0); expect(v.konto).toBe(k2); expect(() => legeEin(w, 1e12, 'konto')).toThrow('Vermögen'); expect(() => legeEin(w, NaN, 'konto')).toThrow('gültigen');
});
test('Entnahme: nach Anteil und Steuer, einmal je Saison, auf Kredit wachsen die Schulden', () => {
  const w = welt('ESP', { anteil: 100 }), v = mein(w), x = v.finanzen!; x.ruecklage = v.einnahmen; const p = konto(w), r = x.ruecklage; entnimm(w, 1e6, false); expect(konto(w)).toBe(p + 75e4); expect(x.ruecklage).toBe(r - 1e6); expect(() => entnimm(w, 1e6, false)).toThrow('schon Geld entnommen');
  const u = welt('ESP', { anteil: 100 }), y = mein(u).finanzen!; y.ruecklage = 0; const n = entnehmbar(mein(u), true); expect(entnehmbar(mein(u), false)).toBe(0); expect(() => entnimm(u, n + 10, true)).toThrow('höchstens'); entnimm(u, n, true); expect(y.schulden).toBe(n); expect(y.ruecklage).toBe(0); expect(u.vorstand!.vertrauen).toBeLessThan(50);
});
test('Geldgeber: neue Anteile verwässern alle, verkaufte nur den Besitzer', () => {
  const w = welt(), v = mein(w), r = rundenangebote(w)[1], alt = v.finanzen!.ruecklage; nimmGeldgeber(w, 1, 'verein'); expect(w.besitz!.anteil).toBe(60); expect(summe(w)).toBe(100); expect(v.finanzen!.ruecklage).toBeGreaterThan(alt); expect(w.besitz!.andere.some(x => x.name === r.name)).toBe(true); expect(() => nimmGeldgeber(w, 0, 'ich')).toThrow('schon Anteile');
  const u = welt(), p = konto(u); nimmGeldgeber(u, 2, 'ich'); expect(u.besitz!.anteil).toBe(45); expect(konto(u)).toBeGreaterThan(p); expect(summe(u)).toBe(100);
});
test('Ohne Mehrheit setzen die Eigentümer den Besitzer ab und zahlen ihn aus, mit Mehrheit nicht', () => {
  const w = welt(), p = konto(w); w.besitz!.anteil = 40; w.besitz!.andere[0].anteil = 60; abgesetzt(w, 'Grund.'); expect(w.verein).toBe(''); expect(konto(w)).toBeGreaterThan(p); expect(w.besitz).toMatchObject({ anteil: 0, andere: [], angebote: [] }); expect(w.besitz!.stationen[0].erloes).toBeGreaterThan(0);
  expect(ansichten.besitz(w)!.verein).toBeNull(); expect(ansichten.kaufliste(w, 'de1', false)!.vereine.length).toBeGreaterThan(10); w.vereine.v4.weg!.umbau = { seit: 2026, bis: 2027 }; kaufe(w, 'v4', 100); expect(w.verein).toBe('v4'); expect(w.besitz!.stationen).toHaveLength(2); tage(w, '2026-07-20'); expect(w.verein).toBe('v4');
});
test('Börse: Anteile bleiben stimmig, der Kurs folgt dem Wert, ein Aufkäufer macht ab 30 % ein Angebot', () => {
  const w = welt(), b = w.besitz!, v = mein(w); v.einnahmen = Math.max(v.einnahmen, 4e7); geheAnDieBoerse(w, 40, 'verein'); const a = b.boerse!; expect(b.anteil).toBe(45); expect(summe(w)).toBe(100); expect(Math.abs(a.kurs * a.stueck / vereinswert(w, v) - 1)).toBeLessThan(0.1);
  handle(w, 2); expect(b.anteil).toBe(47); handle(w, -1); expect(b.anteil).toBe(46); expect(() => handle(w, 3)).toThrow('höchstens'); expect(summe(w)).toBe(100); const k = a.kurs; v.konto += 4 * vereinswert(w, v); for (let i = 1; i < 25; i++) { w.datum = `2026-08-${String(i).padStart(2, '0')}`; besitzwoche(w); } expect(a.kurs).toBeGreaterThan(k * 1.3); expect(a.verlauf.length).toBe(25);
  b.andere.push({ name: 'Fonds X', art: 'aufkaeufer', anteil: 29.5, seit: w.datum }); a.streu = Math.round((a.streu - 29.5) * 10) / 10; w.vorstand!.vertrauen = 90; for (let m = 9; m < 13; m++) { w.datum = `2026-${String(m).padStart(2, '0')}-01`; besitzmonat(w); } expect(a.pflicht).toBe(true); expect(b.angebote.some(x => x.von === 'Fonds X' && x.art === 'ganz')).toBe(true); expect(summe(w)).toBe(100); expect(() => stockeAuf(w, 'Fonds X', 5)).toThrow('verkauft nicht');
  w.vorstand!.vertrauen = 20; b.anteil = 20; b.andere.at(-1)!.anteil = 60; a.streu = 0; b.andere[0].anteil = 20; for (let t = 1; t < 29 && w.verein; t++) { w.datum = `2027-02-${String(t).padStart(2, '0')}`; besitzmonat(w); } expect(w.verein).toBe(''); expect(v.weg!.investor?.name).toBe('Fonds X');
});
test('Verkauf: Käufer melden sich, versteuert wird nur der Gewinn', () => {
  const w = welt('ESP', { anteil: 100 }), v = mein(w); sucheKaeufer(w, true); for (let i = 1; i < 60 && !w.besitz!.angebote.length; i++) { w.datum = new Date(Date.UTC(2026, 6, i)).toISOString().slice(0, 10); besitzwoche(w); } const a = w.besitz!.angebote[0]; expect(a.art).toBe('ganz'); a.preis = w.besitz!.gezahlt + 1e7; w.spiele.forEach(s => { s.datum = '2027-05-01'; }); const p = konto(w); nimmAngebotAn(w, a.id); expect(konto(w)).toBe(p + a.preis - 25e5); expect(w.verein).toBe(''); expect(v.weg!.investor).toBeTruthy();
});
test('Gründung: Verein bekommt Namen und Farbe, Liga und Spieler bleiben vollständig', () => {
  const n = { name: 'FC Neustadt 2026', kurz: 'neu', farbe: '#1d5fb4', stadion: 'Neues Stadion' }, anzahl = Object.keys(testwelt().spieler).length, w = welt('ESP', { neu: n }); expect(mein(w)).toMatchObject({ name: n.name, kurz: 'NEU', farbe: n.farbe, stadion: n.stadion }); expect(Object.keys(w.spieler)).toHaveLength(anzahl); expect(w.ligen[0].vereine).toHaveLength(18); expect(w.besitz!.anteil).toBe(100); expect(w.chronik![0].text).toContain('Startrecht von Verein 0');
  expect(() => pruefeNamen(['Verein 3'], { ...n, name: 'verein 3' })).toThrow('So heißt schon'); expect(() => pruefeNamen([], { ...n, kurz: 'A' })).toThrow('Kürzel'); const u = welt(); u.besitz!.anteil = 40; abgesetzt(u, ''); u.datum = '2026-10-10'; expect(() => gruende(u, 'v5', n)).toThrow('Sommerpause');
});
test('Ziele und Sanierung wirken', () => {
  const w = welt(), v = mein(w), e = v.einnahmen; setzeLangziel(w, 'stadion'); expect(() => setzeLangziel(w, 'jugend')).toThrow('gilt noch'); v.kapazitaet = w.besitz!.ziel!.soll; besitzwoche(w); expect(w.besitz!.ziel).toBeUndefined(); expect(v.einnahmen).toBe(Math.round(e * 1.03)); setzeLangziel(w, 'titel'); w.saison = 2040; const r = w.vorstand!.vertrauen; besitzjahr(w, 5, 8); expect(w.vorstand!.vertrauen).toBe(r - 10);
  krise(w, v, new Zufall(1), 'Test.'); v.finanzen!.schulden = v.einnahmen; expect(() => beendeSanierung(w)).toThrow('noch sind'.replace('n', 'N')); legeEin(w, sanierungslage(w)!.schulden + 1e6, 'schulden'); legeEin(w, v.einnahmen, 'ruecklage'); beendeSanierung(w); expect(v.weg!.umbau).toBeUndefined();
});
test('Insolvenz: Ohne neues Geld sind die Anteile weg, mit Einlage nicht', () => {
  const w = welt(), u = structuredClone(w); insolvenz(w, mein(w)); const r = w.besitz!.rettung!; expect(r.betrag).toBeGreaterThan(0); legeEin(w, r.betrag, 'ruecklage'); expect(w.besitz!.rettung).toBeUndefined(); insolvenz(u, mein(u)); u.datum = u.besitz!.rettung!.bis; const p = konto(u); besitzwoche(u); expect(u.verein).toBe(''); expect(konto(u)).toBe(p); expect(u.besitz!.stationen[0].erloes).toBe(0);
});
test('Eine ganze Saison läuft, der Spielstand übersteht das Speichern, Trainerangebote kommen keine', () => {
  const w = welt('ESP', { anteil: 51 }); w.vorstand!.vertrauen = 1; tage(w, '2027-07-10'); expect(w.verein).toBe('v0'); expect(w.saison).toBe(2027); expect(w.jobs).toEqual([]); expect(summe(w)).toBe(100); expect(w.post.some(p => p.titel.includes('Krisengespräch'))).toBe(false); expect(entpackeWelt(packeWelt(w)).besitz).toEqual(w.besitz); for (const a of ['besitz', 'karriere', 'finanzen', 'zentrale', 'kopf', 'personal', 'kalender', 'fans'] as const) expect((ansichten[a] as (w: Welt) => unknown)(w)).toBeTruthy();
  w.besitz!.anteil = 10; abgesetzt(w, ''); weiter(w, 'spiel'); expect(w.datum < '2027-08-03').toBe(true); expect(w.post[0].titel).toBe('Diese Vereine suchen einen Käufer');
});
test('Die Schätzung am Start liegt in der Größenordnung des Preises und wächst mit der Stärke', () => { expect(schaetzpreis(70, 'ESP', 100)).toBeGreaterThan(schaetzpreis(60, 'ESP', 100) * 5); expect(schaetzpreis(70, 'GER', 49)).toBeLessThan(schaetzpreis(70, 'ESP', 51)); const w = testwelt('sportdirektor', 7, in_('ESP')), v = w.vereine.v9; expect(schaetzpreis(v.niveau, 'ESP', 100) / kaufpreis(w, v, 100, true)).toBeGreaterThan(0.3); });
