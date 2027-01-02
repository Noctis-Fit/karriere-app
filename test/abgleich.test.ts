import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { ergaenzeAus, leereBibliothek, MAX_EINTRAEGE, type Bibliothek, type Variante } from '../src/kern/bibliothek.ts';
import { FORMATIONEN, formationsKennung, formationsname } from '../src/kern/formationen.ts';
import { Sitzung } from '../src/sitzung.ts';
import { baueDatei, istGesichert, liesDatei, vereine, vergleiche } from '../src/speicher/abgleich.ts';
import { Ablage } from '../src/speicher/ablage.ts';
import { testdaten } from './hilfe.ts';

let n = 0, saat = 100;
/** Ein Gerät mit eigenem Speicher */
async function geraet() { const a = await Ablage.oeffne(`abgleich${n++}`), s = new Sitzung(a, () => saat++); await s.ladeDaten(JSON.stringify(testdaten())); return { a, s }; }
type G = Awaited<ReturnType<typeof geraet>>;
const spiele = async ({ s }: G, platz = 'trainer-1', wie = 'woche' as const) => { await s.lade(platz); await s.weiter(wie); await s.schliesse(); };
const datei = async ({ s }: G, platz = 'trainer-1') => (await s.exportiere(platz, 'iPhone')).inhalt;
const datum = async ({ s }: G, platz = 'trainer-1') => (await s.start()).plaetze.find(p => p.platz === platz)!.stand?.datum;
const stand = async ({ s }: G, b: Uint8Array) => (await s.pruefeDatei(b)).stand;
async function zwei() { const x = await geraet(), y = await geraet(); await x.s.neu({ platz: 'trainer-1', verein: 'v3', nutzer: 'Ich' }); await x.s.schliesse(); return { x, y }; }

