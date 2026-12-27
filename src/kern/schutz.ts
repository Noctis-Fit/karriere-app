import { alter } from './datum.ts';
import type { Spieler, Welt } from './typen.ts';
/** Echte Minderjährige kommen im Medienteil nie in Gerüchten, Kritik, Streit oder Disziplinfragen vor. */
export const geschuetzt = (w: Welt, s: Spieler) => s.herkunft.staerke !== 'erzeugt' && alter(s.geb, w.datum) < 18;
