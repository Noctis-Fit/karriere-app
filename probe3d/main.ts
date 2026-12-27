/** Probe der 3D-Ansicht, getrennt von der App. Szenen und Merkmale stammen aus werkzeug/probe3d.mjs und liegen nicht in diesem Repository. */
import './stil.css';
import type { Spielbild } from '../src/ansichten.ts';
import { Szene3D, type Belegt, type Blick } from '../src/3d/szene.ts';

interface Probe { farben: [string, string]; szenen: { name: string; bilder: Spielbild[] }[]; belegt: Belegt }
const { farben, szenen, belegt } = (globalThis as unknown as { PROBE: Probe }).PROBE, $ = (id: string) => document.getElementById(id)!, beginn = performance.now();
const erste = szenen[0].bilder[0], namen = Object.keys(belegt), mann = (n: string) => { for (const t of [0, 1] as const) { const m = erste.teams[t].elf.find(x => x.name === n); if (m) return { m, t }; } throw new Error(`${n} steht nicht in der Aufstellung.`); };
let s: Szene3D, bild = 'einlauf', blick: Blick = 'tv', aufnahme: ReturnType<Szene3D['zeigeSpiel']> | null = null, tempo = 1, gesicht = false, dichte = Math.min(2, devicePixelRatio);

const knopf = (text: string, an: boolean | null, tu: () => void) => { const b = document.createElement('button'); b.textContent = text; if (an !== null) b.setAttribute('aria-pressed', String(an)); b.onclick = tu; return b; };
function leiste() {
  $('wahl').replaceChildren(knopf('Einlauf', bild === 'einlauf', () => wechsle('einlauf')), ...szenen.map((x, i) => knopf(x.name, bild === `szene${i}`, () => wechsle(`szene${i}`))), ...namen.map(n => knopf(n.split(' ').filter(t => t !== 'Júnior').at(-1)!, bild === n, () => wechsle(n))));
  $('zusatz').replaceChildren(...(aufnahme ? [...([['tv', 'TV'], ['nah', 'Nah dran'], ['tor', 'Am Tor']] as [Blick, string][]).map(([b, t]) => knopf(t, blick === b, () => { blick = b; s.kamera(b); leiste(); })), knopf('Zeitlupe', tempo < 1, () => { tempo = tempo < 1 ? 1 : 0.3; leiste(); })] : namen.includes(bild) ? [knopf('Gesicht', gesicht, () => { gesicht = !gesicht; s.naeher(gesicht ? 1 : 0); leiste(); })] : []));
}
/** Der Aufbau dauert einen Moment, deshalb erst den Hinweis zeigen. */
const wechsle = (b: string) => { $('laden').textContent = 'Spieler werden aufgebaut …'; $('laden').hidden = false; setTimeout(() => { zeige(b); $('laden').hidden = true; }, 40); };
function zeige(b: string) {
  bild = b; aufnahme = null; const i = b.startsWith('szene') ? Number(b.slice(5)) : -1;
  if (i >= 0) { aufnahme = s.zeigeSpiel(szenen[i].bilder); s.kamera(blick); } else if (b === 'einlauf') s.zeigeEinlauf(erste, namen); else { const { m, t } = mann(b); s.zeigeSpieler(m, t); s.naeher(gesicht ? 1 : 0); }
  $('stand').textContent = ''; $('wer').hidden = true; $('meldung').hidden = true; if (i < 0 && b !== 'einlauf') $('stand').innerHTML = ''; leiste(); beschrifte();
}
function beschrifte() {
  const st = $('stand');
  if (aufnahme) { const x = aufnahme.stand.filter(q => q.t <= s.zeit).at(-1)!, [h, a] = erste.teams, text = `${h.kurz}|${x.tore.join(':')}|${a.kurz}|${x.min}`; if (st.dataset.t !== text || !st.textContent) { st.dataset.t = text; const k = document.createElement('b'), m = document.createElement('small'); k.textContent = x.tore.join(' : '); m.textContent = `${x.min}. Minute`; st.replaceChildren(h.kurz ?? h.name, k, a.kurz ?? a.name, m); } const l = aufnahme.texte.find(q => q.t <= s.zeit && s.zeit < q.bis + 0.6); $('meldung').hidden = !l; if (l) $('meldung').textContent = l.text; $('wer').hidden = !s.fuehrt; $('wer').textContent = s.fuehrt; }
  else if (namen.includes(bild) && !st.textContent) { const { m } = mann(bild), q = s.merkmaleVon(m.id)!; const k = document.createElement('small'); k.textContent = `${q.cm} cm, zum Drehen wischen`; st.replaceChildren(m.name, k); }
}
let vor = 0, bilder = 0, seit = 0, rechen = 0; const werte = { fps: 0, laden: 0, rechnen: 0 };
function takt(t: number) {
  requestAnimationFrame(takt); const dt = Math.min(0.1, (t - vor) / 1000 || 0.016); vor = t; const a = performance.now(); s.zeichne(dt * tempo); rechen += performance.now() - a; beschrifte(); bilder++;
  if (t - seit > 1000) { werte.fps = Math.round(bilder * 1000 / (t - seit)); werte.rechnen = rechen / bilder; const q = s.stand(); $('messung').textContent = `${werte.fps} Bilder/s, geladen in ${(werte.laden / 1000).toFixed(1).replace('.', ',')} s, ${Math.round(q.dreiecke / 1000)}.000 Dreiecke`; bilder = 0; rechen = 0; seit = t;
    // Zu langsam? Dann zuerst die Auflösung senken.
    if (werte.fps < 40 && dichte > 1.25 && t > beginn + 4000) { dichte -= 0.25; passe(); } }
}
const passe = () => s.groesse(innerWidth, innerHeight, dichte);
let halt: number | null = null; $('feld').addEventListener('pointerdown', e => { halt = e.clientX; }); addEventListener('pointermove', e => { if (halt !== null) { s.drehe((e.clientX - halt) * 0.011); halt = e.clientX; } }); addEventListener('pointerup', () => { halt = null; }); addEventListener('pointercancel', () => { halt = null; });
setTimeout(() => {
  try { s = new Szene3D($('feld') as HTMLCanvasElement, farben, belegt); passe(); addEventListener('resize', passe); zeige('einlauf'); s.zeichne(0.001); werte.laden = performance.now(); $('laden').hidden = true; Object.assign(globalThis, { probe: { s, zeige, werte, kamera: (b: Blick) => { blick = b; s.kamera(b); leiste(); }, gesicht: (an: boolean) => { gesicht = an; s.naeher(an ? 1 : 0); }, beschrifte } }); if (!location.hash.includes('halt')) requestAnimationFrame(takt); }
  catch (e) { $('laden').textContent = `Die 3D-Ansicht startet auf diesem Gerät nicht: ${(e as Error).message}`; throw e; }
}, 30);
