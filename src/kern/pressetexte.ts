/**
 * Fragen und Antworten für Pressekonferenzen und Talkshows. Alles ist erfunden.
 * Jede Frage hat drei Antworten in fester Reihenfolge: sachlich, mit Gefühl, provokant. Die Zahlen sind die Wirkung auf Fans, Vorstand und Mannschaft.
 * {v}: eigener Verein, {g}: Gegner, {t}: Trainer des Gegners, {c}: eigener Trainer, {s}: Spieler, {e}: Ergebnis aus eigener Sicht, {n}: Zahl, {x}: Zusatz
 */
import type { Modus } from './typen.ts';
export type Lage = 'allgemein' | 'derby' | 'favorit' | 'aussenseiter' | 'krise' | 'lauf' | 'verletzt' | 'inform' | 'formtief' | 'geruecht' | 'gegnerwort' | 'pokal' | 'spitzenspiel' | 'keller' | 'auftakt' | 'verfolger'
  | 'sieg' | 'hochsieg' | 'remis' | 'niederlage' | 'klatsche' | 'derbysieg' | 'derbyniederlage' | 'held' | 'rot' | 'spaet' | 'pokalaus' | 'elfmeter' | 'zunull' | 'danach' | 'show' | 'showkrise' | 'showlauf';
export interface Fragevorlage { frage: string; antworten: readonly (readonly [text: string, fans: number, vorstand: number, team: number])[]; /** Nur in diesem Modus */ nur?: Modus }
type Bogen = readonly Fragevorlage[];

