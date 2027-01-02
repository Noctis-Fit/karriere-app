import type { Kurzlage } from '../ansichten.ts';
import { tageZwischen } from '../kern/datum.ts';
import { ZuNeu } from '../kern/version.ts';
import { neueMarke, type Abgleich } from './abgleich.ts';
/**
 * Spielstände auf dem Gerät (IndexedDB). Ein Stand besteht aus komprimiertem JSON mit Prüfsumme.
 * Je Speicherplatz bleiben die letzten drei Fassungen erhalten. Ist die neueste beschädigt, wird die vorige geladen.
 * Dazu kommen bis zu drei ältere Sicherungen, etwa alle vier Monate der Spielzeit eine. Sie sind früher gespeicherte Fassungen, die
 * nur nicht gelöscht werden, kosten beim Speichern also nichts.
 */
export interface Sicherung { nr: number; datum: string; gespeichert: string }
export interface Meta { /** Fehlt bei Ständen aus älteren Fassungen der App */ abgleich?: Abgleich; /** Fehlt bei Ständen aus älteren Fassungen der App */ lage?: Kurzlage | null; platz: string; name: string; verein: string; vereinName: string; farbe: string; modus: string; amt?: string; datum: string; saison: number; gespeichert: string; fassungen: number[]; /** Fehlt bei Ständen aus älteren Fassungen der App */ sicherungen?: Sicherung[]; groesse: number }
export interface Geladen<T> { inhalt: T; fassung: number; beschaedigt: number }
export type Text = string | Iterable<string>;
const FASSUNGEN = 3, SICHERUNGEN = 3, /** Tage der Spielzeit zwischen zwei Sicherungen */ ABSTAND = 120;
type Kopf = Omit<Meta, 'fassungen' | 'sicherungen' | 'groesse' | 'gespeichert' | 'abgleich'> & { /** Kennung der Karriere, solange der Platz noch keine hat */ karriere?: string };
/** `geaendert`: Es kam etwas Neues hinzu. Beim bloßen Öffnen und Schließen bleibt der Stand derselbe. `abgleich` ersetzt den bisherigen, etwa beim Laden einer Datei. */
interface Wie { geaendert?: boolean; abgleich?: Abgleich }
/** Meldung, wenn keine Karriere geöffnet ist. Die Oberfläche kehrt dann zum Startbildschirm zurück. */
export const KEIN_STAND = 'Kein Spielstand geladen.';

