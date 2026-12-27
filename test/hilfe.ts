import fs from 'node:fs';
import type { Modus, Startdaten } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
/** Künstliche Liga, damit die Tests ohne echte Kaderdaten laufen. */
export function testdaten(n = 18): Startdaten {
  const pos = ['TW','TW','TW','IV','IV','IV','IV','LV','LV','RV','RV','DM','DM','ZM','ZM','ZM','OM','OM','LA','LA','RA','RA','ST','ST','ST'] as const;
  const vereine = Array.from({ length: n }, (_, i) => ({ id: `v${i}`, name: `Verein ${i}`, kurz: `V${i}`, farbe: '#888888', liga: 'de1', stadion: `Stadion ${i}`, kapazitaet: 30000, trainer: `Trainer ${i}`, formation: ['4-2-3-1', '3-4-3', '4-3-3', '3-5-2'][i % 4], staerke: 84 - i, quelle: null }));
  return { format: 1, stand: 'Test', status: 'Test', wettbewerbe: [{ id: 'de1', name: 'Testliga', land: 'GER', stufe: 1 }], vereine,
    spieler: vereine.flatMap(v => pos.map((p, i) => ({ name: `Vor${v.id}${i} Nach${v.id}${i}`, nr: i + 1, nat: 'GER', geb: `${1992 + (i * 7) % 15}-03-0${1 + i % 9}`, cm: 180, pos: p, posStatus: 'vorläufig' as const, verein: v.id, leiheVon: null, leiheAn: null, staerke: null }))) };
}
export const testwelt = (modus: Modus = 'sportdirektor', saat = 7, d = testdaten()) => neueWelt(d, { id: 't', name: 'Test', nutzer: 'Ich', modus, verein: d.vereine[0].id, saat });
export const echteDaten = (): Startdaten | null => fs.existsSync('lokal/startdaten.json') ? JSON.parse(fs.readFileSync('lokal/startdaten.json', 'utf8')) : null;
