/**
 * Bewegung eines Spielers: Antritt, Abbremsen, Kurven und Drehungen mit begrenzten Kräften, Rückwärts- und Seitwärtslauf, Kurzzeitausdauer und Körperkontakt.
 * Wohin jemand will, entscheiden mannschaft.ts und feldspiel.ts über `ziel`, `eile` und `schau`. Hier steht nur, was die Beine daraus machen können.
 */
import type { Spielbild } from '../ansichten.ts';
import { grenze, weit, type Ort, laenge } from './ball.ts';

export type Mann = Spielbild['teams'][0]['elf'][0];
export interface Lauf { art: 'tiefe' | 'hinterlaufen' | 'fallen' | 'strafraum' | 'auftrag'; ort: Ort; bis: number; /** Bleibt bis zum Abspiel auf der Linie des vorletzten Verteidigers */ wartet?: boolean }
export interface Laeufer extends Ort {
  id: string; team: 0 | 1; m: Mann; vx: number; vy: number; /** Beschleunigung im letzten Augenblick, damit Kräfte weich einsetzen */ ax: number; ay: number;
  /** Blickrichtung als Winkel im Feld */ blick: number; dreht: number; rennt: boolean; /** Kraft für Sprints, 1 ist frisch */ puste: number;
  ziel: Ort; /** Anteil am Höchsttempo */ eile: number; schau: Ort | null; /** Mit diesem Tempo am Ziel ankommen, sonst wird gebremst */ durch: number;
  /** Bis dahin außer Gefecht: gerutscht, gestolpert, auf dem falschen Fuß */ gebunden: number; /** Grundplatz in der Ordnung der Mannschaft */ platz: Ort; lauf: Lauf | null; deckt: string | null; /** Nächste Überlegung ohne Ball */ denkt: number; /** In leicht geduckter Abwehrhaltung */ stellt: boolean;
  /** Spielt für einige Zeit auf dem Platz eines Mitspielers */ tausch: { x: number; y: number; bis: number } | null; geht: boolean;
}
/** Höchsttempo in m/s: 7,4 bis 9,7, also etwa 27 bis 35 km/h */
export const hoechsttempo = (m: Pick<Mann, 'tempo'>) => 7.4 + grenze((m.tempo - 45) / 50, -0.3, 1) * 2.3;
/** Kraft des ersten Schritts in m/s² */
export const antritt = (m: Pick<Mann, 'antritt'>) => 4.6 + grenze((m.antritt - 45) / 50, -0.3, 1) * 2.6;
const BREMSEN = 6.2;
export const winkel = (d: number) => d - Math.round(d / 2 / Math.PI) * 2 * Math.PI;

