import { expect, test, vi } from 'vitest';
import { spielbild } from '../src/ansichten.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { Buehne, hoechsttempo, LAENGE, zeiten } from '../src/ui/buehne.ts';
import { ohneTrainer, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 }); // Hier laufen ganze Spiele Bild für Bild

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
        if (tor && !imNetz && (tor.team ? b.ball.x < -1 : b.ball.x > LAENGE + 1)) { imNetz = true; if (!tor.zurueck) { expect(t).toBeLessThan(sichtbar + 0.1); if (!bild.zug.some(z => z.art === 'var')) expect(t).toBeGreaterThan(sichtbar - 0.4); } }
      }
      if (tor) { tore++; expect(imNetz).toBe(true); expect(b.ball.y).toBeGreaterThan(0); } zeit += dauer;
    }
  }
  console.log({ tore, ballsprung, mittlererWegProSekunde: weg / spieler / dt, anteilStillstand: still / bilder, minutenProSpiel: zeit / 60 / 2 });
  expect(zuSchnell).toBe(0); expect(draussen).toBe(0); expect(ballsprung).toBeLessThan(8);
  expect(tore).toBeGreaterThan(0); expect(weg / spieler / dt).toBeGreaterThan(3); expect(still / bilder).toBeLessThan(0.05);
});
test('schnelle Spieler sind auch in der 2D-Ansicht schneller', () => { expect(hoechsttempo({ tempo: 95 })).toBeGreaterThan(hoechsttempo({ tempo: 60 }) * 1.4); });

test('Überspringen: Alle gleiten ruhig an ihren neuen Platz, danach läuft die Szene normal weiter', () => {
  const w = testwelt(), p = neuePartie(w, w.spiele[0]), b = new Buehne(); b.setze(spielbild(w, p)); for (let i = 0; i < 20; i++) schritt(w, p);
  const bild = { ...spielbild(w, p), raffer: true }; b.setze(bild); let vor = new Map([...b.figuren].map(([id, f]) => [id, { x: f.x, y: f.y }])), wechsel = 0; const richtung = new Map<string, number>();
  for (let t = 0; t < zeiten(bild).dauer - 0.06; t += 0.025) { b.schritt(0.025); for (const [id, f] of b.figuren) { const v = vor.get(id)!, dx = f.x - v.x; if (Math.abs(dx) > 0.02) { const r = Math.sign(dx); if (richtung.has(id) && richtung.get(id) !== r) wechsel++; richtung.set(id, r); } } vor = new Map([...b.figuren].map(([id, f]) => [id, { x: f.x, y: f.y }])); }
  expect(wechsel).toBe(0); b.schritt(0.1); expect(b.laeuft).toBe(false); if (p.halter) { const f = b.figuren.get(p.halter)!; expect(Math.hypot(f.x - b.ball.x, f.y - b.ball.y)).toBeLessThan(5); }
});
test('Elfmeterschießen: nur Schütze und Torwart stehen am Tor, alle anderen am Mittelkreis', () => {
  const w = testwelt(), s = { ...w.spiele[0], ablauf: { entscheidung: true, verlaengerung: false } }; w.spiele[0] = s; let p = neuePartie(w, s); for (let n = 1; !p.elfer; n++) { p = neuePartie(w, s); p.zufall += n; while (schritt(w, p) && !p.elfer); }
  const b = new Buehne(); b.setze(spielbild(w, p)); let weiter = true, nr = 0;
  while (weiter) {
    weiter = schritt(w, p); const bild = spielbild(w, p), z = bild.zug.at(-1)!; b.setze(bild); let netz = false; const { dauer } = zeiten(bild);
    for (let t = 0; t < dauer - 1e-6; t += 0.025) { b.schritt(0.025); if (t > 1.9 && b.ball.x > LAENGE + 1) netz = true; if (Math.abs(t - 2.2) < 0.013) { const vorn = [...b.figuren.values()].filter(f => f.x > LAENGE - 20); expect(vorn.map(f => f.id).sort()).toEqual([z.von, p.teams[1 - z.team].elf.find(m => m.platz === 0)!.id].sort()); } }
    expect(netz).toBe(z.ausgang !== 'gehalten'); nr++;
  }
  expect(nr).toBeGreaterThan(5);
});
test('Bei Ecken und Freistößen halten die Gegner Abstand, bis der Ball gespielt ist', () => {
  const w = testwelt(), s = w.spiele[0], nah: Record<string, number[]> = { ecke: [], freistoss: [] };
  for (let k = 0; k < 4; k++) {
    const p = neuePartie(w, s), b = new Buehne(); p.zufall += k; b.setze(spielbild(w, p)); let da = true;
    while (da) { const ruhe = p.ruhe; da = schritt(w, p); const bild = spielbild(w, p); b.setze(bild); for (let t = 0; t < zeiten(bild).dauer; t += 0.025) { const x = b.sperre; b.schritt(0.025); if (x && !b.sperre && ruhe && nah[ruhe]) nah[ruhe].push(Math.min(...[...b.figuren.values()].filter(f => f.team !== x.team && !f.geht).map(f => Math.hypot(f.x - x.ort.x, f.y - x.ort.y)))); } }
  }
  expect(nah.ecke.length).toBeGreaterThan(20); expect(Math.min(...nah.ecke)).toBeGreaterThan(9.15); expect(nah.freistoss.length).toBeGreaterThan(20); expect(Math.min(...nah.freistoss)).toBeGreaterThan(8.5);
});
test('Grätschen und Taktik sind in der 2D-Ansicht zu sehen', () => {
  const w = testwelt(), s = w.spiele[0]; let rutscht = 0; const hoehe = [0, 0], breite = [0, 0];
  for (const [i, linie] of ([-1, 1] as const).entries()) {
    const p = ohneTrainer(neuePartie(w, s)), b = new Buehne(); p.teams[1].vorgaben = { ...p.teams[1].vorgaben, linie, breite: linie }; b.setze(spielbild(w, p)); let da = true, n = 0;
    while (da) { da = schritt(w, p); const bild = spielbild(w, p); b.setze(bild); const alt = new Set<string>(); for (let t = 0; t < zeiten(bild).dauer; t += 0.05) { b.schritt(0.05); for (const id of b.rutschen.keys()) if (!alt.has(id)) { alt.add(id); rutscht++; } } const l = [...b.figuren.values()].filter(f => f.team === 1 && !f.geht && f.m.pos !== 'TW' && f.m.x < 0.36); if (l.length) { hoehe[i] += l.reduce((q, f) => q + LAENGE - f.x, 0) / l.length; breite[i] += Math.max(...l.map(f => f.y)) - Math.min(...l.map(f => f.y)); n++; } }
    hoehe[i] /= n; breite[i] /= n;
  }
  console.log({ rutscht, hoehe, breite }); expect(rutscht).toBeGreaterThan(10); expect(hoehe[1] - hoehe[0]).toBeGreaterThan(4); expect(breite[1]).toBeGreaterThan(breite[0]);
});
