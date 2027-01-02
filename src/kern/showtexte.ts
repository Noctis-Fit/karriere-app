/**
 * Texte der beiden Talkshows. Alles ist erfunden. Zugespitzte Sätze sagen nur erfundene Personen, echte Trainer und Spieler bleiben sachlich.
 * `pro`, `contra` und `spitz` gehören Zeile für Zeile zusammen: These, Widerspruch, Erwiderung. Nur bei der steilen These passt alles zu allem.
 * {v}: Verein, {g}: Gegner oder zweiter Verein, {t}: Trainer von v, {s}: Spieler, {n}: Zahl, {e}: Ergebnis, {l}: Liga, {a}: angesprochene Person, {x}: Zusatz
 */
type Texte = readonly string[];
export type Themenart = 'spiel' | 'ueberraschung' | 'derby' | 'spitze' | 'keller' | 'trainer' | 'transfer' | 'torjaeger' | 'geruecht' | 'eigenlauf' | 'eigenkrise' | 'these';
/** `frage` und `nach` stellt der Gastgeber. `pro` und `contra` sprechen Experten, `gast` Trainer und Spieler, `klub` Mitarbeiter deines Vereins. */
export interface Thementexte { titel: string; frage: Texte; pro: Texte; contra: Texte; nach: Texte; gast: Texte; klub: Texte; spitz: Texte }

