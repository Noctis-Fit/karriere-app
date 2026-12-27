import { useState } from 'react';
import type { Bestellung } from '../kern/scouting.ts';
import type { Pos, Scout, Suche } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { Fenster, geld, Karte, LAND, Spielzeile, Staerke, useAnsicht, useApp, Wahl, Wappen, zeige } from './teile.tsx';

const POSITIONEN: Pos[] = ['TW', 'RV', 'IV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'];
type D = NonNullable<ReturnType<typeof useAnsicht<'scouting'>>>;
type Zeile = D['liste'][0];
const land = (l: string) => LAND[l] ?? l, blick = (n: number) => n >= 80 ? 'hervorragend' : n >= 68 ? 'sehr gut' : n >= 55 ? 'gut' : n >= 42 ? 'mittel' : 'schwach';
const was = (o: { art: string; name: string | null; suche?: Suche }) => o.art === 'suche' ? `Suche: ${o.suche!.pos}, ${o.suche!.art === 'talent' ? 'Talent' : 'Verstärkung'}, ${o.suche!.land ? land(o.suche!.land) : 'alle Länder'}, bis ${o.suche!.alter} Jahre${o.suche!.wert ? `, bis ${geld(o.suche!.wert)}` : ''}` : o.art === 'verein' ? `Mannschaft: ${o.name ?? 'unbekannt'}` : `Spieler: ${o.name ?? 'nicht mehr aktiv'}`;

export function Kenntnis({ n }: { n: number }) { return <span className="kenntnis" role="img" aria-label={`Bekannt zu ${n} Prozent`}><i style={{ width: `${n}%` }} /></span>; }
function Liste({ l }: { l: Zeile[] }) {
  const { gehe } = useApp();
  return <table className="tab klick gross umbruch"><thead><tr><th>Pos.</th><th className="name">Name</th><th>Alter</th><th>Stärke</th><th>Möglich</th></tr></thead><tbody>{l.map(s => <tr key={s.id} onClick={() => gehe({ art: 'spieler', id: s.id })}><td className="pos">{s.pos}</td><td className="name">{s.v && <Wappen v={s.v} />}<button className="link">{s.name}</button><small>{s.frei ? 'ablösefrei' : geld(s.wert)}{s.urteil ? `. ${s.urteil}.` : ''}</small><Kenntnis n={s.kenntnis} /></td><td>{s.alter}</td><td><Staerke n={s.staerke} u={s.unsicher} /></td><td className="eineZeile">{s.pot ? `${s.pot[0]}–${s.pot[1]}` : '–'}</td></tr>)}</tbody></table>;
}
const Koennen = ({ c }: { c: Scout }) => <small>Blick für Stärke: {blick(c.urteil)}. Blick für Talente: {blick(c.talent)}. Kennt sich aus in: {land(c.land)}. {geld(c.gehalt)} im Jahr.</small>;

