/**
 * Körperhaltungen aus Formeln, keine aufgezeichneten Bewegungen. Eine Haltung ist eine Reihe von Winkeln in Grad:
 * 0-2 Hüfte, 3-5 Oberkörper, 6-8 Kopf, 9-13 linker Arm (vor, ab, drehen, Ellbogen, Hand), 14-18 rechter Arm,
 * 19-22 linkes Bein (vor, ab, Knie, Fuß), 23-26 rechtes Bein, 27 Höhe über dem Boden in Metern, 28 Neigung zur Seite, 29 Neigung nach vorn.
 */
export type Haltung = Float32Array;
export const LEN = 30;
export const haltung = (o: { huefte?: number[]; rumpf?: number[]; kopf?: number[]; al?: number[]; ar?: number[]; bl?: number[]; br?: number[]; hoch?: number; seite?: number; vor?: number }): Haltung => {
  const h = new Float32Array(LEN), s = (i: number, l?: number[]) => l?.forEach((v, k) => { h[i + k] = v; });
  s(0, o.huefte); s(3, o.rumpf); s(6, o.kopf); s(9, o.al ?? [4, 9, 0, 14, 0]); s(14, o.ar ?? [4, 9, 0, 14, 0]); s(19, o.bl ?? [2, 3, 5, 0]); s(23, o.br ?? [2, 3, 5, 0]); h[27] = o.hoch ?? 0; h[28] = o.seite ?? 0; h[29] = o.vor ?? 0; return h;
};
export const gemischt = (a: Haltung, b: Haltung, t: number): Haltung => { if (t <= 0) return a; if (t >= 1) return b; const h = new Float32Array(LEN); for (let i = 0; i < LEN; i++) h[i] = a[i] + (b[i] - a[i]) * t; return h; };
export const weich = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Folge von Haltungen mit Zeitpunkten, weich verbunden */
const folge = (l: [number, Haltung][], t: number) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t <= l[i][0]) return gemischt(l[i - 1][1], l[i][1], weich(l[i - 1][0], l[i][0], t)); return l.at(-1)![1]; };

