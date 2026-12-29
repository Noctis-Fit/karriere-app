/**
 * Tibbico, die Sportwetten-App im Spiel. Gewettet wird auf Spiele der Vereine, der Jugend und der Nationalteams. Die Quoten folgen aus den
 * Mannschaftsstärken und sind an 11.000 berechneten Ligaspielen geeicht, darauf kommt die Marge des Anbieters.
 */
import { ablaufVon } from './ablauf.ts';
import { plusTage } from './datum.ts';
import { erwartet, ligaName, stand, teamName, YL, type JSpiel } from './jugendliga.ts';
import { niveau } from './markt.ts';
import { landesstaerke } from './nationaltrainer.ts';
import { bucheprivat, cent, ergaenzePrivat, euro, setzeEinsatz, zahleGewinn } from './privat.ts';
import { spieleAm } from './spielbuch.ts';
import type { Laenderspiel, Spiel, Tipp, Welt, Wettart, Wettmarkt, Wettschein } from './typen.ts';
import { vereinsName } from './welt.ts';
import { merkeVerstoss, wettsperre } from './wettskandal.ts';

/** So viele Tage im Voraus gibt es Quoten */
export const VORLAUF = 8;
export const MAX_TIPPS = 12, MAX_EINSATZ = 100_000, MAX_GEWINN = 5_000_000, MAX_REIHEN = 924;
const MARGE = 1.07, RABATT = 0.94, MERKE = 60, GRUND = 0.35, HEIM = 0.09, JE_PUNKT = 0.028, REMIS = 1.1;
export interface Wettspiel { art: Wettart; liga: string; id: string; datum: string; h: string; a: string; hName: string; aName: string; runde: string; erg: [number, number] | null; hz?: [number, number]; elfer?: boolean }

/* ---------- Spiele finden ---------- */
const alsVerein = (w: Welt, s: Spiel): Wettspiel => ({ art: 'verein', liga: s.liga, id: s.id, datum: s.datum, h: s.h, a: s.a, hName: vereinsName(w, s.h), aName: vereinsName(w, s.a), runde: s.runde ?? `${s.tag}. Spieltag`, erg: s.erg, ...(s.hz && { hz: s.hz }), ...(s.elfer && { elfer: true }) });
const alsLand = (w: Welt, turnier: string, s: Laenderspiel): Wettspiel => ({ art: 'land', liga: turnier, id: s.id, datum: s.datum, h: s.h, a: s.a, hName: w.nationen?.[s.h]?.name ?? s.h, aName: w.nationen?.[s.a]?.name ?? s.a, runde: s.runde ?? 'Gruppenphase', erg: s.erg, ...(s.elfer && { elfer: true }) });
const alsJugend = (w: Welt, liga: string, s: JSpiel): Wettspiel => { const alter = liga === YL ? 'U19' : w.jugend!.ligen.find(l => l.id === liga)?.alter ?? ''; return { art: 'jugend', liga, id: s.id, datum: s.datum, h: s.h, a: s.a, hName: `${teamName(w, s.h)} ${alter}`, aName: `${teamName(w, s.a)} ${alter}`, runde: s.runde, erg: s.erg, ...(s.elfer && { elfer: true }) }; };
const jugendstand = (w: Welt, liga: string) => { const l = liga === YL ? w.jugend?.yl && YL : w.jugend?.ligen.find(x => x.id === liga); return l ? stand(w, l) : null; };
const jugendspiele = (w: Welt, liga: string) => { const s = jugendstand(w, liga); return s ? [...s.gruppen.flatMap(g => g.spiele), ...s.ko.flatMap(k => k.spiele)] : []; };
const offen = (w: Welt, s: { erg: unknown; datum: string }) => !s.erg && s.datum >= w.datum && s.datum <= plusTage(w.datum, VORLAUF - 1);
export function finde(w: Welt, art: Wettart, liga: string, id: string, datum?: string): Wettspiel | null {
  if (art === 'jugend') { const s = jugendspiele(w, liga).find(x => x.id === id); return s ? alsJugend(w, liga, s) : null; }
  if (art === 'land') { const t = w.turniere?.find(x => x.id === liga), s = t?.spiele.find(x => x.id === id); return s ? alsLand(w, liga, s) : null; }
  const s = (datum && spieleAm(w, datum).find(x => x.id === id)) || w.spiele.find(x => x.id === id); return s ? alsVerein(w, s) : null;
}
export function wettspiele(w: Welt, art: Wettart, liga: string): Wettspiel[] {
  if (art === 'jugend') return jugendspiele(w, liga).filter(s => offen(w, s)).map(s => alsJugend(w, liga, s)).sort((a, b) => a.datum.localeCompare(b.datum));
  if (art === 'land') return (w.turniere?.find(t => t.id === liga)?.spiele ?? []).filter(s => offen(w, s)).map(s => alsLand(w, liga, s)).sort((a, b) => a.datum.localeCompare(b.datum));
  return vereinsspiele(w).filter(s => s.liga === liga).map(s => alsVerein(w, s));
}
/** Alle offenen Vereinsspiele der nächsten Tage */
export const vereinsspiele = (w: Welt): Spiel[] => Array.from({ length: VORLAUF }, (_, i) => spieleAm(w, plusTage(w.datum, i))).flatMap(l => l.filter(s => !s.erg));
export const jugendwettbewerbe = (w: Welt) => [...(w.jugend?.yl ? [{ id: YL, name: 'UEFA Youth League', land: 'Europapokale' }] : []), ...(w.jugend?.ligen ?? []).map(l => ({ id: l.id, name: l.alter === 'U17' && !ligaName(l).includes('17') ? `${ligaName(l)} (U17)` : ligaName(l), land: l.land }))];

