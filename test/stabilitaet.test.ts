import 'fake-indexeddb/auto';
import { expect, test, vi } from 'vitest';
import { baueKaderspeicher, kader, kaderstaerke, mitKaderspeicher, rangImKader, staerken, wechsleImSpeicher } from '../src/kern/aufstellung.ts';
import { entferneDoppelte, pruefeWelt } from '../src/kern/pruefung.ts';
import { spieleAm, spieleDerLiga, spieleVonVerein } from '../src/kern/spielbuch.ts';
import { staerke } from '../src/kern/staerke.ts';
import * as tag from '../src/kern/tag.ts';
import { stelleUm, VERSION } from '../src/kern/version.ts';
import { pruefeStartdaten, Sitzung } from '../src/sitzung.ts';
import { Ablage, entpackeZeilen, verpacke } from '../src/speicher/ablage.ts';
import { liesZeilen, schreibeZeilen } from '../src/speicher/packen.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
let n = 0;
async function neu() { const a = await Ablage.oeffne(`stabil${n++}`), s = new Sitzung(a, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); return { a, s }; }
const kopf = async (a: Ablage) => (await a.uebersicht())[0];
async function ersetze(a: Ablage, nr: number, b: Uint8Array) { const t = ((a as any).db as IDBDatabase).transaction('staende', 'readwrite'); t.objectStore('staende').put(b, `trainer-1/${nr}`); await new Promise(r => { t.oncomplete = r; }); }
const rechne = async (s: Sitzung, tage: number) => { const w = (s as any).w; for (let i = 0; i < tage; i++) { if (tag.eigenesSpielHeute(w)) tag.spieleDesTages(w); if (w.vorstand) w.vorstand.vertrauen = 90; tag.weiter(w, 'tag'); } await s.sichereJetzt(); await s.gelesen(); };

