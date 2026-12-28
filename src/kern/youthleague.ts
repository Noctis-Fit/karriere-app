/**
 * Kader für die UEFA Youth League: die Besten aus U19 und U21, dazu Spieler der ersten Mannschaft, die alt genug spielen dürfen und in der Champions League nicht beginnen.
 * Regeln 2026/27 laut UEFA (Artikel 28 und 29): geboren ab dem 1. Januar 2008, dazu höchstens drei Spieler des Jahrgangs 2007 je Spiel.
 * Wer in dieser Saison schon dreimal im Europapokal der Profis gespielt hat, darf nicht mehr mitmachen. Auf der Bank der ersten Mannschaft darf er sitzen.
 */
import { besteElf, einsatzbereit, kader } from './aufstellung.ts';
import { staerke } from './staerke.ts';
import type { Spieler, Welt } from './typen.ts';
import { partner } from './zweite.ts';

export const AELTERE = 3, EINSAETZE = 3;
/** Spielberechtigte aus erster und zweiter Mannschaft, die Stärksten zuerst */
export function verstaerkung(w: Welt, verein: string): Spieler[] {
  const v = w.vereine[verein]; if (!v) return []; const k = kader(w, verein), zwei = partner(w, verein), gebraucht = new Set(v.taktik.auto || verein !== w.verein ? besteElf(k, v.taktik.formation).elf : v.taktik.elf);
  const jahr = (s: Spieler) => +s.geb.slice(0, 4), l = [...k.filter(s => !gebraucht.has(s.id)), ...(zwei && !v.hauptverein ? kader(w, zwei) : [])].filter(s => jahr(s) >= w.saison - 19 && !s.leiheAn && einsatzbereit(s) && (s.europa ?? 0) < EINSAETZE).sort((a, b) => staerke(b) - staerke(a));
  let alt = 0; return l.filter(s => jahr(s) > w.saison - 19 || ++alt <= AELTERE);
}