/* ---------- Wahrscheinlichkeiten und Quoten ---------- */
const N = 10, poisson = (m: number) => { const l = [Math.exp(-m)]; for (let i = 1; i < N; i++) l.push(l[i - 1] * m / i); return l; };
type Netz = number[][];
const netz = (a: number, b: number): Netz => { const x = poisson(a), y = poisson(b), r = x.map((p, i) => y.map((q, j) => p * q * (i === j ? REMIS : 1))), s = r.flat().reduce((n, p) => n + p, 0); return r.map(l => l.map(p => p / s)); };
/** Fällt bei Gleichstand noch eine Verlängerung an, verteilt sich ein Teil der Unentschieden auf Siege. */
const verlaengert = (m: Netz, a: number, b: number): Netz => { const v = netz(a / 3, b / 3), r = m.map((l, i) => l.map((p, j) => i === j ? 0 : p)); for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) for (let l = 0; l < N; l++) r[Math.min(N - 1, i + k)][Math.min(N - 1, i + l)] += m[i][i] * v[k][l]; return r; };
interface Lage { voll: Netz; halb: Netz }
function lage(w: Welt, s: Wettspiel): Lage {
  let a: number, b: number, ko = false;
  if (s.art === 'jugend') {
    const st = s.liga === YL ? w.jugend!.yl!.st : w.jugend!.ligen.find(l => l.id === s.liga)!.st, x = jugendspiele(w, s.liga).find(y => y.id === s.id); [a, b] = erwartet([st[s.h], st[s.a]], x?.neutral);
    const p = poisson(a), q = poisson(b); return { voll: p.map(x => q.map(y => x * y)), halb: netz(a / 2, b / 2) };
  }
  let d: number, heim = HEIM;
  if (s.art === 'land') { d = landesstaerke(w, s.h) - landesstaerke(w, s.a); const x = w.turniere!.find(t => t.id === s.liga)!; if (!x.gastgeber.includes(s.h)) heim = 0; ko = !x.spiele.find(y => y.id === s.id)?.gruppe && x.phase === 'ko'; }
  else {
    const x = w.spiele.find(y => y.id === s.id)!; d = niveau(w, s.h) - niveau(w, s.a); if (x.neutral) heim = 0;
    ko = ablaufVon(w, x).verlaengerung && !(x.paar && w.spiele.some(y => y !== x && y.paar === x.paar && y.liga === x.liga));
  }
  d = Math.max(-28, Math.min(28, d)); a = Math.exp(GRUND + heim + JE_PUNKT * d); b = Math.exp(GRUND - JE_PUNKT * d); const m = netz(a, b); return { voll: ko ? verlaengert(m, a, b) : m, halb: netz(a / 2, b / 2) };
}
const ERGEBNISSE = [0, 1, 2, 3, 4].flatMap(i => [0, 1, 2, 3, 4].map(j => `${i}:${j}`)).filter(t => t !== '4:4');
export const MAERKTE: Record<Wettmarkt, { name: string; wahl: string[]; text: string }> = {
  sieger: { name: 'Sieger', wahl: ['1', 'X', '2'], text: '' },
  doppelt: { name: 'Doppelte Chance', wahl: ['1X', '12', 'X2'], text: 'Zwei der drei Ausgänge auf einmal.' },
  tore: { name: 'Anzahl Tore', wahl: ['+1.5', '-1.5', '+2.5', '-2.5', '+3.5', '-3.5'], text: 'Tore beider Mannschaften zusammen.' },
  beide: { name: 'Beide treffen', wahl: ['ja', 'nein'], text: '' },
  vorsprung: { name: 'Handicap', wahl: ['1-1', 'X-1', '2-1', '1+1', 'X+1', '2+1'], text: 'Die Heimmannschaft beginnt mit einem Tor Rückstand oder Vorsprung.' },
  halbzeit: { name: 'Stand zur Halbzeit', wahl: ['1', 'X', '2'], text: '' },
  ergebnis: { name: 'Genaues Ergebnis', wahl: ERGEBNISSE, text: '' },
};
/** Trifft der Tipp bei diesem Endstand zu? Es zählt das Ergebnis mit Verlängerung, aber ohne Elfmeterschießen. */
export function trifft(markt: Wettmarkt, wahl: string, i: number, j: number): boolean {
  switch (markt) {
    case 'sieger': case 'halbzeit': return wahl === (i > j ? '1' : i < j ? '2' : 'X');
    case 'doppelt': return wahl.includes(i > j ? '1' : i < j ? '2' : 'X');
    case 'tore': return wahl[0] === '+' ? i + j > +wahl.slice(1) : i + j < +wahl.slice(1);
    case 'beide': return (i > 0 && j > 0) === (wahl === 'ja');
    case 'vorsprung': return trifft('sieger', wahl[0], i + +wahl.slice(1), j);
    default: return wahl === `${i}:${j}`;
  }
}
const chance = (l: Lage, markt: Wettmarkt, wahl: string) => { let n = 0; (markt === 'halbzeit' ? l.halb : l.voll).forEach((z, i) => z.forEach((p, j) => { if (trifft(markt, wahl, i, j)) n += p; })); return n; };
/** Aus der Wahrscheinlichkeit wird eine Quote mit Marge. Außenseiter zahlen im Verhältnis etwas weniger, wie bei echten Anbietern. */
export const quoteAus = (p: number) => { const q = 1 / (p * MARGE + 0.004); return q >= 100 ? Math.min(500, Math.round(q)) : q >= 10 ? Math.round(q * 10) / 10 : Math.max(1.01, Math.floor(q * 100) / 100); };
/** Die Halbzeitstände fremder Jugend- und Länderspiele kennt das Spiel nicht. */
export const maerkteFuer = (art: Wettart) => (Object.keys(MAERKTE) as Wettmarkt[]).filter(m => m !== 'halbzeit' || art === 'verein');
export function quoten(w: Welt, s: Wettspiel, maerkte: Wettmarkt[] = maerkteFuer(s.art)) { const l = lage(w, s); return maerkte.map(m => ({ markt: m, ...MAERKTE[m], quoten: MAERKTE[m].wahl.map(x => ({ wahl: x, quote: quoteAus(chance(l, m, x)) })) })); }

