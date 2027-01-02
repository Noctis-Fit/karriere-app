import { useCallback, useEffect, useRef, useState } from 'react';
import type { Sitzung } from '../sitzung.ts';
import { untereLiga } from '../kern/regeln.ts';
import { abstuerze, APPSTAND, leereProtokoll, protokollText } from './absturz.ts';
import { sprache } from '../sprache/index.ts';
import { Datenschutz } from './Datenschutz.tsx';
import { STORE } from './fassung.ts';
import { Sprachwahl } from './Einstellungen.tsx';
import { kern } from './kern.ts';
import { loescheVideos } from '../speicher/videos.ts';
import direktor from './bilder/direktor.webp';
import tafel from './bilder/trainer.webp';
import ball from './bilder/ball.webp';
import stadion from './bilder/stadion.webp';
import pokal from './bilder/pokal.webp';
import type { Spielart } from '../kern/typen.ts';
import { Spielerformular, fertig, STARTWAHL } from './Spielerformular.tsx';
import { Besitzformular, Besitzpreis, besitzwahl, BESITZSTART } from './Besitzformular.tsx';
import { Sicherung, SichernKnopf, sicherungsstand } from './Sicherung.tsx';
import { istGesichert } from '../speicher/abgleich.ts';
import { Logo, Winkel, Zeichen } from './Symbole.tsx';
import { Fenster, FLAGGE, LAND, LigaWahl, useApp, Wahl, zeige, type Seite } from './teile.tsx';
import { Held, TopNews, Uebersicht, Vereinskarte } from './Zuhause.tsx';

type Modus = Spielart;
type Lage = Awaited<ReturnType<Sitzung['start']>>;
const MODI = { trainer: ['Cheftrainer', 'Du stellst auf, gibst Taktik und Einzelanweisungen vor und greifst im Spiel ein.', 'Taktik bestimmen & Team coachen'], sportdirektor: ['Sportdirektor', 'Du führst den Verein, der Trainer stellt auf. Spiele siehst du live an.', 'Verein führen & Transfers gestalten'],
  spieler: ['Fußballer', 'Du bist selbst Spieler: Du trainierst, erkämpfst dir deinen Platz, spielst deine Szenen im Live-Spiel und wählst deine Vereine.', 'Selbst spielen & Karriere machen'], alles: ['Alles in einem', 'Du bist Cheftrainer, Sportdirektor und Spieler desselben Vereins: Du planst den Kader, stellst auf und spielst selbst mit.', 'Coachen, führen & selbst spielen'],
  besitzer: ['Klubbesitzer', 'Dir gehört der Verein: Du kaufst oder gründest ihn, vergibst Anteile, stellst die Führung ein und entscheidest über Geld und Ziele.', 'Verein kaufen oder gründen'] } as const;
const REIHE = ['sportdirektor', 'trainer', 'spieler', 'alles', 'besitzer'] as const, BILD = { trainer: tafel, sportdirektor: direktor, spieler: ball, alles: pokal, besitzer: stadion }, BILDZEICHEN = { trainer: 'trainer', sportdirektor: 'direktor', spieler: 'ball', alles: 'team', besitzer: 'pokal' } as const;

export const DateiKnopf = ({ text, onDatei, haupt }: { text: string; onDatei: (f: File) => void; haupt?: boolean }) => <label className={haupt ? 'knopf haupt' : 'knopf'}>{text}<input type="file" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onDatei(f); }} /></label>;

