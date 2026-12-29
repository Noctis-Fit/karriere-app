/** Angaben zum eigenen Spieler am Karrierebeginn. Eigene Datei, damit die Oberfläche nicht den ganzen Spielkern lädt. */
import type { Aussehen, Pos } from './typen.ts';

export type Talent = 'solide' | 'gross' | 'ausnahme';
/** Wen der Nutzer spielt: einen neuen Spieler oder einen, den es im Verein schon gibt */
export type Spielerwahl = { art: 'neu'; name: string; pos: Pos; nat: string; alter: number; cm: number; stil?: string; talent: Talent; aussehen?: Aussehen } | { art: 'echt'; name: string };
export const ALTER: [number, number] = [17, 30], GROESSE: [number, number] = [160, 205];
export const TALENTE: Record<Talent, { name: string; text: string }> = {
  solide: { name: 'Solide', text: 'Du kannst Stammspieler auf dem Niveau deines Vereins werden.' }, gross: { name: 'Großes Talent', text: 'Mit guter Arbeit reicht es für einen deutlich stärkeren Verein.' }, ausnahme: { name: 'Ausnahmetalent', text: 'Du kannst einer der Besten der Welt werden. Der Weg dorthin dauert Jahre.' },
};
