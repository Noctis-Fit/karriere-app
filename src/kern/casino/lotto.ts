/** Zahlenlotterie: sechs aus 49 mit Glückszahl, gezogen im Kalender des Spiels jeden Mittwoch und Samstag. Der Jackpot wächst, bis ihn jemand knackt. */
import { plusTage, wochentag, zeige } from '../datum.ts';
import { cent, ergaenzePrivat, euro, mitZufall, setzeEinsatz, zahleGewinn } from '../privat.ts';
import { CASINO } from '../marken.ts';
import type { Welt } from '../typen.ts';
import { nachricht } from '../welt.ts';
import { zieheAus } from './lose.ts';

export const REIHE = 1.5, MAX_REIHEN = 12, GRUNDJACKPOT = 3_000_000;
/** Gewinn je Reihe nach Richtigen, ohne und mit Glückszahl. Sechs mit Glückszahl gewinnt den Jackpot. */
export const KLASSEN: Record<number, [number, number]> = { 2: [0, 6], 3: [11, 22], 4: [50, 210], 5: [4_200, 13_000], 6: [900_000, 0] };
export const naechsteZiehung = (datum: string) => { let d = datum; while (![3, 6].includes(wochentag(d))) d = plusTage(d, 1); return d; };
export function tippeLotto(w: Welt, zahlen: number[][], superzahl: number) {
  const p = ergaenzePrivat(w); if (!Array.isArray(zahlen) || !zahlen.length || zahlen.length > MAX_REIHEN || zahlen.some(r => r.length !== 6 || new Set(r).size < 6 || r.some(n => !Number.isInteger(n) || n < 1 || n > 49))) throw new Error(`Fülle eine bis ${MAX_REIHEN} Reihen mit je sechs Zahlen aus.`); if (!Number.isInteger(superzahl) || superzahl < 0 || superzahl > 9) throw new Error('Wähle eine Glückszahl von 0 bis 9.');
  const datum = naechsteZiehung(w.datum), einsatz = cent(zahlen.length * REIHE); if (p.lotto.filter(l => l.datum === datum).length >= 5) throw new Error('Für diese Ziehung hast du schon fünf Scheine.');
  setzeEinsatz(w, 'casino', einsatz, 'Casino, Zahlenlotterie'); p.lotto.push({ datum, zahlen: zahlen.map(r => [...r].sort((a, b) => a - b)), superzahl, einsatz });
}
/** Am Tag nach der Ziehung stehen die Zahlen fest. Aufzurufen an jedem neuen Tag. */
export function lottotag(w: Welt) {
  const p = ergaenzePrivat(w), datum = plusTage(w.datum, -1); if (![3, 6].includes(wochentag(datum))) return;
  mitZufall(w, z => {
    const zahlen = zieheAus(z, 49, 6).sort((a, b) => a - b), superzahl = z.zahl(0, 9), scheine = p.lotto.filter(l => l.datum <= datum), jackpot = p.jackpot; let gewinn = 0, beste = -1, klasse = '', geknackt = z.chance(0.12);
    for (const s of scheine) for (const r of s.zahlen) { const n = r.filter(x => zahlen.includes(x)).length, sz = s.superzahl === superzahl, k = KLASSEN[n], g = n === 6 && sz ? jackpot : k?.[+sz] ?? 0; gewinn += g; if (n === 6 && sz) geknackt = true; if (n * 2 + +sz > beste) { beste = n * 2 + +sz; klasse = `${n} Richtige${sz ? ' mit Glückszahl' : ''}`; } }
    p.lotto = p.lotto.filter(l => l.datum > datum); const einsatz = cent(scheine.reduce((n, s) => n + s.einsatz, 0)); p.ziehungen.unshift({ datum, zahlen, superzahl, jackpot, einsatz, gewinn, ...(scheine.length && { klasse }) }); if (p.ziehungen.length > 12) p.ziehungen.length = 12;
    p.jackpot = geknackt ? GRUNDJACKPOT : Math.min(45_000_000, p.jackpot + z.zahl(8, 25) * 100_000);
    if (scheine.length) { const b = p.bilanz.lotto ??= [0, 0, 0, 0]; b[0] += scheine.length; b[1] = cent(b[1] + einsatz); b[2] = cent(b[2] + gewinn); b[3] = Math.max(b[3], gewinn); }
    if (gewinn) zahleGewinn(w, 'casino', gewinn, 'Casino, Zahlenlotterie'); if (gewinn >= 4000) nachricht(w, 'Gewinn in der Zahlenlotterie', `Herzlichen Glückwunsch! Bei der Ziehung am ${zeige(datum)} hattest du ${klasse}. Auf deinem Konto sind ${euro(gewinn)} eingegangen.`, true, CASINO);
  });
}
