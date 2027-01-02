/** Talkshows und Pressekonferenzen ansehen: 3D-Bild mit wechselnder Kamera, Untertitel, Kapitel und die eigenen Antworten. */
import { useEffect, useRef, useState } from 'react';
import type { showansichten } from '../showansichten.ts';
import { film, geht3d } from './fotostudio.ts';
import { kern } from './kern.ts';
import { Icon, sparsam } from './Netzteile.tsx';
import { misch, zeichne } from './szenen.ts';
import { Karte, useAnsicht, useApp, zeige } from './teile.tsx';

type Daten = NonNullable<ReturnType<typeof showansichten.sendung>>;
const dauer = (t: string) => 1500 + t.length * 52, tsd = (n: number) => `${(n / 1e6).toLocaleString('de', { maximumFractionDigits: 2 })} Mio.`;

/** Das laufende Bild. Es zeichnet mit 30 Bildern je Sekunde, solange es zu sehen ist, und steht bei Pause still. */
function Studiobild({ d, sprecher, laeuft, titel }: { d: Daten; sprecher?: number; laeuft: boolean; titel: string }) {
  const ref = useRef<HTMLCanvasElement>(null), jetzt = useRef({ sprecher, laeuft }), zeit = useRef(0); jetzt.current = { sprecher, laeuft }; const figuren = JSON.stringify(d.leute);
  useEffect(() => {
    const k = ref.current!, c = k.getContext('2d')!, leute = JSON.parse(figuren) as Daten['leute']; let bild = 0, letzte = 0, sichtbar = true, stand = '';
    const male = () => {
      const q = Math.min(2, devicePixelRatio || 1), b = Math.round(k.clientWidth * q), h = Math.round(k.clientHeight * q), s = jetzt.current.sprecher; if (!b || !h) return false; if (k.width !== b || k.height !== h) { k.width = b; k.height = h; stand = ''; }
      if (!geht3d()) { zeichne(c, b, h, { motiv: d.motiv, farbe: d.farbe, saat: d.saat + (s ?? 0) }, zeit.current); return true; }
      if (film(c, b, h, { motiv: d.motiv, farbe: d.farbe, saat: d.saat, leute, ...(s !== undefined && { sprecher: s }) }, zeit.current)) return true;
      const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, misch(d.farbe, -0.55)); v.addColorStop(1, '#0d0e10'); c.fillStyle = v; c.fillRect(0, 0, b, h); return false;
    };
    // In der Pause genügt ein Bild je Einstellung. Das schont den Akku.
    const lauf = (t: number) => { bild = requestAnimationFrame(lauf); if (t - letzte < 32 || !sichtbar) return; const { sprecher: s, laeuft: l } = jetzt.current; if (l && letzte) zeit.current += Math.min(0.1, (t - letzte) / 1000); letzte = t; const neu = `${s}/${k.clientWidth}/${k.clientHeight}`; if (!l && stand === neu) return; stand = male() ? neu : ''; };
    const blick = new IntersectionObserver(l => { sichtbar = l.at(-1)!.isIntersecting; }); blick.observe(k); bild = requestAnimationFrame(lauf);
    return () => { cancelAnimationFrame(bild); blick.disconnect(); k.width = k.height = 0; };
  }, [figuren, d.id]);
  return <canvas ref={ref} className="bild" role="img" aria-label={titel} />;
}

