/** Aussehen der Spieler: einstellbare Merkmale und die daraus gemalten Texturen. Fotos kommen nirgends vor. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Aussehen } from '../kern/typen.ts';
import { streuwert, Zufall } from '../kern/zufall.ts';
import { LINIEN, type Linie } from './modell.ts';

/** Gesichtsform, 1 ist jeweils der Durchschnitt */
export interface Gesicht { breite: number; laenge: number; kiefer: number; wangen: number; kinn: number; nase: number; nasenruecken: number; mund: number; lippen: number; brauen: number; /** Größe der Augen */ augen: number; /** Augenabstand */ abstand: number; nasenlaenge: number; ohren: number; /** Volle oder schmale Wangen */ fuelle: number; /** Höhe des Haaransatzes */ stirn: number }
export interface Merkmale {
  /** Hautton von 0 (sehr hell) bis 1 (sehr dunkel) */ haut: number;
  /** null: rasiert oder kahl, siehe `stoppeln` */ frisur: string | null; haarfarbe: string; /** Farbe von Brauen und Bart, wenn sie anders ist als das Haar */ brauenfarbe?: string; /** Dichte des rasierten Haars an Kopf und Seiten */ stoppeln: number;
  bart: 'keiner' | 'stoppeln' | 'schnurrbart' | 'kinnbart' | 'voll'; augen: string; brauen: number; /** Falten auf Stirn, unter den Augen und neben der Nase, 0 bis 1 */ falten: number; sommersprossen: number;
  cm: number; /** Statur, 1 ist der Durchschnitt */ statur: number; gesicht: Gesicht; schuhe: string; /** belegt: aus der Merkmalsliste. neutral: zufällig verteilt */ herkunft: 'belegt' | 'neutral';
}
export const HAUT = ['#f3cfb8', '#e8b999', '#d8a07a', '#bd8259', '#96603d', '#6d432b', '#4a2d1f'];
const HAARE = ['#14100e', '#1d1612', '#2c1f17', '#3f2b1d', '#5b3f28', '#86623d', '#b08c57'], SCHUHE = ['#f4f4f2', '#ff6b3d', '#d9f03f', '#161718', '#38c6e8', '#e8c26a'];
const NORMAL: Gesicht = { breite: 1, laenge: 1, kiefer: 1, wangen: 1, kinn: 1, nase: 1, nasenruecken: 1, mund: 1, lippen: 1, brauen: 1, augen: 1, abstand: 1, nasenlaenge: 1, ohren: 1, fuelle: 1, stirn: 1 };
/**
 * Merkmale eines Spielers. Fehlen belegte Angaben, entscheidet allein der Zufall über die Kennung.
 * Name und Nationalität fließen ausdrücklich nicht ein: Daraus lässt sich kein Aussehen ableiten.
 */
export function merkmale(id: string, cm: number | null | undefined, belegt?: Aussehen): Merkmale {
  const z = new Zufall(streuwert(`aussehen/${id}`)), um = (b: number) => 1 + (z.next() + z.next() - 1) * b;
  // Haar- und Augenfarbe hängen nur vom ausgelosten Hautton ab: Zu dunkler Haut gehören meist dunkle Haare und Augen.
  const haut = z.next(), dunkel = haut > 0.5, neutral: Merkmale = {
    haut, frisur: z.aus(['kurz', 'kurz', 'kurz', 'strubbel', 'strubbel', 'scheitel', 'scheitel', 'zurueck', 'zurueck', 'locken', 'locken', 'mittel', 'dutt', 'twists', 'zoepfe', 'afro', null, null]), haarfarbe: z.aus(dunkel ? HAARE.slice(0, 3) : HAARE), stoppeln: 0.3 + z.next() * 0.65,
    bart: z.aus(['keiner', 'keiner', 'keiner', 'stoppeln', 'stoppeln', 'stoppeln', 'kinnbart', 'schnurrbart', 'voll']), augen: z.aus(dunkel ? ['#2c1a10', '#3b2415', '#4c2f1a'] : ['#3b2415', '#4c2f1a', '#6b4a28', '#5d6b46', '#4d6f8c', '#6d8592']), brauen: 0.75 + z.next() * 0.55, falten: z.next() ** 1.6, sommersprossen: !dunkel && z.chance(0.14) ? 0.4 + z.next() * 0.6 : 0,
    cm: cm ?? 181, statur: um(0.06), schuhe: z.aus(SCHUHE), herkunft: 'neutral',
    gesicht: { breite: um(0.07), laenge: um(0.075), kiefer: um(0.17), wangen: um(0.08), kinn: um(0.4), nase: um(0.4), nasenruecken: um(0.3), mund: um(0.18), lippen: um(0.6), brauen: um(0.5), augen: um(0.14), abstand: um(0.09), nasenlaenge: um(0.16), ohren: um(0.3), fuelle: um(0.8), stirn: um(0.6) },
  };
  return belegt ? { ...neutral, falten: 0.25, sommersprossen: 0, ...belegt, gesicht: { ...NORMAL, ...belegt.gesicht }, herkunft: 'belegt' } : neutral;
}

