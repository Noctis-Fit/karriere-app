/** Hintergrund-Thread: nimmt Aufrufe der Oberfläche an und führt sie nacheinander aus. */
import { Sitzung } from './sitzung.ts';
import { Ablage } from './speicher/ablage.ts';
let reihe: Promise<unknown> = Promise.resolve(), uhr: ReturnType<typeof setTimeout> | null = null, zuletzt = 0;
/** Was ein Programmfehler über sich weiß: Art, Meldung und die ersten Stellen im Skript. Hinweise an den Nutzer (`Error`) sind keine Programmfehler. */
const spur = (f: unknown) => { const e = f instanceof Error && f.cause instanceof Error ? f.cause : f; return e instanceof Error && e.name !== 'Error' ? `${e.name}: ${e.message} | ${(e.stack ?? '').split('\n').filter(z => /:\d+:\d+/.test(z)).slice(0, 4).map(z => z.trim().replace(/(blob:|https?:)[^\s)]*?(?=:\d+:\d+)/, '')).join(' < ')}` : undefined; };
/** Sichert gesammelt: frühestens nach zwei Sekunden, bei großen Spielständen seltener. Das Sichern reiht sich ein, damit sich die Spielwelt dabei nicht ändert. */
const planer = (sichern: () => Promise<void>, dauer: number) => {
  uhr ??= setTimeout(() => { uhr = null; reihe = reihe.then(sichern).catch(f => postMessage({ speicherfehler: f instanceof Error ? f.message : String(f) })).then(() => { zuletzt = Date.now(); }); },
    Math.max(2000, Math.min(30000, dauer * 8) - (Date.now() - zuletzt)));
};
const sitzung = Ablage.oeffne().then(a => new Sitzung(a, undefined, planer));
self.onmessage = (e: MessageEvent<{ nr: number; name: string; args: unknown[] }>) => {
  const { nr, name, args } = e.data;
  reihe = reihe.then(async () => {
    try { postMessage({ nr, wert: await ((await sitzung) as any)[name](...args) }); }
    catch (f) { postMessage({ nr, fehler: f instanceof Error ? f.message : String(f), spur: spur(f) }); }
  });
};
