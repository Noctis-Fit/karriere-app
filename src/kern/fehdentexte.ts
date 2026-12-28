/** Texte für öffentliche Auseinandersetzungen. Alles ist erfunden und bleibt beim Sport. {a} und {b}: die Beteiligten, {v} und {w}: ihre Vereine, {e}: Ergebnis aus Sicht von a, {n}: Name des Nutzers */
import type { Fehdenart } from './typen.ts';

type Runde = readonly string[];
/** `auftakt` und `nachlegen` spricht a, `antwort` und `konter` spricht b. `friedenA` und `friedenB` beenden den Streit versöhnlich. */
export interface Drehbuch { titel: string; auftakt: Runde; antwort: Runde; nachlegen: Runde; konter: Runde; friedenA: Runde; friedenB: Runde }
export const DREHBUCH: Record<Fehdenart, Drehbuch> = {
  talk: {
    titel: 'Nachspiel im Fernsehen',
    auftakt: ['Was {b} bei {e} erzählt hat, kann man so nicht stehen lassen. Nicht einmal im Fernsehen.', 'Ich habe mir die Sendung noch einmal angesehen. {b} liegt immer noch falsch.', '{b} hat bei {e} viel geredet. Ich habe auf ein Argument gewartet. Ich warte noch.'],
    antwort: ['{a} hatte in der Sendung zwanzig Minuten Zeit für diesen Satz.', 'Auf dem Heimweg fallen einem immer die besten Antworten ein, {a}. Diese gehört nicht dazu.', 'Schön, dass {a} jetzt aufgewacht ist.'],
    nachlegen: ['Nächste Sendung, gleicher Tisch, {b}. Ich bringe Notizen mit.', 'Fakten, {b}. Die gibt es auch ohne Kaffee.'],
    konter: ['Ich bringe die Tabelle mit, {a}. Darf man die bei dir noch zeigen?', 'Mit Vergnügen. Der Stuhl neben mir ist frei.'],
    friedenA: ['Habe mit {b} telefoniert. Wir sind uns weiter uneinig, aber sehr freundlich.'], friedenB: ['{a} zahlt den nächsten Kaffee. Damit ist für mich alles gesagt.'],
  },
  trainer: {
    titel: 'Zoff nach dem Spiel',
    auftakt: ['Wer so auf Zeit spielt wie {w}, sollte hinterher nicht von Fußball reden.', '{w} hat heute vor allem mit dem Schiedsrichter gespielt. Mit dem Ball weniger.', 'Ich habe {b} nach dem Spiel gesagt, was ich von dieser Spielweise halte. Das bleibt auch so.'],
    antwort: ['{a} darf sich gern noch einmal das Spiel ansehen. Diesmal ganz.', 'Interessant, was {a} gesehen haben will. Ich stand am selben Spielfeldrand.', 'Ausreden trainiert {v} offenbar mehr als Standards.'],
    nachlegen: ['Das nächste Duell kommt. Dann sehen wir, wer hier Ausreden braucht.', 'Von {b} lasse ich mir Fußball nicht erklären.', 'Schöne Worte, {b}. Auf dem Platz habe ich davon wenig gesehen.'],
    konter: ['Im Kalender steht das nächste Duell schon dick markiert.', 'Ich schicke {a} gern eine Einladung zu unserem Training. Zuschauen kostet nichts.', 'Wer laut wird, dem fehlen meistens die Argumente.'],
    friedenA: ['Habe gerade mit {b} telefoniert. Zwei Sturköpfe, ein Kaffee, Thema erledigt.'], friedenB: ['{a} und ich haben gesprochen. Hitze des Spiels, mehr war das nicht.'],
  },
  spieler: {
    titel: 'Zwei Spieler geraten aneinander',
    auftakt: ['Manche Gegenspieler treffen den Knöchel öfter als den Ball. Grüße an {b}.', '{b} redet 90 Minuten lang. Gespielt wird übrigens mit den Füßen.', 'Den Zweikampf mit {b} schaue ich mir heute Abend noch dreimal an. Mit Vergnügen.'],
    antwort: ['Wer beim ersten Kontakt fällt, sollte Schwimmer werden, {a}.', 'Lustig, {a}. Auf dem Platz warst du deutlich leiser.', 'Ich habe {a} im Spiel gar nicht bemerkt. Alles gut bei dir?'],
    nachlegen: ['Notiert, {b}. Bis zum nächsten Mal.', '{b} hat mehr Meinungen als Ballkontakte.', 'Frag deine Mitspieler, {b}. Die haben meinen Rücken oft genug gesehen.'],
    konter: ['Bring beim nächsten Mal Schienbeinschoner mit.', 'Du postest schneller, als du läufst, {a}.', 'Wir sehen uns im nächsten Duell. Ich freue mich darauf.'],
    friedenA: ['Alles geklärt mit {b}. Trikottausch beim nächsten Spiel.'], friedenB: ['{a} hat mir geschrieben. Guter Typ, schlechter Abend. Weiter geht es.'],
  },
  vereine: {
    titel: 'Die Vereine sticheln',
    auftakt: ['Endstand {e}. Falls bei {w} jemand die Uhr angehalten hat: Es bleibt dabei.', 'Wir haben noch Platz im Fundbüro. {w} hat heute drei Punkte liegen lassen.', 'Hausaufgabe für {w}: Tore schießen. Abgabe bis zum nächsten Duell.'],
    antwort: ['Ein Sieg, und das Social-Media-Team von {v} dreht durch. Gönnt es ihnen, so oft passiert das nicht.', 'Screenshot gemacht. Wir melden uns nach dem nächsten Duell.', 'Schön, dass bei {v} wenigstens der Humor funktioniert.'],
    nachlegen: ['{w} macht Screenshots. Wir machen Punkte.', 'Wir hätten {w} ja markiert, aber die Verteidigung war schon nicht da.'],
    konter: ['Bitte weitermachen. Unsere Kabine hat einen neuen Aushang.', 'Wir zählen am Saisonende. Ihr könnt mitzählen, wir helfen gern.'],
    friedenA: ['Genug gestichelt. Respekt an {w}, bis zum nächsten Duell!'], friedenB: ['Friedensangebot an {v}: Bratwurst im nächsten Duell geht auf uns.'],
  },
  fans: {
    titel: 'Die Fanlager streiten',
    auftakt: ['Auswärtsblock von {w}? Wir dachten, das sei eine Führung durchs Museum.', 'Leiser als der Block von {w} ist nur unsere Bibliothek.', '{w} hat Fans? Man lernt nie aus.'],
    antwort: ['Bei {v} singt sogar der Rasensprenger lauter als die Kurve.', 'Ihr habt eine Choreo gemacht, und niemand hat sie erkannt.', 'Wir hören euch nicht. Wirklich nicht. Ihr seid zu leise.'],
    nachlegen: ['Nächstes Mal bringen wir euch ein Liederbuch mit.', 'Eure Trommel hat mehr Rhythmus als euer Mittelfeld.'],
    konter: ['Beim nächsten Duell gibt es Ohrstöpsel am Eingang. Für euch.', 'Zählt eure Pokale, wir zählen derweil eure freien Plätze.'],
    friedenA: ['Okay, eure Choreo war stark. Sagt es keinem weiter.'], friedenB: ['Ein Bier zusammen vor dem nächsten Duell? Danach wieder Rivalen.'],
  },
  transfer: {
    titel: 'Ärger um einen Wechsel',
    auftakt: ['Erst das Wappen küssen, dann zu {w} gehen. Danke für nichts, {b}.', '{b} wechselt zu {w}. Wir haben sein Trikot schon umgenäht.'],
    antwort: ['Ich habe für {v} immer alles gegeben. Ein Wechsel ist kein Verrat.', 'Ich verstehe euren Ärger. Aber Fußball ist mein Beruf, und ich will den nächsten Schritt machen.'],
    nachlegen: ['Der nächste Schritt? Bei der Rückkehr in unser Stadion wird es laut.', 'Treue sieht anders aus, {b}.'], konter: ['Pfeift ruhig. Ich spiele trotzdem gern vor euch.', 'Ich vergesse nicht, was wir zusammen erlebt haben. Ihr hoffentlich auch nicht.'],
    friedenA: ['Wut ist raus. Danke für alles, {b}. Nur gegen uns bitte nicht treffen.'], friedenB: ['Danke für die vielen Nachrichten. {v} bleibt ein Teil von mir.'],
  },
  geruecht: {
    titel: 'Streit um eine Falschmeldung',
    auftakt: ['{b}, meine Nummer habt ihr doch. Ruft vorher an, dann stimmt es auch.', 'Neue Rubrik bei {b}: Märchenstunde. Heute mit mir in der Hauptrolle.'],
    antwort: ['Wir stehen zu unserer Recherche, {a}. Im Fußball ändern sich Dinge schnell.', 'Unsere Quelle war sich sicher. Vielleicht fragst du mal in deinem Umfeld nach, {a}.'],
    nachlegen: ['Eure Quelle ist wohl ein Zufallsgenerator.', 'Ich spende für jede richtige Meldung von {b}. Es bleibt billig.'], konter: ['Danke für die Reichweite, {a}. Interview jederzeit gern.', 'Wir drucken das aus und hängen es in die Redaktion.'],
    friedenA: ['{b} hat sich gemeldet und die Sache klargestellt. Passt für mich.'], friedenB: ['Wir lagen falsch. Entschuldigung, {a}. Das nächste Mal rufen wir an.'],
  },
  kritik: {
    titel: 'Trainer gegen Presse',
    auftakt: ['Hat {b} noch einen Plan? {v} spielt, als hätte jemand die Taktiktafel verlegt.', 'ABSTIMMUNG IN DER REDAKTION: Keiner hier versteht die Aufstellung von {b}.'],
    antwort: ['Mir war nicht klar, dass {a} jetzt auch Trainerlizenzen verteilt.', 'Ich lade {a} ein: eine Woche Training leiten, dann reden wir weiter.'],
    nachlegen: ['Einladung angenommen, {b}. Wir bringen eine Taktiktafel mit.', '{b} antwortet uns schneller, als er wechselt.'], konter: ['Schlagzeilen gewinnen keine Spiele. Schreibt das bitte mal groß.', 'Ich lese das alles. Gleich nach dem Wetterbericht.'],
    friedenA: ['Gutes Gespräch mit {b}. Wir bleiben kritisch, aber fair.'], friedenB: ['Wir haben uns ausgesprochen. {a} macht seinen Job, ich mache meinen.'],
  },
  medien: {
    titel: 'Die Medien zanken',
    auftakt: ['Bei {b} liegt neben jedem Gerücht wohl ein Würfel.', 'Kurze Frage an {b}: Prüft bei euch jemand, bevor ihr auf Senden drückt?'],
    antwort: ['Sagt ausgerechnet {a}. Räumt erst einmal das eigene Archiv auf.', '{a} schreibt über uns, weil sonst niemand über {a} schreibt.'],
    nachlegen: ['Unsere Trefferquote steht im Profil. Eure leider auch, {b}.', 'Wir bieten {b} gern einen Kurs an: Fakten für Anfänger.'], konter: ['Weniger sticheln, mehr recherchieren, {a}.', 'Wir hätten eine Antwort, aber wir prüfen sie noch. Solltet ihr auch mal versuchen.'],
    friedenA: ['Frieden mit {b}. Am Ende lieben wir alle denselben Sport.'], friedenB: ['{a} und wir gehen nächste Woche kicken. Verlierer schreibt den Spielbericht.'],
  },
  transfernews: {
    titel: 'Wer hat recht beim Transfer?',
    auftakt: ['Zur Meldung von {b} über {e}: Meine Informationen sind andere. Wir sprechen uns noch.', 'Bei {e} wäre ich vorsichtig, {b}. Ich höre etwas anderes.'],
    antwort: ['Ich bleibe bei {e} dabei, {a}. Meine Quellen schlafen nie.', '{a}, ruf ruhig noch einmal an. Bei mir steht die Geschichte um {e}.'],
    nachlegen: ['Gerade noch einmal telefoniert, {b}. Ich bleibe bei {e} skeptisch.', 'Laut ist nicht dasselbe wie richtig, {b}. Warten wir ab.'], konter: ['Abwarten, {a}. Wer zuletzt postet, postet am besten.', 'Schreib es dir in den Kalender, {a}. Bei {e} reden wir bald wieder.'],
    friedenA: ['{b} und ich haben gewettet: Wer bei {e} falschliegt, zahlt das Eis.'], friedenB: ['{a} ist ein guter Kollege. Bei {e} entscheidet am Ende die Zeit.'],
  },
  hottake: {
    titel: 'Widerspruch gegen eine steile These',
    auftakt: ['Bei allem Respekt, {b}: Da bin ich komplett anderer Meinung.', '{b}, das kannst du nicht ernst meinen. Schau dir die Spiele noch einmal an.', 'Steile These, {b}. Leider nur steil und keine These.'],
    antwort: ['Ich nehme davon kein Wort zurück, {a}. Ich lege sogar noch eins drauf!', 'Wenn alle widersprechen, liege ich meistens richtig, {a}.'],
    nachlegen: ['Lauter wird es dadurch nicht richtiger, {b}.', 'Ich hebe mir deine These auf, {b}. Wir lesen sie am Saisonende gemeinsam.'], konter: ['Heb sie ruhig auf, {a}. Am besten eingerahmt.', 'Unpopuläre Meinung, {a}: Du weißt längst, dass ich recht habe.'],
    friedenA: ['{b} und ich haben telefoniert. Einig sind wir uns nicht, aber gelacht haben wir.'], friedenB: ['{a} hat gute Argumente. Meine sind trotzdem lauter. Alles gut zwischen uns.'],
  },
  nutzer: {
    titel: 'Jemand legt sich mit dir an',
    auftakt: ['{n} redet viel über Pläne. Gesehen habe ich gegen uns keinen.', 'Vielleicht erklärt mir {n} einmal, was {w} da eigentlich spielen will.', '{n} grüßt freundlich und beschwert sich dann beim vierten Offiziellen. Kann man machen.'],
    antwort: ['Danke für die Analyse, {a}. Die Tabelle erkläre ich dir gern beim nächsten Mal.', 'So viel Aufmerksamkeit von {a}. Wir müssen etwas richtig machen.'],
    nachlegen: ['Humor hat {n} wenigstens. Bis zum nächsten Duell.', '{n} antwortet schneller als seine Abwehr.'], konter: ['Ich mag laute Gegner. Umso stiller wird es nach dem Abpfiff.', 'Notiert, {a}. Unsere Mannschaft hat es auch gelesen.'],
    friedenA: ['{n} und ich haben uns ausgesprochen. Nächstes Mal wieder auf dem Platz.'], friedenB: ['Mit {a} ist alles geklärt. Emotionen gehören zu diesem Sport.'],
  },
};
export const FEHDENECHO = ['Popcorn ist fertig.', 'Team {a}!', 'Team {b}!', 'Endlich mal wieder was los hier.', '{b} hat hier klar verloren.', 'Punkt für {a}.', 'Klärt das auf dem Platz!', 'Ich lese nur noch mit und lache.', 'Das nächste Duell wird ein Fest.', 'Kann bitte jemand das WLAN abschalten?'] as const;
export const VERPUFFT = ['{a} gegen {b}: Seit gestern herrscht Funkstille. Versöhnt klingt anders.', 'Keine Antwort mehr: Der Streit zwischen {a} und {b} ruht. Vorerst.'] as const;
export const REAKTIONSVIDEO = ['{a} gegen {b}: Auf wessen Seite seid ihr?', 'Ich fasse den Streit zwischen {a} und {b} in 20 Sekunden zusammen.'] as const;
/** Was der Nutzer schreibt */
export const EINMISCHUNG = {
  fuer: ['Hier muss ich {x} recht geben.', 'Ich stehe in dieser Sache bei {x}.'], schlichten: ['Leute, es ist Fußball. Setzt euch zusammen und redet miteinander.', 'Ich lade beide Seiten auf einen Kaffee ein. Die Rechnung geht auf mich.'], oel: ['Also ich habe mir dazu Popcorn geholt. Macht bitte weiter.', 'War das schon alles? Da geht doch noch mehr.'],
} as const;
/** Abrechnung zwischen Plorian Bettenberg und Mario Bambizimo, sobald sich das Gerücht geklärt hat. `zweifel` spricht, wer es angezweifelt hat, `melder`, wer es gemeldet hat. */
export const FAZIT = { zweifel: ['Punkt für dich, {b}. Bei {e} lagst du richtig, das Eis geht auf mich.', 'Ich muss es zugeben, {b}: Deine Meldung zu {e} hat gestimmt.'], melder: ['Du hattest recht, {a}. Bei {e} lag ich daneben.', 'Bei {e} habe ich mich geirrt. Glückwunsch, {a}, der Punkt geht an dich.'] } as const;
