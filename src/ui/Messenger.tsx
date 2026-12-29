/** What’s up: private Nachrichten von Personen, zu denen man ein gutes Verhältnis hat. */
import { useEffect, useRef, useState } from 'react';
import type { Messengeraktion } from '../kern/messenger.ts';
import type { Frage } from '../kern/messengertexte.ts';
import { WhatsupLogo } from './Handy.tsx';
import { kern } from './kern.ts';
import { Avatar } from './Netzteile.tsx';
import { useAnsicht, useApp, Wahl } from './teile.tsx';

export function Messenger({ start }: { start?: string }) {
  const d = useAnsicht('messenger'), [id, setId] = useState<string | null>(start ?? null), [was, setWas] = useState<'chats' | 'leute'>('chats'); if (!d) return null;
  const nah = d.personen.filter(p => p.nahe), fern = d.personen.filter(p => !p.nahe);
  return <div className={`netz whatsup${id ? ' offen' : ''}`}><section className="chatliste"><h1 className="netzkopf"><i className="applogo"><WhatsupLogo /></i><span>What’s up</span></h1><div className="leiste"><Wahl name="Bereich" wert={was} optionen={[['chats', 'Chats'], ['leute', 'Kontakte']]} onWahl={setWas} /></div>
    {was === 'chats' ? d.chats.length ? <ul className="chats">{d.chats.map(c => <li key={c.id}><button aria-current={c.id === id || undefined} onClick={() => setId(c.id)}><Avatar k={c} /><span><b>{c.name}</b><small className="kurz">{c.ich && 'Du: '}{c.letzte}</small></span><small className={c.neu ? 'neu' : ''}>{c.wann}{c.neu && <em>Neu</em>}</small></button></li>)}</ul> : <p className="leer">Noch keine Nachrichten. Wer sich gut mit dir versteht, meldet sich von selbst.</p>
      : <><Leute l={nah} titel="Guter Draht" oeffne={setId} /><p className="hinweis">Zufriedene Spieler und ein starker Rückhalt im Verein bringen dir mit der Zeit mehr Kontakte. Volljährig müssen Spieler hier sein.</p><Leute l={fern} titel="Noch kein enges Verhältnis" /></>}</section>
    {id ? <Gespraech key={id} id={id} zu={() => setId(null)} /> : <p className="leer mailleer">Wähle links einen Chat aus.</p>}</div>;
}
type Person = { id: string; name: string; was: string; farbe: string; kurz: string; naehe: number };
function Leute({ l, titel, oeffne }: { l: Person[]; titel: string; oeffne?: (id: string) => void }) {
  if (!l.length) return null; const innen = (p: Person) => <><Avatar k={p} /><span><b>{p.name}</b><small>{p.was}</small></span><Naehe n={p.naehe} /></>;
  return <><h3>{titel}</h3><ul className="chats">{l.map(p => <li key={p.id}>{oeffne ? <button onClick={() => oeffne(p.id)}>{innen(p)}</button> : <div>{innen(p)}</div>}</li>)}</ul></>;
}
const Naehe = ({ n }: { n: number }) => <span className="naehe" role="img" aria-label={`Verhältnis ${n} von 100`} title={`Verhältnis ${n} von 100`}><i style={{ width: `${n}%` }} /></span>;

function Gespraech({ id, zu }: { id: string; zu: () => void }) {
  const c = useAnsicht('messengerchat', id), { tu, neu, gehe, melde } = useApp(), [frage, setFrage] = useState<Frage | null>(null), [text, setText] = useState(''), [laeuft, setLaeuft] = useState(false), ende = useRef<HTMLDivElement>(null), zahl = c?.zeilen.length;
  const los = async (a: Messengeraktion) => { setLaeuft(true); await tu(kern.messenger(a)); setLaeuft(false); neu(); };
  useEffect(() => { if (c?.neu) void los({ art: 'gelesen', id }); }, [c?.neu]); useEffect(() => { const e = ende.current; if (e) e.scrollTop = e.scrollHeight; }, [zahl]);
  if (!c) return null; const waehle = (f: { id: Frage; text: string }) => { setFrage(frage === f.id ? null : f.id); setText(f.text); };
  return <section className="karte gespraech"><header><button className="zurueck" aria-label="Zurück zu allen Chats" onClick={zu}>‹</button><Avatar k={c} /><div><b>{c.name}</b><small>{c.was}</small></div>{c.spieler && <button className="leise" onClick={() => gehe({ art: 'spieler', id: c.spieler! })}>Profil</button>}</header>
    <div className="blasen" ref={ende}>{c.zeilen.map((z, i) => <div key={i} className={z.ich ? 'zeile ich' : 'zeile'}>{z.tag && <time>{z.tag}</time>}<p className={z.ich ? 'ich' : ''}>{z.text}{z.ich && <span className={z.gelesen ? 'haekchen gelesen' : 'haekchen'} role="img" aria-label={z.gelesen ? 'gelesen' : 'zugestellt'}>✓✓</span>}</p>{z.spieler && <button className="link antwort" onClick={() => gehe({ art: 'spieler', id: z.spieler!.id })}>{z.spieler.name} ansehen</button>}</div>)}{!c.zeilen.length && <p className="unter">Schreibe die erste Nachricht.</p>}</div>
    {c.hinweis && <p className="unter">{c.hinweis}</p>}
    {c.post ? <div className="kurzantworten">{c.post.antworten.map((t, i) => <button key={i} disabled={laeuft} onClick={async () => { const r = await tu(kern.antworte(c.post!.id, i)); if (r) melde(r); neu(); }}>{t}</button>)}</div>
      : !c.erreichbar ? <p className="unter">Zurzeit habt ihr keinen engen Kontakt. Der Verlauf bleibt erhalten.</p> : c.wartet ? <p className="unter">Die Antwort kommt am nächsten Tag.</p>
        : <>{c.schnell.length > 0 && <div className="kurzantworten">{c.schnell.map((t, i) => <button key={i} disabled={laeuft} onClick={() => los({ art: 'antworte', id, nr: i })}>{t}</button>)}</div>}
          <div className="arten">{c.fragen.map(f => <button key={f.id} aria-pressed={f.id === frage} onClick={() => waehle(f)}>{f.name}</button>)}</div>
          {frage && <form onSubmit={async e => { e.preventDefault(); await los({ art: 'schreibe', id, frage, text }); setFrage(null); }}><textarea rows={2} aria-label="Nachricht" maxLength={500} value={text} onChange={e => setText(e.target.value)} /><p className="unter">Die Antwort richtet sich nach deiner Auswahl und der Lage, nicht nach einzelnen Wörtern.</p><button className="haupt" disabled={laeuft || !text.trim()}>Senden</button></form>}</>}</section>;
}
