/**
 * Zeichnet auf, was die 2D-Ansicht (buehne.ts) aus der Spielberechnung macht, und bereitet es für 3D auf: ruhige Laufwege, Blickrichtungen,
 * Schüsse und Paraden mit Vorlauf. Am Spielgeschehen ändert sich nichts. 2D rafft das Tempo, in 3D läuft dieselbe Szene in echter Geschwindigkeit.
 */
import type { Spielbild } from '../ansichten.ts';
import { streuwert } from '../kern/zufall.ts';
import { BREITE, Buehne, LAENGE, zeiten } from '../ui/buehne.ts';

export const HZ = 30, DEHNUNG = 2.5;
export type Tat = { t: number; art: 'schuss' | 'pass' | 'kopfball'; id: string; wucht: number } | { t: number; art: 'parade'; id: string; bis: number; seite: number; hoch: number; haelt: boolean } | { t: number; art: 'jubel'; id: string; team: 0 | 1 };
/** x, z, Blickrichtung, Tempo und Schrittweg je Bild. Nicht anwesende Spieler haben x = NaN. */
export interface Spur { id: string; team: 0 | 1; werte: Float32Array }
export interface Aufnahme { dauer: number; bilder: number; spuren: Map<string, Spur>; ball: Float32Array; taten: Tat[]; texte: { t: number; bis: number; text: string }[]; stand: { t: number; tore: [number, number]; min: string }[] }
const BREIT = 5;

