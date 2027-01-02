/** Einen eigenen Beitrag für eines der drei Netzwerke verfassen. */
import { useState } from 'react';
import type { Netzbeitrag } from '../netzansichten.ts';
import type { NeuerBeitrag } from '../kern/netz.ts';
import type { Umfrageart } from '../kern/netztexte.ts';
import type { Thema, Ton } from '../kern/medien.ts';
import type { Filter, Form, Motiv, Netzname } from '../kern/typen.ts';
import { spiele, stoppe } from './klang.ts';
import { entferneVideo, legeVideo, MAX_JE_KARRIERE, MAX_SEKUNDEN } from '../speicher/videos.ts';
import { Eigenvideo, pruefeVideo, standbildAb, type Auswahl } from './Eigenvideo.tsx';
import { kern } from './kern.ts';
import { Bild, Foto, sparsam, useMache } from './Netzteile.tsx';
import { Fenster, useAnsicht, useApp, Wahl } from './teile.tsx';

export interface Vorgabe { zitat?: Netzbeitrag; duett?: boolean }
const FORMEN: Record<Netzname, [Form, string][]> = { meckerecke: [['text', 'Nur Text'], ['foto', 'Mit Bild']], linsensalat: [['foto', 'Foto'], ['karussell', 'Karussell'], ['story', 'Story']], zappelfilm: [['video', 'Video']] };
/** Verkleinert ein Foto auf dem Gerät. Es verlässt den Spielstand nicht. */
async function verkleinere(d: File): Promise<string> {
  const url = URL.createObjectURL(d);
  try { const b = new Image(); b.src = url; await b.decode(); const q = Math.min(1, 720 / Math.max(b.naturalWidth, b.naturalHeight)), k = document.createElement('canvas'); k.width = Math.round(b.naturalWidth * q); k.height = Math.round(b.naturalHeight * q); k.getContext('2d')!.drawImage(b, 0, 0, k.width, k.height); for (const guete of [0.75, 0.55, 0.35, 0.2]) { const t = k.toDataURL('image/jpeg', guete); if (t.length <= 160_000) return t; } throw new Error(); }
  catch { throw new Error('Dieses Foto lässt sich nicht verwenden.'); } finally { URL.revokeObjectURL(url); }
}
export function Verfassen({ netz, vorgabe, zu, fertig }: { netz: Netzname; vorgabe: Vorgabe; zu: () => void; fertig: () => void }) {
  const d = useAnsicht('beitragswahl'), n = useAnsicht('netzwahl', netz), mache = useMache(), { tu } = useApp(), [form, setForm] = useState<Form>(FORMEN[netz][0][0]), [motive, setMotive] = useState<Motiv[]>([]), [foto, setFoto] = useState<string | null>(null), [video, setVideo] = useState<Auswahl | null>(null), [von, setVon] = useState(0), [filter, setFilter] = useState<Filter>('normal'), [klang, setKlang] = useState(0), [hoert, setHoert] = useState(false), [laeuft, setLaeuft] = useState(false), [liest, setLiest] = useState(false);
  const [id, setId] = useState<Thema | null>(vorgabe.zitat ? 'frei' : null), [ton, setTon] = useState<Ton>('sachlich'), [spieler, setSpieler] = useState(''), [eigen, setEigen] = useState<string | null>(null), [umfrage, setUmfrage] = useState<'' | Umfrageart | 'eigene'>(''), [frage, setFrage] = useState(''), [wahl, setWahl] = useState(['', '', '', '']);
  if (!d || !n || !d.themen.length) return null;
  const t = d.themen.find(x => x.id === id) ?? d.themen[0], wer = t.spieler.find(s => s.id === spieler) ?? t.spieler[0], text = eigen ?? t.text[ton].replaceAll('{s}', wer?.name ?? ''), dauer = Math.min(MAX_SEKUNDEN, video?.laenge ?? MAX_SEKUNDEN), bild = form !== 'text', karussell = form === 'karussell';
  const waehle = (m: Motiv) => { setFoto(null); setVideo(null); setMotive(l => karussell ? l.includes(m) ? l.filter(x => x !== m) : [...l, m].slice(-4) : [m]); }, szene = (m: Motiv) => ({ motiv: m, farbe: n.farbe, saat: 21, schrift: n.ergebnis, filter, leute: t.braucht && n.figuren[wer?.id] ? [n.figuren[wer.id], ...n.team.filter(x => x.id !== wer.id)] : n.imVerein.includes(m) ? n.team : n.ich }), genug = !bild || !!foto || !!video || motive.length >= (karussell ? 2 : 1), schliesse = () => { stoppe(); zu(); };
  const los = async () => {
    setLaeuft(true); let id: string | null = null;
    // Zuerst kommt das Video in seinen eigenen Speicher, dann entsteht der Beitrag dazu.
    if (bild && video) { id = await tu((async () => legeVideo((await kern.videos()).platz, video.datei, { quer: video.quer, bild: von > 0 ? await standbildAb(video.datei, von) ?? video.bild : video.bild }))()) ?? null; if (!id) { setLaeuft(false); return; } }
    const b: NeuerBeitrag = { netz, form, thema: t.id, ton, text, ...(t.braucht && { spieler: wer.id }), ...(bild && { motive, filter, ...(foto && { foto }), ...(id && { video: { id, von, dauer } }) }), ...(netz === 'zappelfilm' && !id && { klang }), ...(vorgabe.zitat && { zitat: vorgabe.zitat.id, duett: vorgabe.duett }), ...(umfrage && { umfrage: umfrage === 'eigene' ? { frage, optionen: wahl } : { art: umfrage } }) };
    const r = await mache({ art: 'poste', b }); setLaeuft(false); if (r) { stoppe(); fertig(); } else if (id) void entferneVideo(id).catch(() => {});
  };
  return <Fenster titel={vorgabe.duett ? 'Duett aufnehmen' : 'Neuer Beitrag'} zu={schliesse}><div className="schreiben verfassen">
    {vorgabe.zitat && <blockquote className="zitat"><b>{vorgabe.zitat.konto.name}</b><p>{vorgabe.zitat.text}</p></blockquote>}
    {FORMEN[netz].length > 1 && <Wahl name="Format" wert={form} optionen={FORMEN[netz]} onWahl={f => { setForm(f); setMotive(l => l.slice(0, f === 'karussell' ? 4 : 1)); if (f === 'karussell') { setFoto(null); setVideo(null); } }} />}
    {bild && <><h3>{netz === 'zappelfilm' ? 'Video' : karussell ? 'Bilder (zwei bis vier)' : 'Bild'}</h3>
      {(foto || video || motive.length > 0) && <div className="vorschau">{video ? <Eigenvideo v={{ id: 'vorschau', von, dauer }} datei={video} filter={filter} laeuft={!sparsam()} knopf art={netz === 'zappelfilm' || form === 'story' ? 'voll' : 'hoch'} titel="Vorschau deines Videos" /> : foto ? <Foto src={foto} filter={filter} art={form === 'story' ? 'voll' : 'hoch'} /> : <Bild s={szene(motive.at(-1)!)} laeuft={netz === 'zappelfilm'} art={netz === 'zappelfilm' || form === 'story' ? 'voll' : 'hoch'} titel="Vorschau" />}</div>}
      {!karussell && <><label className="knopf">{liest ? 'Video wird geprüft …' : video ? 'Anderes Video wählen' : 'Eigenes Video wählen'}<input type="file" accept="video/*" disabled={liest} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setLiest(true); const r = await tu(pruefeVideo(f)); setLiest(false); if (r) { stoppe(); setHoert(false); setVideo(r); setVon(0); setFoto(null); setMotive([]); } }} /></label>
        {video && video.laenge > dauer + 0.5 && <label className="feld">Ausschnitt ab {Math.floor(von / 60)}:{String(Math.floor(von % 60)).padStart(2, '0')}<input type="range" min={0} max={Math.floor(video.laenge - dauer)} step={1} value={von} onChange={e => setVon(Number(e.target.value))} /></label>}
        <p className="unter">{video ? `Gezeigt werden ${Math.round(dauer)} Sekunden mit Originalton. ` : ''}Das Video bleibt auf deinem Gerät und wird nirgendwo hochgeladen. Möglich sind {MAX_SEKUNDEN} Sekunden. Die {MAX_JE_KARRIERE} neuesten Videos bleiben abspielbar, ältere zeigen ein Standbild. Eine gesicherte Spielstand-Datei enthält keine Videos.</p></>}
      {netz !== 'zappelfilm' && !karussell && <><label className="knopf">Eigenes Foto wählen<input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = await tu(verkleinere(f)); if (r) { setFoto(r); setVideo(null); setMotive([]); } }} /></label><p className="unter">Das Foto bleibt auf deinem Gerät und wird mit dem Spielstand gesichert. Gespeichert werden die zehn neuesten.</p></>}
      <h3>Oder ein Motiv aus dem Spiel</h3>
      <div className="motive">{n.motive.map(([m, name]) => <button key={m} aria-pressed={motive.includes(m)} onClick={() => waehle(m)}><Bild s={{ ...szene(m), filter: 'normal' }} titel="" /><small>{karussell && motive.includes(m) ? `${motive.indexOf(m) + 1}. ` : ''}{name}</small></button>)}</div>
      <h3>Filter</h3><Wahl name="Filter" wert={filter} optionen={n.filter} onWahl={setFilter} />
      {netz === 'zappelfilm' && !video && <><h3>Klang</h3><div className="leiste"><select aria-label="Klang" value={klang} onChange={e => { const x = Number(e.target.value); setKlang(x); if (hoert) spiele(x); }}>{n.klaenge.map(([i, x]) => <option key={i} value={i}>{x}</option>)}</select><button aria-pressed={hoert} onClick={() => { if (hoert) stoppe(); else spiele(klang); setHoert(!hoert); }}>{hoert ? 'Stopp' : 'Anhören'}</button></div></>}</>}
    <label className="feld">Thema<select value={t.id} onChange={e => { setId(e.target.value as Thema); setEigen(null); }}>{d.themen.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><p className="unter">{t.hinweis}</p>
    {t.braucht && <label className="feld">Spieler<select value={wer.id} onChange={e => { setSpieler(e.target.value); setEigen(null); }}>{t.spieler.map(s => <option key={s.id} value={s.id}>{s.name} (Form {s.form > 0 ? '+' : ''}{s.form})</option>)}</select></label>}
    <h3>Ton</h3><Wahl name="Ton" wert={ton} optionen={d.toene} onWahl={x => { setTon(x); setEigen(null); }} />
    <label className="feld">Text<textarea rows={4} maxLength={n.zeichen} value={text} onChange={e => setEigen(e.target.value)} /></label><p className="unter">Noch {n.zeichen - text.length} Zeichen. Schlagwörter mit # sind möglich. Die Reaktionen richten sich nach Thema, Ton und Lage, nicht nach einzelnen Wörtern.</p>
    {netz === 'meckerecke' && <><label className="feld">Umfrage<select value={umfrage} onChange={e => setUmfrage(e.target.value as typeof umfrage)}><option value="">Keine</option>{Object.entries(n.umfragen).map(([k, x]) => <option key={k} value={k}>{x}</option>)}<option value="eigene">Eigene Umfrage</option></select></label>
      {umfrage === 'eigene' && <><label className="feld">Frage<input maxLength={80} value={frage} onChange={e => setFrage(e.target.value)} /></label>{wahl.map((x, i) => <label key={i} className="feld">Antwort {i + 1}{i > 1 ? ' (freiwillig)' : ''}<input maxLength={30} value={x} onChange={e => setWahl(wahl.map((y, k) => k === i ? e.target.value : y))} /></label>)}</>}</>}
    <div className="fuss"><button className="haupt" disabled={!text.trim() || !genug || laeuft} onClick={los}>Veröffentlichen</button>{!genug && <span className="unter">{karussell ? 'Wähle mindestens zwei Bilder.' : 'Wähle zuerst ein Bild.'}</span>}</div></div></Fenster>;
}