export const THEMENTEXTE: Record<Themenart, Thementexte> = {
  spiel: {
    titel: '{v} gegen {g}',
    frage: ['Fangen wir mit dem Spiel an, über das heute alle reden: {v} gegen {g}, {e}. {a}, was haben Sie gesehen?', '{v} schlägt {g} mit {e}. {a}, war das so deutlich, wie es aussieht?', '{a}, {e} für {v} gegen {g}. Können oder Glück?'],
    pro: ['Das war reif. {v} hat gewartet, bis {g} einen Fehler macht, und dann eiskalt zugeschlagen. So gewinnt man Meisterschaften, zumindest im Fernsehstudio.', 'Ich sage das ganz offen: {g} hat die erste Halbzeit verschlafen und die zweite schöngeredet.', 'Wer so verteidigt wie {g}, der braucht sich über das {e} nicht zu wundern. Da war ja jeder Hütchenparcours besser besetzt.', '{v} hat die Räume zugemacht wie ein Kleingärtner am Sonntag. Da kam niemand mehr durch.', 'Das {e} schmeichelt {g} noch. Mit etwas mehr Ruhe vor dem Tor macht {v} daraus einen Kantersieg.', 'Mir hat bei {g} einer gefehlt, der den Ball auch einmal hält und sagt: So, jetzt spielen wir.', '{v} hat das Spiel im Mittelfeld gewonnen. Da war {g} nur zu Besuch und hat nicht einmal Kuchen mitgebracht.', 'Ein {e} vergisst man nicht so schnell. {g} wird daran noch eine Weile kauen.'],
    contra: ['Das ist mir zu einfach. Dreh zwei Szenen um, dann sitzen wir hier und loben {g}.', 'Verschlafen? Ich habe eine Mannschaft gesehen, die bis zum Schluss gerannt ist.', 'Jetzt mal langsam. Ein Spiel ist ein Spiel. In drei Wochen reden wir wieder ganz anders über {v}.', 'Zu viele Räume waren trotzdem offen. {g} hat nur die Schlüssel nicht gefunden.', 'Hätte, wenn und aber. Ein Ergebnis schmeichelt niemandem, es steht einfach da.', 'So einen suchen gerade alle. Den gibt es nicht im Supermarkt.', 'Das Mittelfeld war ausgeglichen. Der Unterschied lag in den Strafräumen.', 'Oder sie machen am Montag die Tür zu, reden Klartext, und am Wochenende ist es vergessen.'],
    nach: ['{a}, wie liest man so ein Spiel, wenn man selbst an der Linie steht?', '{a}, Sie haben eben den Kopf geschüttelt. Warum?', '{a}, was nimmt eine Mannschaft aus so einem Nachmittag mit?'],
    gast: ['Von außen sieht vieles leichter aus. Entscheidend ist, was man in der nächsten Trainingswoche daraus macht.', 'Beide Mannschaften hatten gute Phasen. Am Ende hat eine ihre Chancen besser genutzt.', 'Ich achte in solchen Spielen vor allem auf die Abstände zwischen den Reihen. Da lag heute der Unterschied.', 'In so einem Spiel entscheidet oft der erste Ballkontakt nach dem Gewinn. Das haben beide unterschiedlich gut gelöst.', 'Man merkt, welche Mannschaft sich schon länger kennt. Das kann man nicht kaufen, nur trainieren.'],
    klub: ['Wir haben uns das natürlich auch angesehen. Ein paar Ideen daraus klauen wir, das darf man ruhig wissen.', 'Bei uns lief am Montag die Videoanalyse dazu. Mehr verrate ich hier nicht.'],
    spitz: ['Zwei Szenen umdrehen! Dann drehe ich auch die Tabelle um, und alle sind glücklich.', 'Gerannt sind sie, das stimmt. Leider oft in die falsche Richtung.', 'In drei Wochen! Bis dahin haben die Hütchen ausgelernt.', 'Schlüssel! Wir reden hier über Fußball und nicht über den Hausmeister.', 'Es steht da und grinst. Ich habe es genau gesehen.', 'Dann muss man eben früher aufstehen, da sind die Regale noch voll.', 'Und wie kommt der Ball in den Strafraum? Mit dem Taxi?', 'Klartext am Montag! Das will ich auf Video sehen, bitte mit Ton.'],
  },
  ueberraschung: {
    titel: 'Die Überraschung des Spieltags',
    frage: ['Wer das getippt hat, bitte melden: {v} besiegt {g} mit {e}. {a}?', '{e}! {v} stellt die Tabelle auf den Kopf. {a}, wie konnte das passieren?'],
    pro: ['Weil {g} dachte, das geht im Vorbeigehen. Geht es aber nicht. Fertig, nächstes Thema.', '{v} hat genau das gemacht, was wehtut: laufen, laufen, laufen. Und {g} hat zugeschaut.', 'Für mich ist das keine Sensation. Ich habe vorher gesagt, dass {v} unbequem ist. Hört ja keiner zu.', 'Solche Tage sind der Grund, warum Menschen sonntags nicht wandern gehen.', '{g} hat schon beim Aufwärmen gelächelt. Da wusste ich: Das geht schief.'],
    contra: ['So billig kommst du mir nicht davon. {v} hat das richtig gut gemacht, das gehört auch gesagt.', 'Ein Ausrutscher. Schöner Tag für {v}, keine Frage, aber bitte keine Denkmäler gießen.', 'Du hast vorher gesagt, dass {g} mit vier Toren gewinnt. Wir haben das aufgezeichnet.', 'Der Fußball ist manchmal ein Lausbub. Mehr steckt da nicht dahinter.', 'Lächeln ist verboten? Vielleicht waren sie einfach nur gut gelaunt.'],
    nach: ['{a}, wie bereitet man eine Mannschaft auf so ein Spiel vor?', '{a}, kann so ein Ergebnis eine ganze Saison drehen?'],
    gast: ['Man muss die Spieler glauben lassen, dass es geht. Der Rest ist Arbeit gegen den Ball.', 'So ein Sieg gibt Kraft. Er zählt trotzdem nur drei Punkte.', 'Vor {v} ziehe ich den Hut. Das war eine geschlossene Leistung.', 'Als Favorit muss man das Spiel machen, als Außenseiter darf man es. Das ist manchmal leichter.'],
    klub: ['Solche Spiele machen Mut. Auch bei uns hängt der Spielplan jetzt etwas gerader an der Wand.', 'Davon kann sich jeder etwas abschneiden, wir eingeschlossen.'],
    spitz: ['Habe ich doch. Zwischen den Zeilen.', 'Ein kleines Denkmal! Aus Gips! Das muss drin sein.', 'Aufgezeichnet? Dann spielt es ab! Ach, lieber doch nicht.', 'Dann wünsche ich mir jede Woche einen Lausbub.', 'Nach dem Abpfiff waren sie es jedenfalls nicht mehr.'],
  },
  derby: {
    titel: 'Das Derby',
    frage: ['Derby! {v} gegen {g}, {e}. {a}, haben Sie noch Stimme?', 'Eine Stadt, zwei Lager, ein {e}. {a}, wem gehört die Woche?'],
    pro: ['Im Derby gewinnt nicht der Bessere, im Derby gewinnt der, der es mehr will. Und das war {v}.', '{v} hat die Zweikämpfe geführt, als ginge es um den letzten Parkplatz am Stadion. Herrlich.', '{g} war im Derby zu brav. Zu brav! So gewinnst du eine Fair-Play-Urkunde und sonst nichts.'],
    contra: ['Das ewige Gerede vom Willen. {v} stand taktisch besser, das war alles.', 'Mir war es zu hektisch. Derby hin oder her, ein sauberer Pass ist nicht verboten.', '{g} hatte seine Chancen. Mit etwas Ruhe sitzen wir hier und reden andersherum.'],
    nach: ['{a}, was sagt man einer Mannschaft vor einem Derby?', '{a}, vergisst man so ein Spiel jemals?'],
    gast: ['Vor einem Derby muss man niemanden motivieren. Man muss eher bremsen.', 'Das ist ein besonderes Spiel, auch für die Menschen drumherum. Umso wichtiger ist ein kühler Kopf.'],
    klub: ['Ich kenne die Stimmung vor solchen Spielen. In der Geschäftsstelle ist die Kaffeemaschine da im Dauereinsatz.', 'Derbywochen sind anstrengend. Und die schönsten.'],
    spitz: ['Taktik! Im Derby! Gleich zeigst du uns noch Tortendiagramme.', 'Sauber ist es in der Küche. Im Derby wird gearbeitet!', 'Mit Ruhe gewinnst du Schachturniere. Im Derby brauchst du Puls.'],
  },
  spitze: {
    titel: 'Das Rennen um Platz eins',
    frage: ['Blick nach oben: {v} führt die {l} an, {g} liegt {n} dahinter. {a}, ist das schon entschieden?', '{v} vorn, {g} liegt {n} zurück. {a}, legen Sie sich fest!'],
    pro: ['Durch. Ich sage es, wie es ist: {v} gibt das nicht mehr her. Ihr dürft mich daran erinnern.', '{g} hat den besseren Fußball und die schlechteren Nerven. Am Ende zählen die Nerven, also {v}.', '{v} wackelt! Ich sehe das an den letzten zwanzig Minuten, da pfeifen die auf dem letzten Loch.', 'Mir ist egal, wer oben steht. Ich will Spannung bis zum letzten Spieltag, und {g} liefert sie mir.', '{v} gewinnt auch die hässlichen Spiele. Daran erkennst du einen Meister.', 'Wenn {g} das direkte Duell gewinnt, wird es laut in dieser Liga.'],
    contra: ['Du hast dich in den letzten fünf Jahren sechsmal festgelegt.', '{v} hat die Breite im Kader, das ist der Punkt. Nerven misst niemand.', 'Eine Mannschaft auf Platz eins wackelt? Dann möchte ich auch einmal so wackeln.', 'Bei diesem Abstand ist gar nichts entschieden. Eine schlechte Woche, und wir fangen von vorn an.', 'Hässliche Spiele gewinnen und schöne verlieren viele. Meister wird, wer im Frühjahr gesund ist.', 'Ein Duell entscheidet keine Saison. Die Punkte lässt man gegen die Kleinen liegen.'],
    nach: ['{a}, schaut man in so einer Phase wirklich nicht auf die Tabelle?', '{a}, wer hat den schwereren Kopf: der Jäger oder der Gejagte?'],
    gast: ['Natürlich schaut man hin. Man redet nur nicht darüber.', 'Oben zu stehen ist angenehmer, als hinterherzulaufen. Trotzdem beginnt jede Woche von vorn.', 'Beide haben die Qualität. Verletzungen und Tagesform werden eine große Rolle spielen.', 'Man bereitet sich auf jedes Spiel gleich vor. Der Kopf macht dann trotzdem, was er will.', 'Am Ende steht die Mannschaft vorn, die ihre schlechten Tage am besten übersteht.'],
    klub: ['Wir machen unsere Hausaufgaben. Die Tabelle hängt bei uns im Flur, aber eher klein.', 'Von außen macht so ein Rennen richtig Spaß. Mittendrin schläft man schlechter.'],
    spitz: ['Sechsmal festgelegt und zweimal richtig. Das ist eine bessere Quote als deine Elfmeter früher!', 'Doch, ich! Ich schaue den Spielern beim Einlaufen in die Augen.', 'Du wackelst schon, seit der Kaffee da ist.', 'Genau das habe ich gesagt. Nur schöner.', 'Dann ruft bitte jemand die Physios an und bestellt schöne Grüße.', 'Die Kleinen! Das hängt morgen in achtzehn Kabinen, danke dafür.'],
  },
  keller: {
    titel: 'Abstiegskampf',
    frage: ['Ganz unten in der {l} steht {v}. {a}, was fehlt?', '{v} hat {n} Punkte und die rote Laterne. {a}, wie kommt man da raus?'],
    pro: ['Eine Mannschaft! Elf Spieler hat {v}, eine Mannschaft sehe ich nicht.', 'Hässliche Siege. {v} will mir zu schön spielen. Im Keller gibt es keine Tapete, da brauchst du Gummistiefel.', 'Mut. Wer sich nur hinten reinstellt, der steigt mit Ansage ab.', '{v} braucht jetzt einen, der in der Kabine das Licht anmacht. Egal, wer auf dem Schalter steht.', 'Ich habe unten schon Mannschaften gesehen, die an Weihnachten abgeschrieben waren und im Mai gefeiert haben.', 'Hinten nichts zulassen, vorn einen reinstolpern, fertig. So kommst du da raus.'],
    contra: ['Die Unruhe entsteht doch erst durch Sätze wie diesen. {v} braucht Ruhe.', 'Gummistiefel! Trainierst du die Mannschaft oder den Garten?', 'Mit Schlagworten holst du keinen Punkt. {v} hat ordentliche Ansätze, die Chancenverwertung ist das Problem.', 'Einer allein reicht nicht. Da müssen alle an die Steckdose.', 'Darauf würde ich mich nicht verlassen. Wunder haben einen vollen Terminkalender.', 'Wenn es so einfach wäre, stünde {v} nicht da unten.'],
    nach: ['{a}, wie hält man eine Kabine zusammen, wenn jede Woche wehtut?', '{a}, was hilft in so einer Lage wirklich?'],
    gast: ['Kleine Schritte. Ein gutes Training, ein gewonnener Zweikampf, ein Punkt auswärts.', 'Man muss die Spieler schützen und trotzdem ehrlich sein. Das ist die Kunst.', 'Solche Phasen gehören dazu. Sie gehen vorbei, wenn alle zusammenstehen.', 'Man braucht Geduld und eine klare Linie. Beides ist schwer, wenn die Zeit drängt.', 'Im Training lacht man weniger, das stimmt. Umso wichtiger sind die, die es trotzdem tun.'],
    klub: ['Das wünscht man niemandem. Man arbeitet doppelt so viel und schläft halb so gut.', 'Zusammenhalten, vom Platzwart bis zum Präsidium. Etwas anderes gibt es da nicht.'],
    spitz: ['Ruhe haben sie genug. Vor dem gegnerischen Tor ist es mucksmäuschenstill.', 'Mein Garten steht immerhin nicht auf dem letzten Platz.', 'Ansätze! Für Ansätze gibt es in keiner Liga der Welt einen Punkt!', 'Hauptsache, es brennt endlich etwas an.', 'Dann soll {v} schnell einen Termin machen.', 'Einfach habe ich nicht gesagt. Stolpern will gelernt sein.'],
  },
  trainer: {
    titel: 'Wie fest sitzt {t} im Sattel?',
    frage: ['{v} steht auf Platz {n} und damit weiter unten, als alle erwartet haben. {a}, ist {t} der Richtige?', 'Platz {n} für {v}. Reden wir über {t}. {a}, bitte.'],
    pro: ['Ich mag {t}. Aber irgendwann musst du liefern, und dieses Irgendwann ist ungefähr jetzt.', 'Die Mannschaft spielt mit angezogener Handbremse. Das sieht man sogar vom Parkplatz aus.', 'Wenn die nächsten zwei Spiele nichts werden, führen wir hier ein anderes Gespräch.', 'Platz {n} ist zu wenig für diesen Kader. Das weiß {t} selbst am besten.'],
    contra: ['Alle rufen nach Geduld, und nach fünf schlechten Wochen ist der Trainer schuld. {t} braucht Zeit.', 'Schießt {t} die Bälle neben das Tor? Nein. Also fragt bitte die, die auf dem Platz stehen.', 'Trainerwechsel im Herbst, Trainerwechsel im Frühling. Irgendwann gehen uns die Trainer aus.', 'Der Kader ist auf dem Papier gut. Gespielt wird aber auf Rasen.'],
    nach: ['{a}, Sie kennen den Beruf. Wie geht man mit solchen Debatten um?', '{a}, liest man das eigentlich alles?'],
    gast: ['Ich spreche ungern über Kollegen. Er macht seine Arbeit mit großer Leidenschaft, das reicht mir.', 'Das gehört zum Beruf. Man lernt, wen man in solchen Wochen anruft und was man nicht liest.', 'Ich wünsche ihm, dass er in Ruhe arbeiten kann. Mehr sage ich dazu nicht.', 'Man steht zu seinen Entscheidungen. Alles andere merkt eine Mannschaft sofort.'],
    klub: ['Trainerdebatten nützen immer nur dem nächsten Gegner.', 'Ich weiß, wie viele Stunden so ein Trainerteam arbeitet. Das vergisst man hier am Tisch leicht.'],
    spitz: ['Zeit, Zeit, Zeit! Die Uhr im Stadion hat auch Zeit, und trotzdem ist nach neunzig Minuten Schluss.', 'Die stehen da, das stimmt. Manchmal sogar ziemlich lange.', 'Ich nehme alles zurück, wenn sie das nächste Spiel gewinnen. So bin ich.', 'Dann sollen sie das Papier auf den Rasen legen, vielleicht hilft es.'],
  },
  transfer: {
    titel: '{s} zu {v}',
    frage: ['Der Wechsel der Woche: {s} wechselt für {x} den Verein, {g} gibt ab, {v} greift zu. {a}, ist er das wert?', '{s} spielt künftig für {v}. Kostenpunkt: {x}. {a}, guter Handel?'],
    pro: ['Überteuert! Dafür bekommst du woanders eine halbe Mannschaft und einen Rasenmäher dazu.', 'Genau so einer hat {v} gefehlt. In einem halben Jahr sagen alle, dass sie es gewusst haben.', 'Für {g} ist das ein herber Verlust. Die schauen jetzt in eine volle Kasse und trotzdem traurig.', '{x}! Für das Geld würde ich persönlich noch einmal die Schuhe schnüren.'],
    contra: ['Der Markt ist, wie er ist. Früher war auch die Brezel im Stadion billiger.', 'Lasst ihn doch erst einmal ankommen. Neue Kabine, neue Wege, das dauert.', '{g} hat aus seiner Sicht alles richtig gemacht. Gehen lassen, wenn der Preis stimmt, das ist auch eine Kunst.', 'Für das Geld würden wir dir die Schuhe eher wieder wegnehmen.'],
    nach: ['{a}, wie lange braucht ein Spieler, bis er in einer neuen Mannschaft angekommen ist?', '{a}, worauf achten Sie bei einem Neuzugang zuerst?'],
    gast: ['Manche brauchen zwei Wochen, manche ein halbes Jahr. Entscheidend ist, dass die Mannschaft ihn annimmt.', 'Auf den Charakter. Was er am Ball kann, weiß man vorher.', 'Über Summen rede ich nicht. Sportlich kann ich den Wechsel gut nachvollziehen.'],
    klub: ['Bei uns schaut die Scoutingabteilung monatelang hin, bevor ein Name überhaupt auf den Tisch kommt.', 'Von außen sieht man die Summe. Von innen sieht man die Aktenordner.'],
    spitz: ['Die Brezel hat aber jede Woche gespielt!', 'Ankommen? Der soll Fußball spielen und keine Umzugskartons auspacken!', 'Eine Kunst! Dann hängt sie doch ins Museum, die leere Position.', 'Neid ist die ehrlichste Form der Anerkennung.'],
  },
  torjaeger: {
    titel: '{s} trifft und trifft',
    frage: ['{n} Tore für {v}, und die Saison ist noch lang. {a}, wie gut ist {s}?', 'Reden wir über {s}. {n} Treffer, {a}, ist das der beste Stürmerlauf der {l}?'],
    pro: ['Der trifft gerade auch mit verbundenen Augen. Ich würde ihm den Ball geben und aus dem Weg gehen.', 'So einen kannst du nicht ausbilden, so einen kannst du nur nicht kaputt machen.', 'Wartet ab, bis die Gegner ihn doppeln. Dann reden wir noch einmal über Weltklasse.', '{s} riecht den Ball. Andere brauchen dafür eine Videoanalyse, der braucht nur die Nase.', 'Ich habe früher auch getroffen. Aber so schnell wie {s} war ich nicht einmal im Auto.', 'Wenn {s} gesund bleibt, holt er sich die Kanone. Den Platz im Regal kann er schon abstauben.'],
    contra: ['Er profitiert auch von seinen Mitspielern. Die Vorlagen fallen ja nicht vom Himmel.', 'Lasst den Mann einfach spielen. Jede Lobeshymne wiegt ein halbes Kilo im Rucksack.', '{n} Tore sind {n} Tore. Doppeln, dreifachen, hilft gerade alles nichts.', 'Das ist kein Geruch, das ist Training. Den Laufweg macht er in jeder Woche hundertmal.', 'Deine Tore waren alle schwarz-weiß, das zählt nicht.', 'Vorsicht mit Prognosen. Stürmer haben Launen wie das Wetter.'],
    nach: ['{a}, wie stellt man eine Abwehr auf so einen Spieler ein?', '{a}, was macht ihn so schwer zu verteidigen?'],
    gast: ['Am besten verhindert man, dass er angespielt wird. Klingt einfach, ist es nicht.', 'Sein Laufweg kommt immer einen Moment früher, als man denkt. Das ist Klasse.', 'Man verteidigt so einen Spieler nur gemeinsam. Allein hat da niemand eine Chance.', 'Er hält die Spannung über neunzig Minuten. Eine Unachtsamkeit reicht ihm.', 'Man kann ihm den Ball nicht immer wegnehmen. Aber man kann ihm die guten Winkel nehmen.'],
    klub: ['Unsere Verteidiger haben sich die Szenen angesehen. Danach war es kurz sehr still im Raum.', 'Solche Spieler sind gut für die ganze Liga. Solange sie nicht gegen uns treffen.'],
    spitz: ['Verbundene Augen, ich bleibe dabei. Stellt die Kamera auf, wir testen das.', 'Ein halbes Kilo? Dann läuft er bei meinen Komplimenten bald mit einem Kühlschrank herum!', 'Dann eben vierfachen! Irgendwann ist kein Platz mehr.', 'Dann trainiert er eben die Nase. Hauptsache, drin.', 'Dafür waren sie schön. In Schwarz-Weiß sogar besonders.', 'Bei ihm scheint seit Wochen die Sonne. Mehr sage ich nicht.'],
  },
  geruecht: {
    titel: 'Gerüchteküche',
    frage: ['Die Gerüchteküche kocht: {x} {a}, was ist da dran?', 'Seit Tagen wird gemunkelt. {x} {a}, was hören Sie?'],
    pro: ['Wo Rauch ist, brennt meistens auch ein Grill. Da ist etwas dran, das spüre ich im Knie.', 'Mein Telefon hat heute Morgen dreimal geklingelt. Zweimal war es der Friseur, aber einmal nicht!', 'Ich glaube das sofort. Das passt sportlich, das passt finanziell, das passt sogar farblich.', 'Wenn ich der Verein wäre, würde ich das heute noch dementieren. Oder heute noch unterschreiben.'],
    contra: ['Ich glaube es, wenn er mit dem Schal in der Hand auf dem Rasen steht. Vorher nicht.', 'Bisher ist das eine Meldung ohne Unterschrift. Mehr weiß niemand, wir auch nicht.', 'Jeden Sonntag wechselt hier am Tisch die halbe Liga. Am Montag trainieren alle wieder da, wo sie waren.', 'Oder einfach in Ruhe trainieren. Diese Möglichkeit wird hier am Tisch gern vergessen.'],
    nach: ['{a}, wie geht man im Verein mit solchen Meldungen um?', '{a}, nerven solche Gerüchte?'],
    gast: ['Man spricht kurz mit dem Spieler und trainiert dann weiter. Mehr ist das meistens nicht.', 'Zu Gerüchten sage ich nichts, auch nicht an einem so schönen Tisch.', 'Das gehört dazu. Wichtig ist, was intern besprochen wird.'],
    klub: ['Wenn jedes Gerücht stimmen würde, hätten wir inzwischen drei Mannschaftsbusse.', 'Ich lese so etwas meistens zuerst in der Zeitung. Und dann muss ich lachen.'],
    spitz: ['Mein Knie lag letzte Saison in achtzig Prozent der Fälle richtig!', 'Unterschriften kommen am Ende. Am Anfang klingelt immer das Telefon.', 'Zeig mir einen Montag, an dem ich nicht recht hatte. Gut, zeig ihn mir lieber nicht.', 'In Ruhe! Dann hätten wir ja sonntags gar nichts zu tun.'],
  },
  eigenlauf: {
    titel: '{v} auf der Welle',
    frage: ['{n} Siege in Folge für {v}. {a}, wohin führt das?', '{v} gewinnt und gewinnt. {a}, müssen wir uns dafür entschuldigen, dass wir das nicht kommen sahen?'],
    pro: ['Das ist kein Lauf mehr, das ist ein Zustand. {v} spielt sich gerade in einen Rausch.', 'Vorsicht, sage ich! Nach so einer Serie kommt immer der Tag, an dem du über deine eigenen Schnürsenkel fällst.', 'Gegen die will gerade niemand spielen. Ich würde freiwillig in der Halbzeit heimfahren.'],
    contra: ['Rausch hin oder her, dahinter steckt Arbeit. Die Abläufe sitzen, das sieht man an jeder Ecke.', 'Lass ihnen doch die Freude. Die Schnürsenkel sind doppelt geknotet.', 'Schauen wir uns die Gegner an. Die großen Prüfungen kommen noch.'],
    nach: ['{a}, wie hält man eine Mannschaft auf dem Boden, wenn alles gelingt?', '{a}, gibt es so etwas wie zu viel Erfolg?'],
    gast: ['{v} macht das gerade sehr gut. Als Gegner bereitet man sich da eine Stunde länger vor.', 'Erfolg ist die beste Medizin. Man darf sie nur nicht überdosieren.'],
    klub: ['Bei uns gilt: Zweimal freuen, einmal schlafen, weiterarbeiten.', 'Die Stimmung ist gut, und trotzdem räumt nach dem Training jeder seine Hütchen selbst weg. Das sagt alles.', 'Wir genießen das. Ein Schild mit der Aufschrift „Nicht abheben“ hängt trotzdem an der Kabinentür.'],
    spitz: ['Arbeit, Arbeit. Ein bisschen Rausch darf im Fußball schon noch sein.', 'Doppelt geknotet geht am schwersten wieder auf. Ich spreche aus Erfahrung.', 'Prüfungen! Die haben gerade in jedem Fach eine Eins.'],
  },
  eigenkrise: {
    titel: 'Was ist los bei {v}?',
    frage: ['Seit {n} Spielen wartet {v} auf einen Sieg. {a}, was läuft da schief?', 'Sorgenkind der Woche: {v}. {n} Spiele ohne Sieg. {a}, Ihre Diagnose?'],
    pro: ['Die laufen sich nicht mehr frei. Jeder versteckt sich hinter dem anderen, und hinten steht der Torwart ganz allein.', 'Da stimmt die Balance nicht. Vorn zu harmlos, hinten zu offen, und in der Mitte liegt der Ball und langweilt sich.', 'Ich will jetzt mal einen sehen, der auf den Tisch haut. Meinetwegen auch auf diesen hier!'],
    contra: ['Einiges davon war Pech, das muss man auch sagen. Pfosten, Latte, Abpfiff.', 'Wer jetzt draufhaut, macht es nur schlimmer. {v} hat genug Qualität, das dreht sich wieder.', 'Finger weg von unserem Tisch, der ist gemietet. Und {v} braucht keine Fäuste, sondern einen Sieg.'],
    nach: ['{a}, Sie sind nah dran. Wie ist die Stimmung?', '{a}, was hilft aus so einem Loch heraus?'],
    gast: ['Meistens löst sich so etwas mit einem einzigen Spiel. Bis dahin muss man ruhig weiterarbeiten.', 'Ich kenne solche Phasen. Man darf dann nicht alles umwerfen.'],
    klub: ['Niemand ist zufrieden, das ist doch klar. Aber es rennt auch niemand schreiend über den Flur.', 'Die Mannschaft trainiert gut. Jetzt muss sie sich dafür auch einmal belohnen.', 'Wir reden viel miteinander und wenig übereinander. Das ist im Moment das Wichtigste.'],
    spitz: ['Pech! Wer oft Pech hat, der hat meistens auch schlecht verteidigt.', 'Alles dreht sich wieder. Die Frage ist nur, ob es vorher noch zweimal kippt.', 'Einen Sieg! Danke für diese Analyse, das Honorar geht an dich.'],
  },
  these: {
    titel: 'Die steile These',
    frage: ['Und jetzt wird es laut. {a}, Ihre These des Sonntags, bitte.', '{a}, Sie haben etwas mitgebracht. Ich sehe es Ihnen an.'],
    pro: ['Eckbälle gehören abgeschafft! Kein Mensch weiß, was er damit anfangen soll. Lieber direkt Elfmeter.', 'Der Libero kommt zurück. In zwei Jahren spielt ihn jeder, und dann will ich ein Denkmal.', 'Trainer sollten nach jeder Niederlage ein Tor aufräumen. Mit Netz. Das schult die Verantwortung.', 'Es gibt keine Taktik. Es gibt nur Spieler, die den Ball haben wollen, und solche, die ihn loswerden wollen.', 'Die Dreierkette ist nichts anderes als eine Viererkette, bei der einer zu spät zur Besprechung kam.', 'Einwürfe werden unterschätzt. Wer den Einwurf beherrscht, beherrscht die {l}. Schreibt euch das auf.', 'Halbzeitpausen müssen kürzer werden. Nach fünf Minuten ist alles gesagt, danach wird nur noch umgezogen.', 'Ich würde die Tabelle bis Weihnachten geheim halten. Dann spielen alle endlich wieder Fußball.'],
    contra: ['Haben wir hier irgendwo einen Notausgang?', 'Das ist so falsch, dass es fast schon wieder richtig ist. Aber nur fast.', 'Ich habe mitgeschrieben. Meine Kinderbuchreihe ist damit fertig.', 'Damit wärst du als Trainer genau eine Halbzeit im Amt.'],
    nach: ['{a}, nehmen Sie das mit ins Training?', '{a}, Ihre ehrliche Meinung dazu?'],
    gast: ['Ich nehme es mit. Ob ich es wieder auspacke, sage ich nicht.', 'Unterhaltsam. Wir trainieren trotzdem erst einmal weiter wie bisher.', 'Darüber muss ich eine Nacht schlafen. Vielleicht auch zwei.'],
    klub: ['Ich leite das gern weiter. Die Ablage bei uns ist groß.', 'Bitte sagen Sie das nicht unserem Platzwart.'],
    spitz: ['Lacht nur! Über das Rad hat man am Anfang auch gelacht.', 'In fünf Jahren sitzt ihr hier und entschuldigt euch. Ich nehme auch Blumen.'],
  },
};

