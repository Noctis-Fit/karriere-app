import type { Partie } from '../kern/spiel.ts';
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

type Saisonwerte = Spieler['hist'][number];
/**
 * Frühere Spielzeiten machen nach einigen Jahren den größten Teil eines Spielers aus. Als Text stehen sie ohne Feldnamen: Saison, Verein, sieben Ligawerte
 * und, falls er dort spielte, sieben Pokalwerte. Enthält ein Eintrag etwas Unbekanntes, bleibt die Liste, wie sie ist.
 */
function kurzHist(l: Saisonwerte[]): string | Saisonwerte[] {
  const zeilen: string[] = [];
  for (const h of l) {
    const n = Object.keys(h).length; if (n !== (h.pokal ? WERTE.length + 3 : WERTE.length + 2) || /[,;]/.test(h.verein) || (h.pokal && Object.keys(h.pokal).length !== WERTE.length)) return l;
    const x = [h.saison, ...WERTE.map(k => h[k]), ...(h.pokal ? WERTE.map(k => h.pokal![k]) : [])]; if (!x.every(Number.isFinite)) return l;
    zeilen.push(`${h.verein},${x.join()}`);
  }
  return zeilen.join(';');
}
const langHist = (t: string | Saisonwerte[]): Saisonwerte[] => typeof t !== 'string' ? t : t.split(';').map(z => {
  const [verein, ...x] = z.split(','), n = x.map(Number), lies = (ab: number) => Object.fromEntries(WERTE.map((k, i) => [k, n[ab + i]])) as unknown as Statistik;
  return { ...lies(1), saison: n[0], verein, ...(n.length > 1 + WERTE.length && { pokal: lies(1 + WERTE.length) }) };
});

function kurz(s: Spieler): Kurz {
  const { id: _, attr, stat, hist, herkunft, ...rest } = s, r: Kurz = { a: kurzAttr(attr) };
  for (const [k, v] of Object.entries(rest)) if (v !== undefined && !(k in NORMAL && NORMAL[k] === v)) r[k] = v;
  if (WERTE.some(k => stat[k])) r.stat = stat; if (hist.length) r.hist = kurzHist(hist);
  const h = HERKUNFT.map(k => ARTEN.indexOf(herkunft[k])); r.h = h.includes(-1) ? herkunft : h.join(''); return r;
}
function lang(id: string, k: Kurz): Spieler {
  const { a, h, hist, ...rest } = k; return { ...NORMAL, stat: { ...NULL }, hist: hist ? langHist(hist as string) : [], ...rest, id, attr: langAttr(a as string), herkunft: typeof h === 'string' ? Object.fromEntries(HERKUNFT.map((f, i) => [f, ARTEN[+h[i]]])) : h } as unknown as Spieler;
}
/** Listen, die mit der Zahl der Vereine wachsen. Sie stehen in eigenen Zeilen, damit nie der ganze Spielstand auf einmal als Text im Speicher liegt. */
const JE_ZEILE = 400, GROSS = ['spieler', 'spiele', 'vereine'] as const;
export interface Inhalt { welt: Welt; partie: Partie | null }
/** Schreibt einen Spielstand Zeile für Zeile. Die erste enthält alles Übrige, jede weitere ein Stück einer großen Liste. */
export function* schreibeZeilen({ welt, partie }: Inhalt): Generator<string> {
  yield JSON.stringify({ zeilen: 1, partie, welt: { ...welt, spieler: {}, spiele: [], vereine: {}, ...(welt.geschichte && { geschichte: {} }) } });
  // Die Fußballgeschichte wächst über Jahrzehnte. Jeder ihrer Teile bekommt eine eigene Zeile, Reihenfolge und Inhalt bleiben gleich.
  for (const [k, v] of Object.entries(welt.geschichte ?? {})) if (v !== undefined) yield JSON.stringify(['geschichte', { [k]: v }]);
  for (const g of GROSS) {
    const l = g === 'spiele' ? welt.spiele : Object.entries<unknown>(welt[g]);
    for (let i = 0; i < l.length; i += JE_ZEILE) { const t = l.slice(i, i + JE_ZEILE); yield JSON.stringify([g, g === 'spiele' ? t : Object.fromEntries((t as [string, unknown][]).map(([id, x]) => [id, g === 'spieler' ? kurz(x as Spieler) : x]))]); }
  }
}
/** Liest beide Schreibweisen: Zeilen und den einteiligen Text älterer Fassungen. */
export async function liesZeilen(zeilen: AsyncIterable<string>): Promise<Inhalt> {
  let d: any = null;
  for await (const z of zeilen) {
    const x = JSON.parse(z); if (!d) { d = x; continue; }
    const [g, t] = x; if (g === 'spiele') for (const s of t) d.welt.spiele.push(s); else for (const [id, s] of Object.entries<any>(t)) d.welt[g][id] = g === 'spieler' ? lang(id, s) : s;
  }
  if (!d) throw new Error('Der Spielstand ist leer.'); if (!d.zeilen) entpackeWelt(d.welt); return { welt: d.welt, partie: d.partie ?? null };
}
export const packeWelt = (w: Welt): unknown => ({ ...w, spieler: Object.fromEntries(Object.entries(w.spieler).map(([id, s]) => [id, kurz(s)])) });
export function entpackeWelt(d: any): any { for (const [id, s] of Object.entries<any>(d.spieler)) if (!s.attr) d.spieler[id] = lang(id, s); return d; }
