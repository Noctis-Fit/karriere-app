/** Spielanalyse nach dem Spiel und in der Pause: Schwächen, Vergleich, Schüsse, Spieler mit Heatmap und Laufwegen, Passnetz. */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Analyseansicht } from '../ansichten.ts';
import { AUSGANG, ENTSTEHUNG, RASTER, WERTE, type Hebel, type Wert } from '../kern/analyse.ts';
import { VORGABEN } from '../kern/taktiken.ts';
import type { Analysemann } from '../kern/typen.ts';
import { kern } from './kern.ts';
import { AUSRICHTUNG, nachname, PRESSING } from './Taktik.tsx';
import { Karte, useApp, Wahl } from './teile.tsx';

type Sicht = 'schwaechen' | 'vergleich' | 'schuesse' | 'spieler' | 'netz';
type Seite = { name: string; kurz: string };
const SICHT: [Sicht, string][] = [['schwaechen', 'Schwächen'], ['vergleich', 'Vergleich'], ['schuesse', 'Schüsse'], ['spieler', 'Spieler'], ['netz', 'Passnetz']];
const NR = Object.fromEntries(WERTE.map((x, i) => [x, i])) as Record<Wert, number>, wert = (m: Analysemann, k: Wert) => m.w[NR[k]];
const komma = (x: number, n = 1) => x.toFixed(n).replace('.', ','), xg = (x: number) => komma(x / 1000, 2), anteil = (x: number, y: number) => y ? `${Math.round(x / y * 100)} %` : '–';
const AUS: Record<(typeof AUSGANG)[number], string> = { tor: 'Tor', gehalten: 'Gehalten', vorbei: 'Vorbei', geblockt: 'Geblockt', pfosten: 'Pfosten oder Latte' };
/** Ort auf dem hochkant gezeichneten Feld, 68 mal 105 Meter, Angriff nach oben */
const ort = (x: number, y: number): [number, number] => [y * 0.68, (100 - x) * 1.05];
const taste = (f: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };

function Platz({ name, children, unter }: { name: string; children?: ReactNode; unter?: ReactNode }) {
  return <div className="rasen">{unter}<svg viewBox="-1.5 -1.5 71 108" role="group" aria-label={name}>
    <g className="linien"><rect x="0" y="0" width="68" height="105" /><path d="M0 52.5H68M13.84 0V16.5H54.16V0M24.84 0V5.5H43.16V0M13.84 105V88.5H54.16V105M24.84 105V99.5H43.16V105M26.7 16.5A9.15 9.15 0 0 0 41.3 16.5M26.7 88.5A9.15 9.15 0 0 1 41.3 88.5" /><circle cx="34" cy="52.5" r="9.15" /></g>
    {children}</svg><small className="richtung">Angriff nach oben</small></div>;
}
/** Weichgezeichnete Heatmap aus dem Raster. Eine Farbe, von durchsichtig bis hell. */
function Heatmap({ heat }: { heat: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const B = 68, H = 105, g = ref.current!.getContext('2d')!, bild = g.createImageData(B, H), felder = [...heat].map((c, i) => ({ n: parseInt(c, 36), x: (i % RASTER[1] + 0.5) * B / RASTER[1], y: H - (Math.floor(i / RASTER[1]) + 0.5) * H / RASTER[0] })).filter(f => f.n), d = new Float32Array(B * H); let hoch = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { let s = 0; for (const f of felder) s += f.n * Math.exp(-((x + 0.5 - f.x) ** 2 + (y + 0.5 - f.y) ** 2) / 72); d[y * B + x] = s; hoch = Math.max(hoch, s); }
    d.forEach((s, i) => { const t = hoch ? s / hoch : 0; bild.data.set([150 + 105 * t, 95 + 140 * t, 30 + 160 * t * t, 235 * Math.min(1, t * 1.15) ** 0.8], i * 4); }); g.putImageData(bild, 0, 0);
  }, [heat]);
  return <canvas ref={ref} width={68} height={105} aria-hidden="true" />;
}

