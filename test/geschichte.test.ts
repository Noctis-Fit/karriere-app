import { beforeAll, expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { wechsleImSpeicher } from '../src/kern/aufstellung.ts';
import { waehle } from '../src/kern/ehrungen.ts';
import { ergaenzeGeschichte, grosserTitel, merkeLaufbahn, saisonsVon, spielertitel, trainerbilanz } from '../src/kern/geschichte.ts';
import { merkeStand, saisoneintraege } from '../src/kern/saisonwerte.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Spiel, Spieler, Welt } from '../src/kern/typen.ts';
import { liesZeilen, schreibeZeilen } from '../src/speicher/packen.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 120000, hookTimeout: 180000 }); // Ganze Saisons
/** Kleine Liga mit zwei echten Derbypartnern, damit drei Saisons schnell gerechnet sind */
function daten() { const d = testdaten(8), um: Record<string, string> = { v0: 'dortmund', v3: 'schalke' }; for (const v of d.vereine) v.id = um[v.id] ?? v.id; for (const s of d.spieler) s.verein = um[s.verein] ?? s.verein; return d; }
function saison(w: Welt, vorEnde?: () => void) {
  const s = w.saison;
  while (w.saison === s) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } if (w.datum.endsWith('-06-30')) vorEnde?.(); weiter(w, 'tag'); }
}
let w: Welt; const jahre: { tore: number; spiele: Spiel[] }[] = [];
beforeAll(() => { w = testwelt('sportdirektor', 7, daten()); for (let i = 0; i < 3; i++) saison(w, () => jahre.push({ tore: w.spiele.filter(s => s.liga === 'de1' && s.erg).reduce((a, s) => a + s.erg![0] + s.erg![1], 0), spiele: structuredClone(w.spiele.filter(s => s.erg)) })); });
const g = () => w.geschichte!;

