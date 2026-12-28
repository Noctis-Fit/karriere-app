import { expect, test, vi } from 'vitest';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { aendereTaktik, neuePartie, schritt } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, naechstesSpiel, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import { vorgabenVon } from '../src/kern/taktiken.ts';
import type { Spiel, Welt } from '../src/kern/typen.ts';
import { aussichten, vorbericht, type Vorbericht } from '../src/kern/vorbericht.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 180000 });
const paar = (i: number, h: string, a: string): Spiel => ({ id: `x${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h, a, erg: null });
/** Wie der Knopf „übernehmen“ */
const uebernimm = (w: Welt, d: Vorbericht) => { const t = w.vereine[w.verein].taktik; for (const v of d.vorschlaege) if (v.anweisung) t.anweisungen[v.anweisung] = 'defensiver'; else if (v.hebel!.feld === 'pressing' || v.hebel!.feld === 'ausrichtung') t[v.hebel!.feld] = v.hebel!.wert; else t.vorgaben = { ...t.vorgaben, [v.hebel!.feld]: v.hebel!.wert }; };

test('die Aussichten ergeben zusammen eins und folgen den erwarteten Toren', () => {
  for (const [x, y] of [[1.5, 1.5], [3, 0.4], [0.2, 2]]) expect(aussichten(x, y).reduce((a, b) => a + b)).toBeCloseTo(1);
  const g = aussichten(1.5, 1.5); expect(g[0]).toBeCloseTo(g[2]); expect(aussichten(3, 0.4)[0]).toBeGreaterThan(0.8); expect(aussichten(0.2, 2)[2]).toBeGreaterThan(0.7);
});
test('vor jedem Spiel gibt es eine Analyse, sie verändert die Spielwelt und das echte Ergebnis nicht', () => {
  const w = testwelt('trainer'); for (let i = 0; i < 3; i++) weiter(w, 'spiel'); const s = eigenesSpielHeute(w)!; expect(s).toBeTruthy(); const vorher = JSON.stringify(w), d = vorbericht(w, s); expect(JSON.stringify(w)).toBe(vorher);
  expect(d.gegner.id).toBe(s.h === w.verein ? s.a : s.h); expect(d.gefaehrlich.length).toBe(3); for (const x of d.gefaehrlich) expect(w.spieler[x.id].verein).toBe(d.gegner.id); expect(d.vorschlaege.length).toBeLessThanOrEqual(2); expect(vorbericht(w, s)).toEqual(d);
  vorDemSpiel(w, s); const p = neuePartie(w, s), stand = JSON.stringify(p); expect(vorbericht(w, s, p).gegner.formation).toBe(p.teams[p.teams[0].verein === w.verein ? 1 : 0].formation); expect(JSON.stringify(p)).toBe(stand);
  aendereTaktik(w, p, p.teams[0].verein === w.verein ? 0 : 1, { ausrichtung: -1, pressing: -1, vorgaben: { linie: -1 } }); expect(vorbericht(w, s, p).xg[0]).toBeLessThan(d.xg[0] + 0.1);
  expect(vorbericht(w, naechstesSpiel(w)!).proben).toBeGreaterThan(20);
});
test('die Aussichten passen zu den echten Ergebnissen', () => {
  const w = testwelt('trainer'), soll = [0, 0], ist = [0, 0]; for (const v of Object.values(w.vereine)) bereiteVor(w, v);
  for (const g of ['v2', 'v6', 'v9', 'v13', 'v17']) { w.verein = 'v8'; const s = paar(1, 'v8', g), d = vorbericht(w, s); soll[0] += d.chancen[0] / 5; soll[1] += d.chancen[2] / 5; for (let i = 0; i < 120; i++) { const p = neuePartie(w, paar(i, 'v8', g)); while (schritt(w, p)); ist[p.tore[0] > p.tore[1] ? 0 : 1] += p.tore[0] === p.tore[1] ? 0 : 1 / 600; } }
  console.log('Sieg und Niederlage, geschätzt und echt', soll, ist); expect(Math.abs(soll[0] - ist[0])).toBeLessThan(0.09); expect(Math.abs(soll[1] - ist[1])).toBeLessThan(0.09);
});
test('wer den Vorschlägen folgt, spielt im Schnitt besser', () => {
  const diff: Record<string, number[]> = {}, n = 220;
  for (const [ich, er] of [['v14', 'v2'], ['v15', 'v4'], ['v8', 'v9'], ['v10', 'v9'], ['v2', 'v14'], ['v3', 'v16']]) {
    const w = testwelt('trainer'); w.trainer = {}; w.verein = ich; for (const v of [ich, er]) { const t = w.vereine[v].taktik; delete t.stil; delete t.vorgaben; t.pressing = 0; t.ausrichtung = 0; bereiteVor(w, w.vereine[v]); }
    const messe = () => { let xg = 0; for (let i = 0; i < n; i++) { const p = neuePartie(w, paar(i, ich, er)); while (schritt(w, p)); xg += (p.werte[0].xg - p.werte[1].xg) / n; } return xg; };
    const ohne = messe(), d = vorbericht(w, paar(999, ich, er)); uebernimm(w, d); const mit = messe(); (diff[d.vorschlaege[0]?.titel ?? 'nichts'] ??= []).push(Math.round((mit - ohne) * 100) / 100); expect(vorgabenVon(w.vereine[ich].taktik)).toBeTruthy();
  }
  console.log('Mehr erwartete Tore je Spiel durch die Vorschläge', diff); const l = Object.values(diff).flat(); expect(l.reduce((a, b) => a + b) / l.length).toBeGreaterThan(0.04);
});