type Farbe = [number, number, number];
export const rgb = (h: string): Farbe => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as Farbe;
const klemm = (x: number) => Math.min(1, Math.max(0, x)), weich = (a: number, b: number, x: number) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a: Farbe, b: Farbe, t: number): Farbe => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const hautfarbe = (t: number): Farbe => { const x = klemm(t) * (HAUT.length - 1), i = Math.min(HAUT.length - 2, Math.floor(x)); return misch(rgb(HAUT[i]), rgb(HAUT[i + 1]), x - i); };
const reihe = (l: Linie, x: number) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * weich(l[i - 1][0], l[i][0], x); return l.at(-1)![1]; };
const glocke = (x: number, m: number, b: number) => Math.exp(-(((x - m) / b) ** 2));
const korn = (() => { const n = new Float32Array(65536), z = new Zufall(5); for (let i = 0; i < n.length; i++) n[i] = z.next() * 2 - 1; return (x: number, y: number) => n[(y & 255) << 8 | x & 255]; })();
/** Weiches Rauschen für Flecken und Stoff */
const wolke = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = weich(0, 1, x - i), v = weich(0, 1, y - j); return (korn(i, j) * (1 - u) + korn(i + 1, j) * u) * (1 - v) + (korn(i, j + 1) * (1 - u) + korn(i + 1, j + 1) * u) * v; };
const leinwand = (b: number, h: number) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })!] as const; };
const textur = (c: HTMLCanvasElement, scharf = 4) => { const t = new CanvasTexture(c); t.flipY = false; t.colorSpace = SRGBColorSpace; t.anisotropy = scharf; return t; };

