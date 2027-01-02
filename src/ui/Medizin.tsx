import { useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { kern } from './kern.ts';
import { Fenster, geld, Karte, useAnsicht, useApp, zeige } from './teile.tsx';

type M = NonNullable<ReturnType<Ansichten['medizin']>>; type Reha = M['verletzte'][number]; type Lage = M['kader'][number];
const FARBE = { niedrig: 'gut', normal: 'gut', erhöht: 'mittel', hoch: 'schwach', 'sehr hoch': 'schwach' } as const, tage = (n: number) => n === 1 ? '1 Tag' : `${n} Tage`;
const Balken = ({ r }: { r: Reha }) => <div className="stimmung"><span>{r.phase}</span><b>{r.stand} %</b><i role="img" aria-label={`${r.stand} von 100`}><em style={{ width: `${r.stand}%` }} /></i></div>;
const Befund = ({ r }: { r: Reha }) => <p>{r.art}{r.rueckfall && ', Rückfall'}. {r.klar ? `Die genaue Diagnose kommt am ${zeige(r.klar)}. Geschätzte Rückkehr: ${zeige(r.bis)}.` : `Rückkehr am ${zeige(r.bis)}, noch ${tage(r.tage)}.`}</p>;

/** Entscheidungen zu einem verletzten Spieler */
function Rehafenster({ r, verein, zu }: { r: Reha; verein: boolean; zu: () => void }) {
  const { tu, neu, melde, gehe } = useApp(), [sicher, setSicher] = useState(false), mach = async (p: Promise<unknown>, text: string) => { if (await tu(p.then(() => true))) { melde(text); setSicher(false); } neu(); };
  return <Fenster titel={r.name} zu={zu}><Befund r={r} /><Balken r={r} />
    {r.darf ? <><h3>Tempo der Reha</h3><div className="toene">{r.plaene.map(p => <button key={p.id} aria-pressed={p.id === r.plan} disabled={!!r.grund && p.id !== r.plan} onClick={() => p.id !== r.plan && mach(kern.reha(r.id, p.id), 'Der Plan steht.')}><b>{p.name}</b><small>{p.text}{!r.grund && ` Rückkehr am ${zeige(p.bis)}.`}</small></button>)}</div><p className="unter">{r.grund ?? 'Du kannst den Plan einmal ändern.'}</p>
      {verein && <><h3>Spezialist</h3>{r.spezialist.da ? <p>Ein Spezialist behandelt den Spieler.</p> : <><p>Verkürzt den Rest der Reha um ein Zehntel und senkt das Rückfallrisiko.</p><button disabled={!!r.spezialist.grund} onClick={() => mach(kern.spezialist(r.id), 'Der Spezialist übernimmt.')}>Für {geld(r.spezialist.kosten)} behandeln lassen</button>{r.spezialist.grund && <p className="unter">{r.spezialist.grund}</p>}</>}</>}
      {r.rueckkehr && <><h3>Vorzeitige Rückkehr</h3><p>Sofort einsatzbereit, aber mit wenig Fitness und deutlich höherem Rückfallrisiko.</p>{sicher ? <div className="leiste"><button className="haupt" onClick={async () => { await mach(kern.zurueckholen(r.id), 'Wieder im Kader.'); zu(); }}>Ja, zurückholen</button><button onClick={() => setSicher(false)}>Abbrechen</button></div> : <button onClick={() => setSicher(true)}>Jetzt zurückholen</button>}</>}</> : <p className="unter">{verein ? 'Darüber entscheidet der Trainer.' : 'Als Spieler bestimmst du nur über deine eigene Reha.'}</p>}
    <p className="aktion"><button onClick={() => gehe({ art: 'spieler', id: r.id })}>Zum Spieler</button></p></Fenster>;
}
const Nachwirkung = ({ a }: { a: NonNullable<Lage['alt']> }) => <>Anfällig bis {zeige(a.bis)} nach: {a.art}</>;
/** Training eines gesunden Spielers verringern */
function Schonfenster({ s, frei, zu }: { s: Lage; frei: number; zu: () => void }) {
  const { tu, neu, gehe } = useApp(); return <Fenster titel={s.name} zu={zu}><dl><dt>Fitness</dt><dd>{s.fit} %</dd><dt>Belastung</dt><dd>{s.last}</dd><dt>Verletzungsrisiko</dt><dd>{s.risiko}</dd></dl>{s.alt && <p><Nachwirkung a={s.alt} /></p>}
    {s.darf && <><h3>Weniger Training</h3><p>Der Spieler erholt sich schneller und verletzt sich seltener im Training. Dafür entwickelt er sich nur halb so schnell.</p><button className={s.geschont ? '' : 'haupt'} disabled={!s.geschont && frei < 1} onClick={async () => { await tu(kern.schonen(s.id, !s.geschont)); neu(); }}>{s.geschont ? 'Wieder normal trainieren' : 'Spieler schonen'}</button><p className="unter">Noch {frei} von 6 Plätzen frei.</p></>}
    <p className="aktion"><button onClick={() => gehe({ art: 'spieler', id: s.id })}>Zum Spieler</button></p></Fenster>;
}
export function Medizin() {
  const d = useAnsicht('medizin'), [offen, setOffen] = useState<string | null>(null), [alle, setAlle] = useState(false); if (!d) return null; const r = d.verletzte.find(x => x.id === offen), s = d.kader.find(x => x.id === offen), zu = () => setOffen(null), liste = alle ? d.kader : d.kader.slice(0, 8);
  return <><h1>Medizin</h1><p className="unter">Alle Verletzungen sind für das Spiel erfunden.</p><div className="raster">
    <Karte titel="Verletzte" eng>{d.verletzte.length ? <ul className="liste">{d.verletzte.map(x => <li key={x.id}><button onClick={() => setOffen(x.id)}><span><i className="pos">{x.pos}</i> {x.name}<small>{x.art}{x.rueckfall && ', Rückfall'}</small></span><small className="rechtsbuendig">{x.klar ? 'Diagnose offen' : x.phase}<br />bis {zeige(x.bis)}</small></button></li>)}</ul> : <p className="leer">Zurzeit ist niemand verletzt.</p>}</Karte>
    <Karte titel="Belastung und Risiko" eng><ul className="liste">{liste.map(x => <li key={x.id}><button onClick={() => setOffen(x.id)}><span><i className="pos">{x.pos}</i> {x.name}<small>{x.geschont ? 'Wird geschont' : x.alt ? <Nachwirkung a={x.alt} /> : `Fitness ${x.fit} %`}</small></span><small className="rechtsbuendig">Risiko <b className={`reaktion ${FARBE[x.risiko]}`}>{x.risiko}</b><br />Belastung {x.last}</small></button></li>)}</ul>{d.kader.length > 8 && <div className="rand"><button onClick={() => setAlle(!alle)}>{alle ? 'Weniger zeigen' : 'Alle zeigen'}</button></div>}<p className="unter rand">Viele Spiele, wenig Fitness und frische Verletzungen erhöhen das Risiko.</p></Karte>
    <Karte titel="Medizinische Abteilung"><dl>{d.stab.map(x => <Zeile key={x.rolle} n={x.rolle} w={x.name ? `${x.name} (${x.koennen})` : 'unbesetzt'} />)}<Zeile n="Ausstattung" w={`Stufe ${d.stufe} von 6`} /></dl><p className="unter">Gute Ärzte schätzen Ausfälle genauer und verkürzen sie. Gute Physiotherapeuten senken das Rückfallrisiko.</p></Karte>
    <Karte titel="Diese Saison"><dl><Zeile n="Verletzungen" w={`${d.faelle}`} /><Zeile n="Ausfalltage" w={`${d.tage}`} /><Zeile n="Rückfälle" w={`${d.rueckfaelle}`} /></dl></Karte>
  </div>{r && <Rehafenster r={r} verein={d.verein} zu={zu} />}{s && <Schonfenster s={s} frei={d.frei} zu={zu} />}</>;
}
const Zeile = ({ n, w }: { n: string; w: string }) => <><dt>{n}</dt><dd>{w}</dd></>;
/** Krankenakte auf der Seite des Spielers */
export function Medizinkarte({ m }: { m: NonNullable<ReturnType<Ansichten['spieler']>['medizin']> }) {
  const { gehe } = useApp(); return <Karte titel="Medizin">{m.reha ? <><Befund r={m.reha} /><Balken r={m.reha} /></> : m.risiko && <><dl><Zeile n="Belastung" w={m.risiko.last} /><Zeile n="Verletzungsrisiko" w={m.risiko.risiko} /></dl>{m.risiko.alt && <p><Nachwirkung a={m.risiko.alt} /></p>}</>}
    {m.akte.length > 0 && <><h3>Frühere Verletzungen</h3><ul className="liste">{m.akte.map(a => <li key={a.von}><div><span>{a.art}{a.rueckfall && ', Rückfall'}<small>{a.teil}, {zeige(a.von)}</small></span><small className="rechtsbuendig">{tage(a.tage)}</small></div></li>)}</ul></>}<button onClick={() => gehe({ art: 'medizin' })}>Zur medizinischen Abteilung</button></Karte>;
}