test('Verzeichnis der Spiele liefert über eine Saison dasselbe wie das Durchsuchen der Liste', () => {
  const w = testwelt('trainer', 7, testdaten(24)); // 24 Vereine: über 400 Spiele, also mit Verzeichnis
  for (let i = 0; w.datum < '2027-07-20' && i < 400; i++) {
    expect(spieleAm(w, w.datum)).toEqual(w.spiele.filter(s => s.datum === w.datum)); for (const v of ['v0', 'v9']) expect(spieleVonVerein(w, v)).toEqual(w.spiele.filter(s => s.h === v || s.a === v));
    expect(spieleDerLiga(w.spiele, 'de1')).toEqual(w.spiele.filter(s => s.liga === 'de1')); if (tag.eigenesSpielHeute(w)) tag.spieleDesTages(w); if (w.vorstand) w.vorstand.vertrauen = 90; tag.weiter(w, 'woche');
  }
  expect(w.saison).toBe(2027); expect(entferneDoppelte(w)).toBe(0);
});
test('Kaderspeicher stimmt nach Wechseln und nach dem Neuaufbau mit der Spielerliste überein', () => {
  const w = testwelt(), frisch = (v: string) => Object.values(w.spieler).filter(s => s.verein === v), gleich = () => { for (const v of ['v0', 'v1', 'v2']) {
    expect(new Set(kader(w, v))).toEqual(new Set(frisch(v))); const st = frisch(v).map(staerke).sort((a, b) => b - a); expect([...staerken(w, v)]).toEqual(st); for (const s of frisch(v)) expect(rangImKader(w, s)).toBe(st.filter(x => x > staerke(s)).length);
  } };
  mitKaderspeicher(() => { gleich(); const vorher = kaderstaerke(w, 'v1', 0), s = kader(w, 'v0').sort((a, b) => staerke(b) - staerke(a))[0]; wechsleImSpeicher(s, 'v1'); gleich(); expect(kaderstaerke(w, 'v1', 0)).not.toBe(vorher); wechsleImSpeicher(s, null); gleich(); const lege = baueKaderspeicher(w); for (const x of Object.values(w.spieler)) if (x.verein) lege(x); gleich(); });
});
test('Lebensläufe überstehen das Speichern, Unbekanntes bleibt ungekürzt', async () => {
  const w = testwelt(), l = Object.values(w.spieler), e = { saison: 2020, verein: 'v3', sp: 30, min: 2500, tore: 4, vor: 2, gelb: 3, rot: 0, note: 7.1 };
  l[0].hist = [e, { ...e, saison: 2021, pokal: { sp: 2, min: 180, tore: 1, vor: 0, gelb: 0, rot: 0, note: 6.8 } }]; l[1].hist = [{ ...e, neuesFeld: 1 } as any, e]; l[2].hist = [{ ...e, verein: 'a;b' }];
  const zeilen = [...schreibeZeilen({ welt: w, partie: null })]; expect(zeilen.join('')).toContain('v3,2020,30,2500'); expect((await liesZeilen(entpackeZeilen(await verpacke(zeilen)))).welt).toEqual(JSON.parse(JSON.stringify(w)));
});
test('Umstellung alter Stände kürzt nur Nachkommastellen', () => {
  const w: any = structuredClone(testwelt()), s: any = Object.values(w.spieler)[0]; w.version = 2; s.pot = 81.23456; s.form = -0.4567; s.hist = [{ saison: 2020, verein: 'v3', sp: 3, min: 200, tore: 1, vor: 0, gelb: 0, rot: 0, note: 7.123456 }];
  const vorher = structuredClone(w); stelleUm(w); expect(w.version).toBe(VERSION); expect(s.pot).toBeCloseTo(81.23, 5); expect(s.form).toBeCloseTo(-0.46, 5); expect(s.hist[0]).toEqual({ ...vorher.spieler[s.id].hist[0], note: 7.1 }); expect(w.spiele).toEqual(vorher.spiele); expect(Object.keys(w.spieler).length).toBe(Object.keys(vorher.spieler).length);
});
test('Unbekannte Positionen in der Kaderdatei werden als Schätzung ersetzt', () => {
  const d = testdaten(); (d.spieler[4] as any).pos = 'FELD'; expect(pruefeStartdaten(d).spieler[4]).toMatchObject({ pos: 'ZM', posStatus: 'geschätzt' });
});
test('Prüfung erkennt unvollständige Welten und entfernt Doppeltes, das gespielte Spiel bleibt', () => {
  const w = testwelt(); pruefeWelt(w); const s = w.spiele[3], zahl = w.spiele.length; w.spiele.push({ ...s, erg: [2, 1] }); expect(entferneDoppelte(w)).toBe(1); expect(w.spiele.length).toBe(zahl); expect(w.spiele[3].erg).toEqual([2, 1]);
  expect(() => pruefeWelt({ ...w, spieler: {} })).toThrow('Spieler fehlen'); expect(() => pruefeWelt({ ...w, verein: 'weg' })).toThrow('Dein Verein fehlt');
});

