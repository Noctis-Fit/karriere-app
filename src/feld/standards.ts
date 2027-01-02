/** Aufstellung bei ruhenden Bällen: Ecke, Freistoß mit Mauer, Abstoß, Anstoß, Elfmeter und Elfmeterschießen. Orte im Feld, nicht gespiegelt. */
import { BREITE, grenze, LAENGE, weit, type Ort, laenge } from './ball.ts';
import type { Laeufer } from './laeufer.ts';

export type Ruhe = 'ecke' | 'einwurf' | 'freistoss' | 'indirekt' | 'abstoss' | 'ball' | 'elfmeter' | 'anstoss';
/** Mindestabstand der Gegner nach den Spielregeln */
export const ABSTAND: Record<Ruhe, number> = { ecke: 9.15, freistoss: 9.15, indirekt: 9.15, einwurf: 2, abstoss: 17, ball: 4, elfmeter: 9.15, anstoss: 9.15 };
export interface Standard { art: Ruhe; ort: Ort; von: Laeufer; /** Feste Plätze, alle anderen ordnen sich wie im Spiel */ plaetze: Map<Laeufer, Ort> }

export function stelleAuf(art: Ruhe, ort: Ort, von: Laeufer, leute: Laeufer[], schiessen: boolean): Standard {
  const p = new Map<Laeufer, Ort>(), da = leute.filter(f => !f.geht), vor = von.team ? -1 : 1, tor = vor > 0 ? LAENGE : 0, feld = (t: 0 | 1) => da.filter(f => f.team === t && f.m.pos !== 'TW' && f !== von), er = (1 - von.team) as 0 | 1, tw = da.find(f => f.team === er && f.m.pos === 'TW');
  if (art === 'ecke') {
    const unten = ort.y < BREITE / 2 ? 1 : -1, groesse = (f: Laeufer) => (f.m.cm ?? 180) + f.m.koennen.kopf * 12;
    // Abstand von der Torlinie und seitlich zur Tormitte, positiv ist der lange Pfosten. Kopfballstarke stehen vorn, je zwei Mann sichern ab oder lauern.
    const A = [[9, 1], [8, 4.5], [10.5, -2], [6, -3.5], [12, 6], [18, -5], [20, 4], [40, -6], [46, 7]], V = [[5, 0.5], [4.5, -4.5], [5.5, 4.5], [8, 2], [8.5, -1.5], [10.5, 5.5], [13, -5], [17, 1], [38, 3]];
    feld(von.team).sort((a, b) => groesse(b) + b.m.x * 10 - groesse(a) - a.m.x * 10).forEach((f, i) => { const o = A[i]; if (o) p.set(f, { x: tor - vor * o[0], y: BREITE / 2 + unten * o[1] }); });
    feld(er).sort((a, b) => a.m.x - b.m.x).forEach((f, i) => { const o = V[i]; if (o) p.set(f, { x: tor - vor * o[0], y: BREITE / 2 + unten * o[1] }); else p.set(f, { x: tor - vor * 15, y: BREITE / 2 - unten * 9 }); });
    if (tw) p.set(tw, { x: tor - vor * 1.1, y: BREITE / 2 + unten * 0.6 });
  } else if (art === 'elfmeter') {
    if (tw) p.set(tw, { x: tor - vor * 0.25, y: BREITE / 2 });
    if (schiessen) for (const t of [0, 1] as const) da.filter(f => f.team === t && f !== von && f !== tw).forEach((f, i) => p.set(f, { x: LAENGE / 2 - 2 + (i % 2) * 2.2, y: BREITE / 2 + (t ? 1 : -1) * (3.5 + i * 1.25) }));
    else for (const t of [0, 1] as const) feld(t).sort((a, b) => t === von.team ? b.m.x - a.m.x : a.m.x - b.m.x).forEach((f, i) => p.set(f, i < 6 ? { x: tor - vor * (17.3 + (t === er ? 0 : 1)), y: BREITE / 2 + (i % 2 ? 1 : -1) * (5 + Math.floor(i / 2) * 4.2 + (t === er ? 1.7 : 0)) } : { x: tor - vor * (28 + i * 2.2), y: BREITE / 2 + (i % 2 ? 1 : -1) * 9 }));
  } else if (art === 'anstoss') {
    for (const f of da) { const v = f.team ? -1 : 1, x = f.m.pos === 'TW' ? 4 : Math.min(f.team === von.team ? 51.2 : 42.5, 6 + f.m.x * 52); p.set(f, { x: f.team ? LAENGE - x : x, y: (f.team ? 1 - f.m.y : f.m.y) * BREITE * 0.92 + 2.7 }); if (f === von) p.set(f, { x: LAENGE / 2 - v * 0.6, y: BREITE / 2 }); }
    const partner = feld(von.team).sort((a, b) => b.m.x - a.m.x)[0]; if (partner) p.set(partner, { x: LAENGE / 2 - vor * 9, y: BREITE / 2 + 4 });
  } else if (art === 'freistoss') {
    const mitte = { x: tor, y: BREITE / 2 }, d = weit(ort, mitte);
    if (d < 34 && Math.abs(ort.y - mitte.y) < 20) { // Mauer vor direkten Freistößen: je näher, desto mehr Spieler, Schulter an Schulter
      const n = d < 24 ? 5 : d < 29 ? 4 : 3, e = { x: (mitte.x - ort.x) / d, y: (mitte.y - ort.y) / d }, stelle = { x: ort.x + e.x * 9.3, y: ort.y + e.y * 9.3 }; feld(er).sort((a, b) => weit(a, stelle) - weit(b, stelle)).slice(0, n).forEach((f, i) => { const q = (i - (n - 1) / 2) * 0.74; p.set(f, { x: stelle.x - e.y * q, y: stelle.y + e.x * q }); });
      if (tw) p.set(tw, { x: tor - vor * 0.9, y: BREITE / 2 + Math.sign(ort.y - BREITE / 2 || 1) * -0.9 });
    }
  } else if (art === 'abstoss') {
    // Die Innenverteidiger stehen breit neben dem Strafraum, die Gegner warten draußen.
    feld(von.team).filter(f => f.m.pos === 'IV').forEach((f, i) => p.set(f, { x: LAENGE - tor + vor * 7.5, y: BREITE / 2 + (i % 2 ? 1 : -1) * (i > 1 ? 0 : 14) }));
  }
  p.delete(von); return { art, ort: { x: grenze(ort.x, 0, LAENGE), y: grenze(ort.y, 0, BREITE) }, von, plaetze: p };
}
/** Hält Gegner auf Abstand zum ruhenden Ball. Ihr Ziel rückt auf den Rand des gesperrten Bereichs. */
export function haltAbstand(s: Standard, f: Laeufer) {
  if (f.team === s.von.team) return; const r = ABSTAND[s.art] + 0.5, m = { x: f.ziel.x, y: f.ziel.y };
  if (s.art === 'abstoss') { const eigen = s.ort.x < LAENGE / 2; if (Math.abs(f.ziel.y - BREITE / 2) < 21 && (eigen ? f.ziel.x < 17.3 : f.ziel.x > LAENGE - 17.3)) f.ziel = { x: eigen ? 17.6 : LAENGE - 17.6, y: f.ziel.y }; return; }
  const d = weit(m, s.ort); if (d >= r) return; let ex = (m.x - s.ort.x) / (d || 1), ey = (m.y - s.ort.y) / (d || 1); if (d < 0.3) { ex = f.team ? 1 : -1; ey = 0; }
  let o = { x: s.ort.x + ex * r, y: s.ort.y + ey * r }; if (o.x < 0.5 || o.x > LAENGE - 0.5 || o.y < 0.5 || o.y > BREITE - 0.5) { const q = { x: LAENGE / 2 - s.ort.x, y: BREITE / 2 - s.ort.y }, l = laenge(q.x, q.y) || 1; o = { x: s.ort.x + q.x / l * r, y: s.ort.y + q.y / l * r }; } f.ziel = o;
}
