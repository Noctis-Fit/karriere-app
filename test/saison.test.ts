import { describe, expect, test, vi } from 'vitest';
import { kader } from '../src/kern/aufstellung.ts';
import { alter } from '../src/kern/datum.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { staerke } from '../src/kern/staerke.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import { stelleUm } from '../src/kern/version.ts';
import type { Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { echteDaten, testwelt } from './hilfe.ts';
import { teilung } from '../src/kern/regeln.ts';

vi.setConfig({ testTimeout: 30000 }); // Ganze Saisons, Aktion für Aktion berechnet
function spieleSaison(w: Welt, beiSpiel?: () => void) {
  const s = w.saison;
  while (w.saison === s) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); beiSpiel?.(); } weiter(w, 'spiel'); }
}
test('Saison läuft vom 1. Juli bis 30. Juni, alle Spiele werden genau einmal gewertet', () => {
  const w = testwelt(); expect(w.datum).toBe('2026-07-01'); spieleSaison(w);
  expect(w.datum).toBe('2027-07-01'); const t = w.archiv[0].tabellen.de1;
  expect(t.every(z => z.sp === 34)).toBe(true); expect(t.reduce((s, z) => s + z.tore - z.gegen, 0)).toBe(0);
  expect(w.spiele.filter(s => s.liga === 'de1').length).toBe(306); expect(new Set(w.spiele.map(s => s.id)).size).toBe(w.spiele.length); expect(w.spiele.every(s => !s.erg)).toBe(true);
});
test('Speichern und Laden mitten in der Saison ändert den Verlauf nicht', () => {
  const a = testwelt(); for (let i = 0; i < 12; i++) { const m = eigenesSpielHeute(a); if (m) { vorDemSpiel(a, m); uebernimm(a, m, berechneKomplett(a, m)); } weiter(a, 'spiel'); }
  const b = stelleUm(JSON.parse(JSON.stringify(a))); spieleSaison(a); spieleSaison(b); expect(b.archiv).toEqual(a.archiv); expect(b.spieler).toEqual(a.spieler);
});
test('Spielstandversionen: alte werden umgestellt, neuere abgelehnt', () => {
  const alt = { ...testwelt(), version: 1 } as any; delete alt.archiv;
  expect(stelleUm(alt, 2, { 1: w => { w.archiv = []; } }).archiv).toEqual([]);
  expect(() => stelleUm({ ...testwelt(), version: 99 })).toThrow('neueren App-Version'); expect(() => stelleUm({ foo: 1 })).toThrow('kein gültiger');
});
test('30 Saisons: Kader, Alter und Niveau bleiben stabil', async () => {
  // Nach jeder Saison kurz abgeben, sonst meldet der Testläufer eine Zeitüberschreitung.
  const w = testwelt(), start = mittel(w); for (let i = 0; i < 30; i++) { spieleSaison(w); await new Promise(r => setTimeout(r)); }
  for (const v of Object.keys(w.vereine)) { const k = kader(w, v); expect(k.length).toBeGreaterThanOrEqual(22); expect(k.length).toBeLessThanOrEqual(36); expect(k.filter(s => s.pos === 'TW').length).toBeGreaterThanOrEqual(2); }
  const ende = mittel(w); console.log('Niveau Start/Ende', start, ende, 'Größe MB', JSON.stringify(w).length / 1e6);
  expect(Math.abs(ende.st - start.st)).toBeLessThan(5); expect(ende.alter).toBeGreaterThan(20); expect(ende.alter).toBeLessThan(29);
}, 240000);
function mittel(w: Welt) { const e = Object.values(w.vereine).flatMap(v => v.taktik.elf.map(i => i && w.spieler[i]).filter(s => !!s)); return { st: e.reduce((s, x) => s + staerke(x), 0) / e.length, alter: e.reduce((s, x) => s + alter(x.geb, w.datum), 0) / e.length, max: Math.max(...e.map(staerke)) }; }

