import type { Ansichten } from '../ansichten.ts';
import type { Fanschritt } from '../kern/fans.ts';
import { kern } from './kern.ts';
import { laune, Wert } from './Medien.tsx';
import { geld, Karte, useAnsicht, useApp, Wappen, zeige } from './teile.tsx';

type Lage = NonNullable<NonNullable<ReturnType<Ansichten['kader']>>['fans']>;
const ART = { 1: 'Nachbarn', 2: 'im Spiel entstanden', 3: 'bekannte Rivalität' };
function Verhaeltnisse({ f }: { f: Pick<Lage, 'rivalen' | 'freunde'> }) {
  const { gehe } = useApp(), Klub = ({ v, text }: { v: { id: string; name: string; kurz: string; farbe: string }; text?: string }) => <li><button onClick={() => gehe({ art: 'verein', id: v.id })}><span><Wappen v={v} />{v.name}</span>{text && <small>{text}</small>}</button></li>;
  return <><h3>Rivalen</h3>{f.rivalen.length ? <ul className="liste">{f.rivalen.map(v => <Klub key={v.id} v={v} text={ART[v.art]} />)}</ul> : <p className="unter">Zurzeit keine. Enge Titelkämpfe, Abstiegsduelle und Wechsel von Stars können neue Rivalitäten schaffen.</p>}
    {f.freunde.length > 0 && <><h3>Fanfreundschaften</h3><ul className="liste">{f.freunde.map(v => <Klub key={v.id} v={v} />)}</ul></>}</>;
}
/** Fans eines anderen Vereins auf dessen Seite */
export function Fankarte({ f }: { f: Lage }) {
  return <Karte titel="Fans"><Wert name="Stimmung" n={f.stimmung} text={laune(f.stimmung)} />{f.protest && <p className="rot">{f.protest.text}</p>}<dl><dt>Erwartung</dt><dd>Platz {f.erwartet}</dd>{f.szene && <><dt>Fanszene</dt><dd>{f.szene.name}</dd><dt>Aktive Fans</dt><dd>etwa {f.szene.mitglieder.toLocaleString('de')}, {f.szene.wesen}</dd></>}</dl><Verhaeltnisse f={f} /></Karte>;
}
export function Fans() {
  const d = useAnsicht('fans'), { tu, neu, melde } = useApp(); if (!d) return <><h1>Fans</h1><p className="leer">Zu diesem Verein gibt es keine eigene Fanszene.</p></>;
  const mache = async (was: Fanschritt) => { const t = await tu(kern.fans(was)); neu(); if (t) melde(t); };
  const Schritt = ({ was, titel, text }: { was: Fanschritt; titel: string; text: string }) => { const g = d.schritte[was]; return <li><b>{titel}</b><small>{text}</small><div className="leiste"><button disabled={!!g} onClick={() => mache(was)}>{was === 'fahrt' ? `Bezahlen, ${geld(d.fahrtkosten)}` : titel}</button></div>{g && <small className="grund">{g}</small>}</li>; };
  const r = d.heimspiel?.rueckhalt ?? 100;
  return <><h1>Fans</h1><p className="unter">Die Fanszenen sind erfunden, ihre Namen haben aber einen Bezug zum Verein.</p><div className="raster">
    <Karte titel="Stimmung"><Wert name="Stimmung der Fans" n={d.stimmung} text={laune(d.stimmung)} /><dl>
      <dt>Erwartung der Fans</dt><dd>Platz {d.erwartet}</dd>{d.ziel !== null && <><dt>Ziel des Vorstands</dt><dd>Platz {d.ziel}</dd></>}{d.platz !== null && <><dt>Tabelle</dt><dd>Platz {d.platz}</dd></>}{d.auslastung !== null && <><dt>Auslastung im Schnitt</dt><dd>{d.auslastung} %</dd></>}</dl>
      {d.heimspiel && <p>Nächstes Heimspiel am {zeige(d.heimspiel.datum)} gegen {d.heimspiel.gegner.name}: Der Heimvorteil ist {r >= 108 ? 'größer als üblich' : r <= 60 ? 'sehr klein' : r <= 92 ? 'kleiner als üblich' : 'so groß wie üblich'} ({r} %).</p>}</Karte>
    {d.protest && <Karte titel="Protest"><p className="rot">{d.protest.text}, seit {zeige(d.protest.seit)}.</p><p className="unter">{{ trainer: 'Der Protest endet, wenn der Trainer geht, die Ergebnisse besser werden oder du die Fans überzeugst.', spieler: 'Der Spieler leidet darunter. Der Protest endet, wenn er geht oder sich die Stimmung bessert.', vorstand: 'Bessere Ergebnisse und Gespräche beruhigen die Lage.', preise: 'Der Protest endet, sobald die Preise wieder normal sind.', investor: 'Solange der Investor da ist, helfen nur Erfolg und Gespräche.' }[d.protest.grund]}</p>
      <ul className="jobs">{d.protest.grund === 'preise' && d.chef && <Schritt was="preise" titel="Preise senken" text="Die Fans beenden den Protest sofort." />}<Schritt was="hart" titel="Hart bleiben" text="Der Vorstand schätzt das. Der Protest kann verlaufen oder größer werden." /></ul></Karte>}
    <Karte titel="Fanszene">{d.szene ? <><p><b>{d.szene.name}</b><br />Etwa {d.szene.mitglieder.toLocaleString('de')} aktive Fans, {d.szene.wesen}. {d.szene.text}</p>{d.szene.bezug && <p className="unter">Zum Namen: {d.szene.bezug}</p>}{d.beirat && <p>Ein Fanbeirat vertritt die Fans im Verein.</p>}<ul className="jobs"><Schritt was="gespraech" titel="Fans treffen" text="Je glaubwürdiger du bist, desto mehr hilft das Gespräch." />{d.chef && <><Schritt was="fahrt" titel="Auswärtsfahrt bezahlen" text="Mehr eigene Fans beim nächsten Auswärtsspiel. Der Heimvorteil des Gegners sinkt." />{!d.beirat && <Schritt was="beirat" titel="Fanbeirat gründen" text="Proteste entstehen seltener, höhere Preise verärgern die Fans dafür stärker. Das bleibt dauerhaft." />}</>}</ul></> : <p>Dein Verein ist zu klein für eine organisierte Fanszene.</p>}</Karte>
    <Karte titel="Rivalen und Freunde"><Verhaeltnisse f={d} /></Karte>
    {d.chronik.length > 0 && <Karte titel="Fans in deiner Liga">{d.chronik.map(e => <p key={e.id}><small>{zeige(e.datum)}</small><br />{e.text}</p>)}</Karte>}
  </div></>;
}
