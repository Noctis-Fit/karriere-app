import { macheUebersetzer, type Sprache } from './uebersetzer.ts';
export type { Sprache };
/** Eine weitere Sprache braucht einen Eintrag hier, in `LADE` und in `uebersetzer.ts` sowie eine Datei unter `texte`. */
export const SPRACHEN: { id: Sprache; name: string }[] = [{ id: 'de', name: 'Deutsch' }, { id: 'en', name: 'English' }, { id: 'es', name: 'Español' }, { id: 'fr', name: 'Français' }, { id: 'it', name: 'Italiano' }, { id: 'pt', name: 'Português' }, { id: 'nl', name: 'Nederlands' }, { id: 'pl', name: 'Polski' }, { id: 'tr', name: 'Türkçe' }];
const LADE: Record<Exclude<Sprache, 'de'>, () => Promise<{ default: Record<string, string> }>> = { en: () => import('./texte/en.json'), es: () => import('./texte/es.json'), fr: () => import('./texte/fr.json'), it: () => import('./texte/it.json'), pt: () => import('./texte/pt.json'), nl: () => import('./texte/nl.json'), pl: () => import('./texte/pl.json'), tr: () => import('./texte/tr.json') };
const ORT = 'karriere-sprache';

let jetzt: Sprache = 'de', uebersetze: ((t: string) => string) | null = null;
const hoerer = new Set<() => void>();
export const sprache = () => jetzt;
export const beiWechsel = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };
/** Übersetzt einen Text, der nicht über JSX auf den Schirm kommt, zum Beispiel auf Zeichenflächen. */
export const ue = (t: string) => uebersetze ? uebersetze(t) : t;

/** Stellt die Sprache um. Scheitert das Laden, bleibt die bisherige Sprache. */
export async function setzeSprache(s: Sprache, merken = true) {
  const neu = s === 'de' ? null : macheUebersetzer(s, (await LADE[s]()).default);
  jetzt = s; uebersetze = neu; document.documentElement.lang = s;
  if (merken) try { localStorage.setItem(ORT, s); } catch { /* Ohne Speicher gilt die Wahl bis zum Schließen der App. */ }
  for (const f of hoerer) f();
}
/** Gemerkte Sprache beim Start. Ohne Wahl bleibt die App deutsch. */
export async function ladeSprache() {
  let s: string | null = null; try { s = localStorage.getItem(ORT); } catch { /* kein Zugriff */ }
  if (s && s in LADE) await setzeSprache(s as Sprache, false).catch(() => {});
}
