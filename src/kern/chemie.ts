/**
 * Spielerchemie. Zwei Teile wirken im Spiel:
 * 1. Eingewöhnung, bei allen Vereinen gleich: Wer neu ist, braucht rund vier Monate, bis er die Abläufe kennt.
 * 2. Beim Verein des Nutzers dazu das Zusammenspiel benachbarter Spieler: gemeinsame Spiele, passende Rollen und die Wellenlänge.
 * Zusammen verschiebt das die Mannschaft um höchstens gut einen Stärkepunkt. Alle Zahlen sind gewählt, nicht gemessen.
 */
import { charakter } from './charakter.ts';
import { tageZwischen } from './datum.ts';
import { FORMATIONEN } from './formationen.ts';
import { rolleAusIdee, spielweise } from './rollen.ts';
import { geschuetzt } from './schutz.ts';
import { stilId } from './stile.ts';
import type { Kabine, Pos, Spieler, Taktik, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Tage bis zur vollen Eingewöhnung und gemeinsame Spiele, nach denen zwei Spieler sich blind verstehen */
const EINGEWOEHNT = 120, BLIND = 30, /** Für alle, die zu Beginn schon im Kader standen (geschätzt) */ VORHER = 12;
/** 0 am ersten Tag, 1 nach etwa vier Monaten. `seit` fehlt bei allen, die von Anfang an da sind. */
export const eingewoehnung = (w: Welt, s: Spieler) => s.seit ? klemme(tageZwischen(s.seit, w.datum) / EINGEWOEHNT, 0, 1) : 1;
export const paar = (a: string, b: string) => a < b ? `${a}/${b}` : `${b}/${a}`;

/** Kabine des Nutzers. Bei einem neuen Verein beginnt sie von vorn. */
export function kabineVon(w: Welt): Kabine {
  if (w.kabine?.verein !== w.verein) w.kabine = { verein: w.verein, seit: w.datum, vertrauen: {}, paare: {}, reden: [] }; return w.kabine;
}
const gemeinsam = (w: Welt, a: Spieler, b: Spieler) => (w.kabine?.verein === w.verein ? w.kabine.paare[paar(a.id, b.id)] ?? 0 : 0) + (a.seit || b.seit ? 0 : VORHER);
/** Ob zwei Spieler auf einer Wellenlänge liegen: -1 bis 1, fest für jedes Paar. Bei echten jungen Spielern immer neutral. */
export function wellenlaenge(w: Welt, a: Spieler, b: Spieler): number {
  if (geschuetzt(w, a) || geschuetzt(w, b)) return 0;
  const x = charakter(w, a), y = charakter(w, b), z = new Zufall(streuwert(`${w.saat}/${paar(a.id, b.id)}/draht`));
  return klemme(z.normal() * 0.35 + (x.teamgeist + y.teamgeist - 100) / 90 + (a.nat === b.nat ? 0.12 : 0) - (Math.min(x.temperament, y.temperament) > 60 ? 0.35 : 0) + (a.ausbildung && a.ausbildung === b.ausbildung ? 0.2 : 0), -1, 1);
}
/** Ergänzen sich zwei benachbarte Aufgaben? -1 bis 1, mit Begründung. */
function rollenpaar(p: Pos, a: ReturnType<typeof spielweise>, q: Pos, b: ReturnType<typeof spielweise>): [number, string | null] {
  const fl = (x: Pos) => x === 'LA' || x === 'RA', av = (x: Pos) => x === 'LV' || x === 'RV'; if ((fl(p) && av(q)) || (p === 'ST' && q !== 'ST')) return rollenpaar(q, b, p, a);
  if (av(p) && fl(q)) return a.vorn > 1.1 && b.innen > 0.08 ? [1, 'Der eine zieht nach innen, der andere läuft außen vorbei.'] : a.vorn > 1.1 && b.innen < -0.02 ? [-0.6, 'Beide wollen an die Außenlinie.'] : [0, null];
  if (q === 'ST' && p !== 'ST') return a.neigung.steil > 1.4 && b.tiefe > 1.4 ? [1, 'Steilpässe finden einen Stürmer, der in die Tiefe startet.'] : a.neigung.flanke > 1.4 && b.box > 1.3 ? [1, 'Flanken finden einen Abnehmer im Strafraum.'] : [0, null];
  const mitte = (x: Pos) => x === 'DM' || x === 'ZM'; if (mitte(p) && mitte(q)) return a.hinten > 1.1 !== b.hinten > 1.1 && Math.max(a.vorn, b.vorn) > 1.05 ? [0.8, 'Einer sichert ab, der andere geht nach vorn.'] : a.hinten < 0.95 && b.hinten < 0.95 ? [-0.8, 'Beide drängen nach vorn, keiner sichert ab.'] : [0, null];
  return [0, null];
}
export interface Verbindungswert { a: string; b: string; wert: number; spiele: number; grund: string }
/** Alle benachbarten Paare der Startelf des Nutzers. `wert` von 0 bis 100, 50 ist üblich. */
export function paare(w: Welt, t: Pick<Taktik, 'formation' | 'elf' | 'stil' | 'rollen'>): Verbindungswert[] {
  const pl = FORMATIONEN[t.formation], r: Verbindungswert[] = [], leute = t.elf.map((id, i) => { const s = id ? w.spieler[id] : null; if (!s) return null; const pos = pl[i].pos, stil = stilId(s), g = t.rollen?.[s.id], rolle = g ?? rolleAusIdee(s, t.stil, pos, stil); return { s, pos, art: spielweise({ stil, ...(rolle && { rolle }) }) }; });
  for (let i = 0; i < pl.length; i++) for (let j = i + 1; j < pl.length; j++) {
    const a = leute[i], b = leute[j]; if (!a || !b || Math.hypot(pl[i].x - pl[j].x, pl[i].y - pl[j].y) > 0.345) continue;
    const sp = gemeinsam(w, a.s, b.s), zeit = klemme(sp / BLIND, 0, 1), draht = wellenlaenge(w, a.s, b.s), [passt, warum] = rollenpaar(a.pos, a.art, b.pos, b.art);
    const wert = Math.round(klemme(30 + zeit * 45 + draht * 15 + passt * 12, 0, 100));
    r.push({ a: a.s.id, b: b.s.id, wert, spiele: Math.round(sp), grund: warum ?? (zeit < 0.2 ? 'Sie haben noch kaum zusammen gespielt.' : draht > 0.45 ? 'Sie verstehen sich auf dem Platz fast ohne Worte.' : draht < -0.45 ? 'Ihre Laufwege passen selten zusammen.' : zeit > 0.8 ? 'Sie sind gut eingespielt.' : 'Das Zusammenspiel ist solide.') });
  }
  return r;
}
/** Durchschnitt aller Paare, der niemandem nützt oder schadet: die übliche Elf zu Beginn einer Karriere */
export const UEBLICH = 50;
export const gesamtwert = (l: Verbindungswert[]) => l.length ? l.reduce((s, x) => s + x.wert, 0) / l.length : UEBLICH;
/** Zuschlag auf die ganze Mannschaft in Stärkepunkten */
export function chemiebonus(w: Welt, verein: string, t: Taktik): number {
  if (w.nebenwelt) return 0; let n = 0, da = 0; for (const id of t.elf) if (id && w.spieler[id]) { n++; da += eingewoehnung(w, w.spieler[id]); }
  const neu = n ? (da / n - 1) * 0.9 : 0; return verein !== w.verein || !w.verein ? neu : neu + klemme((gesamtwert(paare(w, t)) - UEBLICH) * 0.03, -0.7, 0.7);
}
/** Nach einem Spiel des Nutzers: gemeinsame Minuten aller eingesetzten Paare zählen, in Spielen zu 90 Minuten. */
export function zaehleGemeinsam(w: Welt, minuten: Map<string, number>) {
  const k = kabineVon(w), l = [...minuten].filter(([id, m]) => m > 0 && w.spieler[id]?.verein === w.verein);
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = paar(l[i][0], l[j][0]); k.paare[p] = Math.min(60, Math.round(((k.paare[p] ?? 0) + Math.min(l[i][1], l[j][1]) / 90) * 10) / 10); }
}
