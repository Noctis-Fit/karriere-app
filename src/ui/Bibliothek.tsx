/** Taktikbibliothek: gespeicherte Taktiken mit Varianten, eigene Formationen. Taktikseite und Live-Spiel benutzen dieselben Bausteine. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Variante } from '../kern/bibliothek.ts';
import { eigene, FORMATIONEN, formationsKennung, formationsMaengel, formationsname, NAMENSLAENGE, positionenAn, RAND, reihen, saubererName, type Platz } from '../kern/formationen.ts';
import { ideenname, TAKTIKEN, VORGABEN } from '../kern/taktiken.ts';
import type { Sitzung } from '../sitzung.ts';
import { kern } from './kern.ts';
import { Fenster, Karte, useApp, Wahl } from './teile.tsx';

type Stand = Awaited<ReturnType<Sitzung['bibliothek']>>;
/** `stempel`: Ändert er sich, wird neu gelesen. Ohne `an` (wer nichts aufstellt) bleibt die Bibliothek zu. */
export function useBibliothek(stempel: unknown, an = true): [Stand | null, () => Promise<void>] {
  const { tu } = useApp(), [b, setB] = useState<Stand | null>(null), da = useRef(true);
  const lies = useCallback(async () => { if (!an) return; const x = await tu(kern.bibliothek()); if (x && da.current) setB(x); }, [tu, an]);
  useEffect(() => { da.current = true; void lies(); return () => { da.current = false; }; }, [lies, stempel]); return [b, lies];
}
const PRESS = { [-1]: 'steht tief', 0: '', 1: 'presst hoch' }, RICHTUNG = { [-1]: 'defensiv', 0: '', 1: 'offensiv' };
const kurztext = (v: Variante) => [formationsname(v.formation), ideenname(v.stil) + (v.vorgaben ? ' (angepasst)' : ''), RICHTUNG[v.ausrichtung], PRESS[v.pressing], v.elf && 'mit Startelf'].filter(Boolean).join(', ');

/** Auswahl der Formation, eigene stehen in einer eigenen Gruppe. */
export function Formationsliste({ wert, feste, eigen, aus, onWahl }: { wert: string; feste: string[]; eigen: string[]; aus?: boolean; onWahl: (f: string) => void }) {
  const l = eigene(wert) && !eigen.includes(wert) ? [...eigen, wert] : eigen;
  return <select disabled={aus} value={wert} onChange={e => onWahl(e.target.value)}>{l.length ? <><optgroup label="Eigene">{l.map(f => <option key={f} value={f}>{formationsname(f)}</option>)}</optgroup><optgroup label="Bekannte">{feste.map(f => <option key={f}>{f}</option>)}</optgroup></> : feste.map(f => <option key={f}>{f}</option>)}</select>;
}

