import { useState } from 'react';
import { kern } from './kern.ts';
import { Betrag, Fenster, geld, Karte, Staerke, useAnsicht, useApp, Wahl, Wappen, zeige } from './teile.tsx';

type Filter = { pos?: string; art?: 'alle' | 'frei' | 'liste'; maxAlter?: number; maxWert?: number; name?: string };
const POS = ['TW', 'RV', 'IV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'];

export function Transfers() {
  const d = useAnsicht('transfers'), { gehe, tu, neu, melde } = useApp(), [sicht, setSicht] = useState<'lage' | 'suche' | 'ticker'>('lage'); if (!d) return null;
  const chef = d.modus === 'sportdirektor', spieler = (id: string) => gehe({ art: 'spieler', id });
  const antwort = async (id: number, wie: 'annehmen' | 'ablehnen' | number) => { const r = await tu(kern.angebotBeantworten(id, wie)); if (r) melde(r.text); neu(); };
  const Zeile = ({ x }: { x: (typeof d.ticker)[0] }) => <li><button disabled={!x.spieler} onClick={() => spieler(x.spieler!)}><span>{x.name}<small className="weg">{x.von ? x.von.name : 'vereinslos'} zu {x.nach.name}, {zeige(x.termin)}{x.grund && <>. {x.grund[0].toUpperCase() + x.grund.slice(1)}.</>}</small></span><b>{x.leihe ? 'Leihe' : x.abloese ? geld(x.abloese) : 'ablösefrei'}</b></button></li>;
  return <><h1>Transfers</h1>
    <p className="unter">{chef && !d.handelt ? 'Dein Sportdirektor führt die Transfers. Große Summen legt er dir zur Freigabe vor.' : chef ? 'Wechsel gelten ab dem nächsten 1. Januar oder 1. Juli.' : d.wuenscht ? 'Dein Sportdirektor führt die Verhandlungen. Du nennst bis zu drei Wunschspieler.' : 'Der Sportdirektor führt die Verhandlungen, Wünsche nennt der Cheftrainer.'}</p>
    <p className="aktion"><button onClick={() => gehe({ art: 'scouting' })}>Scouting öffnen</button></p>
    <Wahl name="Bereich" wert={sicht} optionen={[['lage', chef || !d.wuenscht ? 'Übersicht' : 'Wünsche'], ['suche', 'Suche'], ['ticker', 'Alle Wechsel']]} onWahl={setSicht} />
    {sicht === 'suche' ? <Suche /> : sicht === 'ticker' ? <Karte eng>{d.ticker.length ? <ul className="liste">{d.ticker.map(x => <Zeile key={x.id} x={x} />)}</ul> : <p className="leer">Noch keine Wechsel vereinbart.</p>}</Karte> : <>
      <div className="kennzahlen"><button onClick={() => gehe({ art: 'finanzen' })}><small>Transferbudget</small><b>{geld(d.konto)}</b><small>Finanzen ansehen</small></button><div><small>Gehälter im Jahr</small><b>{geld(d.lohn)}</b><i><span style={{ width: `${Math.min(100, d.lohn / d.lohnrahmen * 100)}%` }} /></i><small>von höchstens {geld(d.lohnrahmen)}</small></div></div>
      <div className="raster">
        {chef && d.handelt && <Karte titel="Angebote für deine Spieler" eng>{d.angebote.length ? d.angebote.map(a => <div className="angebot" key={a.id}><button className="link" onClick={() => spieler(a.s.id)}><b>{a.s.name}</b></button><p>{a.von.name} bietet {geld(a.abloese)}. Marktwert {geld(a.s.wert)}. Frist bis {zeige(a.frist)}.</p><div className="fuss"><button className="haupt" onClick={() => antwort(a.id, 'annehmen')}>Annehmen</button><Mehr start={a.abloese} fordere={n => antwort(a.id, n)} /><button onClick={() => antwort(a.id, 'ablehnen')}>Ablehnen</button></div></div>) : <p className="leer">Zurzeit liegt kein Angebot vor.</p>}</Karte>}
        <Karte titel="Vereinbarte Wechsel" eng>{d.eigene.length ? <ul className="liste">{d.eigene.map(x => <Zeile key={x.id} x={x} />)}</ul> : <p className="leer">Nichts vereinbart.</p>}</Karte>
        {d.wuenscht && <Karte titel="Deine Wunschspieler" eng>{d.wuensche.length ? <ul className="liste">{d.wuensche.map(s => <li key={s.id}><button onClick={() => spieler(s.id)}><span><i className="pos">{s.pos}</i> {s.name}</span><small>{geld(s.wert)}</small><Staerke n={s.staerke} u={s.unsicher} /></button></li>)}</ul> : <p className="leer">Suche einen Spieler und nenne ihn in seinem Profil als Wunsch.</p>}</Karte>}
        {d.vorschlaege.map(v => <Karte key={v.pos} titel={chef ? `Wunsch des Trainers: ${v.pos}` : `Vorschlag der Scouts: ${v.pos}`} eng><ul className="liste">{v.spieler.map(s => <li key={s.id}><button onClick={() => spieler(s.id)}><span>{s.name}, {s.alter}</span><small>{geld(s.wert)}</small><Staerke n={s.staerke} u={s.unsicher} /></button></li>)}</ul></Karte>)}
      </div></>}</>;
}
function Mehr({ start, fordere }: { start: number; fordere: (n: number) => void }) {
  const [auf, setAuf] = useState(false), [n, setN] = useState(Math.round(start * 1.15 / 1e5) * 1e5);
  return auf ? <Fenster titel="Mehr fordern" zu={() => setAuf(false)}><Betrag text="Deine Forderung" wert={n} setze={setN} /><div className="fuss"><button className="haupt" disabled={!(n > 0)} onClick={() => { setAuf(false); fordere(n); }}>Fordern</button></div></Fenster> : <button onClick={() => setAuf(true)}>Mehr fordern</button>;
}
function Suche() {
  const [f, setF] = useState<Filter>({ art: 'alle' }), d = useAnsicht('markt', f), { gehe } = useApp(), setze = (x: Filter) => setF({ ...f, ...x });
  return <><div className="filter"><label className="feld">Name<input type="search" value={f.name ?? ''} onChange={e => setze({ name: e.target.value })} /></label>
    <label className="feld">Position<select value={f.pos ?? ''} onChange={e => setze({ pos: e.target.value || undefined })}><option value="">Alle</option>{POS.map(p => <option key={p}>{p}</option>)}</select></label>
    <label className="feld">Alter<select value={f.maxAlter ?? ''} onChange={e => setze({ maxAlter: +e.target.value || undefined })}><option value="">Alle</option>{[20, 23, 26, 30].map(n => <option key={n} value={n}>bis {n}</option>)}</select></label>
    <label className="feld">Marktwert<select value={f.maxWert ?? ''} onChange={e => setze({ maxWert: +e.target.value || undefined })}><option value="">Alle</option>{[1, 5, 10, 20, 50].map(n => <option key={n} value={n * 1e6}>bis {n} Mio. €</option>)}</select></label></div>
    <Wahl name="Verfügbarkeit" wert={f.art ?? 'alle'} optionen={[['alle', 'Alle'], ['frei', 'Ablösefrei'], ['liste', 'Zum Verkauf']]} onWahl={art => setze({ art })} />
    {d && <Karte eng>{d.anzahl ? <table className="tab klick gross"><thead><tr><th>Pos.</th><th className="name">Name</th><th>Alter</th><th>Stärke</th><th>Wert (€)</th></tr></thead><tbody>{d.spieler.map(s => <tr key={s.id} onClick={() => gehe({ art: 'spieler', id: s.id })}><td className="pos">{s.pos}</td><td className="name">{s.v ? <Wappen v={s.v} /> : null}<button className="link">{s.name}</button></td><td>{s.alter}</td><td><Staerke n={s.staerke} u={s.unsicher} /></td><td className="eineZeile">{s.frei ? 'ablösefrei' : geld(s.wert).replace(' €', '')}</td></tr>)}</tbody></table> : <p className="leer">Kein Spieler passt zu dieser Suche.</p>}</Karte>}
    {d && d.anzahl > 60 && <p className="hinweis">Die besten 60 von {d.anzahl} Spielern. Grenze die Suche ein, um weitere zu sehen.</p>}</>;
}
/** Verhandlungsfenster: erst mit dem Verein, dann mit dem Spieler. Bei eigenen Spielern Verlängerung und Verkauf. */
export function Verhandlung({ id, zu }: { id: string; zu: () => void }) {
  const d = useAnsicht('verhandlung', id); if (!d) return null;
  return <Fenster titel={d.name} zu={zu}>
    <dl><dt>Marktwert</dt><dd>{geld(d.wert)}</dd><dt>Transferbudget</dt><dd>{geld(d.konto)}</dd><dt>Freier Gehaltsrahmen</dt><dd className={d.lohnFrei < 0 ? 'rot' : ''}>{geld(Math.max(0, d.lohnFrei))}</dd>{d.verein && <><dt>Gehalt bisher</dt><dd>{geld(d.gehalt)}</dd></>}<dt>Vertrag bis</dt><dd>{d.verein ? zeige(d.vertragBis) : 'vereinslos'}</dd></dl>
    {d.hindernis ? <p className="warnung">{d.hindernis}</p> : d.eigener || d.frei || d.einigung ? <Vertrag key={`${d.leihe}`} d={d} zu={zu} /> : <Abloese d={d} />}
    {d.eigener && !d.hindernis && <Eigener d={d} zu={zu} />}
  </Fenster>;
}
type V = NonNullable<ReturnType<typeof useAnsicht<'verhandlung'>>>;
function Abloese({ d }: { d: V }) {
  const { tu, neu } = useApp(), [art, setArt] = useState<'kauf' | 'leihe'>('kauf'), [n, setN] = useState(d.vorschlag), [t, setT] = useState('');
  return <><h3>Angebot an {d.verein}</h3><Wahl name="Art" wert={art} optionen={[['kauf', 'Kaufen'], ['leihe', 'Leihen']]} onWahl={a => { setArt(a); setN(a === 'leihe' ? Math.round(d.vorschlag * 0.06 / 1e4) * 1e4 : d.vorschlag); setT(''); }} />
    <Betrag key={art} text={art === 'leihe' ? 'Leihgebühr bis Saisonende' : 'Ablöse'} wert={n} setze={setN} />{t && <p className="warnung" role="status">{t}</p>}
    <div className="fuss"><button className="haupt" disabled={!(n >= 0)} onClick={async () => { const r = await tu(kern.angebotVerein(d.id, n, art === 'leihe')); if (r) setT(r.text); neu(); }}>Angebot abgeben</button></div></>;
}
function Vertrag({ d, zu }: { d: V; zu: () => void }) {
  const { tu, neu, melde } = useApp(), f = d.forderung, [g, setG] = useState(f.gehalt), [h, setH] = useState(f.handgeld), [jahre, setJahre] = useState(d.alter > 31 ? 1 : 3), [t, setT] = useState('');
  const los = async () => { const r = await tu(kern.angebotSpieler(d.id, { gehalt: g, handgeld: h, jahre: d.leihe ? 1 : jahre })); if (!r) return; if (r.ok) { melde(r.text); neu(); zu(); } else { setT(r.text); neu(); } };
  return <><h3>{d.eigener ? 'Vertrag verlängern' : d.leihe ? 'Leihe abschließen' : `Vertrag mit ${d.name}`}</h3>
    {d.einigung && !d.frei && <p>{d.verein} ist mit {geld(d.einigung.abloese)} {d.leihe ? 'Leihgebühr' : 'Ablöse'} einverstanden. Das gilt bis {zeige(d.einigung.bis)}.</p>}
    {f.absage ? <p className="warnung">{f.absage}</p> : <>{d.leihe ? <p>Du übernimmst das Gehalt von {geld(f.gehalt)} im Jahr.</p> : <><p>Der Berater fordert {geld(f.gehalt)} Gehalt im Jahr und {geld(f.handgeld)} Handgeld.</p>
      <div className="filter"><Betrag text="Gehalt im Jahr" wert={g} setze={setG} /><Betrag text="Handgeld" wert={h} setze={setH} /></div>
      <div className="feld">Laufzeit in Jahren<Wahl name="Laufzeit" wert={jahre} optionen={[1, 2, 3, 4, 5].map(n => [n, String(n)])} onWahl={setJahre} /></div></>}
      {t && <p className="warnung" role="status">{t}</p>}<div className="fuss"><button className="haupt" disabled={!(g > 0) || !(h >= 0)} onClick={los}>{d.eigener ? 'Verlängern' : 'Abschließen'}</button></div></>}</>;
}
function Eigener({ d, zu }: { d: V; zu: () => void }) {
  const { tu, neu, melde } = useApp(), [sicher, setSicher] = useState(false);
  return <><h3>Verkauf</h3><p>{d.liste ? 'Der Spieler steht auf der Transferliste. Interessenten melden sich mit einem Angebot.' : 'Auf der Transferliste melden sich Interessenten schneller, zahlen aber etwas weniger.'}</p>
    <div className="fuss"><button onClick={async () => { await tu(kern.transferliste(d.id, !d.liste)); neu(); }}>{d.liste ? 'Von der Transferliste nehmen' : 'Auf die Transferliste setzen'}</button>
      {sicher ? <button className="gefahr" onClick={async () => { if (await tu(kern.vertragAufloesen(d.id).then(() => true))) { melde(`Der Vertrag mit ${d.name} ist aufgelöst.`); zu(); } neu(); }}>Für {geld(d.abfindung)} auflösen</button> : <button onClick={() => setSicher(true)}>Vertrag auflösen</button>}</div></>;
}
