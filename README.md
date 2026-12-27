# Karrieremodus Fußball

Private Fußball-Karrieresimulation für iPad und iPhone. Läuft vollständig auf dem Gerät, ohne Server und Konto.

- `src/kern`: Spielregeln und Berechnung, ohne Oberfläche und Speicher
- `src/kern/stile.ts`: Spielstile, Kürzel für persönliche Stärken und Schwächen
- `src/ui/buehne.ts`: Bewegungsablauf der 2D-Ansicht, ohne Einfluss auf das Ergebnis
- `src/speicher`: Spielstände in IndexedDB (gzip, Prüfsumme, drei Fassungen je Platz)
- `src/sitzung.ts`, `src/arbeiter.ts`: Verbindung im Hintergrund-Thread
- `src/ui`: Oberfläche in React
- `src/ui/bilder`: selbst gezeichnete Bilder, erzeugt mit `werkzeug/bilder.mjs`. Keine echten Wappen, Pokale oder fremden Fotos
- `src/kern/netz*.ts`, `src/ui/Netz*.tsx`, `src/ui/Trak.tsx`: die simulierten Netzwerke geWITTER, SinsterBoom und Tik Trak, ohne Verbindung nach außen
- `src/kern/medienhaeuser.ts`, `geruechte.ts`, `meldungen.ts`: erfundene Medienhäuser, Gerüchte mit Klärung, tägliche Beiträge aller Beteiligten
- `src/kern/fehden.ts`, `fehdentexte.ts`: Beef zwischen zwei Parteien, in den sich der Nutzer einmischen kann
- `src/ui/szenen.ts`, `src/ui/klang.ts`: gezeichnete Bilder und Videos, erzeugte Klänge
- `src/3d`: Probe der 3D-Ansicht, noch nicht in der App. Figuren baut `werkzeug/figuren3d.mjs` aus Formeln, die private Vorschau `werkzeug/probe3d.mjs`. Merkmale echter Spieler liegen im privaten Repository (aussehen.json)
- `test`: Tests. Mit `lokal/startdaten.json` wird zusätzlich gegen echte Bundesligawerte geprüft.

Echte Kader gehören nicht in dieses Repository. Die Kaderdatei wird in der App als Datei geladen.

`npm install`, `npm run dev`, `npm test`, `npm run build`

Ändert sich das Format der Spielstände, `VERSION` in `src/kern/version.ts` erhöhen und eine Umstellung ergänzen.
