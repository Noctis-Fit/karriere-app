/** Analyse vor dem Spiel: Aussichten, Gegner, Gefahren und Vorschläge. Gerechnet wird im Kern (vorbericht.ts). */
import { useCallback, useEffect, useState } from 'react';
import type { Hebel } from '../kern/analyse.ts';
import type { Anweisung } from '../kern/typen.ts';
import type { Seitenwert, Vorbericht, Taktikvorschlag } from '../kern/vorbericht.ts';
import { hebeltext } from './Analyse.tsx';
import { kern } from './kern.ts';
import { Fenster, useAnsicht, useApp } from './teile.tsx';

type Aenderung = { pressing?: Hebel['wert']; ausrichtung?: Hebel['wert']; vorgaben?: Record<string, number>; anweisungen?: Record<string, Anweisung> };
/** Vor dem Anpfiff ist das Spiel schon geladen, Änderungen gehen dann an das Spiel statt an die gespeicherte Taktik. */
type Live = { anweisungen: Record<string, Anweisung>; setze: (x: Aenderung) => Promise<boolean> };
const komma = (x: number) => x.toFixed(1).replace('.', ','), prozent = (x: number) => Math.round(x * 20) * 5;
const vorgabe = (x: Hebel): Aenderung => x.feld === 'pressing' || x.feld === 'ausrichtung' ? { [x.feld]: x.wert } : { vorgaben: { [x.feld]: x.wert } };

export function Vorberichtfenster({ zu, live }: { zu: () => void; live?: Live }) {
  const { tu, neu, melde } = useApp(), k = useAnsicht('kopf'), [d, setD] = useState<Vorbericht | null>(null), [rechnet, setRechnet] = useState(true);
  const lade = useCallback(async () => { setRechnet(true); const x = await tu(kern.vorbericht()); if (x) setD(x); setRechnet(false); }, [tu]);
  useEffect(() => { lade(); }, [lade]);
  const setze = async (v: Taktikvorschlag) => {
    const ok = v.hebel ? live ? await live.setze(vorgabe(v.hebel)) : await tu(kern.taktik(vorgabe(v.hebel) as Parameters<typeof kern.taktik>[0]).then(() => true))
      : live ? await live.setze({ anweisungen: { ...live.anweisungen, [v.anweisung!]: 'defensiver' } }) : await tu(kern.anweisung(v.anweisung!, 'defensiver').then(() => true));
    if (!ok) return; melde(v.hebel ? `Ab jetzt gilt ${hebeltext(v.hebel)}.` : 'Die Anweisung „defensiver“ gilt ab jetzt.'); if (!live) neu(); await lade();
  };
  const darf = !!live || !!k?.coacht;
  return <Fenster titel="Analyse vor dem Spiel" zu={zu}>{!d ? <p className="leer">{rechnet ? 'Das Spiel wird zur Probe durchgerechnet …' : 'Die Analyse ist gerade nicht möglich.'}</p> : <div className="vorbericht" aria-busy={rechnet}>
    <h3>Aussichten nach 90 Minuten</h3><Aussicht c={d.chancen} />
    <p>Erwartete Tore: wir {komma(d.xg[0])}, {d.gegner.name} {komma(d.xg[1])}</p>
    <h3>Vorschläge</h3>{d.vorschlaege.length ? <ol className="befunde">{d.vorschlaege.map(v => <li key={v.titel}><h3>{v.titel}</h3><p>{v.text}</p>
      {darf ? <button disabled={rechnet} onClick={() => setze(v)}>{v.hebel ? hebeltext(v.hebel) : 'Anweisung „defensiver“'} übernehmen</button> : <small>Darüber entscheidet der Trainer.</small>}</li>)}</ol> : <p>Die Taktik passt zu diesem Gegner.</p>}
    {d.muede.length > 0 && <p className="warnung">Nicht frisch: {d.muede.map(m => `${m.name} (${m.fit} %)`).join(', ')}. Eine Pause oder ein früher Wechsel hilft.</p>}
    <h3>So spielt der Gegner</h3><p>Voraussichtlich {d.gegner.formation} mit der Idee „{d.gegner.idee}“{d.gegner.trainer && `, Trainer ${d.gegner.trainer}`}.{d.gegner.plan && ` Auf unsere Spielweise hat er sich eingestellt: ${d.gegner.plan}.`}</p>
    <Seiten titel="Chancen des Gegners über" s={d.angriffGegner} /><p>Dazu kommen {komma(d.gefahr.standards)} erwartete Tore nach Standards. Konter und Steilpässe bringen {komma(d.gefahr.tiefe)}, Flanken {komma(d.gefahr.flanken)}.</p>
    <h3>Auf diese Spieler achten</h3><ul className="liste">{d.gefaehrlich.map(s => <li key={s.id}><span><i className="pos">{s.pos}</i> {s.name}</span><small>{s.tore} {s.tore === 1 ? 'Tor' : 'Tore'}, {s.vor} {s.vor === 1 ? 'Vorlage' : 'Vorlagen'}</small></li>)}</ul>
    {d.gegner.ausfaelle.length > 0 && <p>Beim Gegner fehlen: {d.gegner.ausfaelle.map(x => `${x.name} (${x.grund})`).join(', ')}.</p>}
    <h3>Wo wir gefährlich werden</h3><Seiten titel="Unsere Chancen über" s={d.angriff} />
    <p className="hinweis">Schätzung aus {d.proben} Probespielen mit den voraussichtlichen Aufstellungen. Im echten Spiel entscheiden auch Tagesform, Karten und Glück.</p>
  </div>}</Fenster>;
}
function Aussicht({ c }: { c: [number, number, number] }) {
  const s = prozent(c[0]), n = prozent(c[2]), t: [string, number][] = [['Sieg', s], ['Remis', 100 - s - n], ['Niederlage', n]];
  return <div className="aussicht">{t.map(([name, x], i) => <div key={name} className={`a${i}`} style={{ flexGrow: Math.max(x, 1) }}><i /><b>{x} %</b><small>{name}</small></div>)}</div>;
}
/** Aus Sicht der angreifenden Mannschaft */
function Seiten({ titel, s }: { titel: string; s: Seitenwert }) {
  const alle = s.links + s.mitte + s.rechts || 1, hoch = Math.max(s.links, s.mitte, s.rechts);
  return <div className="seiten" role="group" aria-label={titel}><small>{titel}</small><div>{([['links', s.links], ['Mitte', s.mitte], ['rechts', s.rechts]] as const).map(([n, x]) => <span key={n} className={x === hoch ? 'stark' : ''}><i><u style={{ width: `${x / alle * 100}%` }} /></i>{n} <b>{Math.round(x / alle * 100)} %</b></span>)}</div></div>;
}
