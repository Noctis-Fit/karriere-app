import { useEffect, useRef } from 'react';
import type { Spielbild } from '../ansichten.ts';
import { BREITE, Buehne, LAENGE, type Ort } from './buehne.ts';
import { hell } from './teile.tsx';

/** Farben beider Teams. Sind sie zu ähnlich oder zu nah am Rasen, spielt das Gastteam in Weiß oder Schwarz. */
export function trikots(h: string, a: string): [string, string] {
  const z = (f: string) => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)), d = (p: string, q: string) => Math.hypot(...z(p).map((x, i) => x - z(q)[i]));
  return [h, d(h, a) > 150 ? a : d(h, '#f4f4f0') > 150 ? '#f4f4f0' : '#1b1b1f'];
}
const kurz = (n: string) => n.split(' ').slice(1).join(' ') || n;

/** 2D-Ansicht von oben. Die Bewegungen berechnet die Bühne, hier wird nur gezeichnet. */
export function Feld({ b, tempo, laeuft }: { b: Spielbild; tempo: number; laeuft: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), buehne = useRef<Buehne | null>(null), jetzt = useRef({ b, tempo, laeuft }), wecke = useRef(() => {});
  jetzt.current = { b, tempo, laeuft };
  useEffect(() => {
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, s = buehne.current ??= new Buehne(); s.setze(b);
    if (ruhig) for (let i = 0; i < 30 && (s.laeuft || i < 2); i++) s.schritt(0.25);
    wecke.current();
  }, [b, laeuft]);
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!; let id = 0, zuletzt = 0, nachlauf = 0;
    const bild = (t: number) => {
      const s = buehne.current!, j = jetzt.current, dt = zuletzt ? Math.min(0.1, (t - zuletzt) / 1000) : 0; zuletzt = t;
      const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!ruhig) s.schritt(dt * j.tempo);
      zeichne(c, g, s, j.b);
      nachlauf = j.laeuft || s.laeuft ? 0.8 : nachlauf - dt;
      // Steht das Spiel, hört auch das Zeichnen auf. Das spart Akku.
      if (!ruhig && nachlauf > 0) id = requestAnimationFrame(bild); else { id = 0; zuletzt = 0; }
    };
    wecke.current = () => { if (!id) id = requestAnimationFrame(bild); }; wecke.current();
    const neu = new ResizeObserver(() => wecke.current()); neu.observe(c);
    return () => { cancelAnimationFrame(id); id = -1; neu.disconnect(); };
  }, []);
  return <canvas ref={ref} className="feld2d" role="img" aria-label={`Spielfeld von oben, ${b.teams[b.besitz].name} am Ball`} />;
}

