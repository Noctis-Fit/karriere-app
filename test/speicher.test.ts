import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { eigenesSpielHeute, weiter } from '../src/kern/tag.ts';
import { entpackeWelt, liesZeilen, packeWelt, schreibeZeilen } from '../src/speicher/packen.ts';
import { Sitzung } from '../src/sitzung.ts';
import { Ablage, entpacke, entpackeZeilen, verpacke } from '../src/speicher/ablage.ts';
import { testdaten, testwelt } from './hilfe.ts';

let n = 0;
async function neu() { const name = `t${n++}`, a = await Ablage.oeffne(name), s = new Sitzung(a, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); return { a, s, name }; }
test('sechs Karrieren laufen getrennt nebeneinander', async () => {
  const { s } = await neu();
  for (const m of ['trainer', 'sportdirektor']) for (const i of [1, 2, 3]) await s.neu({ platz: `${m}-${i}`, verein: `v${i}`, nutzer: 'Ich' });
  await s.lade('trainer-2'); await s.weiter('woche');
  const p = (await s.start()).plaetze.filter(x => x.stand); expect(p.map(x => x.stand!.datum)).toEqual(['2026-07-01', '2026-07-08', ...Array(4).fill('2026-07-01')]); expect(p.map(x => x.stand!.verein)).toEqual(['v1', 'v2', 'v3', 'v1', 'v2', 'v3']);
  await expect(s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'x' })).rejects.toThrow('belegt');
  await s.loesche('trainer-1'); expect((await s.start()).plaetze[0].stand).toBeNull(); expect((await s.start()).plaetze[1].stand).not.toBeNull();
});
test('beschädigte neueste Fassung: die vorige wird geladen', async () => {
  const { a, s } = await neu(); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); await s.weiter('tag'); await s.weiter('tag'); await s.weiter('tag');
  const m = (await a.uebersicht())[0]; expect(m.fassungen.length).toBe(3);
  const db = (a as any).db as IDBDatabase, t = db.transaction('staende', 'readwrite'); t.objectStore('staende').put(new Uint8Array(50), `trainer-1/${m.fassungen[2]}`); await new Promise(r => { t.oncomplete = r; });
  expect((await s.lade('trainer-1')).hinweis).toContain('beschädigt'); expect((await s.zeige('kopf')).datum).toBe('2026-07-03');
});
test('Exportdatei lässt sich auf anderem Gerät laden, fehlerhafte wird abgelehnt', async () => {
  const x = await neu(), y = await neu(); await x.s.neu({ platz: 'trainer-1', verein: 'v3', nutzer: 'Ich' }); await x.s.weiter('spiel');
  const d = await x.s.exportiere('trainer-1'); await y.s.importiere('trainer-2', d.inhalt); await y.s.lade('trainer-2');
  expect(await y.s.zeige('kader', 'v3')).toEqual(await x.s.zeige('kader', 'v3'));
  await expect(y.s.importiere('sportdirektor-1', d.inhalt)).rejects.toThrow('Modus Cheftrainer');
  const k = d.inhalt.slice(); k[200] ^= 1; await expect(y.s.importiere('trainer-3', k)).rejects.toThrow('beschädigt'); await expect(entpacke(new Uint8Array(3))).rejects.toThrow();
  expect(await entpacke(await verpacke('Grüße'))).toBe('Grüße');
});
test('Live-Spiel überlebt das Schließen der App und wird genau einmal gewertet', async () => {
  const { a, s } = await neu(); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); while ((await s.weiter('spiel')) !== 'spiel');
  await s.liveStart(); let b = await s.liveSchritt(60);
  const raus = b.teams[b.mein].elf[5].id, rein = b.teams[b.mein].bank[2].id; b = await s.liveWechsel(raus, rein); await s.liveTaktik({ formation: '3-5-2', ausrichtung: 1 });
  const zwei = new Sitzung(a); expect((await zwei.lade('trainer-1')).live).toBe(true); b = await zwei.liveStart();
  expect(b.schritt).toBe(60); expect(b.teams[b.mein].formation).toBe('3-5-2'); expect(b.teams[b.mein].wechselFrei).toBe(4);
  await expect(zwei.weiter('tag')).rejects.toThrow('laufende');
  while (!b.fertig) b = await zwei.liveSchritt(50); const id = await zwei.liveAbschluss();
  const r = await zwei.zeige('bericht', id); expect(r.erg).toEqual(b.tore); expect(r.ereignisse.length).toBe(b.anzahl); await expect(zwei.liveAbschluss()).rejects.toThrow(); expect(eigenesSpielHeute((zwei as any).w)).toBeNull();
});
test('Sportdirektor kann zuschauen, aber nicht eingreifen', async () => {
  const { s } = await neu(); await s.neu({ platz: 'sportdirektor-1', verein: 'v1', nutzer: 'Ich' }); await expect(s.taktik({ formation: '4-4-2' })).rejects.toThrow('Trainer');
  while ((await s.weiter('spiel')) !== 'spiel'); const b = await s.liveStart(); await expect(s.liveWechsel(b.teams[b.mein].elf[3].id, b.teams[b.mein].bank[0].id)).rejects.toThrow('Trainer'); expect((await s.liveSchritt(500)).pause).toBe(true);
});
test('Aufstellung: tauschen, von der Bank holen, Tribüne, Formation wechseln', async () => {
  const { s } = await neu(); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' });
  const t = await s.zeige('taktik'), id = (i: number) => t.plaetze[i].spieler!.id, ids = async () => { const x = await s.zeige('taktik'); return { elf: x.plaetze.map(p => p.spieler!.id), bank: x.bank.map(b => b.id), rest: x.rest.map(r => r.id) }; };
  await s.setzeEin({ ort: 'elf', nr: 2 }, id(3)); let n = await ids(); expect([n.elf[2], n.elf[3]]).toEqual([id(3), id(2)]);
  await s.setzeEin({ ort: 'elf', nr: 10 }, t.bank[1].id); n = await ids(); expect(n.elf[10]).toBe(t.bank[1].id); expect(n.bank[1]).toBe(id(10));
  await s.setzeEin({ ort: 'elf', nr: 5 }, t.rest[0].id); n = await ids(); expect(n.rest).toContain(id(5));
  await s.taktik({ formation: '3-4-3' }); const m = await ids(); expect([...m.elf].sort()).toEqual([...n.elf].sort());
  expect(new Set([...m.elf, ...m.bank, ...m.rest]).size).toBe(25);
});
test('falsche Kaderdateien werden abgelehnt', async () => {
  const { s } = await neu(); await expect(s.ladeDaten('x')).rejects.toThrow('lesen'); await expect(s.ladeDaten('{}')).rejects.toThrow('gültige');
  const d = testdaten(); d.spieler[0].verein = 'weg'; await expect(s.ladeDaten(JSON.stringify(d))).rejects.toThrow('unbekannten Verein');
});
test('der Startbildschirm kennt die Lage der zuletzt gespielten Karriere, auch bei alten Ständen', async () => {
  const { a, s } = await neu(); expect((await s.start()).zuletzt).toBeNull();
  await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); await new Promise(r => setTimeout(r, 5)); await s.neu({ platz: 'sportdirektor-2', verein: 'v2', nutzer: 'Ich' }); for (let i = 0; i < 20 && await s.weiter('spiel') !== 'spiel'; i++);
  let x = await s.start(); expect(x.zuletzt).toBe('sportdirektor-2'); let l = x.plaetze.find(p => p.platz === x.zuletzt)!.stand!.lage!; expect(l).toMatchObject({ liga: 'Testliga', land: 'GER', platz: null, punkte: 0 }); expect(l.naechstes).not.toBeNull(); expect(l.news!.titel).toBeTruthy();
  await s.sofort(); x = await s.start(); l = x.plaetze.find(p => p.platz === x.zuletzt)!.stand!.lage!; const t = (await s.zeige('liga')).tabelle.find(z => z.ich)!; expect([l.platz, l.punkte]).toEqual([t.platz, t.punkte]);
  // Stand aus einer älteren Fassung der App: ohne Kurzfassung
  const o = ((a as any).db as IDBDatabase).transaction('meta', 'readwrite').objectStore('meta'), m = await new Promise<any>(r => { const q = o.get('sportdirektor-2'); q.onsuccess = () => r(q.result); }); delete m.lage; o.put(m, 'sportdirektor-2'); await new Promise(r => { o.transaction.oncomplete = r; });
  expect((await s.start()).plaetze.find(p => p.platz === 'sportdirektor-2')!.stand!.lage).toEqual(l);
});
test('Gepackte Spielwelt ergibt beim Laden genau dieselbe, die lange Form älterer Stände bleibt lesbar', () => {
  const w = testwelt(); for (let i = 0; i < 12; i++) weiter(w, 'woche'); const l = Object.values(w.spieler);
  l[0].attr[0] = 50.123456; l[1].attr.fill(100); l[2].attr.fill(0); l[3].verletzt = { art: 'Zerrung', bis: '2026-12-01' }; l[4].leiheVon = 'v1';
  const text = JSON.stringify(packeWelt(w)), alt = JSON.stringify(w); expect(entpackeWelt(JSON.parse(text))).toEqual(JSON.parse(alt)); expect(entpackeWelt(JSON.parse(alt))).toEqual(JSON.parse(alt));
  expect(text.length).toBeLessThan(alt.length * 0.75);
});
test('Schnelle Stufen: Szenen kommen lückenlos im Ticker an und enden an Pausen', async () => {
  for (const ab of [0, 2, 4]) {
    const { s } = await neu(); await s.neu({ platz: 'trainer-1', verein: 'v0', nutzer: 'Ich' }); while ((await s.weiter('spiel')) !== 'spiel');
    let b = await s.liveStart(), n = b.anzahl, bilder = 0, gezeigt = 0; const texte = b.ereignisse.map(e => e.min + e.text);
    while (!b.fertig) { const l = await s.liveSzene(ab, n); for (const x of l) { texte.push(...x.ereignisse.map(e => e.min + e.text)); n = x.anzahl; bilder++; if (!x.raffer) gezeigt++; expect(x.schritt).toBeGreaterThan(b.schritt); b = x; } }
    expect(texte.length).toBe(b.anzahl); const id = await s.liveAbschluss(), bericht = await s.zeige('bericht', id); expect(bericht.ereignisse.map(e => e.min + e.text)).toEqual(texte);
    if (ab === 0) expect(gezeigt).toBe(bilder); else expect(gezeigt).toBeLessThan(ab === 4 ? 40 : 110);
  }
});