const alle = echteDaten();
/** Nur die Bundesliga, denn die Vergleichswerte stammen von dort und die Rechnung bleibt kurz. */
const erste = new Set(alle?.vereine.filter(v => v.liga === 'de1').map(v => v.id));
const d = alle && { ...alle, pokale: undefined, wettbewerbe: alle.wettbewerbe.filter(l => l.id === 'de1'), vereine: alle.vereine.filter(v => erste.has(v.id)), spieler: alle.spieler.filter(s => erste.has(s.verein)) };
describe.skipIf(!d)('mit echten Startdaten', () => {
  test('Eine Auswahl von Ländern: eine Saison mit Auf- und Abstieg, Tore im Rahmen, Kader spielfähig', () => {
    const w = neueWelt(alle!, { id: 't', name: 't', nutzer: 'Ich', modus: 'trainer', verein: 'aachen', saat: 4, laender: ['GER', 'ENG', 'ESP', 'GRE', 'SCO', 'NOR', 'ROU', 'GIB', 'SMR'], unten: false }); w.vereine.aachen.taktik.auto = true;
    const groesse = w.ligen.map(l => l.vereine.length); expect(groesse.slice(0, 3)).toEqual([18, 18, 20]); expect(Object.values(w.spieler).filter(s => s.leiheVon && w.vereine[s.leiheVon]).length).toBeGreaterThan(20);
    spieleSaison(w); const a = w.archiv[0].tabellen; expect(a.de3.every(z => z.sp === 38)).toBe(true); // Parallele Staffeln schwanken leicht, weil Absteiger heimatnah verteilt werden. Je Ebene bleibt die Zahl der Vereine gleich.
    const ebene = (n: number[]) => w.ligen.reduce<Record<string, number>>((r, l, i) => { r[l.land + l.stufe] = (r[l.land + l.stufe] ?? 0) + n[i]; return r; }, {}), danach = w.ligen.map(l => l.vereine.length);
    expect(ebene(danach)).toEqual(ebene(groesse)); w.ligen.forEach((l, i) => { const allein = w.ligen.filter(x => x.land === l.land && x.stufe === l.stufe).length === 1; expect(Math.abs(danach[i] - groesse[i])).toBeLessThanOrEqual(allein ? 0 : 3); });
    for (const l of w.ligen) expect(new Set(a[l.id].map(z => z.sp)).size).toBeLessThanOrEqual(teilung(l) ? 2 : 1); // alle Spiele ausgetragen
    // Eine einzelne Saison schwankt je Liga um etwa 0,1 Tore pro Spiel, deshalb eng im Mittel aller Ligen und weiter je Liga.
    const q = Object.values(a).map(t => t.reduce((s, z) => s + z.tore, 0) / (t.reduce((s, z) => s + z.sp, 0) / 2)), mittel = q.reduce((s, x) => s + x, 0) / q.length; console.log('Tore je Liga', mittel, q.map(x => x.toFixed(2)).join(' '));
    expect(mittel).toBeGreaterThan(2.8); expect(mittel).toBeLessThan(3.25); for (const x of q) { expect(x).toBeGreaterThan(2.4); expect(x).toBeLessThan(3.7); }
    for (const v of Object.keys(w.vereine)) { const k = kader(w, v); expect(k.length).toBeGreaterThanOrEqual(20); expect(k.filter(s => s.pos === 'TW').length).toBeGreaterThanOrEqual(2); }
    // Zweite Mannschaften dürfen in die Regionalliga absteigen, aber nie in die 2. Bundesliga aufsteigen.
    for (const v of ['hoffenheim2', 'stuttgart2']) expect(w.ligen.find(l => l.id === w.vereine[v].liga)!.stufe).toBeGreaterThanOrEqual(3);
    for (const [h, z] of [['celtavigo', 'celtafortuna'], ['realsociedad', 'realsociedadb']]) if (w.vereine[z]) expect(w.vereine[z].liga === 'es1').toBe(false), expect(w.vereine[z].hauptverein).toBe(h);
  }, 180000);
  test('Saisonwerte liegen im Rahmen der Bundesliga 2020 bis 2026', () => {
    const r = { n: 0, tore: 0, heim: 0, remis: 0 }, meister: Record<string, number> = {}, p1: number[] = [], pl: number[] = [], jaeger: number[] = []; let min = '';
    for (let saat = 1; saat <= 12; saat++) {
      const w = neueWelt(d!, { id: 't', name: 't', nutzer: 'Ich', modus: 'sportdirektor', verein: 'koeln', saat });
      spieleSaison(w, () => { for (const s of w.spiele) if (s.liga === 'de1' && s.datum === w.datum && s.erg) { r.n++; r.tore += s.erg[0] + s.erg[1]; r.heim += +(s.erg[0] > s.erg[1]); r.remis += +(s.erg[0] === s.erg[1]); } });
      const t = w.archiv[0].tabellen.de1; meister[t[0].verein] = (meister[t[0].verein] ?? 0) + 1; p1.push(t[0].punkte); pl.push(t.at(-1)!.punkte); jaeger.push(w.archiv[0].torjaeger[0].tore);
      if (saat === 1) min = t.map((z, i) => `${i + 1} ${z.verein} ${z.punkte} ${z.tore}:${z.gegen}`).join('\n') + '\n' + w.archiv[0].torjaeger.slice(0, 5).map(x => `${x.name} ${x.tore}`).join(', ');
    }
    const q = { tore: r.tore / r.n, heim: r.heim / r.n, remis: r.remis / r.n }; console.log(q, meister, p1, pl, jaeger, '\n' + min);
    expect(q.tore).toBeGreaterThan(2.9); expect(q.tore).toBeLessThan(3.4); expect(q.heim).toBeGreaterThan(0.4); expect(q.heim).toBeLessThan(0.48); expect(q.remis).toBeGreaterThan(0.21); expect(q.remis).toBeLessThan(0.29);
    expect(meister.bayern).toBeGreaterThanOrEqual(5); // Einzelne Ausreißer sind erlaubt, der Schnitt muss passen (echt: Meister 71 bis 90 Punkte, Letzter 16 bis 29).
    const m = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
    expect(m(p1)).toBeGreaterThan(74); expect(m(p1)).toBeLessThan(89); expect(m(pl)).toBeGreaterThan(12); expect(m(pl)).toBeLessThan(28); expect(m(jaeger)).toBeGreaterThan(22); expect(m(jaeger)).toBeLessThan(40);
  }, 150000);
});