export function Analyse({ d, h, a, live }: { d: Analyseansicht; h: Seite; a: Seite; /** In der Pause: Ratschläge lassen sich dann über „Eingreifen“ umsetzen */ live?: boolean }) {
  const [sicht, setSicht] = useState<Sicht>('schwaechen'), [team, setTeam] = useState<0 | 1>(d.mein ?? 0), namen: [string, string] = [h.name, a.name];
  return <div className="spielanalyse"><Wahl name="Bereich der Analyse" wert={sicht} optionen={SICHT} onWahl={setSicht} />
    {sicht !== 'vergleich' && <Wahl name="Mannschaft" wert={team} optionen={[[0, namen[0]], [1, namen[1]]] as [0 | 1, string][]} onWahl={setTeam} />}
    {sicht === 'schwaechen' ? <Schwaechen d={d} team={team} live={live} /> : sicht === 'vergleich' ? <Vergleich d={d} namen={namen} /> : sicht === 'schuesse' ? <Schuesse key={team} d={d} team={team} /> : sicht === 'spieler' ? <Spielerwerte key={team} d={d} team={team} /> : <Passnetz key={team} d={d} team={team} />}</div>;
}

export function hebeltext(x: Hebel): string {
  const [name, stufen] = x.feld === 'pressing' ? ['Pressing', PRESSING] as const : x.feld === 'ausrichtung' ? ['Ausrichtung', AUSRICHTUNG] as const : (v => [v.name, v.stufen] as const)(VORGABEN.find(v => v.id === x.feld)!);
  return `${name}: ${stufen.find(s => s[0] === x.wert)![1]}`;
}
function Schwaechen({ d, team, live }: { d: Analyseansicht; team: 0 | 1; live?: boolean }) {
  const { tu, neu, melde } = useApp(), l = d.schwaechen[team], eigen = d.mein === team;
  const setze = async (x: Hebel) => { if (await tu(kern.taktik(x.feld === 'pressing' || x.feld === 'ausrichtung' ? { [x.feld]: x.wert } : { vorgaben: { [x.feld]: x.wert } }).then(() => true))) melde(`Ab jetzt gilt ${hebeltext(x)}.`); neu(); };
  return <Karte titel={eigen || d.mein === null ? 'Woran es lag' : 'Schwächen des Gegners'}>{l.length ? <ol className="befunde">{l.map(b => <li key={b.titel}><h3>{b.titel}</h3><p>{b.text}</p>
    {eigen && <p className="rat">{b.rat}</p>}
    {eigen && b.hebel && (live ? <small>{hebeltext(b.hebel)}, einstellbar unter „Eingreifen“</small> : b.stand === 'offen' ? <button onClick={() => setze(b.hebel!)}>{hebeltext(b.hebel)} übernehmen</button> : b.stand === 'gesetzt' && <small>{hebeltext(b.hebel)} ist schon eingestellt</small>)}</li>)}</ol>
    : <p>Keine auffällige Schwäche in diesem Spiel.</p>}<p className="hinweis">xG steht für erwartete Tore: wie viele Tore ein durchschnittlicher Schütze aus diesen Chancen gemacht hätte.</p></Karte>;
}

