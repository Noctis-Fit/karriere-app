/** Spiele und Tore einer Saison, getrennt nach Vereinen. Wechselt ein Spieler im Winter, zählt jede Hälfte beim richtigen Verein. */
import type { Spieler, Statistik } from './typen.ts';
import { saisonwerte } from './welt.ts';

const minus = (a: Statistik, b?: Statistik): Statistik => b ? Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'number' ? v - ((b as unknown as Record<string, number>)[k] ?? 0) : v])) as unknown as Statistik : { ...a };
const plus = (a: Statistik, b: Statistik): Statistik => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'number' ? v + ((b as unknown as Record<string, number>)[k] ?? 0) : v])) as unknown as Statistik;

/** Merkt sich den Stand, bevor ein Spieler seinen Verein verlässt. */
export function merkeStand(s: Spieler) {
  if (!s.verein || (!s.stat.sp && !s.pokal?.sp)) return;
  (s.teile ??= []).push({ verein: s.verein, stat: { ...s.stat }, ...(s.pokal && { pokal: { ...s.pokal } }) });
}
/** Ein Eintrag je Verein für die laufende Saison. Die Summe entspricht `stat` und `pokal`, Noten haben eine Nachkommastelle. */
export const saisoneintraege = (s: Spieler, saison: number): Spieler['hist'] => teileAuf(s, saison).map(h => ({ ...h, ...saisonwerte(h), ...(h.pokal && { pokal: saisonwerte(h.pokal) }) }));
function teileAuf(s: Spieler, saison: number): Spieler['hist'] {
  if (!s.teile) return (s.stat.sp || s.pokal) && s.verein ? [{ ...s.stat, saison, verein: s.verein, ...(s.pokal && { pokal: s.pokal }) }] : [];
  const l: Spieler['hist'] = []; let vor: { stat: Statistik; pokal?: Statistik } | undefined;
  for (const t of [...s.teile, ...(s.verein ? [{ verein: s.verein, stat: s.stat, pokal: s.pokal }] : [])]) {
    const stat = minus(t.stat, vor?.stat), pokal = t.pokal && minus(t.pokal, vor?.pokal), da = l.find(x => x.verein === t.verein); vor = t; if (!stat.sp && !pokal?.sp) continue;
    if (!da) { l.push({ ...stat, saison, verein: t.verein, ...(pokal?.sp && { pokal }) }); continue; }
    const { saison: _s, verein: _v, pokal: p, ...alt } = da; Object.assign(da, plus(alt, stat)); if (pokal?.sp) da.pokal = p ? plus(p, pokal) : pokal;
  }
  return l;
}
