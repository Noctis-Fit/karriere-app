/** Die 3D-Ansicht: ein Zeichenfeld mit Stadion, Figuren, Licht und Kameras. Kennt drei Bilder: Einlauf, Spielszene und einzelne Spieler. */
import { ACESFilmicToneMapping, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Scene, SphereGeometry, Vector3, WebGLRenderer } from 'three';
import { trikots } from '../ui/Feld.tsx';
import type { Spielbild } from '../ansichten.ts';
import { lies, nimmAuf, type Aufnahme } from './aufnahme.ts';
import { merkmale, type Merkmale, type Trikot } from './aussehen.ts';
import { gemischt, jubelt, kopfball, lauert, lauf, parade, schrittlaenge, schuss, weich, type Haltung } from './bewegung.ts';
import { Figur3D } from './figur.ts';
import { balltextur, baueStadion, type Stadion } from './stadion.ts';

export type Blick = 'tv' | 'nah' | 'tor';
export type Belegt = Record<string, Parameters<typeof merkmale>[2]>;
type Mann = Spielbild['teams'][0]['elf'][0];
interface Spieler { f: Figur3D; m: Mann; team: 0 | 1; phase: number; weg: number }
const hell = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
const nachname = (n: string) => n.split(' ').at(-1)!;
const TORWART = ['#e2683c', '#58b368'];

