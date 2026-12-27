import { useState } from 'react';
import type { Thema, Ton } from '../kern/medien.ts';
import type { Stimme } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { Fenster, Karte, useAnsicht, useApp, Wahl, Wappen, zeige } from './teile.tsx';

const ART: Record<Stimme, string> = { fan: 'Fan', gegner: 'Gegnerischer Fan', presse: 'Presse', talk: 'Talkshow', spieler: 'Spieler', vorstand: 'Vereinsführung', verein: 'Verein', trainer: 'Trainer', ich: 'Du' };
const laune = (n: number) => n >= 78 ? 'begeistert' : n >= 63 ? 'zufrieden' : n >= 48 ? 'gemischt' : n >= 34 ? 'verärgert' : 'aufgebracht', ruf = (n: number) => n >= 80 ? 'sehr hoch' : n >= 60 ? 'hoch' : n >= 40 ? 'angeschlagen' : 'gering';
const zahl = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString('de', { maximumFractionDigits: 1 })} Mio.` : n >= 10_000 ? `${Math.round(n / 1000)} Tsd.` : n.toLocaleString('de');
const Wert = ({ name, n, text }: { name: string; n: number; text: string }) => <div className="stimmung"><span>{name}</span><b>{text}</b><i role="img" aria-label={`${n} von 100`}><em style={{ width: `${n}%` }} /></i></div>;

export function Medien() {
  const d = useAnsicht('medien'), { tu, neu, gehe } = useApp(), [nur, setNur] = useState<'alle' | 'verein' | 'ich'>('alle'), [schreibt, setSchreibt] = useState(false), [zahlSichtbar, setZahl] = useState(20); if (!d) return null;
  const l = d.beitraege.filter(b => nur === 'alle' || (nur === 'ich' ? b.art === 'ich' : b.eigener)), offen = d.fragen.filter(f => f.gewaehlt === undefined), fertig = d.fragen.filter(f => f.gewaehlt !== undefined).slice(0, 3);
  return <><h1>Medien</h1><p className="unter">Alle Beiträge, Namen von Fans und Redaktionen und alle Zitate sind erfunden.</p>
    <div className="raster">
      {d.dabei && <Karte titel="Öffentlichkeit"><Wert name="Stimmung der Fans" n={d.stimmung} text={laune(d.stimmung)} /><Wert name="Deine Glaubwürdigkeit" n={d.glaube} text={ruf(d.glaube)} />
        {d.ansage && <p>Dein öffentliches Ziel: mindestens Platz {d.ansage}.</p>}{d.wort.map((x, i) => <p key={i}>Dein Wort: {x.name} bleibt{x.art === 'trainer' ? ' Trainer' : ''}. Gilt bis {zeige(x.bis)}.</p>)}
        <button className="haupt" disabled={!!d.sperre} onClick={() => setSchreibt(true)}>Beitrag schreiben</button>{d.sperre && <p className="unter">{d.sperre}</p>}</Karte>}
      {d.dabei && <Karte titel="Fragen der Medien">{!offen.length && !fertig.length && <p className="unter">Zurzeit möchte niemand etwas von dir wissen.</p>}<ul className="post">{offen.map(f => <li key={f.id} className="neu"><span className="von">{f.name}</span><small>bis {zeige(f.frist)}</small><b>{f.text}</b><div className="antworten">{f.antworten.map((a, i) => <button key={i} onClick={async () => { await tu(kern.medienantwort(f.id, i)); neu(); }}>{a}</button>)}</div></li>)}
        {fertig.map(f => <li key={f.id}><span className="von">{f.name}</span><small>{zeige(f.datum)}</small><b>{f.text}</b>{f.gewaehlt! >= 0 && <p className="deine">Deine Antwort: {f.antworten[f.gewaehlt!]}</p>}<p>{f.folge}</p></li>)}</ul></Karte>}
    </div>
    <div className="leiste"><Wahl name="Beiträge" wert={nur} optionen={d.dabei ? [['alle', 'Alle'], ['verein', 'Mein Verein'], ['ich', 'Meine']] : [['alle', 'Alle'], ['ich', 'Meine']]} onWahl={x => { setNur(x); setZahl(20); }} /></div>
    {l.length ? <div className="feed">{l.slice(0, zahlSichtbar).map(b => <article key={b.id} className={`karte ${b.art}`}><header>{b.v && b.art !== 'ich' && <Wappen v={b.v} />}<div><b>{b.name}</b><small>{ART[b.art]}, {zeige(b.datum)}</small></div></header><p>{b.text}</p><small>{zahl(b.likes)} Gefällt mir</small>
      {b.kommentare.length > 0 && <ul>{b.kommentare.map((k, i) => <li key={i}><b>{k.name}</b>{k.art !== 'fan' && <small> {ART[k.art]}</small>}<p>{k.text}</p></li>)}</ul>}{b.spieler && <button className="link antwort" onClick={() => gehe({ art: 'spieler', id: b.spieler! })}>Spieler ansehen</button>}</article>)}</div> : <Karte><p className="leer">{nur === 'ich' ? 'Du hast noch nichts veröffentlicht.' : 'Noch gibt es keine Beiträge. Lass die Zeit weiterlaufen.'}</p></Karte>}
    {l.length > zahlSichtbar && <button onClick={() => setZahl(zahlSichtbar + 20)}>Ältere Beiträge zeigen</button>}
    {schreibt && <Schreiben zu={() => setSchreibt(false)} />}</>;
}
function Schreiben({ zu }: { zu: () => void }) {
  const d = useAnsicht('beitragswahl'), { tu, neu, melde } = useApp(), [id, setId] = useState<Thema | null>(null), [ton, setTon] = useState<Ton>('sachlich'), [spieler, setSpieler] = useState(''), [eigen, setEigen] = useState<string | null>(null);
  if (!d) return null; const t = d.themen.find(x => x.id === id) ?? d.themen[0], wer = t.spieler.find(s => s.id === spieler) ?? t.spieler[0], vorschlag = t.text[ton].replaceAll('{s}', wer?.name ?? ''), text = eigen ?? vorschlag;
  const los = async () => { const r = await tu(kern.veroeffentliche({ thema: t.id, ton, ...(t.braucht && { spieler: wer.id }), text })); if (r) { melde(r); neu(); zu(); } };
  return <Fenster titel="Beitrag schreiben" zu={zu}><div className="schreiben">
    <label className="feld">Thema<select value={t.id} onChange={e => { setId(e.target.value as Thema); setEigen(null); }}>{d.themen.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><p className="unter">{t.hinweis}</p>
    {t.braucht && <label className="feld">Spieler<select value={wer.id} onChange={e => { setSpieler(e.target.value); setEigen(null); }}>{t.spieler.map(s => <option key={s.id} value={s.id}>{s.name} (Form {s.form > 0 ? '+' : ''}{s.form})</option>)}</select></label>}
    <h3>Ton</h3><Wahl name="Ton" wert={ton} optionen={d.toene} onWahl={x => { setTon(x); setEigen(null); }} />
    <label className="feld">Text<textarea rows={5} maxLength={280} value={text} onChange={e => setEigen(e.target.value)} /></label><p className="unter">Du kannst den Text ändern. Die Reaktionen richten sich nach Thema, Ton und Lage, nicht nach einzelnen Wörtern.</p>
    <button className="haupt" disabled={!text.trim()} onClick={los}>Veröffentlichen</button></div></Fenster>;
}
