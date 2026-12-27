/** Seite eines Nationalturniers: Gruppen, K.-o.-Runden, eigene Spieler, Torjäger, Kader und frühere Sieger. */
import { useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { flagge } from './flaggen.ts';
import { Karte, LigaWahl, useAnsicht, useApp, Wahl, zeige, zeigeMitTag } from './teile.tsx';

type Daten = NonNullable<ReturnType<Ansichten['turnier']>>; type Zeile = Daten['runden'][number]['spiele'][number];
const Land = ({ l }: { l: { id: string; name: string } }) => <><i className="flagge" aria-hidden="true">{flagge(l.id)}</i>{l.name}</>;
function Laenderspiel({ s }: { s: Zeile }) {
  const innen = <><span className="heim">{s.h.name}<i className="flagge" aria-hidden="true">{flagge(s.h.id)}</i></span><b className="erg">{s.erg ? `${s.erg[0]}:${s.erg[1]}${s.elfer ? ' i.E.' : s.verlaengert ? ' n.V.' : ''}` : zeige(s.datum).slice(0, -4)}</b><span className="gast"><Land l={s.a} /></span></>;
  if (!s.erg) return <div className="spielzeile">{innen}</div>;
  return <details className="laenderspiel"><summary className="spielzeile">{innen}</summary><p>{zeigeMitTag(s.datum)}{s.ort && `, ${s.ort}`}{s.elfer && `. Elfmeterschießen ${s.elfer[0]}:${s.elfer[1]}`}</p>
    {s.tore ? s.tore.length > 0 && <ul>{s.tore.map((t, i) => <li key={i}>{t.min}′ {t.name} ({t.team ? s.a.name : s.h.name})</li>)}</ul> : <p>Dieses Spiel fand vor dem Start der Karriere statt.</p>}</details>;
}
export function TurnierSeite({ id, onWahl }: { id: string; onWahl: (id: string) => void }) {
  const [teil, setTeil] = useState<'ko' | 'gruppen' | 'kader'>(), [land, setLand] = useState<string>(), d = useAnsicht('turnier', { id, land }), { gehe } = useApp(); if (!d) return null;
  const da = teil ?? (d.phase === 'ko' || d.phase === 'fertig' ? 'ko' : 'gruppen');
  return <><h1>{d.name}</h1><p className="unter">{d.ort}, {zeige(d.beginn)} bis {zeige(d.ende)}{d.offen && ' (Termin und Gastgeber angenommen)'}{d.sieger && `. Sieger: ${d.sieger.name}`}</p>
    <LigaWahl ligen={d.ligen} wert={`turnier-${d.id}`} onWahl={onWahl} />
    <Wahl name="Bereich" wert={da} optionen={[['gruppen', 'Gruppen'], ['ko', 'K.-o.-Runden'], ...(d.kader ? [['kader', 'Kader'] as ['kader', string]] : [])]} onWahl={setTeil} />
    <div className="liga"><div>
      {da === 'gruppen' && d.gruppen.map(g => <Karte key={g.name} titel={g.name} eng><table className="tab"><thead><tr><th>Pl.</th><th className="name">Land</th><th>Sp.</th><th>Tore</th><th>Pkt.</th></tr></thead><tbody>{g.tabelle.map((z, i) => <tr key={z.verein} className={z.weiter ?? ''}><td>{i + 1}</td><td className="name"><Land l={z.land} /></td><td>{z.sp}</td><td>{z.tore}:{z.gegen}</td><td><b>{z.punkte}</b></td></tr>)}</tbody></table>{g.spiele.map(s => <Laenderspiel key={s.id} s={s} />)}</Karte>)}
      {da === 'ko' && (d.runden.length ? d.runden.map(r => <Karte key={r.name} titel={r.name} eng>{r.spiele.map(s => <Laenderspiel key={s.id} s={s} />)}</Karte>) : <Karte><p className="leer">Die Paarungen stehen nach der Gruppenphase fest.</p></Karte>)}
      {da === 'kader' && d.kader && <Karte titel="Kader" rechts={<select aria-label="Land" value={d.kader.land} onChange={e => setLand(e.target.value)}>{d.laender.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>} eng><table className="tab"><thead><tr><th>Pos.</th><th className="name">Spieler</th><th>Alter</th><th>Sp.</th><th>Tore</th></tr></thead><tbody>{d.kader.spieler.map((s, i) => <tr key={i} className={s.eigener ? 'ich' : ''}><td>{s.pos}</td><td className="name">{s.id ? <button className="link" onClick={() => gehe({ art: 'spieler', id: s.id! })}>{s.name}</button> : s.name}<small>{s.verein ?? (s.erzeugt ? 'erfundener Spieler' : 'Verein nicht im Spiel, Stärke geschätzt')}</small></td><td>{s.alter}</td><td>{s.sp}</td><td>{s.tore}</td></tr>)}</tbody></table></Karte>}
    </div><div>
      {d.eigene.length > 0 && <Karte titel="Unsere Spieler" eng><table className="tab klick"><tbody>{d.eigene.map(s => <tr key={s.id} onClick={() => gehe({ art: 'spieler', id: s.id })}><td className="name"><button className="link">{s.name}</button><small><Land l={s.land} />{s.raus ? ', ausgeschieden' : ''}</small></td><td>{s.sp} Sp.</td><td>{s.tore} {s.tore === 1 ? 'Tor' : 'Tore'}</td></tr>)}</tbody></table></Karte>}
      <Karte titel="Torjäger" eng>{d.schuetzen.length ? <table className="tab"><tbody>{d.schuetzen.map((s, i) => <tr key={i}><td className="name">{s.name}<small><Land l={s.land} /></small></td><td><b>{s.tore}</b></td></tr>)}</tbody></table> : <p className="leer">Noch keine Tore.</p>}{d.spaeter && <p className="hinweis innen">Gezählt werden Tore ab dem 1. Juli 2026.</p>}</Karte>
      {d.kommende.length > 0 && <Karte titel="Nächste Turniere" eng><ul className="liste">{d.kommende.map(k => <li key={k.name}><div><span>{k.name}<small>{k.ort}</small></span><small>{k.offen ? 'etwa ' : ''}{zeige(k.beginn)}</small></div></li>)}</ul></Karte>}
      {d.archiv.length > 0 && <Karte titel="Frühere Sieger" eng><ul className="liste">{d.archiv.map(a => <li key={a.name}><div><span>{a.name}<small>{a.jaeger}</small></span><small>{a.text}</small></div></li>)}</ul></Karte>}
    </div></div></>;
}
