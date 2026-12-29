/**
 * Eigene Chancen selbst ausspielen. Der Spielkern rechnet einen Schritt wie immer. Entsteht darin ein guter Abschluss des eigenen Teams, nimmt die
 * Sitzung den Schritt zurück und bietet ihn als Szene an. Mit dem Ergebnis läuft derselbe Schritt noch einmal, nur der Abschluss steht dann fest.
 * Wer die Szene auslässt, bekommt genau das Spiel, das ohne Eingriff entstanden wäre.
 */
import type { Partie, Zug } from './spiel.ts';

/** So ging die gespielte Szene aus. Ohne Abschluss ist der Ball verloren. */
export interface Chancenergebnis { ausgang: 'tor' | 'gehalten' | 'vorbei' | 'pfosten' | 'geblockt' | 'verloren' | 'abseits'; schuetze: string | null; vorlage: string | null; kopf: boolean }
export type Szenenart = 'steil' | 'allein' | 'flanke' | 'distanz' | 'freistoss' | 'elfmeter' | 'konter' | 'rueckraum';
/** Was gespielt wird: wer am Ball beginnt, wer die Chance hatte, von welcher Seite sie kommt (1 rechts) und wie oft so eine Szene zum Tor führen soll */
export interface Auftrag { art: Szenenart; am: string; ziel: string | null; seite: 1 | -1; quote: number; /** Zufallswert für den Ablauf */ saat: number }
/** Ab dieser Güte kommt eine Chance zum Selbstspielen. Direkte Freistöße gehen seltener hinein, da genügt weniger. Elfmeter kommen immer. */
export const AB_GUETE = 0.15, AB_FREISTOSS = 0.045, /** Als Fußballer zählen nur eigene Abschlüsse und Vorlagen, davon auch die schwierigen */ AB_EIGENE = 0.05;

/** Kann der nächste Schritt einen Abschluss dieses Teams bringen? Nur dann lohnt es sich, den Stand vorher festzuhalten. */
export const moeglich = (p: Partie, mein: 0 | 1) => p.elfer ? p.elfer.dran === mein : !p.pause && p.besitz === mein && p.zone === 2;
/** Prüft den gerade berechneten Schritt. `konter` gilt für die Lage davor. */
export function auftragAus(p: Partie, mein: 0 | 1, konter: boolean, torwart: string | undefined, /** Nur Szenen dieses Spielers, dafür auch weniger gute Chancen */ nur?: string): Auftrag | null {
  const i = p.zug.findIndex(q => q.team === mein && q.ausgang), q = p.zug[i]; if (!q || !(q.elfmeter || (q.xg ?? 0) >= (q.freistoss ? AB_FREISTOSS : nur ? AB_EIGENE : AB_GUETE))) return null;
  const vor = p.zug[i - 1] as Zug | undefined, pass = vor && vor.an === q.von && vor.von !== q.von && vor.von !== torwart ? vor : null, [x0, y0] = q.ab ?? [0.5, 0.5], [x, y] = mein ? [1 - x0, 1 - y0] : [x0, y0], weit = Math.hypot((1 - x) * 105, (y - 0.5) * 68), xg = q.xg ?? 0.77;
  if (nur && q.von !== nur && pass?.von !== nur) return null;
  // Wer erst in diesem Schritt eingewechselt wurde, steht im Stand davor noch nicht auf dem Platz. Dann zählt die Berechnung.
  if (p.teams[mein].elf.some(m => m.seit === p.schritt && (m.id === q.von || m.id === pass?.von))) return null;
  const quote = q.elfmeter ? 0.77 : Math.min(0.7, Math.max(nur ? 0.06 : 0.1, xg * 1.3));
  const art: Szenenart = q.elfmeter ? 'elfmeter' : q.freistoss ? 'freistoss' : q.art === 'kopfball' && pass ? 'flanke' : konter && pass ? 'konter' : pass ? (Math.abs(y - 0.5) > 0.06 && weit < 14 ? 'rueckraum' : 'steil') : weit > 17 || quote < 0.42 ? 'distanz' : 'allein';
  return { art, am: art === 'elfmeter' || art === 'freistoss' || !pass ? q.von : pass.von, ziel: pass ? q.von : null, seite: y >= 0.5 ? 1 : -1, quote, saat: p.zufall };
}
