import { useState, useSyncExternalStore } from 'react';
import { beiWechsel, setzeSprache, SPRACHEN, sprache, type Sprache } from '../sprache/index.ts';
import { Karte, useApp } from './teile.tsx';

export const useSprache = () => useSyncExternalStore(beiWechsel, sprache);
export function Sprachwahl() {
  const { melde } = useApp(), jetzt = useSprache(), [laedt, setLaedt] = useState<Sprache | null>(null);
  const stelle = async (s: Sprache) => { setLaedt(s); try { await setzeSprache(s); } catch { melde('Diese Sprache ist noch nicht auf dem Gerät. Öffne die App einmal mit Internet.'); } setLaedt(null); };
  return <><div className="sprachen" role="radiogroup" aria-label="Sprache">{SPRACHEN.map(s => <button key={s.id} role="radio" aria-checked={s.id === jetzt} disabled={laedt !== null} lang={s.id} onClick={() => s.id !== jetzt && void stelle(s.id)}><span translate="no">{s.name}</span><i aria-hidden="true">{s.id === jetzt ? '✓' : ''}</i></button>)}</div>
    {jetzt !== 'de' && <p className="unter">Menüs und Spielansichten sind übersetzt. Beiträge in Medien und Netzwerken, Talkshows, Interviews und manche Nachrichten erscheinen noch auf Deutsch.</p>}</>;
}
/** Einstellungen während einer Karriere. Neue Bereiche kommen als eigene Karte dazu, geräteweite stehen auch im Fenster auf dem Startbildschirm. */
export const Einstellungen = () => <><h1>Einstellungen</h1><Karte titel="Sprache"><Sprachwahl /></Karte><p className="hinweis">Die Sprache gilt für alle Karrieren auf diesem Gerät. Kaderdatei, Sicherungen und Fehlerprotokoll findest du in den Einstellungen auf dem Startbildschirm.</p></>;
