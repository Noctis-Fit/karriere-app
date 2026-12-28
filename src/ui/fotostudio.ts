/**
 * Zugang zum 3D-Fotostudio. Es wird erst geladen, wenn ein Bild mit Menschen auf dem Schirm ist, und gibt den Grafikspeicher bald nach dem letzten Bild wieder frei.
 * Standbilder entstehen nacheinander, damit die Oberfläche bedienbar bleibt, und bleiben als JPEG im Speicher.
 */
import type { Aufnahme, Studio } from '../3d/studio.ts';
import { merkeFehler } from './absturz.ts';

const RUHE = 25_000, BILDER = 36;
let studio: Studio | null = null, laedt: Promise<Studio | null> | null = null, fehler = 0, uhr = 0;
export const geht3d = () => fehler < 2;
/** Schließt das Studio, etwa vor einem Live-Spiel: iPhones vertragen nur wenige 3D-Flächen. */
export function schliesse() { clearTimeout(uhr); studio?.weg(); studio = null; }
const wach = () => { clearTimeout(uhr); uhr = window.setTimeout(schliesse, RUHE); };
function scheitert(e: unknown) { fehler++; merkeFehler(e); schliesse(); }
/** Das Studio, sofern es schon steht. Sonst wird es im Hintergrund aufgebaut. */
export function bereit(): Studio | null { if (studio?.verloren) { fehler++; schliesse(); } if (studio) wach(); else void hole(); return studio; }
async function hole(): Promise<Studio | null> { if (studio) return studio; if (!geht3d()) return null; laedt ??= import('../3d/studio.ts').then(m => { studio = new m.Studio(); wach(); return studio; }).catch(e => { scheitert(e); return null; }).finally(() => { laedt = null; }); return laedt; }
/** Zeichnet ein Einzelbild eines Videos. Liefert false, solange das Studio noch nicht bereit ist. */
export function film(c: CanvasRenderingContext2D, b: number, h: number, a: Aufnahme, t: number) { const s = bereit(); if (!s) return false; try { s.zeichne(c, b, h, a, t); return true; } catch (e) { scheitert(e); return false; } }

const fertig = new Map<string, Blob>(), schlange: { k: string; b: number; h: number; a: Aufnahme; will: () => boolean; dann: ((x: ImageBitmap | null) => void)[] }[] = []; let laeuft = false;
const pause = () => new Promise<void>(r => requestAnimationFrame(() => setTimeout(r)));
async function arbeite() {
  if (laeuft) return; laeuft = true;
  while (schlange.length) {
    const x = schlange.shift()!; if (!x.will()) { x.dann.forEach(f => f(null)); continue; } let bild: Blob | null = null; const s = await hole();
    if (s) try { const k = document.createElement('canvas'); k.width = x.b; k.height = x.h; s.zeichne(k.getContext('2d')!, x.b, x.h, x.a); wach(); bild = await new Promise<Blob | null>(r => k.toBlob(r, 'image/jpeg', 0.88)); k.width = k.height = 0; } catch (e) { scheitert(e); }
    if (bild) { fertig.set(x.k, bild); if (fertig.size > BILDER) fertig.delete(fertig.keys().next().value!); } for (const f of x.dann) f(bild && await createImageBitmap(bild)); await pause();
  }
  laeuft = false;
}
/** Liefert ein Standbild, sobald es entwickelt ist. `will` sagt, ob es dann noch gebraucht wird. */
export async function foto(b: number, h: number, a: Aufnahme, will: () => boolean): Promise<ImageBitmap | null> {
  const k = `${b}x${h}/${JSON.stringify(a)}`, da = fertig.get(k); if (da) { fertig.delete(k); fertig.set(k, da); return createImageBitmap(da); } if (!geht3d()) return null;
  return new Promise(r => { schlange.push({ k, b, h, a, will, dann: [r] }); void arbeite(); });
}
