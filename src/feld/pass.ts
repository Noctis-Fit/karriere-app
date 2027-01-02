/**
 * Was ein Spieler am Ball sieht: Für jeden Mitspieler wird geprüft, wohin und wie ein Pass ginge, ob ein Gegner vorher am Ball wäre und was der Pass bringt.
 * Übersicht entscheidet, wie viele Möglichkeiten jemand erkennt, Entscheidungsstärke, wie treffsicher er sie einschätzt.
 */
import { BREITE, flachtempo, grenze, LAENGE, rollzeit, weit, type Ort, laenge } from './ball.ts';
import { laufzeit, winkel, type Laeufer } from './laeufer.ts';
import { abseitslinie, sicht, zurStrecke, type Lage } from './mannschaft.ts';

export interface Passplan { an: Laeufer; ort: Ort; /** flach, gelupft über einen Gegner oder als langer Flugball */ art: 'flach' | 'chip' | 'lang'; /** Flugzeit */ zeit: number; /** Anfangstempo bei flachen Pässen */ tempo: number; /** Chance, dass er ankommt, 0 bis 1 */ sicher: number }
const sig = (x: number) => 1 / (1 + Math.exp(-x));
export const flugdauer = (d: number) => 0.75 + d / 27;

/** Zeitlicher Vorsprung des Balls vor dem schnellsten Gegner entlang des Passwegs. Negativ heißt: Da kommt einer dazwischen. */
function vorsprung(gegner: Laeufer[], von: Ort, nach: Ort, art: Passplan['art'], tempo: number, zeit: number): number {
  const d = weit(von, nach), n = Math.max(3, Math.ceil(d / 2.5)); let r = 2;
  for (const g of gegner) {
    const [q] = zurStrecke(g, von, nach); if (q > 9) continue; const flink = 0.16 + (1 - g.m.koennen.antizipation) * 0.16;
    for (let i = 1; i <= n; i++) { const u = i / n; if (u * d < 1.2 || art !== 'flach' && u < 0.86) continue; const t = art === 'flach' ? rollzeit(tempo, u * d) : zeit * u, x = von.x + (nach.x - von.x) * u, y = von.y + (nach.y - von.y) * u; r = Math.min(r, laufzeit(g, x, y, 0.75) + flink - t); if (r < -0.8) return r; }
  }
  return r;
}
/** Bester Weg, `an` anzuspielen. `ziel`: dorthin soll er laufen, `steil`: in den Lauf hinter die Abwehr. */
export function planePass(s: Lage, von: Laeufer, an: Laeufer, o: { ziel?: Ort; steil?: boolean; lang?: boolean } = {}): Passplan {
  const b = s.ball, gegner = s.leute.filter(g => g.team !== von.team && !g.geht), vor = von.team ? -1 : 1, hart = 5.2 + s.vorgaben[von.team].tempo * 0.8, orte: Ort[] = [], d0 = weit(b, an), t0 = 0.3 + d0 / 14;
  orte.push({ x: an.x + an.vx * t0 * 0.7, y: an.y + an.vy * t0 * 0.7 });
  if (an.lauf) for (const u of [0.35, 0.65, 1]) orte.push({ x: an.x + (an.lauf.ort.x - an.x) * u, y: an.y + (an.lauf.ort.y - an.y) * u });
  if (o.ziel) { orte.push(o.ziel, { x: (an.x + o.ziel.x) / 2, y: (an.y + o.ziel.y) / 2 }); if (o.steil) orte.push({ x: o.ziel.x + vor * 4, y: o.ziel.y }); }
  else { const g = gegner.reduce((a, q) => weit(q, an) < weit(a, an) ? q : a, gegner[0]); orte.push({ x: an.x + vor * 3.5, y: an.y }); if (g && weit(g, an) < 6) { const d = weit(g, an) || 1; orte.push({ x: an.x + (an.x - g.x) / d * 2.5, y: an.y + (an.y - g.y) / d * 2.5 }); } }
  let best: Passplan | null = null, gut = -9;
  for (const q of orte) {
    const ort = { x: grenze(q.x, 2.5, LAENGE - 2.5), y: grenze(q.y, 2, BREITE - 2) }, d = weit(b, ort); if (d < 2.5) continue;
    for (const art of ['flach', 'chip', 'lang'] as const) {
      if (art === 'flach' ? o.lang && d > 22 : art === 'chip' ? d < 9 || d > 30 : d < 24 || d > 52) continue; if (art !== 'flach' && (ort.x < 7 || ort.x > LAENGE - 7)) continue;
      const tempo = flachtempo(d, hart + d * 0.06), zeit = art === 'flach' ? rollzeit(tempo, d) : art === 'chip' ? 0.65 + d / 30 : flugdauer(d), spaet = laufzeit(an, ort.x, ort.y, 0.6) - zeit, sicher = sig(vorsprung(gegner, b, ort, art, tempo, zeit) / 0.16) * sig(((art === 'flach' ? 0.2 : -0.08) - spaet) / 0.12);
      // Hohe Bälle sind schwerer zu spielen und zu verarbeiten, sie lohnen sich nur, wenn flach kein Weg frei ist. Ziele in der Nähe der Vorgabe gehen vor.
      const w = sicher * (art === 'flach' ? 1 : art === 'chip' ? 0.72 : 0.68 + von.m.koennen.pass * 0.16) - (o.ziel ? weit(ort, o.ziel) * 0.012 : 0); if (w > gut) { gut = w; best = { an, ort, art, zeit, tempo, sicher }; }
    }
  }
  return best ?? { an, ort: { x: an.x, y: an.y }, art: 'flach', zeit: 0.5, tempo: 8, sicher: 0.5 };
}
/** Wie wertvoll ein Ort für den Angriff ist: nah am Tor und zentral */
const wert = (o: Ort) => { const d = laenge(LAENGE - o.x, (o.y - BREITE / 2) * 0.8); return Math.exp(-d / 34); };
/**
 * Wählt unter allen Mitspielern den sinnvollsten Pass. `lieber` bekommt einen Vorteil. Bewertet werden Sicherheit, Raumgewinn, Platz bei der Annahme und die Vorgaben.
 */
