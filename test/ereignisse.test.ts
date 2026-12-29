import { expect, test, vi } from 'vitest';
import { ablaufVon } from '../src/kern/ablauf.ts';
import { spielbild } from '../src/ansichten.ts';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { siegerVon } from '../src/kern/relegation.ts';
import { berechneKomplett, elferstand, gewicht, neuePartie, passePartieAn, schritt, type Partie, type Zug } from '../src/kern/spiel.ts';
import { uebernimm } from '../src/kern/tag.ts';
import type { Spiel } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const paar = (i: number, mehr: Partial<Spiel> = {}): Spiel => ({ id: `e${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h: 'v8', a: 'v9', erg: null, ...mehr });
function serie(n: number, mehr: Partial<Spiel> = {}) {
  const w = testwelt(), arten: Record<string, number> = {}, zuege: Zug[] = [], partien: Partie[] = []; bereiteVor(w, w.vereine.v8); bereiteVor(w, w.vereine.v9);
  for (let i = 0; i < n; i++) { const p = neuePartie(w, paar(i, mehr)); let da = true; while (da) { da = schritt(w, p); for (const z of p.zug) { zuege.push(z); arten[z.art] = (arten[z.art] ?? 0) + 1 / n; } } partien.push(p); }
  return { w, arten, zuege, partien };
}
test('Alle Spielereignisse kommen in realistischer Häufigkeit vor', () => {
  const { arten, zuege, partien } = serie(500); console.log(arten);
  const zwischen = (x: number, a: number, b: number) => { expect(x).toBeGreaterThan(a); expect(x).toBeLessThan(b); };
  zwischen(arten.einwurf, 25, 55); zwischen(arten.foul, 17, 26); zwischen(arten.freistoss, 15, 26); zwischen(arten.indirekt, 2, 8); zwischen(arten.abseits, 2, 6); zwischen(arten.gelb, 2.5, 5); zwischen(arten.rot, 0.05, 0.35);
  zwischen(arten.elfmeter, 0.15, 0.5); zwischen(arten.var, 0.15, 0.9); zwischen(arten.ball, 0.2, 1.2); zwischen(arten.behandlung, 0.2, 1.2); zwischen(arten.ecke, 6, 12);
  const punkt = zuege.filter(z => z.elfmeter); zwischen(punkt.filter(z => z.ok).length / punkt.length, 0.65, 0.88);
  const nach = partien.map(p => [(p.ende1 - 135) / 3, (p.ende2 - p.ende1 - 135) / 3]), m = (i: number) => nach.reduce((s, x) => s + x[i], 0) / nach.length; zwischen(m(0), 1, 4); zwischen(m(1), 3.5, 8);
  for (const p of partien) {
    const tore = [0, 1].map(t => p.ereignisse.filter(e => e.art === 'tor' && e.team === t).length); expect(tore).toEqual(p.tore); // zurückgenommene Tore zählen nirgends
    for (const t of p.ereignisse.filter(e => e.art === 'nachspielzeit')) expect(t.text).toMatch(/Nachspielzeit/);
  }
  for (const z of zuege) { expect(z.x).toBeGreaterThanOrEqual(0); expect(z.x).toBeLessThanOrEqual(1); expect(z.y).toBeGreaterThanOrEqual(0); expect(z.y).toBeLessThanOrEqual(1); }
});
test('Den VAR gibt es nur in Wettbewerben, die ihn haben', () => {
  const w = testwelt(), l = (id: string, land: string, stufe: number) => { w.ligen.push({ id, name: id, land, stufe, vereine: [] }); return ablaufVon(w, paar(1, { liga: id })).var; };
  expect(l('x1', 'GER', 1)).toBe(true); expect(l('x2', 'GER', 2)).toBe(true); expect(l('x3', 'GER', 3)).toBe(false); expect(l('y1', 'ENG', 1)).toBe(true); expect(l('y2', 'ENG', 2)).toBe(false); expect(l('f2', 'FRA', 2)).toBe(false); expect(l('s2', 'ESP', 2)).toBe(true); expect(l('z1', 'XXX', 1)).toBe(false);
  const pokal = (land: string, runde: string) => ablaufVon(w, paar(1, { liga: `pokal-nat${land}`, runde, paar: '1-1', tag: 2 }));
  expect(pokal('GER', '1. Runde').var).toBe(false); expect(pokal('GER', '2. Runde').var).toBe(true); expect(pokal('ENG', '2. Runde').var).toBe(false); expect(pokal('ENG', 'Achtelfinale').var).toBe(true);
  expect(pokal('GER', '1. Runde').verlaengerung).toBe(true); expect(pokal('ITA', 'Viertelfinale').verlaengerung).toBe(false); expect(pokal('ITA', 'Halbfinale').verlaengerung).toBe(true); expect(pokal('FRA', 'Halbfinale').verlaengerung).toBe(false); expect(pokal('FRA', 'Finale').verlaengerung).toBe(true);
  expect(ablaufVon(w, paar(1, { liga: 'pokal-cl' }))).toMatchObject({ var: true, entscheidung: false });
  const { arten, partien } = serie(200, { ablauf: { var: false } }); expect(arten.var).toBeUndefined(); expect(partien.some(p => p.ereignisse.some(e => e.art === 'var'))).toBe(false);
});
test('Elfmeterschießen wird Schuss für Schuss gespielt und zählt nicht zum Ergebnis', () => {
  let n = 0, kurz = 0; const laengen = new Set<number>();
  for (const et of [true, false]) for (let i = 0; i < 160; i++) {
    const w = testwelt(), s = paar(i, { liga: 'pokal-x', paar: '1-1', tag: 2, ablauf: { verlaengerung: et } }), p = berechneKomplett(w, s); expect(!!p.ende3 && !et).toBe(false); if (!p.elfer) { expect(p.tore[0]).not.toBe(p.tore[1]); continue; }
    n++; expect(p.tore[0]).toBe(p.tore[1]); const [a, b] = elferstand(p)!, [x, y] = p.elfer.serie; expect(a).not.toBe(b); expect(Math.abs(x.length - y.length)).toBeLessThanOrEqual(1); laengen.add(x.length + y.length); if (x.length + y.length < 10) kurz++;
    // Ein Verein darf erst als Sieger feststehen, wenn der andere nicht mehr aufholen kann.
    if (Math.max(x.length, y.length) <= 5) expect(Math.abs(a - b)).toBeGreaterThan(a > b ? Math.max(0, 5 - y.length) - 0.5 : Math.max(0, 5 - x.length) - 0.5); else expect(Math.abs(a - b)).toBe(1);
    w.spiele.push(s); uebernimm(w, s, p); expect(s.elfer).toEqual([a, b]); expect(!!s.verlaengert).toBe(et); expect(siegerVon([s], 1)).toBe(a > b ? s.h : s.a);
    for (const t of p.teams) for (const m of t.elf) expect(w.spieler[m.id].pokal!.min).toBeLessThanOrEqual(et ? 120 : 90);
  }
  expect(n).toBeGreaterThan(30); expect(kurz).toBeGreaterThan(5); expect(laengen.size).toBeGreaterThan(3);
});
test('Verlängerung hat zwei Hälften mit Seitenwechsel und eigener Nachspielzeit', () => {
  const w = testwelt(); for (let i = 0; i < 60; i++) {
    const p = neuePartie(w, paar(i, { liga: 'pokal-x', paar: '1-1', tag: 2 })); const pausen: string[] = []; while (schritt(w, p)) if (p.pause) pausen.push(spielbild({ ...w, spiele: [paar(i)] }, p).naechstes);
    if (p.ende3) { expect(pausen.slice(0, 3)).toEqual(['Zweite Halbzeit', 'Verlängerung', 'Zweite Hälfte der Verlängerung']); expect(p.halb3! - p.ende2).toBeGreaterThanOrEqual(45); expect(p.ende3 - p.halb3!).toBeGreaterThanOrEqual(45); }
    else expect(pausen).toEqual(['Zweite Halbzeit']); for (const e of p.ereignisse) expect(e.min).toMatch(/^(\d{1,2}|10\d|11\d|120)(\+\d+)?$/);
  }
});
test('Laufende Spiele aus der Vorversion lassen sich zu Ende spielen', () => {
  const w = testwelt(), s = w.spiele[0]; for (const n of [50, 200]) { const p = JSON.parse(JSON.stringify(neuePartie(w, s))); for (let i = 0; i < n; i++) schritt(w, p); for (const k of ['regel', 'ruhe', 'ausfall', 'nach']) delete p[k]; p.pause = false; passePartieAn(w, p); while (schritt(w, p)); expect(p.fertig).toBe(true); expect(p.regel.var).toBe(true); }
});
test('Nur wenige Schritte sind Schlüsselszenen, jedes Tor gehört dazu', () => {
  const w = testwelt(); let schluessel = 0; for (let i = 0; i < 50; i++) { const p = neuePartie(w, paar(i)); let tore = 0; while (true) { const da = schritt(w, p), g = gewicht(p); if (p.tore[0] + p.tore[1] > tore) { tore++; expect(g).toBe(4); } if (g === 4) schluessel++; if (!da) break; } }
  expect(schluessel / 50).toBeGreaterThan(2); expect(schluessel / 50).toBeLessThan(9);
});
test('Ecken gibt es nur, wenn ein Gegner den Ball zuletzt berührt hat', () => {
  const { partien, w } = serie(0); const wodurch: Record<string, number> = {}; let n = 0; void partien;
  for (let i = 0; i < 150; i++) {
    const p = neuePartie(w, paar(i)); let da = true;
    while (da) {
      const vorher = p.teams.map(t => t.elf.map(m => m.id)); da = schritt(w, p); const i = p.zug.findIndex(z => z.art === 'ecke'); if (i < 0) continue; const e = p.zug[i], davor = p.zug[i - 1]; n++;
      expect([...vorher[1 - e.team], ...p.teams[1 - e.team].elf.map(m => m.id)]).toContain(e.gegner); /* auch wer in diesem Schritt eingewechselt wurde */ expect(davor).toBeDefined(); expect(davor.ausgang).not.toBe('vorbei');
      const art = davor.ausgang ?? davor.art; wodurch[art] = (wodurch[art] ?? 0) + 1; if (art === 'klaerung') expect(davor.team).not.toBe(e.team); else expect(['gehalten', 'geblockt']).toContain(art);
    }
  }
  console.log(wodurch); expect(n).toBeGreaterThan(900); expect(Object.keys(wodurch).sort()).toEqual(['geblockt', 'gehalten', 'klaerung']);
});
test('Ballbesitz ist stabil: viele Passfolgen, wenige Ballverluste aus dem Spiel heraus', () => {
  const { w } = serie(0), n = 150; let verluste = 0, paesse = 0, an = 0, graetschen = 0, block = 0, schuesse = 0;
  for (let i = 0; i < n; i++) { const p = neuePartie(w, paar(i)); let da = true, vor = p.besitz; while (da) { da = schritt(w, p); if (p.besitz !== vor && !p.zug.some(z => z.ausgang || z.aus || z.art === 'abseits' || z.art === 'foul' || z.art === 'ball')) verluste++; vor = p.besitz; } for (const x of p.werte) { paesse += x.paesse!; an += x.angekommen!; graetschen += x.graetschen!; block += x.geblockt!; schuesse += x.schuesse; } }
  console.log({ verluste: verluste / n, paesse: paesse / n, quote: an / paesse, graetschen: graetschen / n, geblockt: block / schuesse });
  expect(verluste / n).toBeLessThan(45); expect(paesse / n).toBeGreaterThan(650); expect(an / paesse).toBeGreaterThan(0.84); expect(an / paesse).toBeLessThan(0.95); expect(graetschen / n).toBeGreaterThan(8); expect(graetschen / n).toBeLessThan(26); expect(block / schuesse).toBeGreaterThan(0.15); expect(block / schuesse).toBeLessThan(0.33);
});
