import { useState } from 'react';
import type { Ansichten, Spielbild } from '../ansichten.ts';
import { REAKTIONEN, TOENE } from '../kern/ansprache.ts';
import type { Reaktion, Ton } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { Wert } from './Medien.tsx';
import { Fenster, Karte, useAnsicht, useApp, zeige } from './teile.tsx';
import { nachname } from './Taktik.tsx';

const TONE = Object.keys(TOENE) as Ton[], stufe = (n: number) => n >= 64 ? 'gut' : n >= 38 ? 'mittel' : 'schwach';
const vertraut = (n: number) => n >= 75 ? 'sehr hoch' : n >= 60 ? 'hoch' : n >= 42 ? 'normal' : n >= 25 ? 'niedrig' : 'sehr niedrig', laune = (n: number) => n >= 78 ? 'sehr gut' : n >= 65 ? 'gut' : n >= 50 ? 'gemischt' : 'schlecht';
const KLASSE: Record<Reaktion, string> = { zuendet: 'gut', gut: 'gut', nichts: '', verunsichert: 'schwach', sauer: 'schwach' };
type C = NonNullable<ReturnType<Ansichten['spieler']>['charakter']>;
const ZUEGE: [keyof C['werte'], string][] = [['ehrgeiz', 'Ehrgeiz'], ['treue', 'Vereinstreue'], ['temperament', 'Temperament'], ['teamgeist', 'Teamgeist'], ['nerven', 'Nerven'], ['fuehrung', 'Führung']];
export function Charakterkarte({ c }: { c: C }) {
  return <Karte titel="Charakter"><p><b>{c.name}</b><br />{c.text}</p>{!c.jung && <><ul className="attr">{ZUEGE.map(([k, n]) => <li key={k}><span>{n}</span><i><b className="st4" style={{ width: `${c.werte[k]}%` }} /></i><em>{c.werte[k]}</em></li>)}</ul><p className="unter">Für das Spiel erfunden, keine Aussage über die echte Person.</p></>}
    {c.vertrauen !== null && <p>Vertrauen in dich: {vertraut(c.vertrauen)}</p>}{c.neu !== null && <p>Eingewöhnung im Verein: {c.neu} %</p>}</Karte>;
}
/** Ansprache vor dem Anpfiff oder zur Halbzeit: erst zur Mannschaft, dazu bis zu zwei Einzelgespräche */
export function Ansprachefenster({ r, zu, mach }: { r: NonNullable<Spielbild['rede']>; zu: () => void; mach: (ton: Ton, wer: string | null) => Promise<boolean> }) {
  const [wer, setWer] = useState<string | null>(null), s = r.elf.find(m => m.id === wer), rede = async (ton: Ton) => { if (await mach(ton, wer)) setWer(null); };
  const Toene = ({ einzeln, jung }: { einzeln?: boolean; jung?: boolean }) => <div className="toene">{TONE.filter(t => !jung || t !== 'kritisieren').map(t => <button key={t} onClick={() => rede(t)}><b>{TOENE[t].name}</b><small>„{einzeln ? TOENE[t].einzeln : TOENE[t].satz}“</small></button>)}</div>;
  const gut = r.elf.filter(m => m.reaktion === 'gut' || m.reaktion === 'zuendet').length, schlecht = r.elf.filter(m => m.reaktion === 'sauer' || m.reaktion === 'verunsichert').length;
  return <Fenster titel={s ? s.name : r.wann === 'vor' ? 'Vor dem Anpfiff' : 'Halbzeit in der Kabine'} zu={zu}>{s ? <>
    <button className="zurueck" onClick={() => setWer(null)}>‹ Zur Mannschaft</button><p className="unter">{s.typ}, Vertrauen in dich: {vertraut(s.vertrauen)}{s.note !== null && `, Note bisher ${s.note.toFixed(1).replace('.', ',')}`}</p><Toene einzeln jung={s.jung} /></>
    : <><p>{r.hinweis}</p>{r.ton ? <p className="deine">{TOENE[r.ton].name}: „{TOENE[r.ton].satz}“ {gut ? `${gut} von ${r.elf.length} nehmen es gut auf` : 'Kaum jemand reagiert darauf'}{schlecht ? `, bei ${schlecht} kommt es schlecht an.` : '.'}</p> : <><h3>Zur Mannschaft</h3><Toene /><p className="unter">Du musst nichts sagen. Ohne Ansprache ändert sich nichts.</p></>}
      <h3>Einzelgespräche, noch {r.frei}</h3><ul className="liste">{r.elf.map(m => <li key={m.id}><button disabled={!r.frei || !!m.einzeln} onClick={() => setWer(m.id)}><span><i className="pos">{m.pos}</i> {m.name}{m.kapitaen && <i className="binde" title="Kapitän">C</i>}<small>{m.typ}{m.reaktion && <>, <i className={`reaktion ${KLASSE[m.reaktion]}`}>{REAKTIONEN[m.reaktion]}</i></>}{m.einzeln && <>, im Gespräch: <i className={`reaktion ${KLASSE[m.einzeln.reaktion]}`}>{REAKTIONEN[m.einzeln.reaktion]}</i></>}</small></span>{m.note !== null && <em>{m.note.toFixed(1).replace('.', ',')}</em>}</button></li>)}</ul></>}
  </Fenster>;
}
export function Kabine() {
  const d = useAnsicht('kabine'), { gehe, tu, neu } = useApp(), [waehlt, setWaehlt] = useState(false); if (!d) return null;
  const ort = (id: string) => d.plaetze.find(p => p.spieler?.id === id)!, x = (p: { y: number }) => p.y * 100, y = (p: { x: number }) => (1 - p.x) * 85 + 5, name = (id: string) => nachname(ort(id).spieler!.name), reihe = [...d.paare].sort((a, b) => b.wert - a.wert), Paar = ({ p }: { p: typeof reihe[0] }) => <li><div><span>{name(p.a)} und {name(p.b)}<small>{p.grund}</small></span><b className={`reaktion ${stufe(p.wert)}`}>{p.wert}</b></div></li>;
  return <><h1>Kabine</h1><p className="unter">Charaktere und Beziehungen sind für das Spiel erfunden.</p><div className="raster">
    <Karte titel="Mannschaft"><Wert name="Stimmung" n={d.stimmung} text={laune(d.stimmung)} />{d.darf && <Wert name="Vertrauen in dich" n={d.vertrauen} text={vertraut(d.vertrauen)} />}<Wert name="Zusammenspiel der Elf" n={d.chemie} text={d.chemie >= 60 ? 'stark' : d.chemie >= 42 ? 'normal' : 'schwach'} />
      <p>Kapitän: <b>{d.kapitaen ?? 'keiner'}</b></p>{d.darf && <button onClick={() => setWaehlt(true)}>Kapitän bestimmen</button>}<p className="unter">Ein starker Anführer trägt deine Ansprachen in die Mannschaft und hilft, Streit zu schlichten.</p></Karte>
    <Karte titel={`Zusammenspiel im ${d.formation}`}><div className="tafel chemie" role="img" aria-label={`Zusammenspiel der Startelf, ${d.chemie} von 100`}><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{d.paare.map(p => <line key={`${p.a}/${p.b}`} className={stufe(p.wert)} x1={x(ort(p.a))} y1={y(ort(p.a))} x2={x(ort(p.b))} y2={y(ort(p.b))} />)}</svg>{d.plaetze.map((p, i) => <span key={i} className="platz2" style={{ left: `${x(p)}%`, top: `${y(p) - 3.5}%` }}><b>{p.pos}</b><small>{p.spieler ? nachname(p.spieler.name) : 'frei'}</small></span>)}</div>
      <p className="legende"><i className="gut" />gut <i className="mittel" />normal <i className="schwach" />schwach</p></Karte>
    {reihe.length > 0 && <Karte titel="Paare" eng><ul className="liste">{reihe.slice(0, 4).map(p => <Paar key={`${p.a}/${p.b}`} p={p} />)}{reihe.slice(4).slice(-4).map(p => <Paar key={`${p.a}/${p.b}`} p={p} />)}</ul><p className="unter rand">Die stärksten und die schwächsten Verbindungen. Gemeinsame Spiele, passende Rollen und die Wellenlänge zählen.</p></Karte>}
    <Karte titel="Spieler" eng><ul className="liste">{d.spieler.map(s => <li key={s.id}><button onClick={() => gehe({ art: 'spieler', id: s.id })}><span><i className="pos">{s.pos}</i> {s.name}{s.kapitaen && <i className="binde" title="Kapitän">C</i>}<small>{s.typname}{s.neu !== null && `, eingewöhnt zu ${s.neu} %`}</small></span><small className="rechtsbuendig">Laune {laune(s.zufrieden)}{d.darf && <><br />Vertrauen {vertraut(s.vertrauen)}</>}</small></button></li>)}</ul></Karte>
    {d.darf && <Karte titel="Letzte Ansprachen" eng>{d.reden.length ? <ul className="liste">{d.reden.map((r, i) => <li key={i}><div><span>{TOENE[r.ton].name}{r.name ? `, ${r.name}` : ''}<small>{zeige(r.datum)} gegen {r.gegner}, {r.wann === 'vor' ? 'vor dem Anpfiff' : 'Halbzeit'}, Endstand {r.erg[0]}:{r.erg[1]}</small></span><small className="rechtsbuendig">{r.name ? (r.gut ? 'kam gut an' : r.schlecht ? 'kam schlecht an' : 'ohne Wirkung') : `${r.gut} gut, ${r.schlecht} schlecht`}</small></div></li>)}</ul> : <p className="leer">Im Live-Spiel kannst du vor dem Anpfiff und in der Halbzeit zur Mannschaft sprechen.</p>}</Karte>}
  </div>{waehlt && <Fenster titel="Kapitän bestimmen" zu={() => setWaehlt(false)}><ul className="liste">{d.spieler.map(s => <li key={s.id}><button aria-pressed={s.kapitaen} onClick={async () => { await tu(kern.kapitaen(s.id)); neu(); setWaehlt(false); }}><span><i className="pos">{s.pos}</i> {s.name}{s.gewaehlt && <i className="binde">C</i>}<small>{s.typname}</small></span></button></li>)}</ul></Fenster>}</>;
}
