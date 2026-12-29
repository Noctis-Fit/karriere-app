import 'fake-indexeddb/auto';
import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { besteElf, kader } from '../src/kern/aufstellung.ts';
import { benenneUm, entferne, gespielt, halteFest, leereBibliothek, MAX_EINTRAEGE, MAX_VARIANTEN, merke, merkeFormation, vergissFormation, wendeAn, wendeLiveAn } from '../src/kern/bibliothek.ts';
import { eigene, FORMATIONEN, formationsKennung, formationsMaengel, formationsname, positionenAn, reihen, type Platz } from '../src/kern/formationen.ts';
import { rollenFuer } from '../src/kern/rollen.ts';
import { aendereTaktik, berechneKomplett, neuePartie, schritt } from '../src/kern/spiel.ts';
import { vorDemSpiel } from '../src/kern/tag.ts';
import { setzeIdee, setzeVorgaben, vorgabenVon } from '../src/kern/taktiken.ts';
import { Ablage } from '../src/speicher/ablage.ts';
import { Sitzung } from '../src/sitzung.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
/** 4-3-3, dessen rechter Achter vorrückt */
const schief = (name = 'Schiefes Dreieck') => formationsKennung(name, FORMATIONEN['4-3-3'].map((p, i) => i === 7 ? { pos: 'OM', x: 0.6, y: 0.7 } as Platz : p));
const start = () => { const w = testwelt('trainer'), v = w.vereine.v0, s = w.spiele.find(s => s.h === 'v0')!; vorDemSpiel(w, s); return { w, v, t: v.taktik, s }; };

