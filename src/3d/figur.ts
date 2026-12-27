/** Eine Spielfigur: gemeinsame Körperform, eigene Texturen, eigener Kopf, 17 Knochen. */
import { Bone, Group, Matrix4, Mesh, MeshStandardMaterial, ShaderChunk, Skeleton, SkinnedMesh, Vector3, type Texture } from 'three';
import { kopftextur, trikottextur, type Merkmale, type Trikot } from './aussehen.ts';
import { LEN, type Haltung } from './bewegung.ts';
import { koerperform, KOPF, kopfform, type Stufe } from './modell.ts';

const A = [0.5, -0.8660254], S = [0.175, 1.425, -0.008], arm = (t: number, s: number): [number, number, number] => [s * (S[0] + A[0] * t), S[1] + A[1] * t, S[2]];
/** Gelenke in der Grundfigur und ihr jeweiliger Elternknochen */
const GELENKE: [[number, number, number], number][] = [[[0, 0.95, 0], -1], [[0, 1.06, 0], 0], [[0, 1.22, 0], 1], [[0, 1.48, -0.015], 2], [[0, 1.56, -0.01], 3],
  ...[1, -1].flatMap((s, i): [[number, number, number], number][] => [[arm(0, s), 2], [arm(0.29, s), 5 + i * 3], [arm(0.55, s), 6 + i * 3]]), ...[1, -1].flatMap((s, i): [[number, number, number], number][] => [[[s * 0.09, 0.9, 0], 0], [[s * 0.102, 0.51, 0.004], 11 + i * 3], [[s * 0.105, 0.09, -0.006], 12 + i * 3]])];
/** Punkte, die den Boden berühren können: Knochen, Lage dazu, Dicke */
const BODEN: [number, Vector3, number][] = [...[13, 16].flatMap((b): [number, Vector3, number][] => [[b, new Vector3(0, -0.084, -0.06), 0], [b, new Vector3(0, -0.084, 0.18), 0]]), [12, new Vector3(), 0.055], [15, new Vector3(), 0.055], [11, new Vector3(), 0.11], [14, new Vector3(), 0.11], [5, new Vector3(), 0.065], [8, new Vector3(), 0.065], [6, new Vector3(), 0.045], [9, new Vector3(), 0.045], [7, new Vector3(), 0.03], [10, new Vector3(), 0.03], [4, new Vector3(0, 0.1, 0.02), 0.1]];
const G = Math.PI / 180, achseL = new Vector3(-0.8660254, -0.5, 0), achseR = new Vector3(0.8660254, -0.5, 0), v = new Vector3(), INV = new Matrix4();

/**
 * Stoff für den Kopf. Haut lässt Licht ein Stück weit durch, deshalb läuft der Schatten weich und rötlich aus. Haar (unterer Streifen der Textur) bleibt matt.
 * Aus der Nähe kommt ein feines Relief dazu: Haare, Brauen und Falten sind dunkler als ihre Umgebung und stehen dadurch hervor oder liegen tiefer.
 */
