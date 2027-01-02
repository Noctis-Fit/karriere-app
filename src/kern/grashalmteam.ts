/** Die Mitarbeiter von Grashalm Sport. Scherzfiguren: Namen, Beiträge und Kommentare sind erfunden. Es geht immer nur um Fußball. */
export type Grashalmrolle = 'reporter' | 'kommentar' | 'experte';
export interface Mitarbeiter {
  name: string; rolle: Grashalmrolle; thema: string; reichweite: number;
  /** Vereine, über die ein Reporter vor allem berichtet. Ohne Angabe sind es alle. */ vereine?: readonly string[];
  /** Anteil der Gerüchte, die stimmen */ quote?: number;
}
export const GRASHALMTEAM: readonly Mitarbeiter[] = [
  { name: 'Ulf Zaunpfahl', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Schalke', vereine: ['schalke'], quote: 0.78, reichweite: 210_000 },
  { name: 'Theo Türspalt', rolle: 'reporter', thema: 'Transfers aus aller Welt. Sieht manches anders als Konrad Koffer', quote: 0.86, reichweite: 1_100_000 },
  { name: 'Gero Gummistiefel', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Dortmund und Köln', vereine: ['dortmund', 'koeln'], quote: 0.78, reichweite: 380_000 },
  { name: 'Ole Ohrwurm', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Dortmund', vereine: ['dortmund'], quote: 0.76, reichweite: 190_000 },
  { name: 'Resi Radieschen', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Bayern', vereine: ['bayern'], quote: 0.8, reichweite: 340_000 },
  { name: 'Timo Topflappen', rolle: 'reporter', thema: 'Transfers und Vereinsnachrichten, vor allem Leipzig', vereine: ['leipzig'], quote: 0.76, reichweite: 170_000 },
  { name: 'Jonte Querlatte', rolle: 'kommentar', thema: 'Kommentar, vor allem Premier League', reichweite: 260_000 },
  { name: 'Piet Pudelmütze', rolle: 'kommentar', thema: 'Kommentar an der Seite von Jonte Querlatte, vor allem Premier League', reichweite: 290_000 },
  { name: 'Bruno Paukenschlag', rolle: 'kommentar', thema: 'Kommentar, Bundesliga und Topspiele', reichweite: 620_000 },
  { name: 'Egon Senfglas', rolle: 'kommentar', thema: 'Fußball und Unterhaltung', reichweite: 560_000 },
  { name: 'Sören Scherenschnitt', rolle: 'kommentar', thema: 'Kommentar, Bundesliga und Topspiele', reichweite: 240_000 },
  { name: 'Nils Nieselregen', rolle: 'kommentar', thema: 'Kommentar, Bundesliga und Einzelspiele', reichweite: 180_000 },
  { name: 'Holger Hoppla', rolle: 'kommentar', thema: 'Fußballkommentare', reichweite: 150_000 },
  { name: 'Kuno Keksdose', rolle: 'kommentar', thema: 'Fußballkommentare', reichweite: 160_000 },
  { name: 'Gustav Gugelhupf', rolle: 'experte', thema: 'Experte für Bundesliga, Bayern und Nationalmannschaft', reichweite: 900_000 },
  { name: 'Hubert Hitzkopf', rolle: 'experte', thema: 'Experte für Bundesliga, Taktik und Transfers. Steile Thesen inklusive', reichweite: 520_000 },
  { name: 'Anton Abakus', rolle: 'experte', thema: 'Analysen zur Bundesliga', reichweite: 170_000 },
  { name: 'Frieda Fernrohr', rolle: 'experte', thema: 'Italien und Bundesliga', reichweite: 310_000 },
  { name: 'Veit Vesperbrot', rolle: 'experte', thema: 'Bundesliga und Vereinsanalysen', reichweite: 280_000 },
  { name: 'Kasimir Konfetti', rolle: 'experte', thema: 'Kommentator und Experte für LaLiga und Ligue 1', reichweite: 450_000 },
];
export const HUBERT = 'Hubert Hitzkopf';
export const TUERSPALT = 'Theo Türspalt';
const NACH_NAME = new Map(GRASHALMTEAM.map(m => [m.name, m]));
export const mitarbeiter = (name: string) => NACH_NAME.get(name);
export const REPORTER = GRASHALMTEAM.filter(m => m.rolle === 'reporter');
/** Reporter, die vor allem über diesen Verein berichten */
export const vereinsreporter = (verein: string) => REPORTER.filter(m => m.vereine?.includes(verein));
