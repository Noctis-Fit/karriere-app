/**
 * Verfilmt das laufende Spiel Schritt für Schritt: Die Bühne der 2D-Ansicht (buehne.ts) liefert die Laufwege, hier entstehen daraus ruhige Bewegungen,
 * Blickrichtungen, Schüsse und Paraden mit Vorlauf. Am Spielgeschehen ändert sich nichts. 2D rafft das Tempo um `DEHNUNG`, in 3D läuft dieselbe Szene in echter Geschwindigkeit.
 */
import type { Spielbild } from '../ansichten.ts';
import { streuwert, Zufall } from '../kern/zufall.ts';
import { BREITE, Buehne, DEHNUNG, LAENGE, zeiten } from '../ui/buehne.ts';

export const HZ = 30;
/** Finten am Ball, von einfach bis schwer. Wer was zeigt, hängt von Dribbling, Beweglichkeit und Spielstil ab. */
export type Trick = 'taeuschung' | 'uebersteiger' | 'zieher' | 'roulette';
export type Tat = { t: number; art: 'schuss' | 'pass' | 'kopfball' | 'einwurf'; id: string; wucht: number; /** Pass mit der Innenseite, dem Außenrist oder als langer Schlag */ fuss?: 'innen' | 'aussen' | 'spann' } | { t: number; art: 'parade'; id: string; bis: number; seite: number; hoch: number; haelt: boolean } | { t: number; art: 'trick'; id: string; typ: Trick; bis: number } | { t: number; art: 'graetsche' | 'faellt'; id: string; bis: number } | { t: number; art: 'jubel'; id: string; team: 0 | 1 } | { t: number; art: 'liegt' | 'gelb' | 'rot'; id: string; bis: number };
type Dauer = Extract<Tat, { art: 'liegt' | 'gelb' | 'rot' }>;
/** x, z, Blickrichtung, Tempo und Schrittweg je Bild. Nicht anwesende Spieler haben x = NaN. */
export interface Spur { id: string; team: 0 | 1; werte: Float32Array }
export interface Aufnahme { dauer: number; bilder: number; /** Hier wurde etwas übersprungen: Die Ansicht schneidet um, statt alle über den Platz zu schieben. */ schnitt: boolean; spuren: Map<string, Spur>; ball: Float32Array; taten: Tat[]; texte: { t: number; bis: number; text: string; var: boolean }[]; /** Abseitslinie */ linie: { t: number; bis: number; x: number } | null }
const BREIT = 5, NACHHALL = 10, voll = (d: number) => d - Math.round(d / 2 / Math.PI) * 2 * Math.PI;
type Punkt = [number, number]; type Roh = { orte: Map<string, Punkt>; ball: [number, number, number] };

export class Verfilmung {
  private b = new Buehne(); private roh: Roh[] = []; private lage = new Map<string, { blick: number; weg: number }>(); private teams = new Map<string, 0 | 1>();
  /** Ein Torwart, der nach der Parade noch liegt */ private liegt: { tat: Extract<Tat, { art: 'parade' }>; rest: number; x: number; z: number; blick: number } | null = null;
  /** Wer nach dem Aufstehen noch auf seinen Platz zurückläuft */ private holt = new Map<string, Punkt>(); /** Bewegungen, die in den nächsten Spielzug hineinreichen */ private rest: Tat[] = [];
  private einwurf = false; private nr = -1;

