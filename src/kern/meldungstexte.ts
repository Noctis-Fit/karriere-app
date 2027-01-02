/** Texte der Medienhäuser, der Trainer und der übrigen Menschen im Verein. Alles ist erfunden. Platzhalter wie in medientexte.ts, dazu {z} für den Zielverein. */
import type { Geruechteart, Haus, Rolle } from './typen.ts';

/** Gerüchte nach Art. {s} Spieler, {v} jetziger Verein, {z} Zielverein, {t} Trainer, {n} Name des Nutzers */
export const GERUECHTE: Record<Geruechteart, readonly string[]> = {
  einigung: ['Nach unseren Informationen haben sich {v} und {z} über einen Wechsel von {s} geeinigt.', '{s} soll vor einem Wechsel von {v} zu {z} stehen.', 'Es fehlt wohl nur noch die Unterschrift: {s} zieht es offenbar zu {z}.'],
  interesse: ['Nach unseren Informationen soll {z} Interesse an {s} haben.', '{z} beobachtet offenbar {s} von {v}. Bestätigt ist nichts.', 'Gerücht des Tages: {s} steht wohl auf dem Zettel von {z}.'],
  wunsch: ['{z} soll sich mit {s} von {v} beschäftigen. Offiziell sagt niemand etwas dazu.', 'Beschäftigt sich {z} mit {s} von {v}? In der Branche wird darüber gesprochen.'],
  unruhe: ['{s} soll bei {v} unzufrieden sein und über einen Abschied nachdenken.', 'Aus dem Umfeld von {v} heißt es: {s} hadert mit seiner Lage.'],
  trainer: ['Bei {v} wird intern offenbar über die Zukunft von Trainer {t} gesprochen.', 'Nach unseren Informationen steht {t} bei {v} unter Beobachtung.'],
  nutzer: ['{n} soll bei {z} auf der Liste stehen.', 'Beschäftigt sich {z} mit {n}? Aus dem Umfeld ist genau das zu hören.'],
};
/** Eigener Ton einzelner Häuser. Fehlt ein Eintrag, gelten die Texte oben. */
export const HAUSTON: Partial<Record<Haus, Partial<Record<Geruechteart, readonly string[]>>>> = {
  koffer: {
    einigung: ['Koffer gepackt! {s} geht zu {z}. Die Vereine sind sich einig, die Papiere sind in Arbeit.', '{s} zu {z}, Koffer zu! Mündliche Einigung mit {v}, bald wird es offiziell.'],
    interesse: ['{z} arbeitet an einem Transfer von {s}. Die Gespräche mit {v} laufen.', '{z} macht bei {s} ernst. {v} ist informiert.'], wunsch: ['{z} hat {s} von {v} auf der Liste. Die Gespräche stehen am Anfang.'],
    unruhe: ['Situation von {s} bei {v}: offen. Der Spieler ist nicht glücklich, die nächsten Wochen entscheiden.'], nutzer: ['{z} beschäftigt sich mit {n}. Mehr in Kürze.'],
  },
  krawall: {
    einigung: ['WECHSEL-HAMMER! {s} soll bei {z} unterschreiben!'], interesse: ['TRANSFER-BEBEN? {z} will {s}!', 'Schnappt sich {z} jetzt {s} von {v}?'], wunsch: ['PAUKENSCHLAG? {z} heiß auf {s}!'],
    unruhe: ['ZOFF bei {v}? {s} soll die Nase voll haben!'], trainer: ['TRAINER-KNALL? {t} soll bei {v} vor dem Aus stehen!'], nutzer: ['HAMMER! {n} vor Wechsel zu {z}?'],
  },
  wechselbude: { interesse: ['Neu in der Gerüchteküche: {s} zu {z}. Wie wahrscheinlich ist das?'], einigung: ['Neu in der Gerüchteküche: {s} wechselt wohl von {v} zu {z}.'], wunsch: ['Neu in der Gerüchteküche: {s} zu {z}. Aktueller Verein: {v}.'] },
  stollenfunk: { interesse: ['{s} im Trikot von {z}: Könnt ihr euch das vorstellen? Interesse soll es geben.'], einigung: ['Laut mehreren Berichten ist sich {s} mit {z} einig. Was sagt ihr dazu?'] },
};
/** Was nach einem Gerücht folgt. Schlüssel: Art und Ausgang */
export const AUSGANG: Record<`${Geruechteart}.${'wahr' | 'falsch'}`, readonly string[]> = {
  'einigung.wahr': ['Offiziell: {s} wechselt {x} von {v} zu {z}.'], 'einigung.falsch': ['Ich lese gerade viel über einen Wechsel zu {z}. Daran ist nichts dran.', 'An den Berichten über mich und {z} stimmt nichts. Ich konzentriere mich auf {v}.'],
  'interesse.wahr': ['Wie berichtet: {z} hat bei {v} ein Angebot für {s} abgegeben.'], 'interesse.falsch': ['Mit {s} haben wir uns nicht beschäftigt. Wir wünschen ihm und {v} alles Gute.'],
  'wunsch.wahr': ['Wie berichtet: {z} hat sich nach {s} erkundigt.'], 'wunsch.falsch': ['Von einem Interesse von {z} weiß ich nichts. Ich spiele für {v}.'],
  'unruhe.wahr': ['Es stimmt, ich bin mit meiner Lage gerade nicht zufrieden. Darüber sprechen wir im Verein.'], 'unruhe.falsch': ['Unzufrieden? Ich fühle mich bei {v} sehr wohl. Bitte nicht alles glauben.', 'Heute gelesen, dass ich weg will. Das wusste ich selbst noch nicht.'],
  'trainer.wahr': ['Wie berichtet: Bei {v} gab es Gespräche über die Zukunft von {t}.'], 'trainer.falsch': ['Ich lese, ich wäre bald weg. Morgen um zehn leite ich wie immer das Training von {v}.'],
  'nutzer.wahr': ['Wie berichtet: {z} hat {n} ein Angebot gemacht.'], 'nutzer.falsch': ['Mit {n} haben wir keine Gespräche geführt.'],
};
/** Typische Reaktion auf den Absender eines Gerüchts */
export const HAUSECHO: Partial<Record<Haus, readonly string[]>> = {
  koffer: ['Wenn Konrad das sagt, stimmt es.', 'KOFFER GEPACKT!', 'Der Mann schläft nie.'], krawall: ['Kam im Krawallkanal. Ich warte lieber ab.', 'Morgen läuft dort wieder das Gegenteil.'], wechselbude: ['Die Gerüchteküche brodelt wieder.', 'Wahrscheinlichkeit: zwölf Prozent.'], kreidestrich: ['Wenn es im Kreidestrich steht, ist etwas dran.'],
};
export const NUTZERECHO = ['Bitte bleib!', 'Wäre ein großer Schritt.', 'Jedes Jahr dasselbe Theater.', 'Reisende soll man nicht aufhalten.'] as const;