export function Scouting() {
  const d = useAnsicht('scouting'), { tu, neu, melde } = useApp(), [sicht, setSicht] = useState<'scouts' | 'liste' | 'berichte'>('scouts'), [suche, setSuche] = useState<number | null>(null), [weg, setWeg] = useState<number | null>(null), [auf, setAuf] = useState<number | null>(null); if (!d) return null;
  const mache = async (p: Promise<unknown>, text: string) => { const ok = await tu(p.then(() => true)); neu(); if (ok) { setSuche(null); setWeg(null); melde(text); } }, wer = d.scouts.find(c => c.id === weg);
  return <><h1>Scouting</h1><p className="unter">Fremde Spieler kennst du nur ungefähr. Je länger deine Scouts sie beobachten, desto genauer werden Stärke und Attribute.</p>
    <Wahl name="Bereich" wert={sicht} optionen={[['scouts', 'Scouts'], ['liste', `Beobachtet (${d.liste.length})`], ['berichte', 'Berichte']]} onWahl={setSicht} />
    {d.reise && <Karte titel="Du besuchst dieses Spiel" eng rechts={<button className="link" onClick={() => mache(kern.spielbesuch(null), 'Besuch abgesagt.')}>Absagen</button>}><Spielzeile s={d.reise} /></Karte>}
    {sicht === 'liste' ? <Karte eng>{d.liste.length ? <Liste l={d.liste} /> : <p className="leer">Setze Spieler in ihrem Profil auf die Beobachtungsliste. Scouts ohne Auftrag schauen sie sich der Reihe nach an.</p>}</Karte>
      : sicht === 'berichte' ? <Karte eng>{d.berichte.length ? <ul className="jobs">{d.berichte.map(b => <li key={b.id}><button className="link" aria-expanded={auf === b.id} onClick={() => setAuf(auf === b.id ? null : b.id)}>{was(b)}</button><small>{zeige(b.datum)}, {b.scout}. {b.spieler.length ? `${b.spieler.length} Spieler` : 'Niemand gefunden'}</small>{auf === b.id && b.spieler.length > 0 && <Liste l={b.spieler} />}</li>)}</ul> : <p className="leer">Hier erscheinen die fertigen Berichte deiner Scouts.</p>}</Karte>
        : <div className="raster">
          <Karte titel="Deine Scouts" eng><ul className="jobs">{d.scouts.map(c => <li key={c.id}><b>{c.name}</b><Koennen c={c} />
            {c.auftrag ? <p>{was(c.auftrag)}. {c.auftrag.von ? `Woche ${Math.min(c.auftrag.wochen + 1, c.auftrag.von)} von ${c.auftrag.von}.` : `Bekannt zu ${c.auftrag.kenntnis} %.`}{c.auftrag.spieler.length > 0 && ` Bisher gefunden: ${c.auftrag.spieler.map(s => s.name).join(', ')}.`}</p> : <p>{d.liste.some(s => s.kenntnis < 90) ? 'Arbeitet die Beobachtungsliste ab.' : 'Hat keinen Auftrag.'}</p>}
            <div className="leiste">{c.auftrag ? <button onClick={() => mache(kern.scoutauftrag(c.id, null), 'Auftrag beendet.')}>Auftrag beenden</button> : <button onClick={() => setSuche(c.id)}>Spieler suchen lassen</button>}{d.chef && d.scouts.length > 1 && <button className="leise" onClick={() => setWeg(c.id)}>Entlassen</button>}</div></li>)}</ul></Karte>
          {d.chef && <Karte titel="Bewerber" eng><p className="unter innen">{d.scouts.length} von höchstens {d.max} Stellen sind besetzt. Jeden Monat gibt es neue Bewerber. Die Namen sind erfunden.</p><ul className="jobs">{d.bewerber.map(c => <li key={c.id}><b>{c.name}</b><Koennen c={c} /><div className="leiste"><button disabled={d.scouts.length >= d.max} onClick={() => mache(kern.scoutEinstellen(c.id), `${c.name} arbeitet jetzt für dich.`)}>Einstellen</button></div></li>)}</ul></Karte>}
        </div>}
    {suche !== null && <Suchauftrag laender={d.laender} zu={() => setSuche(null)} los={b => mache(kern.scoutauftrag(suche, b), 'Der Scout macht sich auf den Weg.')} />}
    {wer && <Fenster titel={`${wer.name} entlassen?`} zu={() => setWeg(null)}><p>Die Abfindung kostet {geld(wer.abfindung)}.{wer.auftrag ? ' Der laufende Auftrag endet ohne Bericht.' : ''}</p><div className="leiste"><button className="gefahr" onClick={() => mache(kern.scoutEntlassen(wer.id), `${wer.name} ist entlassen.`)}>Entlassen</button><button onClick={() => setWeg(null)}>Abbrechen</button></div></Fenster>}
  </>;
}
function Suchauftrag({ laender, zu, los }: { laender: string[]; zu: () => void; los: (b: Bestellung) => void }) {
  const [s, setS] = useState<Suche>({ pos: 'ST', art: 'sofort', land: null, alter: 30, wert: null }), setze = (x: Partial<Suche>) => setS({ ...s, ...x });
  return <Fenster titel="Spieler suchen lassen" zu={zu}><p>Der Scout sucht vier Wochen lang und empfiehlt nur Spieler, die zu uns wechseln würden.</p>
    <Wahl name="Art der Suche" wert={s.art} optionen={[['sofort', 'Verstärkung'], ['talent', 'Talent']]} onWahl={art => setze({ art, alter: art === 'talent' ? 20 : 30 })} />
    <div className="filter"><label className="feld">Position<select value={s.pos} onChange={e => setze({ pos: e.target.value as Pos })}>{POSITIONEN.map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="feld">Land<select value={s.land ?? ''} onChange={e => setze({ land: e.target.value || null })}><option value="">Alle Länder</option>{laender.map(l => <option key={l} value={l}>{land(l)}</option>)}</select></label>
      <label className="feld">Alter<select value={s.alter} onChange={e => setze({ alter: +e.target.value })}>{[18, 20, 23, 26, 30, 34].map(n => <option key={n} value={n}>bis {n}</option>)}</select></label>
      <label className="feld">Marktwert<select value={s.wert ?? ''} onChange={e => setze({ wert: +e.target.value || null })}><option value="">Alle</option>{[1, 5, 10, 20, 50].map(n => <option key={n} value={n * 1e6}>bis {n} Mio. €</option>)}</select></label></div>
    <div className="fuss"><button className="haupt" onClick={() => los({ art: 'suche', suche: s })}>Losschicken</button></div></Fenster>;
}
/** Schickt einen Scout zu einem Spieler oder einer Mannschaft. */
export function Losschicken({ art, ziel, name, zu }: { art: 'spieler' | 'verein'; ziel: string; name: string; zu: () => void }) {
  const d = useAnsicht('scouting'), { tu, neu, melde } = useApp(); if (!d) return null;
  return <Fenster titel={`${name} beobachten`} zu={zu}><p>{art === 'spieler' ? 'Welcher Scout soll fahren? Ein guter Blick für Stärke bringt schneller ein genaues Bild.' : 'Der Scout beobachtet drei Wochen lang die ganze Mannschaft.'}</p><ul className="jobs">{d.scouts.map(c => <li key={c.id}><b>{c.name}</b><Koennen c={c} />{c.auftrag && <p>Beschäftigt mit {was(c.auftrag)}. Dieser Auftrag würde enden.</p>}<div className="leiste"><button className={c.auftrag ? '' : 'haupt'} onClick={async () => { const ok = await tu(kern.scoutauftrag(c.id, { art, ziel }).then(() => true)); if (ok) { melde(`${c.name} ist unterwegs.`); zu(); } neu(); }}>{c.auftrag ? 'Trotzdem schicken' : 'Schicken'}</button></div></li>)}</ul></Fenster>;
}
