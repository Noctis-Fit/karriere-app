import fs from 'node:fs';
import type { Konf, Modus, Startdaten } from '../src/kern/typen.ts';
import type { Partie } from '../src/kern/spiel.ts';
import { neueWelt } from '../src/kern/welt.ts';
/** Künstliche Liga, damit die Tests ohne echte Kaderdaten laufen. */
export function testdaten(n = 18): Startdaten {
  const pos = ['TW','TW','TW','IV','IV','IV','IV','LV','LV','RV','RV','DM','DM','ZM','ZM','ZM','OM','OM','LA','LA','RA','RA','ST','ST','ST'] as const;
  const vereine = Array.from({ length: n }, (_, i) => ({ id: `v${i}`, name: `Verein ${i}`, kurz: `V${i}`, farbe: '#888888', liga: 'de1', stadion: `Stadion ${i}`, kapazitaet: 30000, trainer: `Trainer ${i}`, formation: ['4-2-3-1', '3-4-3', '4-3-3', '3-5-2'][i % 4], staerke: 84 - i, quelle: null }));
  return { format: 1, stand: 'Test', status: 'Test', wettbewerbe: [{ id: 'de1', name: 'Testliga', land: 'GER', stufe: 1 }], vereine,
    spieler: vereine.flatMap(v => pos.map((p, i) => ({ name: `Vor${v.id}${i} Nach${v.id}${i}`, nr: i + 1, nat: 'GER', geb: `${1992 + (i * 7) % 15}-03-0${1 + i % 9}`, cm: 180, pos: p, posStatus: 'vorläufig' as const, verein: v.id, leiheVon: null, leiheAn: null, staerke: null }))) };
}
export const testwelt = (modus: Modus = 'sportdirektor', saat = 7, d = testdaten()) => neueWelt(d, { id: 't', name: 'Test', nutzer: 'Ich', modus, verein: d.vereine[0].id, saat });
/** Beide Trainer lassen ihre Mannschaft unverändert spielen, damit eine einzelne Vorgabe messbar bleibt. Gewechselt wird dann auch nicht. */
export const ohneTrainer = (p: Partie) => { for (const t of p.teams) delete t.coach; return p; };
export const echteDaten = (): Startdaten | null => fs.existsSync('lokal/startdaten.json') ? JSON.parse(fs.readFileSync('lokal/startdaten.json', 'utf8')) : null;
export const LAENDER: Record<Konf, string> = {
  UEFA: 'ESP FRA ENG POR BEL NED GER SUI ITA CRO NOR DEN AUT TUR SWE UKR HUN POL GRE WAL SCO SRB SVK SVN CZE IRL BIH ROU RUS', CONMEBOL: 'ARG BRA COL URU ECU PAR VEN CHI PER BOL',
  CAF: 'MAR SEN EGY CIV NGA ALG COD CMR MLI RSA BFA TUN GHA CPV GUI ANG BEN GAB UGA ZAM MOZ COM LBY GAM EQG MAD TAN TOG NIG KEN GNB SDN RWA ZIM NAM MWI SLE CGO BDI BOT LBR ETH LES SSD SOM ERI',
  AFC: 'JPN IRN AUS KOR KSA UZB QAT IRQ UAE JOR OMA SYR THA PLE CHN BHR VIE TJK KGZ IDN PRK KUW YEM SGP', CONCACAF: 'MEX USA CAN PAN CRC JAM HON CUW HAI GUA SLV TRI SUR NCA DOM GUY PUR CUB LCA VIN GUF ARU', OFC: 'NZL FIJ',
};
const POS = ['TW', 'TW', 'TW', 'IV', 'IV', 'IV', 'IV', 'LV', 'LV', 'RV', 'RV', 'DM', 'DM', 'ZM', 'ZM', 'ZM', 'OM', 'OM', 'LA', 'LA', 'RA', 'RA', 'ST', 'ST', 'ST', 'ST'] as const;
/** Alle Nationen mit je 26 erfundenen Spielern. Deutschland stellt nur Spieler der Testliga. */
export function nationendaten(): Startdaten {
  const d = testdaten();
  d.nationen = (Object.entries(LAENDER) as [Konf, string][]).flatMap(([konf, l]) => l.split(' ').map((id, i) => ({ id, name: `Land ${id}`, konf, punkte: 1800 - i * 14, kader: id === 'GER'
    ? d.spieler.slice(0, 26).map(s => ({ name: s.name, pos: s.pos, geb: s.geb, caps: 10, wm: true })) : POS.map((pos, n) => ({ name: `Vor${n} ${id}${n}`, pos, geb: `${1996 + n % 8}-01-01`, caps: n, wm: true })) })));
  return d;
}