export function pruefsumme(b: Uint8Array) { let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; }
/** Komprimiert Zeile für Zeile. Im Speicher liegt immer nur ein kleines Stück Text, nie der ganze Spielstand. */
async function presse(text: Text): Promise<Uint8Array[]> {
  const s = new CompressionStream('gzip'), w = s.writable.getWriter(), e = new TextEncoder(), teile: Uint8Array[] = [], leser = s.readable.getReader();
  const fertig = (async () => { for (;;) { const { done, value } = await leser.read(); if (done) return; teile.push(value); } })();
  let erste = true; for (const z of typeof text === 'string' ? [text] : text) { await w.ready; void w.write(e.encode(erste ? z : `\n${z}`)); erste = false; }
  await w.close(); await fertig; return teile;
}
const KENNUNG = 'KARRIERE1';
/** Dateiformat: Kennung, Prüfsumme (4 Byte), gzip. Dasselbe Format für Datenbank und Export. */
export async function verpacke(text: Text): Promise<Uint8Array> {
  const teile = await presse(text), n = teile.reduce((s, x) => s + x.length, 0), r = new Uint8Array(13 + n); let ort = 13;
  for (const x of teile) { r.set(x, ort); ort += x.length; }
  r.set(new TextEncoder().encode(KENNUNG)); new DataView(r.buffer).setUint32(9, pruefsumme(r.subarray(13))); return r;
}
/** Prüft Kennung und Prüfsumme und liefert den gepackten Teil. */
export function geprueft(b: Uint8Array): Uint8Array {
  if (b.length < 14 || new TextDecoder().decode(b.subarray(0, 9)) !== KENNUNG) throw new Error('Das ist keine Spielstand-Datei.');
  const z = b.subarray(13); if (new DataView(b.buffer, b.byteOffset).getUint32(9) !== pruefsumme(z)) throw new Error('Der Spielstand ist beschädigt.'); return z;
}
/** Entpackt und liefert den Text zeilenweise */
export async function* entpackeZeilen(b: Uint8Array): AsyncGenerator<string> {
  const leser = new Blob([geprueft(b) as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>).getReader(), d = new TextDecoder(); let rest: string[] = [];
  for (;;) {
    const { done, value } = await leser.read(), t = done ? d.decode() : d.decode(value, { stream: true }), l = t.split('\n');
    for (let i = 0; i < l.length - 1; i++) { rest.push(l[i]); yield rest.join(''); rest = []; } if (l.at(-1)) rest.push(l.at(-1)!); if (done) break;
  }
  if (rest.length) yield rest.join('');
}
export async function entpacke(b: Uint8Array): Promise<string> { const l: string[] = []; for await (const z of entpackeZeilen(b)) l.push(z); return l.join('\n'); }

const fertig = <T>(r: IDBRequest<T>) => new Promise<T>((ok, nein) => { r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
const VOLL = 'Auf diesem Gerät ist kein Speicherplatz mehr frei. Der letzte gespeicherte Stand bleibt erhalten. Schaffe Platz oder sichere die Karriere als Datei.';
const beendet = (t: IDBTransaction) => new Promise<void>((ok, nein) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => nein(t.error?.name === 'QuotaExceededError' ? new Error(VOLL) : t.error ?? new Error('Speichern abgebrochen.')); });

export class Ablage {
  private constructor(private db: IDBDatabase) {}
  static async oeffne(name = 'karriere'): Promise<Ablage> {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { for (const s of ['staende', 'meta', 'daten']) r.result.createObjectStore(s); };
    return new Ablage(await fertig(r));
  }
  async uebersicht(): Promise<Meta[]> { return fertig(this.db.transaction('meta').objectStore('meta').getAll()); }

  async speichere(meta: Kopf, text: Text, wie?: Wie) { await this.lege(meta, await verpacke(text), wie); }
  /** Legt einen fertig gepackten Stand als neueste Fassung ab. Ein getrennt gesichertes laufendes Spiel ist damit überholt. */
  async lege({ karriere, ...meta }: Kopf, b: Uint8Array, wie: Wie = {}) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t);
    const alt: Meta | undefined = await fertig(t.objectStore('meta').get(meta.platz)), f = alt?.fassungen ?? [], gespeichert = new Date().toISOString();
    let sicherungen = alt?.sicherungen ?? []; const neu = Math.max(0, ...f, ...sicherungen.map(x => x.nr)) + 1, fassungen = [...f, neu].slice(-FASSUNGEN);
    t.objectStore('staende').delete(`${meta.platz}/spiel`);
    t.objectStore('staende').put(b, `${meta.platz}/${neu}`);
    // Nach dem Zurückholen eines älteren Stands zählen nur Sicherungen, die in der Spielzeit davor liegen.
    if (!sicherungen.some(x => x.datum <= meta.datum && tageZwischen(x.datum, meta.datum) < ABSTAND)) sicherungen = [...sicherungen, { nr: neu, datum: meta.datum, gespeichert }].slice(-SICHERUNGEN);
    this.raeume(t, alt, fassungen, sicherungen);
    const a = alt?.abgleich, abgleich = wie.abgleich ?? (a ? { ...a, offen: a.offen || wie.geaendert !== false } : karriere ? { id: karriere, marken: [], offen: true } : undefined);
    t.objectStore('meta').put({ ...meta, ...(abgleich && { abgleich }), fassungen, sicherungen, groesse: b.length, gespeichert } satisfies Meta, meta.platz);
    await ende;
  }
  /** Löscht, was weder Fassung noch Sicherung bleibt. */
  private raeume(t: IDBTransaction, alt: Meta | undefined, fassungen: number[], sicherungen: Sicherung[]) {
    const behalten = new Set([...fassungen, ...sicherungen.map(x => x.nr)]);
    for (const x of new Set([...alt?.fassungen ?? [], ...(alt?.sicherungen ?? []).map(x => x.nr)])) if (!behalten.has(x)) t.objectStore('staende').delete(`${alt!.platz}/${x}`);
  }
  /**
   * Behält eine Fassung als Sicherung, bevor sich etwas Größeres ändert: eine Umstellung des Formats oder das Zurückholen eines älteren Stands.
   * Ohne `fassung` ist es die neueste. `schone` fällt nicht heraus, auch wenn es zu viele Sicherungen werden.
   */
  async behalte(platz: string, fassung?: number, schone?: number) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t), m: Meta | undefined = await fertig(t.objectStore('meta').get(platz)), nr = fassung ?? m?.fassungen.at(-1), alt = m?.sicherungen ?? [];
    if (m && nr && !alt.some(x => x.nr === nr)) {
      const zuViel = alt.length + 1 - SICHERUNGEN, weg = alt.filter(x => x.nr !== schone).slice(0, Math.max(0, zuViel)), sicherungen = [...alt.filter(x => !weg.includes(x)), { nr, datum: m.datum, gespeichert: m.gespeichert }];
      this.raeume(t, m, m.fassungen, sicherungen); t.objectStore('meta').put({ ...m, sicherungen }, platz);
    }
    await ende;
  }
  /** Sichert nur das laufende Spiel. Es gehört zur neuesten Fassung des Spielstands, die sich währenddessen nicht ändert. */
  async speichereSpiel(platz: string, partie: string, geaendert = true) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t), m: Meta | undefined = await fertig(t.objectStore('meta').get(platz));
    if (m) t.objectStore('staende').put({ fassung: m.fassungen.at(-1), partie }, `${platz}/spiel`);
    if (geaendert && m?.abgleich && !m.abgleich.offen) t.objectStore('meta').put({ ...m, abgleich: { ...m.abgleich, offen: true } }, platz); await ende;
  }
  async meta(platz: string): Promise<Meta | undefined> { return fertig(this.db.transaction('meta').objectStore('meta').get(platz)); }
  /** Ändert nur die Angaben zum Abgleich, der Spielstand bleibt unberührt. */
  async setzeAbgleich(platz: string, f: (a: Abgleich | undefined) => Abgleich | undefined): Promise<Meta | undefined> {
    const t = this.db.transaction('meta', 'readwrite'), ende = beendet(t), m: Meta | undefined = await fertig(t.objectStore('meta').get(platz)), abgleich = m && f(m.abgleich), n = m && abgleich ? { ...m, abgleich } : m;
    if (n) t.objectStore('meta').put(n, platz); await ende; return n;
  }
  /** Gibt dem jetzigen Stand eine Marke, wenn er sich seit der letzten geändert hat. */
  async markiere(platz: string) { return this.setzeAbgleich(platz, a => a && (a.offen || !a.marken.length ? { ...a, marken: [...a.marken, neueMarke()].slice(-500), offen: false } : a)); }
  async spiel(platz: string, fassung: number): Promise<string | null> { const x = await fertig(this.db.transaction('staende').objectStore('staende').get(`${platz}/spiel`)); return x?.fassung === fassung ? x.partie : null; }
  /** Neueste unbeschädigte Fassung, unverändert gepackt */
  async gepackt(platz: string): Promise<Geladen<Uint8Array>> { return this.erste(platz, async b => b); }
  /**
   * Geht die Fassungen von neu nach alt durch, danach die Sicherungen, und liefert die erste, die sich mit `lies` öffnen lässt.
   * `nur`: genau diese Fassung. Eine zu neue App-Version ist kein Schaden, dann hilft auch keine ältere Fassung.
   */
  async erste<T>(platz: string, lies: (b: Uint8Array) => Promise<T>, nur?: number): Promise<Geladen<T>> {
    const m: Meta | undefined = await fertig(this.db.transaction('meta').objectStore('meta').get(platz));
    if (!m) throw new Error('Dieser Speicherplatz ist leer.');
    const alle = nur !== undefined ? [nur] : [...new Set([...[...m.fassungen].reverse(), ...(m.sicherungen ?? []).map(x => x.nr).sort((a, b) => b - a)])]; let beschaedigt = 0, grund = '';
    for (const f of alle) {
      const b: Uint8Array | undefined = await fertig(this.db.transaction('staende').objectStore('staende').get(`${platz}/${f}`));
      try { if (b) { geprueft(b); return { inhalt: await lies(b), fassung: f, beschaedigt }; } } catch (e) { if (e instanceof ZuNeu) throw e; grund = e instanceof Error ? e.message : String(e); }
      beschaedigt++;
    }
    throw new Error(nur !== undefined ? 'Diese Sicherung lässt sich nicht mehr öffnen.' : `Alle Fassungen dieses Spielstands sind beschädigt.${grund ? ` Grund: ${grund}` : ''}`);
  }
  async loesche(platz: string) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t);
    t.objectStore('staende').delete(IDBKeyRange.bound(`${platz}/`, `${platz}/\uffff`)); t.objectStore('meta').delete(platz); await ende;
  }
  /** `kurz` ist die kleine Zusammenfassung für den Startbildschirm. Die ganze Kaderdatei wird nur für eine neue Karriere gelesen. */
  async setzeDaten(d: unknown, kurz: unknown) { const t = this.db.transaction('daten', 'readwrite'), ende = beendet(t); if (d) t.objectStore('daten').put(d, 'start'); t.objectStore('daten').put(kurz, 'kurz'); await ende; }
  async datenKurz<T>(): Promise<T | null> { return (await fertig(this.db.transaction('daten').objectStore('daten').get('kurz'))) ?? null; }
  /** Kleine Sammlungen, die für alle Karrieren gelten, zum Beispiel gespeicherte Taktiken */
  async sammlung<T>(name: string): Promise<T | null> { return (await fertig(this.db.transaction('daten').objectStore('daten').get(`sammlung/${name}`))) ?? null; }
  async setzeSammlung(name: string, x: unknown) { const t = this.db.transaction('daten', 'readwrite'), ende = beendet(t); t.objectStore('daten').put(x, `sammlung/${name}`); await ende; }
  async daten<T>(): Promise<T | null> { return (await fertig(this.db.transaction('daten').objectStore('daten').get('start'))) ?? null; }
}