test('Eigene Formation: Kennung trägt alles, bekannte Formationen bleiben unter sich', () => {
  for (const [f, l] of Object.entries(FORMATIONEN)) { expect(formationsMaengel(l), f).toEqual([]); for (const p of l) if (p.pos !== 'TW') expect(positionenAn(p.x, p.y), `${f} ${p.pos}`).toContain(p.pos); const k = formationsKennung('Kopie', l); expect(FORMATIONEN[k], f).toEqual(l); }
  const f = schief(); expect(eigene(f)).toBe(true); expect(eigene('4-3-3')).toBe(false); expect(formationsname(f)).toBe('Schiefes Dreieck'); expect(FORMATIONEN[f][7]).toEqual({ pos: 'OM', x: 0.6, y: 0.7 }); expect(Object.keys(FORMATIONEN)).not.toContain(f); expect(Object.keys(FORMATIONEN)).toHaveLength(24);
  expect(formationsname(formationsKennung('  ~ ', FORMATIONEN['4-4-2']))).toBe(`Eigenes ${reihen(FORMATIONEN['4-4-2'])}`); expect(FORMATIONEN['gibt es nicht']).toBeUndefined(); expect(FORMATIONEN['kaputt~ST80,50']).toBeUndefined(); expect(FORMATIONEN[f.replace('OM60,70', 'ST20,70')]).toBeUndefined();
});
test('Unspielbare Formationen werden abgelehnt', () => {
  const l = FORMATIONEN['4-3-3'], mit = (i: number, p: Partial<Platz>) => l.map((q, n) => n === i ? { ...q, ...p } : q); expect(formationsMaengel(mit(2, { pos: 'ST', x: 0.8, y: 0.3 })).join()).toContain('zwei Innenverteidiger');
  expect(formationsMaengel(mit(6, { x: 0.5, y: 0.65 })).join()).toContain('zu dicht'); expect(formationsMaengel(mit(9, { x: 0.3 })).length).toBeGreaterThan(0); expect(() => formationsKennung('x', l.slice(1))).toThrow('Torwart');
});
test('Mit einer eigenen Formation wird aufgestellt, gespielt und berichtet', () => {
  const { w, v, t, s } = start(), f = schief(); Object.assign(t, { formation: f }, besteElf(kader(w, v.id), f)); expect(new Set(t.elf.filter(Boolean)).size).toBe(11); const a = ansichten.taktik(w); expect(a.plaetze[7].pos).toBe('OM'); expect(a.formationen).not.toContain(f);
  const p = berechneKomplett(w, s); expect(p.fertig).toBe(true); expect(p.teams[0].elf.length).toBeGreaterThan(8); expect(ansichten.kader(w, 'v0').verein.formation).toBe('Schiefes Dreieck');
  const q = neuePartie(w, s); aendereTaktik(w, q, 1, { formation: f }); expect(q.ereignisse.at(-1)!.text).toContain('auf Schiefes Dreieck um'); expect(q.teams[1].elf.map(m => m.platz).sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
test('Speichern und Übernehmen stellt dieselbe Taktik wieder her', () => {
  const { w, v, t } = start(), b = leereBibliothek(), i = t.elf.findIndex((_, n) => FORMATIONEN[t.formation][n].pos === 'ST'), rolle = rollenFuer('ST')[1];
  setzeIdee(t, 'gegenpressing'); setzeVorgaben(t, { breite: -1 }); t.ausrichtung = 1; t.plan = { fuehrung: 'ergebnis' }; t.rollen = { [t.elf[i]!]: rolle }; t.anweisungen = { [t.elf[1]!]: 'defensiver', [t.elf[2]!]: 'schonen' }; t.schuetzen = { ecke: t.elf[5]! };
  const vorher = structuredClone(t), z = merke(b, w, t, { name: 'Pressing', elf: true }); expect(gespielt(b, t, vorgabenVon(t), t.elf, t.rollen)).toEqual(z);
  setzeIdee(t, 'konter'); t.rollen = {}; t.anweisungen = {}; delete t.plan; delete t.schuetzen; t.formation = '5-3-2'; Object.assign(t, besteElf(kader(w, v.id), '5-3-2')); expect(gespielt(b, t, vorgabenVon(t), t.elf, t.rollen)).toBeNull();
  expect(wendeAn(w, v, b.eintraege[0].varianten[0])).toEqual([]); const { bank, ...rest } = t, { bank: alt, ...soll } = vorher; expect(rest).toEqual(soll); expect(bank).toHaveLength(alt.length); expect(bank.some(id => t.elf.includes(id))).toBe(false);
  // Fehlt jemand, rückt ein anderer nach und der Name wird genannt.
  const weg = w.spieler[t.elf[i]!]; weg.verletzt = { art: 'Test', bis: '2027-01-01' } as never; expect(wendeAn(w, v, b.eintraege[0].varianten[0])).toEqual([weg.name]); expect(t.elf.every(Boolean)).toBe(true); expect(t.elf).not.toContain(weg.id);
});
test('In einem anderen Verein gelten Rollen für die Plätze, die eigene Elf bleibt', () => {
  const { w, t } = start(), rolle = rollenFuer('ST')[1], i = FORMATIONEN[t.formation].findIndex(p => p.pos === 'ST'); t.rollen = { [t.elf[i]!]: rolle }; t.anweisungen = { [t.elf[1]!]: 'defensiver', [t.elf[2]!]: 'schonen' };
  const mit = halteFest(w, t, 'a', true), ohne = halteFest(w, t, 'b', false); expect(ohne.elf).toBeUndefined(); expect(ohne.anweisungen[2]).toBeNull(); expect(mit.anweisungen[2]).toBe('schonen');
  const v = w.vereine.v1; vorDemSpiel(w, w.spiele.find(s => s.h === 'v1')!); v.taktik.auto = false; for (const x of [mit, ohne]) { const elf = [...v.taktik.elf]; expect(wendeAn(w, v, x)).toEqual([]); expect(new Set(v.taktik.elf)).toEqual(new Set(elf)); expect(v.taktik.formation).toBe(t.formation); expect(v.taktik.rollen).toEqual({ [v.taktik.elf[i]!]: rolle }); expect(v.taktik.anweisungen[v.taktik.elf[1]!]).toBe('defensiver'); }
});
test('Im laufenden Spiel wechselt alles auf einmal, ohne Auswechslung und ohne Rückfall durch den Plan', () => {
  const { w, t, s } = start(), b = leereBibliothek(); merke(b, w, t, { name: 'A', elf: false }); const p = neuePartie(w, s), T = p.teams[0]; for (let i = 0; i < 40; i++) schritt(w, p); const elf = T.elf.map(m => m.id).sort();
  const x = { ...halteFest(w, t, 'Schluss', false), formation: schief(), stil: 'brechstange', ausrichtung: 1 as const, pressing: 1 as const, vorgaben: { breite: -1 as const }, plan: { fuehrung: 'ergebnis' }, rollen: Array(11).fill(null).map((_, i) => i === 9 ? 'zielspieler' : null) }; b.eintraege[0].varianten.push(x);
  p.tore = [2, 0]; wendeLiveAn(w, p, 0, x); expect(T).toMatchObject({ formation: x.formation, stil: 'brechstange', ausrichtung: 1, pressing: 1, wechsel: 0 }); expect(T.vorgaben).toEqual(vorgabenVon(x)); expect(T.elf.map(m => m.id).sort()).toEqual(elf); expect(T.rollen).toEqual({ [T.elf.find(m => m.platz === 9)!.id]: 'zielspieler' });
  const platz = Array.from({ length: 11 }, (_, i) => T.elf.find(m => m.platz === i)?.id); expect(gespielt(b, T, T.vorgaben, platz, T.rollen)).toEqual({ eintrag: 1, nr: 1 });
  p.schritt = p.ende1 + 90; const mitte = () => { p.tore = [2, 0]; p.pause = false; schritt(w, p); }; for (let i = 0; i < 12; i++) mitte(); expect(T.stil).toBe('brechstange'); for (let i = 0; i < 12; i++) { p.tore = [0, 0]; schritt(w, p); } expect(T.stil).toBe('brechstange'); for (let i = 0; i < 12; i++) mitte(); expect(T.stil).toBe('ergebnis');
});
test('Gespeicherte Startelf gilt auch im laufenden Spiel, in Unterzahl bleibt jeder auf einem eigenen Platz', () => {
  const { w, t, s } = start(), p = neuePartie(w, s), T = p.teams[0], x = halteFest(w, t, 'Tausch', true), [a, c] = [x.elf![8], x.elf![9]]; x.elf![8] = c; x.elf![9] = a; wendeLiveAn(w, p, 0, x); expect(T.elf.find(m => m.id === c!.id)!.platz).toBe(8); expect(T.elf.find(m => m.id === a!.id)!.platz).toBe(9);
  T.elf = T.elf.filter(m => m.platz !== 5); wendeLiveAn(w, p, 0, { ...x, formation: '5-3-2' }); expect(T.elf).toHaveLength(10); expect(new Set(T.elf.map(m => m.platz)).size).toBe(10); expect(T.elf.every(m => m.platz >= 0)).toBe(true); while (schritt(w, p)) p.pause = false;
});
test('Verwalten: Varianten, Umbenennen, Löschen, Grenzen', () => {
  const { w, t } = start(), b = leereBibliothek(); merke(b, w, t, { name: 'A', elf: false }); merke(b, w, t, { name: 'Bei Führung', elf: true, eintrag: 1 }); expect(b.eintraege[0].varianten.map(v => v.name)).toEqual(['Grundordnung', 'Bei Führung']);
  setzeIdee(t, 'konter'); merke(b, w, t, { eintrag: 1, nr: 1, elf: false }); expect(b.eintraege[0].varianten[1]).toMatchObject({ name: 'Bei Führung', stil: 'konter' }); benenneUm(b, 1, ' Neu  hier ', 1); expect(b.eintraege[0].varianten[1].name).toBe('Neu hier'); benenneUm(b, 1, ' '); expect(b.eintraege[0].name).toBe('A');
  while (b.eintraege[0].varianten.length < MAX_VARIANTEN) merke(b, w, t, { eintrag: 1, elf: false }); expect(() => merke(b, w, t, { eintrag: 1, elf: false })).toThrow('Varianten'); entferne(b, 1); expect(b.eintraege).toEqual([]); merke(b, w, t, { elf: false }); entferne(b, 1, 0); expect(b.eintraege).toEqual([]); expect(() => entferne(b, 1)).toThrow('nicht mehr');
  for (let i = 0; i < MAX_EINTRAEGE; i++) merke(b, w, t, { elf: false }); expect(() => merke(b, w, t, { elf: false })).toThrow('passen nicht'); expect(() => wendeAn(w, w.vereine.v0, { ...b.eintraege[0].varianten[0], formation: 'x' })).toThrow('nicht mehr lesen');
  const f = schief(); merkeFormation(b, f); expect(() => merkeFormation(b, f)).toThrow('gibt es schon'); expect(() => merkeFormation(b, '4-3-3')).toThrow(); expect(() => merkeFormation(b, formationsKennung('4-4-2', FORMATIONEN['4-3-3']))).toThrow('gibt es schon'); merkeFormation(b, schief('Anders'), f); expect(b.formationen.map(formationsname)).toEqual(['Anders']); vergissFormation(b, b.formationen[0]); expect(b.formationen).toEqual([]);
});
test('Die Bibliothek gilt in allen Karrieren, übersteht Neustart und Löschen, Spielstand und Export kennen eigene Formationen', async () => {
  const a = await Ablage.oeffne('bib'), s = new Sitzung(a, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); expect((await a.sammlung('taktiken'))).toBeNull();
  await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); const f = schief(); await s.formationMerken(f); await s.taktik({ formation: f, stil: 'konter' }); await s.taktikMerken({ name: 'Mein System', elf: false }); expect((await s.bibliothek()).jetzt).toEqual({ eintrag: 1, nr: 0 }); const datei = await s.exportiere('trainer-1');
  const zwei = new Sitzung(a, () => 6); await zwei.neu({ platz: 'trainer-2', verein: 'v2', nutzer: 'Ich' }); expect((await zwei.bibliothek()).jetzt).toBeNull(); expect(await zwei.taktikAnwenden(1, 0)).toEqual([]); expect((await zwei.zeige('taktik')).formation).toBe(f); await zwei.loesche('trainer-1'); expect((await zwei.bibliothek()).eintraege).toHaveLength(1);
  while ((await zwei.weiter('spiel')) !== 'spiel'); let b = await zwei.liveStart(); await zwei.liveSchritt(30); await zwei.liveTaktik({ formation: '4-4-2', stil: 'tikitaka' }); b = await zwei.liveGespeichert(1, 0); expect(b.teams[b.mein]).toMatchObject({ formation: f, stil: 'konter' }); expect((await zwei.bibliothek()).jetzt).toEqual({ eintrag: 1, nr: 0 });
  const drei = new Sitzung(a); expect((await drei.lade('trainer-2')).live).toBe(true); b = await drei.liveStart(); expect(b.teams[b.mein].formation).toBe(f); while (!b.fertig) b = await drei.liveSchritt(50); await drei.liveAbschluss();
  const fremd = new Sitzung(await Ablage.oeffne('bib2')); await fremd.importiere('trainer-1', datei.inhalt); await fremd.lade('trainer-1'); expect((await fremd.zeige('taktik')).plaetze[7].pos).toBe('OM'); expect((await fremd.bibliothek()).eintraege).toEqual([]);
});
test('Als Sportdirektor entscheidet weiter der Trainer', async () => {
  const s = new Sitzung(await Ablage.oeffne('bib3'), () => 5); await s.ladeDaten(JSON.stringify(testdaten())); await s.neu({ platz: 'sportdirektor-1', verein: 'v1', nutzer: 'Ich' }); await expect(s.taktikMerken({ name: 'x', elf: false })).rejects.toThrow('Trainer');
});