test('Mit Planer wird gesammelt gesichert, im laufenden Spiel nur die Partie', async () => {
  const a = await Ablage.oeffne(`t${n++}`); let faellig: (() => Promise<void>) | null = null; const s = new Sitzung(a, () => 5, f => { faellig = f; });
  await s.ladeDaten(new Blob([JSON.stringify(testdaten())])); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); expect(await a.uebersicht()).toEqual([]);
  await s.weiter('tag'); await faellig!(); expect((await a.uebersicht())[0]).toMatchObject({ datum: '2026-07-02', fassungen: [1] });
  while ((await s.weiter('spiel')) !== 'spiel'); await s.liveStart(); await s.sichereJetzt(); let b = await s.liveSchritt(60); await s.liveWechsel(b.teams[b.mein].elf[5].id, b.teams[b.mein].bank[2].id); await s.sichereJetzt();
  expect((await a.uebersicht())[0].fassungen).toEqual([1, 2]); // keine neue Fassung, nur das laufende Spiel
  const zwei = new Sitzung(a); expect((await zwei.lade('trainer-1')).live).toBe(true); b = await zwei.liveStart(); expect(b.schritt).toBe(60); expect(b.teams[b.mein].wechselFrei).toBe(4);
  await zwei.liveSchritt(20); const id = await zwei.sofort(); expect((await zwei.zeige('bericht', id)).erg).not.toBeNull(); expect((await new Sitzung(a).lade('trainer-1')).live).toBe(false);
});
test('Zeilen und der einteilige Text älterer Fassungen ergeben dieselbe Spielwelt', async () => {
  const w = testwelt(); for (let i = 0; i < 8; i++) weiter(w, 'woche'); const soll = JSON.parse(JSON.stringify(w)), alt = JSON.stringify({ welt: packeWelt(w), partie: null });
  const neu = await verpacke(schreibeZeilen({ welt: w, partie: null })); expect((await liesZeilen(entpackeZeilen(neu))).welt).toEqual(soll); expect((await liesZeilen(entpackeZeilen(await verpacke(alt)))).welt).toEqual(soll);
  expect([...schreibeZeilen({ welt: w, partie: null })].length).toBeGreaterThan(3);
  expect(Object.keys((await liesZeilen(entpackeZeilen(neu))).welt.spieler)).toEqual(Object.keys(w.spieler));
});
test('laufende Karriere übernimmt Aussehensmerkmale aus einer neuen Kaderdatei', async () => {
  const { a, s } = await neu(); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' }); await s.schliesse(); const d = testdaten(), x = d.spieler[5]; x.aussehen = { haut: 0.3, bart: 'voll' }; await s.ladeDaten(JSON.stringify(d));
  const z = new Sitzung(a); await z.lade('trainer-1'); const welt = (z as unknown as { w: { spieler: Record<string, { name: string; aussehen?: unknown }> } }).w; expect(Object.values(welt.spieler).filter(p => p.aussehen).map(p => [p.name, p.aussehen])).toEqual([[x.name, x.aussehen]]);
});