/** Kopf rundum abgewickelt: links und rechts Hinterkopf, Mitte Gesicht. Unten ein Streifen für Haar und Augen. */
export function kopftextur(m: Merkmale, breit: 1024 | 512) {
  const hoch = breit / 2, oben = Math.round(hoch * 0.875), [c, g] = leinwand(breit, hoch), bild = g.createImageData(breit, hoch), d = bild.data;
  const haut = hautfarbe(m.haut), haar = rgb(m.haarfarbe), braue = rgb(m.brauenfarbe ?? m.haarfarbe), dunkel = misch(haut, [38, 14, 10], 0.42), lippe = misch(haut, m.haut > 0.55 ? [118, 58, 54] : [178, 88, 82], 0.46), rot = misch(haut, [190, 66, 50], 0.3), falte = misch(haut, [60, 22, 16], 0.5), schatten = m.bart === 'keiner' ? 0.06 : 0;
  const skala = breit / 1024;
  for (let j = 0; j < oben; j++) {
    const y = 0.14 - 0.31 * j / oben;
    for (let i = 0; i < breit; i++) {
      const w = (i / breit - 0.5) * 360, a = Math.abs(w), s = Math.sin(a / 57.2958) * 0.0872, vorn = a < 50; let f = haut; const k = korn(i / skala | 0, j / skala | 0), fl = wolke(i / skala / 26, j / skala / 26);
      f = misch(f, dunkel, 0.07 + fl * 0.06 + wolke(i / skala / 5, j / skala / 5) * 0.035 + k * 0.03);
      if (m.sommersprossen && a < 62) f = misch(f, falte, 0.42 * m.sommersprossen * weich(0.42, 0.75, wolke(i / skala / 2.6 + 40, j / skala / 2.6)) * glocke(y, -0.018, 0.028));
      f = misch(f, rot, 0.34 * glocke(y, -0.032, 0.022) * glocke(a, 33, 17) + 0.36 * glocke(y, -0.037, 0.012) * glocke(a, 0, 8) + 0.3 * glocke(a, 95, 13) * glocke(y, -0.01, 0.03));
      if (vorn) f = misch(f, dunkel, 0.42 * glocke(s, 0.0315, 0.019) * glocke(y, 0.0015, 0.0105) + 0.25 * glocke(s, 0.027, 0.012) * glocke(y, -0.0125, 0.004) + 0.4 * glocke(s, 0.026, 0.004) * glocke(y, -0.045, 0.012) * 0.45);
      // Falten: Stirn, Zornesfalte, Augenwinkel, unter den Augen, neben der Nase
      if (a < 75) { const n = 0.12 + 0.88 * m.falten, st = wolke(i / skala / 60, 7) * 0.0012; f = misch(f, falte, n * (0.3 * weich(32, 18, a) * (glocke(y, 0.043 + st, 0.0009) + glocke(y, 0.0525 - st, 0.0009) * 0.8 + glocke(y, 0.034, 0.0008) * 0.5) + 0.34 * glocke(s, 0.0062, 0.0009) * glocke(y, 0.02, 0.008) + 0.3 * glocke(y, -0.0148 - 0.004 * glocke(s, 0.03, 0.012), 0.0011) * glocke(s, 0.03, 0.013) + 0.42 * glocke(s, 0.0165 + 0.27 * (-0.036 - y), 0.0017) * weich(-0.071, -0.06, y) * weich(-0.034, -0.042, y)) + n * 0.25 * glocke(a, 43, 5) * (glocke(y, 0.001 + (a - 40) * 0.0004, 0.0008) + glocke(y, -0.003 - (a - 40) * 0.0004, 0.0008))); }
      // Rasierte Stellen am Kopf und Übergang am Haaransatz
      const an = y - reihe(LINIEN.ansatz, a) + wolke(i / skala / 7, j / skala / 14) * 0.002, kopfhaar = weich(-0.005, 0.006, an + k * 0.0032) * (m.frisur ? Math.max(0.72, m.stoppeln) : m.stoppeln * (0.86 + 0.08 * wolke(i / skala / 9, j / skala / 9))); f = misch(f, haar, kopfhaar * (0.82 + k * 0.16));
      if (a < 96) {
        const lip = Math.hypot(s / 0.0265, (y + 0.0675) / 0.0128), flaeche = weich(0.003, -0.007, y - reihe(LINIEN.wange, a)) * weich(0.8, 1.02, lip) * weich(-0.126, -0.108, y) * weich(95, 84, a), schnurr = flaeche * weich(-0.064, -0.058, y) * weich(30, 22, a), kinn = flaeche * weich(24, 15, a);
        const dichte = m.bart === 'voll' ? flaeche * (0.94 - 0.42 * weich(50, 82, a)) : m.bart === 'stoppeln' ? flaeche * 0.42 : m.bart === 'schnurrbart' ? schnurr * 0.86 + flaeche * 0.12 : m.bart === 'kinnbart' ? Math.max(kinn, schnurr) * 0.85 + flaeche * 0.12 : flaeche * schatten;
        f = misch(f, misch(braue, [22, 18, 18], 0.25), klemm(dichte * (0.9 + k * (m.bart === 'voll' ? 0.12 : 0.45))));
      }
      if (vorn) {
        // Lippen
        const lb = 0.0245 * m.gesicht.mund, q = 1 - (s / lb) ** 2, ob = 0.0050 * Math.sqrt(Math.max(0, q)) + 0.0016 * glocke(s, 0.0075, 0.005) - 0.0008 * glocke(s, 0, 0.003), un = 0.0082 * Math.sqrt(Math.max(0, q)), my = y + 0.0671;
        if (q > 0) { f = misch(f, my > 0 ? misch(lippe, dunkel, 0.28) : lippe, (0.78 + 0.1 * korn(i / skala / 1.5 | 0, 21)) * weich(ob + 0.0016, ob - 0.0014, my) * weich(-un - 0.0018, -un + 0.0014, my)); f = misch(f, [34, 12, 12], 0.75 * glocke(my, 0, 0.0011) * weich(1.15, 0.85, s / lb)); }
        // Brauen aus schräg liegenden Härchen, innen aufrecht, außen flach
        const bs = (s - 0.0125) / 0.037, by = 0.0198 + 0.0040 * Math.sin(klemm(bs) * 2.5) - 0.0036 * klemm(bs) ** 2, bd = 0.0037 * m.brauen * weich(-0.12, 0.2, bs) * weich(1.08, 0.45, bs);
        if (bs > -0.14 && bs < 1.1) { const strich = korn(Math.round((s * 1500 - (y - by) * 1500 * (0.9 - bs * 0.6)) * 0.9), w > 0 ? 3 : 8); f = misch(f, braue, 0.88 * weich(bd + 0.0014, bd - 0.0018, Math.abs(y - by) + strich * 0.0009) * (0.82 + 0.18 * strich)); }
        // Lidkante und Wimpern
        const t = (s - 0.0318) / 0.0158; if (Math.abs(t) < 1) { const bo = Math.sqrt(1 - t * t); f = misch(f, [18, 10, 9], 0.82 * glocke(y, 0.0050 * bo * (1 - 0.12 * t) + 0.0009 * t, 0.0011)); f = misch(f, [60, 26, 22], 0.36 * glocke(y, -0.0044 * bo + 0.0009 * t, 0.0009)); f = misch(f, dunkel, 0.5 * glocke(y, 0.0097 * bo + 0.0008, 0.0012)); }
      }
      const p = (j * breit + i) * 4; d[p] = f[0]; d[p + 1] = f[1]; d[p + 2] = f[2]; d[p + 3] = 255;
    }
  }
  for (let j = oben; j < hoch; j++) for (let i = 0; i < breit; i++) { const p = (j * breit + i) * 4, s = 0.94 + korn(i / skala | 0, 3) * 0.17 + wolke(i / skala / 4, 9) * 0.22 + wolke(i / skala / 23, j / skala / 40 + 5) * 0.2 + korn(i, j) * 0.07, h = misch(haar, [150, 120, 90], 0.05); d[p] = h[0] * s; d[p + 1] = h[1] * s; d[p + 2] = h[2] * s; d[p + 3] = 255; }
  g.putImageData(bild, 0, 0);
  const q = breit / 16, x = breit / 2 + q / 2, y = oben + q / 2; g.fillStyle = '#d3cbc4'; g.fillRect(breit / 2, oben, q, q); g.fillStyle = 'rgba(190,120,105,.35)'; g.fillRect(breit / 2, oben, q * 0.14, q); g.fillRect(breit / 2 + q * 0.86, oben, q * 0.14, q);
  const kreis = (r: number, f: string, dx = 0, dy = 0) => { g.fillStyle = f; g.beginPath(); g.arc(x + dx * q, y + dy * q, r * q, 0, 7); g.fill(); }; kreis(0.235, '#15100d'); kreis(0.21, m.augen); g.lineWidth = q * 0.012; for (let i = 0; i < 40; i++) { const w = i / 40 * 6.283; g.strokeStyle = i & 1 ? 'rgba(255,225,180,.17)' : 'rgba(0,0,0,.26)'; g.beginPath(); g.moveTo(x + Math.cos(w) * q * 0.09, y + Math.sin(w) * q * 0.09); g.lineTo(x + Math.cos(w) * q * 0.2, y + Math.sin(w) * q * 0.2); g.stroke(); } kreis(0.092, '#050404'); kreis(0.03, '#ffffff', 0.07, -0.08);
  return textur(c);
}

