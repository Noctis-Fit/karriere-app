/** Fußballgeschichte: Saisons, ewige Tabellen, Rekorde, Wahlen, Hall of Fame, Derbys, dazu Vereinschronik und Laufbahnen */
import { useState, type ReactNode } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { FLAGGE, geld, Karte, LAND, LigaWahl, useAnsicht, useApp, Wahl, Wappen, zeige, type Geschichtsteil } from './teile.tsx';

type P = { id: string; name: string; nat: string; seite: 'spieler' | 'legende' | null };
type V = { id: string; name: string; kurz: string; farbe: string };
type E = { saison: string; h: V; a: V; erg: [number, number] };
const komma = (l: string[]) => l.filter(Boolean).join(', ');
const Mensch = ({ p, flagge }: { p: P; flagge?: boolean }) => { const { gehe } = useApp(), f = flagge && FLAGGE[p.nat] ? `${FLAGGE[p.nat]} ` : ''; return p.seite ? <>{f}<button className="link" onClick={() => gehe({ art: p.seite!, id: p.id })}>{p.name}</button></> : <>{f}{p.name}</>; };
const Klub = ({ v, wappen = true }: { v: V; wappen?: boolean }) => { const { gehe } = useApp(); return <>{wappen && <Wappen v={v} />}{v.id ? <button className="link" onClick={() => gehe({ art: 'chronik', id: v.id })}>{v.name}</button> : v.name}</>; };
const Coach = ({ n }: { n: string }) => { const { gehe } = useApp(); return <button className="link" onClick={() => gehe({ art: 'trainerakte', id: n })}>{n}</button>; };
const Leer = ({ children }: { children: ReactNode }) => <p className="leer">{children}</p>;
const Spiel = ({ n, e, dazu }: { n?: string; e: E; dazu?: string }) => <li>{n && <b>{n}</b>}<span className="rekordspiel"><Klub v={e.h} wappen={false} /><strong>{e.erg[0]}:{e.erg[1]}</strong><Klub v={e.a} wappen={false} /></span><small>{komma([dazu ?? '', e.saison])}</small></li>;
type Zeile = NonNullable<ReturnType<Ansichten['rekorde']>['hier']>['tore'][number];
/** Rangliste von Spielern */
const Liste = ({ titel, l, was, ohneVerein }: { titel: string; l: Zeile[]; was: string; ohneVerein?: boolean }) => <Karte titel={titel} eng>{l.length ? <table className="tab"><thead><tr><th>Pl.</th><th className="name">Spieler</th><th>{was}</th></tr></thead><tbody>{l.map(z => <tr key={z.key}><td>{z.rang}</td><td className="name"><Mensch p={z.p} flagge /><small>{komma([ohneVerein ? '' : z.v.name, z.saison ?? ''])}</small></td><td><b>{z.wert.toLocaleString('de')}</b></td></tr>)}</tbody></table> : <Leer>Noch keine Einträge.</Leer>}</Karte>;
type Bund = { name: string; anzahl: number; saisons: string };
const Buendel = ({ l }: { l: Bund[] }) => <ul className="jobs">{l.map(t => <li key={t.name}><b>{t.anzahl > 1 && `${t.anzahl}× `}{t.name}</b><small>{t.saisons}</small></li>)}</ul>;
const Ruhm = ({ r }: { r: { saison: string; grund: string } }) => <section className="karte ruhm"><b>Hall of Fame</b><p>Aufgenommen nach der Saison {r.saison}. {r.grund}</p></section>;
const Zahlen = ({ l }: { l: [string, string | number][] }) => <div className="kennzahlen">{l.map(([n, x]) => <div key={n}><b>{typeof x === 'number' ? x.toLocaleString('de') : x}</b><small>{n}</small></div>)}</div>;