/** Der Floskelfrosch: Jede abgegriffene Phrase kostet zwei Euro für den guten Zweck. */
export const PHRASEN: Texte = ['Am Ende des Tages zählen die drei Punkte.', 'Der Ball ist rund, und ein Spiel dauert neunzig Minuten.', 'Man muss von Spiel zu Spiel denken.', 'Die Wahrheit liegt auf dem Platz.', 'Hinten dicht, und vorn hilft der liebe Zufall.', 'Mund abputzen, weitermachen.', 'Das war ein Spiel mit zwei verschiedenen Halbzeiten.', 'Das nächste Spiel ist immer das schwerste.', 'Der Pokal hat seine eigenen Gesetze.', 'Wer vorn die Tore nicht macht, bekommt sie hinten.', 'Es gibt keine einfachen Spiele mehr.', 'Die Tabelle lügt nicht.', 'Jetzt müssen wir die Köpfe hochnehmen.', 'Entscheidend ist, was hinten herauskommt.', 'Man muss auch mal die einfachen Dinge machen.'];
export const FROSCH: Texte = ['Quak! Das kostet zwei Euro. Der Floskelfrosch bedankt sich.', 'Und da quakt er schon. Zwei Euro in den Frosch, bitte.', 'Der Frosch hat Ohren! Zwei Euro, danke schön.', 'Quak! Ich sage nichts, der Frosch hat alles gesagt. Zwei Euro.', 'Das war eine für den Frosch. Er wird langsam richtig schwer.'];
export const SG_BEGINN: Texte = ['Guten Tag und herzlich willkommen zur Sonntagsgrätsche! Der Kaffee ist heiß, die Meinungen sind es hoffentlich auch.', 'Einen schönen Sonntag! Hier ist die Sonntagsgrätsche im Krawallkanal, und am Tisch ist kein Stuhl mehr frei.', 'Sonntagnachmittag, Zeit für die Sonntagsgrätsche. Wer noch im Schlafanzug ist: Wir verraten nichts.', 'Willkommen zur Sonntagsgrätsche! Es gibt viel zu besprechen und hoffentlich auch etwas zu streiten.'];
export const SG_RUNDE: Texte = ['Bei mir am Tisch: {x}. Schön, dass alle da sind!', 'Heute dabei: {x}. Der Frosch ist auch schon wach.', 'Ich begrüße {x}. Bitte alle Phrasen vorher abgeben.'];
export const SG_ENDE: Texte = ['Im Frosch sind in dieser Saison jetzt {n} Euro. Das Geld geht an den Nachwuchsfußball. Bis nächsten Sonntag!', 'Danke an die Runde! Kassensturz im Frosch: {n} Euro für den guten Zweck. Machen Sie es gut!', 'Wir müssen Schluss machen, der Kaffee ist alle. Im Frosch sind {n} Euro. Einen schönen Sonntag!'];

