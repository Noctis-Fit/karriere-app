import type { Kurzlage } from '../ansichten.ts';
/**
 * Spielstände auf dem Gerät (IndexedDB). Ein Stand besteht aus komprimiertem JSON mit Prüfsumme.
 * Je Speicherplatz bleiben die letzten drei Fassungen erhalten. Ist die neueste beschädigt, wird die vorige geladen.
 */
export interface Meta { /** Fehlt bei Ständen aus älteren Fassungen der App */ lage?: Kurzlage | null; platz: string; name: string; verein: string; vereinName: string; farbe: string; modus: string; amt?: string; datum: string; saison: number; gespeichert: string; fassungen: number[]; groesse: number }
export interface Geladen { text: string; fassung: number; beschaedigt: number }
const FASSUNGEN = 3;

function pruefsumme(b: Uint8Array) { let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; }
async function durch(b: Uint8Array, s: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s as unknown as TransformStream<Uint8Array, Uint8Array>)).arrayBuffer());
}
const KENNUNG = 'KARRIERE1';
/** Dateiformat: Kennung, Prüfsumme (4 Byte), gzip. Dasselbe Format für Datenbank und Export. */
export async function verpacke(text: string): Promise<Uint8Array> {
  const z = await durch(new TextEncoder().encode(text), new CompressionStream('gzip')), r = new Uint8Array(13 + z.length);
  r.set(new TextEncoder().encode(KENNUNG)); new DataView(r.buffer).setUint32(9, pruefsumme(z)); r.set(z, 13); return r;
}
export async function entpacke(b: Uint8Array): Promise<string> {
  if (b.length < 14 || new TextDecoder().decode(b.subarray(0, 9)) !== KENNUNG) throw new Error('Das ist keine Spielstand-Datei.');
  const z = b.slice(13);
  if (new DataView(b.buffer, b.byteOffset).getUint32(9) !== pruefsumme(z)) throw new Error('Der Spielstand ist beschädigt.');
  return new TextDecoder().decode(await durch(z, new DecompressionStream('gzip')));
}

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

  async speichere(meta: Omit<Meta, 'fassungen' | 'groesse' | 'gespeichert'>, text: string) {
    const b = await verpacke(text), t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t);
    const alt: Meta | undefined = await fertig(t.objectStore('meta').get(meta.platz)), f = alt?.fassungen ?? [], neu = (f.at(-1) ?? 0) + 1;
    t.objectStore('staende').put(b, `${meta.platz}/${neu}`);
    const alle = [...f, neu], behalten = alle.slice(-FASSUNGEN);
    for (const x of alle.slice(0, -FASSUNGEN)) t.objectStore('staende').delete(`${meta.platz}/${x}`);
    t.objectStore('meta').put({ ...meta, fassungen: behalten, groesse: b.length, gespeichert: new Date().toISOString() } satisfies Meta, meta.platz);
    await ende;
  }
  async lade(platz: string): Promise<Geladen> {
    const m: Meta | undefined = await fertig(this.db.transaction('meta').objectStore('meta').get(platz));
    if (!m) throw new Error('Dieser Speicherplatz ist leer.');
    let beschaedigt = 0;
    for (const f of [...m.fassungen].reverse()) {
      const b: Uint8Array | undefined = await fertig(this.db.transaction('staende').objectStore('staende').get(`${platz}/${f}`));
      try { if (b) return { text: await entpacke(b), fassung: f, beschaedigt }; } catch { /* nächste Fassung versuchen */ }
      beschaedigt++;
    }
    throw new Error('Alle Fassungen dieses Spielstands sind beschädigt.');
  }
  async loesche(platz: string) {
    const t = this.db.transaction(['staende', 'meta'], 'readwrite'), ende = beendet(t);
    t.objectStore('staende').delete(IDBKeyRange.bound(`${platz}/`, `${platz}/\uffff`)); t.objectStore('meta').delete(platz); await ende;
  }
  async setzeDaten(d: unknown) { const t = this.db.transaction('daten', 'readwrite'), ende = beendet(t); t.objectStore('daten').put(d, 'start'); await ende; }
  async daten<T>(): Promise<T | null> { return (await fertig(this.db.transaction('daten').objectStore('daten').get('start'))) ?? null; }
}
