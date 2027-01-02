/** Texte der Mitarbeiter von Grashalm Sport. Alles ist erfunden und bleibt beim Sport. */
import type { Geruechteart } from './typen.ts';
type L = readonly string[];

/** Gerüchte der Reporter. Platzhalter wie in meldungstexte.ts */
export const REPORTERTON: Record<Geruechteart, L> = {
  einigung: ['Nach meinen Informationen sind sich {v} und {z} über einen Wechsel von {s} einig.', '{s} steht nach meinen Informationen vor dem Wechsel zu {z}. {v} hat grünes Licht gegeben.'],
  interesse: ['Aus dem Umfeld von {z} höre ich: {s} ist dort ein Thema. {v} weiß Bescheid.', 'Nach meinen Informationen hat {z} bei {s} von {v} vorgefühlt.'],
  wunsch: ['Nach meinen Informationen beschäftigt sich {z} mit {s} von {v}.', '{s} soll bei {z} auf der Liste stehen. Ob {v} gesprächsbereit ist, bleibt offen.'],
  unruhe: ['Bei {v} höre ich, dass {s} mit seiner Situation nicht glücklich ist.'], trainer: ['Nach meinen Informationen wird bei {v} über die Arbeit von {t} gesprochen.'], nutzer: ['Nach meinen Informationen beschäftigt sich {z} mit {n}.'],
};
export const REPORTERECHO = ['Danke für das Update!', 'Wartet erst mal ab, was Konrad Koffer sagt.', 'Der steht bestimmt schon wieder vor dem Trainingsgelände.'] as const;

/** Vereinsnachrichten der Reporter. {v} Verein, {g} Gegner, {s} Spieler, {x} freier Text, {n} Zahl */
export const VEREINSNEWS = {
  ausfall: ['{s} fehlt {v} weiterhin ({x}). Eine schnelle Rückkehr ist nicht in Sicht.', 'Personalupdate {v}: {s} arbeitet am Comeback, Diagnose {x}. Das braucht noch Zeit.'],
  spielvoll: ['Vor dem Spiel gegen {g} hat {v} keine verletzten Spieler. Der Trainer hat die Qual der Wahl.', 'Gute Nachrichten von {v}: Vor dem Duell mit {g} ist niemand verletzt.', 'Personalcheck {v} vor {g}: keine Verletzten. Das hört jeder Trainer gern.'],
  spielaus: ['Vor dem Spiel gegen {g} muss {v} umplanen. Es fehlen verletzt: {x}.', 'Personalcheck {v} vor {g}: Nicht dabei sind {x}.'],
  vertrag: ['Der Vertrag von {s} bei {v} endet im Sommer. Eine neue Unterschrift gibt es bisher nicht.', 'Offene Personalie bei {v}: {s} hat nur noch bis zum Sommer Vertrag.'],
  fix: ['Jetzt ist es durch: {s} wechselt {x} von {v} zu {g}.', 'Haken dran: {s} geht {x} von {v} zu {g}.'],
  lage: ['{v} steht nach {n} Spieltagen auf Platz {x}. Ich bleibe für euch dran.', 'Zwischenstand bei {v}: Platz {x} nach {n} Spieltagen.'],
  form: ['{s} ist zurzeit einer der Gewinner bei {v}. Die Form stimmt.', 'Im Training wie im Spiel: {s} macht bei {v} gerade richtig Eindruck.'],
  alltag: ['Ich stehe am Trainingsplatz von {v}. Der Kaffee ist kalt, die Stimmung gut.', 'Ruhiger Tag bei {v}. Für Reporter ist das die schwerste Übung.', 'Heute bei {v}: viel Ballbesitz, wenig Neuigkeiten. Ich melde mich, sobald sich das ändert.', 'Notizblock voll, Akku leer. Das war mein Tag bei {v}.'],
} as const;

