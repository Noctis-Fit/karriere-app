import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ue } from '../sprache/index.ts';
import type { Ziel } from '../kern/tag.ts';
import { Ehemalige } from './Ehemalige.tsx';
import { Einstellungen, useSprache } from './Einstellungen.tsx';
import { Fans } from './Fans.tsx';
import { Kabine } from './Kabine.tsx';
import { Medizin } from './Medizin.tsx';
import { Fussballwelt } from './Fussballwelt.tsx';
import { Finanzen } from './Finanzen.tsx';
import { Geschichte, Legende, Vereinschronik } from './Geschichte.tsx';
import { Trainerakte, Trainerwelt } from './Trainerwelt.tsx';
import { Handy } from './Handy.tsx';
import { Mail } from './Mail.tsx';
import { Messenger } from './Messenger.tsx';
import { Jugend, Jugendliga } from './Jugend.tsx';
import { Kalender } from './Kalender.tsx';
import { Karriere } from './Karriere.tsx';
import { merkeFehler } from './absturz.ts';
import { kern, meldeSpeicherfehler } from './kern.ts';
import { Nationalteam } from './Nationalteam.tsx';
import { Live } from './Live.tsx';
import { Archiv, Bericht, Datenlage, Kader, Liga, Mehr, Spieler, Spielplan, Vereine, Zentrale } from './Seiten.tsx';
import { MeinSpieler } from './MeinSpieler.tsx';
import { Medien } from './Medien.tsx';
import { Netz } from './Netz.tsx';
import { Personal } from './Personal.tsx';
import { Sendung } from './Sendung.tsx';
import { Scouting } from './Scouting.tsx';
import { Start } from './Start.tsx';
import { Besitz } from './Besitz.tsx';
import { Wetten } from './Wetten.tsx';
import { Casino } from './Casino.tsx';
import { Zeichen, type Zeichenname } from './Symbole.tsx';
import { Taktik } from './Taktik.tsx';
import { Training } from './Training.tsx';
import { Transfers } from './Transfers.tsx';
import { KEIN_STAND } from '../speicher/ablage.ts';
import { Kontext, useAnsicht, useApp, Wahl, Wappen, zeigeMitTag, type Seite, type Steuerung } from './teile.tsx';

