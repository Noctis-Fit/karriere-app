import { expect, test, vi } from 'vitest';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { ansichten, spielbild } from '../src/ansichten.ts';
import { TOENE } from '../src/kern/ansprache.ts';
import { charakter, charaktertyp } from '../src/kern/charakter.ts';
import { chemiebonus, eingewoehnung, gesamtwert, kabineVon, paar, paare, zaehleGemeinsam } from '../src/kern/chemie.ts';
import { plusTage } from '../src/kern/datum.ts';
import { halteAnsprache, kabinenwoche, kapitaen, nachDerKabine, redezeit, setzeKapitaen, vertrauen } from '../src/kern/kabine.ts';
import { beantwortePost } from '../src/kern/post.ts';
import { neuePartie, passePartieAn, schritt, type Partie } from '../src/kern/spiel.ts';
import type { Spiel, Ton, Welt } from '../src/kern/typen.ts';
import { entpackeWelt, packeWelt } from '../src/speicher/packen.ts';
import { testdaten, testwelt } from './hilfe.ts';
import { neueWelt } from '../src/kern/welt.ts';

vi.setConfig({ testTimeout: 120000 });
const TON = Object.keys(TOENE) as Ton[];
const spiel = (w: Welt, i = 0, datum = w.datum): Spiel => ({ id: `k${i}`, liga: 'de1', tag: 1, datum, h: w.verein, a: Object.keys(w.vereine).find(x => x !== w.verein && w.vereine[x].liga === w.vereine[w.verein].liga)!, erg: null });
function welt() { const w = testwelt('trainer'); const s = spiel(w); for (const v of [s.h, s.a]) bereiteVor(w, w.vereine[v]); return w; }
const elf = (w: Welt, p: Partie) => p.teams.find(t => t.verein === w.verein)!;
const mittel = (a: { wirkung: Record<string, number> }, ids: string[]) => ids.reduce((s, id) => s + a.wirkung[id], 0) / ids.length;
/** Spielt n Spiele. `waehle` bestimmt je Zeitpunkt den Ton, null heißt schweigen. */
function serie(n: number, waehle: (w: Welt, p: Partie) => Ton | null) {
  const w = welt(); let punkte = 0, wirkung = 0, reden = 0;
  for (let i = 0; i < n; i++) { const p = neuePartie(w, spiel(w, i)); do { if (redezeit(w, p)) { const t = waehle(w, p); if (t) { wirkung += mittel(halteAnsprache(w, p, t), elf(w, p).elf.map(m => m.id)); reden++; } } } while (schritt(w, p)); punkte += p.tore[0] > p.tore[1] ? 3 : +(p.tore[0] === p.tore[1]); }
  return { punkte: punkte / n, wirkung: reden ? wirkung / reden : 0 };
}
/** Probiert alle Töne auf einer Kopie und nimmt den besten oder schlechtesten */
const nach = (v: 1 | -1) => (w: Welt, p: Partie) => TON.map(t => { const q = JSON.parse(JSON.stringify(p)) as Partie; return [t, mittel(halteAnsprache(w, q, t), elf(w, q).elf.map(m => m.id)) * v] as const; }).sort((a, b) => b[1] - a[1])[0][0];