const TEILE: [Geschichtsteil, string][] = [['saisons', 'Saisons'], ['ewig', 'Ewige Tabelle'], ['rekorde', 'Rekorde'], ['wahlen', 'Auszeichnungen'], ['ruhm', 'Hall of Fame'], ['derbys', 'Derbys']];
export function Geschichte({ start, liga }: { start?: Geschichtsteil; liga?: string }) {
  const [teil, setTeil] = useState<Geschichtsteil>(start ?? 'saisons'), [wahl, setWahl] = useState(liga);
  return <><h1>Fußballgeschichte</h1><p className="unter">Hier steht, was in deiner Karriere passiert ist. Echte Rekorde aus der Zeit davor sind nicht enthalten.</p>
    <Wahl name="Bereich" wert={teil} optionen={TEILE} onWahl={setTeil} />
    <div className="geschichte">{teil === 'saisons' ? <Saisons liga={wahl} onLiga={setWahl} /> : teil === 'ewig' ? <Ewig liga={wahl} onLiga={setWahl} /> : teil === 'rekorde' ? <Rekorde liga={wahl} onLiga={setWahl} /> : teil === 'wahlen' ? <Wahlen /> : teil === 'ruhm' ? <Ruhmeshalle /> : <Derbys />}</div></>;
}
interface Auswahl { liga?: string; onLiga: (id: string) => void }
function Saisons({ liga, onLiga }: Auswahl) {
  const [saison, setSaison] = useState<number>(), d = useAnsicht('geschichtssaison', { saison, liga }), { gehe } = useApp(); if (!d) return null;
  if (d.leer) return <Karte><Leer>Die Geschichte beginnt mit der Saison {d.beginn}. Die ersten Einträge kommen am 1. Juli danach.</Leer></Karte>;
  const wahl = (n: string, l: typeof d.ballon, dazu: ReactNode) => <Karte titel={n} eng><table className="tab"><tbody>{l.map((x, i) => <tr key={x.p.id}><td>{i + 1}</td><td className="name"><Mensch p={x.p} flagge /><small>{x.v.name}</small></td><td>{x.punkte}</td></tr>)}</tbody></table>{dazu}</Karte>;
  return <><div className="saisonwahl"><button aria-label="Vorherige Saison" disabled={d.vor === null} onClick={() => setSaison(d.vor!)}>‹</button><h2>Saison {d.name}</h2><button aria-label="Nächste Saison" disabled={d.nach === null} onClick={() => setSaison(d.nach!)}>›</button></div>
    <LigaWahl ligen={d.ligen} wert={d.liga} onWahl={onLiga} />
    <div className="raster">
      <Karte titel={d.ligaName}>{d.meister ? <dl><dt>Meister</dt><dd><Klub v={d.meister.v} />{d.meister.punkte !== null && <small> {d.meister.punkte} Punkte</small>}</dd>{d.meister.trainer && <><dt>Meistertrainer</dt><dd><Coach n={d.meister.trainer} /></dd></>}
        {d.ehrungen?.spieler && <><dt>Spieler der Saison</dt><dd><Mensch p={d.ehrungen.spieler} /></dd></>}{d.ehrungen?.trainer && <><dt>Trainer der Saison</dt><dd><Coach n={d.ehrungen.trainer} /></dd></>}{d.ehrungen?.talent && <><dt>Talent der Saison</dt><dd><Mensch p={d.ehrungen.talent} /></dd></>}{d.ehrungen?.jaeger && <><dt>Torschützenkönig</dt><dd><Mensch p={d.ehrungen.jaeger} /><small> {d.ehrungen.jaeger.tore} Tore</small></dd></>}</dl> : <Leer>Diese Liga gab es in der Saison noch nicht.</Leer>}</Karte>
      {d.elf.length > 0 && <Karte titel="Elf der Saison"><ol className="elfliste">{d.elf.map((p, i) => <li key={p.id}><i className="pos">{d.elf[i].platz}</i> <Mensch p={p} /></li>)}</ol></Karte>}
      {d.mannschaft.length > 0 && <Karte titel="Die Meistermannschaft"><p className="namen">{d.mannschaft.map((p, i) => <span key={p.id}><Mensch p={p} />{i < d.mannschaft.length - 1 && ', '}</span>)}</p></Karte>}
      {d.ballon.length > 0 && wahl('Ballon d’Or', d.ballon, d.welttalent && <p className="unter innen">Bestes Talent der Welt: <Mensch p={d.welttalent} /></p>)}
      {d.weltfussballer.length > 0 && wahl('Weltfußballer', d.weltfussballer, d.welttrainer && <p className="unter innen">Welttrainer: <Coach n={d.welttrainer} /></p>)}
      {d.wahlOffen && <Karte titel="Noch offen"><p>Der Ballon d’Or wird am 26. Oktober vergeben, der Weltfußballer am 15. Dezember.</p></Karte>}
      {d.pokale.length > 0 && <Karte titel="Pokalsieger" eng><ul className="jobs">{d.pokale.map(p => <li key={p.name}><b>{p.name}</b><small><Klub v={p.v} />{p.trainer && <> mit <Coach n={p.trainer} /></>}</small></li>)}</ul></Karte>}
      <Karte titel="Meister der Länder" eng><ul className="jobs">{d.laender.map(l => <li key={l.id}><b>{FLAGGE[l.land] ? `${FLAGGE[l.land]} ` : ''}{LAND[l.land] ?? l.land}</b><small><Klub v={l.v} /> {l.liga}</small></li>)}</ul></Karte>
      {d.ueberraschung.length > 0 && <Karte titel="Überraschungsmeister" eng><ul className="jobs">{d.ueberraschung.map(x => <li key={x.v.id}><b><Klub v={x.v} /></b><small>{x.liga}. Der Kader war nur der {x.rang}.-stärkste der Liga.</small></li>)}</ul></Karte>}
    </div><p className="hinweis"><button className="link" onClick={() => gehe({ art: 'archiv' })}>Alle eigenen Saisons im Überblick</button></p></>;
}
function Ewig({ liga, onLiga }: Auswahl) {
  const d = useAnsicht('ewigeTabelle', { liga }); if (!d) return null;
  return <><LigaWahl ligen={d.ligen} wert={d.id} onWahl={onLiga} />
    <div className="liga">{!d.pokal && <Karte titel="Ewige Tabelle" eng>{d.tabelle.length ? <><table className="tab gross umbruch"><thead><tr><th>Pl.</th><th className="name">Verein</th><th>Jahre</th><th>Sp.</th><th className="weit">S</th><th className="weit">U</th><th className="weit">N</th><th className="weit">Tore</th><th>Titel</th><th>Pkt.</th></tr></thead><tbody>{d.tabelle.map(z => <tr key={z.v.id} className={`${z.ich ? 'ich' : ''}${z.da ? '' : ' blass'}`}><td>{z.platz}</td><td className="name"><Klub v={z.v} /></td><td>{z.saisons}</td><td>{z.sp}</td><td className="weit">{z.s}</td><td className="weit">{z.u}</td><td className="weit">{z.n}</td><td className="weit">{z.tore}:{z.gegen}</td><td>{z.meister || '–'}</td><td><b>{z.punkte}</b></td></tr>)}</tbody></table><p className="unter innen">Blasse Vereine spielen heute in einer anderen Liga.</p></> : <Leer>Die ewige Tabelle beginnt nach der ersten Saison.</Leer>}</Karte>}
      <div>{d.rekordsieger.length > 0 && <Karte titel={d.pokal ? 'Rekordsieger' : 'Rekordmeister'} eng><table className="tab"><tbody>{d.rekordsieger.map(x => <tr key={x.v.id}><td className="name"><Klub v={x.v} /></td><td><b>{x.n}</b></td></tr>)}</tbody></table></Karte>}
        <Karte titel={d.pokal ? 'Alle Sieger' : 'Alle Meister'} eng>{d.sieger.length ? <table className="tab"><tbody>{d.sieger.map(x => <tr key={x.saison}><td>{x.saison}</td><td className="name"><Klub v={x.v} />{x.trainer && <small>Trainer: <Coach n={x.trainer} /></small>}</td></tr>)}</tbody></table> : <Leer>Noch gibt es keinen Sieger.</Leer>}</Karte></div></div></>;
}
function Rekorde({ liga, onLiga }: Auswahl) {
  const [welt, setWelt] = useState(!liga), d = useAnsicht('rekorde', { liga: welt ? 'welt' : liga }), { gehe } = useApp(); if (!d) return null; const r = d.hier, x = d.welt, meine = liga ?? d.ligen[0].id;
  type R = NonNullable<typeof r>['punkte']; const Best = ({ n, r, einheit }: { n: string; r: R; einheit: string }) => r && <li><b>{n}: {r.wert} {einheit}</b><small><Klub v={r.v} wappen={false} />, {r.saison}{r.spiele ? ` (${r.spiele} Spiele)` : ''}</small></li>;
  return <><Wahl name="Umfang" wert={welt ? 'welt' : 'liga'} optionen={[['welt', 'Ganze Fußballwelt'], ['liga', 'Ein Wettbewerb']]} onWahl={w => { setWelt(w === 'welt'); if (w === 'liga' && !liga) onLiga(meine); }} />
    {!welt && <LigaWahl ligen={d.ligen} wert={meine} onWahl={onLiga} />}
    {d.spaeter && <p className="hinweis">Spiele, Derbys und Trainerbilanzen zählen erst ab {d.spaeter}. Aus den Jahren davor sind nur die Werte von Spielern bekannt, die noch aktiv sind.</p>}
    {!d.saisons ? <Karte><Leer>Die ersten Rekorde stehen nach dieser Saison fest.</Leer></Karte> : <div className="raster">
      {r && <><Karte titel="Mannschaften" eng><ul className="jobs"><Best n="Meiste Punkte" r={r.punkte} einheit="Punkte" /><Best n="Wenigste Punkte" r={r.wenigste} einheit={r.wenigste?.wert === 1 ? 'Punkt' : 'Punkte'} /><Best n="Meiste Tore" r={r.angriff} einheit="Tore" /><Best n="Wenigste Gegentore" r={r.abwehr} einheit="Gegentore" /><Best n="Längste Serie ohne Niederlage" r={r.serie} einheit="Spiele" />{r.sieg && <Spiel n="Höchster Sieg" e={r.sieg} />}{r.torreich && <Spiel n="Meiste Tore in einem Spiel" e={r.torreich} />}</ul></Karte>
        {(r.jaeger.length > 0 || r.tore.length > 0 || r.spiele.length > 0) && <><Liste titel="Meiste Tore in einer Saison" l={r.jaeger} was="Tore" /><Liste titel="Rekordtorschützen" l={r.tore} was="Tore" /><Liste titel="Rekordspieler" l={r.spiele} was="Spiele" /><Liste titel="Meiste Vorlagen" l={r.vorlagen} was="Vorl." /></>}</>}
      {!welt && !r && <Karte><Leer>Zu diesem Wettbewerb gibt es noch keine Rekorde.</Leer></Karte>}
      {x && <><Liste titel="Meiste Tore" l={x.tore} was="Tore" /><Liste titel="Meiste Spiele" l={x.spiele} was="Spiele" /><Liste titel="Meiste Vorlagen" l={x.vorlagen} was="Vorl." /><Liste titel="Meiste große Titel" l={x.titel} was="Titel" />
        {([['Trainer mit den meisten Siegen', x.trainerSiege, 's', 'Siege'], ['Trainer mit den meisten Titeln', x.trainerTitel, 'titel', 'Titel']] as const).map(([n, l, k, w]) => <Karte key={n} titel={n} eng>{l.length ? <table className="tab"><thead><tr><th>Pl.</th><th className="name">Trainer</th><th>Sp.</th><th>{w}</th></tr></thead><tbody>{l.map(t => <tr key={t.name}><td>{l.findIndex(y => y[k] === t[k]) + 1}</td><td className="name"><Coach n={t.name} /><small>{t.verein.name}{t.imAmt ? '' : ' (zuletzt)'}</small></td><td>{t.sp}</td><td><b>{t[k]}</b></td></tr>)}</tbody></table> : <Leer>Noch keine Einträge.</Leer>}</Karte>)}
        <Karte titel="Teuerste Transfers" eng>{x.transfers.length ? <table className="tab"><tbody>{x.transfers.map((t, i) => <tr key={i}><td>{i + 1}</td><td className="name"><Mensch p={t.p} flagge /><small>{t.von.name} zu {t.nach.name}, {t.saison}</small></td><td className="eineZeile"><b>{geld(t.abloese)}</b></td></tr>)}</tbody></table> : <Leer>Noch keine Einträge.</Leer>}</Karte>
        <Karte titel="Größte Überraschungen" eng>{x.sensationen.length ? <ul className="jobs">{x.sensationen.map((s, i) => <Spiel key={i} e={s} dazu={`${s.wo}${s.elfer ? `, Elfmeterschießen ${s.elfer[0]}:${s.elfer[1]}` : ''}`} />)}</ul> : <Leer>Noch keine Einträge.</Leer>}</Karte></>}
    </div>}<p className="hinweis">Gezählt wird am Ende jeder Saison. Große Titel sind Meisterschaften einer ersten Liga und Pokale ohne Superpokale. <button className="link" onClick={() => gehe({ art: 'ehemalige' })}>Ehemalige Spieler</button></p></>;
}
function Wahlen() {
  const d = useAnsicht('wahlen'); if (!d) return null;
  return <>{d.wahl && <Karte titel={`Anwärter auf den Ballon d’Or ${d.wahl.saison}`}><p className="namen">{d.wahl.spieler.map((x, i) => <span key={x.p.id}><Mensch p={x.p} /> <small>({x.v.name})</small>{i < d.wahl!.spieler.length - 1 && ', '}</span>)}</p><p className="unter">Die Wahl ist am 26. Oktober. Der Weltfußballer folgt am 15. Dezember.</p></Karte>}
    <div className="raster">{d.saisons.length ? d.saisons.map(s => <Karte key={s.saison} titel={`Saison ${s.name}`}><dl>{s.ballon && <><dt>Ballon d’Or</dt><dd><Mensch p={s.ballon.p} /> <small>{s.ballon.v.name}</small></dd></>}{s.weltfussballer && <><dt>Weltfußballer</dt><dd><Mensch p={s.weltfussballer.p} /> <small>{s.weltfussballer.v.name}</small></dd></>}{s.talent && <><dt>Welttalent</dt><dd><Mensch p={s.talent} /></dd></>}{s.trainer && <><dt>Welttrainer</dt><dd><Coach n={s.trainer} /></dd></>}{s.liga?.spieler && <><dt>Spieler der Saison, {d.liga}</dt><dd><Mensch p={s.liga.spieler} /></dd></>}{s.liga?.trainer && <><dt>Trainer der Saison, {d.liga}</dt><dd><Coach n={s.liga.trainer} /></dd></>}</dl></Karte>) : <Karte><Leer>Die ersten Auszeichnungen gibt es am Ende der Saison.</Leer></Karte>}</div></>;
}
function Ruhmeshalle() {
  const d = useAnsicht('ruhmeshalle'), { gehe } = useApp(); if (!d) return null;
  return <Karte eng>{d.length ? <ul className="jobs">{d.map(r => <li key={`${r.art}/${r.id}`} className={r.ich ? 'ich' : ''}><b>{FLAGGE[r.nat] ? `${FLAGGE[r.nat]} ` : ''}{r.offen ? <button className="link" onClick={() => gehe({ art: r.art === 'spieler' ? 'legende' : 'trainerakte', id: r.id })}>{r.name}</button> : r.name}</b><small>{r.art === 'trainer' ? 'Trainer' : 'Spieler'}, aufgenommen {r.saison}</small><small>{r.grund}</small></li>)}</ul> : <Leer>Hier stehen später die Legenden deiner Fußballwelt. Spieler kommen nach dem Karriereende hinein, Trainer nach vielen großen Titeln.</Leer>}</Karte>;
}
type Derby = NonNullable<ReturnType<Ansichten['derbys']>>[number];
const Derbykarte = ({ d }: { d: Derby }) => <Karte><div className="derby"><span><Wappen v={d.a} /><Klub v={d.a} wappen={false} /></span><b>{d.siegeA}<small> S </small>{d.unentschieden}<small> U </small>{d.siegeB}<small> S</small></b><span><Wappen v={d.b} /><Klub v={d.b} wappen={false} /></span></div><p className="unter">{d.spiele} {d.spiele === 1 ? 'Spiel' : 'Spiele'}, {d.toreA}:{d.toreB} Tore.{d.hoch && ` Höchster Sieg: ${d.hoch.h.name} gegen ${d.hoch.a.name} ${d.hoch.erg.join(':')} (${d.hoch.saison}).`}</p><details><summary>Letzte Spiele</summary><ul className="jobs">{d.letzte.map((e, i) => <Spiel key={i} e={e} />)}</ul></details></Karte>;
function Derbys() { const d = useAnsicht('derbys'); if (!d) return null; return d.length ? <div className="raster">{d.slice(0, 60).map(x => <Derbykarte key={x.id} d={x} />)}</div> : <Karte><Leer>Derbybilanzen gibt es nach der ersten Saison.</Leer></Karte>; }