/** Vor dem Spiel. {h} Heim, {a} Gast */
export const VORSCHAU = {
  allgemein: ['{h} gegen {a}: Ich freue mich auf dieses Spiel. Wer das Mittelfeld gewinnt, gewinnt den Abend.', 'Gleich geht es los: {h} empfängt {a}. Wir sind live für euch dabei.', 'Vorbericht zu {h} gegen {a}: Achtet auf die ersten zwanzig Minuten. Da wird sich viel entscheiden.'],
  favorit: ['{x} geht als Favorit in das Spiel {h} gegen {a}. Aber Favoriten müssen auch erst einmal laufen.', 'Auf dem Papier spricht bei {h} gegen {a} mehr für {x}. Gespielt wird zum Glück auf Rasen.'],
  derby: ['Derby! {h} gegen {a}. Da zählt die Tabelle ungefähr so viel wie der Wetterbericht von gestern.', '{h} gegen {a}: Für solche Derbys ist dieser Sport erfunden worden.'],
} as const;

/** Stimmen im Live-Ticker. {s} Spieler, {v} seine Mannschaft, {g} der Gegner, {e} Spielstand */
export const TICKER = {
  anstoss: ['Herzlich willkommen zu {h} gegen {a}. Schön, dass ihr dabei seid!', '{h} gegen {a}, der Ball rollt. Machen wir es uns gemütlich.', 'Hallo zusammen! {h} gegen {a}, und ich habe richtig Lust auf dieses Spiel.'],
  fuehrung: ['Die Führung für {v}! Jetzt muss {g} kommen.', '{s} bringt {v} nach vorn. Das verändert dieses Spiel.', 'Da ist die Führung! Bei {v} fällt sichtbar Druck ab.'],
  ausgleich: ['Ausgleich! Alles wieder offen, {e}.', '{v} ist zurück! {s} stellt alles auf Anfang.', 'Und schon steht es {e}. Dieses Spiel hat keine Lust auf Langeweile.'],
  anschluss: ['{v} lebt noch! {s} macht es wieder spannend.', 'Der Anschluss! Bei {g} werden die Beine jetzt vielleicht etwas schwerer.'],
  ausbau: ['Das sitzt! {v} legt nach, {e}.', '{s} macht den nächsten Treffer für {v}. Das wird schwer für {g}.', '{e}! {v} ist jetzt richtig in Fahrt.'],
  chance: ['Das war knapp! Den hatten manche schon drin gesehen.', 'Da halten beide Fanblöcke kurz die Luft an.', 'So eine Gelegenheit bekommt man nicht alle fünf Minuten.', 'Gute Aktion von {s}. Es fehlt nur der letzte Schritt.'],
  elfmeter: ['Elfmeterszene! Jetzt möchte ich mit keinem der Beteiligten tauschen.', 'Strafraum, Aufregung, Diskussion. Alles dabei.'],
  var: ['Der Videobeweis. Zeit für einen Schluck Wasser.', 'Wir warten auf das Bild. Der Keller hat jetzt das Wort.'],
  rot: ['Platzverweis für {v}. In Unterzahl musst du jetzt enger stehen und klug laufen.', 'Rot verändert alles. {v} muss sich neu sortieren, und zwar schnell.'],
  gelb: ['Gelb. Ab jetzt heißt es für {s}: Kopf einschalten.', 'Die Karte kann man geben.'],
  verletzung: ['Das sieht nicht gut aus. Gute Besserung an {s}!', 'Hoffen wir, dass es für {s} nicht so schlimm ist.'],
  nachspielzeit: ['Es geht noch ein bisschen weiter. Bleibt sitzen!'],
  pausevorn: ['Die Führung für {v} ist da, aber entschieden ist hier noch nichts. {g} braucht mehr Tempo im letzten Drittel.', '{v} liegt vorn. Für {g} heißt es jetzt: mutiger nach vorn, ohne hinten alles zu öffnen.'],
  pausegleich: ['Alles offen. Mir fehlt auf beiden Seiten noch die letzte Konsequenz im Strafraum.', '{e}, das ist noch alles drin. Wer jetzt die besseren Wechsel hat, ist im Vorteil.'],
  ende: ['Schluss! {e}. Danke fürs Zuhören, das hat Spaß gemacht.', 'Das war es, Endstand {e}. Kommt gut nach Hause!', 'Abpfiff. {e} steht es, und ich brauche jetzt erst einmal einen Tee.'],
  elfer: ['Elfmeterschießen. Mein Puls ist auch dabei.', 'Vom Punkt ist alles möglich. Nerven behalten!'],
} as const satisfies Record<string, L>;
export type Tickerlage = keyof typeof TICKER;
/** Eigener Ton einzelner Stimmen. `tor` passt zu jedem Treffer, `pause` zu jedem Halbzeitstand. */
export const STIMMEN: Record<string, { tor?: L; pause?: L; chance?: L; anstoss?: L; analyse?: L; rot?: L; elfmeter?: L }> = {
  'Jonte Querlatte': { tor: ['{s}! Was für ein Moment, und das Stadion bebt!', 'Piet, hast du das gesehen? {s} macht das {e}!'], anstoss: ['{h} gegen {a}! Neben mir sitzt Piet, vor uns liegen 90 Minuten Tempo.'], analyse: ['Nächste Woche sitzen Piet und ich wieder am Mikrofon.'] },
  'Piet Pudelmütze': { tor: ['Ich habe es gesehen, Jonte, und ich möchte es gleich noch einmal sehen!'], pause: ['Jonte holt Tee, ich hole Statistiken. Mein Eindruck: Hier kommt noch etwas.'], analyse: ['Jonte hat das Spiel schon beschrieben. Ich liefere die Fußnoten.'] },
  'Bruno Paukenschlag': { tor: ['{s} nimmt sich den Ball, das Herz und das Tor. {e}!', 'Tor wie ein Paukenschlag im Treppenhaus! {s}, {e}!'], chance: ['Der Ball küsst beinahe das Netz und überlegt es sich dann anders.'], anstoss: ['{h} gegen {a}. Flutlicht an, Popcorn weg, jetzt wird Fußball gespielt!'] },
  'Egon Senfglas': { tor: ['Tor! Und ich hatte gerade in mein Brötchen gebissen. {e}!', '{s} trifft. So viel Unterhaltung bekommt man sonst nur zur besten Sendezeit!'], chance: ['Knapp daneben. Meine Wurst hätte er getroffen.'], anstoss: ['Guten Abend! {h} gegen {a}. Wer noch Senf holen will, muss sich beeilen.'] },
  'Sören Scherenschnitt': { tor: ['Sauber herausgespielt, sauber abgeschlossen. {s} zum {e}!', '{s}! Diesen Treffer schneiden wir für die Wochenschau heraus.'] },
  'Nils Nieselregen': { tor: ['Ganz trocken gemacht von {s}. {e}.', '{s} trifft, und auf der Bank springen alle auf. {e}!'] },
  'Holger Hoppla': { tor: ['Holla, {s}! Den habe ich so nicht kommen sehen. {e}!', 'Der ist drin, der zählt, der tut weh. {e}!'] },
  'Kuno Keksdose': { tor: ['Tor! Da bleibt kein Krümel übrig. {e}!', '{s} macht das {e}. Ich brauche einen neuen Stift.'] },
  'Gustav Gugelhupf': { pause: ['Ich sage immer: Ein Spiel hat zwei Hälften. Die zweite entscheidet.', 'Das ist mir auf beiden Seiten noch zu wenig Bewegung ohne Ball.'], analyse: ['Mit etwas mehr Ruhe am Ball wäre noch mehr möglich gewesen.', 'So klar muss man das ansprechen dürfen.'] },
  'Hubert Hitzkopf': {
    pause: ['Unpopuläre Meinung: Beide Trainer könnten jetzt komplett auf Dreierkette umstellen, und es würde besser.', 'Ich sage es, wie es ist: Der Spielstand lügt. Nach dem Seitenwechsel sehen wir ein völlig anderes Spiel.', 'Steile These: Der beste Mann auf dem Platz sitzt noch auf der Bank.', 'Alle reden über die Stürmer. Für mich entscheidet heute der Einwurf.'],
    rot: ['Unpopulär, aber wahr: Zu zehnt spielt {v} jetzt besser. Wartet es ab!', 'Alle schreiben {v} ab. Ich nicht. Zehn Mann laufen für zwölf.'], elfmeter: ['Heiße These: Elfmeter gehören abgeschafft. Lasst sie einwerfen!', 'Darüber streiten wir morgen noch. Ich fange schon mal an.'],
    analyse: ['Und jetzt kommt meine steile These: In zwei Monaten redet niemand mehr über dieses Spiel.', 'Unpopuläre Meinung: Das Ergebnis war heute das Unwichtigste am ganzen Spiel.', 'Ich weiß, dafür bekomme ich wieder Post. Aber taktisch war das von beiden zu brav.', 'Alle reden über die Trainer. Mein Mann des Spiels ist der Platzwart.'],
  },
  'Anton Abakus': { pause: ['Ich habe mir zwölf Szenen notiert. Drei davon entscheiden vielleicht dieses Spiel.'], analyse: ['Die Zahlen erzählen hier fast die ganze Geschichte.', 'Im Detail schaue ich mir das morgen noch einmal an.'] },
  'Frieda Fernrohr': { pause: ['In der Kabine wird jetzt über die Laufwege gesprochen, da bin ich mir sicher.'], analyse: ['Italienische Trainer würden sagen: Erst die Ordnung, dann die Kür.', 'Am Ende entscheidet oft, wer die einfachen Dinge richtig macht.'] },
  'Veit Vesperbrot': { pause: ['Als Stürmer hättest du heute deine Räume. Du musst nur loslaufen.'], analyse: ['Als früherer Kreisligastürmer sage ich: Vor dem Tor zählt nur der nächste Ball.', 'Beide Vereine haben jetzt Hausaufgaben.'] },
  'Kasimir Konfetti': { tor: ['{s}! Das ist ganz großes Kino, {e}!', 'Da kannst du als Torwart auch beten. {s} zum {e}!'], pause: ['Ich habe schon viele Halbzeiten gesehen. Diese hier macht Lust auf die nächste.'], anstoss: ['{h} gegen {a}! Ich kommentiere, ich analysiere, und in der Pause rede ich mit mir selbst.'], analyse: ['Das sage ich als Kommentator, und als Experte gebe ich mir recht.'] },
};

