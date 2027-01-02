import { expect, test, vi } from 'vitest';
import { bereiteVor, besteElf, kader, maengel } from '../src/kern/aufstellung.ts';
import { FORMATIONEN } from '../src/kern/formationen.ts';
import { aendereTaktik, berechneKomplett, gespielteMinuten, neuePartie, schritt, wechsle, type Partie } from '../src/kern/spiel.ts';
import type { Spiel, Welt } from '../src/kern/typen.ts';
import { ohneTrainer, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const paar = (i: number, h: string, a: string): Spiel => ({ id: `x${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h, a, erg: null });
/** Spielt viele Partien und liefert Durchschnittswerte. */
function serie(w: Welt, h: string, a: string, n = 500, vor?: (p: Partie) => void) {
  for (const v of [h, a]) bereiteVor(w, w.vereine[v]);
  const r = { h: 0, u: 0, a: 0, th: 0, ta: 0, konter: 0, gelb: 0, rot: 0, schuesse: 0, fit: 0 };
  for (let i = 0; i < n; i++) {
    const p = neuePartie(w, paar(i, h, a)); vor?.(p); while (schritt(w, p));
    r.th += p.tore[0] / n; r.ta += p.tore[1] / n; p.tore[0] > p.tore[1] ? r.h++ : p.tore[0] < p.tore[1] ? r.a++ : r.u++;
    r.gelb += p.ereignisse.filter(e => e.art === 'gelb').length / n; r.rot += p.ereignisse.filter(e => e.art === 'rot').length / n; r.schuesse += (p.werte[0].schuesse + p.werte[1].schuesse) / n;
    r.fit += p.teams[0].elf.reduce((s, m) => s + m.fit, 0) / p.teams[0].elf.length / n;
  }
  return r;
}

test('gleicher Startwert ergibt dasselbe Spiel, live und sofort', () => {
  const w = testwelt(), s = paar(1, 'v0', 'v1'), a = berechneKomplett(w, s), b = neuePartie(w, s);
  while (schritt(w, b)); expect(b).toEqual(a); expect(JSON.parse(JSON.stringify(a)).ereignisse.at(-1).art).toBe('ende');
});
test('ein begonnenes Spiel lässt sich speichern und identisch fortsetzen', () => {
  const w = testwelt(), a = neuePartie(w, paar(2, 'v0', 'v1')); for (let i = 0; i < 100; i++) schritt(w, a);
  const b: Partie = JSON.parse(JSON.stringify(a)); while (schritt(w, a)); while (schritt(w, b)); expect(b.ereignisse).toEqual(a.ereignisse);
});
test('stärkere Teams gewinnen deutlich öfter, Außenseiter aber manchmal auch', () => {
  const w = testwelt(); w.trainer = {}; w.verein = 'v5'; // ohne Mitschrift der eigenen Spiele und ohne Trainerwirkung, hier zählt nur der Kader
  const r = serie(w, 'v0', 'v17', 4000); console.log('stark-schwach', r);
  expect(r.h / 4000).toBeGreaterThan(0.68); expect(r.a).toBeGreaterThan(40);
}, 60000);
test('offensive Ausrichtung bringt mehr Tore und mehr Gegentore', () => {
  const w = testwelt(), n = serie(w, 'v8', 'v9', 1500), o = serie(w, 'v8', 'v9', 1500, p => aendereTaktik(w, p, 0, { ausrichtung: 1 }));
  expect(o.th).toBeGreaterThan(n.th + 0.1); expect(o.ta).toBeGreaterThan(n.ta + 0.1);
});
test('hohes Pressing kostet Kraft', () => {
  const w = testwelt(), n = serie(w, 'v8', 'v9', 200), o = serie(w, 'v8', 'v9', 200, p => aendereTaktik(w, p, 0, { pressing: 1 }));
  expect(o.fit).toBeLessThan(n.fit - 1);
});
test('schwache Außenverteidiger werden über die Flügel bestraft', () => { // Mittel über mehrere Welten, weil ein einzelner Vergleich zufällig um 0,03 Tore schwankt
  let plus = 0; for (const saat of [7, 8, 9, 10]) {
    const w = testwelt('sportdirektor', saat), n = serie(w, 'v8', 'v9', 2000, ohneTrainer).th;
    for (const s of kader(w, 'v9')) if (s.pos === 'LV' || s.pos === 'RV') s.attr = s.attr.map(x => x - 20); plus += (serie(w, 'v8', 'v9', 2000, ohneTrainer).th - n) / 4;
  }
  expect(plus).toBeGreaterThan(0.03); // Mittel über acht Welten rund 0,08, bei vier Welten schwankt es um etwa 0,02
}, 180000);
test('Einzelanweisungen wirken', () => {
  const w = testwelt(); bereiteVor(w, w.vereine.v8); const elf = w.vereine.v8.taktik.elf as string[];
  const hart = serie(w, 'v8', 'v9', 400, p => aendereTaktik(w, p, 0, { anweisungen: Object.fromEntries(elf.map(i => [i, 'härter'])) })), n = serie(w, 'v8', 'v9', 400);
  const off = neuePartie(w, paar(1, 'v8', 'v9')), vorher = off.teams[0].k; aendereTaktik(w, off, 0, { anweisungen: { [elf[1]]: 'offensiver' } });
  expect(off.teams[0].k.angriff).not.toEqual(vorher.angriff); expect(hart.ta).toBeLessThan(n.ta + 0.1);
});
test('alle Formationen haben elf passende Plätze und eine gültige beste Elf', () => {
  const w = testwelt();
  for (const [f, pl] of Object.entries(FORMATIONEN)) { expect(pl.length).toBe(11); expect(pl[0].pos).toBe('TW'); const { elf, bank } = besteElf(kader(w, 'v0'), f); expect(new Set([...elf, ...bank]).size).toBe(20); expect(w.spieler[elf[0]!].pos).toBe('TW'); }
});
test('Wechselregeln', () => {
  const w = testwelt(), p = neuePartie(w, paar(1, 'v0', 'v1')), t = p.teams[0], raus = t.elf[5].id;
  wechsle(w, p, 0, raus, t.bank[2]); expect(t.elf.length).toBe(11); expect(t.elf.some(m => m.id === raus)).toBe(false);
  expect(() => wechsle(w, p, 0, t.elf[4].id, raus)).toThrow('nicht auf der Bank');
  for (let i = 0; i < 4; i++) wechsle(w, p, 0, t.elf[i + 1].id, t.bank[1]);
  expect(() => wechsle(w, p, 0, t.elf[1].id, t.bank[1])).toThrow('aufgebraucht');
});
test('Umstellung im Spiel behält alle Spieler auf dem Feld, auch in Unterzahl', () => {
  const w = testwelt(), p = neuePartie(w, paar(1, 'v0', 'v1')); p.teams[0].elf.splice(4, 1);
  const vorher = p.teams[0].elf.map(m => m.id).sort(); aendereTaktik(w, p, 0, { formation: '3-5-2' });
  expect(p.teams[0].elf.map(m => m.id).sort()).toEqual(vorher); expect(new Set(p.teams[0].elf.map(m => m.platz)).size).toBe(10); expect(p.teams[0].elf.every(m => m.platz >= 0)).toBe(true);
});
test('verletzte und gesperrte Spieler werden gemeldet und ersetzt', () => {
  const w = testwelt('trainer'), v = w.vereine.v0, id = v.taktik.elf[3]!; w.spieler[id].sperre = 1;
  expect(maengel(w, v)[0]).toContain('gesperrt'); bereiteVor(w, v); expect(v.taktik.elf).not.toContain(id); expect(maengel(w, v)).toEqual([]);
});
test('Entscheidungsspiele gehen bei Gleichstand in die Verlängerung, Ligaspiele nicht', () => {
  const w = testwelt(), basis = paar(0, 'v0', 'v1'); let verlaengert = 0, entschieden = 0;
  for (let i = 0; i < 300; i++) {
    const hin: Spiel = { ...basis, id: `h${i}`, liga: 'pokal-x', paar: `${i}`, tag: 1, h: basis.a, a: basis.h, erg: [i % 3, 0] }, s: Spiel = { ...basis, id: `r${i}`, liga: 'pokal-x', paar: `${i}`, tag: 2, erg: null };
    w.spiele.push(hin); const p = berechneKomplett(w, s), tore = p.ereignisse.filter(e => e.art === 'tor'), nach90 = [0, 1].map(t => tore.filter(e => e.team === t && parseInt(e.min) <= 90).length);
    expect(!!p.ende3).toBe(nach90[0] === nach90[1] + i % 3);
    if (p.ende3) { verlaengert++; expect(p.spielende).toBe(p.ende3); if (p.tore[0] !== p.tore[1] + i % 3) entschieden++; for (const t of p.teams) { expect(t.wechsel).toBeLessThanOrEqual(6); for (const m of t.elf) expect(gespielteMinuten(p, m)).toBeLessThanOrEqual(120); } }
  }
  expect(verlaengert).toBeGreaterThan(30); expect(entschieden / verlaengert).toBeGreaterThan(0.3); expect(entschieden / verlaengert).toBeLessThan(0.75);
  for (let i = 0; i < 40; i++) expect(berechneKomplett(w, { ...basis, id: `l${i}` }).ende3).toBeUndefined();
});
