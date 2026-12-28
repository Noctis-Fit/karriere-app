/**
 * Tagesform und Formphasen. Die Tagesform (`form`, -10 bis 10) folgt den letzten Noten und verblasst schnell.
 * Eine Phase hält länger: In einem Formhoch gelingt einem Spieler alles, in einem Formtief wenig. Gute und schlechte Spiele machen eine Phase wahrscheinlicher,
 * der Rest ist Zufall. Jeder Spieler hat eine eigene Veranlagung, wie oft, wie lange und wie heftig er schwankt, und jede Phase fällt wieder anders aus:
 * von einer Woche bis zu vielen Monaten. Ganz selten findet ein Spieler aus einem Tief nicht mehr heraus. Alle Zahlen sind gewählt, nicht gemessen.
 */
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen } from './datum.ts';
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

/** Anteil der Formtiefs, aus denen es keinen Weg zurück gibt. Das trifft in einer Liga mit 18 Vereinen ein bis zwei Spieler im Jahr. */
const OHNE_WIEDERKEHR = 0.005;
const NIE = '9999-12-31';
export const dauerhaft = (s: Spieler) => s.phase?.bis === NIE;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Veranlagung eines Spielers, sein ganzes Leben lang gleich: 1 ist üblich, darunter ist er beständiger, darüber launischer. */
export function veranlagung(w: Welt, s: Spieler) {
  const z = new Zufall(streuwert(`${w.saat}/${s.id}/veranlagung`)); return { oft: Math.exp(z.normal() * 0.4), lang: Math.exp(z.normal() * 0.4), heftig: Math.exp(z.normal() * 0.2) };
}
/** Einmal je Woche: Phasen enden oder beginnen. Eine neue Phase bekommt nur, wer in dieser Saison schon regelmäßig spielt. */
export function formwoche(w: Welt) {
  const z = new Zufall(streuwert(`${w.saat}/${w.datum}/form`)), neu = new Set<string>();
  for (const s of Object.values(w.spieler)) {
    if (s.phase && (s.phase.bis <= w.datum || (s.verletzt && s.phase.kraft > 0))) delete s.phase;
    if (dauerhaft(s) && s.verein === w.verein && w.verein) { const tage = tageZwischen(s.phase!.seit, w.datum); if (tage >= 182 && tage < 189) nachricht(w, `Sorgen um ${s.name}`, `${s.name} steckt seit einem halben Jahr im Formtief. Wir haben alles versucht und glauben nicht mehr, dass ${s.name} zur alten Form zurückfindet.`, true, 'Co-Trainer'); }
    if (s.phase || s.verletzt || !s.verein || (s.absturz && !s.absturz.ende) || s.stat.sp + (s.pokal?.sp ?? 0) < 3) continue;
    const v = veranlagung(w, s), hoch = CHANCE * v.oft * Math.exp(s.form * 0.2), tief = CHANCE * v.oft * Math.exp(-s.form * 0.2 - (s.attr[NERVEN] - staerke(s)) * 0.015 - (s.zufrieden - 70) * 0.012), u = z.next();
    if (u >= hoch + tief) continue;
    const kraft = klemme(3.8 * v.heftig * Math.exp(z.normal() * 0.3), 1.5, 7), tage = Math.round(klemme(28 * v.lang * Math.exp(z.normal() * 0.6), 7, 300));
    s.phase = { kraft: Math.round(kraft * 10) / 10 * (u < hoch ? 1 : -1), seit: w.datum, bis: u >= hoch && z.chance(OHNE_WIEDERKEHR) ? NIE : plusTage(w.datum, tage) }; neu.add(s.id);
  }
  if (w.verein && neu.size) melde(w, neu);
}
/** Nach einem Spiel: Ein überragender Auftritt halbiert den Rest eines Tiefs, ein völlig misslungener den eines Hochs. Die letzte Woche endet dabei sofort. */
export function nachEinsatz(s: Spieler, note: number, datum: string) {
  if (!s.phase || dauerhaft(s) || (s.phase.kraft < 0 ? note < 8.2 : note > 4.8)) return;
  const rest = tageZwischen(datum, s.phase.bis); if (rest <= 7) delete s.phase; else s.phase.bis = plusTage(datum, Math.floor(rest / 2));
}

/** Der Co-Trainer meldet neue Phasen der wichtigeren Spieler, höchstens eine Nachricht je Woche. */
function melde(w: Welt, neu: Set<string>) {
  const k = kader(w, w.verein).sort((a, b) => staerke(b) - staerke(a)).slice(0, 16).filter(s => neu.has(s.id)), namen = (l: Spieler[]) => l.map(s => s.name).join(', ').replace(/, ([^,]*)$/, ' und $1');
  const hoch = k.filter(s => s.phase!.kraft > 0), tief = k.filter(s => s.phase!.kraft < 0); if (!k.length) return;
  const text = [hoch.length && `${namen(hoch)} ${hoch.length > 1 ? 'sind' : 'ist'} in Hochform. Das sollten wir nutzen.`, tief.length && `${namen(tief)} ${tief.length > 1 ? 'stecken' : 'steckt'} in einem Formtief. Wie lange das dauert, ist bei jedem anders. Ein richtig gutes Spiel hilft.`].filter(Boolean).join(' ');
  nachricht(w, !tief.length ? 'Hochform im Training' : !hoch.length ? 'Sorgen um die Form' : 'Neues zur Form im Kader', text, false, 'Co-Trainer');
}
