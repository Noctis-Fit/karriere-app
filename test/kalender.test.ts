import 'fake-indexeddb/auto';
import { expect, test, vi } from 'vitest';
import { plusTage } from '../src/kern/datum.ts';
import { termine } from '../src/kern/kalender.ts';
import { kommendeRunden } from '../src/kern/pokal.ts';
import { weiter } from '../src/kern/tag.ts';
import { Sitzung, type Etappe } from '../src/sitzung.ts';
import { Ablage } from '../src/speicher/ablage.ts';
import { ansichten } from '../src/ansichten.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 30000 });
let n = 0;
async function neu(platz = 'trainer-1') { const a = await Ablage.oeffne(`k${n++}`), s = new Sitzung(a, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); await s.neu({ platz, verein: 'v1', nutzer: 'Ich' }); return { a, s }; }
const RUHIG = { spiele: true, nachrichten: false };
async function laufe(s: Sitzung, bis: string, o = RUHIG) { const l: Etappe[] = []; do l.push(await s.simuliere(bis, o)); while (!l.at(-1)!.halt); return { ...l.at(-1)!, spiele: l.flatMap(e => e.spiele) }; }

test('Simulation landet genau am gewählten Spieltag, rechnet alle Spiele davor und lässt das Spiel am Zieltag offen', async () => {
  const { a, s } = await neu(), plan = await s.zeige('spielplan'), ziel = plan[5].datum, e = await laufe(s, ziel);
  expect([e.halt, e.datum]).toEqual(['ziel', ziel]); expect(e.spiele.map(x => x.id)).toEqual(plan.filter(x => x.datum < ziel).map(x => x.id)); expect(e.spiele.every(x => x.erg)).toBe(true);
  expect((await s.zeige('kopf')).spielHeute?.id).toBe(plan[5].id);
  const zwei = new Sitzung(a); await zwei.lade('trainer-1'); expect((await zwei.zeige('kopf')).datum).toBe(ziel); expect((await zwei.zeige('spielplan')).filter(x => x.erg).length).toBe(e.spiele.length);
  await s.liveStart(); await expect(s.simuliere(plusTage(ziel, 3), RUHIG)).rejects.toThrow('laufende');
});
test('Das Ergebnis ist dasselbe wie beim Weiterspielen von Hand', async () => {
  const x = await neu(), y = await neu(), ziel = (await x.s.zeige('spielplan'))[3].datum; await laufe(x.s, ziel);
  for (;;) { const k = await y.s.zeige('kopf'); if (k.datum >= ziel) break; if (k.spielHeute) await y.s.sofort(); await y.s.weiter('tag'); }
  expect((await y.s.zeige('liga')).tabelle).toEqual((await x.s.zeige('liga')).tabelle);
});
test('Auf Wunsch hält sie vor jedem eigenen Spiel an', async () => {
  const { s } = await neu(), plan = await s.zeige('spielplan'), e = await laufe(s, plan[2].datum, { spiele: false, nachrichten: false });
  expect([e.halt, e.datum, e.spiele.length]).toEqual(['spiel', plan[0].datum, 0]); expect((await laufe(s, plan[2].datum, { spiele: false, nachrichten: false })).datum).toBe(plan[0].datum);
  await s.sofort(); expect((await laufe(s, plan[2].datum, { spiele: false, nachrichten: false })).datum).toBe(plan[1].datum);
});
test('Bei wichtigen Nachrichten hält sie an und läuft danach weiter', async () => {
  const { s } = await neu('sportdirektor-1'), ziel = '2027-02-01'; let halte = 0, e: Etappe;
  const sicher = () => { const v = (s as any).w.vorstand; v.vertrauen = 90; v.frist = null; }; sicher(); // Eine Entlassung prüft der nächste Test.
  while ((e = await laufe(s, ziel, { spiele: true, nachrichten: true })).halt === 'nachricht') { halte++; expect(e.post.length).toBeGreaterThan(0); expect(e.datum < ziel || e.datum === ziel).toBe(true); expect(halte).toBeLessThan(80); if (e.datum === ziel) break; sicher(); }
  expect(halte).toBeGreaterThan(0); expect(e.datum).toBe(ziel);
});
test('Verliert der Nutzer sein Amt, hält die Simulation immer an', async () => {
  const { s } = await neu(), w = (s as any).w; w.vorstand.frist = { ab: w.datum, punkte: 99 }; const e = await laufe(s, '2026-12-01');
  expect(e.halt).toBe('amt'); expect(w.verein).toBe(''); expect(e.datum < '2026-12-01').toBe(true); expect(e.post.some(p => p.titel.endsWith('trennt sich von dir'))).toBe(true);
  expect((await laufe(s, '2026-12-01')).halt).toBe('ziel'); expect((await s.zeige('kalender')).termine.some(t => t.spiel)).toBe(false); // Ohne Verein läuft die Zeit normal weiter.
});
test('Zu weite und unsinnige Ziele werden abgelehnt, der Saisonwechsel klappt', async () => {
  const { s } = await neu(); await expect(s.simuliere('2028-01-01', RUHIG)).rejects.toThrow('weit'); await expect(s.simuliere('morgen', RUHIG)).rejects.toThrow('weit');
  const e = await laufe(s, '2027-07-01'); if (e.halt === 'ziel') { expect(e.datum).toBe('2027-07-01'); expect(e.spiele.length).toBeGreaterThanOrEqual(34); expect((await s.zeige('kalender')).von).toBe('2027-07-01'); } else expect(e.halt).toBe('amt');
});
test('Der Kalender zeigt Spiele, Fristen, Rückkehrer und Wechsel am richtigen Tag', () => {
  const w = testwelt(); while (w.datum < '2026-09-01') { for (const x of w.spiele) if (x.datum === w.datum && !x.erg && (x.h === w.verein || x.a === w.verein)) x.erg = [1, 0]; weiter(w, 'tag'); }
  const [p, q, r] = Object.values(w.spieler).filter(x => x.verein === w.verein); p.verletzt = { art: 'Zerrung', bis: '2026-09-20' }; q.versprochen = { bis: '2026-10-05', sp: 0 };
  w.angebote = [{ id: 1, spieler: r.id, von: 'v3', abloese: 1e6, grenze: 2e6, frist: '2026-09-09', leihe: false }, { id: 2, spieler: q.id, von: 'v3', abloese: 1e6, grenze: 2e6, frist: '2026-08-30', leihe: false }];
  const l = termine(w), am = (d: string) => l.filter(t => t.datum === d).map(t => t.titel);
  expect(l.map(t => t.datum)).toEqual(l.map(t => t.datum).sort()); expect(l.filter(t => t.spiel && t.spiel.liga === 'de1').length).toBe(34);
  expect(am('2026-09-20')).toContain(`${p.name} ist wieder fit`); expect(am('2026-10-05')).toContain(`Dein Versprechen an ${q.name}`); expect(am('2026-09-09')).toContain(`Angebot für ${r.name}`); expect(am('2026-08-30').some(t => t.startsWith('Angebot für'))).toBe(false);
  expect(am('2027-01-01')).toContain('Wechseltermin im Winter'); expect(am('2027-06-30')).toContain('Saisonende');
  w.modus = 'trainer'; expect(termine(w).some(t => t.titel.startsWith('Angebot für'))).toBe(false); // Darüber entscheidet dann der Verein.
  const k = ansichten.kalender(w), s = k.termine.find(t => t.spiel?.erg)!; expect(s.titel).toMatch(/^(Gegen|Bei) Verein/); expect(s.spiel!.ausgang).toBe(s.spiel!.heim ? 'S' : 'N');
});
test('Mögliche Pokalrunden stehen nur im Kalender, solange der Verein dabei ist', () => {
  const w = testwelt(), p = w.pokale!.find(x => x.id === 'natGER')!; const l = kommendeRunden(w, w.verein); expect(l.at(-1)!.runde).toBe('Finale'); expect(l.every((x, i) => !i || x.datum > l[i - 1].datum)).toBe(true);
  const s = w.spiele.filter(x => x.liga === 'pokal-natGER' && x.paar!.startsWith(`${p.runde}-`)), raus = s[0]; raus.erg = [0, 3]; expect(kommendeRunden(w, raus.h)).toEqual([]); expect(kommendeRunden(w, raus.a).length).toBe(l.length);
});
