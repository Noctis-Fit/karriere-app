/** Gemeinsamer Aufbau aller Casinospiele. Ein Spiel rechnet nur mit Zufall und Einsatz, das Geld bucht `index.ts`. */
import type { Zufall } from '../zufall.ts';
export { cent } from '../privat.ts';
/** Zustand einer angefangenen Runde. Er liegt im Spielstand und enthält auch verdeckte Karten, die Oberfläche bekommt nur `sicht`. */
export interface Tisch { [feld: string]: any }
export interface Runde { /** Fehlt, wenn die Runde zu Ende ist */ tisch?: Tisch; /** Was dieser Zug kostet */ einsatz: number; /** Auszahlung mit zurückgegebenem Einsatz */ gewinn: number; sicht: any }
export interface Casinospiel { start(z: Zufall, einsatz: number, wahl?: unknown): Runde; zug?(z: Zufall, t: Tisch, was: string, wahl?: unknown): Runde; sicht?(t: Tisch): any }
export function fehler(text = 'Dieser Zug ist gerade nicht möglich.'): never { throw new Error(text); }
