/** Eigene Videos vom Gerät: prüfen, Standbild machen und abspielen. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Eigenvideo as Ausschnitt, Filter } from '../kern/typen.ts';
import { MAX_BYTES, MAX_SEKUNDEN, videodatei, videoinfo } from '../speicher/videos.ts';
import { FILTERCSS, Icon } from './Netzteile.tsx';

const warte = (z: EventTarget, was: string, ms: number) => new Promise<void>((ok, nein) => { const u = setTimeout(() => nein(new Error('Zeit abgelaufen')), ms); z.addEventListener(was, () => { clearTimeout(u); ok(); }, { once: true }); z.addEventListener('error', () => { clearTimeout(u); nein(new Error('nicht lesbar')); }, { once: true }); });
/** Nimmt ein Bild aus dem Video auf, höchstens 480 Punkte breit. Gelingt das nicht, bleibt das Standbild leer. */
async function standbild(v: HTMLVideoElement, wann: number): Promise<string | null> {
  try {
    const da = warte(v, 'seeked', 5000); v.currentTime = wann; await da; await new Promise(r => setTimeout(r, 60)); const q = Math.min(1, 480 / v.videoWidth), k = document.createElement('canvas'); k.width = Math.round(v.videoWidth * q); k.height = Math.round(v.videoHeight * q);
    k.getContext('2d')!.drawImage(v, 0, 0, k.width, k.height); const t = k.toDataURL('image/jpeg', 0.7); k.width = k.height = 0; return t.length > 200 ? t : null;
  } catch { return null; }
}
export interface Auswahl { datei: Blob; laenge: number; bild: string | null; quer: boolean }
async function oeffne<T>(datei: Blob, f: (v: HTMLVideoElement) => Promise<T>): Promise<T> {
  const url = URL.createObjectURL(datei), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  try { const da = warte(v, 'loadeddata', 20_000); v.src = url; v.load(); await da; return await f(v); } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
/** Prüft Größe und Format und liest Länge und Standbild. */
export async function pruefeVideo(datei: File): Promise<Auswahl> {
  if (datei.size > MAX_BYTES) throw new Error(`Das Video ist ${Math.round(datei.size / 1e6)} MB groß. Möglich sind ${MAX_BYTES / 1e6} MB. Kürze es vorher in der Fotos-App.`);
  try {
    return await oeffne(datei, async v => {
      if (!v.videoWidth) throw new Error('kein Bild');
      // Manche Aufnahmen nennen ihre Länge erst, wenn man ans Ende springt.
      if (!Number.isFinite(v.duration)) { const da = warte(v, 'durationchange', 5000); v.currentTime = 1e7; await da.catch(() => {}); }
      const laenge = Number.isFinite(v.duration) ? v.duration : MAX_SEKUNDEN; return { datei, laenge, bild: await standbild(v, Math.min(0.3, laenge / 2)), quer: v.videoWidth > v.videoHeight };
    });
  } catch { throw new Error('Dieses Video kann dein Gerät nicht abspielen.'); }
}
export const standbildAb = (datei: Blob, von: number) => oeffne(datei, v => standbild(v, von + 0.1)).catch(() => null);

/**
 * Spielt einen Ausschnitt in Schleife. Die Datei wird erst geöffnet, wenn das Video läuft und zu sehen ist, sonst steht dort das Standbild.
 * `knopf` zeigt eine Taste für Start und Ton. `ersatz` erscheint, wenn es das Video auf diesem Gerät nicht gibt.
 */
export function Eigenvideo({ v, datei, filter = 'normal', laeuft, ton = false, onStumm, knopf, art = 'hoch', titel, ersatz }: { v: Ausschnitt; datei?: Auswahl; filter?: Filter; laeuft?: boolean; ton?: boolean; onStumm?: () => void; knopf?: boolean; art?: 'quadrat' | 'hoch' | 'voll' | 'breit'; titel: string; ersatz?: ReactNode }) {
  const huelle = useRef<HTMLSpanElement>(null), film = useRef<HTMLVideoElement>(null), [info, setInfo] = useState<{ bild: string | null; quer: boolean; da: boolean } | 'fehlt' | null>(null), [sichtbar, setSichtbar] = useState(false), [selbst, setSelbst] = useState(false), [laut, setLaut] = useState(false), [quelle, setQuelle] = useState(false), an = laeuft || selbst, hoerbar = ton || laut;
  useEffect(() => { let lebt = true; if (datei) setInfo({ bild: datei.bild, quer: datei.quer, da: true }); else videoinfo(v.id).then(i => { if (lebt) setInfo(i ? { bild: i.bild, quer: i.quer, da: i.groesse > 0 } : 'fehlt'); }, () => { if (lebt) setInfo('fehlt'); }); return () => { lebt = false; }; }, [v.id, datei]);
  const da = !!info && info !== 'fehlt', spielbar = da && info.da;
  useEffect(() => { if (!da) return; const o = new IntersectionObserver(l => { const x = l.at(-1)!.isIntersecting; setSichtbar(x); if (!x) setLaut(false); }, { threshold: 0.5 }); o.observe(huelle.current!); return () => o.disconnect(); }, [da]);
  // Die Datei wieder loszulassen gibt den Dekoder frei. iPhones haben davon nur wenige.
  const teil = useRef(v); teil.current = v; // Beim Verschieben des Ausschnitts bleibt die Datei offen.
  const offen = spielbar && sichtbar && (an || knopf);
  useEffect(() => {
    if (!offen) return; let lebt = true, url = ''; const f = film.current!, start = () => { if (Math.abs(f.currentTime - teil.current.von) > 0.3) f.currentTime = teil.current.von; }, takt = () => { const { von, dauer } = teil.current; if (f.currentTime >= von + dauer || f.currentTime < von - 0.5) f.currentTime = von; }, ende = () => { f.currentTime = teil.current.von; void f.play().catch(() => {}); };
    f.addEventListener('loadedmetadata', start); f.addEventListener('timeupdate', takt); f.addEventListener('ended', ende);
    (datei ? Promise.resolve(datei.datei) : videodatei(v.id)).then(b => { if (!lebt) return; if (!b) { setInfo(i => i && i !== 'fehlt' ? { ...i, da: false } : i); return; } url = URL.createObjectURL(b); f.src = url; setQuelle(true); }).catch(() => {});
    return () => { lebt = false; f.removeEventListener('loadedmetadata', start); f.removeEventListener('timeupdate', takt); f.removeEventListener('ended', ende); f.pause(); f.removeAttribute('src'); f.load(); if (url) URL.revokeObjectURL(url); setQuelle(false); };
  }, [offen, v.id, datei]);
  useEffect(() => { const f = film.current; if (f && f.readyState > 0) f.currentTime = v.von; }, [v.von]);
  useEffect(() => {
    const f = film.current; if (!f || !quelle) return; f.muted = !hoerbar; if (!an) { f.pause(); return; }
    // Ohne vorheriges Tippen erlaubt iOS nur stumme Videos.
    f.play().catch(e => { if (e?.name === 'NotAllowedError' && !f.muted) { f.muted = true; setLaut(false); onStumm?.(); f.play().catch(() => {}); } });
  }, [quelle, an, hoerbar]);
  if (info === 'fehlt') return <>{ersatz}</>;
  return <span ref={huelle} className={`bild ${art} eigenvideo${da && info.quer ? ' quer' : ''}`} role="img" aria-label={titel}>{da && info.bild && <img src={info.bild} alt="" style={{ filter: FILTERCSS[filter] || undefined }} />}{spielbar && <video ref={film} playsInline muted preload="auto" disablePictureInPicture style={{ filter: FILTERCSS[filter] || undefined, visibility: quelle ? undefined : 'hidden' }} />}
    {da && !info.da && <small className="nurbild">Nur noch als Standbild</small>}
    {knopf && spielbar && <button type="button" className="akt" aria-label={!an ? 'Video abspielen' : hoerbar ? 'Ton ausschalten' : 'Ton einschalten'} onClick={e => { e.stopPropagation(); if (!an) { setSelbst(true); setLaut(true); } else setLaut(!laut); }}><Icon n={!an ? 'spiel' : hoerbar ? 'ton' : 'stumm'} voll={!an} /></button>}</span>;
}
