# Karrieremodus Fußball

Private Fußball-Karrieresimulation für iPad und iPhone. Läuft vollständig auf dem Gerät, ohne Server und Konto.

- `src/kern`: Spielregeln und Berechnung, ohne Oberfläche und Speicher
- `src/kern/vereinswelt.ts`: langfristige Entwicklung der Vereine (Tradition, Schwung, Ziele, Investoren, Finanzkrisen), einmal je Sommer. `trageEin` schreibt in die gemeinsame Chronik `w.chronik`, die alle Systeme nutzen
- `src/kern/fans.ts`, `src/ui/Fans.tsx`: Stimmung, Erwartungen, Fanszenen, Rivalen, Fanfreundschaften und Proteste. Feste Rivalen und Freunde stehen mit Quelle in `src/kern/derbys.ts`, neue entstehen im Spiel. Die Stimmung beim eigenen Verein ist `w.medien.stimmung`, bei allen anderen `v.fans.stimmung`, gelesen wird sie über `stimmung(w, id)`. Namen der Gruppen sind erfunden, beziehen sich aber auf den Verein (`src/kern/fannamen.ts`)
- `src/kern/privat.ts`, `src/kern/wetten.ts`, `src/kern/wettskandal.ts`, `src/wettansichten.ts`, `src/ui/Wetten.tsx`, `src/ui/Privatkonto.tsx`: privates Konto der eigenen Figur, Wett-App mit Quoten aus den Mannschaftsstärken, Ermittlungen, Sperren und Vertragsauflösung. Alles ist Spielgeld im Spielstand, es gibt keine Zahlungen und keine Verbindung zu Anbietern. Skandale treffen nur die Figur des Nutzers.
- `src/kern/casino/`, `src/ui/Casino*.tsx`, `src/ui/Spielsymbole.tsx`, `src/ui/Spiellogos.tsx`, `src/ui/spielgeld.css`: Casino mit Automaten, Tischen, Poker und Losen, alles selbst gezeichnet. `casino/index.ts` ist die einzige Stelle, die Geld bewegt. Die App-Namen stehen in `src/kern/marken.ts`.
- `src/kern/form.ts`: Tagesform, Formhochs und Formtiefs
- `src/kern/lebenslauf.ts`: Ansprüche von Topspielern, Rückkehr zu vertrauten Vereinen, Karriereende, Absturz
- `src/kern/transferstrategie.ts`: Transferlinien der Vereine, Preisgrenzen der KI-Vereine, Wechselwünsche und Kaderplanung
- `src/kern/klauseln.ts`: Ausstiegsklauseln, Beteiligung am Weiterverkauf, Provision der Berater
- `src/kern/ehemalige.ts`: Aufgaben früherer Spieler als Trainer, Sportdirektor, Scout und mehr
- `src/kern/geschichte.ts`, `ehrungen.ts`: Fußballgeschichte der Karriere mit ewigen Tabellen, Rekorden, Derbys, Laufbahnen, Auszeichnungen, Wahlen und Hall of Fame. Geschrieben wird einmal im Jahr in `saisonwechsel`, alles liegt in `w.geschichte`. Sichten in `src/geschichtsansichten.ts`, Seiten in `src/ui/Geschichte.tsx`
- `src/kern/saisonwerte.ts`: Spiele und Tore einer Saison je Verein. Wer den Verein eines Spielers ändert, muss `wechsleImSpeicher` benutzen, sonst zählt die ganze Saison beim neuen Verein
- `src/kern/stile.ts`: Spielstile, Kürzel für persönliche Stärken und Schwächen
- `src/kern/taktiken.ts`: Spielideen mit Quelle und ihre Vorgaben für die Mannschaft. `src/kern/rollen.ts`: Rolle je Spieler, `spielweise` verrechnet sie mit dem Spielstil
- `src/kern/gegnerki.ts`: Trainer im laufenden Spiel. Gangart nach Spielstand, Antwort auf die Spielweise des Gegners, Wechsel, Umbau nach Platzverweis
- `src/kern/emotion.ts`: Mut und Wut je Spieler im Spiel, wirken auf Leistung, Fouls und Karten
- `src/kern/charakter.ts`: Charakter je Spieler, aus Kennung und mentalen Attributen abgeleitet, nicht gespeichert. Echte junge Spieler bleiben neutral
- `src/kern/chemie.ts`: Eingewöhnung neuer Spieler bei allen Vereinen, beim eigenen Verein Zusammenspiel benachbarter Spieler (gemeinsame Spiele, Rollen, Wellenlänge)
- `src/kern/wirtschaft.ts`: Fernsehgeld nach Verteilerschlüssel und Ligastärke, Trikotverkäufe, Kaderkostenregeln, Lizenzprüfung (März und Juni), Insolvenz und Punktabzüge (`Liga.strafen`). Die Buchungen selbst laufen über `finanzen.ts`
- `src/kern/besitz.ts`, `besitzwahl.ts`, `src/ui/Besitz.tsx`, `Besitzformular.tsx`: Karriere als Klubbesitzer (`w.besitz`): Kauf oder Gründung, Anteile, Geldgeber, Börse, Übernahmen, Ziele, Sanierung, Verkauf. `absetzbar` sagt, ob Mitglieder und andere Eigentümer den Nutzer ablösen können
- `src/kern/medizin.ts`, `belastung.ts`, `src/ui/Medizin.tsx`: Verletzungen mit Diagnose, Reha, Rückfällen und Trainingsverletzungen bei allen Vereinen, Belastung (`s.last`) und Risiko je Spieler. Neue Verletzungen entstehen nur über `verletze`, geheilt wird in `heiltag`
- `src/kern/szenen.ts`, `src/3d/wiederholung.ts`, `src/ui/Szenen.tsx`: Wiederholungen. Gemerkt werden nur die Spielzüge der letzten zehn eigenen Spiele (`Spiel.szenen`), die Bilder rechnet das Feldspiel neu. Live gezeigte Szenen kommen unverändert aus dem Arbeitsspeicher (`merkeAufnahme`)
- `src/kern/kabine.ts`, `src/kern/ansprache.ts`, `src/ui/Kabine.tsx`: Ansprachen vor dem Anpfiff und zur Halbzeit, Vertrauen, Kapitän und Konflikte. Während des Spiels steht alles in der Partie, `nachDerKabine` überträgt die Folgen nach dem Abpfiff
- `src/kern/trainertaktik.ts`: übliche Taktik der KI-Trainer, Matchplan gegen den nächsten Gegner, Umstellung in der Krise und im Sommer. Echte Trainer stehen im Feld `trainer` der Kaderdatei
- `src/kern/trainerwelt.ts`: Ruf, Verträge, Rücktritte, Nachfolger, Nationaltrainer und Rivalitäten aller Trainer, alles liegt in `w.trainerwelt` und in den Profilen. Der Wochenlauf dazu steht in `karriere.ts`. Alter, Herkunft und echte Nationaltrainer kommen aus dem Feld `trainerdaten` der Kaderdatei. Sichten in `src/traineransichten.ts`, Seite in `src/ui/Trainerwelt.tsx`
- `src/kern/bibliothek.ts`, `src/ui/Bibliothek.tsx`: gespeicherte Taktiken mit Varianten und eigene Formationen. Sie liegen in der Sammlung `taktiken` neben den Spielständen und gelten für alle Karrieren. Eine eigene Formation steckt vollständig in ihrer Kennung, `FORMATIONEN[kennung]` liefert ihre elf Plätze, `Object.keys(FORMATIONEN)` enthält nur die bekannten. Angezeigt wird immer `formationsname(kennung)`
- `src/ui/buehne.ts`: Bewegungsablauf der 2D-Ansicht, ohne Einfluss auf das Ergebnis
- `src/kern/kalender.ts`, `src/ui/Kalender.tsx`: Termine des Nutzers und Simulation bis zu einem gewählten Tag. Neue Arten von Fristen oder Terminen in `termine` ergänzen
- `src/speicher`: Spielstände in IndexedDB (gzip, Prüfsumme, drei Fassungen je Platz)
- `src/sitzung.ts`, `src/arbeiter.ts`: Verbindung im Hintergrund-Thread
- `src/ui`: Oberfläche in React
- `src/ui/bilder`: selbst gezeichnete Bilder, erzeugt mit `werkzeug/bilder.mjs`. Keine echten Wappen, Pokale oder fremden Fotos
- `src/kern/netz*.ts`, `src/ui/Netz*.tsx`, `src/ui/Zappelfilm.tsx`: die simulierten Netzwerke Meckerecke, Linsensalat und Zappelfilm, ohne Verbindung nach außen
- `src/ui/Handy.tsx`: das Handy mit allen Apps. Eine neue App ist eine Zeile in `APPS` und eine Seite in `App.tsx`. Mail (`Mail.tsx`) zeigt `w.post`
- `src/kern/messenger.ts`, `messengertexte.ts`, `src/handyansichten.ts`, `src/ui/Messenger.tsx`: Messenger Flüsterpost. Das Verhältnis (`naehe`) entscheidet, wer dem Nutzer schreibt. Jeder Anlass folgt aus der Spielwelt, Minderjährige kommen nie vor. Andere Teile des Spiels schreiben mit `schreibeDir`
- `src/kern/medienhaeuser.ts`, `geruechte.ts`, `meldungen.ts`: erfundene Medienhäuser, Gerüchte mit Klärung, tägliche Beiträge aller Beteiligten
- `src/kern/shows.ts`, `presse.ts`, `showtexte.ts`, `pressetexte.ts`, `src/ui/Sendung.tsx`: Talkshows (Sonntagsgrätsche, Sofakonferenz) und Pressekonferenzen mit Gästen in 3D und Ausschnitten in den Netzwerken
- `src/kern/grashalmteam.ts`, `grashalm.ts`, `grashalmtexte.ts`: Reporter, Kommentatoren und Experten von Grashalm Sport, Stimmen im Live-Ticker und Analysen
- `src/kern/fehden.ts`, `fehdentexte.ts`: Beef zwischen zwei Parteien, in den sich der Nutzer einmischen kann
- `src/kern/u21.ts`: U21-Liga (Premier League 2) mit Teilrunde, Play-offs und Altersgrenze, dazu die Vermittlung von Spielern nach der U19, und Leihen für Talente, die für die U21 zu stark sind
- `src/kern/spielbuch.ts`: Verzeichnis der Spiele nach Tag, Liga und Verein. Wer `w.spiele` umsortiert, benutzt `sortiereSpiele`
- `src/kern/aufstellung.ts` (`mitKaderspeicher`): Kader und Stärken je Verein, gültig während einer Berechnung. Vereinswechsel laufen darin nur über `wechsleImSpeicher`
- `src/kern/pruefung.ts`: Prüfung geladener Spielstände und Entfernen doppelter Einträge
- `src/speicher/ablage.ts`: Spielstände auf dem Gerät, je Karriere drei Fassungen und bis zu drei ältere Sicherungen
- `src/speicher/abgleich.ts`, `src/ui/Sicherung.tsx`: Sichern in iCloud Drive und Holen auf dem anderen Gerät, auf Tipp und ohne Konto. Die gespeicherten Taktiken stecken in jeder Datei und kommen auf Wunsch dazu (`ergaenzeAus` in `bibliothek.ts`). Jede Sicherung hängt eine Marke an, daran erkennt das Spiel, ob eine Datei neuer oder älter ist oder ob auf beiden Geräten weitergespielt wurde. Wer Änderungen am Spielstand speichert, benutzt `sichere()`, sonst gilt der Stand als unverändert
- `src/sprache`: Übersetzung der Oberfläche. Der Code bleibt deutsch, übersetzt wird erst beim Anzeigen über eine eigene JSX-Laufzeit (`jsx.ts`). `texte/*.json` ordnet dem deutschen Wortlaut die Übersetzung zu, Werte stehen als `{0}`. Wer einen sichtbaren Text neu schreibt oder ändert, trägt ihn in allen Sprachen nach, sonst erscheint er dort auf Deutsch. `node --experimental-strip-types werkzeug/texte.mjs` zeigt den Stand, `--fehlend en` die offenen Texte. Text auf Zeichenflächen braucht `ue(...)`, Nachnamen allein in einem Element `translate="no"`
- `src/ui/Einstellungen.tsx`: Einstellungen der App, auch auf dem Startbildschirm. Neue Einstellungen kommen hier als weitere Karte dazu
- `src/ui/absturz.ts`: Fehlerprotokoll, bleibt auf dem Gerät
- `src/kern/jugend.ts`, `jugendliga.ts`, `jugendformen.ts`: U19, U17, Jugendligen je Land und Youth League. Voll gespeichert wird nur der Nachwuchs des eigenen Vereins, alles andere entsteht beim Ansehen aus der Saat
- `src/kern/youthleague.ts`: wer aus zweiter und erster Mannschaft in der Youth League aushelfen darf (UEFA-Regeln 2026/27)
- `src/kern/jugendspiel.ts`: Jugendspiele Aktion für Aktion in einer kleinen Spielwelt, zum Ansehen oder, als Jugendtrainer, zum Coachen
- `src/kern/spielerkarriere.ts`, `spielerwahl.ts`: Karriere als Fußballer (`w.amt` ist `spieler`, `w.ich` der eigene Spieler) und der gemeinsame Modus (`w.vereint`): Beginn, Vertrauen des Trainers, Training, Gespräche, Angebote, Saisonziele, Karriereende. Oberfläche: `src/ui/MeinSpieler.tsx`, `Spielerformular.tsx`
- `src/kern/trainerteam.ts`, `trainerarbeit.ts`: Co-Trainer und Jugendtrainer als Ämter: wer aufstellt, Training, Rat an den Cheftrainer, Empfehlungen, Vertretung als Interimstrainer
- `src/kern/schutz.ts`: Echte Minderjährige kommen nicht in Gerüchten, Kritik oder Streit vor
- `src/ui/szenen.ts`, `src/ui/klang.ts`: gezeichnete Bilder und Videos, erzeugte Klänge
- `src/feld`: das Spielfeld in Echtzeit für die 3D-Ansicht, ohne Darstellung und ohne Speicher. `feldspiel.ts` führt die Spielzüge des Kerns aus, `laeufer.ts` bewegt die Spieler, `mannschaft.ts` ordnet Abwehr und Angriff, `pass.ts` wählt Anspiele, `ball.ts` rechnet Flug und Rollen, `standards.ts` stellt ruhende Bälle auf. Ergebnis, Noten und Statistik kommen weiter allein aus `src/kern/spiel.ts`. Nachmessen: `node --experimental-strip-types werkzeug/spielmessung.mjs 1`
- `src/3d`: 3D-Ansicht (three.js), wird erst geladen, wenn sie jemand auswählt. `aufnahme.ts` verfilmt, was das Feldspiel rechnet, `aussehen.ts` gibt jedem Spieler sein festes Gesicht, `szene.ts` zeichnet. Figuren und Frisuren baut `werkzeug/figuren3d.mjs` aus Formeln. Merkmale echter Spieler liegen im privaten Repository (aussehen.json) und kommen mit der Kaderdatei
- `test`: Tests. Mit `lokal/startdaten.json` wird zusätzlich gegen echte Bundesligawerte geprüft.

Echte Kader gehören nicht in dieses Repository. Die Kaderdatei wird in der App als Datei geladen.

`npm install`, `npm run dev`, `npm test`, `npm run build`

Ändert sich das Format der Spielstände, `VERSION` in `src/kern/version.ts` erhöhen und eine Umstellung ergänzen.
