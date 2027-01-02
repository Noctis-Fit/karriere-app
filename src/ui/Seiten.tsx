import { Fankarte } from './Fans.tsx';
import { Charakterkarte } from './Kabine.tsx';
import { CASINO, WETTAPP } from '../kern/marken.ts';
import { Marktwert } from './Marktwert.tsx';
import { Vereinsprofil } from './Fussballwelt.tsx';
import { Trainertaktik } from './Spielidee.tsx';
import { Fragment, useState } from 'react';
import { Analyse } from './Analyse.tsx';
import type { KaderZeile } from '../ansichten.ts';
import type { Ereignis } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { PROGNOSE } from './MeinSpieler.tsx';
import { NaechsteTermine } from './Kalender.tsx';
import { Kenntnis, Losschicken } from './Scouting.tsx';
import { Klauseln, Verhandlung } from './Transfers.tsx';
import { Ehren } from './Geschichte.tsx';
import { TurnierSeite } from './Turnier.tsx';
import { Pressehinweis } from './Sendung.tsx';
import { Netzkacheln } from './Netzteile.tsx';
import { Vorberichtfenster } from './Vorbericht.tsx';
import { Held, TopNews, Uebersicht, Vereinskarte } from './Zuhause.tsx';
import { Fit, Form, geld, Karte, LAND, LigaWahl, Phase, Spielzeile, Staerke, staerkeKlasse, tageZwischen, useAnsicht, useApp, Wahl, Wappen, zeige, zeigeMitTag } from './teile.tsx';

