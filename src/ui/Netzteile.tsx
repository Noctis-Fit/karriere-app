/** Bausteine der drei Netzwerke: Logos, Bilder, Konten, Beiträge und Kommentare. */
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Netzbeitrag } from '../netzansichten.ts';
import { ANTWORTWAHL } from '../kern/netztexte.ts';
import type { Aktion } from '../kern/netz.ts';
import type { Konto } from '../kern/netzbasis.ts';
import type { Netzname } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { IN_3D } from '../kern/motive.ts';
import { Eigenvideo } from './Eigenvideo.tsx';
import { film, foto, geht3d } from './fotostudio.ts';
import { Sendungstaste } from './Sendung.tsx';
import { farbfilter, misch, zeichne, type Szene } from './szenen.ts';
import { Fenster, hell, useAnsicht, useApp } from './teile.tsx';

export const zahl = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString('de', { maximumFractionDigits: 1 })} Mio.` : n >= 10_000 ? `${Math.round(n / 1000)} Tsd.` : n.toLocaleString('de');
const ICON = {
  herz: 'M12 20.5 4.2 12.9a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z', blitz: 'M13.500 2.5 5 13.5h5.500L9.500 21.5l9-11.5h-6Z', boom: 'm12 2 2 5.2 5-2.2-2.2 5L22 12l-5.2 2 2.2 5-5-2.2L12 22l-2-5.2-5 2.2 2.2-5L2 12l5.200-2L5 5l5 2.2Z',
  rede: 'M4 4.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8.5L7 21.5v-4H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z', teile: 'M7 7h9.500a3 3 0 0 1 3 3v2.500M17 17H7.500a3 3 0 0 1-3-3v-2.5M9.500 4 6.5 7l3 3M14.500 14l3 3-3 3', merke: 'M6.500 3.5h11v17L12 16.5l-5.5 4Z', auge: 'M2 12s3.600-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  haus: 'M3.500 11 12 4l8.500 7v9h-6v-6h-5v6h-6Z', suche: 'M10.500 4a6.500 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.500 15.5l5 5', plus: 'M12 4.5v15M4.500 12h15', glocke: 'M12 3a6 6 0 0 0-6 6v4.500L4 17h16l-2-3.5V9a6 6 0 0 0-6-6ZM9.500 20h5', profil: 'M12 3.5a4.200 4.2 0 1 0 0 8.5 4.2 4.2 0 0 0 0-8.5ZM4 20.5c.5-4 3.8-6 8-6s7.500 2 8 6', punkte: 'M5 12h.01M12 12h.01M19 12h.01', ton: 'M4 9.5h3.500L12 5.5v13l-4.5-4H4ZM15.500 9a4 4 0 0 1 0 6M18 6.5a7.500 7.5 0 0 1 0 11', stumm: 'M4 9.5h3.500L12 5.5v13l-4.5-4H4ZM16 9.5l5 5M21 9.5l-5 5', spiel: 'M7 4.5v15l12-7.5Z', note: 'M9 18.5V5.500l10-2v13M9 18.5a2.500 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 16.5a2.500 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z', duett: 'M3.500 5h8v14h-8ZM12.500 5h8v14h-8Z', live: 'M12 9.5a2.500 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4.5a11 11 0 0 0 0 15M20 4.5a11 11 0 0 1 0 15',
};
export type Iconname = keyof typeof ICON;
export const Icon = ({ n, voll }: { n: Iconname; voll?: boolean }) => <svg className={`icon${voll ? ' voll' : ''}`} viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[n]} /></svg>;
/** Eigene Zeichen der erfundenen Netzwerke */
export function Netzlogo({ n }: { n: Netzname }) {
  return <svg className="netzlogo" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" className={`grund-${n}`} />
    {n === 'gewitter' ? <><path d="M14 27a7 7 0 0 1 .6-14A10 10 0 0 1 33.5 14.5 6.5 6.5 0 0 1 34 27.5Z" fill="#fff" /><path d="M26.500 20 18 31.5h5.500L21.500 41 31 28.5h-5.5Z" fill="#ffd84a" stroke="#1b4f9c" strokeWidth="1.6" strokeLinejoin="round" /></>
      : n === 'boom' ? <><path d="m24 6 3.6 7.6 7.6-3.6-1.8 8.2L42 20.5l-6 5.8 5 6.7-8.4.6L31.500 42 24 37l-7.5 5-1.1-8.4-8.4-.6 5-6.7-6-5.8 8.6-2.3L12.800 10l7.600 3.6Z" fill="#fff" /><circle cx="24" cy="24.5" r="7.5" fill="none" stroke="#c2361c" strokeWidth="3" /><path d="m17.500 18 5 2.5M30.500 18l-5 2.5" stroke="#c2361c" strokeWidth="2.6" strokeLinecap="round" /></>
        : <><path d="M15 40 20 9h8l5 31Z" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /><path d="M24 35 34.5 13" stroke="#1ee0a8" strokeWidth="3.4" strokeLinecap="round" /><path d="M24 35 13.5 13" stroke="#fff" strokeOpacity=".3" strokeWidth="3.4" strokeLinecap="round" /><circle cx="31" cy="20.5" r="4" fill="#1ee0a8" /></>}</svg>;
}
export function Netzkacheln() {
  const d = useAnsicht('netze'), { gehe } = useApp(); if (!d) return null;
  return <div className="netzkacheln">{d.map(x => <button key={x.id} onClick={() => gehe({ art: 'netz', id: x.id })}><Netzlogo n={x.id} /><span><b>{x.name}</b><small>{zahl(x.follower)} Follower</small></span>{x.neu > 0 && <em aria-label={`${x.neu} neu`}>{x.neu}</em>}</button>)}</div>;
}

/* ---------- Bilder ---------- */
const STANDBILD = { tor: 2.35, taktik: 5.5, trikot: 2.5 } as Partial<Record<Szene['motiv'], number>>;
export const sparsam = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Eine Szene als Bild oder, mit `laeuft`, als Video. */
export function Bild({ s, laeuft, art = 'quadrat', titel }: { s: Szene; laeuft?: boolean; art?: 'quadrat' | 'hoch' | 'voll' | 'breit'; titel: string }) {
  const ref = useRef<HTMLCanvasElement>(null), zeit = useRef(0), schluessel = JSON.stringify(s);
  useEffect(() => {
    const k = ref.current!, c = k.getContext('2d')!, szene = JSON.parse(schluessel) as Szene; let bild = 0, letzte = 0, sichtbar = false;
    const male = (t: number) => { if (!sichtbar) return; const q = Math.min(2, devicePixelRatio || 1), b = Math.round(k.clientWidth * q), h = Math.round(k.clientHeight * q); if (!b || !h) return; if (k.width !== b || k.height !== h) { k.width = b; k.height = h; } if (drei() ? !film(c, b, h, aufnahme, t) : (zeichne(c, b, h, szene, t), false)) grund(b, h); else if (drei()) farbfilter(c, b, h, szene.filter); };
    // Bilder mit Menschen kommen aus dem 3D-Studio. Bis das Bild da ist, steht dort eine ruhige Fläche in Vereinsfarbe.
    const drei = () => IN_3D.has(szene.motiv) && !!szene.leute?.length && geht3d(), aufnahme = { motiv: szene.motiv, farbe: szene.farbe, saat: szene.saat, leute: szene.leute ?? [], ...(szene.sprecher !== undefined && { sprecher: szene.sprecher }) }, grund = (b: number, h: number) => { const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, misch(szene.farbe, -0.55)); v.addColorStop(1, '#0d0e10'); c.fillStyle = v; c.fillRect(0, 0, b, h); };
    let nr = 0; const standbild = async () => {
      if (!sichtbar) return; const q = Math.min(2, devicePixelRatio || 1), b = Math.round(k.clientWidth * q), h = Math.round(k.clientHeight * q), meine = ++nr; if (!b || !h) return; if (k.width !== b || k.height !== h) { k.width = b; k.height = h; grund(b, h); }
      const x = await foto(b, h, aufnahme, () => sichtbar && meine === nr); if (sichtbar && meine === nr) { if (x) { c.drawImage(x, 0, 0, b, h); farbfilter(c, b, h, szene.filter); } else if (!geht3d()) zeichne(c, b, h, szene, zeit.current || (STANDBILD[szene.motiv] ?? 1.6)); } x?.close();
    };
    const ruhend = () => { if (drei() && !zeit.current) void standbild(); else male(zeit.current || (STANDBILD[szene.motiv] ?? 1.6)); }, o = new ResizeObserver(() => { if (!laeuft) ruhend(); }); o.observe(k);
    // iOS begrenzt den Speicher aller Zeichenflächen zusammen. Nur Bilder in der Nähe des Bildschirms behalten deshalb ihre Fläche.
    const leere = () => { k.width = k.height = 0; };
    // 30 Bilder je Sekunde genügen und schonen den Akku.
    const lauf = (jetzt: number) => { bild = requestAnimationFrame(lauf); if (jetzt - letzte < 32) return; if (letzte) zeit.current += Math.min(0.1, (jetzt - letzte) / 1000); letzte = jetzt; male(zeit.current); }; 
    const blick = new IntersectionObserver(l => { const da = l.at(-1)!.isIntersecting; if (da === sichtbar) return; sichtbar = da; cancelAnimationFrame(bild); letzte = 0; if (!da) return leere(); ruhend(); if (laeuft) bild = requestAnimationFrame(lauf); }, { rootMargin: '400px' }); blick.observe(k);
    return () => { cancelAnimationFrame(bild); o.disconnect(); blick.disconnect(); leere(); };
  }, [schluessel, laeuft]);
  return <canvas ref={ref} className={`bild ${art}`} role="img" aria-label={titel} />;
}
export const szene = (b: Netzbeitrag, i = 0): Szene => ({ motiv: b.motive[i] ?? 'stadion', farbe: b.farbe, saat: b.id * 7 + i, leute: b.leute, schrift: b.schrift, ruecken: b.ruecken, filter: b.filter, ...(b.sendung !== null && b.sprecher !== null && !i && { sprecher: b.sprecher }) });
export const FILTERCSS = { normal: '', gold: 'sepia(.45) saturate(1.3)', grau: 'grayscale(1) contrast(1.1)', nacht: 'brightness(.7) saturate(.8) hue-rotate(15deg)' };
export const Foto = ({ src, filter, art = 'quadrat' }: { src: string; filter: Netzbeitrag['filter']; art?: 'quadrat' | 'hoch' | 'voll' | 'breit' }) => <img className={`bild ${art}`} src={src} alt="Dein Foto" style={{ filter: FILTERCSS[filter] || undefined }} />;
const beschreibung = (b: Netzbeitrag) => `Bild zu: ${b.text}`;
/** `karte`: im Feed läuft ein eigenes Video stumm von selbst und hat eine Taste für den Ton. */
export function Beitragsbild({ b, i = 0, laeuft, art, ton, onStumm, karte }: { b: Netzbeitrag; i?: number; laeuft?: boolean; art?: 'quadrat' | 'hoch' | 'voll' | 'breit'; ton?: boolean; onStumm?: () => void; karte?: boolean }) {
  if (b.foto && i === 0) return <Foto src={b.foto} filter={b.filter} art={art} />; const bild = <Bild s={szene(b, i)} laeuft={laeuft} art={art} titel={beschreibung(b)} />;
  return b.video && i === 0 ? <Eigenvideo v={b.video} filter={b.filter} laeuft={laeuft ?? (karte && !sparsam())} knopf={karte} ton={ton} onStumm={onStumm} art={art} titel={`Dein Video zu: ${b.text}`} ersatz={bild} /> : bild;
}
/** Mehrere Bilder zum Wischen, dazu Punkte und auf dem iPad Tasten */
export function Karussell({ b, onDoppelt }: { b: Netzbeitrag; onDoppelt?: () => void }) {
  const ref = useRef<HTMLDivElement>(null), [i, setI] = useState(0), zuletzt = useRef(0), n = Math.max(1, b.motive.length), zu = (x: number) => ref.current!.scrollTo({ left: x * ref.current!.clientWidth, behavior: 'smooth' });
  return <div className="karussell" onClick={e => { if (e.timeStamp - zuletzt.current < 320) { onDoppelt?.(); zuletzt.current = 0; } else zuletzt.current = e.timeStamp; }}><div ref={ref} className="streifen" onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{Array.from({ length: n }, (_, x) => <Beitragsbild key={x} b={b} i={x} art="hoch" karte />)}</div>
    {n > 1 && <>{i > 0 && <button className="links" aria-label="Vorheriges Bild" onClick={e => { e.stopPropagation(); zu(i - 1); }}>‹</button>}{i < n - 1 && <button className="rechts" aria-label="Nächstes Bild" onClick={e => { e.stopPropagation(); zu(i + 1); }}>›</button>}<span className="nr">{i + 1}/{n}</span><span className="punkte" aria-hidden="true">{Array.from({ length: n }, (_, x) => <i key={x} className={x === i ? 'an' : ''} />)}</span></>}</div>;
}

/* ---------- Konten und Text ---------- */
export const Avatar = ({ k, gross, ring }: { k: Pick<Konto, 'farbe' | 'kurz'>; gross?: boolean; ring?: 'neu' | 'alt' }) => <span className={`avatar${gross ? ' gross' : ''}${ring ? ` ring ${ring}` : ''}`}><i style={{ background: k.farbe, color: hell(k.farbe) ? '#111' : '#fff' }}>{k.kurz}</i></span>;
export const Haken = () => <svg className="haken" viewBox="0 0 16 16" role="img" aria-label="Bestätigtes Konto"><path d="m8 .8 1.9 1.5 2.4-.2.8 2.3 2.1 1.2-.6 2.4.6 2.4-2.1 1.2-.8 2.3-2.4-.2L8 15.2l-1.9-1.5-2.4.2-.8-2.3L.8 10.4 1.4 8 .8 5.6l2.100-1.2.8-2.3 2.4.2Z" /><path d="m4.800 8.2 2.2 2.2 4.2-4.6" /></svg>;
/** Zeigt Schlagwörter als Tasten, die die Suche öffnen. */
export const Mittext = ({ t, tag }: { t: string; tag: (x: string) => void }) => <>{t.split(/(#[\p{L}\p{N}]+)/u).map((x, i) => i % 2 ? <button key={i} className="link schlagwort" onClick={() => tag(x)}>{x}</button> : <Fragment key={i}>{x}</Fragment>)}</>;
export interface Wege { netz: Netzname; mache: (a: Aktion) => Promise<string | null | undefined>; profil: (id: string) => void; tag: (x: string) => void; zitiere: (b: Netzbeitrag, duett?: boolean) => void }
/** Führt eine Aktion aus, zeigt ihren Hinweis und lädt neu. */
export function useMache() { const { tu, neu, melde } = useApp(); return async (a: Aktion) => { const r = await tu(kern.netz(a)); if (r) melde(r); neu(); return r; }; }

export function Kommentare({ b, wege }: { b: Netzbeitrag; wege: Wege }) {
  const [auf, setAuf] = useState<number | null>(null), [wie, setWie] = useState(ANTWORTWAHL[0]), [t, setT] = useState(ANTWORTWAHL[0].text), [laeuft, setLaeuft] = useState(false), ziel = b.kommentare.find(k => k.nr === auf), voll = b.kommentare.filter(k => k.art === 'ich').length >= 3;
  const NAME = { lob: 'Loben', dank: 'Danken', konter: 'Widersprechen', witz: 'Scherzen' };
  return <div className="kommentare"><ul>{b.kommentare.map(k => <li key={k.nr} className={k.auf ? 'antwort-auf' : ''}><button className="link" aria-label={`Profil von ${k.konto.name}`} onClick={() => k.konto.id && wege.profil(k.konto.id)}><Avatar k={k.konto} /></button><div><b>{k.konto.name}{k.konto.verifiziert && <Haken />}</b><p>{k.auf && <span className="an">@{k.auf} </span>}{k.text}</p>{k.art !== 'ich' && !voll && <button className="link" onClick={() => setAuf(auf === k.nr ? null : k.nr)}>{auf === k.nr ? 'Nicht antworten' : 'Antworten'}</button>}</div><button className="akt" aria-pressed={k.mag} aria-label="Kommentar gefällt mir" onClick={() => wege.mache({ art: 'magKommentar', id: b.id, nr: k.nr })}><Icon n="herz" voll={k.mag} />{k.likes > 0 && zahl(k.likes)}</button></li>)}</ul>
    {!b.kommentare.length && <p className="unter">Noch keine Kommentare.</p>}
    {voll ? <p className="unter">Du hast hier genug geschrieben.</p> : <form onSubmit={async e => { e.preventDefault(); if (laeuft) return; setLaeuft(true); await wege.mache({ art: 'kommentiere', id: b.id, wie: wie.id, text: t, ...(auf !== null && { auf }) }); setLaeuft(false); setAuf(null); }}>{ziel && <small>Antwort an {ziel.konto.name}</small>}<div className="arten">{ANTWORTWAHL.map(x => <button type="button" key={x.id} aria-pressed={wie.id === x.id} onClick={() => { setWie(x); setT(x.text); }}>{NAME[x.id]}</button>)}</div><div className="eingabe"><input aria-label="Dein Kommentar" maxLength={280} value={t} onChange={e => setT(e.target.value)} /><button className="haupt" disabled={!t.trim() || laeuft}>Senden</button></div></form>}</div>;
}
export function Abstimmung({ b, wege }: { b: Netzbeitrag; wege: Wege }) {
  const u = b.umfrage; if (!u) return null; const vorn = Math.max(...u.stimmen);
  return <div className="umfrage">{u.frage && <b>{u.frage}</b>}{u.optionen.map((o, i) => u.offen ? <div key={i} className={u.stimmen[i] === vorn ? 'vorn' : ''}><i style={{ width: `${u.stimmen[i]}%` }} /><span>{o}{u.meine === i ? ' (deine Wahl)' : ''}</span><b>{u.stimmen[i]} %</b></div> : <button key={i} onClick={() => wege.mache({ art: 'stimme', id: b.id, nr: i })}>{o}</button>)}<small>{zahl(u.stimmenZahl)} Stimmen</small></div>;
}
const MAG: Record<Netzname, Iconname> = { gewitter: 'blitz', boom: 'boom', trak: 'herz' };
export function Taste({ n, an, name, wert, onClick }: { n: Iconname; an?: boolean; name: string; wert?: ReactNode; onClick: () => void }) { return <button className="akt" aria-pressed={an} aria-label={name} onClick={onClick}><Icon n={n} voll={an} />{wert}</button>; }
export const Magtaste = ({ b, wege }: { b: Netzbeitrag; wege: Wege }) => <Taste n={MAG[wege.netz]} an={b.mag} name="Gefällt mir" wert={zahl(b.likes)} onClick={() => wege.mache({ art: 'mag', id: b.id })} />;
/** Weitere Möglichkeiten zu einem Beitrag */
export function Mehrmenue({ b, wege }: { b: Netzbeitrag; wege: Wege }) {
  const [auf, setAuf] = useState(false), [text, setText] = useState<string | null>(null), { gehe } = useApp(), los = (a: Aktion) => { setAuf(false); void wege.mache(a); };
  return <><Taste n="punkte" name="Mehr zu diesem Beitrag" onClick={() => setAuf(true)} />{auf && <Fenster titel="Beitrag" zu={() => { setAuf(false); setText(null); }}>{text !== null ? <div className="schreiben"><textarea rows={5} aria-label="Text" value={text} onChange={e => setText(e.target.value)} /><div className="fuss"><button className="haupt" disabled={!text.trim()} onClick={() => { los({ art: 'bearbeite', id: b.id, text }); setText(null); }}>Speichern</button></div></div> : <div className="auswahl">
    {b.ich ? <><button onClick={() => los({ art: 'hefte', id: b.id })}>{b.angeheftet ? 'Nicht mehr anheften' : 'Im Profil anheften'}</button>{b.tage <= 1 && <button onClick={() => setText(b.text)}>Text bearbeiten</button>}<button className="rot" onClick={() => los({ art: 'loesche', id: b.id })}>Löschen</button></>
      : <><button onClick={() => { setAuf(false); wege.zitiere(b); }}>{wege.netz === 'gewitter' ? 'Zitieren' : 'In eigenem Beitrag zitieren'}</button><button onClick={() => { setAuf(false); wege.profil(b.konto.id); }}>Profil ansehen</button><button onClick={() => los({ art: 'stumm', konto: b.konto.id })}>Konto stummschalten</button></>}{b.spieler && <button onClick={() => gehe({ art: 'spieler', id: b.spieler! })}>Spielerdaten ansehen</button>}</div>}</Fenster>}</>;
}
const GERUECHT = { offen: 'Gerücht', wahr: 'Gerücht, bestätigt', falsch: 'Falschmeldung' };
export const Geruechtmarke = ({ g }: { g: Netzbeitrag['geruecht'] }) => g && <small className={`marke-geruecht ${g}`}>{GERUECHT[g]}</small>;
export const Zitat = ({ b }: { b: Netzbeitrag }) => b.zitat && !b.duett ? <blockquote className="zitat"><b>{b.zitat.name}</b><p>{b.zitat.text}</p></blockquote> : null;
const Kopf = ({ b, wege }: { b: Netzbeitrag; wege: Wege }) => <header><button className="link konto" onClick={() => b.konto.id && wege.profil(b.konto.id)}><Avatar k={b.konto} /><span><b>{b.konto.name}{b.konto.verifiziert && <Haken />}</b><small>@{b.konto.handle} · {b.ort && !b.werbung ? `${b.ort} · ` : ''}{b.werbung ? `Anzeige für ${b.werbung}` : b.wann}{b.bearbeitet ? ' · bearbeitet' : ''}</small></span></button><Mehrmenue b={b} wege={wege} /></header>;

/** Ein Beitrag auf geWITTER oder SinsterBoom */
export function Beitragskarte({ b, wege, offen }: { b: Netzbeitrag; wege: Wege; offen?: boolean }) {
  const [auf, setAuf] = useState(!!offen), boom = wege.netz === 'boom', [knall, setKnall] = useState(0), doppelt = () => { setKnall(x => x + 1); if (!b.mag) void wege.mache({ art: 'mag', id: b.id }); };
  const aktionen = <div className="aktionen">{boom ? <><Magtaste b={b} wege={wege} /><Taste n="rede" name="Kommentare" wert={zahl(b.kommentarZahl)} onClick={() => setAuf(!auf)} /></> : <><Taste n="rede" name="Antworten" wert={zahl(b.kommentarZahl)} onClick={() => setAuf(!auf)} /><Magtaste b={b} wege={wege} /></>}{!b.ich && <Taste n="teile" an={b.geteilt} name={boom ? 'Teilen' : 'Weiterdonnern'} wert={zahl(b.geteiltZahl)} onClick={() => wege.mache({ art: 'teile', id: b.id })} />}{!boom && <span className="akt stumpf" title="Aufrufe"><Icon n="auge" />{zahl(b.aufrufe)}</span>}<Taste n="merke" an={b.gemerkt} name="Merken" onClick={() => wege.mache({ art: 'merke', id: b.id })} /></div>;
  return <article className={`beitrag ${boom ? 'mitbild' : ''}`}>{b.angeheftet && <small className="fest">Angeheftet</small>}<Kopf b={b} wege={wege} /><Geruechtmarke g={b.geruecht} />
    {boom && <div className="flaeche"><Karussell b={b} onDoppelt={doppelt} />{knall > 0 && <span key={knall} className="knall" aria-hidden="true"><Icon n="boom" voll /></span>}</div>}{boom && aktionen}
    <p className="inhalt-text">{boom && <b>{b.konto.handle} </b>}<Mittext t={b.text} tag={wege.tag} /></p>{!boom && b.motive.length > 0 && <Beitragsbild b={b} art="breit" karte />}{b.sendung !== null && <Sendungstaste id={b.sendung} />}<Zitat b={b} /><Abstimmung b={b} wege={wege} />{!boom && aktionen}
    {auf ? <Kommentare b={b} wege={wege} /> : boom && b.kommentare.length > 0 && <button className="link mehr" onClick={() => setAuf(true)}>Alle {zahl(b.kommentarZahl)} Kommentare ansehen</button>}</article>;
}