/* ---------- Wettscheine ---------- */
export interface Abgabe { einsatz: number; /** Fehlt bei Kombiwetten: Dann müssen alle Tipps stimmen */ richtige?: number; tipps: Pick<Tipp, 'art' | 'liga' | 'spiel' | 'markt' | 'wahl'>[] }
export const reihen = (n: number, k: number) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return Math.round(r); };
/** Summe der Produkte aller Kombinationen aus `k` Quoten */
export const summeDerReihen = (q: number[], k: number) => { const e = [1, ...Array<number>(k).fill(0)]; for (const x of q) for (let i = k; i > 0; i--) e[i] += e[i - 1] * x; return e[k]; };
export const hoechstgewinn = (einsatz: number, q: number[], k: number) => Math.min(MAX_GEWINN, cent(einsatz / reihen(q.length, k) * summeDerReihen(q, k)));
export function gibAb(w: Welt, x: Abgabe): number {
  const p = ergaenzePrivat(w), grund = wettsperre(w); if (grund) throw new Error(grund);
  const n = x.tipps.length, k = x.richtige ?? n; if (!n) throw new Error('Auf dem Wettschein steht noch kein Tipp.'); if (n > MAX_TIPPS) throw new Error(`Auf einen Schein passen höchstens ${MAX_TIPPS} Tipps.`); if (!Number.isInteger(k) || k < 1 || k > n) throw new Error('Dieses System gibt es nicht.');
  if (new Set(x.tipps.map(t => `${t.art}/${t.liga}/${t.spiel}`)).size < n) throw new Error('Jedes Spiel darf nur einmal auf dem Schein stehen.');
  if (!(x.einsatz >= 1)) throw new Error('Der Mindesteinsatz beträgt 1 €.'); if (x.einsatz > MAX_EINSATZ) throw new Error(`Der Höchsteinsatz beträgt ${euro(MAX_EINSATZ)}.`); if (reihen(n, k) > MAX_REIHEN) throw new Error('Dieses System hat zu viele Reihen.');
  const tipps = x.tipps.map((t): Tipp => {
    const s = finde(w, t.art, t.liga, t.spiel); if (!s || !offen(w, s)) throw new Error('Ein Spiel auf deinem Schein ist nicht mehr offen.');
    if (!maerkteFuer(t.art).includes(t.markt) || !MAERKTE[t.markt].wahl.includes(t.wahl)) throw new Error('Diesen Tipp gibt es nicht.');
    return { art: t.art, liga: t.liga, spiel: t.spiel, datum: s.datum, h: s.hName, a: s.aName, markt: t.markt, wahl: t.wahl, quote: quoten(w, s, [t.markt])[0].quoten.find(q => q.wahl === t.wahl)!.quote };
  });
  const einsatz = cent(x.einsatz); setzeEinsatz(w, 'wetten', einsatz, 'Tibbico, Einsätze'); const id = p.nr++;
  p.scheine.unshift({ id, datum: w.datum, einsatz, richtige: k, tipps, stand: 'offen' });
  for (const t of tipps) merkeVerstoss(w, t, finde(w, t.art, t.liga, t.spiel)!, einsatz); return id;
}
/** Nach jedem Tag: Tipps auswerten und Gewinne auszahlen. Spiele, die es nicht mehr gibt, zählen mit Quote 1. */
export function werteWetten(w: Welt) {
  const p = w.privat; if (!p?.scheine.some(s => s.stand === 'offen')) return;
  for (const s of p.scheine) {
    if (s.stand !== 'offen') continue;
    for (const t of s.tipps) {
      if (t.aus || t.datum >= w.datum) continue; const x = finde(w, t.art, t.liga, t.spiel, t.datum); if (x && !x.erg && x.datum >= w.datum) { t.datum = x.datum; continue; }
      const e = t.markt === 'halbzeit' ? x?.hz : x?.erg; if (x?.erg) t.ende = [...x.erg]; t.aus = !e ? 'storno' : trifft(t.markt, t.wahl, e[0], e[1]) ? 'ja' : 'nein';
    }
    rechneAb(w, s);
  }
  const fertig = p.scheine.filter(s => s.stand !== 'offen'); if (fertig.length > MERKE) { const weg = new Set(fertig.slice(MERKE)); p.scheine = p.scheine.filter(s => !weg.has(s)); }
}
function rechneAb(w: Welt, s: Wettschein) {
  const falsch = s.tipps.filter(t => t.aus === 'nein').length, n = s.tipps.length;
  if (n - falsch < s.richtige) { s.stand = 'verloren'; s.auszahlung = 0; return; } if (s.tipps.some(t => !t.aus)) return;
  const storno = s.tipps.every(t => t.aus === 'storno'); s.stand = storno ? 'storno' : 'gewonnen'; s.auszahlung = hoechstgewinn(s.einsatz, s.tipps.map(t => t.aus === 'ja' ? t.quote : t.aus === 'nein' ? 0 : 1), s.richtige);
  if (storno) { w.privat!.monat.wetten = cent(w.privat!.monat.wetten - s.auszahlung); bucheprivat(w, s.auszahlung, 'Tibbico, Rückzahlung'); } else zahleGewinn(w, 'wetten', s.auszahlung, 'Tibbico, Gewinne');
}
/** Betrag, den Tibbico für einen offenen Schein sofort zahlt. `null`: Zurzeit gibt es kein Angebot. */
export function auszahlungswert(w: Welt, s: Wettschein): number | null {
  if (s.stand !== 'offen') return null; const q: number[] = [];
  for (const t of s.tipps) { if (t.aus) { q.push(t.aus === 'ja' ? t.quote : t.aus === 'storno' ? 1 : 0); continue; } const x = finde(w, t.art, t.liga, t.spiel, t.datum); if (!x || x.erg) return null; q.push(t.quote * chance(lage(w, x), t.markt, t.wahl)); }
  const r = cent(Math.min(MAX_GEWINN, s.einsatz / reihen(q.length, s.richtige) * summeDerReihen(q, s.richtige)) * RABATT); return r >= 0.1 ? r : null;
}
export function zahleAus(w: Welt, id: number): number {
  const s = w.privat?.scheine.find(x => x.id === id); if (!s || s.stand !== 'offen') throw new Error('Dieser Schein ist schon abgerechnet.'); if (wettsperre(w)) throw new Error('Dein Wettkonto ist gesperrt.');
  const n = auszahlungswert(w, s); if (n === null) throw new Error('Für diesen Schein gibt es gerade kein Angebot.'); s.stand = 'ausgezahlt'; s.auszahlung = n; zahleGewinn(w, 'wetten', n, 'Tibbico, vorzeitige Auszahlung'); return n;
}
