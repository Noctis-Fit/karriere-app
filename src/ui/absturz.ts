/**
 * Merkt sich auf dem Gerät, was die App zuletzt getan hat. Beendet iOS sie unerwartet, steht der letzte Schritt beim nächsten Start
 * in den Einstellungen. Es wird nichts verschickt.
 */
export interface Absturz { zeit: string; schritt: string; art: 'beendet' | 'fehler' }
const LAUF = 'karriere-lauf', LISTE = 'karriere-abstuerze';
const lies = <T>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const setze = (k: string, x: unknown) => { try { if (x === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(x)); } catch { /* privater Modus */ } };
export const abstuerze = () => lies<Absturz[]>(LISTE) ?? [];
const merke = (a: Absturz) => setze(LISTE, [a, ...abstuerze()].slice(0, 5));
let schritt = 'Start';
export function merkeSchritt(name: string) { schritt = name; if (document.visibilityState === 'visible') setze(LAUF, { zeit: new Date().toISOString(), schritt }); }
export const merkeFehler = (e: unknown) => merke({ zeit: new Date().toISOString(), schritt: `${schritt}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 200), art: 'fehler' });
/** Beim Start aufrufen. `ruhe` läuft, wenn die App in den Hintergrund geht. */
export function beobachteLauf(ruhe: () => void) {
  const alt = lies<{ zeit: string; schritt: string }>(LAUF); if (alt) merke({ ...alt, art: 'beendet' }); merkeSchritt('Start');
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { setze(LAUF, null); ruhe(); } else merkeSchritt(schritt); });
  addEventListener('pagehide', () => setze(LAUF, null)); addEventListener('error', e => merkeFehler(e.error ?? e.message)); addEventListener('unhandledrejection', e => merkeFehler(e.reason));
}