const summe = (d: Analyseansicht, t: 0 | 1, k: Wert) => d.leute.reduce((n, m) => n + (m.team === t ? wert(m, k) : 0), 0);
function Vergleich({ d, namen }: { d: Analyseansicht; namen: [string, string] }) {
  const s = (k: Wert) => [summe(d, 0, k), summe(d, 1, k)] as const, zeilen: [string, number, number, (n: number) => string][] = [];
  const n = (x: number) => `${x}`, pl = s('paesse'), an = s('angekommen'), dr = s('dribblings'), ge = s('gelungen');
  zeilen.push(['Erwartete Tore (xG)', ...s('xg'), xg], ['Erwartete Vorlagen (xA)', ...s('xa'), xg], ['Schüsse', ...s('schuesse'), n], ['Davon aufs Tor', ...s('aufsTor'), n], ['Angekommene Pässe', ...an, n], ['Passquote', an[0] / (pl[0] || 1) * 100, an[1] / (pl[1] || 1) * 100, x => `${Math.round(x)} %`], ['Gelungene Dribblings', ...ge, n], ['Dribblingquote', ge[0] / (dr[0] || 1) * 100, ge[1] / (dr[1] || 1) * 100, x => `${Math.round(x)} %`], ['Balleroberungen', ...s('balleroberungen'), n], ['Ballverluste in der eigenen Hälfte', d.verluste[0][0], d.verluste[1][0], n], ['xG des Gegners direkt danach', d.verluste[0][1], d.verluste[1][1], xg], ['Paraden', ...s('paraden'), n]);
  const arten = ENTSTEHUNG.map((name, i) => ({ name, l: ([0, 1] as const).map(t => d.schuesse.filter(x => x[2] === t && x[8] === i)) })).filter(x => x.l[0].length + x.l[1].length);
  const zelle = (l: Analyseansicht['schuesse']) => l.length ? <>{xg(l.reduce((n, x) => n + x[6], 0))}<small>{l.length} {l.length === 1 ? 'Schuss' : 'Schüsse'}</small></> : '–';
  return <div className="raster"><Karte titel="Verlauf der erwarteten Tore"><Verlauf d={d} namen={namen} /></Karte>
    <Karte titel="Mannschaftsleistung"><table className="werte"><thead><tr><td>{namen[0]}</td><th /><td>{namen[1]}</td></tr></thead><tbody>{zeilen.map(([t, x, y, f]) => <tr key={t}><td>{f(x)}</td><th scope="row">{t}<i><b style={{ width: `${(x + y ? x / (x + y) : 0.5) * 100}%` }} /></i></th><td>{f(y)}</td></tr>)}</tbody></table></Karte>
    <Karte titel="Wie die Chancen entstanden" eng><table className="tab"><thead><tr><th className="name">Entstehung</th><th>{namen[0]}</th><th>{namen[1]}</th></tr></thead><tbody>{arten.map(x => <tr key={x.name}><td className="name">{x.name}</td><td>{zelle(x.l[0])}</td><td>{zelle(x.l[1])}</td></tr>)}</tbody></table></Karte></div>;
}
/** Aufsummierte xG beider Teams als Treppe. Tore sind Punkte auf der Linie. Berühren zeigt den Stand zu dieser Zeit. */
function Verlauf({ d, namen }: { d: Analyseansicht; namen: [string, string] }) {
  const [an, setAn] = useState<number | null>(null), ende = Math.max(1, d.ende[1]), B = 320, H = 170, links = 26, unten = 20, rechts = 8;
  const linien = ([0, 1] as const).map(t => { let n = 0; return d.schuesse.filter(s => s[2] === t).map(s => ({ s, davor: n, n: n += s[6] / 1000 })); }), hoch = Math.max(1, Math.ceil(Math.max(...linien.map(l => l.at(-1)?.n ?? 0)) * 1.05)), schritt = hoch > 4 ? 2 : 1;
  const px = (s: number) => links + s / ende * (B - links - rechts), py = (n: number) => 10 + (1 - n / hoch) * (H - 10 - unten), stand = (t: 0 | 1, s: number) => linien[t].filter(x => x.s[0] <= s).at(-1)?.n ?? 0;
  const pfad = (t: 0 | 1) => `M${px(0)} ${py(0)}${linien[t].map(x => `H${px(x.s[0]).toFixed(1)}V${py(x.n).toFixed(1)}`).join('')}H${px(ende)}`, letzter = an === null ? null : d.schuesse.filter(s => s[0] <= an).at(-1);
  const zeige = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAn(Math.min(ende, Math.max(0, ((e.clientX - r.left) / r.width * B - links) / (B - links - rechts) * ende))); };
  return <div className="verlauf"><p className="legende"><span className="heim">{namen[0]} {komma(stand(0, an ?? ende), 2)}</span><span className="gast">{namen[1]} {komma(stand(1, an ?? ende), 2)}</span></p>
    <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Erwartete Tore im Spielverlauf, am Ende ${komma(stand(0, ende), 2)} zu ${komma(stand(1, ende), 2)}`} onPointerDown={zeige} onPointerMove={zeige} onPointerLeave={() => setAn(null)}>
      {Array.from({ length: Math.floor(hoch / schritt) + 1 }, (_, i) => i * schritt).map(n => <g key={n}><line className="gitter" x1={links} x2={B - rechts} y1={py(n)} y2={py(n)} /><text x={links - 6} y={py(n) + 3.5} textAnchor="end">{n}</text></g>)}
      <text x={links} y={H - 5}>Anpfiff</text>{d.ende[1] > d.ende[0] && <><line className="gitter" x1={px(d.ende[0])} x2={px(d.ende[0])} y1={10} y2={H - unten} /><text x={px(d.ende[0])} y={H - 5} textAnchor="middle">Pause</text></>}
      {([0, 1] as const).map(t => <g key={t} className={t ? 'gast' : 'heim'}><path d={pfad(t)} />{linien[t].filter(x => x.s[7] === 0).map((x, i) => <circle key={i} cx={px(x.s[0])} cy={py(x.n)} r="4.5" />)}</g>)}
      {an !== null && <line className="faden" x1={px(an)} x2={px(an)} y1={10} y2={H - unten} />}</svg>
    <p className="hinweis">{letzter ? `Zuletzt ${letzter[1]}′, ${namen[letzter[2]]}: ${d.leute[letzter[3]]?.name ?? 'Unbekannt'}, ${AUS[AUSGANG[letzter[7]]]}, ${xg(letzter[6])} xG` : 'Punkte sind Tore. Tippe in den Verlauf, um den Stand zu einem Zeitpunkt zu sehen.'}</p></div>;
}

function Schuesse({ d, team }: { d: Analyseansicht; team: 0 | 1 }) {
  const l = d.schuesse.filter(s => s[2] === team), [wahl, setWahl] = useState<number | null>(null), name = (i: number) => d.leute[i]?.name ?? 'Unbekannt';
  const text = (s: (typeof l)[number]) => `${s[1]}′ ${name(s[3])}, ${AUS[AUSGANG[s[7]]]}, ${xg(s[6])} xG`;
  if (!l.length) return <Karte><p>Kein einziger Schuss.</p></Karte>;
  return <div className="raster"><Karte titel="Schusskarte"><Platz name="Schusskarte">{l.map((s, i) => { const [x, y] = ort(s[4], s[5]), f = () => setWahl(wahl === i ? null : i); return <g key={i} role="button" tabIndex={0} aria-label={text(s)} aria-pressed={wahl === i} className={`schuss ${s[7] === 0 ? 'tor' : ''}`} onClick={f} onKeyDown={taste(f)}><circle className="griff" cx={x} cy={y} r="4" /><circle cx={x} cy={y} r={0.9 + Math.sqrt(s[6] / 1000) * 3.6} /></g>; })}</Platz>
    <p className="legende"><span className="tor">Tor</span><span className="offen">Kein Tor</span>Größer heißt bessere Chance</p></Karte>
    <Karte titel="Alle Abschlüsse" eng><ul className="liste">{l.map((s, i) => <li key={i}><button aria-pressed={wahl === i} className={wahl === i ? 'gewaehlt' : ''} onClick={() => setWahl(wahl === i ? null : i)}><span>{s[1]}′ {name(s[3])}<small>{AUS[AUSGANG[s[7]]]}, {ENTSTEHUNG[s[8]]}{s[10] >= 0 && `, Vorarbeit ${name(s[10])}`}</small></span><b>{xg(s[6])}</b></button></li>)}</ul></Karte></div>;
}

/** Laufwege eines Spielers: Verschiebung zwischen Defensive und Offensive, Läufe in die Tiefe und Dribblings */
function Wege({ d, i }: { d: Analyseansicht; i: number }) {
  const m = d.leute[i], [ox, oy] = ort(...m.ohne), [mx, my] = ort(...m.mit), l = d.laeufe.filter(x => x[0] === i);
  return <><defs>{['gold', 'weiss'].map(f => <marker key={f} id={`spitze-${f}`} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.6" markerHeight="3.6" orient="auto"><path className={f} d="M0 0L6 3L0 6z" /></marker>)}</defs>
    {l.map((x, n) => { const [x1, y1] = ort(x[2], x[3]), [x2, y2] = ort(x[4], x[5]); return <line key={n} className={`lauf ${x[1] ? 'dribbling' : 'tiefe'} ${x[6] ? '' : 'daneben'}`} x1={x1} y1={y1} x2={x2} y2={y2} markerEnd={`url(#spitze-${x[1] ? 'weiss' : 'gold'})`} />; })}
    <line className="schub" x1={ox} y1={oy} x2={mx} y2={my} /><circle className="ohne" cx={ox} cy={oy} r="2.4" /><circle className="mit" cx={mx} cy={my} r="2.4" /></>;
}
function Spielerwerte({ d, team }: { d: Analyseansicht; team: 0 | 1 }) {
  const l = useMemo(() => d.leute.map((m, i) => ({ m, i })).filter(x => x.m.team === team && x.m.min > 0), [d, team]), [wahl, setWahl] = useState(() => [...l].sort((x, y) => y.m.note - x.m.note)[0]?.i ?? -1), [karte, setKarte] = useState<'heat' | 'wege'>('heat'), m = d.leute[wahl]; if (!m) return null;
  const z: [string, string][] = [['Einsatz', `${m.min} Minuten${m.ein ? ', eingewechselt' : ''}`], ...(wert(m, 'schuesse') ? [['Schüsse', `${wert(m, 'schuesse')}, aufs Tor ${wert(m, 'aufsTor')}`], ['Tore und xG', `${wert(m, 'tore')} aus ${xg(wert(m, 'xg'))}`]] as [string, string][] : []), ['Vorlagen und xA', `${wert(m, 'vorlagen')} aus ${xg(wert(m, 'xa'))}`], ['Schüsse vorbereitet', `${wert(m, 'vorbereitet')}`], ['Pässe', `${wert(m, 'angekommen')} von ${wert(m, 'paesse')} (${anteil(wert(m, 'angekommen'), wert(m, 'paesse'))})`], ['Dribblings', `${wert(m, 'gelungen')} von ${wert(m, 'dribblings')}`], ['Zweikämpfe', `${wert(m, 'gewonnen')} von ${wert(m, 'zweikaempfe')} gewonnen`], ['Balleroberungen', `${wert(m, 'balleroberungen')}`], ['Ballverluste', `${wert(m, 'ballverluste')}`], ['Fouls', `${wert(m, 'fouls')}, gefoult ${wert(m, 'gefoult')}`], ...(m.pos === 'TW' ? [['Paraden', `${wert(m, 'paraden')}`]] as [string, string][] : []), ['Fitness zuletzt', `${m.fit} %`]];
  return <div className="raster"><Karte titel="Bewertungen" eng><table className="tab klick"><thead><tr><th className="name">Spieler</th><th>Note</th><th>xG</th><th>xA</th><th>Pässe</th></tr></thead><tbody>{l.map(({ m, i }) => <tr key={m.id} className={i === wahl ? 'ich' : ''} onClick={() => setWahl(i)}><td className="name"><button className="link" aria-pressed={i === wahl}>{m.name}</button><small>{m.pos}, {m.min}′</small></td><td><b>{komma(m.note)}</b></td><td>{xg(wert(m, 'xg'))}</td><td>{xg(wert(m, 'xa'))}</td><td>{anteil(wert(m, 'angekommen'), wert(m, 'paesse'))}</td></tr>)}</tbody></table></Karte>
    <Karte titel={m.name}><Wahl name="Karte" wert={karte} optionen={[['heat', 'Heatmap'], ['wege', 'Laufwege']]} onWahl={setKarte} />
      {karte === 'heat' ? <><Platz name={`Heatmap von ${m.name}`} unter={<Heatmap heat={m.heat} />} /><p className="legende"><span className="stufen" />selten bis oft hier</p></> : <><Platz name={`Laufwege von ${m.name}`}><Wege d={d} i={wahl} /></Platz><p className="legende"><span className="ohne">Gegner am Ball</span><span className="mit">Eigener Ballbesitz</span><span className="tiefe">Lauf in die Tiefe</span><span className="dribbling">Dribbling</span></p><p className="hinweis">Blasse Wege sind misslungen. Kreise zeigen den mittleren Standort.</p></>}
      <dl>{z.map(([n, w]) => <div key={n}><dt>{n}</dt><dd>{w}</dd></div>)}</dl></Karte></div>;
}

