/** Aussehen der Spieler: einstellbare Merkmale und die daraus gemalten Texturen. Fotos kommen nirgends vor. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import { streuwert, Zufall } from '../kern/zufall.ts';
import { LINIEN, type Linie } from './modell.ts';

/** Gesichtsform, 1 ist jeweils der Durchschnitt */
export interface Gesicht { breite: number; laenge: number; kiefer: number; wangen: number; kinn: number; nase: number; nasenruecken: number; mund: number; lippen: number; brauen: number }
export interface Merkmale {
  /** Hautton von 0 (sehr hell) bis 1 (sehr dunkel) */ haut: number;
  /** null: rasiert oder kahl, siehe `stoppeln` */ frisur: string | null; haarfarbe: string; /** Dichte des rasierten Haars an Kopf und Seiten */ stoppeln: number;
  bart: 'keiner' | 'stoppeln' | 'schnurrbart' | 'kinnbart' | 'voll'; augen: string; brauen: number;
  cm: number; /** Statur, 1 ist der Durchschnitt */ statur: number; gesicht: Gesicht; schuhe: string; /** belegt: aus der Merkmalsliste. neutral: zufällig verteilt */ herkunft: 'belegt' | 'neutral';
}
export const HAUT = ['#f3cfb8', '#e8b999', '#d8a07a', '#bd8259', '#96603d', '#6d432b', '#4a2d1f'];
const HAARE = ['#14100e', '#1d1612', '#2c1f17', '#3f2b1d', '#5b3f28', '#86623d', '#b08c57'], SCHUHE = ['#f4f4f2', '#ff6b3d', '#d9f03f', '#161718', '#38c6e8', '#e8c26a'];
const NORMAL: Gesicht = { breite: 1, laenge: 1, kiefer: 1, wangen: 1, kinn: 1, nase: 1, nasenruecken: 1, mund: 1, lippen: 1, brauen: 1 };
/**
 * Merkmale eines Spielers. Fehlen belegte Angaben, entscheidet allein der Zufall über die Kennung.
 * Name und Nationalität fließen ausdrücklich nicht ein: Daraus lässt sich kein Aussehen ableiten.
 */
