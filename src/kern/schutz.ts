import { alter } from './datum.ts';
import type { Spieler, Welt } from './typen.ts';
/** Echte Minderjährige kommen im Medienteil nie in Gerüchten, Kritik, Streit oder Disziplinfragen vor. Ist das Alter nur geschätzt, gilt das bis 21, weil der Spieler jünger sein kann. */
export const geschuetzt = (w: Welt, s: Spieler) => s.herkunft.staerke !== 'erzeugt' && alter(s.geb, w.datum) < (s.herkunft.geb === 'geschätzt' ? 22 : 18);
