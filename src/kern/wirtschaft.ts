/**
 * Regeln des Geldes: Fernsehgeld nach Verteilschlüssel, Ligastärke, Trikotverkäufe, Kaderkosten, Lizenz und Insolvenz.
 * Belegt sind: Schlüssel der DFL (50 % gleich, 43 % Leistung, 7 % Nachwuchs und Interesse), 70 % Kaderkosten bei der UEFA, 85 % und 115 % in der Premier League
 * (sechs Punkte und einer mehr je 6,5 Mio. Pfund), neun Punkte bei Insolvenz in Deutschland und in der Premier League, zwölf in den Ligen darunter, 15 in Schottland.
 * Alles andere ist gewählt: die Höhe der Geldbußen in Europa, die Abzüge der übrigen Länder, die Lizenzprüfung im März und die Trikotzahlen.
 */
import { kader } from './aufstellung.ts';
import { plusTage, zeige } from './datum.ts';
import { buche, jahresgehalt, kreditrahmen } from './finanzen.ts';
import { zeigeGeld } from './markt.ts';
import { geschuetzt } from './schutz.ts';
import { staerke } from './staerke.ts';
import type { Buch, Liga, Spieler, TabellenZeile, Verein, Welt } from './typen.ts';
import { krise } from './vereinswelt.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), GAST = 'gast', mio = (n: number) => Math.round(n / 1e5) * 1e5;
const prozent = (x: number) => `${Math.round(x * 100)} %`;
const landVon = (w: Welt, v: Verein) => w.ligen.find(l => l.id === v.liga)?.land ?? v.land ?? '';

/* ---------- Fernsehgeld und Ligastärke ---------- */
/** Anteile am Topf einer Liga: gleich für alle, nach Tabellenplatz, nach Größe der Anhängerschaft */
export const schluessel = (land: string): [number, number, number] => land === 'GER' ? [0.5, 0.43, 0.07] : [0.5, 0.25, 0.25];
/** Anteil des Fernsehens an den festen Einnahmen */
const TV = 0.55, TRIKOT = 0.2;
const fest = (v: Verein) => v.einnahmen * (1 - v.finanzen!.anteil);
export const ligafaktor = (w: Welt, l: Liga) => w.wirtschaft?.laender[l.land]?.faktor ?? 1;

/**
 * Verteilt das Fernsehgeld einer Liga für ein Jahr. `reihe` ist die Rangfolge, nach der gezahlt wird. `soll` ist das Geld, das der Haushalt schon enthält:
 * Wer besser abschneidet, als sein Haushalt erwarten lässt, bekommt mehr, wer enttäuscht, weniger. Im Ganzen bleibt es gleich, außer die Ligastärke ändert sich.
 */
