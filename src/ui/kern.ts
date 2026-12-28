import type { Sitzung } from '../sitzung.ts';
import { merkeFehler, merkeSchritt } from './absturz.ts';
import Arbeiter from '../arbeiter.ts?worker&inline';
let a: Worker | null = null, nr = 0; const offen = new Map<number, [(x: any) => void, (e: Error) => void]>();
function arbeiter() {
  if (a) return a;
  a = new Arbeiter();
  a.onmessage = e => { if (e.data.speicherfehler) { merkeFehler(`Speichern: ${e.data.speicherfehler}`); beiSpeicherfehler(e.data.speicherfehler); return; } const wer = offen.get(e.data.nr); if (!wer) return; const [ok, nein] = wer; offen.delete(e.data.nr); if (e.data.spur) merkeFehler(e.data.spur); 'fehler' in e.data ? nein(new Error(e.data.fehler)) : ok(e.data.wert); };
  // Ein neuer Rechen-Thread kennt keine offene Karriere. Die Oberfläche kehrt dann zum Startbildschirm zurück, gespeichert ist alles bis auf die letzten Sekunden.
  a.onerror = e => { merkeFehler(`Rechen-Thread: ${e.message || 'nicht erreichbar'}`); a?.terminate(); a = null; for (const [, nein] of offen.values()) nein(new Error(`Interner Fehler: ${e.message || 'Rechen-Thread nicht erreichbar'}`)); offen.clear(); };
  return a;
}
let beiSpeicherfehler = (_: string) => {}; export const meldeSpeicherfehler = (f: (t: string) => void) => { beiSpeicherfehler = f; };
/** Ruft eine Methode der Sitzung im Hintergrund-Thread auf. */
export const kern = new Proxy({} as Pick<Sitzung, keyof Sitzung>, {
  get: (_, name: string) => (...args: unknown[]) => new Promise((ok, nein) => { if (name !== 'sichereJetzt') merkeSchritt(name === 'zeige' ? `Ansicht ${args[0]}` : name); offen.set(++nr, [ok, nein]); arbeiter().postMessage({ nr, name, args }); }),
});
