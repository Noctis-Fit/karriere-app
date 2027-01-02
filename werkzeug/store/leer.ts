/** Ersatz für alles, was in der Store-Fassung fehlt: Casino, Wetten, echte Rivalitäten und echte Fanszenen. Nur `fassung.ts` bindet diese Datei ein. */
const nichts = () => {}, fehlt = (): never => { throw new Error('Das gibt es in dieser Fassung nicht.'); };
// Casino und Wetten
export const casinozug = fehlt, gibAb = fehlt, zahleAus = fehlt, werteWetten = nichts, wettaufsicht = nichts, lottotag = nichts, antworteErmittlung = () => '', wettansichten = {}, Wetten = () => null, Casino = () => null, WettLogo = () => null, CasinoLogo = () => null, WETTAPP = '', CASINO = '';
// Derbys
export const istDerby = () => false, paar = (a: string, b: string) => a < b ? `${a}/${b}` : `${b}/${a}`, bekannteRivalen = (): string[] => [], bekannteFreunde = (): string[] => [];