/** Meldungen ohne Gerücht. {v} Sieger oder Verein, {g} Gegner, {e} Ergebnis, {x} freier Text, {n} Zahl */
export const MELDUNGEN = {
  ergebnis: ['Schlusspfiff: {v} schlägt {g} mit {e}.', '{e} für {v} gegen {g}. Alle Zahlen zum Spiel findet ihr bei uns.', '{v} holt gegen {g} drei Punkte. Endstand {e}.'],
  remis: ['Schlusspfiff: {v} und {g} trennen sich {e}.', 'Kein Sieger zwischen {v} und {g}. Endstand {e}.'],
  ausland: ['{x}: {v} gewinnt {e} gegen {g}.', 'Blick über die Grenze, {x}: {v} besiegt {g} mit {e}.'], auslandremis: ['{x}: {v} und {g} trennen sich {e}.'],
  spitze: ['Die Spitze der {x}: {v} führt mit {n} Punkten vor {g}.', '{v} bleibt vorn. Mit {n} Punkten steht der Verein auf Platz eins der {x}, dahinter folgt {g}.'],
  torjaeger: ['Die Torjäger der {x}: {s}'], marktwert: ['Marktwert-Check: {s} ({v}) steht zurzeit bei {x}.', 'Wie viel ist {s} ({v}) wert? Unsere Schätzung: {x}.'],
  vertrag: ['Der Vertrag von {s} bei {v} läuft im kommenden Sommer aus.'], fix: ['Fix: {s} wechselt {x} von {v} zu {g}.'],
  bilanz: ['Sommerbilanz: {v} hat bisher {x} für neue Spieler ausgegeben. Mehr war es in der {s} nirgends.'], start: ['Noch {n} Tage, dann rollt der Ball in der {x} wieder.'], meister: ['Wer holt sich in dieser Saison den Titel in der {x}?'],
  europa: ['{x}: {v} schlägt {g} mit {e}.', 'Abend der großen Spiele, {x}: {v} gewinnt {e} gegen {g}.'],
  ausfall: ['{v} muss auf {s} verzichten. Diagnose: {x}.', 'Bitter für {v}: {s} fällt aus ({x}).'], vorschau: ['{v} gegen {g}: Wer gewinnt?', 'Euer Tipp ist gefragt: {v} gegen {g}.'], stimmung: ['STIMMUNGS-CHECK bei {v}: Die Fans sind {x}!'], form: ['{s} ist nicht zu stoppen! {n} Saisontore für {v}.'],
} as const;

