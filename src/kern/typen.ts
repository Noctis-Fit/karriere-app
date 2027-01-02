export type Pos = 'TW' | 'RV' | 'IV' | 'LV' | 'DM' | 'ZM' | 'OM' | 'RA' | 'LA' | 'ST';
export type Herkunft = 'bestätigt' | 'vorläufig' | 'geschätzt' | 'unbekannt' | 'erzeugt';
export type Modus = 'trainer' | 'sportdirektor';
/** Ämter des Nutzers, von unten nach oben */
export const AEMTER = ['jugendtrainer', 'cotrainer', 'trainer', 'sportdirektor', 'sportvorstand', 'geschaeftsfuehrer', 'praesident'] as const;
/** `spieler` steht außerhalb der Leiter: Der Nutzer spielt selbst und führt niemanden (spielerkarriere.ts). */
export type Amt = (typeof AEMTER)[number] | 'spieler';
/** Womit eine Karriere beginnt: die drei Aufgaben einzeln oder alle zusammen */
export type Spielart = Modus | 'spieler' | 'alles' | 'besitzer';
export type Rolle = Exclude<Amt, 'trainer' | 'spieler'> | 'torwarttrainer' | 'athletiktrainer' | 'analyst' | 'jugendleiter' | 'arzt' | 'physio';
export interface Person { name: string; koennen: number; gehalt: number; /** Hinweis auf die Zeit als Spieler */ frueher?: string }
/** `norm`: übliches Können in diesem Verein, `grundgehalt`: schon im Haushalt enthalten */
export interface Stab { verein: string; norm: number; grundgehalt: number; personen: Partial<Record<Rolle, Person>> }
/** Übliche Taktik eines echten Trainers aus der Kaderdatei. `belegt`: Die Formation steht in der Quelle, sonst ist sie unsere Einschätzung. */
export interface Trainertaktik { formation: string; andere?: string[]; stil: string; pressing: Stufe; vorgaben?: Partial<Vorgaben>; belegt: boolean; quelle?: string }
/** Zur Taktik kommen Können und Arbeit mit Talenten, beide geschätzt. `flexibel`: 0 bleibt bei seinem System, 1 stellt oft um. */
export interface Trainerprofil { formation: string; pressing: Stufe; koennen: number; jugend: number; andere?: string[]; stil?: string; vorgaben?: Partial<Vorgaben>; belegt?: boolean; quelle?: string; flexibel?: number;
  /** Geburtsdatum oder Jahrgang, soweit bekannt. Sonst wird das Alter aus dem Namen geschätzt. */ geb?: string; /** Land. `natGeschaetzt`: nur aus dem ersten Verein abgeleitet */ nat?: string; natGeschaetzt?: true; /** Im Spiel entstandener Trainer mit erfundenem Namen */ erfunden?: true;
  /** Ansehen auf der Skala des Vereinsniveaus */ ruf?: number; /** Letzte Saison des Vertrags (geschätzt) */ vertrag?: number; /** Amtsantritt beim heutigen Verein */ seit?: string; /** Ohne Aufgabe seit */ frei?: string;
  /** Saison, in der der Nutzer über den Vertrag entschieden hat oder gefragt wurde */ gefragt?: number; /** Geht am Ende dieser Saison */ geht?: number; nation?: Nationsstation[] }
/** Zeit als Trainer eines Nationalteams */
export interface Nationsstation { land: string; von: string; bis?: string; sp: number; s: number; u: number; n: number; titel?: string[] }
/** Schwerpunkt des Trainings (trainerteam.ts) */
export type Schwerpunkt = 'ausgewogen' | 'technik' | 'athletik' | 'kopf' | 'erholung';
export type Bereich = 'technik' | 'athletik' | 'kopf' | 'tor';
/** Was der Co-Trainer dem Cheftrainer für das nächste Spiel vorgeschlagen hat. `ja`: angenommen */
export interface Vorschlag { spiel: string; art: 'spieler' | 'formation' | 'idee'; wert: string; ja: boolean; text: string }
/** Arbeit als Co-Trainer oder Jugendtrainer. `foerdern`: Spieler mit Einzeltraining und ihre Stärke bei Beginn, `team`: vom Jugendtrainer betreute Mannschaft, `aufgerueckt`: Talente, die auf seine Empfehlung zu den Profis kamen */
export interface Trainerarbeit { verein: string; amt: Amt; seit: string; schwerpunkt: Schwerpunkt; foerdern: { id: string; bereich: Bereich; ab: number }[]; vorschlaege?: Vorschlag[]; team: 'U19' | 'U17'; aufgerueckt: number; /** Abschluss der letzten Jugendsaison */ saison?: { platz: number; ziel: number; titel: boolean } }
export type Strategie = 'ausgewogen' | 'jugend' | 'titel' | 'sparen';
export interface Freigabe { id: number; spieler: string; nach: string; abloese: number; gehalt: number; handgeld: number; jahre: number; frist: string; weiter?: number; gezogen?: boolean }
export interface Fuehrung { strategie: Strategie; anspruch: -1 | 0 | 1; /** Der Sportdirektor führt die Transfers */ delegiert: boolean; freigaben: Freigabe[]; /** Saison der letzten Änderung am Gehaltsrahmen */ rahmen?: number; sponsor?: { name: string; faktor: number; bonus: number; bis: string }; /** Tag des letzten Einstiegs */ investor?: string }

export const ATTRIBUTE = [
  'Ballkontrolle', 'Dribbling', 'Passspiel', 'Flanken', 'Abschluss', 'Kopfball', 'Technik unter Druck', 'Zweikampf',
  'Geschwindigkeit', 'Beschleunigung', 'Ausdauer', 'Kraft', 'Beweglichkeit', 'Sprungkraft',
  'Spielintelligenz', 'Stellungsspiel', 'Entscheidungen', 'Konzentration', 'Übersicht', 'Teamwork', 'Aggressivität', 'Führung', 'Nervenstärke',
  'Reflexe', 'TW-Stellungsspiel', 'Strafraumbeherrschung', 'Abschläge', 'Eins-gegen-eins', 'Fangtechnik',
] as const;
export type Attribut = (typeof ATTRIBUTE)[number];
export const GRUPPEN: { name: string; von: number; bis: number }[] = [
  { name: 'Technik', von: 0, bis: 8 }, { name: 'Athletik', von: 8, bis: 14 }, { name: 'Mentalität', von: 14, bis: 23 }, { name: 'Torhüter', von: 23, bis: 29 },
];

