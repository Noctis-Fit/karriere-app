/** Das Online-Casino im Spiel. Eingesetzt wird nur das Spielgeld der eigenen Figur. */
import { useState } from 'react';
import { CASINO } from '../kern/marken.ts';
import type { Gruppe } from '../kern/casino/index.ts';
import { AUTOMATEN } from '../kern/casino/slots.ts';
import { Bingo, Gluecksrad, Keno, Lotto, Pferderennen, Rubbellose } from './Casinolose.tsx';
import { Slot } from './Casinoslots.tsx';
import { Hauskontext, type Haus } from './Casinoteile.tsx';
import { Baccarat, Blackjack, Caribbean, Dreikarten, PaiGow, Poker, PuntoBanco, VideoPoker } from './Casinotische.tsx';
import { kern } from './kern.ts';
import { euro, Privatkonto, Spielgeld } from './Privatkonto.tsx';
import { CasinoLogo } from './Spiellogos.tsx';
import { Blatt, Spielsymbol } from './Spielsymbole.tsx';
import { useAnsicht, useApp } from './teile.tsx';

const GRUPPE: Record<Gruppe, string> = { slots: 'Automaten', tische: 'Tische', poker: 'Poker', lose: 'Lose' };
/** Bild auf der Kachel: drei Symbole eines Automaten, zwei Karten oder ein Zeichen */
const BILD: Record<string, string[] | number[] | string> = { sieben: ['sieben', 'sieben', 'sieben'], flutlicht: ['pokal', 'wild', 'trikot'], haifischbucht: ['hai', 'perle:50', 'tang'], tiefenrausch: ['krake', 'hai', 'anker'], pandawald: ['panda', 'muenze:15', 'bambus'], discofrucht: ['traube', 'disco:7', 'erdbeere'], vitrine: ['krone', 'vitrine', 'maske'], graf: ['tropfen:5', 'graf', 'fledermaus'], tresorwagen: ['lok', 'muenze:25', 'doppler:3'], staubstadt: ['stern', 'duell', 'geldsack'], anglerglueck: ['fisch:10', 'angler', 'boot'], donnerberg: ['helm', 'blitz', 'kugel:25'], tauchfahrt: ['kapsel', 'wild', 'schildkroete'],
  blackjack: [51, 36], puntobanco: [33, 0], baccarat: [6, 26], holdem: [38, 37], omaha: [12, 25, 38, 51], caribbean: [22, 48], dreikarten: [34, 35, 36], paigow: [52, 25], videopoker: [35, 36, 37], gluecksrad: '◔', keno: '80', bingo: 'B', pferde: '♞', lotto: '6/49', rubbellos: '★' };
function Kachelbild({ id }: { id: string }) { const b = BILD[id]; return typeof b === 'string' ? <span className="kbild gross">{b}{'\uFE0E'}</span> : typeof b[0] === 'number' ? <span className="kbild karten">{(b as number[]).map((n, i) => <Blatt key={i} n={n} nr={i} />)}</span> : <span className="kbild">{(b as string[]).map((s, i) => <i key={i}><Spielsymbol s={s} automat={id} /></i>)}</span>; }
const TISCH: Record<string, () => React.ReactNode> = { blackjack: () => <Blackjack />, puntobanco: () => <PuntoBanco />, baccarat: () => <Baccarat />, caribbean: () => <Caribbean />, dreikarten: () => <Dreikarten />, paigow: () => <PaiGow />, videopoker: () => <VideoPoker />, holdem: () => <Poker id="holdem" key="holdem" />, omaha: () => <Poker id="omaha" key="omaha" />, keno: () => <Keno />, bingo: () => <Bingo />, gluecksrad: () => <Gluecksrad />, pferde: () => <Pferderennen />, lotto: () => <Lotto />, rubbellos: () => <Rubbellose /> };
const TON = 'casino-ton', tonAn = () => { try { return localStorage.getItem(TON) === 'an'; } catch { return false; } };

