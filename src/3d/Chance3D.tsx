import { ue } from '../sprache/index.ts';
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Chancenbild } from '../ansichten.ts';
import type { Chancenergebnis } from '../kern/selbst.ts';
import { Zufall } from '../kern/zufall.ts';
import { Chance, GRUND, rufname, TEXT, VORLAGEN, type Chancenart, type Phase } from './chance.ts';
import { Chancenszene, type Chancenteam } from './chancenszene.ts';

/** Die Erklärung steht nur bei den ersten Szenen, danach genügt der Name des Spielers. */
const GELERNT = 'karriere-chancen', geuebt = () => { try { return Number(localStorage.getItem(GELERNT)) || 0; } catch { return 0; } }, uebe = () => { try { localStorage.setItem(GELERNT, String(geuebt() + 1)); } catch { /* Dann erscheint die Erklärung wieder. */ } };
const ALLE = Object.keys(VORLAGEN) as Chancenart[], ZEIT = 6, KAPITAEL = 'rgba(8,9,11,.72)';
export interface Ergebnis { art: Chancenart; tor: boolean; text: string }
interface Stand { phase: Phase; kopf: boolean; ausgang: Chance['ausgang']; pfosten: boolean; koennen: number; ruht: boolean; kontakte: number }
/** Stand wie auf der Anzeigetafel, die Heimmannschaft zuerst */
const Spielstand = ({ b, tor }: { b: Chancenbild; tor: number }) => { const l = [{ t: b.teams[0], n: b.stand[0] + tor }, { t: b.teams[1], n: b.stand[1] }], [h, a] = b.mein ? [l[1], l[0]] : l; return <><i style={{ background: h.t.farbe }} />{h.t.kurz}<b>{h.n}:{a.n}</b>{a.t.kurz}<i style={{ background: a.t.farbe }} /></>; };
const Ball = () => <svg viewBox="-50 -50 100 100" aria-hidden="true"><defs><radialGradient id="ballglanz" cx="36%" cy="28%" r="80%"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#e6e6e3" /><stop offset="1" stopColor="#8f9094" /></radialGradient><clipPath id="ballrand"><circle r="49" /></clipPath></defs><circle r="49" fill="url(#ballglanz)" /><g clipPath="url(#ballrand)" fill="#1b1c20" stroke="#1b1c20" strokeWidth="1.4">{[0, 1, 2, 3, 4].map(i => <g key={i} transform={`rotate(${i * 72})`}><path d="M0-17V-33" fill="none" /><path d="M0-33 21-41M0-33-21-41" fill="none" /><path d="M-13-52 13-52 17-42 0-33-17-42Z" transform="rotate(36)" /></g>)}<path d="M0-17 16.2-5.3 10 13.8H-10L-16.2-5.3Z" /></g></svg>;

/**
 * Selbst eingreifen: Man bestimmt am Ball mit dem Finger Richtung, Stärke und Trefferpunkt, den Rest spielt die Szene aus.
 * Ohne `live` spielt sie eine Folge zufälliger Chancen. Mit `live` spielt sie genau eine Szene aus einem laufenden Spiel und meldet das Ergebnis,
 * `null` heißt: Die Berechnung soll entscheiden.
 */