  /** Verfilmt den Spielzug, der zu diesem Bild geführt hat. Wechsel und Taktik ohne neuen Spielzug ergeben null. */
  naechster(s: Spielbild): Aufnahme | null {
    const b = this.b, erste = this.nr < 0, gleich = !erste && s.schritt === this.nr, schnitt = erste || s.raffer || (!gleich && s.schritt !== this.nr + 1), dt = 1 / HZ / DEHNUNG; b.setze(s); this.nr = s.schritt; if (gleich) return null;
    if (schnitt) { for (let i = 0; i < 80 && !erste; i++) b.schritt(0.025); this.roh = []; this.lage.clear(); this.liegt = null; this.holt.clear(); this.rest = []; this.einwurf = false; }
    const vorlauf = this.roh.length, roh = this.roh, taten: Tat[] = [], texte: Aufnahme['texte'] = [], ruhend = this.einwurf, schuesse: { von: number; bis: number; team: 0 | 1; keeper: string | null }[] = []; this.einwurf = s.ruhe === 'einwurf';
    let flug: Buehne['flug'] = b.flug, vorher: string | null = b.besitzer, jubel: Buehne['jubel'] = null, start = 0, beginn = -1, flugzeit = 0.42, schuetze = '', fuss = 0, endhoehe = 0, geworfen = -99; const linien: Punkt[] = [], zufall = new Zufall(streuwert(`${s.id}/3d/${s.schritt}`)), besitz: (string | null)[] = [];
    const rutscht = new Set<string>(), laenge = schnitt ? 12 : Math.max(1, Math.round(zeiten(s).dauer * DEHNUNG * HZ));
    const intervall = (art: 'liegt' | 'gelb' | 'rot', id: string, t: number) => { const l = taten.find(x => x.art === art && x.id === id) as Dauer | undefined; if (l) l.bis = t; else taten.push({ t, art, id, bis: t }); };
    const nimm = () => {
      const n = roh.length - vorlauf, t = n / HZ; let wurf = false; const orte = new Map<string, Punkt>(); for (const [id, f] of b.figuren) { this.teams.set(id, f.team); orte.set(id, [f.x - LAENGE / 2, f.y - BREITE / 2]); }
      if (b.flug && b.flug !== flug) {
        schuetze = vorher ?? s.zug[0]?.von ?? ''; beginn = n; wurf = ruhend && !taten.length && !b.flug.schuss; if (wurf) geworfen = n;
        taten.push({ t, art: wurf ? 'einwurf' : b.flug.kopf ? 'kopfball' : b.flug.schuss ? 'schuss' : 'pass', id: schuetze, wucht: b.flug.schuss ? 1 : 0.8, fuss: b.flug.schuss || b.flug.spann || s.zug[0]?.art === 'abstoss' ? 'spann' : (b.figuren.get(schuetze)?.m.kombi ?? 0) > 0.68 && zufall.chance(0.3) ? 'aussen' : 'innen' }); if (b.flug.schuss) { start = n; flugzeit = b.flug.dauer; endhoehe = b.flug.block ? 0.3 : 0.25 + ((streuwert(`${s.id}/${s.schritt}`) >>> 0) % 100) / 100 * 1.35; }
      }
      if (b.flug !== flug && flug?.schuss && !flug.block) { const k = b.besitzer ? b.figuren.get(b.besitzer) : undefined; schuesse.push({ von: start, bis: n, team: this.teams.get(schuetze) ?? 0, keeper: k?.m.pos === 'TW' ? k.id : null }); }
      flug = b.flug; if (b.jubel !== null && jubel === null) taten.push({ t, art: 'jubel', id: schuetze, team: b.jubel }); jubel = b.jubel;
      for (const id of b.rutschen.keys()) if (!rutscht.has(id)) { rutscht.add(id); taten.push({ t: t - 0.1, art: 'graetsche', id, bis: t + 1.05 }); }
      for (const id of b.liegt) intervall('liegt', id, t); if (b.karte) intervall(b.karte.farbe, b.karte.id, t); if (b.linie !== null) linien.push([t, b.linie - LAENGE / 2]);
      // Am Fuß rückt der Ball näher an den Spieler als in der 2D-Ansicht.
      const f = b.besitzer ? b.figuren.get(b.besitzer) : undefined, nah = f && !b.flug && Math.hypot(f.x - b.ball.x, f.y - b.ball.y) < 2.6; fuss += ((nah ? 1 : 0) - fuss) * 0.22; const w = nah ? fuss * 0.52 : 0, u = b.flug?.schuss ? Math.min(1, (n - beginn) / (flugzeit * HZ * DEHNUNG)) : 0;
      roh.push({ orte, ball: [b.ball.x + (nah ? f.x - b.ball.x : 0) * w - LAENGE / 2, b.ball.y + (nah ? f.y - b.ball.y : 0) * w - BREITE / 2, b.ball.h + u * endhoehe + (n - geworfen < 20 ? 1.9 * (1 - (n - geworfen) / 20) ** 2 : 0)] }); if (b.besitzer) vorher = b.besitzer;
      besitz.push(b.flug ? null : b.besitzer); const m = b.meldung; if (m) { const l = texte.at(-1); if (l && l.text === m.text && l.bis > t - 0.1) l.bis = t; else texte.push({ t, bis: t, text: m.text, var: m.ton === 'var' }); }
    };
    for (let i = 0; i < laenge; i++) { b.schritt(dt); nimm(); }

    const n = roh.length, bilder = n - vorlauf, ball = new Float32Array(bilder * 3), spuren = new Map<string, Spur>(), ids = new Set<string>(); for (let i = vorlauf; i < n; i++) { ball.set(roh[i].ball, (i - vorlauf) * 3); for (const id of roh[i].orte.keys()) ids.add(id); }
    // Nach einem Schuss fällt der Ball im Netz herunter, statt in der Luft zu stehen.
    let fall = 0; for (let i = 1; i < bilder; i++) { const hinten = Math.abs(ball[i * 3]) > LAENGE / 2 + 1, h = ball[(i - 1) * 3 + 2]; if (hinten && ball[i * 3 + 2] < h - 0.05) { fall += 9.81 / HZ; ball[i * 3 + 2] = Math.max(0, h - fall / HZ); } else fall = 0; }
    for (const id of ids) {
      const team = this.teams.get(id)!, werte = new Float32Array(bilder * BREIT).fill(NaN), alt = this.lage.get(id); let blick = alt?.blick ?? NaN, weg = alt?.weg ?? (streuwert(id) >>> 0) % 100 / 50;
      const mittel = (i: number, r: number): Punkt | null => { let x = 0, z = 0, g = 0; for (let k = -r; k <= r; k++) { const p = roh[Math.min(n - 1, Math.max(0, i + k))].orte.get(id); if (!p) continue; const w = r + 1 - Math.abs(k); x += p[0] * w; z += p[1] * w; g += w; } return g ? [x / g, z / g] : null; };
      for (let i = vorlauf; i < n; i++) {
        if (!roh[i].orte.has(id)) continue; const v0 = Math.max(0, i - 3), v1 = Math.min(n - 1, i + 3), p = mittel(i, 4)!, a = mittel(v0, 5) ?? p, c = mittel(v1, 5) ?? p, sp = Math.max(1, v1 - v0), vx = (c[0] - a[0]) * HZ / sp, vz = (c[1] - a[1]) * HZ / sp, v = Math.hypot(vx, vz), o = i - vorlauf;
        const ziel = v > 1.6 ? Math.atan2(vx, vz) : Math.atan2(ball[o * 3] - p[0], ball[o * 3 + 1] - p[1]); if (Number.isNaN(blick)) blick = ziel; else { const d = voll(ziel - blick); blick += Math.sign(d) * Math.min(Math.abs(d) * 0.16, 7.5 / HZ); }
        weg += v / HZ; werte.set([p[0], p[1], blick, v, weg], o * BREIT);
      }
      this.lage.set(id, { blick, weg }); spuren.set(id, { id, team, werte });
    }
    for (const [id, [x, z]] of [...this.holt]) { const sp = spuren.get(id); if (sp) this.zurueck(sp, 0, x, z); else this.holt.delete(id); }
    const l = this.liegt, sl = l && spuren.get(l.tat.id);
    if (l && sl) { for (let i = 0; i < Math.min(bilder, l.rest); i++) if (!Number.isNaN(sl.werte[i * BREIT])) sl.werte.set([l.x, l.z, l.blick, 0], i * BREIT); taten.push(l.tat); this.zurueck(sl, Math.min(bilder, l.rest), l.x, l.z); }
    if (l) { l.rest -= bilder; l.tat = { ...l.tat, t: l.tat.t - bilder / HZ, bis: l.tat.bis - bilder / HZ }; if (l.rest <= 0) this.liegt = null; }
    // Torhüter springen zum Schuss ab. Ob sie halten, steht schon fest.
    for (const q of schuesse) {
      const gegner = (1 - q.team) as 0 | 1, id = q.keeper ?? s.teams[gegner].elf.find(m => m.pos === 'TW')?.id, sp = id ? spuren.get(id) : undefined; if (!sp) continue; const ab = Math.max(q.von + 6, q.bis - 17), x = sp.werte[q.von * BREIT], z = sp.werte[q.von * BREIT + 1]; if (Number.isNaN(x)) continue;
      const rechts = ball[q.bis * 3] >= 0, quer = ball[q.bis * 3 + 1] - z, weit = Math.abs(quer) > 0.85, tat: Tat = { t: ab / HZ, art: 'parade', id: sp.id, bis: q.bis / HZ, seite: weit ? Math.sign(quer * (rechts ? 1 : -1)) : 0, hoch: ball[(q.bis - 1) * 3 + 2], haelt: !!q.keeper }; taten.push(tat);
      // Ab dem Absprung bestimmt die Parade den Weg: zum Ball, dann liegen bleiben. Dabei schaut der Torwart ins Feld.
      const zx = q.keeper ? ball[q.bis * 3] : x, zz = z + Math.sign(quer) * (q.keeper ? Math.max(0, Math.abs(quer) - (weit ? 1.25 : 0)) : Math.min(2.1, Math.abs(quer) * 0.6)), feld = rechts ? -Math.PI / 2 : Math.PI / 2, ende = q.bis + Math.round(HZ * 3.4);
      for (let i = Math.max(0, Math.min(q.von, ab - 14)); i < Math.min(bilder, ende); i++) { const u = Math.min(1, Math.max(0, (i - ab) / Math.max(1, q.bis - ab))), o = i * BREIT; sp.werte[o + 2] += voll(feld - sp.werte[o + 2]) * Math.min(1, Math.max(0, i - ab + 14) / 14); if (i >= q.von) { sp.werte[o] = x + (zx - x) * u; sp.werte[o + 1] = z + (zz - z) * u; sp.werte[o + 3] = 0; } }
      if (ende > bilder) { this.liegt = { tat: { ...tat, t: tat.t - bilder / HZ, bis: tat.bis - bilder / HZ } as Extract<Tat, { art: 'parade' }>, rest: ende - bilder, x: zx, z: zz, blick: feld }; this.lage.set(sp.id, { blick: feld, weg: this.lage.get(sp.id)!.weg }); }
      if (ende < bilder) this.zurueck(sp, ende, zx, zz);
    }
    if (!schnitt) this.finten(s, spuren, besitz, taten, texte.length ? Math.round(texte[0].t * HZ) : bilder, zufall);
    const dauer = bilder / HZ, neu = taten.filter(x => ['trick', 'graetsche', 'faellt'].includes(x.art) ? (x as { bis: number }).bis > dauer : ['schuss', 'pass', 'kopfball', 'einwurf'].includes(x.art) && x.t > dauer - 0.6); taten.push(...this.rest); this.rest = neu.map(x => ({ ...x, t: x.t - dauer, ...('bis' in x && { bis: x.bis - dauer }) }) as Tat);
    this.roh = roh.slice(-NACHHALL); return { dauer, bilder, schnitt, spuren, ball, taten, texte, linie: linien.length ? { t: linien[0][0], bis: linien.at(-1)![0], x: linien[0][1] } : null };
  }
  /** Holt einen Spieler ab Bild `ab` im Laufschritt von x, z auf seinen Weg zurück. */
  private zurueck(sp: Spur, ab: number, x: number, z: number) {
    const schritt = 6 / HZ, n = sp.werte.length / BREIT; this.holt.delete(sp.id);
    for (let i = ab; i < n; i++) { const o = i * BREIT, dx = sp.werte[o] - x, dz = sp.werte[o + 1] - z, d = Math.hypot(dx, dz); if (!(d > schritt)) return; x += dx / d * schritt; z += dz / d * schritt; sp.werte[o] = x; sp.werte[o + 1] = z; sp.werte[o + 3] = Math.max(sp.werte[o + 3], 4); }
    this.holt.set(sp.id, [x, z]);
  }
  /** Finten vor dem Gegenspieler, Grätschen und Stürze. Sie zeigen, was das Spiel schon entschieden hat. */
  private finten(s: Spielbild, spuren: Map<string, Spur>, besitz: (string | null)[], taten: Tat[], pfiff: number, z: Zufall) {
    const n = besitz.length, mann = (id: string) => s.teams.flatMap(t => t.elf).find(m => m.id === id); let frei = 0; const gezeigt = new Map<string, Trick[]>();
    const ort = (id: string, i: number): Punkt | null => { const w = spuren.get(id)?.werte; return w && !Number.isNaN(w[i * BREIT]) ? [w[i * BREIT], w[i * BREIT + 1]] : null; }, kick = (id: string, t: number) => taten.some(x => (x.art === 'pass' || x.art === 'schuss') && x.id === id && x.t > t - 0.3 && x.t < t + 1.1);
    for (let i = 6; i < n - 12; i += 3) {
      const id = besitz[i], m = id && mann(id), p = id && ort(id, i); if (!id || !m || !p || i < frei || m.pos === 'TW' || besitz[Math.min(n - 1, i + 16)] !== id || kick(id, i / HZ)) continue; const schon = gezeigt.get(id) ?? []; if (schon.length >= (m.trick > 0.7 ? 2 : 1)) continue;
      const duell = s.zug.find(q => q.art === 'dribbling' && q.von === id); let nah = 9; for (const g of s.teams.find(t => !t.elf.includes(m))!.elf) { const q = ort(g.id, i); if (q) nah = Math.min(nah, Math.hypot(q[0] - p[0], q[1] - p[1])); }
      if (nah > (duell ? 4.2 : 3.2) || !z.chance(duell ? 0.25 + m.trick * 0.75 : m.trick * 0.28)) { frei = i + 9; continue; }
      const k = m.trick * (0.6 + 0.6 * z.next()), typ: Trick = k > 0.82 && nah < 3.2 && !schon.includes('roulette') ? 'roulette' : k > 0.42 ? 'uebersteiger' : k > 0.3 ? 'zieher' : 'taeuschung', dauer = typ === 'uebersteiger' ? 0.5 * (m.trick > 0.75 ? 2 : 1) : typ === 'roulette' ? 0.85 : 0.6;
      if (i / HZ + dauer > n / HZ) break; taten.push({ t: i / HZ, art: 'trick', id, typ, bis: i / HZ + dauer }); gezeigt.set(id, [...schon, typ]); frei = i + Math.round((dauer + (m.trick > 0.7 ? 0.5 : 1.4)) * HZ);
    }
    for (const q of s.zug) {
      if (!q.gegner || q.art !== 'foul') continue; let bei = -1; for (let i = 1; i < n; i++) if (besitz[i - 1] === q.von && besitz[i] !== q.von) { bei = i; break; } if (bei < 0) bei = pfiff - 4;
      bei = Math.max(12, Math.min(bei, n - 54));
      const t = bei / HZ, tritt = () => { for (let i = taten.length - 1; i >= 0; i--) if (taten[i].art === 'graetsche' && (taten[i] as { id: string }).id === q.gegner) taten.splice(i, 1); if (q.graetsche) taten.push({ t: t - 0.35, art: 'graetsche', id: q.gegner!, bis: t + 0.75 }); };
      taten.push({ t: t - 0.02, art: 'faellt', id: q.von, bis: t + 1.5 }); const g = spuren.get(q.gegner), w = spuren.get(q.von), opfer = ort(q.von, bei), da = ort(q.gegner, bei); if (!g || !w || !opfer || !da) continue;
      // Der andere kommt mit Anlauf bis an ihn heran, höchstens in Sprinttempo. Steht er zu weit weg, gibt es keine Grätsche zu sehen.
      const weit = Math.max(0.01, Math.hypot(da[0] - opfer[0], da[1] - opfer[1])), zx = opfer[0] + (da[0] - opfer[0]) / weit, zz = opfer[1] + (da[1] - opfer[1]) / weit, bis = Math.min(n, bei + 26); let ab = bei - 12, a = ort(q.gegner, ab); const zeit = () => a ? Math.hypot(zx - a[0], zz - a[1]) / 7 * HZ : 1e9; while (ab > 0 && zeit() > bei - ab) a = ort(q.gegner, --ab);
      if (a && zeit() <= bei - ab) {
        tritt(); const blick = Math.atan2(opfer[0] - a[0], opfer[1] - a[1]), v = Math.hypot(zx - a[0], zz - a[1]) / (bei - ab) * HZ;
        for (let i = ab; i < bis; i++) { const u = Math.min(1, (i - ab) / (bei - ab)), o = i * BREIT, r = g.werte; r[o] = a[0] + (zx - a[0]) * u; r[o + 1] = a[1] + (zz - a[1]) * u; r[o + 2] += voll(blick - r[o + 2]) * Math.min(1, u * 4); r[o + 3] = i > bei ? 0 : v; } this.zurueck(g, bis, zx, zz);
      }
      // Der Gefoulte rutscht aus und bleibt kurz liegen.
      const o = bei * BREIT, blick = w.werte[o + 2], v = Math.min(6, w.werte[o + 3]), auf = Math.min(n, bei + 46); let l = 0, x = opfer[0], y = opfer[1]; for (let i = bei; i < auf; i++) { l = v / HZ * Math.exp(-(i - bei) / 7); x += Math.sin(blick) * l; y += Math.cos(blick) * l; w.werte.set([x, y, blick, 0], i * BREIT); } this.zurueck(w, auf, x, y);
    }
  }
}
/** Zustand eines Spielers zur Zeit `t`, zwischen zwei Bildern gemittelt */
export function lies(s: Spur, t: number, ziel: { x: number; z: number; blick: number; v: number; weg: number }) {
  const ende = s.werte.length / BREIT - 1, f = Math.min(ende, Math.max(0, t * HZ)), i = Math.floor(f), j = Math.min(ende, i + 1), u = f - i, w = s.werte, a = i * BREIT, b = j * BREIT; if (Number.isNaN(w[a])) return false;
  const m = (k: number) => Number.isNaN(w[b + k]) ? w[a + k] : w[a + k] + (w[b + k] - w[a + k]) * u; ziel.x = m(0); ziel.z = m(1); ziel.blick = m(2); ziel.v = m(3); ziel.weg = m(4); return true;
}