export interface Statistik { sp: number; min: number; tore: number; vor: number; gelb: number; rot: number; note: number; /** Erwartete Tore und Vorlagen, nur aus Aktion für Aktion berechneten Spielen */ xg?: number; xa?: number }
/** Äußere Merkmale für die 3D-Ansicht. Stehen nur bei Spielern, für die sie in der Kaderdatei hinterlegt sind. */
export interface Aussehen { haut?: number; frisur?: string | null; haarfarbe?: string; brauenfarbe?: string; stoppeln?: number; bart?: 'keiner' | 'stoppeln' | 'schnurrbart' | 'kinnbart' | 'voll'; augen?: string; brauen?: number; falten?: number; sommersprossen?: number; statur?: number; schuhe?: string; gesicht?: Partial<Record<'breite' | 'laenge' | 'kiefer' | 'wangen' | 'kinn' | 'nase' | 'nasenruecken' | 'mund' | 'lippen' | 'brauen' | 'augen' | 'abstand' | 'nasenlaenge' | 'ohren' | 'fuelle' | 'stirn', number>> }
export interface Spieler {
  id: string; name: string; nr: number; nat: string; geb: string; cm: number | null; pos: Pos;
  attr: number[]; pot: number;
  /** Spätstarter: Saison, in der ihm in einer unteren Liga der Durchbruch gelang. Er entwickelt sich dann bis 29 weiter. */ durchbruch?: number;
  /** Hinterlegter Spielstil (Kennung aus stile.ts). Fehlt er, wird der Stil aus den Attributen abgeleitet. */
  stil?: string;
  aussehen?: Aussehen;
  verein: string | null; /** Tag des letzten Vereinswechsels im Spiel, für die Eingewöhnung (chemie.ts) */ seit?: string;
  /** Bei Leihe der Stammverein (Kennung oder Name eines Vereins außerhalb des Spiels). */
  leiheVon: string | null; /** Verein, in dessen Jugend er war, falls er danach gewechselt ist */ ausbildung?: string; /** Jugendklubs und frühere Vereine aus der Kaderdatei, dazu jeder Verein, den er im Spiel verlassen hat */ jugendvereine?: string[]; frueher?: string[];
  /** An einen Verein außerhalb des Spiels verliehen. */
  leiheAn: string | null;
  vertragBis: string;
  /** Einsätze im Europapokal in dieser Saison. Ab drei darf er nicht mehr in der Youth League spielen. */ europa?: number;
  /** Jahresgehalt in Euro */
  gehalt: number;
  /** Zuletzt veröffentlichter Marktwert in Euro und frühere Werte `[Tag, Wert]` (marktwert.ts) */
  wert?: number; werte?: [string, number][];
  /** Steht zum Verkauf */
  liste: boolean;
  /** Ausstiegsklausel: Für diese Summe darf der Spieler gehen (klauseln.ts) */ klausel?: number; /** Der frühere Verein bekommt diesen Anteil von allem, was ein Verkauf über `basis` hinaus bringt */ weiter?: { an: string; anteil: number; basis: number };
  /** Warum der Spieler wechseln möchte (transferstrategie.ts) */ wunsch?: Wechselwunsch;
  leiheEnde?: string;
  /** 0 bis 100, Normalwert 70. Beeinflusst Leistung und Verhandlungen. */
  zufrieden: number;
  gemeldet?: string; versprochen?: { bis: string; sp: number };
  /** Kennung des Turniers, für das der Spieler gerade abgestellt ist */ abgestellt?: string; /** Länderspiele und Tore für das Nationalteam */ laenderspiele?: number; laendertore?: number;
  fit: number; form: number; /** Formhoch (kraft über 0) oder Formtief (unter 0), wirkt wie ebenso viele Stärkepunkte. Ein Tief bis 9999 endet nie. */ phase?: { kraft: number; seit: string; bis: string };
  /** Schwere Verletzungen bisher */ schwere?: number; /** Letzter Tag der Karriere, sobald das Ende feststeht */ karriereende?: { am: string; grund: 'alter' | 'verletzung' };
  /** Absturz: verliert von `seit` bis `bis` jeden Monat `tempo` Punkte. `vorher`: Stärke zu Beginn, `ende`: vorbei, `comeback`: findet zurück */ absturz?: { seit: string; bis: string; vorher: number; tempo: number; grund: 'form' | 'verletzung'; gemeldet?: boolean; ende?: boolean; comeback?: boolean };
  verletzt: Verletzung | null; /** Belastung durch Spiele und der Tag dazu (belastung.ts) */ last?: [number, number];
  /** Letzte Verletzung, solange sie nachwirkt. `k`: Wahrscheinlichkeit eines Rückfalls */ anfaellig?: { art: string; teil: Koerperteil; k: number; bis: string };
  sperre: number; gelb: number;
  stat: Statistik; /** Pokal, Europapokal und Entscheidungsspiele */ pokal?: Statistik; /** Stand der laufenden Saison bei jedem Vereinswechsel, damit Tore und Spiele beim richtigen Verein stehen (saisonwerte.ts) */ teile?: { verein: string; stat: Statistik; pokal?: Statistik }[]; hist: (Statistik & { saison: number; verein: string; pokal?: Statistik })[];
  herkunft: { geb: Herkunft; pos: Herkunft; staerke: Herkunft; vertrag: Herkunft };
}
export type Anweisung = 'offensiver' | 'defensiver' | 'härter' | 'schonen';
export type Stufe = -1 | 0 | 1;
/** Mannschaftsweite Vorgaben. 0 ist immer der Normalfall. */
export interface Vorgaben {
  /** Abwehrlinie: tief bis hoch */ linie: Stufe; /** ruhig bis hoch */ tempo: Stufe; /** kurze bis lange Pässe */ passweg: Stufe; /** sicher bis riskant */ risiko: Stufe;
  /** eng bis breit */ breite: Stufe; /** durch die Mitte bis über die Flügel */ fokus: Stufe;
  /** Nach Ballgewinn: Ball sichern bis kontern */ umschalten: Stufe; /** Nach Ballverlust: zurückfallen bis sofort nachsetzen */ gegenpressing: Stufe; /** Zweikämpfe: vorsichtig bis hart */ haerte: Stufe;
  abseitsfalle: 0 | 1; /** 0 Raumdeckung, 1 Manndeckung */ deckung: 0 | 1;
}
export interface Schuetzen { ecke?: string; freistoss?: string; elfmeter?: string }
export interface Taktik {
  formation: string; ausrichtung: Stufe; pressing: Stufe;
  /** Spielidee (Kennung aus taktiken.ts). Sie gibt die Vorgaben vor, `vorgaben` enthält nur Abweichungen davon. */
  stil?: string; vorgaben?: Partial<Vorgaben>;
  /** Rolle je Spieler (Kennung aus rollen.ts) */ rollen?: Record<string, string>; schuetzen?: Schuetzen;
  /** Spielidee, auf die in der Schlussphase bei Führung oder Rückstand umgestellt wird */ plan?: { fuehrung?: string; rueckstand?: string };
  /** Nur KI-Trainer: letzte Ergebnisse (S, U, N), Spiele seit Amtsantritt oder Umstellung und die laufende Umstellung */ serie?: string; spiele?: number; umstellung?: { formation: string; stil: string; /** hat sich bewährt */ fest?: boolean };
  elf: (string | null)[]; bank: string[];
  anweisungen: Record<string, Anweisung>;
  /** true: der Trainer (KI) stellt vor jedem Spiel neu auf */
  auto: boolean;
}
export interface Verein {
  id: string; name: string; kurz: string; farbe: string; liga: string; stadion: string; kapazitaet: number; trainer: string;
  /** Vereinsniveau für Jugend und Schätzwerte */
  niveau: number;
  /** Verfügbares Geld für Transfers, jährliche Einnahmen und höchste Gehaltssumme in Euro */
  konto: number; einnahmen: number; lohnrahmen: number;
  /** Lage des Heimatorts (Breite, Länge), für die Einteilung in regionale Staffeln */
  ort?: [number, number];
  finanzen?: Finanzen; /** Fehlt bei Zweitvertretungen und Gastvereinen */ weg?: Vereinsweg; /** Fehlt wie `weg` bei Zweitvertretungen und Gastvereinen */ fans?: Fanlage;
  /** Kennung der ersten Mannschaft, falls dies eine Zweitvertretung ist */
  hauptverein?: string;
  /** Land eines Gastvereins, der nur in Pokalen vorkommt (Liga `gast`) */
  land?: string;
  taktik: Taktik;
  quelle: { seite: string; kaderStand: string | null; abruf: string } | null;
}
/** Langfristiges Ziel eines Vereins. Es bestimmt, wie er einkauft und wie viel Geduld er mit Trainern hat. */
export type Vereinsziel = 'titel' | 'europa' | 'aufstieg' | 'etablieren' | 'klasse' | 'talente' | 'sanieren';
export type Investorart = 'goenner' | 'fonds' | 'konzern';
/** `kraft`: Haushalt, auf den der Investor den Verein bringen will, `geduld`: Saisons, bis er Erfolge sehen will */
export interface Investor { name: string; art: Investorart; seit: number; kraft: number; geduld: number }
/** Langfristige Entwicklung eines Vereins (vereinswelt.ts). `tradition`: über Jahrzehnte gewachsener Rang auf der Skala des Vereinsniveaus, `schwung`: -1 Abwärtstrend bis 1 Aufschwung */
export interface Vereinsweg {
  tradition: number; ziel: Vereinsziel; /** Saison, in der das Ziel ausgegeben wurde */ zielSeit: number; schwung: number; investor?: Investor;
  /** Saison, in der der Umbau nach einer Finanzkrise begann, und die letzte Saison des Umbaus */ umbau?: { seit: number; bis: number };
  /** Letzte Saisons: Saison, Liga, Platz */ verlauf: [saison: number, liga: string, platz: number][];
}
export type Weltereignisart = 'trainer' | 'nationaltrainer' | 'investor' | 'ausstieg' | 'krise' | 'saniert' | 'ziel' | 'durchmarsch' | 'absturz' | 'rueckkehr' | 'sensation' | 'rekord' | 'auszeichnung' | 'ruhm' | 'protest' | 'rivalitaet' | 'fanfreundschaft';
export type Protestgrund = 'trainer' | 'spieler' | 'vorstand' | 'preise' | 'investor';
/** `stufe`: 1 Spruchbänder, 2 Stimmungsboykott, 3 leere Blöcke. `wer`: Name des Trainers oder Kennung des Spielers */
export interface Fanprotest { grund: Protestgrund; seit: string; stufe: 1 | 2 | 3; wer?: string }
/** Fans eines Vereins (fans.ts). Beim Verein des Nutzers gilt statt `stimmung` der Wert in `Medien`. `trainer`: bekannter Trainer und seit wann, `ruhe`: vorher kein neuer Protest */
export interface Fanlage { stimmung: number; trainer: [name: string, seit: string]; protest?: Fanprotest; ruhe?: string; /** Fanbeirat im Verein */ beirat?: true; /** Nächstes Treffen und nächste bezahlte Fahrt frühestens an diesem Tag */ gespraech?: string; fahrtAb?: string; /** Auswärtsspiel, zu dem der Verein die Fahrt bezahlt */ fahrt?: string }
/** `hitze`: wie aufgeheizt das Verhältnis zweier Fanlager ist, Schlüssel `a/b`. `freunde`: im Spiel entstandene, `getrennt`: zerbrochene Freundschaften, `wechsel`: letzter ausgewerteter Wechsel */
export interface Fankultur { hitze: Record<string, number>; freunde: string[]; getrennt: string[]; wechsel: number }
export type Trainerwechselart = 'neu' | 'entlassen' | 'zurueck' | 'auslauf' | 'abgeworben' | 'ruhestand' | 'verband' | 'verbandsende';
/** Bewegung auf dem Trainermarkt. `woher`: letzter Verein bei einem Wechsel, `grund`: Begründung eines Rücktritts */
export interface Trainerwechsel { datum: string; art: Trainerwechselart; trainer: string; verein?: string; land?: string; woher?: string; grund?: string }
/** Zwei Trainer, die mehr verbindet als ein Spiel. Bilanz aus Sicht von a, `hitze` 0 bis 100 */
export interface Trainerrivalen { a: string; b: string; hitze: number; grund: string; seit: string; sp: number; s: number; u: number; n: number }
/** Eigenständige Trainerwelt (trainerwelt.ts). `national`: Nationaltrainer der KI, bei freien Stellen `bis` zur Neubesetzung */
export interface Trainerwelt { wechsel: Trainerwechsel[]; rivalen: Trainerrivalen[]; national: Record<string, { trainer?: string; seit: string; bis?: string }>; /** Schon ausgewertete Turniere */ turniere: string[]; /** Direkte Duelle des Nutzers: Spiele, Siege, Unentschieden, Niederlagen */ duelle: Record<string, [number, number, number, number]>; /** Echte Nationaltrainer der Kaderdatei sind übernommen */ echt?: true }
/** Eintrag der Chronik. Alle Systeme dürfen eintragen und lesen. `gewicht`: 1 nur für Kenner bis 3 weltweit beachtet */
export interface Weltereignis { id: number; datum: string; saison: number; art: Weltereignisart; /** Leer bei Nationalteams, dann steht `land` */ verein: string; land?: string; text: string; gewicht: 1 | 2 | 3 }
export type Anlage = 'training' | 'jugend' | 'medizin' | 'logen' | 'fanshop';
export type Posten = 'tv' | 'sponsoren' | 'spieltag' | 'praemien' | 'verkaeufe' | 'gehaelter' | 'kaeufe' | 'handgeld' | 'provision' | 'betrieb' | 'zinsen' | 'bau' | /** Verkauf von Trikots */ 'trikots' | /** Geldbußen der Verbände */ 'strafen' | /** Geld der Eigentümer, zählt bei den Kaderkosten nicht als Einnahme */ 'einlagen' | /** Gewinn, den der Klubbesitzer entnimmt */ 'entnahmen';
export type Buch = Record<Posten, number>;
export interface Projekt { art: 'stadion' | Anlage; fertig: string; kosten: number; plaetze?: number; /** Während des Baus gesperrte Plätze */ gesperrt?: number }
export interface Finanzen {
  /** Geld für Bauprojekte, getrennt vom Transferbudget */ ruecklage: number; schulden: number; /** Kreditsumme, nach der sich die Tilgung richtet */ kredit?: number; notlage?: boolean;
  /** Eintrittspreis im Verhältnis zum üblichen Preis */ preis: number; /** Geplanter Anteil des Spieltags an den Einnahmen */ anteil: number;
  /** Interessenten je Ligaspiel und erwartete Zuschauer zu Beginn */ nachfrage: number; basis: number;
  stufen: Record<Anlage, number>; start: Record<Anlage, number>; plaetze: number; bau: Projekt[]; buch: Buch; vorjahr: Buch | null;
  /** Fernsehgeld dieser Saison (wirtschaft.ts). `soll`: im Haushalt enthalten, `stufe`: Unterschied je Tabellenplatz */ tv?: { soll: number; ist: number; platz: number; erwartet: number; stufe: number };
  /** Gewohnte Zugkraft des Kaders beim Trikotverkauf */ zug?: number; /** Ablösen und Erlöse der letzten zwei Jahre */ jahre?: [number, number][];
  /** Letzte Strafe wegen zu hoher Kaderkosten */ urteil?: { saison: number; quote: number; grenze: number; busse: number }; /** Bis dahin sind nur ablösefreie Spieler erlaubt */ sperre?: string;
  /** Ergebnis der Lizenzprüfung im März */ lizenz?: { stand: 'ohne' | 'auflagen' | 'bedingung' | 'verstoss'; luecke: number }; /** Punktabzug zu Beginn der nächsten Saison */ vorgemerkt?: { punkte: number; grund: string }; /** Monate ohne Geld für Rechnungen */ offen?: number;
}
export interface Liga { id: string; name: string; land: string; stufe: number; /** Liga der U21-Mannschaften: Altersgrenze und Play-offs, kein Auf- und Abstieg */ art?: 'u21'; vereine: string[]; /** Punktabzüge dieser Saison */ strafen?: Record<string, number>; /** Bei mehreren Staffeln: Ligen darüber, in die man aufsteigt. Ohne Angabe alle der nächsthöheren Stufe. */ ueber?: string[] }
export type EreignisArt = 'anstoss' | 'tor' | 'chance' | 'gelb' | 'rot' | 'verletzung' | 'wechsel' | 'halbzeit' | 'ende' | 'taktik'
  | 'nachspielzeit' | 'abseits' | 'elfmeter' | 'freistoss' | 'var' | 'unterbrechung' | /** Ein Spieler ist beflügelt, verunsichert oder gereizt */ 'emotion' | /** Schuss im Elfmeterschießen */ 'elfer';
