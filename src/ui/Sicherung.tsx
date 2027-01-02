/** Sichern in iCloud Drive (oder einen anderen Ort der Dateien-App) und Holen vom anderen Gerät. Alles auf Tipp, nichts läuft im Hintergrund. */
import { MODUSNAME } from '../kern/spielerwahl.ts';
import type { Spielart } from '../kern/typen.ts';
import { useEffect, useRef, useState } from 'react';
import type { Dateilage, Sitzung, Uebernahme } from '../sitzung.ts';
import { istGesichert } from '../speicher/abgleich.ts';
import type { Meta } from '../speicher/ablage.ts';
import { loescheVideos } from '../speicher/videos.ts';
import type { Zuwachs } from '../kern/bibliothek.ts';
import { kern } from './kern.ts';
import { Fenster, useApp, zeige } from './teile.tsx';

type Paket = Awaited<ReturnType<Sitzung['exportiere']>>;
type Fertig = Omit<Paket, 'inhalt'> & { datei: File };
/** iPads melden sich als Mac, haben aber einen Touchscreen. */
const GERAET = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'iPad' : 'Gerät';
const uhrzeit = (t: string) => new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
const VORSCHAU = () => !!(globalThis as any).VORSCHAU;

/** Öffnet das Teilen-Menü. Liefert false, wenn der Nutzer abbricht. */
async function gibDateien(dateien: File[]): Promise<boolean> {
  if (navigator.canShare?.({ files: dateien })) { try { await navigator.share({ files: dateien }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; } }
  for (const f of dateien) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } return true;
}
/**
 * Packt die Karrieren vorab. iOS öffnet das Teilen-Menü nur unmittelbar nach einem Tipp, das Packen eines großen Spielstands dauert dafür zu lange.
 */
function useDateien(plaetze: string[]) {
  const { tu } = useApp(), [da, setDa] = useState<Record<string, Fertig>>({}), [fehlt, setFehlt] = useState<string[]>([]), laeuft = useRef(new Set<string>());
  const wahl = plaetze.join();
  useEffect(() => { if (!VORSCHAU()) for (const p of wahl ? wahl.split(',') : []) if (!laeuft.current.has(p)) { laeuft.current.add(p); void tu(kern.exportiere(p, GERAET())).then(d => { if (d) { const { inhalt, ...rest } = d; setDa(x => ({ ...x, [p]: { ...rest, datei: new File([inhalt as BlobPart], d.name, { type: 'application/octet-stream' }) } })); } else setFehlt(x => [...x, p]); }); } }, [wahl, tu]);
  const gut = plaetze.filter(p => !fehlt.includes(p));
  return { bereit: plaetze.every(p => da[p] || fehlt.includes(p)), dateien: gut.flatMap(p => da[p] ?? []) };
}
export function SichernKnopf({ plaetze, fertig }: { plaetze: string[]; fertig: () => void }) {
  const { tu, melde } = useApp(), { bereit, dateien } = useDateien(plaetze), n = plaetze.length;
  const los = async () => {
    if (VORSCHAU()) return melde('In der Vorschau sind keine Dateien möglich. Das geht erst in der installierten App.');
    if (!await gibDateien(dateien.map(d => d.datei))) return; await tu(kern.merkeGesichert(dateien.map(({ platz, marke }) => ({ platz, marke })))); melde(dateien.length > 1 ? `${dateien.length} Karrieren gesichert.` : 'Karriere gesichert.'); fertig();
  };
  return <button className="haupt" disabled={!n || (!VORSCHAU() && (!bereit || !dateien.length))} onClick={los}>{!n ? 'Karriere auswählen' : !bereit && !VORSCHAU() ? 'Wird vorbereitet …' : n > 1 ? `${n} Karrieren sichern` : 'Karriere sichern'}</button>;
}
export const sicherungsstand = (m: Meta) => { const g = m.abgleich?.gesichert; return !g ? 'Noch nicht gesichert' : istGesichert(m.abgleich) ? `Gesichert am ${uhrzeit(g.zeit)}` : `Weitergespielt seit der Sicherung vom ${uhrzeit(g.zeit)}`; };

