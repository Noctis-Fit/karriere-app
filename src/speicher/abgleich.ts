/**
 * Abgleich zwischen zwei Geräten über Dateien, etwa in iCloud Drive. Jede Sicherung bekommt eine Marke, und jeder Stand kennt alle Marken,
 * aus denen er hervorging. Daraus folgt sicher, welcher Stand der neuere ist. Uhrzeiten oder das Datum im Spiel reichen dafür nicht:
 * Wurde auf beiden Geräten weitergespielt, ist keiner der beiden Stände eine Fortsetzung des anderen.
 */
import type { Kurzlage } from '../ansichten.ts';
import type { Bibliothek } from '../kern/bibliothek.ts';
import { geprueft, pruefsumme } from './ablage.ts';

export interface Abgleich { /** Dieselbe Karriere hat auf jedem Gerät dieselbe Kennung */ id: string; /** Von alt nach neu */ marken: string[]; /** Seit der letzten Marke geändert */ offen: boolean; /** Letzte Sicherung, die der Nutzer wirklich abgelegt hat */ gesichert?: { zeit: string; datum: string; marke: string } }
/** Angaben vorn in der Datei. Damit lässt sie sich beurteilen, ohne die ganze Spielwelt zu laden. */
export interface Dateikopf { abgleich: Abgleich; name: string; vereinName: string; farbe: string; amt?: string; modus: string; datum: string; saison: number; zeit: string; geraet: string; lage?: Kurzlage | null; /** Laufendes Spiel, getrennt vom Spielstand gesichert */ spiel?: string; /** Gespeicherte Taktiken des Geräts, sie gelten für alle Karrieren */ taktiken?: Bibliothek }
export type Verhaeltnis = 'gleich' | 'neuer' | 'aelter' | 'konflikt';

/** Wie steht die Datei zum Stand auf diesem Gerät? `neuer` heißt: Die Datei setzt genau diesen Stand fort, es geht nichts verloren. */
export function vergleiche(hier: Abgleich, datei: Abgleich): Verhaeltnis {
  const h = hier.marken.at(-1), d = datei.marken.at(-1);
  if (d !== undefined && hier.marken.includes(d)) return h === d && !hier.offen ? 'gleich' : 'aelter';
  return h !== undefined && !hier.offen && datei.marken.includes(h) ? 'neuer' : 'konflikt';
}
const HOECHSTENS = 500;
/** Marken beider Seiten. Die letzte ist die von `gilt`, dem Stand, der bleibt. */
export const vereine = (gilt: string[], andere: string[]) => [...andere.filter(m => !gilt.includes(m)), ...gilt].slice(-HOECHSTENS);
export const istGesichert = (a?: Abgleich) => !!a?.gesichert && !a.offen && a.gesichert.marke === a.marken.at(-1);
export const neueMarke = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(36).padStart(2, '0')).join('');

const KENNUNG = 'KARRIERE2', VORN = 17;
/** Kennung, Prüfsumme und Länge des Kopfs (je 4 Byte), Kopf als JSON, dahinter unverändert der Spielstand. */
export function baueDatei(kopf: Dateikopf, stand: Uint8Array): Uint8Array {
  const k = new TextEncoder().encode(JSON.stringify(kopf)), r = new Uint8Array(VORN + k.length + stand.length), v = new DataView(r.buffer);
  r.set(new TextEncoder().encode(KENNUNG)); v.setUint32(9, pruefsumme(k)); v.setUint32(13, k.length); r.set(k, VORN); r.set(stand, VORN + k.length); return r;
}
/** Liest beide Dateiarten und prüft sie auf Schäden. Dateien älterer Fassungen der App haben keinen Kopf. */
export function liesDatei(b: Uint8Array): { kopf: Dateikopf | null; stand: Uint8Array } {
  if (b.length < VORN || new TextDecoder().decode(b.subarray(0, 9)) !== KENNUNG) { geprueft(b); return { kopf: null, stand: b }; }
  const v = new DataView(b.buffer, b.byteOffset), ende = VORN + v.getUint32(13), k = b.subarray(VORN, ende);
  if (ende > b.length || pruefsumme(k) !== v.getUint32(9)) throw new Error('Der Spielstand ist beschädigt.');
  const stand = b.slice(ende); geprueft(stand); return { kopf: JSON.parse(new TextDecoder().decode(k)), stand };
}