function Passnetz({ d, team }: { d: Analyseansicht; team: 0 | 1 }) {
  const elf = useMemo(() => new Set(d.leute.map((m, i) => ({ m, i })).filter(x => x.m.team === team).sort((x, y) => y.m.min - x.m.min).slice(0, 11).map(x => x.i)), [d, team]), [wahl, setWahl] = useState<number | null>(null);
  const alle = d.netz.filter(([x, y]) => elf.has(x) && elf.has(y)).sort((x, y) => y[2] - x[2]), hoch = alle[0]?.[2] ?? 1, kanten = wahl === null ? alle.filter(k => k[2] >= Math.max(2, hoch * 0.25)) : alle.filter(k => k[0] === wahl || k[1] === wahl), menge = (i: number) => alle.reduce((n, k) => n + (k[0] === i || k[1] === i ? k[2] : 0), 0), meist = Math.max(1, ...[...elf].map(menge));
  const m = wahl === null ? null : d.leute[wahl], partner = kanten.slice(0, 6);
  return <div className="raster"><Karte titel="Passnetz"><Platz name="Passnetz">{[...kanten].reverse().map(([x, y, n]) => { const [x1, y1] = ort(...d.leute[x].mit), [x2, y2] = ort(...d.leute[y].mit); return <line key={`${x}-${y}`} className="kante" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={0.3 + n / hoch * 1.9} opacity={0.3 + n / hoch * 0.6} />; })}
    {[...elf].map(i => { const p = d.leute[i], [x, y] = ort(...p.mit), f = () => setWahl(wahl === i ? null : i), r = 2 + Math.sqrt(menge(i) / meist) * 1.4, wer = nachname(p.name),
      // Stehen zwei Spieler nebeneinander, weichen ihre Namen nach außen aus.
      eng = [...elf].map(j => j === i ? 0 : ((q, [x2, y2]) => Math.abs(y2 - y) < 3 && Math.abs(x2 - x) < (wer.length + nachname(q.name).length) * 0.72 ? Math.sign(x - x2) : 0)(d.leute[j], ort(...d.leute[j].mit))).find(Boolean) ?? 0; return <g key={i} role="button" tabIndex={0} aria-pressed={wahl === i} aria-label={`${p.name}, ${menge(i)} Pässe gespielt oder bekommen`} className={`knoten ${wahl === i ? 'an' : ''}`} onClick={f} onKeyDown={taste(f)}><circle className="griff" cx={x} cy={y} r="4.6" /><circle cx={x} cy={y} r={r} /><text x={x} y={y + 0.95}>{p.nr || p.pos}</text><text translate="no" className="wer" style={{ textAnchor: eng ? eng > 0 ? 'start' : 'end' : 'middle' }} x={x - eng * r} y={y + r + 2.7}>{wer}</text></g>; })}</Platz></Karte>
    <Karte titel={m ? `Häufigste Partner von ${m.name}` : 'Häufigste Verbindungen'} eng><ul className="liste">{partner.map(([x, y, n]) => <li key={`${x}-${y}`}><div><span>{m ? d.leute[x === wahl ? y : x].name : `${d.leute[x].name} und ${d.leute[y].name}`}</span><b>{n}</b></div></li>)}</ul><p className="hinweis innen">Gezeigt sind die elf Spieler mit den meisten Minuten an ihrem mittleren Ort bei eigenem Ballbesitz. Dickere Linien stehen für mehr Pässe in beide Richtungen.{wahl === null ? ' Tippe auf einen Spieler, um nur seine Pässe zu sehen.' : ''}</p></Karte></div>;
}
