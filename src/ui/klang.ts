/** Kurze Klangschleifen für Zappelfilm, live erzeugt statt als Datei gespeichert. Sie starten erst, wenn der Nutzer den Ton einschaltet. */
let ctx: AudioContext | null = null, uhr = 0, ziel: GainNode | null = null;
const ton = (a: AudioContext, aus: AudioNode, f: number, wann: number, dauer: number, art: OscillatorType, laut: number, ende = f) => { const o = a.createOscillator(), g = a.createGain(); o.type = art; o.frequency.setValueAtTime(f, wann); if (ende !== f) o.frequency.exponentialRampToValueAtTime(ende, wann + dauer); g.gain.setValueAtTime(0.0001, wann); g.gain.exponentialRampToValueAtTime(laut, wann + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, wann + dauer); o.connect(g).connect(aus); o.start(wann); o.stop(wann + dauer + 0.02); };
function rauschen(a: AudioContext, aus: AudioNode, wann: number, dauer: number, laut: number, f: number) { const b = a.createBuffer(1, Math.ceil(a.sampleRate * dauer), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const q = a.createBufferSource(), g = a.createGain(), k = a.createBiquadFilter(); q.buffer = b; k.type = 'bandpass'; k.frequency.value = f; g.gain.value = laut; q.connect(k).connect(g).connect(aus); q.start(wann); }
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Schläge je Minute und was auf jedem der 16 Schritte eines Takts klingt */
const STUECKE: { tempo: number; schritt: (a: AudioContext, z: AudioNode, i: number, t: number) => void }[] = [
  { tempo: 118, schritt: (a, z, i, t) => { if (i % 4 === 0) ton(a, z, 150, t, 0.16, 'sine', 0.8, 45); if (i % 8 === 4) rauschen(a, z, t, 0.12, 0.5, 1800); if (i % 2) rauschen(a, z, t, 0.03, 0.25, 8000); const m = [57, 0, 60, 0, 64, 0, 60, 67, 0, 65, 0, 64, 60, 0, 57, 0][i]; if (m) ton(a, z, N(m), t, 0.18, 'triangle', 0.3); } },
  { tempo: 96, schritt: (a, z, i, t) => { if ([0, 3, 6, 10, 12].includes(i)) rauschen(a, z, t, 0.09, 0.8, 1300); const m = [60, 0, 60, 62, 64, 0, 0, 0, 64, 0, 62, 0, 60, 0, 0, 0][i]; if (m) for (const d of [-0.07, 0, 0.06]) ton(a, z, N(m - 12 + d), t, 0.32, 'sawtooth', 0.09); } },
  { tempo: 104, schritt: (a, z, i, t) => { if ([0, 6, 8, 14].includes(i)) ton(a, z, 130, t, 0.22, 'sine', 0.9, 40); if (i % 8 === 4) rauschen(a, z, t, 0.14, 0.6, 1500); if (i % 4 === 2) rauschen(a, z, t, 0.04, 0.3, 7000); const m = [33, 0, 0, 33, 0, 36, 0, 0, 31, 0, 0, 31, 0, 38, 36, 0][i]; if (m) ton(a, z, N(m + 12), t, 0.2, 'square', 0.12); } },
  { tempo: 66, schritt: (a, z, i, t) => { const m = [60, 0, 67, 0, 72, 0, 67, 0, 57, 0, 64, 0, 69, 0, 64, 0][i]; if (m) ton(a, z, N(m), t, 0.9, 'sine', 0.28); if (i % 8 === 0) ton(a, z, N(i ? 45 : 48), t, 2, 'triangle', 0.2); } },
  { tempo: 126, schritt: (a, z, i, t) => { if (i === 0 || i === 3 || i === 6) ton(a, z, 2350, t, i === 6 ? 0.45 : 0.14, 'square', 0.09, 2300); if (i % 4 === 0) ton(a, z, 160, t, 0.14, 'sine', 0.7, 50); if (i % 4 === 2) rauschen(a, z, t, 0.05, 0.35, 6000); if (i >= 8 && i % 2 === 0) ton(a, z, N([67, 69, 71, 72][(i - 8) / 2]), t, 0.16, 'triangle', 0.25); } },
];
export function stoppe() { clearInterval(uhr); uhr = 0; if (ziel && ctx) { ziel.gain.setTargetAtTime(0, ctx.currentTime, 0.03); const z = ziel; setTimeout(() => z.disconnect(), 200); } ziel = null; }
export function spiele(nr: number) {
  stoppe(); const s = STUECKE[nr]; if (!s || typeof AudioContext === 'undefined') return; ctx ??= new AudioContext(); void ctx.resume(); const a = ctx, z = a.createGain(); z.gain.value = 0.35; z.connect(a.destination); ziel = z;
  let i = 0, t = a.currentTime + 0.06; const l = 15 / s.tempo, plane = () => { while (t < a.currentTime + 0.25) { s.schritt(a, z, i++ % 16, t); t += l; } }; plane(); uhr = window.setInterval(plane, 80);
}
/** Kurze eigene Klänge für das Casino */
export type Klangart = 'walze' | 'stopp' | 'karte' | 'chip' | 'gewinn' | 'gross' | 'bonus';
export function klick(was: Klangart) {
  if (typeof AudioContext === 'undefined') return; ctx ??= new AudioContext(); void ctx.resume(); const a = ctx, z = a.createGain(), t = a.currentTime + 0.01; z.gain.value = 0.25; z.connect(a.destination); setTimeout(() => z.disconnect(), 2500);
  const folge = (l: number[], d: number, art: OscillatorType, laut: number) => l.forEach((n, i) => ton(a, z, N(n), t + i * d, d * 1.8, art, laut));
  if (was === 'walze') for (let i = 0; i < 5; i++) rauschen(a, z, t + i * 0.06, 0.04, 0.25, 900 + i * 120); else if (was === 'stopp') ton(a, z, 140, t, 0.09, 'triangle', 0.5, 80); else if (was === 'karte') rauschen(a, z, t, 0.07, 0.5, 3200); else if (was === 'chip') { ton(a, z, 2100, t, 0.05, 'sine', 0.25); ton(a, z, 2700, t + 0.04, 0.06, 'sine', 0.2); }
  else if (was === 'gewinn') folge([74, 78, 81], 0.09, 'triangle', 0.35); else if (was === 'bonus') folge([62, 69, 66, 74, 69, 78], 0.11, 'square', 0.09); else folge([62, 66, 69, 74, 78, 81, 86, 90], 0.1, 'triangle', 0.35);
}
