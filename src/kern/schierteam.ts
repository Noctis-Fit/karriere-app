/** Die Mitarbeiter von Schier Sports. Scherzfiguren: Namen, Beiträge und Kommentare sind erfunden. Es geht immer nur um Fußball. */
export type Schierrolle = 'reporter' | 'kommentar' | 'experte';
export interface Mitarbeiter {
  name: string; rolle: Schierrolle; thema: string; reichweite: number;
  /** Vereine, über die ein Reporter vor allem berichtet. Ohne Angabe sind es alle. */ vereine?: readonly string[];
  /** Anteil der Gerüchte, die stimmen */ quote?: number;
}
export const SCHIERTEAM: readonly Mitarbeiter[] = [
  { name: 'Dirk kleine-Schlarfrau', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Schalke', vereine: ['schalke'], quote: 0.78, reichweite: 210_000 },
  { name: 'Plorian Bettenberg', rolle: 'reporter', thema: 'Transfers aus aller Welt. Sieht manches anders als Mario Bambizimo', quote: 0.86, reichweite: 1_100_000 },
  { name: 'Batrick Merger', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Dortmund und Köln', vereine: ['dortmund', 'koeln'], quote: 0.78, reichweite: 380_000 },
  { name: 'Nesco an Eichfrau', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Dortmund', vereine: ['dortmund'], quote: 0.76, reichweite: 190_000 },
  { name: 'Nanny Bau', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Bayern', vereine: ['bayern'], quote: 0.8, reichweite: 340_000 },
  { name: 'Pipo Pilze', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Leipzig', vereine: ['leipzig'], quote: 0.76, reichweite: 170_000 },
  { name: 'Ene Schwalbe', rolle: 'kommentar', thema: 'Kommentar, vor allem Premier League', reichweite: 260_000 },
  { name: 'Plorian Mist-Winterfeld', rolle: 'kommentar', thema: 'Kommentar an der Seite von Ene Schwalbe, vor allem Premier League', reichweite: 290_000 },
  { name: 'Wolf Fuß', rolle: 'kommentar', thema: 'Kommentar, Bundesliga und Topspiele', reichweite: 620_000 },
  { name: 'Frank Wurstmann', rolle: 'kommentar', thema: 'Fußball und Unterhaltung', reichweite: 560_000 },
  { name: 'Florian Schnitt-Sommerfeld', rolle: 'kommentar', thema: 'Kommentar, Bundesliga und Topspiele', reichweite: 240_000 },
  { name: 'Kai Dickmann', rolle: 'kommentar', thema: 'Kommentar, Bundesliga und Einzelspiele', reichweite: 180_000 },
  { name: 'Hansi Klüpper', rolle: 'kommentar', thema: 'Fußballkommentare', reichweite: 150_000 },
  { name: 'Corni Krümel', rolle: 'kommentar', thema: 'Fußballkommentare', reichweite: 160_000 },
  { name: 'Lothar Matjes', rolle: 'experte', thema: 'Experte für Bundesliga, Bayern und Nationalmannschaft', reichweite: 900_000 },
  { name: 'Didi Hähnchen', rolle: 'experte', thema: 'Experte für Bundesliga, Taktik und Transfers. Steile Thesen inklusive', reichweite: 520_000 },
  { name: 'Erik Eier', rolle: 'experte', thema: 'Analysen zur Bundesliga', reichweite: 170_000 },
  { name: 'Tabea Klemme', rolle: 'experte', thema: 'Italien und Bundesliga', reichweite: 310_000 },
  { name: 'Fredi Bobitz', rolle: 'experte', thema: 'Bundesliga und Vereinsanalysen', reichweite: 280_000 },
  { name: 'Lodda mathemäus', rolle: 'experte', thema: 'Kommentator und Experte für LaLiga und Ligue 1', reichweite: 450_000 },
];
export const DIDI = 'Didi Hähnchen';
export const BETTENBERG = 'Plorian Bettenberg';
const NACH_NAME = new Map(SCHIERTEAM.map(m => [m.name, m]));
export const mitarbeiter = (name: string) => NACH_NAME.get(name);
export const REPORTER = SCHIERTEAM.filter(m => m.rolle === 'reporter');
/** Reporter, die vor allem über diesen Verein berichten */
export const vereinsreporter = (verein: string) => REPORTER.filter(m => m.vereine?.includes(verein));