export function Sendung({ id }: { id: number }) {
  const d = useAnsicht('sendung', id), { tu, neu, gehe } = useApp(), [nr, setNr] = useState(0), [laeuft, setLaeuft] = useState(() => !sparsam()), [wartet, setWartet] = useState(false), liste = useRef<HTMLOListElement>(null), z = d?.zeilen[Math.min(nr, d.zeilen.length - 1)], frage = z?.frage ?? null, letzte = !!d && nr >= d.zeilen.length - 1;
  useEffect(() => { if (!z || frage || !laeuft) return; const u = setTimeout(() => letzte ? setLaeuft(false) : setNr(n => n + 1), dauer(z.text)); return () => clearTimeout(u); }, [z?.nr, z?.text, !!frage, laeuft, letzte]);
  useEffect(() => { const f = () => { if (document.hidden) setLaeuft(false); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  // Der Mitschnitt rollt nur in seinem eigenen Kasten mit.
  useEffect(() => { const l = liste.current, x = l?.children[nr] as HTMLElement | undefined; if (l && x) l.scrollTo({ top: x.offsetTop - l.offsetTop - l.clientHeight / 2 + x.clientHeight / 2, behavior: sparsam() ? 'auto' : 'smooth' }); }, [nr]);
  if (!d) return <Karte><p className="leer">Diese Sendung ist nicht mehr im Archiv.</p></Karte>; if (!z) return null;
  const wer = d.gaeste[z.wer], anfang = d.kapitel.some(k => k.ab === nr), total = z.platz < 0 || nr === 0 || (anfang && nr > 0 && z.wer === 0) || nr % 9 === 8, kapitel = d.kapitel.filter(k => k.ab <= nr).at(-1)!;
  const antworte = async (i: number) => { if (wartet) return; setWartet(true); await tu(kern.sendungsantwort(id, i)); neu(); setWartet(false); setLaeuft(true); }, springe = (n: number) => setNr(Math.max(0, Math.min(d.zeilen.length - 1, n)));
  return <><h1>{d.sendername}</h1><p className="unter">{d.art === 'presse' ? d.titel : `Folge ${d.nr}: ${d.titel}`}, {zeige(d.datum)}{d.zuschauer > 0 && `. ${tsd(d.zuschauer)} haben zugesehen`}</p>
    <div className="sendung"><div className="sendungsbild"><Studiobild d={d} sprecher={z.platz < 0 ? -1 : total ? undefined : z.platz} laeuft={laeuft && !frage} titel={`${wer.name} spricht`} />
      {(!total || d.art === 'presse') && <div className="sendungszeichen" style={{ '--s': d.farbe } as React.CSSProperties}><b>{d.sendername}</b><small>{d.art === 'presse' ? d.titel : kapitel.titel}</small></div>}
      <div className={`bauchbinde${z.quak ? ' quak' : ''}`} style={{ '--s': d.farbe } as React.CSSProperties}><span><b>{wer.name}</b><small>{wer.rolle}</small></span><p aria-live="polite">{frage ? 'Du bist dran.' : z.text}</p></div></div>
      {frage ? <div className="sendungsfrage"><b>{d.zeilen[nr - 1]?.text}</b>{frage.map((a, i) => <button key={i} disabled={wartet} onClick={() => antworte(i)}>{a}</button>)}</div>
        : <div className="sendungstasten"><button aria-label="Vorherige Wortmeldung" disabled={nr === 0} onClick={() => springe(nr - 1)}>‹</button><button className="haupt" onClick={() => { if (letzte && !laeuft) setNr(0); setLaeuft(!laeuft); }}>{!laeuft && <Icon n="spiel" voll />}{laeuft ? 'Anhalten' : letzte ? 'Von vorn' : 'Abspielen'}</button><button aria-label="Nächste Wortmeldung" disabled={letzte} onClick={() => springe(nr + 1)}>›</button></div>}
      <div className="sendungsbalken" role="img" aria-label={`Wortmeldung ${nr + 1} von ${d.zeilen.length}`}><i style={{ width: `${(nr + 1) / d.zeilen.length * 100}%`, background: d.farbe }} /></div>
      {d.kapitel.length > 1 && <div className="arten kapitel">{d.kapitel.map(k => <button key={k.ab} aria-pressed={k === kapitel} onClick={() => setNr(k.ab)}>{k.titel}</button>)}</div>}</div>
    <div className="raster"><Karte titel="Mitschnitt"><ol className="mitschnitt" ref={liste}>{d.zeilen.map(x => <li key={x.nr} className={`${x.nr === nr ? 'jetzt' : ''}${d.gaeste[x.wer].art === 'ich' ? ' ich' : ''}`}><button className="link" onClick={() => setNr(x.nr)}><b>{d.gaeste[x.wer].name}</b><span>{x.frage ? 'Deine Antwort fehlt noch.' : x.text}</span></button></li>)}</ol></Karte>
      <Karte titel={d.art === 'presse' ? 'Im Saal' : 'In der Runde'} eng><ul className="liste">{d.gaeste.map((g, i) => <li key={i}>{g.spieler ? <button onClick={() => gehe({ art: 'spieler', id: g.spieler! })}><span>{g.name}</span><small>{g.rolle}</small></button> : <div><span>{g.name}</span><small>{g.rolle}</small></div>}</li>)}</ul></Karte></div></>;
}

/** Pressekonferenz, Einladungen und das Archiv der Talkshows für die Seite „Medien“ */
export function Sendungskarten() {
  const d = useAnsicht('shows'), { tu, neu, gehe, melde } = useApp(), [wahl, setWahl] = useState(false); if (!d) return null;
  const zu = (id: number) => gehe({ art: 'sendung', id }), e = d.einladung, antworte = async (was: string) => { await tu(kern.einladung(was)); setWahl(false); neu(); };
  return <>{d.dabei && <Karte titel="Pressekonferenz">{d.termin ? <><p>{d.termin.titel}. {d.termin.id ? 'Die Journalisten warten noch auf deine Antworten.' : 'Drei Fragen, dann ist der Saal wieder leer. Gehst du nicht hin, passiert nichts Schlimmes.'}</p><button className="haupt" onClick={async () => { const id = d.termin!.id ?? await tu(kern.haltePresse()); if (id) { neu(); zu(id); } }}>{d.termin.id ? 'Weiter antworten' : 'Zur Pressekonferenz'}</button></> : <p className="unter">Die nächste findet am Tag vor deinem nächsten Spiel statt und eine weitere nach dem Abpfiff.</p>}
      {d.presse.length > 0 && <ul className="liste sendungsliste">{d.presse.slice(0, 4).map(s => <li key={s.id}><button onClick={() => zu(s.id)}><span>{s.titel}</span><small>{zeige(s.datum)}</small></button></li>)}</ul>}</Karte>}
    <Karte titel="Talkshows" rechts={d.frosch > 0 ? <small>{d.frosch} € im Floskelfrosch</small> : undefined}>
      {e && <div className="einladung"><b>{e.status === 'offen' ? `${e.gastgeber} lädt dich ein` : e.status === 'ich' ? 'Du bist zu Gast' : `${e.vertreter} geht hin`}</b><p>{e.name} am {zeige(e.datum)}.</p>{wahl ? <div className="auswahl">{d.vertretung.map(p => <button key={p.name} onClick={() => antworte(p.name)}>{p.name}<small>{p.rolle}</small></button>)}<button onClick={() => setWahl(false)}>Zurück</button></div>
        : <div className="antworten">{e.status !== 'ich' && <button className="haupt" onClick={() => antworte('ich')}>Selbst hingehen</button>}{d.vertretung.length > 0 && <button onClick={() => setWahl(true)}>Jemanden schicken</button>}<button onClick={() => antworte('abgesagt')}>Absagen</button></div>}</div>}
      <div className="programm">{d.programm.map(p => <div key={p.id}><i style={{ background: p.farbe }}>{p.kurz}</i><span><b>{p.name}</b><small>{p.wann}</small></span>{p.anfragbar && <button onClick={async () => { const t = await tu(kern.showanfrage(p.id)); if (t) melde(t); neu(); }}>Als Gast anfragen</button>}</div>)}</div>
      {d.sendungen.length ? <ul className="liste sendungsliste">{d.sendungen.map(s => <li key={s.id}><button onClick={() => zu(s.id)}><span>{s.art === 'graetsche' ? 'Sonntagsgrätsche' : 'Sofakonferenz'}, Folge {s.nr}{s.offen ? <em> wartet auf dich</em> : s.dabei ? <em> mit dir</em> : null}<small>{s.gaeste.join(', ')}</small></span><small>{zeige(s.datum)}</small></button></li>)}</ul> : <p className="unter">Die erste Sendung läuft nach den ersten Spielen der Saison.</p>}</Karte></>;
}
/** Führt aus einem Ausschnitt zur ganzen Sendung */
export function Sendungstaste({ id }: { id: number }) { const { gehe } = useApp(); return <button className="link sendungstaste" onClick={() => gehe({ art: 'sendung', id })}><Icon n="spiel" voll />Ganze Sendung ansehen</button>; }
/** Hinweis auf eine anstehende Pressekonferenz oder offene Fragen. Der Spielbericht nennt sein `spiel` und zeigt nur die Runde dazu. */
export function Pressehinweis({ spiel }: { spiel?: string }) {
  const d = useAnsicht('shows'), { tu, neu, gehe } = useApp(), t = d?.termin && (!spiel || d.termin.spiel === spiel) ? d.termin : null, s = spiel ? undefined : d?.sendungen.find(x => x.offen);
  return <>{s && <button className="hinweisband" onClick={() => gehe({ art: 'sendung', id: s.id })}>Du bist auf Sendung: Der Gastgeber wartet auf deine Antworten</button>}{t && <button className="hinweisband" onClick={async () => { const id = t.id ?? await tu(kern.haltePresse()); if (id) { neu(); gehe({ art: 'sendung', id }); } }}>Pressekonferenz {t.titel[0].toLowerCase() + t.titel.slice(1)}</button>}</>;
}