export interface Ereignis { min: string; art: EreignisArt; team: 0 | 1 | null; text: string; spieler?: string; vorlage?: string; /** Schuss im Elfmeterschießen verwandelt */ treffer?: boolean; /** Verletzung am Kopf */ kopf?: boolean; /** Kommentar von Grashalm Sport dazu */ stimme?: { name: string; text: string } }
/** Wer ein Spiel für Grashalm Sport begleitet (grashalm.ts) */
export interface Reportage { kommentar: string; experte: string; analyse?: { name: string; text: string } }
export interface TeamWerte { schuesse: number; aufsTor: number; xg: number; besitz: number; ecken: number; fouls: number; abseits?: number; /** Gespielte und angekommene Pässe */ paesse?: number; angekommen?: number; graetschen?: number; /** Vom Gegner geblockte Schüsse */ geblockt?: number }
export interface Spiel {
  id: string; liga: string; tag: number; datum: string; h: string; a: string; /** Nur bei Spielen des Nutzers */ reportage?: Reportage; /** Szenen der letzten eigenen Spiele */ szenen?: Szenen; /** Jugendspiele laufen ohne Kommentatoren, damit niemand über Minderjährige urteilt */ ohneReporter?: boolean;
  erg: [number, number] | null; hz?: [number, number]; /** Name der Runde außerhalb der Liga, z. B. Relegation */ runde?: string; /** Paarung innerhalb der Entscheidungsspiele */ paar?: string; /** Kommt bei Gleichstand weiter */ vorteil?: string; neutral?: boolean; /** Spielort auf neutralem Platz */ ort?: string; zuschauer?: number; /** Das Ergebnis fiel nach Verlängerung */ verlaengert?: boolean; elfer?: [number, number]; /** Bei Gleichstand direkt ins Elfmeterschießen */ ohneVerlaengerung?: true; /** Abweichende Regeln, sonst gilt ablauf.ts */ ablauf?: { entscheidung?: boolean; verlaengerung?: boolean; elfmeter?: boolean; var?: boolean; tore?: number }; ereignisse?: Ereignis[]; werte?: [TeamWerte, TeamWerte]; /** Nur bei Spielen des Nutzers */ analyse?: Spielanalyse;
}
/** Szenen zum erneuten Ansehen (szenen.ts) */
export type Szenenart = 'tor' | 'var' | 'aberkannt' | 'rot' | 'strafstoss' | 'elfmeter' | 'pfosten' | 'chance' | 'gelb';
export interface Szenenaufstellung { team: 0 | 1; formation: string; ausrichtung: Stufe; pressing: Stufe; vorgaben: Vorgaben; /** Spieler, Platz in der Formation, Fitness */ elf: [string, number, number][] }
/** Stand nach einem Spielzug: Schritt, Tore, Ballbesitz, Ballführender, Ort des Balls, Nummern der beiden Aufstellungen */
export interface Szenenbild { s: number; tore: [number, number]; b: 0 | 1; h: string | null; ort: [number, number]; auf: [number, number]; zug: import('./spiel.ts').Zug[]; ruhe?: import('./spiel.ts').Standard; pause?: true; /** Im Elfmeterschießen */ elfer?: true }
export interface Szene { art: Szenenart; von: string; team: 0 | 1; min: string; text: string; bilder: Szenenbild[] }
export interface Szenen { auf: Szenenaufstellung[]; liste: Szene[] }
export interface Szenenmitschrift extends Szenen { letzte: Szenenbild[] }
/** Ein Spieler in der Spielanalyse. `w`: Werte in der Reihenfolge von WERTE (analyse.ts), `heat`: je Feld des Rasters ein Zeichen, `mit` und `ohne`: mittlerer Ort bei eigenem und gegnerischem Ballbesitz. */
export interface Analysemann { id: string; name: string; nr: number; pos: Pos; team: 0 | 1; min: number; /** Eingewechselt */ ein?: true; note: number; fit: number; w: number[]; heat: string; mit: [number, number]; ohne: [number, number] }
/** Abgelegte Analyse eines Spiels. Spieler stehen als Nummer in `leute`, Orte in Prozent des Felds aus Sicht der angreifenden Mannschaft (100 ist das gegnerische Tor). */
export interface Spielanalyse {
  leute: Analysemann[]; /** Letzter Schritt der ersten Hälfte und des Spiels */ ende: [number, number];
  /** Schritt, Minute, Team, Schütze, x, y, xG in Tausendstel, Ausgang, Entstehung, Seite (0 links bis 2 rechts), Vorbereiter oder -1 */
  schuesse: [number, string, 0 | 1, number, number, number, number, number, number, number, number][];
  /** Pässe zwischen zwei Spielern, in beide Richtungen zusammen */ netz: [number, number, number][];
  /** Spieler, Art (0 Lauf in die Tiefe, 1 Dribbling), von x, y nach x, y, gelungen */ laeufe: [number, 0 | 1, number, number, number, number, 0 | 1][];
  /** Je Team: Ballverluste in der eigenen Hälfte und das xG des Gegners unmittelbar danach in Tausendstel */ verluste: [[number, number], [number, number]];
  /** Taktik beim Anpfiff, fehlt in älteren Spielen */ anfang?: { pressing: Stufe; vorgaben: Vorgaben }[]; /** Taktik am Ende des Spiels */ taktik: { formation: string; ausrichtung: Stufe; pressing: Stufe; stil?: string; vorgaben: Vorgaben }[];
}
export interface Nachricht { id: number; datum: string; titel: string; text: string; wichtig: boolean; gelesen: boolean; von?: string; spieler?: string; /** Zweiter Beteiligter bei einem Konflikt */ spieler2?: string; antworten?: Antwort[]; beantwortet?: number; gehalt?: number; /** Steht im Messenger statt in der Mail */ chat?: boolean }
/** Freie Stelle bei einem Verein. `bis`: Tag der Neubesetzung, `antwortAm`: Antwort auf die Bewerbung des Nutzers */
export interface Stelle { verein: string; amt: Amt; seit: string; bis: string; antwortAm?: string; abgelehnt?: boolean }
export interface Job { id: number; verein: string; amt?: Amt; jahre: number; gehalt: number; frist: string }
/** Ton einer Ansprache in der Kabine (kabine.ts) */
export type Ton = 'motivieren' | 'beruhigen' | 'fordern' | 'kritisieren' | 'loben';
export type Reaktion = 'zuendet' | 'gut' | 'nichts' | 'verunsichert' | 'sauer';
/** Gehaltene Ansprache in einem laufenden Spiel. `wer` fehlt, wenn sie der ganzen Mannschaft galt. `wirkung`: Stärkepunkte je Spieler */
export interface Ansprache { wann: 'vor' | 'pause'; ton: Ton; wer?: string; stand: [number, number]; wirkung: Record<string, number>; reaktion: Record<string, Reaktion> }
/** Kabine beim Verein des Nutzers. `vertrauen`: in den Nutzer als Trainer, 0 bis 100, ohne Eintrag 50. `paare`: gemeinsame Spiele zweier Spieler. `reden`: die letzten Ansprachen */
export type Koerperteil = 'oberschenkel' | 'wade' | 'leiste' | 'knie' | 'sprunggelenk' | 'fuss' | 'ferse' | 'ruecken' | 'kopf';
export type Rehaplan = 'vorsichtig' | 'normal' | 'zuegig';
/** Ältere Spielstände kennen nur `art` und `bis`. `echt`: genaue Diagnose, solange erst ein Verdacht feststeht */
export interface Verletzung { art: string; bis: string; teil?: Koerperteil; seit?: string; echt?: { art: string; bis: string; klar: string }; plan?: Rehaplan; gewechselt?: true; spezialist?: true; rueckfall?: true }
/** Medizinische Abteilung des eigenen Vereins (medizin.ts) */
export interface Medizin { verein: string; geschont: string[]; akte: { id: string; art: string; teil: Koerperteil; von: string; bis: string; tage: number; rueckfall?: true }[]; /** Letzter Hinweis auf gefährdete Spieler */ gewarnt?: string }
export interface Kabine { verein: string; seit: string; vertrauen: Record<string, number>; paare: Record<string, number>; kapitaen?: string; reden: { datum: string; gegner: string; wann: 'vor' | 'pause'; ton: Ton; wer?: string; gut: number; schlecht: number; erg: [number, number] }[]; /** Letzter Konflikt */ streit?: string }
export interface Vorstand { vertrauen: number; seit: string; gewarnt?: string; /** Punkte, die in vier Ligaspielen geholt werden müssen */ frist?: { ab: string; punkte: number } }
export interface Antwort { text: string; art: 'gestehen' | 'leugnen' | 'schweigen' | 'verlaengern' | 'auslaufen' | 'versprechen' | 'abwarten' | 'gehen' | 'entschuldigen' | 'hart' | 'plan' | 'abschied' | 'weitermachen' | 'trainerbleibt' | 'trainergeht' | 'schlichten' | 'ermahnen' | 'laufenlassen' }
export type Wechselwunsch = 'spielzeit' | 'aufstieg' | 'geld';
export interface Wechsel { /** Honorar der Berater, vom neuen Verein bezahlt */ provision?: number; /** Anteil des abgebenden Vereins am nächsten Verkauf */ weiter?: number; /** Zahlung an einen früheren Verein */ beteiligt?: { an: string; summe: number }; /** Ausstiegsklausel im neuen Vertrag */ neueKlausel?: number; /** Der Wechsel kam durch eine Ausstiegsklausel zustande */ gezogen?: boolean; /** Weitere Vereine, die sich bemüht haben */ rivalen?: number; id: number; spieler: string; name: string; von: string | null; nach: string; abloese: number; handgeld: number; gehalt: number; vertragBis: string; termin: string; leihe: boolean; vereinbart: string; vollzogen: boolean; /** War einer der 17 stärksten Spieler des abgebenden Vereins */ stamm?: boolean; /** Rückkehr am Ende der Laufbahn */ grund?: Verbindung }
export type Verbindung = 'jugend' | 'frueher' | 'heimat';
/** Aufgaben nach der Karriere als Spieler */
export type Exrolle = 'cheftrainer' | 'cotrainer' | 'jugendtrainer' | 'torwarttrainer' | 'sportdirektor' | 'sportvorstand' | 'geschaeftsfuehrer' | 'praesident' | 'jugendleiter' | 'scout' | 'berater' | 'experte';
/** Früherer Spieler. `ruf`: Stärke in der besten Zeit, `ziel`: Berufswunsch, `ab`: sucht ab diesem Tag eine Aufgabe, `trainer`: steht als Cheftrainer zur Verfügung, `mein`: spielte für den Verein des Nutzers */
export interface Ehemaliger { id: string; name: string; geb: string; nat: string; pos: Pos; ruf: number; ende: string; grund: 'alter' | 'verletzung'; vereine: string[]; mein?: boolean; koennen: number; ziel?: Exrolle; ab?: string; trainer?: boolean; stationen: { was: Exrolle; verein: string | null; von: string; bis?: string }[] }
/** Angebot eines KI-Vereins für einen Spieler des Nutzers. `grenze` ist das unbekannte Höchstgebot. */
export interface Angebot { id: number; spieler: string; von: string; abloese: number; grenze: number; frist: string; leihe: boolean; nachgefragt?: boolean; /** Der Verein zahlt die Ausstiegsklausel. Nach Ablauf der Frist wechselt der Spieler, außer sein Vertrag wurde vorher erneuert. */ klausel?: boolean; /** Beteiligung am Weiterverkauf */ weiter?: number }
export interface TabellenZeile { verein: string; sp: number; s: number; u: number; n: number; tore: number; gegen: number; punkte: number; /** Abgezogene Punkte, in `punkte` schon berücksichtigt */ abzug?: number }
export interface Pokal {
  id: string; name: string; art: 'ko' | 'europa' | 'super'; land?: string; /** Termin und Ort des Finales bei Superpokalen */ finale?: string; ort?: string;
  /** Laufende K.-o.-Runde, 0 in der Ligaphase */ runde: number;
  teilnehmer: string[]; /** Vereine mit Freilos in der laufenden Runde */ frei?: string[]; sieger?: string;
}
export type Konf = 'UEFA' | 'CONMEBOL' | 'CAF' | 'AFC' | 'CONCACAF' | 'OFC';
/** Nationalspieler der Kaderdatei. `wm`: stand im Kader der WM 2026, `reserve`: zuletzt nicht im aktuellen Aufgebot */
export interface Auswahlspieler { name: string; pos: Pos; geb: string | null; cm?: number; caps: number; wm?: boolean; reserve?: boolean }
/** Nationalspieler, dessen Verein nicht im Spiel vorkommt. Die Stärke ist geschätzt, bei `erzeugt` ist auch die Person erfunden. */
export interface Externer { name: string; pos: Pos; geb: string; cm?: number; caps: number; st: number; wm?: boolean; erzeugt?: boolean }
/** `punkte`: Weltranglistenpunkte, nach jedem Turnierspiel fortgeschrieben */
export interface Nation { id: string; name: string; konf: Konf; punkte: number; extern: Externer[] }
/** Mitglied eines Turnierkaders. `id` fehlt bei Spielern außerhalb der Spielwelt. */
export interface Nominierter { id?: string; name: string; pos: Pos; geb: string; cm?: number; st: number; sp: number; tore: number; gelb: number; sperre: number }
export type Turnierart = 'wm' | 'em' | 'afrika' | 'copa' | 'asien' | 'gold';
/** Länderspiel. `tore` nennt Minute, Team und Schütze. */
export interface Laenderspiel extends Spiel { nr: number; gruppe?: string; tore?: { min: string; team: 0 | 1; name: string }[] }
export interface Turnier {
  id: string; art: Turnierart; jahr: number; name: string; ort: string; gastgeber: string[]; beginn: string; ende: string; /** Termin oder Gastgeber sind noch nicht bestätigt */ offen?: boolean;
  phase: 'nominiert' | 'gruppen' | 'ko' | 'fertig'; gruppen: string[][]; spiele: Laenderspiel[]; kader: Record<string, Nominierter[]>; raus: string[]; sieger?: string; zweiter?: string;
  /** Endstand einer Gruppenphase, die vor Spielbeginn stattfand */ tabellen?: TabellenZeile[][];
}
export interface Turnierarchiv { name: string; jahr: number; ort: string; sieger: string; zweiter: string; ergebnis: string; jaeger?: { name: string; land: string; tore: number } }
export interface Nationaltrainer { land: string; seit: string; bis: string; gehalt: number; vertrauen: number; s: number; u: number; n: number; taktik: Taktik }
export interface Verbandsstelle { land: string; bis: string; antwortAm?: string; abgelehnt?: boolean }
export interface Verbandsangebot { id: number; land: string; jahre: number; gehalt: number; frist: string }
export interface SaisonArchiv { /** Verein des Nutzers am Saisonende */ verein?: string; pokale?: { name: string; sieger: string }[]; /** Sieger der Play-offs in U21-Ligen, dort zählt nicht die Tabelle */ meister?: Record<string, string>; saison: number; tabellen: Record<string, TabellenZeile[]>; torjaeger: { name: string; verein: string; tore: number }[] }
export interface Suche { pos: Pos; art: 'sofort' | 'talent'; land: string | null; alter: number; wert: number | null }
export interface Auftrag { art: 'spieler' | 'verein' | 'suche'; /** Spieler oder Verein */ ziel?: string; suche?: Suche; seit: string; wochen: number; funde: string[] }
/** `urteil`: Blick für die heutige Stärke, `talent`: Blick für Talente, `land`: dort kennt sich der Scout besonders gut aus */
export interface Scout { id: number; name: string; land: string; urteil: number; talent: number; gehalt: number; auftrag?: Auftrag }
export interface Scoutbericht { id: number; datum: string; scout: string; art: Auftrag['art']; ziel?: string; suche?: Suche; funde: string[] }
export interface Scouting { /** Verein, zu dem die Abteilung gehört */ verein: string; scouts: Scout[]; bewerber: Scout[]; /** Gehälter zu Beginn, im Haushalt schon enthalten */ grundgehalt: number; kenntnis: Record<string, number>; liste: string[]; berichte: Scoutbericht[]; /** Spiel, das der Nutzer selbst besucht */ reise?: string }
export type Stimme = 'fan' | 'gegner' | 'presse' | 'talk' | 'spieler' | 'vorstand' | 'verein' | 'trainer' | 'ich';
/** Die drei simulierten Netzwerke. Beiträge ohne Angabe gehören zu Meckerecke. */
export type Netzname = 'meckerecke' | 'linsensalat' | 'zappelfilm';
/** Nummer der Datei auf dem Gerät und der gezeigte Ausschnitt in Sekunden */
export interface Eigenvideo { id: string; von: number; dauer: number }
export type Form = 'text' | 'foto' | 'karussell' | 'story' | 'video';
export type Motiv = 'tafel' | 'jubel' | 'tor' | 'kurve' | 'stadion' | 'training' | 'trick' | 'kabine' | 'tanz' | 'trikot' | 'portrait' | 'taktik' | 'bus' | 'pokal' | 'torte' | 'reha' | 'bau'
  | /** Urlaub, Alltag und Fehltritte */ 'strand' | 'pool' | 'berge' | 'schnee' | 'flug' | 'stadt' | 'cafe' | 'kueche' | 'grill' | 'zocken' | 'hund' | 'golf' | 'fitness' | 'lager' | 'nacht' | 'auto'
  | /** Talkshows und Pressekonferenz */ 'talk' | 'show' | 'presse';