export function Sicherung({ staende, zu, frisch }: { staende: Meta[]; zu: () => void; frisch: () => void }) {
  const [wahl, setWahl] = useState(() => staende.filter(m => !istGesichert(m.abgleich)).map(m => m.platz));
  return <Fenster titel="Sichern und übertragen" zu={zu}>
    <h3>In iCloud Drive sichern</h3>
    {!staende.length ? <p className="unter">Auf diesem Gerät gibt es noch keine Karriere.</p> : <>
      <p className="unter">Tippe auf Sichern, dann auf „In Dateien sichern“, und wähle einen Ordner in iCloud Drive. Jede Sicherung ist eine eigene Datei, ältere kannst du dort löschen.</p>
      {staende.map(m => <label key={m.platz} className="sicherwahl" style={{ '--verein': m.farbe } as React.CSSProperties}><input type="checkbox" checked={wahl.includes(m.platz)} onChange={() => setWahl(w => w.includes(m.platz) ? w.filter(p => p !== m.platz) : [...w, m.platz])} /><span><b>{m.vereinName}</b><small>{m.amt ?? (m.modus === 'trainer' ? 'Cheftrainer' : 'Sportdirektor')}, {zeige(m.datum)}</small><small>{sicherungsstand(m)}</small></span></label>)}
      <div className="fuss"><SichernKnopf plaetze={staende.map(m => m.platz).filter(p => wahl.includes(p))} fertig={() => { setWahl([]); frisch(); }} /></div></>}
    <Holen frisch={frisch} />
    <p className="unter">Gespeicherte Taktiken und eigene Formationen stecken in jeder Sicherung. Eigene Videos bleiben auf dem Gerät, auf dem du sie aufgenommen hast. Das Spiel läuft auch ohne iCloud, gespeichert wird immer zuerst auf dem Gerät.</p>
  </Fenster>;
}