/* ---------- Sofakonferenz ---------- */
export const SK_BEGINN: Texte = ['Yooo, was geht ab! Willkommen bei der Sofakonferenz, der einzigen Show, in der das Sofa härter ist als die Fragen!', 'Leute, wir sind live! Das hier ist die Sofakonferenz, das Publikum ist wach, ich bin halbwegs wach, los geht es!', 'Macht mal Lärm für euch selbst! Willkommen zur Sofakonferenz, heute mit einer absolut kranken Runde!'];
export const SK_GAST: Record<'trainer' | 'spieler' | 'experte' | 'funktionaer' | 'ich', Texte> = {
  trainer: ['Sonst an der Seitenlinie, heute auf dem Sofa: {a}, {x}! Applaus!', 'Die Taktiktafel ist hoffentlich zu Hause geblieben. Hier ist {a}, {x}!'],
  spieler: ['Ihr kennt ihn vom Platz, vom Album und von meinem Lieblingsteam auf der Konsole: {a}, {x}!', 'Macht mal richtig Alarm für {a}, {x}!'],
  experte: ['Zu allem eine Meinung, und ich habe Angst vor jeder einzelnen: {a}!', 'Fernsehen, Radio, jetzt der endgültige Abstieg zu uns: {a}!'],
  funktionaer: ['Ohne Leute wie diesen läuft in keinem Verein irgendetwas. Begrüßt {a}, {x}!', 'Man sieht sonst nur das Büro, heute sieht man die Person: {a}, {x}!'],
  ich: ['Leute, ich habe wirklich nicht geglaubt, dass das klappt. Hier ist {a}, {x}! Steht mal auf dafür!'],
};
export const SK_DANKE: Texte = ['Danke für die Einladung. Das Sofa ist wirklich hart.', 'Schön, hier zu sein. Ich habe die Sendung vorher gesehen und bin trotzdem gekommen.', 'Danke! So laut war es bei mir lange nicht.', 'Freut mich. Ich hoffe, die Fragen sind netter als das Licht.'];
/** Blitzrunde: Entweder-oder mit einer harmlosen Antwort */
export const BLITZ: readonly (readonly [string, Texte])[] = [
  ['Grätsche oder Übersteiger?', ['Grätsche. Hält länger warm.', 'Übersteiger. Wenn er klappt.']], ['Flutlicht oder Nachmittagssonne?', ['Flutlicht, da gibt es nichts zu überlegen.', 'Nachmittag. Danach ist noch etwas vom Tag übrig.']],
  ['Elfmeter schießen oder halten?', ['Schießen. Der Torwart hat zu viel Zeit zum Nachdenken.', 'Halten. Verlieren kann man da nur gewinnen.']], ['Auslaufen oder Eistonne?', ['Auslaufen. In die Tonne gehe ich nur mit Anlauf.', 'Eistonne. Drei Minuten leiden, fertig.']],
  ['1:0 oder 5:4?', ['1:0. Meine Nerven danken.', '5:4, aber bitte mit dem besseren Ende.']], ['Rasen kurz oder lang?', ['Kurz. Und nass, wenn es geht.', 'Kurz. Lang ist nur im Garten schön.']],
  ['Kabinenmusik: laut oder leise?', ['Laut. Der Zeugwart sieht das anders.', 'Leise. Die anderen singen ja schon.']], ['Freistoß: über die Mauer oder drunter durch?', ['Drunter durch. Einmal klappt es im Leben, das reicht.', 'Drüber. Das sieht wenigstens gut aus, wenn er auf der Tribüne landet.']],
  ['Fünferkette oder Dreisturm?', ['Dreisturm, wir sind ja im Unterhaltungsprogramm.', 'Fünferkette. Entschuldigung an alle hier.']], ['Trainingslager oder Heimspiel?', ['Heimspiel, jedes Mal.', 'Heimspiel. Im Trainingslager gewinnt man nur Muskelkater.']],
];
/** Quizfragen mit echten Zahlen aus der Spielwelt. Der Aufbau steht in shows.ts. */
export const QUIZ_AUF: Texte = ['Quizzeit! Wer falsch liegt, isst die scharfe Soße. Spaß, die Anwälte haben Nein gesagt.', 'Jetzt kommt das Quiz, bei dem sich alle blamieren. Ich zuerst, ich habe die Fragen geschrieben.'];
export const QUIZ_RICHTIG: Texte = ['Richtig! Ich bin ehrlich überrascht!', 'Stimmt! Gebt dem Mikrofon einen Orden, und der Antwort auch!', 'Korrekt! Und das ganz ohne Telefonjoker!'];
export const QUIZ_FALSCH: Texte = ['Oh nein! Richtig ist: {x}. Das Internet wird das nie vergessen.', 'Falsch, aber mit viel Selbstvertrauen! Es ist {x}.', 'Leider daneben. {x} wäre richtig gewesen. Trotzdem Applaus!'];
export const TOPFRAGE: Texte = ['Rangliste! {a}, die besten drei Teams der {l}, und zwar jetzt, nach Gefühl, nicht nach Tabelle!', '{a}, gib mir deine Top drei der {l}. Kein Nachdenken!'];
export const TOPANTWORT: Texte = ['Okay: {x}. Und ich diskutiere nicht.', '{x}. So, jetzt dürft ihr schreien.'];
export const TOPPROTEST: Texte = ['Was?! Auf keinen Fall! Das Publikum verlässt gerade geschlossen den Saal!', 'Bro, das ist die schlechteste Liste, die auf diesem Sofa je vorgelesen wurde!', 'Ich lasse das so stehen, damit man es dir später vorhalten kann!'];
export const TAKEFRAGE: Texte = ['Zeit für den Take des Abends. {a}, dreh das Mikro auf!', '{a}, du hast dreißig Sekunden, um das Internet zu verärgern. Los!'];
export const TAKES: Texte = ['Jeder Verein braucht eine eigene Konsole im Trainerteam. Wer dort verliert, darf nicht aufstellen!', 'Tore von außerhalb des Strafraums müssen doppelt zählen. Punkt. Ende. Aus.', 'Die Kapitänsbinde sollte jede Woche derjenige bekommen, der am wenigsten redet.', 'Torhüter sind die besseren Trainer. Die sehen neunzig Minuten lang, was alle falsch machen!', 'Unentschieden gehören verboten. Wer nicht gewinnen will, soll Schach spielen. Obwohl, da gibt es das auch.', 'Auswärtstrikots gewinnen Titel. Ich habe keine Beweise, aber sehr viel Überzeugung.', 'Wer beim Elfmeter trippelt, sollte vorher eine Tanzschule besuchen müssen.'];
export const TAKEECHO: Texte = ['Schneidet das als Clip! Sofort! Das hat morgen eine Million Aufrufe!', 'Der Chat brennt! Ich sehe nur noch Ausrufezeichen!', 'Sicherheit! Bitte einmal zum Sofa!', 'Das ist entweder genial oder Hausverbot. Wir stimmen online ab!'];
export const SK_ENDE: Texte = ['Das war die Sofakonferenz! Danke an die Runde, danke ans Publikum, und danke an die, die hier gleich fegen müssen. Peace!', 'Schluss für heute! Folgt uns, liked uns, erzählt es weiter. Nächsten Monat gleiche Couch, neue Rückenschmerzen!'];
/** Kurze Reaktion auf eine Antwort des Nutzers, nach Ton */
export const REAKTION: Record<'graetsche' | 'sofa', readonly [Texte, Texte, Texte]> = {
  graetsche: [['Eine klare, ruhige Antwort. Fast schon zu ruhig für diesen Tisch.', 'Das ist fair. Damit kann ich arbeiten.'], ['Da spricht jemand mit Herz. Das hört man hier gern.', 'Das nehme ich Ihnen ab. Schön gesagt.'], ['Oha! Das steht morgen in jeder Zeitung.', 'Jetzt ist hier Betrieb! Notiert das jemand?']],
  sofa: [['Okay, sehr erwachsen. Das Publikum schläft gleich ein, aber Respekt.', 'Sauber beantwortet. Mein Kommunikationsteam könnte dich einstellen.'], ['Gänsehaut! Hört ihr das Publikum?', 'Digga, ich kaufe mir gleich eine Dauerkarte.'], ['BOOM! Clip it! Das geht viral!', 'Neeein, das hat gerade nicht jemand live gesagt!']],
};