type Guete = { teile: (number | null)[]; gesamt: number | null; hoch: number; tief: number };
/** Stärke beider Mannschaften je Mannschaftsteil. Der bessere Wert ist hervorgehoben. */
function Vergleich({ h, a }: { h: Guete; a: Guete }) {
  const Z = ({ n, x, y }: { n: string; x: number | null; y: number | null }) => <tr><td className={(x ?? 0) > (y ?? 0) ? 'besser' : ''}>{x ?? '–'}</td><th scope="row">{n}</th><td className={(y ?? 0) > (x ?? 0) ? 'besser' : ''}>{y ?? '–'}</td></tr>;
  const form = (q: Guete) => q.hoch + q.tief ? <>{q.hoch > 0 && <>{q.hoch} <Phase p="hoch" /></>} {q.tief > 0 && <>{q.tief} <Phase p="tief" /></>}</> : '–';
  return <table className="vergleich" aria-label="Kadervergleich"><tbody><Z n="Startelf" x={h.gesamt} y={a.gesamt} />{['Tor', 'Abwehr', 'Mittelfeld', 'Angriff'].map((n, i) => <Z key={n} n={n} x={h.teile[i]} y={a.teile[i]} />)}{h.hoch + h.tief + a.hoch + a.tief > 0 && <tr><td>{form(h)}</td><th scope="row">Formphasen</th><td>{form(a)}</td></tr>}</tbody></table>;
}
export function Zentrale() {
  const d = useAnsicht('zentrale'), k = useAnsicht('kopf'), { gehe } = useApp(), [vorher, setVorher] = useState(false); if (!d || !k) return null;
  const n = d.naechstes, tage = n ? tageZwischen(k.datum, n.datum) : 0;
  return <><Held gruss="Willkommen zurück," name={k.nutzer} /><div className="raster">
    <Vereinskarte name={k.verein.name} v={k.verein} l={d.lage} unter={k.ligaName} onClick={() => gehe({ art: 'kader' })} />
    {n && <section className="naechstes" style={{ '--h': n.h.farbe, '--a': n.a.farbe } as React.CSSProperties}>
      <p>{tage === 0 ? 'Heute' : tage === 1 ? 'Morgen' : `In ${tage} Tagen`}, {zeigeMitTag(n.datum)}, {n.pokal && `${n.pokal}, `}{n.runde}</p>
      <div className="duell"><button onClick={() => gehe({ art: 'verein', id: n.h.id })}><Wappen v={n.h} gross /><b>{n.h.name}</b>{d.gestartet && n.platzH && <small>Platz {n.platzH}</small>}<Form f={n.formH} /></button><span>gegen</span><button onClick={() => gehe({ art: 'verein', id: n.a.id })}><Wappen v={n.a} gross /><b>{n.a.name}</b>{d.gestartet && n.platzA && <small>Platz {n.platzA}</small>}<Form f={n.formA} /></button></div>
      <Vergleich h={n.qualitaetH} a={n.qualitaetA} />
      <p>{n.stadion}</p>
      <button className="analyseknopf" onClick={() => setVorher(true)}>Analyse vor dem Spiel</button>
      {k.coacht && d.maengel.length > 0 && <div className="warnung">{d.maengel.join(' ')} <button className="link" onClick={() => gehe({ art: 'taktik' })}>Aufstellung ändern</button></div>}
    </section>}
    {k.freigaben > 0 && <button className="hinweisband" onClick={() => gehe({ art: 'personal' })}>{k.freigaben === 1 ? 'Ein Transfer wartet' : `${k.freigaben} Transfers warten`} auf deine Freigabe</button>}
    {d.ich && <button className="hinweisband" onClick={() => gehe({ art: 'ich' })}>{d.ich.prognose ? PROGNOSE[d.ich.prognose] : 'Training, Gespräche und Vertrag'} Vertrauen des Trainers: {d.ich.vertrauen} von 100</button>}
    {k.angebote > 0 && <button className="hinweisband" onClick={() => gehe({ art: 'ich' })}>{k.angebote === 1 ? 'Ein Verein will' : `${k.angebote} Angebote für`} dich als Spieler{k.angebote === 1 ? ' haben' : ''}. Ansehen</button>}
    {d.angebote > 0 && k.modus === 'sportdirektor' && <button className="hinweisband" onClick={() => gehe({ art: 'transfers' })}>{d.angebote === 1 ? 'Ein Angebot für einen deiner Spieler' : `${d.angebote} Angebote für deine Spieler`} ansehen</button>}
    <Pressehinweis />
    {k.arbeit && <button className="hinweisband" onClick={() => gehe({ art: k.interim ? 'taktik' : 'training' })}>{k.interim ? 'Du bist Interimstrainer: Aufstellung und Taktik festlegen' : k.arbeit === 'cotrainer' ? 'Training planen und den Cheftrainer beraten' : 'Training deiner Mannschaft planen'}</button>}
    <NaechsteTermine />
    <Uebersicht l={d.lage} spiel={false} alle={() => gehe({ art: 'liga' })} /><TopNews l={d.lage} alle={() => gehe({ art: 'medien' })} />
    <Netzkacheln />
    <Karte titel="Nachrichten" rechts={<button className="link" onClick={() => gehe({ art: 'post' })}>Alle</button>}><ul className="post">{d.post.map(p => <li key={p.id} className={p.gelesen ? '' : 'neu'}><span className="von">{p.von}</span><small>{zeige(p.datum)}</small><b>{p.titel}</b><p>{p.text}</p>{p.offen && <button className="link antwort" onClick={() => gehe({ art: 'post' })}>Antworten</button>}</li>)}</ul></Karte>
    <Karte titel={k.ligaName} rechts={<button className="link" onClick={() => gehe({ art: 'liga' })}>Tabelle</button>} eng><table className="tab"><tbody>{d.tabelle.map(z => <tr key={z.verein} className={z.verein === k.verein.id ? 'ich' : ''}><td>{z.platz}</td><td className="name"><Wappen v={z.v} />{z.v.name}</td><td>{z.sp}</td><td>{z.tore - z.gegen > 0 ? '+' : ''}{z.tore - z.gegen}</td><td><b>{z.punkte}</b></td></tr>)}</tbody></table></Karte>
    <Karte titel="Letzte Spiele" rechts={<button className="link" onClick={() => gehe({ art: 'spielplan' })}>Spielplan</button>} eng>{d.letzte.length ? d.letzte.map(s => <Spielzeile key={s.id} s={s} />) : <p className="leer">In dieser Saison wurde noch nicht gespielt.</p>}</Karte>
    <Karte titel="Kaderlage" eng>{[...d.ausfaelle, ...d.muede].length ? <ul className="liste">{d.ausfaelle.map(s => <li key={s.id}><button onClick={() => gehe({ art: 'spieler', id: s.id })}><span>{s.name}</span><small className="rot">{s.status}{s.bis ? ` bis ${zeige(s.bis)}` : ''}</small></button></li>)}{d.muede.map(s => <li key={s.id}><button onClick={() => gehe({ art: 'spieler', id: s.id })}><span>{s.name}</span><small>Fitness {s.fit} %</small></button></li>)}</ul> : <p className="leer">Alle {d.kaderGroesse} Spieler sind einsatzbereit. Altersschnitt {d.schnittAlter.toFixed(1).replace('.', ',')} Jahre.</p>}</Karte>
    {d.inForm.length > 0 && <Karte titel="Formhochs und Formtiefs" eng><ul className="liste">{d.inForm.map(s => <li key={s.id}><button onClick={() => gehe({ art: 'spieler', id: s.id })}><span><i className="pos">{s.pos}</i> {s.name}</span><small>{s.phase === 'hoch' ? 'Formhoch' : 'Formtief'} seit {zeige(s.phaseSeit!)} <Phase p={s.phase} /></small></button></li>)}</ul></Karte>}
  </div>{vorher && n && <Vorberichtfenster zu={() => setVorher(false)} />}</>;
}

