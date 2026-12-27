import { expect, test } from 'vitest';
import { spielbild, type Spielbild } from '../src/ansichten.ts';
import { DEHNUNG, HZ, lies, nimmAuf } from '../src/3d/aufnahme.ts';
import { merkmale } from '../src/3d/aussehen.ts';
import { gemischt, kopfball, lauert, lauf, LEN, parade, schuss } from '../src/3d/bewegung.ts';
import { FRISUREN, koerperform, kopfform } from '../src/3d/modell.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { testwelt } from './hilfe.ts';

/** Schüsse aus einem Testspiel, je mit den zwei Schritten davor */
function szenen() {
  const w = testwelt(), l: Spielbild[][] = []; for (let n = 0; n < 12; n++) { const p = neuePartie(w, w.spiele[0]); p.zufall += n; let v: Spielbild[] = [structuredClone(spielbild(w, p))], weiter = true; while (weiter) { weiter = schritt(w, p); v = [...v, structuredClone(spielbild(w, p))].slice(-3); const z = v.at(-1)!.zug.at(-1); if (v.length === 3 && z?.art === 'schuss' && z.ausgang && !z.elfmeter && v.every(b => !b.pause && !b.ruhe && !b.raffer)) l.push(v); } } return l;
}
test('3D-Aufnahme: glaubhaftes Lauftempo, niemand springt, Paraden landen beim Ball, Tore im Netz', () => {
  let tore = 0, gehalten = 0, hoechst = 0; const alle = szenen(); expect(alle.length).toBeGreaterThan(10);
  for (const s of alle) {
    const a = nimmAuf(s), z = s.at(-1)!.zug.at(-1)!, p = { x: 0, z: 0, blick: 0, v: 0, weg: 0 }; expect(a.taten.some(t => t.art === 'schuss' && t.id === z.von)).toBe(true); expect(a.stand.at(-1)!.tore).toEqual(s.at(-1)!.tore);
    for (const sp of a.spuren.values()) { let vor: [number, number] | null = null; for (let i = 0; i < a.bilder; i++) { if (!lies(sp, i / HZ, p)) { vor = null; continue; } if (vor) hoechst = Math.max(hoechst, Math.hypot(p.x - vor[0], p.z - vor[1]) * HZ); vor = [p.x, p.z]; } }
    const q = a.taten.find(t => t.art === 'parade'); if (q?.art === 'parade' && q.haelt) { gehalten++; lies(a.spuren.get(q.id)!, q.bis, p); const i = Math.round(q.bis * HZ) * 3; expect(Math.hypot(p.x - a.ball[i], p.z - a.ball[i + 1])).toBeLessThan(1.6); }
    if (z.ausgang === 'tor' && !z.zurueck) { tore++; const x = Math.max(...Array.from({ length: a.bilder }, (_, i) => Math.abs(a.ball[i * 3]))); expect(x).toBeGreaterThan(53); expect(a.taten.some(t => t.art === 'jubel')).toBe(true); }
  }
  console.log({ szenen: alle.length, tore, gehalten, hoechst, DEHNUNG }); expect(tore).toBeGreaterThan(0); expect(gehalten).toBeGreaterThan(0); expect(hoechst).toBeLessThan(16);
});
test('Aussehen: ohne Angaben neutral und wiederholbar, belegte Angaben gehen vor', () => {
  expect(merkmale('a1', 185)).toEqual(merkmale('a1', 185)); expect(merkmale('a1', 185).herkunft).toBe('neutral'); const m = merkmale('a1', 185, { haut: 0.4, cm: 190, gesicht: { nase: 1.2 } }); expect(m).toMatchObject({ haut: 0.4, cm: 190, herkunft: 'belegt' }); expect(m.gesicht.kinn).toBe(1);
  const l = Array.from({ length: 2000 }, (_, i) => merkmale(`s${i}`, null)); expect(l.reduce((s, x) => s + x.haut, 0) / l.length).toBeCloseTo(0.5, 1); for (const f of FRISUREN) expect(l.some(x => x.frisur === f)).toBe(true);
});
test('Figur: alle Formen vollständig, Haltungen ohne Fehlwerte', () => {
  const g = merkmale('x', 180).gesicht; for (const s of ['nah', 'fern'] as const) { for (const f of [...FRISUREN, null]) { const k = kopfform(s, f, true, g); expect([...k.getAttribute('position').array].every(Number.isFinite)).toBe(true); } const k = koerperform(s, true, true), w = k.getAttribute('skinWeight'); for (let i = 0; i < w.count; i += 7) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 2); expect(k.index!.count).toBeGreaterThan(3000); }
  for (let t = -0.6; t < 5; t += 0.05) for (const h of [lauf(Math.max(0, t * 2), t, t), schuss(lauf(3, t, t), t, 1), kopfball(lauf(3, t, t), t), parade(lauert(t), t, 1, 0.5), parade(lauert(t), t, 0, 0.5), gemischt(lauert(t), lauf(1, t, t), 0.5)]) { expect(h.length).toBe(LEN); expect(h.every(Number.isFinite)).toBe(true); }
});
