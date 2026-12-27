/**
 * Kalender, Spielorte und Turnierbäume der Nationalturniere (Quelle: Artikel der Wikipedia zu den einzelnen Ausgaben, Stand Dezember 2026).
 * Was noch nicht vergeben oder terminiert ist, trägt `offen` und ist eine Annahme.
 */
import type { Konf, TabellenZeile, Turnierart } from './typen.ts';

/** [Nummer, Heim, Gast, Tage vor dem Finale]. `1A` ist der Sieger der Gruppe A, `3ABC` ein Gruppendritter aus A, B oder C, `W73` der Sieger und `L73` der Verlierer von Spiel 73. */
export type Ansetzung = [nr: number, h: string, a: string, vorher: number];
export interface Format {
  gruppen: number; groesse: number; /** Beginn und Länge der drei oder vier Spieltage in Tagen */ tage: [number, number][];
  runden: { name: string; spiele: Ansetzung[] }[];
}
const F48: Format = {
  gruppen: 12, groesse: 4, tage: [[0, 7], [7, 6], [13, 4]], runden: [
    { name: 'Sechzehntelfinale', spiele: [[73, '2A', '2B', 21], [74, '1E', '3ABCDF', 20], [75, '1F', '2C', 20], [76, '1C', '2F', 20], [77, '1I', '3CDFGH', 19], [78, '2E', '2I', 19], [79, '1A', '3CEFHI', 19], [80, '1L', '3EHIJK', 18], [81, '1D', '3BEFIJ', 18], [82, '1G', '3AEHIJ', 18], [83, '2K', '2L', 17], [84, '1H', '2J', 17], [85, '1B', '3EFGIJ', 17], [86, '1J', '2H', 16], [87, '1K', '3DEIJL', 16], [88, '2D', '2G', 16]] },
    { name: 'Achtelfinale', spiele: [[89, 'W74', 'W77', 15], [90, 'W73', 'W75', 15], [91, 'W76', 'W78', 14], [92, 'W79', 'W80', 14], [93, 'W83', 'W84', 13], [94, 'W81', 'W82', 13], [95, 'W86', 'W88', 12], [96, 'W85', 'W87', 12]] },
    { name: 'Viertelfinale', spiele: [[97, 'W89', 'W90', 10], [98, 'W93', 'W94', 9], [99, 'W91', 'W92', 8], [100, 'W95', 'W96', 8]] },
    { name: 'Halbfinale', spiele: [[101, 'W97', 'W98', 5], [102, 'W99', 'W100', 4]] },
    { name: 'Spiel um Platz 3', spiele: [[103, 'L101', 'L102', 1]] }, { name: 'Finale', spiele: [[104, 'W101', 'W102', 0]] }],
};
const F24_TAGE: [number, number][] = [[0, 4], [4, 5], [9, 4]];
/** Baum von Asienmeisterschaft und Afrika-Cup */
const F24: Format = {
  gruppen: 6, groesse: 4, tage: F24_TAGE, runden: [
    { name: 'Achtelfinale', spiele: [[37, '2A', '2C', 15], [38, '1B', '3ACD', 15], [39, '1D', '3BEF', 14], [40, '1A', '3CDE', 14], [41, '1F', '2E', 13], [42, '2B', '2F', 13], [43, '1E', '2D', 12], [44, '1C', '3ABF', 12]] },
    { name: 'Viertelfinale', spiele: [[45, 'W38', 'W41', 9], [46, 'W37', 'W39', 9], [47, 'W44', 'W43', 8], [48, 'W40', 'W42', 8]] },
    { name: 'Halbfinale', spiele: [[49, 'W46', 'W45', 5], [50, 'W47', 'W48', 4]] }, { name: 'Finale', spiele: [[51, 'W49', 'W50', 0]] }],
};
const EM: Format = {
  gruppen: 6, groesse: 4, tage: F24_TAGE, runden: [
    { name: 'Achtelfinale', spiele: [[37, '1A', '2C', 15], [38, '2A', '2B', 15], [39, '1B', '3ADEF', 14], [40, '1C', '3DEF', 14], [41, '1F', '3ABC', 13], [42, '2D', '2E', 13], [43, '1E', '3ABCD', 12], [44, '1D', '2F', 12]] },
    { name: 'Viertelfinale', spiele: [[45, 'W39', 'W37', 9], [46, 'W41', 'W42', 9], [47, 'W43', 'W44', 8], [48, 'W40', 'W38', 8]] },
    { name: 'Halbfinale', spiele: [[49, 'W45', 'W46', 5], [50, 'W47', 'W48', 4]] }, { name: 'Finale', spiele: [[51, 'W49', 'W50', 0]] }],
};
const PLATZ3: { name: string; spiele: Ansetzung[] } = { name: 'Spiel um Platz 3', spiele: [[52, 'L49', 'L50', 1]] };
const mitPlatz3 = (f: Format): Format => ({ ...f, runden: [...f.runden.slice(0, -1), PLATZ3, f.runden.at(-1)!] });
const COPA: Format = {
  gruppen: 4, groesse: 4, tage: [[0, 4], [5, 4], [10, 4]], runden: [
    { name: 'Viertelfinale', spiele: [[25, '1A', '2B', 10], [26, '1B', '2A', 9], [27, '1C', '2D', 9], [28, '1D', '2C', 8]] }, { name: 'Halbfinale', spiele: [[29, 'W25', 'W26', 5], [30, 'W27', 'W28', 4]] },
    { name: 'Spiel um Platz 3', spiele: [[31, 'L29', 'L30', 1]] }, { name: 'Finale', spiele: [[32, 'W29', 'W30', 0]] }],
};
/** Zwei Achtergruppen mit je vier Spielen gegen einen Gegner aus jedem Lostopf */
const GOLD: Format = {
  gruppen: 2, groesse: 8, tage: [[0, 3], [4, 3], [8, 3], [12, 2]], runden: [
    { name: 'Viertelfinale', spiele: [[33, '1A', '4B', 8], [34, '2B', '3A', 8], [35, '1B', '4A', 7], [36, '2A', '3B', 7]] }, { name: 'Halbfinale', spiele: [[37, 'W33', 'W34', 4], [38, 'W35', 'W36', 3]] }, { name: 'Finale', spiele: [[39, 'W37', 'W38', 0]] }],
};