test('die Wirkung im Spiel: gut gewählt hilft, schlecht gewählt schadet, beides im Rahmen', () => {
  const n = 500, gut = serie(n, nach(1)), schlecht = serie(n, nach(-1)); console.log({ gut, schlecht });
  expect(gut.wirkung).toBeGreaterThan(0.4); expect(gut.wirkung).toBeLessThan(1.6); expect(schlecht.wirkung).toBeLessThan(-0.4); expect(gut.punkte).toBeGreaterThan(schlecht.punkte);
});
test('Ansprachen gehen nur vor dem Anpfiff und in der Halbzeit, einmal an alle und zweimal einzeln', () => {
  const w = welt(), s = spiel(w); w.spiele.push(s); const p = neuePartie(w, s), t = elf(w, p), vorher = t.k.mitte; expect(spielbild(w, p).rede?.wann).toBe('vor');
  const a = halteAnsprache(w, p, 'motivieren'); expect(t.k.mitte).not.toBe(vorher); expect(Object.keys(a.reaktion).length).toBe(11 + t.bank.length); expect(() => halteAnsprache(w, p, 'loben')).toThrow();
  const [x, y, z] = t.elf.map(m => m.id); halteAnsprache(w, p, 'loben', x); expect(() => halteAnsprache(w, p, 'loben', x)).toThrow(); halteAnsprache(w, p, 'loben', y); expect(() => halteAnsprache(w, p, 'loben', z)).toThrow();
  const davor = { ...t.zuspruch }; schritt(w, p); expect(redezeit(w, p)).toBe(null); expect(() => halteAnsprache(w, p, 'loben')).toThrow(); while (!p.pause) schritt(w, p);
  expect(redezeit(w, p)).toBe('pause'); expect(t.zuspruch![x]).toBeCloseTo(davor[x] / 2); const bild = spielbild(w, p).rede!; expect(bild.frei).toBe(2); expect(bild.ton).toBe(null); halteAnsprache(w, p, 'fordern'); expect(spielbild(w, p).rede!.ton).toBe('fordern');
  const kopie = passePartieAn(w, JSON.parse(JSON.stringify(p)))!; while (schritt(w, p)); while (schritt(w, kopie)); expect(kopie.tore).toEqual(p.tore); expect(kopie.ansprachen).toEqual(p.ansprachen);
});
test('nur wer selbst aufstellt, kann reden, und Jugend- und Länderspiele bleiben außen vor', () => {
  const w = testwelt('sportdirektor'); for (const v of Object.values(w.vereine)) bereiteVor(w, v); expect(redezeit(w, neuePartie(w, spiel(w)))).toBe(null);
  const t = welt(), klein = { ...t, nebenwelt: true as const }; expect(redezeit(klein, neuePartie(klein, spiel(klein)))).toBe(null); expect(chemiebonus(klein, klein.verein, klein.vereine[klein.verein].taktik)).toBe(0);
});
test('Folgen erst nach dem Abpfiff: Vertrauen, Laune und Verlauf', () => {
  const w = welt(), p = neuePartie(w, spiel(w)), vor = JSON.stringify(w.spieler); const a = halteAnsprache(w, p, 'motivieren'); expect(JSON.stringify(w.spieler)).toBe(vor); while (schritt(w, p)); nachDerKabine(w, p);
  for (const [id, r] of Object.entries(a.reaktion)) { if (r === 'gut' || r === 'zuendet') expect(vertrauen(w, id)).toBeGreaterThan(50); if (r === 'sauer' || r === 'verunsichert') expect(vertrauen(w, id)).toBeLessThan(50); }
  expect(w.kabine!.reden[0]).toMatchObject({ ton: 'motivieren', wann: 'vor' }); expect(ansichten.kabine(w)!.reden.length).toBe(1);
  // Dauernd derselbe Ton nutzt sich ab.
  const frisch = welt(), q = neuePartie(frisch, spiel(frisch)), alt = JSON.parse(JSON.stringify(frisch)) as Welt; kabineVon(alt).reden = Array.from({ length: 6 }, () => ({ datum: '', gegner: '', wann: 'vor' as const, ton: 'motivieren' as const, gut: 0, schlecht: 0, erg: [0, 0] as [number, number] }));
  const ids = elf(frisch, q).elf.map(m => m.id); expect(mittel(halteAnsprache(alt, JSON.parse(JSON.stringify(q)), 'motivieren'), ids)).toBeLessThan(mittel(halteAnsprache(frisch, q, 'motivieren'), ids) - 0.4);
});
test('echte junge Spieler: kein Charakter, keine Kritik, kein Streit', () => {
  const w = welt(), p = neuePartie(w, spiel(w)), s = w.spieler[elf(w, p).elf[5].id]; s.geb = plusTage(w.datum, -365 * 17); s.herkunft.staerke = 'geschätzt'; s.herkunft.geb = 'bestätigt' as never;
  expect(charaktertyp(w, s)).toBe('jung'); expect(new Set(Object.values(charakter(w, s)))).toEqual(new Set([50])); expect(() => halteAnsprache(w, p, 'kritisieren', s.id)).toThrow();
  for (const t of TON) { const q = JSON.parse(JSON.stringify(p)) as Partie; expect(['zuendet', 'gut', 'nichts']).toContain(halteAnsprache(w, q, t).reaktion[s.id]); }
});
test('Chemie: Neue brauchen Zeit, gemeinsame Spiele zählen, zu Beginn ist sie neutral', () => {
  const w = welt(), v = w.vereine[w.verein], t = v.taktik, basis = gesamtwert(paare(w, t)); console.log('Chemie zu Beginn', Object.values(w.vereine).map(x => Math.round(gesamtwert(paare(w, x.taktik)))).join(' ')); expect(basis).toBeGreaterThan(40); expect(basis).toBeLessThan(60);
  const s = w.spieler[t.elf[5]!], b0 = chemiebonus(w, v.id, t); s.seit = w.datum; expect(eingewoehnung(w, s)).toBe(0); expect(chemiebonus(w, v.id, t)).toBeLessThan(b0); w.datum = plusTage(w.datum, 130); expect(eingewoehnung(w, s)).toBe(1);
  const ids = t.elf as string[]; for (let i = 0; i < 20; i++) zaehleGemeinsam(w, new Map(ids.map(id => [id, 90]))); expect(w.kabine!.paare[paar(ids[0], ids[1])]).toBe(20); const hoch = gesamtwert(paare(w, t)); expect(hoch).toBeGreaterThan(basis + 8); expect(Math.abs(chemiebonus(w, v.id, t))).toBeLessThanOrEqual(0.7);
});
test('Kapitän: der stärkste Anführer, bis der Trainer einen anderen wählt', () => {
  const w = welt(), t = w.vereine[w.verein].taktik.elf as string[], k = kapitaen(w, t)!; expect(charakter(w, w.spieler[k]).fuehrung).toBe(Math.max(...t.map(id => charakter(w, w.spieler[id]).fuehrung))); const neu = t.find(id => id !== k)!; setzeKapitaen(w, neu); expect(kapitaen(w, t)).toBe(neu); expect(() => setzeKapitaen(w, 'gibtesnicht')).toThrow();
});
test('Konflikte: selten, mit drei Antworten, ohne Antwort leidet das Zusammenspiel', () => {
  const w = testwelt('trainer'); w.datum = '2026-09-07'; let n = 0; const wochen = 400;
  for (let i = 0; i < wochen; i++) { w.datum = plusTage(w.datum, 7); const alt = w.zaehler; kabinenwoche(w); const p = w.post.find(p => p.id >= alt && p.spieler2); if (!p) continue; const [a, b] = [w.spieler[p.spieler!], w.spieler[p.spieler2!]]; expect(a.verein === w.verein && b.verein === w.verein).toBe(true); p.antworten!.length === 3 && n % 4 < 3 && expect(beantwortePost(w, p.id, n % 4)).toContain(a.name); if (n % 4 === 3) { w.datum = plusTage(w.datum, 7); kabinenwoche(w); expect(p.beantwortet).toBe(2); } n++; for (const s of [a, b]) s.zufrieden = 70; }
  console.log('Konflikte je Saison', n / wochen * 43); expect(n).toBeGreaterThan(3); expect(n / wochen * 43).toBeLessThan(4);
});
test('Spielstand: Kabine, Vertrauen und Vereinsbeitritt überstehen das Speichern', () => {
  const w = welt(), p = neuePartie(w, spiel(w)); halteAnsprache(w, p, 'fordern'); while (schritt(w, p)); nachDerKabine(w, p); const ids = elf(w, p).elf.map(m => m.id); zaehleGemeinsam(w, new Map(ids.map(id => [id, 90]))); w.spieler[ids[0]].seit = w.datum; setzeKapitaen(w, ids[1]);
  const x = entpackeWelt(packeWelt(w)); expect(x.kabine).toEqual(w.kabine); expect(x.spieler[ids[0]].seit).toBe(w.datum); expect(ansichten.kabine(x)).toEqual(ansichten.kabine(w));
});
test('Als Fußballer redet der Trainer, im gemeinsamen Modus gerät der eigene Spieler nicht ungefragt in Konflikte', () => {
  const ich = { art: 'neu', name: 'Max Muster', pos: 'ST', nat: 'GER', alter: 19, cm: 184, talent: 'gross' } as const, basis = { id: 't', name: 'T', nutzer: 'Ich', ich, verein: 'v5', saat: 3 };
  const f = neueWelt(testdaten(), { ...basis, modus: 'trainer', amt: 'spieler' }), m = f.spiele.find(s => s.h === 'v5' || s.a === 'v5')!; expect(redezeit(f, neuePartie(f, m))).toBeNull(); expect(() => setzeKapitaen(f, f.ich!.id)).toThrow();
  let streit = 0; for (const [w, erwartet] of [[f, false], [neueWelt(testdaten(), { ...basis, modus: 'sportdirektor', vereint: true }), true]] as const) for (let i = 0; i < 150; i++) { w.datum = plusTage(w.datum, 7); const alt = w.zaehler; kabinenwoche(w); for (const p of w.post.filter(p => p.id >= alt && p.spieler2)) { expect(erwartet).toBe(true); expect([p.spieler, p.spieler2]).not.toContain(w.ich!.id); streit++; } }
  expect(streit).toBeGreaterThan(0);
});
