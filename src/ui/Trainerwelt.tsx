/** Trainerwelt: Rangliste nach Ruf, Trainermarkt, Nationaltrainer, Rivalen, dazu die Akte jedes Trainers */
import { useState } from 'react';
import { Buendel, Coach, Klub, Leer, Ruhm, Zahlen } from './Geschichte.tsx';
import { FLAGGE, Karte, LAND, useAnsicht, useApp, Wahl, zeige } from './teile.tsx';

type Alter = { jahre: number; geschaetzt: boolean } | null;
const jahre = (a: Alter) => a ? `${a.geschaetzt ? 'etwa ' : ''}${a.jahre} Jahre` : '', fahne = (l?: string | null) => l && FLAGGE[l] ? `${FLAGGE[l]} ` : '', saetze = (l: string[]) => l.filter(Boolean).map(s => `${s.replace(/\.$/, '')}.`).join(' ');
const bilanz = ([s, u, n]: readonly [number, number, number]) => `${s} ${s === 1 ? 'Sieg' : 'Siege'}, ${u} Unentschieden, ${n} ${n === 1 ? 'Niederlage' : 'Niederlagen'}`;
const Verein = ({ v }: { v: { id: string; name: string } }) => { const { gehe } = useApp(); return <button className="link" onClick={() => gehe({ art: 'verein', id: v.id })}>{v.name}</button>; };
type Teil = 'ruf' | 'markt' | 'national' | 'rivalen';

