import { useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { FLAGGE, Karte, LAND, useAnsicht, useApp, Wahl, zeige } from './teile.tsx';

type Profil = NonNullable<NonNullable<ReturnType<Ansichten['kader']>>['profil']>;
const Feld = ({ n, w }: { n: string; w: string }) => <><dt>{n}</dt><dd>{w}</dd></>;
/** Ziel, wirtschaftliche Lage und die letzten Jahre eines Vereins */
export function Vereinsprofil({ p }: { p: Profil }) {
  return <Karte titel="Entwicklung des Vereins"><dl><Feld n="Ziel" w={p.ziel} /><Feld n="Lage" w={p.lage ?? ''} /><Feld n="Transfers" w={p.transfers.name} />{p.rang && <Feld n="Ansehen" w={p.rang} />}{p.investor && <Feld n="Investor" w={`${p.investor.name}, ${p.investor.art}, seit ${p.investor.seit}`} />}{p.umbauBis && <Feld n="Umbau" w={`bis Sommer ${p.umbauBis}`} />}</dl><p className="unter">{p.text} {p.transfers.text}</p>
    {p.verlauf.length > 0 && <><h3>Letzte Saisons</h3><dl>{p.verlauf.map(x => <Feld key={x.saison} n={x.saison} w={`${x.liga}, Platz ${x.platz}`} />)}</dl></>}
    {p.ereignisse.length > 0 && <><h3>Chronik</h3>{p.ereignisse.map(e => <p key={e.id}><small>{zeige(e.datum)}</small><br />{e.text}</p>)}</>}</Karte>;
}
/** Was sich in der Fußballwelt verändert: Übernahmen, Krisen, Aufsteiger und Abstürze */
export function Fussballwelt() {
  const [nur, setNur] = useState<'alle' | 'land'>('alle'), d = useAnsicht('fussballwelt', nur), { gehe } = useApp(); if (!d) return null;
  const Verein = ({ v }: { v: { id: string; name: string } }) => <button className="link" onClick={() => gehe({ art: 'verein', id: v.id })}>{v.name}</button>, fahne = (l: string) => FLAGGE[l] ? `${FLAGGE[l]} ` : '';
  return <><h1>Fußballwelt</h1><p className="unter">Vereine steigen auf, geraten in Not, finden Geldgeber und ändern ihre Ziele. Dazu kommen Rekorde und große Auszeichnungen. Abgerechnet wird jeden Sommer.</p>
    <Wahl name="Auswahl" wert={nur} optionen={[['alle', 'Weltweit'], ['land', LAND[d.land] ?? 'Mein Land']]} onWahl={setNur} />
    <div className="raster">
      <Karte titel="Chronik" eng>{d.chronik.length ? <ul className="jobs">{d.chronik.map(e => <li key={e.id}><b>{e.land ?? <Verein v={e.verein} />}</b><small>{zeige(e.datum)}</small>{e.text}</li>)}</ul> : <p className="leer">Die ersten Einträge kommen nach dieser Saison.</p>}</Karte>
      {d.hoch.length > 0 && <Karte titel="Weit nach oben gekommen" eng><ul className="jobs">{d.hoch.map(v => <li key={v.id}><b>{fahne(v.land)}<Verein v={v} /></b><small>{v.seit}: {v.von}. Heute: {v.liga}.</small></li>)}</ul></Karte>}
      {d.tief.length > 0 && <Karte titel="Tief gefallen" eng><ul className="jobs">{d.tief.map(v => <li key={v.id}><b>{fahne(v.land)}<Verein v={v} /></b><small>{v.seit}: {v.von}. Heute: {v.liga}.</small></li>)}</ul></Karte>}
      {d.proteste.length > 0 && <Karte titel="Fanproteste" eng><ul className="jobs">{d.proteste.map(v => <li key={v.id}><b>{fahne(v.land)}<Verein v={v} /></b><small>{v.liga}. {v.was}, seit {zeige(v.seit)}.</small></li>)}</ul></Karte>}
      {d.investoren.length > 0 && <Karte titel="Vereine mit Investor" eng><ul className="jobs">{d.investoren.map(v => <li key={v.id}><b>{fahne(v.land)}<Verein v={v} /></b><small>{v.liga}. {v.investor}, seit {v.seit}.</small></li>)}</ul></Karte>}
      {d.umbau.length > 0 && <Karte titel="Vereine im Umbau" eng><ul className="jobs">{d.umbau.map(v => <li key={v.id}><b>{fahne(v.land)}<Verein v={v} /></b><small>{v.liga}. Saniert sich bis Sommer {v.bis}.</small></li>)}</ul></Karte>}
    </div></>;
}
