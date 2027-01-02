/** Die 3D-Ansicht: Stadion, Figuren, Licht und Kameras. Vor dem Anpfiff laufen die Mannschaften ein, danach folgt sie dem Spiel. */
import { ACESFilmicToneMapping, Color, DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, Texture, Vector3, WebGLRenderer, type Material } from 'three';
import type { Spielbild } from '../ansichten.ts';
import { trikots } from '../ui/farben.ts';
import { leererZustand, lies, Verfilmung, type Aufnahme } from './aufnahme.ts';
import { merkmale, type Trikot } from './aussehen.ts';
import { angepasst, einwurf, faellt, finte, gemischt, gerempelt, graetscht, jubelt, kopfball, lauert, lauf, nimmtAn, parade, schrittlaenge, schuss, verletzt, weich, zuspiel, type Haltung } from './bewegung.ts';
import { Figur3D } from './figur.ts';
import { balltextur, baueStadion, type Stadion } from './stadion.ts';

export type Blick = 'tv' | 'nah' | 'tor';
type Mann = Spielbild['teams'][0]['elf'][0];
export interface Spieler { f: Figur3D; m: Mann; team: 0 | 1; phase: number; weg: number; /** Zuletzt gezeigter Ort und Versatz am Beginn einer neuen Szene, der schnell verschwindet */ ort: [number, number, number] | null; /** Wie schnell sich der Körper dreht, weich gemittelt */ dreht: number; versatz: [number, number, number] }
const hell = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150; }, nachname = (n: string) => n.split(' ').at(-1)!, winkel = (d: number) => d - Math.round(d / 2 / Math.PI) * 2 * Math.PI;
const TORWART = ['#e2683c', '#58b368'];
/** Was über dem Bild stehen soll */
export interface Anzeige { name: string; text: string; var: boolean; karte: 'gelb' | 'rot' | null }