export class Szene3D {
  r: WebGLRenderer; s = new Scene(); k = new PerspectiveCamera(30, 1, 0.1, 420); private sonne = new DirectionalLight('#fff4e2', 3.1); private stadion: Stadion; private ball: Mesh; private leute = new Map<string, Spieler>();
  private bild: 'einlauf' | 'spiel' | 'spieler' = 'spieler'; private a: Aufnahme | null = null; private uhr = 0; private blick: Blick = 'tv'; private ziel = new Vector3(); private ort = new Vector3(); private neu = true; private wer = ''; private dreh = 0.35; private jubelnah = false; private abstand = 0; private z = { x: 0, z: 0, blick: 0, v: 0, weg: 0 };
  /** Meldungen an die Oberfläche */ zeit = 0; laeuft = true; fuehrt = '';
  constructor(leinwand: HTMLCanvasElement, private farben: [string, string], private belegt: Belegt) {
    this.r = new WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' }); this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    this.s.background = new Color('#07080c'); this.s.fog = new Fog('#0b0d12', 90, 330);
    this.s.add(new HemisphereLight('#c9d8f2', '#48603c', 1.25)); const l = this.sonne; l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; this.s.add(l, l.target);
    const gegen = new DirectionalLight('#cfdcf5', 1.0); gegen.position.set(-30, 26, -60); this.s.add(gegen); const seite = new DirectionalLight('#ffe2b8', 0.75); seite.position.set(-60, 20, 30); this.s.add(seite);
    this.stadion = baueStadion(farben); this.s.add(this.stadion.gruppe); this.ball = new Mesh(new SphereGeometry(0.112, 24, 16), new MeshStandardMaterial({ map: balltextur(), roughness: 0.4 })); this.ball.castShadow = true; this.s.add(this.ball);
  }
  private figur(m: Mann, team: 0 | 1, jacke: boolean, gross: boolean): Spieler {
    const f = trikots(...this.farben), tw = m.pos === 'TW', haupt = tw && !jacke ? TORWART[team] : f[team], dunkel = hell(haupt), q = merkmale(m.id, (m as Mann & { cm?: number }).cm, this.belegt[m.name]);
    const t: Trikot = { haupt, zweit: dunkel ? '#1b2436' : '#f3f3f1', hose: tw ? '#1c1f24' : hell(f[team]) && team === 0 ? '#f3f3f1' : dunkel ? '#f3f3f1' : haupt, stutzen: tw ? haupt : f[team], schrift: dunkel ? '#1b2436' : '#ffffff', nr: m.nr ?? null, name: nachname(m.name), jacke, handschuh: tw && !jacke ? '#eef0ee' : undefined };
    if (jacke && tw) { t.hose = TORWART[team]; t.stutzen = TORWART[team]; } const x = new Figur3D(q, t, gross); this.s.add(x.gruppe); return { f: x, m, team, phase: [...m.id].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7) % 1000 / 1000, weg: 0 };
  }
  private leere() { for (const p of this.leute.values()) p.f.weg(); this.leute.clear(); this.neu = true; this.zeit = 0; this.a = null; this.stadion.jubel.value = 0; }
  zeigeSpiel(szene: Spielbild[]) { this.leere(); this.bild = 'spiel'; this.a = nimmAuf(szene); for (const team of [0, 1] as const) for (const m of szene.at(-1)!.teams[team].elf) if (this.a.spuren.has(m.id)) this.leute.set(m.id, this.figur(m, team, false, !!this.belegt[m.name])); this.stadion.einlauf.visible = false; this.ball.visible = true; return this.a; }
  zeigeEinlauf(b: Spielbild, vorn: string[]) {
    this.leere(); this.bild = 'einlauf'; this.stadion.einlauf.visible = true; this.ball.visible = false;
    for (const team of [0, 1] as const) for (const m of [...b.teams[team].elf].sort((x, y) => Number(vorn.includes(y.name)) - Number(vorn.includes(x.name)))) this.leute.set(m.id, this.figur(m, team, true, !!this.belegt[m.name]));
  }
  zeigeSpieler(m: Mann, team: 0 | 1) { this.leere(); this.bild = 'spieler'; this.wer = m.id; this.dreh = 0.35; this.stadion.einlauf.visible = true; this.ball.visible = false; this.leute.set(m.id, this.figur(m, team, false, true)); }
  merkmaleVon(id: string): Merkmale | undefined { return this.leute.get(id)?.f.m; }
  kamera(b: Blick) { this.blick = b; this.neu = true; } drehe(dx: number) { this.dreh += dx; } naeher(d: number) { this.abstand = Math.min(1, Math.max(0, d)); this.neu = true; }
  groesse(b: number, h: number, dichte: number) { this.r.setPixelRatio(dichte); this.r.setSize(b, h, false); this.k.aspect = b / h; this.k.updateProjectionMatrix(); this.neu = true; }

  /** Rechnet `dt` Sekunden weiter und zeichnet. */
  zeichne(dt: number) { this.rechne(dt); this.r.render(this.s, this.k); }
  rechne(dt: number) {
    this.uhr += dt; if (this.laeuft) this.zeit += dt; this.stadion.uhr.value = this.uhr; const hoch = this.k.aspect < 1;
    if (this.bild === 'spiel') this.spiel(dt, hoch); else if (this.bild === 'einlauf') this.einlauf(dt, hoch); else this.einzeln(hoch); this.neu = false;
    const z = this.ziel, w = this.bild === 'spiel' && this.blick === 'tv' ? 34 : this.bild === 'spieler' ? 2.5 : 10, c = this.sonne.shadow.camera; if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.near = 1; c.far = 140; c.updateProjectionMatrix(); } this.sonne.target.position.set(z.x, 0, z.z); this.sonne.position.set(z.x + 22, 44, z.z + 34);
    // Fein ausgearbeitet werden nur die nächsten vier Figuren, wenn sie groß genug im Bild sind.
    const nah = [...this.leute.values()].map(p => ({ p, d: p.f.gruppe.position.distanceTo(this.k.position) * Math.tan(this.k.fov * Math.PI / 360) })).sort((x, y) => x.d - y.d); nah.forEach(({ p, d }, i) => p.f.stufe(i < 4 && d < 2.2 ? 'nah' : 'fern'));
  }
  private blicke(ort: Vector3, ziel: Vector3, fov: number, dt: number, traege: number) { const e = this.neu ? 1 : 1 - Math.exp(-dt * traege); this.ort.lerp(ort, e); this.ziel.lerp(ziel, e); this.k.position.copy(this.ort); this.k.lookAt(this.ziel); if (Math.abs(this.k.fov - fov) > 0.01) { this.k.fov += (fov - this.k.fov) * e; this.k.updateProjectionMatrix(); } }

  private spiel(dt: number, hoch: boolean) {
    const a = this.a!; if (this.zeit > a.dauer + 0.8) { this.zeit = 0; this.neu = true; } const t = Math.min(this.zeit, a.dauer), jubel = a.taten.find(x => x.art === 'jubel'), i = Math.min(a.bilder - 1, Math.floor(t * 30)), j = Math.min(a.bilder - 1, i + 1), u = t * 30 - i, bl = [0, 1, 2].map(n => a.ball[i * 3 + n] + (a.ball[j * 3 + n] - a.ball[i * 3 + n]) * u), b = this.ball.position, alt = b.clone(); b.set(bl[0], bl[2] + 0.112, bl[1]);
    let naechster: Spieler | null = null, weit = 9; this.stadion.jubel.value = jubel && jubel.art === 'jubel' && jubel.team === 0 ? weich(jubel.t - 0.4, jubel.t + 0.5, t) : 0;
    for (const p of this.leute.values()) {
      const sp = a.spuren.get(p.m.id)!; p.f.gruppe.visible = lies(sp, t, this.z); if (!p.f.gruppe.visible) continue; const z = this.z; p.phase += (z.weg - p.weg) / schrittlaenge(z.v); if (this.neu || Math.abs(z.weg - p.weg) > 3) p.phase = z.weg / 2.6; p.weg = z.weg;
      let h: Haltung = lauf(z.v, p.phase, this.uhr + p.phase); if (p.m.pos === 'TW' && Math.abs(b.x - z.x) < 38) h = gemischt(lauert(this.uhr), h, weich(1, 3, z.v)); let haelt = false;
      for (const x of a.taten) {
        if (x.art === 'jubel') { if (t > x.t && p.team === x.team) h = jubelt(h, x.id === p.m.id ? 1 : 0, t - x.t); continue; } if (x.id !== p.m.id) continue;
        if (x.art === 'parade') { const e = x.bis - x.t; if (t > x.t && t < x.bis + 3.6) { h = parade(h, t < x.bis ? (t - x.t) / e : 1 + t - x.bis, x.seite, Math.min(1, x.hoch / 1.6)); haelt = x.haelt && t > x.bis - 0.03; } }
        else if (Math.abs(t - x.t) < 0.6) h = x.art === 'kopfball' ? kopfball(h, t - x.t) : schuss(h, t - x.t, x.wucht);
      }
      p.f.setze(z.x, z.z, z.blick, h); if (haelt) { const l = p.f.ort(7, new Vector3(), 0.04, -0.1, 0), r = p.f.ort(10, new Vector3(), -0.04, -0.1, 0); b.copy(l).add(r).multiplyScalar(0.5); b.y = Math.max(0.112, b.y); }
      const d = Math.hypot(z.x - bl[0], z.z - bl[1]); if (d < weit) { weit = d; naechster = p; }
    }
    this.fuehrt = naechster && weit < 1.7 ? naechster.m.name : this.zeit < 0.1 ? '' : this.fuehrt; const roll = b.clone().sub(alt); if (roll.length() < 3 && roll.length() > 1e-5) this.ball.rotateOnWorldAxis(new Vector3(roll.z, 0, -roll.x).normalize(), Math.min(1.2, roll.length() / 0.112));
    const held = jubel && t > jubel.t + 0.7 ? this.leute.get(jubel.id) : null, q = new Vector3(), o = new Vector3(), seite = Math.sign(a.ball[(a.bilder - 1) * 3]) || 1;
    if (this.jubelnah !== !!held) { this.jubelnah = !!held; this.neu = true; } if (held) this.fuehrt = held.m.name;
    if (held) { // Nach dem Tor bleibt die Kamera beim Schützen.
      const g = held.f.gruppe, w = g.rotation.y; q.set(g.position.x, 1.35, g.position.z); o.set(q.x + Math.sin(w + 0.35) * (hoch ? 6.4 : 4.6), 1.6, q.z + Math.cos(w + 0.35) * (hoch ? 6.4 : 4.6)); this.blicke(o, q, 34, dt, 12); }
    else if (this.blick === 'tv') { q.set(bl[0] * 0.95, 0, bl[1] * 0.72 + (hoch ? 5 : 1)); o.set(q.x * 0.86, 17, 50); this.blicke(o, q, hoch ? 33 : 20, dt, 3.2); }
    else if (this.blick === 'tor') { q.set(bl[0] * 0.5 + seite * 24, 0.6, bl[1] * 0.6); o.set(seite * 63, 6.4, bl[1] * -0.12 + 2); this.blicke(o, q, hoch ? 40 : 28, dt, 5); }
    else { q.set(bl[0], 1.0, bl[1]); o.set(bl[0] - seite * 7.5, 3.1, bl[1] + 5.5); this.blicke(o, q, hoch ? 44 : 34, dt, 4.5); }
  }
  private einlauf(dt: number, hoch: boolean) {
    const LANG = 13, t = this.zeit % LANG; if (this.zeit - dt < 0 || t < dt) this.neu = true; const v = 1.32, vorn = -39.2 + t * v, reihe = [0, 0];
    for (const p of this.leute.values()) { const n = reihe[p.team]++, z = vorn - n * 1.75 - p.team * 0.8, x = (p.team ? 0.46 : -0.42) * (1 + n * 0.05); const h = lauf(v, t * v / schrittlaenge(v) + (n * 0.37 + p.team * 0.5), this.uhr + n); h[7] += Math.sin(this.uhr * 0.6 + n * 2.1) * 9; h[6] += 2; p.f.setze(x, z, 0, h); p.f.gruppe.visible = z > -50; }
    const w = Math.sin(this.uhr * 0.22) * 0.22 + 0.1, d = hoch ? 5.0 : 3.6, q = new Vector3(0, hoch ? 1.18 : 1.32, vorn - 0.5); this.blicke(new Vector3(Math.sin(w) * d, 1.45, vorn + Math.cos(w) * d), q, hoch ? 36 : 28, dt, 20);
  }
  private einzeln(hoch: boolean) {
    const p = this.leute.get(this.wer); if (!p) return; const h = lauf(0, 0, this.uhr); h[10] = h[15] = 13; h[20] = h[24] = 6; h[12] = h[17] = 16; p.f.setze(0, -24, this.dreh, h);
    const g = p.f.hoehe, y = this.abstand * (1.665 * g - 0.02) + (1 - this.abstand) * 0.9 * g, d = this.abstand * (hoch ? 2.0 : 1.5) + (1 - this.abstand) * (hoch ? 6.1 : 5.4); this.blicke(new Vector3(0, y + 0.06, -24 + d), new Vector3(0, y, -24), 24, 1, 99);
  }
  stand() { const i = this.r.info; return { aufrufe: i.render.calls, dreiecke: i.render.triangles, texturen: i.memory.textures }; }
}
