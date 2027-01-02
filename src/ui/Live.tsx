import { useCallback, useEffect, useRef, useState } from 'react';
import type { Analyseansicht, Spielbild } from '../ansichten.ts';
import '../3d/chance.css';
import { formationsname } from '../kern/formationen.ts';
import type { Filmlaenge } from '../3d/Feld3D.tsx';
import type { Chancenergebnis } from '../kern/selbst.ts';
import type { Ereignis } from '../kern/typen.ts';
import { merkeFehler } from './absturz.ts';
import { Analyse } from './Analyse.tsx';
import { Formationsliste, LiveBibliothek, useBibliothek } from './Bibliothek.tsx';
import { Vorberichtfenster } from './Vorbericht.tsx';
import { DEHNUNG, zeiten } from './buehne.ts';
import { Feld } from './Feld.tsx';
import { kern } from './kern.ts';
import { SPIELWEISE } from './MeinSpieler.tsx';
import { schliesse as schliesseFotostudio } from './fotostudio.ts';
import { Mikrofon, Spielwerte, Ticker } from './Seiten.tsx';
import { Szenenliste, Wiederholungsfenster } from './Szenen.tsx';
import { Ansprachefenster } from './Kabine.tsx';
import { ideeText, IdeeWahl, RollenWahl, rollenname, VorgabenWahl } from './Spielidee.tsx';
import { ANWEISUNGEN, AUSRICHTUNG, nachname, PRESSING } from './Taktik.tsx';
import { Fenster, Fit, Karte, Staerke, useAnsicht, useApp, Wahl } from './teile.tsx';


type Selbst3D = typeof import('../3d/Chance3D.tsx').default;
type Ansicht3D = typeof import('../3d/Feld3D.tsx').default;
type Sicht = 'feld' | 'mix' | '3d' | 'ticker';
const SICHT: [Sicht, string][] = [['feld', '2D'], ['mix', '2D + 3D'], ['3d', '3D'], ['ticker', 'Ticker']], MERK = 'karriere-ansicht', MERK_SELBST = 'karriere-selbst';
const selbstGemerkt = () => { try { return localStorage.getItem(MERK_SELBST) !== 'aus'; } catch { return true; } };
const gemerkt = (): Sicht => { try { const s = localStorage.getItem(MERK) as Sicht; return SICHT.some(x => x[0] === s) ? s : 'mix'; } catch { return 'mix'; } };
/** Ab dieser Wichtigkeit zeigt „2D + 3D“ eine Szene in 3D, mit bis zu zwei Spielzügen Anlauf. */
const WICHTIG = 3, ANLAUF = 2;
/** Dauer eines Spielzugs in Sekunden. In 3D laufen alle in echtem Tempo, übersprungene Phasen sind ein kurzer Schnitt. */
const dauer = (b: Spielbild, drei: boolean, lauf: number, film: Filmlaenge | null) => {
  if (drei && b.raffer) return { dauer: 0.5, sichtbar: 0.2 }; const z = zeiten(b), k = drei ? DEHNUNG / lauf : 1 / lauf; if (!drei || film?.szene !== `${b.id}/${b.schritt}`) return { dauer: z.dauer * k, sichtbar: z.sichtbar * k };
  // In 3D entscheidet die Szene selbst, wie lange sie dauert. Läuft sie schon, zählt nur der Rest.
  const um = (performance.now() - film.seit) / 1000; return { dauer: Math.max(0, film.dauer / lauf - um), sichtbar: Math.max(0, film.sichtbar / lauf - um) };
};
/** Verletzung oder Platzverweis beim eigenen Verein: Das Spiel hält an, damit man reagieren kann. */
const eigenes = (x: Spielbild) => x.ereignisse.find(e => (e.art === 'verletzung' || e.art === 'rot') && e.team === x.mein);
const TEMPO: [number, string][] = [[1, '1×'], [2, '2×'], [4, '4×'], [10, '10×']];
/**
 * Schneller heißt: weniger zeigen, nicht hektischer. `ab` ist die kleinste Wichtigkeit einer Szene (siehe `gewicht` im Spielkern),
 * `lauf` das Tempo der Bewegungen. Die Phasen dazwischen laufen nur auf der Uhr weiter.
 */
