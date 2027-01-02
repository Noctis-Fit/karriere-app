/**
 * Das private Geld des Nutzers. Am Monatsersten kommt das Nettogehalt, davon geht der Lebensunterhalt ab. Der Rest lässt sich in der Wett-App und
 * im Casino einsetzen. Alles ist Spielgeld im Spielstand, es gibt keine Verbindung zu echten Zahlungen oder Anbietern.
 */
import { zeige } from './datum.ts';
import { istSpieler, meinSpieler } from './trainerteam.ts';
import type { Privat, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const MERKE = 80, BANK = 'Deine Bank';
export const cent = (x: number) => Math.round(x * 100) / 100;
/** Geschätzte Abgaben und Lebenshaltung: Ein Spitzengehalt wird höher besteuert, und wer mehr verdient, gibt auch mehr aus. */
export function monatsgeld(w: Welt) {
  const s = istSpieler(w) ? null : meinSpieler(w), /** Im gemeinsamen Modus kommt zum Gehalt im Amt das als Spieler */ spieler = s?.verein ? s.gehalt : 0;
  const jahr = ((w.verein ? w.vertrag?.gehalt : w.nationaltrainer?.gehalt) ?? 0) + spieler, brutto = jahr / 12, netto = brutto * (jahr > 280_000 ? 0.54 : jahr > 70_000 ? 0.58 : 0.66), leben = jahr ? Math.max(Math.min(1600, netto * 0.6), netto * 0.3) : 2200;
  return { brutto: Math.round(brutto), netto: Math.round(netto), leben: Math.round(leben) };
}
/** Einmalige Zahlung bei der Unterschrift als Spieler, mit dem höchsten Abgabensatz */
export const zahleHandgeld = (w: Welt, n: number) => bucheprivat(w, Math.round(n * 0.54), 'Handgeld, netto');
/** Neue Karrieren und ältere Spielstände beginnen mit den Ersparnissen eines halben Jahres. */
const anfang = (w: Welt): Privat => {
  const m = monatsgeld(w), konto = Math.max(12_000, Math.round((m.netto - m.leben) * 6 / 500) * 500);
  return { konto, buch: [[w.datum, konto, 'Ersparnisse']], zufall: streuwert(`${w.saat}/privat`), nr: 1, scheine: [], verdacht: 0, verstoesse: [0, 0, 0, 0], akte: [], monat: { ab: w.datum, start: konto, wetten: 0, casino: 0 }, lotto: [], ziehungen: [], jackpot: 3_000_000, bilanz: {} };
};
/** Zum Lesen, ohne den Spielstand zu ändern */
export const privatVon = (w: Welt): Privat => w.privat ?? anfang(w);
export const ergaenzePrivat = (w: Welt): Privat => w.privat ??= anfang(w);

/** Bucht einen Betrag auf das Privatkonto. Gleiche Zwecke eines Tages stehen in einer Zeile. */
export function bucheprivat(w: Welt, betrag: number, text: string) {
  const p = ergaenzePrivat(w); if (!Number.isFinite(betrag)) throw new Error('Diesen Betrag gibt es nicht.'); if (!betrag) return;
  p.konto = Math.max(0, cent(p.konto + betrag)); const l = p.buch.find((b, i) => i < 12 && b[0] === w.datum && b[2] === text);
  if (l) l[1] = cent(l[1] + betrag); else { p.buch.unshift([w.datum, cent(betrag), text]); if (p.buch.length > MERKE) p.buch.length = MERKE; }
}
/** Verlust dieses Monats über beide Apps, nie unter null */
export const verlust = (p: Privat) => Math.max(0, cent(p.monat.wetten + p.monat.casino));
/** Nimmt einen Einsatz vom Konto. Vorher werden Guthaben und selbst gesetzte Grenze geprüft. */
export function setzeEinsatz(w: Welt, was: 'wetten' | 'casino', betrag: number, text: string) {
  const p = ergaenzePrivat(w); if (!Number.isFinite(betrag) || betrag <= 0) throw new Error('Bitte einen Einsatz wählen.'); betrag = cent(betrag);
  if (betrag > p.konto) throw new Error('So viel Geld hast du nicht auf dem Konto.');
  if (p.limit !== undefined && p.monat.wetten + p.monat.casino + betrag > p.limit) throw new Error(`Damit würdest du dein Monatslimit von ${euro(p.limit)} überschreiten.`);
  p.monat[was] = cent(p.monat[was] + betrag); bucheprivat(w, -betrag, text);
}
export function zahleGewinn(w: Welt, was: 'wetten' | 'casino', betrag: number, text: string) { if (betrag <= 0) return; const p = ergaenzePrivat(w); p.monat[was] = cent(p.monat[was] - betrag); bucheprivat(w, betrag, text); }
export function setzeLimit(w: Welt, n: number | null) { const p = ergaenzePrivat(w); if (n === null) { delete p.limit; return; } if (!Number.isFinite(n) || n < 0) throw new Error('Diese Grenze gibt es nicht.'); p.limit = Math.round(n); }
/** Zufall für Wetten und Casino. Er liegt im Spielstand, deshalb bringt erneutes Laden kein anderes Ergebnis. */
export function mitZufall<T>(w: Welt, f: (z: Zufall) => T): T { const p = ergaenzePrivat(w), z = new Zufall(p.zufall), r = f(z); p.zufall = z.s; return r; }
export const euro = (n: number) => `${n.toLocaleString('de', Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/** Jeden Tag: Gehalt am Monatsersten und eine Warnung, wenn beim Spielen viel Geld verloren ging. */
export function privattag(w: Welt) {
  const p = ergaenzePrivat(w); if (!w.datum.endsWith('-01')) return;
  const m = monatsgeld(w), weg = verlust(p);
  if (weg >= 1000 && weg > (p.monat.start + m.netto) * 0.35) nachricht(w, 'Dein Kontostand', `Seit dem ${zeige(p.monat.ab)} sind ${euro(weg)} an Wetten und Glücksspiel abgeflossen. Auf deinem Konto sind noch ${euro(p.konto)}. In beiden Apps kannst du dir unter „Konto“ ein Monatslimit setzen.`, false, BANK);
  if (m.netto) bucheprivat(w, m.netto, 'Gehalt, netto'); bucheprivat(w, -Math.min(p.konto, m.leben), 'Lebenshaltung');
  p.monat = { ab: w.datum, start: p.konto, wetten: 0, casino: 0 };
}
