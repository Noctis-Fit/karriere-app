/** Fotostudio der Netzwerke: stellt Spieler als 3D-Figuren in eine Kulisse und zeichnet das Bild in eine gewöhnliche Zeichenfläche. */
import { ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer, type Material, type Object3D } from 'three';
import type { Aussehen, Motiv } from '../kern/typen.ts';
import { streuwert } from '../kern/zufall.ts';
import { merkmale, type Trikot } from './aussehen.ts';
import { Figur3D } from './figur.ts';
import { hemdchen, himmelskugel, KNOCHEN_KOPF, kopfteil, KULISSEN, type Kleid, type Kulisse, type Licht } from './kulissen.ts';
import { baueStadion, type Stadion } from './stadion.ts';

/** `jacke`: Trainer und Mitarbeiter, sie tragen kein Trikot */
export interface Person { id: string; name: string; nr: number | null; cm: number | null; aussehen?: Aussehen; tw?: boolean; jacke?: boolean }
/** Was fotografiert wird */
export interface Aufnahme { motiv: Motiv; farbe: string; saat: number; leute: Person[]; /** Wer in einer Talkshow gerade spricht. Ohne Angabe zeigt die Kamera alle, -1 heißt: jemand außerhalb des Bildes */ sprecher?: number }
const hell = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150; }, nachname = (n: string) => n.split(' ').at(-1)!;
const SOMMER = [['#f4f1ea', '#5ea6b8', '#e78f6b'], ['#2f7f8c', '#f3d9a0', '#f7f4ec'], ['#e8795a', '#fbe7c6', '#3b6f74'], ['#f0c65a', '#ffffff', '#3f8a68'], ['#33506e', '#f2b6a0', '#ffffff']], ALLTAG = ['#e9e5dc', '#23272e', '#6d7f6a', '#8c4a3c', '#3c5876', '#b99a6b', '#55585f'], HOSEN = ['#2c3a52', '#1f2125', '#b7a27f', '#4a4f57'];
/** Sakko, Hemd, Krawatte. Gleiche Farbe von Hemd und Krawatte heißt: ohne Krawatte */
const SAKKO = [['#1f2a40', '#f1f1ee', '#f1f1ee'], ['#2a2c31', '#dfe6ee', '#7c2d2a'], ['#39424f', '#f1f1ee', '#22314e'], ['#20231f', '#c9d3dc', '#c9d3dc'], ['#4a3a30', '#efe9dd', '#efe9dd'], ['#23324a', '#f1f1ee', '#a7793a'], ['#33363c', '#8d9299', '#8d9299']];
const LICHT: Record<Licht, { himmel: [string, string, number]; sonne: [string, number, [number, number, number]]; gegen: [string, number]; hell: number }> = {
  tag: { himmel: ['#cfe6ff', '#b9a27a', 1.5], sonne: ['#fff1d6', 3.3, [5, 9, 7]], gegen: ['#bcd9ff', 0.7], hell: 1.22 }, abend: { himmel: ['#c9bfe0', '#8d6f4e', 1.15], sonne: ['#ffc58a', 3.2, [-7, 5, 6]], gegen: ['#8fb2ff', 0.8], hell: 1.25 },
  innen: { himmel: ['#fff2df', '#6d5a48', 1.45], sonne: ['#ffe6c4', 2.2, [2.5, 5, 5]], gegen: ['#a9c4ff', 0.5], hell: 1.2 }, nacht: { himmel: ['#5a6c9c', '#2a2430', 0.9], sonne: ['#dfe6ff', 2.1, [1.5, 2.6, 6]], gegen: ['#ff9d6b', 1.6], hell: 1.4 }, flutlicht: { himmel: ['#c9d8f2', '#48603c', 1.25], sonne: ['#fff4e2', 3.0, [6, 11, 8]], gegen: ['#cfdcf5', 1.3], hell: 1.1 },
};
function trikot(p: Person, k: Kleid, farbe: string, tw: boolean, wahl: number): Trikot {
  const s = Math.abs(streuwert(`${p.id}/${wahl}`)), licht = hell(farbe), leer = { stutzen: '#ffffff', nr: null, name: '' };
  if (p.jacke && (k.art === 'trikot' || k.art === 'sport')) return { ...leer, haupt: farbe, zweit: '#f3f3f1', hose: '#1c1f24', stutzen: '#1c1f24', schrift: '#ffffff', jacke: true };
  switch (k.art) {
    case 'sommer': { const [a, b, c] = SOMMER[s % 5]; return { ...leer, haupt: a, zweit: b, schrift: c, hose: SOMMER[(s + 2) % 5][0] === a ? b : SOMMER[(s + 1) % 5][0], freizeit: { muster: s % 3 ? 'blumen' : 'streifen' } }; }
    case 'freizeit': return { ...leer, haupt: ALLTAG[s % 7], zweit: s % 4 ? ALLTAG[s % 7] : '#efece6', schrift: '#ffffff', hose: HOSEN[s % 4], freizeit: { muster: s % 4 ? 'uni' : 'streifen' } };
    case 'hoodie': return { ...leer, haupt: ALLTAG[(s + 3) % 7], zweit: hell(ALLTAG[(s + 3) % 7]) ? '#55585f' : '#efece6', schrift: '#ffffff', hose: HOSEN[(s + 1) % 4], jacke: true, freizeit: { muster: 'pulli', lang: true } };
    case 'sakko': { const [a, b, c] = SAKKO[s % SAKKO.length]; return { ...leer, haupt: a, zweit: b, schrift: c, hose: '#1b1e25', jacke: true, freizeit: { muster: 'sakko', lang: true } }; }
    case 'winter': return { ...leer, haupt: ['#c94f3d', '#2f6f8f', '#d9a43b', '#3f6b55', '#2b3140'][s % 5], zweit: '#1d2024', schrift: '#ffffff', hose: '#22262d', jacke: true, freizeit: { muster: 'pulli', lang: true } };
    case 'sport': return { ...leer, haupt: farbe, zweit: licht ? '#1b2436' : '#f3f3f1', schrift: '#ffffff', hose: '#1c1f24', stutzen: '#f3f3f1' };
    case 'jacke': return { ...leer, haupt: farbe, zweit: '#f3f3f1', hose: '#1c1f24', schrift: '#ffffff', jacke: true };
    default: { const f = tw ? '#58b368' : farbe, l = hell(f); return { haupt: f, zweit: l ? '#1b2436' : '#f3f3f1', hose: tw ? '#1c1f24' : l ? '#f3f3f1' : f, stutzen: f, schrift: l ? '#1b2436' : '#ffffff', nr: p.nr, name: nachname(p.name), handschuh: tw ? '#eef0ee' : undefined }; }
  }
}
function entsorge(o: Object3D) { o.traverse(x => { const m = x as Mesh; m.geometry?.dispose(); for (const s of ([] as Material[]).concat(m.material ?? [])) { for (const t of Object.values(s)) if (t instanceof Texture) t.dispose(); s.dispose(); } }); }
/** Merkt sich die zuletzt gebrauchten Teile und räumt ältere weg. */
class Vorrat<T> { private m = new Map<string, T>(); constructor(private platz: number, private weg: (x: T) => void) {} hole(k: string, baue: () => T) { let x = this.m.get(k); if (x !== undefined) this.m.delete(k); else x = baue(); this.m.set(k, x); while (this.m.size > this.platz) { const [a, b] = this.m.entries().next().value!; this.m.delete(a); this.weg(b); } return x; } leere() { for (const x of this.m.values()) this.weg(x); this.m.clear(); } }

