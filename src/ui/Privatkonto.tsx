/** Konto der eigenen Figur, gleich in der Wett-App und im Casino. Alles Spielgeld. */
import { useState } from 'react';
import { CASINO, WETTAPP } from '../kern/marken.ts';
import { euro } from '../kern/privat.ts';
import { kern } from './kern.ts';
import { useAnsicht, useApp, zeige } from './teile.tsx';

export { euro };
export function Privatkonto({ nachher }: { nachher?: () => void }) {
  const { tu, neu, melde } = useApp(), d = useAnsicht('privatkonto'), [t, setT] = useState(''); if (!d) return null;
  const setze = async (n: number | null) => { if (n !== null && !(n >= 0)) return melde('Bitte einen Betrag in Euro eingeben.'); await tu(kern.spiellimit(n)); setT(''); neu(); nachher?.(); };
  return <><section className="sgkarte"><h2>Dein Konto</h2><b className="sggross">{euro(d.konto)}</b>
    <dl><dt>Gehalt im Monat, netto</dt><dd>{euro(d.gehalt.netto)}</dd><dt>Lebenshaltung</dt><dd>−{euro(d.gehalt.leben)}</dd><dt>{WETTAPP}, dieser Monat</dt><dd>{euro(-d.monat.wetten || 0)}</dd><dt>{CASINO}, dieser Monat</dt><dd>{euro(-d.monat.casino || 0)}</dd></dl><p className="sgklein">Das Gehalt kommt am Monatsersten. Steuern und Ausgaben sind geschätzt.</p></section>
    <section className="sgkarte"><h2>Monatslimit</h2><p className="sgklein">{d.limit === null ? 'Du hast keine Grenze gesetzt.' : `Bei ${euro(d.limit)} Verlust im Monat ist Schluss. Bisher sind es ${euro(d.verlust)}.`} Das Limit gilt für beide Apps zusammen.</p>{d.limit !== null && <div className="sgbalken"><i style={{ width: `${Math.min(100, d.limit ? d.verlust / d.limit * 100 : 100)}%` }} /></div>}
      <form className="sgreihe" onSubmit={e => { e.preventDefault(); void setze(Math.round(Number(t.replace(/\./g, '').replace(',', '.')) || NaN)); }}><input aria-label="Monatslimit in Euro" inputMode="numeric" placeholder="Betrag in €" value={t} onChange={e => setT(e.target.value)} /><button className="sgknopf" disabled={!t.trim()}>Setzen</button>{d.limit !== null && <button type="button" className="leise" onClick={() => setze(null)}>Aufheben</button>}</form></section>
    {d.akte.length > 0 && <section className="sgkarte"><h2>Akte beim Sportgericht</h2><ul className="sgliste">{d.akte.map((a, i) => <li key={i}><span>{a.text}</span><small>{zeige(a.datum)}</small></li>)}</ul></section>}
    <section className="sgkarte"><h2>Buchungen</h2><ul className="sgliste">{d.buch.map(([tag, n, text], i) => <li key={i}><span>{text}<small>{zeige(tag)}</small></span><b className={n > 0 ? 'plus' : ''}>{n > 0 ? '+' : '−'}{euro(Math.abs(n))}</b></li>)}</ul></section></>;
}
export const Spielgeld = ({ children }: { children?: string }) => <p className="sgfuss">{children ? `${children} ` : ''}Nur Spielgeld deiner Figur. Es gibt keine echten Einsätze, Käufe oder Auszahlungen.</p>;
