/**
 * Karriere als Klubbesitzer: Verein kaufen oder gründen, Anteile, Mitgesellschafter, Börse, Übernahmen, Ziele, Sanierung und Verkauf.
 * Im Verein hat der Besitzer alle Befugnisse eines Präsidenten (`amt`). Bezahlt wird mit dem Geld auf dem Privatkonto.
 * Belegt sind: 50+1 (die Mitglieder behalten die Mehrheit der Stimmen, auch wenn ein Investor mehr Kapital hält), Pflichtangebot ab 30 %, Meldung ab 3 % der
 * Stimmrechte und dass Geld der Eigentümer bei den Kaderkosten nicht als Einnahme zählt. Bewertung, Aufschläge, Fristen und Wahrscheinlichkeiten sind gewählt, alle Geldgeber erfunden.
 */
import { AUFSCHLAG, GRUENDUNG, HOECHSTENS, MITGLIEDERLAENDER, PAKETE, VERMOEGEN, type Besitzwahl, type Neugruendung } from './besitzwahl.ts';
import { besteElf, kader } from './aufstellung.ts';
import { setzeAmt } from './aemter.ts';
import { plusTage, zeige } from './datum.ts';
import { stimme } from './fans.ts';
import { buche, kreditrahmen } from './finanzen.ts';
import { uebernimmVerein } from './jugend.ts';
import { verlasse } from './karriere.ts';
import { landVon } from './lebenslauf.ts';
import { niveau, zeigeGeld } from './markt.ts';
import { kaderwert } from './marktwert.ts';
import { medienthema } from './medien.ts';
import { vorstandsziel } from './post.ts';
import { bucheprivat, ergaenzePrivat } from './privat.ts';
import { ergaenzeScouting } from './scouting.ts';
import { ergaenzeStab } from './stab.ts';
import { ligatabelle } from './tabelle.ts';
import { absetzbar, pruefeMitglieder } from './trainerteam.ts';
import type { Anteilseigner, Besitz, Langziel, Verein, Welt } from './typen.ts';
import { geldgeber, trageEin } from './vereinswelt.ts';
import { meineLiga, nachricht } from './welt.ts';
import { unterAuflagen } from './wirtschaft.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), eins = (x: number) => Math.round(x * 10) / 10, BERATER = 'Dein Berater';
export const rundeGeld = (x: number) => { const s = x >= 2e7 ? 1e6 : x >= 2e6 ? 1e5 : 1e4; return Math.round(x / s) * s; };
/** Steuer auf Gewinne und Entnahmen, Kosten eines Börsengangs */
const STEUER = 0.25, EMISSION = 0.06;
const mitglieder = (w: Welt, id: string) => MITGLIEDERLAENDER.includes(landVon(w, id) ?? '');
const wuerfel = (w: Welt, was: string) => new Zufall(streuwert(`${w.saat}/${w.datum}/${was}`));
export const besitzVon = (w: Welt): Besitz => { if (!w.besitz) throw new Error('Das geht nur in der Karriere als Klubbesitzer.'); return w.besitz; };
const meiner = (w: Welt): [Besitz, Verein] => { const b = besitzVon(w); if (!w.verein) throw new Error('Dir gehört zurzeit kein Verein.'); return [b, w.vereine[w.verein]]; };
const leer = (): Pick<Besitz, 'anteil' | 'mitglieder' | 'gezahlt' | 'eingelegt' | 'entnommen' | 'andere' | 'angebote'> => ({ anteil: 0, mitglieder: false, gezahlt: 0, eingelegt: 0, entnommen: 0, andere: [], angebote: [] });

/* ---------- Was ist ein Verein wert? ---------- */
/** Wert aller Anteile: Einnahmen mal Faktor nach sportlichem Rang, halber Kaderwert, dazu das Geld in der Kasse abzüglich der Schulden. */
export function vereinswert(w: Welt, v: Verein): number {
  const x = v.finanzen!, f = 0.7 + klemme((v.niveau - 58) / 26, 0, 1) * 1.2 + (v.weg?.schwung ?? 0) * 0.15, haus = (v.einnahmen * f + kaderwert(w, v.id) * 0.5) * (v.weg?.umbau ? 0.75 : 1) * (mitglieder(w, v.id) ? 0.85 : 1);
  return Math.max(rundeGeld(v.einnahmen * 0.1), rundeGeld(haus + Math.max(0, v.konto) + x.ruecklage - x.schulden));
}
/** Muss oder will der Eigentümer verkaufen? Das wechselt jede Saison, in einer Krise ist der Verein immer zu haben. */
export const verkaufsbereit = (w: Welt, v: Verein) => !!v.weg?.umbau || !!v.finanzen?.notlage || !!v.finanzen?.offen || (!v.weg?.investor && Math.abs(streuwert(`${w.saat}/${w.saison}/${v.id}/verkauf`)) % 3 === 0);
/** Kaufpreis. Wer nicht verkaufen will, verlangt deutlich mehr. */
export const kaufpreis = (w: Welt, v: Verein, anteil: number, bereit = verkaufsbereit(w, v)) => rundeGeld(vereinswert(w, v) * anteil / 100 * (bereit ? AUFSCHLAG : 1.9));
/** Warum dieser Verein nicht zum Verkauf steht. null: Er lässt sich kaufen. */
export function kaufhindernis(w: Welt, id: string): string | null {
  const v = w.vereine[id]; if (!v || !v.finanzen || !v.weg || !w.ligen.some(l => l.art !== 'u21' && l.vereine.includes(id))) return 'Dieser Verein steht nicht zum Verkauf.';
  if (v.hauptverein) return 'Zweite Mannschaften gehören zu ihrem Hauptverein.'; if (w.verein) return 'Du darfst nur einen Verein besitzen. Verkaufe zuerst deine Anteile.';
  return w.spiele.some(s => s.datum === w.datum && !s.erg && (s.h === id || s.a === id)) ? 'Der Verein spielt heute. Morgen kannst du kaufen.' : null;
}
/** Wie viel vom Kaufpreis die Bank dem gekauften Verein als Schulden gibt, höchstens 40 % */
export const kaufkredit = (w: Welt, v: Verein, preis: number) => v.weg?.umbau || v.finanzen!.notlage ? 0 : rundeGeld(Math.min(preis * 0.4, kreditrahmen(v)));

