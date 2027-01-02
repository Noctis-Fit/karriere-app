/** Die drei Netzwerke Meckerecke, Linsensalat und Zappelfilm: Feed, Suche, Mitteilungen, Nachrichten und Profile. */
import { useEffect, useRef, useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import type { Netzbeitrag } from '../netzansichten.ts';
import type { Netzname } from '../kern/typen.ts';
import { Verfassen, type Vorgabe } from './Netzpost.tsx';
import { Avatar, Beitragsbild, Beitragskarte, Haken, Icon, Netzlogo, useMache, zahl, type Iconname, type Wege } from './Netzteile.tsx';
import { raeumeVideos } from '../speicher/videos.ts';
import { kern } from './kern.ts';
import { Fenster, geld, useAnsicht, useApp, Wahl, zeige } from './teile.tsx';
import { Live, Filmfeed } from './Zappelfilm.tsx';

type Ort = { art: 'feed' } | { art: 'suche'; q: string } | { art: 'post'; chat?: string } | { art: 'profil'; id: string };
type D = NonNullable<ReturnType<Ansichten['netz']>>;
export function Netz({ netz, start }: { netz: Netzname; start?: string }) {
  const d = useAnsicht('netz', netz), mache = useMache(), { melde } = useApp(), [orte, setOrte] = useState<Ort[]>([start ? { art: 'profil', id: start } : { art: 'feed' }]), [schreibt, setSchreibt] = useState<Vorgabe | null>(null), [live, setLive] = useState(false), ort = orte.at(-1)!;
  useEffect(() => { void kern.videos().then(v => raeumeVideos(v.platz, v.ids)).catch(() => {}); }, []);
  const nach = (o: Ort, frisch = false) => { setOrte(l => frisch ? [o] : [...l, o]); scrollTo(0, 0); };
  if (!d) return null;
  const wege: Wege = { netz, mache, profil: id => nach({ art: 'profil', id }), tag: q => nach({ art: 'suche', q }), zitiere: (b, duett) => d.sperre ? melde(d.sperre) : setSchreibt({ zitat: b, duett }) };
  const Knopf = ({ o, n, name, neu }: { o: Ort; n: Iconname; name: string; neu?: number }) => <button className="akt" aria-label={name} aria-current={ort.art === o.art && (o.art !== 'profil' || (ort as { id: string }).id === 'ich') ? 'page' : undefined} onClick={() => nach(o, true)}><Icon n={n} />{!!neu && <em>{neu}</em>}</button>;
  return <div className={`netz ${netz}`}><h1 className="netzkopf"><Netzlogo n={netz} /><span>{d.name}</span></h1>
    <div className="netzleiste" role="group" aria-label={d.name}><Knopf o={{ art: 'feed' }} n="haus" name="Startseite" /><Knopf o={{ art: 'suche', q: '' }} n="suche" name="Suchen und Trends" />
      <button className="haupt neuer" aria-label="Neuer Beitrag" disabled={!!d.sperre} title={d.sperre ?? undefined} onClick={() => setSchreibt({})}><Icon n="plus" /></button><Knopf o={{ art: 'post' }} n="glocke" name="Mitteilungen und Nachrichten" neu={d.neueHinweise + d.neueChats} /><Knopf o={{ art: 'profil', id: 'ich' }} n="profil" name="Mein Profil" /></div>
    {orte.length > 1 && <button className="zurueck" onClick={() => setOrte(l => l.slice(0, -1))}>‹ {orte.at(-2)!.art === 'feed' ? 'Zum Feed' : 'Zurück'}</button>}
    {ort.art === 'feed' ? <Feed d={d} wege={wege} live={() => setLive(true)} /> : ort.art === 'suche' ? <Suche key={ort.q} d={d} q={ort.q} wege={wege} /> : ort.art === 'post' ? <Post netz={netz} chat={ort.chat} wege={wege} oeffne={chat => nach({ art: 'post', chat })} /> : <Profil key={ort.id} netz={netz} id={ort.id} wege={wege} schreibe={id => nach({ art: 'post', chat: id })} />}
    {schreibt && <Verfassen netz={netz} vorgabe={schreibt} zu={() => setSchreibt(null)} fertig={() => { setSchreibt(null); nach({ art: 'profil', id: 'ich' }, true); }} />}
    {live && <Live zu={() => setLive(false)} />}</div>;
}
function Werbung({ d, wege }: { d: D; wege: Wege }) {
  const k = d.koop; if (!k) return null;
  return <section className="karte koop"><b>{k.firma} möchte mit dir werben</b><p>{geld(k.summe)} für einen Beitrag über {k.ware}. Das Geld geht in das Transferbudget. Gilt bis {zeige(k.frist)}.</p><div className="leiste"><button className="haupt" onClick={() => wege.mache({ art: 'koop', ja: true })}>Annehmen</button><button onClick={() => wege.mache({ art: 'koop', ja: false })}>Ablehnen</button></div></section>;
}
/** Laufende Streitigkeiten. Jede Einmischung ist nur einmal möglich. */
function Beef({ d, wege }: { d: D; wege: Wege }) {
  const [laeuft, setLaeuft] = useState(false), los = async (id: number, was: 'a' | 'b' | 'schlichten' | 'oel') => { setLaeuft(true); await wege.mache({ art: 'fehde', id, was }); setLaeuft(false); };
  return <>{d.beef.map(f => <section key={f.id} className="karte beef"><header><h2>Beef</h2><small>{f.titel}</small></header>
    <div className="beefduell"><button className="link" onClick={() => f.a.id && wege.profil(f.a.id)}><Avatar k={f.a} gross /><b>{f.a.name}</b></button><span>gegen</span><button className="link" onClick={() => f.b.id && wege.profil(f.b.id)}><Avatar k={f.b} gross /><b>{f.dich ? 'Dich' : f.b.name}</b></button></div>
    <div className="hitze" role="img" aria-label={`Hitze ${Math.round(f.hitze)} von 100`}><i style={{ width: `${f.hitze}%` }} /></div>
    {f.worte.map(x => <blockquote key={x.id} className="zitat"><b>{x.name}</b><p>{x.text}</p></blockquote>)}
    {!d.dabei ? null : f.gewaehlt ? <p className="unter">Du hast dich dazu geäußert. Mal sehen, wie es weitergeht.</p> : <div className="mitmischen">{!f.dich && <button disabled={laeuft} onClick={() => los(f.id, 'a')}>Für {f.a.name}</button>}<button disabled={laeuft} onClick={() => los(f.id, 'b')}>{f.dich ? 'Kontern' : `Für ${f.b.name}`}</button><button disabled={laeuft} onClick={() => los(f.id, 'schlichten')}>Schlichten</button><button disabled={laeuft} onClick={() => los(f.id, 'oel')}>Öl ins Feuer</button></div>}</section>)}</>;
}
function Feed({ d, wege, live }: { d: D; wege: Wege; live: () => void }) {
  const [was, setWas] = useState<'fuer' | 'folge'>('fuer'), [story, setStory] = useState<number | null>(null), l = was === 'fuer' ? d.fuerDich : d.folgeIch, [ordnung, setOrdnung] = useState<number[]>([]);
  // Die Reihenfolge bleibt beim Antippen stehen und ändert sich erst mit neuen Beiträgen.
  const ids = l.map(b => b.id), menge = [...ids].sort((a, b) => a - b).join(), alt = useRef(''); useEffect(() => { if (alt.current !== was + menge) { alt.current = was + menge; setOrdnung(ids); } });
  const fest = (ordnung.length === ids.length && ordnung.every(i => ids.includes(i)) ? ordnung : ids).map(i => l.find(b => b.id === i)!);
  const reiter = <Wahl name="Feed" wert={was} optionen={[['fuer', 'Für dich'], ['folge', 'Folge ich']]} onWahl={setWas} />;
  if (d.netz === 'zappelfilm') return <><div className="leiste mitte">{reiter}{d.live && <button onClick={live}><Icon n="live" />Livestream</button>}</div><Werbung d={d} wege={wege} />{fest.length ? <Filmfeed key={was} l={fest} wege={wege} /> : <p className="leer">Hier ist noch nichts. Folge ein paar Konten.</p>}</>;
  return <div className="netzraster"><div className="strom">
    {d.storys.length > 0 && <div className="storyleiste">{d.storys.map((s, i) => <button key={s.konto.id} className="link" onClick={() => setStory(i)}><Avatar k={s.konto} gross ring={s.neu ? 'neu' : 'alt'} /><small>{s.konto.id === 'ich' ? 'Deine Story' : s.konto.name}</small></button>)}</div>}
    {d.netz === 'meckerecke' && <Beef d={d} wege={wege} />}<div className="leiste">{reiter}</div>{fest.map(b => <Beitragskarte key={b.id} b={b} wege={wege} />)}{!fest.length && <p className="leer">Hier ist noch nichts. Folge ein paar Konten oder lass die Zeit weiterlaufen.</p>}</div>
    <aside><Werbung d={d} wege={wege} /><Trends d={d} wege={wege} /><Vorschlaege l={d.vorschlaege} wege={wege} /></aside>
    {story !== null && <Storys gruppen={d.storys} ab={story} wege={wege} zu={() => setStory(null)} />}</div>;
}
const Trends = ({ d, wege }: { d: D; wege: Wege }) => d.trends.length ? <section className="karte"><header><h2>Trends</h2></header><ol className="trends">{d.trends.map(t => <li key={t.name}><button className="link" onClick={() => wege.tag(t.name)}><b>{t.name}</b><small>{zahl(t.beitraege)} Beiträge</small></button></li>)}</ol></section> : null;
type K = D['vorschlaege'][0];
function Kontozeile({ k, wege }: { k: K; wege: Wege }) { return <li><button className="link konto" onClick={() => wege.profil(k.id)}><Avatar k={k} /><span><b>{k.name}{k.verifiziert && <Haken />}</b><small>{zahl(k.follower)} Follower</small></span></button>{k.id !== 'ich' && <Folgen k={k} wege={wege} />}</li>; }
const Folgen = ({ k, wege }: { k: Pick<K, 'id' | 'folge' | 'name'>; wege: Wege }) => <button className={k.folge ? '' : 'haupt'} aria-label={`${k.name} ${k.folge ? 'nicht mehr folgen' : 'folgen'}`} onClick={() => wege.mache({ art: 'folge', netz: wege.netz, konto: k.id })}>{k.folge ? 'Gefolgt' : 'Folgen'}</button>;
const Vorschlaege = ({ l, wege }: { l: K[]; wege: Wege }) => l.length ? <section className="karte"><header><h2>Wem folgen?</h2></header><ul className="konten">{l.map(k => <Kontozeile key={k.id} k={k} wege={wege} />)}</ul></section> : null;

function Suche({ d, q, wege }: { d: D; q: string; wege: Wege }) {
  const [t, setT] = useState(q), r = useAnsicht('netzsuche', d.netz, t), leer = t.trim().length < 2;
  return <><input className="suchfeld" type="search" aria-label="Konten, Wörter oder Schlagwörter suchen" placeholder="Spieler, Verein oder #Schlagwort" value={t} onChange={e => setT(e.target.value)} />
    {leer ? <div className="raster"><Trends d={d} wege={wege} /><Vorschlaege l={d.vorschlaege} wege={wege} /></div> : r && <>{r.konten.length > 0 && <section className="karte"><ul className="konten">{r.konten.map(k => <Kontozeile key={k.id} k={k} wege={wege} />)}</ul></section>}<Liste l={r.beitraege} netz={d.netz} wege={wege} />{!r.konten.length && !r.beitraege.length && <p className="leer">Nichts gefunden.</p>}</>}</>;
}
/** Meckerecke zeigt Beiträge untereinander, die Bildnetzwerke als Raster. Ein Tipp öffnet den ganzen Beitrag. */
function Liste({ l, netz, wege }: { l: Netzbeitrag[]; netz: Netzname; wege: Wege }) {
  const [auf, setAuf] = useState<number | null>(null), b = l.find(x => x.id === auf); if (!l.length) return null;
  if (netz === 'meckerecke') return <div className="strom">{l.map(x => <Beitragskarte key={x.id} b={x} wege={wege} />)}</div>;
  const weiter: Wege = { ...wege, profil: id => { setAuf(null); wege.profil(id); }, tag: t => { setAuf(null); wege.tag(t); }, zitiere: (x, d) => { setAuf(null); wege.zitiere(x, d); } };
  return <><div className={`kachelraster ${netz}`}>{l.map(x => <button key={x.id} aria-label={x.text} onClick={() => setAuf(x.id)}><Beitragsbild b={x} art={netz === 'zappelfilm' ? 'voll' : 'quadrat'} />{x.angeheftet && <small className="fest">Angeheftet</small>}<span><Icon n={netz === 'zappelfilm' ? 'spiel' : 'stern'} voll />{zahl(netz === 'zappelfilm' ? x.aufrufe : x.likes)}</span></button>)}</div>
    {b && <Fenster titel={b.konto.name} zu={() => setAuf(null)}>{netz === 'zappelfilm' ? <Filmfeed l={[b]} wege={weiter} klein /> : <Beitragskarte b={b} wege={weiter} offen />}</Fenster>}</>;
}

function Profil({ netz, id, wege, schreibe }: { netz: Netzname; id: string; wege: Wege; schreibe: (id: string) => void }) {
  const p = useAnsicht('netzprofil', netz, id), { gehe } = useApp(), [was, setWas] = useState<'beitraege' | 'geteilt' | 'gemerkt' | 'archiv' | 'konten'>('beitraege'), [aendert, setAendert] = useState(false), [story, setStory] = useState<number | null>(null); if (!p) return null;
  const liste = was === 'konten' ? [] : p[was], storys = was === 'archiv';
  return <><section className="profil"><Avatar k={p} gross /><div className="zahlen"><span><b>{zahl(p.beitraege.length)}</b>Beiträge</span><span><b>{zahl(p.follower)}</b>Follower</span><span><b>{zahl(p.folgtZahl)}</b>Gefolgt</span></div>
    <div className="wer"><h2>{p.name}{p.verifiziert && <Haken />}</h2><small>@{p.handle}</small><p>{p.bio}</p>{p.quote && <small>{p.quote[0] + p.quote[1] ? `Gerüchte in deiner Karriere: ${p.quote[0]} richtig, ${p.quote[1]} falsch` : 'Noch kein Gerücht hat sich geklärt.'}</small>}{p.plus !== null && <small>{p.plus >= 0 ? '+' : '−'}{zahl(Math.abs(p.plus))} Follower in dieser Woche, {zahl(p.likes)} Mal „Gefällt mir“</small>}</div>
    <div className="leiste">{p.ich ? <button onClick={() => setAendert(true)}>Profil bearbeiten</button> : <><Folgen k={p} wege={wege} /><button onClick={() => schreibe(p.id)}>Nachricht</button><button onClick={() => wege.mache({ art: 'stumm', konto: p.id })}>{p.stumm ? 'Nicht mehr stumm' : 'Stumm'}</button></>}{p.spieler && <button onClick={() => gehe({ art: 'spieler', id: p.spieler! })}>Spielerdaten</button>}{p.verein && <button onClick={() => gehe({ art: 'verein', id: p.verein! })}>Zum Verein</button>}</div></section>
    {p.highlights.length > 0 && <div className="storyleiste">{p.highlights.map((b, i) => <button key={b.id} className="link" onClick={() => setStory(i)}><span className="rund"><Beitragsbild b={b} /></span><small>{b.text}</small></button>)}</div>}
    {p.ich && <div className="leiste"><Wahl name="Bereich" wert={was} optionen={[['beitraege', 'Beiträge'], ['geteilt', 'Geteilt'], ['gemerkt', 'Gemerkt'], ...(netz === 'linsensalat' ? [['archiv', 'Storys'] as ['archiv', string]] : []), ['konten', 'Gefolgt']]} onWahl={setWas} /></div>}
    {was === 'konten' ? <><section className="karte"><ul className="konten">{p.gefolgt.map(k => <li key={k!.id}><button className="link konto" onClick={() => wege.profil(k!.id)}><Avatar k={k!} /><span><b>{k!.name}{k!.verifiziert && <Haken />}</b><small>@{k!.handle}</small></span></button><Folgen k={{ ...k!, folge: true }} wege={wege} /></li>)}</ul>{!p.gefolgt.length && <p className="unter">Du folgst noch niemandem.</p>}</section>{p.stumme.length > 0 && <section className="karte"><header><h2>Stummgeschaltet</h2></header><ul className="konten">{p.stumme.map(k => <li key={k!.id}><span className="konto"><Avatar k={k!} /><b>{k!.name}</b></span><button onClick={() => wege.mache({ art: 'stumm', konto: k!.id })}>Aufheben</button></li>)}</ul></section>}</>
      : storys ? <div className="kachelraster zappelfilm">{liste.map(b => <button key={b.id} aria-label={`${b.text}, als Highlight speichern`} onClick={() => wege.mache({ art: 'highlight', id: b.id })}><Beitragsbild b={b} art="voll" /><span>Als Highlight</span></button>)}</div> : <Liste l={liste} netz={netz} wege={wege} />}
    {!liste.length && was !== 'konten' && <p className="leer">{{ beitraege: p.ich ? 'Du hast hier noch nichts veröffentlicht.' : 'In dieser Karriere noch keine Beiträge.', geteilt: 'Du hast noch nichts geteilt.', gemerkt: 'Du hast dir noch nichts gemerkt.', archiv: 'Zurzeit gibt es keine alten Storys. Sie bleiben zwei Wochen im Archiv.' }[was]}</p>}
    {aendert && <Profilform p={p} zu={() => setAendert(false)} wege={wege} />}{story !== null && <Storys gruppen={[{ konto: p, neu: false, teile: p.highlights }]} ab={0} teil={story} wege={wege} zu={() => setStory(null)} />}</>;
}
function Profilform({ p, zu, wege }: { p: { handle: string; bio: string }; zu: () => void; wege: Wege }) {
  const [h, setH] = useState(p.handle), [bio, setBio] = useState(p.bio);
  return <Fenster titel="Profil bearbeiten" zu={zu}><div className="schreiben"><label className="feld">Kontoname<input value={h} maxLength={24} autoCapitalize="none" onChange={e => setH(e.target.value)} /></label><label className="feld">Über dich<textarea rows={3} maxLength={150} value={bio} onChange={e => setBio(e.target.value)} /></label><p className="unter">Gilt für alle drei Netzwerke.</p><button className="haupt" onClick={async () => { if (await wege.mache({ art: 'profil', handle: h, bio })) zu(); }}>Speichern</button></div></Fenster>;
}

/* ---------- Mitteilungen und Direktnachrichten ---------- */
function Post({ netz, chat, wege, oeffne }: { netz: Netzname; chat?: string; wege: Wege; oeffne: (id: string) => void }) {
  const d = useAnsicht('netzpost', netz), [was, setWas] = useState<'hinweise' | 'chats'>('hinweise'), neu = d?.hinweise.some(h => h.neu), { mache } = wege;
  useEffect(() => { if (!chat && was === 'hinweise' && neu) { const u = setTimeout(() => void mache({ art: 'gelesen', netz }), 1500); return () => clearTimeout(u); } }, [neu, chat, was]);
  if (!d) return null; if (chat) return <Gespraech netz={netz} id={chat} wege={wege} />;
  return <><div className="leiste"><Wahl name="Bereich" wert={was} optionen={[['hinweise', 'Mitteilungen'], ['chats', `Nachrichten${d.chats.some(c => c.neu) ? ` (${d.chats.filter(c => c.neu).length})` : ''}`]]} onWahl={setWas} /></div>
    {was === 'hinweise' ? d.hinweise.length ? <section className="karte"><ul className="hinweise">{d.hinweise.map((h, i) => <li key={i} className={h.neu ? 'neu' : ''}><span>{h.text}</span><small>{h.wann}</small></li>)}</ul></section> : <p className="leer">Noch keine Mitteilungen. Veröffentliche etwas, dann tut sich hier was.</p>
      : d.chats.length ? <section className="karte"><ul className="konten">{d.chats.map(c => <li key={c.id}><button className="link konto" onClick={() => oeffne(c.id)}><Avatar k={c.konto} /><span><b>{c.konto.name}</b><small className="kurz">{c.wartet ? 'Wartet auf Antwort' : c.zeilen.at(-1)?.text}</small></span></button>{c.neu && <em>Neu</em>}</li>)}</ul></section> : <p className="leer">Noch keine Nachrichten. Öffne ein Profil und schreibe jemandem.</p>}</>;
}
function Gespraech({ netz, id, wege }: { netz: Netzname; id: string; wege: Wege }) {
  const d = useAnsicht('netzpost', netz), p = useAnsicht('netzprofil', netz, id), c = d?.chats.find(c => c.id === id), wahl = p?.absichten ?? [], [was, setWas] = useState<string | null>(null), a = wahl.find(x => x.id === was) ?? wahl[0], [t, setT] = useState<string | null>(null), text = t ?? a?.text ?? '';
  useEffect(() => { if (c?.neu) void wege.mache({ art: 'gelesen', netz, chat: id }); }, [c?.neu]); if (!d) return null; const k = p ?? c?.konto; if (!k) return <p className="leer">Dieses Konto gibt es nicht mehr.</p>;
  return <section className="karte chat"><header><button className="link konto" onClick={() => p && wege.profil(id)}><Avatar k={k} /><b>{k.name}</b></button></header><div className="blasen">{c?.zeilen.map((z, i) => <p key={i} className={z.ich ? 'ich' : ''}>{z.text}<small>{z.wann}</small></p>)}{!c && <p className="unter">Schreibe die erste Nachricht.</p>}</div>
    {c?.wartet ? <p className="unter">Die Antwort kommt am nächsten Tag.</p> : a && <form onSubmit={async e => { e.preventDefault(); await wege.mache({ art: 'schreibe', netz, konto: id, absicht: a.id, text }); setT(null); }}>{wahl.length > 1 && <div className="arten">{wahl.map(x => <button type="button" key={x.id} aria-pressed={x.id === a.id} onClick={() => { setWas(x.id); setT(null); }}>{x.name}</button>)}</div>}<textarea rows={3} aria-label="Nachricht" maxLength={500} value={text} onChange={e => setT(e.target.value)} /><p className="unter">Die Antwort richtet sich nach deiner Auswahl und der Lage, nicht nach einzelnen Wörtern.</p><button className="haupt" disabled={!text.trim()}>Senden</button></form>}</section>;
}

/* ---------- Storys ---------- */
/** Storys laufen nacheinander. Rechts tippen geht weiter, links zurück, gedrückt halten hält an. */
function Storys({ gruppen, ab, teil = 0, wege, zu }: { gruppen: { konto: Netzbeitrag['konto']; neu: boolean; teile: Netzbeitrag[] }[]; ab: number; teil?: number; wege: Wege; zu: () => void }) {
  const [l] = useState(gruppen), [g, setG] = useState(ab), [i, setI] = useState(teil), [halt, setHalt] = useState(false), gesehen = useRef<number[]>([]), b = l[g].teile[i], aktuell = gruppen.flatMap(x => x.teile).find(x => x.id === b.id) ?? b;
  const ende = () => { const ids = gesehen.current; if (ids.length) void wege.mache({ art: 'gesehen', ids }); zu(); }, vor = () => i < l[g].teile.length - 1 ? setI(i + 1) : g < l.length - 1 ? (setG(g + 1), setI(0)) : ende(), zurueck = () => i ? setI(i - 1) : g ? (setG(g - 1), setI(0)) : undefined;
  useEffect(() => { if (!gesehen.current.includes(b.id)) gesehen.current.push(b.id); }, [b.id]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') ende(); if (e.key === 'ArrowRight') vor(); if (e.key === 'ArrowLeft') zurueck(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return <div className="storyschau" role="dialog" aria-modal="true" aria-label={`Story von ${l[g].konto.name}`}><div className="buehnenbild" onPointerDown={() => setHalt(true)} onPointerUp={() => setHalt(false)} onPointerCancel={() => setHalt(false)}><Beitragsbild key={b.id} b={b} art="voll" laeuft={!halt} ton={!!b.video} />
    <div className="balken">{l[g].teile.map((x, k) => <i key={x.id}><b key={`${b.id}/${k}`} className={k < i ? 'voll' : k === i ? 'laeuft' : ''} style={{ animationPlayState: halt ? 'paused' : 'running', ...(x.video && { animationDuration: `${x.video.dauer}s` }) }} onAnimationEnd={vor} /></i>)}</div>
    <button className="feld-links" aria-label="Zurück" onClick={zurueck} /><button className="feld-rechts" aria-label="Weiter" onClick={vor} /><div className="storykopf"><Avatar k={l[g].konto} /><b>{l[g].konto.name}</b><small>{b.wann}</small><button className="akt" onClick={ende}>Schließen</button></div>
    <div className="storyfuss"><p>{b.text}</p>{b.ich ? <><small>{zahl(aktuell.aufrufe)} Aufrufe</small><button onClick={() => wege.mache({ art: 'highlight', id: b.id })}>{aktuell.highlight ? 'Kein Highlight mehr' : 'Als Highlight speichern'}</button></> : <button aria-pressed={aktuell.mag} onClick={() => wege.mache({ art: 'mag', id: b.id })}><Icon n="stern" voll={aktuell.mag} />Gefällt mir</button>}</div></div></div>;
}