/** Nach dem Spiel. {v} Sieger, {g} Verlierer, {e} Ergebnis */
export const ANALYSE = {
  verdient: ['{v} gewinnt {e} gegen {g}, und das ist verdient.', 'Das {e} von {v} gegen {g} geht in Ordnung.'], glueck: ['{v} schlägt {g} {e}, hatte aber die schwächeren Chancen. So etwas nennt man effektiv.', '{e} für {v}. Nach Chancen hätte {g} hier mehr verdient gehabt.'], eng: ['{v} setzt sich {e} gegen {g} durch. Viel hat die beiden nicht getrennt.', '{e} für {v} gegen {g}. Das hätte auch anders ausgehen können.', 'Knappe Sache: {v} schlägt {g} {e}.'], normal: ['{v} gewinnt {e} gegen {g}. Die Tore fielen zur richtigen Zeit.', '{e} für {v} gegen {g}. Vor dem Tor war das konsequent.'],
  klar: ['{v} lässt {g} beim {e} keine Chance.', '{e}! {v} war {g} in fast allen Bereichen überlegen.'], remis: ['{v} und {g} trennen sich {e}. Am Ende können beide damit leben.', '{e} zwischen {v} und {g}. Beide hatten ihre Phasen.'], elfer: ['{v} setzt sich im Elfmeterschießen gegen {g} durch. Nach dem {e} war es reine Nervensache.'],
} as const;