/* ---------- Medienecho ---------- */
export const SCHLAGZEILE: Texte = ['Zoff in der {w}? {a}: „{q}“', '{a} legt in der {w} los: „{q}“', 'Satz des Tages aus der {w}, von {a}: „{q}“', 'Darüber spricht gerade alles. {a} in der {w}: „{q}“'];
export const CLIP: Texte = ['„{q}“ {a} in der {w}', '{a} so: „{q}“ Was sagt ihr?', 'Ton an! {a} in der {w}: „{q}“', 'Und dann sagt {a} das hier: „{q}“'];
export const SHOWPOST: Texte = ['Zu Gast in Folge {n}: {x}. Die ganze Sendung gibt es jetzt hier.', 'Folge {n} ist online. Mit dabei: {x}.', 'Die Runde von Folge {n}: {x}. Wer hatte recht?'];
export const SHOWFAN: Texte = ['Ich habe die Sendung zweimal gesehen und bin zweimal wütend geworden.', 'Endlich sagt es mal jemand!', 'Der Frosch hätte moderieren sollen.', 'Wer lädt den eigentlich immer wieder ein? Mehr davon!', 'Komplett falsch. Aber unterhaltsam.', 'Der Gast war der Einzige mit Ahnung am Tisch.', 'Meine ganze Woche richtet sich nach dieser Sendung.', 'Bitte einmal zwei Stunden nur diese zwei streiten lassen.', 'Clip gespeichert, Zitat gerahmt.', 'Ich stimme zu und schäme mich dafür.'];
