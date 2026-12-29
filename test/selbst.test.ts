import { expect, test } from 'vitest';
import 'fake-indexeddb/auto';
import { Ablage } from '../src/speicher/ablage.ts';
import { chancenbild } from '../src/ansichten.ts';
import { Chance } from '../src/3d/chance.ts';
import { auftragAus, moeglich, type Auftrag, type Chancenergebnis } from '../src/kern/selbst.ts';
import { neuePartie, schritt, type Partie } from '../src/kern/spiel.ts';
import { Sitzung } from '../src/sitzung.ts';
import { testdaten, testwelt } from './hilfe.ts';
import { entscheide } from './testspieler.ts';

const w = testwelt(), ohneTw = undefined;
/** Spielt eine Partie wie die Sitzung: Schritt rechnen, bei einer eigenen Chance zurück und mit dem Ergebnis noch einmal. */
function partie(n: number, mein: 0 | 1, loese: (p: Partie, a: Auftrag) => Chancenergebnis | null) {
  let p = neuePartie(w, w.spiele[n % w.spiele.length]), weiter = true, chancen = 0; p.zufall += n * 7919;
  while (weiter) { const vorher = moeglich(p, mein) ? JSON.stringify(p) : null, konter = p.konter; weiter = schritt(w, p); const a = vorher && auftragAus(p, mein, konter, ohneTw); if (a) { chancen++; p = JSON.parse(vorher!); a.saat = p.zufall; const f = loese(p, a); if (f) p.fest = f; weiter = schritt(w, p); expect(p.fest).toBeUndefined(); } }
  return { p, chancen };
}
test('Ausgelassene Chancen ändern nichts am Spiel', () => {
  for (let n = 0; n < 6; n++) { const a = neuePartie(w, w.spiele[n]); a.zufall += n * 7919; while (schritt(w, a)); const { p } = partie(n, (n % 2) as 0 | 1, () => null); expect(JSON.parse(JSON.stringify(p))).toEqual(JSON.parse(JSON.stringify(a))); }
}, 60_000);
test('Das gespielte Ergebnis zählt: Stand, Torschütze, Vorlage und Schüsse stimmen', () => {
  const alle = ['tor', 'gehalten', 'vorbei', 'pfosten', 'geblockt', 'verloren', 'abseits'] as const; let i = 0;
  for (let n = 0; n < 12; n++) { const mein = (n % 2) as 0 | 1; let vor: { p: Partie; tore: number; a: Auftrag; f: Chancenergebnis } | null = null, soll = 0;
    const { p } = partie(n, mein, (q, a) => { const f: Chancenergebnis = { ausgang: alle[i++ % alle.length], schuetze: a.ziel ?? a.am, vorlage: a.ziel ? a.am : null, kopf: a.art === 'flanke' }; if (f.ausgang === 'tor' && !q.elfer) soll++; vor = { p: q, tore: q.tore[mein], a, f }; return f; });
    const tore = p.ereignisse.filter(e => e.art === 'tor' && e.team === mein); expect(tore.length).toBe(p.tore[mein]); expect(p.tore[mein]).toBeGreaterThanOrEqual(soll); expect(vor === null || (vor as { a: Auftrag }).a.quote > 0).toBe(true); expect(p.werte[mein].schuesse).toBeGreaterThanOrEqual(p.werte[mein].aufsTor); }
}, 60_000);
test('Selbst gespielte Chancen: Zahl je Spiel und Tore bleiben im Rahmen', () => {
  let chancen = 0, mit = 0, ohne = 0, quote = 0, tore = 0; const N = 60, arten: Record<string, number> = {}, enden: Record<string, number> = {};
  for (let n = 0; n < N; n++) { const mein = (n % 2) as 0 | 1, r = partie(n, mein, (p, a) => {
      const b = chancenbild(w, p, a, mein), c = new Chance(a.art, [b.teams[0].elf, b.teams[1].elf], a.saat, a); expect(c.am.m.id).toBe(a.am); if (a.ziel) expect(c.leute.some(f => !f.team && f.m.id === a.ziel)).toBe(true); expect(new Set(c.leute.map(f => f.m.id)).size).toBe(c.leute.length);
      for (let i = 0; i < 4000 && !c.ausgang; i++) { if (c.phase === 'wahl') entscheide(c); c.rechne(1 / 60); } const f = c.ergebnis; expect(c.ausgang).not.toBeNull(); expect(f.ausgang === 'tor').toBe(c.ausgang === 'tor'); if (f.schuetze) expect(p.teams[mein].elf.some(m => m.id === f.schuetze)).toBe(true);
      arten[a.art] = (arten[a.art] ?? 0) + 1; enden[f.ausgang] = (enden[f.ausgang] ?? 0) + 1; quote += a.quote; if (f.ausgang === 'tor') tore++; return f; }); chancen += r.chancen; mit += r.p.tore[mein]; const o = neuePartie(w, w.spiele[n % w.spiele.length]); o.zufall += n * 7919; while (schritt(w, o)); ohne += o.tore[mein]; }
  console.log({ jeSpiel: chancen / N, mit: mit / N, ohne: ohne / N, soll: quote / chancen, ist: tore / chancen, arten, enden }); expect(chancen / N).toBeGreaterThan(1.5); expect(chancen / N).toBeLessThan(7); expect(mit / N).toBeLessThan(ohne / N + 1); expect(mit / N).toBeGreaterThan(ohne / N - 0.7);
}, 120_000);
test('Sitzung: Das Live-Spiel hält vor eigenen Chancen, nimmt das Ergebnis an und übersteht ein Neuladen', async () => {
  const ablage = await Ablage.oeffne('selbst'), s = new Sitzung(ablage, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); await s.neu({ platz: 'trainer-1', verein: 'v1', nutzer: 'Ich' });
  for (let i = 0; i < 80; i++) { const b = await s.liveStart().catch(() => null); if (b) break; await s.weiter('spiel'); }
  const partie = () => (s as unknown as { p: Partie }).p; let n = 0, gehalten = 0, tore = 0, chancen = 0, geladen = false;
  while (!partie().fertig) {
    const l = await s.liveSzene(3, n, true), x = l.at(-1)!; for (const b of l) { expect(b.anzahl).toBe(n + b.ereignisse.length); n = b.anzahl; } if (!x.chance) continue; chancen++; expect(x.gewicht).toBe(4); expect(l.slice(0, -1).every(b => !b.chance)).toBe(true); expect(x.chance.teams[0].elf.some(m => m.id === x.chance!.am)).toBe(true);
    if (!geladen) { geladen = true; await (s as unknown as { sichere(was: string): Promise<void> }).sichere('spiel'); await s.sichereJetzt(); const zwei = new Sitzung(ablage); await zwei.lade('trainer-1'); const y = (await zwei.liveSzene(3, n, true)).at(-1)!; expect(y.chance).toEqual(x.chance); }
    const vor = x.tore[x.mein], tor = !x.chance.elfer && gehalten++ % 2 === 0, y = await s.liveChance({ ausgang: tor ? 'tor' : 'gehalten', schuetze: x.chance.am, vorlage: null, kopf: false }, n); n = y.anzahl; if (tor) { tore++; expect(y.tore[y.mein]).toBe(vor + 1); expect(y.ereignisse.some(e => e.art === 'tor' && e.spieler === x.chance!.am)).toBe(true); } else if (!x.chance.elfer) expect(y.tore[y.mein]).toBe(vor); expect(y.chance).toBeNull(); expect(y.raffer).toBe(true);
  }
  expect(chancen).toBeGreaterThan(0); expect(tore).toBeGreaterThan(0); expect(await s.liveAbschluss()).toBeTruthy();
}, 60_000);