const klemme = (n: number, [a, b]: readonly [number, number]) => Math.round(Math.max(a, Math.min(b, n)) * 100) / 100;
/** Formation auf dem Spielfeld zusammenstellen: Punkte ziehen oder mit den Pfeiltasten verschieben. */
export function Formationsbau({ start, statt, zu, fertig, loesche }: { loesche?: () => void; start: string; /** Diese eigene Formation wird ersetzt */ statt?: string; zu: () => void; fertig: (f: string) => Promise<unknown> }) {
  const { tu } = useApp(), [l, setL] = useState<Platz[]>(() => (FORMATIONEN[start] ?? FORMATIONEN['4-3-3']).map(p => ({ ...p }))), [nr, setNr] = useState<number | null>(null), [name, setName] = useState(statt ? formationsname(statt) : '');
  const feld = useRef<HTMLDivElement>(null), zug = useRef<{ x: number; y: number; px: number; py: number } | null>(null), m = formationsMaengel(l), p = nr === null ? null : l[nr], wahl = p ? positionenAn(p.x, p.y) : [];
  const setze = (i: number, x: number, y: number) => setL(a => a.map((q, n) => { if (n !== i) return q; const nx = klemme(x, RAND.x), roh = klemme(y, RAND.y), ny = Math.abs(roh - 0.5) < 0.02 ? 0.5 : roh, da = positionenAn(nx, ny); return { x: nx, y: ny, pos: da.includes(q.pos) ? q.pos : da[0] }; }));
  const speichere = async () => { const f = formationsKennung(name, l); if ((await tu(kern.formationMerken(f, statt).then(() => true)))) { await fertig(f); zu(); } };
  return <Fenster titel={statt ? 'Formation bearbeiten' : 'Eigene Formation'} zu={zu}>
    <p className="unter">Ziehe die Spieler an ihren Platz. Die Position ergibt sich aus dem Ort.</p>
    <div className="tafel bau" ref={feld}>{l.map((q, i) => <button key={i} type="button" disabled={q.pos === 'TW'} aria-pressed={nr === i} aria-label={`${q.pos}, Platz ${i + 1}`} className={`platz2${nr === i ? ' an' : ''}`} style={{ left: `${q.y * 100}%`, top: `${(1 - q.x) * 85 + 1.5}%` }}
      onPointerDown={e => { if (q.pos === 'TW') return; e.currentTarget.setPointerCapture(e.pointerId); setNr(i); zug.current = { x: q.x, y: q.y, px: e.clientX, py: e.clientY }; }}
      onPointerMove={e => { const z = zug.current, r = feld.current?.getBoundingClientRect(); if (!z || !r || nr !== i) return; setze(i, z.x - (e.clientY - z.py) / r.height / 0.85, z.y + (e.clientX - z.px) / r.width); }}
      onPointerUp={() => { zug.current = null; }} onPointerCancel={() => { zug.current = null; }}
      onFocus={() => q.pos !== 'TW' && setNr(i)} onKeyDown={e => { const d = ({ ArrowUp: [0.02, 0], ArrowDown: [-0.02, 0], ArrowLeft: [0, -0.02], ArrowRight: [0, 0.02] } as Record<string, number[]>)[e.key]; if (!d) return; e.preventDefault(); setze(i, q.x + d[0], q.y + d[1]); }}><b>{q.pos}</b></button>)}</div>
    <div className="regler bauleiste">
      <div className="feld">Position{p && wahl.length > 1 ? <Wahl name="Position" wert={p.pos} optionen={wahl.map(x => [x, x])} onWahl={x => setL(a => a.map((q, n) => n === nr ? { ...q, pos: x } : q))} /> : <span>{p ? `${p.pos}, an diesem Ort die einzige Möglichkeit` : 'Tippe auf einen Spieler.'}</span>}</div>
      <label className="feld">Name<input value={name} maxLength={NAMENSLAENGE} placeholder={`Eigenes ${reihen(l)}`} onChange={e => setName(e.target.value)} /></label>
      <label className="feld">Ausgangspunkt<select value="" onChange={e => { setNr(null); setL(FORMATIONEN[e.target.value].map(q => ({ ...q }))); }}><option value="" disabled>Bekannte Formation laden</option>{Object.keys(FORMATIONEN).map(f => <option key={f}>{f}</option>)}</select></label>
      {m.length > 0 && <p className="warnung" role="status">{m.join(' ')}</p>}
      <button className="haupt" disabled={m.length > 0} onClick={speichere}>Speichern und benutzen</button>{loesche && <Loeschen text="Formation löschen" onOk={loesche} />}</div>
  </Fenster>;
}

