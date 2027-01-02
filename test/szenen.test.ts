import { describe, expect, test } from 'vitest';
import { ansichten, spielbild, szenenfilm } from '../src/ansichten.ts';
import { merkeAufnahme, verfilme, Verfilmung } from '../src/3d/aufnahme.ts';
import { neuePartie, schritt, type Partie } from '../src/kern/spiel.ts';
import { legeSzenenAb } from '../src/kern/szenen.ts';
import { uebernimm } from '../src/kern/tag.ts';
import type { Spiel, Welt } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

const eigene = (w: Welt) => w.spiele.filter(s => s.h === w.verein || s.a === w.verein), spiele = (w: Welt, s: Spiel) => { const p = neuePartie(w, s); while (schritt(w, p)); return p; };
describe('Szenen', () => {
  test('Jedes Tor eines eigenen Spiels wird gemerkt, mit Schütze, Minute und Anlauf', () => {
    const w = testwelt(); let tore = 0; for (const s of eigene(w).slice(0, 8)) {
      const p = spiele(w, s), l = p.szenen!.liste, soll = p.ereignisse.filter(e => e.art === 'tor'); tore += soll.length; expect(l.length).toBeLessThanOrEqual(30);
      expect(l.filter(x => x.art === 'tor').map(x => [x.min, x.von, x.team])).toEqual(soll.map(e => [e.min, e.spieler, e.team]));
      for (const x of l) { expect(x.bilder.length).toBeGreaterThanOrEqual(2); expect(x.bilder.length).toBeLessThanOrEqual(3); expect(x.text).not.toBe(''); expect(x.bilder.map(b => b.s)).toEqual(x.bilder.map((_, i) => x.bilder[0].s + i)); }
    } expect(tore).toBeGreaterThan(8);
  });
  test('Andere Spiele merken nichts, und am Verlauf ändert das Mitschreiben nichts', () => {
    const w = testwelt(), fremd = w.spiele.find(s => s.h !== w.verein && s.a !== w.verein)!; expect(neuePartie(w, fremd).szenen).toBeUndefined();
    const a = neuePartie(w, eigene(w)[0]), b: Partie = JSON.parse(JSON.stringify(a)); delete b.szenen; while (schritt(w, a)); while (schritt(w, b)); expect(b.ereignisse).toEqual(a.ereignisse); expect(b.zufall).toBe(a.zufall);
  });
  test('Jede Szene lässt sich verfilmen, auch aus dem gespeicherten Spiel. Beim Tor liegt der Ball im Tor', () => {
    const w = testwelt(), s = eigene(w)[0], p = spiele(w, s); uebernimm(w, s, p); const gespeichert: Welt = JSON.parse(JSON.stringify(w)), g = gespeichert.spiele.find(x => x.id === s.id)!, zeilen = ansichten.bericht(gespeichert, s.id).szenen; expect(zeilen.length).toBe(p.szenen!.liste.length);
    for (const x of zeilen) {
      const film = szenenfilm(gespeichert, g, g.szenen!, x.nr), l = verfilme(film.bilder); expect(l.length).toBe(film.bilder.length - 1); for (const a of l) { expect(a.dauer).toBeGreaterThan(0.3); expect(a.ball.every(Number.isFinite)).toBe(true); expect(a.spuren.size).toBeGreaterThanOrEqual(20); }
      if (x.art === 'tor') { const a = l.at(-1)!, n = Math.min(a.bilder - 1, Math.round(a.sichtbar * 30) + 3); expect(Math.abs(a.ball[n * 3])).toBeGreaterThan(52); expect(Math.abs(a.ball[n * 3 + 1])).toBeLessThan(3.8); }
    }
  }, 30_000);
  test('Wer live zugesehen hat, sieht in der Wiederholung genau dieselben Bilder', () => {
    const w = testwelt(), s = eigene(w)[1], p = neuePartie(w, s), v = new Verfilmung(), live = new Map<number, unknown>(); v.naechster(structuredClone(spielbild(w, p)));
    for (let da = true; da;) { da = schritt(w, p); const b = structuredClone(spielbild(w, p)), a = v.naechster(b)!; merkeAufnahme(b.id, b.schritt, a); live.set(b.schritt, a); }
    const nr = p.szenen!.liste.length - 1, film = szenenfilm(w, s, p.szenen!, nr), l = verfilme(film.bilder); expect(l.at(-1)).toBe(live.get(film.bilder.at(-1)!.schritt));
  }, 60_000);
  test('Ein Spieler, den es nicht mehr gibt, behält in der Szene seinen Namen', () => {
    const w = testwelt(), s = eigene(w)[0], p = spiele(w, s); uebernimm(w, s, p); const id = s.szenen!.auf[0].elf[0][0], name = w.spieler[id].name; delete w.spieler[id]; const f = szenenfilm(w, s, s.szenen!, 0); expect(f.bilder.flatMap(b => b.teams.flatMap(t => t.elf)).find(m => m.id === id)?.name).toBe(name);
  });
  test('Nur die letzten zehn Spiele behalten ihre Szenen, und die bleiben klein', () => {
    const w = testwelt(), l = eigene(w).sort((a, b) => a.datum < b.datum ? -1 : 1).slice(0, 13); let groesse = 0; for (const s of l) { legeSzenenAb(w, s, spiele(w, s).szenen); groesse = Math.max(groesse, JSON.stringify(s.szenen ?? '').length); }
    console.log('Größte Ablage in Zeichen', groesse); expect(w.spiele.filter(s => s.szenen).length).toBe(10); expect(l[0].szenen).toBeUndefined(); expect(l.at(-1)!.szenen).toBeDefined(); expect(groesse).toBeLessThan(60_000);
  });
});