export function Casino() { const d = useAnsicht('casino'); return d && <Halle d={d} />; }
function Halle({ d }: { d: Haus }) {
  const { tu, neu } = useApp(), [spiel, setSpiel] = useState<string | null>(null), [gruppe, setGruppe] = useState<Gruppe | 'konto'>('slots'), [konto, setKonto] = useState(d.konto), [laut, setLaut] = useState(tonAn), haengt = d.offen && d.offen.spiel !== 'pferde' ? d.offen : null;
  const zurueck = () => { setSpiel(null); neu(); scrollTo(0, 0); }, ton = () => { setLaut(!laut); try { localStorage.setItem(TON, laut ? 'aus' : 'an'); } catch { /* Dann gilt die Wahl nur bis zum Schließen. */ } }, s = d.spiele.find(x => x.id === spiel);
  return <Hauskontext.Provider value={{ d, konto, setKonto, laut, zug: z => tu(kern.casino(z)), lade: neu }}><div className="spielgeld halle"><header className={s ? 'sgkopf imspiel' : 'sgkopf'}><span className="sglogo"><CasinoLogo /></span><h1>{CASINO}</h1><button className="sgton" aria-pressed={laut} aria-label="Ton" onClick={ton}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4.5v15L7 15H3Z" fill="currentColor" /><path d={laut ? 'M15 9c1.5 1.5 1.5 4.5 0 6M17.5 6.5c3 3 3 8 0 11' : 'm15.5 9.5 5 5m0-5-5 5'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button><button className="sgkonto" aria-label={`Konto, ${euro(konto)}`} onClick={() => { setSpiel(null); setGruppe('konto'); neu(); }}>{euro(konto)}</button></header>
    {s ? <><button className="zurueck" onClick={zurueck}>‹ Alle Spiele</button><div className={s.gruppe === 'slots' ? 'csraum' : 'csraum sgkarte'}>{s.gruppe !== 'slots' && <div className="cstitel"><h2>{s.name}</h2><p>{s.motto}</p></div>}{s.gruppe === 'slots' ? <Slot key={s.id} id={s.id} /> : TISCH[s.id]()}</div></> : <>
      <nav className="sgreiter" aria-label={CASINO}>{([...Object.entries(GRUPPE), ['konto', 'Konto']] as [Gruppe | 'konto', string][]).map(([id, t]) => <button key={id} aria-current={gruppe === id ? 'page' : undefined} onClick={() => setGruppe(id)}>{t}</button>)}</nav>
      {haengt && <button className="sgwarnung" onClick={() => setSpiel(haengt.spiel)}>Bei {haengt.name} läuft noch deine Runde. Weiterspielen ›</button>}
      {gruppe === 'konto' ? <><Privatkonto />{d.bilanz.length > 0 && <section className="sgkarte"><h2>Deine Bilanz</h2><table className="attafel"><thead><tr><th>Spiel</th><th>Runden</th><th>Ergebnis</th></tr></thead><tbody>{d.bilanz.map(b => <tr key={b.id}><td>{b.name}</td><td>{b.n.toLocaleString('de')}</td><td className={b.aus >= b.ein ? 'plus' : ''}>{euro(Math.round((b.aus - b.ein) * 100) / 100)}</td></tr>)}</tbody></table></section>}</> :
        <div className={`cshalle ${gruppe}`}>{d.spiele.filter(x => x.gruppe === gruppe).map(x => <button key={x.id} style={AUTOMATEN[x.id] ? { '--a': AUTOMATEN[x.id].farben[0], '--b': AUTOMATEN[x.id].farben[1] } as React.CSSProperties : undefined} disabled={!!haengt && haengt.spiel !== x.id && x.id !== 'lotto'} onClick={() => { setSpiel(x.id); scrollTo(0, 0); }}><Kachelbild id={x.id} /><b>{x.name}</b><small>{x.motto}</small></button>)}</div>}</>}
    <Spielgeld /></div></Hauskontext.Provider>;
}
