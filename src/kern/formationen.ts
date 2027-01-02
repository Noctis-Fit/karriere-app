import type { Pos } from './typen.ts';
/** x: 0 = eigenes Tor, 1 = gegnerisches Tor. y: 0 = links, 1 = rechts (Blick nach vorn). */
export interface Platz { pos: Pos; x: number; y: number }
const p = (pos: Pos, x: number, y: number): Platz => ({ pos, x, y });
const TW = p('TW', 0.04, 0.5);
const VIERER = [p('LV', 0.25, 0.1), p('IV', 0.2, 0.37), p('IV', 0.2, 0.63), p('RV', 0.25, 0.9)];
const DREIER = [p('IV', 0.2, 0.25), p('IV', 0.18, 0.5), p('IV', 0.2, 0.75)];
const FUENFER = [p('LV', 0.29, 0.09), p('IV', 0.19, 0.29), p('IV', 0.17, 0.5), p('IV', 0.19, 0.71), p('RV', 0.29, 0.91)];
export const FORMATIONEN: Record<string, Platz[]> = {
  '4-2-3-1': [TW, ...VIERER, p('DM', 0.4, 0.36), p('DM', 0.4, 0.64), p('LA', 0.65, 0.14), p('OM', 0.62, 0.5), p('RA', 0.65, 0.86), p('ST', 0.8, 0.5)],
  '4-3-3': [TW, ...VIERER, p('DM', 0.38, 0.5), p('ZM', 0.5, 0.3), p('ZM', 0.5, 0.7), p('LA', 0.72, 0.13), p('ST', 0.8, 0.5), p('RA', 0.72, 0.87)],
  '4-4-2': [TW, ...VIERER, p('LA', 0.52, 0.12), p('ZM', 0.45, 0.37), p('ZM', 0.45, 0.63), p('RA', 0.52, 0.88), p('ST', 0.76, 0.38), p('ST', 0.76, 0.62)],
  '4-1-4-1': [TW, ...VIERER, p('DM', 0.36, 0.5), p('LA', 0.58, 0.12), p('ZM', 0.52, 0.37), p('ZM', 0.52, 0.63), p('RA', 0.58, 0.88), p('ST', 0.8, 0.5)],
  '4-3-1-2': [TW, ...VIERER, p('ZM', 0.45, 0.25), p('DM', 0.38, 0.5), p('ZM', 0.45, 0.75), p('OM', 0.62, 0.5), p('ST', 0.78, 0.36), p('ST', 0.78, 0.64)],
  '4-2-2-2': [TW, ...VIERER, p('DM', 0.4, 0.36), p('DM', 0.4, 0.64), p('OM', 0.62, 0.22), p('OM', 0.62, 0.78), p('ST', 0.78, 0.38), p('ST', 0.78, 0.62)],
  '3-4-3': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.43, 0.38), p('ZM', 0.43, 0.62), p('RV', 0.46, 0.91), p('LA', 0.7, 0.2), p('ST', 0.8, 0.5), p('RA', 0.7, 0.8)],
  '3-5-2': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.46, 0.33), p('DM', 0.38, 0.5), p('ZM', 0.46, 0.67), p('RV', 0.46, 0.91), p('ST', 0.77, 0.38), p('ST', 0.77, 0.62)],
  '4-4-1-1': [TW, ...VIERER, p('LA', 0.52, 0.12), p('ZM', 0.44, 0.37), p('ZM', 0.44, 0.63), p('RA', 0.52, 0.88), p('OM', 0.65, 0.5), p('ST', 0.8, 0.5)],
  '4-1-2-1-2': [TW, ...VIERER, p('DM', 0.36, 0.5), p('ZM', 0.5, 0.22), p('ZM', 0.5, 0.78), p('OM', 0.64, 0.5), p('ST', 0.79, 0.38), p('ST', 0.79, 0.62)],
  '4-3-2-1': [TW, ...VIERER, p('DM', 0.38, 0.5), p('ZM', 0.45, 0.27), p('ZM', 0.45, 0.73), p('OM', 0.65, 0.33), p('OM', 0.65, 0.67), p('ST', 0.8, 0.5)],
  '4-5-1': [TW, ...VIERER, p('LA', 0.52, 0.1), p('ZM', 0.45, 0.32), p('DM', 0.37, 0.5), p('ZM', 0.45, 0.68), p('RA', 0.52, 0.9), p('ST', 0.77, 0.5)],
  '4-1-3-2': [TW, ...VIERER, p('DM', 0.37, 0.5), p('LA', 0.6, 0.18), p('OM', 0.57, 0.5), p('RA', 0.6, 0.82), p('ST', 0.79, 0.38), p('ST', 0.79, 0.62)],
  '4-2-4': [TW, ...VIERER, p('ZM', 0.43, 0.37), p('ZM', 0.43, 0.63), p('LA', 0.7, 0.1), p('ST', 0.79, 0.38), p('ST', 0.79, 0.62), p('RA', 0.7, 0.9)],
  '4-6-0': [TW, ...VIERER, p('DM', 0.38, 0.37), p('DM', 0.38, 0.63), p('LA', 0.62, 0.13), p('OM', 0.6, 0.38), p('OM', 0.66, 0.6), p('RA', 0.62, 0.87)],
  '3-4-2-1': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.42, 0.38), p('ZM', 0.42, 0.62), p('RV', 0.46, 0.91), p('OM', 0.65, 0.3), p('OM', 0.65, 0.7), p('ST', 0.8, 0.5)],
  '3-4-1-2': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.42, 0.37), p('ZM', 0.42, 0.63), p('RV', 0.46, 0.91), p('OM', 0.62, 0.5), p('ST', 0.79, 0.36), p('ST', 0.79, 0.64)],
  '3-5-1-1': [TW, ...DREIER, p('LV', 0.46, 0.09), p('ZM', 0.47, 0.32), p('DM', 0.37, 0.5), p('ZM', 0.47, 0.68), p('RV', 0.46, 0.91), p('OM', 0.66, 0.5), p('ST', 0.8, 0.5)],
  '3-1-4-2': [TW, ...DREIER, p('DM', 0.36, 0.5), p('LV', 0.5, 0.09), p('ZM', 0.52, 0.34), p('ZM', 0.52, 0.66), p('RV', 0.5, 0.91), p('ST', 0.78, 0.38), p('ST', 0.78, 0.62)],
  '3-3-3-1': [TW, ...DREIER, p('LV', 0.4, 0.12), p('DM', 0.38, 0.5), p('RV', 0.4, 0.88), p('LA', 0.65, 0.14), p('OM', 0.6, 0.5), p('RA', 0.65, 0.86), p('ST', 0.8, 0.5)],
  '3-2-4-1': [TW, ...DREIER, p('DM', 0.38, 0.38), p('DM', 0.38, 0.62), p('LA', 0.65, 0.09), p('OM', 0.62, 0.36), p('OM', 0.62, 0.64), p('RA', 0.65, 0.91), p('ST', 0.8, 0.5)],
  '5-3-2': [TW, ...FUENFER, p('ZM', 0.44, 0.27), p('DM', 0.37, 0.5), p('ZM', 0.44, 0.73), p('ST', 0.72, 0.38), p('ST', 0.72, 0.62)],
  '5-4-1': [TW, ...FUENFER, p('LA', 0.5, 0.15), p('ZM', 0.4, 0.38), p('ZM', 0.4, 0.62), p('RA', 0.5, 0.85), p('ST', 0.74, 0.5)],
  '5-2-3': [TW, ...FUENFER, p('ZM', 0.41, 0.38), p('ZM', 0.41, 0.62), p('LA', 0.66, 0.18), p('ST', 0.76, 0.5), p('RA', 0.66, 0.82)],
};

