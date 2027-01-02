/** Eine gemerkte Szene erneut ansehen: vor- und zurückspulen, Zeitlupe und fünf Kameras, darunter eine, die man selbst führt. */
import { Vector3 } from 'three';
import type { Szenenfilm } from '../ansichten.ts';
import { verfilme, type Aufnahme } from './aufnahme.ts';
import { Szene3D } from './szene.ts';

export type Winkel = 'tv' | 'nah' | 'tor' | 'hinten' | 'oben' | 'frei';
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const VORLAUF = 12;
export class Wiederholung extends Szene3D {
  private filme: Aufnahme[]; private nr = 0; private ab: number[] = []; private art: Winkel = 'tv'; readonly dauer: number; /** Ab wann das Ergebnis zu sehen ist */ readonly hoehepunkt: number;
  /** Freie Kamera: Richtung, Höhe, Abstand und Versatz zum Ball */ private um = 0.5; private hoch = 0.3; private weit = 16; private versatz = new Vector3(); private folgt = new Vector3(); private vor: 1 | -1;
  constructor(leinwand: HTMLCanvasElement, film: Szenenfilm, sparsam = false) {
    super(leinwand, film.bilder[0], sparsam); this.filme = verfilme(film.bilder); this.vor = film.team ? -1 : 1; let t = 0; for (const a of this.filme) { this.ab.push(t); t += a.dauer; }
    const l = this.filme.at(-1)!, jubel = l.taten.find(x => x.art === 'jubel'); this.hoehepunkt = this.ab.at(-1)! + l.sichtbar; this.dauer = this.ab.at(-1)! + Math.min(l.dauer, jubel ? jubel.t + 4 : l.dauer);
    const da = new Set<string>(); for (const b of [...film.bilder].reverse()) for (const team of [0, 1] as const) for (const m of b.teams[team].elf) if (!da.has(m.id)) { da.add(m.id); this.wartet.push({ m, team, jacke: false }); }
    // Die Spieler nahe am Geschehen entstehen zuerst.
    this.spring(this.anfang);
  }
  get stelle() { return Math.min(this.dauer, this.ab[this.nr] + this.zeit); }
  /** Lange Ballstafetten davor laufen nicht mit, lassen sich aber zurückspulen. */
  get anfang() { return Math.max(0, this.hoehepunkt - VORLAUF); }
  get amEnde() { return this.stelle >= this.dauer - 0.001; }
  spring(t: number) {
    t = klemme(t, 0, this.dauer); let n = this.filme.length - 1; while (n > 0 && this.ab[n] > t) n--; this.nr = n; this.a = this.filme[n]; this.zeit = t - this.ab[n]; this.bild = -1; this.neu = true; this.seite = this.vor; // Die Kamera am Tor steht dort, wo angegriffen wird.
    for (const p of this.leute.values()) { p.ort = null; p.weg = NaN; p.versatz = [0, 0, 0]; }
  }
  winkel(w: Winkel) { if (w === 'frei') { this.folgt.copy(this.ball.position); this.versatz.set(0, 0, 0); } this.art = w; this.kamera(w === 'nah' || w === 'tor' ? w : 'tv'); }
  /** Freie Kamera mit Finger oder Maus drehen, verschieben und heranholen */
  drehe(dx: number, dy: number) { this.um -= dx * 0.006; this.hoch = klemme(this.hoch + dy * 0.005, 0.03, 1.45); }
  schiebe(dx: number, dy: number) { const k = this.weit * 0.0016, s = Math.sin(this.um), c = Math.cos(this.um); this.versatz.x = klemme(this.versatz.x - (c * dx + s * dy) * k, -45, 45); this.versatz.z = klemme(this.versatz.z + (s * dx - c * dy) * k, -35, 35); }
  zoome(f: number) { this.weit = klemme(this.weit * f, 3, 60); }
  override zeichne(dt: number) {
    dt = Math.min(dt, Math.max(0, this.dauer - this.stelle)); const a = this.filme[this.nr];
    if (this.nr < this.filme.length - 1 && this.zeit + dt >= a.dauer) { this.zeit -= a.dauer; this.nr++; this.a = this.filme[this.nr]; this.bild = -1; if (this.a.schnitt) this.neu = true; }
    super.zeichne(dt);
  }
  protected override blicke(ort: Vector3, ziel: Vector3, fov: number, dt: number, traege: number) {
    const b = this.ball.position, hoch = this.k.aspect < 1;
    if (this.art === 'oben') return super.blicke(new Vector3(klemme(b.x, -36, 36), hoch ? 62 : 46, 15), new Vector3(klemme(b.x, -36, 36), 0, 0), hoch ? 58 : 52, dt, 3);
    if (this.art === 'hinten') return super.blicke(new Vector3(b.x - this.vor * 13, 5.2, b.z * 1.12), new Vector3(b.x + this.vor * 12, 0.8, b.z * 0.7), hoch ? 46 : 36, dt, 4);
    if (this.art === 'frei') {
      if (this.neu) this.folgt.copy(b); else this.folgt.lerp(b, 1 - Math.exp(-dt * 5)); const z = this.folgt.clone().add(this.versatz); z.y = Math.max(0.9, z.y * 0.5); const r = Math.cos(this.hoch) * this.weit;
      this.neu = true; return super.blicke(new Vector3(z.x + Math.sin(this.um) * r, Math.max(0.35, z.y + Math.sin(this.hoch) * this.weit), z.z + Math.cos(this.um) * r), z, hoch ? 44 : 34, dt, 1);
    }
    super.blicke(ort, ziel, fov, dt, traege);
  }
}
