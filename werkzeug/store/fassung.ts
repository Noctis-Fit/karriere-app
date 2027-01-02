/**
 * Die Fassung für den App Store (`vite build --mode store`): erfundene Namen, ohne Casino und Wetten, mit eingebauter Kaderdatei.
 * Der Quelltext bleibt der private. Ersetzt wird erst beim Bauen, danach sucht `pruefe.mjs` im Ergebnis nach übrig gebliebenen Namen.
 * Findet eine Regel ihre Stelle nicht mehr, bricht der Bau ab. Dann hat sich der Quelltext geändert und die Regel gehört angepasst.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { datenschutzseite } from './datenschutztext.ts';

const WURZEL = path.resolve(import.meta.dirname, '../..'), LEER = path.join(WURZEL, 'werkzeug/store/leer.ts');
/** Diese Dateien fehlen in der Store-Fassung ganz. */
const OHNE = ['src/kern/casino/index.ts', 'src/kern/casino/lotto.ts', 'src/kern/wetten.ts', 'src/kern/wettskandal.ts', 'src/kern/marken.ts', 'src/wettansichten.ts', 'src/ui/Wetten.tsx', 'src/ui/Casino.tsx', 'src/ui/Spiellogos.tsx', 'src/kern/derbys.ts'];
/** Nur für das Aussortieren der Übersetzungen */
const MIT_IHNEN = ['src/ui/Privatkonto.tsx', 'src/ui/Casinoslots.tsx', 'src/ui/Casinotische.tsx', 'src/ui/Casinolose.tsx', 'src/ui/Casinoteile.tsx', 'src/kern/casino/slots.ts', 'src/kern/casino/tische.ts', 'src/kern/casino/poker.ts', 'src/kern/casino/lose.ts', 'src/kern/casino/karten.ts', 'src/kern/casino/spiel.ts'];