/** Beiträge der Experten ohne aktuelles Spiel. {v} Verein, {x} freier Text, {n} Zahl, {s} Spieler */
export const EXPERTEN = {
  ueber: ['{v} steht auf Platz {n}. Mit diesem Kader ist das mehr, als ich erwartet hätte.', 'Großes Lob an {v}: Platz {n} mit diesen Mitteln ist richtig gute Arbeit.'], unter: ['{v} steht auf Platz {n}. Bei der Qualität im Kader muss da mehr kommen.', 'Vereinsanalyse {v}: Platz {n} passt nicht zu den Möglichkeiten dieser Mannschaft.'], plan: ['Vereinsanalyse {v}: Platz {n} entspricht ungefähr dem, was der Kader hergibt.', '{v} auf Platz {n}: Da gehört diese Mannschaft zurzeit auch hin.'],
  taktik: ['Taktikecke: {v} spielt im {x}. Spannend ist, wie die Räume zwischen den Linien besetzt werden.', '{v} im {x}: Wenn die Außenspieler mitarbeiten, ist das schwer zu knacken.'],
  transfer: ['{s} ist {x} zu {v} gewechselt. Jetzt muss er zeigen, dass er dort hineinpasst.', 'Transferanalyse: {s} für {v}. Entscheidend wird, wie schnell er in die Abläufe findet.'],
  nation: ['{s} ({v}) ist in guter Form. Für die Nationalmannschaft ist das ein gutes Zeichen.', 'Ich würde {s} von {v} zurzeit im Blick behalten, wenn es um die Nationalmannschaft geht.'],
  unterhaltung: ['Umfrage in unserer Redaktion: Bratwurst oder Brezel in der Halbzeit? Das Ergebnis war knapper als jedes Derby.', 'Ich habe heute versucht, einen Freistoß wie die Profis zu schießen. Die Hecke des Nachbarn hat gewonnen.', 'Fußball ist, wenn 22 Leute rennen und Millionen es besser wissen. Ich gehöre dazu.', 'Studioprobe beendet. Der Ball liegt jetzt hinter der Kulisse, und keiner war es.'],
  alltag: ['Stimme geölt, Spickzettel geschrieben. Das nächste Spiel kann kommen.', 'Ich übe gerade die Aussprache aller Spielernamen. Meine Familie ist begeistert. Fast.', 'Aufstellungen lernen, Tee trinken, Aufstellungen noch einmal lernen. So sieht meine Vorbereitung aus.'],
} as const;