export class Szene3D {
  protected r: WebGLRenderer; protected s = new Scene(); protected k = new PerspectiveCamera(30, 1, 0.1, 420); protected sonne = new DirectionalLight('#fff4e2', 3.1); protected stadion: Stadion; protected ball: Mesh; protected abseits: Mesh; protected leute = new Map<string, Spieler>(); protected farben: [string, string];
  private film = new Verfilmung(); protected a: Aufnahme | null = null; private einlaufen = false; protected uhr = 0; protected zeit = 0; /** Zuletzt gezeigtes Bild der Aufnahme */ protected bild = -1; protected blick: Blick = 'tv'; protected ziel = new Vector3(); protected ort = new Vector3(); protected neu = true; protected seite = 1; private jubelnah = false; private z = leererZustand(); protected wartet: { m: Mann; team: 0 | 1; jacke: boolean }[] = [];
  anzeige: Anzeige = { name: '', text: '', var: false, karte: null };
  constructor(leinwand: HTMLCanvasElement, b: { teams: { farbe: string }[] }, sparsam = false) {
    this.farben = trikots(b.teams[0].farbe, b.teams[1].farbe); this.r = new WebGLRenderer({ canvas: leinwand, antialias: !sparsam, powerPreference: sparsam ? 'default' : 'high-performance' }); this.r.toneMapping = ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap;
    this.s.background = new Color('#07080c'); this.s.fog = new Fog('#0b0d12', 90, 330);
    this.s.add(new HemisphereLight('#c9d8f2', '#48603c', 1.25)); const l = this.sonne; l.castShadow = true; l.shadow.mapSize.setScalar(sparsam ? 1024 : 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; this.s.add(l, l.target);
    const gegen = new DirectionalLight('#cfdcf5', 1.0); gegen.position.set(-30, 26, -60); const warm = new DirectionalLight('#ffe2b8', 0.75); warm.position.set(-60, 20, 30); this.s.add(gegen, warm);
    this.stadion = baueStadion(this.farben); this.ball = new Mesh(new SphereGeometry(0.112, 24, 16), new MeshStandardMaterial({ map: balltextur(), roughness: 0.4 })); this.ball.castShadow = true;
    this.abseits = new Mesh(new PlaneGeometry(0.14, 68), new MeshBasicMaterial({ color: '#e3bd72', transparent: true, opacity: 0.85, depthWrite: false })); this.abseits.rotation.x = -Math.PI / 2; this.abseits.position.y = 0.012; this.abseits.renderOrder = 2; this.abseits.visible = false; this.s.add(this.stadion.gruppe, this.ball, this.abseits);
  }
  protected figur(m: Mann, team: 0 | 1, jacke: boolean) {
    const f = this.farben, tw = m.pos === 'TW', haupt = tw && !jacke ? TORWART[team] : f[team], licht = hell(haupt);
    const t: Trikot = { haupt, zweit: licht ? '#1b2436' : '#f3f3f1', hose: tw ? '#1c1f24' : licht ? '#f3f3f1' : haupt, stutzen: tw ? haupt : f[team], schrift: licht ? '#1b2436' : '#ffffff', nr: m.nr ?? null, name: nachname(m.name), jacke, handschuh: tw && !jacke ? '#eef0ee' : undefined };
    if (jacke && tw) { t.hose = '#1c1f24'; t.stutzen = TORWART[team]; } const x = new Figur3D(merkmale(m.id, m.cm, m.aussehen), t, !!m.aussehen); x.gruppe.visible = false; this.s.add(x.gruppe);
    this.leute.set(m.id, { f: x, m, team, phase: (m.nr ?? 5) * 0.37 % 1, weg: NaN, ort: null, dreht: 0, versatz: [0, 0, 0] });
  }
  /** Übernimmt den nächsten Stand des Spiels und liefert den neuen Film, falls es einen gibt. Fehlende Figuren baut `baue` nach und nach. */
  setze(b: Spielbild): Aufnahme | null {
    const a = this.film.naechster(b), einlauf = b.schritt === 0; if (einlauf !== this.einlaufen || !this.leute.size && !this.wartet.length) { for (const p of this.leute.values()) p.f.weg(); this.leute.clear(); this.einlaufen = einlauf; this.neu = true; }
    if (a) { if (!a.schnitt && !a.schnitte.includes(0)) for (const p of this.leute.values()) { const s = a.spuren.get(p.m.id); if (p.ort && s && lies(s, 0, this.z)) p.versatz = [p.ort[0] - this.z.x, p.ort[1] - this.z.z, winkel(p.ort[2] - this.z.blick)]; } else { this.neu = true; for (const p of this.leute.values()) p.versatz = [0, 0, 0]; } this.a = a; this.zeit = 0; this.bild = -1; }
    const da = new Set<string>(); this.wartet = []; for (const team of [0, 1] as const) for (const m of b.teams[team].elf) { da.add(m.id); const p = this.leute.get(m.id); if (p) p.m = m; else this.wartet.push({ m, team, jacke: einlauf }); }
    for (const [id, p] of this.leute) if (!da.has(id) && !this.a?.spuren.has(id)) { p.f.weg(); this.leute.delete(id); }
    // Wer eigene Merkmale hat, führt seine Mannschaft beim Einlauf an.
    if (einlauf) this.wartet.sort((x, y) => Number(!!y.m.aussehen) - Number(!!x.m.aussehen)); return a;
  }
  /** Baut eine fehlende Figur. Liefert, wie viele noch fehlen. */
  baue() { const x = this.wartet.shift(); if (x) this.figur(x.m, x.team, x.jacke); return this.wartet.length; }
  get fehlt() { return this.wartet.length; }
  kamera(b: Blick) { this.blick = b; this.neu = true; }
  get laeuft() { return this.einlaufen || !!this.a && this.zeit < this.a.dauer + 0.4; }
  groesse(b: number, h: number, dichte: number) { this.r.setPixelRatio(dichte); this.r.setSize(b, h, false); this.k.aspect = b / h; this.k.updateProjectionMatrix(); this.neu = true; }
  /** Springt ans Ende der Szene, für Nutzer, die weniger Bewegung eingestellt haben. */
  ende() { if (this.a) this.zeit = this.a.dauer; this.neu = true; }

  /** Rechnet `dt` Sekunden weiter und zeichnet. */
  zeichne(dt: number) {
    this.uhr += dt; this.zeit += dt; this.stadion.uhr.value = this.uhr; const hoch = this.k.aspect < 1; this.stadion.einlauf.visible = this.einlaufen; this.ball.visible = !this.einlaufen; if (this.einlaufen) this.einlauf(dt, hoch); else this.spiel(dt, hoch); this.neu = false;
    const z = this.ziel, w = !this.einlaufen && this.blick === 'tv' ? 34 : 10, c = this.sonne.shadow.camera; if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.near = 1; c.far = 140; c.updateProjectionMatrix(); } this.sonne.target.position.set(z.x, 0, z.z); this.sonne.position.set(z.x + 22, 44, z.z + 34);
    // Fein ausgearbeitet werden nur die nächsten vier Figuren, wenn sie groß genug im Bild sind.
    [...this.leute.values()].map(p => ({ p, d: p.f.gruppe.position.distanceTo(this.k.position) * Math.tan(this.k.fov * Math.PI / 360) })).sort((x, y) => x.d - y.d).forEach(({ p, d }, i) => p.f.stufe(i < 4 && d < 2.2 ? 'nah' : 'fern'));
    this.r.render(this.s, this.k);
  }
  protected blicke(ort: Vector3, ziel: Vector3, fov: number, dt: number, traege: number) { const e = this.neu ? 1 : 1 - Math.exp(-dt * traege); this.ort.lerp(ort, e); this.ziel.lerp(ziel, e); this.k.position.copy(this.ort); this.k.lookAt(this.ziel); if (Math.abs(this.k.fov - fov) > 0.01) { this.k.fov += (fov - this.k.fov) * e; this.k.updateProjectionMatrix(); } }

