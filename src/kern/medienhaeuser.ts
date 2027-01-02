/**
 * Die Medienhäuser des Spiels. Namen, Zeichen und Meldungen sind erfunden.
 * Grashalm Sport und Wechselbude tragen das Kürzel des Landes, in dem der Nutzer arbeitet.
 */
import { TUERSPALT, vereinsreporter } from './grashalmteam.ts';
import type { Haus, Welt } from './typen.ts';
import { meineLiga } from './welt.ts';
import type { Zufall } from './zufall.ts';

/** `quote`: Anteil der Gerüchte, die stimmen. `gewicht`: wie oft ein Haus Gerüchte bringt. */
export const HAEUSER: Record<Haus, { name: string; quote: number; gewicht: number; farbe: string; kurz: string; reichweite: number; bio: string }> = {
  grashalm: { name: 'Grashalm Sport', quote: 0.75, gewicht: 3, farbe: '#2f7d3a', kurz: 'GS', reichweite: 1_900_000, bio: 'Live dabei. Nachrichten, Ergebnisse und Gespräche.' },
  kreidestrich: { name: 'Kreidestrich', quote: 0.8, gewicht: 2, farbe: '#5c6672', kurz: 'KS', reichweite: 1_400_000, bio: 'Das Fachblatt für Tabellen, Noten und Torjäger. Gilt als gut unterrichtet.' },
  stollenfunk: { name: 'Stollenfunk', quote: 0.5, gewicht: 2, farbe: '#9a5b2e', kurz: 'SF', reichweite: 1_100_000, bio: 'Fußball zum Mitreden. Umfragen, Kurzmeldungen und manches Gerücht.' },
  wechselbude: { name: 'Wechselbude', quote: 0.55, gewicht: 3, farbe: '#7a3f6d', kurz: 'WB', reichweite: 800_000, bio: 'Marktwerte, Verträge und die Gerüchteküche.' },
  krawall: { name: 'Krawallkanal', quote: 0.4, gewicht: 3, farbe: '#e2571e', kurz: 'KW', reichweite: 900_000, bio: 'Laut, schnell, erster. Nicht jede Meldung hält, was sie verspricht.' },
  koffer: { name: 'Konrad Koffer', quote: 0.93, gewicht: 3, farbe: '#0d7a5f', kurz: 'KO', reichweite: 2_600_000, bio: 'Transferreporter. Koffer gepackt! Gilt als die zuverlässigste Quelle auf dem Markt.' },
};
export const HAUSLISTE = Object.keys(HAEUSER) as Haus[];
const KUERZEL: Record<string, string> = Object.fromEntries(('GER:DE ENG:UK SCO:UK WAL:UK NIR:UK ESP:ES ITA:IT FRA:FR NED:NL POR:PT BEL:BE AUT:AT SUI:CH GRE:GR KSA:SA IRL:IE DEN:DK SWE:SE NOR:NO FIN:FI ISL:IS POL:PL CZE:CZ SVK:SK HUN:HU ROU:RO BUL:BG CRO:HR SRB:RS SVN:SI BIH:BA MNE:ME MKD:MK ALB:AL KOS:XK KVX:XK TUR:TR CYP:CY ISR:IL UKR:UA BLR:BY RUS:RU MDA:MD GEO:GE ARM:AM AZE:AZ KAZ:KZ EST:EE LVA:LV LTU:LT LUX:LU LIE:LI MLT:MT AND:AD SMR:SM GIB:GI FRO:FO').split(' ').map(x => x.split(':')));
/** Länderkürzel, wie es hinter dem Namen steht. Unbekannte Länder behalten die ersten zwei Buchstaben. */
export const kuerzel = (land: string) => KUERZEL[land] ?? land.slice(0, 2).toUpperCase();
export const landVon = (w: Welt, verein?: string) => verein ? w.vereine[verein]?.land ?? w.ligen.find(l => l.id === w.vereine[verein]?.liga)?.land : undefined;
/** Trainer, der öffentlich auftreten kann. Interimstrainer, Trainer ohne bekannten Namen und der Nutzer selbst sprechen hier nicht. */
export const sprecher = (w: Welt, v: string) => { const t = w.vereine[v].trainer; return t && t !== w.nutzer && !/^(unbekannt|Interimstrainer)$/i.test(t) ? t : null; };
/** Name des Kontos. Nachrichten aus anderen Ländern und sehr große Meldungen (`gross`) bringt Grashalm Sport auf dem Hauptkonto. */
export function kontoname(w: Welt, h: Haus, verein?: string, gross = false): string {
  const heim = meineLiga(w).land, n = HAEUSER[h].name; if (h === 'wechselbude') return `${n} ${kuerzel(heim)}`;
  return h === 'grashalm' && !gross && (landVon(w, verein) ?? heim) === heim ? `${n} ${kuerzel(heim)}` : n;
}
/** Erkennt das Haus an einem Kontonamen */
export const hausVon = (name: string) => HAUSLISTE.find(h => name === HAEUSER[h].name || (h === 'grashalm' && /^Grashalm Sport [A-Z]{2}$/.test(name)) || (h === 'wechselbude' && /^Wechselbude [A-Z]{2}$/.test(name)));
export const haushandle = (name: string) => name.toLowerCase().replace('grashalm sport', 'grashalmsport').replace(/ /g, '_');
/** Konten, denen der Nutzer zu Beginn folgt. Die Konten mit Kürzel wechseln mit dem Land. */
export const startkonten = (w: Welt) => [...new Set([HAEUSER.grashalm.name, ...HAUSLISTE.map(h => kontoname(w, h))])];

const REDAKTION: [string, Haus][] = [['Tilo Brandes', 'kreidestrich'], ['Mira Osterkamp', 'kreidestrich'], ['Jannis Rehbein', 'krawall'], ['Leonie Harms', 'stollenfunk']];
/** Ein Mitglied einer Redaktion mit Namen, zum Beispiel „Tilo Brandes, Kreidestrich“. Die Reporter von Grashalm Sport haben eigene Konten. */
export function reporter(w: Welt, z: Zufall) { if (z.chance(0.4)) return z.aus([...vereinsreporter(w.verein).map(m => m.name), TUERSPALT]); const [n, h] = z.aus(REDAKTION); return `${n}, ${kontoname(w, h)}`; }
const MARKT = ['zugang', 'zugangteuer', 'abgang', 'grosstransfer', 'frei', 'geruecht', 'wunsch'];
/** Wer über ein Thema schreibt: Wechsel vor allem Wechselbude und Konrad Koffer, alles andere die Redaktionen */
export const hausFuer = (z: Zufall, thema: string, gross = false): Haus => gross ? z.aus(MARKT.includes(thema) ? ['grashalm', 'koffer'] as const : ['grashalm', 'grashalm', 'kreidestrich'] as const) : MARKT.includes(thema) ? z.aus(['wechselbude', 'koffer', 'grashalm', 'wechselbude'] as const) : ['disziplin', 'streit', 'debatte', 'fuehrung'].includes(thema) ? z.aus(['krawall', 'krawall', 'grashalm', 'kreidestrich'] as const) : z.aus(['grashalm', 'kreidestrich', 'grashalm', 'kreidestrich', 'stollenfunk', 'krawall'] as const);
