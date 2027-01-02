import { expect, test, vi } from 'vitest';
import { ansichten, spielbild } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { beginne, fehdentag } from '../src/kern/fehden.ts';
import { DREHBUCH, FAZIT } from '../src/kern/fehdentexte.ts';
import { geruechtetag, klaere, streue } from '../src/kern/geruechte.ts';
import { wuerfel } from '../src/kern/medien.ts';
import { konto, kontoVon } from '../src/kern/netzbasis.ts';
import { analysiere, besetzung, kommentiere } from '../src/kern/grashalm.ts';
import { TUERSPALT, HUBERT, GRASHALMTEAM } from '../src/kern/grashalmteam.ts';
import { ANALYSE, EXPERTEN, HOTTAKES, REPORTERTON, STIMMEN, TICKER, VEREINSNEWS, VORSCHAU } from '../src/kern/grashalmtexte.ts';
import { berechneKomplett, neuePartie, schritt } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Beitrag, Spiel, Welt } from '../src/kern/typen.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
/** Testliga mit den Kennungen der Vereine, über die eigene Reporter berichten */
const welt = (ich = 'schalke', saat = 7, land = 'GER') => { const d = testdaten(), um: Record<string, string> = { v1: 'bayern', v3: 'dortmund', v5: 'koeln', v7: 'leipzig', v9: 'schalke' }; d.wettbewerbe[0].land = land; for (const v of d.vereine) v.id = um[v.id] ?? v.id; for (const s of d.spieler) s.verein = um[s.verein] ?? s.verein; const i = d.vereine.findIndex(v => v.id === ich); d.vereine.unshift(...d.vereine.splice(i, 1)); return testwelt('sportdirektor', saat, d); };
const kaputt = (t: string) => /[{}]|undefined|null|NaN/.test(t);