  protected spiel(dt: number, hoch: boolean) {
    const a = this.a; if (!a) return; const t = Math.min(this.zeit, a.dauer), steht = this.zeit > a.dauer, jubel = a.taten.find(x => x.art === 'jubel') as Extract<Aufnahme['taten'][0], { art: 'jubel' }> | undefined, n = Math.min(a.bilder - 1, t * 30), i = Math.floor(n), j = a.schnitte.includes(i + 1) ? i : Math.min(a.bilder - 1, i + 1), u = n - i, bl = [0, 1, 2].map(q => a.ball[i * 3 + q] + (a.ball[j * 3 + q] - a.ball[i * 3 + q]) * u), b = this.ball.position, alt = b.clone(); if (this.bild !== i) { const vor = this.bild; if (a.schnitte.some(x => x > vor && x <= i)) { this.neu = true; for (const p of this.leute.values()) { p.versatz = [0, 0, 0]; p.ort = null; } } this.bild = i; } b.set(bl[0], bl[2] + 0.112, bl[1]);
    let naechster: Spieler | null = null, weit = 9; const jubelt0 = jubel ? weich(jubel.t - 0.4, jubel.t + 0.5, t) * (jubel.team ? 0.3 : 1) : 0; this.stadion.jubel.value += (jubelt0 - this.stadion.jubel.value) * (1 - Math.exp(-dt * 3)); const rest = Math.exp(-dt * 7);
    for (const p of this.leute.values()) {
      const sp = a.spuren.get(p.m.id), z = this.z; p.f.gruppe.visible = !!sp && lies(sp, t, z, a.schnitte); if (!p.f.gruppe.visible) { p.ort = null; continue; }
      if (p.versatz.some(Boolean)) { p.versatz = p.versatz.map(q => Math.abs(q) < 0.002 ? 0 : q * rest) as Spieler['versatz']; z.x += p.versatz[0]; z.z += p.versatz[1]; z.blick += p.versatz[2]; } if (steht) { const r = Math.max(0, 1 - (this.zeit - a.dauer) * 3); z.v *= r; z.vor *= r; z.seite *= r; } if (dt > 0) p.dreht += ((p.ort ? Math.min(6, Math.abs(winkel(z.blick - p.ort[2])) / dt) : 0) - p.dreht) * Math.min(1, dt * 10); p.ort = [z.x, z.z, z.blick];
      p.phase += Number.isNaN(p.weg) || Math.abs(z.weg - p.weg) > 3 ? 0 : (z.weg - p.weg) / schrittlaenge(z.v); p.weg = z.weg;
      // Wer sich im Stand dreht, tritt dabei um, statt sich auf der Stelle zu drehen wie ein Kreisel.
      const tritt = Math.min(1.1, p.dreht * 0.3); if (z.v < tritt) { p.phase += (tritt - z.v) * dt / schrittlaenge(tritt); z.v = tritt; }
      let h: Haltung = lauf(z.v, p.phase, this.uhr + p.phase), haelt = 0; if (p.m.pos === 'TW' && Math.abs(b.x - z.x) < 38) h = gemischt(lauert(this.uhr), h, weich(1, 3, z.v)); h = angepasst(h, z.quer * weich(0.5, 1.6, z.v), z.vor, z.seite, z.tief);
      for (const x of a.taten) {
        if (x.art === 'jubel') { if (t > x.t && p.team === x.team) h = jubelt(h, x.id === p.m.id ? 1 : 0, t - x.t); continue; } if (x.id !== p.m.id) continue;
        if (x.art === 'parade') { const e = x.bis - x.t; if (t > x.t && t < x.bis + 3.6) { h = parade(h, t < x.bis ? (t - x.t) / e : 1 + t - x.bis, x.seite, Math.min(1, x.hoch / 1.6)); if (x.haelt && t > x.bis - 0.03 && Math.hypot(bl[0] - z.x, bl[1] - z.z) < 3) haelt = 1; } }
        else if (x.art === 'liegt') { if (t >= x.t && t < x.bis + 0.4) h = verletzt(h, t - x.t, x.bis - t); }
        else if (x.art === 'einwurf') { if (t > x.t - 1 && t < x.t + 0.6) { h = einwurf(h, t - x.t); if (t < x.t) haelt = 2; } }
        else if ((x.art === 'schuss' || x.art === 'pass' || x.art === 'kopfball') && Math.abs(t - x.t) < 0.6) h = x.art === 'kopfball' ? kopfball(h, t - x.t) : x.fuss === 'spann' ? schuss(h, t - x.t, x.wucht) : zuspiel(h, t - x.t, x.fuss === 'aussen');
        else if (x.art === 'annahme') { if (Math.abs(t - x.t) < 0.4) h = nimmtAn(h, t - x.t, x.hoch); } else if (x.art === 'rempler') { if (t > x.t - 0.04 && t < x.t + 0.6) h = gerempelt(h, t - x.t, x.seite, x.wucht); }
        else if (x.art === 'trick' && t > x.t && t < x.bis) {
          const w = (t - x.t) / (x.bis - x.t), auf = Math.sin(w * Math.PI), vx = Math.sin(z.blick), vz = Math.cos(z.blick); h = finte(h, x.typ, w, x.bis - x.t > 0.9 ? 2 : 1);
          // Der Ball folgt der Finte: Er wird zurückgezogen, bei der Drehung mitgenommen oder bleibt eng am Fuß.
          if (x.typ === 'zieher') { b.x -= vx * auf * 0.55; b.z -= vz * auf * 0.55; } else if (x.typ === 'roulette') { const d = w * w * (3 - 2 * w) * Math.PI * 2; z.blick += d; b.x = z.x + Math.sin(z.blick) * 0.55 * auf + (b.x - z.x) * (1 - auf); b.z = z.z + Math.cos(z.blick) * 0.55 * auf + (b.z - z.z) * (1 - auf); } else { b.x += (z.x + vx * 0.5 - b.x) * auf * 0.7; b.z += (z.z + vz * 0.5 - b.z) * auf * 0.7; }
        } else if (x.art === 'graetsche' && t > x.t && t < x.bis) h = graetscht(h, (t - x.t) / (x.bis - x.t)); else if (x.art === 'faellt' && t > x.t && t < x.bis) h = faellt(h, (t - x.t) / (x.bis - x.t));
      }
      // Spielmacher schauen sich ständig um, auch ohne Ball.
      if (p.m.kombi > 0.6 && z.v < 6) h[7] += Math.sin(this.uhr * 1.9 + p.phase * 6 + p.team) * 30 * (p.m.kombi - 0.4);
      p.f.setze(z.x, z.z, z.blick, h); if (haelt) { const l = p.f.ort(7, new Vector3(), 0.04, -0.1, 0), r = p.f.ort(10, new Vector3(), -0.04, -0.1, 0); b.copy(l).add(r).multiplyScalar(0.5); b.y = Math.max(0.112, b.y); }
      const d = Math.hypot(z.x - bl[0], z.z - bl[1]);
      // Der Ball steckt nie im Körper, er liegt mindestens eine Fußlänge davor.
      if (!haelt && d < 0.34 && bl[2] < 0.3) { const w = (0.34 - d); b.x += Math.sin(z.blick) * w; b.z += Math.cos(z.blick) * w; }
      if (d < weit) { weit = d; naechster = p; }
    }
    const roll = b.clone().sub(alt); if (roll.length() < 3 && roll.length() > 1e-5) this.ball.rotateOnWorldAxis(new Vector3(roll.z, 0, -roll.x).normalize(), Math.min(1.2, roll.length() / 0.112));
    const l = a.linie; this.abseits.visible = !!l && t >= l.t && t <= l.bis; if (l) this.abseits.position.x = l.x;
    const held = jubel && t > jubel.t + 0.7 ? this.leute.get(jubel.id) : null, text = a.texte.find(x => x.t <= t && t <= x.bis + 0.3), karte = a.taten.find(x => (x.art === 'gelb' || x.art === 'rot') && t >= x.t && t <= x.bis) as { art: 'gelb' | 'rot'; id: string } | undefined, wer = held ?? (karte && this.leute.get(karte.id)) ?? (naechster && weit < 1.7 ? naechster : null);
    this.anzeige = { name: wer?.m.name ?? (weit > 6 ? '' : this.anzeige.name), text: text?.text ?? '', var: !!text?.var, karte: karte?.art ?? null };
    const kern = held ?? (karte && t < a.dauer ? this.leute.get(karte.id) : null) ?? (() => { const x = a.taten.find(y => y.art === 'liegt' && t > y.t + 0.2 && t < y.bis); return x && this.leute.get(x.id); })() ?? null; if (this.jubelnah !== !!kern) { this.jubelnah = !!kern; this.neu = true; } if (Math.abs(bl[0]) > 18 && Math.sign(bl[0]) !== this.seite) { this.seite = Math.sign(bl[0]); if (this.blick !== 'tv') this.neu = true; }
    const q = new Vector3(), o = new Vector3(), s = this.seite;
    if (held) { const g = held.f.gruppe, w = g.rotation.y, d = hoch ? 6.4 : 4.6; q.set(g.position.x, 1.35, g.position.z); o.set(q.x + Math.sin(w + 0.35) * d, 1.6, q.z + Math.cos(w + 0.35) * d); this.blicke(o, q, 34, dt, 12); } // Nach dem Tor bleibt die Kamera beim Schützen.
    else if (kern) { const g = kern.f.gruppe, w = g.rotation.y, d = karte ? (hoch ? 6.4 : 5) : 8.5; q.set(g.position.x, karte ? 1.3 : 0.5, g.position.z); o.set(q.x + Math.sin(w + 0.5) * d, karte ? 1.7 : 3.4, q.z + Math.cos(w + 0.5) * d); this.blicke(o, q, 34, dt, 12); } // Karte oder Verletzung: Schnitt auf den Betroffenen
    else if (this.blick === 'tv') { q.set(bl[0] * 0.95, 0, bl[1] * 0.72 + (hoch ? 2 : 1)); o.set(q.x * 0.86, 17, 50); this.blicke(o, q, hoch ? 33 : 26, dt, 3.2); }
    else if (this.blick === 'tor') { q.set(bl[0] * 0.5 + s * 24, 0.6, bl[1] * 0.6); o.set(s * 63, 6.4, bl[1] * -0.12 + 2); this.blicke(o, q, hoch ? 40 : 28, dt, 5); }
    else { q.set(bl[0], 1.0, bl[1]); o.set(bl[0] - s * 7.5, 3.1, bl[1] + 5.5); this.blicke(o, q, hoch ? 44 : 34, dt, 4.5); }
  }
  private einlauf(dt: number, hoch: boolean) {
    const LANG = 13, t = this.uhr % LANG; if (t < dt) this.neu = true; const v = 1.32, vorn = -39.2 + t * v, reihe = [0, 0];
    for (const p of this.leute.values()) { const n = reihe[p.team]++, z = vorn - n * 1.75 - p.team * 0.8, x = (p.team ? 0.46 : -0.42) * (1 + n * 0.05); const h = lauf(v, t * v / schrittlaenge(v) + (n * 0.37 + p.team * 0.5), this.uhr + n); h[7] += Math.sin(this.uhr * 0.6 + n * 2.1) * 9; h[6] += 2; p.f.setze(x, z, 0, h); p.f.gruppe.visible = z > -50; }
    const w = Math.sin(this.uhr * 0.22) * 0.22 + 0.1, d = hoch ? 5.0 : 3.6; this.anzeige = { name: '', text: '', var: false, karte: null }; this.blicke(new Vector3(Math.sin(w) * d, 1.45, vorn + Math.cos(w) * d), new Vector3(0, hoch ? 1.18 : 1.32, vorn - 0.5), hoch ? 36 : 28, dt, 20);
  }
  stand() { const i = this.r.info; return { aufrufe: i.render.calls, dreiecke: i.render.triangles, texturen: i.memory.textures }; }
  /** Gibt den Grafikspeicher frei. iPhones erlauben nur wenige 3D-Flächen gleichzeitig. */
  weg() {
    for (const p of this.leute.values()) p.f.weg(); this.leute.clear();
    this.s.traverse(o => { const m = o as Mesh; m.geometry?.dispose(); for (const x of ([] as Material[]).concat(m.material ?? [])) { for (const t of Object.values(x)) if (t instanceof Texture) t.dispose(); x.dispose(); } }); this.r.dispose(); this.r.forceContextLoss();
  }
}
