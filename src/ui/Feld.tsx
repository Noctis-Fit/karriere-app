import { ue } from '../sprache/index.ts';
import { useEffect, useRef } from 'react';
import type { Spielbild } from '../ansichten.ts';
import { BREITE, Buehne, LAENGE, type Ort } from './buehne.ts';
import { hell } from './teile.tsx';
import { trikots } from './farben.ts';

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
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#18342a' : '#1c3b2f'; hoch ? g.fillRect(0, i * H / 12, B, H / 12 + 1) : g.fillRect(i * B / 12, 0, B / 12 + 1, H); }
  g.strokeStyle = 'rgba(240,242,245,.42)'; g.lineWidth = 1.5; g.lineCap = 'round';
  const re = (x1: number, y1: number, x2: number, y2: number) => { const [a, d] = p({ x: x1 * LAENGE, y: y1 * BREITE }), [f, h] = p({ x: x2 * LAENGE, y: y2 * BREITE }); g.strokeRect(Math.min(a, f), Math.min(d, h), Math.abs(f - a), Math.abs(h - d)); };
  re(0, 0, 1, 1); re(0, 0.2, 0.157, 0.8); re(0.843, 0.2, 1, 0.8); re(0, 0.37, 0.052, 0.63); re(0.948, 0.37, 1, 0.63); re(-0.016, 0.445, 0, 0.555); re(1, 0.445, 1.016, 0.555); re(0.5, 0, 0.5, 1);
  for (const x of [11, LAENGE - 11]) { const [ex, ey] = p({ x, y: BREITE / 2 }); g.fillStyle = 'rgba(240,242,245,.5)'; g.beginPath(); g.arc(ex, ey, 2, 0, 7); g.fill(); }
  if (s.linie !== null) { const [x1, y1] = p({ x: s.linie, y: 0 }), [x2, y2] = p({ x: s.linie, y: BREITE }); g.save(); g.strokeStyle = '#e3bd72'; g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore(); }
  const [mx, my] = p({ x: LAENGE / 2, y: BREITE / 2 }); g.beginPath(); g.arc(mx, my, m * 9.15, 0, 7); g.stroke();

  const farben = trikots(b.teams[0].farbe, b.teams[1].farbe), gr = Math.max(8.5, Math.min(13, B / 58)), [bx, by] = p(s.ball);
  if (s.flug) { const [vx, vy] = p(s.flug.von), l = g.createLinearGradient(vx, vy, bx, by); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, s.flug.schuss ? 'rgba(222,184,106,.95)' : 'rgba(255,255,255,.55)'); g.strokeStyle = l; g.lineWidth = s.flug.schuss ? 3.5 : 2; g.beginPath(); g.moveTo(vx, vy); g.lineTo(bx, by); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const leute = [...s.figuren.values()];
  for (const f of leute) {
    const [x, y] = p(f), v = Math.hypot(f.vx, f.vy), am = f.id === s.besitzer;
    // Bei schnellen Läufen zieht der Spieler eine kurze Spur.
    if (v > 9) { const [hx, hy] = p({ x: f.x - f.vx * 0.13, y: f.y - f.vy * 0.13 }); g.strokeStyle = farben[f.team]; g.globalAlpha = Math.min(0.5, (v - 9) / 22); g.lineWidth = gr * 1.3; g.beginPath(); g.moveTo(hx, hy); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
    // Bei einer Grätsche liegt der Spieler lang auf dem Rasen und zieht eine helle Spur.
    const rut = s.rutschen.get(f.id);
    if (rut) { const [hx, hy] = p({ x: f.x - rut.x * 3.2, y: f.y - rut.y * 3.2 }), [vx, vy] = p({ x: f.x + rut.x * 1.7, y: f.y + rut.y * 1.7 }); g.strokeStyle = 'rgba(214,226,200,.4)'; g.lineWidth = gr * 0.9; g.beginPath(); g.moveTo(hx, hy); g.lineTo(x, y); g.stroke(); g.strokeStyle = farben[f.team]; g.lineWidth = gr * 1.05; g.beginPath(); g.moveTo(x, y); g.lineTo(vx, vy); g.stroke(); }
    g.beginPath(); g.arc(x, y, gr, 0, 7); g.fillStyle = farben[f.team]; g.fill(); g.lineWidth = am ? 2.5 : 1; g.strokeStyle = am ? '#e3bd72' : 'rgba(255,255,255,.3)'; g.stroke();
    g.fillStyle = hell(farben[f.team]) ? '#111' : '#fff'; g.font = `600 ${gr}px -apple-system, system-ui, sans-serif`; g.fillText(f.m.nr ? String(f.m.nr) : f.m.pos, x, y + 0.5);
    // Verwarnte Spieler tragen die Karte klein am Trikot, die gerade gezeigte Karte steht groß darüber. Behandelte Spieler bekommen ein Kreuz.
    if (f.m.gelb && s.karte?.id !== f.id) { g.fillStyle = '#e8c34a'; g.fillRect(x + gr * 0.55, y - gr * 1.15, gr * 0.5, gr * 0.72); }
    if (s.liegt.includes(f.id)) { const k = gr * 0.75, ky = y - gr - k - 3; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, ky, k, 0, 7); g.fill(); g.fillStyle = '#c8362c'; g.fillRect(x - k * 0.6, ky - k * 0.18, k * 1.2, k * 0.36); g.fillRect(x - k * 0.18, ky - k * 0.6, k * 0.36, k * 1.2); }
  }
  const br = gr * 0.42; g.beginPath(); g.ellipse(bx, by + 1, br, br * 0.8, 0, 0, 7); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
  g.beginPath(); g.arc(bx, by - s.ball.h * m * 0.7, br * (1 + s.ball.h * 0.09), 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#111'; g.stroke();
  const kf = s.karte ? s.figuren.get(s.karte.id) : undefined;
  if (kf) { const [x, y] = p(kf), kh = gr * 2, kw = kh * 0.7; g.fillStyle = s.karte!.farbe === 'gelb' ? '#f2cc3d' : '#d8352a'; g.strokeStyle = 'rgba(8,9,11,.7)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x - kw / 2, y - gr - kh - 4, kw, kh, 2.5); g.fill(); g.stroke(); }
  const h = kf ?? (s.liegt[0] ? s.figuren.get(s.liegt[0]) : undefined) ?? (s.besitzer ? s.figuren.get(s.besitzer) : undefined);
  if (h && !h.geht) { const [x, y] = p(h), n = kurz(h.m.name); g.font = '600 12px -apple-system, system-ui, sans-serif'; const w = g.measureText(n).width / 2 + 6, tx = Math.min(B - w - 2, Math.max(w + 2, x)), ty = y + gr + 13 > H - 6 ? y - gr - 13 : y + gr + 13; g.fillStyle = 'rgba(8,9,11,.78)'; g.beginPath(); g.roundRect(tx - w, ty - 9, w * 2, 18, 5); g.fill(); g.fillStyle = '#fff'; g.fillText(n, tx, ty + 0.5); }
  if (s.jubel !== null) { g.font = '700 44px -apple-system, system-ui, sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(8,9,11,.8)'; g.lineJoin = 'round'; g.strokeText(ue('Tor!'), B / 2, H / 2); g.fillStyle = '#e3bd72'; g.fillText(ue('Tor!'), B / 2, H / 2); }
  if (s.meldung) {
    // Einblendung oben im Bild, beim VAR mit goldenem Rand.
    const vr = s.meldung.ton === 'var'; g.font = `650 ${hoch ? 14 : 16}px -apple-system, system-ui, sans-serif`; const w = Math.min(B - 16, g.measureText(ue(s.meldung.text)).width + 32), y = hoch ? 34 : 40;
    g.fillStyle = 'rgba(8,9,11,.88)'; g.beginPath(); g.roundRect(B / 2 - w / 2, y - 17, w, 34, 10); g.fill(); if (vr) { g.strokeStyle = '#e3bd72'; g.lineWidth = 1.5; g.stroke(); }
    g.fillStyle = vr ? '#e3bd72' : '#fff'; g.fillText(ue(s.meldung.text), B / 2, y + 0.5, w - 20);
  }
}
