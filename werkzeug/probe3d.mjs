// Baut die private 3D-Probe als einzelne HTML-Datei: rechnet Spiele mit dem echten Spielkern, sucht zwei Szenen heraus und legt die Merkmale dazu.
// Enthält echte Namen und gehört daher nie in dieses Repository. Aufruf: node werkzeug/probe3d.mjs <startdaten.json> <aussehen.json> <ziel.html> <Kennung Heim> <Kennung Gast>
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { nimmAuf } from '../src/3d/aufnahme.ts';
import { spielbild } from '../src/ansichten.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { setzeEin, wechsleFormation } from '../src/kern/aufstellung.ts';
import { FORMATIONEN } from '../src/kern/formationen.ts';
import { neueWelt } from '../src/kern/welt.ts';
const [, , daten, merkmale, ziel, heim, gast] = process.argv, d = JSON.parse(fs.readFileSync(daten, 'utf8')), aussehen = JSON.parse(fs.readFileSync(merkmale, 'utf8')), VOR = 2;
const w = neueWelt(d, { id: 'probe', name: 'Probe', nutzer: 'Ich', modus: 'trainer', verein: heim, saat: 7, laender: ['ESP', 'ENG'] }), [stuermer, keeper] = Object.keys(aussehen), cm = new Map(d.spieler.map(s => [s.name, s.cm]));
const spiel = { ...w.spiele.find(s => s.h === heim), a: gast }; w.spiele = w.spiele.map(s => s.id === spiel.id ? spiel : s);
// Am ersten Tag sind viele noch bei der Weltmeisterschaft, für die Probe sind alle zurück.
for (const s of Object.values(w.spieler)) delete s.abgestellt;
// Wie als Trainer selbst aufgestellt: 4-3-3 mit dem gewünschten Linksaußen.
wechsleFormation(w, w.vereine[heim], '4-3-3'); { const l = w.vereine[heim].taktik, id = Object.values(w.spieler).find(s => s.name === stuermer).id, nr = FORMATIONEN['4-3-3'].findIndex(q => q.pos === 'LA'); if (l.elf[nr] !== id) setzeEin(w, w.vereine[heim], { ort: 'elf', nr }, id); }
const gesucht = { tor: null, gehalten: null };
for (let n = 0; n < 900 && !(gesucht.tor && gesucht.gehalten); n++) {
  const p = neuePartie(w, spiel); p.zufall += n; const l = [JSON.parse(JSON.stringify(spielbild(w, p)))]; if (!l[0].teams.every((t, i) => t.elf.some(m => m.name === [stuermer, keeper][i]))) throw new Error('Die gesuchten Spieler stehen nicht in der Startelf.');
  let weiter = true; while (weiter) {
    weiter = schritt(w, p); l.push(JSON.parse(JSON.stringify(spielbild(w, p, p.ereignisse.length)))); if (l.length > VOR + 1) l.shift();
    const q = l.at(-1).zug, z = q.at(-1), wer = z && l.at(-1).teams[z.team].elf.find(m => m.id === z.von)?.name; if (l.length <= VOR || wer !== stuermer || z.elfmeter || z.zurueck || z.art !== 'schuss' || !(z.ausgang in gesucht) || gesucht[z.ausgang]) continue;
    // Nur Szenen aus dem laufenden Spiel, ohne Unterbrechung davor
    if (l.slice(1).some(b => b.ruhe || b.pause || b.zug.some(x => !['pass', 'steil', 'dribbling', 'lang', 'flanke', 'schuss'].includes(x.art)) || !b.zug.every(x => x.team === z.team))) continue; if (z.ausgang === 'gehalten' && !nimmAuf(l).taten.some(t => t.art === 'parade' && t.haelt && t.seite)) continue; // Hier soll der Torwart fliegen.
    gesucht[z.ausgang] = [...l]; console.log(z.ausgang, 'Lauf', n, 'Minute', l.at(-1).min, l.slice(1).map(b => b.zug.map(x => x.art).join('+')).join(' | '));
  }
}
const szenen = Object.entries({ Parade: gesucht.gehalten, Tor: gesucht.tor }).filter(x => x[1]).map(([name, bilder]) => ({ name, bilder: bilder.map(b => ({ ...b, ereignisse: [], teams: b.teams.map(t => ({ ...t, bank: [], elf: t.elf.map(m => ({ ...m, cm: cm.get(m.name) ?? null })) })) })) }));
execSync('npx vite build -c probe3d/vite.config.ts', { stdio: 'inherit' });
const html = fs.readFileSync('dist-probe3d/index.html', 'utf8'), lies = a => fs.readFileSync('dist-probe3d/' + html.match(a)[1], 'utf8'), js = lies(/src="\.\/(assets\/[^"]+\.js)"/), css = lies(/href="\.\/(assets\/[^"]+\.css)"/), sicher = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const probe = { farben: ['#f4f4f1', '#6aaee6'], szenen, belegt: aussehen }; console.log(probe.farben);
fs.writeFileSync(ziel, html.replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<meta name="claude:search" content="Spielbare 3D-Probe einer Fußball-Karrieresimulation: Einlauf der Mannschaften, zwei Spielszenen mit wählbarer Kamera und zwei drehbare Spielerfiguren in einem Flutlichtstadion. Dunkles Design mit Gold."><style>${css}</style>`).replace('</body>', () => `<script>globalThis.PROBE=${sicher(JSON.stringify(probe))}</script><script type="module">${sicher(js)}</script></body>`));
console.log((fs.statSync(ziel).size / 1048576).toFixed(1), 'MB');
