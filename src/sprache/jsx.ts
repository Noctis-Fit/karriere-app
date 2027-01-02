import { Fragment } from 'react';
import { ue } from './index.ts';
/**
 * Übersetzt Texte genau dort, wo JSX sie an die Seite gibt. Die Oberfläche schreibt deshalb weiter einfach deutsche Texte.
 * Nebeneinander stehende Textstücke wie `{n} Tore` gelten als ein Text. Mit `translate="no"` bleibt ein Element, wie es ist.
 */
const ATTRIBUTE = ['placeholder', 'aria-label', 'title', 'alt', 'aria-roledescription', 'label'];
const istText = (x: unknown): x is string | number => typeof x === 'string' || typeof x === 'number';

function kinder(k: unknown): unknown {
  if (typeof k === 'string') return ue(k);
  if (!Array.isArray(k)) return k;
  // Länge und Plätze bleiben gleich, sonst verlöre React den Zustand der Nachbarn.
  let aus: unknown[] | null = null, zug: number[] = [];
  const ende = () => { const alt = zug.map(i => k[i]).join(''), neu = alt && ue(alt); if (neu !== alt) { aus ??= [...k]; zug.forEach((i, n) => { aus![i] = n ? null : neu; }); } zug = []; };
  k.forEach((x, i) => { if (istText(x)) zug.push(i); else if (x !== null && x !== undefined && typeof x !== 'boolean') ende(); });
  ende(); return aus ?? k;
}
export function uebersetzeProps(art: unknown, p: Record<string, unknown>): Record<string, unknown> {
  if ((typeof art !== 'string' && art !== Fragment) || p.translate === 'no' || art === 'style' || art === 'script') return p;
  let neu = p; const setze = (n: string, w: unknown) => { if (w !== p[n]) neu = { ...neu, [n]: w }; };
  setze('children', kinder(p.children));
  if (art !== Fragment) for (const a of ATTRIBUTE) if (typeof p[a] === 'string') setze(a, ue(p[a] as string));
  return neu;
}