const HOCKE = haltung({ huefte: [30, 0, 0], rumpf: [26, 0, 0], kopf: [-26, 0, 0], al: [40, 6, 0, 82, 0], ar: [40, 6, 0, 82, 0], bl: [88, 12, 120, -14], br: [20, 6, 96, 40] });
type Kurve = [number, number][];
const kurve = (k: Kurve, t: number) => {
  t -= Math.floor(t); const n = k.length; let i = 0; while (i < n - 1 && k[i + 1][0] <= t) i++;
  const p = (j: number): [number, number] => { const r = Math.floor(j / n), q = k[j - r * n]; return [q[0] + r, q[1]]; }, [t1, v1] = p(i), [t2, v2] = p(i + 1), [t0, v0] = p(i - 1), [t3, v3] = p(i + 2), d = t2 - t1, u = (t - t1) / d, m1 = (v2 - v0) / (t2 - t0) * d, m2 = (v3 - v1) / (t3 - t1) * d, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * v2 + (u3 - u2) * m2;
};
// Phase 0: Der Fuß setzt auf.
const GEHEN = { h: [[0, 26], [0.3, 2], [0.55, -12], [0.75, 17], [0.9, 29]] as Kurve, k: [[0, 4], [0.13, 14], [0.4, 5], [0.58, 36], [0.72, 60], [0.92, 8]] as Kurve, f: [[0, -8], [0.12, 5], [0.42, -8], [0.6, 18], [0.8, -3]] as Kurve };
const LAUFEN = { h: [[0, 36], [0.18, 10], [0.36, -20], [0.5, -12], [0.7, 42], [0.85, 56]] as Kurve, k: [[0, 20], [0.12, 36], [0.34, 16], [0.5, 72], [0.64, 108], [0.82, 62], [0.94, 20]] as Kurve, f: [[0, -6], [0.15, -14], [0.36, 32], [0.55, 24], [0.85, -4]] as Kurve };
/** Zurückgelegter Weg je Doppelschritt in Metern */
export const schrittlaenge = (v: number) => v < 2 ? 0.75 + v * 0.5 : Math.min(4.4, 1.75 + (v - 2) * 0.42);
/** Gehen und Laufen. `v` in Metern je Sekunde, `p` die Schrittphase */
export function lauf(v: number, p: number, ruhe: number, haende = 0): Haltung {
  const r = weich(1.9, 3.8, v), an = weich(0.1, 0.9, v), kraft = 0.75 + 0.3 * weich(3, 8, v), sw = Math.sin(p * 6.2832), h = new Float32Array(LEN);
  for (const [o, q] of [[19, p + 0.5], [23, p]] as const) { const a = kurve(GEHEN.h, q), b = kurve(LAUFEN.h, q) * kraft; h[o] = (a + (b - a) * r) * an + 2 * (1 - an); h[o + 1] = 2.5 - r; const c = kurve(GEHEN.k, q), d = kurve(LAUFEN.k, q) * kraft; h[o + 2] = (c + (d - c) * r) * an + 4 * (1 - an); const e = kurve(GEHEN.f, q), f = kurve(LAUFEN.f, q); h[o + 3] = (e + (f - e) * r) * an - 1; }
  const cw = Math.cos(p * 6.2832 - 0.5), wucht = (16 + 26 * r * kraft) * an, beuge = 14 + 10 * an + 62 * r;
  h[9] = cw * wucht + 2 - r * 10; h[14] = -cw * wucht + 2 - r * 10; h[10] = h[15] = 8 + 5 * r; h[11] = 8 * r; h[16] = 8 * r; h[12] = beuge + cw * 14 * an; h[17] = beuge - cw * 14 * an;
  h[0] = 3 + r * 5; h[1] = sw * 0 - cw * (4 + 5 * r) * an; h[2] = sw * 3 * an; h[3] = 2 + r * 7; h[4] = cw * (8 + 10 * r) * an; h[5] = -sw * 3 * an; h[6] = -3 - r * 9; h[7] = -cw * (4 + 5 * r) * an; h[8] = 0;
  h[3] += Math.sin(ruhe * 1.7) * 0.8; h[9] += Math.sin(ruhe * 1.3) * 1.2; h[27] = r * 0.055 * Math.max(0, Math.sin((p * 2 - 0.62) * 6.2832)); if (haende) { h[12] += 14 * haende; h[17] += 14 * haende; } return h;
}
const AUSHOLEN = haltung({ huefte: [4, 26, 0], rumpf: [6, -34, 4], kopf: [14, 8, 0], al: [34, 62, 0, 22, 0], ar: [-42, 30, 0, 30, 0], bl: [16, 6, 26, 0], br: [-34, 10, 92, 30] });
const TREFFEN = haltung({ huefte: [-4, -10, 0], rumpf: [16, 14, -6], kopf: [20, 0, 0], al: [-22, 66, 0, 20, 0], ar: [18, 34, 0, 26, 0], bl: [2, 10, 24, 0], br: [30, 8, 22, 34] });
const NACHZIEHEN = haltung({ huefte: [-12, -34, 0], rumpf: [22, 34, -8], kopf: [4, -4, 0], al: [-44, 52, 0, 26, 0], ar: [44, 24, 0, 40, 0], bl: [-8, 8, 12, 10], br: [82, -4, 16, 26] });
/** Schuss oder Pass mit rechts, `t` in Sekunden um den Ballkontakt, `k` die Wucht */
export const schuss = (basis: Haltung, t: number, k: number) => gemischt(basis, folge([[-0.17, AUSHOLEN], [0, TREFFEN], [0.17, NACHZIEHEN], [0.4, basis]], t), weich(-0.36, -0.16, t) * k * (1 - weich(0.24, 0.5, t)));
const SPRUNG = haltung({ rumpf: [-14, 0, 0], kopf: [-8, 0, 0], al: [30, 55, 0, 60, 0], ar: [30, 55, 0, 60, 0], bl: [-10, 4, 40, 25], br: [-14, 4, 55, 25], hoch: 0.42 }), NICKEN = haltung({ rumpf: [26, 0, 0], kopf: [22, 0, 0], al: [-20, 50, 0, 70, 0], ar: [-20, 50, 0, 70, 0], bl: [16, 4, 25, 20], br: [10, 4, 35, 20], hoch: 0.45 });
const INNEN = haltung({ huefte: [0, -14, 0], rumpf: [12, 10, 0], kopf: [18, 0, 0], al: [10, 38, 0, 30, 0], ar: [-12, 26, 0, 34, 0], bl: [6, 6, 24, 0], br: [26, 26, 18, -10] }), INNENWEG = haltung({ huefte: [0, 18, 0], rumpf: [6, -14, 0], kopf: [10, 0, 0], al: [-6, 34, 0, 30, 0], ar: [8, 24, 0, 34, 0], bl: [2, 6, 18, 0], br: [-22, 18, 46, 6] });
const AUSSEN = haltung({ huefte: [0, -22, 0], rumpf: [14, 20, 6], kopf: [8, -20, 0], al: [-10, 52, 0, 20, 0], ar: [16, 40, 0, 20, 0], bl: [4, 8, 26, 0], br: [36, -10, 26, 30] });
/** Kurzer Pass mit der Innenseite oder dem Außenrist */
export const zuspiel = (basis: Haltung, t: number, aussen: boolean) => gemischt(basis, folge([[-0.13, INNENWEG], [0.02, aussen ? AUSSEN : INNEN], [0.16, aussen ? AUSSEN : INNEN], [0.34, basis]], t), weich(-0.26, -0.1, t) * (1 - weich(0.16, 0.36, t)));
/** Finte, `u` läuft von 0 bis 1 */
export function finte(basis: Haltung, typ: 'taeuschung' | 'uebersteiger' | 'zieher' | 'roulette', u: number, runden: number): Haltung {
  const h = new Float32Array(basis), e = weich(0, 0.15, u) * (1 - weich(0.85, 1, u)), set = (i: number, v: number) => { h[i] += (v - h[i]) * e; }; set(3, 20); set(6, 8); set(10, 46); set(15, 46); set(12, 38); set(17, 38);
  if (typ === 'uebersteiger') { const p = u * runden * 2, links = Math.floor(p) % 2 === 0, w = (p % 1) * 6.2832, b = links ? 19 : 23, o = links ? 23 : 19; set(b, 34 + Math.sin(w) * 26); set(b + 1, 12 - Math.cos(w) * 20); set(b + 2, 42 + Math.cos(w) * 14); set(b + 3, 14); set(o, 16); set(o + 1, 9); set(o + 2, 34); set(5, (links ? 1 : -1) * Math.sin(w * 0.5) * 16); set(2, (links ? 1 : -1) * Math.sin(w * 0.5) * 7); }
  else if (typ === 'taeuschung') { const s = Math.sin(u * 6.2832); set(5, s * 24); set(4, s * 18); set(2, s * 10); set(20, 10 + Math.max(0, s) * 18); set(24, 10 + Math.max(0, -s) * 18); set(21, 30 + Math.max(0, s) * 26); set(25, 30 + Math.max(0, -s) * 26); }
  else if (typ === 'zieher') { const s = Math.sin(u * Math.PI); set(23, 44 - s * 30); set(25, 40 + s * 30); set(26, 24); set(19, 14); set(21, 34); set(3, 10); }
  else { set(23, 34); set(25, 50); set(26, 26); set(19, 12); set(21, 30); set(10, 62); set(15, 62); } return h;
}
const GLEITET = haltung({ huefte: [-34, 0, 0], rumpf: [8, 0, -10], kopf: [30, 0, 0], al: [-50, 40, 0, 20, 0], ar: [30, 60, 0, 40, 0], bl: [44, 6, 96, 0], br: [62, 8, 8, 10], vor: -48 });
export const graetscht = (basis: Haltung, u: number) => gemischt(basis, gemischt(GLEITET, HOCKE, weich(0.68, 0.9, u)), weich(0, 0.28, u) * (1 - weich(0.86, 1, u)));
const STOLPERT = haltung({ rumpf: [34, 0, 0], kopf: [-24, 0, 0], al: [80, 34, 0, 30, 0], ar: [96, 28, 0, 24, 0], bl: [-20, 6, 60, 30], br: [30, 6, 50, 20], vor: 36 }), BAUCH = haltung({ rumpf: [-10, 0, 0], kopf: [-24, 0, 0], al: [130, 28, 0, 60, 0], ar: [140, 26, 0, 50, 0], bl: [-6, 6, 30, 30], br: [4, 8, 14, 34], vor: 84 });
export const faellt = (basis: Haltung, u: number) => gemischt(basis, folge([[0.12, STOLPERT], [0.34, BAUCH], [0.66, BAUCH], [0.86, HOCKE], [1, basis]], u), weich(0, 0.1, u));
export const kopfball = (basis: Haltung, t: number) => gemischt(basis, folge([[-0.12, SPRUNG], [0.02, NICKEN], [0.32, basis]], t), weich(-0.36, -0.14, t) * (1 - weich(0.2, 0.42, t)));
export const lauert = (r: number) => haltung({ huefte: [22, 0, 0], rumpf: [20, 0, 0], kopf: [-32, 0, 0], al: [26, 34, 0, 44, 0], ar: [26, 34, 0, 44, 0], bl: [44, 14 + Math.sin(r * 5) * 1.5, 58, -14], br: [44, 14 - Math.sin(r * 5) * 1.5, 58, -14] });
const spiegel = (h: Haltung) => { const g = new Float32Array(h); for (const i of [1, 2, 4, 5, 7, 8, 28]) g[i] = -h[i]; for (let i = 0; i < 5; i++) { g[9 + i] = h[14 + i]; g[14 + i] = h[9 + i]; } for (let i = 0; i < 4; i++) { g[19 + i] = h[23 + i]; g[23 + i] = h[19 + i]; } return g; };
// Parade nach links aus Sicht des Torwarts
const ABSTOSS = haltung({ huefte: [14, 0, 0], rumpf: [12, 0, -14], kopf: [-14, 10, 0], al: [70, 70, 0, 30, 0], ar: [80, 20, 0, 40, 0], bl: [46, 26, 70, 0], br: [6, 28, 22, 30], seite: 34, hoch: 0.06 });
const FLUG = haltung({ rumpf: [4, 0, -12], kopf: [-10, 16, 6], al: [172, 4, 0, 6, 0], ar: [160, 10, 0, 14, 0], bl: [10, 2, 16, 34], br: [28, 14, 62, 26], seite: 84, hoch: 0.52 });
const LIEGT = haltung({ huefte: [8, 0, 0], rumpf: [14, 0, -4], kopf: [-6, 6, 4], al: [132, 8, 0, 34, 0], ar: [122, 8, 0, 48, 0], bl: [38, 2, 52, 20], br: [56, 10, 84, 14], seite: 88 });
const FAENGT = haltung({ huefte: [14, 0, 0], rumpf: [18, 0, 0], kopf: [-4, 0, 0], al: [46, -4, 18, 86, 0], ar: [46, -4, 18, 86, 0], bl: [40, 10, 60, -8], br: [30, 8, 52, -4] });
/** Parade: `t` läuft von 0 beim Absprung bis 1 beim Ball, danach in Sekunden weiter. `seite` 1 links, -1 rechts, 0 im Stehen */
export function parade(basis: Haltung, t: number, seite: number, hoch: number): Haltung {
  if (!seite) return gemischt(basis, FAENGT, weich(0.35, 1, t)); const s = (h: Haltung) => seite > 0 ? h : spiegel(h), flug = new Float32Array(FLUG); flug[27] = 0.12 + hoch * 0.5;
  return folge([[0, basis], [0.38, s(ABSTOSS)], [0.92, s(flug)], [1.4, s(LIEGT)], [2.7, s(LIEGT)], [3.5, HOCKE], [4.4, basis]], t);
}
const HINTER = haltung({ rumpf: [-20, 0, 0], kopf: [-6, 0, 0], al: [186, 8, 0, 74, 0], ar: [186, 8, 0, 74, 0], bl: [16, 4, 14, 0], br: [-14, 4, 16, 14] }), WURF = haltung({ rumpf: [20, 0, 0], kopf: [-10, 0, 0], al: [128, 8, 0, 16, 0], ar: [128, 8, 0, 16, 0], bl: [18, 4, 16, 0], br: [-20, 4, 12, 26] });
/** Einwurf mit beiden Händen über dem Kopf, `t` um das Loslassen */
export const einwurf = (basis: Haltung, t: number) => gemischt(basis, folge([[-0.25, HINTER], [0.02, WURF], [0.5, basis]], t), weich(-1, -0.6, t) * (1 - weich(0.25, 0.6, t)));
const AMBODEN = haltung({ rumpf: [16, 0, 0], kopf: [-4, 0, 0], al: [44, 16, 0, 60, 0], ar: [52, 12, 0, 74, 0], bl: [22, 6, 34, 20], br: [84, 8, 112, 10], seite: 84 });
/** Verletzter Spieler, der behandelt wird. `rest` sind die Sekunden bis zum Aufstehen */
export const verletzt = (basis: Haltung, t: number, rest: number) => gemischt(basis, gemischt(HOCKE, AMBODEN, weich(0.1, 0.5, t) * weich(0.1, 0.6, rest)), weich(0, 0.3, t) * weich(-0.4, 0.1, rest));
export const jubelt = (basis: Haltung, art: number, t: number) => { const w = Math.sin(t * 9) * 6; return gemischt(basis, (() => { const h = new Float32Array(basis); if (art) { h[9] = h[14] = 6; h[10] = h[15] = 88 + w; h[12] = h[17] = 12; h[6] = -14; } else { h[9] = 150 + w; h[14] = 158 - w; h[10] = h[15] = 22; h[12] = h[17] = 26; h[6] = -10; } return h; })(), weich(0.1, 0.6, t)); };

