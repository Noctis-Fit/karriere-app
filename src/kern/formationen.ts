import type { Pos } from './typen.ts';
/** x: 0 = eigenes Tor, 1 = gegnerisches Tor. y: 0 = links, 1 = rechts (Blick nach vorn). */
export interface Platz { pos: Pos; x: number; y: number }
const p = (pos: Pos, x: number, y: number): Platz => ({ pos, x, y });
const TW = p('TW', 0.04, 0.5);
const VIERER = [p('LV', 0.25, 0.1), p('IV', 0.2, 0.37), p('IV', 0.2, 0.63), p('RV', 0.25, 0.9)];
const DREIER = [p('IV', 0.2, 0.25), p('IV', 0.18, 0.5), p('IV', 0.2, 0.75)];
export const FORMATIONEN: Record<string, Platz[]> = {
  '4-2-3-1': [TW, ...VIERER, p('DM', 0.4, 0.36), p('DM', 0.4, 0.64), p('LA', 0.65, 0.14), p('OM', 0.62, 0.5), p('RA', 0.65, 0.86), p('ST', 0.8, 0.5)],
  '4-3-3': [TW, ...VIERER, p('DM', 0.38, 0.5), p('ZM', 0.5, 0.3), p('ZM', 0.5, 0.7), p('LA', 0.72, 0.13), p('ST', 0.8, 0.5), p('RA', 0.72, 0.87)],
  '4-4-2': [TW, ...VIERER, p('LA', 0.52, 0.12), p('ZM', 0.45, 0.37), p('ZM', 0.45, 0.63), p('RA', 0.52, 0.88), p('ST', 0.76, 0.38), p('ST', 0.76, 0.62)],
  '4-1-4-1': [TW, ...VIERER, p('DM', 0.36, 0.5), p('LA', 0.58, 0.12), p('ZM', 0.52, 0.37), p('ZM', 0.52, 0.63), p('RA', 0.58, 0.88), p('ST', 0.8, 0.5)],
  '4-3-1-2': [TW, ...VIERER, p('ZM', 0.45, 0.25), p('DM', 0.38, 0.5), p('ZM', 0.45, 0.75), p('OM', 0.62, 0.5), p('ST', 0.78, 0.36), p('ST', 0.78, 0.64)],
  '4-2-2-2': [TW, ...VIERER, p('DM', 0.4, 0.36), p('DM', 0.4, 0.64), p('OM', 0.62, 0.22), p('OM', 0.62, 0.78), p('ST', 0.78, 0.38), p('ST', 0.78, 0.62)],
  '3-4-3': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.43, 0.38), p('ZM', 0.43, 0.62), p('RV', 0.46, 0.91), p('LA', 0.7, 0.2), p('ST', 0.8, 0.5), p('RA', 0.7, 0.8)],
  '3-5-2': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.46, 0.33), p('DM', 0.38, 0.5), p('ZM', 0.46, 0.67), p('RV', 0.46, 0.91), p('ST', 0.77, 0.38), p('ST', 0.77, 0.62)],
};
