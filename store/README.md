# Fassung für den App Store

Gleicher Quelltext wie die private App, aber mit erfundenen Vereinen, Spielern und Pokalen, ohne Casino und Wetten und mit Datenschutzerklärung. Die private App ändert sich dadurch nicht.

- `npx vite build --mode store` baut nach `dist-store/`. Was ersetzt wird, steht in `werkzeug/store/fassung.ts`.
- `node werkzeug/store/pruefe.mjs [echte-startdaten.json]` sucht im Ergebnis nach echten Namen und Glücksspiel.
- `npx vitest run --mode store` spielt eine Saison und prüft alle Texte, die dabei entstehen.
- `cd store && npm ci && node bereite.mjs` erzeugt daraus das Xcode-Projekt für iPhone und iPad (Node ab 24, ohne Mac).
- Übersetzt und im Simulator gestartet wird die App derzeit nicht automatisch. Ein Lauf auf GitHub war eingerichtet und ist auf Wunsch von Lennard entfernt.

Neue Texte mit echten Namen oder zum Glücksspiel gehören in `fassung.ts`, sonst meldet die Prüfung sie.

Vor einer Veröffentlichung: `werkzeug/store/angaben.json` ausfüllen und `pruefe.mjs --freigabe` aufrufen, Kennung `app.karrieremodus.fussball` bestätigen, `datenschutz.html` öffentlich ablegen, Namen und Datenschutzerklärung fachlich prüfen lassen. Zum Hochladen verlangt Apple ein kostenpflichtiges Entwicklerkonto.