export function nimmAuf(szene: Spielbild[]): Aufnahme {
  const b = new Buehne(), dt = 1 / HZ / DEHNUNG, orte: Map<string, [number, number]>[] = [], teams = new Map<string, 0 | 1>(), ball: number[] = [], taten: Tat[] = [], texte: Aufnahme['texte'] = [], stand: Aufnahme['stand'] = [];
  b.setze(szene[0]); stand.push({ t: 0, tore: szene[0].tore, min: szene[0].min }); let flug: Buehne['flug'] = null, vorher: string | null = b.besitzer, jubel: Buehne['jubel'] = null, start = 0, schuetze = '', fuss = 0, endhoehe = 0, flugbeginn = -1; const schuesse: { von: number; bis: number; team: 0 | 1; keeper: string | null }[] = [];
  const bild = (kopf: string | null) => {
    const n = orte.length; orte.push(new Map([...b.figuren].map(([id, f]) => { teams.set(id, f.team); return [id, [f.x - LAENGE / 2, f.y - BREITE / 2] as [number, number]]; })));
    if (b.flug && b.flug !== flug) { schuetze = vorher ?? ''; flugbeginn = n; taten.push({ t: n / HZ, art: kopf === schuetze ? 'kopfball' : b.flug.schuss ? 'schuss' : 'pass', id: schuetze, wucht: b.flug.schuss ? 1 : 0.7 }); if (b.flug.schuss) { start = n; endhoehe = 0.25 + ((streuwert(`${szene[0].id}/${n}`) >>> 0) % 100) / 100 * 1.35; } }
    if (!b.flug && flug?.schuss) { const k = b.besitzer ? b.figuren.get(b.besitzer) : undefined; schuesse.push({ von: start, bis: n, team: teams.get(schuetze) ?? 0, keeper: k?.m.pos === 'TW' ? k.id : null }); }
    flug = b.flug; if (b.jubel !== null && jubel === null) taten.push({ t: n / HZ, art: 'jubel', id: schuetze, team: b.jubel }); jubel = b.jubel;
    // Am Fuß rückt der Ball näher an den Spieler als in der 2D-Ansicht.
    const f = b.besitzer ? b.figuren.get(b.besitzer) : undefined, nah = f && !b.flug && Math.hypot(f.x - b.ball.x, f.y - b.ball.y) < 2.6; fuss += ((nah ? 1 : 0) - fuss) * 0.22; const w = nah ? fuss * 0.52 : 0;
    const u = b.flug?.schuss ? Math.min(1, (n - flugbeginn) / (0.42 * HZ * DEHNUNG)) : 0; ball.push(b.ball.x + (nah ? f.x - b.ball.x : 0) * w - LAENGE / 2, b.ball.y + (nah ? f.y - b.ball.y : 0) * w - BREITE / 2, b.ball.h + u * endhoehe); if (b.besitzer) vorher = b.besitzer;
    const m = b.meldung?.text; if (m) { const l = texte.at(-1); if (l && l.text === m && l.bis > (n - 2) / HZ) l.bis = n / HZ; else texte.push({ t: n / HZ, bis: n / HZ, text: m }); }
  };
  for (let i = 0; i < 12; i++) { b.schritt(dt); bild(null); }
  for (const s of szene.slice(1)) {
    const vor = orte.length / HZ, z = zeiten(s), kopf = s.zug.find(q => q.art === 'kopfball')?.von ?? null; b.setze(s); for (let t = 0; t < z.dauer - 1e-6; t += dt) { b.schritt(dt); bild(kopf); } stand.push({ t: vor + z.sichtbar * DEHNUNG, tore: s.tore, min: s.min });
  }
  for (let i = 0; i < HZ * 1.5; i++) { b.schritt(dt); bild(null); }

  const n = orte.length, spuren = new Map<string, Spur>();
  // Nach einem Schuss bleibt der Ball unten im Netz liegen, statt in der Luft zu stehen.
  let fall = 0; for (let i = 1; i < n; i++) { const hinten = Math.abs(ball[i * 3]) > LAENGE / 2 + 1, h = ball[(i - 1) * 3 + 2]; if (hinten && ball[i * 3 + 2] < h - 0.05) { fall += 9.81 / HZ; ball[i * 3 + 2] = Math.max(0, h - fall / HZ); } else fall = 0; }
  for (const [id, team] of teams) {
    const werte = new Float32Array(n * BREIT).fill(NaN), da = orte.map(o => o.get(id)); let blick = team ? -Math.PI / 2 : Math.PI / 2, weg = (streuwert(id) >>> 0) % 100 / 50, erstes = true;
    const mittel = (i: number, r: number): [number, number] | null => { let x = 0, z = 0, g = 0; for (let k = -r; k <= r; k++) { const p = da[Math.min(n - 1, Math.max(0, i + k))]; if (!p) continue; const w = r + 1 - Math.abs(k); x += p[0] * w; z += p[1] * w; g += w; } return g ? [x / g, z / g] : null; };
    for (let i = 0; i < n; i++) {
      if (!da[i]) continue; const p = mittel(i, 4)!, a = mittel(Math.max(0, i - 3), 5) ?? p, c = mittel(Math.min(n - 1, i + 3), 5) ?? p, sp = Math.max(1, Math.min(n - 1, i + 3) - Math.max(0, i - 3)), vx = (c[0] - a[0]) * HZ / sp, vz = (c[1] - a[1]) * HZ / sp, v = Math.hypot(vx, vz);
      const zb = Math.atan2(ball[i * 3] - p[0], ball[i * 3 + 1] - p[1]), ziel = v > 1.6 ? Math.atan2(vx, vz) : zb; let d = ziel - blick; d -= Math.round(d / 2 / Math.PI) * 2 * Math.PI; if (erstes) { blick = ziel; erstes = false; } else blick += Math.sign(d) * Math.min(Math.abs(d) * 0.16, 7.5 / HZ);
      weg += v / HZ; werte.set([p[0], p[1], blick, v, weg], i * BREIT);
    }
    spuren.set(id, { id, team, werte });
  }
  // Torhüter springen zum Schuss ab. Ob sie halten, steht schon fest.
  for (const s of schuesse) {
    const gegner = (1 - s.team) as 0 | 1, id = s.keeper ?? [...szene[0].teams[gegner].elf].find(m => m.pos === 'TW')?.id, sp = id ? spuren.get(id) : undefined; if (!sp) continue; const ab = Math.max(s.von + 6, s.bis - 17), x = sp.werte[s.von * BREIT], z = sp.werte[s.von * BREIT + 1]; if (Number.isNaN(x)) continue;
    const quer = ball[s.bis * 3 + 1] - z, weit = Math.abs(quer) > 0.85, richtung = quer * (ball[s.bis * 3] >= 0 ? 1 : -1);
    taten.push({ t: ab / HZ, art: 'parade', id: sp.id, bis: s.bis / HZ, seite: weit ? Math.sign(richtung) : 0, hoch: ball[(s.bis - 1) * 3 + 2], haelt: !!s.keeper });
    // Ab dem Absprung bestimmt die Parade den Weg: zum Ball, dann liegen bleiben. Dabei schaut der Torwart ins Feld.
    const zx = s.keeper ? ball[s.bis * 3] : x, zz = z + Math.sign(quer) * (s.keeper ? Math.max(0, Math.abs(quer) - (weit ? 1.25 : 0)) : Math.min(2.1, Math.abs(quer) * 0.6)), feld = ball[s.bis * 3] >= 0 ? -Math.PI / 2 : Math.PI / 2, ende = Math.min(n, s.bis + Math.round(HZ * 3.4));
    for (let i = Math.max(0, ab - 14); i < ende; i++) { const u = Math.min(1, Math.max(0, (i - ab) / Math.max(1, s.bis - ab))), o = i * BREIT, vor = Math.min(1, (i - ab + 14) / 14); let d = feld - sp.werte[o + 2]; d -= Math.round(d / 2 / Math.PI) * 2 * Math.PI; sp.werte[o + 2] += d * vor; if (i >= s.von) { sp.werte[o] = x + (zx - x) * u; sp.werte[o + 1] = z + (zz - z) * u; sp.werte[o + 3] = 0; } }
    for (let i = ende; i < Math.min(n, ende + 20); i++) { const w = (i - ende) / 20, o = i * BREIT; sp.werte[o] = zx + (sp.werte[o] - zx) * w; sp.werte[o + 1] = zz + (sp.werte[o + 1] - zz) * w; }
  }
  return { dauer: (n - 1) / HZ, bilder: n, spuren, ball: Float32Array.from(ball), taten, texte, stand };
}
/** Zustand eines Spielers zur Zeit `t`, zwischen zwei Bildern gemittelt */
export function lies(s: Spur, t: number, ziel: { x: number; z: number; blick: number; v: number; weg: number }) {
  const f = Math.max(0, t * HZ), i = Math.min(s.werte.length / BREIT - 1, Math.floor(f)), j = Math.min(s.werte.length / BREIT - 1, i + 1), u = f - Math.floor(f), w = s.werte, a = i * BREIT, b = j * BREIT; if (Number.isNaN(w[a])) return false;
  const m = (k: number) => Number.isNaN(w[b + k]) ? w[a + k] : w[a + k] + (w[b + k] - w[a + k]) * u; ziel.x = m(0); ziel.z = m(1); ziel.blick = m(2); ziel.v = m(3); ziel.weg = m(4); return true;
}
