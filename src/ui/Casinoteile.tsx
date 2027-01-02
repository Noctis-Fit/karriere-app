/** Bausteine, die alle Spiele des Casinos gemeinsam haben */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Zug, Zugergebnis } from '../kern/casino/index.ts';
import type { Ansichten } from '../ansichten.ts';
import { euro } from './Privatkonto.tsx';

export type Haus = NonNullable<ReturnType<Ansichten['casino']>>;
export interface Tischwerk { d: Haus; konto: number; setKonto: (n: number) => void; zug: (z: Zug) => Promise<Zugergebnis | undefined>; laut: boolean; lade: () => void }
export const Hauskontext = createContext<Tischwerk>(null!);
export const useHaus = () => useContext(Hauskontext);
export const STUFEN = [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000, 50_000];
export const warte = (ms: number) => new Promise<void>(f => setTimeout(f, ms));
export const ruhig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export interface Ausgang { einsatz: number; gewinn: number }
/** Eine Runde an einem Tisch: hält die Sicht, sperrt Knöpfe während eines Zugs und merkt sich, was die Runde gebracht hat. `spaet` lässt den Kontostand stehen, bis die Animation fertig ist. */
export function useRunde(spiel: string, spaet = false) {
  const { d, zug: sende, setKonto } = useHaus(), start = d.offen?.spiel === spiel ? d.offen : null, [sicht, setSicht] = useState<any>(start?.sicht ?? null), [offen, setOffen] = useState(!!start), [laeuft, setLaeuft] = useState(false), [ausgang, setAusgang] = useState<Ausgang | null>(null), gesetzt = useRef(start?.gesetzt ?? 0), sperre = useRef(false), nr = useRef(0);
  const zug = async (was?: string, einsatz?: number, wahl?: unknown) => {
    if (sperre.current) return; sperre.current = true; setLaeuft(true); if (!was) { setAusgang(null); gesetzt.current = 0; }
    const r = await sende({ spiel, ...(was && { was }), ...(einsatz !== undefined && { einsatz }), ...(wahl !== undefined && { wahl }) }); sperre.current = false; setLaeuft(false); if (!r) return;
    nr.current++; gesetzt.current += r.einsatz; setSicht(r.sicht); setOffen(r.offen); if (!spaet) setKonto(r.konto); if (!r.offen) setAusgang({ einsatz: gesetzt.current, gewinn: r.gewinn }); return r;
  };
  return { sicht, offen, laeuft, ausgang, zug, setSicht, nr: nr.current, eintrag: d.spiele.find(s => s.id === spiel)! };
}
const merk = new Map<string, number>();
/** Einsatz in festen Stufen. Jedes Spiel merkt sich den letzten Betrag. */
export function useEinsatz(spiel: string, min: number, max: number, anfang = 1): [number, (n: number) => void, number[]] {
  const stufen = STUFEN.filter(x => x >= min && x <= max), [n, setN] = useState(merk.get(spiel) ?? Math.max(min, anfang)); return [n, x => { merk.set(spiel, x); setN(x); }, stufen];
}
export function Einsatz({ n, setze, stufen, aus, text = 'Einsatz' }: { n: number; setze: (n: number) => void; stufen: number[]; aus?: boolean; text?: string }) {
  const i = stufen.indexOf(n); return <div className="cseinsatz" role="group" aria-label={text}><button disabled={aus || i <= 0} aria-label={`${text} verringern`} onClick={() => setze(stufen[i - 1])}>−</button><label><small>{text}</small><select aria-label={text} disabled={aus} value={n} onChange={e => setze(+e.target.value)}>{stufen.map(x => <option key={x} value={x}>{euro(x)}</option>)}</select></label><button disabled={aus || i >= stufen.length - 1} aria-label={`${text} erhöhen`} onClick={() => setze(stufen[i + 1])}>+</button></div>;
}
export function Ergebnis({ a, text }: { a: Ausgang | null; text?: ReactNode }) {
  const netto = a ? a.gewinn - a.einsatz : 0; return <div className={`csergebnis${a ? netto > 0 ? ' gut' : '' : ''}`} role="status">{a ? <><b>{a.gewinn > 0 ? netto > 0 ? `Gewinn ${euro(a.gewinn)}` : netto === 0 ? 'Einsatz zurück' : `${euro(a.gewinn)} zurück` : 'Kein Gewinn'}</b>{text && <span>{text}</span>}</> : text ? <span>{text}</span> : null}</div>;
}
export const Knopf = ({ children, klick, aus, zweit }: { children: ReactNode; klick: () => void; aus?: boolean; zweit?: boolean }) => <button className={`sgknopf${zweit ? ' zweit' : ' gross'}`} disabled={aus} onClick={klick}>{children}</button>;
export const Regeln = ({ children }: { children: ReactNode }) => <details className="csregeln"><summary>Regeln und Auszahlung</summary><div>{children}</div></details>;
/** Zählt einen Betrag hoch, etwa den Gewinn eines Automaten */
export function useZaehler(ziel: number, ms = 600) { const [n, setN] = useState(ziel), alt = useRef(ziel); useEffect(() => { const von = alt.current, t0 = performance.now(); alt.current = ziel; if (ziel <= von || ruhig()) { setN(ziel); return; } let id = 0; const f = (t: number) => { const x = Math.min(1, (t - t0) / ms); setN(von + (ziel - von) * x); if (x < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [ziel, ms]); return Math.round(n * 100) / 100; }
