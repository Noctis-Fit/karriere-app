import type { Sitzung } from '../sitzung.ts';
import Arbeiter from '../arbeiter.ts?worker&inline';
let a: Worker | null = null, nr = 0; const offen = new Map<number, [(x: any) => void, (e: Error) => void]>();
function arbeiter() {
  if (a) return a;
  a = new Arbeiter();
  a.onmessage = e => { const [ok, nein] = offen.get(e.data.nr)!; offen.delete(e.data.nr); 'fehler' in e.data ? nein(new Error(e.data.fehler)) : ok(e.data.wert); };
  a.onerror = e => { for (const [, nein] of offen.values()) nein(new Error(`Interner Fehler: ${e.message || 'Rechen-Thread nicht erreichbar'}`)); offen.clear(); };
  return a;
}
/** Ruft eine Methode der Sitzung im Hintergrund-Thread auf. */
export const kern = new Proxy({} as Pick<Sitzung, keyof Sitzung>, {
  get: (_, name: string) => (...args: unknown[]) => new Promise((ok, nein) => { offen.set(++nr, [ok, nein]); arbeiter().postMessage({ nr, name, args }); }),
});
