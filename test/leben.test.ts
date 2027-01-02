import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { alter, plusTage } from '../src/kern/datum.ts';
import { enthuelle, privatpost, skandaltag, zeitraum } from '../src/kern/leben.ts';
import { FANLEBEN, LEBEN, MITSPIELER, PRIVATECHO, SKANDALCLIP, SKANDALE, SKANDALECHO, SKANDALVEREIN, VEREINSURLAUB, type Skandalart, type Zeitraum } from '../src/kern/lebenstexte.ts';
import { wuerfel } from '../src/kern/medien.ts';
import { IN_3D } from '../src/kern/motive.ts';
import { eigeneMotive } from '../src/kern/netz.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Beitrag, Motiv, Skandal, Welt } from '../src/kern/typen.ts';
import { leute } from '../src/netzansichten.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 120000 });
const texte = (b: Beitrag) => b.text + b.name + b.kommentare.map(k => k.text + k.name).join(), kaputt = (b: Beitrag) => b.text.length > 280 || /[{}]|undefined|null|NaN/.test(texte(b)), PRIVAT = new Set<Motiv>(['strand', 'pool', 'berge', 'schnee', 'flug', 'stadt', 'cafe', 'kueche', 'grill', 'zocken', 'hund', 'golf', 'fitness', 'nacht', 'auto']);
/** Spielt eine Saison und sammelt alle Beiträge samt dem Zeitraum des Vereins */
function saison(w: Welt, wochen: number, jeden?: () => void) {
  const alle = new Map<number, Beitrag>(), skandale = new Map<number, Skandal>(), zeiten = new Map<string, Set<string>>(); for (let i = 0; i < wochen * 7; i++) { jeden?.(); weiter(w, 'tag'); if (eigenesSpielHeute(w)) spieleDesTages(w); for (const b of w.medien!.beitraege) alle.set(b.id, b); for (const k of w.medien!.skandale ?? []) skandale.set(k.id, k); const z = zeitraum(w, w.verein) ?? 'spiel'; (zeiten.get(z) ?? zeiten.set(z, new Set()).get(z)!).add(w.datum); }
  return { alle: [...alle.values()], skandale: [...skandale.values()], zeiten };
}
test('eine Saison: Vorbereitung, Alltag, Winterurlaub, Sommerurlaub, dazu ab und zu ein Skandal', () => {
  const w = testwelt('sportdirektor', 4), { alle, skandale, zeiten } = saison(w, 51), bilder = (m: Motiv) => alle.filter(b => b.art === 'spieler' && b.motive?.includes(m));
  expect([...zeiten.keys()].sort()).toEqual(expect.arrayContaining(['alltag', 'lager', 'sommer', 'winter'])); expect(bilder('strand').length).toBeGreaterThan(3); expect(bilder('lager').length).toBeGreaterThan(1); expect(bilder('schnee').every(b => /-(12|01)-/.test(b.datum))).toBe(true);
  const leben = alle.filter(b => b.art === 'spieler' && b.motive?.some(m => PRIVAT.has(m))); expect(leben.length).toBeGreaterThan(80); expect(leben.length).toBeLessThan(400);
  expect(skandale.length).toBeGreaterThan(3); expect(skandale.length).toBeLessThan(20); expect(alle.filter(kaputt)).toEqual([]);
  const tage = skandale.map(k => k.datum).sort(); for (let i = 1; i < tage.length; i++) expect(plusTage(tage[i - 1], 16) <= tage[i]).toBe(true);
});
test('echte Minderjährige zeigen nichts Privates und haben keine Skandale', () => {
  const w = testwelt('sportdirektor', 4), { alle, skandale } = saison(w, 26, () => { for (const s of Object.values(w.spieler)) { s.geb = '2010-08-01'; s.herkunft.staerke = 'geschätzt'; } });
  expect(skandale).toEqual([]); expect(alle.filter(b => b.art === 'spieler' && b.motive?.some(m => PRIVAT.has(m)))).toEqual([]);
  // In Bildern stehen sie nur als neutrale Figur, etwa beim Torjubel.
  const s = kader(w, 'v0')[3]; s.aussehen = { haut: 2 } as never; const b = w.medien!.beitraege[0]; Object.assign(b, { netz: 'linsensalat', form: 'foto', art: 'presse', name: 'Kreidestrich', spieler: s.id, verein: 'v0', motive: ['jubel'] }); const l = leute(w, b); expect(l.length).toBe(1); expect(l[0].id).toBe(`neutral/${s.id}`); expect(l[0].aussehen).toBeUndefined();
});
test('harte Geschichten treffen nur erfundene Spieler', () => {
  const w = testwelt('sportdirektor', 2), hart = (Object.keys(SKANDALE) as Skandalart[]).filter(a => SKANDALE[a].hart); for (const s of Object.values(w.spieler)) s.herkunft.staerke = 'geschätzt'; let n = 0;
  for (let i = 0; i < 900; i++) { w.datum = plusTage('2026-09-01', i % 60); w.medien!.nr++; w.medien!.skandale = []; skandaltag(w); for (const k of w.medien!.skandale) { n++; expect(hart).not.toContain(k.art); expect(alter(w.spieler[k.spieler].geb, w.datum)).toBeGreaterThanOrEqual(18); } } expect(n).toBeGreaterThan(5);
});
test('Skandal im eigenen Verein: Bericht mit Bild, Frage an den Nutzer, dann Entschuldigung oder Richtigstellung', () => {
  for (const wahr of [true, false]) {
    const w = testwelt(), s = kader(w, 'v0').find(s => alter(s.geb, w.datum) >= 20)!; w.medien!.fragen = []; const k = enthuelle(w, wuerfel(w, 'x'), s, 'verschlafen', wahr), b = w.medien!.beitraege.find(b => b.id === k.beitrag)!; expect(b.motive).toEqual(['stadt']); expect(w.medien!.fragen[0]).toMatchObject({ art: 'disziplin', spieler: s.id });
    for (let i = 0; i < 8; i++) { w.datum = plusTage(w.datum, 1); skandaltag(w); } expect(k.stufe).toBe(3); const ende = w.medien!.beitraege.find(x => x.zitat?.id === b.id && x.art === (wahr ? 'spieler' : 'presse'))!; expect(ende).toBeTruthy(); expect(kaputt(ende)).toBe(false); if (wahr) expect(ende.name).toBe(s.name); else expect(ende.name).toBe(b.name);
  }
});
test('Ansichten nennen die Personen im Bild und den Ort', () => {
  const w = testwelt(), s = kader(w, 'v0').find(s => alter(s.geb, w.datum) >= 20)!; let b: Beitrag; do { w.medien!.nr++; b = privatpost(w, wuerfel(w, 'y'), s, 'sommer'); } while (b.netz !== 'linsensalat' || b.form === 'story'); const x = ansichten.netz(w, 'linsensalat').fuerDich.find(x => x.id === b.id)!; expect(x.leute[0]).toMatchObject({ id: s.id, name: s.name }); expect(x.leute.length).toBe(4); expect(x.ort).toBeTruthy(); expect(ansichten.netzwahl(w, 'linsensalat').ich[0].id).toBe('ich'); expect(ansichten.netzwahl(w, 'linsensalat').figuren[s.id].id).toBe(s.id);
});
test('eigene Urlaubsbilder nur in der Pause, nie Paparazzi-Motive', () => {
  const w = testwelt(); w.datum = '2026-07-03'; expect(eigeneMotive(w)).toContain('strand'); expect(eigeneMotive(w)).not.toContain('schnee'); w.datum = '2026-10-07'; const m = eigeneMotive(w); expect(m).not.toContain('strand'); expect(m).toContain('hund'); expect(m).not.toContain('nacht'); expect(m).not.toContain('auto'); w.verein = ''; expect(() => eigeneMotive(w)).not.toThrow();
});
test('Texte sind kurz, nutzen bekannte Platzhalter und jedes private Motiv gibt es in 3D', () => {
  const l = [...(Object.keys(LEBEN) as Zeitraum[]).flatMap(z => [LEBEN[z].worte, ...Object.values(LEBEN[z].szenen).map(x => x.texte)]), ...Object.values(MITSPIELER), PRIVATECHO, ...Object.values(VEREINSURLAUB), FANLEBEN.map(x => x.text), ...Object.values(SKANDALE).flatMap(x => [x.enthuellung, x.gestaendnis, [x.klarstellung, x.frage]]), SKANDALCLIP, SKANDALECHO, ...Object.values(SKANDALVEREIN)].flat(); for (const t of l) { expect(t!.length).toBeLessThan(200); expect(t!.replace(/\{[sv]\}/g, '')).not.toMatch(/[{}]/); }
  for (const z of Object.keys(LEBEN) as Zeitraum[]) for (const m of Object.keys(LEBEN[z].gewicht) as Motiv[]) { expect(IN_3D.has(m)).toBe(true); expect(LEBEN[z].szenen[m]?.texte.length).toBeGreaterThan(0); }
});
