import type { Kurzlage } from '../ansichten.ts';
/**
 * Spielstände auf dem Gerät (IndexedDB). Ein Stand besteht aus komprimiertem JSON mit Prüfsumme.
 * Je Speicherplatz bleiben die letzten drei Fassungen erhalten. Ist die neueste beschädigt, wird die vorige geladen.
 */
export interface Meta { /** Fehlt bei Ständen aus älteren Fassungen der App */ lage?: Kurzlage | null; platz: string; name: string; verein: string; vereinName: string; farbe: string; modus: string; amt?: string; datum: string; saison: number; gespeichert: string; fassungen: number[]; groesse: number }
export interface Geladen<T> { inhalt: T; fassung: number; beschaedigt: number }
export type Text = string | Iterable<string>;
const FASSUNGEN = 3;
/** Meldung, wenn keine Karriere geöffnet ist. Die Oberfläche kehrt dann zum Startbildschirm zurück. */
export const KEIN_STAND = 'Kein Spielstand geladen.';

function pruefsumme(b: Uint8Array) { let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; }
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
function geprueft(b: Uint8Array): Uint8Array {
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
const beendet = (t: IDBTransaction) => new Promise<void>((ok, nein) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => nein(t.error ?? new Error('Speichern abgebrochen.')); });

export class Ablage {
  private constructor(private db: IDBDatabase) {}
  static async oeffne(name = 'karriere'): Promise<Ablage> {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { for (const s of ['staende', 'meta', 'daten']) r.result.createObjectStore(s); };
    return new Ablage(await fertig(r));
  }
  async uebersicht(): Promise<Meta[]> { return fertig(this.db.transaction('meta').objectStore('meta').getAll()); }

  async speichere(meta: Omit<Meta, 'fassungen' | 'groesse' | 'gespeichert'>, text: Text) { await this.lege(meta, await verpacke(text)); }
  /** Legt einen fertig gepackten Stand als neueste Fassung ab. Ein getrennt gesichertes laufendes Spiel ist damit überholt. */
  async lege(meta: Omit<Meta, 'fassungen' | 'groesse' | 'gespeichert'>, b: Uint8Array) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t);
    const alt: Meta | undefined = await fertig(t.objectStore('meta').get(meta.platz)), f = alt?.fassungen ?? [], neu = (f.at(-1) ?? 0) + 1;
    t.objectStore('staende').delete(`${meta.platz}/spiel`);
    t.objectStore('staende').put(b, `${meta.platz}/${neu}`);
    const alle = [...f, neu], behalten = alle.slice(-FASSUNGEN);
    for (const x of alle.slice(0, -FASSUNGEN)) t.objectStore('staende').delete(`${meta.platz}/${x}`);
    t.objectStore('meta').put({ ...meta, fassungen: behalten, groesse: b.length, gespeichert: new Date().toISOString() } satisfies Meta, meta.platz);
    await ende;
  }
  /** Sichert nur das laufende Spiel. Es gehört zur neuesten Fassung des Spielstands, die sich währenddessen nicht ändert. */
  async speichereSpiel(platz: string, partie: string) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t), m: Meta | undefined = await fertig(t.objectStore('meta').get(platz));
    if (m) t.objectStore('staende').put({ fassung: m.fassungen.at(-1), partie }, `${platz}/spiel`); await ende;
  }
  async spiel(platz: string, fassung: number): Promise<string | null> { const x = await fertig(this.db.transaction('staende').objectStore('staende').get(`${platz}/spiel`)); return x?.fassung === fassung ? x.partie : null; }
  /** Neueste unbeschädigte Fassung, unverändert gepackt */
  async gepackt(platz: string): Promise<Geladen<Uint8Array>> {
    const m: Meta | undefined = await fertig(this.db.transaction('meta').objectStore('meta').get(platz));
    if (!m) throw new Error('Dieser Speicherplatz ist leer.');
    let beschaedigt = 0;
    for (const f of [...m.fassungen].reverse()) {
      const b: Uint8Array | undefined = await fertig(this.db.transaction('staende').objectStore('staende').get(`${platz}/${f}`));
      try { if (b) { geprueft(b); return { inhalt: b, fassung: f, beschaedigt }; } } catch { /* nächste Fassung versuchen */ }
      beschaedigt++;
    }
    throw new Error('Alle Fassungen dieses Spielstands sind beschädigt.');
  }
  async loesche(platz: string) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t);
    t.objectStore('staende').delete(IDBKeyRange.bound(`${platz}/`, `${platz}/\uffff`)); t.objectStore('meta').delete(platz); await ende;
  }
  /** `kurz` ist die kleine Zusammenfassung für den Startbildschirm. Die ganze Kaderdatei wird nur für eine neue Karriere gelesen. */
  async setzeDaten(d: unknown, kurz: unknown) { const t = this.db.transaction('daten', 'readwrite'), ende = beendet(t); if (d) t.objectStore('daten').put(d, 'start'); t.objectStore('daten').put(kurz, 'kurz'); await ende; }
  async datenKurz<T>(): Promise<T | null> { return (await fertig(this.db.transaction('daten').objectStore('daten').get('kurz'))) ?? null; }
  async daten<T>(): Promise<T | null> { return (await fertig(this.db.transaction('daten').objectStore('daten').get('start'))) ?? null; }
}
