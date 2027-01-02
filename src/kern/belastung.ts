/**
 * Belastung und Verletzungsrisiko eines Spielers. Jedes Spiel erhöht die Belastung, nach zehn Tagen ist davon noch ein gutes Drittel übrig.
 * Ein Spiel je Woche ergibt etwa 2, zwei Spiele je Woche etwa 3,4. Die Zahlen sind gewählt, die Richtung ist belegt: Enge Spielpläne erhöhen das Risiko.
 */
import { tageZwischen } from './datum.ts';
import type { Spieler } from './typen.ts';

const NULLTAG = '2026-01-01', klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export function belastung(s: Spieler, datum: string): number { return s.last ? s.last[0] * Math.exp(-Math.max(0, tageZwischen(NULLTAG, datum) - s.last[1]) / 10) : 0; }
export function belaste(s: Spieler, minuten: number, datum: string) { s.last = [Math.round((belastung(s, datum) + minuten / 90) * 100) / 100, tageZwischen(NULLTAG, datum)]; }
/** Ob eine frühere Verletzung noch nachwirkt */
export const anfaellig = (s: Spieler, datum: string) => s.anfaellig && s.anfaellig.bis > datum ? s.anfaellig : null;
/** Faktor für das Verletzungsrisiko: 1 ist ein frischer Spieler mit einem Spiel je Woche. */
export function risiko(s: Spieler, datum: string, fit = s.fit): number {
  const a = anfaellig(s, datum); return klemme(0.8 + belastung(s, datum) * 0.1, 0.8, 1.45) * klemme(1 + (88 - fit) / 60, 0.85, 1.9) * (a ? 1 + a.k * 3 : 1);
}
/** Wählt bei einer Verletzung den Spieler und entscheidet, ob es dazu kommt. Ausgeruhte Mannschaften verletzen sich dadurch seltener. */
export const trifft = (z: { chance(p: number): boolean }, s: Spieler, datum: string, fit: number) => z.chance(risiko(s, datum, fit) / 2.4);
export const DICHTE = 1.9;