test('Die ewige Tabelle ist die Summe aller Abschlusstabellen', () => {
  expect(g().saisons.map(s => s.saison)).toEqual([2026, 2027, 2028]); const t = ansichten.ewigeTabelle(w, { liga: 'de1' }).tabelle; expect(t.length).toBe(8);
  for (const z of t) { const l = w.archiv.map(a => a.tabellen.de1.find(x => x.verein === z.v.id)!); expect(z.punkte).toBe(l.reduce((a, x) => a + x.punkte, 0)); expect(z.sp).toBe(l.reduce((a, x) => a + x.sp, 0)); expect(z.saisons).toBe(3); }
  expect(t.reduce((a, z) => a + z.meister, 0)).toBe(3); expect(t.reduce((a, z) => a + z.tore, 0)).toBe(jahre.reduce((a, j) => a + j.tore, 0));
  for (const z of t) expect(saisonsVon(g(), z.v.id).map(s => s.platz)).toEqual([...w.archiv].reverse().map(a => a.tabellen.de1.findIndex(x => x.verein === z.v.id) + 1));
});
test('Rekorde und Derbybilanz stimmen mit den gespielten Partien überein', () => {
  const r = g().wettbewerbe.de1, liga = jahre.flatMap(j => j.spiele.filter(s => s.liga === 'de1')), alle = jahre.flatMap(j => j.spiele.filter(s => [s.h, s.a].sort().join() === 'dortmund,schalke')), d = g().derbys['dortmund/schalke'];
  expect(Math.abs(r.sieg![3] - r.sieg![4])).toBe(Math.max(...liga.map(s => Math.abs(s.erg![0] - s.erg![1])))); expect(r.torreich![3] + r.torreich![4]).toBe(Math.max(...liga.map(s => s.erg![0] + s.erg![1])));
  expect(r.punkte![2]).toBe(Math.max(...w.archiv.flatMap(a => a.tabellen.de1.map(z => z.punkte))));
  expect(d.b[0]).toBe(alle.length); expect(d.b[1]).toBe(alle.filter(s => s.erg![s.h === 'dortmund' ? 0 : 1] > s.erg![s.h === 'dortmund' ? 1 : 0]).length); expect(d.b[1] + d.b[2] + d.b[3]).toBe(d.b[0]);
  for (const [id, n] of r.tore) if (w.spieler[id]) expect(w.spieler[id].hist.reduce((a, h) => a + h.tore, 0)).toBe(n);
});
test('Jede Saison hat Ehrungen, eine Elf mit elf verschiedenen Spielern und Wahlen im Herbst', () => {
  for (const s of g().saisons) { const e = s.ehrungen!.de1; expect(e.s && e.t && e.j).toBeTruthy(); expect(new Set(s.elf!.de1).size).toBe(11); expect(new Set(s.mannschaft!.de1).size).toBe(11); }
  const [a, b, c] = g().saisons; for (const s of [a, b]) { expect(s.ballon!.length).toBeGreaterThan(2); expect(s.weltfussballer!.length).toBeGreaterThan(2); expect(s.ballon![0][1]).toBeGreaterThanOrEqual(s.ballon![1][1]); } expect(c.ballon).toBeUndefined(); expect(g().wahl!.saison).toBe(c.saison);
});
test('Auszeichnungen, Wahlen und Hall of Fame stehen in der gemeinsamen Chronik', () => {
  const c = w.chronik!, a = c.filter(e => e.art === 'auszeichnung'); expect(a.filter(e => e.text.includes('Ballon d’Or')).length).toBe(2); expect(a.filter(e => e.text.includes('Spieler der Saison')).length).toBe(3);
  for (const e of c) expect(w.vereine[e.verein]).toBeTruthy(); expect(ansichten.fussballwelt(w, 'alle').chronik.some(e => e.art === 'auszeichnung')).toBe(true);
});
test('Eine Wahl wirkt auf den Spieler und steht im Postfach', () => {
  const x = structuredClone(w), o = x.geschichte!.wahl!, s = Object.values(x.spieler).find(y => y.verein === 'dortmund')!; o.spieler = [[s.id, 99, 'dortmund'], ...o.spieler.filter(y => y[0] !== s.id)]; s.zufrieden = 50; x.verein = 'dortmund'; x.datum = `${o.saison + 1}-10-26`;
  waehle(x, x.geschichte!); expect(x.geschichte!.saisons.at(-1)!.ballon![0][0]).toBe(s.id); expect(s.zufrieden).toBeGreaterThan(50); expect(x.post[0].titel).toContain('Ballon');
  const post = x.post.length; waehle(x, x.geschichte!); expect(x.post.length).toBe(post); expect(ansichten.ehren(x, s.id)!.orden.map(y => y.name)).toContain('Ballon d’Or');
});
test('Nach einem Wechsel im Winter zählt jede Hälfte beim richtigen Verein', () => {
  const s = Object.values(testwelt().spieler)[20] as Spieler; Object.assign(s.stat, { sp: 10, tore: 4, note: 70 }); s.verein = 'v1'; merkeStand(s); s.verein = 'v2'; Object.assign(s.stat, { sp: 16, tore: 9, note: 115 });
  const l = saisoneintraege(s, 2026); expect(l.map(x => [x.verein, x.sp, x.tore, x.note])).toEqual([['v1', 10, 4, 70], ['v2', 6, 5, 45]]);
  merkeStand(s); s.verein = 'v1'; s.stat.sp = 20; const z = saisoneintraege(s, 2026); expect(z.map(x => [x.verein, x.sp])).toEqual([['v1', 14], ['v2', 6]]);
  const x = testwelt(), y = Object.values(x.spieler).find(p => p.verein === 'v3')!; y.stat.sp = 5; wechsleImSpeicher(y, 'v4'); expect(y.teile).toHaveLength(1); expect(y.teile![0].verein).toBe('v3');
});
test('Trainerbilanz zählt nach Stationen und Verein', () => {
  const x = testwelt(), s = x.spiele.find(y => y.h === 'v1')!; s.erg = [2, 0]; trainerbilanz(x, s); trainerbilanz(x, s); const a = x.geschichte!.trainer['Trainer 1'].st[0]; expect([a.verein, a.sp, a.s, a.n]).toEqual(['v1', 2, 2, 0]);
  x.vereine.v1.trainer = 'Neu'; trainerbilanz(x, s); expect(x.geschichte!.trainer.Neu.st[0].sp).toBe(1); expect(x.geschichte!.trainer['Trainer 1'].st[0].sp).toBe(2);
});
test('Die Laufbahn eines Großen bleibt nach dem Karriereende und führt in die Hall of Fame', () => {
  const x = structuredClone(w), h = x.geschichte!, id = h.saisons[0].mannschaft!.de1[3], s = x.spieler[id] ?? Object.values(x.spieler).find(y => y.hist.length === 3)!;
  for (const y of h.saisons.slice(0, 2)) y.weltfussballer = y.ballon = [[s.id, 900, 'dortmund'], ['zweiter', 100, 'dortmund']];
  merkeLaufbahn(x, s); delete x.spieler[s.id]; expect(h.laufbahnen[s.id].titel.length).toBe(spielertitel(h, s.hist).length); expect(h.ruhm.some(r => r.id === s.id)).toBe(true); expect(x.chronik!.some(e => e.art === 'ruhm' && e.text.startsWith(s.name))).toBe(true); const l = ansichten.legende(x, s.id)!; expect(l.name).toBe(s.name); expect(l.ruhm).toBeTruthy(); expect(ansichten.ruhmeshalle(x)[0].offen).toBe(true);
  expect(l.spiele).toBe(s.hist.reduce((a, y) => a + y.sp + (y.pokal?.sp ?? 0), 0));
});
test('Ein alter Spielstand bekommt Tabellen, Sieger und Werte aktiver Spieler nachgetragen', () => {
  const x = structuredClone(w); delete x.geschichte; for (const s of Object.values(x.spieler)) delete s.teile; ergaenzeGeschichte(x); const n = x.geschichte!;
  expect(n.seit).toBe(2029); expect(n.ewig).toEqual(g().ewig); expect(n.saisons.map(s => s.meister.de1[0])).toEqual(g().saisons.map(s => s.meister.de1[0])); expect(n.wettbewerbe.de1.tore.length).toBe(10); expect(ansichten.rekorde(x).spaeter).toBe('2029/30');
  for (const name of ['geschichtssaison', 'ewigeTabelle', 'rekorde', 'wahlen', 'ruhmeshalle', 'derbys'] as const) expect(() => ansichten[name](x)).not.toThrow(); expect(() => ansichten.vereinschronik(x, 'dortmund')).not.toThrow();
  saison(x); expect(x.geschichte!.saisons.map(s => s.saison)).toEqual([2026, 2027, 2028, 2029]);
});
test('Speichern und Laden ändert die Geschichte nicht', async () => {
  const z = [...schreibeZeilen({ welt: w, partie: null })]; async function* l() { yield* z; } expect((await liesZeilen(l())).welt!.geschichte).toEqual(g());
});
test('Superpokale zählen nicht als große Titel, die Liga schon', () => { expect(grosserTitel(w, 'pokal/UEFA-Superpokal')).toBe(false); expect(grosserTitel(w, 'pokal/DFB-Pokal')).toBe(true); expect(grosserTitel(w, 'de1')).toBe(true); });
test('Listen bleiben begrenzt und jeder gelistete Spieler hat einen Namen', () => {
  const h = g(); for (const r of Object.values(h.wettbewerbe)) for (const l of [r.jaeger, r.tore, r.spiele, r.vorlagen]) { expect(l.length).toBeLessThanOrEqual(10); for (const x of l) expect(h.leute[x[0]]?.[0]).toBeTruthy(); }
  for (const r of Object.values(h.vereinsrekorde)) expect(Math.max(r.tore.length, r.spiele.length)).toBeLessThanOrEqual(5); expect(JSON.stringify(h).length).toBeLessThan(120_000);
});
