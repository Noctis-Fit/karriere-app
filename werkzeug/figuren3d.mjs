// Modelliert die 3D-Spielfigur aus Formeln (Abstandsfunktionen) und schreibt sie als kompakte Datei nach src/3d/figuren.bin.
// Alles hier ist selbst gebaut, es fließen weder fremde Modelle noch Fotos ein. Aufruf: node werkzeug/figuren3d.mjs
// Maße in Metern, Grundfigur 1,80 m, Blick nach +z, +x ist die linke Seite des Spielers. Arme hängen in Ruhe 30 Grad nach außen.
import fs from 'node:fs';

const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a + (b - a) * t;
const dazu = (a, b, k) => { const h = klemm(0.5 + 0.5 * (b - a) / k); return misch(b, a, h) - k * h * (1 - h); }, weg = (a, b, k) => -dazu(-a, b, k), schnitt = (a, b, k) => -dazu(-a, -b, k);
const elli = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.hypot(a, b, c), g = Math.hypot(a / rx, b / ry, c / rz); return k < 1e-6 ? -Math.min(rx, ry, rz) : k * (k - 1) / g; };
/** Kapsel mit zwei Radien */
const kapsel = (x, y, z, a, b, r1, r2 = r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = klemm(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - misch(r1, r2, t); };
const reihe = (l, x) => { if (x <= l[0][0]) return l[0].slice(1); for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const t = weich(l[i - 1][0], l[i][0], x); return l[i].slice(1).map((v, k) => misch(l[i - 1][k + 1], v, t)); } return l.at(-1).slice(1); };
const wuerfel = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483629); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const rausch = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = weich(0, 1, x - i), v = weich(0, 1, y - j), w = weich(0, 1, z - k), c = (a, b, d) => wuerfel(i + a, j + b, k + d);
  return misch(misch(misch(c(0, 0, 0), c(1, 0, 0), u), misch(c(0, 1, 0), c(1, 1, 0), u), v), misch(misch(c(0, 0, 1), c(1, 0, 1), u), misch(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1; };
/** Abstand zum nächsten Zufallspunkt, 0 in der Mitte einer Locke */
const zelle = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const p = i + a, q = j + b, r = k + c; m = Math.min(m, Math.hypot(p + wuerfel(p, q, r) - x, q + wuerfel(q, r, p + 7) - y, r + wuerfel(r, p, q + 3) - z)); } return Math.min(1, m); };