export function Trainerwelt() {
  const [nur, setNur] = useState<'alle' | 'land'>('alle'), [teil, setTeil] = useState<Teil>('ruf'), d = useAnsicht('trainerwelt', nur); if (!d) return null;
  return <><h1>Trainerwelt</h1><p className="unter">Trainer werden entlassen, treten zurück, wechseln das Land, übernehmen Nationalteams und hören auf.</p>
    <Wahl name="Bereich" wert={teil} optionen={[['ruf', 'Rangliste'], ['markt', 'Wechsel'], ['national', 'Nationalteams'], ['rivalen', 'Rivalen']]} onWahl={setTeil} />
    {(teil === 'ruf' || teil === 'markt') && <Wahl name="Auswahl" wert={nur} optionen={[['alle', 'Weltweit'], ['land', LAND[d.land] ?? 'Mein Land']]} onWahl={setNur} />}
    <div className="raster">
      {teil === 'ruf' && <Karte titel="Trainer mit dem besten Ruf" eng><table className="tab"><thead><tr><th>Pl.</th><th className="name">Trainer</th><th>Alter</th><th>Ruf</th></tr></thead><tbody>{d.liste.map(x => <tr key={x.name} className={x.ich ? 'ich' : ''}><td>{x.rang}</td><td className="name">{fahne(x.nat)}{x.ich ? <b>{x.name}</b> : <Coach n={x.name} />}<small>{x.verein ? x.verein.name : x.landname ? `Nationalteam: ${x.landname}` : 'Ohne Verein'}</small></td><td>{x.alter ? `${x.alter.geschaetzt ? '~' : ''}${x.alter.jahre}` : '–'}</td><td><b>{x.ruf}</b></td></tr>)}</tbody></table></Karte>}
      {teil === 'markt' && <><Karte titel="Letzte Wechsel" eng>{d.wechsel.length ? <ul className="jobs">{d.wechsel.map(x => <li key={x.key}><b>{x.akte ? <Coach n={x.trainer} /> : x.trainer}</b><small>{zeige(x.datum)}</small>{x.text}{x.verein && <> <Verein v={x.verein} /></>}{x.land && `: ${x.land}`}{x.woher && `, kommt von ${x.woher}`}.{x.grund && ` ${x.grund}`}</li>)}</ul> : <Leer>Noch ist es ruhig auf dem Trainermarkt.</Leer>}</Karte>
        <Karte titel="Freie Stellen" eng>{d.offen.length ? <ul className="jobs">{d.offen.map(x => <li key={x.id}><b><Verein v={x} /></b><small>{x.liga}. Frei seit {zeige(x.seit)}.</small></li>)}</ul> : <Leer>Zurzeit ist keine Stelle frei.</Leer>}</Karte></>}
      {teil === 'national' && <Karte titel="Nationaltrainer" eng>{d.national.length ? <ul className="jobs">{d.national.map(x => <li key={x.id} className={x.ich ? 'ich' : ''}><b>{fahne(x.id)}{x.land}</b><br />{x.trainer ? x.ich ? x.trainer : <Coach n={x.trainer} /> : 'Stelle ist frei'}<small>{saetze([x.seit ? `Im Spiel seit ${zeige(x.seit)}` : '', x.bilanz ? bilanz(x.bilanz) : ''])}</small></li>)}</ul> : <Leer>Diese Karriere enthält keine Nationalteams.</Leer>}</Karte>}
      {teil === 'rivalen' && <><Karte titel="Rivalitäten" eng>{d.rivalen.length ? <ul className="jobs">{d.rivalen.map(r => <li key={`${r.a}/${r.b}`} className={r.ich ? 'ich' : ''}><b>{r.a === d.nutzer ? r.a : <Coach n={r.a} />} gegen {r.b === d.nutzer ? r.b : <Coach n={r.b} />}</b><br />{r.grund}.<small>{saetze([r.scharf ? '' : 'Noch keine echte Rivalität', `Für ${r.a}: ${bilanz(r.bilanz)}`])}</small></li>)}</ul> : <Leer>Rivalitäten entstehen durch Derbys, Titelkämpfe und Trainerwechsel.</Leer>}</Karte>
        {(d.trainer || d.duelle.length > 0) && <Karte titel="Deine Duelle" eng>{d.duelle.length ? <table className="tab"><thead><tr><th className="name">Trainer</th><th>Sp.</th><th>S</th><th>U</th><th>N</th></tr></thead><tbody>{d.duelle.map(x => <tr key={x.name}><td className="name"><Coach n={x.name} /></td><td>{x.sp}</td><td>{x.s}</td><td>{x.u}</td><td>{x.n}</td></tr>)}</tbody></table> : <Leer>Hier steht nach dem ersten Spiel deine Bilanz gegen andere Trainer.</Leer>}</Karte>}</>}
    </div>
    <p className="hinweis">{teil === 'ruf' ? 'Der Ruf nutzt dieselbe Skala wie die Stärke der Vereine und ist geschätzt. Alter mit ~ sind geschätzt, die übrigen stammen aus Wikidata.' : teil === 'national' ? 'Zu Beginn stehen hier die Nationaltrainer laut Wikipedia. Fehlt dort ein Name, ist die Stelle zuerst frei.' : teil === 'rivalen' ? 'Siege und Niederlagen gegen Rivalen zählen für Ruf, Fans und Vorstand mehr.' : 'Verträge anderer Trainer sind geschätzt.'}</p></>;
}
export function Trainerakte({ name }: { name: string }) {
  const d = useAnsicht('trainerakte', name); if (!d) return <><h1>{name}</h1><Karte><Leer>Über diesen Trainer ist nichts bekannt.</Leer></Karte></>; const b = d.bilanz;
  return <><h1>{d.name}</h1><p className="unter">{fahne(d.nat)}{saetze([jahre(d.alter), d.herkunft ? `${d.herkunft}${d.natGeschaetzt ? ' (geschätzt)' : ''}` : ''])} {d.verein ? <>Trainer von <Verein v={d.verein} />.</> : d.landname ? `Nationaltrainer: ${d.landname}.` : 'Zurzeit ohne Verein.'}{d.vertrag && ` Vertrag bis ${d.vertrag} (geschätzt).`}</p>{b?.ruhm && <Ruhm r={b.ruhm} />}{b?.mehrere && <p className="hinweis">Mehrere Trainer tragen diesen Namen. Die Bilanz zählt deshalb nicht für Rekorde.</p>}
    <Zahlen l={[['Ruf', d.ruf], ...(b ? [['Spiele', b.sp], ['Siege', b.s], ['Unentschieden', b.u], ['Niederlagen', b.n], ['Siegquote', b.sp ? `${Math.round(b.s / b.sp * 100)} %` : '–']] as [string, string | number][] : [])]} />
    <div className="raster"><Karte titel="Stationen" eng>{b ? <ul className="jobs">{b.stationen.map(s => <li key={s.v.name + s.von}><b><Klub v={s.v} /></b><small>{zeige(s.von)} bis {s.bis ? zeige(s.bis) : 'heute'}. {s.sp} Spiele: {bilanz([s.s, s.u, s.n])}.</small></li>)}</ul> : <Leer>Noch keine Spiele als Vereinstrainer in dieser Karriere.</Leer>}</Karte>
      {d.nation.length > 0 && <Karte titel="Nationalteams" eng><ul className="jobs">{d.nation.map(s => <li key={s.land + s.von}><b>{fahne(s.land)}{s.name}</b><small>{zeige(s.von)} bis {s.bis ? zeige(s.bis) : 'heute'}. {s.sp} Spiele: {bilanz([s.s, s.u, s.n])}.</small>{s.titel?.map(t => <small key={t} className="gold">{t}</small>)}</li>)}</ul></Karte>}
      {d.wechsel.length > 0 && <Karte titel="Rücktritte" eng><ul className="jobs">{d.wechsel.map(x => <li key={x.datum}><b>{x.verein}</b><small>{zeige(x.datum)}. {x.grund}</small></li>)}</ul></Karte>}
      {d.rivalen.length > 0 && <Karte titel="Rivalen" eng><ul className="jobs">{d.rivalen.map(r => <li key={r.name}><b>{r.name}</b><br />{r.grund}.<small>{bilanz(r.bilanz)}.</small></li>)}</ul></Karte>}
      {d.duell && <Karte titel="Gegen dich"><p>Deine Bilanz: {bilanz([d.duell[1], d.duell[2], d.duell[3]])}.</p></Karte>}
      {b && b.orden.length > 0 && <Karte titel="Auszeichnungen" eng><Buendel l={b.orden} /></Karte>}<Karte titel="Titel" eng>{b?.titel.length ? <Buendel l={b.titel} /> : <Leer>Noch kein Titel.</Leer>}</Karte></div>
    <p className="hinweis">{d.erfunden ? 'Dieser Trainer ist im Spiel entstanden, der Name ist erfunden. ' : ''}Gezählt wird seit Beginn deiner Karriere.</p></>;
}