export function verteile(w: Welt, l: Liga, reihe: string[]) {
  const da = reihe.filter(id => w.vereine[id]?.finanzen), n = da.length; if (!n) return; const [gleich, leistung, groesse] = schluessel(l.land), topf = da.reduce((s, id) => s + fest(w.vereine[id]) * TV, 0);
  const fans = da.reduce((s, id) => s + w.vereine[id].finanzen!.nachfrage, 0) || 1, je = n * (n + 1) / 2, geld = (id: string, i: number) => topf * (gleich / n + leistung * (n - i) / je + groesse * w.vereine[id].finanzen!.nachfrage / fans);
  const haushalt = [...da].sort((a, b) => w.vereine[b].einnahmen - w.vereine[a].einnahmen || a.localeCompare(b)), f = ligafaktor(w, l);
  da.forEach((id, i) => { const x = w.vereine[id].finanzen!, e = haushalt.indexOf(id); x.tv = { soll: Math.round(geld(id, e)), ist: Math.round(geld(id, i) * f), platz: i + 1, erwartet: e + 1, stufe: Math.round(topf * leistung / je) }; });
}
/** Zu Beginn einer Saison: Absteiger stehen in der Rangfolge vorn, Aufsteiger hinten. Ohne Tabelle entscheidet der Haushalt. */
export function verteileAlle(w: Welt, tabellen?: Record<string, TabellenZeile[]>) {
  const rang = new Map<string, number>(); if (tabellen) for (const l of w.ligen) tabellen[l.id]?.forEach((z, i) => rang.set(z.verein, l.stufe * 1000 + i));
  for (const l of w.ligen) verteile(w, l, [...l.vereine].sort((a, b) => (rang.get(a) ?? 1e6) - (rang.get(b) ?? 1e6) || w.vereine[b].einnahmen - w.vereine[a].einnahmen || a.localeCompare(b)));
}
/** Was ein Verein im Monat bekommt: Fernsehgeld, Sponsoren und Trikots. Wer neu dazukommt, hat noch keinen Platz in der Verteilung. */
export function festeEinnahmen(w: Welt, v: Verein): { tv: number; sponsoren: number; trikots: number } {
  if (v.liga === GAST) return { tv: fest(v) * 0.3 / 12, sponsoren: fest(v) * 0.7 / 12, trikots: 0 };
  const x = v.finanzen!; if (!x.tv) verteileAlle(w); const t = x.tv ??= { soll: Math.round(fest(v) * TV), ist: Math.round(fest(v) * TV), platz: 0, erwartet: 0, stufe: 0 }, soll = Math.min(t.soll, fest(v) * 0.85), rest = fest(v) - soll;
  return { tv: Math.max(0, soll + t.ist - t.soll) / 12, sponsoren: rest * (1 - TRIKOT) / 12, trikots: rest * TRIKOT * zugfaktor(w, v) / 12 };
}
/** Punkte wie in der Fünfjahreswertung: zwei je Sieg, einer je Unentschieden, geteilt durch die Teilnehmer des Landes. Danach wächst oder schrumpft das Fernsehgeld. */
export function ligastaerke(w: Welt) {
  const summe: Record<string, number> = {}, wer: Record<string, Set<string>> = {};
  for (const s of w.spiele) if (s.erg && /^pokal-(cl|el|ecl)$/.test(s.liga)) for (const [id, d] of [[s.h, s.erg[0] - s.erg[1]], [s.a, s.erg[1] - s.erg[0]]] as const) { const land = landVon(w, w.vereine[id]); (wer[land] ??= new Set()).add(id); summe[land] = (summe[land] ?? 0) + (d > 0 ? 2 : d ? 0 : 1); }
  const alle = (w.wirtschaft ??= { laender: {} }).laender, jetzt = Object.keys(wer).filter(l => l && w.ligen.some(x => x.land === l)); if (!jetzt.length) return;
  for (const land of jetzt) {
    const p = Math.round(summe[land] / wer[land].size * 100) / 100, x = alle[land] ??= { punkte: [], faktor: 1 }, schnitt = x.punkte.length ? x.punkte.reduce((a, b) => a + b, 0) / x.punkte.length : p;
    x.faktor = klemme(x.faktor * (1 + klemme((p - schnitt) / Math.max(4, schnitt), -1, 1) * 0.05), 0.8, 1.25); x.punkte = [...x.punkte, p].slice(-5);
  }
  // Europa gibt im Ganzen nicht mehr aus: Was eine Liga gewinnt, fehlt den anderen.
  const mittel = jetzt.reduce((s, l) => s + alle[l].faktor, 0) / jetzt.length; for (const l of jetzt) alle[l].faktor = Math.round(klemme(alle[l].faktor / mittel, 0.8, 1.25) * 1000) / 1000;
}

/* ---------- Trikots ---------- */
/** Wie gern Fans das Trikot eines Spielers kaufen. Stars ziehen weit mehr als der Durchschnitt, Neuzugänge und Torjäger etwas mehr. */
export const zugkraft = (w: Welt, s: Spieler) => Math.exp((staerke(s) - 70) * 0.11) * (s.seit && s.seit > w.datum.slice(0, 4) + '-00' ? 1.25 : 1) * (1 + Math.min(20, s.stat.tore) * 0.02);
const zug = (w: Welt, v: Verein) => kader(w, v.id).reduce((n, s) => n + zugkraft(w, s), 0);
/** Verkauf gegenüber dem, was der Verein von seinem Kader gewohnt ist */
function zugfaktor(w: Welt, v: Verein) { const x = v.finanzen!, n = zug(w, v); x.zug ??= Math.max(1e-6, n); return klemme(n / x.zug, 0.6, 1.8); }
/** Gewinn des Vereins je Trikot, geschätzt */
const JE_TRIKOT = 20;
/** Meistverkaufte Trikots im Jahr. Minderjährige werden nicht einzeln genannt. */
export function trikotverkauf(w: Welt, v: Verein) {
  const jahr = festeEinnahmen(w, v).trikots * 12, alle = zug(w, v) || 1; return { jahr, faktor: zugfaktor(w, v), liste: kader(w, v.id).filter(s => !geschuetzt(w, s)).map(s => ({ s, stueck: Math.round(jahr / JE_TRIKOT * zugkraft(w, s) / alle) })).sort((a, b) => b.stueck - a.stueck).slice(0, 5) };
}