type Offen = { art: 'neu' } | { art: 'variante'; id: number } | { art: 'eintrag'; id: number } | { art: 'bearbeiten'; id: number; nr: number };
/** Reiter „Gespeichert“ auf der Taktikseite */
export function Bibliothek({ b, lies, formation, mach }: { b: Stand | null; lies: () => Promise<void>; /** Formation der jetzigen Taktik */ formation: string; /** Führt eine Änderung an der Taktik aus und erneuert die Seite */ mach: (p: Promise<unknown>) => Promise<void> }) {
  const { tu, melde } = useApp(), [auf, setAuf] = useState<Offen | null>(null), [bau, setBau] = useState<{ start: string; statt?: string } | null>(null); if (!b) return null;
  const e = auf && 'id' in auf ? b.eintraege.find(x => x.id === auf.id) : undefined, v = auf?.art === 'bearbeiten' ? e?.varianten[auf.nr] : undefined, zu = () => setAuf(null);
  const tue = async (p: Promise<unknown>, text: string) => { const ok = await tu(p.then(() => true)); await lies(); if (ok) { zu(); melde(text); } };
  const nimm = async (id: number, nr: number, name: string) => { const f = await tu(kern.taktikAnwenden(id, nr)); if (!f) return; await mach(Promise.resolve()); melde(f.length ? `„${name}“ gilt jetzt. Ersetzt: ${f.join(', ')}.` : `„${name}“ gilt jetzt.`); };
  return <div className="taktik bibliothek"><div>
      <Karte titel="Jetzige Taktik"><p className="unter">Speichere, was du eingestellt hast. Gespeicherte Taktiken stehen dir in jeder Karriere zur Verfügung und lassen sich auch während eines Spiels abrufen.</p><button className="haupt breitknopf" onClick={() => setAuf({ art: 'neu' })}>Jetzige Taktik speichern</button></Karte>
      <Karte titel="Eigene Formationen" eng>{b.formationen.length > 0 && <ul className="liste">{b.formationen.map(f => <li key={f}><button onClick={() => setBau({ start: f, statt: f })}><span>{formationsname(f)}<small>{reihen(FORMATIONEN[f] ?? [])}</small></span><em>Bearbeiten</em></button></li>)}</ul>}
        <div className="innen leiste"><button onClick={() => setBau({ start: formation })}>Formation bauen</button></div></Karte></div>
    <div>{b.eintraege.length === 0 && <Karte titel="Noch nichts gespeichert"><p className="unter">Zu jeder Taktik kannst du später Varianten anlegen, zum Beispiel für Führung, Rückstand oder starke Gegner.</p></Karte>}
      {[...b.eintraege].reverse().map(x => <Karte key={x.id} titel={x.name} rechts={<button className="leise" aria-label={`${x.name} verwalten`} onClick={() => setAuf({ art: 'eintrag', id: x.id })}>Verwalten</button>} eng>
        <ul className="varianten">{x.varianten.map((y, nr) => { const jetzt = b.jetzt?.eintrag === x.id && b.jetzt.nr === nr; return <li key={nr}><button className="link" onClick={() => setAuf({ art: 'bearbeiten', id: x.id, nr })}><b>{y.name}</b><small>{kurztext(y)}</small></button>{jetzt ? <em>Aktiv</em> : <button onClick={() => nimm(x.id, nr, x.varianten.length > 1 ? `${x.name}: ${y.name}` : x.name)}>Übernehmen</button>}</li>; })}</ul>
        <div className="innen leiste"><button className="leise" onClick={() => setAuf({ art: 'variante', id: x.id })}>Jetzige Taktik als Variante</button></div></Karte>)}</div>
    {auf?.art === 'neu' && <Speichern titel="Taktik speichern" frage="Name der Taktik" beispiel="z. B. Heimspiel gegen Kleine" zu={zu} onOk={(name, elf) => tue(kern.taktikMerken({ name, elf }), 'Taktik gespeichert.')} />}
    {auf?.art === 'variante' && e && <Speichern titel={`Variante von ${e.name}`} frage="Name der Variante" beispiel="z. B. Bei Führung" zu={zu} onOk={(name, elf) => tue(kern.taktikMerken({ name, elf, eintrag: e.id }), 'Variante gespeichert.')} />}
    {auf?.art === 'eintrag' && e && <Fenster titel={e.name} zu={zu}><Name wert={e.name} onOk={n => tue(kern.taktikUmbenennen(e.id, n), 'Umbenannt.')} /><Loeschen text="Taktik mit allen Varianten löschen" onOk={() => tue(kern.taktikLoeschen(e.id), 'Taktik gelöscht.')} /></Fenster>}
    {auf?.art === 'bearbeiten' && e && v && <Fenster titel={v.name} zu={zu}><Inhalt v={v} /><Name wert={v.name} onOk={n => tue(kern.taktikUmbenennen(e.id, n, auf.nr), 'Umbenannt.')} />
      <h3>Inhalt ersetzen</h3><p className="unter">Übernimmt deine jetzige Taktik in diese Variante. Der bisherige Inhalt geht dabei verloren.</p><Ersetzen elf={!!v.elf} onOk={elf => tue(kern.taktikMerken({ eintrag: e.id, nr: auf.nr, elf }), 'Variante ersetzt.')} />
      <Loeschen text={e.varianten.length > 1 ? 'Variante löschen' : 'Taktik löschen'} onOk={() => tue(kern.taktikLoeschen(e.id, auf.nr), 'Gelöscht.')} /></Fenster>}
    {bau && <Formationsbau start={bau.start} statt={bau.statt} loesche={bau.statt ? async () => { const f = bau.statt!; setBau(null); await tue(kern.formationLoeschen(f), 'Formation gelöscht. Gespeicherte Taktiken behalten sie.'); } : undefined} zu={() => setBau(null)} fertig={async f => { await mach(kern.taktik({ formation: f })); await lies(); }} />}
  </div>;
}
function Inhalt({ v }: { v: Variante }) {
  const abweichend = VORGABEN.filter(d => v.vorgaben?.[d.id] !== undefined).map(d => `${d.name}: ${d.stufen.find(s => s[0] === v.vorgaben![d.id])?.[1]}`), rollen = v.rollen.filter(Boolean).length, plan = ([['fuehrung', 'Bei Führung'], ['rueckstand', 'Bei Rückstand']] as const).flatMap(([k, n]) => v.plan?.[k] ? [`${n}: ${TAKTIKEN[v.plan[k]!]?.name}`] : []);
  return <><p>{kurztext(v)}</p><ul className="merkmale">{[...abweichend, ...plan, ...(rollen ? [`${rollen} ${rollen === 1 ? 'Rolle' : 'Rollen'} von dir gewählt`] : [])].map(x => <li key={x}>{x}</li>)}</ul>{v.elf && <p className="unter">Startelf: {v.elf.map(k => k?.name).filter(Boolean).join(', ')}</p>}</>;
}
const ElfWahl = ({ an, setze }: { an: boolean; setze: (x: boolean) => void }) => <label className="selbst"><input type="checkbox" checked={an} onChange={e => setze(e.target.checked)} />Startelf und Schützen mitspeichern</label>;
const ELF_HINWEIS = 'Ohne Startelf passt die Taktik zu jedem Verein, die Rollen gelten dann für die Plätze.';
function Speichern({ titel, frage, beispiel, zu, onOk }: { titel: string; frage: string; beispiel: string; zu: () => void; onOk: (name: string, elf: boolean) => void }) {
  const [n, setN] = useState(''), [elf, setElf] = useState(false);
  return <Fenster titel={titel} zu={zu}><form className="regler" onSubmit={e => { e.preventDefault(); onOk(n, elf); }}><label className="feld">{frage}<input autoFocus value={n} maxLength={NAMENSLAENGE} placeholder={beispiel} onChange={e => setN(e.target.value)} /></label><ElfWahl an={elf} setze={setElf} /><p className="hinweis">{ELF_HINWEIS}</p><button className="haupt" disabled={!saubererName(n, '')}>Speichern</button></form></Fenster>;
}
function Name({ wert, onOk }: { wert: string; onOk: (n: string) => void }) { const [n, setN] = useState(wert); return <form className="regler" onSubmit={e => { e.preventDefault(); onOk(n); }}><label className="feld">Name<input value={n} maxLength={NAMENSLAENGE} onChange={e => setN(e.target.value)} /></label><button disabled={!saubererName(n, '') || saubererName(n, '') === wert}>Umbenennen</button></form>; }
function Ersetzen({ elf, onOk }: { elf: boolean; onOk: (elf: boolean) => void }) { const [an, setAn] = useState(elf); return <div className="regler"><ElfWahl an={an} setze={setAn} /><button onClick={() => onOk(an)}>Mit jetziger Taktik ersetzen</button></div>; }
function Loeschen({ text, onOk }: { text: string; onOk: () => void }) { const [sicher, setSicher] = useState(false); return <div className="leiste">{sicher ? <button className="gefahr" onClick={onOk}>Endgültig löschen</button> : <button onClick={() => setSicher(true)}>{text}</button>}</div>; }