// ---------- Kopf, Ursprung zwischen den Augen auf Höhe der Ohren ----------
const KOPF = [0, 1.665, 0.018], AUGE = [0.0315, 0.0, 0.0705];
function schaedel(x, y, z) {
  const s = Math.abs(x); let d = elli(x, y, z, 0, 0.034, -0.012, 0.0735, 0.083, 0.099);
  d = dazu(d, elli(x, y, z, 0, 0.032, 0.029, 0.062, 0.055, 0.0615), 0.034);           // Stirn
  d = dazu(d, elli(x, y, z, 0, -0.035, 0.018, 0.0565, 0.064, 0.0645), 0.032);         // Gesicht
  d = dazu(d, kapsel(s, y, z, [0.0475, -0.046, -0.004], [0.0165, -0.0975, 0.056], 0.0145, 0.0155), 0.026); // Kiefer
  d = dazu(d, elli(x, y, z, 0, -0.0995, 0.0655, 0.0195, 0.0145, 0.0165), 0.02);       // Kinn
  d = dazu(d, elli(s, y, z, 0.0465, -0.0215, 0.046, 0.021, 0.0135, 0.021), 0.026);    // Jochbein
  d = dazu(d, elli(s, y, z, 0.0335, -0.045, 0.05, 0.022, 0.026, 0.0205), 0.028);      // Wange
  d = dazu(d, elli(x, y, z, 0, -0.0665, 0.0635, 0.031, 0.024, 0.0235), 0.02);         // Mundpartie
  d = dazu(d, kapsel(s, y, z, [0.013, 0.0175, 0.0805], [0.046, 0.0195, 0.0615], 0.008, 0.0072), 0.019); // Brauenwulst
  d = weg(d, elli(s, y, z, 0.031, -0.0005, 0.0948, 0.0185, 0.0115, 0.0142), 0.0135);  // Augenhöhle
  // Lider mit leicht höherem äußeren Augenwinkel, das Oberlid liegt als weiche Falte über dem Auge
  const lid = Math.hypot(s - AUGE[0], y - AUGE[1], z - AUGE[2]) - 0.0150, t = (s - 0.0318) / 0.0152, q = Math.sqrt(Math.max(0, 1 - t * t));
  d = dazu(d, lid, 0.005);
  const oben = 0.0046 * q * (1 - 0.12 * t) + 0.0009 * t, unten = -0.0040 * q * (1 + 0.1 * t) + 0.0009 * t;
  if (z > AUGE[2]) d = Math.max(d, -Math.max(Math.abs(t) - 1, y - oben, unten - y) * (Math.abs(t) > 1 ? 0.0152 : 1));
  d = dazu(d, kapsel(x, y, z, [0, 0.010, 0.0795], [0, -0.030, 0.0995], 0.0058, 0.0074), 0.013);  // Nasenrücken
  d = dazu(d, elli(x, y, z, 0, -0.0352, 0.0995, 0.0094, 0.0082, 0.0102), 0.008);      // Nasenspitze
  d = dazu(d, elli(s, y, z, 0.0112, -0.0386, 0.0885, 0.006, 0.0062, 0.0098), 0.007);  // Nasenflügel
  d = weg(d, elli(s, y, z, 0.0064, -0.0466, 0.0955, 0.0036, 0.0036, 0.0056), 0.003);  // Nasenlöcher
  d = weg(d, kapsel(x, y, z, [0, -0.0475, 0.0925], [0, -0.0575, 0.0935], 0.0012, 0.0016), 0.005); // Rinne unter der Nase
  const bogen = 0.0022 * Math.exp(-(((s - 0.008) / 0.006) ** 2)) - 0.0016 * weich(0.01, 0.026, s);
  d = dazu(d, elli(x, y - bogen, z, 0, -0.0632, 0.0822, 0.0245, 0.0052, 0.0072), 0.007);
  d = dazu(d, elli(x, y, z, 0, -0.0722, 0.081, 0.0205, 0.0058, 0.0076), 0.007);
  d = weg(d, kapsel(s, y, z, [0, -0.0673, 0.0945], [0.0245, -0.0668, 0.082], 0.0007, 0.0006), 0.0024); // Mundspalte
  d = weg(d, elli(s, y, z, 0.0268, -0.0668, 0.0865, 0.0026, 0.003, 0.005), 0.005);     // Mundwinkel
  d = weg(d, elli(x, y, z, 0, -0.0835, 0.0945, 0.016, 0.0032, 0.006), 0.009);          // Mulde über dem Kinn
  return d;
}
function ohr(x, y, z) {
  const s = Math.abs(x), n = z + 0.012 + (y + 0.01) * 0.25, q = s - 0.0762 + n * 0.45; let d = elli(q, y, n, 0, -0.008, 0, 0.0058, 0.0285, 0.0165);
  d = weg(d, elli(q, y, n, 0.0085, -0.002, 0.002, 0.006, 0.018, 0.0095), 0.004); return dazu(d, elli(q, y, n, 0.002, -0.006, 0.009, 0.004, 0.007, 0.004), 0.004);
}
const halsteil = (x, y, z) => kapsel(x, y, z, [0, -0.06, -0.022], [0, -0.21, -0.035], 0.051, 0.058);
const kopf = (x, y, z) => dazu(dazu(schaedel(x, y, z), ohr(x, y, z), 0.006), halsteil(x, y, z), 0.022);

