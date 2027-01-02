/**
 * Nimmt das laufende Spiel Spielzug für Spielzug auf: Das Feldspiel (src/feld) rechnet die Szene, hier wird daraus eine Folge von Bildern für die 3D-Ansicht,
 * mit Koordinaten um den Mittelpunkt, Laufrhythmus der Beine und Vorlauf für Schüsse. Am Spielgeschehen ändert sich nichts.
 */
import type { Feldbild } from '../ansichten.ts';
import { BREITE, LAENGE } from '../feld/ball.ts';
import { Feldspiel, HZ, WERTE, type Szene, type Tat } from '../feld/feldspiel.ts';
import { streuwert } from '../kern/zufall.ts';

export { HZ, type Tat, type Trick } from '../feld/feldspiel.ts';
/** x, z, Blickrichtung, Tempo, Schrittweg, Seitwärtsdrehung der Beine, Neigung nach vorn und zur Seite, geduckt. Nicht anwesende Spieler haben x = NaN. */
export const BREIT = 9;
export interface Spur { id: string; team: 0 | 1; werte: Float32Array }
export interface Aufnahme { dauer: number; /** Ab wann das Ergebnis der Szene zu sehen ist */ sichtbar: number; bilder: number; /** Hier wurde etwas übersprungen: Die Ansicht schneidet um, statt alle über den Platz zu schieben. */ schnitt: boolean; /** Weitere Schnitte mitten in der Szene, als Nummer des ersten neuen Bilds */ schnitte: number[]; spuren: Map<string, Spur>; ball: Float32Array; taten: Tat[]; texte: Szene['texte']; /** Abseitslinie */ linie: Szene['linie'] }
const voll = (d: number) => d - Math.round(d / 2 / Math.PI) * 2 * Math.PI;

export class Verfilmung {
  spiel = new Feldspiel(); private weg = new Map<string, number>(); /** Bewegungen, die in den nächsten Spielzug hineinreichen */ private rest: Tat[] = [];

  /** Nimmt den Spielzug auf, der zu diesem Bild geführt hat. Wechsel und Taktik ohne neuen Spielzug ergeben null. */
  naechster(s: Feldbild): Aufnahme | null {
    const r = this.spiel.spiele(s); if (!r) return null; const { szene: q, schnitt } = r, n = q.bilder, dauer = n / HZ, spuren = new Map<string, Spur>(), ball = new Float32Array(n * 3); if (schnitt) this.rest = [];
    for (let i = 0; i < n; i++) { ball[i * 3] = q.ball[i * 3] - LAENGE / 2; ball[i * 3 + 1] = q.ball[i * 3 + 1] - BREITE / 2; ball[i * 3 + 2] = q.ball[i * 3 + 2]; }
    for (const [id, p] of q.spuren) {
      const werte = new Float32Array(n * BREIT).fill(NaN); let weg = this.weg.get(id) ?? (streuwert(id) >>> 0) % 100 / 50, blick = NaN;
      for (let i = p.ab; i < n; i++) {
        const o = (i - p.ab) * WERTE, a = i * BREIT, w = p.werte; if (!(w[o] === w[o])) continue; const v = w[o + 3], schief = w[o + 4], zurueck = Math.abs(schief) > 1.9;
        // Im Feld zählt der Winkel von der x-Achse, in der Szene von der z-Achse. Ohne Sprung bei einer vollen Drehung.
        const soll = Math.PI / 2 - w[o + 2]; blick = Number.isNaN(blick) ? soll : blick + voll(soll - blick); weg += (zurueck ? -v : v) / HZ;
        werte[a] = w[o] - LAENGE / 2; werte[a + 1] = w[o + 1] - BREITE / 2; werte[a + 2] = blick; werte[a + 3] = v; werte[a + 4] = weg; werte[a + 5] = -(zurueck ? voll(schief - Math.PI) : schief); werte[a + 6] = w[o + 5]; werte[a + 7] = -w[o + 6]; werte[a + 8] = w[o + 7];
      }
      // Die Beine drehen und der Körper neigt sich weich, nicht von Bild zu Bild.
      for (const k of [5, 6, 7, 8]) { let m = NaN; for (let i = p.ab; i < n; i++) { const x = werte[i * BREIT + k]; if (Number.isNaN(x)) { m = NaN; continue; } m = Number.isNaN(m) ? x : m + (x - m) * 0.2; werte[i * BREIT + k] = m; } }
      this.weg.set(id, weg); spuren.set(id, { id, team: p.team, werte });
    }
    const neu = q.taten.filter(x => 'bis' in x ? x.bis > dauer - (x.art === 'parade' ? 3.6 : 0) : x.art !== 'jubel' && x.t > dauer - 0.6), taten = [...this.rest, ...q.taten]; this.rest = neu.map(x => ({ ...x, t: x.t - dauer, ...('bis' in x && { bis: x.bis - dauer }) }) as Tat);
    return { dauer, sichtbar: Math.min(dauer, q.sichtbar), bilder: n, schnitt, schnitte: q.schnitte, spuren, ball, taten, texte: q.texte, linie: q.linie && { ...q.linie, x: q.linie.x - LAENGE / 2 } };
  }
}
/** Zuletzt live gezeigte Spielzüge, damit eine Wiederholung genau das zeigt, was zu sehen war. Nur im Arbeitsspeicher. */
const GEMERKT = 60, gesehen = new Map<string, Aufnahme>();
export function merkeAufnahme(spiel: string, schritt: number, a: Aufnahme) { if (a.schnitt) return; const k = `${spiel}/${schritt}`; gesehen.delete(k); gesehen.set(k, a); if (gesehen.size > GEMERKT) gesehen.delete(gesehen.keys().next().value!); }
/** Die Aufnahmen einer Szene: die live gezeigten, sonst wird die Szene aus den Spielzügen neu gerechnet. */
export function verfilme(bilder: Feldbild[]): Aufnahme[] {
  const live: Aufnahme[] = []; for (let i = bilder.length - 1; i > 0; i--) { const a = gesehen.get(`${bilder[i].id}/${bilder[i].schritt}`); if (!a) break; live.unshift(a); } if (live.length) return live;
  const v = new Verfilmung(), l = bilder.map(b => v.naechster(b)).filter(a => a !== null); return l.length > 1 ? l.slice(1) : l;
}
/** Zustand eines Spielers zur Zeit `t`, zwischen zwei Bildern gemittelt, außer über einen Schnitt hinweg */
export interface Zustand { x: number; z: number; blick: number; v: number; weg: number; quer: number; vor: number; seite: number; tief: number }
export const leererZustand = (): Zustand => ({ x: 0, z: 0, blick: 0, v: 0, weg: 0, quer: 0, vor: 0, seite: 0, tief: 0 });
export function lies(s: Spur, t: number, ziel: Zustand, schnitte: number[] = []) {
  const ende = s.werte.length / BREIT - 1, f = Math.min(ende, Math.max(0, t * HZ)), i = Math.floor(f), j = schnitte.includes(i + 1) ? i : Math.min(ende, i + 1), u = f - i, w = s.werte, a = i * BREIT, b = j * BREIT; if (Number.isNaN(w[a])) return false;
  const m = (k: number) => Number.isNaN(w[b + k]) ? w[a + k] : w[a + k] + (w[b + k] - w[a + k]) * u; ziel.x = m(0); ziel.z = m(1); ziel.blick = m(2); ziel.v = m(3); ziel.weg = m(4); ziel.quer = m(5); ziel.vor = m(6); ziel.seite = m(7); ziel.tief = m(8); return true;
}
