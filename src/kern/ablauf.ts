/** Regeln für den Ablauf eines Spiels je Wettbewerb und Runde: Entscheidung bei Gleichstand, Verlängerung, Elfmeterschießen, VAR. */
import type { Spiel, Welt } from './typen.ts';

export interface Ablauf {
  /** Bei Gleichstand (mit Hinspiel) muss ein Sieger feststehen. */ entscheidung: boolean;
  verlaengerung: boolean; elfmeter: boolean; var: boolean;
  /** Faktor für die Güte der Chancen. In der Jugend fallen mehr Tore als bei gleich starken Erwachsenen. */ tore?: number;
}
/** Unterste Liga eines Landes mit Video-Assistent, Saison 2026/27. Länder ohne Eintrag spielen ohne VAR. */
const VAR_LIGA: Record<string, number> = { GER: 2, ENG: 1, ESP: 2, ITA: 2, FRA: 1, NED: 1, POR: 1, BEL: 1, AUT: 1, SUI: 1, GRE: 1, KSA: 1,
  // Nach allgemeinem Kenntnisstand, nicht einzeln für 2026/27 belegt. Schweden und Irland spielen ohne VAR.
  TUR: 1, POL: 1, CZE: 1, CRO: 1, SRB: 1, ROU: 1, RUS: 1, UKR: 1, DEN: 1, NOR: 1, ISR: 1, CYP: 1, HUN: 1, BUL: 1, SVK: 1, SVN: 1, SCO: 1 };
/**
 * Ab so vielen verbliebenen Vereinen gibt es im Landespokal den VAR. Belegt für 2026/27 oder die Vorsaison: Deutschland (2. Runde),
 * England (5. Runde), Spanien, Niederlande, Belgien und Portugal (Achtelfinale), Italien (von Beginn an), Frankreich (Viertelfinale).
 * Geschätzt, weil keine Quelle zu finden war: Österreich, Schweiz, Griechenland, Saudi-Arabien.
 */
const VAR_POKAL: Record<string, number> = { GER: 32, ENG: 16, ESP: 16, ITA: 64, FRA: 8, NED: 16, POR: 16, BEL: 16, AUT: 8, SUI: 8, GRE: 8, KSA: 16 };
/** Pokale ohne Verlängerung in frühen Runden: Erst ab so vielen verbliebenen Vereinen wird verlängert, sonst folgt sofort das Elfmeterschießen. */
const VERLAENGERUNG_AB: Record<string, number> = { ITA: 4, GRE: 4, FRA: 2 };

const plaetze = (s: Spiel) => { const r = s.runde ?? ''; return r.startsWith('Finale') ? 2 : r.startsWith('Halbfinale') ? 4 : r.startsWith('Viertelfinale') ? 8 : r.startsWith('Achtelfinale') ? 16 : r.startsWith('1.') ? 64 : 32; };

export function ablaufVon(w: Welt, s: Spiel): Ablauf {
  const rel = s.liga.startsWith('rel-'), entscheidung = (!!s.paar || rel) && s.tag === 2, a: Ablauf = { entscheidung, verlaengerung: entscheidung, elfmeter: entscheidung && !s.vorteil, var: false };
  if (rel) {
    const land = w.ligen.find(l => `rel-${l.id}` === s.liga)?.land ?? '';
    // In England gibt es den VAR nur im Finale der Aufstiegsspiele, in Frankreich nur in der Relegation gegen den Erstligisten.
    a.var = land === 'ENG' || land === 'FRA' ? s.paar === 'F' : (VAR_LIGA[land] ?? 0) > 0;
    // Italien: Nur die erste Runde wird verlängert, danach kommt bei Gleichstand direkt der besser platzierte Verein weiter.
    if (s.vorteil && land === 'ITA' && s.paar !== 'A' && s.paar !== 'B') a.entscheidung = a.verlaengerung = false;
  } else if (s.liga.startsWith('pokal-nat')) {
    const land = s.liga.slice(9), n = plaetze(s); a.var = n <= (VAR_POKAL[land] ?? 0); a.verlaengerung &&= n <= (VERLAENGERUNG_AB[land] ?? 64);
  } else if (s.liga.startsWith('pokal-sup')) { const land = s.liga.slice(9); a.var = land === 'UEFA' || (VAR_LIGA[land] ?? 0) > 0; }
  else if (/^(pokal-(cl|el|ecl)$|turnier-)/.test(s.liga)) a.var = true;
  else { const l = w.ligen.find(x => x.id === s.liga); a.var = !!l && l.stufe <= (VAR_LIGA[l.land] ?? 0); }
  if (s.ohneVerlaengerung) a.verlaengerung = false;
  if (s.ablauf?.entscheidung && !a.entscheidung) a.entscheidung = a.verlaengerung = a.elfmeter = true;
  return { ...a, ...s.ablauf };
}
