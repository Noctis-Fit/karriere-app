/** Mail auf dem Handy: offizielle Nachrichten des Vereins, der Mitarbeiter und der Verbände. */
import { useEffect, useState } from 'react';
import { kern } from './kern.ts';
import { useAnsicht, useApp, Wahl, zeige } from './teile.tsx';

export function Mail({ start }: { start?: number }) {
  const d = useAnsicht('post'), { tu, neu, melde, gehe } = useApp(), [nur, setNur] = useState<'alle' | 'wichtig' | 'offen'>('alle'), [auf, setAuf] = useState<number | null>(start ?? null);
  useEffect(() => { if (start !== undefined) void tu(kern.gelesen(start)).then(neu); }, [start]); if (!d) return null;
  const l = d.filter(p => nur === 'alle' || (nur === 'wichtig' ? p.wichtig : p.antworten && p.beantwortet === undefined)), p = d.find(x => x.id === auf);
  const oeffne = async (id: number, gelesen: boolean) => { setAuf(id); if (!gelesen) { await tu(kern.gelesen(id)); neu(); } };
  return <div className={p ? 'mail offen' : 'mail'}><section className="maillisten"><h1>Mail</h1><div className="leiste"><Wahl name="Auswahl" wert={nur} optionen={[['alle', 'Alle'], ['wichtig', 'Wichtig'], ['offen', 'Antwort offen']]} onWahl={setNur} />{d.some(x => !x.gelesen) && <button className="leise" onClick={async () => { await tu(kern.gelesen()); neu(); }}>Alle gelesen</button>}</div>
    {l.length ? <ul className="mailliste">{l.map(x => <li key={x.id}><button className={x.gelesen ? '' : 'neu'} aria-current={x.id === auf || undefined} onClick={() => oeffne(x.id, x.gelesen)}><span className="von">{x.von ?? 'Geschäftsstelle'}</span><small>{zeige(x.datum)}</small><b>{x.titel}</b><span className="kurz">{x.text}</span>{x.antworten && x.beantwortet === undefined && <i>Antwort offen</i>}</button></li>)}</ul> : <p className="leer">Keine Mails.</p>}</section>
    {p ? <article className="karte mailtext"><button className="zurueck" onClick={() => setAuf(null)}>‹ Alle Mails</button><h2>{p.titel}</h2><p className="unter">Von {p.von ?? 'Geschäftsstelle'}, {zeige(p.datum)}</p><p>{p.text}</p>
      {p.antworten && p.beantwortet === undefined && <div className="antworten">{p.antworten.map((a, i) => <button key={i} onClick={async () => { const t = await tu(kern.antworte(p.id, i)); if (t) melde(t); neu(); }}>{a.text}</button>)}</div>}
      {p.antworten && p.beantwortet !== undefined && <p className="deine">Deine Antwort: {p.antworten[p.beantwortet].text}</p>}
      {p.spieler && <button className="link antwort" onClick={() => gehe({ art: 'spieler', id: p.spieler! })}>Spieler ansehen</button>}</article> : <p className="leer mailleer">Wähle links eine Mail aus.</p>}</div>;
}
