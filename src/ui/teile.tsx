import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { tageZwischen, zeige, zeigeMitTag } from '../kern/datum.ts';
import type { Ansichten } from '../ansichten.ts';
import type { Netzname } from '../kern/typen.ts';
import { kern } from './kern.ts';

export type Geschichtsteil = 'saisons' | 'ewig' | 'rekorde' | 'wahlen' | 'ruhm' | 'derbys';
export type Seite = { art: 'zentrale' | 'ich' | 'nationalteam' | 'kader' | 'taktik' | 'liga' | 'spielplan' | 'mehr' | 'vereine' | 'daten' | 'archiv' | 'transfers' | 'karriere' | 'finanzen' | 'scouting' | 'personal' | 'medien' | 'jugend' | 'kalender' | 'ehemalige' | 'fussballwelt' | 'kabine' | 'medizin' | 'fans' | 'trainerwelt' | 'training' | 'einstellungen' | 'handy' | 'wetten' | 'casino' } | { art: 'verein' | 'spieler' | 'bericht' | 'jugendverein' | 'jugendliga' | 'chronik' | 'legende' | 'trainerakte'; id: string } | { art: 'geschichte'; teil?: Geschichtsteil; liga?: string } | { art: 'netz'; id: Netzname; konto?: string } | { art: 'sendung'; id: number } | { art: 'messenger'; id?: string } | { art: 'post'; id?: number };
export interface Steuerung { gehe: (s: Seite) => void; zurueck: () => void; melde: (t: string) => void; tu: <T>(p: Promise<T>) => Promise<T | undefined>; stand: number; neu: () => void }
export const Kontext = createContext<Steuerung>(null!);
export const useApp = () => useContext(Kontext);
export { tageZwischen, zeige, zeigeMitTag };