/* ---------- Kaderkosten ---------- */
export const GRENZE = { uefa: 0.7, england: 0.85, englandRot: 1.15 }, SCHWER = 0.9;
const einnahmen = (b: Buch) => b.tv + b.sponsoren + (b.trikots ?? 0) + b.spieltag + b.praemien, personal = (b: Buch) => -(b.gehaelter + b.handgeld + (b.provision ?? 0));
const mittel = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** Kosten für Gehälter, Berater und Ablösen im Verhältnis zu den Einnahmen. Ablösen werden mit Verkäufen verrechnet und zählen im Schnitt der letzten drei Jahre, weil sie sich auf die Verträge verteilen. */
export function kaderkosten(w: Welt, v: Verein, fertig = false) {
  const x = v.finanzen!, b = x.buch, alt = x.jahre ?? []; let e: number, p: number;
  if (fertig) { e = einnahmen(b); p = personal(b); } else { const vor = x.vorjahr && x.jahre?.length ? einnahmen(x.vorjahr) : 0; e = Math.max(vor || v.einnahmen, einnahmen(b)); p = jahresgehalt(w, v.id) - b.handgeld - (b.provision ?? 0); }
  const netto = mittel([...alt.map(j => j[0] - j[1]), -b.kaeufe - b.verkaeufe]), kosten = p + Math.max(0, netto), basis = Math.max(1, e + Math.max(0, -netto)); return { kosten, basis, quote: kosten / basis };
}
const europaeisch = (w: Welt) => new Set((w.pokale ?? []).filter(p => ['cl', 'el', 'ecl'].includes(p.id)).flatMap(p => p.teilnehmer));
export const spieltEuropa = (w: Welt, id: string) => europaeisch(w).has(id);
/** Welche Grenze für den Verein gilt. null: nur die nationale Lizenzprüfung. */
export const grenzeFuer = (w: Welt, v: Verein, europa = spieltEuropa(w, v.id)) => europa ? GRENZE.uefa : v.liga === 'en1' ? GRENZE.england : null;

/** Am 30. Juni, bevor das Jahr abgeschlossen wird: Prüfung der Kaderkosten. Die erste Prüfung einer Karriere bleibt ohne Strafe. */
export function pruefeKaderkosten(w: Welt, ligaVorher: Map<string, string>) {
  const europa = europaeisch(w);
  for (const v of Object.values(w.vereine)) {
    const x = v.finanzen; if (!x || v.liga === GAST) continue; const mein = v.id === w.verein, k = kaderkosten(w, v, true), erste = !x.jahre?.length, eu = europa.has(v.id), en = ligaVorher.get(v.id) === 'en1';
    x.jahre = [...(x.jahre ?? []), [-x.buch.kaeufe, x.buch.verkaeufe] as [number, number]].slice(-2); delete x.urteil; if (!eu && !en) continue;
    const grenze = eu ? GRENZE.uefa : GRENZE.england; if (k.quote <= grenze) continue; const zuviel = k.kosten - grenze * k.basis, text: string[] = []; let busse = 0;
    if (!mein || w.modus === 'trainer') v.lohnrahmen = Math.round(v.lohnrahmen * 0.96);
    if (erste) { if (mein) nachricht(w, 'Die Kaderkosten sind zu hoch', `Wir haben ${prozent(k.quote)} unserer Einnahmen für den Kader ausgegeben, erlaubt sind ${prozent(grenze)}. In diesem Jahr bleibt es bei einer Verwarnung. Nächsten Sommer drohen Geldbußen.`, true, 'Geschäftsführung'); continue; }
    if (eu) { busse = zuviel * 0.2; if (k.quote > SCHWER) { x.sperre = `${w.saison + 1}-12-31`; text.push(`Bis ${zeige(x.sperre)} dürfen wir keine Spieler mit laufendem Vertrag verpflichten.`); } }
    else { busse = zuviel * (k.quote - grenze); if (k.quote > GRENZE.englandRot) { const n = Math.min(12, 6 + Math.floor((k.kosten - GRENZE.englandRot * k.basis) / 7.5e6)); merkeVor(v, n, 'zu hohe Kaderkosten'); text.push(`In der nächsten Saison werden ${n} Punkte abgezogen.`); } }
    busse = mio(Math.min(busse, v.einnahmen * 0.08)); if (busse) buche(v, 'strafen', -busse); x.urteil = { saison: w.saison, quote: Math.round(k.quote * 1000) / 1000, grenze, busse };
    if (mein) nachricht(w, 'Strafe wegen zu hoher Kaderkosten', `Wir haben ${prozent(k.quote)} unserer Einnahmen für den Kader ausgegeben, erlaubt sind ${prozent(grenze)}. Die Geldbuße beträgt ${zeigeGeld(busse)}. ${text.join(' ')}`.trim(), true, eu ? 'Europäischer Verband' : 'Liga');
    else if (busse >= 5e6 && v.liga === meineLiga(w).id) nachricht(w, `${vereinsName(w, v.id)} muss Strafe zahlen`, `Wegen zu hoher Kaderkosten zahlt der Verein ${zeigeGeld(busse)}.`, false, 'Liga');
  }
}

