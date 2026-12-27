/** Hintergrund-Thread: nimmt Aufrufe der Oberfläche an und führt sie nacheinander aus. */
import { Sitzung } from './sitzung.ts';
import { Ablage } from './speicher/ablage.ts';
const sitzung = Ablage.oeffne().then(a => new Sitzung(a));
let reihe: Promise<unknown> = Promise.resolve();
self.onmessage = (e: MessageEvent<{ nr: number; name: string; args: unknown[] }>) => {
  const { nr, name, args } = e.data;
  reihe = reihe.then(async () => {
    try { postMessage({ nr, wert: await ((await sitzung) as any)[name](...args) }); }
    catch (f) { postMessage({ nr, fehler: f instanceof Error ? f.message : String(f) }); }
  });
};
