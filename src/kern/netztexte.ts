/**
 * Texte der drei simulierten Netzwerke. Alles ist erfunden. Platzhalter wie in medientexte.ts.
 */
export type Laune = 'gut' | 'neutral' | 'schlecht';
/** Bildunterschriften für Linsensalat, Schlüssel: Thema und Absender. Fehlt einer, gilt der Text von Meckerecke. */
export const FOTOTEXTE: Record<string, readonly string[]> = {
  'sieg.verein': ['Drei Punkte. Wischt durch für die Bilder des Tages.', 'Diese Gesichter sagen alles.', 'Ein Sieg, viele Helden.'],
  'sieg.spieler': ['Das Gefühl nach dem Abpfiff.', 'Team.', 'Danke für diese Stimmung!', 'Genau dafür trainieren wir.'],
  'tore.spieler': ['Heute hat einfach alles gepasst.', 'Der Ball kommt mit nach Hause.'],
  'derbysieg.verein': ['DERBYSIEGER. Bild speichern, einrahmen, aufhängen.'],
  'remis.verein': ['Ein Punkt, viele Zweikämpfe.'],
  'niederlage.verein': ['Kein Filter hilft heute. Danke für euren Support.'],
  'zugang.verein': ['Neues Gesicht, neues Trikot. Herzlich willkommen, {s}!'],
  'zugang.spieler': ['Neues Zuhause.', 'Kapitel eins bei {v}.'],
  'abgang.verein': ['Danke für alles, {s}.'],
  'vertrag.spieler': ['Unterschrieben. Ich bleibe!', 'Da, wo ich hingehöre.'],
  'geburtstag.spieler': ['Ein Jahr weiser. Angeblich.', 'Kuchen gibt es nur heute.'],
  'jubilaeum.spieler': ['So viele Spiele, so viele Erinnerungen.'],
  'comeback.spieler': ['Endlich wieder Rasen unter den Schuhen.'],
  'ausfall.spieler': ['Tag eins auf dem Weg zurück.'],
  'ausbau.verein': ['Baustelle betreten verboten. Zuschauen erlaubt.'],
  'neutrainer.verein': ['Erster Tag, erste Skizze an der Tafel. Willkommen, {t}!'],
  'titel.verein': ['DAS DING GEHÖRT UNS!'],
  'form.spieler': ['Selbstvertrauen kommt mit jedem Spiel.'],
};
/** Bildunterschriften für Zappelfilm */
export const FILMTEXTE: Record<string, readonly string[]> = {
  'sieg.verein': ['Das Tor des Tages, so oft ihr wollt.', 'Ton an. Kurve hören.', 'POV: Du stehst heute in unserer Kurve.'],
  'tore.spieler': ['Einmal in Zeitlupe bitte.', 'Wenn der Ball macht, was du willst.'],
  'derbysieg.verein': ['Derby. Sieg. Kurve. Mehr muss man nicht sagen.'],
  'zugang.verein': ['{s} hat den Weg zur Kabine gefunden.', 'Trikot an, Kamera an: {s} ist da.'],
  'comeback.spieler': ['Tag 1 gegen heute.'],
  'titel.verein': ['Wer hat den Pokal zuletzt gesehen?'],
  'form.spieler': ['Training zahlt sich aus.'],
  'lobspieler.presse': ['Edit: {s} in Bestform.', 'Ich könnte {s} den ganzen Tag zuschauen.'],
  'provokation.trainer': ['Er hat es wirklich gesagt. Unsere Antwort kommt am Spieltag.'],
};
/** Beiträge aus dem Alltag, ohne Anlass in der Spielwelt. `wer` nennt den Absender. */
export const ALLTAG: { netz: 'linsensalat' | 'zappelfilm' | 'meckerecke'; wer: 'verein' | 'spieler' | 'fan'; motiv?: string; story?: true; laune?: Laune; text: string }[] = [
  { netz: 'linsensalat', wer: 'verein', motiv: 'stadion', text: 'Unser Wohnzimmer. Wer war zuletzt da?' },
  { netz: 'linsensalat', wer: 'verein', motiv: 'training', text: 'Dienstag, zehn Uhr, voller Einsatz.' },
  { netz: 'linsensalat', wer: 'verein', motiv: 'taktik', text: 'Psst. Mehr zeigen wir nicht.' },
  { netz: 'linsensalat', wer: 'verein', motiv: 'bus', story: true, text: 'Abfahrt!' },
  { netz: 'linsensalat', wer: 'spieler', motiv: 'training', text: 'Extraschicht.' },
  { netz: 'linsensalat', wer: 'spieler', motiv: 'portrait', text: 'Fokus.' },
  { netz: 'linsensalat', wer: 'spieler', motiv: 'kabine', text: 'Bester Arbeitsplatz der Welt.' },
  { netz: 'linsensalat', wer: 'spieler', motiv: 'trick', story: true, text: 'Kleiner Zeitvertreib nach dem Training' },
  { netz: 'linsensalat', wer: 'spieler', motiv: 'kabine', story: true, text: 'Wer hat meine Schuhe gesehen?' },
  { netz: 'linsensalat', wer: 'fan', motiv: 'kurve', text: 'Mein Platz. Seit vielen Jahren.' },
  { netz: 'linsensalat', wer: 'fan', motiv: 'stadion', text: 'Flutlicht ist das schönste Licht.' },
  { netz: 'zappelfilm', wer: 'verein', motiv: 'tanz', text: 'Die Kabine hat den Rhythmus. Fast alle jedenfalls.' },
  { netz: 'zappelfilm', wer: 'verein', motiv: 'trick', text: 'Wie viele Berührungen schafft ihr? #BallHochChallenge' },
  { netz: 'zappelfilm', wer: 'verein', motiv: 'bus', text: 'Auswärtsfahrt: Wer schläft zuerst ein?' },
  { netz: 'zappelfilm', wer: 'verein', motiv: 'training', text: 'Aufwärmen, aber mit Musik.' },
  { netz: 'zappelfilm', wer: 'spieler', motiv: 'trick', text: 'Meine Runde für die #BallHochChallenge. Du bist dran!' },
  { netz: 'zappelfilm', wer: 'spieler', motiv: 'tanz', text: 'Wette verloren.' },
  { netz: 'zappelfilm', wer: 'spieler', motiv: 'training', text: 'Drei Übungen für einen schnellen Antritt.' },
  { netz: 'zappelfilm', wer: 'fan', motiv: 'kurve', text: 'Gänsehaut. Jedes einzelne Mal.' },
  { netz: 'zappelfilm', wer: 'fan', motiv: 'trick', text: 'Ich gegen den Ball, Runde 214. #BallHochChallenge' },
  { netz: 'zappelfilm', wer: 'fan', motiv: 'stadion', text: 'So sieht mein perfekter Samstag aus. #Stadionliebe' },
  { netz: 'zappelfilm', wer: 'fan', motiv: 'taktik', text: 'Taktik in 30 Sekunden: So knackt man eine Abwehrkette.' },
  { netz: 'meckerecke', wer: 'fan', text: 'Unpopuläre Meinung: Ecken gehören kurz ausgeführt.' },
  { netz: 'meckerecke', wer: 'fan', text: 'Ich habe heute im Büro nur über Fußball geredet. Produktiver Tag.' },
  { netz: 'meckerecke', wer: 'fan', text: 'Wer fährt am Wochenende mit?' },
];
/** Geschichten am Spieltag */
export const SPIELTAG = ['SPIELTAG! Heute gegen {g}.', 'Heute zählt es. {g} wartet.', 'Trikot an, Schal um. Es geht gegen {g}.'] as const;
/** Kommentare nach Netzwerk und Laune */
export const KOMMENTARE: Record<'linsensalat' | 'zappelfilm' | 'meckerecke', Record<Laune, readonly string[]>> = {
  meckerecke: { gut: ['Genau so!', 'Mehr davon.', 'Endlich sagt es mal einer.'], neutral: ['Sehe ich anders, aber gut.', 'Steile These.', 'Quelle: Vertrau mir.', 'Bin dabei.'], schlecht: ['Schwach.', 'Muss das sein?', 'Reden könnt ihr.'] },
  linsensalat: { gut: ['Was für ein Bild!', 'Neuer Hintergrund fürs Handy.', 'Gänsehaut.', 'Einfach nur stark.', 'Liebe geht raus!', 'Das hänge ich mir hin.'], neutral: ['Schönes Foto.', 'Wo ist das?', 'Grüße aus dem Fanblock!', 'Die Schuhe, bitte verlinken.', 'Bester Verein.'], schlecht: ['Weniger Fotos, mehr Tore.', 'Kein guter Tag für Bilder.', 'Schaut lieber auf die Tabelle.'] },
  zappelfilm: { gut: ['Zum zehnten Mal angeschaut.', 'Ich bin nicht am Weinen, du bist am Weinen.', 'Der Ton dazu ist perfekt.', 'Gib dem Social-Media-Team eine Gehaltserhöhung.', 'Legendär.'], neutral: ['Wer schaut das auch nachts?', 'Teil zwei bitte!', 'Mein Rekord liegt bei vier.', 'Der ganz links ist mein Lieblingsmensch.', 'Und jetzt mit dem schwachen Fuß.'], schlecht: ['Das Timing dieses Videos ist mutig.', 'Lieber trainieren.', 'Ich scrolle dann mal weiter.'] },
};
export const KLAENGE = ['Flutlicht (Beat)', 'Kurvengesang', 'Kabinenbass', 'Ruhige Minuten', 'Schlusspfiff'] as const;
/** Antwort eines Kontos auf einen Kommentar des Nutzers */
export const ANTWORTEN: Record<'lob' | 'dank' | 'konter' | 'witz', { text: string; fan: readonly string[]; spieler: readonly string[]; andere: readonly string[] }> = {
  lob: { text: 'Stark! Weiter so.', fan: ['Er hat mir geantwortet! Bester Tag!', 'Danke, das bedeutet mir viel.'], spieler: ['Danke! Das motiviert.', 'Freut mich sehr, danke.'], andere: ['Vielen Dank!'] },
  dank: { text: 'Danke für die Unterstützung!', fan: ['Immer gern. Bis Samstag!', 'Wir sind immer da.'], spieler: ['Wir geben alles zurück.', 'Zusammen!'], andere: ['Gern geschehen.'] },
  konter: { text: 'Das sehe ich anders. Lass uns nach dem Spiel noch einmal reden.', fan: ['Na gut, ich warte ab.', 'Oha, er liest hier mit!'], spieler: ['Klären wir lieber intern.', 'Verstanden.'], andere: ['Wir bleiben bei unserer Einschätzung.'] },
  witz: { text: 'Ich hatte die Schuhe schon an, aber der Trainer wollte mich nicht aufstellen.', fan: ['Humor hat er!', 'Einwechseln, sofort!'], spieler: ['Zum Glück für uns alle.', 'Probetraining ist morgen um zehn.'], andere: ['Das zitieren wir.'] },
};
/** Direktnachrichten nach Absicht */
export const ABSICHTEN = {
  lob: { name: 'Loben', text: 'Starke Leistung zuletzt. Mach genau so weiter!' },
  mut: { name: 'Aufmuntern', text: 'Kopf hoch. Ich weiß, was du kannst.' },
  interesse: { name: 'Nach einem Wechsel fragen', text: 'Hallo, ich verfolge deinen Weg schon länger. Könntest du dir eine neue Aufgabe vorstellen?' },
  gruss: { name: 'Schreiben', text: 'Hallo, ich wollte mich einfach mal melden. Danke für eure Unterstützung!' },
} as const;
export type Absicht = keyof typeof ABSICHTEN;
export const CHATANTWORT = {
  lob: ['Danke! Das höre ich gern von dir.', 'Danke, ich gebe weiter Gas.'], lobwieder: ['Danke, das hattest du schon geschrieben.'],
  mut: ['Danke, das tut gut. Ich beiße mich durch.', 'Das brauchte ich gerade. Danke.'], mutunnoetig: ['Mir geht es gut, aber danke!'],
  offen: ['Ehrlich gesagt: Ich bin hier nicht glücklich. Sprecht mit meinem Verein.', 'Ein Gespräch kann ich mir gut vorstellen. Der Weg führt über meinen Verein.'], auslauf: ['Mein Vertrag läuft bald aus. Über neue Aufgaben denke ich nach.'],
  treu: ['Danke für das Interesse, aber ich fühle mich hier wohl.', 'Ehrt mich, aber ein Wechsel ist gerade kein Thema für mich.'], frei: ['Ich bin ohne Verein und für Angebote offen.'],
  fan: ['Ich kann nicht glauben, dass du mir schreibst! Wir stehen hinter euch.', 'Danke! Bis zum nächsten Spiel.'], verein: ['Vielen Dank für die Nachricht. Wir leiten sie an die zuständige Abteilung weiter.'], presse: ['Danke für die Nachricht. Für ein Gespräch sind wir jederzeit bereit.'],
} as const;
/** Fans, die dem Nutzer von sich aus schreiben */
export const FANPOST: Record<Laune, readonly string[]> = {
  gut: ['Ich wollte nur Danke sagen. Mein Sohn redet seit Wochen von nichts anderem als der Mannschaft.', 'So viel Spaß hatte ich im Stadion lange nicht mehr. Weiter so!'],
  neutral: ['Darf ich mir für das nächste Heimspiel mehr Mut nach vorn wünschen?', 'Gibt es bald wieder ein öffentliches Training?'],
  schlecht: ['Ich halte dem Verein seit 30 Jahren die Treue. Bitte zeigt uns bald wieder, dass es euch wichtig ist.', 'Wir singen weiter, aber es wird schwerer. Habt ihr einen Plan?'],
};
export const FIRMEN = [['Nordkante', 'Regenjacken'], ['Pausentee Brandt', 'Früchtetee'], ['Laufwerk', 'Sportschuhe'], ['Moosbach Quelle', 'Mineralwasser'], ['Kaltstart', 'Kopfhörer'], ['Radhaus Feldmann', 'Fahrräder']] as const;
/** Fragen der Zuschauer im Livestream. Wirkung: Fans, Vorstand, Mannschaft. */
export const LIVEFRAGEN: { frage: string; antworten: { text: string; w: [number, number, number]; echo: string }[] }[] = [
  { frage: 'Wie ist die Stimmung in der Mannschaft?', antworten: [{ text: 'Richtig gut, die Jungs ziehen mit.', w: [0.6, 0, 0.6], echo: 'Das merkt man auch auf dem Platz!' }, { text: 'Es gibt immer etwas zu verbessern.', w: [0, 0.4, 0], echo: 'Ehrliche Antwort, gut.' }, { text: 'Manche müssen sich mehr zeigen.', w: [0.3, 0, -1], echo: 'Uh, wer ist gemeint?' }] },
  { frage: 'Holt ihr noch neue Spieler?', antworten: [{ text: 'Wir halten die Augen offen.', w: [0.3, 0, 0], echo: 'Das klingt nach einem Ja!' }, { text: 'Ich vertraue diesem Kader.', w: [0, 0, 0.8], echo: 'Auch gut, die Jungs haben es verdient.' }, { text: 'Lasst euch überraschen, es wird groß.', w: [1.2, -0.8, -0.3], echo: 'WAS WISST IHR?' }] },
  { frage: 'Was ist dein Lieblingsessen vor dem Spiel?', antworten: [{ text: 'Nudeln. Ganz klassisch.', w: [0.3, 0, 0], echo: 'Einer von uns.' }, { text: 'Stadionwurst, aber verratet es nicht dem Koch.', w: [0.8, 0, 0.1], echo: 'Mann des Volkes!' }, { text: 'Vor dem Spiel bekomme ich nichts herunter.', w: [0.5, 0, 0], echo: 'Kenne ich als Fan auch.' }] },
  { frage: 'Bekommen junge Spieler mehr Einsätze?', antworten: [{ text: 'Wer sich anbietet, spielt. Egal wie alt.', w: [0.5, 0.2, 0.4], echo: 'Leistung zählt, richtig so.' }, { text: 'Ja, die Jugend ist unsere Zukunft.', w: [0.8, 0, 0], echo: 'Endlich!' }, { text: 'Junge Spieler brauchen Geduld, wir auch.', w: [0, 0.4, 0], echo: 'Verstehe ich, trotzdem schade.' }] },
  { frage: 'Warum sind die Karten so teuer?', antworten: [{ text: 'Ich nehme das Thema mit in den Verein.', w: [0.7, -0.3, 0], echo: 'Danke fürs Zuhören!' }, { text: 'Guter Fußball kostet leider Geld.', w: [-0.9, 0.5, 0], echo: 'Hm. Die Antwort gefällt mir nicht.' }, { text: 'Dafür bin ich der falsche Ansprechpartner.', w: [-0.5, 0, 0], echo: 'Ausgewichen!' }] },
  { frage: 'Welcher Platz ist diese Saison drin?', antworten: [{ text: 'Wir schauen von Spiel zu Spiel.', w: [-0.1, 0.4, 0], echo: 'Der Klassiker.' }, { text: 'Wir wollen besser sein, als alle denken.', w: [0.9, 0, 0.4], echo: 'So will ich das hören!' }, { text: 'Tabellen lese ich erst im Mai.', w: [0.4, 0, 0], echo: 'Haha, stark.' }] },
  { frage: 'Kannst du selbst noch kicken?', antworten: [{ text: 'Im Kreis spielen reicht es noch.', w: [0.5, 0, 0.3], echo: 'Beweisvideo bitte!' }, { text: 'Mein Knie sagt nein.', w: [0.5, 0, 0], echo: 'Meins auch.' }, { text: 'Besser als mancher Stürmer der Konkurrenz.', w: [0.8, -0.4, 0.2], echo: 'Der war gut!' }] },
];
export const LIVECHAT = ['Hallo aus dem Norden!', 'Bin zum ersten Mal live dabei!', 'Grüß bitte die Kurve!', 'Lauter bitte!', 'Bester Verein!', 'Wann ist das nächste Heimspiel?', 'Ich schaue in der Mittagspause.', 'Meine Oma schaut mit!', 'Tor des Monats, ganz klar!', 'Mach das bitte jede Woche.'] as const;
export const GESCHENKE = ['einen Schal', 'eine Eckfahne', 'einen goldenen Ball', 'ein Konfetti-Paket'] as const;
/** Fertige Umfragen. `was` entscheidet, woraus die Kernfunktion die Antworten bildet. */
export const UMFRAGEN = { spieler: 'Wer war zuletzt unser bester Mann?', position: 'Wo brauchen wir am ehesten Verstärkung?', ziel: 'Was trauen wir uns in dieser Saison zu?' } as const;
export type Umfrageart = keyof typeof UMFRAGEN;
export const ANTWORTWAHL = Object.entries(ANTWORTEN).map(([id, a]) => ({ id: id as keyof typeof ANTWORTEN, text: a.text }));
