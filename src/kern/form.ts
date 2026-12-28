/**
 * Tagesform und Formphasen. Die Tagesform (`form`, -10 bis 10) folgt den letzten Noten und verblasst schnell.
 * Eine Phase hält mehrere Wochen: In einem Formhoch gelingt einem Spieler alles, in einem Formtief wenig. Gute und schlechte Spiele machen eine Phase wahrscheinlicher,
 * der Rest ist Zufall. Alle Zahlen sind gewählt, nicht gemessen: Im Schnitt ist etwa jeder siebte Stammspieler in einem Hoch und jeder siebte in einem Tief.
 */
import { kader } from './aufstellung.ts';
import { plusTage } from './datum.ts';
import { staerke } from './staerke.ts';
import type { Spieler, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

/** Zuschlag oder Abzug auf alle Fähigkeiten im Spiel, in Stärkepunkten. */
export const formwert = (s: Spieler) => s.form * 0.3 + (s.phase?.kraft ?? 0);
export const formlage = (s: Spieler): 'hoch' | 'tief' | null => !s.phase ? null : s.phase.kraft > 0 ? 'hoch' : 'tief';

/** Chance je Woche bei normaler Tagesform */
const CHANCE = 0.03;
/** Attribut Nervenstärke: Wer die Ruhe behält, rutscht seltener in ein Tief. */
const NERVEN = 22;

/** Einmal je Woche: Phasen enden oder beginnen. Nur wer in dieser Saison schon regelmäßig spielt, kann eine Phase haben. */
export function formwoche(w: Welt) {
  const z = new Zufall(streuwert(`${w.saat}/${w.datum}/form`)), neu = new Set<string>();
  for (const s of Object.values(w.spieler)) {
    if (s.phase && (s.phase.bis <= w.datum || (s.verletzt && s.phase.kraft > 0))) delete s.phase;
    if (s.phase || s.verletzt || !s.verein || s.stat.sp + (s.pokal?.sp ?? 0) < 3) continue;
    const hoch = CHANCE * Math.exp(s.form * 0.2), tief = CHANCE * Math.exp(-s.form * 0.2 - (s.attr[NERVEN] - staerke(s)) * 0.015 - (s.zufrieden - 70) * 0.012), u = z.next();
    if (u >= hoch + tief) continue;
    s.phase = { kraft: Math.round((2.5 + z.next() * 3) * 10) / 10 * (u < hoch ? 1 : -1), seit: w.datum, bis: plusTage(w.datum, z.zahl(21, 56)) }; neu.add(s.id);
  }
  if (w.verein && neu.size) melde(w, neu);
}
/** Nach einem Spiel: Ein überragender Auftritt beendet ein Tief, ein völlig misslungener ein Hoch. */
export function nachEinsatz(s: Spieler, note: number) { if (s.phase && (s.phase.kraft < 0 ? note >= 8.2 : note <= 4.8)) delete s.phase; }

/** Der Co-Trainer meldet neue Phasen der wichtigeren Spieler, höchstens eine Nachricht je Woche. */
function melde(w: Welt, neu: Set<string>) {
  const k = kader(w, w.verein).sort((a, b) => staerke(b) - staerke(a)).slice(0, 16).filter(s => neu.has(s.id)), namen = (l: Spieler[]) => l.map(s => s.name).join(', ').replace(/, ([^,]*)$/, ' und $1');
  const hoch = k.filter(s => s.phase!.kraft > 0), tief = k.filter(s => s.phase!.kraft < 0); if (!k.length) return;
  const text = [hoch.length && `${namen(hoch)} ${hoch.length > 1 ? 'sind' : 'ist'} in Hochform. Das sollten wir nutzen.`, tief.length && `${namen(tief)} ${tief.length > 1 ? 'stecken' : 'steckt'} in einem Formtief. Mit einem richtig guten Spiel kann der Knoten platzen, bis dahin bringen andere vielleicht mehr.`].filter(Boolean).join(' ');
  nachricht(w, !tief.length ? 'Hochform im Training' : !hoch.length ? 'Sorgen um die Form' : 'Neues zur Form im Kader', text, false, 'Co-Trainer');
}
