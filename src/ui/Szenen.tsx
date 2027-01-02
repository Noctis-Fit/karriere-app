import { useCallback, useEffect, useState } from 'react';
import type { Szenenfilm, Szenenzeile } from '../ansichten.ts';
import { merkeFehler } from './absturz.ts';
import { kern } from './kern.ts';
import { Karte, useApp, Wappen } from './teile.tsx';

type Ansicht = typeof import('../3d/Wiederholung3D.tsx').default;
const ART: Record<Szenenzeile['art'], string> = { tor: 'Tor', var: 'Videobeweis', rot: 'Platzverweis', aberkannt: 'Tor zählt nicht', strafstoss: 'Foul vor dem Elfmeter', elfmeter: 'Elfmeter', pfosten: 'Pfosten oder Latte', chance: 'Große Chance', gelb: 'Foul mit Gelber Karte' };
/** Die Szenen eines Spiels zum erneuten Ansehen */
export function Szenenliste({ l, h, a, onWahl }: { l: Szenenzeile[]; h: { kurz: string; farbe: string }; a: { kurz: string; farbe: string }; onWahl: (nr: number) => void }) {
  return <Karte titel="Szenen noch einmal ansehen" eng><ul className="liste">{l.map(x => <li key={x.nr}><button onClick={() => onWahl(x.nr)}><span><Wappen v={x.team ? a : h} /> <b className="minute">{x.min}′</b> {ART[x.art]}<small>{x.text}</small></span><small>›</small></button></li>)}</ul></Karte>;
}
/** Vollbild mit einer Szene. `spiel` ist null beim laufenden Spiel. */
export function Wiederholungsfenster({ spiel, l, nr, onNr, zu }: { spiel: string | null; l: Szenenzeile[]; nr: number; onNr: (nr: number) => void; zu: () => void }) {
  const { tu } = useApp(), [film, setFilm] = useState<Szenenfilm | null>(null), [Bild, setBild] = useState<Ansicht | null>(null), [grund, setGrund] = useState('');
  const fehler = useCallback((e: unknown) => { merkeFehler(e); setGrund(`Die Wiederholung startet gerade nicht. Grund: ${e instanceof Error ? e.message : String(e)}`.slice(0, 220)); }, []);
  useEffect(() => { let da = true; import('../3d/Wiederholung3D.tsx').then(m => da && setBild(() => m.default), () => da && fehler(new Error('Der 3D-Teil ist noch nicht auf diesem Gerät. Schließe die App ganz und öffne sie einmal mit Internet.'))); return () => { da = false; }; }, [fehler]);
  useEffect(() => { let da = true; setFilm(null); tu(kern.wiederholung(spiel, nr)).then(x => { if (!da) return; if (x) setFilm(x); else zu(); }); return () => { da = false; }; }, [tu, spiel, nr, zu]);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === 'Escape') zu(); }; addEventListener('keydown', t); return () => removeEventListener('keydown', t); }, [zu]);
  const i = l.findIndex(x => x.nr === nr), x = l[i];
  return <div className="wdh" role="dialog" aria-modal="true" aria-label="Wiederholung"><header><button autoFocus onClick={zu}>Schließen</button><p><b>{x && ART[x.art]}</b><small>{x?.min}′ {film && <span translate="no">{film.teams[0].kurz} {film.tore[0]}:{film.tore[1]} {film.teams[1].kurz}</span>}</small></p><div><button disabled={i <= 0} aria-label="Vorige Szene" onClick={() => onNr(l[i - 1].nr)}>‹</button><button disabled={i >= l.length - 1} aria-label="Nächste Szene" onClick={() => onNr(l[i + 1].nr)}>›</button></div></header>
    {grund ? <p className="leer" role="alert">{grund}</p> : film && Bild ? <Bild key={`${film.id}/${nr}`} film={film} onFehler={fehler} /> : <p className="leer">3D wird geladen …</p>}</div>;
}
