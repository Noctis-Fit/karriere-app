import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Ziel } from '../kern/tag.ts';
import { Finanzen } from './Finanzen.tsx';
import { Karriere } from './Karriere.tsx';
import { kern } from './kern.ts';
import { Live } from './Live.tsx';
import { Archiv, Bericht, Datenlage, Kader, Liga, Mehr, Post, Spieler, Spielplan, Vereine, Zentrale } from './Seiten.tsx';
import { Medien } from './Medien.tsx';
import { Personal } from './Personal.tsx';
import { Scouting } from './Scouting.tsx';
import { Start } from './Start.tsx';
import { Taktik } from './Taktik.tsx';
import { Transfers } from './Transfers.tsx';
import { Kontext, useAnsicht, useApp, Wappen, zeigeMitTag, type Seite, type Steuerung } from './teile.tsx';

export function App() {
  const [offen, setOffen] = useState(false), [live, setLive] = useState(false), [seiten, setSeiten] = useState<Seite[]>([{ art: 'zentrale' }]), [meldung, setMeldung] = useState(''), [stand, setStand] = useState(0);
  const uhr = useRef(0);
  const melde = useCallback((t: string) => { setMeldung(t); clearTimeout(uhr.current); uhr.current = window.setTimeout(() => setMeldung(''), 4000); }, []);
  const tu = useCallback(async <T,>(p: Promise<T>) => { try { return await p; } catch (e) { melde((e as Error).message); return undefined; } }, [melde]);
  const st = useMemo<Steuerung>(() => ({ melde, tu, stand, neu: () => setStand(s => s + 1), gehe: s => { setSeiten(l => ['medien', 'karriere', 'finanzen', 'scouting', 'personal', 'verein', 'spieler', 'bericht', 'daten', 'archiv', 'vereine', 'spielplan', 'post'].includes(s.art) ? [...l, s] : [s]); scrollTo(0, 0); }, zurueck: () => setSeiten(l => l.length > 1 ? l.slice(0, -1) : l) }), [melde, tu, stand]);
  const auf = (l: boolean, hinweis?: string | null) => { setSeiten([{ art: 'zentrale' }]); setLive(l); setOffen(true); setStand(s => s + 1); if (hinweis) melde(hinweis); };
  return <Kontext.Provider value={st}>
    {!offen ? <Start auf={auf} /> : live ? <Live fertig={id => { setLive(false); st.neu(); st.gehe({ art: 'bericht', id }); }} />
      : <Rahmen seiten={seiten} live={() => setLive(true)} zu={async () => { await tu(kern.schliesse()); setOffen(false); }} />}
    {meldung && <div className="meldung" role="status" onClick={() => setMeldung('')}>{meldung}</div>}
  </Kontext.Provider>;
}
const ZEICHEN: Record<string, string> = {
  zentrale: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', kader: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm8.5 0a3 3 0 1 0 0-6M2 20c0-4 2.5-6 6-6s6 2 6 6m2-6c3.5 0 6 2 6 6',
  taktik: 'M4 3h16v18H4zM4 12h16M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', liga: 'M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z', transfers: 'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4', mehr: 'M5 7h14M5 12h14M5 17h14',
};
function Rahmen({ seiten, live, zu }: { seiten: Seite[]; live: () => void; zu: () => void }) {
  const { gehe, zurueck, tu, neu } = useApp(), k = useAnsicht('kopf'), [rechnet, setRechnet] = useState(false), [menue, setMenue] = useState(false), s = seiten[seiten.length - 1], wurzel = seiten[0].art;
  useEffect(() => { document.title = k ? `${k.verein.name} · Karriere` : 'Karrieremodus Fußball'; }, [k]);
  if (!k) return <p className="leer">Lädt …</p>;
  const los = async (z: Ziel) => { setMenue(false); setRechnet(true); const h = await tu(kern.weiter(z)); setRechnet(false); neu(); if (h) gehe({ art: 'zentrale' }); };
  const sofort = async () => { setRechnet(true); const id = await tu(kern.sofort()); setRechnet(false); neu(); if (id) gehe({ art: 'bericht', id }); };
  const frei = !k.verein.id; // ohne Verein
  const tabs = frei ? [['zentrale', 'Karriere'], ['liga', 'Liga'], ['mehr', 'Mehr']] as const : [['zentrale', 'Zentrale'], ['kader', 'Kader'], ['taktik', k.modus === 'trainer' ? 'Taktik' : 'Elf'], ['transfers', 'Transfers'], ['liga', 'Liga'], ['mehr', 'Mehr']] as const;
  return <div className="rahmen" style={{ '--verein': k.verein.farbe } as React.CSSProperties}>
    <nav aria-label="Hauptmenü">{<div className="marke"><Wappen v={k.verein} gross /><div><b>{k.verein.name}</b><small>{frei ? '' : `${k.amt} `}{k.nutzer}</small></div></div>}
      {tabs.map(([a, t]) => <button key={a} aria-current={wurzel === a ? 'page' : undefined} onClick={() => gehe({ art: a })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ZEICHEN[a]} /></svg><span>{t}</span>{a === 'zentrale' && k.ungelesen > 0 && <em aria-label={`${k.ungelesen} ungelesene Nachrichten`}>{k.ungelesen}</em>}</button>)}</nav>
    <header className="oben">
      <div className="datum"><b>{zeigeMitTag(k.datum)}</b><small>Saison {k.saison}</small></div>
      {k.spielHeute ? <div className="zeit"><button disabled={rechnet} onClick={sofort}>Ergebnis berechnen</button><button className="haupt" disabled={rechnet} onClick={live}>Spiel live</button></div>
        : <div className="zeit"><button disabled={rechnet} aria-expanded={menue} onClick={() => setMenue(!menue)}>Zeitraum</button><button className="haupt" disabled={rechnet} onClick={() => los('spiel')}>{rechnet ? 'Rechnet …' : frei ? 'Nächste Nachricht' : 'Nächstes Spiel'}</button>
          {menue && <div className="menue"><button onClick={() => los('tag')}>Einen Tag weiter</button><button onClick={() => los('woche')}>Eine Woche weiter</button><button onClick={() => los('ereignis')}>Bis zum nächsten Ereignis</button></div>}</div>}
    </header>
    <main>{seiten.length > 1 && <button className="zurueck" onClick={zurueck}>‹ Zurück</button>}
      {s.art === 'medien' ? <Medien /> : s.art === 'personal' ? <Personal /> : s.art === 'scouting' ? <Scouting /> : s.art === 'finanzen' ? <Finanzen /> : s.art === 'karriere' || (s.art === 'zentrale' && frei) ? <Karriere /> : s.art === 'zentrale' ? <Zentrale /> : s.art === 'kader' ? <Kader /> : s.art === 'taktik' ? <Taktik /> : s.art === 'liga' ? <Liga /> : s.art === 'transfers' ? <Transfers /> : s.art === 'mehr' ? <Mehr zu={zu} frei={frei} /> : s.art === 'spielplan' ? <Spielplan /> : s.art === 'post' ? <Post /> : s.art === 'vereine' ? <Vereine /> : s.art === 'daten' ? <Datenlage /> : s.art === 'archiv' ? <Archiv /> : s.art === 'verein' ? <Kader id={s.id} /> : s.art === 'spieler' ? <Spieler id={s.id} /> : <Bericht id={(s as { id: string }).id} />}
    </main>
  </div>;
}
