/** Spielautomaten. Der Kern liefert alle Bilder einer Drehung auf einmal, hier laufen sie nacheinander ab. */
import { useEffect, useRef, useState } from 'react';
import { AUTOMATEN, STUFEN as ANZAHL, type Schritt } from '../kern/casino/slots.ts';
import { cent } from '../kern/privat.ts';
import { Einsatz, Regeln, ruhig, useEinsatz, useHaus, useZaehler, warte } from './Casinoteile.tsx';
import { klick } from './klang.ts';
import { euro } from './Privatkonto.tsx';
import { Spielsymbol, symbolname } from './Spielsymbole.tsx';

const fuelle = (id: string): string[][] => { const a = AUTOMATEN[id], s = Object.keys(a.symbole); return Array.from({ length: a.spalten }, (_, i) => Array.from({ length: a.zeilen }, (_, j) => { const x = s[(i * 3 + j * 2 + (i * j) % 3) % s.length]; return ({ perle: 'perle:1', tropfen: 'tropfen:1', fisch: 'fisch:2', disco: 'disco:1', kugel: 'kugel:2' } as Record<string, string>)[x] ?? x; })); };
const FAKTOR = (n: number) => `${n.toLocaleString('de', { maximumFractionDigits: n < 10 ? 2 : 0 })}×`;
export function Slot({ id }: { id: string }) {
  const a = AUTOMATEN[id], { zug, setKonto, laut, d } = useHaus(), e = d.spiele.find(s => s.id === id)!, [einsatz, setEinsatz, stufen] = useEinsatz(id, e.min, e.max, 1), [bild, setBild] = useState<Schritt>(() => ({ feld: fuelle(id), treffer: [], gewinn: 0, art: 'zeigt' })), [summe, setSumme] = useState(0), [lauf, setLauf] = useState(0), [aktiv, setAktiv] = useState(false), [schnell, setSchnell] = useState(false), [auto, setAuto] = useState(0), [fertig, setFertig] = useState<{ faktor: number } | null>(null), [bonus, setBonus] = useState(0);
  const eile = useRef(false), da = useRef(true), stopp = useRef(false), tempo = useRef(schnell); tempo.current = schnell; useEffect(() => { da.current = true; return () => { da.current = false; }; }, []);
  // Tippen auf die Walzen beschleunigt eine laufende Drehung.
  const pause = async (ms: number) => { const ende = performance.now() + (tempo.current ? ms * 0.45 : ms); while (performance.now() < ende && !eile.current && da.current) await warte(40); };
  const eine = async (n: number): Promise<boolean> => {
    eile.current = false; setFertig(null); setSumme(0); setBonus(0); const r = await zug({ spiel: id, einsatz: n }); if (!r || !da.current) return false; setKonto(cent(r.konto - r.gewinn)); const l = r.sicht.schritte as Schritt[]; let s = 0;
    for (let i = 0; i < l.length && da.current; i++) {
      const x = l[i]; if (eile.current && i < l.length - 1 && l.length > 1) { s += x.gewinn; continue; } setBild(x); if (x.art === 'dreh') { setLauf(k => k + 1); if (laut) klick('walze'); await pause(ruhig() ? 150 : 520 + a.spalten * 70); if (laut) klick('stopp'); } else await pause(x.art === 'fall' ? 320 : 420);
      s += x.gewinn; setSumme(cent(s * n)); setBonus(b => b + (x.frei !== undefined ? x.gewinn : 0)); if (x.gewinn) { if (laut) klick('gewinn'); await pause(520); } if (x.text) { if (laut && /Freispiele|Tresorwagen/.test(x.text)) klick('bonus'); await pause(/Freispiele|Tresorwagen/.test(x.text) ? 1300 : 650); }
    }
    if (!da.current) return false; setSumme(r.gewinn); setFertig({ faktor: r.sicht.faktor }); setKonto(r.konto); if (laut && r.sicht.faktor >= 20) klick('gross'); await warte(r.sicht.faktor >= 20 ? 900 : 200); return true;
  };
  const drehe = async (n = 1) => { if (aktiv) { eile.current = true; stopp.current = true; return; } setAktiv(true); stopp.current = false; for (let i = n; i > 0; i--) { setAuto(i - 1); if (!await eine(einsatz) || stopp.current || !da.current) break; } if (da.current) { setAuto(0); setAktiv(false); } };
  const gezaehlt = useZaehler(summe), an = new Set(bild.treffer.map(([s, z]) => `${s}/${z}`)), gross = fertig && fertig.faktor >= 20;
  return <div className={`automat s${a.spalten}`} style={{ '--a': a.farben[0], '--b': a.farben[1], '--n': a.spalten, '--z': a.zeilen } as React.CSSProperties}>
    <div className="atkopf"><h2>{a.name}</h2><p>{a.motto}</p></div>
    <button className="atwalzen" aria-label={aktiv ? 'Drehung beschleunigen' : 'Walzen'} onClick={() => { eile.current = true; }}>{bild.feld.map((l, s) => <span key={`${s}/${bild.art === 'dreh' ? lauf : 'r'}`} className={bild.art === 'dreh' && lauf ? 'walze dreht' : 'walze'} style={{ '--s': s } as React.CSSProperties}>{l.map((x, z) => <span key={bild.art === 'fall' ? `${z}/${x}` : z} className={`atfeld${an.size ? an.has(`${s}/${z}`) ? ' an' : ' matt' : ''}${bild.art === 'fall' ? ' faellt' : ''}`} title={symbolname(x)}><Spielsymbol s={x} automat={id} /></span>)}</span>)}
      {bild.text && <span className="atruf">{bild.text}</span>}{gross && <span className="atgross"><b>{fertig.faktor >= 200 ? 'Unfassbar!' : fertig.faktor >= 50 ? 'Riesengewinn!' : 'Großer Gewinn!'}</b><i>{euro(summe)}</i></span>}</button>
    <div className="atstand" role="status"><span>{bild.frei !== undefined && aktiv ? `Bonus, noch ${bild.frei}` : auto ? `Noch ${auto} Drehungen` : ''}</span><b>{summe > 0 ? euro(gezaehlt) : fertig ? 'Kein Gewinn' : 'Viel Glück!'}</b><span>{bild.faktor && bild.faktor > 1 && aktiv ? `Faktor ${bild.faktor}` : bonus && !aktiv ? `Bonus ${FAKTOR(bonus)}` : fertig && summe ? FAKTOR(fertig.faktor) : ''}</span></div>
    <div className="atleiste"><Einsatz n={einsatz} setze={setEinsatz} stufen={stufen} aus={aktiv} /><button className="atdreh" aria-label={aktiv ? 'Stopp' : 'Drehen'} onClick={() => drehe()}><svg viewBox="0 0 24 24" aria-hidden="true">{aktiv ? <path d="M7 7h10v10H7Z" /> : <path d="M12 4a8 8 0 1 0 7.7 10.200l-2.400-.7A5.5 5.5 0 1 1 12 6.5c1.400 0 2.700.6 3.700 1.500L13 10.700h7.500V3.200l-3 3A8 8 0 0 0 12 4Z" />}</svg></button><div className="atextra"><button disabled={aktiv} onClick={() => drehe(10)}>10 Mal</button><button aria-pressed={schnell} onClick={() => setSchnell(!schnell)}>Schnell</button></div></div>
    <Regeln><ul>{a.regeln.map(t => <li key={t}>{t}</li>)}<li>Der höchste Gewinn ist das 10.000-Fache des Einsatzes. Auf lange Sicht zahlt der Automat rund 96 Prozent der Einsätze wieder aus.</li></ul>
      <table className="attafel"><thead><tr><th>Symbol</th>{ANZAHL[a.art].slice(0, a.spalten === 3 ? 1 : 5).map(n => <th key={n}>{n}{a.art === 'linien' ? '' : '+'}</th>)}</tr></thead><tbody>{Object.entries(a.symbole).filter(([, s]) => s.z).sort((x, y) => y[1].z!.at(-1)! - x[1].z!.at(-1)!).map(([n, s]) => <tr key={n}><td><i><Spielsymbol s={n === 'fisch' ? 'fisch:2' : n} automat={id} /></i>{symbolname(n)}</td>{s.z!.map((z, i) => <td key={i}>{euro(cent(z * a.skala * einsatz))}</td>)}</tr>)}</tbody></table></Regeln></div>;
}
