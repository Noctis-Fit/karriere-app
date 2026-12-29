import type { Stimme } from '../kern/typen.ts';
import { useState } from 'react';
import { kern } from './kern.ts';
import { Geruechtmarke, Netzkacheln } from './Netzteile.tsx';
import { Sendungskarten, Sendungstaste } from './Sendung.tsx';
import { Karte, useAnsicht, useApp, Wappen, zeige } from './teile.tsx';

const ART: Record<Stimme, string> = { fan: 'Fan', gegner: 'Gegnerischer Fan', presse: 'Presse', talk: 'Talkshow', spieler: 'Spieler', vorstand: 'Vereinsführung', verein: 'Verein', trainer: 'Trainer', ich: 'Du' };
export const laune = (n: number) => n >= 78 ? 'begeistert' : n >= 63 ? 'zufrieden' : n >= 48 ? 'gemischt' : n >= 34 ? 'verärgert' : 'aufgebracht', ruf = (n: number) => n >= 80 ? 'sehr hoch' : n >= 60 ? 'hoch' : n >= 40 ? 'angeschlagen' : 'gering';
export const Wert = ({ name, n, text }: { name: string; n: number; text: string }) => <div className="stimmung"><span>{name}</span><b>{text}</b><i role="img" aria-label={`${n} von 100`}><em style={{ width: `${n}%` }} /></i></div>;

/** Presse, Fragen der Medien und öffentliche Stimmung. Alles Übrige steht in den drei Netzwerken. */
export function Medien() {
  const d = useAnsicht('medien'), { tu, neu, gehe } = useApp(), [zahlSichtbar, setZahl] = useState(20); if (!d) return null;
  const l = d.beitraege, offen = d.fragen.filter(f => f.gewaehlt === undefined), fertig = d.fragen.filter(f => f.gewaehlt !== undefined).slice(0, 3);
  return <><h1>Medien</h1><p className="unter">Alle Beiträge, Namen von Fans und Redaktionen und alle Zitate sind erfunden.</p>
    <Netzkacheln />
    <div className="raster">
      {d.dabei && <Karte titel="Öffentlichkeit"><Wert name="Stimmung der Fans" n={d.stimmung} text={laune(d.stimmung)} /><button className="link" onClick={() => gehe({ art: 'fans' })}>Zu den Fans</button><Wert name="Deine Glaubwürdigkeit" n={d.glaube} text={ruf(d.glaube)} />
        {d.ansage && <p>Dein öffentliches Ziel: mindestens Platz {d.ansage}.</p>}{d.wort.map((x, i) => <p key={i}>Dein Wort: {x.name} bleibt{x.art === 'trainer' ? ' Trainer' : ''}. Gilt bis {zeige(x.bis)}.</p>)}</Karte>}
      {d.dabei && <Karte titel="Fragen der Medien">{!offen.length && !fertig.length && <p className="unter">Zurzeit möchte niemand etwas von dir wissen.</p>}<ul className="post">{offen.map(f => <li key={f.id} className="neu"><span className="von">{f.name}</span><small>bis {zeige(f.frist)}</small><b>{f.text}</b><div className="antworten">{f.antworten.map((a, i) => <button key={i} onClick={async () => { await tu(kern.medienantwort(f.id, i)); neu(); }}>{a}</button>)}</div></li>)}
        {fertig.map(f => <li key={f.id}><span className="von">{f.name}</span><small>{zeige(f.datum)}</small><b>{f.text}</b>{f.gewaehlt! >= 0 && <p className="deine">Deine Antwort: {f.antworten[f.gewaehlt!]}</p>}<p>{f.folge}</p></li>)}</ul></Karte>}
      <Sendungskarten />
    </div>
    <h2 className="abschnitt">Presse und Talkrunden</h2>
    {l.length ? <div className="feed">{l.slice(0, zahlSichtbar).map(b => <article key={b.id} className={`karte ${b.art}`}><header>{b.v && <Wappen v={b.v} />}<div><b>{b.name}</b><small>{ART[b.art]}, {zeige(b.datum)}</small></div></header><Geruechtmarke g={b.geruecht} /><p>{b.text}</p>{b.sendung !== undefined && <Sendungstaste id={b.sendung} />}
      {b.kommentare.length > 0 && <ul>{b.kommentare.map((k, i) => <li key={i}><b>{k.name}</b>{k.art !== 'fan' && <small> {ART[k.art]}</small>}<p>{k.text}</p></li>)}</ul>}{b.spieler && <button className="link antwort" onClick={() => gehe({ art: 'spieler', id: b.spieler! })}>Spieler ansehen</button>}</article>)}</div> : <Karte><p className="leer">Die Presse hat noch nichts geschrieben. Lass die Zeit weiterlaufen.</p></Karte>}
    {l.length > zahlSichtbar && <button onClick={() => setZahl(zahlSichtbar + 20)}>Ältere Beiträge zeigen</button>}</>;
}
