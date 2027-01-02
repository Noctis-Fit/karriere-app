import { beforeAll, describe, expect, test } from 'vitest';
import { spielbild, type Spielbild } from '../src/ansichten.ts';
import { ballschritt, flachtempo, flugball, rollzeit, type Ball } from '../src/feld/ball.ts';
import { Feldspiel } from '../src/feld/feldspiel.ts';
import { bewege, hoechsttempo, laufzeit, neuerLaeufer, type Mann } from '../src/feld/laeufer.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { ohneTrainer, testwelt } from './hilfe.ts';

type Team = Spielbild['teams'][0];
const NULL = { linie: 0, tempo: 0, passweg: 0, risiko: 0, breite: 0, fokus: 0, umschalten: 0, gegenpressing: 0 } as const;
interface Lage { v?: Partial<Record<keyof typeof NULL, -1 | 0 | 1>>; pressing?: -1 | 0 | 1; ausrichtung?: -1 | 0 | 1; stand?: [number, number]; /** Ab diesem Spielzug fehlt ein Mittelfeldspieler */ rot?: number; mann?: (m: Mann) => void }
/** Spielt dieselben Spielzüge mit einer Vorgabe für die erste Mannschaft nach und misst, wie sie sich bewegt. Meter, aus Sicht dieser Mannschaft. */
async function messe(o: Lage) {
  const w = testwelt(), m: Record<string, [number, number]> = {}, add = (k: string, x: number) => { const q = m[k] ??= [0, 0]; q[0] += x; q[1]++; }, f = new Feldspiel(); let n = 0, wenigste = 11;
  for (const nr of [0, 1]) {
    await new Promise(r => setTimeout(r)); // Der Testlauf braucht zwischendurch Luft, sonst hält er sich für abgestürzt.
    const p = ohneTrainer(neuePartie(w, w.spiele[nr])); let weg: string | null = null;
    const bild = () => { const b = spielbild(w, p), stelle = (t: Team, x: Lage) => { Object.assign(t.vorgaben, NULL, x.v); t.pressing = x.pressing ?? 0; t.ausrichtung = x.ausrichtung ?? 0; }; stelle(b.teams[0], o); stelle(b.teams[1], {}); if (o.stand) b.tore = o.stand; for (const q of b.teams[0].elf) o.mann?.(q); if (o.rot !== undefined && b.schritt >= o.rot) { weg ??= b.teams[0].elf.find(q => q.pos === 'ZM')!.id; b.teams[0].elf = b.teams[0].elf.filter(q => q.id !== weg); } return b; };
    const spiel = nr ? new Feldspiel() : f; spiel.beobachter = s => {
      if (n++ % 6 || s.standard || s.tot || s.jubel) return; const l = s.leute.filter(q => q.team === 0 && q.m.pos !== 'TW' && !q.geht), x = l.map(q => q.x).sort((a, b) => a - b), y = l.map(q => q.y).sort((a, b) => a - b), wer = s.am ?? s.an; if (!wer) return; const nah = Math.min(...l.map(q => Math.hypot(q.x - s.ball.x, q.y - s.ball.y))); wenigste = Math.min(wenigste, l.length);
      if (s.besitz) { add('linie', x[1]); add('laenge', x.at(-2)! - x[1]); add('hinterBall', x.filter(q => q < s.ball.x).length); if (s.ball.x > 52) { add('druckVorn', nah); add('vorn', x.filter(q => q > 52.5).length); } if (s.seitWechsel > 1.5 && s.seitWechsel < 5) add('umBall', l.filter(q => Math.hypot(q.x - s.ball.x, q.y - s.ball.y) < 12).length); if (s.ball.x < 30) add('hintenDicht', l.filter(q => q.x < 40).length); }
      else { add('breite', y.at(-2)! - y[1]); add('hoehe', x.reduce((a, b) => a + b) / x.length); add('spitze', x.at(-1)!); if (s.seitWechsel < 5) add('umschalten', l.reduce((a, q) => a + q.vx, 0) / l.length); const iv = l.filter(q => q.m.pos === 'IV'); if (s.ball.x < 32 && iv.length > 1) { add('ivBreite', Math.max(...iv.map(q => q.y)) - Math.min(...iv.map(q => q.y))); add('ivFrei', Math.min(...iv.map(q => Math.min(...s.leute.filter(g => g.team === 1).map(g => Math.hypot(g.x - q.x, g.y - q.y)))))); } }
    };
    spiel.spiele(bild()); for (let i = 0; i < (90) && schritt(w, p); i++) { const r = spiel.spiele(bild()); expect(r!.szene.ball.every(Number.isFinite)).toBe(true); }
  }
  return { ...Object.fromEntries(Object.entries(m).map(([k, [a, b]]) => [k, a / b])), wenigste, laeufe: f.zaehler.laeufe, z: f.zaehler } as Record<'linie' | 'laenge' | 'hinterBall' | 'druckVorn' | 'vorn' | 'umBall' | 'hintenDicht' | 'breite' | 'hoehe' | 'spitze' | 'umschalten' | 'ivBreite' | 'ivFrei' | 'wenigste', number> & { laeufe: Record<string, number>; z: Feldspiel['zaehler'] };
}

