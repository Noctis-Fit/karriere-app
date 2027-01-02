/** Feste Angaben zu den beiden Talkshows. Eigene Datei, damit Konten und Ansichten sie ohne Ringbezug lesen können. */
import type { Showname } from './typen.ts';
export const SHOWS: Record<Showname, { name: string; sender: string; gastgeber: string; farbe: string; kurz: string; reichweite: number; wann: string; bio: string; /** Nach so vielen Tagen kann man wieder anfragen */ pause: number }> = {
  graetsche: { name: 'Sonntagsgrätsche', sender: 'Krawallkanal', gastgeber: 'Henrik Tannert', farbe: '#e2571e', kurz: 'SG', reichweite: 1_300_000, wann: 'sonntags am Nachmittag im Krawallkanal', bio: 'Der Fußballtalk am Sonntag im Krawallkanal. Mit Floskelfrosch.', pause: 28 },
  sofa: { name: 'Sofakonferenz', sender: 'Zappelfilm', gastgeber: 'Knut Krawumm', farbe: '#7a3cff', kurz: 'SK', reichweite: 1_700_000, wann: 'jeden ersten Donnerstag im Monat live auf Zappelfilm', bio: 'Die Fußballshow mit Sofa, Publikum und viel zu lauter Musik.', pause: 56 },
};
export const SHOWNAMEN = Object.keys(SHOWS) as Showname[];
export const showVon = (name: string) => SHOWNAMEN.find(s => SHOWS[s].name === name);
export const gastgeberVon = (name: string) => SHOWNAMEN.find(s => SHOWS[s].gastgeber === name);
