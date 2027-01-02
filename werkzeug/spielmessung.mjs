// Misst, wie sich die 22 Spieler in der 3D-Aufnahme eines Spiels bewegen. Aufruf: node --experimental-strip-types werkzeug/spielmessung.mjs [Spiele]
import { spielbild } from '../src/ansichten.ts';
import { Verfilmung, HZ } from '../src/3d/aufnahme.ts';
import { neuePartie, schritt } from '../src/kern/spiel.ts';
import { testwelt } from '../test/hilfe.ts';

const B = 105 / 2, spiele = Number(process.argv[2] ?? 1), w = testwelt();
export function messe(film, bilder) {
  const m = { zeit: 0, n: 0, v: [0, 0, 0, 0], beschl: 0, hart: 0, ruck: 0, dreh: 0, nah: 0, paare: 0, ballV: [], rechen: 0, schritte: 0, hoechst: 0, bruch: 0, ballRuck: 0 };
  for (const b of bilder) {
    const t0 = performance.now(), a = film.naechster(b); m.rechen += performance.now() - t0; if (!a) continue; m.schritte++; m.zeit += a.dauer; const s = [...a.spuren.values()], K = s[0].werte.length / a.bilder, cut = new Set(a.schnitte ?? []);
    for (let i = 2; i < a.bilder; i++) {
      if (cut.has(i) || cut.has(i - 1)) continue;
      for (const sp of s) {
        const g = k => [sp.werte[(i - k) * K], sp.werte[(i - k) * K + 1], sp.werte[(i - k) * K + 2]], p = g(0), q = g(1), r = g(2); if ([p[0], q[0], r[0]].some(Number.isNaN)) continue;
        const vx = (p[0] - q[0]) * HZ, vz = (p[1] - q[1]) * HZ, ux = (q[0] - r[0]) * HZ, uz = (q[1] - r[1]) * HZ, v = Math.hypot(vx, vz), acc = Math.hypot(vx - ux, vz - uz) * HZ; m.n++; m.v[v < 2 ? 0 : v < 4 ? 1 : v < 7 ? 2 : 3]++; m.beschl += acc; if (acc > 12) m.hart++; if (acc > 30) m.ruck++; m.hoechst = Math.max(m.hoechst, v); if (v > 11) m.bruch++;
        const d = p[2] - q[2]; if (Math.abs(d - Math.round(d / 2 / Math.PI) * 2 * Math.PI) * HZ > 8) m.dreh++;
      }
      if (i % 6 === 0) { const o = s.map(sp => [sp.werte[i * K], sp.werte[i * K + 1]]).filter(x => !Number.isNaN(x[0])); for (let x = 0; x < o.length; x++) for (let y = x + 1; y < o.length; y++) { m.paare++; if (Math.hypot(o[x][0] - o[y][0], o[x][1] - o[y][1]) < 0.55) m.nah++; } }
      const bv = k => [0, 1].map(c => (a.ball[(i - k) * 3 + c] - a.ball[(i - k - 1) * 3 + c]) * HZ); const c = bv(0); if (Math.hypot(...c) > 2) m.ballV.push(Math.hypot(...c));
    }
  }
  const pz = x => +(x / m.n * 100).toFixed(2), l = m.ballV.sort((x, y) => x - y);
  return { minutenProSpiel: +(m.zeit / 60).toFixed(1), stehtGeht: pz(m.v[0]), trabt: pz(m.v[1]), laeuft: pz(m.v[2]), sprintet: pz(m.v[3]), hoechstMs: +m.hoechst.toFixed(1), ueber11ms: pz(m.bruch), mittlereBeschl: +(m.beschl / m.n).toFixed(2), ueber12ms2: pz(m.hart), ueber30ms2: pz(m.ruck), drehtUeber8rad: pz(m.dreh), ineinander: +(m.nah / m.paare * 1000).toFixed(2), ballMedian: +l[l.length >> 1].toFixed(1), ball99: +l[Math.floor(l.length * 0.99)].toFixed(1), msProZug: +(m.rechen / m.schritte).toFixed(1) };
}
for (let n = 0; n < spiele; n++) { const p = neuePartie(w, w.spiele[n]), bilder = [spielbild(w, p)]; let da = true; while (da) { da = schritt(w, p); bilder.push(structuredClone(spielbild(w, p))); } console.log(JSON.stringify({ ...messe(new Verfilmung(), bilder), tore: p.tore })); }