const STUFE: Record<number, { ab: number; lauf: number; text: string }> = {
  1: { ab: 0, lauf: 1, text: 'Das ganze Spiel' }, 2: { ab: 2, lauf: 1.1, text: 'Alle Abschlüsse, Karten und Standards' }, 4: { ab: 3, lauf: 1, text: 'Gute Chancen und wichtige Szenen' }, 10: { ab: 4, lauf: 1, text: 'Nur Schlüsselszenen' },
};
/** `spiel`: ein bestimmtes Jugendspiel ansehen statt des eigenen Spiels */
export function Live({ fertig, spiel }: { fertig: (id: string | null) => void; spiel?: string }) {
  const ende = useRef(fertig); ende.current = fertig; // Lässt sich das Spiel nicht starten, geht es zurück statt in einer leeren Seite zu enden.
  const { tu, melde } = useApp(), kopf = useAnsicht('kopf'), [b, setB] = useState<Spielbild | null>(null), [rede, setRede] = useState(false), [ev, setEv] = useState<Ereignis[]>([]), [laeuft, setLaeuft] = useState(false), [tempo, setTempo] = useState(1), [sicht, setSicht] = useState<Sicht>(gemerkt), [szene3d, setSzene3d] = useState(true), [bank, setBank] = useState(false), [halt, setHalt] = useState(0), [stand, setStand] = useState<Spielbild | null>(null), [will, setWill] = useState(false), [vorher, setVorher] = useState(false), [analyse, setAnalyse] = useState<Analyseansicht | null>(null);
  const anzahl = useRef(0), beschaeftigt = useRef(false), folge = useRef<Spielbild[]>([]), stufe = STUFE[tempo], lauf = stufe.lauf;
  const drei = sicht === '3d' || (sicht === 'mix' && szene3d), dreiJetzt = useRef(drei); dreiJetzt.current = drei;
  const waehle = useCallback((s: Sicht) => { setGrund(''); setSicht(s); try { localStorage.setItem(MERK, s); } catch { /* Ohne Speicher gilt die Wahl nur für dieses Spiel. */ } }, []);
  // Der 3D-Teil wird erst bei Bedarf geladen. Fehlt er oder startet er nicht, geht das Spiel in 2D weiter und der Grund bleibt stehen, bis jemand neu wählt.
  const [Feld3D, setFeld3D] = useState<Ansicht3D | null>(null), [grund, setGrund] = useState(''), [film, setFilm] = useState<Filmlaenge | null>(null), will3d = sicht === '3d' || sicht === 'mix';
  const ohne3d = useCallback((e: unknown) => { merkeFehler(e); setSicht('feld'); setGrund(`3D startet gerade nicht, das Spiel läuft in 2D weiter. Grund: ${e instanceof Error ? e.message : String(e)}`.slice(0, 220)); }, []);
  // Eigene Chancen selbst spielen. Die Szene braucht viel Grafikspeicher, deshalb ist die andere 3D-Ansicht so lange weg.
  const [selbst, setSelbst] = useState(selbstGemerkt), [Chance3D, setChance3D] = useState<Selbst3D | null>(null), [spielt, setSpielt] = useState(false);
  const ohneSelbst = useCallback((e: unknown) => { merkeFehler(e); setSelbst(false); setGrund(`Chancen selbst spielen geht gerade nicht, das Spiel läuft normal weiter. Grund: ${e instanceof Error ? e.message : String(e)}`.slice(0, 220)); }, []);
  useEffect(() => { if (!selbst || Chance3D) return; let da = true; import('../3d/Chance3D.tsx').then(m => da && setChance3D(() => m.default), () => da && ohneSelbst(new Error('Der 3D-Teil ist noch nicht auf diesem Gerät. Schließe die App ganz und öffne sie einmal mit Internet.'))); return () => { da = false; }; }, [selbst, Chance3D, ohneSelbst]);
  const nachChance = useCallback(async (e: Chancenergebnis | null) => { const x = await tu(kern.liveChance(e, anzahl.current)); setSpielt(false); if (!x) return setLaeuft(false); nimm(x); if (x.pause || x.fertig) setLaeuft(false); }, [tu]);
  // Eine Wiederholung hält das Spiel an. Auch sie braucht viel Grafikspeicher, deshalb ist die laufende 3D-Ansicht so lange weg.
  const [szene, setSzene] = useState<number | null>(null), lief = useRef(false), zeigeSzene = (nr: number) => { lief.current = laeuft; setLaeuft(false); setSzene(nr); }, ohneSzene = useCallback(() => { setSzene(null); if (lief.current) setLaeuft(true); }, []);
  useEffect(schliesseFotostudio, []);
  useEffect(() => { if (!will3d || Feld3D) return; let da = true; import('../3d/Feld3D.tsx').then(m => da && setFeld3D(() => m.default), () => da && ohne3d(new Error('Der 3D-Teil ist noch nicht auf diesem Gerät. Schließe die App ganz und öffne sie einmal mit Internet.'))); return () => { da = false; }; }, [will3d, Feld3D, ohne3d]);
  const nimm = useCallback((x: Spielbild | undefined, alles = false) => { if (!x) return; setEv(l => alles ? x.ereignisse : [...l, ...x.ereignisse]); anzahl.current = x.anzahl; setB(x); }, []);
  useEffect(() => { let da = true; tu(kern.liveStart(spiel)).then(x => { if (!da) return; if (x) nimm(x, true); else ende.current(null); }); return () => { da = false; }; }, [tu, nimm, spiel]);
  useEffect(() => {
    if (!laeuft || !b || b.fertig || spielt) return;
    const warte = b.schritt ? dauer(b, drei, lauf, film).dauer * 1000 : 0;
    const u = setTimeout(async () => {
      if (beschaeftigt.current) return; if (b.chance) { if (selbst && Chance3D) return setSpielt(true); beschaeftigt.current = true; await nachChance(null); beschaeftigt.current = false; return; } beschaeftigt.current = true;
      const holen = async () => { const l = folge.current; l.push(...await tu(kern.liveSzene(stufe.ab, l.at(-1)?.anzahl ?? anzahl.current, selbst && !!Chance3D)) ?? []); };
      if (!folge.current.length) await holen();
      // Für „2D + 3D“ muss bekannt sein, ob gleich etwas Wichtiges kommt. Nach einer Pause und vor einem Eingriff wird nicht vorausgerechnet.
      if (sicht === 'mix' && !will) for (let n = 0; n < ANLAUF && folge.current.length <= ANLAUF; n++) { const l = folge.current.at(-1); if (!l || l.pause || l.fertig || l.chance || eigenes(l)) break; await holen(); }
      const x = folge.current.shift(); beschaeftigt.current = false; if (x) setSzene3d([x, ...folge.current.slice(0, ANLAUF)].some(y => y.gewicht >= WICHTIG)); nimm(x);
      if (!x) return setLaeuft(false);
      if (x.pause || x.fertig) setLaeuft(false);
      const eig = eigenes(x); if (eig && (x.darf || x.rat)) { setLaeuft(false); melde(eig.text); }
    }, warte);
    return () => clearTimeout(u);
  }, [laeuft, b, lauf, film, drei, stufe.ab, tu, nimm, melde, halt, sicht, will, selbst, Chance3D, spielt, nachChance]);
  // Eingreifen geht, sobald die angefangene Szene zu Ende ist.
  useEffect(() => { if (will && !folge.current.length && b && !b.raffer) { setWill(false); setLaeuft(false); setBank(true); } }, [will, b]);
  // Als Fußballer: melden, wenn der eigene Spieler kommt oder geht.
  const wo = useRef<string | null>(null), jetzt = b?.eigen?.wo ?? null;
  useEffect(() => { const war = wo.current; wo.current = jetzt; if (war === 'bank' && jetzt === 'feld') melde('Du wirst eingewechselt.'); else if (war === 'feld' && jetzt === 'raus') melde('Dein Spiel ist vorbei, du bist vom Platz.'); }, [jetzt, melde]);
  // Spielstand, Ticker und Werte folgen dem Ball: Ein Tor steht erst da, wenn der Ball im Netz ist.
  const letzter = useRef<{ b: Spielbild | null; folgt: boolean }>({ b: null, folgt: false });
  useEffect(() => {
    if (!b) return; const l = letzter.current; if (l.b !== b) letzter.current = { b, folgt: b.schritt === (l.b?.schritt ?? -1) + 1 }; const naechster = letzter.current.folgt;
    const t = setTimeout(() => setStand(b), naechster || b.raffer ? dauer(b, dreiJetzt.current, lauf, film).sichtbar * 1000 : 0); return () => clearTimeout(t);
  }, [b, film]);
  if (!b) return <p className="leer">Die Mannschaften laufen ein …</p>;
  const j = stand ?? b, sichtbar = ev.slice(0, j.anzahl), [h, a] = b.teams, ich = b.teams[b.mein];
  const spring = async () => { setLaeuft(false); if (beschaeftigt.current) return; beschaeftigt.current = true; while (folge.current.length) nimm(folge.current.shift()); const l = await tu(kern.liveSchritt(1000, anzahl.current)); nimm(l && { ...l, raffer: true }); beschaeftigt.current = false; };
  const eingriff = async (p: Promise<Spielbild>) => { const x = await tu(p); nimm(x); setHalt(n => n + 1); return !!x; };
  const torliste = (t: 0 | 1) => sichtbar.filter(e => e.art === 'tor' && e.team === t).map(e => `${nachname(b.teams[t].elf.find(m => m.id === e.spieler)?.name ?? e.text.slice(5).split(' (')[0])} ${e.min}′`).join(', ');
  return <div className="live">
    <header><div className="stand"><span>{h.name}</span><b aria-live="polite">{j.tore[0]}:{j.tore[1]}</b><span>{a.name}</span></div><div className="schuetzen"><small translate="no">{torliste(0)}</small><em>{j.fertig ? 'Ende' : j.pause ? (j.naechstes === 'Zweite Halbzeit' ? 'Halbzeit' : 'Pause') : j.elfer ? 'n. E.' : <Uhr min={b.min} nach={b.nach} />}</em><small translate="no">{torliste(1)}</small></div>{j.elfer && <Punkte e={j.elfer} h={h.name} a={a.name} />}</header>
    <div className="steuer">
      {j.fertig ? <button className="haupt" onClick={async () => { const id = await tu(kern.liveAbschluss()); if (id) fertig(id); }}>Spiel abschließen</button>
        : <><button className="haupt" onClick={() => setLaeuft(!laeuft)}>{laeuft ? 'Pause' : b.schritt === 0 ? 'Anpfiff' : b.pause ? b.naechstes : 'Weiter'}</button><Wahl name="Tempo" wert={tempo} optionen={TEMPO} onWahl={setTempo} />
          {(b.darf || b.rat !== null || b.eigen?.wo === 'feld' || b.eigen?.wo === 'bank') && !b.elfer && <button disabled={will || b.rat === 0 || (b.rat !== null && !b.schritt)} onClick={() => folge.current.length ? (setWill(true), setLaeuft(true)) : (setLaeuft(false), setBank(true))}>{will ? 'Nach der Szene' : b.rat !== null ? `Rat geben (${b.rat})` : b.eigen ? 'Spielweise' : 'Eingreifen'}</button>}{b.rede && !laeuft && <button onClick={() => setRede(true)}>{b.rede.ton ? 'Kabine' : 'Ansprache'}</button>}{b.schritt === 0 && b.reportage && <button onClick={() => setVorher(true)}>Analyse</button>}{/* Nur in Pausen: Während des Spiels ist der Kern schon ein paar Szenen weiter als das Bild. */}{b.pause && j === b && b.reportage && <button onClick={async () => { const x = await tu(kern.liveAnalyse()); if (x) setAnalyse(x); else melde('Für dieses Spiel wurde noch nichts mitgeschrieben.'); }}>Analyse</button>}{j.szenen.length > 0 && <button onClick={() => zeigeSzene(j.szenen.at(-1)!.nr)}>Wiederholung</button>}<button className="leise" onClick={spring}>{b.elfer ? 'Bis zur Entscheidung' : Number(b.min.split('+')[0]) > 45 || b.pause ? 'Bis zum Abpfiff' : 'Bis zur Halbzeit'}</button></>}
      <Wahl name="Ansicht" wert={sicht} optionen={SICHT} onWahl={waehle} />{grund && <p className="stufe" role="alert">{grund}</p>}
      {!b.fertig && (!kopf?.spieler || b.eigen) && <label className="selbst"><input type="checkbox" checked={selbst} onChange={e => { const an = e.target.checked; setGrund(''); setSelbst(an); try { localStorage.setItem(MERK_SELBST, an ? 'an' : 'aus'); } catch { /* gilt dann nur für dieses Spiel */ } }} />{kopf?.spieler ? 'Meine Szenen selbst spielen' : 'Eigene Chancen selbst spielen'}</label>}{b.eigen && <p className="stufe">{b.eigen.wo === 'feld' ? `Du bist auf dem Platz${b.schritt && b.eigen.note !== null ? `, Note ${b.eigen.note.toFixed(1).replace('.', ',')}` : ''}` : b.eigen.wo === 'bank' ? 'Du sitzt auf der Bank' : b.eigen.wo === 'raus' ? 'Dein Einsatz ist beendet' : 'Du stehst heute nicht im Kader'}</p>}
      {!j.fertig && <p className="stufe">{stufe.text}{b.var ? '. Mit Videobeweis' : '. Ohne Videobeweis'}</p>}
    </div>
    <div className={`buehne zeigt-${sicht === 'ticker' ? 'ticker' : 'feld'}`}><div className="links"><div hidden={drei}><Feld b={b} tempo={lauf} laeuft={laeuft} /></div>
      {will3d && !spielt && szene === null && <div hidden={!drei}>{Feld3D ? <Feld3D b={b} tempo={lauf} laeuft={laeuft} sichtbar={drei} onFehler={ohne3d} onFilm={setFilm} /> : <p className="leer">3D wird geladen …</p>}</div>}<Karte titel="Spielwerte"><Spielwerte w={j.werte} /></Karte></div><div className="rechts">{!laeuft && szene === null && j.szenen.length > 0 && <Szenenliste l={j.szenen} h={h} a={a} onWahl={zeigeSzene} />}<Karte titel="Live-Ticker">{b.reportage && <Mikrofon r={b.reportage} />}<Ticker e={sichtbar} h={h} a={a} /></Karte></div></div>
    {spielt && b.chance && Chance3D && <div className="chancenbuehne" role="dialog" aria-modal="true" aria-label="Deine Chance"><Chance3D teams={b.chance.teams} live={{ b: b.chance, fertig: nachChance, fehler: e => { ohneSelbst(e); nachChance(null); } }} /></div>}
    {szene !== null && <Wiederholungsfenster spiel={null} l={j.szenen} nr={szene} onNr={setSzene} zu={ohneSzene} />}
    {vorher && <Vorberichtfenster zu={() => setVorher(false)} live={b.darf ? { anweisungen: ich.anweisungen, setze: x => eingriff(kern.liveTaktik(x, b.anzahl)) } : undefined} />}
    {analyse && <Fenster titel="Analyse bis hierher" zu={() => setAnalyse(null)}><Analyse d={analyse} h={h} a={a} live /></Fenster>}
    {rede && b.rede && <Ansprachefenster r={b.rede} zu={() => setRede(false)} mach={(ton, wer) => eingriff(kern.liveAnsprache(ton, wer, b.anzahl))} />}
    {bank && b.eigen && <Fenster titel="Deine Spielweise" zu={() => setBank(false)}><p>{b.eigen.wo === 'feld' ? 'Du bist auf dem Platz' : 'Du sitzt auf der Bank'}, Fitness {b.eigen.fit} %.</p><Wahl name="Spielweise" wert={b.eigen.verhalten ?? 'keine'} optionen={SPIELWEISE} onWahl={a => eingriff(kern.liveVerhalten(a === 'keine' ? null : a, b.anzahl))} /><p className="unter">Offensiver bringt dich öfter vors Tor, defensiver hilft nach hinten. Wer Kräfte schont, bleibt länger frisch.</p></Fenster>}
    {bank && !b.eigen && <Eingriff b={b} ich={ich} er={b.teams[1 - b.mein]} zu={() => setBank(false)} mach={eingriff} />}
  </div>;
}
/** Zählt nach übersprungenen Phasen sichtbar bis zur neuen Minute hoch. */
function Uhr({ min, nach }: { min: string; nach: number | null }) {
  const [z, setZ] = useState(min), alt = useRef(min);
  useEffect(() => {
    const von = parseInt(alt.current), bis = parseInt(min); alt.current = min; if (bis - von < 2) return setZ(min);
    let n = 0; const t = setInterval(() => { n++; if (n >= 10) { clearInterval(t); setZ(min); } else setZ(String(Math.round(von + (bis - von) * n / 10))); }, 65); return () => clearInterval(t);
  }, [min]);
  return <>{z}′{nach && z === min ? <small className="nach">+{nach}</small> : null}</>;
}
/** Verlauf des Elfmeterschießens: volle Punkte für Treffer, Kreuze für Fehlschüsse. */
function Punkte({ e, h, a }: { e: NonNullable<Spielbild['elfer']>; h: string; a: string }) {
  const n = Math.max(5, e.serie[0].length, e.serie[1].length);
  return <div className="elfer">{([0, 1] as const).map(t => <div key={t}><span>{t ? a : h}</span><i role="img" aria-label={e.serie[t].map(x => x ? 'getroffen' : 'verschossen').join(', ')}>{Array.from({ length: n }, (_, i) => <b key={i} className={e.serie[t][i] === undefined ? '' : e.serie[t][i] ? 'drin' : 'daneben'}>{e.serie[t][i] === false ? '×' : ''}</b>)}</i><strong>{e.stand[t]}</strong></div>)}</div>;
}
/** Name einer Stufe, wie er auch auf den Schaltern steht */
const wort = <T,>(l: readonly (readonly [T, string])[], x: T) => (l.find(y => y[0] === x)?.[1] ?? '').toLowerCase();
function Eingriff({ b, ich, er, zu, mach }: { b: Spielbild; ich: Spielbild['teams'][0]; er: Spielbild['teams'][0]; zu: () => void; mach: (p: Promise<Spielbild>) => Promise<boolean> }) {
  const [raus, setRaus] = useState<string | null>(null), s = ich.elf.find(m => m.id === raus), n = b.anzahl, [bib] = useBibliothek(b);
  return <Fenster titel={s ? s.name : b.rat !== null ? 'Rat an den Cheftrainer' : 'Eingreifen'} zu={zu}>{s ? <>
    <button className="zurueck" onClick={() => setRaus(null)}>‹ Zur Elf</button>
    <div className="feld">Einzelanweisung<Wahl name="Einzelanweisung" wert={ich.anweisungen[s.id] ?? 'keine'} optionen={ANWEISUNGEN} onWahl={a => { const x = { ...ich.anweisungen }; if (a === 'keine') delete x[s.id]; else x[s.id] = a; mach(kern.liveTaktik({ anweisungen: x }, n)); }} /></div>
    <details className="auf"><summary>Rolle: {rollenname(s.rolle) ?? 'Freies Spiel'}{ich.rollen[s.id] ? '' : ' (automatisch)'}</summary><RollenWahl rolle={ich.rollen[s.id] ?? null} auto={ich.rollen[s.id] ? null : s.rolle} rollen={s.rollen} onWahl={r => { const x = { ...ich.rollen }; if (r) x[s.id] = r; else delete x[s.id]; mach(kern.liveTaktik({ rollen: x }, n)); }} /></details>
    <h3>Auswechseln gegen</h3>{ich.wechselFrei === 0 ? <p>Alle Wechsel sind aufgebraucht.</p> : <ul className="liste">{ich.bank.map(x => <li key={x.id}><button onClick={async () => { if (await mach(kern.liveWechsel(s.id, x.id, n))) setRaus(null); }}><span><i className="pos">{x.pos}</i> {x.name}<small>{x.stil}</small></span><Fit n={x.fit} /><Staerke n={x.staerke} /></button></li>)}</ul>}
  </> : <>
    {b.rat !== null && <p className="unter">{b.rat ? `Der Cheftrainer hört dir noch ${b.rat === 1 ? 'einmal' : `${b.rat}-mal`} zu. Ob er deinem Rat folgt, entscheidet er selbst.` : 'Der Cheftrainer hat heute genug gehört.'}</p>}
    <LiveBibliothek b={bib} rat={b.rat !== null} onWahl={(id, nr) => mach(kern.liveGespeichert(id, nr, n))} />
    <div className="regler"><label className="feld">Formation<Formationsliste wert={ich.formation} feste={b.formationen} eigen={bib?.formationen ?? []} onWahl={f => mach(kern.liveTaktik({ formation: f }, n))} /></label>
      <div className="feld">Ausrichtung<Wahl name="Ausrichtung" wert={ich.ausrichtung} optionen={AUSRICHTUNG} onWahl={x => mach(kern.liveTaktik({ ausrichtung: x }, n))} /></div>
      <div className="feld">Pressing<Wahl name="Pressing" wert={ich.pressing} optionen={PRESSING} onWahl={x => mach(kern.liveTaktik({ pressing: x }, n))} /></div></div>
    <details className="auf"><summary>Spielidee: {ideeText(ich.stil).name}</summary><div className="regler"><IdeeWahl stil={ich.stil} angepasst={false} darf onWahl={x => mach(kern.liveTaktik({ stil: x }, n))} /><VorgabenWahl v={ich.vorgaben} darf onWahl={x => mach(kern.liveTaktik({ vorgaben: x }, n))} /></div></details>
    <p className="unter">{er.name} spielt {formationsname(er.formation)}, {ideeText(er.stil).name}. Ausrichtung: {wort(AUSRICHTUNG, er.ausrichtung)}, Pressing: {wort(PRESSING, er.pressing)}.{b.tipp && ` Der Co-Trainer rät: ${b.tipp}.`}</p>
    <h3>Auf dem Platz, noch {ich.wechselFrei} Wechsel</h3>
    <ul className="liste">{ich.elf.map(m => <li key={m.id}><button onClick={() => setRaus(m.id)}><span><i className="pos">{m.pos}</i> {m.name}{m.gelb && <i className="gelbe" aria-label="Gelbe Karte" />}<small>{[m.stil, ich.anweisungen[m.id], m.laune].filter(Boolean).join(', ')}</small></span><Fit n={m.fit} /><em>{m.note.toFixed(1).replace('.', ',')}</em></button></li>)}</ul></>}
  </Fenster>;
}