export interface Wettkampf {
  name: string; format: Format; konf?: Konf;
  /** Spiele mit Verlängerung. In Amerika gibt es sie nur im Finale. */ verlaengerung: 'immer' | 'finale';
  erstes: number; /** Jahre bis zur nächsten Ausgabe */ takt: number;
}
export const WETTKAMPF: Record<Turnierart, Wettkampf> = {
  wm: { name: 'Weltmeisterschaft', format: F48, verlaengerung: 'immer', erstes: 2030, takt: 4 },
  em: { name: 'Europameisterschaft', format: EM, konf: 'UEFA', verlaengerung: 'immer', erstes: 2028, takt: 4 },
  afrika: { name: 'Afrika-Cup', format: mitPlatz3(F24), konf: 'CAF', verlaengerung: 'immer', erstes: 2031, takt: 2 },
  copa: { name: 'Copa América', format: COPA, konf: 'CONMEBOL', verlaengerung: 'finale', erstes: 2028, takt: 4 },
  asien: { name: 'Asienmeisterschaft', format: F24, konf: 'AFC', verlaengerung: 'immer', erstes: 2032, takt: 4 },
  gold: { name: 'Gold Cup', format: GOLD, konf: 'CONCACAF', verlaengerung: 'finale', erstes: 2027, takt: 2 },
};
/** Feste Plätze: `sicher` ist qualifiziert, aus jedem Topf in `lose` kommen `n` weitere dazu. */
export interface Ausgabe { art: Turnierart; jahr: number; beginn: string; ende: string; ort: string; gastgeber: string[]; offen?: boolean; endspielort?: string; sicher?: string[]; lose?: { n: number; aus: string[] }[]; gruppen?: string[][] }
const FEST: Ausgabe[] = [
  { art: 'gold', jahr: 2027, beginn: '2027-06-17', ende: '2027-07-11', ort: 'USA und Kanada', gastgeber: ['USA', 'CAN'], endspielort: 'AT&T Stadium, Arlington', sicher: ['KSA', 'PAN', 'CUB', 'GUY', 'CAN', 'LCA', 'VIN', 'USA', 'MEX'], lose: [['ARU', 'JAM'], ['PUR', 'CRC'], ['NCA', 'HAI'], ['GUF', 'HON'], ['DOM', 'GUA'], ['SLV', 'CUW'], ['TRI', 'SUR']].map(aus => ({ n: 1, aus })) },
  { art: 'afrika', jahr: 2027, beginn: '2027-06-19', ende: '2027-07-17', ort: 'Kenia, Tansania und Uganda', gastgeber: ['KEN', 'TAN', 'UGA'], sicher: ['KEN', 'TAN', 'UGA', 'SEN', 'MLI', 'CMR', 'BEN', 'BFA', 'MAR'],
    lose: [[1, 'GAB', 'NIG', 'LES'], [2, 'EGY', 'ANG', 'MWI', 'SSD'], [2, 'CIV', 'GHA', 'GAM', 'SOM'], [1, 'RSA', 'GUI', 'ERI'], [2, 'COD', 'EQG', 'SLE', 'ZIM'], [1, 'COM', 'NAM', 'CGO'], [1, 'TUN', 'LBY', 'BOT'], [2, 'ALG', 'ZAM', 'TOG', 'BDI'], [1, 'MOZ', 'SDN', 'ETH'], [1, 'CPV', 'RWA', 'LBR'], [1, 'NGA', 'MAD', 'GNB']].map(([n, ...aus]) => ({ n: n as number, aus: aus as string[] })) },
  { art: 'asien', jahr: 2027, beginn: '2027-12-23', ende: '2028-01-21', ort: 'Saudi-Arabien', gastgeber: ['KSA'], endspielort: 'King Fahd Sports City, Riad',
    gruppen: [['KSA', 'KUW', 'OMA', 'PLE'], ['UZB', 'BHR', 'PRK', 'JOR'], ['IRN', 'SYR', 'KGZ', 'CHN'], ['AUS', 'TJK', 'IRQ', 'SGP'], ['KOR', 'UAE', 'VIE', 'YEM'], ['JPN', 'QAT', 'THA', 'IDN']] },
  { art: 'em', jahr: 2028, beginn: '2028-06-09', ende: '2028-07-09', ort: 'England, Irland, Schottland und Wales', gastgeber: ['ENG', 'IRL', 'SCO', 'WAL'], endspielort: 'Wembley-Stadion, London' },
  { art: 'copa', jahr: 2028, beginn: '2028-06-09', ende: '2028-07-09', ort: 'USA', gastgeber: ['USA'] },
  { art: 'afrika', jahr: 2028, beginn: '2028-06-17', ende: '2028-07-15', ort: 'Gastgeber noch offen', gastgeber: [], offen: true },
  { art: 'wm', jahr: 2030, beginn: '2030-06-13', ende: '2030-07-21', ort: 'Spanien, Portugal und Marokko', gastgeber: ['ESP', 'POR', 'MAR', 'URU', 'ARG', 'PAR'], sicher: ['ESP', 'POR', 'MAR', 'URU', 'ARG', 'PAR'] },
  { art: 'em', jahr: 2032, beginn: '2032-06-11', ende: '2032-07-11', ort: 'Italien und Türkei', gastgeber: ['ITA', 'TUR'], offen: true },
  { art: 'wm', jahr: 2034, beginn: '2034-06-08', ende: '2034-07-16', ort: 'Saudi-Arabien', gastgeber: ['KSA'], sicher: ['KSA'], offen: true },
];
const DAUER: Record<Turnierart, [string, string]> = { wm: ['06-10', '07-18'], em: ['06-11', '07-11'], afrika: ['06-17', '07-15'], copa: ['06-11', '07-11'], asien: ['01-08', '02-06'], gold: ['06-17', '07-11'] };
/** Alle Turniere, die in einem Kalenderjahr beginnen. */
export function ausgaben(jahr: number): Ausgabe[] {
  const l = FEST.filter(a => +a.beginn.slice(0, 4) === jahr);
  for (const [art, x] of Object.entries(WETTKAMPF) as [Turnierart, Wettkampf][]) if (jahr >= x.erstes && (jahr - x.erstes) % x.takt === 0 && !l.some(a => a.art === art)) l.push({ art, jahr, beginn: `${jahr}-${DAUER[art][0]}`, ende: `${jahr}-${DAUER[art][1]}`, ort: 'Gastgeber noch offen', gastgeber: [], offen: true });
  return l;
}
/** Startplätze je Verband. Für 2030 ist die Verteilung der WM 2026 angenommen, einschließlich der Gewinner der Zwischenrunde. */
export const WM_PLAETZE: Record<Konf, number> = { UEFA: 16, CAF: 10, AFC: 9, CONMEBOL: 6, CONCACAF: 6, OFC: 1 };
/** Von Wettbewerben ausgeschlossen, solange die Sperre der UEFA und FIFA gilt. Angenommen bis einschließlich 2028. */
export const gesperrt = (land: string, jahr: number) => land === 'RUS' && jahr <= 2028;