/* ---------- Eigene Formationen ---------- */
/**
 * Eine eigene Formation steckt vollständig in ihrer Kennung: Name, dann je Feldspieler Position und Ort in Hundertsteln, getrennt durch `~`.
 * So versteht sie jeder Spielstand, jede laufende Partie und jede Exportdatei, ohne dass irgendwo eine Liste mitwandern muss.
 */
const TRENNER = '~', FELD: readonly Pos[] = ['IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LA', 'RA', 'ST'];
export const NAMENSLAENGE = 24;
export const eigene = (f: string) => f.includes(TRENNER);
/** So heißt eine Formation in der Oberfläche und in Texten. */
export const formationsname = (f: string) => eigene(f) ? f.slice(0, f.indexOf(TRENNER)) : f;
/** Räumt einen eingegebenen Namen auf. */
export const saubererName = (n: string, ersatz: string) => n.replace(/[~\s]+/g, ' ').trim().slice(0, NAMENSLAENGE).trim() || ersatz;
/** Positionen, die an diesem Ort sinnvoll sind, die üblichste zuerst */
export function positionenAn(x: number, y: number): Pos[] {
  const links = y < 0.22, rechts = y > 0.78, aussen = links || rechts, av: Pos = links ? 'LV' : 'RV', fl: Pos = links ? 'LA' : 'RA';
  if (x < 0.33) return aussen ? [av, 'IV'] : ['IV'];
  if (x < 0.6 && aussen) return x < 0.51 ? [av, fl] : [fl, av];
  if (x < 0.47) return x < 0.415 ? ['DM', 'ZM'] : ['ZM', 'DM'];
  if (x < 0.58 && !aussen) return ['ZM', 'OM'];
  if (x < 0.72) return aussen ? [fl] : ['OM', 'ST']; return aussen ? [fl, 'ST'] : ['ST'];
}
/** Bereich, in dem Feldspieler stehen dürfen, und kleinster Abstand zweier Spieler */
export const RAND = { x: [0.14, 0.84], y: [0.07, 0.93] } as const, ABSTAND = 0.1;
const HOECHSTENS: Partial<Record<Pos, number>> = { LV: 1, RV: 1, LA: 1, RA: 1, IV: 5, DM: 4, ZM: 4, OM: 3, ST: 3 };
/** Was an einer selbst gebauten Formation nicht geht. Ist die Liste leer, darf man so spielen. */
export function formationsMaengel(l: Platz[]): string[] {
  const m: string[] = [], n = (...pos: Pos[]) => l.filter(p => pos.includes(p.pos)).length;
  if (l.length !== 11 || n('TW') !== 1 || l[0].pos !== 'TW') m.push('Es müssen ein Torwart und zehn Feldspieler sein.');
  if (n('IV', 'LV', 'RV') < 3) m.push('Mindestens drei Verteidiger.'); if (n('IV') < 2) m.push('Mindestens zwei Innenverteidiger.');
  if (n('DM', 'ZM', 'OM') < 2) m.push('Mindestens zwei Spieler im Mittelfeldzentrum.'); if (n('OM', 'LA', 'RA', 'ST') < 1) m.push('Mindestens ein Spieler für den Angriff.');
  if (l.filter(p => p.x >= 0.58).length > 5) m.push('Höchstens fünf Spieler vor dem Mittelfeld.');
  for (const [pos, max] of Object.entries(HOECHSTENS)) if (n(pos as Pos) > max) m.push(max === 1 ? `Nur ein Spieler auf ${pos}.` : `Höchstens ${max} Spieler auf ${pos}.`);
  if (l.some((a, i) => l.slice(i + 1).some(b => Math.hypot(a.x - b.x, a.y - b.y) < ABSTAND - 0.001))) m.push('Zwei Spieler stehen zu dicht beieinander.');
  if (l.some(p => p.pos !== 'TW' && (p.x < RAND.x[0] || p.x > RAND.x[1] || p.y < RAND.y[0] || p.y > RAND.y[1] || !positionenAn(p.x, p.y).includes(p.pos)))) m.push('Ein Spieler steht dort, wo es seine Position nicht gibt.');
  return m;
}
/** Zählt die Reihen, zum Beispiel „4-2-3-1“. */
export function reihen(l: Platz[]): string { const n = [0, 0, 0, 0]; for (const p of l) if (p.pos !== 'TW') n[p.x < 0.34 ? 0 : p.x < 0.555 ? 1 : p.x < 0.7 ? 2 : 3]++; return n.filter(Boolean).join('-'); }
const hundertstel = (n: number) => Math.round(n * 100);
export function formationsKennung(name: string, l: Platz[]): string {
  const g = l.map(p => p.pos === 'TW' ? TW : { ...p, x: hundertstel(p.x) / 100, y: hundertstel(p.y) / 100 }), m = formationsMaengel(g); if (m.length) throw new Error(m[0]);
  return [saubererName(name, `Eigenes ${reihen(g)}`), ...g.slice(1).map(p => `${p.pos}${hundertstel(p.x)},${hundertstel(p.y)}`)].join(TRENNER);
}
function lies(f: string): Platz[] | undefined {
  const [name, ...t] = f.split(TRENNER); if (!name || t.length !== 10) return; const l = [TW];
  for (const x of t) { const m = /^([A-Z]{2})(\d\d),(\d\d?)$/.exec(x); if (!m || !FELD.includes(m[1] as Pos)) return; l.push(p(m[1] as Pos, +m[2] / 100, +m[3] / 100)); }
  return formationsMaengel(l).length ? undefined : l;
}
const gelesen = new Map<string, Platz[] | undefined>();
// Fragt jemand nach einer Formation, die nicht oben steht, wird sie aus der Kennung gelesen. Aufzählungen (`Object.keys`) enthalten weiter nur die festen
// Formationen, damit KI-Trainer nie eine selbst gebaute wählen. Feste Formationen kosten keinen Umweg.
Object.setPrototypeOf(FORMATIONEN, new Proxy(Object.prototype, { get(o, k, r) {
  if (typeof k !== 'string' || !eigene(k)) return Reflect.get(o, k, r); if (!gelesen.has(k)) { if (gelesen.size > 200) gelesen.clear(); gelesen.set(k, lies(k)); } return gelesen.get(k);
} }));