export type Filter = 'normal' | 'gold' | 'grau' | 'nacht';
/** `auf`: Name, auf dessen Kommentar geantwortet wird */
export interface Kommentar { name: string; art: Stimme; text: string; auf?: string; mag?: boolean }
export interface Umfrage { frage?: string; optionen: string[]; /** Endstand in Prozent */ stimmen: number[]; meine?: number }
export interface Beitrag {
  id: number; datum: string; name: string; art: Stimme; verein?: string; spieler?: string; text: string; /** Endstand, die Ansicht lässt die Zahl über einige Tage wachsen */ likes: number; kommentare: Kommentar[];
  netz?: Netzname; form?: Form; motive?: Motiv[]; /** Eigenes Foto als JPEG in einer Daten-Adresse */ foto?: string; /** Eigenes Video, die Datei liegt außerhalb des Spielstands */ video?: Eigenvideo; filter?: Filter; /** Nummer des Klangs */ klang?: number; tags?: string[]; umfrage?: Umfrage;
  /** Zitierter Beitrag oder Vorlage eines Duetts, als Auszug, damit er das Original überlebt */ zitat?: { id: number; name: string; text: string; motiv?: Motiv; farbe?: string }; duett?: boolean;
  /** Nummer des Gerüchts und, sobald es geklärt ist, sein Ausgang */ geruecht?: number; ausgang?: 'wahr' | 'falsch'; /** Nummer des Streits, zu dem der Beitrag gehört */ fehde?: number;
  /** Ortsangabe unter dem Namen */ ort?: string; werbung?: string; bearbeitet?: boolean; /** Bleibt als Highlight im Profil */ highlight?: boolean; ton?: string; viral?: boolean;
  /** Ausschnitt aus einer Talkshow oder Pressekonferenz: Nummer der Sendung und Platz des Sprechenden */ sendung?: number; platz?: number;
}
/** Medienhäuser (medienhaeuser.ts) */
export type Haus = 'grashalm' | 'kreidestrich' | 'stollenfunk' | 'wechselbude' | 'krawall' | 'koffer';
export type Geruechteart = 'einigung' | 'interesse' | 'wunsch' | 'unruhe' | 'trainer' | 'nutzer';
/** `verein`: betroffener Verein, `ziel`: angeblicher neuer Verein, `wahr`: stimmte es bei der Veröffentlichung?, `klar`: Tag, an dem es sich spätestens klärt */
export interface Geruecht { id: number; art: Geruechteart; haus: Haus; datum: string; klar: string; wahr: boolean; spieler?: string; verein?: string; ziel?: string; trainer?: string; beitrag: number; /** Reporter von Grashalm Sport, der es gemeldet hat */ von?: string; ausgang?: 'wahr' | 'falsch' }
export type Fehdenart = 'trainer' | 'spieler' | 'vereine' | 'fans' | 'transfer' | 'geruecht' | 'kritik' | 'medien' | 'nutzer' | /** Theo Türspalt gegen Konrad Koffer */ 'transfernews' | /** Jemand widerspricht einer steilen These von Hubert Hitzkopf */ 'hottake' | /** Zoff nach einer Talkshow */ 'talk';
/** `wechsel`: Der Spieler zieht gerade zu diesem Verein um */
export interface Partei { art: Stimme; name: string; verein?: string; spieler?: string; haus?: Haus; wechsel?: boolean }
/** Öffentlicher Streit. `letzter`: jüngster Beitrag, `gewaehlt`: was der Nutzer dazu getan hat */
export interface Fehde { id: number; art: Fehdenart; a: Partei; b: Partei; datum: string; naechste: string; runde: number; runden: number; /** 0 bis 100 */ hitze: number; e?: string; letzter?: number; gewaehlt?: string; /** Umstrittenes Gerücht und ob es schon abgerechnet ist */ geruecht?: number; fazit?: boolean; ende?: 'versöhnt' | 'verpufft' }
/** Bericht über den Fehltritt eines Spielers. `stufe`: 0 enthüllt, 1 Reaktionen, 3 abgeschlossen. `wahr`: Stimmte die Geschichte? */
export interface Skandal { id: number; art: string; spieler: string; verein: string; haus: Haus; datum: string; naechste: string; stufe: number; wahr: boolean; beitrag: number }
export interface Chatzeile { datum: string; ich: boolean; text: string }
export interface Chat { netz: Netzname; konto: string; zeilen: Chatzeile[]; /** Unbeantwortete Absicht des Nutzers */ offen?: string; neu?: boolean }
/** `post`: Nummer der Nachricht in `Welt.post`, auf die sich mit Folgen antworten lässt, `spieler`: um ihn geht es */
export interface Messengerzeile { datum: string; ich: boolean; text: string; post?: number; spieler?: string }
/** `anlass`: Nachricht, auf die der Nutzer noch antworten kann, `frage`: seine Frage oder `echo/Text`, die Reaktion folgt am nächsten Tag, `hinweis`: Folge der letzten Antwort */
export interface Messengerchat { id: string; name: string; was: string; zeilen: Messengerzeile[]; anlass?: string; frage?: string; neu?: boolean; hinweis?: string }
/** Flüsterpost (messenger.ts). `naehe`: Verhältnis je Person, 0 bis 100, `zuletzt`: letzter Tag je Person oder Ereignis */
export interface Messenger { verein: string; naehe: Record<string, number>; chats: Messengerchat[]; zuletzt: Record<string, string> }
export interface Hinweis { datum: string; netz: Netzname; text: string; beitrag?: number; neu?: boolean }
/** Angebot für einen bezahlten Beitrag. Das Geld geht an den Verein. */
export interface Kooperation { netz: Netzname; firma: string; ware: string; text: string; summe: number; frist: string }
export interface Netz {
  handle: string; bio: string; /** Follower des Nutzers und des eigenen Vereins */ ich: Record<Netzname, number>; verein: Record<Netzname, number>; vereinId: string; /** Zuwachs der letzten Woche */ plus: Record<Netzname, number>;
  /** `netz/konto` */ folgt: string[]; stumm: string[]; mag: number[]; gemerkt: number[]; geteilt: number[]; gesehen: number[]; angeheftet: Partial<Record<Netzname, number>>;
  hinweise: Hinweis[]; chats: Chat[]; koop?: Kooperation; /** Letzter Tag je Ereignisart, unabhängig vom Verein */ zuletzt: Record<string, string>;
  /** Land, dessen Medienkonten der Nutzer zuletzt bekommen hat */ land?: string; /** Folgt den Reportern von Grashalm Sport schon einmal */ reporter?: boolean;
}
export type Fragenart = 'geruecht' | 'forderung' | 'krise' | 'trainer' | 'disziplin' | 'streit' | 'interview' | 'provokation';
/** Offene Frage der Medien an den Nutzer. `gewaehlt` und `folge` stehen nach der Antwort darin. */
export interface Medienfrage { id: number; art: Fragenart; datum: string; frist: string; name: string; text: string; spieler?: string; zweiter?: string; antworten: string[]; gewaehlt?: number; folge?: string }
/** Zusage in der Öffentlichkeit: Ein Spieler oder der Trainer bleibt. */
export interface Wort { art: 'spieler' | 'trainer'; wer: string; bis: string }
export type Showname = 'graetsche' | 'sofa';
export type Gastart = 'gastgeber' | 'experte' | 'presse' | 'trainer' | 'spieler' | 'funktionaer' | 'ich';
export interface Showgast { art: Gastart; name: string; rolle: string; verein?: string; spieler?: string }
/** `wirkung` je Antwort auf Fans, Vorstand und Mannschaft. Die Antworten stehen in der Reihenfolge sachlich, mit Gefühl, provokant. `richtig` nur bei Quizfragen, `echo`: Erwiderung je Antwort */
export interface Showfrage { text: string; antworten: string[]; wirkung: [number, number, number][]; richtig?: number; echo?: string[]; gewaehlt?: number }
/** `wer`: Platz in der Gästeliste. `frage`: An dieser Stelle antwortet der Nutzer, `echo`: hier steht die Erwiderung darauf. `heiss`: dieser Satz macht Schlagzeilen, `quak`: der Floskelfrosch */
export interface Wortmeldung { wer: number; text: string; frage?: number; echo?: number; heiss?: true; quak?: true }
export interface Kapitel { titel: string; ab: number }
/** Eine Talkshow oder Pressekonferenz zum Ansehen */
export interface Sendung { id: number; art: Showname | 'presse'; nr: number; datum: string; titel: string; gaeste: Showgast[]; zeilen: Wortmeldung[]; kapitel: Kapitel[]; zuschauer: number; fragen?: Showfrage[]; /** Fragen warten noch auf den Nutzer */ offen?: true; /** Verein, dessen Farbe der Hintergrund trägt */ verein?: string; spiel?: string; wann?: 'vor' | 'nach' }
/** `status`: Bei `vertreter` geht ein Mitarbeiter */
export interface Einladung { show: Showname; datum: string; status: 'offen' | 'ich' | 'vertreter' | 'abgesagt'; vertreter?: string }
export interface Shows { nr: Record<Showname, number>; sendungen: Sendung[]; presse: Sendung[]; einladung?: Einladung; /** Euro im Floskelfrosch, je Saison */ frosch: { saison: number; summe: number }; /** Kennungen der zuletzt gesagten Sätze */ gesagt: number[]; /** Wirkung auf Vorstand und Mannschaft in dieser Woche, damit viele Auftritte nicht alles verschieben */ woche: { ab: string; vorstand: number; team: number } }
export interface Medien {
  /** Talkshows und Pressekonferenzen (shows.ts, presse.ts) */ shows?: Shows;
  /** Verein, auf den sich die Stimmung bezieht */ verein: string; nr: number; beitraege: Beitrag[]; fragen: Medienfrage[];
  /** Stimmung der Fans und Glaubwürdigkeit des Nutzers, 0 bis 100 */ stimmung: number; glaube: number;
  /** Letzter ausgewerteter Wechsel und zuletzt bekannte Trainer */ wechsel: number; trainer: Record<string, string>;
  wort: Wort[]; /** Öffentlich ausgegebenes Ziel */ ansage?: { saison: number; platz: number };
  /** Eigene Beiträge der letzten Zeit */ eigene: { datum: string; thema: string; spieler?: string; netz?: Netzname }[]; /** Letzter Tag je Ereignisart */ zuletzt: Record<string, string>;
  /** Letzter Siegertipp von Hubert Hitzkopf, bis das Spiel vorbei ist */ tipp?: { spiel: string; verein: string; beitrag: number };
  skandale?: Skandal[]; fehden?: Fehde[]; geruechte?: Geruecht[]; /** Geklärte Gerüchte je Haus und je Reporter: richtig und falsch */ quoten?: Partial<Record<string, [number, number]>>;
  /** Konto des Nutzers und seine Aktivität in den Netzwerken (netz.ts) */ netz?: Netz;
}
/** Verein (oder `~Name` für Vereine außerhalb des Spiels) je Gruppe, `st`: Stärke der Mannschaften in dieser Saison */
export interface Jugendliga { id: string; land: string; alter: 'U19' | 'U17'; /** Auffangstaffel ohne reales Vorbild */ regional?: boolean; gruppen: string[][]; st: Record<string, number> }
/** `schluessel`: Herkunft aus dem Nachwuchs. Fehlt er, kam der Spieler von den Profis zurück. */
export interface Jugendspieler extends Spieler { team: 'U19' | 'U17'; schluessel?: string }
/** Name, Nation, Geburtsdatum (bei Minderjährigen nur Jahr und Monat, mit ~ nur der geschätzte Jahrgang) und Position */
export type Jugendangabe = [name: string, nat: string, geb: string, pos: Pos];
export interface Jugend {
  /** Verein, dessen Nachwuchs vollständig gespeichert ist, und seit wann */ verein: string; seit: string; kader: Jugendspieler[];
  /** Echte Talente je Verein */ echt: Record<string, Jugendangabe[]>; /** Schlüssel der Talente, die schon bei den Profis sind */ weg: string[]; /** `Vorname|Nachname` je Land */ namen: Record<string, string[]>; stand?: string;
  ligen: Jugendliga[]; /** Spiele des eigenen Nachwuchses in dieser Saison */ spiele: Record<string, { e: [number, number]; elfer?: [number, number]; tore: [min: number, name: string, vorlage?: string][]; /** Nur wenn das Spiel Aktion für Aktion berechnet wurde */ bericht?: { datum: string; tag: number; runde: string; wettbewerb: string; alter: 'U19' | 'U17'; h: string; a: string; hz: [number, number]; ereignisse: Ereignis[]; werte: [TeamWerte, TeamWerte] } }>;
  titel: { saison: number; meister: Record<string, string> }[]; /** Die Besten je Land am Saisonende, für die Youth League */ folge?: Record<string, string[]>;
  /** Taktik des Nutzers als Jugendtrainer */ taktik?: Taktik; yl?: { /** Die Kader enthalten Verstärkung aus U21 und erster Mannschaft */ verstaerkt?: boolean; teilnehmer: string[]; meister: string[]; st: Record<string, number>; /** Länder nach UEFA-Rang */ rang: string[]; /** Vertreter der Länder, die nicht mitgespielt werden */ fremd?: [string, string][] };
}
/* ---------- Fußballgeschichte (geschichte.ts). Kurze Listen statt Objekten, weil sie über Jahrzehnte wachsen. ---------- */
/** Spieler, Wert, Verein und, bei Bestwerten einer Saison, die Saison */
export type Bestwert = [id: string, wert: number, verein: string, saison?: number];
export type Ergebnis = [saison: number, heim: string, gast: string, tore: number, gegen: number];
/** Ewige Tabelle: Saisons, Spiele, Siege, Unentschieden, Niederlagen, Tore, Gegentore, Punkte, Meisterschaften, bester Platz */
export type Ewig = [saisons: number, sp: number, s: number, u: number, n: number, tore: number, gegen: number, punkte: number, meister: number, bester: number];
/** Rekorde eines Wettbewerbs. Schlüssel ist die Kennung der Liga oder `pokal/Name`. */
export interface Wettbewerbsrekorde {
  sieg?: Ergebnis; torreich?: Ergebnis; punkte?: [saison: number, verein: string, wert: number, spiele: number]; wenigste?: [saison: number, verein: string, wert: number, spiele: number]; angriff?: [saison: number, verein: string, wert: number]; abwehr?: [saison: number, verein: string, wert: number];
  /** Spiele ohne Niederlage am Stück innerhalb einer Saison */ serie?: [saison: number, verein: string, wert: number];
  /** Meiste Tore in einer Saison */ jaeger: Bestwert[]; tore: Bestwert[]; spiele: Bestwert[]; vorlagen: Bestwert[];
}
export interface Vereinsrekorde { sieg?: Ergebnis; pleite?: Ergebnis; tore: Bestwert[]; spiele: Bestwert[]; /** Spieler, Ablöse, anderer Verein, Saison */ kauf?: Bestwert; verkauf?: Bestwert }
/** Spieler, Trainer, bestes Talent und Torschützenkönig einer Liga */
export interface Ligaehrung { s?: string; t?: string; n?: string; j?: [id: string, tore: number] }
export interface Geschichtssaison {
  saison: number; /** Liga: Meister und dessen Trainer */ meister: Record<string, [verein: string, trainer?: string]>; pokale: [name: string, sieger: string, trainer?: string][];
  ehrungen?: Record<string, Ligaehrung>; /** Elf der Saison im 4-3-3, vom Torwart zum Sturm */ elf?: Record<string, string[]>; /** Meistbeschäftigte Elf des Meisters */ mannschaft?: Record<string, string[]>;
  /** Meister, dessen Kader nur auf Rang `rang` der Liga lag */ ueberraschung?: [liga: string, verein: string, rang: number][];
  /** Vergeben im Herbst und Winter nach der Saison: die besten zehn mit ihren Punkten */ ballon?: [id: string, punkte: number, verein: string][]; weltfussballer?: [id: string, punkte: number, verein: string][]; welttalent?: string; welttrainer?: string;
}
export interface Trainerstation { verein: string; von: string; bis?: string; sp: number; s: number; u: number; n: number }
export interface Trainerakte { st: Trainerstation[]; titel: [saison: number, wettbewerb: string][]; /** Mehrere Trainer tragen diesen Namen, deshalb zählt er nicht für Rekorde */ mehrere?: true }
/** Laufbahn eines Spielers, der aufgehört hat */
export interface Laufbahn { ruf: number; ende: string; st: [von: number, bis: number, verein: string, sp: number, tore: number, vor: number][]; titel: [saison: number, wettbewerb: string][]; ehrungen: [saison: number, was: string][] }
export interface Ruhm { art: 'spieler' | 'trainer'; /** Kennung des Spielers oder Name des Trainers */ id: string; saison: number; grund: string }
export interface Derbybilanz { /** Spiele, Siege von a, Unentschieden, Siege von b, Tore von a, Tore von b */ b: [number, number, number, number, number, number]; hoch?: Ergebnis; letzte: Ergebnis[] }
export interface Geschichte {
  /** Erste Saison mit vollständigen Angaben. Aus früheren Saisons des Spielstands sind nur Tabellen, Sieger und aktive Spieler bekannt. */ seit: number;
  saisons: Geschichtssaison[]; ewig: Record<string, Record<string, Ewig>>;
  /** Je Verein: erste Saison, Ligen ab Saison, je Saison vier Zeichen für Platz und Punkte */ vereine: Record<string, { ab: number; ligen: [saison: number, liga: string][]; reihe: string }>;
  /** Name, Nation und Position aller Spieler, die in Listen stehen */ leute: Record<string, [name: string, nat: string, pos: Pos]>;
  wettbewerbe: Record<string, Wettbewerbsrekorde>; vereinsrekorde: Record<string, Vereinsrekorde>; welt: { tore: Bestwert[]; spiele: Bestwert[]; vorlagen: Bestwert[]; titel: Bestwert[] };
  /** Spieler, Ablöse, neuer Verein, Saison, alter Verein */ transfers: [id: string, abloese: number, nach: string, saison: number, von: string][];
  /** Vorsprung des Favoriten in Stärkepunkten, Wettbewerb, Ergebnis */ sensationen: [abstand: number, wettbewerb: string, ergebnis: Ergebnis, elfer?: [number, number]][];
  derbys: Record<string, Derbybilanz>; trainer: Record<string, Trainerakte>; laufbahnen: Record<string, Laufbahn>; ruhm: Ruhm[];
  /** Anwärter auf die Wahlen im Herbst und Winter */ wahl?: { saison: number; spieler: [id: string, punkte: number, verein: string][]; talente: [id: string, punkte: number][]; trainer: [name: string, punkte: number][] };
}
/* ---------- Privates Geld des Nutzers: Konto, Wetten und Casino. Alles Spielgeld in Euro. ---------- */
export type Wettmarkt = 'sieger' | 'doppelt' | 'tore' | 'beide' | 'vorsprung' | 'halbzeit' | 'ergebnis';
/** Woher das Spiel stammt: Vereinsspiele, Jugendwettbewerbe oder Turniere der Nationalteams */
export type Wettart = 'verein' | 'jugend' | 'land';
/** Ein Tipp auf einem Wettschein. Namen und Quote gelten wie bei der Abgabe. `aus`: gewonnen, verloren oder ohne Wertung */
export interface Tipp { art: Wettart; liga: string; spiel: string; datum: string; h: string; a: string; markt: Wettmarkt; wahl: string; quote: number; aus?: 'ja' | 'nein' | 'storno'; ende?: [number, number] }
/** `richtige`: Bei Systemwetten zählen alle Kombinationen aus so vielen Tipps. `einsatz` gilt für den ganzen Schein. */
export interface Wettschein { id: number; datum: string; einsatz: number; richtige: number; tipps: Tipp[]; stand: 'offen' | 'gewonnen' | 'verloren' | 'storno' | 'ausgezahlt'; auszahlung?: number }
/** Schwere eines Verstoßes: 0 fremde Wettbewerbe, 1 eigener Wettbewerb, 2 eigene Mannschaft, 3 gegen die eigene Mannschaft */
export type Wettschwere = 0 | 1 | 2 | 3;
export interface Ermittlung { seit: string; urteil: string; schwere: Wettschwere; antwort?: 'gestehen' | 'leugnen' | 'schweigen' }
export interface Lottoschein { datum: string; zahlen: number[][]; superzahl: number; einsatz: number }
export interface Lottoziehung { datum: string; zahlen: number[]; superzahl: number; jackpot: number; /** Einsatz und Gewinn des Nutzers und seine beste Reihe */ einsatz: number; gewinn: number; klasse?: string }
/* ---------- Eigener Verein (besitz.ts) ---------- */
export type Anteilsart = 'alt' | 'verein' | 'investor' | 'aufkaeufer';
/** Anteile in Prozent des Kapitals, mit einer Nachkommastelle */
export interface Anteilseigner { name: string; art: Anteilsart; anteil: number; seit: string }
/** `streu`: frei gehandelte Anteile in Prozent, `verlauf`: Wochenkurse, `handel`: im Monat gehandelte Punkte, `pflicht`: Pflichtangebot ist ergangen */
export interface Boerse { seit: string; stueck: number; ausgabe: number; kurs: number; streu: number; verlauf: number[]; handel?: [monat: string, punkte: number]; pflicht?: true }
export type Langziel = 'aufstieg' | 'europa' | 'titel' | 'stadion' | 'jugend' | 'finanzen';
/** `start`: Ausgangswert, `soll`: geforderter Wert. Die Frist endet mit der Saison `bis`. */
export interface Besitzziel { art: Langziel; seit: number; bis: number; start: number; soll: number }
/** `ganz`: Jemand will alle Anteile des Nutzers. `rueck`: Ein Mitgesellschafter will aussteigen und bietet dem Nutzer seine Anteile an. */
export interface Anteilsangebot { id: number; art: 'ganz' | 'rueck'; von: string; anteil: number; preis: number; frist: string }
export interface Besitzstation { verein: string; name: string; von: string; bis?: string; gezahlt: number; erloes?: number; grund?: string }
export interface Besitz {
  /** Eigener Anteil in Prozent, 0 ohne Verein */ anteil: number; /** 50+1: Die Mitglieder behalten die Mehrheit der Stimmen */ mitglieder: boolean;
  /** Bezahlt für Anteile, in den Verein gesteckt, entnommen */ gezahlt: number; eingelegt: number; entnommen: number;
  andere: Anteilseigner[]; boerse?: Boerse; ziel?: Besitzziel; angebote: Anteilsangebot[]; /** Seit wann ein Käufer gesucht wird */ sucht?: string;
  /** Nach einer Insolvenz: So viel muss der Besitzer bis zum Stichtag einlegen */ rettung?: { betrag: number; bis: string };
  /** Saison der letzten Entnahme und der letzten Anteilsvergabe */ entnahme?: number; runde?: number; stationen: Besitzstation[];
}
export interface Privat {
  /** Vermögen in Euro */ konto: number; /** Tag, Betrag, Zweck, das Neueste zuerst */ buch: [string, number, string][];
  /** Eigene Zufallsfolge, damit Wetten und Casino den Lauf der Spielwelt nicht ändern */ zufall: number; nr: number;
  scheine: Wettschein[]; /** Auffälligkeit der Wetten und bisherige Verstöße nach Schwere */ verdacht: number; verstoesse: [number, number, number, number];
  ermittlung?: Ermittlung; /** Sperre durch das Sportgericht */ sperre?: { seit: string; bis: string }; akte: { datum: string; text: string }[];
  /** Selbst gesetzte Grenze für Verluste im Monat, `verlust` sind Einsätze minus Gewinne in diesem Monat */ limit?: number; monat: { ab: string; start: number; wetten: number; casino: number };
  /** Angefangene Runde an einem Tisch im Casino. Nur `kern/casino` kennt den Inhalt. */ tisch?: { spiel: string; [feld: string]: any };
  lotto: Lottoschein[]; ziehungen: Lottoziehung[]; jackpot: number; /** Je Spiel: Runden, Einsätze, Gewinne, höchster Gewinn */ bilanz: Record<string, [number, number, number, number]>;
}
/* ---------- Karriere als Fußballer ---------- */
export type Trainingsziel = 'tempo' | 'schuss' | 'passen' | 'dribbling' | 'flanken' | 'kopfball' | 'defensive' | 'physis' | 'ausdauer' | 'ruhe' | 'reflexe' | 'strafraum' | 'eins' | 'fuss';
export type Belastung = 'locker' | 'normal' | 'hart';
export type Gespraechsthema = 'einsatz' | 'rat' | 'vertrag' | 'wechsel' | 'leihe' | 'bleiben';
/** Angebot an den eigenen Spieler. `verlaengerung` kommt vom eigenen Verein. */
export interface Spielerangebot { id: number; verein: string; art: 'wechsel' | 'leihe' | 'verlaengerung'; abloese: number; gehalt: number; handgeld: number; jahre: number; frist: string; aussicht: Aussicht; nachverhandelt?: boolean }
export type Aussicht = 'stamm' | 'rotation' | 'ergaenzung' | 'perspektive';
/** Persönliches Saisonziel. `beteiligungen` sind Tore und Vorlagen, `note` ist der Schnitt. */
export interface Spielerziel { art: 'einsaetze' | 'beteiligungen' | 'note'; soll: number; /** Stand, als das Ziel gesetzt wurde */ ab: number }
export interface Eigenspiel { id: string; datum: string; gegner: string; heim: boolean; erg: [number, number]; rolle: 'startelf' | 'eingewechselt' | 'bank' | 'tribuene' | 'ausfall'; min: number; note?: number; tore: number; vor: number }
export interface Spielerich {
  id: string; /** Verein, für den die Angaben gelten */ verein: string; /** Vertrauen des Trainers, 0 bis 100 */ trainer: number; /** Trainer, der dieses Vertrauen hat */ chef: string;
  training: { ziel: Trainingsziel; last: Belastung }; /** Eigene Spielweise auf dem Platz */ verhalten?: Anweisung;
  /** Ab wann ein Thema wieder besprochen werden kann */ gespraeche: Partial<Record<Gespraechsthema, string>>; /** So lange gilt die Zusage für mehr Einsätze */ versprochen?: string; wunsch?: 'wechsel' | 'leihe';
  angebote: Spielerangebot[]; ziele: Spielerziel[]; spiele: Eigenspiel[]; /** Alles, was der Spieler bisher verdient hat */ verdient: number; /** Beste Stärke der Laufbahn */ beste: number;
  /** Wann der Nutzer einem Verein abgesagt hat */ abgesagt?: Record<string, string>;
  /** Turnier, zu dem die Nominierung schon gemeldet ist */ turnier?: string;
}
export interface Welt {
  /** Punkte der letzten fünf Jahre im Europapokal und Wirkung auf das Fernsehgeld, je Land */ wirtschaft?: { laender: Record<string, { punkte: number[]; faktor: number }> };
  medizin?: Medizin; kabine?: Kabine; /** Nur für ein einzelnes Jugend- oder Länderspiel gebaut, wird nie gespeichert: ohne Kabine und Chemie */ nebenwelt?: true;
  /** Fehlt in älteren Spielständen, bis Zeit vergeht (privat.ts) */ privat?: Privat;
  geschichte?: Geschichte;
  /** Kennung der Kaderdatei, deren Angaben schon übernommen sind */ daten?: string;
  jugend?: Jugend;
  medien?: Medien; messenger?: Messenger;
  version: number; id: string; name: string; saat: number; zufall: number;
  datum: string; saison: number; modus: Modus; /** Leer, solange der Nutzer keinen Verein hat */ verein: string; nutzer: string;
  datenstand: string; ligen: Liga[]; vereine: Record<string, Verein>; spieler: Record<string, Spieler>;
  /** Fehlt in Spielständen, die vor den Pokalen angelegt wurden, bis zur nächsten Saison. */ pokale?: Pokal[]; europa?: { plaetze: Record<string, Record<string, number>>; gaeste: Record<string, string[]> };
  /** Laufbahn des Nutzers (karriere.ts). `ruf` liegt auf derselben Skala wie das Vereinsniveau. */
  laufbahn?: { verein: string; /** Amt als Nationaltrainer, `verein` ist dann leer */ land?: string; amt?: Amt; von: string; bis?: string; grund?: string }[]; ruf?: number; vorstand?: Vorstand; vertrag?: { bis: string; gehalt: number }; letzteLiga?: string;
  berater?: { auftrag: 'ruhig' | 'offen' | 'aktiv'; land: string | null; /** Gesuchtes Amt */ amt?: Amt }; jobs?: Job[]; stellen?: Stelle[]; /** Trainer ohne Verein */ trainerfrei?: string[];
  scouting?: Scouting; stab?: Stab; /** Profile nach Namen */ trainer?: Record<string, Trainerprofil>; trainerwelt?: Trainerwelt;
  /** Genaues Amt des Nutzers und Modus zu Beginn der Karriere */ amt?: Amt; start?: Spielart; fuehrung?: Fuehrung; /** Laufende Bewerbung im eigenen Verein */ anfrage?: { amt: Amt; am: string }; sperre?: string;
  /** Arbeit als Co-Trainer oder Jugendtrainer */ arbeit?: Trainerarbeit; /** Der Co-Trainer vertritt den entlassenen Cheftrainer */ interim?: { seit: string; gefragt?: boolean };
  /** Der Spieler, den der Nutzer verkörpert (spielerkarriere.ts). Fehlt in allen anderen Karrieren. */ ich?: Spielerich;
  /** Karriere als Klubbesitzer. `amt` ist dann `praesident`. Fehlt in allen anderen Karrieren. */ besitz?: Besitz;
  /** Gemeinsamer Modus: Der Nutzer ist Sportdirektor, Cheftrainer und Spieler zugleich. `amt` ist dann `sportdirektor`. */ vereint?: boolean;
  spiele: Spiel[]; post: Nachricht[]; archiv: SaisonArchiv[]; zaehler: number;
  /** Amt als Nationaltrainer. Nur ohne Verein möglich. */ nationaltrainer?: Nationaltrainer; verband?: { stellen: Verbandsstelle[]; angebote: Verbandsangebot[] };
  /** Fehlt, bis eine Kaderdatei mit Nationalteams geladen wurde */ nationen?: Record<string, Nation>; turniere?: Turnier[]; turnierarchiv?: Turnierarchiv[];
  /** Rivalitäten und Freundschaften, die im Spiel entstehen (fans.ts) */ fankultur?: Fankultur;
  /** Wichtige Ereignisse der Fußballwelt, das jüngste zuerst (vereinswelt.ts) */ chronik?: Weltereignis[];
  /** Spieler, die ihre Karriere beendet haben (ehemalige.ts) */ ehemalige?: Ehemaliger[];
  wechsel: Wechsel[]; angebote: Angebot[]; wuensche: string[]; ziel?: number; gespraeche: Record<string, { n: number; bis: string; leihe?: boolean; weiter?: number; klausel?: boolean }>; /** Ausstiegsklauseln der Startverträge sind angelegt */ klauseln?: boolean;
}