export const FRAGEBOGEN: Record<Lage, Bogen> = {
  /* ----- Vor dem Spiel ----- */
  allgemein: [
    { frage: 'Worauf kommt es gegen {g} an?', antworten: [['Auf Geduld und saubere Abstände. {g} wartet auf unsere Fehler.', 0, 0.3, 0.2], ['Auf Leidenschaft. Wir wollen von der ersten Minute an zeigen, wer hier spielt.', 0.8, 0, 0.5], ['Auf uns. Was {g} macht, interessiert mich nur am Rande.', 0.6, -0.2, 0.2]] },
    { frage: 'Wie ist die Stimmung in der Mannschaft?', antworten: [['Konzentriert. Die Trainingswoche war ordentlich.', 0, 0.2, 0.1], ['Richtig gut! Man hört das Lachen bis auf den Parkplatz.', 0.5, 0, 0.6], ['Gut genug, um {g} zu schlagen. Mehr muss sie nicht sein.', 0.5, -0.1, 0]] },
    { frage: 'Verraten Sie uns die Aufstellung?', antworten: [['Eine Stunde vor dem Anpfiff steht sie auf dem Zettel.', 0, 0.1, 0], ['Elf Spieler, die sich zerreißen werden. Das verspreche ich.', 0.8, 0, 0.3], ['Gern, wenn {g} mir vorher seine zeigt.', 0.6, 0, 0.1]], nur: 'trainer' },
    { frage: 'Was trauen Sie der Mannschaft in dieser Saison noch zu?', antworten: [['Wir schauen auf das nächste Spiel und auf nichts anderes.', -0.2, 0.3, 0], ['Sehr viel. Diese Gruppe überrascht mich jede Woche.', 0.7, 0, 0.6], ['Mehr als die meisten hier im Raum.', 0.8, -0.3, 0.3]] },
    { frage: 'Wie eng stimmen Sie sich mit {c} ab?', antworten: [['Jeden Tag. Über die Aufstellung entscheidet der Trainer.', 0, 0.3, 0.2], ['Sehr eng. Wir ziehen an einem Strang, das spürt die Mannschaft.', 0.4, 0.2, 0.5], ['So eng, dass wir uns auch einmal die Meinung sagen.', 0.3, -0.1, 0]], nur: 'sportdirektor' },
  ],
  derby: [
    { frage: 'Derby gegen {g}. Schlafen Sie noch ruhig?', antworten: [['Ja. Es gibt drei Punkte wie immer, nur ist es lauter.', -0.4, 0.3, 0.1], ['Kein bisschen! Für solche Spiele macht man das alles.', 1.4, 0, 0.6], ['Ich schon. In {g} dürfte das Licht länger brennen.', 1.3, -0.4, 0.4]] },
    { frage: 'Was sagen Sie den Fans vor dem Derby?', antworten: [['Unterstützt uns laut und bleibt fair.', 0.4, 0.4, 0], ['Wir brauchen euch! Jeder Schrei zählt.', 1.5, 0, 0.5], ['Nehmt euch am Abend nichts vor. Es könnte länger dauern.', 1.3, -0.2, 0.3]] },
  ],
  favorit: [
    { frage: 'Alle erwarten einen klaren Sieg gegen {g}. Sie auch?', antworten: [['Wer {g} unterschätzt, verliert. Das habe ich der Mannschaft gesagt.', 0, 0.4, 0.1], ['Wir wollen gewinnen und den Leuten etwas bieten. So ehrlich darf man sein.', 0.8, 0, 0.3], ['Ja. Alles andere wäre geschwindelt.', 0.8, -0.3, -0.2]] },
    { frage: 'Ist ein Unentschieden gegen {g} schon eine Niederlage?', antworten: [['Punkte verschenkt in dieser Liga niemand. Wir müssen sie uns verdienen.', 0, 0.3, 0.1], ['Es würde wehtun. Deshalb soll es gar nicht so weit kommen.', 0.6, 0, 0.3], ['Für unseren Anspruch? Ja.', 0.6, 0.1, -0.4]] },
  ],
  aussenseiter: [
    { frage: '{g} ist klar favorisiert. Fahren Sie nur mit, um dabei zu sein?', antworten: [['Wir kennen unsere Rolle und haben einen Plan.', 0.1, 0.3, 0.3], ['Nein! Wir haben nichts zu verlieren und sehr viel Lust.', 1, 0, 0.7], ['Favoriten haben den Nachteil, dass sie stolpern können. Wir stellen gern ein Bein. Sportlich gemeint.', 0.9, -0.2, 0.4]] },
    { frage: 'Wie schlägt man {g}?', antworten: [['Mit wenigen Fehlern und viel Laufarbeit.', 0, 0.3, 0.2], ['Mit Herz. Und mit dreißig Metern mehr als der Gegenspieler.', 0.8, 0, 0.5], ['Indem man ein Tor mehr schießt. Den Rest erzähle ich nach dem Spiel.', 0.6, 0, 0.2]] },
  ],
  krise: [
    { frage: 'Seit {n} Spielen kein Sieg. Wie groß ist der Druck?', antworten: [['Den Druck machen wir uns selbst. Wir arbeiten ruhig weiter.', 0, 0.4, 0.2], ['Es tut weh, und zwar jedem von uns. Wir stehen zusammen und kommen da raus.', 1, 0, 0.6], ['Druck haben Menschen mit echten Sorgen. Wir spielen Fußball.', -0.3, -0.4, 0.3]] },
    { frage: 'Erreichen Sie die Mannschaft noch?', antworten: [['Ja. Das sehe ich jeden Tag im Training.', 0.1, 0.4, 0.3], ['Diese Jungs geben alles. Ich lasse nichts auf sie kommen.', 0.6, 0, 0.8], ['Fragen Sie das nach dem Spiel noch einmal. Wenn Sie sich trauen.', 0.4, -0.5, 0.2]], nur: 'trainer' },
    { frage: 'Muss {c} gegen {g} gewinnen, um im Amt zu bleiben?', antworten: [['Wir bewerten die Arbeit und nicht ein einzelnes Spiel.', -0.1, 0.4, 0.3], ['{c} hat mein Vertrauen. Und ich stehe auch nach einer Niederlage neben ihm.', 0.1, 0, 0.7], ['Wir alle müssen gewinnen. Ausreden sind aufgebraucht.', 0.8, 0.2, -0.7]], nur: 'sportdirektor' },
  ],
  lauf: [
    { frage: '{n} Siege in Folge. Wird Ihnen langsam schwindelig?', antworten: [['Nein. Jede Serie endet, wenn man sie bewundert.', 0, 0.4, 0.1], ['Es macht einfach Spaß, dieser Mannschaft zuzusehen!', 0.8, 0, 0.6], ['Mir nicht. Den anderen vielleicht.', 0.9, -0.3, 0.3]] },
    { frage: 'Reden Sie in der Kabine schon über Titel?', antworten: [['Wir reden über {g}.', -0.1, 0.4, 0.1], ['Träumen ist erlaubt. Arbeiten ist Pflicht.', 0.7, 0.1, 0.4], ['Warum denn nicht? Irgendjemand muss sie ja gewinnen.', 1.1, -0.4, 0.3]] },
  ],
  verletzt: [
    { frage: '{s} fehlt. Wie wollen Sie das auffangen?', antworten: [['Gemeinsam. Wir haben im Kader Lösungen.', 0, 0.3, 0.3], ['Er fehlt uns sehr, als Spieler und in der Kabine. Wir spielen für ihn mit.', 0.6, 0, 0.6], ['Einer fällt aus, ein anderer nutzt seine Chance. So hart ist das Geschäft.', 0, 0.1, -0.2]] },
  ],
  inform: [
    { frage: '{s} ist in bestechender Form. Was macht er gerade besser?', antworten: [['Er arbeitet sauber und trifft einfache Entscheidungen.', 0.1, 0.2, 0.2], ['Er spielt mit einem Lächeln! Davon lassen sich alle anstecken.', 0.7, 0, 0.6], ['Fragen Sie die Verteidiger, die ihm hinterherlaufen.', 0.7, 0, 0.3]] },
  ],
  formtief: [
    { frage: '{s} läuft seiner Form hinterher. Bekommt er eine Pause?', antworten: [['Wir besprechen das intern. Er bekommt jede Unterstützung.', 0, 0.3, 0.3], ['Er hat uns so oft geholfen, jetzt helfen wir ihm.', 0.4, 0, 0.8], ['Gespielt wird nach Leistung. Das gilt für jeden.', 0.4, 0.2, -0.6]] },
  ],
  geruecht: [
    { frage: '{s} wird mit einem Wechsel in Verbindung gebracht. Stört das vor dem Spiel?', antworten: [['Er ist unser Spieler und bereitet sich auf {g} vor.', 0.1, 0.3, 0.2], ['Er ist mit dem Kopf voll bei uns. Das spüre ich jeden Tag.', 0.6, 0, 0.5], ['Mich stört höchstens, dass Sie das jede Woche fragen.', 0.3, -0.1, 0.2]] },
  ],
  gegnerwort: [
    { frage: '{t} sagt vor dem Spiel: „{x}“ Was entgegnen Sie?', antworten: [['Das ist in Ordnung. Wir bereiten uns vor wie immer.', 0, 0.3, 0.1], ['Respekt für {t}. Auf dem Platz geben wir trotzdem alles.', 0.4, 0.2, 0.3], ['Schöne Worte. Tore zählen mehr.', 0.8, -0.2, 0.3]] },
  ],
  pokal: [
    { frage: 'Pokal gegen {g}. Wie wichtig ist Ihnen dieser Wettbewerb?', antworten: [['Sehr wichtig. Wir gehen ihn an wie jedes Ligaspiel.', 0.3, 0.3, 0.1], ['Pokalabende vergisst man nicht. Wir wollen so weit kommen wie möglich!', 1, 0, 0.5], ['Ich habe im Regal schon einmal Platz gemacht.', 1, -0.3, 0.2]] },
  ],
  spitzenspiel: [
    { frage: 'Ganz oben gegen ganz oben. Ist das ein Endspiel?', antworten: [['Es ist ein großes Spiel, aber danach geht die Saison weiter.', 0, 0.3, 0.1], ['Solche Spiele sind der Grund, warum wir Kinder geblieben sind.', 0.8, 0, 0.5], ['Danach weiß die Liga, wer der Chef ist.', 1.2, -0.4, 0.3]] },
  ],
  keller: [
    { frage: 'Platz {n}. Haben Sie Angst vor dem Abstieg?', antworten: [['Angst hilft nicht. Wir brauchen Punkte und einen klaren Kopf.', 0, 0.4, 0.2], ['Wir kämpfen um jeden Zentimeter. Dieser Verein gibt nicht auf!', 1.1, 0.1, 0.6], ['Unterschätzen Sie uns ruhig weiter. Das hilft uns.', 0.6, -0.2, 0.3]] },
  ],
  auftakt: [
    { frage: 'Die Saison beginnt. Wo steht die Mannschaft?', antworten: [['Wir sind im Plan. Die Vorbereitung war gut.', 0.1, 0.3, 0.2], ['Wir können es kaum erwarten! Endlich wieder Spieltag.', 0.8, 0, 0.5], ['Weiter, als viele glauben. Das werden Sie sehen.', 0.8, -0.2, 0.3]] },
  ],
  verfolger: [
    { frage: 'Platz {n}, und die Spitze ist in Sicht. Greifen Sie an?', antworten: [['Wir sammeln Punkte. Gezählt wird am Ende.', 0, 0.3, 0.1], ['Wir haben Hunger. Mehr muss ich wohl nicht sagen.', 0.8, 0, 0.5], ['Oben sollte man sich nicht zu gemütlich einrichten.', 1, -0.3, 0.3]] },
  ],
  /* ----- Nach dem Spiel ----- */
  sieg: [
    { frage: '{e} gegen {g}. War der Sieg verdient?', antworten: [['Ja, über die gesamte Spielzeit gesehen. Es gab aber auch Phasen, die uns nicht gefallen haben.', 0.1, 0.4, 0.1], ['Absolut! Ich bin richtig stolz auf diese Mannschaft.', 0.7, 0, 0.8], ['Verdient? Der Sieg hätte höher ausfallen müssen.', 0.6, -0.3, 0.1]] },
    { frage: 'Was war heute der Schlüssel?', antworten: [['Die Ordnung. Wir haben die Räume eng gehalten.', 0, 0.3, 0.2], ['Der Zusammenhalt. Da ist jeder für jeden gelaufen.', 0.5, 0, 0.8], ['Ein guter Plan. Meiner, um genau zu sein.', 0.3, -0.3, -0.4]], nur: 'trainer' },
    { frage: 'Ist das der Lohn für Ihre Kaderplanung?', antworten: [['Das ist der Lohn für die Arbeit von Trainer und Mannschaft.', 0.1, 0.3, 0.6], ['Es freut mich einfach für alle, die hier jeden Tag schuften.', 0.5, 0.1, 0.5], ['Danke, dass Sie es ansprechen. Im Sommer klang das noch anders.', 0.5, -0.2, -0.1]], nur: 'sportdirektor' },
  ],
  hochsieg: [
    { frage: '{e}! Haben Sie das der Mannschaft zugetraut?', antworten: [['An einem guten Tag, ja. Morgen beginnt die Arbeit von vorn.', 0, 0.5, 0.1], ['So einen Tag darf man auch einmal genießen. Fantastisch!', 1, 0, 0.8], ['Zugetraut? Ich habe zur Halbzeit schon das Abendessen bestellt.', 0.7, -0.4, 0.2]] },
  ],
  remis: [
    { frage: '{e}. Ein gewonnener oder zwei verlorene Punkte?', antworten: [['Ein gerechtes Ergebnis. Wir nehmen den Punkt mit.', -0.2, 0.3, 0.2], ['Im Moment fühlt es sich wie eine Niederlage an. Morgen sehen wir das nüchterner.', 0.4, 0, 0.1], ['Zwei verlorene. Das darf uns nicht passieren.', 0.6, 0.1, -0.6]] },
  ],
  niederlage: [
    { frage: '{e} gegen {g}. Woran hat es gelegen?', antworten: [['An zwei, drei Szenen, die wir besser verteidigen müssen. Das arbeiten wir auf.', 0, 0.4, 0.2], ['Es tut mir leid für unsere Fans. Sie haben heute mehr verdient.', 1.1, 0.1, -0.1], ['Am Einsatz einiger Spieler. Sie wissen, wen ich meine.', 0.6, -0.1, -1.2]] },
    { frage: 'Machen Sie sich nach diesem Spiel Sorgen?', antworten: [['Nein. Eine Niederlage wirft uns nicht um.', 0, 0.3, 0.3], ['Ich ärgere mich sehr. Und genau diesen Ärger will ich nächste Woche auf dem Platz sehen.', 0.8, 0, 0.3], ['Sorgen macht mir höchstens, wie schnell hier alle nervös werden.', -0.2, -0.3, 0.4]] },
  ],
  klatsche: [
    { frage: '{e}. Wie erklären Sie das den Fans?', antworten: [['Gar nicht schön. Wir haben heute in allen Bereichen verloren und werden das genau auswerten.', 0.3, 0.4, 0], ['Ich entschuldige mich. So dürfen wir nicht auftreten.', 1.6, 0.2, -0.3], ['Das erklären am besten die elf, die auf dem Platz standen.', 0.4, -0.4, -1.5]] },
  ],
  derbysieg: [
    { frage: 'Derbysieger! Wie fühlt sich das an?', antworten: [['Gut. Es bleiben drei Punkte, auch wenn es heute lauter ist.', -0.2, 0.4, 0.2], ['Unbeschreiblich! Dieser Abend gehört unseren Fans.', 1.6, 0, 0.8], ['Ruhig, wie erwartet. Die Stadt war schon vorher in unseren Farben.', 1.5, -0.4, 0.4]] },
  ],
  derbyniederlage: [
    { frage: 'Das Derby ist verloren. Was sagen Sie den Menschen, die mitgereist sind oder gezittert haben?', antworten: [['Wir wissen, was dieses Spiel bedeutet. Das müssen wir jetzt aushalten und besser machen.', 0.4, 0.4, 0.1], ['Es tut mir von Herzen leid. Wir holen uns das zurück, versprochen.', 1.3, 0, 0.2], ['Das nächste Derby kommt. Merken Sie sich das Datum.', 0.8, -0.2, 0.4]] },
  ],
  held: [
    { frage: '{s} trifft {n}. Wie wichtig ist er für Sie?', antworten: [['Sehr wichtig. Aber die Tore hat die Mannschaft vorbereitet.', 0.1, 0.3, 0.4], ['Was soll ich sagen? Einfach großartig, ich hätte ihn fast umgerannt vor Freude!', 0.8, 0, 0.6], ['Unverkäuflich. Schreiben Sie das ruhig genau so.', 1, -0.2, 0.2]] },
  ],
  rot: [
    { frage: 'Die Rote Karte für {s} hat das Spiel geprägt. War sie berechtigt?', antworten: [['Ich sehe mir die Szene in Ruhe an. Wir müssen solche Situationen vermeiden.', 0, 0.4, 0], ['Er ist am Boden zerstört. Wir fangen ihn auf.', 0.3, 0, 0.7], ['Dazu sage ich lieber nichts. Das wird sonst teuer.', 0.7, -0.4, 0.3]] },
  ],
  spaet: [
    { frage: 'Das entscheidende Tor fiel kurz vor Schluss. Was ging Ihnen durch den Kopf?', antworten: [['Dass ein Spiel erst mit dem Abpfiff vorbei ist. Das üben wir.', 0, 0.3, 0.2], ['Nichts mehr. Ich habe nur noch die Lautstärke gehört.', 0.8, 0, 0.4], ['Dass die letzten Minuten offenbar nicht jedem liegen.', 0.4, -0.2, -0.1]] },
  ],
  pokalaus: [
    { frage: 'Aus im Pokal gegen {g}. Wie tief sitzt das?', antworten: [['Wir hatten uns mehr vorgenommen. Jetzt gilt die volle Konzentration der Liga.', 0, 0.3, 0.1], ['Sehr tief. Ich hatte von diesem Wettbewerb geträumt.', 0.7, 0, 0.2], ['Der Terminkalender freut sich. Ich nicht.', 0, -0.3, 0]] },
  ],
  elfmeter: [
    { frage: 'Elfmeterschießen. Kann man so etwas trainieren?', antworten: [['Die Schüsse ja, die Knie nicht.', 0.3, 0.2, 0.2], ['Ich habe die Hälfte davon nicht gesehen, ich hatte die Hände vor dem Gesicht.', 0.8, 0, 0.4], ['Offenbar trainiert das einer besser als der andere.', 0.3, -0.2, 0]] },
  ],
  zunull: [
    { frage: 'Hinten stand die Null. Zufrieden mit der Abwehr?', antworten: [['Ja. Verteidigt haben aber alle, das beginnt ganz vorn.', 0.1, 0.3, 0.4], ['Die haben sich in jeden Ball geworfen! Das liebe ich.', 0.6, 0, 0.7], ['Der Torwart hätte einen Klappstuhl mitnehmen können.', 0.6, -0.2, 0.2]] },
  ],
  danach: [
    { frage: 'Wie geht es jetzt weiter?', antworten: [['Regeneration, Auswertung, dann der nächste Gegner.', 0, 0.3, 0.2], ['Einmal durchatmen und dann mit vollem Einsatz in die neue Woche.', 0.3, 0, 0.4], ['Mit dem Bus nach Hause. Alles andere erfahren Sie früh genug.', 0.3, -0.1, 0.1]] },
    { frage: 'Was sagen Sie zum Schiedsrichter?', antworten: [['Er hat ein schweres Spiel ordentlich geleitet.', -0.1, 0.3, 0], ['Ich war emotional an der Linie, das gehört dazu. Danach gibt man sich die Hand.', 0.3, 0.1, 0.1], ['Er hat gepfiffen. Oft sogar das Richtige.', 0.7, -0.3, 0.2]] },
    { frage: 'Welche Note geben Sie der Mannschaft?', antworten: [['Noten verteile ich intern.', 0, 0.2, 0.2], ['Für den Einsatz die beste, die Sie haben.', 0.4, 0, 0.7], ['Es gibt Luft nach oben. Bei manchen ist es ein ganzes Treppenhaus.', 0.4, 0, -0.8]] },
  ],
  /* ----- Talkshows ----- */
  show: [
    { frage: 'Mal ehrlich: Was ist Ihr Ziel mit {v}?', antworten: [['Uns jede Woche ein Stück verbessern. Das klingt langweilig und funktioniert.', 0, 0.5, 0.2], ['Den Menschen im Stadion Abende schenken, von denen sie noch lange erzählen.', 1.2, 0, 0.4], ['Ganz nach oben. Und wen das stört, der soll uns aufhalten.', 1.4, -0.5, 0.2]] },
    { frage: 'Was nervt Sie am heutigen Fußball?', antworten: [['Der volle Kalender. Die Spieler brauchen Pausen.', 0.2, 0.2, 0.7], ['Wenn die Fans vergessen werden. Ohne sie ist alles nur Gymnastik.', 1.5, -0.1, 0.1], ['Sendungen, in denen alle alles besser wissen. Schönen guten Tag übrigens.', 1, -0.2, 0.3]] },
    { frage: 'Wer ist für Sie der wichtigste Mensch im Verein?', antworten: [['Den einen gibt es nicht. Ein Verein ist eine Mannschaft, auch neben dem Platz.', 0.2, 0.4, 0.4], ['Der Zeugwart. Wenn der schlechte Laune hat, haben alle schlechte Laune.', 0.8, 0.1, 0.6], ['Im Moment sitzt er bei Ihnen in der Sendung.', 0.5, -0.5, -0.3]] },
    { frage: 'Würden Sie {g} gern einmal eine Lektion erteilen?', antworten: [['Wir respektieren jeden Gegner, auch {g}.', -0.1, 0.4, 0.1], ['Ich freue mich auf jedes Duell. Da kribbelt es schon beim Aufstehen.', 0.7, 0, 0.3], ['Gern. Kreide habe ich dabei.', 1.2, -0.4, 0.2]] },
    { frage: 'Wie viel Talkshow verträgt Ihr Beruf?', antworten: [['Eine ab und zu. Danach muss ich wieder arbeiten.', 0.1, 0.3, 0.2], ['Ich rede gern über Fußball. Meine Kollegen sind froh, wenn ich es hier tue.', 0.6, 0, 0], ['Genau diese eine. Den Kaffee nehme ich mit.', 0.6, -0.1, 0.1]] },
  ],
  showkrise: [
    { frage: '{n} Spiele ohne Sieg. Warum sollen die Fans Ihnen noch glauben?', antworten: [['Weil wir die Fehler kennen und an ihnen arbeiten. Mit Ruhe, nicht mit Panik.', 0.3, 0.5, 0.3], ['Weil keiner von uns gerade gut schläft. Wir wollen das für sie drehen.', 1.3, 0, 0.5], ['Weil ich noch hier sitze. Andere hätten abgesagt.', 0.6, -0.4, 0]] },
  ],
  showlauf: [
    { frage: '{n} Siege in Folge. Verraten Sie uns das Geheimnis?', antworten: [['Es gibt keines. Wir trainieren gut und bleiben gesund.', 0, 0.5, 0.3], ['Diese Mannschaft mag sich. Das können Sie nicht kaufen.', 0.9, 0, 0.8], ['Wenn ich es verrate, gewinnt am Ende noch jemand anderes.', 0.9, -0.1, 0.2]] },
  ],
};
/** Fragen aus dem Publikum und dem Chat der Sofakonferenz */
export const CHATFRAGEN: Bogen = [
  { frage: 'Der Chat fragt: Was machst du, wenn deine Mannschaft in der 90. Minute trifft?', antworten: [['Ich gucke auf die Uhr und sage: noch vier Minuten hinten stehen.', 0.2, 0.3, 0.2], ['Ich renne. Ich weiß nie, wohin, aber ich renne.', 1.3, 0, 0.5], ['Ich schaue zur anderen Bank und winke.', 1.2, -0.4, 0.3]] },
  { frage: 'Der Chat will wissen: Wie viele Liegestütze schaffst du gegen deine eigene Mannschaft?', antworten: [['Genug, um aufzuhören, bevor es peinlich wird.', 0.4, 0.1, 0.3], ['Ich mache gern mit. Danach lacht die ganze Kabine eine Woche lang.', 0.9, 0, 0.8], ['Mehr als der Torwart. Und das darf er gern hören.', 0.8, 0, 0.1]] },
  { frage: 'Wenn {v} ein Computerspiel wäre: Welche Schwierigkeitsstufe?', antworten: [['Profi. Man muss vorausplanen.', 0.2, 0.3, 0.1], ['Legendär, aber mit den besten Mitspielern der Welt.', 1, 0, 0.7], ['Für die Gegner? Unspielbar.', 1.3, -0.2, 0.3]] },
  { frage: 'Welches Trikot der Liga ist das hässlichste? Sag jetzt nichts Falsches!', antworten: [['Über Geschmack rede ich nur ohne Mikrofon.', 0, 0.3, 0], ['Unseres ist das schönste, damit ist alles gesagt!', 1.1, 0.1, 0.3], ['Das von {g}. Tut mir leid, ich habe Augen.', 1.3, -0.4, 0.2]] },
];
/** So eröffnet der Pressesprecher, danach die Eröffnung der Fragerunde */
export const PK_BEGINN = { vor: ['Guten Tag zusammen. Wir sprechen über das Spiel gegen {g}. Die Fragerunde ist eröffnet.', 'Herzlich willkommen zur Pressekonferenz vor dem Spiel gegen {g}. Bitte erst das Haus nennen, dann die Frage.'], nach: ['Guten Abend. Das Spiel gegen {g} endet {e}. Ihre Fragen bitte.', 'Endstand {e}. Wir haben ein paar Minuten, dann muss die Mannschaft los.'] } as const;
export const PK_ENDE = ['Vielen Dank. Das war es für heute.', 'Damit schließen wir. Kommen Sie gut nach Hause.'] as const;
/** Schlagzeilen aus der Pressekonferenz, nach Ton der Antwort */
export const PK_ZEILE = [['{a}: „{q}“', 'Ruhige Töne bei {v}. {a}: „{q}“'], ['{a} mit viel Gefühl: „{q}“', 'Das kommt an. {a}: „{q}“'], ['Kampfansage! {a}: „{q}“', '{a} teilt aus: „{q}“']] as const;
/** Sätze der gegnerischen Trainer vor dem Spiel. Sie bleiben sachlich. */
export const PK_GEGNER = ['{v} ist unangenehm zu bespielen. Wir müssen sehr wach sein.', 'Wir haben uns gut vorbereitet und freuen uns auf das Spiel gegen {v}.', 'Ich erwarte ein enges Spiel. Kleinigkeiten werden entscheiden.', '{v} hat Qualität. Wir haben aber auch Ideen, wie wir ihnen wehtun können.', 'Wir schauen auf uns. Wenn wir an unser Limit kommen, ist gegen {v} etwas möglich.'] as const;
/** Der Co-Trainer springt ein, wenn du nicht zur Pressekonferenz gehst. */
export const PK_ERSATZ = ['Ich vertrete heute den Chef. Zum Spiel kann ich sagen: Wir werten es in Ruhe aus.', 'Heute müssen Sie mit mir vorliebnehmen. Die Mannschaft regeneriert, morgen geht es weiter.', 'Der Chef sitzt schon beim Video. Ich nehme Ihre Grüße gern mit.'] as const;
/** Eröffnung des gegnerischen Trainers, der nach dem Spiel mit auf dem Podium sitzt, nach dem Ausgang aus seiner Sicht */
export const PK_NACHBAR = { sieg: ['Wir sind froh über den Sieg. {v} hat uns alles abverlangt.', 'Das war harte Arbeit. Meine Mannschaft hat das sehr ordentlich gemacht.'], remis: ['Mit dem Punkt können wir leben. Beide Mannschaften hatten ihre Momente.', 'Ein intensives Spiel. Das Ergebnis geht für mich in Ordnung.'], niederlage: ['Glückwunsch an {v}. Wir haben heute nicht unser bestes Spiel gezeigt.', 'Das müssen wir annehmen. {v} war in den wichtigen Momenten besser.'] } as const;