const grad = (x, z) => Math.abs(Math.atan2(x, z)) * 57.2958;
const ANSATZ = [[0, 0.069], [22, 0.070], [38, 0.064], [50, 0.044], [60, 0.018], [68, -0.012], [76, -0.008], [84, 0.024], [98, 0.027], [112, -0.008], [128, -0.05], [180, -0.062]];
const ANSATZ_LANG = [[0, 0.066], [22, 0.066], [38, 0.055], [50, 0.03], [60, -0.01], [72, -0.045], [100, -0.075], [128, -0.1], [180, -0.105]];
/** Deckhaar: am Ansatz dünn auslaufend, darüber so dick, wie die Frisur es vorgibt. `o` ist 0 an den Seiten und 1 oben. */
const haarteil = (dicke, l = ANSATZ, rand = 0.02) => (x, y, z) => {
  const a = grad(x, z), an = y - reihe(l, a)[0] + rausch(x * 210, y * 60, z * 210) * 0.0035, d = schaedel(x, y, z); if (d > 0.09) return d - 0.07;
  const o = weich(0.04, 0.088, y - Math.max(0, -z - 0.03) * 0.25); return (d - (an < 0 ? misch(-0.006, 0.0002, weich(-0.006, 0, an)) : misch(0.0002, dicke(x, y, z, o), Math.sqrt(weich(0, rand, an))))) * 0.72;
};
export const FRISUREN = {
  kurz: haarteil((x, y, z, o) => misch(0.0018, 0.0078, o) + (rausch(x * 170, y * 170, z * 90) * 0.0024 + rausch(x * 330, y * 200, z * 160) * 0.0012) * misch(0.25, 1, o)),
  // Oben etwas länger und nach vorn gestrichen, Seiten auf Übergang
  strubbel: haarteil((x, y, z, o) => misch(0.0012, 0.0105 + 0.0055 * weich(0.02, 0.07, z), o) + (0.012 * (0.5 - zelle(x * 105 + z * 12, y * 60, z * 52)) + rausch(x * 260, y * 60, z * 70) * 0.0025) * misch(0.03, 1, o), ANSATZ, 0.014),
  // Seitenscheitel, das Deckhaar liegt zur Seite
  scheitel: haarteil((x, y, z, o) => misch(0.0024, 0.0095 + 0.005 * weich(-0.03, 0.04, x) - 0.008 * Math.exp(-(((x + 0.036) / 0.0045) ** 2)) * weich(-0.05, 0.03, z), o) + rausch(x * 40 + y * 60, y * 60, z * 250) * 0.0026 * misch(0.2, 1, o), ANSATZ, 0.016),
  // Kurze gedrehte Strähnen oben, Seiten auf Übergang rasiert
  twists: haarteil((x, y, z, o) => misch(0.0012, 0.0165, o) + misch(0, 1, o) * (0.0175 * (1 - zelle(x * 84, y * 62, z * 84) * 1.6) + 0.002), ANSATZ, 0.012),
  // Volles Deckhaar, nach hinten gekämmt
  zurueck: haarteil((x, y, z, o) => misch(0.002, 0.0085 + 0.0075 * weich(0.0, 0.075, z), o) + (rausch(x * 230 + z * 25, y * 40, z * 26) * 0.003 + rausch(x * 95, 3, z * 14) * 0.0026) * misch(0.12, 1, o), ANSATZ, 0.026),
  locken: haarteil((x, y, z, o) => misch(0.0032, 0.0165, o) + (0.0145 * (0.55 - zelle(x * 74, y * 74, z * 74)) + rausch(x * 260, y * 260, z * 260) * 0.0016) * misch(0.35, 1, o)),
  mittel: haarteil((x, y, z, o) => misch(0.0085, 0.0115, o) + rausch(x * 190, y * 26, z * 120) * 0.004 + rausch(x * 60, y * 12, z * 50) * 0.003 - 0.004 * Math.exp(-(((x - 0.014) / 0.005) ** 2)) * o, ANSATZ_LANG, 0.03),
  afro: haarteil((x, y, z, o) => misch(0.0155, 0.029, o) + rausch(x * 150, y * 150, z * 150) * 0.0032 + rausch(x * 320, y * 320, z * 320) * 0.0016, ANSATZ, 0.034),
  // Eng am Kopf nach hinten geflochtene Reihen
  zoepfe: haarteil((x, y, z) => { const r = Math.atan2(x, y + 0.02) * 8.2, k = Math.abs(r - Math.round(r)) * 2; return misch(0.0072, 0.0004, k ** 1.6) + 0.0012 * Math.sin((z - y * 0.4) * 760 + Math.round(r) * 2) * (1 - k); }, ANSATZ, 0.006),
  dutt: (h => (x, y, z) => dazu(h(x, y, z), Math.hypot(x, y - 0.075, z + 0.118) - 0.027 - rausch(x * 160, y * 160, z * 60) * 0.0025, 0.012))(haarteil((x, y, z) => 0.0052 + rausch(x * 220, y * 60, z * 26) * 0.0022)),
};
const WANGE = [[0, -0.0465], [16, -0.0475], [24, -0.053], [34, -0.06], [46, -0.052], [58, -0.034], [66, -0.012], [76, 0.0], [84, -0.02], [92, -0.2]];
/** Wie dicht der Bart an einer Stelle wächst, 0 bis 1 */
const bartdichte = (x, y, z) => { const a = grad(x, z), lippe = Math.hypot(x / 0.028, (y + 0.0675) / 0.0142); return weich(0.002, -0.006, y - reihe(WANGE, a)[0]) * weich(0.92, 1.18, lippe) * weich(-0.128, -0.112, y) * weich(94, 82, a); };
const bart = dicke => (x, y, z) => { const d = schaedel(x, y, z); return d > 0.05 ? d - 0.03 : (d - misch(-0.005, dicke * misch(1, 0.25, weich(48, 78, grad(x, z))) + rausch(x * 260, y * 200, z * 260) * 0.0014 + 0.002 * weich(-0.085, -0.11, y), bartdichte(x, y, z))) * 0.8; };