interface Eintrag { datei: File; lage?: Dateilage; fehler?: string }
function Holen({ frisch }: { frisch: () => void }) {
  const { tu, melde } = useApp(), [l, setL] = useState<Eintrag[]>([]), [laedt, setLaedt] = useState(''), [erledigt, setErledigt] = useState<File[]>([]);
  const pruefe = async (dateien: File[]) => {
    setLaedt('Dateien werden geprüft …'); const e: Eintrag[] = [];
    for (const datei of dateien) try { e.push({ datei, lage: await kern.pruefeDatei(datei) }); } catch (f) { e.push({ datei, fehler: (f as Error).message }); }
    setL(e.sort((a, b) => (b.lage?.kopf.zeit ?? '').localeCompare(a.lage?.kopf.zeit ?? ''))); setLaedt('');
  };
  const tue = async (e: Eintrag, wie: Uebernahme) => {
    setLaedt('Karriere wird übernommen …'); const platz = await tu(kern.uebernimm(e.datei, wie)); setLaedt(''); if (!platz) return;
    // Auf einem neu belegten Platz können noch Videos einer früheren Karriere liegen.
    if (wie === 'laden' || wie === 'beide') void loescheVideos(platz).catch(() => {});
    melde(wie === 'behalten' ? 'Der Stand auf diesem Gerät gilt. Sichere ihn, damit das andere Gerät ihn holen kann.' : wie === 'beide' ? 'Beide Karrieren sind jetzt da.' : 'Karriere übernommen.'); frisch(); setErledigt(x => [...x, e.datei]); await pruefe(l.map(x => x.datei));
  };
  // Jede Datei enthält alle Taktiken ihres Geräts. Nur die neueste zählt, ältere brächten Gelöschtes zurück.
  const t = l.find(e => e.lage), z = t?.lage?.taktiken, mengen = (x: Zuwachs) => [x.taktiken && (x.taktiken === 1 ? '1 Taktik' : `${x.taktiken} Taktiken`), x.formationen && (x.formationen === 1 ? '1 eigene Formation' : `${x.formationen} eigene Formationen`)].filter(Boolean).join(' und ');
  const nimm = async () => { const r = await tu(kern.uebernimmTaktiken(t!.datei)); if (r) { melde(`${mengen(r)} übernommen.`); await pruefe(l.map(x => x.datei)); } };
  return <><h3>Vom anderen Gerät holen</h3><p className="unter">Wähle eine oder mehrere Sicherungen aus iCloud Drive. Das Spiel erkennt, welcher Stand neuer ist, und ändert nichts, bevor du es bestätigst.</p>
    <label className="knopf">Sicherung auswählen<input type="file" multiple onChange={e => { const f = [...e.target.files ?? []]; e.target.value = ''; if (f.length) void pruefe(f); }} /></label>
    {laedt && <div className="laedt" role="status">{laedt}</div>}
    {z && (z.taktiken > 0 || z.formationen > 0 || z.voll > 0) && <div className="fund"><b>Gespeicherte Taktiken</b><p>{z.taktiken || z.formationen ? `${mengen(z)} aus der neuesten Datei ${z.taktiken + z.formationen === 1 ? 'fehlt' : 'fehlen'} auf diesem Gerät. Deine eigenen bleiben unverändert.` : ''}{z.voll > 0 && ` ${z.voll} weitere ${z.voll === 1 ? 'passt' : 'passen'} nicht mehr hinein, die Taktikbibliothek ist voll.`}</p>{(z.taktiken > 0 || z.formationen > 0) && <div className="fuss"><button onClick={nimm}>Taktiken übernehmen</button></div>}</div>}
    {l.map(e => <Fund key={`${e.datei.name}/${e.datei.lastModified}`} e={e} fertig={erledigt.includes(e.datei)} tue={wie => tue(e, wie)} />)}</>;
}
function Fund({ e, fertig, tue }: { e: Eintrag; fertig: boolean; tue: (wie: Uebernahme) => void }) {
  const { lage: d } = e; if (!d) return <div className="fund" role="alert"><b>{e.datei.name}</b><p>{e.fehler}</p></div>;
  const { kopf: k, hier, frei } = d, von = k.geraet === 'iPhone' ? 'vom iPhone' : k.geraet === 'iPad' ? 'vom iPad' : 'aus der Datei', voll = `In diesem Modus sind alle drei Plätze belegt. Lösche zuerst eine Karriere als ${MODUSNAME[k.modus as Spielart] ?? 'Sportdirektor'}.`;
  const zweite = <button disabled={!frei} onClick={() => tue('beide')}>Beide behalten</button>;
  return <div className="fund" style={{ '--verein': k.farbe } as React.CSSProperties}><b>{k.vereinName}</b><small>{k.name}, {k.amt ?? (MODUSNAME[k.modus as Spielart] ?? 'Sportdirektor')}</small>
    <dl><div><dt>Stand {von}</dt><dd>{zeige(k.datum)}<small>{k.zeit ? `Gesichert am ${uhrzeit(k.zeit)}` : 'Zeitpunkt unbekannt'}</small></dd></div>
      {hier && <div><dt>Auf diesem Gerät</dt><dd>{zeige(hier.datum)}<small>Gespeichert am {uhrzeit(hier.gespeichert)}</small></dd></div>}</dl>
    {fertig ? <p>Erledigt.</p> : d.stand === 'neu' ? <><p>{frei ? 'Diese Karriere gibt es hier noch nicht.' : voll}</p><div className="fuss"><button className="haupt" disabled={!frei} onClick={() => tue('laden')}>Auf dieses Gerät laden</button></div></>
      : d.stand === 'gleich' ? <p>Dieser Stand ist schon auf diesem Gerät.</p>
      : d.stand === 'neuer' ? <><p><strong>Die Datei ist neuer.</strong> Sie setzt genau den Stand auf diesem Gerät fort. Der bisherige bleibt als ältere Sicherung erhalten.</p><div className="fuss"><button className="haupt" onClick={() => tue('ersetzen')}>Neueren Stand übernehmen</button></div></>
      : d.stand === 'aelter' ? <><p><strong>Dein Gerät ist weiter als die Datei.</strong> Du musst nichts tun. Willst du trotzdem zurück, bleibt der jetzige Stand als ältere Sicherung erhalten.</p><div className="fuss"><button onClick={() => tue('ersetzen')}>Zum älteren Stand zurück</button></div></>
      : <><p><strong>{d.unklar ? 'Welcher Stand neuer ist, lässt sich nicht erkennen.' : 'Hier gibt es zwei verschiedene Stände.'}</strong> {d.unklar ? 'Die Datei stammt aus einer älteren Fassung der App.' : 'Auf beiden Geräten wurde unabhängig voneinander weitergespielt.'} Welcher soll gelten?</p>
        <div className="fuss"><button onClick={() => tue('ersetzen')}>Stand {von} nehmen</button><button onClick={() => tue('behalten')}>Stand auf diesem Gerät behalten</button>{zweite}</div><p className="unter">{frei ? 'Mit „Beide behalten“ wird die Datei zu einer eigenen Karriere auf einem freien Platz.' : `Beide behalten geht gerade nicht. ${voll}`} Nimmst du die Datei, bleibt dein bisheriger Stand als ältere Sicherung erhalten.</p></>}
  </div>;
}
