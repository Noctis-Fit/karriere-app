// Baut eine einzelne HTML-Datei, in der man Chancen in 3D selbst spielt. Enthält echte Kader und gehört daher nie in dieses Repository.
// Aufruf: node werkzeug/eingriffsprobe.mjs <startdaten.json> <ziel.html> <eigener verein> <gegner>
import fs from 'node:fs';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import { spielbild } from '../src/ansichten.ts';
import { neuePartie } from '../src/kern/spiel.ts';
import { neueWelt } from '../src/kern/welt.ts';
const [, , daten, ziel, ich, gegner] = process.argv, d = JSON.parse(fs.readFileSync(daten, 'utf8')), liga = new Set([ich, gegner].map(v => d.vereine.find(x => x.id === v)?.liga)); if (liga.has(undefined)) throw new Error('Verein nicht gefunden');
const w = neueWelt(d, { id: 'probe', name: 'Probe', nutzer: 'Probe', modus: 'trainer', verein: ich, saat: 1, laender: d.wettbewerbe.filter(x => liga.has(x.id)).map(x => x.land) });
const p = neuePartie(w, { ...w.spiele[0], h: ich, a: gegner }); w.spiele[0] = { ...w.spiele[0], id: p.id, h: ich, a: gegner };
// Wer ein eigenes Aussehen hat, soll in der Probe auch auf dem Platz stehen.
for (const t of p.teams) for (const s of Object.values(w.spieler)) if (s.verein === t.verein && s.aussehen && !t.elf.some(m => m.id === s.id)) { const m = t.elf.find(m => { const x = w.spieler[m.id]; return !x.aussehen && (x.pos === s.pos || 'ST LA RA'.includes(x.pos) && 'ST LA RA'.includes(s.pos)); }); if (m) m.id = s.id; }
// Attribute (1 bis 100) als Wert von 0 bis 1: Pass, Schuss, Kopfball, Halten
const wert = (a, ...l) => Math.round(Math.max(0.05, Math.min(1, (l.reduce((s, [i, g]) => s + a[i] * g, 0) - 40) / 52)) * 100) / 100;
const teams = spielbild(w, p).teams.map(t => ({ name: t.name, kurz: t.kurz, farbe: t.farbe, elf: t.elf.map(m => { const a = w.spieler[m.id].attr; return { id: m.id, name: m.name, nr: m.nr, pos: m.pos, cm: m.cm, aussehen: m.aussehen, tempo: Math.round(m.tempo), antritt: m.antritt, trick: m.trick, pass: wert(a, [2, 0.6], [3, 0.2], [18, 0.2]), schuss: wert(a, [4, 0.8], [22, 0.2]), kopf: wert(a, [5, 0.7], [13, 0.3]), halten: wert(a, [23, 0.6], [24, 0.2], [27, 0.2]) }; }) }));
const aus = await build({ configFile: false, base: './', logLevel: 'warn', plugins: [react()], build: { write: false, target: 'es2022', assetsInlineLimit: 6_000_000, chunkSizeWarningLimit: 9000, cssCodeSplit: false, rollupOptions: { input: 'src/3d/eingriffsprobe.tsx', output: { inlineDynamicImports: true } } } });
const teile = [aus].flat()[0].output, js = teile.find(x => x.type === 'chunk').code, css = teile.filter(x => x.fileName.endsWith('.css')).map(x => x.source).join('\n'), sicher = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
fs.writeFileSync(ziel, `<!DOCTYPE html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Selbst eingreifen: 3D-Probe</title><meta name="claude:search" content="Spielbare Fußballszenen in 3D. Man zieht mit dem Finger Richtung und Stärke, trifft den Ball und spielt acht Chancen aus, vom Steilpass bis zum Elfmeter. Dunkles Flutlichtstadion. Fußballspiel, Torchancen, Freistoß."><style>html,body{margin:0;height:100%;background:#07080c;overflow:hidden;overscroll-behavior:none}#app{position:fixed;inset:0}${css}</style></head><body><div id="app"></div><script>globalThis.PROBE=${sicher(JSON.stringify(teams))}</script><script type="module">${sicher(js)}</script></body></html>`);
console.log(teams.map(t => `${t.name}: ${t.elf.map(m => `${m.name} ${m.pos}${m.aussehen ? '*' : ''} P${m.pass} S${m.schuss}`).join(', ')}`).join('\n'), (fs.statSync(ziel).size / 1e6).toFixed(1), 'MB');
