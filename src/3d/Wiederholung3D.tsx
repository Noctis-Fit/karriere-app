import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Szenenfilm } from '../ansichten.ts';
import { Wiederholung, type Winkel } from './wiederholung.ts';

const WINKEL: [Winkel, string][] = [['tv', 'TV'], ['tor', 'Am Tor'], ['hinten', 'Angreifer'], ['nah', 'Nah dran'], ['oben', 'Von oben'], ['frei', 'Freie Kamera']], LAUF: [number, string][] = [[1, '1×'], [0.5, '½×'], [0.25, '¼×']];
/** Bild und Bedienung einer Wiederholung. Wird erst geladen, wenn jemand eine Szene ansieht. */
export default function Wiederholung3D({ film, onFehler }: { film: Szenenfilm; onFehler: (e: unknown) => void }) {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, ref = useRef<HTMLCanvasElement>(null), szene = useRef<Wiederholung | null>(null), wecke = useRef(() => {}), finger = useRef(new Map<number, [number, number]>()), verluste = useRef(0), ort = useRef<number | null>(null);
  const [winkel, setWinkel] = useState<Winkel>(film.art === 'gelb' || film.art === 'rot' || film.art === 'strafstoss' ? 'nah' : 'tor'), [lauf, setLauf] = useState(1), [an, setAn] = useState(!ruhig), [zeit, setZeit] = useState(0), [laenge, setLaenge] = useState(1), [fehlen, setFehlen] = useState<number | null>(22), [text, setText] = useState(''), [versuch, setVersuch] = useState(0), jetzt = useRef({ lauf, an, winkel }); jetzt.current = { lauf, an, winkel };
  useEffect(() => {
    const c = ref.current!, sparsam = versuch > 0; let id = 0, zuletzt = 0, weg = false, s: Wiederholung, dichte = sparsam ? 1 : Math.min(2, devicePixelRatio || 1), bilder = 0, seit = 0;
    try { s = szene.current = new Wiederholung(c, film, sparsam); s.winkel(jetzt.current.winkel); s.spring(ort.current ?? s.anfang); } catch (e) { if (sparsam) onFehler(e); else setVersuch(1); return; }
    setLaenge(s.dauer); const passe = () => { if (c.clientWidth > 50) s.groesse(c.clientWidth, c.clientHeight, dichte); }; passe();
    const bild = (t: number) => {
      if (weg) return; id = 0; const offen = s.fehlt ? s.baue() : 0, j = jetzt.current; if (offen) { setFehlen(offen); id = requestAnimationFrame(bild); return; } setFehlen(null);
      const dt = zuletzt && j.an ? Math.min(0.1, (t - zuletzt) / 1000) : 0; zuletzt = t; s.zeichne(dt * j.lauf); ort.current = s.stelle; setZeit(s.stelle); setText(s.anzeige.text);
      bilder++; if (t - seit > 1500) { if (seit && bilder * 1000 / (t - seit) < 40 && dichte > 1.2) { dichte = Math.max(1, dichte - 0.35); passe(); } bilder = 0; seit = t; }
      if (j.an && s.amEnde) setAn(false); else if (j.an) id = requestAnimationFrame(bild); if (!id) zuletzt = seit = 0;
    };
    wecke.current = () => { if (!id && !weg) id = requestAnimationFrame(bild); }; wecke.current(); const neu = new ResizeObserver(() => { passe(); wecke.current(); }); neu.observe(c);
    const verloren = (e: Event) => { e.preventDefault(); if (weg) return; if (++verluste.current > 2) onFehler(new Error('Der Grafikspeicher des Geräts reicht nicht.')); else setVersuch(v => v + 1); }; c.addEventListener('webglcontextlost', verloren);
    const rad = (e: WheelEvent) => { if (jetzt.current.winkel !== 'frei') return; e.preventDefault(); s.zoome(Math.exp(e.deltaY * 0.001)); wecke.current(); }; c.addEventListener('wheel', rad, { passive: false });
    return () => { weg = true; cancelAnimationFrame(id); neu.disconnect(); c.removeEventListener('webglcontextlost', verloren); c.removeEventListener('wheel', rad); szene.current = null; s.weg(); };
  }, [film, onFehler, versuch]);
  useEffect(() => wecke.current(), [an, lauf]); useEffect(() => { szene.current?.winkel(winkel); wecke.current(); }, [winkel]);
  const spring = (t: number) => { szene.current?.spring(t); ort.current = t; setZeit(t); wecke.current(); };
  const zieht = (e: PointerEvent) => {
    const f = finger.current, a = f.get(e.pointerId), s = szene.current; if (!a || !s) return; const dx = e.clientX - a[0], dy = e.clientY - a[1], andere = [...f].find(([k]) => k !== e.pointerId)?.[1];
    if (andere) { const vor = Math.hypot(a[0] - andere[0], a[1] - andere[1]), nach = Math.hypot(e.clientX - andere[0], e.clientY - andere[1]); if (vor > 10 && nach > 10) s.zoome(vor / nach); s.schiebe(dx / 2, dy / 2); } else if (e.shiftKey) s.schiebe(dx, dy); else s.drehe(dx, dy);
    f.set(e.pointerId, [e.clientX, e.clientY]); wecke.current();
  }, los = (e: PointerEvent) => { finger.current.delete(e.pointerId); };
  const taste = (e: React.KeyboardEvent) => { const s = szene.current, d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[e.key]; if (!s || winkel !== 'frei') return; if (d) s.drehe(d[0], d[1]); else if (e.key === '+') s.zoome(0.9); else if (e.key === '-') s.zoome(1.1); else return; e.preventDefault(); wecke.current(); };
  return <><div className={`wbild ${winkel === 'frei' ? 'frei' : ''}`}><canvas key={versuch} ref={ref} role="img" aria-label="Wiederholung in 3D" tabIndex={winkel === 'frei' ? 0 : undefined} onKeyDown={taste} onPointerDown={e => { if (winkel !== 'frei') return; e.currentTarget.setPointerCapture(e.pointerId); finger.current.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerMove={zieht} onPointerUp={los} onPointerCancel={los} />
    {fehlen !== null && <p className="baut">Die Szene wird aufgebaut …</p>}{text && <p className="einblendung">{text}</p>}{winkel === 'frei' && fehlen === null && <p className="griff">Ziehen dreht, zwei Finger schieben und zoomen</p>}</div>
    <div className="wsteuer"><button className="haupt" onClick={() => { if (!an && szene.current?.amEnde) spring(szene.current.anfang); setAn(!an); }}>{an ? 'Anhalten' : zeit >= laenge - 0.01 ? 'Noch einmal' : 'Abspielen'}</button>
      <input type="range" min={0} max={laenge} step={0.02} value={zeit} aria-label="Stelle in der Szene" aria-valuetext={`${zeit.toFixed(1).replace('.', ',')} s`} onChange={e => { setAn(false); spring(Number(e.target.value)); }} />
      <div className="wahl" role="group" aria-label="Tempo">{LAUF.map(([k, t]) => <button key={k} aria-pressed={lauf === k} className={lauf === k ? 'an' : ''} onClick={() => setLauf(k)}>{t}</button>)}</div>
      <div className="wahl" role="group" aria-label="Kamera">{WINKEL.map(([k, t]) => <button key={k} aria-pressed={winkel === k} className={winkel === k ? 'an' : ''} onClick={() => setWinkel(k)}>{t}</button>)}</div></div></>;
}