// ---------- Körper ----------
const D = [0.5, -0.8660254, 0], N = [-0.8660254, -0.5, 0], S = [0.175, 1.425, -0.008], arm = (t, n = 0, z = 0) => [S[0] + D[0] * t + N[0] * n, S[1] + D[1] * t + N[1] * n, S[2] + z];
const laengs = (x, y) => (Math.abs(x) - S[0]) * D[0] + (y - S[1]) * D[1];
const ring = (x, y, z, w, t, cz) => { const k = Math.pow(Math.pow(Math.abs(x) / w, 2.4) + Math.pow(Math.abs(z - cz) / t, 2.4), 1 / 2.4); return (k - 1) * Math.min(w, t); };
const RUMPF = [[0.88, 0.183, 0.133, -0.006], [1.0, 0.171, 0.122, 0], [1.1, 0.16, 0.112, 0.004], [1.22, 0.171, 0.12, 0.004], [1.33, 0.184, 0.127, 0], [1.405, 0.17, 0.108, -0.008], [1.45, 0.118, 0.085, -0.014], [1.495, 0.066, 0.066, -0.014], [1.53, 0.062, 0.062, -0.012]];
const falten = (x, y, z) => { const t = laengs(x, y), a = weich(0.02, 0.1, t), u = weich(1.2, 0.95, y); return (rausch(x * 9 + y * 14, y * 26 - Math.abs(x) * 30, z * 9) * 0.0052 * (0.45 + u * 0.8) + rausch(x * 24, y * 7 + x * 9, z * 24) * 0.0032) * (1 - a) + rausch(x * 16, t * 42, z * 16) * 0.0036 * a; };
function hemd(x, y, z, lang = false) {
  const s = Math.abs(x), [w, t, cz] = reihe(RUMPF, y); let d = Math.max(ring(x, y, z, w, t, cz), 0.895 - y, y - 1.512);
  d = dazu(d, kapsel(s, y, z, [0.05, 1.46, -0.016], [0.16, 1.424, -0.01], 0.042, 0.05), 0.035);
  d = dazu(d, elli(s, y, z, 0.082, 1.325, 0.075, 0.075, 0.055, 0.05), 0.03);           // Brust
  d = dazu(d, elli(s, y, z, 0.07, 0.915, -0.062, 0.09, 0.08, 0.075), 0.04); d = Math.max(d, 0.888 - y); const g = falten(x, y, z), kragen = y - 1.505 + 0.03 * weich(-0.02, 0.06, z), t0 = laengs(x, y);
  // Kurze Ärmel enden sauber am Oberarm, lange am Handgelenk.
  const ae = lang ? dazu(kapsel(s, y, z, S, arm(0.29), 0.058, 0.05), kapsel(s, y, z, arm(0.29), arm(0.53), 0.05, 0.037), 0.02) - rausch(x * 18, t0 * 46, z * 18) * 0.0028 : kapsel(s, y, z, S, arm(0.24), 0.057, 0.067);
  return Math.max(dazu(d - g, Math.max(ae - g * 0.5, t0 - (lang ? 0.545 : 0.205)), 0.03), kragen);
}
function arme(x, y, z) { const s = Math.abs(x); return dazu(dazu(kapsel(s, y, z, arm(0.08), arm(0.28), 0.051, 0.039), elli(...dreh(s, y, z), 0.15, 0.004, 0.006, 0.085, 0.043, 0.047), 0.02), dazu(kapsel(s, y, z, arm(0.28), arm(0.36), 0.038, 0.043), kapsel(s, y, z, arm(0.36), arm(0.555), 0.043, 0.0255), 0.02), 0.012); }
/** Koordinaten entlang des Arms: Länge, Dicke nach innen, Tiefe */
const dreh = (s, y, z) => [(s - S[0]) * D[0] + (y - S[1]) * D[1], (s - S[0]) * N[0] + (y - S[1]) * N[1], z - S[2]];
function hand(x, y, z) {
  const [t, n, q] = dreh(Math.abs(x), y, z); let d = dazu(elli(t, n, q, 0.605, 0.003, 0.001, 0.055, 0.0165, 0.042), kapsel(t, n, q, [0.53, 0, 0], [0.57, 0.001, 0], 0.0255, 0.024), 0.014);
  for (const [z0, l] of [[0.031, 0.066], [0.0105, 0.074], [-0.0105, 0.069], [-0.03, 0.055]]) d = dazu(d, dazu(kapsel(t, n, q, [0.635, 0.002, z0 * 0.92], [0.642 + l * 0.5, 0.008, z0 * 1.05], 0.0098, 0.009), kapsel(t, n, q, [0.642 + l * 0.5, 0.008, z0 * 1.05], [0.64 + l * 0.93, 0.026, z0], 0.009, 0.0076), 0.003), 0.004);
  return dazu(d, dazu(kapsel(t, n, q, [0.575, 0.004, 0.028], [0.615, 0.013, 0.054], 0.0145, 0.0115), kapsel(t, n, q, [0.615, 0.013, 0.054], [0.645, 0.021, 0.06], 0.0112, 0.009), 0.004), 0.009);
}
const handschuh = (x, y, z) => { const [t] = dreh(Math.abs(x), y, z), [, n, q] = dreh(Math.abs(x), y, z); return dazu(hand(x, y, z) - 0.0065, Math.max(kapsel(t, n, q, [0.49, 0, 0], [0.56, 0, 0], 0.036, 0.034), 0.5 - t), 0.008); };
function hose(x, y, z) {
  const s = Math.abs(x); let d = Math.max(ring(x, y, z, 0.166, 0.118, -0.006), y - 1.04, 0.84 - y);
  d = dazu(d, elli(s, y, z, 0.075, 0.9, -0.058, 0.085, 0.09, 0.075), 0.04); const f = rausch(x * 26, y * 6, z * 26) * 0.0052 + rausch(x * 12, y * 22 + s * 20, z * 12) * 0.0035;
  return dazu(d, Math.max(kapsel(s, y, z, [0.086, 0.88, -0.002], [0.106, 0.6, 0.004], 0.092, 0.099), 0.625 - y), 0.03) - f * weich(0.98, 0.86, y) + 0.017 * weich(0.86, 0.94, y);
}
const beine = (x, y, z) => { const s = Math.abs(x); let d = kapsel(s, y, z, [0.09, 0.84, 0], [0.101, 0.54, 0.004], 0.083, 0.057); d = dazu(d, elli(s, y, z, 0.098, 0.7, 0.024, 0.066, 0.16, 0.064), 0.03); d = dazu(d, elli(s, y, z, 0.082, 0.585, 0.03, 0.03, 0.045, 0.03), 0.02); d = dazu(d, elli(s, y, z, 0.102, 0.5, 0.024, 0.04, 0.043, 0.036), 0.02); return dazu(d, kapsel(s, y, z, [0.102, 0.52, 0], [0.104, 0.4, -0.004], 0.052, 0.048), 0.02); };
const stutzen = (x, y, z) => { const s = Math.abs(x); let d = kapsel(s, y, z, [0.103, 0.44, -0.002], [0.105, 0.09, -0.006], 0.0535, 0.039); d = dazu(d, elli(s, y, z, 0.106, 0.345, -0.024, 0.056, 0.105, 0.05), 0.025); d = Math.max(d, y - 0.452, 0.06 - y); return d - 0.003 * weich(0.425, 0.43, y) - rausch(x * 30, y * 60, z * 30) * 0.0014; };
const schuhe = (x, y, z) => { const s = Math.abs(x); let d = dazu(elli(s, y, z, 0.105, 0.045, -0.034, 0.035, 0.048, 0.047), kapsel(s, y, z, [0.105, 0.052, -0.01], [0.111, 0.032, 0.12], 0.037, 0.029), 0.03); d = dazu(d, elli(s, y, z, 0.113, 0.028, 0.13, 0.043, 0.0285, 0.066), 0.02); d = dazu(d, Math.max(kapsel(s, y, z, [0.105, 0.05, -0.012], [0.105, 0.13, -0.014], 0.043, 0.0445), y - 0.105), 0.02); d = Math.max(d, 0.006 - y); return d - 0.0025 * weich(0.024, 0.02, y) - (z > 0.02 && z < 0.09 && Math.abs(s - 0.107) < 0.016 && y > 0.05 ? 0.0022 * Math.max(0, Math.sin(z * 420)) : 0); };
const nacken = (x, y, z) => 0.004 + dazu(halsteil(x, y - KOPF[1], z - KOPF[2]), kapsel(Math.abs(x), y, z, [0.0, 1.475, -0.016], [0.07, 1.45, -0.014], 0.05, 0.03), 0.02);

