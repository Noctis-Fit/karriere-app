/**
 * Sucht im fertigen Bau nach echten Namen und Glücksspiel. Aufruf: node werkzeug/store/pruefe.mjs [echte-startdaten.json] [--freigabe]
 * Mit der echten Kaderdatei werden zusätzlich alle Vereine, Trainer und Spieler verglichen. `--freigabe` verlangt ausgefüllte Anbieterangaben.
 */
import fs from 'node:fs';
import path from 'node:path';
const arg = process.argv.slice(2), ECHT = arg.find(a => !a.startsWith('--')), ORT = 'dist-store', lies = d => fs.readdirSync(d, { recursive: true }).map(f => path.join(d, f)).filter(f => /\.(js|html|json|css|webmanifest)$/.test(f));
// Der Kern steckt als Zeichenkette im Hauptskript. Umlaute und Anführungszeichen können dort maskiert sein.
const klar = t => t.replace(/\\+u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\+x([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
const texte = lies(ORT).map(f => [f, klar(fs.readFileSync(f, 'utf8'))]), fehler = [];
const VERBOTEN = ['Bundesliga', 'Premier League', 'LaLiga', 'La Liga', 'Serie A', 'Ligue 1', 'Eredivisie', 'DFB', 'DFL', 'KNVB', 'ÖFB', 'FA Cup', 'FAI Cup', 'Copa del Rey', 'Coppa Italia', 'Coupe de France', 'Champions League', 'Europa League', 'Conference League', 'Youth League', 'Nations League', 'Ballon d', 'Balón de Oro', 'Pallone d', 'FIFA', 'Copa América', 'Gold Cup', 'Supercopa de España', 'Supercoppa Italiana', 'Trophée des', 'Cruijff', 'Cruyff', 'Beckenbauer', 'Community Shield', 'Wembley', 'Red Bull', 'AT&T', 'MetLife', 'Wikipedia', 'wikipedia', 'Wikidata', 'Transfermarkt', 'Borussia', 'Schalke', 'Guardiola', 'Mourinho', 'Klopp', 'Cholismo', 'Casino', 'casino-', 'Glücksspiel', 'Wettschein', 'Wettkonto', 'Wettskandal', 'WETT-', 'Pfostenglück', 'Goldenen Dackel', 'Jackpot', 'Blackjack', 'Roulette', 'Wettbüro', 'Wettanbieter', 'Sportwetten'];
/** Ganze Wörter, denn Bilddaten enthalten zufällige Buchstabenfolgen. */
const suche = (t, w) => { for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) if (w.length > 4 || !/[\w+/]/.test((t[i - 1] ?? ' ') + (t[i + w.length] ?? ' '))) return i; return -1; };
/** Namen, die nur eine Stadt oder allgemein eine Sportanlage bezeichnen */
const ERLAUBT = new Set(['Santa Clara', 'Stadio Comunale']);
const um = (t, i, n) => t.slice(Math.max(0, i - 50), i + n + 50).replace(/\s+/g, ' ');
for (const [f, t] of texte) for (const w of VERBOTEN) { const i = suche(t, w); if (i >= 0) fehler.push(`${w} in ${path.basename(f)}: ${um(t, i, w.length)}`); }
if (ECHT) {
  const e = JSON.parse(fs.readFileSync(ECHT, 'utf8')), namen = new Set([...e.vereine.flatMap(v => [v.name, v.stadion, v.trainer]), ...e.spieler.map(s => s.name), ...(e.nationen ?? []).flatMap(n => n.kader.map(s => s.name)), ...Object.keys(e.trainer ?? {}), ...Object.keys(e.trainerdaten?.leute ?? {})].filter(n => n && / /.test(n) && n.length > 7));
  const buchstabe = /[\p{L}\d]/u; let n = 0;
  // Alle Folgen aus zwei bis fünf Wörtern nachschlagen, das ist viel schneller als jeder Name einzeln.
  for (const [f, t] of texte) { const w = [...t.matchAll(/[\p{L}\d.'’&-]+/gu)]; for (let i = 0; i < w.length; i++) for (let k = 1; k < 5 && i + k < w.length; k++) { const von = w[i].index, bis = w[i + k].index + w[i + k][0].length; if (bis - von > 60) break; const s = t.slice(von, bis); if (namen.has(s) && !ERLAUBT.has(s) && !buchstabe.test(t[von - 1] ?? '')) { n++; fehler.push(`Echter Name ${s} in ${path.basename(f)}: ${um(t, von, s.length)}`); } } }
  console.log(`${namen.size} echte Namen verglichen, ${n} Treffer`);
}
if (arg.includes('--freigabe') && !Object.values(JSON.parse(fs.readFileSync('werkzeug/store/angaben.json', 'utf8'))).every(x => x.trim())) fehler.push('In werkzeug/store/angaben.json fehlen Name, Anschrift, E-Mail-Adresse oder Stand.');
if (fehler.length) { console.error(`${fehler.length} Funde:\n${[...new Set(fehler)].slice(0, 80).join('\n')}`); process.exit(1); }
console.log('Keine echten Namen und kein Glücksspiel gefunden.');