export default function Chance3D({ teams, anzahl = 8, saat, arten, live }: { teams: [Chancenteam, Chancenteam]; anzahl?: number; saat?: number; arten?: Chancenart[]; live?: { b: Chancenbild; fertig: (e: Chancenergebnis | null) => void; fehler: (e: unknown) => void } }) {
  const auftrag = useRef(live); auftrag.current = live;
  const ref = useRef<HTMLCanvasElement>(null), drueber = useRef<HTMLCanvasElement>(null), trefferball = useRef<HTMLButtonElement>(null), szene = useRef<Chancenszene | null>(null), chance = useRef<Chance | null>(null), zug = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null), frist = useRef(0), versatz = useRef<[number, number]>([0, 0]);
  const [fehlen, setFehlen] = useState<number | null>(22), [versuch, setVersuch] = useState(0), [fehler, setFehler] = useState(''), [stand, setStand] = useState<Stand | null>(null), [folge, setFolge] = useState<{ art: Chancenart; min: number }[]>([]), [nr, setNr] = useState(-1), [liste, setListe] = useState<Ergebnis[]>([]), [kennt] = useState(() => !!live && geuebt() >= 3), nrJetzt = useRef(-1), folgeJetzt = useRef(folge), zufall = useRef(new Zufall(saat ?? Date.now() | 0));
  const beginne = useCallback((n: number) => { const f = folgeJetzt.current[n]; nrJetzt.current = n; setNr(n); zug.current = null; const l = auftrag.current; if (l && !f) { const e = chance.current?.ergebnis; chance.current = null; if (e) { uebe(); l.fertig(e); } return; } setStand(null); if (!f) { chance.current = null; return; } chance.current = l ? new Chance(f.art, [teams[0].elf, teams[1].elf], l.b.saat, l.b) : new Chance(f.art, [teams[0].elf, teams[1].elf], zufall.current.zahl(1, 1e9)); szene.current?.starte(chance.current); }, [teams]);
  const neuesSpiel = useCallback(() => {
    const live = auftrag.current; if (live) { folgeJetzt.current = [{ art: live.b.art, min: parseInt(live.b.min) }]; setFolge(folgeJetzt.current); return beginne(0); }
    const z = zufall.current, l: Chancenart[] = []; while (l.length < anzahl) { const rest = (arten ?? ALLE).slice(); if (arten) l.push(...rest); else while (rest.length) l.push(...rest.splice(z.zahl(0, rest.length - 1), 1)); }
    const min = Array.from({ length: anzahl }, () => z.zahl(3, 90)).sort((a, b) => a - b); folgeJetzt.current = l.slice(0, anzahl).map((art, i) => ({ art, min: min[i] })); setFolge(folgeJetzt.current); setListe([]); beginne(0);
  }, [anzahl, arten, beginne]);
  const scheitert = useCallback((e: unknown) => { if (auftrag.current) auftrag.current.fehler(e); else setFehler(String((e as Error).message)); }, []);
  useEffect(() => {
    const c = ref.current!, o = drueber.current!, sparsam = versuch > 0; let id = 0, zuletzt = 0, dichte = sparsam ? 1 : Math.min(2, devicePixelRatio || 1), bilder = 0, seit = 0, weg = false, s: Chancenszene, gemeldet: Chance | null = null; const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { const l = auftrag.current; s = szene.current = new Chancenszene(c, teams, sparsam, l && new Set(new Chance(l.b.art, [teams[0].elf, teams[1].elf], l.b.saat, l.b).leute.map(f => f.m.id))); } catch (e) { if (sparsam) scheitert(e); else setVersuch(1); return; }
    const passe = () => { if (c.clientWidth < 50) return; s.groesse(c.clientWidth, c.clientHeight, dichte); o.width = c.clientWidth * Math.min(2, devicePixelRatio || 1); o.height = c.clientHeight * Math.min(2, devicePixelRatio || 1); }; passe();
    if (chance.current) s.starte(chance.current);
    const bild = (t: number) => {
      if (weg) return; id = requestAnimationFrame(bild); const dt = zuletzt ? Math.min(0.1, (t - zuletzt) / 1000) : 0; zuletzt = t; if (s.fehlt) { setFehlen(s.baue()); if (!s.fehlt) { setFehlen(null); if (nrJetzt.current < 0) neuesSpiel(); } return; }
      const q = chance.current; if (!q) return; s.zeichne(dt); male(s, q, o);
      if (q.phase === 'treffen') { frist.current += dt; const a = ruhig ? 0 : (1 - q.koennen()) * 34 + 5, u = frist.current; versatz.current = [Math.sin(u * 2.3) * a, Math.sin(u * 3.1 + 1) * a * 0.7]; const e = trefferball.current; if (e) { e.style.transform = `translate(${versatz.current[0]}px, ${versatz.current[1]}px)`; e.style.setProperty('--rest', String(Math.max(0, 1 - u / ZEIT))); } if (u > ZEIT) q.triff(0, 0); } else frist.current = 0;
      setStand(v => { const n: Stand = { phase: q.phase, kopf: q.kopf, ausgang: q.ausgang, pfosten: q.pfosten, koennen: q.phase === 'treffen' ? Math.round(q.koennen() * 100) : 0, ruht: !!q.v.ruht && !q.kontakte, kontakte: q.kontakte }; return v && (Object.keys(n) as (keyof Stand)[]).every(k => v[k] === n[k]) ? v : n; });
      if (q.ausgang && gemeldet !== q) { gemeldet = q; const tor = q.ausgang === 'tor', wer = q.schuetze ? rufname(q.schuetze.m.name) : '', vor = q.vorlage && q.vorlage !== q.schuetze ? `, Vorlage ${rufname(q.vorlage.m.name)}` : ''; setListe(l => [...l, { art: q.art, tor, text: tor ? `${wer || 'Abgefälscht'}${vor}` : TEXT[q.ausgang!] }]); }
      if (q.ausgang && q.zeit > q.endet + (q.ausgang === 'tor' ? 5 : 2.4)) beginne(nrJetzt.current + 1);
      bilder++; if (t - seit > 1500) { const fps = bilder * 1000 / (t - seit); if (seit && fps < 40 && dichte > 1.2) { dichte = Math.max(1, dichte - 0.35); passe(); } bilder = 0; seit = t; }
    };
    const male = (s: Chancenszene, q: Chance, o: HTMLCanvasElement) => {
      const g = o.getContext('2d')!, d = o.width / c.clientWidth; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, c.clientWidth, c.clientHeight); if (q.phase !== 'wahl' && q.phase !== 'treffen') return;
      g.font = '600 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const m of s.marken()) {
        if (m.am) continue; const text = m.abseits ? ue(`${m.name} · Abseits`) : m.name, b = g.measureText(text).width + 14; let x = m.x; if (m.rand !== null) x = Math.min(c.clientWidth - b / 2 - 22, Math.max(b / 2 + 22, x)); else x = Math.min(c.clientWidth - b / 2 - 4, Math.max(b / 2 + 4, x));
        g.fillStyle = m.abseits ? 'rgba(120,28,24,.82)' : KAPITAEL; g.beginPath(); g.roundRect(x - b / 2, m.y - 10, b, 20, 10); g.fill(); g.fillStyle = m.abseits ? '#ffd9d4' : '#f3f1ec'; g.fillText(text, x, m.y + 0.5);
        if (m.rand !== null) { const links = Math.cos(m.rand) < 0; g.save(); g.translate(links ? x - b / 2 - 10 : x + b / 2 + 10, m.y); g.rotate(m.rand); g.fillStyle = '#e8c26a'; g.beginPath(); g.moveTo(7, 0); g.lineTo(-4, -6); g.lineTo(-4, 6); g.fill(); g.restore(); }
      }
      const z = zug.current, w = q.phase === 'treffen' ? pfeil.current : z && zielen(s, z); if (!w) return; pfeil.current = w; const b = q.ball, lang = 3 + w.kraft * (5 + 8 * q.koennen(w.winkel, w.kraft)), cx = Math.cos(w.winkel), cz = Math.sin(w.winkel), p = (a: number, q2: number) => s.punkt(b.x + cx * a - cz * q2, 0.02, b.z + cz * a + cx * q2), l = [p(0.4, 0.13), p(lang, 0.13), p(lang, 0.42), p(lang + 1.1, 0), p(lang, -0.42), p(lang, -0.13), p(0.4, -0.13)]; if (l.some(x => !x[2])) return;
      g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = `hsl(${46 - 40 * w.kraft} 90% 58% / .92)`; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.5; g.fill(); g.stroke();
      if (z) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(z.x, z.y, 9, 0, 7); g.moveTo(z.x, z.y); g.lineTo(z.x + z.dx, z.y + z.dy); g.stroke(); g.beginPath(); g.arc(z.x + z.dx, z.y + z.dy, 20, 0, 7); g.stroke(); }
    };
    id = requestAnimationFrame(bild); const groesse = new ResizeObserver(passe); groesse.observe(c);
    const verloren = (e: Event) => { e.preventDefault(); if (!weg) versuch > 2 ? scheitert(new Error('Der Grafikspeicher des Geräts reicht nicht.')) : setVersuch(v => v + 1); }; c.addEventListener('webglcontextlost', verloren);
    return () => { weg = true; cancelAnimationFrame(id); groesse.disconnect(); c.removeEventListener('webglcontextlost', verloren); szene.current = null; s.weg(); };
  }, [teams, versuch, beginne, neuesSpiel, scheitert]);
  const pfeil = useRef<{ winkel: number; kraft: number } | null>(null), voll = () => Math.min(170, Math.min(innerWidth, innerHeight) * 0.42), zielen = (s: Chancenszene, z: { dx: number; dy: number }) => { const n = Math.hypot(z.dx, z.dy); return n < 16 ? null : { winkel: s.richtung(-z.dx, -z.dy), kraft: Math.min(1, (n - 10) / voll()) }; };
  const ab = (e: PointerEvent<HTMLCanvasElement>) => { const q = chance.current; if (!q || q.phase !== 'wahl') return; e.currentTarget.setPointerCapture(e.pointerId); const r = e.currentTarget.getBoundingClientRect(); zug.current = { x: e.clientX - r.left, y: e.clientY - r.top, dx: 0, dy: 0 }; pfeil.current = null; };
  const zieht = (e: PointerEvent<HTMLCanvasElement>) => { const z = zug.current; if (!z) return; const r = e.currentTarget.getBoundingClientRect(); z.dx = e.clientX - r.left - z.x; z.dy = e.clientY - r.top - z.y; };
  const auf = () => { const z = zug.current, s = szene.current, q = chance.current; zug.current = null; if (!z || !s || !q) return; const w = zielen(s, z); if (w) { pfeil.current = w; q.ziele(w.winkel, w.kraft); } else { const p = s.boden(z.x, z.y); if (p) q.fuehre(p[0], p[1]); } };
  const triff = (e: PointerEvent<HTMLButtonElement>) => { const r = e.currentTarget.getBoundingClientRect(), n = r.width / 2; chance.current?.triff((e.clientX - r.left - n) / n, -(e.clientY - r.top - n) / n); };
  const f = folge[nr], v = f && VORLAGEN[f.art], tore = liste.filter(x => x.tor).length, s = stand, fertig = nr >= 0 && nr >= folge.length;
  if (fehler) return <div className="chance3d"><p className="cfehler">3D startet auf diesem Gerät nicht. {fehler}</p></div>;
  return <div className="chance3d">
    <canvas key={versuch} ref={ref} aria-hidden="true" /><canvas ref={drueber} className="finger" role="img" aria-label="Spielszene. Ziehen zum Zielen, tippen zum Laufen." onPointerDown={ab} onPointerMove={zieht} onPointerUp={auf} onPointerCancel={() => { zug.current = null; }} />
    {fehlen !== null && <p className="claedt" role="status">{live ? 'Deine Chance …' : `Spieler laufen ein … ${22 - Math.min(22, fehlen)} von 22`}</p>}
    {f && fehlen === null && <header><span className="cstand">{live ? <Spielstand b={live.b} tor={live.b.elfer ? 0 : tore} /> : <><i style={{ background: teams[0].farbe }} />{teams[0].kurz}<b>{tore}</b><small>{tore === 1 ? 'Tor' : 'Tore'}</small></>}</span><span className="cmin">{live?.b.elfer ? 'Elfmeterschießen' : live ? `${live.b.min}′` : `${f.min}. Minute`}</span>{live ? <button className="caus" onClick={() => { const e = chance.current; if (e?.ausgang) beginne(1); else if (e) { chance.current = null; live.fertig(null); } }}>Laufen lassen</button> : <span className="cnr">Szene {nr + 1} von {folge.length}</span>}</header>}
    {v && s && s.phase === 'wahl' && <div className="chilfe"><h2>{s.kopf ? 'Kopfball' : s.kontakte ? 'Wie geht es weiter?' : v.titel}</h2><p>{s.kopf ? 'Zieh nach hinten und lass los' : s.kontakte ? 'Ziehen: Pass oder Schuss. Tippen: laufen' : v.hinweis}</p></div>}
    {s?.phase === 'wahl' && nr === 0 && !s.kontakte && <p className="cerklaer">{live && `${rufname(live.b.teams[0].elf.find(m => m.id === live.b.am)?.name ?? '')} ist am Ball. `}{!kennt && 'Zieh irgendwo nach hinten, wie bei einer Schleuder. Je weiter, desto fester.'}{!kennt && !s.ruht && ' Tippst du auf den Rasen, läuft dein Spieler mit Ball dorthin.'}</p>}
    {s?.phase === 'treffen' && <div className="ctreffen" onPointerDown={e => { if (e.target === e.currentTarget) chance.current?.zurueck(); }}><span>{s.kopf ? 'oben: nach unten köpfen' : 'oben: flach'}</span><button ref={trefferball} onPointerDown={triff} onClick={e => { if (!e.detail) chance.current?.triff(0, 0); }} aria-label="Ball treffen"><Ball /></button><span>unten: hoch{!s.kopf && ', seitlich: mit Effet'}</span><small>Daneben tippen: neu zielen</small></div>}
    {s?.ausgang && <button className={`cende ${s.ausgang === 'tor' ? 'tor' : ''}`} onClick={() => beginne(nr + 1)}><strong>{TEXT[s.ausgang]}</strong><span>{s.ausgang === 'tor' ? liste.at(-1)?.text : s.pfosten ? 'Der Ball war am Pfosten oder an der Latte' : GRUND[s.ausgang]}</span><small>{live ? 'Tippen, dann geht das Spiel weiter' : 'Tippen für die nächste Szene'}</small></button>}
    {fertig && !live && <div className="cfertig"><div><h2>{tore === 1 ? 'Ein Tor' : `${tore || 'Keine'} Tore`} aus {liste.length} Szenen</h2><ol>{liste.map((x, i) => <li key={i} className={x.tor ? 'tor' : ''}><span>{folge[i].min}.</span><span>{VORLAGEN[x.art].titel}</span><span>{x.tor ? `Tor: ${x.text}` : x.text}</span></li>)}</ol><button onClick={neuesSpiel}>Noch einmal spielen</button></div></div>}
  </div>;
}
