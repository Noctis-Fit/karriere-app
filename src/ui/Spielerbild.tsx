/** Bild des eigenen Spielers aus dem 3D-Fotostudio. Startet 3D auf dem Gerät nicht, bleibt der Platz weg. */
import { useEffect, useRef, useState } from 'react';
import type { Person } from '../3d/studio.ts';
import { foto } from './fotostudio.ts';

export function Spielerbild({ wer, farbe }: { wer: Person; farbe: string }) {
  const c = useRef<HTMLCanvasElement>(null), [da, setDa] = useState(false), schluessel = JSON.stringify([wer, farbe]);
  useEffect(() => {
    let will = true; const [p, f] = JSON.parse(schluessel) as [Person, string];
    // Beim Einstellen des Aussehens folgen die Änderungen dicht aufeinander. Fotografiert wird erst, wenn kurz Ruhe ist.
    const t = setTimeout(async () => { const x = await foto(640, 400, { motiv: 'portrait', farbe: f, saat: 5, leute: [p] }, () => will); if (will && x && c.current) { c.current.getContext('2d')!.drawImage(x, 0, 0); setDa(true); } x?.close(); }, 250);
    return () => { will = false; clearTimeout(t); };
  }, [schluessel]);
  return <canvas ref={c} width={640} height={400} className={da ? 'spielerbild da' : 'spielerbild'} role="img" aria-label={`Bild von ${wer.name || 'deinem Spieler'}`} />;
}