/* ---------- Punktabzug ---------- */
/** Ab April wirkt ein Abzug erst in der nächsten Saison, sonst entschiede er den Abstieg kurz vor Schluss. */
export function strafe(w: Welt, v: Verein, punkte: number, grund: string) {
  if (['04', '05', '06'].includes(w.datum.slice(5, 7))) { merkeVor(v, punkte, grund); return; }
  const l = w.ligen.find(x => x.id === v.liga); if (!l || l.art === 'u21') return; (l.strafen ??= {})[v.id] = (l.strafen[v.id] ?? 0) + punkte;
  if (v.id === w.verein || l.id === meineLiga(w).id) nachricht(w, v.id === w.verein ? `Uns werden ${punkte} Punkte abgezogen` : `${punkte} Punkte Abzug für ${vereinsName(w, v.id)}`, `Grund: ${grund}. Der Abzug gilt in dieser Saison und steht in der Tabelle.`, v.id === w.verein, 'Liga');
}
function merkeVor(v: Verein, punkte: number, grund: string) { const x = v.finanzen!; x.vorgemerkt = { punkte: Math.min(15, (x.vorgemerkt?.punkte ?? 0) + punkte), grund }; }
/** Zum Beginn der neuen Saison: alte Abzüge fallen weg, vorgemerkte gelten jetzt. Das Fernsehgeld wird neu verteilt. */
export function wirtschaftsstart(w: Welt, tabellen: Record<string, TabellenZeile[]>) {
  for (const l of w.ligen) delete l.strafen; verteileAlle(w, tabellen);
  for (const v of Object.values(w.vereine)) { const x = v.finanzen; if (!x) continue; if (x.zug !== undefined && v.liga !== GAST) x.zug = x.zug * 0.6 + zug(w, v) * 0.4; delete x.lizenz; if (x.sperre && x.sperre < w.datum) delete x.sperre; const s = x.vorgemerkt; if (s) { delete x.vorgemerkt; strafe(w, v, s.punkte, s.grund); } }
}
export const gesperrt = (w: Welt, id: string) => { const b = w.vereine[id]?.finanzen?.sperre; return b && b >= w.datum ? b : null; };

