/** Die Sportwetten-App im Spiel. Wetten auf alle offenen Spiele, von der U17 bis zum Nationalteam, mit dem Geld der eigenen Figur. */
import { useState } from 'react';
import { WETTAPP } from '../kern/marken.ts';
import type { Tipp, Wettart } from '../kern/typen.ts';
import { hoechstgewinn, MAERKTE, MAX_TIPPS, reihen } from '../kern/wetten.ts';
import { kern } from './kern.ts';
import { euro, Privatkonto, Spielgeld } from './Privatkonto.tsx';
import { WettLogo } from './Spiellogos.tsx';
import { FLAGGE, LAND, useAnsicht, useApp, Wappen, zeigeMitTag } from './teile.tsx';

type Auswahl = Pick<Tipp, 'art' | 'liga' | 'spiel' | 'markt' | 'wahl' | 'quote' | 'h' | 'a'>;
/** Angefangener Schein. Er übersteht den Wechsel zu anderen Seiten, aber nicht das Schließen der App. */
let gemerkt: Auswahl[] = [];
const q = (n: number) => n.toLocaleString('de', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const WAHL: Record<string, string> = { '1': 'Heim', X: 'Remis', '2': 'Gast', '1X': 'Heim oder X', '12': 'Heim oder Gast', X2: 'X oder Gast', ja: 'Ja', nein: 'Nein' };
export function wahltext(markt: Tipp['markt'], wahl: string, h: string, a: string) {
  if (markt === 'tore') return `${wahl[0] === '+' ? 'Über' : 'Unter'} ${wahl.slice(1).replace('.', ',')}`; if (markt === 'vorsprung') return `${wahl[0] === '1' ? h : wahl[0] === '2' ? a : 'Unentschieden'} (${wahl[1] === '+' ? '1:0' : '0:1'})`;
  if (markt === 'sieger' || markt === 'halbzeit') return wahl === '1' ? h : wahl === '2' ? a : 'Unentschieden'; if (markt === 'doppelt') return wahl.split('').map(x => x === '1' ? h : x === '2' ? a : 'Unentschieden').join(' oder '); return WAHL[wahl] ?? wahl;
}
const gleich = (x: Pick<Auswahl, 'art' | 'liga' | 'spiel'>, y: Pick<Auswahl, 'art' | 'liga' | 'spiel'>) => x.art === y.art && x.liga === y.liga && x.spiel === y.spiel;
interface Zeile { art: Wettart; liga: string; id: string; datum: string; runde: string; h: string; a: string; hw: { kurz: string; farbe: string } | null; aw: { kurz: string; farbe: string } | null; eigen: boolean; quoten: { wahl: string; quote: number }[]; wettbewerb?: string }
type Ort = { liga?: { art: Wettart; id: string }; spiel?: { art: Wettart; liga: string; id: string } };

export function Wetten() {
  const d = useAnsicht('wettstart'), [reiter, setReiter] = useState<'wetten' | 'schein' | 'meine' | 'konto'>('wetten'), [ort, setOrt] = useState<Ort>({}), [schein, setS] = useState(gemerkt), { melde } = useApp(); if (!d) return null;
  const setSchein = (l: Auswahl[]) => { gemerkt = l; setS(l); }, waehle = (t: Auswahl) => { const da = schein.find(x => gleich(x, t)); if (!da && schein.length >= MAX_TIPPS) return melde(`Auf einen Schein passen höchstens ${MAX_TIPPS} Tipps.`); setSchein(da ? da.markt === t.markt && da.wahl === t.wahl ? schein.filter(x => x !== da) : schein.map(x => x === da ? t : x) : [...schein, t]); };
  const gehe = (o: Ort) => { setOrt(o); scrollTo(0, 0); };
  return <div className="spielgeld wettapp"><header className="sgkopf"><span className="sglogo"><WettLogo /></span><h1>{WETTAPP}</h1><button className="sgkonto" aria-label={`Konto, ${euro(d.konto)}`} onClick={() => setReiter('konto')}>{euro(d.konto)}</button></header>
    <nav className="sgreiter" aria-label={WETTAPP}>{([['wetten', 'Wetten', 0], ['schein', 'Schein', schein.length], ['meine', 'Meine Wetten', d.offen], ['konto', 'Konto', 0]] as const).map(([id, t, n]) => <button key={id} aria-current={reiter === id ? 'page' : undefined} onClick={() => { setReiter(id); if (id === 'wetten') gehe({}); }}>{t}{n > 0 && <em>{n}</em>}</button>)}</nav>
    {d.sperre && <p className="sgwarnung">{d.sperre}</p>}
    {reiter === 'konto' ? <Privatkonto /> : reiter === 'meine' ? <Meine /> : reiter === 'schein' ? <Schein l={schein} setze={setSchein} konto={d.konto} gesperrt={!!d.sperre} fertig={() => setReiter('meine')} /> :
      ort.spiel ? <Spielseite {...ort.spiel} schein={schein} waehle={waehle} zurueck={() => gehe({ liga: ort.liga })} /> : ort.liga ? <Ligaseite {...ort.liga} schein={schein} waehle={waehle} auf={s => gehe({ ...ort, spiel: s })} zurueck={() => gehe({})} /> : <>
        {d.verboten && !d.sperre && <p className="sgklein tibwarn">Spielern, Trainern und Funktionären sind Wetten auf Fußball verboten. Meistens merkt es niemand. Fliegst du auf, drohen Geldstrafe, Sperre und im schlimmsten Fall das Ende deines Vertrags. Am gefährlichsten sind Wetten auf die eigene Mannschaft.</p>}
        {d.top.length > 0 && <section className="sgkarte eng"><h2>Topspiele</h2>{d.top.map(s => <Spiel key={s.id} s={s} schein={schein} waehle={waehle} auf={() => gehe({ spiel: { art: s.art, liga: s.liga, id: s.id } })} />)}</section>}<Wettbewerbe l={d.wettbewerbe} gesamt={d.gesamt} auf={l => gehe({ liga: l })} /></>}
    {reiter === 'wetten' && schein.length > 0 && <button className="tibleiste" onClick={() => { setReiter('schein'); scrollTo(0, 0); }}><em>{schein.length}</em><span>{schein.length === 1 ? 'Einzelwette' : 'Kombiwette'}</span><b>Quote {q(schein.reduce((n, x) => n * x.quote, 1))}</b></button>}
    <Spielgeld /></div>;
}
function Wettbewerbe({ l, gesamt, auf }: { l: { art: Wettart; id: string; name: string; land: string; n: number }[]; gesamt: number; auf: (l: { art: Wettart; id: string }) => void }) {
  const [suche, setSuche] = useState(''), [offen, setOffen] = useState<string | null>(null); if (!l.length) return <p className="sgkarte sgleer">In den nächsten Tagen gibt es keine Spiele. Sobald der Ball wieder rollt, stehen hier die Quoten.</p>;
  const name = (x: string) => LAND[x] ?? x, t = suche.trim().toLowerCase(), treffer = t ? l.filter(x => `${x.name} ${name(x.land)}`.toLowerCase().includes(t)) : l, laender = [...new Set(treffer.map(x => x.land))].sort((a, b) => +(b in LAND ? 0 : 1) - +(a in LAND ? 0 : 1) || name(a).localeCompare(name(b), 'de'));
  return <section className="sgkarte eng"><h2>Alle Wettbewerbe <small>{gesamt.toLocaleString('de')} Spiele</small></h2><div className="tibsuche"><input type="search" aria-label="Land oder Liga suchen" placeholder="Land oder Liga suchen" value={suche} onChange={e => setSuche(e.target.value)} /></div>
    <ul className="sgliste klick">{laender.map(x => { const hier = treffer.filter(y => y.land === x), auch = !!t || offen === x || laender.length === 1; return <li key={x}><button aria-expanded={auch} onClick={() => setOffen(offen === x ? null : x)}><span>{FLAGGE[x] ? `${FLAGGE[x]} ` : ''}{name(x)}</span><small>{hier.reduce((n, y) => n + y.n, 0)}</small></button>{auch && <ul>{hier.map(y => <li key={`${y.art}/${y.id}`}><button onClick={() => auf(y)}><span>{y.name}</span><small>{y.n} ›</small></button></li>)}</ul>}</li>; })}{!laender.length && <li className="sgleer">Nichts gefunden.</li>}</ul></section>;
}
const Mannschaft = ({ n, w }: { n: string; w: Zeile['hw'] }) => <span className="tibteam">{w && <Wappen v={w} />}<span>{n}</span></span>;
function Quote({ x, an, titel, name, klick }: { x: number; an: boolean; titel: string; name: string; klick: () => void }) { return <button className="tibquote" aria-pressed={an} aria-label={`${name}, Quote ${q(x)}`} onClick={klick}><small>{titel}</small><b>{q(x)}</b></button>; }
interface Waehler { schein: Auswahl[]; waehle: (t: Auswahl) => void }
function Spiel({ s, schein, waehle, auf }: { s: Zeile; auf: () => void } & Waehler) {
  const da = schein.find(x => gleich(x, { art: s.art, liga: s.liga, spiel: s.id }));
  return <article className={`tibspiel${s.eigen ? ' eigen' : ''}`}><button className="tibkopf" onClick={auf}><small>{s.wettbewerb ? `${s.wettbewerb}, ` : ''}{zeigeMitTag(s.datum)}</small><Mannschaft n={s.h} w={s.hw} /><Mannschaft n={s.a} w={s.aw} /></button><div className="tibdrei">{s.quoten.map(x => <Quote key={x.wahl} x={x.quote} titel={x.wahl} name={wahltext('sieger', x.wahl, s.h, s.a)} an={da?.markt === 'sieger' && da.wahl === x.wahl} klick={() => waehle({ art: s.art, liga: s.liga, spiel: s.id, markt: 'sieger', wahl: x.wahl, quote: x.quote, h: s.h, a: s.a })} />)}</div></article>;
}
function Ligaseite({ art, id, schein, waehle, auf, zurueck }: { art: Wettart; id: string; auf: (s: { art: Wettart; liga: string; id: string }) => void; zurueck: () => void } & Waehler) {
  const d = useAnsicht('wettspiele', art, id); return <><button className="zurueck" onClick={zurueck}>‹ Alle Wettbewerbe</button>{d && <section className="sgkarte eng"><h2>{d.name}</h2>{d.spiele.map(s => <Spiel key={s.id} s={s} schein={schein} waehle={waehle} auf={() => auf({ art, liga: id, id: s.id })} />)}{!d.spiele.length && <p className="sgleer">Zurzeit gibt es hier keine offenen Spiele.</p>}</section>}</>;
}
function Spielseite({ art, liga, id, schein, waehle, zurueck }: { art: Wettart; liga: string; id: string; zurueck: () => void } & Waehler) {
  const d = useAnsicht('wettspiel', art, liga, id), da = schein.find(x => gleich(x, { art, liga, spiel: id })); if (!d) return <button className="zurueck" onClick={zurueck}>‹ Zurück</button>;
  return <><button className="zurueck" onClick={zurueck}>‹ Zurück</button><section className="sgkarte tibgegner"><small>{d.wettbewerb}, {d.runde}, {zeigeMitTag(d.datum)}</small><h2><Mannschaft n={d.h} w={d.hw} /> <i>gegen</i> <Mannschaft n={d.a} w={d.aw} /></h2></section>
    {d.warnung && <p className="sgwarnung">{d.warnung === 'eigene' ? 'Das ist deine eigene Mannschaft. Kommt die Wette heraus, ist dein Amt in Gefahr.' : 'Dieses Spiel gehört zu deinem eigenen Wettbewerb. Solche Wetten fallen schneller auf.'}</p>}
    <div className="tibmaerkte">{d.maerkte.map(m => <section key={m.markt} className="sgkarte"><h2>{m.name}</h2>{m.text && <p className="sgklein">{m.text}</p>}<div className={`tibwahl n${m.markt === 'ergebnis' ? 5 : m.quoten.length === 2 || m.markt === 'tore' ? 2 : 3}`}>{m.quoten.map(x => <Quote key={x.wahl} x={x.quote} titel={wahltext(m.markt, x.wahl, d.hw?.kurz ?? d.h, d.aw?.kurz ?? d.a).replace('Unentschieden', 'Remis')} name={`${m.name}: ${wahltext(m.markt, x.wahl, d.h, d.a)}`} an={da?.markt === m.markt && da.wahl === x.wahl} klick={() => waehle({ art, liga, spiel: id, markt: m.markt, wahl: x.wahl, quote: x.quote, h: d.h, a: d.a })} />)}</div></section>)}</div>
    <p className="sgklein">Es zählt das Ergebnis samt Verlängerung, aber ohne Elfmeterschießen.</p></>;
}
function Schein({ l, setze, konto, gesperrt, fertig }: { l: Auswahl[]; setze: (l: Auswahl[]) => void; konto: number; gesperrt: boolean; fertig: () => void }) {
  const { tu, neu, melde } = useApp(), [text, setText] = useState('10'), [k, setK] = useState(0), [laeuft, setLaeuft] = useState(false); if (!l.length) return <p className="sgkarte sgleer">Dein Wettschein ist leer. Tippe bei einem Spiel auf eine Quote.</p>;
  const n = l.length, richtige = k && k < n ? k : n, einsatz = Number(text.replace(/\./g, '').replace(',', '.')), ok = einsatz >= 1 && einsatz <= konto, r = reihen(n, richtige);
  const ab = async () => { setLaeuft(true); const id = await tu(kern.wette({ einsatz, richtige, tipps: l.map(({ art, liga, spiel, markt, wahl }) => ({ art, liga, spiel, markt, wahl })) })); setLaeuft(false); if (id === undefined) return neu(); setze([]); neu(); melde('Deine Wette ist abgegeben.'); fertig(); };
  return <section className="sgkarte tibschein"><h2>{n === 1 ? 'Einzelwette' : richtige === n ? 'Kombiwette' : `System ${richtige} aus ${n}`}</h2><ul className="sgliste">{l.map(t => <li key={`${t.art}/${t.liga}/${t.spiel}`}><span><b>{wahltext(t.markt, t.wahl, t.h, t.a)}</b><small>{MAERKTE[t.markt].name}, {t.h} – {t.a}</small></span><b>{q(t.quote)}</b><button className="leise" aria-label={`Tipp zu ${t.h} gegen ${t.a} entfernen`} onClick={() => setze(l.filter(x => x !== t))}>×</button></li>)}</ul>
    {n > 2 && <label className="sgfeld">Wettart<select value={richtige} onChange={e => setK(+e.target.value)}>{Array.from({ length: n - 1 }, (_, i) => n - i).filter(x => reihen(n, x) <= 924).map(x => <option key={x} value={x}>{x === n ? 'Kombi: alle müssen stimmen' : `System ${x} aus ${n}, ${reihen(n, x)} Reihen`}</option>)}</select></label>}
    <label className="sgfeld">Einsatz in €<input inputMode="decimal" value={text} onChange={e => setText(e.target.value)} /></label><div className="sgchips">{[10, 50, 100, 500, 1000, 5000].filter(x => x <= konto).map(x => <button key={x} onClick={() => setText(String(x))}>{x.toLocaleString('de')}</button>)}<button onClick={() => setText(String(Math.min(100_000, Math.floor(konto))))}>Alles</button></div>
    <dl>{richtige === n ? <><dt>Gesamtquote</dt><dd>{q(l.reduce((x, t) => x * t.quote, 1))}</dd></> : <><dt>Einsatz je Reihe</dt><dd>{euro(Math.round(einsatz / r * 100) / 100 || 0)}</dd></>}<dt>Möglicher Gewinn</dt><dd><b>{euro(ok ? hoechstgewinn(einsatz, l.map(t => t.quote), richtige) : 0)}</b></dd></dl>
    {einsatz > konto && <p className="sgwarnung">So viel Geld hast du nicht auf dem Konto.</p>}<button className="sgknopf gross" disabled={!ok || laeuft || gesperrt} onClick={ab}>Wette abgeben</button><button className="leise" onClick={() => setze([])}>Schein leeren</button></section>;
}
const STAND = { offen: 'Offen', gewonnen: 'Gewonnen', verloren: 'Verloren', storno: 'Erstattet', ausgezahlt: 'Ausgezahlt' } as const;
function Meine() {
  const d = useAnsicht('wettscheine'), { tu, neu, melde } = useApp(); if (!d) return null; if (!d.length) return <p className="sgkarte sgleer">Du hast noch keine Wette abgegeben.</p>;
  const aus = async (id: number) => { const n = await tu(kern.wetteAuszahlen(id)); neu(); if (n !== undefined) melde(`${euro(n)} sind auf deinem Konto.`); };
  return <div className="tibmeine">{d.map(s => <section key={s.id} className={`sgkarte schein ${s.stand}`}><header><h2>{s.tipps.length === 1 ? 'Einzelwette' : s.richtige === s.tipps.length ? `Kombi mit ${s.tipps.length} Tipps` : `System ${s.richtige} aus ${s.tipps.length}`}</h2><em>{STAND[s.stand]}</em></header>
    <ul className="sgliste">{s.tipps.map((t, i) => <li key={i} className={t.aus}><span><b>{wahltext(t.markt, t.wahl, t.h, t.a)}</b><small>{t.h} – {t.a}{t.ende ? ` ${t.ende[0]}:${t.ende[1]}` : `, ${zeigeMitTag(t.datum)}`}</small><small>{MAERKTE[t.markt].name}, {t.wettbewerb}</small></span><b>{q(t.quote)}</b><i role="img" aria-label={t.aus === 'ja' ? 'Richtig' : t.aus === 'nein' ? 'Falsch' : t.aus ? 'Ohne Wertung' : 'Offen'}>{t.aus === 'ja' ? '✓' : t.aus === 'nein' ? '✗' : t.aus ? '–' : '•'}</i></li>)}</ul>
    <dl><dt>Einsatz</dt><dd>{euro(s.einsatz)}</dd>{s.stand === 'offen' ? <><dt>Möglicher Gewinn</dt><dd>{euro(s.moeglich)}</dd></> : <><dt>Auszahlung</dt><dd><b>{euro(s.auszahlung ?? 0)}</b></dd></>}</dl>{s.sofort !== null && <button className="sgknopf zweit" onClick={() => aus(s.id)}>Jetzt auszahlen: {euro(s.sofort)}</button>}</section>)}</div>;
}