const MAX = 1600, /** Diese Studios sehen immer gleich aus, nur die Runde ist verschieden groß. */ SITZUNG = new Set<Motiv>(['talk', 'show', 'presse']);
export class Studio {
  private r: WebGLRenderer; private s = new Scene(); private k = new PerspectiveCamera(30, 1, 0.05, 420); private flaeche = document.createElement('canvas'); private oben = new HemisphereLight(); private sonne = new DirectionalLight(); private gegen = new DirectionalLight(); private v = new Vector3(); private b = 0; private h = 0; private stadien = new Vorrat<Stadion>(2, x => entsorge(x.gruppe)); private tot = false;
  private figuren = new Vorrat<Figur3D>(9, f => f.weg()); private sets = new Vorrat<{ k: Kulisse; himmel: Mesh | null }>(5, x => { entsorge(x.k.gruppe); if (x.himmel) entsorge(x.himmel); });
  constructor() {
    this.r = new WebGLRenderer({ canvas: this.flaeche, antialias: true }); this.r.setPixelRatio(1); this.r.toneMapping = ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = PCFShadowMap; this.sonne.castShadow = true; this.sonne.shadow.mapSize.setScalar(1024); this.sonne.shadow.bias = -0.0004; this.sonne.shadow.normalBias = 0.02;
    const c = this.sonne.shadow.camera; c.left = c.bottom = -4.5; c.right = c.top = 4.5; c.near = 0.5; c.far = 40; this.flaeche.addEventListener('webglcontextlost', () => { this.tot = true; });
  }
  get verloren() { return this.tot; }
  static kann = (m: Motiv) => !!KULISSEN[m];
  /** Zeichnet die Aufnahme zur Zeit `t`; ohne `t` das Standbild. */
  zeichne(ziel: CanvasRenderingContext2D, breite: number, hoehe: number, a: Aufnahme, t?: number) {
    const m = Math.min(1, MAX / Math.max(breite, hoehe)), b = Math.max(2, Math.round(breite * m)), h = Math.max(2, Math.round(hoehe * m)), stil = SITZUNG.has(a.motiv) ? `${a.motiv}/${a.farbe}/${a.leute.length}` : `${a.motiv}/${a.farbe}/${a.saat % 2310}/${Math.min(4, a.leute.length)}`;
    const { k, himmel } = this.sets.hole(stil, () => { const x = KULISSEN[a.motiv]!({ farbe: a.farbe, saat: a.saat % 2310, menge: a.leute.length }); if (a.motiv === 'trikot') { const p = a.leute[0], n = x.gruppe.getObjectByName('hemd'); n?.add(hemdchen(a.farbe, hell(a.farbe) ? '#1b2436' : '#ffffff', nachname(p.name), p.nr)); } return { k: x, himmel: x.himmel ? himmelskugel(x.himmel) : null }; });
    const zeit = t ?? k.bild, s = this.s; s.clear(); const L = LICHT[k.licht]; this.oben.color.set(L.himmel[0]); this.oben.groundColor.set(L.himmel[1]); this.oben.intensity = L.himmel[2]; this.sonne.color.set(L.sonne[0]); this.sonne.intensity = L.sonne[1]; this.gegen.color.set(L.gegen[0]); this.gegen.intensity = L.gegen[1]; this.r.toneMappingExposure = L.hell; s.background = new Color('#07080c');
    s.add(k.gruppe, this.oben, this.sonne, this.sonne.target, this.gegen); if (himmel) s.add(himmel);
    if (k.stadion) { const x = this.stadien.hole(a.farbe, () => { const n = baueStadion([a.farbe, '#d9d9d4']); n.einlauf.visible = false; return n; }); s.add(x.gruppe); x.uhr.value = zeit; x.jubel.value = a.motiv === 'tor' && zeit % 5 < 1.9 ? 0 : 0.8; }
    // Figuren: Sind es weniger Leute als Plätze, bleibt der Platz leer.
    const auf = k.spiel(zeit, a.sprecher).slice(0, Math.max(1, a.leute.length)), da: Figur3D[] = []; auf.forEach((q, i) => {
      const p = a.leute[i % a.leute.length], kl = k.kleid(i), tw = !!p.tw || (k.torwart === true && i === 1), f = this.figuren.hole(`${p.id}/${JSON.stringify(kl)}/${tw}/${kl.art === 'trikot' || kl.art === 'sport' || kl.art === 'jacke' ? a.farbe : a.saat % 4}`, () => { const x = new Figur3D(merkmale(p.id, p.cm, p.aussehen), trikot(p, kl, a.farbe, tw, a.saat % 4), true); if (kl.brille || kl.muetze || kl.kappe) { const z = kopfteil(kl, Math.abs(streuwert(p.id))), kopf = x.knochen[KNOCHEN_KOPF].children.find(c => (c as Mesh).isMesh)!; z.position.copy(kopf.position); z.scale.copy(kopf.scale); x.knochen[KNOCHEN_KOPF].add(z); } x.stufe('nah'); return x; });
      f.setze(q.x, q.z, q.blick, q.h); s.add(f.gruppe); da.push(f);
    });
    k.danach?.(zeit, (i, kn, x, y, z) => (da[i] ?? da[0]).ort(kn, this.v, x, y, z));
    const c = k.kamera(zeit, a.sprecher), seite = b / h, kam = this.k; kam.position.set(...c.ort); kam.lookAt(...c.ziel); kam.aspect = seite; kam.fov = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * Math.max(1, (1 / seite) ** 0.55)) * 180 / Math.PI; kam.updateProjectionMatrix();
    const [x, y, z] = L.sonne[2]; this.sonne.target.position.set(c.ziel[0], 0, c.ziel[2]); this.sonne.position.set(c.ziel[0] + x, y, c.ziel[2] + z); this.gegen.position.set(-x, 5, -8);
    if (b > this.b || h > this.h) { this.b = Math.max(b, this.b); this.h = Math.max(h, this.h); this.r.setSize(this.b, this.h, false); }
    this.r.setScissorTest(true); this.r.setViewport(0, 0, b, h); this.r.setScissor(0, 0, b, h); this.r.render(s, kam); ziel.drawImage(this.flaeche, 0, this.h - h, b, h, 0, 0, breite, hoehe);
    // Leichter Randabfall wie bei einem Objektiv
    const g = ziel.createRadialGradient(breite / 2, hoehe / 2, Math.min(breite, hoehe) * 0.35, breite / 2, hoehe / 2, Math.hypot(breite, hoehe) * 0.56); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); ziel.fillStyle = g; ziel.fillRect(0, 0, breite, hoehe);
    if (this.tot) throw new Error('Der Grafikspeicher ist weg.');
  }
  /** Gibt den Grafikspeicher frei. */
  weg() { this.s.clear(); this.figuren.leere(); this.sets.leere(); this.stadien.leere(); this.tot = true; this.r.dispose(); this.r.forceContextLoss(); }
}
