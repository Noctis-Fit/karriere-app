import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { beginne, fehdentag, laufend, misch } from '../src/kern/fehden.ts';
import { DREHBUCH, EINMISCHUNG, FEHDENECHO, REAKTIONSVIDEO, VERPUFFT } from '../src/kern/fehdentexte.ts';
import { wuerfel } from '../src/kern/medien.ts';
import { handle } from '../src/kern/netz.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Beitrag, Fehde, Fehdenart, Partei, Welt } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const trainer = (i: number): Partei => ({ art: 'trainer', name: `Trainer ${i}, Trainer Verein ${i}`, verein: `v${i}` }), spieler = (w: Welt, v: string): Partei => { const s = kader(w, v)[6]; return { art: 'spieler', name: s.name, spieler: s.id, verein: v }; };
const streit = (w: Welt, art: Fehdenart, a: Partei, b: Partei) => beginne(w, wuerfel(w, 'test'), art, a, b), zu = (w: Welt, f: Fehde) => w.medien!.beitraege.filter(b => b.fehde === f.id), ich = (w: Welt): Partei => ({ art: 'ich', name: w.nutzer, verein: w.verein });
const laufe = (w: Welt, f: Fehde) => { for (let i = 0; i < 25 && !f.ende; i++) { w.datum = plusTage(w.datum, 1); fehdentag(w); } };

