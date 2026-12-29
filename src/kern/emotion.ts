/**
 * Gefühle auf dem Platz: Zuversicht (`mut`, -1 bis 1) und Ärger (`wut`, 0 bis 1) je Spieler, nur während eines Spiels.
 * Tore, vergebene Chancen, Fouls und Karten bewegen sie, mit der Zeit klingen sie ab. Zuversicht hebt oder senkt alle Fähigkeiten ein wenig.
 * Ärger macht zweikampfstärker, aber ungenau, und bringt Fouls und Karten. Wie stark jemand reagiert, hängt an Nervenstärke, Führung und Aggressivität.
 * Alle Zahlen sind gewählt, nicht gemessen.
 */
import { istDerby } from './derbys.ts';
import { geschuetzt } from './schutz.ts';
import { staerke } from './staerke.ts';
import type { Mann, Partie } from './spiel.ts';
import type { Spiel, Welt } from './typen.ts';

const AGGRESSIV = 20, FUEHRUNG = 21, NERVEN = 22;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Punkte auf alle Fähigkeiten bei voller Zuversicht */
export const MUTPUNKTE = 3;
/** In Derbys kochen die Gefühle höher. */
export const brisanz = (s: Spiel) => istDerby(s.h, s.a) ? 1.4 : 1;

/** Gemessen an der eigenen Stärke, sonst wären Spieler kleiner Vereine immer nervös. */
const ruhe = (w: Welt, m: Mann) => { const s = w.spieler[m.id]; return s.attr[NERVEN] - staerke(s); };
function bewege(w: Welt, p: Partie, m: Mann | undefined, d: number) {
  if (m) m.mut = klemme((m.mut ?? 0) + d * (p.hitze ?? 1) * (d < 0 ? klemme(1 - ruhe(w, m) / 35, 0.5, 1.6) : 1), -1, 1);
}
export function aergere(w: Welt, p: Partie, m: Mann | undefined, d: number) {
  if (m) m.wut = klemme((m.wut ?? 0) + d * (p.hitze ?? 1) * klemme(1 + (w.spieler[m.id].attr[AGGRESSIV] - 62) / 45, 0.5, 1.7), 0, 1);
}
/** Einmal je Spielminute, in der Halbzeit mit `ruht` stärker */
export function beruhige(m: Mann, ruht = 1) {
  if (m.mut) { m.mut *= 0.965 * ruht; if (Math.abs(m.mut) < 0.02) delete m.mut; } if (m.wut) { m.wut *= 0.972 * ruht; if (m.wut < 0.02) delete m.wut; }
}
/** Nach einem Treffer für das Team `b`. Wer führt, wird sicherer. Ein Gegentor wirft nervenschwache Mannschaften zurück, eine mit Führungsspielern hält dagegen. */
export function nachTreffer(w: Welt, p: Partie, b: 0 | 1, schuetze: string, vorlage?: string) {
  const er = p.teams[1 - b], halt = Math.max(0, ...er.elf.map(m => { const s = w.spieler[m.id]; return s.attr[FUEHRUNG] - staerke(s); })), wende = p.tore[0] === p.tore[1] || p.tore[b] - p.tore[1 - b] === 1 ? 1.4 : 1;
  for (const m of p.teams[b].elf) bewege(w, p, m, m.id === schuetze ? 0.5 : m.id === vorlage ? 0.3 : 0.12 * wende);
  for (const m of er.elf) { bewege(w, p, m, Math.min(0.06, -0.16 * wende + halt * 0.004)); if (p.tore[b] > p.tore[1 - b]) aergere(w, p, m, 0.05); }
}
export function nachChance(w: Welt, p: Partie, schuetze: Mann, xg: number, torwart?: Mann) { if (xg > 0.25) { bewege(w, p, schuetze, -0.15 - xg * 0.3); if (torwart) bewege(w, p, torwart, 0.2); } }
/** Der Gefoulte ärgert sich, wer Gelb sieht noch mehr. */
export function nachFoul(w: Welt, p: Partie, taeter: Mann, opfer: Mann | undefined, karte: boolean) { aergere(w, p, opfer, 0.18); if (karte) { aergere(w, p, taeter, 0.22); bewege(w, p, taeter, -0.12); } }
export function nachPlatzverweis(w: Welt, p: Partie, t: 0 | 1) { for (const m of p.teams[t].elf) { bewege(w, p, m, -0.12); aergere(w, p, m, 0.1); } for (const m of p.teams[1 - t].elf) bewege(w, p, m, 0.08); }

export type Laune = 'beflügelt' | 'verunsichert' | 'gereizt';
/** Was man einem Spieler ansieht. Echte Minderjährige werden nicht beurteilt. */
export function laune(w: Welt, m: Mann): Laune | null {
  const l: Laune | null = (m.wut ?? 0) >= 0.45 ? 'gereizt' : (m.mut ?? 0) >= 0.45 ? 'beflügelt' : (m.mut ?? 0) <= -0.45 ? 'verunsichert' : null; return l && geschuetzt(w, w.spieler[m.id]) ? null : l;
}
const TEXTE: Record<Laune, string[]> = {
  beflügelt: ['{s} ({v}) spielt wie beflügelt, im Moment gelingt fast alles.', '{s} ({v}) strotzt vor Selbstvertrauen und fordert jeden Ball.'],
  verunsichert: ['{s} ({v}) wirkt verunsichert und spielt nur noch sichere Bälle.', 'Bei {s} ({v}) klappt gerade wenig, der Kopf spielt mit.'],
  gereizt: ['{s} ({v}) ist gereizt und muss aufpassen, nicht vom Platz zu fliegen.', '{s} ({v}) legt sich mit Gegenspielern an, der Schiedsrichter ermahnt.'],
};
/** Höchstens drei Meldungen je Spiel und eine je Spieler. */
export function stimmungsbild(w: Welt, p: Partie, i: 0 | 1): { spieler: string; text: string } | null {
  const da = p.launen ?? []; if (p.stumm || da.length >= 3) return null;
  for (const m of p.teams[i].elf) { const l = laune(w, m); if (!l || da.includes(m.id)) continue; (p.launen ??= []).push(m.id); const s = w.spieler[m.id], t = TEXTE[l]; return { spieler: m.id, text: t[(p.schritt + da.length) % t.length].replace('{s}', s.name).replace('{v}', w.vereine[p.teams[i].verein].name) }; }
  return null;
}
