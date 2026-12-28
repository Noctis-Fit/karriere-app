/** Kalender: Monatsblatt mit allen Terminen. Ein angetippter Tag zeigt seine Termine und ist das Ziel der Simulation. */
import { useEffect, useRef, useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { wochentag } from '../kern/datum.ts';
import type { Etappe } from '../sitzung.ts';
import { kern } from './kern.ts';
import { Block } from './Zuhause.tsx';
import { Karte, Spielzeile, tageZwischen, useAnsicht, useApp, Wahl, Wappen, zeige, zeigeMitTag, type Seite } from './teile.tsx';

type Termin = ReturnType<Ansichten['kalender']>['termine'][number];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const monatName = (m: string) => `${MONATE[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
const versetzt = (m: string, n: number) => { const x = +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1 + n; return `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`; };
const tageIm = (m: string) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
const abstand = (von: string, bis: string) => { const n = tageZwischen(von, bis); return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n === -1 ? 'Gestern' : n > 0 ? `In ${n} Tagen` : `Vor ${-n} Tagen`; };
const seite = (t: Termin): Seite | null => t.spiel?.erg ? { art: 'bericht', id: t.spiel.id } : t.spiel ? t.spiel.gegner.id ? { art: 'verein', id: t.spiel.gegner.id } : null : t.spieler ? { art: 'spieler', id: t.spieler } : t.ziel === 'netz' ? { art: 'netz', id: 'gewitter' } : t.ziel && t.ziel !== 'spieler' ? { art: t.ziel } : null;

type Tempo = 'schnell' | 'woche' | 'tag';
/** Tage je Schritt und Pause danach in Millisekunden. Ohne Tage rechnet die App so schnell, wie das Gerät kann. */
const TEMPO: Record<Tempo, { name: string; text: string; tage?: number; pause: number }> = { schnell: { name: 'Schnell', text: 'So schnell, wie dein Gerät rechnet.', pause: 0 }, woche: { name: 'Woche für Woche', text: 'Nach jeder Woche eine kurze Pause, du kannst jederzeit anhalten.', tage: 7, pause: 900 }, tag: { name: 'Tag für Tag', text: 'Jeden Tag siehst du einzeln.', tage: 1, pause: 700 } };
const LEGENDE: [Termin['art'], string][] = [['frist', 'Frist'], ['vielleicht', 'Mögliche Pokalrunde'], ['wechsel', 'Transfer'], ['kader', 'Kader'], ['verein', 'Verein'], ['turnier', 'Turnier'], ['jugend', 'U19 und U17']];
const ORT = 'karriere-simulation', STANDARD = { spiele: true, nachrichten: true, tempo: 'schnell' as Tempo };
const lies = (): typeof STANDARD => { try { return { ...STANDARD, ...JSON.parse(localStorage.getItem(ORT) ?? '{}') }; } catch { return STANDARD; } };

function Zeile({ t, datum }: { t: Termin; datum?: boolean }) {
  const { gehe } = useApp(), s = seite(t), innen = <><i className={`marke-${t.art}`} aria-hidden="true" /><span><b>{t.titel}{t.spiel?.erg && ` ${t.spiel.erg[0]}:${t.spiel.erg[1]}${t.spiel.elfer ? ' i. E.' : t.spiel.verlaengert ? ' n. V.' : ''}`}</b>{t.text && <small>{t.text}</small>}</span>{datum && <em>{zeigeMitTag(t.datum).replace(/\d{4}$/, '')}</em>}</>;
  return <li>{s ? <button onClick={() => gehe(s)}>{innen}</button> : <div>{innen}</div>}</li>;
}
/** Die nächsten Termine für Home */
export function NaechsteTermine() {
  const d = useAnsicht('kalender'), { gehe } = useApp(); if (!d) return null; const l = d.termine.filter(t => t.datum >= d.heute && t.art !== 'jugend' && !(t.spiel?.erg)).slice(0, 4);
  return <Block zeichen="kalender" titel="Nächste Termine" alle={() => gehe({ art: 'kalender' })}><ul className="termine">{l.map((t, i) => <Zeile key={i} t={t} datum />)}</ul><button className="breitknopf" onClick={() => gehe({ art: 'kalender' })}>Kalender öffnen und simulieren</button></Block>;
}

export function Kalender() {
  const d = useAnsicht('kalender'), [monat, setMonat] = useState<string>(), [tag, setTag] = useState<string>(), [o, setO] = useState(lies), [ziel, setZiel] = useState<string>();
  if (!d) return null;
  const je = new Map<string, Termin[]>(); for (const t of d.termine) { const l = je.get(t.datum); if (l) l.push(t); else je.set(t.datum, [t]); }
  // Ohne eigene Auswahl steht das nächste Spiel als Ziel da.
  const vorschlag = d.termine.find(t => t.spiel && !t.spiel.erg && t.datum > d.heute)?.datum ?? d.termine.find(t => t.datum > d.heute)?.datum ?? d.heute, wahl = tag && tag >= d.von ? tag : vorschlag;
  const m = monat ?? (tag ?? d.heute).slice(0, 7), erster = `${m}-01`, leer = (wochentag(erster) + 6) % 7, tage = Array.from({ length: tageIm(m) }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`);
  const hier = je.get(wahl) ?? [], frei = wahl > d.heute && wahl <= d.bis, unterwegs = d.termine.filter(t => t.spiel && !t.spiel.erg && t.datum >= d.heute && t.datum < wahl).length;
  const setze = (n: Partial<typeof STANDARD>) => { const x = { ...o, ...n }; setO(x); try { localStorage.setItem(ORT, JSON.stringify(x)); } catch { /* Dann gilt die Auswahl nur bis zum Neuladen. */ } };
  return <div className="kalenderseite">
    <section className="karte kalender"><header><button aria-label="Vorheriger Monat" disabled={m <= d.von.slice(0, 7)} onClick={() => setMonat(versetzt(m, -1))}>‹</button><h1 aria-live="polite">{monatName(m)}</h1><button aria-label="Nächster Monat" disabled={m >= d.bis.slice(0, 7)} onClick={() => setMonat(versetzt(m, 1))}>›</button></header>
      <div className="wochentage" aria-hidden="true">{['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => <span key={x}>{x}</span>)}</div>
      <div className="blatt">{Array.from({ length: leer }, (_, i) => <span key={i} />)}{tage.map(x => {
        const l = je.get(x) ?? [], s = l.find(t => t.spiel)?.spiel, punkte = [...new Set(l.filter(t => !t.spiel).map(t => t.art))].slice(0, 4), k = `${x < d.heute ? ' vorbei' : x === d.heute ? ' heute' : ''}${x > d.heute && x < wahl ? ' weg' : ''}`;
        return <button key={x} className={`kaltag${k}`} aria-pressed={x === wahl} aria-current={x === d.heute ? 'date' : undefined} aria-label={`${zeigeMitTag(x)}${l.length ? `: ${l.map(t => t.titel).join(', ')}` : ''}`} disabled={x > d.bis || x < d.von} onClick={() => { setTag(x); setMonat(m); }}>
          <b>{+x.slice(8)}</b>{s && <><Wappen v={s.gegner} />{s.erg ? <small className={`ausgang ${s.ausgang}`}>{s.heim ? s.erg.join(':') : [...s.erg].reverse().join(':')}</small> : <small>{s.heim ? 'Heim' : 'Ausw.'}</small>}</>}{punkte.length > 0 && <span className="punkte">{punkte.map(p => <i key={p} className={`marke-${p}`} />)}</span>}</button>;
      })}</div>
      {m > d.saisonEnde.slice(0, 7) && <p className="hinweis">Der Spielplan der neuen Saison steht erst am 1. Juli fest.</p>}
      <p className="kallegende">{LEGENDE.filter(([a]) => d.termine.some(t => t.art === a && t.datum.startsWith(m))).map(([a, t]) => <span key={a}><i className={`marke-${a}`} />{t}</span>)}</p></section>
    <div><section className="karte tagkarte"><h2>{zeigeMitTag(wahl)}</h2><p className="unter">{abstand(d.heute, wahl)}</p>
      {frei && <><div className="simleiste"><button className="haupt breitknopf" onClick={() => setZiel(wahl)}>Bis {zeigeMitTag(wahl)} simulieren</button></div>
        <div className="tempowahl"><Wahl name="Tempo der Simulation" optionen={(Object.keys(TEMPO) as Tempo[]).map(t => [t, TEMPO[t].name])} wert={o.tempo} onWahl={t => setze({ tempo: t })} /><p className="unter">{(TEMPO[o.tempo] ?? TEMPO.schnell).text}</p></div>
        <label className="schalter"><input type="checkbox" checked={o.spiele} onChange={e => setze({ spiele: e.target.checked })} /><span>Eigene Spiele unterwegs berechnen<small>{o.spiele ? unterwegs ? `${unterwegs === 1 ? 'Ein Spiel wird' : `${unterwegs} Spiele werden`} mindestens berechnet.` : 'Bis dahin ist kein eigenes Spiel angesetzt.' : 'Die Simulation hält vor jedem eigenen Spiel an.'}</small></span></label>
        <label className="schalter"><input type="checkbox" checked={o.nachrichten} onChange={e => setze({ nachrichten: e.target.checked })} /><span>Bei wichtigen Nachrichten anhalten<small>Zum Beispiel bei Angeboten für dich oder deine Spieler.</small></span></label></>}
      {hier.length ? <ul className="termine">{hier.map((t, i) => <Zeile key={i} t={t} />)}</ul> : <p className="keine">An diesem Tag steht nichts an.</p>}
      {frei && hier.some(t => t.spiel) && <p className="hinweis">Das Spiel an diesem Tag bleibt offen. Du kannst es live spielen oder berechnen lassen.</p>}</section>
      <Karte titel="Als Nächstes"><ul className="termine">{d.termine.filter(t => t.datum >= d.heute && t.art !== 'jugend' && !t.spiel?.erg).slice(0, 8).map((t, i) => <Zeile key={i} t={t} datum />)}</ul></Karte></div>
    {ziel && <Lauf bis={ziel} o={o} zu={() => { setZiel(undefined); setTag(undefined); setMonat(undefined); }} />}
  </div>;
}

/** Läuft Etappe für Etappe bis zum Ziel, zeigt den Fortschritt und danach, was passiert ist. */
function Lauf({ bis, o, zu }: { bis: string; o: typeof STANDARD; zu: () => void }) {
  const { tu, neu, gehe } = useApp(), k = useAnsicht('kopf'), [e, setE] = useState<Etappe | null>(null), [alle, setAlle] = useState<Etappe['spiele']>([]), [von, setVon] = useState<string>(), [laeuft, setLaeuft] = useState(false), stopp = useRef(false), rechnet = useRef(false), tempo = TEMPO[o.tempo] ?? TEMPO.schnell;
  const los = async () => {
    if (rechnet.current) return; rechnet.current = true; stopp.current = false; setLaeuft(true); let x: Etappe | undefined;
    do { x = await tu(kern.simuliere(bis, { spiele: o.spiele, nachrichten: o.nachrichten, tage: tempo.tage })); if (!x) break; const y = x; setE(y); setVon(v => v ?? y.datum); if (y.spiele.length) setAlle(l => [...l, ...y.spiele]); if (!y.halt && tempo.pause) await new Promise(r => setTimeout(r, tempo.pause)); } while (!x.halt && !stopp.current);
    if (x && !x.halt) await tu(kern.simulationEnde()); rechnet.current = false; setLaeuft(false); neu(); if (!x) zu();
  };
  useEffect(() => { void los(); }, []);
  useEffect(() => () => { stopp.current = true; }, []);
  const heute = e?.datum ?? k?.datum, start = von ?? heute, weg = heute && start ? Math.max(0.02, Math.min(1, tageZwischen(start, heute) / Math.max(1, tageZwischen(start, bis)))) : 0.02, fertig = !laeuft && !!e;
  const titel = !fertig ? heute ? zeigeMitTag(heute) : 'Es geht los' : e.halt === 'ziel' ? `Angekommen: ${zeigeMitTag(e.datum)}` : e.halt === 'amt' ? 'Dein Amt hat sich geändert' : `Angehalten: ${zeigeMitTag(e.datum)}`;
  const heim = () => { zu(); gehe({ art: 'zentrale' }); };
  return <div className="schleier"><div className="fenster lauf" role="dialog" aria-modal="true" aria-label="Simulation"><header><h2>{titel}</h2></header><div className="rolle">
    <div className="laufbalken" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(weg * 100)}><i style={{ width: `${weg * 100}%` }} /></div><p className="unter">{fertig && e.halt === 'ziel' ? 'Alles gespeichert.' : `Ziel: ${zeigeMitTag(bis)}`}</p>
    {fertig && e.halt === 'spiel' && <p>Heute ist dein Spiel. Spiele es oben über „Spiel live“ oder lass es berechnen.</p>}
    {fertig && e.post.length > 0 && <ul className="post">{e.post.map(p => <li key={p.id}><span className="von">{p.von}</span><small>{zeige(e.datum)}</small><b>{p.titel}</b><p>{p.text}</p></li>)}</ul>}
    {alle.length > 0 && <><h3>{alle.length === 1 ? 'Dein Spiel' : `Deine ${alle.length} Spiele`}</h3><div className="laufspiele">{[...alle].reverse().map(s => fertig ? <Spielzeile key={s.id} s={s} tag /> : <Spielzeile key={s.id} s={{ ...s, eigenes: false }} />)}</div></>}
    </div><div className="fuss lauffuss">{!fertig ? <button className="breitknopf" onClick={() => { stopp.current = true; }}>Anhalten</button> : <>
      {e.halt !== 'ziel' && e.halt !== 'amt' && e.halt !== 'spiel' && <button className="haupt" onClick={() => void los()}>Weiter bis {zeigeMitTag(bis).replace(/\d{4}$/, '')}</button>}
      {e.halt === 'nachricht' && <button onClick={() => { zu(); gehe({ art: 'post' }); }}>Zu den Nachrichten</button>}
      {e.halt === 'spiel' || e.halt === 'amt' ? <button className="haupt" onClick={heim}>{e.halt === 'spiel' ? 'Zum Spiel' : 'Zur Karriere'}</button> : <button className={e.halt === 'ziel' ? 'haupt' : ''} onClick={zu}>Zum Kalender</button>}</>}</div></div></div>;
}