/** Steile Thesen von Hubert Hitzkopf. {v} Verein, {g} Gegner, {s} Spieler, {t} anderer Spieler, {x} freier Text, {n} Zahl */
export const HOTTAKES = {
  spitze: ['Ich lege mich fest: {v} wird nicht Meister. Speichert euch das ab!', '{v} steht oben, und alle klatschen. Ich sage: Der Einbruch kommt noch.', 'Unpopuläre Meinung: Platz eins ist für {v} zurzeit das größte Problem.', '{v} ist die am meisten überschätzte Mannschaft der Liga. So, jetzt ist es raus.', 'Tabellenführer {v}? Ich nenne das eine Momentaufnahme mit gutem Marketing.'],
  keller: ['Heiße These: {v} steigt nicht ab. Im Gegenteil, die werden noch richtig unangenehm.', 'Alle schreiben {v} ab. Ich sage: Am Ende stehen die im Mittelfeld der Tabelle!', '{v} spielt besseren Fußball als die halbe Liga. Die Tabelle hat nur keine Augen.'],
  star: ['Alle feiern {s}. Mir geht das zu schnell. Zeig es mir ein ganzes Jahr lang, dann feiere ich mit!', 'Steile These: {s} wäre auf einer anderen Position noch stärker. Traut sich bei {v} nur keiner.', 'Unpopuläre Meinung: {v} wäre ohne {s} schwerer auszurechnen.', '{s} gehört auf die Bank. Nur ein Spiel lang! Danach ist er doppelt so gut.', 'Jetzt oder nie: {v} muss {s} verkaufen. Teurer wird er nicht mehr.', '{s} ist zurzeit der beste Spieler Europas. Ich diskutiere das nicht.'],
  talent: ['Schreibt es euch auf: {s} ist in drei Jahren der beste Spieler dieser Liga.', '{s} muss bei {v} immer spielen. Immer! Alter ist nur eine Zahl.', 'Gebt {s} die Zehn und die Kapitänsbinde. Heute noch. Worauf wartet {v}?', '{s} ist schon jetzt besser als die meisten Stammspieler bei {v}. Es sagt nur keiner.', 'In zwei Jahren kostet {s} hundert Millionen. Mindestens. Merkt euch das Datum!'],
  duell: ['Wenn ich wählen müsste: {s} vor {t}. Und zwar jeden Tag der Woche.', '{s} oder {t}? Für mich ist das keine Frage. {s}, ganz klar. Jetzt dürft ihr schimpfen.', '{t} bekommt die Schlagzeilen, {s} ist der bessere Fußballer. Punkt.'],
  teuer: ['{x} für {s}? Für das Geld hätte ich drei Spieler geholt und noch einen Rasenmäher.', '{x} für {s} sind ein Schnäppchen. In einem Jahr lachen alle, die jetzt meckern.', '{s} für {x}: der überflüssigste Transfer des Jahres. Beweist mir das Gegenteil!', '{x} für {s}, und die Jugend schaut zu. Ich hätte keinen Cent ausgegeben.'],
  taktik: ['{v} spielt im {x}. Ich würde das morgen abschaffen und ohne Außenverteidiger spielen.', 'Heiße These: Das {x} ist überholt. Bei {v} weiß es nur noch keiner.', '{v} im {x}: Ich sage, mit einem Mann mehr im Zentrum gewinnen die jedes Spiel.', 'Wer im {x} spielt, will nicht gewinnen, sondern nicht verlieren. Ja, {v}, ihr seid gemeint.'],
  allgemein: ['Unpopuläre Meinung: Ein 0:0 kann schöner sein als ein 4:3.', 'Heiße These: Der Einwurf gehört abgeschafft. Einkicken, fertig!', 'Ich sage, was viele nicht hören wollen: Ballbesitz ist die am meisten überschätzte Zahl im Fußball.', 'Steile These: In zehn Jahren spielt niemand mehr mit einem Mittelstürmer. Und in elf Jahren alle wieder.', 'Kurze Ecken? Verbieten. Sofort. Und nein, ich nehme das nicht zurück.', 'Unpopuläre Meinung: Das Trikot in der Hose war taktisch ein Vorteil.', 'Torhüter werden überschätzt. Ich würde bei Rückstand schon zur Pause ohne spielen.', 'Früher war nicht alles besser. Der Fußball von heute würde den von damals überrollen.', 'Die Länderspielpause ist die beste Zeit des Jahres. Kommt damit klar.', 'Standards sind kein Zufall, sondern Faulheit der Abwehr. Immer. Ohne Ausnahme.', 'Heiße These: Wer nach dem Tor zurückpasst, hat das Spiel nicht verstanden.'],
  tipp: ['Alle tippen auf {g}. Ich sage: {v} gewinnt das. Und zwar verdient!', 'Festgelegt: {v} schlägt {g}. Wer etwas anderes tippt, hat das letzte Spiel nicht gesehen.', 'Heiße These vor dem Anpfiff: {v} ist gegen {g} der heimliche Favorit.'],
  recht: ['Habe ich es nicht gesagt? {v}! Ich nehme Entschuldigungen ab sofort entgegen.', '{v} gewinnt, wie angekündigt. Und wer hat gelacht? Alle. Und wer lacht jetzt? Ich.'],
  falsch: ['Mein Tipp war richtig. Das Ergebnis war falsch.', '{v} hat nicht gewonnen. Moralisch schon. Ich bleibe dabei.', 'Gut, {v} hat nicht auf mich gehört. Das ist nicht mein Fehler.'],
} as const;
export const HITZIG = ['Hubert, bitte leg das Handy weg.', 'Endlich sagt es mal einer!', 'Ich habe das zweimal gelesen. Es wird nicht besser.', 'Screenshot ist gemacht.', 'Wetten, dass er das in zwei Wochen anders sieht?', 'Der Mann hat keine Bremse. Großartig.', 'Unpopuläre Meinung: Er hat recht.', 'Wer hat ihm das Mikrofon gegeben?'] as const;
export const HOTFRAGE = ['Endlich sagt es einer', 'Auf keinen Fall', 'Hubert eben'] as const;
