import { expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { alleSpieltage, hauptrunde, teilung } from '../src/kern/regeln.ts';
import { alleTabellen, entscheideRueckspiel, planeGruppen, planeRelegation, relegationssieger } from '../src/kern/relegation.ts';
import type { Startdaten, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { plusTage } from '../src/kern/datum.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten } from './hilfe.ts';

function land(l: string, anzahl: number[]): Startdaten {
  const teile = anzahl.map((n, i) => { const d = testdaten(n), k = 'xy'[i], um = (id: string) => id.replace('v', k); return { i, vereine: d.vereine.map(v => ({ ...v, id: um(v.id), liga: `${l}${i + 1}` })), spieler: d.spieler.map(s => ({ ...s, name: s.name.replaceAll('v', k), verein: um(s.verein) })) }; });
  return { ...testdaten(2), wettbewerbe: teile.map(t => ({ id: `${l}${t.i + 1}`, name: `${l} ${t.i + 1}`, land: l, stufe: t.i + 1 })), vereine: teile.flatMap(t => t.vereine), spieler: teile.flatMap(t => t.spieler) };
}
/** Ohne Pokale, damit nur die Ligaspiele gezählt werden. */
const welt = (d: Startdaten) => { const w = neueWelt(d, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: d.vereine[0].id, saat: 5 }); w.spiele = w.spiele.filter(s => !s.liga.startsWith('pokal-')); w.pokale = []; return w; };
/** Spielt eine Saison mit ausgelosten Ergebnissen, ohne die Spiele zu simulieren. */
function schnell(w: Welt, saat = 1) {
  const z = new Zufall(saat);
  while (w.datum < '2027-06-30') { for (const s of w.spiele) if (s.datum === w.datum && !s.erg) { s.erg = [z.zahl(0, 3), z.zahl(0, 2)]; entscheideRueckspiel(w, s, z); } w.datum = plusTage(w.datum, 1); planeGruppen(w); planeRelegation(w); }
  return w.spiele.filter(s => s.liga.startsWith('rel-'));
}
const teams = (l: Welt['spiele'], paar: string) => [...new Set(l.filter(s => s.paar === paar).flatMap(s => [s.h, s.a]))].sort();

test.each([['ENG', 8, ['A', 'B', 'C', 'D', 'F']], ['ESP', 6, ['A', 'B', 'F']], ['ITA', 10, ['A', 'B', 'C', 'D', 'F']], ['FRA', 5, ['A', 'B', 'F']]] as const)('Aufstiegsspiele in %s laufen vollständig ab', (l, spiele, paare) => {
  for (let saat = 1; saat < 6; saat++) {
    const w = welt(land(l, [10, 12])), rel = schnell(w, saat), t = alleTabellen(w), platz = (n: number) => t[`${l}2`][n - 1].verein, sieger = relegationssieger(w)[`${l}1`];
    expect(rel.every(s => s.erg)).toBe(true); expect([...new Set(rel.map(s => s.paar))].sort()).toEqual([...paare]);
    expect(rel.length).toBe({ ENG: 7, ESP: 6, ITA: 8, FRA: 4 }[l]); expect(teams(rel, 'F')).toContain(sieger);
    const direkt = [platz(1), platz(2)]; expect(rel.some(s => direkt.includes(s.h) || direkt.includes(s.a))).toBe(false);
    if (l === 'FRA') { expect(teams(rel, 'F')).toContain(t.FRA1[7].verein); expect(teams(rel, 'A')).toEqual([platz(4), platz(5)].sort()); }
    else { expect(t[`${l}2`].slice(2, spiele > 8 ? 8 : spiele).map(z => z.verein)).toContain(sieger); if (l !== 'ESP') { expect(teams(rel, 'A')).toEqual([platz(5), platz(8)].sort()); expect(teams(rel, 'C')).toContain(platz(3)); } else expect(teams(rel, 'A')).toEqual([platz(3), platz(6)].sort()); }
    // Wo der bessere Tabellenplatz zählt, gibt es kein Elfmeterschießen.
    if (l === 'ITA' || l === 'ESP') expect(rel.some(s => s.elfer)).toBe(false);
    for (const p of paare) { const x = rel.filter(s => s.paar === p); if (x.length === 2) expect([x[0].h, x[0].a]).toEqual([x[1].a, x[1].h]); }
  }
});
test.each([['SUI', 12, 38, [6, 6]], ['AUT', 12, 32, [6, 6]], ['GRE', 14, 36, [4, 4, 6]]] as const)('Gruppenphase in %s', (l, n, tage, gruppen) => {
  const w = welt(land(l, [n])), t = teilung(w.ligen[0])!, haupt = hauptrunde(t); expect(alleSpieltage(t)).toBe(tage); expect(w.spiele.length).toBe(haupt * n / 2);
  let vorher: string[] = []; while (w.spiele.some(s => s.tag === haupt && !s.erg)) { for (const s of w.spiele) if (s.datum === w.datum) s.erg = [w.datum.charCodeAt(9) % 3, s.h.charCodeAt(1) % 3]; w.datum = plusTage(w.datum, 1); }
  vorher = alleTabellen(w)[`${l}1`].map(z => z.verein); planeGruppen(w); const zahl = w.spiele.length; planeGruppen(w); expect(w.spiele.length).toBe(zahl);
  schnell(w); expect(w.spiele.every(s => s.erg)).toBe(true); expect(w.spiele.at(-1)!.datum <= '2027-05-31').toBe(true);
  const nachher = alleTabellen(w)[`${l}1`]; let ab = 0;
  for (const g of gruppen) { expect(nachher.slice(ab, ab + g).map(z => z.verein).sort()).toEqual(vorher.slice(ab, ab + g).sort()); for (const s of w.spiele.filter(s => s.tag > haupt)) { const v = vorher.slice(ab, ab + g); expect(v.includes(s.h)).toBe(v.includes(s.a)); } ab += g; }
  const a = ansichten.liga(w, {}); expect(a.tabelle.filter(z => z.gruppe).length).toBe(gruppen.length); expect(a.tabelle.some(z => z.zone)).toBe(false);
});
test.each([['ALB', 10], ['AND', 10], ['ARM', 12], ['BUL', 14], ['CYP', 14], ['CZE', 16], ['DEN', 12], ['EST', 10], ['FIN', 12], ['FRO', 10], ['GIB', 11], ['ISL', 12], ['KAZ', 16], ['MDA', 8], ['MLT', 12], ['POL', 18], ['ROU', 16], ['SCO', 12], ['TUR', 18], ['SMR', 15]] as const)('Saison in %s mit %i Vereinen geht auf', (l, n) => {
  const w = welt(land(l, [n])), t = teilung(w.ligen[0]); schnell(w); expect(w.spiele.every(s => s.erg)).toBe(true); expect(w.spiele.at(-1)!.datum <= '2027-06-16').toBe(true);
  const je = Object.fromEntries(w.ligen[0].vereine.map(v => [v, { h: 0, a: 0, tage: [] as string[] }])); for (const s of w.spiele) { je[s.h].h++; je[s.a].a++; je[s.h].tage.push(s.datum); je[s.a].tage.push(s.datum); }
  for (const x of Object.values(je)) { expect(new Set(x.tage).size).toBe(x.tage.length); expect(Math.abs(x.h - x.a)).toBeLessThanOrEqual(7); }
  const tab = alleTabellen(w)[`${l}1`], gruppen = t ? t.gruppen.map(g => g.plaetze) : [n]; let ab = 0; for (const g of gruppen) { expect(new Set(tab.slice(ab, ab + g).map(z => z.sp)).size).toBe(1); ab += g; }
  if (['EST', 'FIN', 'FRO', 'ISL', 'KAZ'].includes(l)) expect(w.spiele.some(s => s.datum > '2026-11-25' && s.datum < '2027-03-01')).toBe(false);
});
