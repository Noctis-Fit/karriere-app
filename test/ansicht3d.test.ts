import { expect, test } from 'vitest';
import { spielbild, type Spielbild } from '../src/ansichten.ts';
import { HZ, leererZustand, lies, Verfilmung, type Tat } from '../src/3d/aufnahme.ts';
import { merkmale } from '../src/3d/aussehen.ts';
import { angepasst, einwurf, faellt, finte, gemischt, gerempelt, graetscht, kopfball, lauert, lauf, LEN, nimmtAn, parade, schuss, verletzt, zuspiel } from '../src/3d/bewegung.ts';
import { FRISUREN, koerperform, kopfform } from '../src/3d/modell.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { neueWelt, uebernimmAussehen } from '../src/kern/welt.ts';
import { testdaten, testwelt } from './hilfe.ts';

test('3D: ganze Spiele laufen ohne Sprünge, Paraden landen beim Ball, Tore im Netz', () => {
  const w = testwelt(); let tore = 0, gehalten = 0, hoechst = 0, hecht = 0, luecke = 0, wuerfe = 0; const arten: Record<string, number> = {};
  for (let n = 0; n < 2; n++) {
    const p = neuePartie(w, w.spiele[0]), film = new Verfilmung(); p.zufall += n; film.naechster(spielbild(w, p)); let weiter = true; const ende = new Map<string, [number, number]>();
    while (weiter) {
      weiter = schritt(w, p); const s = spielbild(w, p), a = film.naechster(s)!, z = s.zug.find(q => q.ausgang), q = leererZustand(); expect(a.schnitt).toBe(false); expect(a.ball.every(Number.isFinite)).toBe(true); for (const t of a.taten) arten[t.art] = (arten[t.art] ?? 0) + 1;
      for (const sp of a.spuren.values()) { let vor: [number, number] | null = null; for (let i = 0; i < a.bilder; i++) { if (!lies(sp, i / HZ, q) || a.schnitte.includes(i)) { vor = null; continue; } if (!i && ende.has(sp.id) && !a.schnitte.includes(0)) { const e = ende.get(sp.id)!; luecke = Math.max(luecke, Math.hypot(q.x - e[0], q.z - e[1])); } if (vor) { const v = Math.hypot(q.x - vor[0], q.z - vor[1]) * HZ; if (a.taten.some(t => t.art === 'parade' && t.id === sp.id)) hecht = Math.max(hecht, v); else hoechst = Math.max(hoechst, v); } vor = [q.x, q.z]; } if (vor) ende.set(sp.id, vor); else ende.delete(sp.id); }
      const r = a.taten.find((t): t is Extract<Tat, { art: 'parade' }> => t.art === 'parade' && t.haelt && t.bis > 0); if (r) { gehalten++; lies(a.spuren.get(r.id)!, r.bis, q); const i = Math.min(a.bilder - 1, Math.round(r.bis * HZ)) * 3; expect(Math.hypot(q.x - a.ball[i], q.z - a.ball[i + 1])).toBeLessThan(1.8); }
      if (z?.ausgang === 'tor' && !z.zurueck) { tore++; expect(Math.max(...Array.from({ length: a.bilder }, (_, i) => Math.abs(a.ball[i * 3])))).toBeGreaterThan(53); expect(a.taten.some(t => t.art === 'jubel')).toBe(true); } wuerfe += a.taten.filter(t => t.art === 'einwurf').length;
    }
  }
  console.log({ tore, gehalten, hoechst, hecht, luecke, ...arten }); expect(tore).toBeGreaterThan(0); expect(gehalten).toBeGreaterThan(0); expect(wuerfe).toBeGreaterThan(3); expect(hoechst).toBeLessThan(11.5); expect(hecht).toBeLessThan(18); expect(luecke).toBeLessThan(1);
}, 60_000);
test('3D: Dribbler zeigen mehr und schwerere Finten', () => {
  const w = testwelt(), zaehle = (wert: number) => {
    const n: Record<string, number> = {}; { const p = neuePartie(w, w.spiele[0]), film = new Verfilmung(); let weiter = true; const bild = (): Spielbild => { const s = spielbild(w, p); for (const t of s.teams) for (const m of t.elf) m.trick = wert; return s; }; film.naechster(bild()); while (weiter) { weiter = schritt(w, p); for (const t of film.naechster(bild())!.taten) { const k = t.art === 'trick' ? t.typ : t.art; n[k] = (n[k] ?? 0) + 1; if (t.art === 'trick') n.trick = (n.trick ?? 0) + 1; } } } return n;
  };
  const gut = zaehle(0.95), schwach = zaehle(0.1);
  expect(gut.trick).toBeGreaterThan((schwach.trick ?? 0) * 2); expect(gut.uebersteiger).toBeGreaterThan(0); expect(gut.roulette).toBeGreaterThan(0); expect(schwach.roulette ?? 0).toBe(0); expect(schwach.uebersteiger ?? 0).toBe(0);
}, 60_000);
test('Aussehen: ohne Angaben neutral und wiederholbar, belegte Angaben gehen vor und kommen aus der Kaderdatei', () => {
  expect(merkmale('a1', 185)).toEqual(merkmale('a1', 185)); expect(merkmale('a1', 185)).not.toEqual(merkmale('a2', 185)); expect(merkmale('a1', 185).herkunft).toBe('neutral'); const m = merkmale('a1', 190, { haut: 0.4, gesicht: { nase: 1.2 } }); expect(m).toMatchObject({ haut: 0.4, cm: 190, herkunft: 'belegt' }); expect(m.gesicht.kinn).toBe(1);
  const l = Array.from({ length: 2000 }, (_, i) => merkmale(`s${i}`, null)); expect(l.reduce((s, x) => s + x.haut, 0) / l.length).toBeCloseTo(0.5, 1); for (const f of FRISUREN) expect(l.some(x => x.frisur === f)).toBe(true);
  const d = testdaten(), w = neueWelt(d, { id: 't', name: 'T', nutzer: 'I', modus: 'trainer', verein: 'v0', saat: 1 }), name = d.spieler[3].name; d.spieler[3].aussehen = { haut: 0.3 }; uebernimmAussehen(w, d); expect(Object.values(w.spieler).filter(s => s.aussehen).map(s => s.name)).toEqual([name]);
  expect(Object.values(neueWelt(d, { id: 't', name: 'T', nutzer: 'I', modus: 'trainer', verein: 'v0', saat: 1 }).spieler).filter(s => s.aussehen)).toHaveLength(1);
});
test('Figur: alle Formen vollständig, Haltungen ohne Fehlwerte', () => {
  const g = merkmale('x', 180).gesicht; for (const s of ['nah', 'fern'] as const) { for (const f of [...FRISUREN, null]) { const k = kopfform(s, f, true, g); expect([...k.getAttribute('position').array].every(Number.isFinite)).toBe(true); } const k = koerperform(s, true, true), w = k.getAttribute('skinWeight'); for (let i = 0; i < w.count; i += 7) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 2); expect(k.index!.count).toBeGreaterThan(3000); }
  for (let t = -0.6; t < 5; t += 0.05) { const b = lauf(3, t, t); for (const h of [lauf(Math.max(0, t * 2), t, t), schuss(b, t, 1), zuspiel(b, t, true), kopfball(b, t), einwurf(b, t), verletzt(b, t, 2 - t), graetscht(b, t / 5), faellt(b, t / 5), finte(b, 'uebersteiger', Math.abs(t / 5), 2), finte(b, 'taeuschung', Math.abs(t / 5), 1), finte(b, 'zieher', Math.abs(t / 5), 1), finte(b, 'roulette', Math.abs(t / 5), 1), parade(lauert(t), t, 1, 0.5), angepasst(b, t, t * 3, -t * 3, 1), nimmtAn(b, t, t), gerempelt(b, t, 1, 1), parade(lauert(t), t, 0, 0.5), gemischt(lauert(t), b, 0.5)]) { expect(h.length).toBe(LEN); expect(h.every(Number.isFinite)).toBe(true); } }
});
