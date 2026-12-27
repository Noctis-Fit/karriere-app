// Baut aus dist-vorschau/ (npx vite build --mode vorschau) und einer Kaderdatei eine einzelne HTML-Datei für die private Vorschau.
// Enthält echte Kader und gehört daher nie in dieses Repository. Aufruf: node werkzeug/vorschau.mjs <startdaten.json> <ziel.html>
import fs from 'node:fs';
const [, , daten, ziel] = process.argv, html = fs.readFileSync('dist-vorschau/index.html', 'utf8');
const js = fs.readFileSync('dist-vorschau/' + html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1], 'utf8'), css = fs.readFileSync('dist-vorschau/' + html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1], 'utf8');
const sicher = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
fs.writeFileSync(ziel, `<!DOCTYPE html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Karrieremodus Fußball</title><meta name="claude:search" content="Spielbare Fußball-Karrieresimulation im dunklen Design. Man übernimmt als Cheftrainer oder Sportdirektor einen Verein, stellt auf, sieht Spiele in 2D, in 3D oder als Live-Ticker und verfolgt Tabelle und Spielplan. Fußballmanager, Karrieremodus."><style>${css}</style></head><body><div id="app"></div><script>globalThis.VORSCHAU={daten:${sicher(JSON.stringify(JSON.parse(fs.readFileSync(daten, 'utf8'))))}}</script><script type="module">${sicher(js)}</script></body></html>`);
