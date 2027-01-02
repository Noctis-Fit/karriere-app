/**
 * Ballphysik: Flug mit Luftwiderstand und Effet, Aufspringen, Rollen auf Rasen. Dazu die Umkehrung, also wie hart und steil man treffen muss,
 * damit der Ball zur rechten Zeit am rechten Ort ist. Meter und Sekunden, x entlang des Felds (0 bis 105), y quer (0 bis 68), h über dem Rasen.
 */
export interface Ort { x: number; y: number }
export interface Ball extends Ort { h: number; vx: number; vy: number; vh: number; /** Effet: dreht die Flugrichtung, positiv nach rechts in y */ drall: number }
export const LAENGE = 105, BREITE = 68, TORBREITE = 7.32, TORHOEHE = 2.44;
/** Luftwiderstand je Meter, Bremsen des Rasens in m/s², Rückprall nach oben und verbleibendes Tempo beim Aufspringen */
const LUFT = 0.011, RASEN = 1.15, SPRUNG = 0.52, HAFTUNG = 0.68, G = 9.81;
/** Länge eines Wegs. `Math.hypot` ist um ein Vielfaches langsamer und wird hier hunderttausendfach gebraucht. */
export const laenge = (x: number, y: number) => Math.sqrt(x * x + y * y);
export const weit = (a: Ort, b: Ort) => laenge(a.x - b.x, a.y - b.y);
export const grenze = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function ballschritt(b: Ball, dt: number) {
  const v = Math.hypot(b.vx, b.vy, b.vh);
  if (b.h > 0.01 || b.vh > 0.05) {
    const k = LUFT * v, ax = -k * b.vx - b.drall * b.vy, ay = -k * b.vy + b.drall * b.vx; b.vx += ax * dt; b.vy += ay * dt; b.vh += (-G - k * b.vh) * dt; b.drall *= 1 - 0.35 * dt;
    b.h += b.vh * dt;
    if (b.h <= 0) { b.h = 0; b.vh = b.vh < -1 ? -b.vh * SPRUNG : 0; b.vx *= HAFTUNG; b.vy *= HAFTUNG; b.drall *= 0.4; }
  } else if (v > 0) { b.h = b.vh = 0; const n = Math.max(0, v - (RASEN + LUFT * v * v) * dt) / v; b.vx *= n; b.vy *= n; if (n * v < 0.05) b.vx = b.vy = 0; }
  b.x += b.vx * dt; b.y += b.vy * dt;
}
/** Anfangstempo eines flachen Passes, der nach `d` Metern noch `an` m/s schnell ist */
export const flachtempo = (d: number, an: number) => Math.sqrt((an * an + RASEN / LUFT) * Math.exp(2 * LUFT * d) - RASEN / LUFT);
/** Rollzeit über `d` Meter. Unendlich, wenn der Ball vorher liegen bleibt. */
export function rollzeit(v0: number, d: number) {
  const q = RASEN / LUFT, r = (v0 * v0 + q) * Math.exp(-2 * LUFT * d) - q; if (r < 0) return Infinity; const s = Math.sqrt(LUFT / RASEN);
  return (Math.atan(v0 * s) - Math.atan(Math.sqrt(r) * s)) / Math.sqrt(LUFT * RASEN);
}
const probe: Ball = { x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, drall: 0 };
/** Trifft den Ball so, dass er nach `zeit` Sekunden in Höhe `hoehe` bei `nach` ankommt. Näherung durch Probeflüge, Aufspringen zählt nicht mit. */
export function flugball(von: Ort & { h: number }, nach: Ort, hoehe: number, zeit: number, drall = 0): Pick<Ball, 'vx' | 'vy' | 'vh' | 'drall'> {
  let vx = (nach.x - von.x) / zeit, vy = (nach.y - von.y) / zeit, vh = (hoehe - von.h) / zeit + G * zeit / 2; const n = Math.max(8, Math.ceil(zeit / 0.04)), dt = zeit / n;
  for (let r = 0; r < 5; r++) {
    Object.assign(probe, { x: von.x, y: von.y, h: von.h, vx, vy, vh, drall });
    for (let i = 0; i < n; i++) { const p = probe, v = Math.hypot(p.vx, p.vy, p.vh), k = LUFT * v, ax = -k * p.vx - p.drall * p.vy, ay = -k * p.vy + p.drall * p.vx; p.vx += ax * dt; p.vy += ay * dt; p.vh += (-G - k * p.vh) * dt; p.drall *= 1 - 0.35 * dt; p.h += p.vh * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    vx += (nach.x - probe.x) / zeit; vy += (nach.y - probe.y) / zeit; vh += (hoehe - probe.h) / zeit;
  }
  return { vx, vy, vh, drall };
}
/** Vorhergesagter Weg des Balls, alle `dt` Sekunden ein Punkt (x, y, h) */
export function bahn(b: Ball, dauer: number, dt = 0.1): Float32Array {
  const n = Math.ceil(dauer / dt), r = new Float32Array(n * 3), p = { ...b }; for (let i = 0; i < n; i++) { ballschritt(p, dt / 2); ballschritt(p, dt / 2); r[i * 3] = p.x; r[i * 3 + 1] = p.y; r[i * 3 + 2] = p.h; } return r;
}