export interface Trikot { haupt: string; zweit: string; hose: string; stutzen: string; schrift: string; nr: number | null; name: string; /** Einlaufjacke statt Trikot */ jacke?: boolean; handschuh?: string; /** Freizeitkleidung für Bilder aus dem Alltag, `lang` mit langer Hose */ freizeit?: { muster: 'uni' | 'streifen' | 'blumen' | 'pulli' | 'sakko'; lang?: boolean } }
/** Hemd oder Pullover ohne Vereinsfarben. Muster aus einfachen Formen */
function freizeithemd(t: Trikot, r: (f: string, x: number, y: number, b: number, h: number) => void, g: CanvasRenderingContext2D, e: number) {
  r(t.haupt, 0, 0, 1024, 512); const m = t.freizeit!.muster; if (m === 'streifen') for (let y = 110; y < 512; y += 46) r(t.zweit, 0, y, 1024, 15);
  if (m === 'blumen') { const z = new Zufall(5); for (let i = 0; i < 90; i++) { const x = z.next() * 1024, y = z.next() * 512, q = 9 + z.next() * 13; g.fillStyle = i % 3 ? t.zweit : t.schrift; for (let k = 0; k < 5; k++) { const w = k * 1.257 + i; g.beginPath(); g.ellipse((x + Math.cos(w) * q) * e, (y + Math.sin(w) * q) * e, q * 0.75 * e, q * 0.45 * e, w, 0, 7); g.fill(); } } }
  for (const o of [0, 512]) r(m === 'pulli' ? t.haupt : t.zweit, o, 492, 512, 20);
}
/** Trikot, Hose, Stutzen, Haut und Schuhe auf einem Bogen. Schlichte Vereinsfarben, keine Wappen, Hersteller oder Sponsoren. */
export function trikottextur(t: Trikot, m: Merkmale, breit: 1024 | 512) {
  const [c, g] = leinwand(breit, breit), e = breit / 1024, r = (f: string, x: number, y: number, b: number, h: number) => { g.fillStyle = f; g.fillRect(x * e, y * e, b * e, h * e); }, haut = `rgb(${misch(hautfarbe(m.haut), [38, 14, 10], 0.07).map(Math.round)})`;
  // Ausschnitt der Figur je Trikotseite: x -0,35 bis 0,35, y 0,88 bis 1,54
  const X = (x: number) => 256 + x / 0.35 * 256, Y = (y: number) => (1.54 - y) / 0.66 * 512, linie = (f: string, b: number, p: [number, number][]) => { g.strokeStyle = f; g.lineWidth = b * e; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x * e, y * e) : g.moveTo(x * e, y * e)); g.stroke(); };
  const frei = t.freizeit; if (frei) freizeithemd(t, r, g, e); else for (const o of [0, 512]) {
    r(t.jacke ? '#17191d' : t.haupt, o, 0, 512, 512);
    if (t.jacke) { g.fillStyle = t.haupt; g.beginPath(); [[0, 0], [512, 0], [512, Y(1.18)], [X(0.17), Y(1.2)], [X(0), Y(1.29)], [X(-0.17), Y(1.2)], [0, Y(1.18)]].forEach(([x, y], i) => i ? g.lineTo((o + x) * e, y * e) : g.moveTo((o + x) * e, y * e)); g.fill(); linie('#d7b25f', 7, [[o, Y(1.18)], [o + X(-0.17), Y(1.2)], [o + X(0), Y(1.29)], [o + X(0.17), Y(1.2)], [o + 512, Y(1.18)]]); }
    else for (const s of [-1, 1]) r(t.zweit, o + X(s * 0.166) - 4, Y(1.3), 8, 512);
    r(t.jacke ? '#17191d' : t.zweit, o + X(-0.09), 0, X(0.09) - X(-0.09), o ? Y(1.492) : Y(1.474)); r(t.zweit, o, Y(0.905), 512, 40);
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (frei?.muster === 'sakko') { // Hemd im Ausschnitt, Revers, Knöpfe
    const feld = (f: string, p: [number, number][]) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x) * e, Y(y) * e) : g.moveTo(X(x) * e, Y(y) * e)); g.fill(); }; feld(t.zweit, [[-0.085, 1.54], [0.085, 1.54], [0.07, 1.42], [0, 1.17], [-0.07, 1.42]]); if (t.schrift !== t.zweit) feld(t.schrift, [[-0.014, 1.475], [0.014, 1.475], [0.022, 1.24], [0, 1.2], [-0.022, 1.24]]);
    for (const s of [-1, 1]) { feld('rgba(0,0,0,.28)', [[s * 0.075, 1.54], [s * 0.13, 1.47], [s * 0.115, 1.38], [0, 1.16], [s * 0.066, 1.42]]); linie('rgba(255,255,255,.12)', 3, [[X(s * 0.13), Y(1.47)], [X(s * 0.115), Y(1.38)], [X(0), Y(1.16)]]); } linie('rgba(0,0,0,.45)', 4, [[X(0), Y(1.17)], [X(0.012), 512]]); for (const y of [1.13, 1.03]) r('rgba(0,0,0,.6)', X(-0.02), Y(y), 9, 9);
  } else if (frei) { if (frei.muster === 'pulli') { linie(t.zweit, 5, [[X(-0.05), Y(1.47)], [X(-0.045), Y(1.36)]]); linie(t.zweit, 5, [[X(0.05), Y(1.47)], [X(0.045), Y(1.36)]]); } } else if (t.jacke) linie('#0b0c0e', 4, [[256, Y(1.5)], [256, 512]]);
  else if (t.nr) {
    const zahl = (x: number, y: number, h: number, f = t.schrift) => { g.fillStyle = f; g.font = `800 ${h * e}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; g.fillText(String(t.nr), x * e, y * e); };
    zahl(768, Y(1.2), 205); zahl(X(0), Y(1.27), 62); g.font = `700 ${46 * e}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; g.fillText(t.name.toUpperCase(), 768 * e, Y(1.385) * e, 250 * e);
  }
  r(t.hose, 0, 512, 512, 256); if (!frei) for (const x of [6, 238, 262, 494]) r(t.zweit, x, 512, 12, 256); if (t.nr) { g.fillStyle = t.schrift; g.font = `800 ${44 * e}px "Arial Narrow", system-ui, sans-serif`; g.fillText(String(t.nr), (128 + 52) * e, (512 + 178) * e); }
  // Hände (bis Zeile 677) und Beine teilen sich dieses Feld. Lange Hosen färben nur die Beine.
  r(haut, 512, 512, 256, 256); if (frei?.lang) r(t.hose, 512, 679, 256, 89); r(frei ? frei.lang ? t.hose : haut : t.stutzen, 768, 512, 256, 256); if (!frei) { r(t.zweit, 768, 522, 256, 9); r(t.zweit, 768, 538, 256, 9); }
  r(m.schuhe, 0, 768, 256, 256); r('#101113', 0, 768 + 212, 256, 44); r('#ffffff', 0, 768 + 204, 256, 9); r('rgba(0,0,0,.55)', 56, 768 + 60, 22, 80); r('rgba(0,0,0,.55)', 178, 768 + 60, 22, 80);
  r(t.handschuh ?? haut, 256, 768, 256, 256); if (t.handschuh) for (let y = 0; y < 256; y += 18) r('rgba(20,22,26,.16)', 256, 768 + y, 256, 5);
  // Feines Gewebe, damit große Flächen nicht nach Plastik aussehen
  for (let i = 0; i < 1800; i++) { const q = i >> 8, a = (korn(i, 10 + q) * 0.5 + 0.5) * 1024, y = (korn(i, 30 + q) * 0.5 + 0.5) * 470; r(i & 1 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.028)', a, y, 2, 26); }
  return textur(c);
}