describe('Spielsituationen: dieselben Spielzüge, andere Vorgaben', () => {
  let normal: Awaited<ReturnType<typeof messe>>; beforeAll(async () => { normal = await messe({}); }, 60_000);
  test('dominanter Ballbesitz: geduldig, mit vielen Absicherern, statt steil in die Spitze', async () => { const a = await messe({ v: { tempo: -1, passweg: -1, risiko: -1, umschalten: -1, linie: 1 } }); console.log('Besitz', a); expect(a.umschalten).toBeLessThan(normal.umschalten); expect(a.spitze - a.hoehe).toBeLessThan(normal.spitze - normal.hoehe); }, 60_000);
  test('hohes Pressing: Kette höher, Gegner schon in seiner Hälfte gestört, schneller Zugriff nach Ballverlust', async () => { const a = await messe({ pressing: 1, v: { linie: 1, gegenpressing: 1 } }); console.log('Pressing', a); expect(a.linie).toBeGreaterThan(normal.linie + 4); expect(a.druckVorn).toBeLessThan(normal.druckVorn - 1.5); expect(a.vorn).toBeGreaterThan(normal.vorn + 0.8); expect(a.umBall).toBeGreaterThan(normal.umBall); }, 60_000);
  test('tiefer Block: Kette tief, Mannschaft eng, viele Spieler hinter dem Ball', async () => { const a = await messe({ pressing: -1, v: { linie: -1, gegenpressing: -1 } }); console.log('Block', a); expect(a.linie).toBeLessThan(normal.linie - 5); expect(a.laenge).toBeLessThan(normal.laenge); expect(a.vorn).toBeLessThan(normal.vorn - 1.5); expect(a.hinterBall).toBeGreaterThan(normal.hinterBall + 0.5); }, 60_000);
  test('schneller Konter: Nach Ballgewinn rennt die Mannschaft nach vorn', async () => { const a = await messe({ v: { umschalten: 1, tempo: 1, risiko: 1 } }), b = await messe({ v: { umschalten: -1, tempo: -1, risiko: -1 } }); console.log('Konter', a, b); expect(a.umschalten).toBeGreaterThan(b.umschalten * 1.3); }, 60_000);
  test('Aufbau über die Innenverteidiger: Sie fächern auf und sind anspielbar', () => { console.log('Aufbau', normal); expect(normal.ivBreite).toBeGreaterThan(20); expect(normal.ivFrei).toBeGreaterThan(5); });
  test('Angriff über die Flügel: breiter und mit mehr Hinterlaufen als durch die Mitte', async () => { const a = await messe({ v: { fokus: 1, breite: 1 } }), b = await messe({ v: { fokus: -1, breite: -1 } }); console.log('Flügel', a, b); expect(a.breite).toBeGreaterThan(b.breite + 5); expect(a.laeufe.hinterlaufen ?? 0).toBeGreaterThan(b.laeufe.hinterlaufen ?? 0); }, 60_000);
  test('Unterzahl nach Roter Karte: Zehn Mann halten die Ordnung', async () => { const a = await messe({ rot: 20 }); console.log('Unterzahl', a); expect(a.wenigste).toBe(9); expect(a.linie).toBeLessThan(normal.linie + 2); expect(a.hintenDicht).toBeGreaterThan(6); }, 60_000);
  test('Führung verteidigen und Rückstand aufholen: tiefer oder höher, mehr oder weniger Spieler im Angriff', async () => { const a = await messe({ stand: [1, 0], ausrichtung: -1 }), b = await messe({ stand: [0, 1], ausrichtung: 1 }); console.log('Führung, Rückstand', a, b); expect(b.linie).toBeGreaterThan(a.linie + 4); expect(b.hoehe).toBeGreaterThan(a.hoehe + 4); expect(b.vorn).toBeGreaterThan(a.vorn); }, 60_000);
  test('Spielerwerte: genauere Pässe, mehr Spiel in einer Berührung', async () => { const mit = (x: number) => messe({ mann: m => { for (const k of ['pass', 'technik', 'ruhe'] as const) m.koennen[k] = x; } }), gut = (await mit(0.95)).z, schwach = (await mit(0.1)).z; expect(gut.streuung[0] / gut.zuspiele[0]).toBeLessThan(schwach.streuung[0] / schwach.zuspiele[0] * 0.6); expect(gut.direkt).toBeGreaterThan(schwach.direkt); }, 60_000);
});

