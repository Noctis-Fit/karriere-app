import { expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { hindernis } from '../src/kern/markt.ts';
import { entscheideRueckspiel, planeRelegation, relegationssieger } from '../src/kern/relegation.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Modus, Startdaten, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { betreueZweite, partner, verschiebe, verschiebeGrund } from '../src/kern/zweite.ts';
import { testdaten } from './hilfe.ts';

/** Drei Ligen mit je acht Vereinen. In der dritten spielt z0 als zweite Mannschaft von x0. */
function dreiLigen(): Startdaten {
  const teile = ['x', 'y', 'z'].map((k, i) => { const d = testdaten(8), um = (id: string) => id.replace('v', k); return { d, i, vereine: d.vereine.map(v => ({ ...v, id: um(v.id), name: `${k}${v.name}`, liga: `de${i + 1}`, staerke: v.staerke - 8 - i * 6, ...(k === 'z' && v.id === 'v0' && { hauptverein: 'x0' }) })), spieler: d.spieler.map(s => ({ ...s, name: s.name.replaceAll('v', k), verein: um(s.verein) })) }; });
  return { ...teile[0].d, wettbewerbe: teile.map(t => ({ id: `de${t.i + 1}`, name: `Liga ${t.i + 1}`, land: 'GER', stufe: t.i + 1 })), vereine: teile.flatMap(t => t.vereine), spieler: teile.flatMap(t => t.spieler) };
}
const welt = (verein = 'y3', modus: Modus = 'trainer', saat = 3) => neueWelt(dreiLigen(), { id: 't', name: 'T', nutzer: 'Ich', modus, verein, saat });
function saison(w: Welt) { const s = w.saison; let rel: Welt['spiele'] = []; while (w.saison === s) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); if (w.datum.endsWith('-06-20')) rel = w.spiele.filter(x => x.liga.startsWith('rel-')); } return rel; }

test('Jeder Verein jeder Liga ist in beiden Modi spielbar', () => {
  const d = dreiLigen(); for (const v of d.vereine) for (const modus of ['trainer', 'sportdirektor'] as const) { const w = neueWelt(d, { id: 't', name: 'T', nutzer: 'Ich', modus, verein: v.id, saat: 1 }); expect(ansichten.kopf(w).liga).toBe(v.liga); expect(w.vereine[v.id].trainer === 'Ich').toBe(modus === 'trainer'); }
});
test('Drei Saisons mit Auf- und Abstieg, Relegation und gleich großen Ligen', () => {
  const w = welt(); let elfer = 0;
  for (let j = 0; j < 3; j++) {
    const vorher = Object.fromEntries(w.ligen.map(l => [l.id, [...l.vereine]])), rel = saison(w), a = w.archiv.at(-1)!;
    expect(rel.length).toBe(4); expect(rel.every(s => s.erg)).toBe(true); elfer += rel.filter(s => s.elfer).length;
    for (const l of w.ligen) { expect(l.vereine.length).toBe(8); for (const v of l.vereine) expect(w.vereine[v].liga).toBe(l.id); }
    // Erste zwei steigen direkt auf, z0 als zweite Mannschaft nie.
    const berechtigt = a.tabellen.de3.map(z => z.verein).filter(v => v !== 'z0'), hoch = w.ligen[1].vereine.filter(v => vorher.de3.includes(v));
    expect(hoch).toEqual(expect.arrayContaining(berechtigt.slice(0, 2))); expect(hoch).not.toContain('z0'); expect(hoch.length === 2 || (hoch.length === 3 && hoch.includes(berechtigt[2]))).toBe(true);
    expect(w.ligen[2].vereine).toContain('z0'); expect(w.spiele.filter(s => !s.liga.startsWith('pokal-')).length).toBe(3 * 56);
  }
}, 60000);
test('Relegation: Summe aus beiden Spielen entscheidet, bei Gleichstand das Elfmeterschießen', () => {
  const w = welt(); for (const s of w.spiele) s.erg = [+(s.h < s.a), +(s.h > s.a)]; w.datum = '2027-05-26'; planeRelegation(w);
  const [hin, rueck] = w.spiele.filter(s => s.liga === 'rel-de1'); expect([hin.h, hin.a]).toEqual([rueck.a, rueck.h]); expect(w.vereine[hin.h].liga).toBe('de1');
  hin.erg = [2, 0]; rueck.erg = [1, 0]; entscheideRueckspiel(w, rueck, new Zufall(1)); expect(rueck.elfer).toBeUndefined(); expect(relegationssieger(w).de1).toBe(hin.h);
  rueck.erg = [3, 0]; expect(relegationssieger(w).de1).toBe(rueck.h);
  rueck.erg = [2, 0]; for (let i = 1; i < 60; i++) { delete rueck.elfer; entscheideRueckspiel(w, rueck, new Zufall(i)); const [a, b] = rueck.elfer!; expect(a).not.toBe(b); expect(Math.max(a, b)).toBeLessThan(20); expect(relegationssieger(w).de1).toBe(a > b ? rueck.h : rueck.a); }
});
test('Zwischen erster und zweiter Mannschaft wird ohne Transfer gewechselt', () => {
  const w = welt('x0', 'sportdirektor'), s = kader(w, 'z0').find(x => x.pos === 'ST')!, konto = w.vereine.x0.konto;
  expect(partner(w, 'x0')).toBe('z0'); expect(partner(w, 'z0')).toBe('x0'); expect(partner(w, 'x1')).toBeNull();
  expect(hindernis(w, s, 'x0')).toContain('ohne Transfer'); expect(verschiebeGrund(w, s)).toBeNull();
  w.datum = '2026-10-10'; verschiebe(w, s); expect(s.verein).toBe('x0'); expect(w.wechsel.length).toBe(0); expect(w.vereine.x0.konto).toBe(konto); expect(w.vereine.z0.taktik.elf).not.toContain(s.id);
  expect(new Set(kader(w, 'x0').map(x => x.nr)).size).toBe(kader(w, 'x0').length); verschiebe(w, s); expect(s.verein).toBe('z0');
  expect(verschiebeGrund(w, kader(w, 'x1')[0])).toContain('keiner deiner Mannschaften');
  // Wer nur die zweite Mannschaft führt, bekommt keine Stammkräfte der ersten.
  const u = welt('z0'), k = kader(u, 'x0').sort((a, b) => b.attr[3] - a.attr[3]); expect(k.some(x => verschiebeGrund(u, x)?.includes('gebraucht'))).toBe(true);
});
test('KI-Vereine halten beide Mannschaften spielfähig', () => {
  const w = welt('y3'); for (let i = 0; i < 12; i++) betreueZweite(w);
  for (const v of ['x0', 'z0']) { const k = kader(w, v); expect(k.length).toBeGreaterThanOrEqual(18); expect(k.length).toBeLessThanOrEqual(36); expect(k.some(s => s.pos === 'TW')).toBe(true); }
});
test('Tabelle kennzeichnet Aufstieg, Relegation und Abstieg', () => {
  const l = ansichten.liga(welt(), { liga: 'de2' }).tabelle.map(z => z.zone); expect(l).toEqual(['auf', 'auf', 'relauf', null, null, 'relab', 'ab', 'ab']);
  const d3 = ansichten.liga(welt(), { liga: 'de3' }).tabelle; expect(d3.find(z => z.verein === 'z0')!.zone).toBeNull(); expect(d3.some(z => z.zone === 'ab')).toBe(false);
});
