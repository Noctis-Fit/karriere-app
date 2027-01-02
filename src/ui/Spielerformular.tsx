/** Der eigene Spieler am Karrierebeginn: selbst erschaffen oder einen vorhandenen Spieler des Vereins übernehmen. */
import { useEffect, useState } from 'react';
import type { Sitzung } from '../sitzung.ts';
import { ALTER, GROESSE, TALENTE, type Spielerwahl, type Talent } from '../kern/spielerwahl.ts';
import { STILE, stileFuer } from '../kern/stile.ts';
import type { Aussehen, Pos } from '../kern/typen.ts';
import { alleLaender, flagge } from './flaggen.ts';
import { kern } from './kern.ts';
import { Spielerbild } from './Spielerbild.tsx';
import { useApp, Wahl } from './teile.tsx';

const POSITION: [Pos, string][] = [['TW', 'Torwart'], ['RV', 'Rechter Verteidiger'], ['IV', 'Innenverteidiger'], ['LV', 'Linker Verteidiger'], ['DM', 'Defensives Mittelfeld'], ['ZM', 'Zentrales Mittelfeld'], ['OM', 'Offensives Mittelfeld'], ['RA', 'Rechtsaußen'], ['LA', 'Linksaußen'], ['ST', 'Stürmer']];
const HAUT: [number, string][] = [[0.04, 'Sehr hell'], [0.2, 'Hell'], [0.4, 'Mittel'], [0.6, 'Braun'], [0.8, 'Dunkel'], [0.97, 'Sehr dunkel']], HAAR: [string, string][] = [['#14100e', 'Schwarz'], ['#2c1f17', 'Dunkelbraun'], ['#5b3f28', 'Braun'], ['#86623d', 'Hellbraun'], ['#b08c57', 'Blond'], ['#8f4a24', 'Rot']];
const FRISUR: [string, string][] = [['kurz', 'Kurz'], ['strubbel', 'Strubbelig'], ['scheitel', 'Scheitel'], ['zurueck', 'Nach hinten'], ['locken', 'Locken'], ['mittel', 'Mittellang'], ['dutt', 'Dutt'], ['twists', 'Twists'], ['zoepfe', 'Zöpfe'], ['afro', 'Afro'], ['', 'Rasiert']], BART: [NonNullable<Aussehen['bart']>, string][] = [['keiner', 'Keiner'], ['stoppeln', 'Stoppeln'], ['schnurrbart', 'Schnurrbart'], ['kinnbart', 'Kinnbart'], ['voll', 'Vollbart']];
export type Formular = { art: 'neu' | 'echt'; name: string; pos: Pos; nat: string; alter: number; cm: number; stil: string; talent: Talent; aussehen: Aussehen };
export const STARTWAHL: Formular = { art: 'neu', name: '', pos: 'ST', nat: 'GER', alter: 18, cm: 182, stil: '', talent: 'gross', aussehen: { haut: 0.2, frisur: 'kurz', haarfarbe: '#2c1f17', bart: 'keiner' } };
/** Die Wahl für den Spielkern, oder undefined, solange noch etwas fehlt */
export function fertig(f: Formular): Spielerwahl | undefined { const name = f.name.trim(); return f.art === 'echt' ? name ? { art: 'echt', name } : undefined : name.length < 3 ? undefined : { art: 'neu', name, pos: f.pos, nat: f.nat, alter: f.alter, cm: f.cm, ...(f.stil && { stil: f.stil }), talent: f.talent, aussehen: f.aussehen }; }
const reihe = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function Spielerformular({ wert: f, setze, verein }: { wert: Formular; setze: (f: Formular) => void; verein: { id: string; name: string; farbe: string } }) {
  const { tu } = useApp(), [da, setDa] = useState<Awaited<ReturnType<Sitzung['uebernehmbar']>> | null>(null), a = f.aussehen, gib = (x: Partial<Formular>) => setze({ ...f, ...x }), sieh = (x: Aussehen) => gib({ aussehen: { ...a, ...x } });
  useEffect(() => { let gilt = true; setDa(null); if (f.art === 'echt') void tu(kern.uebernehmbar(verein.id)).then(x => gilt && setDa(x ?? [])); return () => { gilt = false; }; }, [f.art, verein.id, tu]);
  return <><h3>Dein Spieler</h3><Wahl name="Dein Spieler" wert={f.art} optionen={[['neu', 'Neu erschaffen'], ['echt', 'Spieler übernehmen']]} onWahl={art => gib({ art, name: '' })} />
    {f.art === 'echt' ? <><p className="unter">Du übernimmst einen Spieler von {verein.name} mit seinen Werten, seinem Vertrag und seinem Alter.</p>{!da ? <p className="unter">Kader wird geladen …</p> : !da.length ? <p className="leer">Hier lässt sich niemand übernehmen. Erschaffe einen eigenen Spieler.</p> : <label className="feld">Spieler<select value={f.name} onChange={e => gib({ name: e.target.value })}><option value="">Bitte wählen</option>{POSITION.map(([p, n]) => { const l = da.filter(s => s.pos === p); return l.length > 0 && <optgroup key={p} label={n}>{l.map(s => <option key={s.name} value={s.name}>{s.name}, {s.alter}</option>)}</optgroup>; })}</select></label>}</>
      : <><p className="unter">Er steht zusätzlich im Kader von {verein.name}. Seine Stärke richtet sich nach dem Niveau des Vereins und seinem Alter.</p><div className="filter">
        <label className="feld">Name<input value={f.name} maxLength={40} autoComplete="off" onChange={e => gib({ name: e.target.value })} /></label>
        <label className="feld">Position<select value={f.pos} onChange={e => gib({ pos: e.target.value as Pos, stil: '' })}>{POSITION.map(([p, n]) => <option key={p} value={p}>{n}</option>)}</select></label>
        <label className="feld">Spielstil<select value={f.stil} onChange={e => gib({ stil: e.target.value })}><option value="">Zufällig</option>{stileFuer(f.pos).map(s => <option key={s} value={s}>{STILE[s].name}</option>)}</select></label>
        <label className="feld">Nation<select value={f.nat} onChange={e => gib({ nat: e.target.value })}>{alleLaender().map(([id, n]) => <option key={id} value={id}>{flagge(id)} {n}</option>)}</select></label>
        <label className="feld">Alter<select value={f.alter} onChange={e => gib({ alter: +e.target.value })}>{reihe(...ALTER).map(n => <option key={n} value={n}>{n} Jahre</option>)}</select></label>
        <label className="feld">Größe<select value={f.cm} onChange={e => gib({ cm: +e.target.value })}>{reihe(...GROESSE).map(n => <option key={n} value={n}>{n} cm</option>)}</select></label></div>
        {f.stil && <p className="unter">{STILE[f.stil].text}</p>}
        <div className="feld">Talent<Wahl name="Talent" wert={f.talent} optionen={(Object.keys(TALENTE) as Talent[]).map(t => [t, TALENTE[t].name])} onWahl={talent => gib({ talent })} /></div><p className="unter">{TALENTE[f.talent].text}</p>
        {(f.pos === 'TW' || ['IV', 'RV', 'LV'].includes(f.pos)) && <p className="unter">{f.pos === 'TW' ? 'Paraden lassen sich noch nicht selbst spielen, die Spiele berechnet die App.' : 'Selbst spielst du Szenen im Angriff, als Verteidiger sind das wenige.'}</p>}
        <h3>Aussehen</h3><Spielerbild wer={{ id: 'ich', name: f.name.trim() || 'Du', nr: 9, cm: f.cm, aussehen: a, tw: f.pos === 'TW' }} farbe={verein.farbe} /><div className="filter">
          <label className="feld">Hautton<select value={a.haut} onChange={e => sieh({ haut: +e.target.value })}>{HAUT.map(([w, n]) => <option key={w} value={w}>{n}</option>)}</select></label>
          <label className="feld">Frisur<select value={a.frisur ?? ''} onChange={e => sieh({ frisur: e.target.value || null })}>{FRISUR.map(([w, n]) => <option key={w} value={w}>{n}</option>)}</select></label>
          <label className="feld">Haarfarbe<select value={a.haarfarbe} onChange={e => sieh({ haarfarbe: e.target.value })}>{HAAR.map(([w, n]) => <option key={w} value={w}>{n}</option>)}</select></label>
          <label className="feld">Bart<select value={a.bart} onChange={e => sieh({ bart: e.target.value as Aussehen['bart'] })}>{BART.map(([w, n]) => <option key={w} value={w}>{n}</option>)}</select></label></div></>}</>;
}