function hautstoff(map: Texture, nah: boolean) {
  const m = new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6, ...(nah && { bumpMap: map, bumpScale: 1.6 }) });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance *', 'vec3 rand = mix(vec3(0.34, 0.16, 0.11), vec3(0.12), step(0.8751, vMapUv.y)); reflectedLight.directDiffuse += saturate((vec3(dot(geometryNormal, directLight.direction)) + rand) / (1.0 + rand)) * directLight.color *')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMapUv.y > 0.8751 ? (vMapUv.x > 0.499 ? 0.16 : 0.82) : roughnessFactor;'); }; m.customProgramCacheKey = () => 'haut'; return m;
}
export class Figur3D {
  gruppe = new Group(); /** Zeigt in die Blickrichtung. Innen liegt die Neigung beim Hechten. */ private innen = new Group(); knochen: Bone[]; skelett: Skeleton; stoff: MeshStandardMaterial; haut: MeshStandardMaterial; hautnah: MeshStandardMaterial; hoehe: number;
  private netze: Record<Stufe, Mesh[]>;
  constructor(public m: Merkmale, trikot: Trikot, gross = false) {
    const h = this.hoehe = m.cm / 180, form = m.statur * h; this.gruppe.scale.set(form, h, form); this.gruppe.add(this.innen); this.innen.position.y = 0;
    this.knochen = GELENKE.map(() => new Bone()); GELENKE.forEach(([p, e], i) => { const b = this.knochen[i]; b.position.set(...p); if (e >= 0) { b.position.sub(v.set(...GELENKE[e][0])); this.knochen[e].add(b); } });
    this.knochen[0].updateMatrixWorld(true); this.skelett = new Skeleton(this.knochen); this.innen.add(this.knochen[0]);
    this.stoff = new MeshStandardMaterial({ map: trikottextur(trikot, m, gross ? 1024 : 512), vertexColors: true, roughness: 0.78 }); const bild = kopftextur(m, gross ? 1024 : 512); this.haut = hautstoff(bild, false); this.hautnah = hautstoff(bild, true);
    const netze = (s: Stufe): Mesh[] => {
      const k = new SkinnedMesh(koerperform(s, !!trikot.jacke || !!trikot.handschuh, !!trikot.handschuh), this.stoff); k.bind(this.skelett, INV); k.boundingSphere = k.geometry.boundingSphere!.clone(); this.innen.add(k);
      const kopf = new Mesh(kopfform(s, m.frisur, m.bart === 'voll', m.gesicht), s === 'nah' ? this.hautnah : this.haut); kopf.position.copy(KOPF).sub(v.set(...GELENKE[4][0])); kopf.position.y -= 0.022; // Der Kopf wächst nicht mit der Körpergröße mit.
      const g = 1.045; kopf.scale.set(g / form, g / h, g / form); this.knochen[4].add(kopf); for (const n of [k, kopf]) n.castShadow = n.receiveShadow = true; return [k, kopf];
    };
    this.netze = { nah: netze('nah'), fern: netze('fern') }; this.stufe('fern');
  }
  stufe(s: Stufe) { for (const n of this.netze.nah) n.visible = s === 'nah'; for (const n of this.netze.fern) n.visible = s === 'fern'; }
  /** Setzt Ort (Meter), Blickrichtung (Bogenmaß) und Haltung. Die Füße stehen danach auf dem Boden, außer die Haltung ist ein Sprung. */
  setze(x: number, z: number, blick: number, h: Haltung) {
    if (h.length !== LEN) throw new Error('Unvollständige Haltung'); const k = this.knochen, e = (i: number, a: number, b: number, c: number) => k[i].rotation.set(a * G, b * G, c * G);
    e(0, h[0], h[1], h[2]); e(1, h[3] * 0.45, h[4] * 0.45, h[5] * 0.45); e(2, h[3] * 0.55, h[4] * 0.55, h[5] * 0.55); e(3, h[6] * 0.4, h[7] * 0.4, h[8] * 0.4); e(4, h[6] * 0.6, h[7] * 0.6, h[8] * 0.6);
    e(5, -h[9], -h[11], h[10] - 30); e(8, -h[14], h[16], 30 - h[15]); k[6].quaternion.setFromAxisAngle(achseL, h[12] * G); k[9].quaternion.setFromAxisAngle(achseR, -h[17] * G); k[7].quaternion.setFromAxisAngle(achseL, h[13] * G); k[10].quaternion.setFromAxisAngle(achseR, -h[18] * G);
    e(11, -h[19] - h[0], 0, h[20]); e(12, h[21], 0, 0); e(13, h[22], 0, 0); e(14, -h[23] - h[0], 0, -h[24]); e(15, h[25], 0, 0); e(16, h[26], 0, 0);
    this.innen.rotation.set(h[29] * G, 0, -h[28] * G); this.gruppe.rotation.y = blick; this.gruppe.position.set(x, 0, z); this.gruppe.updateMatrixWorld(true);
    let tief = 9; for (const [b, p, r] of BODEN) tief = Math.min(tief, v.copy(p).applyMatrix4(k[b].matrixWorld).y - r * this.hoehe);
    const y = h[27] - tief; this.gruppe.position.y = y; this.gruppe.updateMatrixWorld(true);
  }
  ort(knochen: number, ziel: Vector3, dx = 0, dy = 0, dz = 0) { return ziel.set(dx, dy, dz).applyMatrix4(this.knochen[knochen].matrixWorld); }
  weg() { this.gruppe.removeFromParent(); this.stoff.map?.dispose(); this.haut.map?.dispose(); this.stoff.dispose(); this.haut.dispose(); this.hautnah.dispose(); this.skelett.dispose(); for (const s of ['nah', 'fern'] as const) this.netze[s][1].geometry.dispose(); }
}