test('Ältere Sicherungen bleiben liegen und lassen sich zurückholen, der jetzige Stand geht dabei nicht verloren', async () => {
  const { a, s } = await neu(); for (let i = 0; i < 10; i++) await rechne(s, 30);
  const m = await kopf(a), db = (a as any).db as IDBDatabase; expect(m.fassungen.length).toBe(3); expect(m.sicherungen!.length).toBe(3); expect(m.sicherungen![0].datum).toBe('2026-07-01'); const jetzt = m.datum;
  const schluessel = await new Promise<string[]>(r => { const q = db.transaction('staende').objectStore('staende').getAllKeys(); q.onsuccess = () => r(q.result as string[]); }); expect(new Set(schluessel)).toEqual(new Set([...m.fassungen, ...m.sicherungen!.map(x => x.nr)].map(x => `trainer-1/${x}`))); // keine verwaisten Stände
  await s.lade('trainer-1', m.sicherungen![1].nr); expect((await s.zeige('kopf')).datum).toBe(m.sicherungen![1].datum); const k = await kopf(a); expect(k.datum).toBe(m.sicherungen![1].datum); expect(k.sicherungen!.length).toBe(3); const alt = k.sicherungen!.find(x => x.datum === jetzt)!;
  for (let i = 0; i < 5; i++) await s.gelesen(); await s.lade('trainer-1', alt.nr); expect((await s.zeige('kopf')).datum).toBe(jetzt);
  await expect(s.lade('trainer-1', 999)).rejects.toThrow('nicht mehr öffnen'); await s.lade('trainer-1'); await s.loesche('trainer-1'); expect(await a.uebersicht()).toEqual([]);
});
test('Auch ein Stand mit gültiger Prüfsumme, aber unbrauchbarem Inhalt, führt zur vorigen Fassung', async () => {
  const { a, s } = await neu(); for (let i = 0; i < 4; i++) await rechne(s, 1); const m = await kopf(a); for (const f of m.fassungen) await ersetze(a, f, await verpacke('{"zeilen":1,"welt":{"version":3,"spieler":{},"spiele":[],"vereine":{}}}'));
  const r = await s.lade('trainer-1'); expect(r.hinweis).toContain('1.7.2026'); expect((await s.zeige('kopf')).datum).toBe('2026-07-01');
  await ersetze(a, m.fassungen[2], await verpacke('{"zeilen":1,"welt":{"version":99,"spieler":{},"spiele":[],"vereine":{}}}')); await expect(s.lade('trainer-1')).rejects.toThrow('neueren App-Version');
});
test('Alte Meta-Daten ohne Sicherungen: vor der Umstellung bleibt der alte Stand erhalten', async () => {
  const { a, s } = await neu(); const w = structuredClone((s as any).w); w.version = 2; await ersetze(a, 1, await verpacke(schreibeZeilen({ welt: w, partie: null })));
  const { sicherungen: _, ...ohne } = await kopf(a), t = ((a as any).db as IDBDatabase).transaction('meta', 'readwrite'); t.objectStore('meta').put(ohne, 'trainer-1'); await new Promise(r => { t.oncomplete = r; });
  await s.lade('trainer-1'); expect((await kopf(a)).sicherungen!.map(x => x.nr)).toEqual([1]); for (let i = 0; i < 5; i++) await s.gelesen(); await s.lade('trainer-1', 1); expect((await s.zeige('kopf')).datum).toBe('2026-07-01');
});
test('Bricht eine Berechnung mit einem Programmfehler ab, gilt wieder der gespeicherte Stand', async () => {
  const { a, s } = await neu(); await s.weiter('tag'); const vorher = (await kopf(a)).fassungen; const w = (s as any).w; w.datum = '2026-07-20'; w.vereine.v1.taktik = null; w.ligen = null;
  const fehler = await s.weiter('woche').catch(e => e); expect(fehler.name).toBe('Rechenfehler'); expect(fehler.message).toContain('wieder geladen'); expect(fehler.cause.name).toBe('TypeError');
  expect((await s.zeige('kopf')).datum).toBe('2026-07-02'); expect((await kopf(a)).fassungen).toEqual(vorher); await s.weiter('tag'); expect((await s.zeige('kopf')).datum).toBe('2026-07-03');
});
test('Tempo: eine Etappe rechnet höchstens so viele Tage wie gewünscht', async () => {
  const { s } = await neu(), o = { spiele: true, nachrichten: false }; expect(await s.simuliere('2026-07-20', { ...o, tage: 1 })).toMatchObject({ datum: '2026-07-02', halt: null }); expect((await s.simuliere('2026-07-20', { ...o, tage: 7 })).datum <= '2026-07-09').toBe(true);
  let e; do e = await s.simuliere('2026-07-20', { ...o, tage: 7 }); while (!e.halt); expect(e).toMatchObject({ datum: '2026-07-20', halt: 'ziel' });
});