function zeichne(c: HTMLCanvasElement, g: CanvasRenderingContext2D, s: Buehne, b: Spielbild) {
  if (c.clientWidth < 50) return; // gerade nicht sichtbar
  const r = Math.min(devicePixelRatio || 1, 2), B = c.clientWidth, H = c.clientHeight, hoch = B < 620; if (c.width !== Math.round(B * r) || c.height !== Math.round(H * r)) { c.width = Math.round(B * r); c.height = Math.round(H * r); }
  g.setTransform(r, 0, 0, r, 0, 0);
  const rand = 16, fb = B - 2 * rand, fh = H - 2 * rand, m = (hoch ? fh : fb) / LAENGE, p = (q: Ort): [number, number] => hoch ? [rand + q.y / BREITE * fb, rand + (1 - q.x / LAENGE) * fh] : [rand + q.x / LAENGE * fb, rand + q.y / BREITE * fh];
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#26593b' : '#2a6040'; hoch ? g.fillRect(0, i * H / 12, B, H / 12 + 1) : g.fillRect(i * B / 12, 0, B / 12 + 1, H); }
  g.strokeStyle = 'rgba(240,245,238,.5)'; g.lineWidth = 1.5; g.lineCap = 'round';
  const re = (x1: number, y1: number, x2: number, y2: number) => { const [a, d] = p({ x: x1 * LAENGE, y: y1 * BREITE }), [f, h] = p({ x: x2 * LAENGE, y: y2 * BREITE }); g.strokeRect(Math.min(a, f), Math.min(d, h), Math.abs(f - a), Math.abs(h - d)); };
  re(0, 0, 1, 1); re(0, 0.2, 0.157, 0.8); re(0.843, 0.2, 1, 0.8); re(0, 0.37, 0.052, 0.63); re(0.948, 0.37, 1, 0.63); re(-0.016, 0.445, 0, 0.555); re(1, 0.445, 1.016, 0.555); re(0.5, 0, 0.5, 1);
  const [mx, my] = p({ x: LAENGE / 2, y: BREITE / 2 }); g.beginPath(); g.arc(mx, my, m * 9.15, 0, 7); g.stroke();

  const farben = trikots(b.teams[0].farbe, b.teams[1].farbe), gr = Math.max(8.5, Math.min(13, B / 58)), [bx, by] = p(s.ball);
  if (s.flug) { const [vx, vy] = p(s.flug.von), l = g.createLinearGradient(vx, vy, bx, by); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, s.flug.schuss ? 'rgba(242,201,69,.9)' : 'rgba(255,255,255,.55)'); g.strokeStyle = l; g.lineWidth = s.flug.schuss ? 3.5 : 2; g.beginPath(); g.moveTo(vx, vy); g.lineTo(bx, by); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const leute = [...s.figuren.values()];
  for (const f of leute) {
    const [x, y] = p(f), v = Math.hypot(f.vx, f.vy), am = f.id === s.besitzer;
    // Bei schnellen Läufen zieht der Spieler eine kurze Spur.
    if (v > 9) { const [hx, hy] = p({ x: f.x - f.vx * 0.13, y: f.y - f.vy * 0.13 }); g.strokeStyle = farben[f.team]; g.globalAlpha = Math.min(0.5, (v - 9) / 22); g.lineWidth = gr * 1.3; g.beginPath(); g.moveTo(hx, hy); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
    g.beginPath(); g.arc(x, y, gr, 0, 7); g.fillStyle = farben[f.team]; g.fill(); g.lineWidth = am ? 2.5 : 1; g.strokeStyle = am ? '#f4d03f' : 'rgba(0,0,0,.45)'; g.stroke();
    g.fillStyle = hell(farben[f.team]) ? '#111' : '#fff'; g.font = `600 ${gr}px -apple-system, system-ui, sans-serif`; g.fillText(f.m.nr ? String(f.m.nr) : f.m.pos, x, y + 0.5);
  }
  const br = gr * 0.42; g.beginPath(); g.ellipse(bx, by + 1, br, br * 0.8, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
  g.beginPath(); g.arc(bx, by - s.ball.h * m * 0.7, br * (1 + s.ball.h * 0.09), 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#111'; g.stroke();
  const h = s.besitzer ? s.figuren.get(s.besitzer) : undefined;
  if (h && !h.geht) { const [x, y] = p(h), n = kurz(h.m.name); g.font = '600 12px -apple-system, system-ui, sans-serif'; const w = g.measureText(n).width / 2 + 6, tx = Math.min(B - w - 2, Math.max(w + 2, x)), ty = y + gr + 13 > H - 6 ? y - gr - 13 : y + gr + 13; g.fillStyle = 'rgba(12,18,14,.78)'; g.beginPath(); g.roundRect(tx - w, ty - 9, w * 2, 18, 5); g.fill(); g.fillStyle = '#fff'; g.fillText(n, tx, ty + 0.5); }
  if (s.jubel !== null) { g.font = "700 44px 'Avenir Next Condensed', 'Roboto Condensed', 'Arial Narrow', system-ui, sans-serif"; g.lineWidth = 6; g.strokeStyle = 'rgba(12,18,14,.8)'; g.lineJoin = 'round'; g.strokeText('Tor!', B / 2, H / 2); g.fillStyle = '#f2c945'; g.fillText('Tor!', B / 2, H / 2); }
}
