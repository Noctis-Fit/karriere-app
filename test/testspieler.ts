import { TORLINIE, type Chance } from '../src/3d/chance.ts';
/** Spielt wie ein geübter Mensch am Bildschirm, mit kleinen Fehlern beim Ziehen und Tippen: In Tornähe zielt er in die Ecke, sonst spielt er den besten freien Mitspieler an. */
export function entscheide(c: Chance) {
  const b = c.ball, finger = () => c.z.normal() * 0.035, tipp = () => c.z.normal() * 0.08, w = Math.hypot(TORLINIE - b.x, b.z), ecke = (c.z.chance(0.5) ? 1 : -1) * 2.7, tor = Math.atan2(ecke - b.z, TORLINIE - b.x) + finger();
  if (c.kopf) { c.ziele(tor, 0.9); c.triff(tipp(), 0.25 + tipp()); return; }
  if (w < 27 && Math.abs(b.z) < 14 && !(c.art === 'rueckraum' && !c.kontakte)) { c.ziele(tor, 0.85); c.triff(tipp(), (c.art === 'freistoss' ? -0.42 : -0.18) + tipp()); return; }
  if (Math.abs(b.z) > 16 && b.x > 34) { c.ziele(Math.atan2(1 - b.z, 46.5 - b.x) + finger(), 0.55); c.triff(tipp(), -0.65 + tipp()); return; }
  const frei = c.leute.filter(f => !f.team && f !== c.am), an = (frei.some(f => !c.imAbseits(f)) ? frei.filter(f => !c.imAbseits(f)) : frei).sort((p, q) => q.x - Math.abs(q.z) * 0.5 - p.x + Math.abs(p.z) * 0.5)[0], d = Math.hypot(an.x - b.x, an.z - b.z), t = d / 17;
  c.ziele(Math.atan2(an.z + an.vz * t - b.z, an.x + (b.x < 41 ? 5 * t : 1) - b.x) + finger(), Math.min(0.75, 0.2 + d / 55)); c.triff(tipp(), 0.2 + tipp());
}
