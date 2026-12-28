/** Bausteine der Taktik: Spielidee, Vorgaben, Rollen. Taktikseite und Live-Spiel benutzen dieselben. */
import { useState } from 'react';
import type { ansichten } from '../ansichten.ts';
import { SPIELERROLLEN } from '../kern/rollen.ts';
import { ANFORDERUNG } from '../kern/taktikwirkung.ts';
import { TAKTIKEN, VORGABEN, type Gruppe } from '../kern/taktiken.ts';
import type { Vorgaben } from '../kern/typen.ts';
import { Fenster, Wahl } from './teile.tsx';

const GRUPPEN: Gruppe[] = ['Ballbesitz', 'Pressing', 'Umschalten', 'Defensive', 'Direkt', 'Für besondere Lagen'], PHASEN = ['Mit Ball', 'Umschalten', 'Ohne Ball'] as const;
export const ideeText = (id: string) => TAKTIKEN[id] ?? TAKTIKEN.ausgewogen;
const Merkmale = ({ v }: { v: Partial<Vorgaben> }) => { const l = VORGABEN.filter(d => v[d.id]).map(d => `${d.name}: ${d.stufen.find(s => s[0] === v[d.id])![1]}`); return l.length ? <ul className="merkmale">{l.map(x => <li key={x}>{x}</li>)}</ul> : null; };

/** Zeigt die gewählte Spielidee und öffnet auf Wunsch die Auswahl. */
export function IdeeWahl({ stil, angepasst, darf, onWahl, zurueck }: { stil: string; angepasst: boolean; darf: boolean; onWahl: (id: string) => void; zurueck?: () => void }) {
  const [auf, setAuf] = useState(false), i = ideeText(stil);
  return <div className="idee"><div><strong>{i.name}</strong>{angepasst && <em>angepasst</em>}</div><p>{i.text}</p><small>Bekannt durch: {i.bekannt}</small>
    {darf && <div className="leiste"><button onClick={() => setAuf(true)}>Spielidee wechseln</button>{angepasst && zurueck && <button className="leise" onClick={zurueck}>Anpassungen verwerfen</button>}</div>}
    {auf && <Fenster titel="Spielidee wählen" zu={() => setAuf(false)}>{GRUPPEN.map(g => <section key={g}><h3>{g}</h3><ul className="ideen">{Object.entries(TAKTIKEN).filter(([, x]) => x.gruppe === g).map(([id, x]) => <li key={id}><button aria-pressed={id === stil} onClick={() => { setAuf(false); onWahl(id); }}>
      <b>{x.name}</b><span>{x.text}</span><small>Bekannt durch: {x.bekannt}. Üblich im {x.formationen.join(', ')}</small><Merkmale v={x.vorgaben} /></button>{x.quelle && <a href={x.quelle} target="_blank" rel="noreferrer">Quelle: Wikipedia</a>}</li>)}</ul></section>)}
      <p className="hinweis">Die Beschreibungen folgen den verlinkten Quellen. Die Umrechnung in Stufen ist geschätzt.</p></Fenster>}</div>;
}
/** Wie gut eine gesetzte Vorgabe zur Startelf passt und worauf es dabei ankommt. Ohne Anforderung an die Spieler steht hier nichts. */
export function Passt({ id, wert, passt }: { id: string; wert: number; passt?: Record<string, number> }) {
  const k = `${id}${wert > 0 ? '+' : '-'}`, n = wert ? passt?.[k] : undefined, a = ANFORDERUNG[k]; if (n === undefined || !a) return null;
  return <small><b className={`passt vorn ${eignungsKlasse(n)}`}>{n >= 0.6 ? 'Wie gemacht für deine Elf' : n >= 0.2 ? 'Passt gut zu deiner Elf' : n >= -0.2 ? 'Geht mit deiner Elf' : n >= -0.55 ? 'Liegt deiner Elf nicht' : 'Überfordert deine Elf'}</b> Wichtig: {a.attr.join(', ')}</small>;
}
/** Alle Vorgaben nach Spielphase */
export function VorgabenWahl({ v, passt, darf, onWahl }: { v: Vorgaben; passt?: Record<string, number>; darf: boolean; onWahl: (n: Partial<Vorgaben>) => void }) {
  return <>{PHASEN.map(p => <section key={p} className="phase-block"><h3>{p}</h3>{VORGABEN.filter(d => d.phase === p).map(d => <div key={d.id} className="feld">{d.name}<Wahl name={d.name} aus={!darf} wert={v[d.id] as number} optionen={d.stufen} onWahl={x => onWahl({ [d.id]: x })} /><small>{d.text}</small><Passt id={d.id} wert={v[d.id] as number} passt={passt} /></div>)}</section>)}</>;
}
type Rollen = { id: string; passt: number }[];
export const eignungsText = (n: number) => n >= 0.6 ? 'wie gemacht dafür' : n >= 0.2 ? 'passt gut' : n >= -0.2 ? 'geht' : n >= -0.55 ? 'liegt ihm nicht' : 'passt nicht';
export const eignungsKlasse = (n: number) => n >= 0.2 ? 'gut' : n >= -0.2 ? 'mittel' : 'schlecht';
export const rollenname = (id: string | null) => id ? SPIELERROLLEN[id]?.name ?? null : null;
/** Rolle eines Spielers. `null` heißt: Die Spielidee entscheidet. */
export function RollenWahl({ rolle, auto, rollen, onWahl }: { rolle: string | null; auto?: string | null; rollen: Rollen; onWahl: (r: string | null) => void }) {
  return <><h3>Rolle</h3><ul className="ideen rollen"><li><button aria-pressed={!rolle} onClick={() => onWahl(null)}><b>Automatisch</b><span>{auto ? `Aus der Spielidee: ${rollenname(auto)}.` : 'Er spielt so, wie es seinem Stil entspricht.'}</span></button></li>
    {rollen.map(r => { const x = SPIELERROLLEN[r.id]; return <li key={r.id}><button aria-pressed={rolle === r.id} onClick={() => onWahl(r.id)}><b>{x.name}<i className={`passt ${eignungsKlasse(r.passt)}`}>{eignungsText(r.passt)}</i></b><span>{x.text}</span><small>Wichtig: {x.braucht.join(', ')}</small></button></li>; })}</ul></>;
}
/** Übliche Taktik eines Trainers samt Herkunft der Angabe */
export function Trainertaktik({ t }: { t: ReturnType<(typeof ansichten)['kader']>['verein']['taktik'] }) {
  if (!t) return null; const i = ideeText(t.stil);
  return <div className="idee"><div><strong>{t.idee}</strong><em>{t.formation}</em></div><p>{i.text}</p>{t.jetzt && <p>Zurzeit umgestellt: {t.jetzt.formation}, {t.jetzt.idee}.</p>}{t.andere.length > 0 && <small>Weitere Formationen: {t.andere.join(', ')}. {t.flexibel >= 0.55 ? 'Stellt gern um.' : t.flexibel >= 0.3 ? 'Stellt ab und zu um.' : 'Bleibt meist bei seinem System.'}</small>}
    <small>{t.belegt ? 'Formation belegt, Stufen geschätzt.' : t.quelle ? 'Spielweise laut Quelle, Formation geschätzt.' : 'Geschätzt, keine Quelle gefunden.'}{t.quelle && <> <a href={t.quelle} target="_blank" rel="noreferrer">Quelle</a></>}</small></div>;
}