/** Fängt Fehler einer Seite ab. Ohne das verschwände bei jedem Anzeigefehler die ganze App. */
class Netzboden extends Component<{ zurueck: () => void; children: ReactNode }, { kaputt: boolean }> {
  state = { kaputt: false };
  static getDerivedStateFromError() { return { kaputt: true }; }
  componentDidCatch(e: unknown) { merkeFehler(e); }
  render() { return this.state.kaputt ? <div className="karte leer" role="alert"><p>Diese Seite ließ sich nicht anzeigen. Dein Spielstand ist davon nicht betroffen.</p><button className="haupt" onClick={() => { this.setState({ kaputt: false }); this.props.zurueck(); }}>Weiter zur Startseite</button></div> : this.props.children; }
}
export function App() {
  const [offen, setOffen] = useState(false), [live, setLive] = useState<boolean | string>(false), [seiten, setSeiten] = useState<Seite[]>([{ art: 'zentrale' }]), [meldung, setMeldung] = useState(''), [stand, setStand] = useState(0);
  const uhr = useRef(0), sprache = useSprache();
  const melde = useCallback((t: string) => { setMeldung(t); clearTimeout(uhr.current); uhr.current = window.setTimeout(() => setMeldung(''), 4000); }, []);
  const tu = useCallback(async <T,>(p: Promise<T>) => { try { return await p; } catch (e) { const t = (e as Error).message; if (t === KEIN_STAND) { setOffen(false); setLive(false); } melde(t); return undefined; } }, [melde]);
  const st = useMemo<Steuerung>(() => ({ melde, tu, stand, neu: () => setStand(s => s + 1), gehe: s => { setSeiten(l => ['einstellungen', 'kalender', 'geschichte', 'chronik', 'legende', 'trainerakte', 'ehemalige', 'fussballwelt', 'fans', 'kabine', 'medizin', 'trainerwelt', 'jugendverein', 'jugendliga', 'medien', 'netz', 'sendung', 'karriere', 'finanzen', 'scouting', 'personal', 'verein', 'spieler', 'bericht', 'daten', 'archiv', 'vereine', 'spielplan', 'post', 'messenger', 'wetten', 'casino'].includes(s.art) ? [...l, s] : [s]); scrollTo(0, 0); }, zurueck: () => setSeiten(l => l.length > 1 ? l.slice(0, -1) : l) }), [melde, tu, stand]);
  useEffect(() => meldeSpeicherfehler(t => melde(`Speichern hat nicht geklappt: ${t}`)), [melde]);
  const auf = (l: boolean, hinweis?: string | null, ziel?: Seite) => { setSeiten(ziel?.art === 'medien' ? [{ art: 'zentrale' }, ziel] : [ziel ?? { art: 'zentrale' }]); setLive(l); setOffen(true); setStand(s => s + 1); if (hinweis) melde(hinweis); };
  return <Kontext.Provider value={st}>
    <Netzboden key={sprache} zurueck={() => { setLive(false); setSeiten([{ art: 'zentrale' }]); setStand(s => s + 1); }}>{!offen ? <Start auf={auf} /> : live ? <Live spiel={typeof live === 'string' ? live : undefined} fertig={id => { setLive(false); st.neu(); if (id) st.gehe({ art: 'bericht', id }); }} />
      : <Rahmen seiten={seiten} live={id => setLive(id ?? true)} zu={async () => { await tu(kern.schliesse()); setOffen(false); }} />}</Netzboden>
    {meldung && <div className="meldung" role="status" onClick={() => setMeldung('')}>{meldung}</div>}
  </Kontext.Provider>;
}
const ZEICHEN: Record<string, Zeichenname> = { zentrale: 'home', nationalteam: 'team', liga: 'pokal', kader: 'team', transfers: 'transfers', handy: 'handy', mehr: 'mehr', ich: 'ball' };
function Rahmen({ seiten, live, zu }: { seiten: Seite[]; live: (id?: string) => void; zu: () => void }) {
  const { gehe, zurueck, tu, neu } = useApp(), k = useAnsicht('kopf'), [rechnet, setRechnet] = useState(false), [menue, setMenue] = useState(false), s = seiten[seiten.length - 1], wurzel = seiten[0].art;
  useEffect(() => { document.title = ue(k ? `${k.verein.name} · Karriere` : 'Karrieremodus Fußball'); }, [k]);
  if (!k) return <p className="leer">Lädt …</p>;
  const los = async (z: Ziel) => { setMenue(false); setRechnet(true); const h = await tu(kern.weiter(z)); setRechnet(false); neu(); if (h) gehe({ art: 'zentrale' }); };
  const sofort = async () => { setRechnet(true); const id = await tu(kern.sofort()); setRechnet(false); neu(); if (id) gehe({ art: 'bericht', id }); };
  const frei = !k.verein.id; // ohne Verein
  const tabs = frei ? [['zentrale', k.spieler ? 'Mein Spieler' : k.besitzer ? 'Verein kaufen' : 'Karriere'], ['liga', 'Wettbewerbe'], ...(k.nation ? [['nationalteam', 'Team'] as const] : []), ['handy', 'Handy'], ['mehr', 'Mehr']] as const : [['zentrale', 'Home'], ['liga', 'Wettbewerbe'], ['kader', 'Team'], k.spieler ? ['ich', 'Ich'] as const : ['transfers', 'Transfers'] as const, ['handy', 'Handy'], ['mehr', 'Mehr']] as const;
  const aktiv = wurzel === 'taktik' || wurzel === 'jugend' || wurzel === 'training' ? 'kader' : wurzel; // Kader und Aufstellung liegen gemeinsam unter Team
  return <div className="rahmen" style={{ '--verein': k.verein.farbe } as React.CSSProperties}>
    <nav aria-label="Hauptmenü">{<div className="marke"><Wappen v={k.verein} gross /><div><b>{k.verein.name}</b><small>{frei && !k.nation ? '' : `${k.amt} `}{k.nutzer}</small></div></div>}
      {tabs.map(([a, t]) => <button key={a} aria-current={aktiv === a ? 'page' : undefined} onClick={() => gehe({ art: a === 'kader' && k.arbeit === 'jugendtrainer' ? 'jugend' : a })}><Zeichen n={ZEICHEN[a]} /><span>{t}</span>{a === 'ich' && k.angebote > 0 && <em aria-label={k.angebote === 1 ? 'Ein Angebot' : `${k.angebote} Angebote`}>{k.angebote}</em>}{a === 'handy' && k.ungelesen + k.chats > 0 && <em aria-label={`${k.ungelesen + k.chats} ungelesene Nachrichten`}>{k.ungelesen + k.chats}</em>}</button>)}</nav>
    <header className={k.spielHeute ? 'oben spieltag' : 'oben'}>
      <button className="datum" aria-label={`Kalender öffnen, heute ist ${zeigeMitTag(k.datum)}`} onClick={() => s.art !== 'kalender' && gehe({ art: 'kalender' })}><Zeichen n="kalender" /><span><b>{zeigeMitTag(k.datum)}</b><small>Saison {k.saison}</small></span></button>
      {k.spielHeute ? <div className="zeit"><button disabled={rechnet} onClick={sofort}>Ergebnis berechnen</button><button className="haupt" disabled={rechnet} onClick={() => live()}>Spiel live</button></div>
        : <div className="zeit"><button disabled={rechnet} aria-expanded={menue} onClick={() => setMenue(!menue)}>Zeitraum</button><button className="haupt" disabled={rechnet} onClick={() => los('spiel')}>{rechnet ? 'Rechnet …' : frei && !k.nation ? 'Nächste Nachricht' : 'Nächstes Spiel'}</button>
          {menue && <div className="menue"><button onClick={() => los('tag')}>Einen Tag weiter</button><button onClick={() => los('woche')}>Eine Woche weiter</button><button onClick={() => los('ereignis')}>Bis zum nächsten Ereignis</button>{!frei && <button onClick={() => los('jugend')}>Bis zum nächsten Jugendspiel</button>}<button onClick={() => { setMenue(false); if (s.art !== 'kalender') gehe({ art: 'kalender' }); }}>Bis zu einem Tag im Kalender</button></div>}</div>}
    </header>
    <main className={s.art === 'zentrale' && !frei ? 'heim' : s.art === 'netz' ? 'imnetz' : ''}>{seiten.length > 1 && <button className="zurueck" onClick={zurueck}>‹ Zurück</button>}
      {k.jugendHeute.length > 0 && s.art !== 'bericht' && <div className="jugendband">{k.jugendHeute.map(x => <button key={x.id} className="hinweisband" onClick={() => live(x.id)}>Heute: {x.h.name} gegen {x.a.name}. Live ansehen</button>)}</div>}
      {(s.art === 'kader' || s.art === 'taktik' || s.art === 'jugend' || s.art === 'training') && <div className="reiter"><Wahl name="Team" wert={s.art} optionen={[['kader', 'Kader'], ['taktik', k.coacht || k.arbeit === 'jugendtrainer' ? 'Taktik' : 'Aufstellung'], ['jugend', 'Jugend'], ...(k.arbeit ? [['training', 'Training'] as ['training', string]] : [])]} onWahl={art => gehe({ art })} /></div>}
      {s.art === 'einstellungen' ? <Einstellungen /> : s.art === 'kalender' ? <Kalender /> : s.art === 'wetten' ? <Wetten /> : s.art === 'casino' ? <Casino /> : s.art === 'geschichte' ? <Geschichte key={`${s.teil}/${s.liga}`} start={s.teil} liga={s.liga} /> : s.art === 'chronik' ? <Vereinschronik id={s.id} /> : s.art === 'legende' ? <Legende id={s.id} /> : s.art === 'trainerakte' ? <Trainerakte name={s.id} /> : s.art === 'ehemalige' ? <Ehemalige /> : s.art === 'fussballwelt' ? <Fussballwelt /> : s.art === 'fans' ? <Fans /> : s.art === 'kabine' ? <Kabine /> : s.art === 'medizin' ? <Medizin /> : s.art === 'trainerwelt' ? <Trainerwelt /> : s.art === 'jugend' ? <Jugend live={live} key="eigene" /> : s.art === 'jugendverein' ? <Jugend id={s.id} /> : s.art === 'jugendliga' ? <Jugendliga start={s.id} /> : s.art === 'nationalteam' ? <Nationalteam /> : s.art === 'netz' ? <Netz key={`${s.id}/${s.konto ?? ''}`} netz={s.id} start={s.konto} /> : s.art === 'sendung' ? <Sendung key={s.id} id={s.id} /> : s.art === 'medien' ? <Medien /> : s.art === 'personal' ? <Personal /> : s.art === 'scouting' ? <Scouting /> : s.art === 'finanzen' ? <Finanzen /> : s.art === 'ich' || (s.art === 'zentrale' && frei && k.spieler) ? <MeinSpieler /> : s.art === 'karriere' || (s.art === 'zentrale' && frei) ? k.besitzer ? <Besitz /> : <Karriere /> : s.art === 'zentrale' ? <Zentrale /> : s.art === 'kader' ? <Kader /> : s.art === 'training' ? <Training /> : s.art === 'taktik' ? <Taktik /> : s.art === 'liga' ? <Liga /> : s.art === 'transfers' ? <Transfers /> : s.art === 'mehr' ? <Mehr besitzer={k.besitzer} zu={zu} frei={frei} spieler={k.spieler} ich={!!k.ich} /> : s.art === 'spielplan' ? <Spielplan /> : s.art === 'post' ? <Mail key={s.id ?? 0} start={s.id} /> : s.art === 'messenger' ? <Messenger key={s.id ?? ''} start={s.id} /> : s.art === 'handy' ? <Handy /> : s.art === 'vereine' ? <Vereine /> : s.art === 'daten' ? <Datenlage /> : s.art === 'archiv' ? <Archiv /> : s.art === 'verein' ? <Kader id={s.id} /> : s.art === 'spieler' ? <Spieler id={s.id} /> : <Bericht id={(s as { id: string }).id} />}
    </main>
  </div>;
}