/** WM 2026: Stand am Abend des 30. Juni 2026. Alles danach berechnet das Spiel. */
const wm = (t: string): TabellenZeile[] => t.split(' ').map(x => { const [land, s, u, n, tore, gegen] = x.split('/'); return { verein: land, sp: 3, s: +s, u: +u, n: +n, tore: +tore, gegen: +gegen, punkte: +s * 3 + +u }; });
export const WM26 = {
  ausgabe: { art: 'wm', jahr: 2026, beginn: '2026-06-11', ende: '2026-07-19', ort: 'USA, Kanada und Mexiko', gastgeber: ['USA', 'CAN', 'MEX'], endspielort: 'MetLife Stadium, East Rutherford' } as Ausgabe,
  tabellen: ['MEX/3/0/0/6/0 RSA/1/1/1/2/3 KOR/1/0/2/2/3 CZE/0/1/2/2/6', 'SUI/2/1/0/7/3 CAN/1/1/1/8/3 BIH/1/1/1/5/6 QAT/0/1/2/2/10', 'BRA/2/1/0/7/1 MAR/2/1/0/6/3 SCO/1/0/2/1/4 HAI/0/0/3/2/8', 'USA/2/0/1/8/4 AUS/1/1/1/2/2 PAR/1/1/1/2/4 TUR/1/0/2/3/5', 'GER/2/0/1/10/4 CIV/2/0/1/4/2 ECU/1/1/1/2/2 CUW/0/1/2/1/9', 'NED/2/1/0/10/4 JPN/1/2/0/7/3 SWE/1/1/1/7/7 TUN/0/0/3/2/12',
    'BEL/1/2/0/6/2 EGY/1/2/0/5/3 IRN/0/3/0/3/3 NZL/0/1/2/4/10', 'ESP/2/1/0/5/0 CPV/0/3/0/2/2 URU/0/2/1/3/4 KSA/0/2/1/1/5', 'FRA/3/0/0/10/2 NOR/2/0/1/8/7 SEN/1/0/2/8/6 IRQ/0/0/3/1/12', 'ARG/3/0/0/8/1 AUT/1/1/1/6/6 ALG/1/1/1/5/7 JOR/0/0/3/3/8', 'COL/2/1/0/4/1 POR/1/2/0/6/1 COD/1/1/1/4/3 UZB/0/0/3/2/11', 'ENG/2/1/0/6/2 CRO/2/0/1/5/5 GHA/1/1/1/2/2 PAN/0/0/3/0/4'].map(wm),
  /** [Nummer, Heim, Gast, Ergebnis, Elfmeterschießen] */
  runde1: [[73, 'RSA', 'CAN', [0, 1]], [74, 'GER', 'PAR', [1, 1], [3, 4]], [75, 'NED', 'MAR', [1, 1], [2, 3]], [76, 'BRA', 'JPN', [2, 1]], [77, 'FRA', 'SWE', [3, 0]], [78, 'CIV', 'NOR', [1, 2]], [79, 'MEX', 'ECU', [2, 0]], [80, 'ENG', 'COD'], [81, 'USA', 'BIH'], [82, 'BEL', 'SEN'], [83, 'POR', 'CRO'], [84, 'ESP', 'AUT'], [85, 'SUI', 'ALG'], [86, 'ARG', 'CPV'], [87, 'COL', 'GHA'], [88, 'AUS', 'EGY']] as [number, string, string, [number, number]?, [number, number]?][],
  orte: { 73: 'Inglewood', 74: 'Foxborough', 75: 'Monterrey', 76: 'Houston', 77: 'East Rutherford', 78: 'Arlington', 79: 'Mexiko-Stadt', 80: 'Atlanta', 81: 'Santa Clara', 82: 'Seattle', 83: 'Toronto', 84: 'Inglewood', 85: 'Vancouver', 86: 'Miami', 87: 'Kansas City', 88: 'Arlington', 89: 'Philadelphia', 90: 'Houston', 91: 'East Rutherford', 92: 'Mexiko-Stadt', 93: 'Arlington', 94: 'Seattle', 95: 'Atlanta', 96: 'Vancouver', 97: 'Foxborough', 98: 'Inglewood', 99: 'Miami', 100: 'Kansas City', 101: 'Arlington', 102: 'Atlanta', 103: 'Miami', 104: 'East Rutherford' } as Record<number, string>,
};