/* ---------- Verein, Spieler, Trainer ---------- */
export function Vereinschronik({ id }: { id: string }) {
  const d = useAnsicht('vereinschronik', id), { gehe } = useApp(); if (!d) return null; const jahr = (t: { von: string; bis?: string }) => `${zeige(t.von)} bis ${t.bis ? zeige(t.bis) : 'heute'}`;
  return <><h1><Wappen v={d.verein} gross /> {d.verein.name}</h1><p className="unter">Vereinschronik{d.seit && ` seit ${d.seit}`}. <button className="link" onClick={() => gehe({ art: 'verein', id })}>Zum Kader</button></p>
    {!d.saisons.length ? <Karte><Leer>Die Chronik beginnt nach der ersten Saison.</Leer></Karte> : <div className="raster">
      <Karte titel="Titel" eng>{d.titel.length ? <Buendel l={d.titel} /> : <Leer>Noch kein Titel seit Beginn der Karriere.</Leer>}</Karte>
      <Karte titel="Saisons" eng><table className="tab"><thead><tr><th>Saison</th><th className="name">Liga</th><th>Platz</th><th>Pkt.</th></tr></thead><tbody>{d.saisons.map(s => <tr key={s.saison}><td>{s.saison}</td><td className="name">{s.liga}{s.titel.map(t => <small key={t} className="gold">{t}</small>)}</td><td><b>{s.platz}</b></td><td>{s.punkte}</td></tr>)}</tbody></table></Karte>
      {(d.sieg || d.pleite || d.kauf || d.verkauf) && <Karte titel="Rekorde" eng><ul className="jobs">{d.sieg && <Spiel n="Höchster Sieg" e={d.sieg} />}{d.pleite && <Spiel n="Höchste Niederlage" e={d.pleite} />}{d.kauf && <li><b>Teuerster Zugang: {geld(d.kauf.summe)}</b><small><Mensch p={d.kauf.p} /> von {d.kauf.v.name}, {d.kauf.saison}</small></li>}{d.verkauf && <li><b>Teuerster Abgang: {geld(d.verkauf.summe)}</b><small><Mensch p={d.verkauf.p} /> zu {d.verkauf.v.name}, {d.verkauf.saison}</small></li>}</ul></Karte>}
      {d.spiele.length > 0 && <Liste titel="Rekordspieler" l={d.spiele} was="Spiele" ohneVerein />}{d.tore.length > 0 && <Liste titel="Rekordtorschützen" l={d.tore} was="Tore" ohneVerein />}
      {d.trainer.length > 0 && <Karte titel="Trainer" eng><ul className="jobs">{d.trainer.map(t => <li key={t.name + t.von}><b><Coach n={t.name} /></b><small>{jahr(t)}. {t.sp} Spiele: {t.s} Siege, {t.u} Unentschieden, {t.n} Niederlagen.</small></li>)}</ul></Karte>}
      {d.derbys.map(x => <Derbykarte key={x.id} d={x} />)}</div>}</>;
}
/** Titel und Auszeichnungen auf der Spielerseite. Ohne Eintrag erscheint nichts. */
export function Ehren({ id }: { id: string }) { const d = useAnsicht('ehren', id); return d && d.titel.length + d.orden.length > 0 ? <Karte titel="Titel und Auszeichnungen" eng><Buendel l={[...d.orden, ...d.titel]} /></Karte> : null; }
export function Legende({ id }: { id: string }) {
  const d = useAnsicht('legende', id); if (!d) return null;
  return <><h1>{d.name}</h1><p className="unter">{FLAGGE[d.nat] ? `${FLAGGE[d.nat]} ` : ''}{komma([d.pos ?? '', `beste Stärke ${d.ruf}`, `Karriereende ${zeige(d.ende)}`])}</p>{d.ruhm && <Ruhm r={d.ruhm} />}
    <Zahlen l={[['Spiele', d.spiele], ['Tore', d.tore], ['Vorlagen', d.vorlagen]]} />
    <div className="raster"><Karte titel="Stationen" eng><table className="tab"><thead><tr><th className="name">Verein</th><th>Sp.</th><th>Tore</th><th>Vorl.</th></tr></thead><tbody>{d.stationen.map((s, i) => <tr key={i}><td className="name"><Klub v={s.v} /><small>{komma([s.zeit, s.liga])}</small></td><td>{s.sp}</td><td>{s.tore}</td><td>{s.vor}</td></tr>)}</tbody></table></Karte>
      {d.orden.length > 0 && <Karte titel="Auszeichnungen" eng><Buendel l={d.orden} /></Karte>}<Karte titel="Titel" eng>{d.titel.length ? <Buendel l={d.titel} /> : <Leer>Kein Titel seit Beginn deiner Karriere.</Leer>}</Karte></div>
    <p className="hinweis">Gezählt werden Spiele, Tore und Titel seit Beginn deiner Karriere, nicht die echten Werte davor.</p></>;
}
export function Trainerakte({ name }: { name: string }) {
  const d = useAnsicht('trainerakte', name); if (!d) return <><h1>{name}</h1><Karte><Leer>Zu diesem Trainer gibt es noch keine Bilanz.</Leer></Karte></>;
  return <><h1>{d.name}</h1><p className="unter">Trainer. Bilanz seit Beginn deiner Karriere.</p>{d.ruhm && <Ruhm r={d.ruhm} />}{d.mehrere && <p className="hinweis">Mehrere Trainer tragen diesen Namen. Die Bilanz zählt deshalb nicht für Rekorde.</p>}
    <Zahlen l={[['Spiele', d.sp], ['Siege', d.s], ['Unentschieden', d.u], ['Niederlagen', d.n], ['Siegquote', d.sp ? `${Math.round(d.s / d.sp * 100)} %` : '–']]} />
    <div className="raster"><Karte titel="Stationen" eng><ul className="jobs">{d.stationen.map(s => <li key={s.v.name + s.von}><b><Klub v={s.v} /></b><small>{zeige(s.von)} bis {s.bis ? zeige(s.bis) : 'heute'}. {s.sp} Spiele: {s.s} Siege, {s.u} Unentschieden, {s.n} Niederlagen.</small></li>)}</ul></Karte>
      {d.orden.length > 0 && <Karte titel="Auszeichnungen" eng><Buendel l={d.orden} /></Karte>}<Karte titel="Titel" eng>{d.titel.length ? <Buendel l={d.titel} /> : <Leer>Noch kein Titel.</Leer>}</Karte></div></>;
}
