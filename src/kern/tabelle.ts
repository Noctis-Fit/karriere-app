import { hauptrunde, teilung } from './regeln.ts';
import { spieleDerLiga } from './spielbuch.ts';
import type { Liga, Spiel, TabellenZeile } from './typen.ts';

/** Reihenfolge wie in der Bundesliga: Punkte, Tordifferenz, Tore, direkter Vergleich, Auswärtstore. */
export function tabelle(vereine: string[], spiele: readonly Spiel[], strafen?: Record<string, number>): TabellenZeile[] {
  const z = new Map(vereine.map(v => [v, { verein: v, sp: 0, s: 0, u: 0, n: 0, tore: 0, gegen: 0, punkte: 0 } as TabellenZeile]));
  const auswaerts = new Map<string, number>();
  const gespielt = spiele.filter(s => s.erg && z.has(s.h) && z.has(s.a));
  for (const s of gespielt) {
    const [x, y] = s.erg!, h = z.get(s.h)!, a = z.get(s.a)!;
    h.sp++; a.sp++; h.tore += x; h.gegen += y; a.tore += y; a.gegen += x;
    auswaerts.set(s.a, (auswaerts.get(s.a) ?? 0) + y);
    if (x > y) { h.s++; a.n++; h.punkte += 3; } else if (x < y) { a.s++; h.n++; a.punkte += 3; } else { h.u++; a.u++; h.punkte++; a.punkte++; }
  }
  if (strafen) for (const [id, n] of Object.entries(strafen)) { const x = z.get(id); if (x) { x.punkte -= n; x.abzug = n; } }
  const direkt = (p: string, q: string) => {
    let d = 0;
    for (const s of gespielt) { if (s.h === p && s.a === q) d += s.erg![0] - s.erg![1]; if (s.h === q && s.a === p) d += s.erg![1] - s.erg![0]; }
    return d;
  };
  return [...z.values()].sort((p, q) => q.punkte - p.punkte || (q.tore - q.gegen) - (p.tore - p.gegen) || q.tore - p.tore
    || direkt(q.verein, p.verein) || (auswaerts.get(q.verein) ?? 0) - (auswaerts.get(p.verein) ?? 0) || p.verein.localeCompare(q.verein));
}
/** Tabelle einer Liga. Nach einer Teilung bleibt jede Gruppe unter sich, auch wenn eine untere Gruppe mehr Punkte holt. */
export function ligatabelle(l: Liga, spiele: Spiel[]): TabellenZeile[] {
  const alle = spieleDerLiga(spiele, l.id), t = teilung(l), ganz = tabelle(l.vereine, alle, l.strafen), n = t ? hauptrunde(t) : 0;
  if (!t || !alle.some(s => s.tag > n)) return ganz;
  const haupt = tabelle(l.vereine, alle.filter(s => s.tag <= n), l.strafen).map(z => z.verein); let ab = 0;
  return t.gruppen.flatMap(g => { const v = new Set(haupt.slice(ab, ab += g.plaetze)); return ganz.filter(z => v.has(z.verein)); });
}
