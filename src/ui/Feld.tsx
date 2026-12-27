import { useEffect, useRef } from 'react';
import type { Spielbild } from '../ansichten.ts';
import { hell } from './teile.tsx';

interface Punkt { x: number; y: number }
/** Farben beider Teams. Sind sie zu ähnlich oder zu nah am Rasen, spielt das Gastteam in Weiß oder Schwarz. */
export function trikots(h: string, a: string): [string, string] {
  const z = (f: string) => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)), d = (p: string, q: string) => Math.hypot(...z(p).map((x, i) => x - z(q)[i]));
  return [h, d(h, a) > 150 ? a : d(h, '#f4f4f0') > 150 ? '#f4f4f0' : '#1b1b1f'];
}
/** Zielposition eines Feldspielers: Grundordnung, verschoben mit dem Ball. Koordinaten aus Sicht des Heimteams. */
function ziel(q: Punkt & { pos: string }, team: 0 | 1, ball: Punkt, besitz: 0 | 1): Punkt {
  const bx = team ? 1 - ball.x : ball.x, by = team ? 1 - ball.y : ball.y;
  if (q.pos === 'TW') { const x = 0.03 + bx * 0.05, y = 0.5 + (by - 0.5) * 0.18; return team ? { x: 1 - x, y: 1 - y } : { x, y }; }
  const x = Math.min(0.95, Math.max(0.07, q.x * 0.72 + bx * 0.46 - 0.12 + (besitz === team ? 0.07 : -0.05))), y = 0.5 + (q.y - 0.5) * (besitz === team ? 0.94 : 0.76) + (by - 0.5) * 0.2;
  return team ? { x: 1 - x, y: 1 - y } : { x, y };
}
/** 2D-Ansicht von oben. Zeichnet zwischen zwei berechneten Spielzügen weiche Bewegungen. */
export function Feld({ b, dauer }: { b: Spielbild; dauer: number }) {
  const ref = useRef<HTMLCanvasElement>(null), zustand = useRef({ orte: new Map<string, Punkt>(), von: new Map<string, Punkt>(), ball: { x: 0.5, y: 0.5 }, ballVon: { x: 0.5, y: 0.5 }, start: 0, tor: 0 });
  useEffect(() => {
    const c = ref.current!, z = zustand.current, g = c.getContext('2d')!, farben = trikots(b.teams[0].farbe, b.teams[1].farbe);
    const letztes = b.ereignisse.at(-1), tor = letztes?.art === 'tor' && letztes.team !== null ? letztes.team : null, chance = letztes?.art === 'chance' && letztes.team !== null ? letztes.team : null;
    const angriff = tor ?? chance, ball = tor !== null ? { x: tor ? 0.004 : 0.996, y: 0.5 } : chance !== null ? { x: chance ? 0.02 : 0.98, y: 0.42 + (b.schritt % 5) * 0.04 } : b.ball;
    const besitz = angriff ?? b.besitz, ziele = new Map<string, Punkt>();
    b.teams.forEach((t, i) => t.elf.forEach(m => ziele.set(m.id, ziel(m, i as 0 | 1, ball, besitz))));
    if (angriff === null && b.halter && ziele.has(b.halter)) ziele.set(b.halter, { x: ball.x - (besitz ? -0.012 : 0.012), y: ball.y });
    z.von = new Map([...ziele].map(([id, q]) => [id, z.orte.get(id) ?? q])); z.ballVon = z.ball; z.start = performance.now(); z.tor = tor !== null ? 1 : 0;
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; let id = 0;
    const male = (jetzt: number) => {
      if (c.clientWidth < 50) return; // gerade nicht sichtbar
      const r = Math.min(devicePixelRatio || 1, 2), B = c.clientWidth, hoch = B < 620, H = c.clientHeight; if (c.width !== Math.round(B * r) || c.height !== Math.round(H * r)) { c.width = Math.round(B * r); c.height = Math.round(H * r); }
      g.setTransform(r, 0, 0, r, 0, 0);
      const rand = 14, fb = B - 2 * rand, fh = H - 2 * rand, p = (q: Punkt): [number, number] => hoch ? [rand + q.y * fb, rand + (1 - q.x) * fh] : [rand + q.x * fb, rand + q.y * fh];
      const u = ruhig ? 1 : Math.min(1, (jetzt - z.start) / Math.max(60, dauer)), e = u * u * (3 - 2 * u), eb = 1 - (1 - u) ** 2.2, m = (a: Punkt, q: Punkt, k: number) => ({ x: a.x + (q.x - a.x) * k, y: a.y + (q.y - a.y) * k });
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#26593b' : '#2a6040'; hoch ? g.fillRect(0, i * H / 12, B, H / 12 + 1) : g.fillRect(i * B / 12, 0, B / 12 + 1, H); }
      g.strokeStyle = 'rgba(240,245,238,.5)'; g.lineWidth = 1.5;
      const re = (x1: number, y1: number, x2: number, y2: number) => { const [a, d] = p({ x: x1, y: y1 }), [f, h] = p({ x: x2, y: y2 }); g.strokeRect(Math.min(a, f), Math.min(d, h), Math.abs(f - a), Math.abs(h - d)); };
      re(0, 0, 1, 1); re(0, 0.2, 0.157, 0.8); re(0.843, 0.2, 1, 0.8); re(0, 0.37, 0.052, 0.63); re(0.948, 0.37, 1, 0.63); re(-0.012, 0.445, 0, 0.555); re(1, 0.445, 1.012, 0.555); re(0.5, 0, 0.5, 1);
      const [mx, my] = p({ x: 0.5, y: 0.5 }); g.beginPath(); g.arc(mx, my, (hoch ? fh : fb) * 0.087, 0, 7); g.stroke();
      const gr = Math.max(8.5, Math.min(13, B / 58)); g.textAlign = 'center'; g.textBaseline = 'middle';
      b.teams.forEach((t, i) => t.elf.forEach(s => {
        const o = m(z.von.get(s.id)!, ziele.get(s.id)!, e); z.orte.set(s.id, o); const [x, y] = p(o);
        g.beginPath(); g.arc(x, y, gr, 0, 7); g.fillStyle = farben[i]; g.fill(); g.lineWidth = s.id === b.halter ? 2.5 : 1; g.strokeStyle = s.id === b.halter ? '#f4d03f' : 'rgba(0,0,0,.45)'; g.stroke();
        g.fillStyle = hell(farben[i]) ? '#111' : '#fff'; g.font = `600 ${gr}px -apple-system, system-ui, sans-serif`; g.fillText(s.nr ? String(s.nr) : s.pos, x, y + 0.5);
      }));
      z.ball = m(z.ballVon, ball, eb); const [x, y] = p(z.ball); g.beginPath(); g.arc(x, y, gr * 0.42, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#111'; g.stroke();
      if (u < 1) id = requestAnimationFrame(male);
    };
    id = requestAnimationFrame(male); const neu = new ResizeObserver(() => { cancelAnimationFrame(id); id = requestAnimationFrame(male); }); neu.observe(c);
    return () => { cancelAnimationFrame(id); neu.disconnect(); };
  }, [b, dauer]);
  return <canvas ref={ref} className="feld2d" role="img" aria-label={`Spielfeld von oben, ${b.teams[b.besitz].name} am Ball`} />;
}
