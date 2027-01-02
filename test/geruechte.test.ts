import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { geruechtetag, klaere, streue } from '../src/kern/geruechte.ts';
import { vereinbare } from '../src/kern/markt.ts';
import { ergaenzeMedien, wuerfel } from '../src/kern/medien.ts';
import { HAEUSER, HAUSLISTE, hausVon, kontoname, kuerzel } from '../src/kern/medienhaeuser.ts';
import { AUSGANG, GERUECHTE, HAUSTON } from '../src/kern/meldungstexte.ts';
import { konto, kontoVon } from '../src/kern/netzbasis.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Beitrag, Haus, Welt } from '../src/kern/typen.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const klar = (w: Welt, tage = 30) => { w.datum = plusTage(w.datum, tage); klaere(w, wuerfel(w, 'test')); }, erster = (w: Welt) => w.medien!.beitraege.find(b => !b.netz)!;
const zweiLaender = () => { const d = testdaten(18); d.wettbewerbe.push({ id: 'es1', name: 'Zweite Testliga', land: 'ESP', stufe: 1 }); d.vereine.forEach((v, i) => { if (i >= 10) v.liga = 'es1'; }); return testwelt('sportdirektor', 7, d); };

test('Kürzel folgen dem Land des Nutzers, Ausland und Großes stehen auf dem Hauptkonto', () => {
  const w = zweiLaender(), folgt = (p: string) => w.medien!.netz!.folgt.includes(`meckerecke/p/${p}`); expect([kuerzel('ENG'), kuerzel('GER'), kuerzel('ESP')]).toEqual(['UK', 'DE', 'ES']);
  expect(kontoname(w, 'grashalm', 'v1')).toBe('Grashalm Sport DE'); expect(kontoname(w, 'grashalm', 'v12')).toBe('Grashalm Sport'); expect(kontoname(w, 'grashalm', 'v1', true)).toBe('Grashalm Sport'); expect(kontoname(w, 'wechselbude', 'v12')).toBe('Wechselbude DE'); expect(folgt('Grashalm Sport DE') && folgt('Konrad Koffer')).toBe(true);
  w.verein = 'v12'; ergaenzeMedien(w); expect(kontoname(w, 'grashalm', 'v12')).toBe('Grashalm Sport ES'); expect(kontoname(w, 'wechselbude')).toBe('Wechselbude ES'); expect(folgt('Wechselbude ES')).toBe(true); expect(folgt('Wechselbude DE')).toBe(false); expect(folgt('Grashalm Sport')).toBe(true);
  for (const h of HAUSLISTE) { const n = kontoname(w, h); expect(hausVon(n)).toBe(h); expect(konto(w, `p/${n}`)).toMatchObject({ art: 'presse', farbe: HAEUSER[h].farbe }); }
});
test('ältere Spielstände bekommen die neuen Konten, abbestellte kommen nicht zurück', () => {
  const w = testwelt(), n = w.medien!.netz!; delete n.land; n.folgt = ['linsensalat/p/Rasenreport', 'linsensalat/v/v0']; ergaenzeMedien(w); expect(n.folgt).toContain('linsensalat/p/Kreidestrich'); expect(n.folgt).not.toContain('linsensalat/p/Rasenreport'); n.folgt = n.folgt.filter(x => x !== 'linsensalat/p/Kreidestrich'); ergaenzeMedien(w); expect(n.folgt).not.toContain('linsensalat/p/Kreidestrich');
});
test('ein falsches Gerücht wird dementiert, gekennzeichnet und gezählt, ohne die Spielwelt zu ändern', () => {
  const w = testwelt(), s = kader(w, 'v3')[4], vorher = JSON.stringify(s), g = streue(w, wuerfel(w, 'a'), 'krawall', false, { art: 'einigung', spieler: s.id, verein: 'v3', ziel: 'v5' });
  const sicht = () => ansichten.netzprofil(w, 'meckerecke', 'p/Krawallkanal'); expect(sicht().beitraege[0].geruecht).toBe('offen'); klar(w); expect(g.ausgang).toBe('falsch'); expect(sicht().beitraege[0].geruecht).toBe('falsch'); expect(sicht().quote).toEqual([0, 1]);
  expect(erster(w)).toMatchObject({ art: 'spieler', spieler: s.id, zitat: { id: g.beitrag } }); expect(JSON.stringify(s)).toBe(vorher); expect(s.verein).toBe('v3');
});
test('ein richtiges Gerücht wird vom Verein bestätigt, auch eine Erfindung kann eintreffen', () => {
  for (const wahr of [true, false]) { const w = testwelt(), s = kader(w, 'v3')[4], fall = { art: 'einigung' as const, spieler: s.id, verein: 'v3', ziel: 'v5' }; if (wahr) vereinbare(w, s, 'v5', { abloese: 2e6, gehalt: 1e6, handgeld: 0, jahre: 3 }); const g = streue(w, wuerfel(w, 'a'), 'koffer', wahr, fall); if (!wahr) vereinbare(w, s, 'v5', { abloese: 2e6, gehalt: 1e6, handgeld: 0, jahre: 3 }); klar(w); expect(g.ausgang).toBe('wahr'); expect(erster(w)).toMatchObject({ art: 'verein', verein: 'v5' }); expect(erster(w).text).toMatch(/^Offiziell: .* 2 Mio\. €/); }
});
test('beendet ein Spieler die Karriere oder wechselt er woanders hin, bleibt kein offenes Gerücht', () => {
  const w = testwelt(), [a, b] = kader(w, 'v3').slice(4), z = wuerfel(w, 'a'), g = streue(w, z, 'kreidestrich', false, { art: 'unruhe', spieler: a.id, verein: 'v3' }), h = streue(w, z, 'kreidestrich', false, { art: 'einigung', spieler: b.id, verein: 'v3', ziel: 'v5' }); delete w.spieler[a.id]; vereinbare(w, b, 'v6', { abloese: 1e6, gehalt: 1e6, handgeld: 0, jahre: 2 }); const n = w.medien!.beitraege.length; klar(w, 1); expect([g.ausgang, h.ausgang]).toEqual(['falsch', 'falsch']); expect(w.medien!.beitraege.length).toBe(n);
});
test('Konrad Koffer liegt meistens richtig, Krawallkanal deutlich seltener', () => {
  const q: Partial<Record<Haus, [number, number]>> = {}; for (let saat = 1; saat <= 5; saat++) { const w = testwelt('sportdirektor', saat); w.jobs = []; for (let i = 0; i < 260; i++) { const l = kader(w, `v${1 + i % 17}`); l[i % l.length].zufrieden = 30; w.datum = plusTage(w.datum, 1); geruechtetag(w); } for (const [h, [a, b]] of Object.entries(w.medien!.quoten!) as [Haus, [number, number]][]) { const x = q[h] ??= [0, 0]; x[0] += a; x[1] += b; } }
  const teil = (h: Haus) => q[h]![0] / (q[h]![0] + q[h]![1]); expect(q.krawall![0]).toBeGreaterThan(0); expect(teil('koffer')).toBeGreaterThan(0.75); expect(teil('krawall')).toBeLessThan(0.6);
});
test('eine Saison: alle Häuser, Trainer, Mitarbeiter, Spieler, Vereine und Fans veröffentlichen, Texte sind vollständig', () => {
  for (const modus of ['sportdirektor', 'trainer'] as const) {
    const w = testwelt(modus, 4), alle = new Map<number, Beitrag>(); for (let i = 0; i < 40; i++) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); for (const b of w.medien!.beitraege) alle.set(b.id, b); }
    const l = [...alle.values()], konten = new Set(l.map(kontoVon)); for (const h of HAUSLISTE) expect(konten.has(`p/${kontoname(w, h)}`), h).toBe(true); for (const art of ['trainer', 'vorstand', 'spieler', 'verein', 'fan'] as const) expect(l.some(b => b.art === art), art).toBe(true);
    expect(l.some(b => b.art !== 'ich' && kontoVon(b) === 'p/Ich')).toBe(false); expect(l.filter(b => /[{}]|undefined|null|NaN/.test(b.text + b.name + b.kommentare.map(k => k.text + k.name).join())).map(b => b.text)).toEqual([]); expect(l.filter(b => b.text.length > 280).map(b => b.text)).toEqual([]);
    for (const b of l.filter(b => b.art === 'trainer').slice(-5)) expect(konto(w, kontoVon(b))?.name).toBe(b.name.split(', ')[0]); expect(l.filter(b => b.umfrage).every(b => b.umfrage!.stimmen.reduce((a, x) => a + x, 0) === 100)).toBe(true); expect(w.medien!.geruechte!.length).toBeLessThan(60);
  }
});
test('Gerüchtetexte nutzen nur bekannte Platzhalter', () => { for (const t of [...Object.values(GERUECHTE), ...Object.values(AUSGANG), ...Object.values(HAUSTON).flatMap(x => Object.values(x!))].flat()) expect(t.replace(/\{[svztnx]\}/g, '')).not.toMatch(/[{}]/); });
