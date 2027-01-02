import { useState } from 'react';
import { formationsname } from '../kern/formationen.ts';
import { TAKTIKEN } from '../kern/taktiken.ts';
import type { Anweisung, Schuetzen } from '../kern/typen.ts';
import { Bibliothek, Formationsbau, Formationsliste, useBibliothek } from './Bibliothek.tsx';
import { kern } from './kern.ts';
import { eignungsKlasse, IdeeWahl, Passt, RollenWahl, rollenname, VorgabenWahl } from './Spielidee.tsx';
import { Fenster, Fit, Karte, Phase, Staerke, useAnsicht, useApp, Wahl } from './teile.tsx';

export const AUSRICHTUNG: [-1 | 0 | 1, string][] = [[-1, 'Defensiv'], [0, 'Ausgewogen'], [1, 'Offensiv']], PRESSING: [-1 | 0 | 1, string][] = [[-1, 'Tief stehen'], [0, 'Normal'], [1, 'Hoch pressen']];
export const ANWEISUNGEN: [Anweisung | 'keine', string][] = [['keine', 'Keine'], ['offensiver', 'Offensiver'], ['defensiver', 'Defensiver'], ['härter', 'Härter'], ['schonen', 'Kräfte schonen']];
export const nachname = (n: string) => n.split(' ').slice(1).join(' ') || n;
const TEILE = [['elf', 'Aufstellung'], ['idee', 'Spielidee'], ['rollen', 'Rollen'], ['plan', 'Standards und Plan']] as [Teil, string][], GESPEICHERT: [Teil, string] = ['gespeichert', 'Gespeichert']; type Teil = 'elf' | 'idee' | 'rollen' | 'plan' | 'gespeichert';
const SCHUETZEN: [keyof Schuetzen, string][] = [['ecke', 'Ecken'], ['freistoss', 'Freistöße'], ['elfmeter', 'Elfmeter']];
type Ziel = { ort: 'elf' | 'bank'; nr: number };

