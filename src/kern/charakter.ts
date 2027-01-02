/**
 * Charakter der Spieler. Er steht nicht im Spielstand, sondern folgt aus der Kennung des Spielers und seinen mentalen Attributen.
 * Alle Werte liegen zwischen 0 und 100, 50 ist üblich. Sie sind für das Spiel erfunden und sagen nichts über echte Personen aus.
 */
import { geschuetzt } from './schutz.ts';
import { staerke } from './staerke.ts';
import type { Spieler, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

export interface Charakter { ehrgeiz: number; treue: number; temperament: number; teamgeist: number; nerven: number; fuehrung: number }
export type Charaktertyp = 'anfuehrer' | 'ehrgeizig' | 'treu' | 'hitzkopf' | 'teamspieler' | 'ruhepol' | 'sensibel' | 'ausgeglichen' | 'jung';
export const TYPEN: Record<Charaktertyp, { name: string; text: string }> = {
  anfuehrer: { name: 'Anführer', text: 'Geht voran und zieht andere mit. Klare Forderungen nimmt er an.' },
  ehrgeizig: { name: 'Ehrgeizig', text: 'Will immer mehr. Hohe Ansprüche spornen an, ein Platz auf der Bank ärgert schneller.' },
  treu: { name: 'Vereinstreu', text: 'Hängt am Verein und verlangt bei einer Verlängerung etwas weniger.' },
  hitzkopf: { name: 'Hitzkopf', text: 'Spielt mit viel Gefühl. Laute Kritik kann zünden oder nach hinten losgehen.' },
  teamspieler: { name: 'Teamspieler', text: 'Stellt die Mannschaft über sich und findet schnell zu Mitspielern.' },
  ruhepol: { name: 'Ruhepol', text: 'Bleibt unter Druck gelassen. Große Worte ändern wenig, im Guten wie im Schlechten.' },
  sensibel: { name: 'Sensibel', text: 'Braucht Zuspruch. Lob und Ruhe helfen, laute Kritik verunsichert.' },
  ausgeglichen: { name: 'Ausgeglichen', text: 'Reagiert ohne große Ausschläge.' },
  jung: { name: 'Junger Spieler', text: 'Für echte junge Spieler erfinden wir keinen Charakter. Sie reagieren wie der Durchschnitt.' },
};
const klemme = (x: number) => Math.round(Math.max(0, Math.min(100, x)));
const NEUTRAL: Charakter = { ehrgeiz: 50, treue: 50, temperament: 50, teamgeist: 50, nerven: 50, fuehrung: 50 };

export function charakter(w: Welt, s: Spieler): Charakter {
  if (geschuetzt(w, s)) return NEUTRAL;
  const z = new Zufall(streuwert(`${w.saat}/${s.id}/charakter`)), st = staerke(s), n = (breite: number) => 50 + z.normal() * breite, a = (i: number) => (s.attr[i] - st) * 0.7;
  return { ehrgeiz: klemme(n(18)), treue: klemme(n(18)), temperament: klemme(n(14) + a(20)), teamgeist: klemme(n(12) + a(19)), nerven: klemme(n(12) + a(22)), fuehrung: klemme(n(12) + a(21)) };
}
/** Der auffälligste Zug. Ohne deutlichen Ausschlag ist jemand ausgeglichen. */
export function charaktertyp(w: Welt, s: Spieler): Charaktertyp {
  if (geschuetzt(w, s)) return 'jung'; const c = charakter(w, s);
  const l: [Charaktertyp, number][] = [['anfuehrer', c.fuehrung - 50], ['ehrgeizig', c.ehrgeiz - 50], ['treu', c.treue - 50], ['hitzkopf', c.temperament - 50], ['teamspieler', c.teamgeist - 50], ['ruhepol', c.nerven - 50], ['sensibel', 50 - c.nerven]];
  const [t, x] = l.sort((a, b) => b[1] - a[1])[0]; return x >= 14 ? t : 'ausgeglichen';
}