test('Reihenfolge der Marken entscheidet', () => {
  const a = (marken: string, offen = false) => ({ id: 'k', marken: [...marken], offen });
  expect(vergleiche(a('ab'), a('ab'))).toBe('gleich'); expect(vergleiche(a('ab', true), a('ab'))).toBe('aelter'); expect(vergleiche(a('abc'), a('ab'))).toBe('aelter');
  expect(vergleiche(a('ab'), a('abc'))).toBe('neuer'); expect(vergleiche(a('ab', true), a('abc'))).toBe('konflikt'); expect(vergleiche(a('abx'), a('abc'))).toBe('konflikt'); expect(vergleiche(a('ab'), a(''))).toBe('konflikt');
  expect(vereine([...'abc'], [...'abx'])).toEqual([...'xabc']);
});
test('Hin und her zwischen zwei Geräten, ohne dass etwas verloren geht', async () => {
  const { x, y } = await zwei(), eins = await datei(x); expect(await y.s.pruefeDatei(eins)).toMatchObject({ stand: 'neu', frei: 'trainer-1', hier: null, kopf: { geraet: 'iPhone', vereinName: 'Verein 3' } });
  expect(await y.s.uebernimm(eins, 'laden')).toBe('trainer-1'); expect(await stand(y, eins)).toBe('gleich');
  await y.s.lade('trainer-1'); await y.s.gelesen(); await y.s.schliesse(); expect(await stand(y, eins)).toBe('gleich'); // Öffnen und Lesen machen keinen neuen Stand
  await spiele(y); expect(await stand(y, eins)).toBe('aelter'); const zweite = await datei(y); expect(await stand(x, zweite)).toBe('neuer');
  await x.s.uebernimm(zweite, 'ersetzen'); expect(await datum(x)).toBe(await datum(y)); await spiele(x); expect(await stand(y, await datei(x))).toBe('neuer');
  await x.s.lade('trainer-1'); await y.s.lade('trainer-1'); expect((await x.s.start()).plaetze[0].stand!.sicherungen!.length).toBeGreaterThan(0);
  await expect(y.s.uebernimm(eins, 'laden')).rejects.toThrow('schon');
});
test('Auf beiden Geräten weitergespielt: jede Entscheidung gilt danach auch für das andere Gerät', async () => {
  for (const wie of ['ersetzen', 'behalten', 'beide'] as const) {
    const { x, y } = await zwei(); await y.s.uebernimm(await datei(x), 'laden'); await spiele(x); await spiele(y); await spiele(y); const vonX = await datei(x), dx = await datum(x), dy = await datum(y);
    expect(await stand(y, vonX)).toBe('konflikt'); const ort = await y.s.uebernimm(vonX, wie);
    if (wie === 'ersetzen') { expect(await datum(y)).toBe(dx); expect(await stand(y, vonX)).toBe('gleich'); const alt = (await y.s.start()).plaetze[0].stand!.sicherungen!.at(-1)!; await y.s.lade('trainer-1', alt.nr); expect((await y.s.zeige('kopf')).datum).toBe(dy); await y.s.schliesse(); }
    if (wie === 'behalten') { expect(await datum(y)).toBe(dy); expect(await stand(y, vonX)).toBe('aelter'); expect(await stand(x, await datei(y))).toBe('neuer'); }
    if (wie === 'beide') { expect(ort).toBe('trainer-2'); expect([await datum(y), await datum(y, 'trainer-2')]).toEqual([dy, dx]); expect(await stand(x, await datei(y, 'trainer-2'))).toBe('neu'); }
  }
});
test('Zurück auf einen älteren Stand gilt als neue Entscheidung', async () => {
  const { x, y } = await zwei(), alt = await datei(x); await spiele(x); const neu = await datei(x); await y.s.uebernimm(neu, 'laden'); await x.s.uebernimm(alt, 'ersetzen'); expect(await datum(x)).toBe('2026-07-01');
  expect(await stand(x, neu)).toBe('aelter'); expect(await stand(y, await datei(x))).toBe('neuer');
});
test('Laufendes Spiel wandert mit, danach zählt jede weitere Szene als Änderung', async () => {
  const { x, y } = await zwei(); await x.s.lade('trainer-1'); while (await x.s.weiter('spiel') !== 'spiel'); await x.s.liveStart(); await x.s.liveSchritt(60);
  const b = await datei(x); await y.s.uebernimm(b, 'laden'); expect(await stand(y, b)).toBe('gleich'); expect((await y.s.lade('trainer-1')).live).toBe(true); expect((await y.s.liveStart()).schritt).toBe(60);
  await x.s.liveSchritt(30); await x.s.sichereJetzt(); expect(await stand(x, b)).toBe('aelter');
});
test('Karrieren und Dateien aus älteren Fassungen der App', async () => {
  const { x, y } = await zwei(), alt = liesDatei(await datei(x)).stand; // genau so sah die Datei früher aus
  const m = (await x.a.meta('trainer-1'))!; delete m.abgleich; const t = ((x.a as any).db as IDBDatabase).transaction('meta', 'readwrite'); t.objectStore('meta').put(m, 'trainer-1'); await new Promise(r => { t.oncomplete = r; });
  expect(await x.s.pruefeDatei(alt)).toMatchObject({ stand: 'konflikt', unklar: true, hier: { platz: 'trainer-1' } });
  expect(await y.s.pruefeDatei(alt)).toMatchObject({ stand: 'neu', unklar: true, kopf: { vereinName: 'Verein 3' } }); await y.s.uebernimm(alt, 'laden'); await y.s.lade('trainer-1');
  expect((await x.s.pruefeDatei(await datei(y))).hier?.platz).toBe('trainer-1');
});
test('Beschädigte und fremde Dateien ändern nichts, volle Plätze werden gemeldet', async () => {
  const { x, y } = await zwei(), b = await datei(x); await y.s.uebernimm(b, 'laden'); await spiele(y); const vorher = await y.a.uebersicht();
  for (const i of [30, b.length - 5]) { const k = b.slice(); k[i] ^= 1; await expect(y.s.uebernimm(k, 'ersetzen')).rejects.toThrow('beschädigt'); }
  await expect(y.s.pruefeDatei(b.slice(0, b.length - 100))).rejects.toThrow('beschädigt'); await expect(y.s.pruefeDatei(new TextEncoder().encode('{"format":1,"vereine":[]}'))).rejects.toThrow('keine Spielstand-Datei');
  // Prüfsumme stimmt, der Inhalt ist trotzdem kein Spielstand
  const { kopf } = liesDatei(b), { verpacke } = await import('../src/speicher/ablage.ts'); await expect(y.s.uebernimm(baueDatei(kopf!, await verpacke('{}')), 'ersetzen')).rejects.toThrow(); expect(await y.a.uebersicht()).toEqual(vorher);
  const z = await geraet(); for (const i of [1, 2, 3]) await z.s.neu({ platz: `trainer-${i}`, verein: 'v1', nutzer: 'Ich' }); await z.s.schliesse(); expect((await z.s.pruefeDatei(b)).frei).toBeNull(); await expect(z.s.uebernimm(b, 'laden')).rejects.toThrow('belegt');
});
test('Als gesichert gilt nur, was der Nutzer abgelegt hat', async () => {
  const { x } = await zwei(), a = async () => (await x.s.start()).plaetze[0].stand!.abgleich!, d = await x.s.exportiere('trainer-1'); expect(istGesichert(await a())).toBe(false); expect(d.name).toMatch(/^Verein 3, Trainer 1, 2026-07-01, gesichert \d{4}-\d\d-\d\d \d\d\.\d\d\.karriere$/);
  await x.s.merkeGesichert([d]); expect(istGesichert(await a())).toBe(true); await spiele(x); expect(istGesichert(await a())).toBe(false);
});
test('Gespeicherte Taktiken wandern mit, ohne eigene zu ändern oder zu verdoppeln', async () => {
  const { x, y } = await zwei(), namen = async (g: G) => ((await g.a.sammlung<Bibliothek>('taktiken')) ?? leereBibliothek()).eintraege.map(e => e.name), f = formationsKennung('Mein System', FORMATIONEN['4-3-3']), g = formationsKennung('Mein System', FORMATIONEN['4-4-2']);
  await x.s.lade('trainer-1'); await x.s.taktikMerken({ name: 'Pressing', elf: false }); await x.s.formationMerken(f); await x.s.schliesse(); const b = await datei(x);
  expect((await y.s.pruefeDatei(b)).taktiken).toEqual({ taktiken: 1, formationen: 1, voll: 0 }); await y.s.uebernimm(b, 'laden'); expect(await namen(y)).toEqual([]); // nur auf Wunsch
  await y.s.lade('trainer-1'); await y.s.taktik({ ausrichtung: 1 }); await y.s.taktikMerken({ name: 'Pressing', elf: false }); await y.s.formationMerken(g); const vorher = (await y.s.bibliothek()).eintraege[0];
  expect(await y.s.uebernimmTaktiken(b)).toEqual({ taktiken: 1, formationen: 1, voll: 0 }); expect(await y.s.uebernimmTaktiken(b)).toEqual({ taktiken: 0, formationen: 0, voll: 0 });
  const by = await y.s.bibliothek(); expect(by.eintraege.map(e => e.name)).toEqual(['Pressing', 'Pressing (iPhone)']); expect(by.eintraege[0]).toEqual(vorher); expect(new Set(by.eintraege.map(e => e.id)).size).toBe(2); expect(by.formationen.map(formationsname)).toEqual(['Mein System', 'Mein System (iPhone)']); await y.s.schliesse();
  const zurueck = (await y.s.exportiere('trainer-1', 'iPad')).inhalt; expect(await x.s.uebernimmTaktiken(zurueck)).toEqual({ taktiken: 1, formationen: 1, voll: 0 }); await x.s.lade('trainer-1'); expect(await namen(x)).toEqual(['Pressing', 'Pressing (iPad)']);
  expect(await y.s.uebernimmTaktiken((await x.s.exportiere('trainer-1', 'iPhone')).inhalt)).toEqual({ taktiken: 0, formationen: 0, voll: 0 });
});
test('Taktiken: Obergrenze und Unlesbares', () => {
  const v = { name: 'Grundordnung', formation: '4-3-3', stil: 'ausgewogen', ausrichtung: 0, pressing: 0, rollen: Array(11).fill(null), anweisungen: Array(11).fill(null) } as unknown as Variante, bib = (n: number, ab = 0): Bibliothek => ({ fassung: 1, formationen: [], eintraege: Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `T${ab + i}`, varianten: [{ ...v, name: `V${ab + i}` }] })) });
  const b = bib(MAX_EINTRAEGE - 1); expect(ergaenzeAus(b, bib(3, 100), 'iPad')).toEqual({ taktiken: 1, formationen: 0, voll: 2 }); expect(b.eintraege).toHaveLength(MAX_EINTRAEGE);
  const l = leereBibliothek(); expect(ergaenzeAus(l, { fassung: 1, formationen: ['kaputt', '4-3-3'], eintraege: [{ id: 1, name: 'x', varianten: [{ ...v, formation: 'weg' }] }] }, 'iPad')).toEqual({ taktiken: 0, formationen: 0, voll: 0 }); expect(l).toEqual(leereBibliothek());
});
test('Auch Karrieren als Fußballer und im gemeinsamen Modus wandern hin und her', async () => {
  for (const modus of ['spieler', 'alles']) {
    const x = await geraet(), y = await geraet(), p = `${modus}-1`; await x.s.neu({ platz: p, verein: 'v5', nutzer: '', ich: { art: 'neu', name: 'Max Muster', pos: 'ST', nat: 'GER', alter: 19, cm: 184, talent: 'gross' } }); await x.s.schliesse();
    const b = await datei(x, p); expect(await y.s.pruefeDatei(b)).toMatchObject({ stand: 'neu', frei: p }); expect(await y.s.uebernimm(b, 'laden')).toBe(p); await spiele(y, p); expect(await stand(x, await datei(y, p))).toBe('neuer');
  }
});
