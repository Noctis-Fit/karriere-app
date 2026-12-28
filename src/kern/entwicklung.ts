import { alter } from './datum.ts';
import { rohwert } from './staerke.ts';
import type { Spieler, Welt } from './typen.ts';
import type { Zufall } from './zufall.ts';

/** Zwei Nachkommastellen genügen und halten die Spielstände klein. */
const begrenze = (x: number) => Math.round(Math.max(5, Math.min(99, x)) * 100) / 100;
/** Monatliche Entwicklung. Spielzeit und Form helfen, Potenzial ist eine Grenze und keine Garantie. */
export function entwickle(s: Spieler, datum: string, z: Zufall, training = 1) {
  const a = alter(s.geb, datum), jetzt = rohwert(s.attr, s.pos), tw = s.pos === 'TW' ? 3 : 0;
  if (a < (s.durchbruch || s.absturz?.comeback ? 30 : 27 + tw) && jetzt < s.pot) {
    const einsatz = Math.min(1, (s.stat.min + (s.pokal?.min ?? 0)) / 1500), tempo = s.durchbruch ? 0.04 : a < 21 ? 0.034 : a < 24 ? 0.027 : 0.016;
    const plus = (s.pot - jetzt) * tempo * (0.35 + 0.9 * einsatz) * training * Math.max(-0.4, 1 + z.normal() * 0.7);
    for (let i = 0; i < s.attr.length; i++) if (s.attr[i] > 25) s.attr[i] = begrenze(s.attr[i] + plus * (0.7 + z.next() * 0.6));
  } else if (a >= 30 + tw) {
    const d = (a - 29 - tw) * 0.035;
    for (let i = 0; i < s.attr.length; i++) {
      if (i >= 8 && i < 14) s.attr[i] = begrenze(s.attr[i] - d * (1.1 + z.next()));       // Athletik lässt zuerst nach
      else if (i >= 14 && i < 23) s.attr[i] = begrenze(s.attr[i] + (a < 34 ? 0.06 : 0) * z.next()); // Erfahrung wächst noch
      else if (s.attr[i] > 25) s.attr[i] = begrenze(s.attr[i] - d * 0.55 * z.next());
    }
  }
}

/** Chance je Saison für einen starken Stammspieler. Bei rund 2.500 Kandidaten gelingt der Sprung nur einer Handvoll. */
const CHANCE = 0.007;
/**
 * Spätstarter wie Deniz Undav oder Luca Sirch: Wer mit 19 bis 25 Jahren in einer unteren Liga Stammspieler ist und überdurchschnittlich
 * spielt, kann sehr selten doch noch den Weg nach oben schaffen. Aufgerufen am Saisonende, bevor die Statistik neu beginnt.
 */
export function spaetstarter(w: Welt, z: Zufall): Spieler[] {
  const unten = new Set(w.ligen.filter(l => l.stufe > 2).flatMap(l => l.vereine)), neu: Spieler[] = [];
  for (const s of Object.values(w.spieler)) {
    if (!s.verein || !unten.has(s.verein) || s.durchbruch || s.stat.sp < 18 || s.stat.min < 1200 || s.stat.note / s.stat.sp < 6.8) continue;
    const a = alter(s.geb, w.datum); if (a < 19 || a > 25 || !z.chance(CHANCE)) continue;
    const ziel = 71 + z.next() * z.next() * 17; if (ziel < s.pot + 3) continue;
    s.pot = Math.round(ziel * 10) / 10; s.durchbruch = w.saison; neu.push(s);
  }
  return neu;
}
