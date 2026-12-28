/**
 * Eigene Videos liegen in einer eigenen Datenbank auf dem Gerät und nie im Spielstand. Der Beitrag merkt sich nur ihre Nummer.
 * So bleibt der Spielstand klein, und beim Abspielen liest das Gerät die Datei stückweise, statt sie ganz in den Arbeitsspeicher zu laden.
 */
export interface Videoinfo { id: string; platz: string; angelegt: number; /** Bytes, 0 wenn nur noch das Standbild da ist */ groesse: number; /** Standbild als kleines JPEG */ bild: string | null; quer: boolean }
export const MAX_SEKUNDEN = 60, MAX_BYTES = 150e6, MAX_JE_KARRIERE = 8, MAX_GESAMT = 500e6;
/** Dieser Platz bleibt immer für die Spielstände frei. */
const RESERVE = 200e6, SCHONFRIST = 10 * 60_000;
const fertig = <T>(r: IDBRequest<T>) => new Promise<T>((ok, nein) => { r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
const beendet = (t: IDBTransaction) => new Promise<void>((ok, nein) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => nein(t.error ?? new Error('Speichern abgebrochen.')); });
let db: Promise<IDBDatabase> | null = null;
const oeffne = () => db ??= (() => { const r = indexedDB.open('karriere-videos', 1); r.onupgradeneeded = () => { r.result.createObjectStore('dateien'); r.result.createObjectStore('infos', { keyPath: 'id' }); }; return fertig(r); })().catch(e => { db = null; throw e; });
const alle = async (): Promise<Videoinfo[]> => fertig((await oeffne()).transaction('infos').objectStore('infos').getAll());
async function aendere(f: (dateien: IDBObjectStore, infos: IDBObjectStore) => void) { const t = (await oeffne()).transaction(['dateien', 'infos'], 'readwrite'), ende = beendet(t); f(t.objectStore('dateien'), t.objectStore('infos')); await ende; }

export const videoinfo = async (id: string): Promise<Videoinfo | null> => (await fertig((await oeffne()).transaction('infos').objectStore('infos').get(id))) ?? null;
export const videodatei = async (id: string): Promise<Blob | null> => (await fertig((await oeffne()).transaction('dateien').objectStore('dateien').get(id))) ?? null;
/** Legt ein Video ab und liefert seine Nummer. Ältere Videos verlieren bei Platzmangel die Datei und behalten ihr Standbild. */
export async function legeVideo(platz: string, datei: Blob, o: Pick<Videoinfo, 'bild' | 'quer'>): Promise<string> {
  if (datei.size > MAX_BYTES) throw new Error(`Das Video ist zu groß. Möglich sind ${MAX_BYTES / 1e6} MB.`);
  const speicher = typeof navigator !== 'undefined' ? navigator.storage : undefined, frei = await speicher?.estimate?.().then(e => (e.quota ?? Infinity) - (e.usage ?? 0)).catch(() => Infinity) ?? Infinity;
  if (frei < datei.size + RESERVE) throw new Error('Auf dem Gerät ist zu wenig Platz für dieses Video.');
  void speicher?.persist?.().catch(() => false);
  const zufall = crypto.getRandomValues(new Uint32Array(2)), id = `v${Date.now().toString(36)}-${[...zufall].map(x => x.toString(36)).join('')}`;
  try { await aendere((d, i) => { d.put(datei, id); i.put({ id, platz, angelegt: Date.now(), groesse: datei.size, ...o } satisfies Videoinfo); }); }
  catch (e) { throw new Error((e as Error)?.name === 'QuotaExceededError' ? 'Auf dem Gerät ist zu wenig Platz für dieses Video.' : 'Das Video ließ sich nicht speichern.'); }
  await begrenze(); return id;
}
export const entferneVideo = (id: string) => aendere((d, i) => { d.delete(id); i.delete(id); });
async function begrenze() {
  const je = new Map<string, number>(), weg: Videoinfo[] = []; let summe = 0;
  for (const x of (await alle()).filter(x => x.groesse).sort((a, b) => b.angelegt - a.angelegt)) { const n = (je.get(x.platz) ?? 0) + 1; if (n > MAX_JE_KARRIERE || (summe && summe + x.groesse > MAX_GESAMT)) weg.push(x); else { je.set(x.platz, n); summe += x.groesse; } }
  if (weg.length) await aendere((d, i) => { for (const x of weg) { d.delete(x.id); i.put({ ...x, groesse: 0 }); } });
}
/** Entfernt Videos einer Karriere, zu denen es keinen Beitrag mehr gibt. Ganz frische bleiben, denn ihr Beitrag entsteht vielleicht gerade erst. */
export async function raeumeVideos(platz: string, gebraucht: string[], jetzt = Date.now()) {
  const da = new Set(gebraucht), weg = (await alle()).filter(x => x.platz === platz && !da.has(x.id) && jetzt - x.angelegt > SCHONFRIST); if (weg.length) await aendere((d, i) => { for (const x of weg) { d.delete(x.id); i.delete(x.id); } });
}
/** Löscht alle Videos einer Karriere, die es nicht mehr gibt. */
export const loescheVideos = (platz: string) => raeumeVideos(platz, [], Infinity);