type Regel = [suche: RegExp | string, neu: string];
/** Gelten überall, auch in den Übersetzungen. Die Reihenfolge zählt. */
const NAMEN: Regel[] = [
  [/UEFA[- ]Youth League|Youth League/g, 'Junioren-Sternenpokal'], [/Champions League/g, 'Sternenpokal'], [/Europa League/g, 'Kometenpokal'], [/Conference League/g, 'Mondpokal'],
  [/Ballons d[’']Or/g, 'Goldsterne'], [/Ballon d[’']Or|Balón de Oro|Pallone d[’']oro|Bola de Ouro|Gouden Bal|Złot[aąejy]+ Piłk[aęiąo]+|Altın Top/g, 'Goldstern'],
  [/DFB-Pokal/g, 'Deutscher Pokal'], [/KNVB-Pokal/g, 'Niederländischer Pokal'], [/ÖFB-Cup/g, 'Österreichischer Pokal'],
];
/** Gelten nur in einer Datei. Jede Regel muss mindestens einmal greifen. */
const DATEIEN: Record<string, Regel[]> = {
  'src/kern/pokal.ts': [["'FA Cup'", "'Englischer Pokal'"], ["'Copa del Rey'", "'Spanischer Pokal'"], ["'Coppa Italia'", "'Italienischer Pokal'"], ["'Coupe de France'", "'Französischer Pokal'"], ["'Taça de Portugal'", "'Portugiesischer Pokal'"], ["'Königspokal'", "'Saudischer Pokal'"], ["'FAI Cup'", "'Irischer Pokal'"], ["'FA Trophy (Malta)'", "'Maltesischer Pokal'"]],
  'src/kern/superpokal.ts': [["'UEFA-Superpokal'", "'Europäischer Superpokal'"], ["'Franz-Beckenbauer-Supercup'", "'Deutscher Superpokal'"], ["'Community Shield'", "'Englischer Superpokal'"], ["'Supercopa de España'", "'Spanischer Superpokal'"], ["'Supercoppa Italiana'", "'Italienischer Superpokal'"], ["'Trophée des Champions'", "'Französischer Superpokal'"], ["'Johan-Cruijff-Schaal'", "'Niederländischer Superpokal'"], [/'Supertaça Cândido de Oliveira'/, "'Portugiesischer Superpokal'"],
    [/'[^',]*(?:Arena|ArenA|Stadion), ([^']+)'/g, "'$1'"]],
  'src/kern/turnierdaten.ts': [["'Afrika-Cup'", "'Afrikameisterschaft'"], ["'Copa América'", "'Südamerikameisterschaft'"], ["'Gold Cup'", "'Nordamerikameisterschaft'"], [/'[^',]*(?:Stadium|Stadion|Sports City), ([^']+)'/g, "'$1'"]],
  'src/kern/jugendformen.ts': [[/(U1\d) DFB-Nachwuchsliga/g, '$1 Nachwuchsliga'], ["'U18 Premier League'", "'U18 Youth Division'"], ["'Under 17 Serie A e B'", "'Under 17 Nazionale'"], [/ÖFB-Jugendliga/g, 'Jugendliga']],
  'src/kern/grashalmteam.ts': [[/, vor allem (?:Schalke|Dortmund und Köln|Dortmund|Bayern|Leipzig)'/g, "'"], [/, vereine: \[[^\]]*\]/g, ''], [/vor allem Premier League/g, 'vor allem England'], [/für Bundesliga, Bayern und Nationalmannschaft/, 'für 1. Liga und Nationalmannschaft'], [/LaLiga und Ligue 1/, 'Spanien und Frankreich'], [/zur Bundesliga/g, 'zur 1. Liga'], [/Bundesliga/g, '1. Liga']],
  'src/kern/fannamen.ts': [[/const LISTE = `[\s\S]*?`;/, "const LISTE = '-|-|-';"]],
  // Wer für eine Spielidee bekannt ist, steht hier nicht. Die Verweise auf Artikel über Personen entfallen mit.
  'src/kern/taktiken.ts': [[/bekannt: '(?:[^'\\]|\\.)*'/g, "bekannt: ''"], [/, quelle: wiki\('[^']*'(?:, '\w+')?\)/g, ''], [/^const wiki = .*$/m, ''], ["name: 'Cholismo'", "name: 'Zwei Viererketten'"]],
  'src/ui/Spielidee.tsx': [['<small>Bekannt durch: {i.bekannt}</small>', ''], ['Bekannt durch: {x.bekannt}. Üblich', 'Üblich'], [/\{x\.quelle && <a [^]*?<\/a>\}/, ''], ['Die Beschreibungen folgen den verlinkten Quellen. Die Umrechnung in Stufen ist geschätzt.', 'Die Umrechnung in Stufen ist geschätzt.']],
  'src/ui/Einstellungen.tsx': [['Kaderdatei, Sicherungen und Fehlerprotokoll findest', 'Sicherungen, Fehlerprotokoll und Datenschutz findest']],
  'src/ui/Trainerwelt.tsx': [[', die übrigen stammen aus Wikidata', ''], ['Zu Beginn stehen hier die Nationaltrainer laut Wikipedia. Fehlt dort ein Name, ist die Stelle zuerst frei.', 'Hier stehen die Trainer der Nationalmannschaften.']],
  'src/ui/Jugend.tsx': [[' sind echt (Quelle: Wikipedia und Vereinsseiten', ' stehen in der Kaderdatei ('], ["!s.echt && 'erfunden', ", '']],
  'src/kern/aemter.ts': [['Wettbüro Jackpot', 'Inkassobüro Blitzgeld']],
  'src/kern/lebenstexte.ts': [[/^ {2}wetten: \{ hart: true.*$/m, '']],
  'src/kern/privat.ts': [[/^ {2}if \(weg >= 1000 .*$/m, '']],
  'src/sprache/uebersetzer.ts': [["Albanischer: 'AL'", "Deutscher: 'DE', Spanischer: 'ES', Italienischer: 'IT', Französischer: 'FR', Niederländischer: 'NL', Portugiesischer: 'PT', Österreichischer: 'AT', Irischer: 'IE', Albanischer: 'AL'"]],
};
/** Neue Texte der Store-Fassung in den übrigen Sprachen: en, es, fr, it, pt, nl, pl, tr */
const NEUE_TEXTE: Record<string, string[]> = {
  'Englischer Pokal': ['English Cup', 'Copa de Inglaterra', 'Coupe d’Angleterre', 'Coppa d’Inghilterra', 'Taça de Inglaterra', 'Engelse beker', 'Puchar Anglii', 'İngiltere Kupası'],
  'Englischer Superpokal': ['English Super Cup', 'Supercopa de Inglaterra', 'Supercoupe d’Angleterre', 'Supercoppa d’Inghilterra', 'Supertaça de Inglaterra', 'Engelse supercup', 'Superpuchar Anglii', 'İngiltere Süper Kupası'],
  'Europäischer Superpokal': ['European Super Cup', 'Supercopa de Europa', 'Supercoupe d’Europe', 'Supercoppa europea', 'Supertaça europeia', 'Europese supercup', 'Superpuchar Europy', 'Avrupa Süper Kupası'],
  Afrikameisterschaft: ['African Championship', 'Campeonato de África', 'Championnat d’Afrique', 'Campionato africano', 'Campeonato Africano', 'Afrikaans kampioenschap', 'Mistrzostwa Afryki', 'Afrika Şampiyonası'],
  Südamerikameisterschaft: ['South American Championship', 'Campeonato de Sudamérica', 'Championnat d’Amérique du Sud', 'Campionato sudamericano', 'Campeonato Sul-Americano', 'Zuid-Amerikaans kampioenschap', 'Mistrzostwa Ameryki Południowej', 'Güney Amerika Şampiyonası'],
  Nordamerikameisterschaft: ['North American Championship', 'Campeonato de Norteamérica', 'Championnat d’Amérique du Nord', 'Campionato nordamericano', 'Campeonato Norte-Americano', 'Noord-Amerikaans kampioenschap', 'Mistrzostwa Ameryki Północnej', 'Kuzey Amerika Şampiyonası'],
  'Zwei Viererketten': ['Two banks of four', 'Dos líneas de cuatro', 'Deux lignes de quatre', 'Due linee da quattro', 'Duas linhas de quatro', 'Twee linies van vier', 'Dwie czwórki', 'İki dörtlü hat'],
  'Hier stehen die Trainer der Nationalmannschaften.': ['These are the national team managers.', 'Aquí aparecen los seleccionadores nacionales.', 'Voici les sélectionneurs nationaux.', 'Qui trovi i commissari tecnici delle nazionali.', 'Aqui estão os selecionadores nacionais.', 'Hier staan de bondscoaches.', 'Tu są selekcjonerzy reprezentacji.', 'Burada millî takım teknik direktörleri yer alır.'],
  'Die Umrechnung in Stufen ist geschätzt.': ['The conversion into levels is estimated.', 'La conversión en niveles es una estimación.', 'La conversion en niveaux est estimée.', 'La conversione in livelli è stimata.', 'A conversão em níveis é estimada.', 'De omrekening in niveaus is geschat.', 'Przeliczenie na stopnie jest szacunkowe.', 'Kademelere çevirme tahminidir.'],
  'Erfundene Vereine und Spieler. Ähnlichkeiten mit echten sind zufällig.': ['Fictional clubs and players. Any resemblance to real ones is coincidental.', 'Clubes y jugadores ficticios. Cualquier parecido con los reales es casual.', 'Clubs et joueurs fictifs. Toute ressemblance avec des vrais est fortuite.', 'Club e giocatori inventati. Ogni somiglianza con quelli reali è casuale.', 'Clubes e jogadores fictícios. Qualquer semelhança com reais é coincidência.', 'Verzonnen clubs en spelers. Gelijkenis met echte berust op toeval.', 'Kluby i zawodnicy są fikcyjni. Podobieństwo do prawdziwych jest przypadkowe.', 'Kulüpler ve oyuncular kurgudur. Gerçeklerle benzerlik tesadüftür.'],
  'Sicherungen, Fehlerprotokoll und Datenschutz findest du in den Einstellungen auf dem Startbildschirm.': ['Backups, error log and privacy are in the settings on the start screen.', 'Las copias, el registro de errores y la privacidad están en los ajustes de la pantalla de inicio.', 'Sauvegardes, journal des erreurs et confidentialité se trouvent dans les réglages de l’écran d’accueil.', 'Backup, registro errori e privacy sono nelle impostazioni della schermata iniziale.', 'Cópias, registo de erros e privacidade estão nas definições do ecrã inicial.', 'Back-ups, foutenlogboek en privacy vind je in de instellingen op het startscherm.', 'Kopie, dziennik błędów i prywatność znajdziesz w ustawieniach na ekranie startowym.', 'Yedekler, hata kaydı ve gizlilik başlangıç ekranındaki ayarlardadır.'],
  Datenschutz: ['Privacy', 'Privacidad', 'Confidentialité', 'Privacy', 'Privacidade', 'Privacy', 'Prywatność', 'Gizlilik'], 'Datenschutzerklärung lesen': ['Read privacy policy', 'Leer la política de privacidad', 'Lire la politique de confidentialité', 'Leggi l’informativa sulla privacy', 'Ler a política de privacidade', 'Privacyverklaring lezen', 'Przeczytaj politykę prywatności', 'Gizlilik politikasını oku'],
};
const FOLGE = ['en', 'es', 'fr', 'it', 'pt', 'nl', 'pl', 'tr'];
const rel = (id: string) => path.relative(WURZEL, id.split('?')[0]).split(path.sep).join('/');
const ersetze = (t: string, l: Regel[], wo?: string) => l.reduce((a, [s, n]) => { const da = typeof s === 'string' ? a.includes(s) : (s.lastIndex = 0, s.test(a)); if (typeof s !== 'string') s.lastIndex = 0; if (wo && !da) throw new Error(`Store-Fassung: ${s} kommt in ${wo} nicht mehr vor.`); return typeof s === 'string' ? a.split(s).join(n) : a.replace(s, n); }, t);

/** Längstes festes Stück eines Textes mit Platzhaltern */
const kernstueck = (k: string) => k.split(/\{\d+\}/).sort((a, b) => b.length - a.length)[0].trim();
let quelltexte: { weg: string; rest: string } | null = null;
function sortiere() {
  if (quelltexte) return quelltexte; const fort = new Set([...OHNE, ...MIT_IHNEN]), q = { weg: '', rest: '' };
  for (const f of fs.readdirSync(path.join(WURZEL, 'src'), { recursive: true, encoding: 'utf8' })) { const p = `src/${f.split(path.sep).join('/')}`; if (/\.tsx?$/.test(p)) q[fort.has(p) ? 'weg' : 'rest'] += fs.readFileSync(path.join(WURZEL, p), 'utf8'); }
  return quelltexte = q;
}
/** Wörter, an denen Texte zum Glücksspiel auch ohne Fundstelle zu erkennen sind */
const SPIEL = /Glücksspiel|Casino|Wett(?:en|e|schein|konto|app|skandal|sperre)\b|WETT-|Pfostenglück|Goldenen Dackel|Jackpot|Monatslimit/;
/** Pokale übersetzt uebersetzer.ts nach ihrem Land. */
const POKALNAME = /^(?:Königspokal|FA Cup|FAI Cup|Copa del Rey|Coppa Italia|Coupe de France|Taça de Portugal|FA Trophy.*|UEFA-Superpokal|.*Beckenbauer.*|Community Shield|Supercopa de España|Supercoppa Italiana|Trophée des Champions|Johan-Cruijff-Schaal|Supertaça.*|Afrika-Cup|Copa América|Gold Cup)$/;
const QUELLEN = /Wikipedia|Wikidata|Bekannt durch|Ballspielverein/;
export function uebersetzung(sprache: string, d: Record<string, string>): Record<string, string> {
  const { weg, rest } = sortiere(), neu: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) { const s = kernstueck(k); if (SPIEL.test(k) || QUELLEN.test(k) || (s.length > 2 && weg.includes(s) && !rest.includes(s)) || /^(?:FC )?Barcelona|Klopp|Cholismo$/.test(k)) continue; const name = ersetze(k, NAMEN); if (POKALNAME.test(k) || /^\p{L}+ Pokal$/u.test(name)) continue; neu[name] = ersetze(v, NAMEN); }
  const i = FOLGE.indexOf(sprache); for (const [k, l] of Object.entries(NEUE_TEXTE)) neu[k] = l[i];
  return neu;
}
export const storefassung = (): Plugin => ({
  name: 'storefassung', enforce: 'pre',
  async resolveId(quelle, von) {
    if (!von || !quelle.startsWith('.')) return null; const ziel = rel(path.resolve(path.dirname(von.split('?')[0]), quelle));
    return OHNE.includes(ziel) ? LEER : ziel === 'src/ui/spielgeld.css' ? '\0ohne-stil.js' : null;
  },
  load(id) { if (id === '\0ohne-stil.js') return ''; const p = rel(id), m = /^src\/sprache\/texte\/(\w+)\.json$/.exec(p); return m ? JSON.stringify(uebersetzung(m[1], JSON.parse(fs.readFileSync(path.join(WURZEL, p), 'utf8')))) : null; },
  transform(t, id) { const p = rel(id); if (!/^src\/.*\.tsx?$/.test(p)) return null; return { code: ersetze(DATEIEN[p] ? ersetze(t, DATEIEN[p], p) : t, NAMEN), map: null }; },
});
/** Legt die Kaderdatei und die Datenschutzseite neben die App. Gehört nur in den Hauptbau, nicht in den Rechen-Thread. */
export const beilagen = (): Plugin => ({ name: 'beilagen', generateBundle() { this.emitFile({ type: 'asset', fileName: 'kader.json', source: fs.readFileSync(path.join(WURZEL, 'werkzeug/store/kader.json')) }); this.emitFile({ type: 'asset', fileName: 'datenschutz.html', source: datenschutzseite() }); } });
