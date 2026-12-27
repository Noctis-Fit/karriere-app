import type { Spieler, Statistik, Welt } from '../kern/typen.ts';
/**
 * Kürzere Schreibweise der Spieler für den Speicher. Bei großen Spielwelten machen sie fast den ganzen Spielstand aus.
 * Was dem Normalwert entspricht, entfällt, Attribute und Herkunft stehen als kurzer Text. Beim Laden entsteht wieder genau der alte Spieler.
 * Stände aus älteren Fassungen enthalten die lange Form und bleiben lesbar.
 */
type Kurz = Record<string, unknown>;
const NORMAL: Kurz = { cm: null, leiheVon: null, leiheAn: null, liste: false, zufrieden: 70, form: 0, verletzt: null, sperre: 0, gelb: 0 }, NULL: Statistik = { sp: 0, min: 0, tore: 0, vor: 0, gelb: 0, rot: 0, note: 0 };
const WERTE = Object.keys(NULL) as (keyof Statistik)[], HERKUNFT = ['geb', 'pos', 'staerke', 'vertrag'] as const, ARTEN = ['bestätigt', 'vorläufig', 'geschätzt', 'erzeugt'], AB = 40;
/** Zwei Zeichen je Attribut auf zwei Nachkommastellen genau. Geht dabei etwas verloren, bleibt die Liste, wie sie ist. */
function kurzAttr(l: number[]): string | number[] {
  let t = ''; for (const x of l) { const n = Math.round(x * 100); if (n / 100 !== x || n < 0 || n > 10000) return l; t += zeichen(Math.floor(n / 101)) + zeichen(n % 101); } return t;
}
// Anführungszeichen und Rückstrich müssten in JSON maskiert werden, deshalb beginnt die Reihe hinter 34 und überspringt 92.
const zeichen = (n: number) => String.fromCharCode(n + AB >= 92 ? n + AB + 1 : n + AB), wert = (t: string, i: number) => { const c = t.charCodeAt(i); return (c > 92 ? c - 1 : c) - AB; };
const langAttr = (a: string | number[]) => typeof a === 'string' ? Array.from({ length: a.length / 2 }, (_, i) => (wert(a, i * 2) * 101 + wert(a, i * 2 + 1)) / 100) : a;

function kurz(s: Spieler): Kurz {
  const { id: _, attr, stat, hist, herkunft, ...rest } = s, r: Kurz = { a: kurzAttr(attr) };
  for (const [k, v] of Object.entries(rest)) if (v !== undefined && !(k in NORMAL && NORMAL[k] === v)) r[k] = v;
  if (WERTE.some(k => stat[k])) r.stat = stat; if (hist.length) r.hist = hist;
  const h = HERKUNFT.map(k => ARTEN.indexOf(herkunft[k])); r.h = h.includes(-1) ? herkunft : h.join(''); return r;
}
function lang(id: string, k: Kurz): Spieler {
  const { a, h, ...rest } = k; return { ...NORMAL, stat: { ...NULL }, hist: [], ...rest, id, attr: langAttr(a as string), herkunft: typeof h === 'string' ? Object.fromEntries(HERKUNFT.map((f, i) => [f, ARTEN[+h[i]]])) : h } as unknown as Spieler;
}
export const packeWelt = (w: Welt): unknown => ({ ...w, spieler: Object.fromEntries(Object.entries(w.spieler).map(([id, s]) => [id, kurz(s)])) });
export function entpackeWelt(d: any): any { for (const [id, s] of Object.entries<any>(d.spieler)) if (!s.attr) d.spieler[id] = lang(id, s); return d; }
