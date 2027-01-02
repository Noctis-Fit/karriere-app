/** Karrierebeginn als Klubbesitzer: Vermögen, Kauf oder Neugründung */
import { paketeIn, GRUENDUNG, HOECHSTENS, MITGLIEDERLAENDER, schaetzpreis, VERMOEGEN, type Besitzwahl, type Neugruendung } from '../kern/besitzwahl.ts';
import { geld, Wahl } from './teile.tsx';

export type Besitzform = { art: 'kaufen' | 'gruenden'; vermoegen: number; paket: 0 | 1 | 2; kredit: boolean; neu: Neugruendung };
export const BESITZSTART: Besitzform = { art: 'kaufen', vermoegen: 1e8, paket: 1, kredit: false, neu: { name: '', kurz: '', farbe: '#1d5fb4', stadion: '' } };
const FARBEN: [string, string][] = [['#c8102e', 'Rot'], ['#1d5fb4', 'Blau'], ['#0f7a3d', 'Grün'], ['#e0b000', 'Gelb'], ['#e0701b', 'Orange'], ['#6b2fa0', 'Lila'], ['#111111', 'Schwarz'], ['#8a8f98', 'Grau']];
export const gueltig = (n: Neugruendung) => n.name.trim().length >= 3 && /^[\p{L}\d]{2,4}$/u.test(n.kurz.trim()) && n.stadion.trim().length >= 3;
/** Anteil, den diese Wahl im Land des Vereins bedeutet */
const anteilIn = (f: Besitzform, land: string) => f.art === 'gruenden' ? MITGLIEDERLAENDER.includes(land) ? HOECHSTENS : 100 : paketeIn(land)[f.paket];
export const besitzwahl = (f: Besitzform, land: string): Besitzwahl | undefined => f.art === 'gruenden' && !gueltig(f.neu) ? undefined : { vermoegen: f.vermoegen, anteil: anteilIn(f, land), ...(f.art === 'gruenden' ? { neu: f.neu } : { kredit: f.kredit }) };
const vermoegen = (n: number) => n >= 1e9 ? `${n / 1e9} Mrd. €` : `${n / 1e6} Mio. €`;

export function Gruendungsfelder({ wert, setze }: { wert: Neugruendung; setze: (n: Neugruendung) => void }) {
  const gib = (x: Partial<Neugruendung>) => setze({ ...wert, ...x });
  return <><div className="filter"><label className="feld">Name des Vereins<input value={wert.name} maxLength={30} autoComplete="off" onChange={e => gib({ name: e.target.value })} /></label>
    <label className="feld">Kürzel<input value={wert.kurz} maxLength={4} autoComplete="off" autoCapitalize="characters" onChange={e => gib({ kurz: e.target.value.toUpperCase() })} /></label>
    <label className="feld">Stadion<input value={wert.stadion} maxLength={40} autoComplete="off" onChange={e => gib({ stadion: e.target.value })} /></label></div>
    <div className="feld">Vereinsfarbe<div className="farbwahl" role="group" aria-label="Vereinsfarbe">{FARBEN.map(([f, n]) => <button key={f} type="button" aria-label={n} aria-pressed={wert.farbe === f} style={{ background: f }} onClick={() => gib({ farbe: f })} />)}</div></div></>;
}
export function Besitzformular({ wert: f, setze }: { wert: Besitzform; setze: (f: Besitzform) => void }) {
  const gib = (x: Partial<Besitzform>) => setze({ ...f, ...x });
  return <><h3>Dein Vermögen</h3><Wahl name="Dein Vermögen" wert={f.vermoegen} optionen={VERMOEGEN.map(n => [n, vermoegen(n)])} onWahl={n => gib({ vermoegen: n })} /><p className="unter">Davon kaufst du den Verein und alles, was du später investierst.</p>
    <h3>Dein Einstieg</h3><Wahl name="Dein Einstieg" wert={f.art} optionen={[['kaufen', 'Verein kaufen'], ['gruenden', 'Verein gründen']]} onWahl={art => gib({ art })} />
    {f.art === 'gruenden' && <><p className="unter">Dein neuer Verein übernimmt Startrecht, Mannschaft und Spielplan eines Vereins der untersten Liga. Nur in dieser Karriere, alle anderen bleiben unverändert.</p><Gruendungsfelder wert={f.neu} setze={neu => gib({ neu })} /></>}</>;
}
/** Anteil und Preis, sobald ein Verein gewählt ist */
export function Besitzpreis({ wert: f, setze, verein, land }: { wert: Besitzform; setze: (f: Besitzform) => void; verein: { name: string; staerke: number }; land: string }) {
  const anteil = anteilIn(f, land), preis = schaetzpreis(verein.staerke, land, anteil) + (f.art === 'gruenden' ? GRUENDUNG : 0), m = MITGLIEDERLAENDER.includes(land);
  return <>{f.art === 'kaufen' && <><h3>Dein Anteil</h3><Wahl name="Dein Anteil" wert={f.paket} optionen={paketeIn(land).map((n, i) => [i as 0 | 1 | 2, `${n} %`])} onWahl={paket => setze({ ...f, paket })} /></>}
    <p>{f.art === 'gruenden' ? 'Die Gründung' : 'Der Kauf'} kostet etwa {geld(preis)}. Der genaue Preis steht fest, sobald die Spielwelt berechnet ist.</p>{preis > f.vermoegen && <p className="rot">Dafür reicht dein Vermögen wahrscheinlich nicht.</p>}
    {f.art === 'kaufen' && <label className="hakenfeld"><input type="checkbox" checked={f.kredit} onChange={e => setze({ ...f, kredit: e.target.checked })} /> Bis zu 40 % des Kaufpreises als Schulden auf den Verein übertragen</label>}
    {m && <p className="unter">Hier gilt 50+1: Die Mitglieder behalten die Mehrheit der Stimmen, auch wenn du mehr Kapital hältst.</p>}</>;
}