/** Beim Wechsel der Sprache entsteht die Seite neu, die Einstellungen sollen dabei offen bleiben. */
let einstOffen = false;
export function Start({ auf }: { auf: (live: boolean, hinweis?: string | null, ziel?: Seite) => void }) {
  const { tu, melde } = useApp(), [l, setL] = useState<Lage | null>(null), [neu, setNeu] = useState<string | null>(null), [weg, setWeg] = useState<string | null>(null), [modus, setModus] = useState<Modus | null>(null), [einst, zeigeEinst] = useState(einstOffen), setEinst = (x: boolean) => { einstOffen = x; zeigeEinst(x); }, [abgleich, setAbgleich] = useState(false), [schutz, setSchutz] = useState(false), [ansicht, setAnsicht] = useState(0), [kaputt, setKaputt] = useState(false), [laedt, setLaedt] = useState(''), beschaeftigt = useRef(false);
  const hole = useCallback(async () => {
    let x = await tu(kern.start());
    // Private Vorschau und Entwicklung bringen die Kaderdatei mit. Die veröffentlichte App enthält sie nicht.
    const mit = (globalThis as any).VORSCHAU;
    if (x && mit?.daten && (x.daten?.stand !== mit.daten.stand || x.daten?.spieler !== mit.daten.spieler.length)) { await tu(kern.ladeDaten(new Blob([JSON.stringify(mit.daten)]))); x = await tu(kern.start()); }
    else if (x && !x.daten && import.meta.env.DEV) { const r = await fetch('lokal/startdaten.json').catch(() => null); if (r?.ok) { await tu(kern.ladeDaten(await r.text())); x = await tu(kern.start()); } }
    // Die Store-Fassung bringt ihre erfundenen Kader mit.
    if (STORE && x && !x.daten) { const r = await fetch('kader.json').catch(() => null); if (r?.ok) { await tu(kern.ladeDaten(await r.text())); x = await tu(kern.start()); } }
    if (x) setL(x); else setKaputt(true);
  }, [tu]);
  useEffect(() => { hole(); }, [hole, ansicht]);
  if (!l && kaputt) return <p className="leer">Auf diesem Gerät lässt sich nichts speichern. Öffne die App in einem normalen, nicht privaten Browserfenster.</p>;
  if (!l) return <p className="leer">Lädt …</p>;
  const staende = l.plaetze.flatMap(p => p.stand ?? []), offen = staende.filter(m => !istGesichert(m.abgleich)).length;
  const fehler = einst ? abstuerze() : [];
  const frisch = () => setAnsicht(n => n + 1);
  const lade = async (p: string, ziel?: Seite, fassung?: number) => { if (beschaeftigt.current) return; beschaeftigt.current = true; setLaedt('Karriere wird geladen …'); const r = await tu(kern.lade(p, fassung)); beschaeftigt.current = false; setLaedt(''); if (r) auf(r.live, r.hinweis, ziel); };
  const daten = async (f: File) => { setLaedt('Kaderdatei wird geladen …'); await tu(kern.ladeDaten(f).then(() => melde('Kaderdatei geladen.'))); setLaedt(''); frisch(); };
  const z = l.plaetze.find(p => p.platz === l.zuletzt)?.stand, lage = z?.lage ?? null;
  return <div className="start">
    <Held gruss={z ? 'Willkommen zurück,' : 'Willkommen im'} name={z ? z.name : 'Karrieremodus'}><div className="kopfzeile"><Logo />{sprache() === 'de' ? <span>Karriere<br />Modus</span> : <span style={{ width: 'min-content' }}>Karrieremodus</span>}<button aria-label="Einstellungen" onClick={() => setEinst(true)}><Zeichen n="zahnrad" /></button></div></Held>
    <div className="inhalt">
      {!STORE && !l.daten && <section className="karte"><h2>Kaderdatei laden</h2><p>Die App enthält keine echten Spieler. Lade einmalig die Datei startdaten.json, danach liegt sie auf diesem Gerät.</p><DateiKnopf haupt text="Datei auswählen" onDatei={daten} /></section>}
      {z && <Vereinskarte name={z.vereinName} v={{ kurz: lage?.kurz ?? '–', farbe: z.farbe }} l={lage} unter={zeige(z.datum)} onClick={() => lade(z.platz)} />}
      <div className="modi">{REIHE.map(m => { const n = l.plaetze.filter(p => p.modus === m && p.stand).length; return <button key={m} className="modus" style={{ backgroundImage: `linear-gradient(90deg, #111215 15%, #111215b8 60%, #11121566), url("${BILD[m]}")` }} onClick={() => setModus(m)}>
        <Zeichen n={BILDZEICHEN[m]} /><b>{MODI[m][0]}</b><span>{MODI[m][2]}</span><small>{n ? `${n} von 3 Karrieren` : 'Neue Karriere'}</small><i><Winkel /></i></button>; })}</div>
      <button className="sicherband" onClick={() => setAbgleich(true)}><Zeichen n="wolke" /><span><b>Sichern und übertragen</b><small>{!staende.length ? 'Karriere aus iCloud Drive holen' : !offen ? 'Alles in Dateien gesichert' : offen === 1 ? '1 Karriere mit neuem Stand' : `${offen} Karrieren mit neuem Stand`}</small></span><Winkel /></button>
      {z && lage && <><Uebersicht l={lage} spiel alle={() => lade(z.platz, { art: 'liga' })} /><TopNews l={lage} alle={() => lade(z.platz, { art: 'medien' })} /></>}
    </div>
    {modus && <Fenster titel={MODI[modus][0]} zu={() => setModus(null)}><p className="unter">{MODI[modus][1]}</p>
      {l.plaetze.filter(p => p.modus === modus).map(p => p.stand
        ? <div key={p.platz} className="platz voll" style={{ '--verein': p.stand.farbe } as React.CSSProperties}><button onClick={() => lade(p.platz)}><b>{p.stand.vereinName}</b><span>{p.stand.name}{p.stand.amt && p.stand.amt !== MODI[modus][0] ? ` (${p.stand.amt})` : ''}, {zeige(p.stand.datum)}</span></button><button className="leise" aria-label={`Karriere ${p.stand.vereinName} verwalten`} onClick={() => { setModus(null); setWeg(p.platz); }}>Verwalten</button></div>
        : <div key={p.platz} className="platz"><button disabled={!l.daten} onClick={() => { setModus(null); setNeu(p.platz); }}><b>Neue Karriere</b><span>{l.daten ? `Platz ${p.nr} ist frei` : 'Zuerst die Kaderdatei laden'}</span></button></div>)}</Fenster>}
    {einst && <Fenster titel="Einstellungen" zu={() => setEinst(false)}><h3>Sprache</h3><Sprachwahl />{STORE ? <><h3>Datenschutz</h3><p className="unter">Erfundene Vereine und Spieler. Ähnlichkeiten mit echten sind zufällig.</p><button onClick={() => { setEinst(false); setSchutz(true); }}>Datenschutzerklärung lesen</button></> : <><h3>Kaderdatei</h3><p className="unter">{l.daten ? `${l.daten.spieler} Spieler, Stand ${zeige(l.daten.stand)}, ${l.daten.status}` : 'Noch keine Kaderdatei geladen.'}</p><DateiKnopf text={l.daten ? 'Neue Kaderdatei laden' : 'Kaderdatei laden'} onDatei={async f => { await daten(f); setEinst(false); }} /></>}
      <h3>Karrieren sichern</h3><p className="unter">Lege deine Karrieren in iCloud Drive ab und hole sie auf dem anderen Gerät. Löschen kannst du eine Karriere im jeweiligen Modus mit Verwalten.</p><button onClick={() => { setEinst(false); setAbgleich(true); }}>Sichern und übertragen</button>
      {fehler.length > 0 && <><h3>Fehlerprotokoll</h3><p className="unter">Beendet sich die App unerwartet oder scheitert eine Berechnung, steht es hier. Die Liste bleibt auf diesem Gerät. Kopiere sie, wenn du einen Fehler meldest.</p>
        <ul className="abstuerze">{fehler.slice(0, 8).map((a, i) => <li key={i}>{new Date(a.zeit).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}: {a.art === 'fehler' ? 'Fehler' : 'beendet'} bei {a.schritt.split(' | ')[0].slice(0, 200)}{a.mal ? ` (${a.mal} Mal)` : ''}</li>)}</ul>{fehler.length > 8 && <p className="unter">Dazu {fehler.length - 8} ältere Einträge.</p>}
        <div className="fuss"><button onClick={() => { void navigator.clipboard.writeText(protokollText()).then(() => melde('Fehlerprotokoll kopiert.'), () => melde('Kopieren ist hier nicht erlaubt.')); }}>Protokoll kopieren</button><button onClick={() => { leereProtokoll(); setEinst(false); }}>Protokoll leeren</button></div></>}
      <p className="unter">App-Stand {APPSTAND}</p></Fenster>}
    {STORE && schutz && <Datenschutz zu={() => setSchutz(false)} />}
    {abgleich && <Sicherung staende={staende} zu={() => setAbgleich(false)} frisch={frisch} />}
    {laedt && <div className="laedt" role="status">{laedt}</div>}
    {neu && <Neu l={l} platz={neu} zu={() => setNeu(null)} auf={() => auf(false)} frisch={frisch} />}
    {weg && <Verwalten platz={weg} stand={l.plaetze.find(p => p.platz === weg)!.stand!} hole={nr => { const p = weg; setWeg(null); void lade(p, undefined, nr); }} zu={() => { setWeg(null); frisch(); }} />}
  </div>;
}
/** Große Ligen, die ohne eigene Auswahl mitspielen. Das Land des gewählten Vereins kommt immer dazu. */
const GROSSE = ['GER', 'ENG', 'ESP', 'ITA', 'FRA', 'NED', 'POR', 'BEL', 'AUT', 'SUI', 'TUR'];
/** Mehr Vereine passen auf einem iPhone nicht zuverlässig in den Arbeitsspeicher. */
const HOECHSTENS = 1800;
type Umfang = 'grosse' | 'alle' | 'eigene';
const AMT = { trainer: MODI.trainer, cotrainer: ['Co-Trainer', 'Du leitest das Training der Profis und berätst den Cheftrainer vor und während der Spiele. Muss er gehen, springst du ein.'], jugendtrainer: ['Jugendtrainer', 'Du trainierst die U19 oder die U17, coachst ihre Spiele live und empfiehlst Talente für die Profis.'] } as const;
function Neu({ l, platz, zu, auf, frisch }: { l: Lage; platz: string; zu: () => void; auf: () => void; frisch: () => void }) {
  const { tu, melde } = useApp(), [name, setName] = useState(''), [verein, setVerein] = useState(''), [liga, setLiga] = useState(l.daten!.ligen[0].id), modus = platz.split('-')[0] as Modus, selbst = modus === 'spieler' || modus === 'alles', besitzt = modus === 'besitzer', [besitz, setBesitz] = useState(BESITZSTART), [ich, setIch] = useState(STARTWAHL), [amt, setAmt] = useState<'trainer' | 'cotrainer' | 'jugendtrainer'>('trainer');
  const [suche, setSuche] = useState(''), glatt = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), wort = glatt(suche.trim());
  const gruendet = besitzt && besitz.art === 'gruenden', tiefste = (id: string) => { const a = l.daten!.ligen.find(x => x.id === id); return !!a && !a.art && !l.daten!.ligen.some(x => x.land === a.land && !x.art && x.stufe > a.stufe); }, ligen = gruendet ? l.daten!.ligen.filter(x => tiefste(x.id)) : besitzt ? l.daten!.ligen.filter(x => !x.art) : l.daten!.ligen;
  const v = l.daten!.vereine.filter(x => (!besitzt || !x.zweite) && (!gruendet || tiefste(x.liga)) && (wort ? glatt(x.name).includes(wort) : x.liga === (gruendet && !tiefste(liga) ? (ligen.find(x => x.land === 'GER') ?? ligen[0]).id : liga))).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const [unten, setUnten] = useState<'heim' | 'alle'>('heim'), [umfang, setUmfang] = useState<Umfang>('grosse'), [eigene, setEigene] = useState<string[]>(GROSSE), landVon = (x: string) => l.daten!.ligen.find(y => y.id === l.daten!.vereine.find(v => v.id === x)?.liga)?.land ?? '';
  const laender = [...new Set(l.daten!.ligen.map(x => x.land))].sort((a, b) => (LAND[a] ?? a).localeCompare(LAND[b] ?? b, 'de')), heim = landVon(verein), dabei = laender.filter(x => umfang === 'alle' || x === heim || (umfang === 'eigene' ? eigene : GROSSE).includes(x)), spielt = (x: { land: string; stufe: number }) => dabei.includes(x.land) && (x.land === heim || unten === 'alle' || !untereLiga(x)), mit = new Set(l.daten!.ligen.filter(spielt).map(x => x.id)), zahl = l.daten!.vereine.filter(v => mit.has(v.liga)).length, tief = l.daten!.ligen.some(untereLiga);
  // Ein übernommener Spieler gehört zum gewählten Verein. Wechselt der Verein, ist er neu zu wählen.
  const ohneEcht = () => setIch(i => i.art === 'echt' ? { ...i, name: '' } : i);
  const [baut, setBaut] = useState(false), los = async () => { setBaut(true); const gut = await tu(kern.neu({ platz, verein, nutzer: selbst ? ich.name.trim() : name.trim(), ...(selbst && { ich: fertig(ich) }), ...(modus === 'trainer' && { amt }), ...(besitzt && { besitz: besitzwahl(besitz, heim) }), ...(mit.size < l.daten!.ligen.length && { laender: dabei, unten: unten === 'alle' }) }).then(() => true)); setBaut(false); if (gut) auf(); };
  const datei = async (f: File) => { if (await tu(f.arrayBuffer().then(b => kern.importiere(platz, new Uint8Array(b))).then(() => true))) { melde('Spielstand geladen.'); zu(); frisch(); } };
  return <Fenster titel={`Neue Karriere als ${modus === 'trainer' ? AMT[amt][0] : MODI[modus][0]}`} zu={zu}>
    {modus === 'trainer' && <><h3>Dein Amt</h3><Wahl name="Dein Amt" wert={amt} optionen={[['trainer', 'Cheftrainer'], ['cotrainer', 'Co-Trainer'], ['jugendtrainer', 'Jugendtrainer']]} onWahl={setAmt} /><p className="unter">{AMT[amt][1]}</p></>}
    {!selbst && <label className="feld">Dein Name<input value={name} maxLength={40} autoComplete="off" onChange={e => setName(e.target.value)} /></label>}{selbst && <p className="unter">{MODI[modus][1]}</p>}
    {besitzt && <><p className="unter">{MODI.besitzer[1]}</p><Besitzformular wert={besitz} setze={f => { if (f.art !== besitz.art) setVerein(''); setBesitz(f); }} /></>}
    <h3>{besitzt && besitz.art === 'gruenden' ? 'Startrecht von' : 'Verein'}</h3>{besitzt && besitz.art === 'gruenden' && <p className="unter">Wähle einen Verein aus der untersten Liga eines Landes.</p>}{l.daten!.ligen.length > 1 && <div className="suche"><LigaWahl ligen={ligen} wert={gruendet && !tiefste(liga) ? (ligen.find(x => x.land === 'GER') ?? ligen[0]).id : liga} onWahl={x => { setLiga(x); setVerein(''); ohneEcht(); setSuche(''); }} /><input type="search" aria-label="Verein suchen" placeholder="Verein suchen" value={suche} onChange={e => { setSuche(e.target.value); setVerein(''); ohneEcht(); }} /></div>}{!v.length && <p className="leer">Kein Verein gefunden.</p>}<div className="vereinswahl">{v.map(x => <button key={x.id} aria-pressed={x.id === verein} onClick={() => { setVerein(x.id); ohneEcht(); }} style={{ '--verein': x.farbe } as React.CSSProperties}>{x.name}<small>{suche ? l.daten!.ligen.find(y => y.id === x.liga)!.name : x.stadion}</small></button>)}</div>
    {besitzt && verein && <Besitzpreis wert={besitz} setze={setBesitz} verein={l.daten!.vereine.find(x => x.id === verein)!} land={heim} />}
    {selbst && (verein ? <Spielerformular wert={ich} setze={setIch} verein={l.daten!.vereine.find(x => x.id === verein)!} /> : <p className="unter">Wähle zuerst den Verein, dann deinen Spieler.</p>)}
    {laender.length > GROSSE.length && <><h3>Länder, die mitspielen</h3><Wahl name="Länder, die mitspielen" wert={umfang} optionen={[['grosse', 'Große Ligen'], ['alle', 'Alle Länder'], ['eigene', 'Eigene Auswahl']]} onWahl={setUmfang} />
      {tief && <><h3>Untere Ligen</h3><Wahl name="Untere Ligen" wert={unten} optionen={[['heim', 'Nur im eigenen Land'], ['alle', 'In allen Ländern']]} onWahl={setUnten} /></>}
      <p className="unter">{dabei.length} Länder mit {zahl} Vereinen{heim ? ', das Land deines Vereins ist immer dabei' : ''}. {zahl > HOECHSTENS ? `Das sind zu viele für ein iPhone, möglich sind ${HOECHSTENS}. Wähle weniger Länder oder die unteren Ligen nur im eigenen Land.` : zahl > 1200 ? 'Bei so vielen Vereinen dauert jeder Spieltag auf dem iPhone deutlich länger.' : 'Mehr Vereine heißt auch längere Rechenzeit.'} Später ändern lässt sich die Auswahl nicht. Aus den anderen Ländern spielen nur die Vereine im Europapokal mit.</p>
      {umfang === 'eigene' && <div className="laenderwahl">{laender.map(x => <button key={x} aria-pressed={dabei.includes(x)} disabled={x === heim} onClick={() => setEigene(e => e.includes(x) ? e.filter(y => y !== x) : [...e, x])}>{FLAGGE[x] ? `${FLAGGE[x]} ` : ''}{LAND[x] ?? x}</button>)}</div>}</>}
    <div className="fuss"><button className="haupt" disabled={!verein || (selbst ? !fertig(ich) : !name.trim()) || (besitzt && !besitzwahl(besitz, heim)) || zahl > HOECHSTENS || baut} onClick={los}>{baut ? 'Karriere wird angelegt …' : 'Am 1. Juli 2026 beginnen'}</button><DateiKnopf text="Gesicherten Spielstand laden" onDatei={datei} /></div>
  </Fenster>;
}
function Verwalten({ platz, stand, hole, zu }: { platz: string; stand: NonNullable<Lage['plaetze'][number]['stand']>; hole: (nr: number) => void; zu: () => void }) {
  const { tu } = useApp(), [sicher, setSicher] = useState(false), [wahl, setWahl] = useState<number>(), alt = [...stand.sicherungen ?? []].filter(x => x.nr !== stand.fassungen.at(-1)).reverse();
  return <Fenster titel={stand.vereinName} zu={zu}><p>Sichere die Karriere als Datei, zum Beispiel in der Dateien-App. Damit kannst du sie auch auf ein anderes Gerät übertragen. {sicherungsstand(stand)}.</p>
    <div className="fuss"><SichernKnopf plaetze={[platz]} fertig={zu} />
      {sicher ? <button className="gefahr" onClick={async () => { await tu(kern.loesche(platz).then(() => loescheVideos(platz).catch(() => {}))); zu(); }}>Endgültig löschen</button> : <button onClick={() => setSicher(true)}>Karriere löschen</button>}</div>
    <h3>Ältere Sicherungen</h3><p className="unter">Etwa alle vier Monate der Spielzeit bleibt ein Stand liegen, höchstens drei.{alt.length ? ' Holst du einen zurück, bleibt dein jetziger Stand als Sicherung erhalten.' : ' Noch gibt es keine ältere.'}</p>
    {alt.map(x => <div key={x.nr} className="platz voll"><button onClick={() => setWahl(wahl === x.nr ? undefined : x.nr)}><b>{zeige(x.datum)}</b><span>Gespeichert am {new Date(x.gespeichert).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</span></button>{wahl === x.nr && <button className="haupt" onClick={() => hole(x.nr)}>Zurückholen</button>}</div>)}</Fenster>;
}
