import { expect, test, vi } from 'vitest';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { FORMATIONEN } from '../src/kern/formationen.ts';
import { kraefte, neuePartie, schritt } from '../src/kern/spiel.ts';
import { GEWICHTE, rohwert } from '../src/kern/staerke.ts';
import { NEUTRAL } from '../src/kern/taktiken.ts';
import { ANFORDERUNG, passung, wirkung, type Taktikwerte } from '../src/kern/taktikwirkung.ts';
import { ATTRIBUTE } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
/** Zwei gleiche Mannschaften, die erste mit Vorgaben. `passt` verschiebt ihre Attribute bei gleicher Gesamtstärke zu den Vorgaben hin (1) oder davon weg (-1). */
function duell(mit: Partial<Taktikwerte>, gegen: Partial<Taktikwerte> = {}, passt = 0, n = 400) {
  const w = testwelt(), F = '4-3-3'; for (const v of ['v8', 'v9']) { Object.assign(w.vereine[v].taktik, { pressing: 0, formation: F }); bereiteVor(w, w.vereine[v]); }
  const a = w.vereine.v8.taktik.elf as string[], b = w.vereine.v9.taktik.elf as string[]; a.forEach((id, i) => { w.spieler[b[i]].attr = [...w.spieler[id].attr]; w.spieler[b[i]].pos = w.spieler[id].pos; });
  if (passt) for (const [k, x] of Object.entries(mit)) {
    const q = ANFORDERUNG[k + (x > 0 ? '+' : '-')]; if (!q) continue; const ix = q.attr.map(y => ATTRIBUTE.indexOf(y));
    a.forEach((id, i) => { const pos = FORMATIONEN[F][i].pos, s = w.spieler[id]; if (!q.pos.includes(pos)) return; const alt = rohwert(s.attr, pos); for (const j of ix) s.attr[j] += passt * 6; const rest = GEWICHTE[pos].filter(([j]) => !ix.includes(j)), g = rest.reduce((r, [, h]) => r + h, 0), f = (alt - rohwert(s.attr, pos)) / g; for (const [j] of rest) s.attr[j] += f; expect(rohwert(s.attr, pos)).toBeCloseTo(alt, 5); });
  }
  const r = { tore: 0, gegentore: 0, punkte: 0, besitz: 0, abseits: 0, graetschen: 0, gelb: 0, quote: 0, quoteGegner: 0 };
  for (let i = 0; i < n; i++) {
    const h = i % 2, p = neuePartie(w, { id: `t${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h: h ? 'v9' : 'v8', a: h ? 'v8' : 'v9', erg: null }), I = h ? 1 : 0, J = 1 - I;
    for (const [t, v] of [[p.teams[I], mit], [p.teams[J], gegen]] as const) { const { pressing = 0, ...rest } = v; t.pressing = pressing; t.vorgaben = { ...NEUTRAL, ...rest }; t.bonus = 0; t.ki = false; t.k = kraefte(w, t); }
    while (schritt(w, p)); const [x, y] = [p.werte[I], p.werte[J]]; r.tore += p.tore[I] / n; r.gegentore += p.tore[J] / n; r.punkte += (p.tore[I] > p.tore[J] ? 3 : p.tore[I] === p.tore[J] ? 1 : 0) / n; r.besitz += x.besitz / (x.besitz + y.besitz) / n; r.abseits += (y.abseits ?? 0) / n; r.graetschen += x.graetschen! / n; r.gelb += p.ereignisse.filter(e => e.art === 'gelb' && e.team === I).length / n; r.quote += x.angekommen! / x.paesse! / n; r.quoteGegner += y.angekommen! / y.paesse! / n;
  }
  return r;
}
test('Ohne Vorgaben gibt es keine Wirkung', () => {
  const w = wirkung([], { ...NEUTRAL, pressing: 0 }); for (const [k, x] of Object.entries(w)) expect(Math.abs(x), k).toBe(['geduld', 'steil', 'flanke', 'dribbling', 'fern', 'fluegel', 'graetsche', 'foul', 'kraft'].includes(k) ? 1 : 0);
});
test('Dieselbe Taktik hilft passenden Spielern und schadet unpassenden, bei gleicher Stärke', () => {
  for (const t of [{ pressing: 1, linie: 1, gegenpressing: 1, tempo: 1 }, { linie: -1, umschalten: 1 }, { passweg: -1, tempo: -1, risiko: -1 }] as Partial<Taktikwerte>[]) {
    const gut = duell(t, {}, 1, 1200), schlecht = duell(t, {}, -1, 1200); console.log(JSON.stringify(t), 'Punkte je Spiel passend', gut.punkte.toFixed(2), 'unpassend', schlecht.punkte.toFixed(2)); expect(gut.punkte).toBeGreaterThan(schlecht.punkte + 0.15); expect(gut.tore - gut.gegentore).toBeGreaterThan(schlecht.tore - schlecht.gegentore + 0.2);
  }
});
test('Jede Vorgabe prägt das Spiel erkennbar', () => {
  const n = duell({}), ballbesitz = duell({ passweg: -1, tempo: -1, risiko: -1 }), falle = duell({ abseitsfalle: 1, linie: 1 }), hart = duell({ haerte: 1 }), riskant = duell({ risiko: 1, tempo: 1 }), offen = duell({ risiko: 1, tempo: 1, linie: 1 }), block = duell({ linie: -1, tempo: -1, risiko: -1, pressing: -1 });
  expect(ballbesitz.besitz).toBeGreaterThan(n.besitz + 0.03); expect(ballbesitz.quote).toBeGreaterThan(n.quote + 0.01); expect(riskant.quote).toBeLessThan(n.quote - 0.01); expect(falle.abseits).toBeGreaterThan(n.abseits * 1.2); expect(hart.graetschen).toBeGreaterThan(n.graetschen * 1.2); expect(hart.gelb).toBeGreaterThan(n.gelb);
  expect(offen.tore + offen.gegentore).toBeGreaterThan(block.tore + block.gegentore + 0.5);
});
test('Passung: schnelle Verteidiger tragen eine hohe Linie, langsame nicht', () => {
  const w = testwelt(), v = w.vereine.v8; bereiteVor(w, v); const elf = (d: number) => v.taktik.elf.map((id, i) => { const s = w.spieler[id!]; return { s: { ...s, attr: s.attr.map((x, k) => k === 8 || k === 9 ? x + d : x) }, pos: FORMATIONEN[v.taktik.formation][i].pos, fit: 100 }; });
  expect(passung(elf(12), { linie: 1 })['linie+']).toBeGreaterThan(passung(elf(-12), { linie: 1 })['linie+'] + 0.8); expect(passung(elf(0), { linie: 0 })).toEqual({});
});