export function neuerLaeufer(m: Mann, team: 0 | 1, o: Ort): Laeufer {
  return { id: m.id, team, m, x: o.x, y: o.y, vx: 0, vy: 0, ax: 0, ay: 0, blick: team ? Math.PI : 0, dreht: 0, rennt: false, puste: 1, ziel: { ...o }, eile: 0.5, schau: null, durch: 0, gebunden: 0, platz: { ...o }, lauf: null, deckt: null, denkt: 0, stellt: false, tausch: null, geht: false };
}
export function bewege(l: Laeufer, dt: number, uhr: number) {
  const voll = hoechsttempo(l.m), vmax = voll * (0.84 + 0.16 * l.puste), v = laenge(l.vx, l.vy), dx = l.ziel.x - l.x, dy = l.ziel.y - l.y, d = laenge(dx, dy), fest = uhr < l.gebunden;
  const wohin = Math.atan2(dy, dx), will = fest ? 0 : vmax * l.eile;
  // Ab Laufschritt dreht man sich in die Laufrichtung, darunter bleibt der Blick beim Ball und man geht rückwärts oder seitlich.
  const eng = l.schau ? Math.abs(winkel(wohin - Math.atan2(l.schau.y - l.y, l.schau.x - l.x))) : 0;
  if (d > 1.2 && will > (eng < 0.9 ? 3 : 4.3)) l.rennt = true; else if (will < (eng < 0.9 ? 2.4 : 3.6) || d < 0.6 || v < 1 && d < 1.2) l.rennt = false;
  const soll = l.rennt && v > 0.8 ? Math.atan2(l.vy, l.vx) + winkel(wohin - Math.atan2(l.vy, l.vx)) * 0.35 : l.schau ? Math.atan2(l.schau.y - l.y, l.schau.x - l.x) : d > 0.5 ? wohin : l.blick;
  if (!fest) { const q = winkel(soll - l.blick), m = (4.2 + 6.5 * (1 - Math.min(1, v / vmax))) * (0.8 + 0.4 * l.m.koennen.wendig), r = grenze(q * 7, -m, m); l.dreht += (r - l.dreht) * Math.min(1, dt * 14); l.blick = winkel(l.blick + l.dreht * dt); } else l.dreht = 0;
  const schief = d > 0.3 ? Math.abs(winkel(wohin - l.blick)) : 0, quer = schief < 0.8 ? 1 : schief < 1.9 ? 1 - (schief - 0.8) * 0.36 : 0.56;
  const bremsweg = Math.sqrt(2 * BREMSEN * 0.62 * Math.max(0, d - 0.12)), tempo = Math.min(will * quer, bremsweg + l.durch); let wx = d > 0.05 ? dx / d * tempo : 0, wy = d > 0.05 ? dy / d * tempo : 0;
  if (fest) { wx = l.vx * 0.3; wy = l.vy * 0.3; }
  // Kräfte entlang und quer zur Bewegung haben eigene Grenzen: Im Sprint bleibt kaum Antritt übrig, und enge Kurven gehen nur langsam.
  const ex = v > 0.6 ? l.vx / v : d ? dx / d : 1, ey = v > 0.6 ? l.vy / v : d ? dy / d : 0, a = antritt(l.m), auf = Math.max(0.5, a * (1 - v / (voll * 1.03))), kurve = 4 + 3 * l.m.koennen.wendig;
  const qx = (wx - l.vx) * 7, qy = (wy - l.vy) * 7, lang = grenze(qx * ex + qy * ey, -BREMSEN, auf), seit = grenze(-qx * ey + qy * ex, -kurve, kurve), k = Math.min(1, dt * 13);
  l.ax += (ex * lang - ey * seit - l.ax) * k; l.ay += (ey * lang + ex * seit - l.ay) * k; l.vx += l.ax * dt; l.vy += l.ay * dt; l.x += l.vx * dt; l.y += l.vy * dt;
  const last = v / voll; l.puste = grenze(l.puste + (last > 0.72 ? -(last - 0.66) * 0.2 * (1.5 - l.m.koennen.ausdauer) : (0.72 - last) * 0.05 * (0.5 + l.m.koennen.ausdauer)) * dt, 0, 1);
}
/** So lange braucht ein Spieler ungefähr bis zu einem Punkt, aus seiner jetzigen Bewegung heraus. */
export function laufzeit(l: Laeufer, x: number, y: number, nah = 0.5): number {
  const dx = x - l.x, dy = y - l.y; let d = laenge(dx, dy) - nah; if (d <= 0) return 0; const e = laenge(dx, dy), vm = hoechsttempo(l.m) * (0.84 + 0.16 * l.puste), a = antritt(l.m) * 0.72; let u = (l.vx * dx + l.vy * dy) / e, t = 0;
  if (u < 0) { t = -u / BREMSEN; d += u * u / 2 / BREMSEN; u = 0; } const s = (vm * vm - u * u) / 2 / a; return t + (d < s ? (Math.sqrt(u * u + 2 * a * d) - u) / a : (vm - u) / a + (d - s) / vm);
}
/** Körperradius zweier Spieler: näher kommen sie sich nicht. */
const KOERPER = 0.68;
/**
 * Körper gegen Körper. Wer schwerer und kräftiger ist, wird weniger verschoben, das Tempo aufeinander zu geht verloren. Vorher weichen beide aus.
 * Meldet harte Zusammenstöße von Gegnern.
 */
export function kontakte(l: Laeufer[], dt: number, duell: (a: Laeufer, b: Laeufer) => boolean, rempler: (a: Laeufer, b: Laeufer, wucht: number) => void) {
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const p = l[i], q = l[j], dx = q.x - p.x, dy = q.y - p.y; if (dx > 3 || dx < -3 || dy > 3 || dy < -3) continue; const d = laenge(dx, dy) || 0.01, nx = dx / d, ny = dy / d, rx = q.vx - p.vx, ry = q.vy - p.vy, zu = -(rx * nx + ry * ny);
    if (d >= KOERPER) {
      // Ausweichen: Wer sich gleich zu nahe käme, macht einen Bogen.
      if (zu > 0.8 && d < 2.8 && !duell(p, q)) { const t = d / zu, vorbei = Math.abs(rx * ny - ry * nx) * t; if (t < 0.9 && vorbei < 0.85) { const s = (rx * -ny + ry * nx) >= 0 ? 1 : -1, k = (0.85 - vorbei) * 6 * dt; p.vx += ny * s * k; p.vy -= nx * s * k; q.vx -= ny * s * k; q.vy += nx * s * k; } }
      continue;
    }
    const mp = (p.m.cm ?? 181) * (0.8 + 0.5 * p.m.koennen.kraft), mq = (q.m.cm ?? 181) * (0.8 + 0.5 * q.m.koennen.kraft), g = mq / (mp + mq), s = Math.min(0.09, (KOERPER - d) * 0.7); p.x -= nx * s * g; p.y -= ny * s * g; q.x += nx * s * (1 - g); q.y += ny * s * (1 - g);
    if (zu > 0) { const k = zu * 0.9; p.vx -= nx * k * g; p.vy -= ny * k * g; q.vx += nx * k * (1 - g); q.vy += ny * k * (1 - g); if (zu > 3.2 && p.team !== q.team) rempler(p, q, zu); }
  }
}
/** Abstand zum nächsten Gegner */
export function druckabstand(l: Ort & { team: 0 | 1 }, alle: Laeufer[]): number { let d = 99; for (const g of alle) if (g.team !== l.team) d = Math.min(d, weit(g, l)); return d; }
