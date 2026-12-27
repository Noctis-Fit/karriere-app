import { alter } from './datum.ts';
import { rohwert } from './staerke.ts';
import type { Spieler } from './typen.ts';
import type { Zufall } from './zufall.ts';

/** Zwei Nachkommastellen genügen und halten die Spielstände klein. */
const begrenze = (x: number) => Math.round(Math.max(5, Math.min(99, x)) * 100) / 100;
/** Monatliche Entwicklung. Spielzeit und Form helfen, Potenzial ist eine Grenze und keine Garantie. */
export function entwickle(s: Spieler, datum: string, z: Zufall, training = 1) {
  const a = alter(s.geb, datum), jetzt = rohwert(s.attr, s.pos), tw = s.pos === 'TW' ? 3 : 0;
  if (a < 27 + tw && jetzt < s.pot) {
    const einsatz = Math.min(1, (s.stat.min + (s.pokal?.min ?? 0)) / 1500), tempo = a < 21 ? 0.034 : a < 24 ? 0.027 : 0.016;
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
