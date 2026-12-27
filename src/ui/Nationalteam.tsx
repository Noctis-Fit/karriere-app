/** Die Mannschaft des Nationaltrainers: Kader benennen, tauschen und aufstellen. */
import { useState } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { kern } from './kern.ts';
import { Taktik } from './Taktik.tsx';
import { Fenster, Karte, Staerke, useAnsicht, useApp, Wahl, zeige } from './teile.tsx';

type Zeile = NonNullable<ReturnType<Ansichten['nationalteam']>>['kader'][number];
const Eintrag = ({ z, zusatz }: { z: Zeile; zusatz?: string | null }) => <><span><i className="pos">{z.pos}</i> {z.name}<small>{[`${z.alter} Jahre`, z.verein, z.status, z.sp > 0 && `${z.sp} Sp.`, z.tore > 0 && `${z.tore} ${z.tore === 1 ? 'Tor' : 'Tore'}`, zusatz].filter(Boolean).join(', ')}</small></span><Staerke n={z.staerke} /></>;
export function Nationalteam() {
  const d = useAnsicht('nationalteam'), { tu, neu } = useApp(), [teil, setTeil] = useState<'kader' | 'taktik'>('kader'), [raus, setRaus] = useState<Zeile | null>(null); if (!d) return null;
  const tausche = async (rein: string) => { await tu(kern.nominiere(raus!.name, rein)); setRaus(null); neu(); }, liste = d.turnier ? d.kader : d.auswahl;
  const auswahl = raus ? [...d.auswahl].sort((a, b) => +(b.pos === raus.pos) - +(a.pos === raus.pos) || b.staerke - a.staerke) : [];
  return <><h1>{d.name}</h1><p className="unter">{!d.turnier ? d.naechstes ? `Den Kader benennst du ab dem ${zeige(d.nominierungAm!)}, wenn wir dabei sind: ${d.naechstes.name}.` : 'Zurzeit steht kein Turnier an.' : d.darf ? `${d.turnier.name}: Tippe auf einen Spieler, um ihn auszutauschen. Die Abreise ist am ${zeige(d.abreise!)}.` : `${d.turnier.name}: Der Kader steht fest.`}</p>
    {d.turnier && <Wahl name="Team" wert={teil} optionen={[['kader', 'Kader'], ['taktik', 'Taktik']]} onWahl={setTeil} />}
    {d.turnier && teil === 'taktik' ? <Taktik kurz /> : <Karte titel={d.turnier ? `Kader, ${d.kader.length} Spieler` : 'Stärkste Spieler des Landes'} eng><ul className="liste">{liste.map(z => <li key={z.name}>{d.darf ? <button onClick={() => setRaus(z)}><Eintrag z={z} /></button> : <div><Eintrag z={z} /></div>}</li>)}</ul></Karte>}
    {raus && <Fenster titel={`Statt ${raus.name}`} zu={() => setRaus(null)}><ul className="liste">{auswahl.map(z => <li key={z.name}><button disabled={!!z.grund} onClick={() => tausche(z.name)}><Eintrag z={z} zusatz={z.grund} /></button></li>)}</ul></Fenster>}</>;
}