export function bestePass(s: Lage, von: Laeufer, druck: number, lieber?: string, ausser?: string): { plan: Passplan; nutzen: number } | null {
  const k = von.m.koennen, v = s.vorgaben[von.team], t = von.team, hier = sicht(t, s.ball), linie = abseitslinie(s, t); let best: { plan: Passplan; nutzen: number } | null = null;
  for (const an of s.leute) {
    if (an.team !== t || an === von || an.geht || an.id === ausser) continue; const o = sicht(t, an), d = weit(an, s.ball); if (d < 4 || d > 45 || o.x > linie + 0.2 && an.id !== lieber) continue;
    // Entfernte und verdeckte Mitspieler übersieht, wer wenig Übersicht hat oder bedrängt wird. Hinter dem Rücken sieht niemand gut.
    const ruecken = Math.abs(winkel(Math.atan2(an.y - von.y, an.x - von.x) - von.blick)) > 1.9; if (an.id !== lieber && s.z.chance(grenze(d / 75 + (ruecken ? 0.3 : 0) + (druck < 3 ? 0.25 * (1 - k.ruhe) : 0) + 0.12 - k.sicht * 0.55, 0, 0.85))) continue;
    const plan = planePass(s, von, an), z = sicht(t, plan.ort); let platz = 9; for (const g of s.leute) if (g.team !== t) platz = Math.min(platz, weit(g, plan.ort));
    const nutzen = plan.sicher * (0.6 + (wert(z) - wert(hier)) * (1.9 + v.risiko * 0.6 + v.tempo * 0.3) + platz * 0.035) - (1 - plan.sicher) * (0.65 - v.risiko * 0.2) - (d - 15 - v.passweg * 7) ** 2 * 0.0005 + Math.abs(z.y - BREITE / 2) * 0.003 * v.fokus - (an.m.pos === 'TW' ? 0.28 : 0) + (an.id === lieber ? 0.24 : 0) + s.z.normal() * 0.22 * (1 - k.entscheidung);
    if (!best || nutzen > best.nutzen) best = { plan, nutzen };
  }
  return best;
}