test('ein Streit geht hin und her, zitiert den Gegner und endet', () => {
  const w = testwelt(), f = streit(w, 'trainer', trainer(3), trainer(5)); expect(ansichten.netz(w, 'meckerecke').beef[0]).toMatchObject({ titel: 'Zoff nach dem Spiel', gewaehlt: null }); laufe(w, f); expect(f.ende).toBeTruthy();
  const worte = zu(w, f).filter(b => b.art === 'trainer').reverse(); expect(worte.length).toBeGreaterThan(1); expect(worte[0].name).toContain('Trainer 3'); expect(worte[1]).toMatchObject({ name: 'Trainer 5, Trainer Verein 5', zitat: { id: worte[0].id } }); expect(new Set(worte.map(b => b.text)).size).toBe(worte.length); expect(laufend(w)).not.toContain(f);
});
test('Partei ergreifen: eigener Spieler freut sich, gegen die eigenen Leute kostet es, nur einmal', () => {
  const w = testwelt(), a = spieler(w, 'v0'), s = w.spieler[a.spieler!]; s.zufrieden = 60; const f = streit(w, 'spieler', a, spieler(w, 'v4')), vorher = w.medien!.stimmung; expect(handle(w, { art: 'fehde', id: f.id, was: 'a' })).toContain('Unterstützung'); expect(s.zufrieden).toBeGreaterThan(63); expect(w.medien!.stimmung).toBeGreaterThan(vorher); expect(() => misch(w, f.id, 'b')).toThrow('schon geäußert'); expect(zu(w, f).some(b => b.art === 'ich')).toBe(true); expect(w.medien!.eigene).toEqual([]);
  const x = testwelt(), b = spieler(x, 'v0'); x.spieler[b.spieler!].zufrieden = 60; expect(misch(x, streit(x, 'spieler', b, spieler(x, 'v4')).id, 'b')).toContain('schlecht an'); expect(x.spieler[b.spieler!].zufrieden).toBeLessThan(56);
});
test('Schlichten kann gelingen oder scheitern, Öl ins Feuer verlängert und bringt Follower', () => {
  let gut = 0; for (let i = 0; i < 40; i++) { const w = testwelt('sportdirektor', i + 1), f = streit(w, 'fans', { art: 'fan', name: 'Fanlager Verein 3', verein: 'v3' }, { art: 'fan', name: 'Fanlager Verein 4', verein: 'v4' }); misch(w, f.id, 'schlichten'); if (f.ende === 'versöhnt') gut++; else expect(f.ende).toBeUndefined(); } expect(gut).toBeGreaterThan(8); expect(gut).toBeLessThan(36);
  const w = testwelt(), f = streit(w, 'trainer', trainer(3), trainer(5)), h = f.hitze, n = w.medien!.netz!.ich.meckerecke, v = w.vorstand!.vertrauen; misch(w, f.id, 'oel'); expect(f.hitze).toBeGreaterThan(h); expect(w.medien!.netz!.ich.meckerecke).toBeGreaterThan(n); expect(w.vorstand!.vertrauen).toBeLessThan(v);
});
test('gegen den Nutzer: niemand antwortet für ihn, Kontern hält den Streit am Laufen', () => {
  const w = testwelt(), f = streit(w, 'nutzer', trainer(3), ich(w)); expect(w.medien!.netz!.hinweise[0].text).toContain('legt sich mit dir an'); expect(() => misch(w, f.id, 'a')).toThrow('geht hier nicht'); laufe(w, f); expect(f.ende).toBe('verpufft'); expect(zu(w, f).some(b => b.art === 'ich')).toBe(false);
  const x = testwelt(), g = streit(x, 'nutzer', trainer(3), ich(x)); misch(x, g.id, 'b'); laufe(x, g); expect(g.ende).toBeTruthy(); expect(zu(x, g).filter(b => b.art === 'ich').length).toBe(1); expect(zu(x, g).filter(b => b.art === 'trainer').length).toBeGreaterThan(1);
});
test('entlassene Trainer, verkaufte Spieler und ein Vereinswechsel beenden den Streit still', () => {
  const w = testwelt(), f = streit(w, 'trainer', trainer(3), trainer(5)), g = streit(w, 'nutzer', trainer(4), ich(w)), n = zu(w, f).length; w.vereine.v5.trainer = 'Neu'; w.verein = 'v9'; laufe(w, f); laufe(w, g); expect([f.ende, g.ende]).toEqual(['verpufft', 'verpufft']); expect(zu(w, f).length).toBe(n); w.verein = ''; expect(() => ansichten.netz(w, 'meckerecke')).not.toThrow();
});
test('über eine Saison gibt es ab und zu Beef aus verschiedenen Anlässen, nie zwei zugleich, ohne Markierung im Beitrag', () => {
  const w = testwelt('sportdirektor', 4), arten = new Map<number, Fehdenart>(), alle = new Map<number, Beitrag>(); for (let i = 0; i < 44; i++) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); expect(laufend(w).length).toBeLessThanOrEqual(1); for (const f of w.medien!.fehden ?? []) arten.set(f.id, f.art); for (const b of w.medien!.beitraege) if (b.fehde) alle.set(b.id, b); }
  expect(arten.size).toBeGreaterThan(6); expect(arten.size).toBeLessThan(26); expect(new Set(arten.values()).size).toBeGreaterThanOrEqual(4); expect([...alle.values()].filter(b => /beef/i.test(b.text))).toEqual([]); expect([...alle.values()].filter(b => b.text.length > 280 || /[{}]|undefined|null|NaN/.test(b.text + b.name + b.kommentare.map(k => k.text).join()))).toEqual([]); expect(w.medien!.fehden!.length).toBeLessThanOrEqual(14);
});
test('Streittexte nutzen nur bekannte Platzhalter', () => { for (const t of [...Object.values(DREHBUCH).flatMap(d => [d.auftakt, d.antwort, d.nachlegen, d.konter, d.friedenA, d.friedenB]), FEHDENECHO, VERPUFFT, REAKTIONSVIDEO, ...Object.values(EINMISCHUNG)].flat()) expect(t.replace(/\{[abvwenx]\}/g, '')).not.toMatch(/[{}]/); });
test('echte Minderjährige geraten nie in einen Streit', () => {
  const w = testwelt('sportdirektor', 4); for (let i = 0; i < 20; i++) { for (const s of Object.values(w.spieler)) { s.geb = '2010-08-01'; s.herkunft.staerke = 'geschätzt'; } weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); }
  expect(w.medien!.fehden!.length).toBeGreaterThan(2); expect(w.medien!.fehden!.flatMap(f => [f.a, f.b]).filter(p => p.spieler)).toEqual([]);
});
