/** Zeigt eine Chance in 3D. Stadion, Figuren, Licht und Haltungen kommen aus der Spielansicht, nur Bewegung und Kamera stammen aus der laufenden Szene. */
import { Raycaster, Vector2, Vector3 } from 'three';
import type { Spielbild } from '../ansichten.ts';
import { faellt, finte, gemischt, graetscht, jubelt, kopfball, lauert, lauf, parade, schrittlaenge, schuss, weich, zuspiel, type Haltung } from './bewegung.ts';
import { drehung, rufname, TORLINIE, type Chance, type Kicker, type Mann } from './chance.ts';
import { Szene3D } from './szene.ts';

export interface Chancenteam { name: string; kurz: string; farbe: string; elf: Kicker[] }
type Platz = Spielbild['teams'][0]['elf'][0];
export interface Marke { name: string; /** Bildpunkt */ x: number; y: number; am: boolean; abseits: boolean; /** Liegt außerhalb des Bildes: Richtung vom Rand nach draußen */ rand: number | null }

export class Chancenszene extends Szene3D {
  chance: Chance | null = null; private dreh = 0; private strahl = new Raycaster(); private roll = new Vector3(); private weite = new Map<Mann, { weg: number; phase: number }>(); private held = false; private b = 1; private h = 1; private nullbild = new Vector3();
  constructor(leinwand: HTMLCanvasElement, teams: [Chancenteam, Chancenteam], sparsam = false, /** Nur diese Spieler werden gebaut */ nur?: Set<string>) { super(leinwand, { teams }, sparsam); for (const team of [0, 1] as const) for (const m of teams[team].elf) if (!nur || nur.has(m.id)) this.wartet.push({ m: m as unknown as Platz, team, jacke: false }); }
  override groesse(b: number, h: number, dichte: number) { this.b = b; this.h = h; super.groesse(b, h, dichte); }
  starte(c: Chance) { this.chance = c; this.neu = true; this.weite.clear(); this.held = false; for (const p of this.leute.values()) p.f.gruppe.visible = false; }
  protected override spiel(dt: number, hoch: boolean) {
    const c = this.chance; if (!c) return; c.rechne(dt); const b = this.ball.position, alt = b.clone(), t = c.zeit; b.set(c.ball.x, c.ball.y, c.ball.z);
    for (const f of c.leute) {
      const p = this.leute.get(f.m.id); if (!p) continue; p.f.gruppe.visible = true; let w = this.weite.get(f); if (!w) this.weite.set(f, w = { weg: f.weg, phase: (f.m.nr ?? 5) * 0.37 % 1 }); const v = Math.hypot(f.vx, f.vz), vor = f.vx * Math.sin(f.blick) + f.vz * Math.cos(f.blick) < -0.3 ? -1 : 1; w.phase += vor * (f.weg - w.weg) / schrittlaenge(v); w.weg = f.weg;
      let h: Haltung = lauf(v, w.phase, this.uhr + w.phase), haelt = false; if (f.tw) h = gemischt(lauert(this.uhr), h, weich(1, 3, v)); const a = f.tat;
      if (a) {
        if (a.art === 'parade') { const e = Math.max(0.05, a.bis - a.t), u = t < a.bis ? (t - a.t) / e : 1 + t - a.bis; if (t > a.t) h = parade(h, u, a.seite, Math.min(1, a.hoch / 1.6)); haelt = a.haelt && c.ausgang === 'gehalten' && t >= a.bis - 0.02; }
        else if (a.art === 'schuss') h = schuss(h, t - a.t, a.wucht); else if (a.art === 'pass') h = zuspiel(h, t - a.t, false); else if (a.art === 'kopfball') h = kopfball(h, t - a.t);
        else if (a.art === 'graetsche') h = graetscht(h, Math.min(1, (t - a.t) / (a.bis - a.t))); else if (a.art === 'faellt') h = faellt(h, Math.min(1, (t - a.t) / (a.bis - a.t))); else if (a.art === 'finte') h = finte(h, 'uebersteiger', Math.min(1, Math.max(0, (t - a.t) / (a.bis - a.t))), 1); else if (t > a.t) h = jubelt(h, f === c.schuetze ? 1 : 0, t - a.t);
      }
      p.f.setze(f.x, f.z, f.blick, h); if (haelt) { const l = p.f.ort(7, new Vector3(), 0.04, -0.1, 0), r = p.f.ort(10, new Vector3(), -0.04, -0.1, 0); b.copy(l).add(r).multiplyScalar(0.5); b.y = Math.max(0.112, b.y); }
    }
    const roll = this.roll.copy(b).sub(alt); if (roll.length() < 3 && roll.length() > 1e-5) this.ball.rotateOnWorldAxis(new Vector3(roll.z, 0, -roll.x).normalize(), Math.min(1.2, roll.length() / 0.112));
    this.stadion.jubel.value += ((c.ausgang === 'tor' ? 1 : 0) - this.stadion.jubel.value) * (1 - Math.exp(-dt * 3)); this.abseits.visible = c.ausgang === 'abseits' && c.linie !== null; if (c.linie !== null) this.abseits.position.x = c.linie; this.filme(c, dt, hoch);
  }
  /** Die Kamera steht hinter dem Ball und blickt zum Tor, damit Ziehen nach unten immer nach vorn schießt. */
  private filme(c: Chance, dt: number, hoch: boolean) {
    const b = c.ball, q = new Vector3(), o = new Vector3(), s = c.schuetze, p = s && this.leute.get(s.m.id), jubel = c.ausgang === 'tor' && !!p && c.zeit > c.endet + 1.1; if (jubel !== this.held) { this.held = jubel; this.neu = true; }
    if (jubel) { const g = p!.f.gruppe, w = g.rotation.y, d = hoch ? 6 : 4.4; q.set(g.position.x, 1.35, g.position.z); o.set(q.x + Math.sin(w + 0.35) * d, 1.6, q.z + Math.cos(w + 0.35) * d); return this.blicke(o, q, 34, dt, 12); }
    const wahl = c.phase === 'wahl' || c.phase === 'treffen', soll = Math.atan2(-b.z, Math.max(5, (Math.abs(b.z) > 13 ? 45 : TORLINIE + 1) - b.x)); if (this.neu) this.dreh = soll; else if (wahl) this.dreh += drehung(soll - this.dreh) * (1 - Math.exp(-dt * 3.5));
    const nah = !!c.v.nah && !c.kontakte || c.kopf, weg = nah ? (hoch ? 9.5 : 7.5) : hoch ? 17 : 12.5, y = nah ? (hoch ? 4.4 : 3.2) : hoch ? 13 : 6.8, vorn = hoch ? (nah ? 6 : 7) : nah ? 9 : 10, x = wahl ? b.x : Math.min(b.x, 46), z = c.ausgang ? b.z * 0.8 : b.z, cx = Math.cos(this.dreh), cz = Math.sin(this.dreh);
    o.set(x - cx * weg, y, z - cz * weg); q.set(x + cx * vorn, 0.4, z + cz * vorn); this.blicke(o, q, hoch ? 50 : 36, dt, wahl ? 4.5 : 2.2);
  }
  /** Bildpunkt eines Orts auf dem Platz */
  punkt(x: number, y: number, z: number): [number, number, boolean] { const v = this.nullbild.set(x, y, z).project(this.k), vorn = v.z < 1; return [(v.x + 1) / 2 * this.b * (vorn ? 1 : -1), (1 - v.y) / 2 * this.h, vorn]; }
  /** Ort auf dem Rasen unter einem Bildpunkt */
  boden(px: number, py: number): [number, number] | null { this.strahl.setFromCamera(new Vector2(px / this.b * 2 - 1, 1 - py / this.h * 2), this.k); const { origin: o, direction: d } = this.strahl.ray; if (d.y > -0.01) return null; const t = -o.y / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
  /** Richtung auf dem Rasen, die am Ball im Bild in Richtung (dx, dy) zeigt */
  richtung(dx: number, dy: number): number { const c = this.chance!.ball, [px, py] = this.punkt(c.x, 0, c.z), n = Math.hypot(dx, dy) || 1, a = this.boden(px + dx / n * 3, py + dy / n * 3); return a ? Math.atan2(a[1] - c.z, a[0] - c.x) : this.dreh; }
  marken(): Marke[] {
    const c = this.chance; if (!c || c.ausgang) return []; const r = 26, l: Marke[] = [];
    for (const f of c.leute) if (!f.team) { const name = rufname(f.m.name), [x, y, vorn] = this.punkt(f.x, (f.m.cm ?? 181) / 100 + 0.28, f.z), drin = vorn && x > 8 && x < this.b - 8 && y > 70 && y < this.h; const kx = Math.min(this.b - r, Math.max(r, x)), ky = Math.min(this.h - 160, Math.max(130, vorn ? y : this.h - 160)); l.push({ name, x: drin ? x : kx, y: drin ? y : ky, am: f === c.am, abseits: c.imAbseits(f), rand: drin ? null : Math.atan2((vorn ? y : this.h * 2) - ky, x - kx) }); }
    // Namen, die sich überdecken, rücken untereinander, damit jeder lesbar bleibt.
    l.sort((p, q) => p.y - q.y).forEach((m, i) => { if (!m.am) for (const n of l.slice(0, i)) if (!n.am && Math.abs(n.x - m.x) < 76 && m.y - n.y < 23) m.y = n.y + 23; }); return l;
  }
}
