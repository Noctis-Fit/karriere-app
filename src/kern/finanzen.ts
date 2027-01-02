/**
 * Wirtschaft der Vereine: Einnahmen und Ausgaben nach Posten, Zuschauer, Rücklagen, Kredite, Stadion und Vereinsanlagen.
 * Zwei Töpfe: `konto` ist das Transferbudget, `ruecklage` ist das Geld für Bauprojekte. Alle Beträge sind Schätzungen in Euro.
 */
import { kader, kaderstaerke } from './aufstellung.ts';
import { plusTage, zeige } from './datum.ts';
import { durchgaenge, teilung, U21_SPIELE } from './regeln.ts';
import { sponsorfaktor } from './aemter.ts';
import { einfluss } from './stab.ts';
import type { Anlage, Buch, Posten, Projekt, Spiel, Verein, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { andrang, stimmung } from './fans.ts';
import { festeEinnahmen, zahlungsunfaehig } from './wirtschaft.ts';
import type { Zufall } from './zufall.ts';
import { unterChef } from './trainerteam.ts';

const MIO = 1e6, GAST = 'gast';
export const MAX_STUFE = 6, MAX_PLAETZE = 100_000, ZINS = 0.05, TILGUNG = 0.1;
export const EINNAHMEN: Posten[] = ['tv', 'sponsoren', 'trikots', 'spieltag', 'praemien', 'verkaeufe', 'einlagen'];
/** Kosten je Ausbaustufe in Mio. Euro (Stufe 2 bis 6) und Dauer in Tagen je Stufe. */
export const ANLAGEN: Record<Anlage, { name: string; wirkung: string; kosten: number[]; tage: number }> = {
  training: { name: 'Trainingszentrum', wirkung: 'Spieler entwickeln sich schneller.', kosten: [1.5, 4, 10, 25, 55], tage: 75 },
  jugend: { name: 'Jugendakademie', wirkung: 'Bessere Talente rücken jeden Sommer auf.', kosten: [1, 3, 8, 20, 45], tage: 75 },
  medizin: { name: 'Medizinische Abteilung', wirkung: 'Kürzere Verletzungen und schnellere Erholung.', kosten: [0.6, 1.8, 4.5, 11, 25], tage: 45 },
  logen: { name: 'Logen und Gastronomie', wirkung: 'Mehr Einnahmen je Besucher.', kosten: [0.8, 2.5, 7, 18, 40], tage: 90 },
  fanshop: { name: 'Fanshops', wirkung: 'Mehr Einnahmen aus Sponsoring und Fanartikeln.', kosten: [0.4, 1.2, 3.5, 9, 20], tage: 40 },
};
export const ARTEN = Object.keys(ANLAGEN) as Anlage[];
export const leeresBuch = (): Buch => ({ tv: 0, sponsoren: 0, spieltag: 0, praemien: 0, verkaeufe: 0, gehaelter: 0, kaeufe: 0, handgeld: 0, provision: 0, betrieb: 0, zinsen: 0, bau: 0, trikots: 0, strafen: 0, einlagen: 0, entnahmen: 0 });
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const staerkeVon = (w: Welt, id: string) => kaderstaerke(w, id, 55);
/** Übliche Größe der Anhängerschaft nach sportlicher Stärke. */
const anhang = (n: number) => 9_000 * Math.exp((n - 64) * 0.095);

/** Wie voll die Stadien in einem Land üblicherweise sind (grobe Schätzung) */
const ANDRANG: Record<string, number> = { GER: 1.25, ENG: 1.2, NED: 1.1, ITA: 1, ESP: 1, FRA: 0.95, POR: 0.7, GRE: 0.7, KSA: 0.55, SCO: 1.3, POL: 1.05, SWE: 1.1, NOR: 0.95, DEN: 1, TUR: 0.7, CZE: 0.75, CRO: 0.6, SRB: 0.45, ROU: 0.6, HUN: 0.6, UKR: 0.4, RUS: 0.75, ISR: 0.9, CYP: 0.6, BUL: 0.45, SVK: 0.5, SVN: 0.45, IRL: 1, BLR: 0.35, KAZ: 0.5, ALB: 0.4, KVX: 0.4, BIH: 0.45, MNE: 0.25, MKD: 0.3, MDA: 0.25, ARM: 0.25, AZE: 0.35, GEO: 0.3, EST: 0.3, LVA: 0.25, LTU: 0.3, FIN: 0.6, ISL: 0.5, FRO: 0.3, NIR: 0.5, WAL: 0.35, MLT: 0.3, LUX: 0.35, GIB: 0.15, AND: 0.2, SMR: 0.15 };

/** Ergänzt die Finanzen bei neuen Karrieren und bei Spielständen aus früheren Versionen. */
export function ergaenzeFinanzen(w: Welt) {
  for (const v of Object.values(w.vereine)) {
    if (v.finanzen) continue; v.kapazitaet ||= 5000;
    const n = staerkeVon(w, v.id), stufe = klemme(Math.round(1 + (n - 58) / 7.5), 1, 5), stufen = Object.fromEntries(ARTEN.map(a => [a, stufe])) as Record<Anlage, number>;
    const land = w.ligen.find(l => l.id === v.liga)?.land ?? v.land ?? '', nachfrage = Math.round(anhang(n) ** 0.35 * v.kapazitaet ** 0.65 * (ANDRANG[land] ?? 0.9)), gast = v.liga === GAST;
    // Der Spieltag trägt im Schnitt ein Fünftel, bei großen Stadien mehr.
    const anteil = gast ? 0 : klemme(0.12 + Math.min(nachfrage, v.kapazitaet) / 400_000, 0.13, 0.3);
    v.finanzen = { ruecklage: Math.round(v.einnahmen * 0.12), schulden: 0, preis: 1, anteil, nachfrage, basis: Math.min(nachfrage, v.kapazitaet), stufen, start: { ...stufen }, plaetze: v.kapazitaet, bau: [], buch: leeresBuch(), vorjahr: null };
  }
}
const f = (v: Verein) => v.finanzen!;
/** Bucht einen Betrag auf das Transferbudget (oder die Rücklage) und in die Jahresübersicht. */
/** Alte Spielstände kennen neue Posten noch nicht, deshalb der Ersatzwert 0. */
export function buche(v: Verein, posten: Posten, betrag: number, topf: 'konto' | 'ruecklage' = 'konto') { const n = Math.round(betrag); if (topf === 'konto') v.konto += n; else f(v).ruecklage += n; if (v.finanzen) v.finanzen.buch[posten] = (v.finanzen.buch[posten] ?? 0) + n; }
const heimspiele = (w: Welt, v: Verein) => { const l = w.ligen.find(l => l.id === v.liga); if (!l) return 0; if (l.art === 'u21') return U21_SPIELE / 2; const n = l.vereine.length, t = teilung(l); return ((n - 1) * durchgaenge(l) + (t ? Math.max(...t.gruppen.map(g => (g.plaetze - 1) * g.durchgaenge)) : 0)) / 2; };
/** Laufende Kosten einer Anlage im Jahr */
export const unterhalt = (art: Anlage, stufe: number) => stufe <= 1 ? 0 : ANLAGEN[art].kosten.slice(0, stufe - 1).reduce((a, b) => a + b, 0) * MIO * 0.06;
const PLATZKOSTEN = 45;
/** Mehrkosten gegenüber dem Saisonstart. Der Unterhalt der ursprünglichen Anlagen steckt schon in den geschätzten Einnahmen. */
export const mehrkosten = (v: Verein) => ARTEN.reduce((s, a) => s + unterhalt(a, f(v).stufen[a]) - unterhalt(a, f(v).start[a]), 0) + Math.max(0, v.kapazitaet - f(v).plaetze) * PLATZKOSTEN;
export const jahresgehalt = (w: Welt, id: string) => kader(w, id).reduce((s, x) => s + x.gehalt, 0) + (w.jugend?.verein === id ? w.jugend.kader.reduce((s, x) => s + x.gehalt, 0) : 0);

/** Einnahme je Besucher. Sie folgt dem Haushalt des Vereins, den Logen und dem Eintrittspreis. */
export const jeBesucher = (w: Welt, v: Verein) => v.einnahmen * f(v).anteil / Math.max(1, heimspiele(w, v) * f(v).basis) * (1 + (f(v).stufen.logen - f(v).start.logen) * 0.08) * f(v).preis;
/** Verfügbare Plätze. Während eines Ausbaus ist ein Teil gesperrt. */
export const plaetze = (v: Verein) => v.kapazitaet - (f(v).bau.find(b => b.art === 'stadion')?.gesperrt ?? 0);
/** Ausgang der letzten fünf Ligaspiele je Verein (1, 0, -1), einmal am Tag für alle Vereine gezählt. */
let formbuch: { spiele: Spiel[]; datum: string; je: Map<string, number[]> } | null = null;
function formVon(w: Welt, id: string) {
  if (formbuch?.spiele !== w.spiele || formbuch.datum !== w.datum) {
    const je = new Map<string, number[]>(); formbuch = { spiele: w.spiele, datum: w.datum, je };
    for (const x of w.spiele) { if (x.datum >= w.datum) break; if (!x.erg) continue; const d = Math.sign(x.erg[0] - x.erg[1]); for (const [v, n] of [[x.h, d], [x.a, -d]] as const) if (w.vereine[v]?.liga === x.liga) { const l = je.get(v); if (!l) je.set(v, [n]); else { l.push(n); if (l.length > 5) l.shift(); } } }
  }
  return (formbuch.je.get(id) ?? []).reduce((a, b) => a + b, 0);
}
export function interesse(w: Welt, s: Spiel): number {
  const v = w.vereine[s.h], g = w.vereine[s.a], form = formVon(w, v.id);
  const art = s.liga === v.liga ? 1 : s.liga.startsWith('rel-') ? 1.25 : /pokal-(cl|el|ecl)/.test(s.liga) ? 1.05 : /Viertel|Halb/.test(s.runde ?? '') ? 1.1 : 0.7;
  return Math.round(f(v).nachfrage * art * (1 + form * 0.018) * klemme(1 + (staerkeVon(w, g.id) - staerkeVon(w, v.id)) * 0.012, 0.88, 1.15) * andrang(w, s) / f(v).preis);
}
/** Nach dem Spiel: Zuschauer zählen und die Einnahmen buchen. Finals auf neutralem Platz werden geteilt. */
export function spieltag(w: Welt, s: Spiel) {
  const v = w.vereine[s.h]; if (!v.finanzen) return;
  if (s.neutral) { const n = Math.round(45_000 * klemme((staerkeVon(w, s.h) - 45) / 35, 0.3, 1.4)); for (const id of [s.h, s.a]) if (w.vereine[id].liga !== GAST) buche(w.vereine[id], 'spieltag', n * 18); s.zuschauer = n; return; }
  s.zuschauer = Math.max(200, Math.min(plaetze(v), interesse(w, s))); if (v.liga !== GAST) buche(v, 'spieltag', s.zuschauer * jeBesucher(w, v));
}

/** Am Monatsersten: feste Einnahmen, Gehälter, laufende Kosten, Zinsen und Tilgung. */
export function monatsbuchung(w: Welt) {
  for (const v of Object.values(w.vereine)) {
    const x = f(v), m = festeEinnahmen(w, v), shop = 1 + (x.stufen.fanshop - x.start.fanshop) * 0.05;
    buche(v, 'tv', m.tv); if (m.trikots) buche(v, 'trikots', m.trikots * shop); buche(v, 'sponsoren', m.sponsoren * shop * (v.id === w.verein ? sponsorfaktor(w) * (1 + einfluss(w, v.id, 'geschaeftsfuehrer') * 0.03) : 1));
    buche(v, 'gehaelter', -jahresgehalt(w, v.id) / 12); buche(v, 'betrieb', -mehrkosten(v) / 12);
    if (x.schulden > 0) { const rate = Math.min(x.schulden, x.kredit! * TILGUNG / 12); buche(v, 'zinsen', -x.schulden * ZINS / 12); v.konto -= Math.round(rate); x.schulden = Math.max(0, Math.round(x.schulden - rate)); if (!x.schulden) delete x.kredit; }
    notlage(w, v);
  }
}
/** Rutscht das Konto ins Minus, hilft erst die Rücklage, dann ein Kredit. Danach muss der Verein sparen. */
function notlage(w: Welt, v: Verein) {
  if (v.konto >= 0) { delete f(v).offen; if (f(v).notlage && v.konto > v.einnahmen * 0.03) delete f(v).notlage; return; }
  const x = f(v), ich = v.id === w.verein, aus = Math.min(x.ruecklage, -v.konto); x.ruecklage -= aus; v.konto += aus; if (v.konto >= 0) { delete x.offen; return; }
  const fehlt = -v.konto, frei = kreditrahmen(v); if (frei >= fehlt) { nimmKredit(v, fehlt); delete x.offen; } else zahlungsunfaehig(w, v);
  if (x.notlage) return; x.notlage = true; v.lohnrahmen = Math.round(v.lohnrahmen * 0.93);
  if (!ich || w.modus === 'trainer') for (const s of kader(w, v.id).filter(s => !s.leiheVon).sort((a, b) => b.gehalt - a.gehalt).slice(3, 6)) s.liste = true;
  if (ich) nachricht(w, 'Finanzielle Schieflage', `Unser Budget war aufgebraucht. ${frei >= fehlt ? 'Wir mussten einen Kredit aufnehmen.' : 'Die Banken geben uns keinen Kredit mehr.'} Der Gehaltsrahmen sinkt um 7 %.${w.modus === 'sportdirektor' ? ' Wir müssen Spieler verkaufen oder Verträge auflösen.' : ' Wir haben Spieler mit hohen Gehältern auf die Transferliste gesetzt.'}`, true, 'Geschäftsführung');
}
export const kreditrahmen = (v: Verein) => Math.max(0, Math.round(v.einnahmen * 0.5 - f(v).schulden));
function nimmKredit(v: Verein, betrag: number) { const x = f(v), n = Math.round(betrag); x.schulden += n; x.kredit = x.schulden; v.konto += n; }
export function tilge(v: Verein, betrag: number) { const x = f(v), n = Math.min(Math.round(betrag), x.schulden); if (!(n > 0)) throw new Error('Bitte einen gültigen Betrag eingeben.'); if (n > v.konto) throw new Error('Dafür reicht das Transferbudget nicht.'); v.konto -= n; x.schulden -= n; if (x.schulden) x.kredit = x.schulden; else delete x.kredit; }

export interface Plan { art: Projekt['art']; plaetze?: number }
const runde = (x: number) => { const s = x >= 20 * MIO ? MIO : x >= 2 * MIO ? 100_000 : 10_000; return Math.round(x / s) * s; };
/** Ein neuer Platz kostet in großen Stadien deutlich mehr, weil neue Ränge und Dächer nötig sind. */
export function kosten(v: Verein, p: Plan): { kosten: number; tage: number; gesperrt: number } {
  if (p.art === 'stadion') { const n = p.plaetze!, ziel = v.kapazitaet + n; return { kosten: runde(n * klemme(1200 + ziel * 0.075, 1500, 7500)), tage: Math.round(120 + n * 0.018), gesperrt: Math.round(Math.min(v.kapazitaet * 0.25, n * 0.5)) }; }
  const a = ANLAGEN[p.art], s = f(v).stufen[p.art]; return { kosten: Math.round((a.kosten[s - 1] ?? 0) * MIO), tage: a.tage + s * 25, gesperrt: 0 };
}
/** Warum dieses Projekt nicht möglich ist. null heißt, es kann losgehen. */
export function bauhindernis(w: Welt, v: Verein, p: Plan, kredit: boolean, wunsch = v.id === w.verein && w.modus === 'trainer'): string | null {
  const x = f(v); if (x.bau.some(b => b.art === p.art)) return 'Hier wird schon gebaut.'; if (x.bau.length >= 2) return 'Es laufen schon zwei Bauprojekte.';
  if (p.art === 'stadion') { if (!Number.isInteger(p.plaetze) || p.plaetze! < 500 || p.plaetze! > 25_000) return 'Möglich sind 500 bis 25.000 neue Plätze.'; if (v.kapazitaet + p.plaetze! > MAX_PLAETZE) return `Mehr als ${MAX_PLAETZE.toLocaleString('de')} Plätze sind nicht erlaubt.`; }
  else if (!ANLAGEN[p.art]) return 'Diese Anlage gibt es nicht.'; else if (x.stufen[p.art] >= MAX_STUFE) return 'Die höchste Stufe ist erreicht.';
  const k = kosten(v, p).kosten, rest = Math.max(0, k - x.ruecklage);
  if (kredit ? rest > kreditrahmen(v) : rest > v.konto) return kredit ? 'So viel Kredit gibt uns die Bank nicht.' : 'Rücklage und Transferbudget reichen dafür nicht.';
  if (wunsch && unterChef(w)) return 'Darüber entscheidet in deinem Amt jemand anderes.';
  // Als Trainer braucht der Nutzer die Zustimmung des Vorstands.
  if (wunsch) { if ((w.vorstand?.vertrauen ?? 0) < 60) return 'Der Vorstand hört erst auf dich, wenn sein Vertrauen größer ist (mindestens 60 von 100).'; if (rest > 0) return 'Der Vorstand baut nur, wenn die Rücklage reicht.'; }
  return null;
}
export function baue(w: Welt, v: Verein, p: Plan, kredit = false, wunsch?: boolean): Projekt {
  const g = bauhindernis(w, v, p, kredit, wunsch); if (g) throw new Error(g);
  const x = f(v), k = kosten(v, p), aus = Math.min(x.ruecklage, k.kosten), rest = k.kosten - aus; if (rest && kredit) nimmKredit(v, rest);
  buche(v, 'bau', -aus, 'ruecklage'); if (rest) buche(v, 'bau', -rest);
  const b: Projekt = { art: p.art, fertig: plusTage(w.datum, k.tage), kosten: k.kosten, ...(p.art === 'stadion' && { plaetze: p.plaetze, gesperrt: k.gesperrt }) }; x.bau.push(b); return b;
}
/** Täglich: fertige Projekte eröffnen. */
export function baufortschritt(w: Welt) {
  for (const v of Object.values(w.vereine)) for (const b of v.finanzen?.bau ?? []) if (b.fertig <= w.datum) {
    f(v).bau = f(v).bau.filter(x => x !== b); if (b.art === 'stadion') { v.kapazitaet += b.plaetze!; f(v).nachfrage = Math.round(f(v).nachfrage * (1 + b.plaetze! / v.kapazitaet * 0.25)); } else f(v).stufen[b.art]++;
    if (v.id === w.verein) nachricht(w, b.art === 'stadion' ? 'Der Stadionausbau ist fertig' : `${ANLAGEN[b.art].name} ausgebaut`, b.art === 'stadion' ? `${v.stadion || 'Unser Stadion'} hat jetzt ${v.kapazitaet.toLocaleString('de')} Plätze. Neue Plätze wecken auch neues Interesse.` : `Die Anlage hat jetzt Stufe ${f(v).stufen[b.art]}. ${ANLAGEN[b.art].wirkung}`, false, 'Geschäftsführung');
  }
}
/** Am 1. Juli: Jahresabschluss, Entwicklung der Anhängerschaft und Bauprojekte der KI-Vereine. */
export function finanzjahr(w: Welt, plaetzeNach: Map<string, number>, z: Zufall) {
  for (const v of Object.values(w.vereine)) {
    const x = f(v); x.vorjahr = x.buch; x.buch = leeresBuch(); const q = plaetzeNach.get(v.id); if (q !== undefined) x.nachfrage = Math.round(x.nachfrage * (0.975 + 0.055 * q + klemme((stimmung(w, v.id) - 60) * 0.0004, -0.012, 0.012)));
    if ((v.id === w.verein && w.modus === 'sportdirektor') || v.liga === GAST || x.bau.length || !z.chance(0.45)) continue;
    // Volles Stadion zuerst, sonst die schwächste Anlage. Ein Teil der Rücklage bleibt immer stehen.
    const neu = Math.round(klemme(x.nachfrage - v.kapazitaet, 0, 12_000) / 500) * 500, plan: Plan = x.nachfrage > v.kapazitaet * 1.12 && neu >= 500 && !v.hauptverein ? { art: 'stadion', plaetze: neu } : { art: ARTEN.map(a => [a, x.stufen[a] + z.next()] as const).sort((a, b) => a[1] - b[1])[0][0] };
    if (kosten(v, plan).kosten > x.ruecklage * 0.8 || (plan.art !== 'stadion' && x.stufen[plan.art] >= MAX_STUFE)) continue;
    if (bauhindernis(w, v, plan, false, false) === null) { const b = baue(w, v, plan, false, false); if (v.id === w.verein) nachricht(w, 'Die Geschäftsführung investiert', `${plan.art === 'stadion' ? `Das Stadion bekommt ${plan.plaetze!.toLocaleString('de')} neue Plätze` : `Ausgebaut wird: ${ANLAGEN[plan.art].name}`}. Fertig ist der Bau am ${zeige(b.fertig)}.`, false, 'Geschäftsführung'); }
  }
}
/** Geld zwischen Transferbudget und Rücklage verschieben. Positiv: in die Rücklage. */
export function schichteUm(v: Verein, betrag: number) {
  const n = Math.round(betrag); if (!n || !Number.isFinite(n)) throw new Error('Bitte einen gültigen Betrag eingeben.');
  if (n > 0 ? n > v.konto : -n > f(v).ruecklage) throw new Error(n > 0 ? 'So viel ist nicht im Transferbudget.' : 'So viel ist nicht in der Rücklage.'); v.konto -= n; f(v).ruecklage += n;
}
export const PREISE = [0.8, 1, 1.2, 1.4];
/** Wirkung der Anlagen auf Spieler. Stufe 3 entspricht dem bisherigen Normalwert. */
export const stufe = (w: Welt, verein: string | null, a: Anlage) => (verein && w.vereine[verein]?.finanzen?.stufen[a]) || 3;
