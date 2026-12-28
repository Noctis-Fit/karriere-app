/** Liest die selbst modellierte Spielfigur (figuren.bin, erzeugt mit werkzeug/figuren3d.mjs) und setzt daraus Körper und Köpfe zusammen. */
import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';
import datei from './figuren.bin?url&inline';
import type { Gesicht } from './aussehen.ts';

interface Teil { pos: Int16Array; nor: Int8Array; uv: Uint16Array; ao: Uint8Array; idx: Uint16Array; kn?: Uint8Array; gw?: Uint8Array }
export type Stufe = 'nah' | 'fern';
export type Linie = number[][];
const TYP = { pos: [Int16Array, 3], nor: [Int8Array, 3], uv: [Uint16Array, 2], ao: [Uint8Array, 1], kn: [Uint8Array, 4], gw: [Uint8Array, 4] } as const;
const { teile, linien } = (() => {
  const roh = atob(datei.slice(datei.indexOf(',') + 1)), b = new Uint8Array(roh.length); for (let i = 0; i < b.length; i++) b[i] = roh.charCodeAt(i);
  const n = new DataView(b.buffer).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))) as { teile: { name: string; n: number; i: number; felder: Record<string, number> }[]; linien: { ansatz: Linie; wange: Linie } };
  return { linien: kopf.linien, teile: new Map(kopf.teile.map(t => [t.name, Object.fromEntries(Object.entries(t.felder).map(([k, o]) => k === 'idx' ? [k, new Uint16Array(b.buffer, 4 + n + o, t.i)] : [k, new TYP[k as keyof typeof TYP][0](b.buffer, 4 + n + o, t.n * TYP[k as keyof typeof TYP][1])])) as unknown as Teil])) };
})();
export const LINIEN = linien;
export const FRISUREN = [...teile.keys()].filter(n => n.startsWith('nah/haar-')).map(n => n.slice(9));

/** Mitte des Kopfes in der Grundfigur */
export const KOPF = new Vector3(0, 1.665, 0.018);
const kugel = (g: BufferGeometry, y: number, r: number) => { g.boundingSphere = new Sphere(new Vector3(0, y, 0), r); return g; };
function fuege(namen: string[], form?: (p: Vector3) => void) {
  const l = namen.map(n => teile.get(n)!), n = l.reduce((s, t) => s + t.ao.length, 0), haut = !!l[0].kn;
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), uv = new Uint16Array(n * 2), farbe = new Uint8Array(n * 3), idx = new (n > 65535 ? Uint32Array : Uint16Array)(l.reduce((s, t) => s + t.idx.length, 0)), kn = new Uint8Array(haut ? n * 4 : 0), gw = new Uint8Array(haut ? n * 4 : 0), v = new Vector3();
  let o = 0, q = 0;
  for (const t of l) {
    for (let i = 0; i < t.ao.length; i++) { v.set(t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]).multiplyScalar(2 / 32767); form?.(v); v.toArray(pos, (o + i) * 3); farbe.fill(t.ao[i], (o + i) * 3, (o + i) * 3 + 3); }
    nor.set(t.nor, o * 3); uv.set(t.uv, o * 2); if (haut) { kn.set(t.kn!, o * 4); gw.set(t.gw!, o * 4); } for (let i = 0; i < t.idx.length; i++) idx[q++] = t.idx[i] + o; o += t.ao.length;
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3, true)); g.setAttribute('uv', new BufferAttribute(uv, 2, true)); g.setAttribute('color', new BufferAttribute(farbe, 3, true)); g.setIndex(new BufferAttribute(idx, 1));
  if (haut) { g.setAttribute('skinIndex', new BufferAttribute(kn, 4)); g.setAttribute('skinWeight', new BufferAttribute(gw, 4, true)); }
  return g;
}
const koerper = new Map<string, BufferGeometry>();
/** Alle Spieler teilen sich dieselben Körper, nur Textur und Knochen unterscheiden sich. */
export function koerperform(stufe: Stufe, langarm: boolean, handschuh: boolean) {
  const k = `${stufe}${langarm}${handschuh}`; let g = koerper.get(k);
  if (!g) koerper.set(k, g = kugel(fuege(['hals', ...(langarm ? ['hemdlang'] : ['hemd', 'arme']), handschuh ? 'handschuh' : 'hand', 'hose', 'beine', 'stutzen', 'schuhe'].map(t => `${stufe}/${t}`)), 0.9, 1.5)); return g;
}
const huegel = (x: number, m: number, b: number) => Math.exp(-(((x - m) / b) ** 2)), stufig = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Verformt den Grundkopf nach den Gesichtsmerkmalen. 1 ist jeweils der Durchschnitt. */
const praege = (m: Gesicht) => (p: Vector3) => {
  const { x, y, z } = p, s = Math.abs(x), vorn = stufig(0.05, 0.08, z), front = stufig(0.0, 0.06, z);
  const nase = vorn * huegel(y, -0.034, 0.018) * huegel(x, 0, 0.021), mund = vorn * huegel(y, -0.067, 0.013) * huegel(x, 0, 0.026), lid = front * huegel(s, 0.0315, 0.017) * huegel(y, 0, 0.013), ohr = stufig(0.071, 0.079, s) * huegel(y, -0.008, 0.032) * huegel(z, -0.012, 0.03);
  const lang = (m.nasenlaenge - 1) * 0.045 * vorn * huegel(x, 0, 0.026) * (stufig(0.012, -0.034, y) - stufig(-0.044, -0.064, y) * 0.85), fuelle = (m.fuelle - 1) * huegel(y, -0.05, 0.022) * huegel(s, 0.044, 0.022) * stufig(-0.02, 0.03, z);
  p.x = x * (1 + (m.kiefer - 1) * stufig(-0.02, -0.075, y) + (m.wangen - 1) * huegel(y, -0.02, 0.03) + (m.nase - 1) * nase + (m.mund - 1) * mund) * m.breite;
  p.x += Math.sign(x) * ((m.augen - 1) * (s - 0.0315) * lid + (m.abstand - 1) * 0.0315 * front * huegel(s, 0.0315, 0.022) * huegel(y, 0.006, 0.026) + (m.ohren - 1) * 0.011 * ohr + fuelle * 0.0075);
  p.y = y * m.laenge + (m.augen - 1) * y * lid * 1.4 + (m.ohren - 1) * (y + 0.008) * 0.5 * ohr - lang + (m.lippen - 1) * 0.0055 * mund * Math.sign(y + 0.0672) * Math.min(1, Math.abs(y + 0.0672) / 0.005) - (m.kinn - 1) * 0.035 * stufig(-0.075, -0.105, y);
  p.y += (m.stirn - 1) * 0.02 * huegel(y, 0.066, 0.022) * stufig(-0.01, 0.05, z);
  p.z = z + fuelle * 0.006 + (m.nasenruecken - 1) * 0.03 * vorn * huegel(y, -0.022, 0.024) * huegel(x, 0, 0.011) + (m.lippen - 1) * 0.004 * mund + (m.kinn - 1) * 0.03 * vorn * stufig(-0.08, -0.1, y) + (m.brauen - 1) * 0.012 * vorn * huegel(y, 0.018, 0.011) * huegel(s, 0.03, 0.024);
};
export function kopfform(stufe: Stufe, frisur: string | null, bart: boolean, m: Gesicht) {
  return kugel(fuege([`${stufe}/kopf`, `${stufe}/augen`, ...(frisur ? [`${stufe}/haar-${frisur}`] : []), ...(bart ? [`${stufe}/bart-voll`] : [])], praege(m)), 0, 0.25);
}
