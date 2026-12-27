/** Bausteine, die Startbildschirm und Home gemeinsam haben: Kopfbild, Vereinskarte, Übersicht und Schlagzeile. */
import type { ReactNode } from 'react';
import type { Kurzlage } from '../ansichten.ts';
import ball from './bilder/ball.webp';
import held from './bilder/held.webp';
import pokal from './bilder/pokal.webp';
import presse from './bilder/presse.webp';
import stadion from './bilder/stadion.webp';
import { Winkel, Zeichen, type Zeichenname } from './Symbole.tsx';
import { FLAGGE, tageZwischen, Wappen, zeige, zeigeMitTag } from './teile.tsx';

const BILDER = { ball, pokal, presse, stadion };
export const Held = ({ gruss, name, children }: { gruss: string; name: string; children?: ReactNode }) => <header className="held" style={{ backgroundImage: `url("${held}")` }}>
  {children}<h1><small>{gruss}</small>{name}<i>.</i></h1><p className="motto">Planen. Managen. Gewinnen.</p></header>;

export function Block({ zeichen, titel, alle, children }: { zeichen: Zeichenname; titel: string; alle: () => void; children: ReactNode }) {
  return <section className="karte block"><header><h2><Zeichen n={zeichen} />{titel}</h2><button className="link alle" aria-label={`${titel}: alle anzeigen`} onClick={alle}>Alle anzeigen<Winkel /></button></header>{children}</section>;
}
export function Vereinskarte({ name, v, l, unter, onClick }: { name: string; v: { kurz: string; farbe: string }; l: Kurzlage | null; unter: string; onClick: () => void }) {
  return <button className="vereinskarte" onClick={onClick}><Wappen v={v} gross /><span className="wer"><b>{name}</b><small>{l?.land && <i aria-hidden="true">{FLAGGE[l.land]}</i>}{l?.liga ?? unter}</small></span>
    {l?.platz && <span className="rang"><b>{l.platz}. Platz</b><small>{l.punkte} PKT</small></span>}<Winkel /></button>;
}
/** `spiel`: Das nächste Spiel zeigen. Auf Home steht es schon in einer eigenen Karte und erscheint nur, wenn sonst eine Spalte leer bliebe. */
export function Uebersicht({ l, spiel, alle }: { l: Kurzlage; spiel: boolean; alle: () => void }) {
  const p = l.pokale.slice(0, spiel ? 1 : 2), Feld = ({ n, titel, wert, matt }: { n: Zeichenname; titel: string; wert: string; matt?: boolean }) => <div><Zeichen n={n} /><span><small>{titel}</small><b className={matt ? 'matt' : ''}>{wert}</b></span></div>;
  return <Block zeichen="balken" titel="Aktuelle Übersicht" alle={alle}><div className="lage"><Feld n="pokal" titel={l.liga} wert={l.platz ? `${l.platz}. Platz` : 'Vor dem Start'} />
    {p.map(x => <Feld key={x.name} n={x.europa ? 'ball' : 'pokal'} titel={x.name} wert={x.stand} matt={x.aus} />)}
    {l.naechstes && p.length < 2 && <div><Zeichen n="kalender" /><span><small>Nächstes Spiel</small><b className="hell">{zeigeMitTag(l.naechstes.datum)}</b><small>{l.naechstes.heim ? 'gegen' : 'bei'} {l.naechstes.gegner}</small></span></div>}</div></Block>;
}
export function TopNews({ l, alle }: { l: Kurzlage; alle: () => void }) {
  const n = l.news; if (!n) return null; const t = tageZwischen(n.datum, l.datum);
  return <Block zeichen="zeitung" titel="Top News" alle={alle}><button className="news" onClick={alle}><img src={BILDER[n.bild]} alt="" /><span><b>{n.titel}</b>{n.text && <span className="text">{n.text}</span>}<small><Zeichen n="uhr" />{t === 0 ? 'Heute' : t === 1 ? 'Gestern' : zeige(n.datum)}, {n.von}</small></span></button></Block>;
}
