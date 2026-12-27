import { useCallback, useEffect, useRef, useState } from 'react';
import type { Spielbild } from '../ansichten.ts';
import type { Ereignis } from '../kern/typen.ts';
import { zeiten } from './buehne.ts';
import { Feld } from './Feld.tsx';
import { kern } from './kern.ts';
import { Spielwerte, Ticker } from './Seiten.tsx';
import { ANWEISUNGEN, AUSRICHTUNG, nachname, PRESSING } from './Taktik.tsx';
import { Fenster, Fit, Karte, Staerke, useApp, Wahl } from './teile.tsx';

const TEMPO: [number, string][] = [[1, '1×'], [2, '2×'], [4, '4×'], [10, '10×']];
export function Live({ fertig }: { fertig: (id: string) => void }) {
  const { tu, melde } = useApp(), [b, setB] = useState<Spielbild | null>(null), [ev, setEv] = useState<Ereignis[]>([]), [laeuft, setLaeuft] = useState(false), [tempo, setTempo] = useState(1), [sicht, setSicht] = useState<'feld' | 'ticker'>('feld'), [bank, setBank] = useState(false), [halt, setHalt] = useState(0), [stand, setStand] = useState<Spielbild | null>(null);
  const anzahl = useRef(0), beschaeftigt = useRef(false);
  const nimm = useCallback((x: Spielbild | undefined, alles = false) => { if (!x) return; setEv(l => alles ? x.ereignisse : [...l, ...x.ereignisse]); anzahl.current = x.anzahl; setB(x); }, []);
  useEffect(() => { let da = true; tu(kern.liveStart()).then(x => da && nimm(x, true)); return () => { da = false; }; }, [tu, nimm]);
  useEffect(() => {
    if (!laeuft || !b || b.fertig) return;
    const warte = b.schritt ? zeiten(b).dauer * 1000 / tempo : 0;
    const u = setTimeout(async () => {
      if (beschaeftigt.current) return; beschaeftigt.current = true;
      const x = await tu(kern.liveSchritt(1, anzahl.current)); beschaeftigt.current = false; nimm(x);
      if (!x) return setLaeuft(false);
      if (x.pause || x.fertig) setLaeuft(false);
      const eig = x.ereignisse.find(e => (e.art === 'verletzung' || e.art === 'rot') && e.team === x.mein); if (eig && x.darf) { setLaeuft(false); melde(eig.text); }
    }, warte);
    return () => clearTimeout(u);
  }, [laeuft, b, tempo, tu, nimm, melde, halt]);
  // Spielstand, Ticker und Werte folgen dem Ball: Ein Tor steht erst da, wenn der Ball im Netz ist.
  const letzter = useRef(-1);
  useEffect(() => {
    if (!b) return; const naechster = b.schritt === letzter.current + 1; letzter.current = b.schritt;
    const t = setTimeout(() => setStand(b), naechster ? zeiten(b).sichtbar * 1000 / tempo : 0); return () => clearTimeout(t);
  }, [b]);
  if (!b) return <p className="leer">Die Mannschaften laufen ein …</p>;
  const j = stand ?? b, sichtbar = ev.slice(0, j.anzahl), [h, a] = b.teams, ich = b.teams[b.mein];
  const spring = async () => { setLaeuft(false); if (beschaeftigt.current) return; beschaeftigt.current = true; nimm(await tu(kern.liveSchritt(1000, anzahl.current))); beschaeftigt.current = false; };
  const eingriff = async (p: Promise<Spielbild>) => { const x = await tu(p); nimm(x); setHalt(n => n + 1); return !!x; };
  const torliste = (t: 0 | 1) => sichtbar.filter(e => e.art === 'tor' && e.team === t).map(e => `${nachname(b.teams[t].elf.find(m => m.id === e.spieler)?.name ?? e.text.slice(5).split(' (')[0])} ${e.min}′`).join(', ');
  return <div className="live">
    <header><div className="stand"><span>{h.name}</span><b aria-live="polite">{j.tore[0]}:{j.tore[1]}</b><span>{a.name}</span></div><div className="schuetzen"><small>{torliste(0)}</small><em>{j.fertig ? 'Ende' : j.pause ? (j.verlaengerung ? 'Verlängerung' : 'Halbzeit') : `${b.min}′`}</em><small>{torliste(1)}</small></div></header>
    <div className="steuer">
      {j.fertig ? <button className="haupt" onClick={async () => { const id = await tu(kern.liveAbschluss()); if (id) fertig(id); }}>Spiel abschließen</button>
        : <><button className="haupt" onClick={() => setLaeuft(!laeuft)}>{laeuft ? 'Pause' : b.schritt === 0 ? 'Anpfiff' : b.pause ? (b.verlaengerung ? 'Verlängerung' : 'Zweite Halbzeit') : 'Weiter'}</button><Wahl name="Tempo" wert={tempo} optionen={TEMPO} onWahl={setTempo} />
          {b.darf && <button onClick={() => { setLaeuft(false); setBank(true); }}>Eingreifen</button>}<button className="leise" onClick={spring}>{Number(b.min.split('+')[0]) > 45 || b.pause ? 'Bis zum Abpfiff' : 'Bis zur Halbzeit'}</button></>}
      <div className="nurklein"><Wahl name="Ansicht" wert={sicht} optionen={[['feld', '2D'], ['ticker', 'Ticker']]} onWahl={setSicht} /></div>
    </div>
    <div className={`buehne zeigt-${sicht}`}><div className="links"><Feld b={b} tempo={tempo} laeuft={laeuft} /><Karte titel="Spielwerte"><Spielwerte w={j.werte} /></Karte></div><div className="rechts"><Karte titel="Live-Ticker"><Ticker e={sichtbar} h={h} a={a} /></Karte></div></div>
    {bank && <Eingriff b={b} ich={ich} zu={() => setBank(false)} mach={eingriff} />}
  </div>;
}
function Eingriff({ b, ich, zu, mach }: { b: Spielbild; ich: Spielbild['teams'][0]; zu: () => void; mach: (p: Promise<Spielbild>) => Promise<boolean> }) {
  const [raus, setRaus] = useState<string | null>(null), s = ich.elf.find(m => m.id === raus), n = b.anzahl;
  return <Fenster titel={s ? s.name : 'Eingreifen'} zu={zu}>{s ? <>
    <button className="zurueck" onClick={() => setRaus(null)}>‹ Zur Elf</button>
    <div className="feld">Einzelanweisung<Wahl name="Einzelanweisung" wert={ich.anweisungen[s.id] ?? 'keine'} optionen={ANWEISUNGEN} onWahl={a => { const x = { ...ich.anweisungen }; if (a === 'keine') delete x[s.id]; else x[s.id] = a; mach(kern.liveTaktik({ anweisungen: x }, n)); }} /></div>
    <h3>Auswechseln gegen</h3>{ich.wechselFrei === 0 ? <p>Alle Wechsel sind aufgebraucht.</p> : <ul className="liste">{ich.bank.map(x => <li key={x.id}><button onClick={async () => { if (await mach(kern.liveWechsel(s.id, x.id, n))) setRaus(null); }}><span><i className="pos">{x.pos}</i> {x.name}<small>{x.stil}</small></span><Fit n={x.fit} /><Staerke n={x.staerke} /></button></li>)}</ul>}
  </> : <>
    <div className="regler"><label className="feld">Formation<select value={ich.formation} onChange={e => mach(kern.liveTaktik({ formation: e.target.value }, n))}>{b.formationen.map(f => <option key={f}>{f}</option>)}</select></label>
      <div className="feld">Ausrichtung<Wahl name="Ausrichtung" wert={ich.ausrichtung} optionen={AUSRICHTUNG} onWahl={x => mach(kern.liveTaktik({ ausrichtung: x }, n))} /></div>
      <div className="feld">Pressing<Wahl name="Pressing" wert={ich.pressing} optionen={PRESSING} onWahl={x => mach(kern.liveTaktik({ pressing: x }, n))} /></div></div>
    <h3>Auf dem Platz, noch {ich.wechselFrei} Wechsel</h3>
    <ul className="liste">{ich.elf.map(m => <li key={m.id}><button onClick={() => setRaus(m.id)}><span><i className="pos">{m.pos}</i> {m.name}{m.gelb && <i className="gelbe" aria-label="Gelbe Karte" />}<small>{[m.stil, ich.anweisungen[m.id]].filter(Boolean).join(', ')}</small></span><Fit n={m.fit} /><em>{m.note.toFixed(1).replace('.', ',')}</em></button></li>)}</ul></>}
  </Fenster>;
}