/* ---------- Anteile ---------- */
/** Gleicht Rundungen aus, damit alle Anteile zusammen 100 % ergeben. */
function gleiche(b: Besitz) {
  b.andere = b.andere.filter(x => x.anteil >= 0.1); if (b.boerse && b.boerse.streu < 0.1 && !b.andere.length) delete b.boerse;
  const rest = eins(100 - b.anteil - (b.boerse?.streu ?? 0) - b.andere.reduce((s, x) => s + x.anteil, 0)), g = [...b.andere].sort((x, y) => y.anteil - x.anteil)[0];
  if (!rest) return; if (g) g.anteil = eins(g.anteil + rest); else if (b.boerse) b.boerse.streu = eins(b.boerse.streu + rest); else b.anteil = 100;
}
/** Neue Anteile machen alle alten kleiner. `f`: was von einem alten Anteil bleibt */
function verduenne(b: Besitz, f: number, kapital = true) { b.anteil = eins(b.anteil * f); for (const x of b.andere) x.anteil = eins(x.anteil * f); if (b.boerse) { b.boerse.streu = eins(b.boerse.streu * f); if (kapital) b.boerse.stueck = Math.round(b.boerse.stueck / f); } }
const schiebe = (b: Besitz, von: Anteilseigner, n: number) => { von.anteil = eins(von.anteil - n); b.anteil = eins(b.anteil + n); gleiche(b); };
function bezahle(w: Welt, betrag: number, text: string) { const p = ergaenzePrivat(w); if (!Number.isFinite(betrag) || betrag <= 0) throw new Error('Bitte einen gültigen Betrag eingeben.'); if (betrag > p.konto) throw new Error(`Dafür reicht dein Vermögen nicht. Es kostet ${zeigeGeld(betrag)}, du hast ${zeigeGeld(p.konto)}.`); bucheprivat(w, -betrag, text); }

