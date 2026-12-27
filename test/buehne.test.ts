import { expect, test } from 'vitest';
import { spielbild } from '../src/ansichten.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { Buehne, hoechsttempo, LAENGE, zeiten } from '../src/ui/buehne.ts';
import { testwelt } from './hilfe.ts';

test('2D-Ansicht: alle sind in Bewegung, niemand springt, der Ball landet bei Toren im Netz', () => {
  const w = testwelt(), s = w.spiele[0], dt = 1 / 40; let tore = 0, weg = 0, zeit = 0, spieler = 0, still = 0, bilder = 0, zuSchnell = 0, draussen = 0, ballsprung = 0;
  for (let n = 0; n < 2; n++) {
    const p = neuePartie(w, { ...s, id: s.id }), b = new Buehne(); p.zufall += n; b.setze(spielbild(w, p)); let weiter = true;
    while (weiter) {
      weiter = schritt(w, p); const bild = spielbild(w, p), { dauer, sichtbar } = zeiten(bild), tor = bild.zug.find(z => z.ausgang === 'tor'); let imNetz = false;
      const ballVor = { ...b.ball }; b.setze(bild); expect(b.figuren.size).toBeGreaterThanOrEqual(p.teams[0].elf.length + p.teams[1].elf.length);
      if (Math.hypot(b.ball.x - ballVor.x, b.ball.y - ballVor.y) > 0.01) expect(Math.abs(b.ball.x - LAENGE / 2)).toBeLessThan(0.01); // nur der Anstoß legt den Ball neu hin
      for (let t = 0; t < dauer - 1e-6; t += dt) {
        const vor = new Map([...b.figuren].map(([id, f]) => [id, { x: f.x, y: f.y }])), ball = { ...b.ball }; b.schritt(dt); bilder++;
        let bewegt = 0;
        for (const [id, f] of b.figuren) { const v = vor.get(id)!, d = Math.hypot(f.x - v.x, f.y - v.y); if (!(d < hoechsttempo(f.m) * dt * 1.2 + 0.5)) zuSchnell++; if (!(f.x > -4 && f.x < LAENGE + 4)) draussen++; weg += d; spieler++; if (d / dt > 0.5) bewegt++; }
        if (bewegt < 11) still++;
        ballsprung = Math.max(ballsprung, Math.hypot(b.ball.x - ball.x, b.ball.y - ball.y));
        if (tor && !imNetz && (tor.team ? b.ball.x < -1 : b.ball.x > LAENGE + 1)) { imNetz = true; expect(t).toBeGreaterThan(sichtbar - 0.3); }
      }
      if (tor) { tore++; expect(imNetz).toBe(true); expect(b.ball.y).toBeGreaterThan(0); } zeit += dauer;
    }
  }
  console.log({ tore, ballsprung, mittlererWegProSekunde: weg / spieler / dt, anteilStillstand: still / bilder, minutenProSpiel: zeit / 60 / 2 });
  expect(zuSchnell).toBe(0); expect(draussen).toBe(0); expect(ballsprung).toBeLessThan(8);
  expect(tore).toBeGreaterThan(0); expect(weg / spieler / dt).toBeGreaterThan(3); expect(still / bilder).toBeLessThan(0.05);
});
test('schnelle Spieler sind auch in der 2D-Ansicht schneller', () => { expect(hoechsttempo({ tempo: 95 })).toBeGreaterThan(hoechsttempo({ tempo: 60 }) * 1.4); });