/**
 * Körper passend zur Bewegung: Die Beine drehen in Laufrichtung, während der Oberkörper zum Ball zeigt, beim Antritt lehnt sich der Spieler nach vorn,
 * beim Bremsen zurück, in der Kurve nach innen. `quer` im Bogenmaß, `vor` und `seite` in m/s², `tief` von 0 bis 1 für den Verteidiger, der seinen Gegner stellt.
 */
export function angepasst(basis: Haltung, quer: number, vor: number, seite: number, tief: number): Haltung {
  const h = new Float32Array(basis), q = Math.max(-80, Math.min(80, quer * 57.2958)), gegen = Math.max(-62, Math.min(62, q));
  h[1] += q * 0.9; h[4] -= gegen * 0.72; h[7] -= (q * 0.9 - gegen * 0.72) * 0.8; h[29] += Math.max(-11, Math.min(13, vor * 1.7)); h[28] += Math.max(-17, Math.min(17, seite * 2));
  if (vor < -2) { const b = Math.min(1, (-vor - 2) / 5); h[0] += 8 * b; h[21] += 16 * b; h[25] += 16 * b; h[19] += 9 * b; h[23] += 9 * b; h[10] += 12 * b; h[15] += 12 * b; }
  if (tief > 0.01) { h[0] += 13 * tief; h[3] += 9 * tief; h[6] -= 20 * tief; h[19] += 19 * tief; h[23] += 19 * tief; h[21] += 30 * tief; h[25] += 30 * tief; h[20] += 8 * tief; h[24] += 8 * tief; h[10] += 24 * tief; h[15] += 24 * tief; h[12] += 14 * tief; h[17] += 14 * tief; }
  return h;
}
const FUSS = haltung({ huefte: [2, -10, 0], rumpf: [12, 8, 0], kopf: [18, 0, 0], al: [8, 40, 0, 30, 0], ar: [-10, 30, 0, 34, 0], bl: [10, 7, 28, -4], br: [30, 20, 22, -14] }), SCHENKEL = haltung({ rumpf: [2, 0, 0], kopf: [20, 0, 0], al: [14, 52, 0, 30, 0], ar: [-14, 48, 0, 30, 0], bl: [6, 6, 20, 0], br: [68, 8, 76, 20] }), BRUST = haltung({ huefte: [-8, 0, 0], rumpf: [-20, 0, 0], kopf: [22, 0, 0], al: [-24, 62, 0, 44, 0], ar: [-24, 62, 0, 44, 0], bl: [16, 8, 34, 0], br: [6, 8, 30, 8] });
/** Erster Kontakt mit Fuß, Oberschenkel oder Brust, je nach Höhe des Balls */
export const nimmtAn = (basis: Haltung, t: number, hoch: number) => gemischt(basis, hoch > 1 ? BRUST : hoch > 0.5 ? SCHENKEL : FUSS, weich(-0.24, -0.03, t) * (1 - weich(0.08, 0.34, t)) * 0.85);
/** Stoß Schulter gegen Schulter: `seite` 1, wenn er von rechts kommt, `t` ab dem Stoß, `k` die Wucht */
export function gerempelt(basis: Haltung, t: number, seite: number, k: number): Haltung { const e = weich(-0.04, 0.08, t) * (1 - weich(0.14, 0.55, t)) * k, h = new Float32Array(basis); h[28] += seite * 17 * e; h[5] += seite * 13 * e; h[4] += seite * 14 * e; h[8] -= seite * 14 * e; h[10] += (seite > 0 ? 50 : 24) * e; h[15] += (seite > 0 ? 24 : 50) * e; h[29] += 6 * e; return h; }