test('alle zwanzig Mitarbeiter haben ein eigenes Konto und lassen sich finden', () => {
  const w = welt(); expect(GRASHALMTEAM.length).toBe(20);
  for (const m of GRASHALMTEAM) { expect(konto(w, `p/${m.name}`)).toMatchObject({ name: m.name, art: 'presse', verifiziert: true }); expect(ansichten.netzsuche(w, 'meckerecke', m.name).konten.map(k => k.name)).toContain(m.name); expect(ansichten.netzprofil(w, 'meckerecke', `p/${m.name}`).quote).toEqual(m.rolle === 'reporter' ? [0, 0] : null); }
  const f = w.medien!.netz!.folgt; expect(f).toContain(`meckerecke/p/${TUERSPALT}`); expect(f).toContain('meckerecke/p/Ulf Zaunpfahl'); expect(f).not.toContain('meckerecke/p/Resi Radieschen');
});
test('Schwerpunkte: Premier League, LaLiga und Ligue 1, Bayern', () => {
  const alle = (w: Welt) => w.spiele.filter(s => s.liga === 'de1').map(s => [s, besetzung(w, s)] as const); for (const [, r] of alle(welt('schalke', 7, 'ENG'))) expect(r).toEqual({ kommentar: 'Jonte Querlatte', experte: 'Piet Pudelmütze' });
  for (const land of ['ESP', 'FRA']) for (const [, r] of alle(welt('schalke', 7, land))) expect(r).toEqual({ kommentar: 'Kasimir Konfetti', experte: 'Kasimir Konfetti' });
  const de = alle(welt()), gugelhupf = (x: typeof de) => x.filter(([, r]) => r.experte === 'Gustav Gugelhupf').length / x.length, bayern = ([s]: typeof de[0]) => s.h === 'bayern' || s.a === 'bayern'; expect(gugelhupf(de.filter(bayern))).toBeGreaterThan(0.5); expect(gugelhupf(de.filter(x => !bayern(x)))).toBeLessThan(0.3);
  expect(new Set(de.flatMap(([, r]) => [r.kommentar, r.experte]))).toEqual(new Set(GRASHALMTEAM.filter(m => m.rolle !== 'reporter' && !['Jonte Querlatte', 'Piet Pudelmütze', 'Kasimir Konfetti'].includes(m.name)).map(m => m.name)));
});
test('Stimmen im Live-Ticker: passend zum Stand, bei jedem Aufruf gleich, ohne Einfluss auf das Spiel', () => {
  const w = welt(), spiele = w.spiele.filter(s => s.h === 'schalke' || s.a === 'schalke').slice(0, 12);
  for (const s of spiele) {
    vorDemSpiel(w, s); const p = neuePartie(w, s), stueck: ReturnType<typeof kommentiere> = []; let n = 0; const nimm = () => { const b = spielbild(w, p, n); stueck.push(...b.ereignisse); n = b.anzahl; }; nimm(); while (schritt(w, p)) nimm(); nimm();
    const ganz = kommentiere(w, s, p.ereignisse); expect(stueck).toEqual(ganz); expect(p.ereignisse.some(e => e.stimme)).toBe(false); expect(p.ereignisse).toEqual(berechneKomplett(w, s).ereignisse);
    for (const e of ganz) { if (['anstoss', 'tor', 'halbzeit', 'ende'].includes(e.art)) expect(e.stimme).toBeTruthy(); if (e.stimme) expect(kaputt(e.stimme.text), e.stimme.text).toBe(false); }
    const ende = ganz.at(-1)!.stimme!.text.match(/\d+:\d+/)?.[0]; if (ende) expect(ende).toBe(p.tore.join(':'));
  }
});
test('nach dem eigenen Spiel bleiben Stimmen und Analyse im Bericht und die Analyse steht auf Meckerecke', () => {
  const w = welt(), s = w.spiele.find(s => s.h === 'schalke' || s.a === 'schalke')!; w.datum = s.datum; vorDemSpiel(w, s); uebernimm(w, s, berechneKomplett(w, s)); const b = ansichten.bericht(w, s.id); expect(b.ereignisse.some(e => e.stimme)).toBe(true); expect(b.reportage!.analyse!.name).toBe(b.reportage!.experte); expect(w.medien!.beitraege.some(x => x.text === b.reportage!.analyse!.text && x.name === b.reportage!.experte)).toBe(true);
  const mit = (erg: [number, number], elfer?: [number, number]) => analysiere(w, { ...s, id: 'x', reportage: undefined, werte: undefined, erg, elfer } as Spiel).text; expect(mit([0, 3])).toContain('3:0'); expect(mit([1, 1], [3, 4])).toMatch(/Elfmeterschießen/);
});
test('Reporter bleiben bei Gerüchten in ihren Vereinen, ihre Trefferquote wird gezählt', () => {
  const von = new Map<string, Set<string>>(); let gezaehlt = 0; for (let saat = 1; saat <= 6; saat++) { const w = welt('v0', saat); w.jobs = []; for (let i = 0; i < 300; i++) { w.datum = plusTage(w.datum, 1); geruechtetag(w); for (const g of w.medien!.geruechte ?? []) if (g.von) von.set(g.von, new Set([...von.get(g.von) ?? [], ...(g.ziel && ['koeln', 'dortmund', 'bayern', 'leipzig', 'schalke'].includes(g.ziel) ? [g.ziel] : []), g.verein!])); } gezaehlt += (w.medien!.quoten![TUERSPALT] ?? [0, 0]).reduce((a, x) => a + x, 0); }
  expect(von.size).toBeGreaterThanOrEqual(4); for (const m of GRASHALMTEAM) if (m.vereine && von.has(m.name)) expect([...von.get(m.name)!].some(v => m.vereine!.includes(v)), m.name).toBe(true); expect(gezaehlt).toBeGreaterThan(2);
});
test('Türspalt gegen Koffer: Wer falschlag, räumt es ein', () => {
  for (const wahr of [true, false]) { const w = welt(), z = wuerfel(w, 't'), s = kader(w, 'v2')[5], g = streue(w, z, 'koffer', wahr, { art: 'einigung', spieler: s.id, verein: 'v2', ziel: 'v4' }), f = beginne(w, z, 'transfernews', { art: 'presse', name: TUERSPALT, haus: 'grashalm' }, { art: 'presse', name: 'Konrad Koffer', haus: 'koffer' }, s.name); f.geruecht = g.id;
    expect(kontoVon(w.medien!.beitraege[0])).toBe(`p/${TUERSPALT}`); expect(ansichten.netz(w, 'meckerecke').beef[0]).toMatchObject({ a: { name: TUERSPALT }, b: { name: 'Konrad Koffer' } }); w.datum = plusTage(w.datum, 20); klaere(w, z); fehdentag(w); const l = w.medien!.beitraege.filter(b => b.fehde === f.id); expect(f.ende).toBe('versöhnt'); expect(l[0].name).toBe(wahr ? TUERSPALT : 'Konrad Koffer'); fehdentag(w); expect(w.medien!.beitraege.filter(b => b.fehde === f.id).length).toBe(l.length); }
});
test('eine Saison: Reporter, Kommentatoren und Experten melden sich, Texte sind vollständig', () => {
  const namen = new Set<string>(), beef = new Set<number>(); for (const saat of [4, 5, 6, 7, 8, 9, 10, 11, 12]) { const w = welt('schalke', saat), alle = new Map<number, Beitrag>(); for (let i = 0; i < 42; i++) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); for (const b of w.medien!.beitraege) alle.set(b.id, b); for (const f of w.medien!.fehden ?? []) if (f.art === 'transfernews') beef.add(f.id * 10 + saat); }
    const l = [...alle.values()].filter(b => GRASHALMTEAM.some(m => m.name === b.name)); for (const b of l) namen.add(b.name); expect(l.filter(b => kaputt(b.text) || b.text.length > 280).map(b => b.text)).toEqual([]); }
  for (const m of GRASHALMTEAM.filter(m => m.rolle === 'reporter')) expect(namen, m.name).toContain(m.name); expect(namen.size).toBeGreaterThan(14); expect(beef.size).toBeGreaterThan(0); expect(beef.size).toBeLessThan(27);
});
test('Hubert Hitzkopf: viele steile Thesen, aufgebrachte Fans, Rückblick auf Tipps und Widerspruch', () => {
  const alle = new Map<string, Beitrag>(); let streit = 0; for (const saat of [4, 5]) { const w = welt('schalke', saat), da = new Set<number>(); for (let i = 0; i < 42; i++) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); for (const b of w.medien!.beitraege) if (b.name === HUBERT) alle.set(`${saat}/${b.id}`, b); for (const f of w.medien!.fehden ?? []) if (f.art === 'hottake') da.add(f.id); } streit += da.size; }
  const l = [...alle.values()], anteil = (k: keyof typeof HOTTAKES) => l.filter(b => HOTTAKES[k].some(t => new RegExp(`^${t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w\}/g, '.+')}$`).test(b.text))); expect(l.length).toBeGreaterThan(60); expect(l.filter(b => kaputt(b.text) || b.text.length > 280).map(b => b.text)).toEqual([]);
  expect((Object.keys(HOTTAKES) as (keyof typeof HOTTAKES)[]).filter(k => anteil(k).length).length).toBeGreaterThanOrEqual(8); for (const b of [...anteil('recht'), ...anteil('falsch')]) expect(b.zitat?.name).toBe(HUBERT); expect(l.filter(b => b.umfrage).every(b => b.umfrage!.stimmen.reduce((a, x) => a + x, 0) === 100)).toBe(true); expect(streit).toBeGreaterThan(0); expect(streit).toBeLessThan(12); if (process.env.ZEIG) console.log(streit, l.length, l.slice(0, 90).map(b => `${b.datum} ${b.text}`).join('\n'));
});
test('Texte nutzen nur bekannte Platzhalter', () => { for (const t of [REPORTERTON, VEREINSNEWS, VORSCHAU, TICKER, ANALYSE, EXPERTEN, HOTTAKES, FAZIT, DREHBUCH.hottake, ...Object.values(STIMMEN), DREHBUCH.transfernews].flatMap(x => Object.values(x)).flat() as string[]) expect(t.replace(/\{[vghaexsnztb]\}/g, '')).not.toMatch(/[{}]/); });