export function merkmale(id: string, cm: number | null | undefined, belegt?: Partial<Omit<Merkmale, 'gesicht'>> & { gesicht?: Partial<Gesicht> }): Merkmale {
  const z = new Zufall(streuwert(`aussehen/${id}`)), um = (b: number) => 1 + (z.next() + z.next() - 1) * b;
  const neutral: Merkmale = {
    haut: z.next(), frisur: z.aus(['kurz', 'kurz', 'zurueck', 'locken', 'mittel', 'dutt', 'twists', 'afro', null]), haarfarbe: z.aus(HAARE), stoppeln: 0.35 + z.next() * 0.6, bart: z.aus(['keiner', 'keiner', 'stoppeln', 'stoppeln', 'kinnbart', 'schnurrbart', 'voll']), augen: z.aus(['#3b2415', '#4c2f1a', '#5d6b46', '#4d6f8c']), brauen: 0.8 + z.next() * 0.4,
    cm: cm ?? 181, statur: um(0.06), schuhe: z.aus(SCHUHE), herkunft: 'neutral',
    gesicht: { breite: um(0.05), laenge: um(0.05), kiefer: um(0.13), wangen: um(0.07), kinn: um(0.25), nase: um(0.35), nasenruecken: um(0.2), mund: um(0.15), lippen: um(0.45), brauen: um(0.3) },
  };
  return belegt ? { ...neutral, ...belegt, gesicht: { ...NORMAL, ...belegt.gesicht }, herkunft: 'belegt' } : neutral;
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
  const haut = hautfarbe(m.haut), haar = rgb(m.haarfarbe), dunkel = misch(haut, [38, 14, 10], 0.42), lippe = misch(haut, m.haut > 0.55 ? [112, 52, 50] : [186, 86, 82], 0.52), rot = misch(haut, [196, 70, 52], 0.32), schatten = m.bart === 'keiner' ? 0.06 : 0;
  const skala = breit / 1024;
  for (let j = 0; j < oben; j++) {
    const y = 0.14 - 0.31 * j / oben;
    for (let i = 0; i < breit; i++) {
      const w = (i / breit - 0.5) * 360, a = Math.abs(w), s = Math.sin(a / 57.2958) * 0.0872, vorn = a < 50; let f = haut; const k = korn(i / skala | 0, j / skala | 0), fl = wolke(i / skala / 26, j / skala / 26);
      f = misch(f, dunkel, 0.07 + fl * 0.07 + k * 0.025);
      f = misch(f, rot, 0.34 * glocke(y, -0.032, 0.022) * glocke(a, 33, 17) + 0.36 * glocke(y, -0.037, 0.012) * glocke(a, 0, 8) + 0.3 * glocke(a, 95, 13) * glocke(y, -0.01, 0.03));
      if (vorn) f = misch(f, dunkel, 0.42 * glocke(s, 0.0315, 0.019) * glocke(y, 0.0015, 0.0105) + 0.25 * glocke(s, 0.027, 0.012) * glocke(y, -0.0125, 0.004) + 0.4 * glocke(s, 0.026, 0.004) * glocke(y, -0.045, 0.012) * 0.45);
      // Rasierte Stellen am Kopf und Übergang am Haaransatz
      const an = y - reihe(LINIEN.ansatz, a), kopfhaar = weich(-0.0035, 0.006, an + k * 0.0022) * (m.frisur ? Math.max(0.72, m.stoppeln) : m.stoppeln * (0.8 + 0.2 * wolke(i / skala / 9, j / skala / 9))); f = misch(f, haar, kopfhaar * (0.82 + k * 0.16));
      if (a < 96) {
        const lip = Math.hypot(s / 0.0265, (y + 0.0675) / 0.0128), flaeche = weich(0.003, -0.007, y - reihe(LINIEN.wange, a)) * weich(0.95, 1.2, lip) * weich(-0.142, -0.122, y) * weich(95, 84, a), schnurr = flaeche * weich(-0.064, -0.058, y) * weich(30, 22, a), kinn = flaeche * weich(24, 15, a);
        const dichte = m.bart === 'voll' ? flaeche * 0.94 : m.bart === 'stoppeln' ? flaeche * 0.42 : m.bart === 'schnurrbart' ? schnurr * 0.86 + flaeche * 0.12 : m.bart === 'kinnbart' ? Math.max(kinn, schnurr) * 0.85 + flaeche * 0.12 : flaeche * schatten;
        f = misch(f, haar, klemm(dichte * (0.9 + k * (m.bart === 'voll' ? 0.12 : 0.45))));
      }
      if (vorn) {
        // Lippen
        const lb = 0.0245 * m.gesicht.mund, q = 1 - (s / lb) ** 2, ob = 0.0056 * Math.sqrt(Math.max(0, q)) + 0.0014 * glocke(s, 0.0075, 0.005), un = 0.0088 * Math.sqrt(Math.max(0, q)), my = y + 0.0671;
        if (q > 0) { f = misch(f, my > 0 ? misch(lippe, dunkel, 0.28) : lippe, 0.85 * weich(ob + 0.001, ob - 0.0012, my) * weich(-un - 0.0012, -un + 0.0012, my)); f = misch(f, [34, 12, 12], 0.75 * glocke(my, 0, 0.0011) * weich(1.15, 0.85, s / lb)); }
        // Brauen aus einzelnen Härchen
        const bs = (s - 0.012) / 0.038, by = 0.0192 + 0.0052 * Math.sin(klemm(bs) * 2.1) - 0.0035 * klemm(bs) ** 2, bd = 0.0036 * m.brauen * weich(-0.06, 0.12, bs) * weich(1.05, 0.55, bs);
        if (bs > -0.08 && bs < 1.08) f = misch(f, haar, 0.9 * weich(bd + 0.0012, bd - 0.0014, Math.abs(y - by) + k * 0.0011));
        // Lidkante und Wimpern
        const t = (s - 0.0318) / 0.0148; if (Math.abs(t) < 1) { const bo = Math.sqrt(1 - t * t); f = misch(f, [18, 10, 9], 0.85 * glocke(y, 0.0044 * bo + 0.0004, 0.0011)); f = misch(f, [40, 20, 17], 0.42 * glocke(y, -0.0041 * bo, 0.0009)); f = misch(f, dunkel, 0.45 * glocke(y, 0.0095 * bo + 0.0006, 0.0011)); }
      }
      const p = (j * breit + i) * 4; d[p] = f[0]; d[p + 1] = f[1]; d[p + 2] = f[2]; d[p + 3] = 255;
    }
  }
  for (let j = oben; j < hoch; j++) for (let i = 0; i < breit; i++) { const p = (j * breit + i) * 4, s = 1 + korn(i / skala | 0, 3) * 0.24 + korn(i / skala / 5 | 0, 9) * 0.2 + korn(i, j) * 0.1, h = misch(haar, [150, 120, 90], 0.05); d[p] = h[0] * s; d[p + 1] = h[1] * s; d[p + 2] = h[2] * s; d[p + 3] = 255; }
  g.putImageData(bild, 0, 0);
  const q = breit / 16, x = breit / 2 + q / 2, y = oben + q / 2; g.fillStyle = '#d3cbc4'; g.fillRect(breit / 2, oben, q, q); g.fillStyle = 'rgba(190,120,105,.35)'; g.fillRect(breit / 2, oben, q * 0.14, q); g.fillRect(breit / 2 + q * 0.86, oben, q * 0.14, q);
  const kreis = (r: number, f: string, dx = 0, dy = 0) => { g.fillStyle = f; g.beginPath(); g.arc(x + dx * q, y + dy * q, r * q, 0, 7); g.fill(); }; kreis(0.25, '#15100d'); kreis(0.225, m.augen); kreis(0.095, '#050404'); kreis(0.034, '#ffffff', 0.075, -0.085);
  return textur(c);
}