/** Format der importierten Startdaten (erzeugt vom Import-Werkzeug im Daten-Repository). */
export interface Startdaten {
  format: 1; stand: string; status: string;
  wettbewerbe: { id: string; name: string; land: string; stufe: number; art?: 'u21'; ueber?: string[]; spielplan?: { tag: number; datum: string; h: string; a: string }[] }[];
  /** Echte Superpokale der ersten Saison. Zwei Spiele sind Halbfinals, dann steht der Termin des Finales dabei. */
  superpokale?: { land: string; spiele: { datum: string; h: string; a: string; ort?: string }[]; finale?: string; ort?: string }[];
  /** Kader der Nationalteams (Quelle: Wikipedia). Wer nicht in der Spielwelt vorkommt, tritt nur für sein Land an. */
  nationen?: { id: string; name: string; konf: Konf; punkte: number | null; kader: Auswahlspieler[] }[];
  /** Nachwuchs: echte Spieler `[Verein, Name, Nation, Geburt, Position]`, echte Gruppen je `Land-Alter`, Teilnehmer des Meisterwegs der Youth League `[Land, Verein]` */
  jugend?: { stand: string; spieler: [verein: string, ...Jugendangabe][]; gruppen: Record<string, string[][]>; meister: [string, string][]; rang: string[] };
  /** Echte Ansetzungen: erste Runde des DFB-Pokals und Ligaphasen der Europapokale */
  pokale?: { id: string; spiele: { tag: number; datum: string; h: string; a: string }[] }[];
  /** Übliche Taktik echter Trainer, nach Namen */
  trainer?: Record<string, Trainertaktik>;
  /** Geburtsdatum und Land echter Trainer (Wikidata) und die Trainer der Nationalteams (Wikipedia). Wo eine Stelle frei ist, fehlt das Land. */
  trainerdaten?: { abruf: string; leute: Record<string, { geb?: string; nat?: string; quelle?: string }>; nationaltrainer: Record<string, string> };
  vereine: { id: string; name: string; kurz: string; farbe: string; land?: string; liga: string; stadion: string; kapazitaet: number; trainer: string; formation: string; staerke: number; hauptverein?: string; ort?: [number, number]; quelle: Verein['quelle'] }[];
  spieler: { name: string; nr: number; nat: string; geb: string | null; /** Nur der Jahrgang ist belegt, der Tag erfunden */ gebStatus?: Herkunft; cm: number | null; pos: Pos; posStatus: Herkunft; verein: string; leiheVon: string | null; leiheAn: string | null; staerke: number | null;
    /** Eingeschätzter Spielstil und persönliche Stärken und Schwächen (Kürzel aus stile.ts) */
    stil?: string; profil?: Record<string, number>; aussehen?: Aussehen; /** Kennungen der Jugendklubs und früheren Vereine, soweit sie im Spiel vorkommen */ jugend?: string[]; frueher?: string[] }[];
}
