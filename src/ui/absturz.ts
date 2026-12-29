/**
 * Merkt sich auf dem Gerät, was die App zuletzt getan hat. Beendet iOS sie unerwartet, steht der letzte Schritt beim nächsten Start
 * in den Einstellungen. Es wird nichts verschickt.
 */
export interface Absturz { zeit: string; schritt: string; art: 'beendet' | 'fehler'; /** Stand der App, fehlt bei älteren Einträgen */ app?: string; /** So oft trat derselbe Fehler hintereinander auf */ mal?: number }
/** Tag und Uhrzeit, zu der diese App gebaut wurde */
export const APPSTAND: string = import.meta.env.VITE_STAND ?? 'Entwicklung';
const HOECHSTENS = 30;
const LAUF = 'karriere-lauf', LISTE = 'karriere-abstuerze';
const lies = <T>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const setze = (k: string, x: unknown) => { try { if (x === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(x)); } catch { /* privater Modus */ } };
export const abstuerze = () => lies<Absturz[]>(LISTE) ?? [];
/** Wiederholt sich ein Fehler, steigt nur die Zahl. Sonst verdrängte er alle anderen. */
const merke = (a: Absturz) => { const l = abstuerze(), gleich = l[0]?.schritt === a.schritt && l[0].art === a.art; setze(LISTE, [{ ...a, app: APPSTAND, ...(gleich && { mal: (l[0].mal ?? 1) + 1 }) }, ...l.slice(gleich ? 1 : 0)].slice(0, HOECHSTENS)); };
export const leereProtokoll = () => setze(LISTE, null);
/** Das ganze Protokoll als Text zum Weitergeben. Spielstände sind nicht enthalten. */
export const protokollText = () => [`Karrieremodus, App-Stand ${APPSTAND}`, navigator.userAgent, ...abstuerze().map(a => `${a.zeit} ${a.art}${a.mal ? ` (${a.mal}x)` : ''} [${a.app ?? '?'}] ${a.schritt}`)].join('\n');
let schritt = 'Start';
export function merkeSchritt(name: string) { schritt = name; if (document.visibilityState === 'visible') setze(LAUF, { zeit: new Date().toISOString(), schritt }); }
export const merkeFehler = (e: unknown) => merke({ zeit: new Date().toISOString(), schritt: `${schritt}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 500), art: 'fehler' });
/** Beim Start aufrufen. `ruhe` läuft, wenn die App in den Hintergrund geht. */
export function beobachteLauf(ruhe: () => void) {
  const alt = lies<{ zeit: string; schritt: string }>(LAUF); if (alt) merke({ ...alt, art: 'beendet' }); merkeSchritt('Start');
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { setze(LAUF, null); ruhe(); } else merkeSchritt(schritt); });
  addEventListener('pagehide', () => setze(LAUF, null)); addEventListener('error', e => merkeFehler(e.error ?? e.message)); addEventListener('unhandledrejection', e => merkeFehler(e.reason));
}
