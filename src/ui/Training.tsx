/** Arbeitsplatz von Co-Trainer und Jugendtrainer: Training, Einzeltraining und Vorschläge an den Cheftrainer. */
import { useState } from 'react';
import type { Bereich } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { Fenster, Fit, Karte, Staerke, useAnsicht, useApp, Wahl, Wappen, zeigeMitTag } from './teile.tsx';

type Art = 'spieler' | 'formation' | 'idee';
export function Training() {
  const d = useAnsicht('arbeit'), { tu, neu, melde, gehe } = useApp(), [wer, setWer] = useState<string | null>(null), [art, setArt] = useState<Art | null>(null), [wert, setWert] = useState(''); if (!d) return <p className="leer">Das Training leiten der Co-Trainer und der Jugendtrainer.</p>;
  const mach = async (p: Promise<unknown>) => { await tu(p); neu(); }, s = d.spieler.find(x => x.id === wer), b = d.beratung, einzeln = d.spieler.filter(x => x.bereich), name = (x: Bereich) => d.bereiche.find(y => y[0] === x)![1], plus = (n: number | null) => n && Math.abs(n) >= 0.1 ? `, ${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(1).replace('.', ',')} seit Beginn` : '';
  const vorschlagen = async () => { const r = await tu(kern.schlageVor(art!, wert)); setArt(null); setWert(''); neu(); if (r) melde(`${d.chef}: „${r.text}“`); };
  return <><h1>Training</h1><p className="unter">{d.amt === 'cotrainer' ? d.interim ? 'Du vertrittst den Cheftrainer: Das Training leitest du weiter, dazu stellst du auf und bestimmst die Taktik.' : `Du leitest das Training der Profis und berätst ${d.chef}.` : `Du trainierst die ${d.team}. Talente empfiehlst du unter „Jugend“ dem Cheftrainer.`}</p>
    <div className="raster">
      {d.amt === 'jugendtrainer' && <Karte titel="Deine Mannschaft"><Wahl name="Deine Mannschaft" wert={d.team} aus={!d.teamwechsel} optionen={[['U19', 'U19'], ['U17', 'U17']]} onWahl={t => mach(kern.betreue(t))} />
        {d.lage && <p>{d.lage.sp ? `Platz ${d.lage.platz} von ${d.lage.von}. ` : ''}Erwartet wird {d.lage.ziel === 1 ? 'der erste Platz' : `mindestens Platz ${d.lage.ziel}`}.</p>}<p className="unter">{d.teamwechsel ? 'Zurzeit kannst du die Mannschaft noch wechseln.' : 'Wechseln kannst du im Juli wieder.'}{d.aufgerueckt > 0 && ` In dieser Saison ${d.aufgerueckt === 1 ? 'ist ein Talent' : `sind ${d.aufgerueckt} Talente`} auf deine Empfehlung zu den Profis gekommen.`}</p></Karte>}
      {b && <Karte titel="Rat an den Cheftrainer">{b.spiel ? <><p><Wappen v={b.spiel.h} />{b.spiel.h.name} gegen {b.spiel.a.name}, {zeigeMitTag(b.spiel.datum)}</p>
        {b.vorschlaege.length > 0 && <ul className="post">{b.vorschlaege.map((x, i) => <li key={i}><span className="von">{x.ja ? 'Angenommen' : 'Abgelehnt'}</span><b>{x.was}</b><p>{x.text}</p></li>)}</ul>}
        <div className="leiste"><button disabled={!b.frei} onClick={() => setArt('spieler')}>Spieler vorschlagen</button><button disabled={!b.frei} onClick={() => setArt('formation')}>Formation</button><button disabled={!b.frei} onClick={() => setArt('idee')}>Spielidee</button></div>
        <p className="unter">{b.frei ? `Noch ${b.frei === 1 ? 'ein Vorschlag' : `${b.frei} Vorschläge`} für dieses Spiel. Geplant sind bisher ${b.formation} und „${b.stil}“.` : 'Für dieses Spiel ist alles besprochen.'} Geht dein Rat auf, wächst das Vertrauen.</p></> : <p className="unter">Vorschläge kannst du in der Woche vor dem nächsten Spiel machen.</p>}</Karte>}
      <Karte titel="Schwerpunkt im Training"><Wahl name="Schwerpunkt" wert={d.schwerpunkt} optionen={d.schwerpunkte.map(x => [x.id, x.name])} onWahl={x => mach(kern.schwerpunkt(x))} /><p>{d.schwerpunkte.find(x => x.id === d.schwerpunkt)!.text}</p></Karte>
      <Karte titel="Einzeltraining" eng>{einzeln.length ? <ul className="liste">{einzeln.map(x => <li key={x.id}><button onClick={() => setWer(x.id)}><span>{x.name}<small>{name(x.bereich!)}{plus(x.plus)}</small></span><Staerke n={x.staerke} /></button></li>)}</ul> : <p className="leer">Tippe im Kader auf bis zu {d.hoechstens} Spieler, um sie einzeln zu fördern.</p>}</Karte>
    </div>
    <Karte titel={d.amt === 'cotrainer' ? 'Kader der Profis' : `Kader der ${d.team}`} eng><ul className="liste">{d.spieler.map(x => <li key={x.id}><button onClick={() => setWer(x.id)}><span><i className="pos">{x.pos}</i> {x.name}<small>{x.alter} Jahre, möglich {x.pot[0]} bis {x.pot[1]}</small></span><Fit n={x.fit} /><Staerke n={x.staerke} /></button></li>)}</ul></Karte>
    {s && <Fenster titel={s.name} zu={() => setWer(null)}><p>Stärke {s.staerke}, möglich sind {s.pot[0]} bis {s.pot[1]}. Einzeltraining wirkt am besten bei jungen Spielern mit viel Luft nach oben.</p>
      <div className="feld">Einzeltraining<Wahl name="Einzeltraining" wert={s.bereich ?? 'keins'} optionen={[['keins', 'Keins'], ...d.bereiche.filter(([x]) => x !== 'tor' || s.pos === 'TW')] as [Bereich | 'keins', string][]} onWahl={x => mach(kern.foerdere(s.id, x === 'keins' ? null : x))} /></div>
      <p className="unter">{einzeln.length} von {d.hoechstens} Plätzen belegt.</p>{d.amt === 'cotrainer' && <button onClick={() => gehe({ art: 'spieler', id: s.id })}>Spieler ansehen</button>}</Fenster>}
    {art && b && <Fenster titel={art === 'spieler' ? 'Wer soll beginnen?' : art === 'formation' ? 'Welche Formation?' : 'Welche Spielidee?'} zu={() => { setArt(null); setWert(''); }}>
      <label className="feld">{art === 'spieler' ? 'Spieler, die bisher nicht vorgesehen sind' : 'Dein Vorschlag'}<select value={wert} onChange={e => setWert(e.target.value)}><option value="">Bitte wählen</option>{art === 'spieler' ? b.spieler.map(x => <option key={x.id} value={x.id}>{x.pos} {x.name} ({x.staerke})</option>) : art === 'formation' ? b.formationen.map(f => <option key={f}>{f}</option>) : b.ideen.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
      <div className="leiste"><button className="haupt" disabled={!wert} onClick={vorschlagen}>Vorschlagen</button></div></Fenster>}</>;
}