/* ---------- Lizenz ---------- */
/** Geld, das am 30. Juni voraussichtlich übrig ist, mit Rücklage und freiem Kredit */
export function reichweite(w: Welt, v: Verein) {
  const x = v.finanzen!, monat = +w.datum.slice(5, 7), rest = monat > 6 ? 18 - monat : 6 - monat, m = festeEinnahmen(w, v), heim = w.spiele.filter(s => s.h === v.id && !s.erg && s.liga === v.liga).length;
  const spieltag = x.basis * Math.min(1.1, x.nachfrage / Math.max(1, x.basis)) * heim * v.einnahmen * x.anteil / Math.max(1, x.basis * Math.max(1, w.spiele.filter(s => s.h === v.id && s.liga === v.liga).length));
  return Math.round(v.konto + x.ruecklage + kreditrahmen(v) + rest * (m.tv + m.sponsoren + m.trikots - jahresgehalt(w, v.id) / 12) + spieltag);
}
/** Am 1. März: Die Liga prüft, ob das Geld bis zum Saisonende reicht. Wer durchfällt, kann bis zum 1. Juni nachbessern. */
export function lizenztag(w: Welt) {
  const tag = w.datum.slice(5); if (tag !== '03-01' && tag !== '06-01') return;
  for (const l of w.ligen) if (l.art !== 'u21') for (const id of l.vereine) {
    const v = w.vereine[id], x = v.finanzen; if (!x || v.hauptverein) continue; const mein = id === w.verein;
    if (tag === '06-01') {
      if (x.lizenz?.stand !== 'bedingung') continue; const r = reichweite(w, v); if (r >= 0) { x.lizenz = { stand: 'auflagen', luecke: 0 }; if (mein) nachricht(w, 'Wir bekommen die Lizenz', 'Die Lücke ist geschlossen. Es gelten Auflagen: Der Gehaltsrahmen darf in dieser Saison nicht mehr steigen.', true, 'Liga'); continue; }
      x.lizenz = { stand: 'verstoss', luecke: -r }; x.sperre = `${w.saison + 1}-12-31`; merkeVor(v, 3, 'Verstoß gegen die Lizenzauflagen'); if (mein) nachricht(w, 'Lizenz nur mit Strafe', `Uns fehlen noch ${zeigeGeld(-r)}. Wir dürfen weiterspielen, starten aber mit drei Punkten Abzug. Bis ${zeige(x.sperre)} dürfen wir keine Spieler mit laufendem Vertrag verpflichten.`, true, 'Liga'); continue;
    }
    const r = reichweite(w, v); x.lizenz = r < 0 ? { stand: 'bedingung', luecke: -r } : r < v.einnahmen * 0.1 || v.weg?.umbau || x.schulden > v.einnahmen * 0.35 ? { stand: 'auflagen', luecke: 0 } : { stand: 'ohne', luecke: 0 };
    if (mein) nachricht(w, r < 0 ? 'Die Lizenz ist in Gefahr' : 'Die Lizenz ist erteilt', r < 0 ? `Bis zum Saisonende fehlen uns voraussichtlich ${zeigeGeld(-r)}. Bis zum 1. Juni müssen wir die Lücke schließen, sonst drohen drei Punkte Abzug und eine Transfersperre. Spielerverkäufe, geringere Gehälter oder neue Sponsoren helfen.` : x.lizenz.stand === 'auflagen' ? 'Wir bekommen die Lizenz mit Auflagen, weil Reserven fehlen, die Schulden hoch sind oder der Umbau noch läuft. Der Gehaltsrahmen darf in dieser Saison nicht mehr steigen.' : 'Die Liga hat unsere Zahlen geprüft und keine Auflagen gemacht.', r < 0, 'Liga');
  }
}
/** Der Gehaltsrahmen ist eingefroren, solange Auflagen gelten. */
export const unterAuflagen = (v: Verein) => !!v.finanzen?.lizenz && v.finanzen.lizenz.stand !== 'ohne';

/* ---------- Insolvenz ---------- */
export const insolvenzpunkte = (l: Liga) => l.land === 'ENG' ? (l.stufe === 1 ? 9 : 12) : l.land === 'SCO' ? 15 : 9;
/**
 * Am Monatsersten, wenn Konto, Rücklage und Kredit aufgebraucht sind: Der erste Monat ist eine Warnung. Fehlt danach immer noch ein Zehntel der Jahreseinnahmen
 * oder hält die Lücke länger als drei Monate an, meldet der Verein Insolvenz an.
 */
export function zahlungsunfaehig(w: Welt, v: Verein) {
  const x = v.finanzen!, n = x.offen = (x.offen ?? 0) + 1, l = w.ligen.find(y => y.id === v.liga); if (!l || l.art === 'u21' || !v.weg) return;
  if (n < 2 || (-v.konto < v.einnahmen * 0.1 && n < 4)) { if (v.id === w.verein) nachricht(w, 'Uns droht die Insolvenz', `Wir können unsere Rechnungen nicht mehr bezahlen, es fehlen ${zeigeGeld(-v.konto)}. Hält das an, müssen wir beim nächsten Monatsabschluss Insolvenz anmelden. Das kostet ${insolvenzpunkte(l)} Punkte.`, true, 'Geschäftsführung'); return; }
  insolvenz(w, v);
}
export function insolvenz(w: Welt, v: Verein) {
  const x = v.finanzen!, l = w.ligen.find(y => y.id === v.liga)!, p = insolvenzpunkte(l); delete x.offen; if (v.konto < 0) v.konto = 0; x.schulden = Math.round(x.schulden * 0.4); if (x.schulden) x.kredit = x.schulden; else delete x.kredit;
  krise(w, v, new Zufall(streuwert(`${w.saat}/${w.datum}/${v.id}/insolvenz`)), `${v.name} ist zahlungsunfähig und hat Insolvenz angemeldet. Dafür werden ${p} Punkte abgezogen.`); strafe(w, v, p, 'Insolvenz');
  // Bei einer Insolvenz verlieren die Eigentümer ihre Anteile, wenn sie kein neues Geld bringen.
  if (w.besitz && v.id === w.verein) w.besitz.rettung = { betrag: mio(Math.max(2e5, v.einnahmen * 0.1)), bis: plusTage(w.datum, 45) };
}