export function Kader({ id }: { id?: string }) {
  const k = useAnsicht('kopf'), d = useAnsicht('kader', ...(id ? [id] : [])), { gehe, tu, neu, melde } = useApp(), [schicke, setSchicke] = useState(false), [sicht, setSicht] = useState<'jetzt' | 'vertrag' | 'saison'>('jetzt');
  if (!d || !k) return null; const j = k.datum;
  const Reihe = (s: KaderZeile) => <tr key={s.id} onClick={() => gehe({ art: 'spieler', id: s.id })} className={s.bereit ? '' : 'aus'}>
    <td className="pos">{s.pos}</td><td className="name"><button className="link">{s.name}</button> <Phase p={s.phase} />{(s.status || s.leiheVon) && <small>{s.status || `Leihe von ${s.leiheVon}`}</small>}{s.liste && <small>Auf der Transferliste</small>}</td><td>{s.geschaetztesAlter ? '~' : ''}{s.alter}</td><td><Staerke n={s.staerke} u={s.unsicher} /></td>
    {sicht === 'jetzt' ? <><td><Fit n={s.fit} /></td><td className={s.stimmung === 'unzufrieden' ? 'rot' : ''}>{s.stimmung}</td></> : sicht === 'vertrag' ? <><td className={s.vertragBis < `${+j.slice(0, 4) + 1}-01-01` && !s.leiheVon ? 'rot' : ''}>{s.vertragBis.slice(0, 4)}</td><td className="eineZeile">{geld(s.wert).replace(' €', '')}</td></> : <><td>{s.sp}</td><td>{s.tore}</td><td>{s.vor}</td><td>{s.note ? s.note.toFixed(1).replace('.', ',') : '–'}</td></>}</tr>;
  return <><h1>{d.verein.name}</h1><p className="unter">{d.ligaName}. {d.verein.stadion}, {d.verein.kapazitaet.toLocaleString('de')} Plätze. Trainer: {d.verein.trainer === 'Interimstrainer' ? d.verein.trainer : <button className="link" onClick={() => gehe({ art: 'trainerakte', id: d.verein.trainer })}>{d.verein.trainer}</button>}. {d.spieler.length} Spieler.{d.partner && <> <button className="link" onClick={() => gehe({ art: 'verein', id: d.partner!.id })}>{d.partner.name} ansehen</button></>} <button className="link" onClick={() => gehe({ art: 'chronik', id: d.verein.id })}>Vereinschronik ansehen</button>{id && <> <button className="link" onClick={() => gehe({ art: 'jugendverein', id })}>U19 und U17 ansehen</button></>}</p>
    {!d.eigener && k.verein.id && d.partner?.id !== k.verein.id && <div className="leiste"><button disabled={d.beobachtet} onClick={() => setSchicke(true)}>{d.beobachtet ? 'Wird gerade beobachtet' : 'Mannschaft beobachten lassen'}</button>
      {d.besuch && <button onClick={async () => { const an = !d.besuch!.geplant; if (await tu(kern.spielbesuch(an ? id! : null).then(() => true))) melde(an ? `Du fährst am ${zeige(d.besuch!.datum)} zum Spiel ${d.besuch!.h.name} gegen ${d.besuch!.a.name}.` : 'Besuch abgesagt.'); neu(); }}>{d.besuch.geplant ? 'Spielbesuch absagen' : `Spiel am ${zeige(d.besuch.datum)} selbst ansehen`}</button>}</div>}
    {schicke && <Losschicken art="verein" ziel={id!} name={d.verein.name} zu={() => setSchicke(false)} />}
    <Wahl name="Spalten" wert={sicht} optionen={[['jetzt', 'Zustand'], ['vertrag', 'Vertrag'], ['saison', 'Saisonwerte']]} onWahl={setSicht} />
    <Karte eng><table className="tab klick"><thead><tr><th>Pos.</th><th className="name">Name</th><th>Alter</th><th>Stärke</th>{sicht === 'jetzt' ? <><th>Fitness</th><th>Stimmung</th></> : sicht === 'vertrag' ? <><th>Bis 30.6.</th><th>Wert (€)</th></> : <><th>Sp.</th><th>Tore</th><th>Vorl.</th><th>Note</th></>}</tr></thead><tbody>{d.spieler.map(Reihe)}</tbody></table></Karte>
    <p className="hinweis">Stärke, Marktwert und Vertragsende sind Schätzwerte. Bei fremden Spielern steht eine Spanne, bis ein Scout sie beobachtet hat. Ein ~ markiert ein geschätztes Alter.</p>
    {d.profil && <Vereinsprofil p={d.profil} />}{d.fans && !d.eigener && <Fankarte f={d.fans} />}
    {d.verein.taktik && <Karte titel={`Taktik von ${d.verein.trainer}`}><Trainertaktik t={d.verein.taktik} /></Karte>}
    {d.verliehen.length > 0 && <Karte titel="Verliehen" eng><table className="tab klick"><tbody>{d.verliehen.map(Reihe)}</tbody></table></Karte>}
    {d.ehemalige.length > 0 && <Karte titel="Ehemalige Spieler im Amt"><dl>{d.ehemalige.map(e => <FeldZeile key={e.name} n={e.name} w={`${e.was}${e.hier ? ', spielte früher hier' : ''}`} />)}</dl></Karte>}</>;
}
const komma2 = (x: number) => x.toFixed(1).replace('.', ',');
const FELD = { geb: 'Geburtsdatum', pos: 'Position', staerke: 'Stärke und Attribute', vertrag: 'Vertragsende, Gehalt' } as const;
export function Spieler({ id }: { id: string }) {
  const s = useAnsicht('spieler', id), k = useAnsicht('kopf'), { gehe, tu, neu, melde } = useApp(), [offen, setOffen] = useState(false), [schicke, setSchicke] = useState(false); if (!s) return null;
  return <><h1>{s.nr ? <span className="nr">{s.nr}</span> : null}{s.name}</h1>
    <p className="unter">{s.verein && <button className="link" onClick={() => gehe({ art: 'verein', id: s.verein!.id })}>{s.verein.name}</button>}{s.leiheVon && `, Leihe von ${s.leiheVon}`}{s.status && <span className="rot">, {s.status}{s.bis && ` bis ${zeige(s.bis)}`}</span>}</p>
    {s.vereinbart && <p className="warnung">Wechselt zum {zeige(s.vereinbart.termin)} zu {s.vereinbart.nach}.</p>}
    {s.ich ? <p className="aktion"><button className="haupt" onClick={() => gehe({ art: 'ich' })}>Das bist du: Training, Angebote und Vertrag</button></p> : s.wechselIntern && !s.eigener ? null : s.modus === 'sportdirektor' ? !s.vereinbart && s.handelt && <p className="aktion"><button className="haupt" onClick={() => setOffen(true)}>{s.eigener ? 'Vertrag und Verkauf' : 'Verpflichten'}</button></p>
      : s.wuenscht && !s.eigener && !s.vereinbart && <p className="aktion"><button className={s.wunsch ? '' : 'haupt'} onClick={async () => { await tu(kern.wunsch(s.id, !s.wunsch)); neu(); }}>{s.wunsch ? 'Nicht mehr als Wunschspieler führen' : 'Als Wunschspieler nennen'}</button></p>}
    {!s.ich && s.bestimmt && s.wechselIntern && <p className="aktion"><button disabled={!!s.wechselIntern.grund} onClick={async () => { await tu(kern.verschiebe(s.id)); neu(); }}>In die {s.wechselIntern.zweite ? 'zweite' : 'erste'} Mannschaft</button>{s.wechselIntern.grund && <small className="grund">{s.wechselIntern.grund}</small>}</p>}
    {!s.ich && s.bestimmt && s.jugend && <p className="aktion"><button disabled={!!s.jugend.grund} onClick={async () => { if (await tu(kern.jugendRunter(s.id).then(() => true))) { melde(`${s.name} spielt jetzt in der ${s.jugend!.team}.`); gehe({ art: 'jugend' }); } neu(); }}>In die {s.jugend.team} schicken</button>{s.jugend.grund && <small className="grund">{s.jugend.grund}</small>}</p>}
    <p className="aktion"><button onClick={() => gehe({ art: 'netz', id: 'linsensalat', konto: `s/${s.id}` })}>Konto auf Linsensalat</button></p>
    {offen && <Verhandlung id={id} zu={() => setOffen(false)} />}
    {schicke && <Losschicken art="spieler" ziel={id} name={s.name} zu={() => setSchicke(false)} />}
    {s.karriereende && <p className="hinweis">{s.karriereende.grund === 'verletzung' ? 'Muss die Karriere nach einer schweren Verletzung beenden.' : `Beendet am ${zeige(s.karriereende.am)} die Karriere.`}</p>}
    {s.absturz && <p className="hinweis">Hat seit {zeige(s.absturz.seit)} stark nachgelassen. Stärke davor: {s.absturz.vorher}.</p>}
    <div className="raster">
      {s.kenntnis < 100 && <Karte titel="Scouting"><Kenntnis n={s.kenntnis} /><p>{s.gutachten ?? (s.kenntnis < 60 ? 'Wir kennen diesen Spieler nur ungefähr. Ein Scout liefert genauere Werte und eine Einschätzung.' : 'Wir kennen diesen Spieler gut.')}</p>{s.scout && <p className="unter">{s.scout} beobachtet ihn gerade.</p>}
        {k?.verein.id && !k.spieler && <div className="leiste">{!s.scout && s.kenntnis < 90 && <button onClick={() => setSchicke(true)}>Scout schicken</button>}<button onClick={async () => { await tu(kern.beobachte(s.id, !s.beobachtet)); neu(); }}>{s.beobachtet ? 'Von der Beobachtungsliste nehmen' : 'Auf die Beobachtungsliste'}</button></div>}</Karte>}
      <Karte titel="Steckbrief"><dl><dt>Position</dt><dd>{s.pos}{s.andere.length > 0 && <small> auch {s.andere.map(a => `${a.pos} ${a.wert}`).join(', ')}</small>}</dd><dt>Stärke</dt><dd><Staerke n={s.staerke} u={s.unsicher} /></dd>{s.pot && <><dt>Mögliche Stärke</dt><dd>{s.pot[0]} bis {s.pot[1]}</dd></>}<dt>Alter</dt><dd>{s.geschaetztesAlter ? `etwa ${s.alter}` : `${s.alter}, geboren ${zeige(s.geb)}`}</dd>{s.ausbildung && <><dt>Ausgebildet bei</dt><dd>{s.ausbildung}</dd></>}{s.jugendvereine.length > 0 && <><dt>Jugendklubs</dt><dd>{s.jugendvereine.join(', ')}</dd></>}{s.frueher.length > 0 && <><dt>Frühere Vereine</dt><dd>{s.frueher.join(', ')}</dd></>}<dt>Nation</dt><dd>{s.nation ?? LAND[s.nat] ?? s.nat}</dd>{s.laenderspiele !== null && <><dt>Länderspiele</dt><dd>{s.laenderspiele}{s.laendertore > 0 && <small> {s.laendertore} {s.laendertore === 1 ? 'Tor' : 'Tore'} seit Karrierebeginn</small>}</dd></>}{s.cm && <><dt>Größe</dt><dd>{s.cm} cm</dd></>}<dt>Marktwert</dt><dd>{geld(s.wert)}</dd><dt>Gehalt im Jahr</dt><dd>{geld(s.gehalt)}</dd>{s.eigener && <><dt>Stimmung</dt><dd className={s.stimmung === 'unzufrieden' ? 'rot' : ''}>{s.stimmung}</dd></>}<dt>Vertrag bis</dt><dd>{zeige(s.vertragBis)}</dd><Klauseln d={s} />{s.wechselwunsch && <><dt>Wechselwunsch</dt><dd>{s.wechselwunsch}</dd></>}<dt>Fitness</dt><dd>{s.fit} %</dd><dt>Form</dt><dd>{s.phase === 'hoch' ? 'Formhoch' : s.phase === 'tief' ? 'Formtief' : s.form > 3 ? 'stark' : s.form < -3 ? 'schwach' : 'normal'} <Phase p={s.phase} />{s.phaseSeit && <small> seit {zeige(s.phaseSeit)}</small>}</dd></dl></Karte>
      {s.charakter && <Charakterkarte c={s.charakter} />}
      <Marktwert s={s} />
      <Karte titel="Spielstil"><p><b>{s.stil}</b></p><p className="stil">{s.stilText}</p>{s.kennwerte.length > 0 && <ul className="attr">{s.kennwerte.map(a => <li key={a.name}><span>{a.name}</span><i><b className={staerkeKlasse(a.wert)} style={{ width: `${a.wert}%` }} /></i><em>{a.u ? `${Math.max(1, a.wert - a.u)}–${Math.min(99, a.wert + a.u)}` : a.wert}</em></li>)}</ul>}<p className="hinweis">Stil {s.stilHerkunft}.</p></Karte>
      <Karte titel="Statistik"><table className="tab"><thead><tr><th className="name">Saison</th><th>Sp.</th><th>Tore</th><th>Vorl.</th><th>Gelb</th><th>Note</th></tr></thead><tbody>{[{ ...s.stat, pokal: s.pokal ?? undefined, saisonName: 'Aktuell', vereinName: '' }, ...s.hist].flatMap(h => h.pokal ? [h, { ...h.pokal, saisonName: `${h.saisonName}, Pokale`, vereinName: h.vereinName }] : [h]).map((h, i) => <tr key={i}><td className="name">{h.saisonName}{h.vereinName && <small>{h.vereinName}</small>}</td><td>{h.sp}</td><td>{h.tore}</td><td>{h.vor}</td><td>{h.gelb}</td><td>{h.sp ? (h.note / h.sp).toFixed(1).replace('.', ',') : '–'}</td></tr>)}</tbody></table>{(s.stat.xg ?? s.pokal?.xg) !== undefined && <p className="hinweis">Diese Saison {komma2((s.stat.xg ?? 0) + (s.pokal?.xg ?? 0))} erwartete Tore und {komma2((s.stat.xa ?? 0) + (s.pokal?.xa ?? 0))} erwartete Vorlagen. Gezählt sind Spiele, die Aktion für Aktion berechnet wurden: deine Liga und deine eigenen Spiele.</p>}</Karte>
      <Ehren id={id} />
      {s.gruppen.map(g => <Karte key={g.name} titel={g.name}><ul className="attr">{g.werte.map(a => <li key={a.name}><span>{a.name}</span><i><b className={staerkeKlasse(a.wert)} style={{ width: `${a.wert}%` }} /></i><em>{a.u ? `${Math.max(1, a.wert - a.u)}–${Math.min(99, a.wert + a.u)}` : a.wert}</em></li>)}</ul></Karte>)}
      <Karte titel="Herkunft der Angaben"><dl>{(Object.keys(FELD) as (keyof typeof FELD)[]).map(f => <FeldZeile key={f} n={FELD[f]} w={s.herkunft[f]} />)}</dl></Karte>
    </div></>;
}
const FeldZeile = ({ n, w }: { n: string; w: string }) => <><dt>{n}</dt><dd>{w}</dd></>;

