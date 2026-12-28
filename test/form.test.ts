import { expect, test, vi } from 'vitest';
import { bereiteVor, besteElf, kader } from '../src/kern/aufstellung.ts';
import { ansichten } from '../src/ansichten.ts';
import { dauerhaft, formlage, formwoche, nachEinsatz, veranlagung } from '../src/kern/form.ts';
import { berechneKurz } from '../src/kern/kurzspiel.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import { plusTage, tageZwischen } from '../src/kern/datum.ts';
import { entpackeWelt, packeWelt } from '../src/speicher/packen.ts';
import type { Partie } from '../src/kern/spiel.ts';
import type { Spiel, Spieler, Welt } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const paar = (i: number): Spiel => ({ id: `f${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h: 'v8', a: 'v9', erg: null });
const phase = (kraft: number) => ({ kraft, seit: '2026-08-01', bis: '2026-12-01' });
function serie(w: Welt, rechne: (w: Welt, s: Spiel) => Partie, n: number, id?: string) {
  let punkte = 0, tore = 0; for (let i = 0; i < n; i++) { const p = rechne(w, paar(i)); punkte += p.tore[0] > p.tore[1] ? 3 : +(p.tore[0] === p.tore[1]); tore += p.ereignisse.filter(e => e.art === 'tor' && e.spieler === id).length; }
  return { punkte: punkte / n, tore: tore / n };
}
for (const [name, rechne, n] of [['ausführlichen Spiel', berechneKomplett, 1500], ['Kurzspiel', berechneKurz, 4000]] as const) test(`Formhoch und Formtief wirken im ${name}`, () => {
  const w = testwelt(); w.trainer = {}; for (const v of ['v8', 'v9']) bereiteVor(w, w.vereine[v]);
  const elf = w.vereine.v8.taktik.elf.map(i => w.spieler[i!]), st = elf.find(s => s.pos === 'ST')!, mit = (l: Spieler[], k: number) => { for (const s of l) s.phase = phase(k); const r = serie(w, rechne, n, st.id); for (const s of l) delete s.phase; return r; };
  const allein = [mit([st], 5), mit([st], -5)], alle = [mit(elf, 4.5), mit(elf, -4.5)]; console.log(name, 'nur der Stürmer', allein, 'ganze Elf', alle);
  expect(allein[0].tore).toBeGreaterThan(allein[1].tore * 1.15); expect(alle[0].punkte).toBeGreaterThan(alle[1].punkte + 0.4);
});
test('Phasen beginnen, enden und treffen etwa jeden vierten Stammspieler', () => {
  const w = testwelt(); for (const s of Object.values(w.spieler)) s.stat.sp = 5;
  let hoch = 0, tief = 0, n = 0; for (let i = 0; i < 40; i++) { w.datum = plusTage(w.datum, 7); formwoche(w); for (const s of Object.values(w.spieler)) { if (s.phase) expect(s.phase.bis > w.datum).toBe(true); if (i > 8) { n++; hoch += +(formlage(s) === 'hoch'); tief += +(formlage(s) === 'tief'); } } }
  for (const x of [hoch, tief]) { expect(x / n).toBeGreaterThan(0.08); expect(x / n).toBeLessThan(0.2); } expect(w.post.some(p => /Form/.test(p.titel + p.text) && p.von?.startsWith('Co-Trainer'))).toBe(true);
});
test('gute Spiele führen öfter in ein Hoch, schlechte öfter in ein Tief, ohne Einsätze gibt es keine Phase', () => {
  const zaehle = (form: number, sp = 5) => { const w = testwelt(); for (const s of Object.values(w.spieler)) { s.form = form; s.stat.sp = sp; } for (let i = 0; i < 3; i++) { w.datum = plusTage(w.datum, 7); formwoche(w); } const l = Object.values(w.spieler).map(formlage); return [l.filter(x => x === 'hoch').length, l.filter(x => x === 'tief').length]; };
  const [a, b] = zaehle(5), [c, d] = zaehle(-5); expect(a).toBeGreaterThan(b * 2); expect(d).toBeGreaterThan(c * 2); expect(zaehle(5, 0)).toEqual([0, 0]);
});
test('ein überragendes Spiel verkürzt ein Tief, ein misslungenes ein Hoch', () => {
  const s = Object.values(testwelt().spieler)[0], neu = (kraft: number, bis: string) => { s.phase = { kraft, seit: '2026-08-01', bis }; };
  neu(-4, '2026-10-01'); nachEinsatz(s, 7, '2026-09-01'); expect(s.phase!.bis).toBe('2026-10-01'); nachEinsatz(s, 8.5, '2026-09-01'); expect(s.phase!.bis).toBe('2026-09-16'); nachEinsatz(s, 8.5, '2026-09-10'); expect(s.phase).toBeUndefined();
  neu(4, '2026-10-01'); nachEinsatz(s, 8.5, '2026-09-01'); expect(s.phase!.bis).toBe('2026-10-01'); nachEinsatz(s, 4.5, '2026-09-01'); expect(s.phase!.bis).toBe('2026-09-16');
  neu(-4, '9999-12-31'); nachEinsatz(s, 10, '2026-09-01'); expect(dauerhaft(s)).toBe(true);
});
test('Phasen sind individuell: kurze und sehr lange, schwache und heftige, beständige und launische Spieler', () => {
  const tage: number[] = [], kraft: number[] = []; let tiefs = 0, nie = 0; const je = new Map<string, number>(), oft = new Map<string, number>();
  for (let saat = 1; saat <= 25; saat++) {
    const w = testwelt('sportdirektor', saat), l = Object.values(w.spieler); for (const s of l) { s.stat.sp = 5; oft.set(saat + s.id, veranlagung(w, s).oft); expect(veranlagung(w, s)).toEqual(veranlagung(w, s)); }
    for (let i = 0; i < 60; i++) { w.datum = plusTage(w.datum, 7); formwoche(w); for (const s of l) if (s.phase?.seit === w.datum) { je.set(saat + s.id, (je.get(saat + s.id) ?? 0) + 1); tiefs += +(s.phase.kraft < 0); if (dauerhaft(s)) nie++; else tage.push(tageZwischen(w.datum, s.phase.bis)); kraft.push(Math.abs(s.phase.kraft)); } }
  }
  tage.sort((a, b) => a - b); const q = (p: number) => tage[Math.floor(p * tage.length)]; console.log('Tage 5/25/50/75/95/99 %', [0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map(q), 'längste', tage.at(-1), 'Tiefs', tiefs, 'ohne Rückkehr', nie);
  expect(q(0.05)).toBeLessThan(14); expect(q(0.5)).toBeGreaterThan(20); expect(q(0.5)).toBeLessThan(40); expect(q(0.95)).toBeGreaterThan(75); expect(Math.min(...kraft)).toBeLessThan(2); expect(Math.max(...kraft)).toBeGreaterThan(6);
  expect(nie).toBeGreaterThan(0); expect(nie / tiefs).toBeLessThan(0.012);
  const mittel = (f: (x: number) => boolean) => { const l = [...oft].filter(([, x]) => f(x)); return l.reduce((a, [id]) => a + (je.get(id) ?? 0), 0) / l.length; }; expect(mittel(x => x > 1.4)).toBeGreaterThan(mittel(x => x < 0.7) * 1.5);
});
test('ein Tief ohne Rückkehr bleibt, auch über den Saisonwechsel, und wird nach einem halben Jahr gemeldet', () => {
  const w = testwelt(), s = kader(w, 'v0').find(s => s.geb > '1998')!; s.vertragBis = '2030-06-30'; s.phase = { kraft: -4, seit: '2026-12-01', bis: '9999-12-31' };
  // Der Test braucht den eigenen Verein bis zum Schluss, eine Entlassung würde ihn verfälschen.
  while (w.datum < '2027-07-10') { w.vorstand!.vertrauen = 70; const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKurz(w, m)); spieleDesTages(w); } weiter(w, 'tag'); }
  expect(dauerhaft(w.spieler[s.id])).toBe(true); expect(w.post.filter(p => p.titel === `Sorgen um ${s.name}`).length).toBe(1);
});
test('Trainer der anderen Vereine setzen bei ähnlicher Stärke auf den Spieler in Form', () => {
  const w = testwelt(), k = kader(w, 'v3'), elf = besteElf(k, '4-2-3-1').elf, st = w.spieler[elf.at(-1)!], bank = k.filter(s => s.pos === st.pos && !elf.includes(s.id))[0]; bank.attr = [...st.attr];
  st.phase = phase(-5); bank.phase = phase(5); const neu = besteElf(k, '4-2-3-1').elf; expect(neu).toContain(bank.id); expect(neu.at(-1)).toBe(bank.id);
});
test('Phase übersteht das Speichern, alte Stände ohne Phase laufen weiter, Ansichten zeigen sie', () => {
  const w = testwelt(), s = kader(w, 'v0')[5]; s.phase = phase(4); const b = entpackeWelt(JSON.parse(JSON.stringify(packeWelt(w)))) as Welt; expect(b.spieler[s.id].phase).toEqual(s.phase); expect(Object.values(b.spieler).filter(x => x.phase).length).toBe(1);
  expect(ansichten.spieler(w, s.id).phase).toBe('hoch'); const z = ansichten.zentrale(w)!; expect(z.inForm.map(x => x.id)).toEqual([s.id]);
  const n = z.naechstes!, [ich, er] = n.h.id === 'v0' ? [n.qualitaetH, n.qualitaetA] : [n.qualitaetA, n.qualitaetH]; expect(ich.teile.every(x => x! > 40)).toBe(true); expect(ich.gesamt!).toBeGreaterThan(er.gesamt! - 3);
});
