import { useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { geld, Karte, zeige } from './teile.tsx';

type S = Pick<ReturnType<Ansichten['spieler']>, 'wert' | 'werte' | 'einfluesse'>;
const B = 320, H = 110, RAND = 10;
/** Verlauf des Marktwerts. Ein Tipp auf einen Punkt zeigt Tag und Wert. */
function Verlauf({ werte }: { werte: [string, number][] }) {
  const [an, setAn] = useState(werte.length - 1), i = Math.min(an, werte.length - 1), t = werte.map(x => Date.parse(x[0])), hoch = Math.max(...werte.map(x => x[1])), von = t[0], bis = t[t.length - 1];
  const x = (n: number) => RAND + (B - 2 * RAND) * ((t[n] - von) / (bis - von)), y = (n: number) => H - RAND - (H - 2 * RAND) * (werte[n][1] / hoch), breite = (B - 2 * RAND) / werte.length;
  return <><p aria-live="polite"><b>{geld(werte[i][1])}</b> <small>am {zeige(werte[i][0])}</small></p>
    <svg className="wertverlauf" viewBox={`0 0 ${B} ${H}`} role="group" aria-label="Verlauf des Marktwerts"><line className="boden" x1={RAND} x2={B - RAND} y1={H - RAND} y2={H - RAND} />
      <path className="linie" d={werte.map((_, n) => `${n ? 'L' : 'M'}${x(n).toFixed(1)} ${y(n).toFixed(1)}`).join('')} /><circle cx={x(i)} cy={y(i)} r={5} />
      {werte.map((w, n) => <rect key={w[0]} className="treffer" x={x(n) - breite / 2} y={0} width={breite} height={H} role="button" tabIndex={0} aria-label={`${zeige(w[0])}: ${geld(w[1])}`} onPointerEnter={() => setAn(n)} onClick={() => setAn(n)} onFocus={() => setAn(n)} />)}</svg></>;
}
export function Marktwert({ s }: { s: S }) {
  return <Karte titel="Marktwert">{s.werte.length > 1 ? <Verlauf werte={s.werte} /> : <p><b>{geld(s.wert)}</b></p>}
    {s.einfluesse.length > 0 && <><h3>Was ihn hebt oder senkt</h3><ul className="einfluss">{s.einfluesse.map(e => <li key={e.name}><span>{e.name}</span><b className={e.prozent < 0 ? 'rot' : ''}>{e.prozent > 0 ? '+' : '−'}{Math.abs(e.prozent)} %</b></li>)}</ul></>}
    <p className="hinweis">Grundlage ist die Stärke. Neue Werte erscheinen fünfmal im Jahr. Alle Werte sind geschätzt, eine Ablöse kann deutlich abweichen.</p></Karte>;
}