/* ---------- Kaufen und gründen ---------- */
/** Macht aus einer neuen Spielwelt eine Karriere als Klubbesitzer. Der Verein wird gleich gekauft. */
export function starteBesitz(w: Welt, o: Besitzwahl) {
  if (!VERMOEGEN.includes(o.vermoegen)) throw new Error('Dieses Startvermögen gibt es nicht.');
  const id = w.verein; w.start = 'besitzer'; setzeAmt(w, 'praesident'); w.besitz = { ...leer(), stationen: [] }; delete w.vertrag; delete w.ziel; w.verein = ''; w.laufbahn = []; w.post = []; w.letzteLiga = w.vereine[id].liga;
  delete w.privat; const p = ergaenzePrivat(w); p.konto = o.vermoegen; p.buch = [[w.datum, o.vermoegen, 'Startvermögen']]; p.monat.start = o.vermoegen;
  if (o.neu) gruende(w, id, o.neu, true); else kaufe(w, id, o.anteil, o.kredit, true);
}
export function kaufe(w: Welt, id: string, anteil: number, kredit = false, bereit?: boolean) {
  const b = besitzVon(w), g = kaufhindernis(w, id); if (g) throw new Error(g); const v = w.vereine[id], m = mitglieder(w, id);
  if (!(PAKETE[m ? 'mitglieder' : 'frei'] as readonly number[]).includes(anteil)) throw new Error('Dieses Paket gibt es nicht.');
  const preis = kaufpreis(w, v, anteil, bereit), schulden = kredit ? kaufkredit(w, v, preis) : 0; bezahle(w, preis - schulden, `Anteile an ${v.name}`);
  if (schulden) { const x = v.finanzen!; x.schulden += schulden; x.kredit = x.schulden; }
  const alt = v.weg!.investor; delete v.weg!.investor;
  Object.assign(b, { ...leer(), anteil, mitglieder: m, gezahlt: preis - schulden, andere: anteil < 100 ? [{ name: m ? 'Mutterverein' : alt?.name ?? 'Bisherige Eigentümer', art: m ? 'verein' : 'alt', anteil: 100 - anteil, seit: w.datum }] : [] }); for (const k of ['boerse', 'ziel', 'sucht', 'rettung', 'entnahme', 'runde'] as const) delete b[k];
  zieheEin(w, v); b.stationen.push({ verein: id, name: v.name, von: w.datum, gezahlt: preis - schulden });
  trageEin(w, 'investor', id, `${w.nutzer} kauft ${anteil} % der Anteile an ${v.name}.`, v.niveau >= 72 ? 3 : 2); medienthema(w, 'investor'); stimme(w, id, (m ? -6 : 3) - (schulden ? 8 : 0));
  nachricht(w, `${v.name} gehört jetzt dir`, `Du hältst ${anteil} % der Anteile und hast dafür ${zeigeGeld(preis - schulden)} bezahlt.${schulden ? ` Weitere ${zeigeGeld(schulden)} muss der Verein als Kredit abbezahlen.` : ''} ${m ? 'In diesem Land gilt 50+1: Die Mitglieder behalten die Mehrheit der Stimmen. Fällt dein Rückhalt unter 30, blockieren sie große Entscheidungen.' : 'Mit der Mehrheit kann dich niemand absetzen.'} Geschäftsführer, Sportdirektor und Trainer stellst du unter „Personal und Ämter“ ein.`, true, 'Geschäftsführung');
}
/** Der Besitzer übernimmt die Führung. Mannschaft, Trainer und Mitarbeiter bleiben zunächst. */
function zieheEin(w: Welt, v: Verein) {
  w.verein = v.id; setzeAmt(w, 'praesident'); w.jobs = []; w.wuensche = []; w.angebote = []; if (v.taktik.auto) Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation));
  w.laufbahn!.push({ verein: v.id, amt: 'praesident', von: w.datum }); delete w.stab; ergaenzeStab(w); w.vorstand = { vertrauen: w.besitz!.mitglieder ? 52 : 60, seit: w.datum }; uebernimmVerein(w); ergaenzeScouting(w);
  const t = ligatabelle(meineLiga(w), w.spiele), platz = t.findIndex(x => x.verein === v.id) + 1; vorstandsziel(w, t[0].sp > 5 ? Math.max(1, platz - 3) : 1);
}
/** Neue Vereine beginnen ganz unten: in der untersten Liga des Landes, die in dieser Karriere mitspielt. */
export function gruendungshindernis(w: Welt, id: string): string | null {
  const g = kaufhindernis(w, id); if (g) return g; const l = w.ligen.find(x => x.id === w.vereine[id].liga)!;
  if (w.ligen.some(x => x.land === l.land && x.art !== 'u21' && x.stufe > l.stufe)) return 'Ein neuer Verein beginnt in der untersten Liga des Landes.'; if (Object.values(w.vereine).some(v => v.hauptverein === id)) return 'Dieser Verein hat eine zweite Mannschaft und gibt sein Startrecht nicht ab.';
  return ['06', '07'].includes(w.datum.slice(5, 7)) ? null : 'Gründen kannst du nur in der Sommerpause im Juni und Juli.';
}
export function pruefeNamen(namen: string[], n: Neugruendung) {
  const name = n.name.trim().replace(/\s+/g, ' '), kurz = n.kurz.trim().toUpperCase(), stadion = n.stadion.trim().replace(/\s+/g, ' ');
  if (name.length < 3 || name.length > 30) throw new Error('Der Vereinsname braucht 3 bis 30 Zeichen.'); if (!/^[\p{L}\d]{2,4}$/u.test(kurz)) throw new Error('Das Kürzel braucht 2 bis 4 Buchstaben oder Ziffern.');
  if (stadion.length < 3 || stadion.length > 40) throw new Error('Der Name des Stadions braucht 3 bis 40 Zeichen.'); if (!/^#[\da-f]{6}$/i.test(n.farbe)) throw new Error('Bitte eine Vereinsfarbe wählen.');
  if (namen.some(x => x.toLowerCase() === name.toLowerCase())) throw new Error('So heißt schon ein anderer Verein.'); return { name, kurz, farbe: n.farbe, stadion };
}
/** Der neue Verein übernimmt Startrecht, Spielplan und Kader eines Vereins der untersten Liga. So bleibt jede Liga vollständig und kein Spieler wird doppelt angelegt. */
export function gruende(w: Welt, id: string, n: Neugruendung, bereit?: boolean) {
  const g = gruendungshindernis(w, id); if (g) throw new Error(g); const v = w.vereine[id], vorher = v.name, neu = pruefeNamen(Object.values(w.vereine).map(x => x.name), n), anteil = mitglieder(w, id) ? HOECHSTENS : 100;
  const preis = kaufpreis(w, v, anteil, bereit) + GRUENDUNG; if (preis > ergaenzePrivat(w).konto) throw new Error(`Dafür reicht dein Vermögen nicht. Es kostet ${zeigeGeld(preis)}, du hast ${zeigeGeld(ergaenzePrivat(w).konto)}.`);
  kaufe(w, id, anteil, false, bereit); bezahle(w, GRUENDUNG, 'Gründung des Vereins'); Object.assign(v, neu, { quelle: null }); v.weg = { ...v.weg!, tradition: v.niveau - 6, schwung: 0.1, verlauf: [] }; v.finanzen!.nachfrage = Math.round(v.finanzen!.nachfrage * 0.7);
  const b = w.besitz!, s = b.stationen.at(-1)!; b.gezahlt += GRUENDUNG; s.name = v.name; s.gezahlt = b.gezahlt; w.chronik!.shift(); w.post.shift(); stimme(w, id, -4);
  trageEin(w, 'investor', id, `${w.nutzer} gründet ${v.name}. Der neue Verein übernimmt das Startrecht von ${vorher}.`, 2);
  nachricht(w, `${v.name} ist gegründet`, `Wir übernehmen Startrecht, Mannschaft und Spielplan von ${vorher} und beginnen in der ${meineLiga(w).name}. Einen großen Namen haben wir noch nicht, es kommen also zunächst weniger Zuschauer.`, true, 'Geschäftsführung');
}

/** So viel einer Einlage für Transfers darf jedes Jahr zusätzlich in Gehälter fließen */
const LOHNTEIL = 0.2;
/* ---------- Geld einlegen und entnehmen ---------- */
/** Der Besitzer gibt dem Verein frisches Geld und bekommt dafür neue Anteile. Andere Eigentümer ziehen nicht mit. */
export function legeEin(w: Welt, betrag: number, topf: 'konto' | 'ruecklage' | 'schulden') {
  const [b, v] = meiner(w), x = v.finanzen!, n = Math.round(topf === 'schulden' ? Math.min(betrag, x.schulden) : betrag), wert = vereinswert(w, v); bezahle(w, n, `Einlage bei ${v.name}`);
  const neu = Math.min((b.anteil / 100 * wert + n) / (wert + n) * 100, b.mitglieder ? Math.max(HOECHSTENS, b.anteil) : 100); if (b.anteil < 100) { const f = (100 - neu) / (100 - b.anteil); if (b.boerse) b.boerse.stueck = Math.round(b.boerse.stueck * (wert + n) / wert); for (const y of b.andere) y.anteil = eins(y.anteil * f); if (b.boerse) b.boerse.streu = eins(b.boerse.streu * f); b.anteil = eins(neu); gleiche(b); }
  buche(v, 'einlagen', n, topf === 'ruecklage' ? 'ruecklage' : 'konto'); if (topf === 'schulden') { v.konto -= n; x.schulden -= n; if (x.schulden) x.kredit = x.schulden; else delete x.kredit; }
  if (topf === 'konto') v.lohnrahmen = Math.round(Math.max(v.lohnrahmen, Math.min(v.lohnrahmen + n * LOHNTEIL, v.einnahmen * 1.5)));
  b.eingelegt += n; b.gezahlt += n; if (v.konto >= 0) delete x.offen; const s = b.stationen.at(-1)!; s.gezahlt = b.gezahlt; w.vorstand!.vertrauen = klemme(w.vorstand!.vertrauen + Math.min(6, n / v.einnahmen * 30), 0, 100);
  if (b.rettung) { b.rettung.betrag -= n; if (b.rettung.betrag <= 0) { delete b.rettung; nachricht(w, 'Der Verein ist gerettet', 'Die Gläubiger haben deinem Plan zugestimmt. Deine Anteile behältst du.', false, 'Geschäftsführung'); } }
}
/** Höchstbetrag einer Entnahme: aus der Rücklage, auf Wunsch zusätzlich auf Kredit */
export const entnehmbar = (v: Verein, kredit: boolean) => Math.round(Math.min(v.einnahmen * 0.25, v.finanzen!.ruecklage + (kredit ? kreditrahmen(v) : 0)));
export function entnahmehindernis(w: Welt): string | null {
  const [b, v] = meiner(w); if (b.entnahme === w.saison) return 'In dieser Saison hast du schon Geld entnommen.'; if (b.rettung || v.weg?.umbau) return 'Während der Sanierung darf kein Geld abfließen.';
  return unterAuflagen(v) ? 'Die Lizenzauflagen verbieten eine Entnahme.' : v.finanzen!.offen ? 'Der Verein kann seine Rechnungen nicht bezahlen.' : null;
}
/** Gewinnausschüttung. Jeder Eigentümer bekommt seinen Anteil, die Fans sehen das nicht gern. */
export function entnimm(w: Welt, betrag: number, kredit: boolean) {
  const [b, v] = meiner(w), g = entnahmehindernis(w), x = v.finanzen!, n = Math.round(betrag); pruefeMitglieder(w); if (g) throw new Error(g); if (!(n > 0)) throw new Error('Bitte einen gültigen Betrag eingeben.'); if (n > entnehmbar(v, kredit)) throw new Error(`Möglich sind höchstens ${zeigeGeld(entnehmbar(v, kredit))}.`);
  const aus = Math.min(n, x.ruecklage), leih = n - aus; if (leih) { x.schulden += leih; x.kredit = x.schulden; x.ruecklage += leih; } buche(v, 'entnahmen', -n, 'ruecklage');
  const netto = Math.round(n * b.anteil / 100 * (1 - STEUER)); bucheprivat(w, netto, `Gewinn aus ${v.name}, netto`); b.entnommen += netto; b.entnahme = w.saison; stimme(w, v.id, leih ? -14 : -7); w.vorstand!.vertrauen = klemme(w.vorstand!.vertrauen - (leih ? 14 : 7), 0, 100);
}

/* ---------- Mitgesellschafter ---------- */
export interface Runde { name: string; art: 'goenner' | 'fonds' | 'konzern'; anteil: number; preis: number }
/** Drei Geldgeber je Saison: kleiner Anteil zu gutem Preis bis großer Anteil mit Abschlag */
export function rundenangebote(w: Welt): Runde[] {
  const [b, v] = meiner(w), z = new Zufall(streuwert(`${w.saat}/${w.saison}/${v.id}/runde`)), wert = vereinswert(w, v);
  return ([['goenner', 10, 1.12], ['fonds', 20, 1.02], ['konzern', 30, 0.94]] as const).map(([art, anteil, f]) => ({ name: geldgeber(w, v, z, art), art, anteil, preis: rundeGeld(wert * anteil / 100 * f * (v.weg?.umbau ? 0.85 : 1)) })).filter(r => r.anteil < b.anteil);
}
/** `an`: `verein` gibt neue Anteile aus, das Geld fließt in die Rücklage. `ich` verkauft einen Teil der eigenen Anteile. */
export function nimmGeldgeber(w: Welt, nr: number, an: 'verein' | 'ich') {
  const [b, v] = meiner(w); pruefeMitglieder(w); if (b.runde === w.saison) throw new Error('In dieser Saison hast du schon Anteile vergeben.'); const r = rundenangebote(w)[nr]; if (!r) throw new Error('Dieses Angebot gibt es nicht.'); if (b.rettung) throw new Error('Zuerst muss die Insolvenz abgewendet sein.');
  if (an === 'verein') { verduenne(b, 1 - r.anteil / 100); buche(v, 'einlagen', r.preis / (1 - r.anteil / 100), 'ruecklage'); } else { zahleAus(w, r.preis, r.anteil / b.anteil, `Anteile an ${v.name} verkauft`); b.anteil = eins(b.anteil - r.anteil); }
  b.andere.push({ name: r.name, art: 'investor', anteil: r.anteil, seit: w.datum }); gleiche(b); b.runde = w.saison; stimme(w, v.id, b.mitglieder ? -5 : -1); trageEin(w, 'investor', v.id, `${r.name} übernimmt ${r.anteil} % der Anteile an ${v.name}.`, 1);
  nachricht(w, `${r.name} steigt ein`, `${an === 'verein' ? 'Das Geld liegt in der Rücklage.' : 'Der Kaufpreis ist auf deinem Konto.'} Dein Anteil beträgt jetzt ${prozent(b.anteil)}.${absetzbar(w) ? ' Andere Eigentümer haben jetzt mehr Gewicht als du. Verlierst du ihr Vertrauen, können sie dich absetzen.' : ''}`, false, 'Geschäftsführung');
}
export const prozent = (n: number) => `${n.toLocaleString('de', { maximumFractionDigits: 1 })} %`;
/** Zahlt einen Verkaufserlös aus. Besteuert wird nur der Gewinn. `teil`: verkaufter Bruchteil der eigenen Anteile */
function zahleAus(w: Welt, erloes: number, teil: number, text: string) { const b = w.besitz!, kosten = b.gezahlt * teil, netto = Math.round(erloes - Math.max(0, erloes - kosten) * STEUER); bucheprivat(w, netto, text); b.gezahlt = Math.round(b.gezahlt - kosten); return netto; }
export const verkaeuflich = (b: Besitz, x: Anteilseigner) => x.art === 'aufkaeufer' ? 0 : x.art === 'verein' ? Math.max(0, eins(HOECHSTENS - b.anteil)) : x.anteil;
export const preisVon = (w: Welt, x: Anteilseigner, n: number) => rundeGeld(vereinswert(w, w.vereine[w.verein]) * n / 100 * (x.art === 'investor' ? 1.4 : AUFSCHLAG));
/** Kauft einem anderen Eigentümer Anteile ab. */
export function stockeAuf(w: Welt, name: string, n: number) {
  const [b, v] = meiner(w), x = b.andere.find(y => y.name === name); if (!x) throw new Error('Dieser Eigentümer hält keine Anteile mehr.'); const da = verkaeuflich(b, x), menge = eins(Math.min(n, da));
  if (!(menge > 0)) throw new Error(x.art === 'aufkaeufer' ? 'Dieser Investor verkauft nicht.' : 'Der Mutterverein gibt keine weiteren Anteile ab.'); const p = preisVon(w, x, menge); bezahle(w, p, `Anteile an ${v.name}`); b.gezahlt += p; b.stationen.at(-1)!.gezahlt = b.gezahlt; schiebe(b, x, menge);
}

/* ---------- Börse ---------- */
export function boersenhindernis(w: Welt): string | null {
  const [b, v] = meiner(w), x = v.finanzen!; if (b.boerse) return 'Der Verein ist schon an der Börse.'; if (v.einnahmen < 3e7) return 'Dafür braucht der Verein mindestens 30 Mio. € Einnahmen im Jahr.'; if (v.weg?.umbau || x.notlage || b.rettung) return 'Ein Verein in Geldnot findet keine Anleger.';
  return x.schulden > v.einnahmen * 0.4 ? 'Die Schulden sind dafür zu hoch.' : b.anteil < 30 ? 'Dafür ist dein Anteil zu klein.' : null;
}
export const boersenerloes = (w: Welt, streu: number, an: 'verein' | 'ich') => rundeGeld(vereinswert(w, meiner(w)[1]) * streu / (an === 'verein' ? 100 - streu : 100) * (1 - EMISSION));
export function geheAnDieBoerse(w: Welt, streu: number, an: 'verein' | 'ich') {
  const [b, v] = meiner(w), g = boersenhindernis(w); pruefeMitglieder(w); if (g) throw new Error(g); if (![15, 25, 40].includes(streu)) throw new Error('Diese Menge gibt es nicht.'); if (an === 'ich' && streu >= b.anteil) throw new Error('So viele Anteile hast du nicht.');
  const erloes = boersenerloes(w, streu, an), wert = vereinswert(w, v); if (an === 'verein') { verduenne(b, 1 - streu / 100); buche(v, 'einlagen', erloes, 'ruecklage'); } else { zahleAus(w, erloes, streu / b.anteil, `Aktien von ${v.name} verkauft`); b.anteil = eins(b.anteil - streu); }
  const stueck = Math.max(1e5, Math.round(wert / 12 / 1e5) * 1e5), kurs = Math.round((an === 'verein' ? wert + erloes : wert) / (an === 'verein' ? stueck / (1 - streu / 100) : stueck) * 100) / 100; b.boerse = { seit: w.datum, stueck: Math.round(an === 'verein' ? stueck / (1 - streu / 100) : stueck), ausgabe: kurs, kurs, streu, verlauf: [kurs] }; gleiche(b);
  stimme(w, v.id, -5); trageEin(w, 'investor', v.id, `${v.name} geht an die Börse. ${streu} % der Anteile werden frei gehandelt.`, v.niveau >= 72 ? 3 : 2); medienthema(w, 'investor');
  nachricht(w, 'Der Börsengang ist geschafft', `Die Aktie startet bei ${kursText(kurs)}. ${zeigeGeld(erloes)} ${an === 'verein' ? 'fließen in die Rücklage des Vereins' : 'gehen an dich'}. Ab jetzt kann jeder Aktien kaufen, auch jemand, der den Verein übernehmen will.`, true, 'Geschäftsführung');
}
export const kursText = (k: number) => `${k.toLocaleString('de', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const MONATLICH = 5;
/** Wie viele Prozentpunkte der Besitzer in diesem Monat noch handeln darf */
export const handelbar = (w: Welt) => { const h = w.besitz?.boerse?.handel; return eins(MONATLICH - (h && h[0] === w.datum.slice(0, 7) ? h[1] : 0)); };
/** Kauft (positiv) oder verkauft (negativ) Aktien in Prozentpunkten. Große Aufträge bewegen den Kurs. */
export function handle(w: Welt, n: number) {
  const [b, v] = meiner(w), a = b.boerse; if (!a) throw new Error('Der Verein ist nicht an der Börse.'); const m = eins(Math.abs(n)); if (!(m > 0)) throw new Error('Bitte einen gültigen Betrag eingeben.'); if (m > handelbar(w)) throw new Error(`Im Monat kannst du höchstens ${MONATLICH} % der Aktien handeln.`);
  const kauf = n > 0; if (kauf && m > a.streu) throw new Error('So viele Aktien sind nicht frei.'); if (kauf && b.mitglieder && b.anteil + m > HOECHSTENS) throw new Error('Mehr als 90 % sind unter 50+1 nicht möglich.'); if (!kauf && m >= b.anteil) throw new Error('Alle Anteile gibst du nur über einen Verkauf des Vereins ab.');
  const kurs = a.kurs * (1 + (kauf ? 1 : -1) * m * 0.015), geld = Math.round(a.stueck * m / 100 * kurs); if (kauf) { bezahle(w, geld, `Aktien von ${v.name}`); b.gezahlt += geld; } else zahleAus(w, geld, m / b.anteil, `Aktien von ${v.name} verkauft`);
  a.handel = [w.datum.slice(0, 7), eins(MONATLICH - handelbar(w) + m)]; b.anteil = eins(b.anteil + (kauf ? m : -m)); a.streu = eins(a.streu - (kauf ? m : -m)); a.kurs = Math.round(kurs * 100) / 100; gleiche(b);
}
/** Jeden Montag: Der Kurs folgt dem Wert des Vereins, dem letzten Ergebnis und der Laune der Anleger. */
function boersenwoche(w: Welt, b: Besitz, v: Verein) {
  const a = b.boerse!, z = wuerfel(w, 'kurs'), fair = vereinswert(w, v) / a.stueck, s = w.spiele.filter(x => x.erg && x.datum >= plusTage(w.datum, -7) && x.datum < w.datum && (x.h === v.id || x.a === v.id)).at(-1), d = s ? Math.sign((s.erg![0] - s.erg![1]) * (s.h === v.id ? 1 : -1)) : 0;
  a.kurs = Math.max(0.01, Math.round(a.kurs * (1 + klemme(fair / a.kurs - 1, -0.5, 0.5) * 0.12 + d * 0.012 + z.normal() * 0.022) * 100) / 100); a.verlauf.push(a.kurs); if (a.verlauf.length > 104) a.verlauf.shift();
}
/** Am Monatsersten: Fremde Investoren sammeln Aktien ein. Ab 30 % müssen sie allen Aktionären ein Angebot machen. */
function uebernahmemonat(w: Welt, b: Besitz, v: Verein) {
  const a = b.boerse!, z = wuerfel(w, 'aufkauf'), fair = vereinswert(w, v) / a.stueck; let x = b.andere.find(y => y.art === 'aufkaeufer');
  if (!x) { if (a.streu < 10 || !z.chance(a.kurs < fair * 0.9 ? 0.12 : 0.05)) return; const n = eins(3 + z.next() * 2); x = { name: geldgeber(w, v, z, 'fonds'), art: 'aufkaeufer', anteil: n, seit: w.datum }; a.streu = eins(a.streu - n); b.andere.push(x); gleiche(b); nachricht(w, `${x.name} kauft unsere Aktien`, `Der Fonds hält jetzt ${prozent(n)} der Anteile und musste das melden. Kaufst du selbst freie Aktien, wird eine Übernahme schwerer.`, true, 'Geschäftsführung'); return; }
  if (a.streu > 0 && z.chance(0.7)) { const n = eins(Math.min(a.streu, 1 + z.next() * 3)); a.streu = eins(a.streu - n); x.anteil = eins(x.anteil + n); a.kurs = Math.round(a.kurs * (1 + n * 0.01) * 100) / 100; gleiche(b); }
  if (x.anteil >= 30 && !a.pflicht) { a.pflicht = true; const preis = rundeGeld(a.stueck * b.anteil / 100 * a.kurs * 1.2); b.angebote.push({ id: w.zaehler++, art: 'ganz', von: x.name, anteil: b.anteil, preis, frist: plusTage(w.datum, 28) }); nachricht(w, 'Übernahmeangebot', `${x.name} hält ${prozent(x.anteil)} und muss jetzt allen Aktionären ein Angebot machen. Für deine ${prozent(b.anteil)} bietet der Fonds ${zeigeGeld(preis)}, 20 % mehr als der Kurs. Das Angebot gilt bis ${zeige(plusTage(w.datum, 28))}.`, true, 'Geschäftsführung'); }
  // Ohne Mehrheit entscheidet die Hauptversammlung, ob der Besitzer weiter führt. Zufriedene Aktionäre stehen zu ihm.
  if (absetzbar(w) && x.anteil > b.anteil && w.vorstand!.vertrauen < 60 && z.chance(0.35)) abgesetzt(w, `${x.name} hält mehr Anteile als du und hat auf der Hauptversammlung die Mehrheit bekommen.`);
}

/* ---------- Langfristige Ziele ---------- */
export const LANGZIELE: Record<Langziel, { name: string; jahre: number }> = { aufstieg: { name: 'Aufstieg', jahre: 3 }, europa: { name: 'Europapokal', jahre: 3 }, titel: { name: 'Meisterschaft', jahre: 5 }, stadion: { name: 'Größeres Stadion', jahre: 4 }, jugend: { name: 'Starke Akademie', jahre: 4 }, finanzen: { name: 'Gesunde Finanzen', jahre: 2 } };
const stufeVon = (w: Welt, v: Verein) => w.ligen.find(l => l.id === v.liga)?.stufe ?? 9, imEuropapokal = (w: Welt, id: string) => (w.pokale ?? []).some(p => ['cl', 'el', 'ecl'].includes(p.id) && p.teilnehmer.includes(id));
/** Erreichbarer Wert für ein Ziel. null: Dieses Ziel passt zurzeit nicht. */
function zielwert(w: Welt, v: Verein, art: Langziel): [start: number, soll: number] | null {
  const s = stufeVon(w, v), x = v.finanzen!; switch (art) {
    case 'aufstieg': return s > 1 && w.ligen.some(l => l.land === landVon(w, v.id) && l.stufe < s) ? [s, s - 1] : null; case 'europa': return s === 1 && w.pokale?.some(p => ['cl', 'el', 'ecl'].includes(p.id)) ? [0, 1] : null; case 'titel': return s === 1 ? [0, 1] : null;
    case 'stadion': { const n = Math.ceil(v.kapazitaet * 1.2 / 500) * 500; return n <= 100_000 ? [v.kapazitaet, n] : null; } case 'jugend': return x.stufen.jugend < 6 ? [x.stufen.jugend, Math.min(6, x.stufen.jugend + 2)] : null; default: return [0, rundeGeld(v.einnahmen * 0.2)];
  }
}
export function zielstand(w: Welt, v: Verein, art: Langziel, soll: number, saison = w.saison): boolean {
  const x = v.finanzen!; return art === 'aufstieg' ? stufeVon(w, v) <= soll : art === 'europa' ? imEuropapokal(w, v.id) : art === 'titel' ? w.archiv.some(a => a.saison >= saison && a.meister?.[v.liga] === undefined && a.tabellen[v.liga]?.[0]?.verein === v.id) : art === 'stadion' ? v.kapazitaet >= soll : art === 'jugend' ? x.stufen.jugend >= soll : !x.schulden && x.ruecklage >= soll;
}
export const zielwahl = (w: Welt) => { const [, v] = meiner(w); return (Object.keys(LANGZIELE) as Langziel[]).flatMap(art => { const x = zielwert(w, v, art); return x && (['titel', 'europa'].includes(art) || !zielstand(w, v, art, x[1])) ? [{ art, ...LANGZIELE[art], start: x[0], soll: x[1], bis: w.saison + LANGZIELE[art].jahre - 1 }] : []; }); };
export function setzeLangziel(w: Welt, art: Langziel) { const [b] = meiner(w); if (b.ziel) throw new Error('Das laufende Ziel gilt noch.'); const x = zielwahl(w).find(y => y.art === art); if (!x) throw new Error('Dieses Ziel passt zurzeit nicht zum Verein.'); b.ziel = { art, seit: w.saison, bis: x.bis, start: x.start, soll: x.soll }; }
function pruefeLangziel(w: Welt, b: Besitz, v: Verein, sommer: boolean) {
  const g = b.ziel; if (!g) return; const name = LANGZIELE[g.art].name, e = g.art === 'europa' && w.saison <= g.seit ? false : zielstand(w, v, g.art, g.soll, g.seit);
  if (e) { delete b.ziel; v.einnahmen = Math.round(v.einnahmen * 1.03); w.vorstand!.vertrauen = klemme(w.vorstand!.vertrauen + 12, 0, 100); stimme(w, v.id, 6); nachricht(w, `Ziel erreicht: ${name}`, 'Wir haben geschafft, was du vorgegeben hast. Neue Sponsoren bringen uns 3 % mehr Einnahmen. Du kannst jetzt ein neues Ziel setzen.', true, 'Geschäftsführung'); }
  else if (sommer && w.saison > g.bis) { delete b.ziel; w.vorstand!.vertrauen = klemme(w.vorstand!.vertrauen - 10, 0, 100); stimme(w, v.id, -4); nachricht(w, `Ziel verfehlt: ${name}`, 'Die Frist ist abgelaufen. Fans und Mitarbeiter sind enttäuscht, dein Rückhalt sinkt.', true, 'Geschäftsführung'); }
}

/* ---------- Sanierung ---------- */
export function sanierungslage(w: Welt) { const [, v] = meiner(w), x = v.finanzen!; return v.weg?.umbau ? { bis: v.weg.umbau.bis + 1, schulden: Math.max(0, Math.round(x.schulden - v.einnahmen * 0.05)), luecke: Math.max(0, Math.round(v.einnahmen * 0.12 - x.ruecklage - Math.max(0, v.konto))) } : null; }
/** Ist das Geld wieder in Ordnung, endet die Sanierung früher. */
export function beendeSanierung(w: Welt) {
  const [, v] = meiner(w), l = sanierungslage(w); if (!l) throw new Error('Der Verein wird nicht saniert.'); if (l.schulden || l.luecke) throw new Error('Noch sind die Finanzen nicht in Ordnung.');
  delete v.weg!.umbau; delete v.finanzen!.notlage; v.weg!.schwung = Math.max(v.weg!.schwung, 0.2); w.vorstand!.vertrauen = klemme(w.vorstand!.vertrauen + 8, 0, 100); stimme(w, v.id, 6); trageEin(w, 'saniert', v.id, `${v.name} hat die Sanierung abgeschlossen und kann wieder nach vorn schauen.`, 2);
}

/* ---------- Verkaufen ---------- */
export function sucheKaeufer(w: Welt, an: boolean) { const [b] = meiner(w); if (an) b.sucht ??= w.datum; else delete b.sucht; }
function gehtNicht(w: Welt) { return w.spiele.some(s => s.datum === w.datum && !s.erg && (s.h === w.verein || s.a === w.verein)); }
export function nimmAngebotAn(w: Welt, id: number) {
  const [b, v] = meiner(w), a = b.angebote.find(x => x.id === id); if (!a || a.frist < w.datum) throw new Error('Dieses Angebot gilt nicht mehr.');
  if (a.art === 'rueck') { const x = b.andere.find(y => y.name === a.von); if (!x) throw new Error('Dieses Angebot gilt nicht mehr.'); bezahle(w, a.preis, `Anteile an ${v.name}`); b.gezahlt += a.preis; b.angebote = b.angebote.filter(y => y !== a); schiebe(b, x, x.anteil); return; }
  if (gehtNicht(w)) throw new Error('Heute ist noch ein Spiel. Danach kannst du verkaufen.');
  const s = gibAb(w, a.preis, 'Verein verkauft'); uebergib(w, v, a.von);
  nachricht(w, `Du hast ${v.name} verkauft`, `${a.von} zahlt ${zeigeGeld(a.preis)}, nach Steuern bekommst du ${zeigeGeld(s)}. Du kannst jetzt einen anderen Verein kaufen oder im Sommer einen neuen gründen.`, true, BERATER);
}
export function lehneAngebotAb(w: Welt, id: number) { const [b] = meiner(w), a = b.angebote.find(x => x.id === id); if (a) { b.angebote = b.angebote.filter(x => x !== a); if (a.art === 'rueck') verkaufeWeiter(w, b, a.von); } }
/** Beendet den Besitz und zahlt den Erlös aus. */
function gibAb(w: Welt, preis: number, grund: string) {
  const b = w.besitz!, v = w.vereine[w.verein], s = b.stationen.at(-1)!; s.gezahlt = b.gezahlt; const netto = preis > 0 ? zahleAus(w, preis, 1, `Verkauf von ${v.name}`) : 0; s.bis = w.datum; s.erloes = netto; s.grund = grund; verlasse(w, grund); w.jobs = []; Object.assign(b, leer()); for (const k of ['boerse', 'ziel', 'sucht', 'rettung', 'entnahme', 'runde'] as const) delete b[k]; return netto;
}
/** Der neue Eigentümer trägt den Verein weiter wie andere Geldgeber der Spielwelt. */
function uebergib(w: Welt, v: Verein, name: string) { v.weg!.investor = { name, art: 'fonds', seit: w.saison, kraft: Math.round(v.einnahmen * 1.15), geduld: 4 }; trageEin(w, 'investor', v.id, `${name} übernimmt ${v.name} von ${w.nutzer}.`, v.niveau >= 72 ? 3 : 2); }
/** Die anderen Eigentümer setzen den Besitzer ab und zahlen ihn aus. */
export function abgesetzt(w: Welt, grund: string) {
  const [b, v] = meiner(w), preis = rundeGeld(vereinswert(w, v) * b.anteil / 100), neuer = [...b.andere].sort((x, y) => y.anteil - x.anteil)[0]?.name ?? geldgeber(w, v, wuerfel(w, 'nachfolger'), 'fonds'), s = gibAb(w, preis, 'Abgesetzt'); if (neuer !== 'Bisherige Eigentümer') uebergib(w, v, neuer);
  nachricht(w, `Du verlierst ${v.name}`, `${grund} Die anderen Eigentümer übernehmen deine Anteile und zahlen dir nach Steuern ${zeigeGeld(s)}.`, true, BERATER);
}
function verkaufeWeiter(w: Welt, b: Besitz, name: string) { const x = b.andere.find(y => y.name === name), v = w.vereine[w.verein]; if (!x) return; x.name = geldgeber(w, v, wuerfel(w, `weiter/${name}`), 'fonds'); x.seit = w.datum; nachricht(w, `${x.name} übernimmt Anteile`, `${name} hat seine ${prozent(x.anteil)} an ${x.name} verkauft.`, false, 'Geschäftsführung'); }

/* ---------- Ablauf ---------- */
/** Jeden Montag: Fristen, Kurse und Vereine, die einen Käufer suchen */
export function besitzwoche(w: Welt) {
  const b = w.besitz; if (!b) return; if (!w.verein) return; const v = w.vereine[w.verein];
  for (const a of b.angebote.filter(a => a.frist < w.datum)) { b.angebote = b.angebote.filter(x => x !== a); if (a.art === 'rueck') verkaufeWeiter(w, b, a.von); }
  if (b.rettung && b.rettung.bis <= w.datum) { const neu = geldgeber(w, v, wuerfel(w, 'insolvenz'), 'goenner'); gibAb(w, 0, 'Insolvenz'); uebergib(w, v, neu); nachricht(w, `Du verlierst ${v.name}`, `Das Geld für den Neuanfang fehlt. Die Gläubiger geben den Verein an ${neu}, deine Anteile sind wertlos.`, true, BERATER); return; }
  if (b.boerse) boersenwoche(w, b, v); pruefeLangziel(w, b, v, false);
  const z = wuerfel(w, 'kaeufer'); if (b.angebote.some(a => a.art === 'ganz') || b.rettung || !z.chance(b.sucht ? 0.16 : 0.006)) return;
  const von = geldgeber(w, v, z, z.chance(0.5) ? 'fonds' : 'konzern'), preis = rundeGeld(vereinswert(w, v) * b.anteil / 100 * (b.sucht ? 0.88 + z.next() * 0.22 : 1.15 + z.next() * 0.35)); b.angebote.push({ id: w.zaehler++, art: 'ganz', von, anteil: b.anteil, preis, frist: plusTage(w.datum, 21) });
  nachricht(w, `${von} will den Verein kaufen`, `Für deine ${prozent(b.anteil)} bietet der Investor ${zeigeGeld(preis)}. Das Angebot gilt bis ${zeige(plusTage(w.datum, 21))}. Du findest es unter „Mein Verein und Anteile“.`, true, BERATER);
}
/** Am Monatsersten: Erträge aus dem übrigen Vermögen, Aufkäufer an der Börse, Folgen von fehlendem Rückhalt */
export function besitzmonat(w: Welt) {
  const b = w.besitz; if (!b) return; const p = ergaenzePrivat(w); bucheprivat(w, Math.round(p.konto * 0.02 / 12), 'Erträge aus Vermögen');
  if (!w.verein) { const l = zumVerkauf(w).filter(v => kaufpreis(w, v, 51) <= p.konto), z = wuerfel(w, 'markt'), wahl = [...new Set(Array.from({ length: 3 }, () => l.length ? z.aus(l) : null))].filter(x => !!x); nachricht(w, 'Diese Vereine suchen einen Käufer', wahl.length ? `${wahl.map(v => v.name).join(', ')}. Preise und Zustand siehst du unter „Verein kaufen“.` : 'Zurzeit passt kein Verein zu deinem Vermögen. Ich suche weiter.', true, BERATER); return; }
  const v = w.vereine[w.verein]; if (b.rettung && plusTage(b.rettung.bis, -40) > w.datum) return;
  if (!b.mitglieder && w.vorstand!.vertrauen < 30) { buche(v, 'sponsoren', -v.einnahmen * 0.02 / 12); stimme(w, v.id, -1); }
  if (b.boerse) uebernahmemonat(w, b, v);
}
/** Meldet die Folgen einer Insolvenz, sobald sie eingetreten ist. */
export function besitztag(w: Welt) { const r = w.besitz?.rettung; if (r && w.verein && r.bis === plusTage(w.datum, 45)) nachricht(w, 'Deine Anteile sind in Gefahr', `Nach der Insolvenz verlangen die Gläubiger bis zum ${zeige(r.bis)} ${zeigeGeld(r.betrag)} neues Geld von dir. Ohne diese Einlage verlierst du den Verein.`, true, 'Geschäftsführung'); }
const zumVerkauf = (w: Welt) => w.ligen.filter(l => l.art !== 'u21').flatMap(l => l.vereine).map(id => w.vereine[id]).filter(v => v.weg && v.finanzen && !v.hauptverein && verkaufsbereit(w, v));
/** Am 1. Juli, nach dem Urteil über die Saison: Ziele, Mitgesellschafter und die Bilanz für den Besitzer */
export function besitzjahr(w: Welt, platz: number, ziel: number) {
  const b = w.besitz; if (!b || !w.verein) return; const v = w.vereine[w.verein], z = wuerfel(w, 'gesellschafter'); pruefeLangziel(w, b, v, true); const schlecht = platz > ziel;
  for (const x of b.andere.filter(x => x.art === 'investor')) if (schlecht && z.chance(0.35) && !b.angebote.some(a => a.von === x.name)) { const preis = rundeGeld(vereinswert(w, v) * x.anteil / 100 * 0.9); b.angebote.push({ id: w.zaehler++, art: 'rueck', von: x.name, anteil: x.anteil, preis, frist: plusTage(w.datum, 60) }); nachricht(w, `${x.name} will aussteigen`, `Die Ergebnisse haben nicht überzeugt. Du kannst die ${prozent(x.anteil)} bis ${zeige(plusTage(w.datum, 60))} für ${zeigeGeld(preis)} übernehmen, sonst gehen sie an einen anderen Investor.`, true, 'Geschäftsführung'); }
}
/** Kurze Übersicht eines Vereins für die Kaufliste */
export function kaufkarte(w: Welt, v: Verein) { const m = mitglieder(w, v.id), b = verkaufsbereit(w, v); return { id: v.id, bereit: b, lage: v.weg?.umbau ? 'umbau' as const : v.finanzen!.notlage || v.finanzen!.schulden > v.einnahmen * 0.3 ? 'schulden' as const : 'gesund' as const, wert: vereinswert(w, v), einnahmen: v.einnahmen, schulden: v.finanzen!.schulden, staerke: Math.round(niveau(w, v.id)), kader: kaderwert(w, v.id), mitglieder: m, pakete: PAKETE[m ? 'mitglieder' : 'frei'].map(a => ({ anteil: a, preis: kaufpreis(w, v, a, b), kredit: kaufkredit(w, v, kaufpreis(w, v, a, b)) })), gruendung: gruendungshindernis(w, v.id), gruendungspreis: kaufpreis(w, v, m ? HOECHSTENS : 100, b) + GRUENDUNG, hindernis: kaufhindernis(w, v.id) }; }
export const kaufliste = (w: Welt, liga: string, nurBereite: boolean) => (w.ligen.find(l => l.id === liga)?.vereine ?? []).map(id => w.vereine[id]).filter(v => v.weg && v.finanzen && !v.hauptverein && (!nurBereite || verkaufsbereit(w, v)));
