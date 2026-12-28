import { useState } from 'react';
import type { Anweisung } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { Fenster, Fit, Karte, Phase, Staerke, useAnsicht, useApp, Wahl } from './teile.tsx';

export const AUSRICHTUNG: [-1 | 0 | 1, string][] = [[-1, 'Defensiv'], [0, 'Ausgewogen'], [1, 'Offensiv']], PRESSING: [-1 | 0 | 1, string][] = [[-1, 'Tief stehen'], [0, 'Normal'], [1, 'Hoch pressen']];
export const ANWEISUNGEN: [Anweisung | 'keine', string][] = [['keine', 'Keine'], ['offensiver', 'Offensiver'], ['defensiver', 'Defensiver'], ['härter', 'Härter'], ['schonen', 'Kräfte schonen']];
export const nachname = (n: string) => n.split(' ').slice(1).join(' ') || n;
type Ziel = { ort: 'elf' | 'bank'; nr: number };

export function Taktik({ kurz }: { kurz?: boolean } = {}) {
  const t = useAnsicht('taktik'), { tu, neu, gehe } = useApp(), [z, setZ] = useState<Ziel | null>(null); if (!t) return null;
  const mach = async (p: Promise<unknown>) => { await tu(p); neu(); };
  const jetzt = z && (z.ort === 'elf' ? t.plaetze[z.nr].spieler : t.bank[z.nr] ?? null), pos = z?.ort === 'elf' ? t.plaetze[z.nr].pos : null;
  const alle = [...t.plaetze.map(p => p.spieler).filter(x => !!x).map(s => ({ ...s, wo: 'Startelf' })), ...t.bank.map(s => ({ ...s, wo: 'Bank' })), ...t.rest.map(s => ({ ...s, wo: '' }))].filter(s => s.id !== jetzt?.id && (!pos || (pos === 'TW') === (s.pos === 'TW'))).sort((a, b) => +(b.pos === pos) - +(a.pos === pos) || b.staerke - a.staerke);
  return <>{!kurz && <h1>{t.darf ? 'Taktik' : 'Aufstellung'}</h1>}
    {!t.darf && <p className="unter">Trainer {t.trainer} stellt vor jedem Spiel neu auf. So würde die Elf heute aussehen.</p>}
    {t.maengel.length > 0 && t.darf && <p className="warnung">{t.maengel.join(' ')} Vor dem Anpfiff rückt sonst automatisch ein anderer Spieler nach.</p>}
    <div className="taktik">
      <div className="tafel" aria-label={`Startelf im ${t.formation}`}>{t.plaetze.map((p, i) => <button key={i} disabled={!t.darf} className={p.spieler?.bereit === false ? 'platz2 aus' : 'platz2'} style={{ left: `${p.y * 100}%`, top: `${(1 - p.x) * 85 + 1.5}%` }} onClick={() => setZ({ ort: 'elf', nr: i })}>
        <b>{p.spieler ? p.spieler.hier : '?'}</b><span>{p.spieler ? nachname(p.spieler.name) : 'Frei'}</span><small>{p.pos}{p.spieler?.phase && <> <Phase p={p.spieler.phase} /></>}{p.spieler?.anweisung ? `, ${p.spieler.anweisung}` : ''}</small></button>)}</div>
      <div>
        <Karte titel="Spielweise"><div className="regler">
          <label className="feld">Formation<select disabled={!t.darf} value={t.formation} onChange={e => mach(kern.taktik({ formation: e.target.value }))}>{t.formationen.map(f => <option key={f}>{f}</option>)}</select></label>
          <div className="feld">Ausrichtung<Wahl name="Ausrichtung" aus={!t.darf} wert={t.ausrichtung} optionen={AUSRICHTUNG} onWahl={x => mach(kern.taktik({ ausrichtung: x }))} /></div>
          <div className="feld">Pressing<Wahl name="Pressing" aus={!t.darf} wert={t.pressing} optionen={PRESSING} onWahl={x => mach(kern.taktik({ pressing: x }))} /></div>
          {t.darf && <button onClick={() => mach(kern.besteElf())}>Vorschlag des Co-Trainers</button>}</div></Karte>
        <Karte titel="Bank" eng><ul className="liste">{t.bank.map((s, i) => <li key={s.id}><button onClick={() => t.darf ? setZ({ ort: 'bank', nr: i }) : gehe({ art: 'spieler', id: s.id })}><span><i className="pos">{s.pos}</i> {s.name} <Phase p={s.phase} /></span><Fit n={s.fit} /><Staerke n={s.staerke} /></button></li>)}</ul></Karte>
      </div>
    </div>
    {z && <Fenster titel={jetzt ? jetzt.name : 'Platz besetzen'} zu={() => setZ(null)}>
      {jetzt && <p className="stil">{jetzt.stil}</p>}
      {jetzt && z.ort === 'elf' && <div className="feld">Einzelanweisung<Wahl name="Einzelanweisung" wert={jetzt.anweisung ?? 'keine'} optionen={ANWEISUNGEN} onWahl={a => mach(kern.anweisung(jetzt.id, a === 'keine' ? null : a))} /></div>}
      <h3>{pos ? `Einsetzen auf ${pos}` : 'Tauschen mit'}</h3>
      <ul className="liste">{alle.map(s => <li key={s.id}><button disabled={!s.bereit} onClick={() => { setZ(null); mach(kern.setzeEin(z, s.id)); }}><span><i className="pos">{s.pos}</i> {s.name} <Phase p={s.phase} /><small>{[s.status || s.wo, s.stil].filter(Boolean).join(', ')}</small></span><Fit n={s.fit} /><Staerke n={s.staerke} /></button></li>)}</ul>
    </Fenster>}</>;
}