export interface Trikot { haupt: string; zweit: string; hose: string; stutzen: string; schrift: string; nr: number | null; name: string; /** Einlaufjacke statt Trikot */ jacke?: boolean; handschuh?: string }
/** Trikot, Hose, Stutzen, Haut und Schuhe auf einem Bogen. Schlichte Vereinsfarben, keine Wappen, Hersteller oder Sponsoren. */
export function trikottextur(t: Trikot, m: Merkmale, breit: 1024 | 512) {
  const [c, g] = leinwand(breit, breit), e = breit / 1024, r = (f: string, x: number, y: number, b: number, h: number) => { g.fillStyle = f; g.fillRect(x * e, y * e, b * e, h * e); }, haut = `rgb(${misch(hautfarbe(m.haut), [38, 14, 10], 0.07).map(Math.round)})`;
  // Ausschnitt der Figur je Trikotseite: x -0,35 bis 0,35, y 0,88 bis 1,54
  const X = (x: number) => 256 + x / 0.35 * 256, Y = (y: number) => (1.54 - y) / 0.66 * 512, linie = (f: string, b: number, p: [number, number][]) => { g.strokeStyle = f; g.lineWidth = b * e; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x * e, y * e) : g.moveTo(x * e, y * e)); g.stroke(); };
  for (const o of [0, 512]) {
    r(t.jacke ? '#17191d' : t.haupt, o, 0, 512, 512);
    if (t.jacke) { g.fillStyle = t.haupt; g.beginPath(); [[0, 0], [512, 0], [512, Y(1.18)], [X(0.17), Y(1.2)], [X(0), Y(1.29)], [X(-0.17), Y(1.2)], [0, Y(1.18)]].forEach(([x, y], i) => i ? g.lineTo((o + x) * e, y * e) : g.moveTo((o + x) * e, y * e)); g.fill(); linie('#d7b25f', 7, [[o, Y(1.18)], [o + X(-0.17), Y(1.2)], [o + X(0), Y(1.29)], [o + X(0.17), Y(1.2)], [o + 512, Y(1.18)]]); }
    else for (const s of [-1, 1]) r(t.zweit, o + X(s * 0.166) - 4, Y(1.3), 8, 512);
    r(t.jacke ? '#17191d' : t.zweit, o + X(-0.09), 0, X(0.09) - X(-0.09), o ? Y(1.492) : Y(1.474)); r(t.zweit, o, Y(0.905), 512, 40);
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (t.jacke) linie('#0b0c0e', 4, [[256, Y(1.5)], [256, 512]]);
  else if (t.nr) {
    const zahl = (x: number, y: number, h: number, f = t.schrift) => { g.fillStyle = f; g.font = `800 ${h * e}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; g.fillText(String(t.nr), x * e, y * e); };
    zahl(768, Y(1.2), 205); zahl(X(0), Y(1.27), 62); g.font = `700 ${46 * e}px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif`; g.fillText(t.name.toUpperCase(), 768 * e, Y(1.385) * e, 250 * e);
  }
  r(t.hose, 0, 512, 512, 256); for (const x of [6, 238, 262, 494]) r(t.zweit, x, 512, 12, 256); if (t.nr) { g.fillStyle = t.schrift; g.font = `800 ${44 * e}px "Arial Narrow", system-ui, sans-serif`; g.fillText(String(t.nr), (128 + 52) * e, (512 + 178) * e); }
  r(haut, 512, 512, 256, 256); r(t.stutzen, 768, 512, 256, 256); r(t.zweit, 768, 522, 256, 9); r(t.zweit, 768, 538, 256, 9);
  r(m.schuhe, 0, 768, 256, 256); r('#101113', 0, 768 + 212, 256, 44); r('#ffffff', 0, 768 + 204, 256, 9); r('rgba(0,0,0,.55)', 56, 768 + 60, 22, 80); r('rgba(0,0,0,.55)', 178, 768 + 60, 22, 80);
  r(t.handschuh ?? haut, 256, 768, 256, 256); if (t.handschuh) for (let y = 0; y < 256; y += 18) r('rgba(20,22,26,.16)', 256, 768 + y, 256, 5);
  // Feines Gewebe, damit große Flächen nicht nach Plastik aussehen
  for (let i = 0; i < 1800; i++) { const q = i >> 8, a = (korn(i, 10 + q) * 0.5 + 0.5) * 1024, y = (korn(i, 30 + q) * 0.5 + 0.5) * 470; r(i & 1 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.028)', a, y, 2, 26); }
  return textur(c);
}