/** Gespeicherte Taktiken im laufenden Spiel */
export function LiveBibliothek({ b, rat, onWahl }: { b: Stand | null; /** Als Co-Trainer ist es nur ein Rat */ rat: boolean; onWahl: (eintrag: number, nr: number) => Promise<unknown> }) {
  if (!b?.eintraege.length) return null; const jetzt = b.eintraege.find(e => e.id === b.jetzt?.eintrag), l = [...b.eintraege].reverse().sort((x, y) => +(y === jetzt) - +(x === jetzt));
  return <details className="auf" open={!!jetzt && jetzt.varianten.length > 1}><summary>Gespeicherte Taktiken{jetzt ? `: ${jetzt.name}` : ''}</summary><p className="unter">{rat ? 'Der Cheftrainer entscheidet, ob er deinem Vorschlag folgt.' : 'Wechselt Formation, Spielidee, Vorgaben und Rollen auf einmal. Ausgewechselt wird dabei niemand.'}</p>
    {l.map(e => <section key={e.id}><h3>{e.name}</h3><ul className="varianten">{e.varianten.map((v, nr) => <li key={nr}><span><b>{v.name}</b><small>{kurztext(v)}</small></span>{e === jetzt && b.jetzt!.nr === nr ? <em>Aktiv</em> : <button onClick={() => onWahl(e.id, nr)}>{rat ? 'Vorschlagen' : 'Wechseln'}</button>}</li>)}</ul></section>)}</details>;
}
