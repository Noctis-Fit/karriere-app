import { useState } from 'react';
import { FLAGGE, Karte, useAnsicht, useApp, Wahl, zeige } from './teile.tsx';

/** Frühere Spieler und ihre heutigen Aufgaben im Fußball */
export function Ehemalige() {
  const d = useAnsicht('ehemalige'), { gehe } = useApp(), [teil, setTeil] = useState<'mein' | 'amt' | 'alle' | null>(null); if (!d) return null; const sicht = teil ?? (d.mein.length ? 'mein' : 'amt'), l = d[sicht];
  return <><h1>Ehemalige Spieler</h1><p className="unter">Nach der Karriere werden manche Trainer, Sportdirektor oder Scout. Wer etwas mit deinem Verein verbindet, bewirbt sich auch bei dir.</p>
    <Wahl name="Auswahl" wert={sicht} optionen={[['mein', 'Unser Verein'], ['amt', 'Im Amt'], ['alle', 'Bekannteste']]} onWahl={setTeil} />
    <Karte eng>{l.length ? <ul className="jobs">{l.map(e => <li key={e.id}><b>{FLAGGE[e.nat] ? `${FLAGGE[e.nat]} ` : ''}{e.akte ? <button className="link" onClick={() => gehe({ art: 'legende', id: e.id })}>{e.name}</button> : e.name}</b>
      <small>{e.amt ? <>{e.amt.was}{e.amt.verein && <> bei <button className="link" onClick={() => gehe({ art: 'verein', id: e.amt!.verein!.id })}>{e.amt.verein.name}</button></>} seit {zeige(e.amt.seit)}.</> : 'Zurzeit ohne Aufgabe im Fußball.'}</small>
      <small>{e.pos}, {e.alter} Jahre, beste Stärke {e.ruf}. Karriereende {zeige(e.ende)}{e.grund === 'verletzung' ? ' nach einer Verletzung' : ''}{e.verein && `, zuletzt bei ${e.verein}`}.</small>
      {e.stationen.length > 0 && <small>Davor: {e.stationen.join(', ')}.</small>}</li>)}</ul> : <p className="leer">{sicht === 'mein' ? 'Noch hat kein Spieler unseres Vereins die Karriere beendet.' : 'Die ersten Spieler hören zum Ende der Saison auf.'}</p>}</Karte></>;
}