/** Lädt eine Ansicht aus dem Spielkern und erneuert sie nach jeder Änderung am Spielstand. */
export function useAnsicht<K extends keyof Ansichten>(name: K, ...a: any[]): ReturnType<Ansichten[K]> | null {
  const { stand, tu } = useApp(), [w, setW] = useState<any>(null), schluessel = JSON.stringify(a);
  const hole = useCallback(() => tu((kern.zeige as any)(name, ...JSON.parse(schluessel))), [name, schluessel, tu]);
  useEffect(() => { let da = true; hole().then(x => da && x !== undefined && setW(x)); return () => { da = false; }; }, [hole, stand]);
  return w;
}
export const Wappen = ({ v, gross }: { v: { kurz: string; farbe: string }; gross?: boolean }) => <span className={gross ? 'wappen gross' : 'wappen'} style={{ '--w': v.farbe, color: hell(v.farbe) ? '#111' : '#fff' } as React.CSSProperties}>{v.kurz}</span>;
export const hell = (f: string) => { const n = parseInt(f.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 150; };
export const Form = ({ f }: { f: string[] }) => <span className="form" aria-label={`Letzte Spiele: ${f.join(' ') || 'keine'}`}>{f.map((x, i) => <i key={i} className={x}>{x}</i>)}</span>;
export function Karte({ titel, rechts, children, eng }: { titel?: string; rechts?: ReactNode; children: ReactNode; eng?: boolean }) {
  return <section className={eng ? 'karte eng' : 'karte'}>{titel && <header><h2>{titel}</h2>{rechts}</header>}{children}</section>;
}
export const FLAGGE: Record<string, string> = { GER: '🇩🇪', ENG: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', ESP: '🇪🇸', ITA: '🇮🇹', FRA: '🇫🇷', NED: '🇳🇱', POR: '🇵🇹', BEL: '🇧🇪', AUT: '🇦🇹', SUI: '🇨🇭', GRE: '🇬🇷', KSA: '🇸🇦',
  ALB: '🇦🇱', AND: '🇦🇩', ARM: '🇦🇲', AZE: '🇦🇿', BLR: '🇧🇾', BIH: '🇧🇦', BUL: '🇧🇬', DEN: '🇩🇰', EST: '🇪🇪', FRO: '🇫🇴', FIN: '🇫🇮', GEO: '🇬🇪', GIB: '🇬🇮', ISL: '🇮🇸', ISR: '🇮🇱', KAZ: '🇰🇿', KVX: '🇽🇰', CRO: '🇭🇷', LVA: '🇱🇻', LTU: '🇱🇹', LUX: '🇱🇺', MLT: '🇲🇹', MDA: '🇲🇩', MNE: '🇲🇪', MKD: '🇲🇰', NOR: '🇳🇴', POL: '🇵🇱', IRL: '🇮🇪', ROU: '🇷🇴', RUS: '🇷🇺', SMR: '🇸🇲', SCO: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', SWE: '🇸🇪', SRB: '🇷🇸', SVK: '🇸🇰', SVN: '🇸🇮', CZE: '🇨🇿', TUR: '🇹🇷', UKR: '🇺🇦', HUN: '🇭🇺', WAL: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', CYP: '🇨🇾' };
export const LAND: Record<string, string> = { GER: 'Deutschland', ENG: 'England', ESP: 'Spanien', ITA: 'Italien', FRA: 'Frankreich', NED: 'Niederlande', POR: 'Portugal', BEL: 'Belgien', AUT: 'Österreich', SUI: 'Schweiz', GRE: 'Griechenland', KSA: 'Saudi-Arabien',
  ALB: 'Albanien', AND: 'Andorra', ARM: 'Armenien', AZE: 'Aserbaidschan', BLR: 'Belarus', BIH: 'Bosnien und Herzegowina', BUL: 'Bulgarien', DEN: 'Dänemark', EST: 'Estland', FRO: 'Färöer', FIN: 'Finnland', GEO: 'Georgien', GIB: 'Gibraltar', ISL: 'Island', ISR: 'Israel', KAZ: 'Kasachstan', KVX: 'Kosovo', CRO: 'Kroatien', LVA: 'Lettland', LTU: 'Litauen', LUX: 'Luxemburg', MLT: 'Malta', MDA: 'Moldau', MNE: 'Montenegro', NIR: 'Nordirland', MKD: 'Nordmazedonien', NOR: 'Norwegen', POL: 'Polen', IRL: 'Republik Irland', ROU: 'Rumänien', RUS: 'Russland', SMR: 'San Marino', SCO: 'Schottland', SWE: 'Schweden', SRB: 'Serbien', SVK: 'Slowakei', SVN: 'Slowenien', CZE: 'Tschechien', TUR: 'Türkei', UKR: 'Ukraine', HUN: 'Ungarn', WAL: 'Wales', CYP: 'Zypern' };
/** Auswahl einer Liga: erst das Land, dann die Liga. So bleibt sie auch mit sehr vielen Ländern übersichtlich. Bei nur einer Liga erscheint nichts. */
export function LigaWahl({ ligen, wert, onWahl }: { ligen: { id: string; name: string; land: string }[]; wert: string; onWahl: (id: string) => void }) {
  if (ligen.length < 2) return null; const land = ligen.find(l => l.id === wert)?.land ?? ligen[0].land, hier = ligen.filter(l => l.land === land), name = (x: string) => LAND[x] ?? x;
  // Pokale stehen als eigene Gruppen vorn, danach folgen die Länder nach dem Alphabet.
  const alle = [...new Set(ligen.map(l => l.land))], gruppen = alle.filter(x => x.endsWith('okale') || x === 'Nationalturniere'), laender = alle.filter(x => !gruppen.includes(x)).sort((a, b) => name(a).localeCompare(name(b), 'de'));
  return <div className="ligawahl">{alle.length > 1 && <select aria-label="Land" value={land} onChange={e => onWahl(ligen.find(l => l.land === e.target.value)!.id)}>{[...gruppen, ...laender].map(x => <option key={x} value={x}>{FLAGGE[x] ? `${FLAGGE[x]} ` : ''}{name(x)}</option>)}</select>}
    {(hier.length > 1 || alle.length === 1) && <select aria-label="Liga" value={wert} onChange={e => onWahl(e.target.value)}>{hier.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>}</div>;
}
export function Wahl<T extends string | number>({ name, wert, optionen, onWahl, aus }: { name: string; wert: T; optionen: [T, string][]; onWahl: (x: T) => void; aus?: boolean }) {
  return <div className="wahl" role="group" aria-label={name}>{optionen.map(([w, t]) => <button key={w} disabled={aus} aria-pressed={w === wert} onClick={() => w !== wert && onWahl(w)}>{t}</button>)}</div>;
}
export function Fenster({ titel, zu, children }: { titel: string; zu: () => void; children: ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && zu(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [zu]);
  return <div className="schleier" onClick={e => e.target === e.currentTarget && zu()}><div className="fenster" role="dialog" aria-modal="true" aria-label={titel}><header><h2>{titel}</h2><button className="leise" onClick={zu}>Schließen</button></header><div className="rolle">{children}</div></div></div>;
}
type SZ = { id: string; tag: number; pokal: string | null; runde: string; elfer: [number, number] | null; verlaengert: boolean; datum: string; h: any; a: any; erg: [number, number] | null; bericht: boolean; eigenes: boolean };
export function Spielzeile({ s, tag }: { s: SZ; tag?: boolean }) {
  const { gehe } = useApp();
  const innen = <>{tag && <span className="wann">{s.pokal ? `${s.pokal}, ${s.runde}` : s.runde}{' '}<br />{zeigeMitTag(s.datum)}</span>}<span className="heim">{s.h.name}<Wappen v={s.h} /></span><b className="erg">{s.erg ? `${s.erg[0]}:${s.erg[1]}${s.elfer ? ' i.E.' : s.verlaengert ? ' n.V.' : ''}` : tag ? '–:–' : zeige(s.datum).slice(0, -4)}</b><span className="gast"><Wappen v={s.a} />{s.a.name}</span></>;
  const k = `spielzeile${tag ? ' mit' : ''}${s.eigenes && !tag ? ' ich' : ''}`;
  return s.erg ? <button className={k} onClick={() => gehe({ art: 'bericht', id: s.id })}>{innen}</button> : <div className={k}>{innen}</div>;
}
export const geld = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString('de', { maximumFractionDigits: n >= 1e7 ? 1 : 2 })} Mio. €` : `${Math.round(n / 1000).toLocaleString('de')} Tsd. €`;
/** Betrag in Millionen Euro, Komma oder Punkt erlaubt. */
export function Betrag({ text, wert, setze }: { text: string; wert: number; setze: (n: number) => void }) {
  const [t, setT] = useState((wert / 1e6).toLocaleString('de', { maximumFractionDigits: 3, useGrouping: false }));
  return <label className="feld">{text}<span className="betrag"><input inputMode="decimal" value={t} onChange={e => { setT(e.target.value); const n = Number(e.target.value.replace(',', '.')); setze(e.target.value.trim() && isFinite(n) ? Math.round(n * 1e6) : NaN); }} /><i>Mio. €</i></span></label>;
}
export const staerkeKlasse = (n: number) => n >= 82 ? 'st5' : n >= 75 ? 'st4' : n >= 68 ? 'st3' : n >= 60 ? 'st2' : 'st1';
/** `u`: mögliche Abweichung bei Spielern, die der Verein nur ungefähr kennt */
export const Staerke = ({ n, u = 0 }: { n: number; u?: number }) => <span className={`staerke ${staerkeKlasse(n)}${u ? ' etwa' : ''}`}>{u ? `${n - u}–${Math.min(99, n + u)}` : n}</span>;
/** Pfeil für ein Formhoch oder Formtief, sonst nichts */
export const Phase = ({ p }: { p: 'hoch' | 'tief' | null }) => p && <span className={`phase ${p}`} role="img" aria-label={p === 'hoch' ? 'Formhoch' : 'Formtief'} title={p === 'hoch' ? 'Formhoch' : 'Formtief'}>{p === 'hoch' ? '▲' : '▼'}</span>;
export const Fit = ({ n }: { n: number }) => <span className={`fit ${n < 70 ? 'rot' : n < 82 ? 'gelb' : ''}`} title={`Fitness ${n} %`}><i style={{ width: `${n}%` }} /></span>;