/** Trainer nach dem Spiel und im Alltag */
export const TRAINER = {
  sieg: ['Drei Punkte gegen {g}. Die Mannschaft hat umgesetzt, was wir uns vorgenommen hatten.', 'Sieg gegen {g}. Heute freuen wir uns, morgen arbeiten wir weiter.', 'Kompliment an meine Mannschaft. Das {e} war hart erarbeitet.'],
  remis: ['{e} gegen {g}. Mit der Leistung kann ich leben, mit den Chancen nicht.', 'Ein Punkt gegen {g}. Den nehmen wir mit.'],
  niederlage: ['Das {e} gegen {g} geht auf meine Kappe. Wir machen es besser.', 'Niederlage gegen {g}. Wir haben zu viele einfache Fehler gemacht.'],
  alltag: ['Training vorbei. Ich mag es, wenn alle um jeden Ball kämpfen.', 'Videoanalyse dauert immer länger als geplant. Der Kaffee auch.', 'Gute Woche, gute Stimmung. Jetzt zählt das nächste Spiel.', 'Wer mich sucht: Ich stehe vor der Taktiktafel.', 'Kleine Dinge entscheiden Spiele. Heute haben wir Einwürfe geübt.'],
} as const;
/** Mitarbeiter des eigenen Vereins */
export const STAB: Record<Rolle, { motiv: string; texte: readonly string[] }> = {
  praesident: { motiv: 'stadion', texte: ['Danke an alle Mitglieder. Ihr tragt diesen Verein.', 'Gestern lange mit Fans gesprochen. Ehrlich, laut und gut.'] },
  geschaeftsfuehrer: { motiv: 'stadion', texte: ['Heute Zahlen, morgen Fußball. Beides gehört zusammen.', 'Gute Gespräche mit unseren Partnern. Mehr dazu, wenn es so weit ist.'] },
  sportvorstand: { motiv: 'training', texte: ['Ein Verein braucht einen Plan, der länger hält als eine Serie.', 'Besuch im Nachwuchszentrum. Dort wird jeden Tag hart gearbeitet.'] },
  sportdirektor: { motiv: 'stadion', texte: ['Mein Telefon hat heute keine Pause gemacht. Mehr sage ich nicht.', 'Kaderplanung ist Geduldsarbeit.'] },
  cotrainer: { motiv: 'training', texte: ['Hütchen stehen, Bälle sind aufgepumpt. Los geht es.', 'Die Jungs haben heute richtig Tempo gemacht.', 'Sieben gegen sieben, und niemand wollte aufhören.'] },
  jugendtrainer: { motiv: 'training', texte: ['Erst die Schule, dann der Platz. So bleibt es.', 'Heute viel gelacht und viel gelaufen. Genau so soll es sein.'] },
  torwarttrainer: { motiv: 'training', texte: ['Meine Torhüter haben heute mehr gehalten, als ich schießen konnte.', 'Hundert Flanken, hundert Mal raus. Gute Arbeit.'] },
  athletiktrainer: { motiv: 'training', texte: ['Niemand mag Steigerungsläufe. Alle mögen die 90. Minute.', 'Regeneration ist auch Training.'] },
  analyst: { motiv: 'taktik', texte: ['Vier Stunden Video, drei Erkenntnisse, ein Zettel für den Trainer.', 'Muster gefunden. Verrate ich nicht.'] },
  jugendleiter: { motiv: 'training', texte: ['Volle Plätze in der Akademie. Das ist unsere Zukunft.', 'Heute drei Jugendspiele gesehen. Es wächst etwas heran.'] },
  arzt: { motiv: 'reha', texte: ['Ein guter Tag ist einer, an dem mich niemand braucht.', 'Geduld ist die beste Medizin. Ich sage das jeden Tag.'] },
  physio: { motiv: 'reha', texte: ['Zwölf Paar müde Beine, zwei müde Hände.', 'Dehnen, Leute. Bitte. Dehnen.'] },
};
export const SCOUT = ['Irgendwo zwischen zwei Stadien. Notizbuch voll, Akku leer.', 'Regen, Tribüne, Bratwurst, Notizblock. Mein Büro.', 'Heute ein Talent gesehen. Mehr steht im Bericht.'] as const;