export function Liga() {
  const [wahl, setWahl] = useState<string>();
  if (wahl?.startsWith('turnier-')) return <TurnierSeite key={wahl} id={wahl.slice(8)} onWahl={setWahl} />;
  return wahl?.startsWith('pokal-') ? <PokalSeite key={wahl} id={wahl.slice(6)} onWahl={setWahl} /> : <LigaSeite key={wahl} liga={wahl} onWahl={setWahl} />;
}
const Blaettern = ({ was, zurueck, vor }: { was: string; zurueck?: () => void; vor?: () => void }) => <span className="blaettern"><button aria-label={`Vorherige ${was}`} disabled={!zurueck} onClick={zurueck}>‹</button><button aria-label={`Nächste ${was}`} disabled={!vor} onClick={vor}>›</button></span>;
function PokalSeite({ id, onWahl }: { id: string; onWahl: (id: string) => void }) {
  const [runde, setRunde] = useState<number>(), d = useAnsicht('pokal', { id, runde }), { gehe } = useApp(); if (!d) return null;
  return <><h1>{d.name}</h1><p className="unter">Saison {d.saison}{d.sieger ? `, Sieger: ${d.sieger.name}` : d.dabei ? ', wir sind dabei' : ''}</p>
    <LigaWahl ligen={d.ligen} wert={`pokal-${d.id}`} onWahl={onWahl} />
    <div className="liga"><div><Karte titel={d.runden[d.runde]} rechts={<Blaettern was="Runde" zurueck={d.runde > 0 ? () => setRunde(d.runde - 1) : undefined} vor={d.runde < d.runden.length - 1 ? () => setRunde(d.runde + 1) : undefined} />} eng>{d.spiele.map(s => <Spielzeile key={s.id} s={s} />)}</Karte>
      {d.frei.length > 0 && <Karte titel="Freilos in dieser Runde"><p>{d.frei.map(v => v.name).join(', ')}</p></Karte>}{d.hinweis && <p className="unter">{d.hinweis}</p>}</div>
      {d.tabelle && <Karte titel="Ligaphase" eng><table className="tab klick gross umbruch"><thead><tr><th>Pl.</th><th className="name">Verein</th><th>Sp.</th><th className="weit">Tore</th><th>Diff.</th><th>Pkt.</th></tr></thead><tbody>{d.tabelle.map(z => <tr key={z.verein} className={`${z.ich ? 'ich' : ''} ${z.zone ?? ''}`} onClick={() => gehe({ art: 'verein', id: z.verein })}><td>{z.platz}</td><td className="name"><Wappen v={z.v} /><button className="link">{z.v.name}</button></td><td>{z.sp}</td><td className="weit">{z.tore}:{z.gegen}</td><td>{z.tore - z.gegen > 0 ? '+' : ''}{z.tore - z.gegen}</td><td><b>{z.punkte}</b></td></tr>)}</tbody></table><p className="legende"><span className="auf">Achtelfinale</span><span className="relauf">Zwischenrunde</span></p></Karte>}</div></>;
}
function LigaSeite({ liga, onWahl }: { liga?: string; onWahl: (id: string) => void }) {
  const [p, setP] = useState<{ liga?: string; tag?: number }>({ liga }), d = useAnsicht('liga', p), { gehe } = useApp(); if (!d) return null;
  return <><h1>{d.name}</h1><p className="unter">Saison {d.saison}. <button className="link" onClick={() => gehe({ art: 'geschichte', teil: 'ewig', liga: d.id })}>Ewige Tabelle und Rekorde</button></p>
    <LigaWahl ligen={d.ligen} wert={d.id} onWahl={onWahl} />
    <div className="liga"><Karte titel="Tabelle" eng><table className="tab klick gross"><thead><tr><th>Pl.</th><th className="name">Verein</th><th>Sp.</th><th className="weit">S</th><th className="weit">U</th><th className="weit">N</th><th className="weit">Tore</th><th>Diff.</th><th>Pkt.</th><th className="breit">Form</th></tr></thead><tbody>{d.tabelle.map(z => <Fragment key={z.verein}>{z.gruppe && <tr className="gruppe"><th colSpan={10}>{z.gruppe}</th></tr>}<tr className={`${z.ich ? 'ich' : ''} ${z.zone ?? ''}`} onClick={() => gehe({ art: 'verein', id: z.verein })}><td>{z.platz}</td><td className="name"><Wappen v={z.v} /><button className="link">{z.v.name}</button></td><td>{z.sp}</td><td className="weit">{z.s}</td><td className="weit">{z.u}</td><td className="weit">{z.n}</td><td className="weit">{z.tore}:{z.gegen}</td><td>{z.tore - z.gegen > 0 ? '+' : ''}{z.tore - z.gegen}</td><td><b>{z.punkte}</b>{z.abzug ? <small className="rot" aria-label={`${z.abzug} Punkte Abzug`}>−{z.abzug}</small> : null}</td><td className="breit"><Form f={z.form} /></td></tr></Fragment>)}</tbody></table>{d.tabelle.some(z => z.zone) && <p className="legende">{([['auf', 'Aufstieg'], ['relauf', d.relegationName], ['relab', 'Relegation'], ['ab', 'Abstieg']] as const).filter(([k]) => d.tabelle.some(z => z.zone === k)).map(([k, t]) => <span key={k} className={k}>{t}</span>)}</p>}</Karte>
      <div>{d.relegation.length > 0 && <Karte titel={d.relegationName} eng>{d.relegation.map(s => <Spielzeile key={s.id} s={s} />)}</Karte>}<Karte titel={d.spieltag} rechts={<span className="blaettern"><button aria-label="Vorheriger Spieltag" disabled={d.tag <= 1} onClick={() => setP({ ...p, tag: d.tag - 1 })}>‹</button><button aria-label="Nächster Spieltag" disabled={d.tag >= d.tage} onClick={() => setP({ ...p, tag: d.tag + 1 })}>›</button></span>} eng>{d.spiele.map(s => <Spielzeile key={s.id} s={s} />)}</Karte>
        <Karte titel="Torjäger" eng>{d.jaeger.length ? <table className="tab klick"><thead><tr><th className="name">Spieler</th><th>Sp.</th><th>Vorl.</th><th>Tore</th></tr></thead><tbody>{d.jaeger.map(s => <tr key={s.id} onClick={() => gehe({ art: 'spieler', id: s.id })}><td className="name"><Wappen v={s.v} /><button className="link">{s.name}</button></td><td>{s.sp}</td><td>{s.vor}</td><td><b>{s.tore}</b></td></tr>)}</tbody></table> : <p className="leer">Noch keine Tore.</p>}</Karte></div></div></>;
}
export function Spielplan() { const d = useAnsicht('spielplan'); return d && <><h1>Spielplan</h1><Karte eng>{d.map(s => <Spielzeile key={s.id} s={s} tag />)}</Karte></>; }
export function Vereine() { const [p, setP] = useState<{ liga?: string }>({}), d = useAnsicht('liga', p), { gehe } = useApp(); return d && <><h1>Vereine</h1><LigaWahl ligen={d.ligen.filter(l => !/^(pokal|turnier)-/.test(l.id))} wert={d.id} onWahl={liga => setP({ liga })} /><Karte eng><ul className="liste">{[...d.tabelle].sort((a, b) => a.v.name.localeCompare(b.v.name, 'de')).map(z => <li key={z.verein}><button onClick={() => gehe({ art: 'verein', id: z.verein })}><span><Wappen v={z.v} /> {z.v.name}</span><small>Platz {z.platz}</small></button></li>)}</ul></Karte></>; }
export function Post() {
  const d = useAnsicht('post'), { tu, neu, melde, gehe } = useApp(), [nur, setNur] = useState<'alle' | 'offen'>('alle');
  if (!d) return null; const l = nur === 'offen' ? d.filter(p => p.antworten && p.beantwortet === undefined) : d;
  return <><h1>Nachrichten</h1><div className="leiste"><Wahl name="Auswahl" wert={nur} optionen={[['alle', 'Alle'], ['offen', 'Antwort offen']]} onWahl={setNur} />{d.some(p => !p.gelesen) && <button className="leise" onClick={async () => { await tu(kern.gelesen()); neu(); }}>Alle gelesen</button>}</div>
    <Karte>{l.length ? <ul className="post">{l.map(p => <li key={p.id} className={p.gelesen ? '' : 'neu'}><span className="von">{p.von ?? 'Geschäftsstelle'}</span><small>{zeige(p.datum)}</small><b>{p.titel}</b><p>{p.text}</p>
      {p.antworten && p.beantwortet === undefined && <div className="antworten">{p.antworten.map((a, i) => <button key={i} onClick={async () => { const t = await tu(kern.antworte(p.id, i)); if (t) melde(t); neu(); }}>{a.text}</button>)}</div>}
      {p.antworten && p.beantwortet !== undefined && <p className="deine">Deine Antwort: {p.antworten[p.beantwortet].text}</p>}
      {p.spieler && <button className="link antwort" onClick={() => gehe({ art: 'spieler', id: p.spieler! })}>Spieler ansehen</button>}</li>)}</ul> : <p className="leer">Keine Nachrichten.</p>}</Karte></>;
}
/** Wer das Spiel für Grashalm Sport begleitet */
export const Mikrofon = ({ r }: { r: { kommentar: string; experte: string } }) => <p className="mikrofon"><b>Grashalm Sport</b> Kommentar: {r.kommentar}{r.experte !== r.kommentar && <>, {r.kommentar === 'Jonte Querlatte' ? 'gemeinsam mit' : 'im Studio:'} {r.experte}</>}</p>;
export function Ticker({ e, h, a }: { e: Ereignis[]; h: { kurz: string; farbe: string }; a: { kurz: string; farbe: string } }) {
  return <ol className="ticker">{[...e].reverse().map((x, i) => <li key={e.length - i} className={x.art}><b>{x.min}′</b><span>{x.team !== null && <Wappen v={x.team ? a : h} />}{x.text}{x.stimme && <q className="stimme"><b>{x.stimme.name}</b>{x.stimme.text}</q>}</span></li>)}</ol>;
}
export function Spielwerte({ w }: { w: { schuesse: number; aufsTor: number; xg: number; besitz: number; ecken: number; fouls: number; abseits?: number; paesse?: number; angekommen?: number; graetschen?: number; geblockt?: number }[] }) {
  const quote = (x: (typeof w)[number]) => Math.round((x.angekommen ?? 0) / (x.paesse || 1) * 100);
  const b = w[0].besitz + w[1].besitz || 1, z: [string, number, number, string?][] = [['Ballbesitz', Math.round(w[0].besitz / b * 100), 100 - Math.round(w[0].besitz / b * 100), ' %'], ['Schüsse', w[0].schuesse, w[1].schuesse], ['Aufs Tor', w[0].aufsTor, w[1].aufsTor], ['Erwartete Tore', +w[0].xg.toFixed(1), +w[1].xg.toFixed(1)], ...(w[0].paesse && w[1].paesse ? [['Geblockte Schüsse', w[0].geblockt ?? 0, w[1].geblockt ?? 0], ['Pässe', w[0].paesse, w[1].paesse], ['Passquote', quote(w[0]), quote(w[1]), ' %'], ['Grätschen', w[0].graetschen ?? 0, w[1].graetschen ?? 0]] as typeof z : []), ['Ecken', w[0].ecken, w[1].ecken], ['Fouls', w[0].fouls, w[1].fouls], ['Abseits', w[0].abseits ?? 0, w[1].abseits ?? 0]];
  return <table className="werte"><tbody>{z.map(([n, x, y, e = '']) => <tr key={n}><td>{x.toLocaleString('de')}{e}</td><th>{n}<i><b style={{ width: `${(x + y ? x / (x + y) : 0.5) * 100}%` }} /></i></th><td>{y.toLocaleString('de')}{e}</td></tr>)}</tbody></table>;
}
export function Bericht({ id }: { id: string }) {
  const d = useAnsicht('bericht', id), [sicht, setSicht] = useState<'verlauf' | 'analyse'>('verlauf'); if (!d) return null;
  return <><div className="endstand"><span>{d.h.name}</span><b>{d.erg![0]}:{d.erg![1]}</b><span>{d.a.name}</span></div><p className="unter mitte">{d.pokal && `${d.pokal}, `}{d.runde}, {zeigeMitTag(d.datum)}, {d.stadion}{d.zuschauer && `, ${d.zuschauer.toLocaleString('de')} Zuschauer`}{d.hz && `, Halbzeit ${d.hz[0]}:${d.hz[1]}`}{d.verlaengert && ', nach Verlängerung'}{d.elfer && `, Elfmeterschießen ${d.elfer[0]}:${d.elfer[1]}`}</p><Pressehinweis spiel={id} />
    {d.analyse && <div className="mitte"><Wahl name="Bericht" wert={sicht} optionen={[['verlauf', 'Überblick'], ['analyse', 'Analyse']]} onWahl={setSicht} /></div>}
    {d.analyse && sicht === 'analyse' ? <Analyse d={d.analyse} h={d.h} a={d.a} /> : <div className="raster">{d.werte && <Karte titel="Spielwerte"><Spielwerte w={d.werte} />{d.reportage?.analyse && <div className="analyse"><h3>Analyse von {d.reportage.analyse.name}</h3><p>{d.reportage.analyse.text}</p></div>}</Karte>}{d.ereignisse.length > 0 ? <Karte titel="Spielverlauf">{d.reportage && <Mikrofon r={d.reportage} />}<Ticker e={d.ereignisse} h={d.h} a={d.a} /></Karte> : <Karte><p className="leer">Den Spielverlauf gibt es nur für Spiele, die du angesehen oder geleitet hast.</p></Karte>}{d.andere.length > 0 && <Karte titel="Der Spieltag" eng>{d.andere.map(s => <Spielzeile key={s.id} s={s} />)}</Karte>}</div>}</>;
}
export function Mehr({ zu, frei, spieler, ich }: { zu: () => void; frei: boolean; spieler: boolean; ich: boolean }) {
  const { gehe } = useApp(), p: [Parameters<typeof gehe>[0], string][] = [[{ art: 'kalender' }, 'Kalender'], [{ art: 'medien' }, 'Medien'], [{ art: 'netz', id: 'meckerecke' }, 'Meckerecke'], [{ art: 'netz', id: 'linsensalat' }, 'Linsensalat'], [{ art: 'netz', id: 'zappelfilm' }, 'Zappelfilm'], [{ art: 'wetten' }, WETTAPP], [{ art: 'casino' }, CASINO], ...(ich && !(frei && spieler) ? [[{ art: 'ich' }, 'Mein Spieler']] as [Parameters<typeof gehe>[0], string][] : []), ...(frei ? [] : [[{ art: 'personal' }, spieler ? 'Trainer und Mitarbeiter' : 'Personal und Ämter'], spieler ? [{ art: 'transfers' }, 'Transfers des Vereins'] : [{ art: 'scouting' }, 'Scouting'], [{ art: 'finanzen' }, 'Finanzen und Stadion'], [{ art: 'kabine' }, 'Kabine'], [{ art: 'fans' }, 'Fans'], ...(spieler ? [] : [[{ art: 'karriere' }, 'Meine Karriere']]), [{ art: 'spielplan' }, 'Spielplan']] as [Parameters<typeof gehe>[0], string][]), [{ art: 'jugendliga', id: '' }, 'Jugendligen und Youth League'], [{ art: 'geschichte' }, 'Fußballgeschichte'], [{ art: 'fussballwelt' }, 'Fußballwelt'], [{ art: 'trainerwelt' }, 'Trainerwelt'], [{ art: 'ehemalige' }, 'Ehemalige Spieler'], [{ art: 'vereine' }, 'Vereine der Liga'], [{ art: 'post' }, 'Nachrichten'], [{ art: 'archiv' }, 'Frühere Saisons'], [{ art: 'daten' }, 'Datenstand und Quellen']];
  return <><h1>Mehr</h1><Karte eng><ul className="liste">{p.map(([s, t]) => <li key={t}><button onClick={() => gehe(s)}><span>{t}</span><small>›</small></button></li>)}</ul></Karte><button onClick={zu}>Speichern und zur Karriereauswahl</button><p className="hinweis">Das Spiel speichert nach jedem Schritt von selbst.</p></>;
}
export function Archiv() { const d = useAnsicht('archiv'); return d && <><h1>Frühere Saisons</h1><Karte eng>{d.length ? <table className="tab"><thead><tr><th className="name">Saison</th><th>Platz</th><th>Punkte</th><th className="name">Meister</th></tr></thead><tbody>{d.map(a => <tr key={a.saison}><td className="name">{a.saison}<small>{a.verein ? `${a.verein}, ${a.liga}` : 'Ohne Verein'}</small>{a.titel.map(t => <small key={t}>Sieger: {t}</small>)}</td><td>{a.platz ?? '–'}</td><td>{a.punkte ?? '–'}</td><td className="name">{a.meister}{a.jaeger && <small>{a.jaeger.name}, {a.jaeger.tore} Tore</small>}{a.pokale.map(p => <small key={p.name}>{p.name}: {p.sieger}</small>)}</td></tr>)}</tbody></table> : <p className="leer">Hier erscheinen abgeschlossene Saisons.</p>}</Karte></>; }
export function Datenlage() {
  const d = useAnsicht('datenlage'); return d && <><h1>Datenstand</h1><p className="unter">Stand {d.stand}, {d.spieler} Spieler</p>
    <Karte titel="Wie sicher sind die Angaben?"><dl>{Object.entries(d.felder).map(([n, r]) => <FeldZeile key={n} n={n} w={Object.entries(r).map(([k, z]) => `${z} ${k}`).join(', ')} />)}</dl></Karte>
    <Karte titel="Quellen je Verein" eng><ul className="liste">{d.vereine.map(v => <li key={v.name}><div><span>{v.name}</span><small>{v.quelle ? `${v.quelle.seite}${v.quelle.kaderStand ? `, Kader vom ${v.quelle.kaderStand}` : ''}` : 'keine Angabe'}</small></div></li>)}</ul></Karte></>;
}
