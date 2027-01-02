import { useCallback, useEffect, useRef, useState } from 'react';
import type { Spielbild } from '../ansichten.ts';
import { merkeAufnahme } from './aufnahme.ts';
import { Szene3D, type Anzeige, type Blick } from './szene.ts';

const BLICKE: [Blick, string][] = [['tv', 'TV'], ['nah', 'Nah dran'], ['tor', 'Am Tor']], LEER: Anzeige = { name: '', text: '', var: false, karte: null };
/** Wie lange eine Szene in 3D wirklich dauert und ab wann ihr Ergebnis zu sehen ist, in Sekunden bei einfachem Tempo. `seit` ist ihr Beginn. */
export interface Filmlaenge { szene: string; dauer: number; sichtbar: number; seit: number }
export const szenenname = (b: Spielbild) => `${b.id}/${b.schritt}`;
/** 3D-Ansicht des laufenden Spiels. Wird erst geladen, wenn sie jemand auswählt. */
export default function Feld3D({ b, tempo, laeuft, sichtbar, onFehler, onFilm }: { b: Spielbild; tempo: number; laeuft: boolean; sichtbar: boolean; onFehler: (e: unknown) => void; onFilm: (f: Filmlaenge) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), szene = useRef<Szene3D | null>(null), jetzt = useRef({ b, tempo, laeuft, sichtbar }), wecke = useRef(() => {}), [blick, setBlick] = useState<Blick>('tv'), [fehlen, setFehlen] = useState<number | null>(22), [an, setAn] = useState(LEER), [versuch, setVersuch] = useState(0), verluste = useRef<number[]>([]);
  const blickJetzt = useRef(blick); jetzt.current = { b, tempo, laeuft, sichtbar };
  const spiele = useCallback((s: Szene3D, x: Spielbild) => { const a = s.setze(x); if (a) merkeAufnahme(x.id, x.schritt, a); if (a) onFilm({ szene: szenenname(x), dauer: a.dauer, sichtbar: a.sichtbar, seit: performance.now() }); }, [onFilm]);
  // Ab dem zweiten Versuch zeichnet die Ansicht sparsamer.
  useEffect(() => {
    const c = ref.current!, sparsam = versuch > 0; let id = 0, zuletzt = 0, nachlauf = 0, s: Szene3D, dichte = sparsam ? 1 : Math.min(2, devicePixelRatio || 1), bilder = 0, seit = 0, weg = false, wartezeit = 0;
    try { s = szene.current = new Szene3D(c, jetzt.current.b, sparsam); s.kamera(blickJetzt.current); } catch (e) { if (sparsam) onFehler(e); else setVersuch(1); return; }
    const passe = () => { if (c.clientWidth > 50) s.groesse(c.clientWidth, c.clientHeight, dichte); }; passe(); spiele(s, jetzt.current.b);
    const bild = (t: number) => {
      if (weg) return; const j = jetzt.current; if (!j.sichtbar && !s.fehlt) { id = 0; zuletzt = seit = 0; return; } const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, dt = zuletzt ? Math.min(0.1, (t - zuletzt) / 1000) : 0; zuletzt = t;
      // Fehlende Figuren entstehen einzeln, damit die Oberfläche bedienbar bleibt.
      const offen = s.baue(); if (offen) { setFehlen(f => f === null ? null : offen); id = requestAnimationFrame(bild); if (wartezeit++ < 40 && jetzt.current.b.schritt === 0) return; } else setFehlen(null);
      if (ruhig) s.ende(); s.zeichne(ruhig ? 0 : dt * j.tempo); setAn(v => { const n = s.anzeige; return v.name === n.name && v.text === n.text && v.karte === n.karte ? v : n; });
      // Kommt das Gerät nicht hinterher, sinkt zuerst die Auflösung.
      bilder++; if (t - seit > 1500) { const fps = bilder * 1000 / (t - seit); if (seit && fps < 40 && dichte > 1.2) { dichte = Math.max(1, dichte - 0.35); passe(); } bilder = 0; seit = t; }
      nachlauf = !offen && (j.laeuft || s.laeuft) ? 0.8 : nachlauf - dt; if (offen) return; if (!ruhig && nachlauf > 0) id = requestAnimationFrame(bild); else { id = 0; zuletzt = seit = 0; }
    };
    wecke.current = () => { if (!id && !weg) id = requestAnimationFrame(bild); }; wecke.current(); const neu = new ResizeObserver(() => { passe(); wecke.current(); }); neu.observe(c);
    // iOS nimmt der Seite den Grafikspeicher manchmal weg, etwa im Hintergrund. Dann entsteht die Ansicht neu, erst nach mehreren Verlusten kurz nacheinander gibt sie auf.
    const verloren = (e: Event) => { e.preventDefault(); if (weg) return; const t = performance.now(), l = verluste.current = [...verluste.current.filter(x => t - x < 60_000), t]; if (l.length > 2) onFehler(new Error('Der Grafikspeicher des Geräts reicht nicht.')); else setVersuch(v => v + 1); }; c.addEventListener('webglcontextlost', verloren);
    return () => { weg = true; cancelAnimationFrame(id); neu.disconnect(); c.removeEventListener('webglcontextlost', verloren); szene.current = null; s.weg(); };
  }, [onFehler, spiele, versuch]);
  // Verdeckt rechnet 3D nicht mit. Beim Einblenden steht zuerst der Stand davor, dann läuft der Spielzug von Anfang an.
  const letztes = useRef<Spielbild>(b), gezeigt = useRef(b); useEffect(() => {
    const vor = letztes.current; letztes.current = b; if (!sichtbar || gezeigt.current === b) return; const s = szene.current; if (s && gezeigt.current !== vor && vor !== b) s.setze({ ...vor, raffer: true }); if (s) spiele(s, b); gezeigt.current = b; wecke.current();
  }, [b, sichtbar, spiele]);
  useEffect(() => wecke.current(), [laeuft]);
  useEffect(() => { blickJetzt.current = blick; szene.current?.kamera(blick); wecke.current(); }, [blick]);
  return <div className="feld3d"><canvas key={versuch} ref={ref} role="img" aria-label={`Spiel in 3D, ${b.teams[b.besitz].name} am Ball`} />
    {fehlen !== null && <p className="baut">Spieler laufen ein … {22 - Math.min(22, fehlen)} von 22</p>}
    {an.text && <p className={`einblendung ${an.var ? 'var' : ''}`}>{an.text}</p>}
    <div className="fuss3d">{an.name ? <span className="ballname">{an.karte && <i className={an.karte} aria-hidden="true" />}{an.name}</span> : <span />}{b.schritt > 0 && <div className="wahl" role="group" aria-label="Kamera">{BLICKE.map(([k, t]) => <button key={k} aria-pressed={blick === k} className={blick === k ? 'an' : ''} onClick={() => setBlick(k)}>{t}</button>)}</div>}</div>
  </div>;
}