test('gleiche Eingabe ergibt dieselbe Szene, und der Spielkern bleibt unberührt', () => {
  const lauf = () => { const w = testwelt(), p = ohneTrainer(neuePartie(w, w.spiele[0])), f = new Feldspiel(); let s = 0; f.spiele(spielbild(w, p)); for (let i = 0; i < 25; i++) { schritt(w, p); const vor = JSON.stringify(p), r = f.spiele(spielbild(w, p))!.szene; expect(JSON.stringify(p)).toBe(vor); s += r.ball.reduce((a, b) => a + b, 0) + r.bilder; } return s; }; expect(lauf()).toBe(lauf());
});
test('Ball: rollt aus, springt ab, kommt an, wo er hin soll', () => {
  const ball = (o: Partial<Ball>): Ball => ({ x: 20, y: 30, h: 0, vx: 0, vy: 0, vh: 0, drall: 0, ...o }), b = ball({ vx: flachtempo(20, 5) }); let t = 0; const soll = rollzeit(b.vx, 20); while (b.x < 40 && t < 9) { ballschritt(b, 1 / 60); t += 1 / 60; } expect(t).toBeCloseTo(soll, 0); expect(b.vx).toBeCloseTo(5, 0); while (t < 60) { ballschritt(b, 1 / 60); t += 1 / 60; } expect(b.vx).toBe(0);
  const c = ball({ h: 3 }); let gipfel = 0, unten = false; for (let i = 0; i < 200; i++) { ballschritt(c, 1 / 60); if (c.h < 0.05) unten = true; if (unten) gipfel = Math.max(gipfel, c.h); } expect(gipfel).toBeGreaterThan(0.4); expect(gipfel).toBeLessThan(1.5);
  for (const drall of [0, 0.3]) { const d = ball({}); Object.assign(d, flugball(d, { x: 55, y: 45 }, 1, 1.8, drall)); for (let i = 0; i < 108; i++) ballschritt(d, 1 / 60); expect(Math.hypot(d.x - 55, d.y - 45)).toBeLessThan(1); expect(Math.abs(d.h - 1)).toBeLessThan(0.5); }
});
test('Laufen: Antritt braucht Zeit, Schnelle sind schneller, gebremst wird vor dem Ziel, Wenden kosten Tempo', () => {
  const w = testwelt(), m = spielbild(w, neuePartie(w, w.spiele[0])).teams[0].elf[5], mann = (tempo: number, antritt: number): Mann => ({ ...m, tempo, antritt }), renne = (x: Mann, weit: number) => { const l = neuerLaeufer(x, 0, { x: 10, y: 30 }); l.ziel = { x: 10 + weit, y: 30 }; l.eile = 1; let t = 0, v = 0; while (l.x < 9.7 + weit && t < 20) { const vor = l.vx; bewege(l, 1 / 30, t); expect(Math.abs(l.vx - vor) * 30).toBeLessThan(9); v = Math.max(v, l.vx); t += 1 / 30; } return { t, v, ende: l.vx, l }; };
  const schnell = renne(mann(95, 95), 40), langsam = renne(mann(50, 50), 40); expect(schnell.t).toBeLessThan(langsam.t - 0.5); expect(schnell.v).toBeLessThanOrEqual(hoechsttempo(mann(95, 95)) + 0.05); expect(schnell.ende).toBeLessThan(4); const l = neuerLaeufer(mann(80, 80), 0, { x: 10, y: 30 }); l.vx = 8; l.ziel = { x: 0, y: 30 }; l.eile = 1; expect(laufzeit(l, 0, 30)).toBeGreaterThan(laufzeit(neuerLaeufer(mann(80, 80), 0, { x: 10, y: 30 }), 0, 30) + 0.8);
});