// ---------- Knochen und Gewichte ----------
// 0 Hüfte 1 Bauch 2 Brust 3 Hals 4 Kopf 5-7 Arm links 8-10 Arm rechts 11-13 Bein links 14-16 Bein rechts
const rumpfgewicht = y => { const a = weich(1.0, 1.12, y), b = weich(1.16, 1.3, y), c = weich(1.47, 1.54, y); return [[0, 1 - a], [1, a * (1 - b)], [2, b * (1 - c)], [3, c]]; };
const armgewicht = (x, y) => { const t = laengs(x, y), o = x > 0 ? 5 : 8, e = weich(0.25, 0.33, t), h = weich(0.52, 0.575, t); return [[o, 1 - e], [o + 1, e * (1 - h)], [o + 2, h]]; };
const beingewicht = (x, y) => { const o = x > 0 ? 11 : 14, k = weich(0.56, 0.46, y), f = weich(0.12, 0.07, y); return [[o, 1 - k], [o + 1, k * (1 - f)], [o + 2, f]]; };
const zumArm = (x, y) => weich(-0.035, 0.075, laengs(x, y)) * weich(0.12, 0.165, Math.abs(x)) * weich(0.1, 0.066, (Math.abs(x) - S[0]) * N[0] + (y - S[1]) * N[1]);
const teile = {
  hals: [nacken, 0.012, [[-0.13, 0.13], [1.4, 1.6], [-0.1, 0.09]], (x, y) => [[2, 1 - weich(1.47, 1.54, y)], [3, weich(1.47, 1.54, y)]], 'haut'],
  hemd: [hemd, 0.0135, [[-0.36, 0.36], [0.87, 1.55], [-0.19, 0.19]], (x, y) => { const a = zumArm(x, y); return [...rumpfgewicht(y).map(([b, g]) => [b, g * (1 - a)]), [x > 0 ? 5 : 8, a]]; }, 'hemd'],
  hemdlang: [(x, y, z) => hemd(x, y, z, true), 0.0135, [[-0.53, 0.53], [0.87, 1.55], [-0.19, 0.19]], (x, y) => { const a = zumArm(x, y); return [...rumpfgewicht(y).map(([b, g]) => [b, g * (1 - a)]), ...armgewicht(x, y).map(([b, g]) => [b, g * a])]; }, 'hemd'],
  arme: [arme, 0.0115, [[0.18, 0.52], [0.9, 1.4], [-0.08, 0.07]], armgewicht, 'haut'],
  hand: [hand, 0.0063, [[0.4, 0.6], [0.77, 1.0], [-0.07, 0.075]], armgewicht, 'haut'], handschuh: [handschuh, 0.0065, [[0.38, 0.61], [0.76, 1.03], [-0.075, 0.085]], armgewicht, 'hand'],
  hose: [hose, 0.0145, [[-0.24, 0.24], [0.6, 1.07], [-0.17, 0.16]], (x, y) => { const a = weich(0.95, 0.8, y), l = weich(-0.022, 0.022, x); return [[0, 1 - a], [11, a * l], [14, a * (1 - l)]]; }, 'hose'],
  beine: [beine, 0.0135, [[0.01, 0.2], [0.34, 0.93], [-0.1, 0.12]], beingewicht, 'haut'], stutzen: [stutzen, 0.0125, [[0.03, 0.18], [0.04, 0.47], [-0.1, 0.08]], beingewicht, 'stutzen'], schuhe: [schuhe, 0.0085, [[0.05, 0.17], [-0.01, 0.12], [-0.1, 0.215]], (x, y) => { const o = x > 0 ? 11 : 14, f = weich(0.13, 0.08, y); return [[o + 1, 1 - f], [o + 2, f]]; }, 'schuh'],
};
/** Bereiche auf der Trikottextur: Rechteck und dargestellter Ausschnitt der Figur, Vorder- und Rückseite */
const FELD = { hemd: [[0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5], [-0.35, 0.35, 0.88, 1.54]], hose: [[0, 0.5, 0.25, 0.75], [0.25, 0.5, 0.5, 0.75], [-0.23, 0.23, 0.6, 1.06]], haut: [[0.5, 0.5, 0.75, 0.75], [0.5, 0.5, 0.75, 0.75], [-0.6, 0.6, 0.35, 1.6]], stutzen: [[0.75, 0.5, 1, 0.75], [0.75, 0.5, 1, 0.75], [-0.2, 0.2, 0.03, 0.48]], schuh: [[0, 0.75, 0.25, 1], [0, 0.75, 0.25, 1], [-0.18, 0.18, 0, 0.13]], hand: [[0.25, 0.75, 0.5, 1], [0.25, 0.75, 0.5, 1], [-0.62, 0.62, 0.75, 1.04]] };

