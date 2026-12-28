/** Feste Angaben zu den beiden Talkshows. Eigene Datei, damit Konten und Ansichten sie ohne Ringbezug lesen können. */
import type { Showname } from './typen.ts';
export const SHOWS: Record<Showname, { name: string; sender: string; gastgeber: string; farbe: string; kurz: string; reichweite: number; wann: string; bio: string; /** Nach so vielen Tagen kann man wieder anfragen */ pause: number }> = {
  triplepass: { name: 'Triplepass', sender: 'Mord1', gastgeber: 'Florian Kaiser', farbe: '#e2571e', kurz: '3P', reichweite: 1_300_000, wann: 'sonntags um 11 Uhr auf Mord1', bio: 'Der Fußballtalk am Sonntag auf Mord1. Mit Phrasenfrosch.', pause: 28 },
  atsiski: { name: 'atsiski by gamersis', sender: 'Tik Trak', gastgeber: 'Gamersis', farbe: '#7a3cff', kurz: 'AT', reichweite: 1_700_000, wann: 'jeden ersten Donnerstag im Monat live auf Tik Trak', bio: 'Die Fußballshow mit Sofa, Publikum und viel zu lauter Musik.', pause: 56 },
};
export const SHOWNAMEN = Object.keys(SHOWS) as Showname[];
export const showVon = (name: string) => SHOWNAMEN.find(s => SHOWS[s].name === name);
export const gastgeberVon = (name: string) => SHOWNAMEN.find(s => SHOWS[s].gastgeber === name);
