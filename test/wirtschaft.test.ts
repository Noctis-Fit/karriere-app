import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { aendereRahmen, setzeAmt } from '../src/kern/aemter.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { leeresBuch, monatsbuchung } from '../src/kern/finanzen.ts';
import { hindernis } from '../src/kern/markt.ts';
import { ligatabelle } from '../src/kern/tabelle.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Modus, Welt } from '../src/kern/typen.ts';
import { festeEinnahmen, insolvenz, kaderkosten, ligastaerke, lizenztag, pruefeKaderkosten, reichweite, strafe, trikotverkauf, verteile, wirtschaftsstart } from '../src/kern/wirtschaft.ts';
import { entpackeWelt, packeWelt } from '../src/speicher/packen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const welt = (m: Modus = 'sportdirektor') => testwelt(m), eigen = (w: Welt) => w.vereine[w.verein], liga = (w: Welt) => w.ligen[0];
const vorher = (w: Welt) => new Map(Object.values(w.vereine).map(v => [v.id, v.liga]));

test('Fernsehgeld: der Topf bleibt gleich, ein besserer Platz bringt mehr', () => {
  const w = welt(), l = liga(w), summe = () => l.vereine.reduce((s, id) => s + w.vereine[id].finanzen!.tv!.ist, 0), reihe = [...l.vereine].sort((a, b) => w.vereine[b].einnahmen - w.vereine[a].einnahmen);
  verteile(w, l, reihe); const topf = summe(); for (const id of reihe) expect(w.vereine[id].finanzen!.tv!.ist).toBe(w.vereine[id].finanzen!.tv!.soll);
  const letzter = reihe.at(-1)!, alt = festeEinnahmen(w, w.vereine[letzter]).tv; verteile(w, l, [letzter, ...reihe.slice(0, -1)]); expect(Math.abs(summe() - topf)).toBeLessThan(40); const x = w.vereine[letzter].finanzen!.tv!; expect(x).toMatchObject({ platz: 1, erwartet: 18 }); expect(festeEinnahmen(w, w.vereine[letzter]).tv).toBeGreaterThan(alt); expect(x.ist - x.soll).toBeGreaterThan(16 * x.stufe);
});
test('Ligastärke: gute Jahre im Europapokal erhöhen das Fernsehgeld eines Landes', () => {
  const w = welt(), s = w.spiele.find(s => s.liga === 'de1')!, e = (erg: [number, number], n: number) => { w.spiele = Array.from({ length: n }, (_, i) => ({ ...s, id: `e${i}`, liga: 'pokal-cl', erg })); ligastaerke(w); return w.wirtschaft!.laender.GER; };
  w.ligen.push({ id: 'xx1', name: 'X', land: 'ESP', stufe: 1, vereine: [] }); const sp = Object.values(w.vereine).find(v => v.id !== s.h && v.id !== s.a)!; e([1, 1], 4); expect(w.wirtschaft!.laender.GER.faktor).toBe(1);
  sp.liga = 'xx1'; w.spiele = [{ ...s, id: 'g', liga: 'pokal-cl', a: sp.id, erg: [5, 0] as [number, number] }, { ...s, id: 'h', liga: 'pokal-cl', a: sp.id, erg: [5, 0] as [number, number] }, { ...s, id: 'i', liga: 'pokal-cl', a: sp.id, erg: [5, 0] as [number, number] }]; ligastaerke(w); expect(w.wirtschaft!.laender.GER.faktor).toBeGreaterThan(w.wirtschaft!.laender.ESP.faktor);
});
test('Trikots: ein Star steigert den Verkauf und steht oben, Minderjährige werden nicht genannt', () => {
  const w = welt(), v = eigen(w), a = trikotverkauf(w, v); expect(a.faktor).toBe(1); expect(a.jahr).toBeGreaterThan(0); const star = kader(w, v.id).find(s => s.pos === 'ST')!; star.attr = star.attr.map(() => 97); const b = trikotverkauf(w, v); expect(b.jahr).toBeGreaterThan(a.jahr * 1.1); expect(b.liste[0].s.id).toBe(star.id);
  monatsbuchung(w); expect(v.finanzen!.buch.trikots).toBeGreaterThan(0); star.geb = '2010-01-01'; star.herkunft.staerke = 'bestätigt' as never; expect(trikotverkauf(w, v).liste.every(x => x.s.id !== star.id || x.s.geb < '2009')).toBe(true);
});
test('Kaderkosten: erst Verwarnung, dann Geldbuße, Transfersperre und in England Punktabzug', () => {
  const w = welt(), v = eigen(w), x = v.finanzen!; w.datum = '2027-06-30'; x.buch = { ...leeresBuch(), tv: 100e6, gehaelter: -130e6 }; expect(kaderkosten(w, v, true).quote).toBeCloseTo(1.3); pruefeKaderkosten(w, vorher(w)); expect(x.buch.strafen).toBe(0); expect(x.urteil).toBeUndefined();
  w.pokale = [{ ...(w.pokale ?? [])[0], id: 'cl', teilnehmer: [v.id] } as never]; x.buch = { ...leeresBuch(), tv: 100e6, gehaelter: -130e6 }; pruefeKaderkosten(w, vorher(w)); expect(x.buch.strafen).toBeLessThan(0); expect(x.urteil!.busse).toBe(-x.buch.strafen); expect(x.sperre).toBe('2027-12-31');
  const fremd = Object.values(w.spieler).find(s => s.verein && s.verein !== v.id && s.vertragBis > '2028-07-01')!; expect(hindernis(w, fremd, v.id)).toContain('Transfersperre'); const frei = Object.values(w.spieler).find(s => s.verein && s.verein !== v.id)!; frei.vertragBis = '2027-06-30'; expect(hindernis(w, frei, v.id) ?? '').not.toContain('Transfersperre');
  w.pokale = []; x.buch = { ...leeresBuch(), tv: 100e6, gehaelter: -130e6 }; pruefeKaderkosten(w, new Map([[v.id, 'en1']])); expect(x.vorgemerkt!.punkte).toBe(8); w.datum = '2027-07-01'; wirtschaftsstart(w, {}); expect(liga(w).strafen![v.id]).toBe(8); expect(x.vorgemerkt).toBeUndefined();
});
test('Kaderkosten: Verkäufe gleichen Käufe aus, nur der Rest zählt', () => {
  const w = welt(), v = eigen(w), x = v.finanzen!; x.jahre = []; const quote = (kaeufe: number, verkaeufe: number) => { x.buch = { ...leeresBuch(), tv: 100e6, gehaelter: -60e6, kaeufe: -kaeufe, verkaeufe }; return kaderkosten(w, v, true).quote; };
  expect(quote(50e6, 50e6)).toBeCloseTo(0.6); expect(quote(70e6, 50e6)).toBeCloseTo(0.8); expect(quote(0, 20e6)).toBeCloseTo(0.5);
});
test('Punktabzug steht in der Tabelle, ab April gilt er erst in der nächsten Saison', () => {
  const w = welt(), v = eigen(w); w.datum = '2026-11-02'; strafe(w, v, 9, 'Test'); const t = ligatabelle(liga(w), w.spiele), z = t.find(z => z.verein === v.id)!; expect(z).toMatchObject({ punkte: -9, abzug: 9 }); expect(t.at(-1)!.verein).toBe(v.id); expect(w.post[0].titel).toContain('9 Punkte');
  w.datum = '2027-04-10'; const a = Object.values(w.vereine).find(x => x.id !== v.id)!; strafe(w, a, 9, 'Test'); expect(liga(w).strafen![a.id]).toBeUndefined(); expect(a.finanzen!.vorgemerkt!.punkte).toBe(9); expect(ligatabelle(entpackeWelt(packeWelt(w)).ligen[0], w.spiele).find(z => z.verein === v.id)!.abzug).toBe(9);
});
test('Lizenz: wer das Geld nicht nachweist, bekommt Zeit und danach eine Strafe', () => {
  const w = welt(), v = eigen(w), x = v.finanzen!; w.datum = '2027-03-01'; lizenztag(w); expect(x.lizenz!.stand).toBe('ohne'); x.ruecklage = 0; v.konto = -v.einnahmen * 2; expect(reichweite(w, v)).toBeLessThan(0); lizenztag(w); expect(x.lizenz!.stand).toBe('bedingung'); expect(w.post[0].titel).toBe('Die Lizenz ist in Gefahr');
  setzeAmt(w, 'sportvorstand'); expect(() => aendereRahmen(w, true)).toThrow('Lizenzauflagen'); const b = structuredClone(w); w.datum = '2027-06-01'; lizenztag(w); expect(x.lizenz!.stand).toBe('verstoss'); expect(x.vorgemerkt!.punkte).toBe(3); eigen(b).konto = 5e8; b.datum = '2027-06-01'; lizenztag(b); expect(eigen(b).finanzen!.lizenz!.stand).toBe('auflagen'); expect(eigen(b).finanzen!.vorgemerkt).toBeUndefined();
});
test('Insolvenz: erst eine Warnung, dann Punktabzug, weniger Schulden und ein Umbau', () => {
  const w = welt(), v = eigen(w), x = v.finanzen!; w.datum = '2026-10-01'; x.ruecklage = 0; x.schulden = Math.round(v.einnahmen * 0.5); x.kredit = x.schulden; v.konto = -v.einnahmen; monatsbuchung(w); expect(w.post.some(p => p.titel === 'Uns droht die Insolvenz')).toBe(true); expect(liga(w).strafen).toBeUndefined(); const schuld = x.schulden;
  w.datum = '2026-11-01'; monatsbuchung(w); expect(liga(w).strafen![v.id]).toBe(9); expect(x.schulden).toBeLessThan(schuld * 0.5); expect(v.konto).toBeGreaterThanOrEqual(0); expect(v.weg!.umbau).toBeDefined(); expect(w.chronik![0].text).toContain('Insolvenz');
  const a = Object.values(w.vereine).find(y => y.id !== v.id)!; insolvenz(w, a); expect(kader(w, a.id).some(s => s.liste)).toBe(true);
});
test('Zwei Saisons laufen durch, die Finanzseite passt und alte Spielstände kommen ohne Angaben aus', () => {
  const w = welt('trainer'), lauf = (d: string) => { while (w.datum < d) { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); } }; w.vorstand!.vertrauen = 90; lauf('2027-07-03'); for (const v of Object.values(w.vereine)) { const x = v.finanzen!; delete x.tv; delete x.zug; delete x.jahre; delete x.lizenz; } lauf('2027-08-03');
  for (const v of Object.values(w.vereine)) if (v.finanzen!.tv) expect(v.finanzen!.tv.ist).toBeGreaterThan(0); if (w.verein) { const d = ansichten.finanzen(w)!; expect(d.kader.quote).toBeGreaterThan(0.2); expect(d.kader.quote).toBeLessThan(2); expect(d.trikots.liste.length).toBe(5); expect(d.fernsehen!.jahr).toBeGreaterThan(0); expect(Number.isFinite(d.reichweite)).toBe(true); }
});