export function Taktik({ kurz }: { kurz?: boolean } = {}) {
  const t = useAnsicht('taktik'), jugend = useAnsicht('kopf')?.betreut ?? null, { tu, neu, gehe } = useApp(), [z, setZ] = useState<Ziel | null>(null), [teil, setTeil] = useState<Teil>('elf'), [bau, setBau] = useState(false), [bib, liesBib] = useBibliothek(t, !!t?.darf); if (!t) return null;
  const mach = async (p: Promise<unknown>) => { await tu(p); neu(); };
  const jetzt = z && (z.ort === 'elf' ? t.plaetze[z.nr].spieler : t.bank[z.nr] ?? null), pos = z?.ort === 'elf' ? t.plaetze[z.nr].pos : null;
  const alle = [...t.plaetze.map(p => p.spieler).filter(x => !!x).map(s => ({ ...s, wo: 'Startelf' })), ...t.bank.map(s => ({ ...s, wo: 'Bank' })), ...t.rest.map(s => ({ ...s, wo: '' }))].filter(s => s.id !== jetzt?.id && (!pos || (pos === 'TW') === (s.pos === 'TW'))).sort((a, b) => +(b.pos === pos) - +(a.pos === pos) || b.staerke - a.staerke);
  return <>{!kurz && <h1>{t.darf ? 'Taktik' : 'Aufstellung'}</h1>}
    {jugend && !kurz && <p className="unter">Aufstellung deiner {jugend}. Fehlen Spieler, hilft die andere Altersklasse aus. An Spieltagen der Youth League stehen hier auch Spielberechtigte aus U21 und erster Mannschaft.</p>}
    {!t.darf && <p className="unter">Trainer {t.trainer} stellt vor jedem Spiel neu auf. So würde die Elf heute aussehen.</p>}
    {t.maengel.length > 0 && t.darf && <p className="warnung">{t.maengel.join(' ')} Vor dem Anpfiff rückt sonst automatisch ein anderer Spieler nach.</p>}
    <Wahl name="Bereich" wert={teil} optionen={t.darf ? [...TEILE, GESPEICHERT] : TEILE} onWahl={setTeil} />
    {teil === 'gespeichert' && t.darf && <Bibliothek b={bib} lies={liesBib} formation={t.formation} mach={mach} />}
    {teil === 'idee' && <div className="taktik"><Karte titel="Spielidee"><div className="regler"><IdeeWahl stil={t.stil} angepasst={t.angepasst} darf={t.darf} onWahl={x => mach(kern.taktik({ stil: x }))} zurueck={() => mach(kern.taktik({ stil: t.stil }))} />
      <div className="feld">Ausrichtung<Wahl name="Ausrichtung" aus={!t.darf} wert={t.ausrichtung} optionen={AUSRICHTUNG} onWahl={x => mach(kern.taktik({ ausrichtung: x }))} /></div>
      <div className="feld">Pressing<Wahl name="Pressing" aus={!t.darf} wert={t.pressing} optionen={PRESSING} onWahl={x => mach(kern.taktik({ pressing: x }))} /><Passt id="pressing" wert={t.pressing} passt={t.passt} /></div></div></Karte>
      <Karte titel="Vorgaben für die Mannschaft"><div className="regler"><VorgabenWahl v={t.vorgaben} passt={t.passt} darf={t.darf} onWahl={x => mach(kern.taktik({ vorgaben: x }))} /></div></Karte></div>}
    {teil === 'rollen' && <Karte titel="Rollen der Startelf" eng><p className="unter innen">{t.darf ? 'Tippe auf einen Spieler, um ihm eine Rolle zu geben. Ohne eigene Wahl entscheidet die Spielidee.' : 'Die Rollen vergibt der Trainer nach seiner Spielidee.'}</p>
      {t.darf && <div className="leiste innen"><button onClick={() => mach(kern.rollenVorschlag(true))}>Beste Rolle für alle</button><button className="leise" onClick={() => mach(kern.rollenVorschlag(false))}>Alle automatisch</button></div>}
      <ul className="liste">{t.plaetze.map((p, i) => { const s = p.spieler, id = s && (s.rolle ?? s.auto), e = s?.rollen.find(r => r.id === id)?.passt; return <li key={i}><button disabled={!t.darf || !s} onClick={() => setZ({ ort: 'elf', nr: i })}><span><i className="pos">{p.pos}</i> {s?.name ?? 'Frei'}<small>{s?.stil}</small></span><span className="rollenwert">{rollenname(id ?? null) ?? 'Freies Spiel'}<small>{s?.rolle ? 'von dir gewählt' : 'automatisch'}</small></span>{e !== undefined && <i className={`punkt ${eignungsKlasse(e)}`} aria-label={eignungsKlasse(e)} />}</button></li>; })}</ul></Karte>}
    {teil === 'plan' && <div className="taktik"><Karte titel="Schützen"><div className="regler">{SCHUETZEN.map(([k, name]) => <label key={k} className="feld">{name}<select disabled={!t.darf} value={t.schuetzen[k] ?? ''} onChange={e => { const n = { ...t.schuetzen }; if (e.target.value) n[k] = e.target.value; else delete n[k]; mach(kern.taktik({ schuetzen: n })); }}><option value="">Der Beste auf dem Platz</option>{Object.entries(t.werte).sort((a, b) => b[1][k] - a[1][k]).map(([id, x]) => <option key={id} value={id}>{x.name} ({x[k]})</option>)}</select></label>)}<p className="hinweis">In Klammern steht, wie gut er das kann. Steht der Schütze nicht auf dem Platz, übernimmt der Beste.</p></div></Karte>
      <Karte titel="Plan für die Schlussphase"><div className="regler">{([['fuehrung', 'Bei Führung'], ['rueckstand', 'Bei Rückstand']] as const).map(([k, name]) => <label key={k} className="feld">{name}<select disabled={!t.darf} value={t.plan[k] ?? ''} onChange={e => mach(kern.taktik({ plan: { ...t.plan, [k]: e.target.value || undefined } }))}><option value="">Nichts ändern</option>{Object.entries(TAKTIKEN).map(([id, x]) => <option key={id} value={id}>{x.name}</option>)}</select></label>)}<p className="hinweis">Ab der 70. Minute stellt die Mannschaft selbst um und bei verändertem Spielstand wieder zurück. Greifst du im Spiel ein, gilt deine Anweisung.</p></div></Karte></div>}
    {teil === 'elf' && <div className="taktik">
      <div className="tafel" aria-label={`Startelf im ${formationsname(t.formation)}`}>{t.plaetze.map((p, i) => <button key={i} disabled={!t.darf} className={p.spieler?.bereit === false ? 'platz2 aus' : 'platz2'} style={{ left: `${p.y * 100}%`, top: `${(1 - p.x) * 85 + 1.5}%` }} onClick={() => setZ({ ort: 'elf', nr: i })}>
        <b>{p.spieler ? p.spieler.hier : '?'}</b><span translate={p.spieler ? 'no' : undefined}>{p.spieler ? nachname(p.spieler.name) : 'Frei'}</span><small>{p.pos}{p.spieler?.phase && <> <Phase p={p.spieler.phase} /></>}{p.spieler?.anweisung ? `, ${p.spieler.anweisung}` : ''}</small>{p.spieler?.rolle && <small className="rollenname">{rollenname(p.spieler.rolle)}</small>}</button>)}</div>
      <div>
        <Karte titel="Spielweise"><div className="regler">
          <label className="feld">Formation<Formationsliste aus={!t.darf} wert={t.formation} feste={t.formationen} eigen={bib?.formationen ?? []} onWahl={f => mach(kern.taktik({ formation: f }))} /></label>
          {t.darf && <button onClick={() => setBau(true)}>Eigene Formation bauen</button>}
          <div className="feld">Spielidee<button className="breitknopf" onClick={() => setTeil('idee')}>{TAKTIKEN[t.stil]?.name}{t.angepasst ? ', angepasst' : ''}</button></div>
          {t.darf && <button onClick={() => mach(kern.besteElf())}>{jugend ? 'Beste Elf aufstellen' : 'Vorschlag des Co-Trainers'}</button>}</div></Karte>
        <Karte titel="Bank" eng><ul className="liste">{t.bank.map((s, i) => <li key={s.id}><button onClick={() => t.darf ? setZ({ ort: 'bank', nr: i }) : gehe({ art: 'spieler', id: s.id })}><span><i className="pos">{s.pos}</i> {s.name} <Phase p={s.phase} /></span><Fit n={s.fit} /><Staerke n={s.staerke} /></button></li>)}</ul></Karte>
      </div>
    </div>}
    {bau && <Formationsbau start={t.formation} zu={() => setBau(false)} fertig={f => mach(kern.taktik({ formation: f }))} />}
    {z && <Fenster titel={jetzt ? jetzt.name : 'Platz besetzen'} zu={() => setZ(null)}>
      {jetzt && <p className="stil">{jetzt.stil}</p>}
      {jetzt && z.ort === 'elf' && <div className="feld">Einzelanweisung<Wahl name="Einzelanweisung" wert={jetzt.anweisung ?? 'keine'} optionen={ANWEISUNGEN} onWahl={a => mach(kern.anweisung(jetzt.id, a === 'keine' ? null : a))} /></div>}
      {jetzt && z.ort === 'elf' && t.darf && <RollenWahl rolle={jetzt.rolle} auto={jetzt.auto} rollen={jetzt.rollen} onWahl={x => mach(kern.rolle(jetzt.id, x))} />}
      <h3>{pos ? `Einsetzen auf ${pos}` : 'Tauschen mit'}</h3>
      <ul className="liste">{alle.map(s => <li key={s.id}><button disabled={!s.bereit} onClick={() => { setZ(null); mach(kern.setzeEin(z, s.id)); }}><span><i className="pos">{s.pos}</i> {s.name} <Phase p={s.phase} /><small>{[s.status || s.wo, s.stil].filter(Boolean).join(', ')}</small></span><Fit n={s.fit} /><Staerke n={s.staerke} /></button></li>)}</ul>
    </Fenster>}</>;
}
