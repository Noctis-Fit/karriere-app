/**
 * Spielsysteme der Jugendligen je Land, Stand Saison 2026/27. `belegt` heißt: Das System stammt aus Angaben des Verbands.
 * Alles andere ist eine einfache Runde jeder gegen jeden und wird in der App als vereinfacht gekennzeichnet.
 */
export type Jugendalter = 'U19' | 'U17';
/** Monat und Tag. Ab Juli gehört das Datum zum ersten, sonst zum zweiten Kalenderjahr der Saison. */
type Zeitraum = [von: string, bis: string];
export interface Jugendform {
  name: string; belegt: boolean; erste: Zeitraum; erstename?: string;
  /** Größe der Gruppen, wenn die Startdaten keine echte Einteilung enthalten. Mehrere Werte: Stufen von oben nach unten */
  groesse: number | number[];
  /** Gruppen sind Stufen. So viele Mannschaften tauschen am Saisonende zwischen der obersten Stufe und den übrigen */
  tausch?: number;
  /** Zweite Saisonhälfte: `je` Gruppenplatz und `beste` der nächsten Plätze spielen oben, der Rest unten weiter */
  zweite?: { zeit: Zeitraum; oben: string; unten: string; je: number; beste: number; gruppen: number; unterteilt: number };
  /** Niederlande: Im Frühjahr beginnt eine neue Runde, vorher tauschen je zwei Mannschaften zwischen den Stufen */
  halbjahre?: { zeit: Zeitraum; tausch: number; finale: string };
  /** Endrunde: `je` Mannschaften je Gruppe (nur die ersten `nur` Gruppen) und `beste` der nächsten Plätze */
  ko?: { je: number; beste?: number; nur?: number; daten: string[]; neutral?: boolean };
}
const LANG: Zeitraum = ['08-22', '05-15'];
const einfach = (name: string): Jugendform => ({ name, belegt: false, erste: LANG, groesse: 16 });

export const FORMEN: Record<string, Jugendform> = {
  'GER-U19': { name: 'U19 DFB-Nachwuchsliga', belegt: true, erste: ['08-09', '12-06'], erstename: 'Vorrunde', groesse: 8, zweite: { zeit: ['02-14', '04-25'], oben: 'Meisterrunde', unten: 'Hauptrunde', je: 2, beste: 6, gruppen: 4, unterteilt: 7 }, ko: { je: 4, daten: ['05-08', '05-15', '05-22', '05-30'] } },
  'GER-U17': { name: 'U17 DFB-Nachwuchsliga', belegt: true, erste: ['08-09', '12-06'], erstename: 'Vorrunde', groesse: 8, zweite: { zeit: ['02-07', '04-25'], oben: 'Meisterrunde', unten: 'Hauptrunde', je: 3, beste: 0, gruppen: 4, unterteilt: 7 }, ko: { je: 4, daten: ['05-08', '05-15', '05-22', '05-30'] } },
  'ENG-U19': { name: 'U18 Premier League', belegt: true, erste: ['08-15', '05-08'], groesse: 16, ko: { je: 1, daten: ['05-18'] } },
  'ENG-U17': einfach('U17-Runde England'),
  'ESP-U19': { name: 'División de Honor Juvenil', belegt: true, erste: ['08-29', '04-25'], groesse: 16, ko: { je: 1, beste: 1, daten: ['05-08', '05-22', '05-29'] } },
  'ESP-U17': einfach('U17-Runde Spanien'),
  'ITA-U19': { name: 'Campionato Primavera', belegt: true, erste: ['08-15', '05-09'], groesse: [20, 16, 16], tausch: 3, ko: { je: 6, nur: 1, daten: ['05-18', '05-24', '05-30'], neutral: true } },
  'ITA-U17': { name: 'Under 17 Serie A e B', belegt: false, erste: ['09-05', '05-02'], groesse: 14, ko: { je: 2, beste: 2, daten: ['05-16', '06-05', '06-12'] } },
  'FRA-U19': { name: 'Championnat National U19', belegt: true, erste: ['08-23', '05-09'], groesse: 14, ko: { je: 2, daten: ['05-23', '05-30', '06-06'] } },
  'FRA-U17': { name: 'Championnat National U17', belegt: true, erste: ['08-23', '05-09'], groesse: 14, ko: { je: 1, beste: 2, daten: ['05-23', '05-30', '06-05'] } },
  'NED-U19': { name: 'O19 Divisie', belegt: true, erste: ['08-22', '12-06'], erstename: 'Herbstrunde', groesse: [8, 8, 8, 8], halbjahre: { zeit: ['01-23', '05-17'], tausch: 2, finale: '05-29' } },
  'NED-U17': { name: 'O17 Divisie', belegt: false, erste: ['08-22', '12-06'], erstename: 'Herbstrunde', groesse: [8, 8, 8, 8], halbjahre: { zeit: ['01-23', '05-17'], tausch: 2, finale: '05-29' } },
  'POR-U19': { name: 'Campeonato Nacional Sub-19', belegt: true, erste: ['08-15', '01-24'], erstename: '1. Phase', groesse: 12, zweite: { zeit: ['01-30', '05-23'], oben: 'Meisterphase', unten: 'Klassenerhalt', je: 4, beste: 0, gruppen: 1, unterteilt: 2 } },
  'POR-U17': { name: 'Campeonato Nacional Sub-17', belegt: false, erste: ['08-15', '01-24'], erstename: '1. Phase', groesse: 12, zweite: { zeit: ['01-30', '05-23'], oben: 'Meisterphase', unten: 'Klassenerhalt', je: 4, beste: 0, gruppen: 1, unterteilt: 2 } },
  'AUT-U19': einfach('ÖFB-Jugendliga U18'), 'AUT-U17': einfach('ÖFB-Jugendliga U16'), 'SUI-U19': einfach('U19 Elite'), 'SUI-U17': einfach('U17 Elite'), 'TUR-U19': einfach('U19 Elit'), 'DEN-U19': einfach('U19 Ligaen'), 'SCO-U19': einfach('Scottish U18 League'), 'POL-U19': einfach('Centralna Liga Juniorów U19'), 'UKR-U19': einfach('Premjer-Liha U19'),
};
export const formVon = (land: string, alter: Jugendalter): Jugendform => FORMEN[`${land}-${alter}`] ?? einfach(`${alter}-Meisterschaft`);
/** Staffeln für Vereine, die in der echten höchsten Jugendliga ihres Landes nicht vertreten sind */
export const REGIONAL = (alter: Jugendalter): Jugendform => ({ ...einfach(`${alter}-Regionalstaffel`), groesse: 14 });

/** UEFA Youth League 2026/27: sechs Spieltage wie bei den Profis, dazu der Weg der Landesmeister mit Hin- und Rückspielen */
export const YOUTH_LEAGUE = {
  meisterweg: [['1. Runde', '09-16', '10-14'], ['2. Runde', '10-28', '11-04'], ['3. Runde', '11-25', '12-09']] as const,
  weiter: 22, ko: [['Sechzehntelfinale', '02-02'], ['Achtelfinale', '02-23'], ['Viertelfinale', '03-16'], ['Halbfinale', '04-16'], ['Finale', '04-19']] as const,
};