const gleich = ([a, b], h) => { const n = Math.ceil((b - a) / h); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
/** Gitterlinien, die im Bereich [c, d] enger liegen */
const dicht = (a, b, c, d, fein, grob) => { const l = [a]; while (l.at(-1) < b) { const x = l.at(-1), e = Math.max(0, c - x, x - d); l.push(x + Math.min(grob, fein + e * 0.22)); } return l; };
/** Netz aus der Nullfläche einer Abstandsfunktion (Surface Nets), danach genau auf die Fläche gezogen */
function netz(f, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, W = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), V = new Int32Array(nx * ny * nz).fill(-1), P = [], Q = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) W[id(i, j, k)] = f(X[i], Y[j], Z[k]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, x = 0, y = 0, z = 0; const e = (a, b, c, p, q, r) => { const u = W[id(i + a, j + b, k + c)], v = W[id(i + p, j + q, k + r)]; if (u < 0 === v < 0) return; const t = u / (u - v); n++; x += misch(X[i + a], X[i + p], t); y += misch(Y[j + b], Y[j + q], t); z += misch(Z[k + c], Z[k + r], t); };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { e(0, a, b, 1, a, b); e(a, 0, b, a, 1, b); e(a, b, 0, a, b, 1); }
    if (n) { V[id(i, j, k)] = P.length; P.push([x / n, y / n, z / n]); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const u = W[id(i, j, k)] < 0, q = (a, b, c, d, um) => { if ([a, b, c, d].some(v => v < 0)) return; Q.push(um ? [a, b, c, a, c, d] : [a, c, b, a, d, c]); };
    if (u !== W[id(i + 1, j, k)] < 0) q(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], u);
    if (u !== W[id(i, j + 1, k)] < 0) q(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], u);
    if (u !== W[id(i, j, k + 1)] < 0) q(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], u);
  }
  const g = (p, h = 0.0012) => { const a = [0, 1, 2].map(i => { const q = [...p], r = [...p]; q[i] += h; r[i] -= h; return f(...q) - f(...r); }), l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  for (const p of P) for (let r = 0; r < 2; r++) { const n = g(p), d = klemm(f(...p), -0.004, 0.004); for (let i = 0; i < 3; i++) p[i] -= n[i] * d * 0.8; }
  return { P, N: P.map(p => g(p, 0.0018)), T: Q.flat() };
}
/** Verdeckung: wie viel Umgebung ein Punkt sieht */
const schatten = (f, p, n, weite) => { let a = 0; for (let i = 1; i <= 5; i++) { const h = weite * i / 5; a += Math.max(0, h - f(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h / (0.7 + i * 0.35); } return klemm(1 - a * 0.42, 0.16, 1); };
/** Teilt Punkte an Texturkanten: `insel` je Dreieck, `uv` je Punkt und Insel */
function mitTextur(m, insel, uv) {
  const k = new Map(), out = { P: [], N: [], UV: [], T: [], von: [] };
  for (let i = 0; i < m.T.length; i += 3) { const t = [m.T[i], m.T[i + 1], m.T[i + 2]], s = insel(t.map(j => m.P[j]), t.map(j => m.N[j])); for (const j of t) { const e = `${j}/${s}`; if (!k.has(e)) { k.set(e, out.P.length); out.P.push(m.P[j]); out.N.push(m.N[j]); out.UV.push(uv(m.P[j], s)); out.von.push(j); } out.T.push(k.get(e)); } }
  return out;
}
const ganz = (() => { const l = [nacken, hemd, arme, hand, hose, beine, stutzen, schuhe]; return (x, y, z) => { let d = kopf(x, y - KOPF[1], z - KOPF[2]); for (const f of l) d = Math.min(d, f(x, y, z)); return d; }; })();
const bloecke = [], kopfteile = {};
const ablegen = (name, m, ao, gew) => {
  const n = m.P.length, pos = new Int16Array(n * 3), nor = new Int8Array(n * 3), uv = new Uint16Array(n * 2), a = Uint8Array.from(ao, v => Math.round(v * 255)), idx = new Uint16Array(m.T); if (n > 65535) throw new Error(name);
  m.P.forEach((p, i) => { for (let c = 0; c < 3; c++) { pos[i * 3 + c] = Math.round(p[c] / 2 * 32767); nor[i * 3 + c] = Math.round(m.N[i][c] * 127); } uv[i * 2] = Math.round(klemm(m.UV[i][0]) * 65535); uv[i * 2 + 1] = Math.round(klemm(m.UV[i][1]) * 65535); });
  const l = { pos, nor, uv, ao: a, idx }; if (gew) { l.kn = new Uint8Array(n * 4); l.gw = new Uint8Array(n * 4); m.P.forEach((p, i) => { const g = gew(...p).filter(x => x[1] > 0.004).sort((x, y) => y[1] - x[1]).slice(0, 4), s = g.reduce((q, x) => q + x[1], 0); let rest = 255; g.forEach(([b, w], j) => { const v = j === g.length - 1 ? rest : Math.round(w / s * 255); l.kn[i * 4 + j] = b; l.gw[i * 4 + j] = v; rest -= v; }); }); }
  bloecke.push([name, n, idx.length, l]); console.log(name, n, 'Punkte', idx.length / 3, 'Dreiecke');
};
for (const [stufe, k] of [['nah', 1], ['fern', 2.15]]) {
  for (const [name, [f, h, [bx, by, bz], gew, feld]] of Object.entries(teile)) {
    const fein = h * (name === 'hand' || name === 'handschuh' ? Math.min(k, 1.9) : name === 'schuhe' ? Math.min(k, 1.9) : k), [r0, r1, [x0, x1, y0, y1]] = FELD[feld], spiegel = bx[0] > 0; let m = netz(f, gleich(bx, fein), gleich(by, fein), gleich(bz, fein));
    if (spiegel) { const n = m.P.length; m = { P: [...m.P, ...m.P.map(([x, y, z]) => [-x, y, z])], N: [...m.N, ...m.N.map(([x, y, z]) => [-x, y, z])], T: [...m.T, ...m.T.map((_, i) => m.T[i - i % 3 + [0, 2, 1][i % 3]] + n)] }; }
    const t = mitTextur(m, (_, n) => n[0][2] + n[1][2] + n[2][2] >= 0 ? 0 : 1, ([x, y], s) => { const r = s ? r1 : r0, u = klemm((x - x0) / (x1 - x0), 0.02, 0.98), v = klemm((y1 - y) / (y1 - y0), 0.02, 0.98); return [misch(r[0], r[2], s ? 1 - u : u), misch(r[1], r[3], v)]; });
    ablegen(`${stufe}/${name}`, t, t.P.map((p, i) => schatten(ganz, p, t.N[i], 0.1)), gew);
  }
  const f1 = 0.0027 * (k > 1 ? 2.5 : 1), f2 = 0.0066 * (k > 1 ? 2.1 : 1), X = dicht(-0.105, 0.105, -0.05, 0.05, f1, f2), Y = dicht(-0.19, 0.14, -0.085, 0.022, f1, f2), Z = dicht(-0.13, 0.13, 0.066, 0.13, f1, f2);
  const winkel = ([x, , z]) => Math.atan2(x, z) / 2 / Math.PI + 0.5, rund = (oben, unten) => [p => { const l = p.map(winkel); return Math.max(...l) - Math.min(...l) > 0.5 ? 1 : 0; }, (p, s) => { let u = winkel(p); if (s && u < 0.5) u = 0.9995; return [u, misch(oben, unten, klemm((0.14 - p[1]) / 0.31))]; }];
  const h = mitTextur(netz(kopf, X, Y, Z), ...rund(0, 0.875)); ablegen(`${stufe}/kopf`, h, h.P.map((p, i) => schatten(kopf, p, h.N[i], 0.022)));
  const hg = 0.0066 * (k > 1 ? 1.9 : 1), haar = (name, f, X, Y, Z) => { const m = mitTextur(netz(f, X, Y, Z), ...rund(0.89, 0.985)); m.UV.forEach(q => { q[0] = 0.01 + q[0] * 0.48; }); ablegen(`${stufe}/${name}`, m, m.P.map((p, i) => schatten((x, y, z) => Math.min(f(x, y, z), kopf(x, y, z)), p, m.N[i], 0.02))); };
  for (const [name, f] of Object.entries(FRISUREN)) { const w = name === 'afro' ? 0.15 : 0.125; haar(`haar-${name}`, f, gleich([-w, w], hg), gleich([-0.13, w + 0.05], hg), gleich([-0.165, 0.15], hg)); }
  haar('bart-voll', bart(0.0036), gleich([-0.085, 0.085], hg * 0.72), gleich([-0.14, 0.02], hg * 0.72), gleich([-0.03, 0.11], hg * 0.72));
  const auge = { P: [], N: [], UV: [], T: [] }; for (const s of [-1, 1]) { const o = auge.P.length, r = 0.0133, m = k > 1 ? 6 : 12; for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { const a = (i / m - 0.5) * 2.5, b = (j / m - 0.5) * 2.0, n = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; auge.P.push([s * AUGE[0] + n[0] * r, AUGE[1] + n[1] * r, AUGE[2] + n[2] * r]); auge.N.push(n); auge.UV.push([0.5 + 0.0625 * (0.5 + n[0] * 0.5), 0.875 + 0.125 * (0.5 - n[1] * 0.5)]); if (i < m && j < m) { const p = o + i * (m + 1) + j; auge.T.push(p, p + m + 1, p + 1, p + 1, p + m + 1, p + m + 2); } } }
  ablegen(`${stufe}/augen`, auge, auge.P.map(p => 0.62 + 0.38 * weich(0.0062, -0.002, p[1])));
}
// Dichte von Bart und Haaransatz liegt der Farbgebung zugrunde und wird deshalb mit ausgegeben.
const linien = { ansatz: ANSATZ, wange: WANGE };
const teil = [], kopfzeile = []; let ort = 0;
for (const [name, n, i, l] of bloecke) { const e = { name, n, i, felder: {} }; for (const [k, a] of Object.entries(l)) { while (ort % 4) { teil.push(Buffer.from([0])); ort++; } e.felder[k] = ort; teil.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); ort += a.byteLength; } kopfzeile.push(e); }
const j = Buffer.from(JSON.stringify({ teile: kopfzeile, linien })), voll = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]), l = Buffer.alloc(4); l.writeUInt32LE(voll.length); fs.writeFileSync(new URL('../src/3d/figuren.bin', import.meta.url), Buffer.concat([l, voll, ...teil]));
console.log(((ort + voll.length) / 1024).toFixed(0), 'KB');
