/**
 * Transfermarkt: Marktwerte, Gehälter, Verhandlungen und das Handeln der KI-Vereine.
 * Alle Geldbeträge in Euro. Startwerte sind Schätzungen, weil es keine verlässlichen freien Daten gibt.
 * Wechsel werden nur zum 1. Januar und 1. Juli wirksam, vereinbart werden dürfen sie jederzeit vorher.
 */
import { medienthema } from './medien.ts';
import { merkeLaufbahn } from './geschichte.ts';
import { kader, kaderstaerke, mitKaderspeicher, rangImKader, wechsleImSpeicher } from './aufstellung.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { charakter } from './charakter.ts';
import { buche, monatsbuchung } from './finanzen.ts';
import { FORMATIONEN } from './formationen.ts';
import { naechsterWechseltermin, saisonEnde, vorvertragErlaubt } from './regeln.ts';
import { brauchtFreigabe, legeVor } from './aemter.ts';
import { einfluss } from './stab.ts';
import { staerkeText } from './scouting.ts';
import { staerke, staerkeAuf } from './staerke.ts';
import type { Angebot, Pos, Spieler, Verbindung, Verein, Wechsel, Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import { istU21, zuAltFuerU21 } from './u21.ts';
import { partner } from './zweite.ts';
import { Zufall } from './zufall.ts';
import { absage, ansehen, anspruch, spaeteJahre, TOP, treuerabatt, verbindung, WARUM } from './lebenslauf.ts';
import { verabschiede } from './ehemalige.ts';
import { vergiss } from './taktiken.ts';
import { ergaenzeWerte, istWerttag, kaderwert, kurve, marktwert, runde, vertragsaufschlag, werttag } from './marktwert.ts';
export { marktwert } from './marktwert.ts';
import { haltung } from './vereinswelt.ts';
import { binIch } from './trainerteam.ts';
import { gesperrt } from './wirtschaft.ts';
import { ergaenzeKlauseln, klauselfaktor, klauselPflicht, klauselwahl, MAX_ANTEIL, nachlass, neueBeteiligung, neueKlausel, provision, zahleBeteiligung } from './klauseln.ts';
import { kauflust, linie, passung, hoechstens, reichtumsaufschlag, rueckhalt, unverkaeuflich } from './transferstrategie.ts';

const STAMM = 17;
export const MIN_KADER = 20, MAX_KADER = 36, MAX_WUENSCHE = 3, VERSUCHE = 3;
const MIO = 1e6;

const ETAT_ENG = 2.2;
const LOHN = [[55, 0.12], [60, 0.25], [65, 0.5], [70, 1], [75, 2.2], [80, 4.8], [85, 10], [90, 18], [96, 26]] as const;

/** Übliches Jahresgehalt für die Stärke. */
export const ueblichesGehalt = (s: Spieler) => runde(kurve(LOHN, staerke(s)) * MIO);
/** Ergänzt Geldwerte bei neuen Karrieren und bei Spielständen aus früheren Versionen. */
export function ergaenzeMarkt(w: Welt) {
  w.wechsel ??= []; w.angebote ??= []; w.wuensche ??= []; w.gespraeche ??= {};
  for (const s of Object.values(w.spieler)) { s.gehalt ??= ueblichesGehalt(s); s.liste ??= false; s.zufrieden ??= 70; }
  ergaenzeWerte(w);
  for (const v of Object.values(w.vereine)) {
    if (v.konto !== undefined) continue;
    // In der Premier League steht viel mehr Geld für Transfers bereit: im Sommer 2026 über 3 Mrd. Euro, in Bundesliga und LaLiga je rund 0,7 Mrd.
    const l = w.ligen.find(x => x.id === v.liga), lohn = gehaltssumme(w, v.id), etat = runde((l?.land === 'ENG' && l.stufe === 1 ? ETAT_ENG : 1) * kurve([[60, 1], [68, 3], [72, 9], [76, 22], [80, 45], [86, 95]], v.niveau) * MIO);
    v.konto = etat; v.einnahmen = lohn + etat; v.lohnrahmen = runde(lohn * (l?.land === 'ENG' && l.stufe === 1 ? 1.28 : 1.12));
  }
  ergaenzeKlauseln(w);
}
export const gehaltssumme = (w: Welt, v: string) => kader(w, v).reduce((s, x) => s + x.gehalt, 0);
/** Löhne inklusive bereits vereinbarter Zu- und Abgänge. */
export function geplanterLohn(w: Welt, v: string) {
  const o = wechselListe(w); let r = gehaltssumme(w, v); for (const x of o.zu.get(v) ?? []) r += x.gehalt;
  for (const s of kader(w, v)) { const x = o.offen.get(s.id); if (x && x.von === v && x.nach !== v) r -= s.gehalt; } return r;
}
export const offen = (w: Welt) => w.wechsel.filter(x => !x.vollzogen);
/** Verzeichnis der Wechsel je Spieler und Verein. Neue und vollzogene Wechsel führt es nach. Ändert sich die Liste auf anderem Weg, wird es neu gebaut. `zu`: offene Zugänge je Verein */
let verzeichnis: { liste: Wechsel[]; laenge: number; offen: Map<string, Wechsel>; zu: Map<string, Wechsel[]>; letzter: Map<string, string>; stamm: Map<string, number>; saison: number } | null = null;
function wechselListe(w: Welt) {
  if (verzeichnis?.liste === w.wechsel && verzeichnis.laenge === w.wechsel.length && verzeichnis.saison === w.saison) return verzeichnis;
  const v = { liste: w.wechsel, laenge: w.wechsel.length, offen: new Map<string, Wechsel>(), zu: new Map<string, Wechsel[]>(), letzter: new Map<string, string>(), stamm: new Map<string, number>(), saison: w.saison };
  for (const x of w.wechsel) {
    if (x.stamm && x.von && x.vereinbart >= `${w.saison}-07-01`) v.stamm.set(x.von, (v.stamm.get(x.von) ?? 0) + 1);
    if (!x.vollzogen) { if (!v.offen.has(x.spieler)) v.offen.set(x.spieler, x); const l = v.zu.get(x.nach); if (l) l.push(x); else v.zu.set(x.nach, [x]); }
    else if (!x.leihe && x.termin > (v.letzter.get(x.spieler) ?? '')) v.letzter.set(x.spieler, x.termin);
  }
  return verzeichnis = v;
}
/** Trägt einen neuen Wechsel vorn in die Liste ein, ohne das Verzeichnis neu zu bauen. */
function trageEin(w: Welt, x: Wechsel) {
  const v = wechselListe(w); w.wechsel.unshift(x); v.laenge++; v.offen.set(x.spieler, x); const l = v.zu.get(x.nach); if (l) l.unshift(x); else v.zu.set(x.nach, [x]);
  if (x.stamm && x.von && x.vereinbart >= `${w.saison}-07-01`) v.stamm.set(x.von, (v.stamm.get(x.von) ?? 0) + 1);
}
function hakeAb(w: Welt, x: Wechsel) {
  const v = wechselListe(w); x.vollzogen = true; if (v.offen.get(x.spieler) !== x) { verzeichnis = null; return; }
  v.offen.delete(x.spieler); const l = v.zu.get(x.nach)!; l.splice(l.indexOf(x), 1); if (!x.leihe && x.termin > (v.letzter.get(x.spieler) ?? '')) v.letzter.set(x.spieler, x.termin);
}
export const vereinbarung = (w: Welt, id: string) => wechselListe(w).offen.get(id) ?? null;
/** Führt der Nutzer die Verhandlungen selbst? Im Trainermodus übernimmt das der Sportdirektor. */
export const selbst = (w: Welt, v: string) => w.modus === 'sportdirektor' && v === w.verein && !w.fuehrung?.delegiert;
/** Vereinsniveau: Mittel der 14 stärksten Spieler. */
export const niveau = (w: Welt, v: string) => kaderstaerke(w, v, 50);
function kuenftig(w: Welt, v: string) { const o = wechselListe(w); let n = o.zu.get(v)?.length ?? 0; for (const s of kader(w, v)) if (o.offen.get(s.id)?.von !== v) n++; return n; }

type Antwort = { ok: boolean; text: string; forderung?: number };
const nein = (text: string): Antwort => ({ ok: false, text });
const geld = (n: number) => n >= MIO ? `${(n / MIO).toLocaleString('de', { maximumFractionDigits: 2 })} Mio. €` : `${Math.round(n / 1000)}.000 €`;
export const zeigeGeld = geld;
export const prozent = (n: number) => `${Math.round(n * 100)} %`;

/** Darf und kann dieser Spieler überhaupt verpflichtet werden? Gibt den Hinderungsgrund zurück. */
export function hindernis(w: Welt, s: Spieler, nach: string): string | null { return binIch(w, s.id) ? `Über seine Zukunft entscheidet ${s.name} selbst.` : wechselhindernis(w, s, nach); }
/** Dieselbe Prüfung auch für den Spieler des Nutzers. Ihn fragt nur spielerkarriere.ts. */
export function wechselhindernis(w: Welt, s: Spieler, nach: string): string | null {
  if (s.verein === nach) return `${s.name} spielt schon bei dir.`;
  if (s.verein && partner(w, nach) === s.verein) return `${s.name} gehört schon zum Verein und kann ohne Transfer zwischen erster und zweiter Mannschaft wechseln.`;
  if (istU21(w, nach) && zuAltFuerU21(w, s)) return `${s.name} ist für die U21 zu alt.`;
  if (vereinbarung(w, s.id)) return `${s.name} hat sich bereits mit ${vereinsName(w, vereinbarung(w, s.id)!.nach)} geeinigt.`;
  if (s.leiheVon || s.leiheAn) return `${s.name} ist derzeit verliehen.`;
  if (s.karriereende) return `${s.name} beendet im Sommer die Karriere.`;
  const sperre = s.verein && !abloesefrei(w, s) ? gesperrt(w, nach) : null; if (sperre) return `Bis ${zeige(sperre)} gilt eine Transfersperre. Erlaubt sind nur ablösefreie Spieler.`;
  if (s.verein && (wechselListe(w).letzter.get(s.id) ?? '') > plusTage(w.datum, -300)) return `${s.name} ist erst vor Kurzem gewechselt und will bleiben.`;
  if (kuenftig(w, nach) >= MAX_KADER) return `Der Kader ist mit ${MAX_KADER} Spielern voll.`;
  return null;
}
/** Wie `hindernis`, aber ohne Begründung und für viele Spieler nacheinander. Was nur am Käufer liegt, wird einmal geprüft. */
function kaufpruefung(w: Welt, nach: string): (s: Spieler) => boolean {
  const zweite = partner(w, nach), u21 = istU21(w, nach), voll = kuenftig(w, nach) >= MAX_KADER, seit = plusTage(w.datum, -300), o = wechselListe(w), sperre = !!gesperrt(w, nach);
  return s => !voll && !(sperre && !abloesefrei(w, s)) && !binIch(w, s.id) && !(s.verein && (s.verein === zweite || s.verein === nach)) && !s.leiheVon && !s.leiheAn && !s.karriereende && !(u21 && zuAltFuerU21(w, s)) && !o.offen.has(s.id) && !(s.verein && (o.letzter.get(s.id) ?? '') > seit);
}
/** Zahlt ein KI-Verein diesen Preis? Kleine Beträge sind ihm nicht so wichtig. */
const zuTeuer = (w: Welt, s: Spieler, p: number, nach: string) => p > 2 * MIO && p > marktwert(w, s) * hoechstens(w, nach, marktwert(w, s));
export const abloesefrei = (w: Welt, s: Spieler) => !s.verein || vorvertragErlaubt(w.datum, s.vertragBis);

/**
 * Was der abgebende Verein verlangt: der Marktwert, dazu die Restlaufzeit, wie sehr er den Spieler braucht, seine Transferlinie und der Reichtum des Käufers `nach`.
 * Eine Ausstiegsklausel ist die Obergrenze. null heißt unverkäuflich.
 */
export function preis(w: Welt, s: Spieler, nach?: string): number | null {
  if (unabkoemmlich(w, s)) return null; const v = s.verein!, rang = rangImKader(w, s), l = linie(w, v);
  const p = runde(marktwert(w, s) * vertragsaufschlag(s, w.datum) * (s.liste ? 0.85 : (rang < 11 ? 1.4 : rang < 18 ? 1.12 : 0.92) * (rang < 18 ? l.halten * rueckhalt(w, v, nach) : 1) * (s.wunsch ? 0.92 : 1) * (unverkaeuflich(w, s, rang) ? 1.6 : 1)) * (nach ? reichtumsaufschlag(w, nach, v) : 1));
  // Kein Verein löst seine Stammelf in einer Saison auf: Nur wenige der besten 17 gehen, in der Regel zwei. Danach hilft nur noch eine Klausel, die in der Nähe des Preises liegt.
  if (rang < STAMM && !s.liste && (wechselListe(w).stamm.get(v) ?? 0) >= (v === w.verein ? 2 : l.stamm)) return s.klausel && s.klausel <= p * 1.25 ? s.klausel : null;
  return s.klausel ? Math.min(p, s.klausel) : p;
}
/** Ohne diesen Spieler könnte der Verein nicht mehr antreten. Dann hilft auch keine Klausel. */
function unabkoemmlich(w: Welt, s: Spieler) { const v = s.verein!; return kuenftig(w, v) <= MIN_KADER || (s.pos === 'TW' && kader(w, v).filter(x => x.pos === 'TW' && !vereinbarung(w, x.id)).length <= 2); }
/** Zahlt dieser Betrag die Ausstiegsklausel? Dann darf der Verein nicht ablehnen. */
export const ziehtKlausel = (s: Spieler, betrag: number) => !!s.klausel && betrag >= s.klausel;
/** Verhandlungen haben eine Grenze: Nach mehreren Absagen ruht das Gespräch zwei Wochen. */
function gespraech(w: Welt, s: Spieler, art: string) {
  const k = `${art}/${s.id}`, g = w.gespraeche[k];
  if (g && g.bis <= w.datum) delete w.gespraeche[k];
  const da = w.gespraeche[k];
  return { zu: !!da && da.n >= VERSUCHE, nein() { const n = (w.gespraeche[k]?.n ?? 0) + 1; w.gespraeche[k] = { n, bis: plusTage(w.datum, 14) }; return n >= VERSUCHE; }, fertig() { delete w.gespraeche[k]; } };
}
/** `weiter`: Anteil, den der abgebende Verein vom Gewinn eines späteren Verkaufs bekommt */
export function bieteVerein(w: Welt, id: string, betrag: number, leihe = false, weiter = 0): Antwort {
  const s = w.spieler[id], v = w.vereine[w.verein], h = hindernis(w, s, v.id), g = gespraech(w, s, 'verein');
  if (h) return nein(h); if (abloesefrei(w, s)) return { ok: true, text: `${s.name} ist ablösefrei.` };
  if (!(betrag >= 0) || !(weiter >= 0 && weiter <= MAX_ANTEIL)) return nein('Bitte einen gültigen Betrag eingeben.');
  if (betrag > v.konto) return nein(`Dein Transferbudget beträgt nur ${geld(v.konto)}.`);
  if (!leihe && ziehtKlausel(s, betrag) && !unabkoemmlich(w, s)) { g.fertig(); w.gespraeche[`einig/${id}`] = { n: s.klausel!, bis: plusTage(w.datum, 14), leihe, klausel: true }; return { ok: true, text: `Du zahlst die Ausstiegsklausel von ${geld(s.klausel!)}. ${vereinsName(w, s.verein!)} kann nicht ablehnen. Jetzt fehlt die Einigung mit ${s.name}.` }; }
  if (g.zu) return nein(`${vereinsName(w, s.verein!)} will vorerst nicht weiter verhandeln. Versuche es in zwei Wochen wieder.`);
  const p = preis(w, s, v.id), rang = s.verein ? rangImKader(w, s) : 0;
  if (p === null) return nein(`${vereinsName(w, s.verein!)} gibt ${s.name} nicht ab, weil sonst Spieler fehlen.`);
  if (leihe && rang < 16 && !s.liste) return nein(`${vereinsName(w, s.verein!)} verleiht ${s.name} nicht, weil er gebraucht wird.`);
  const soll = leihe ? runde(p * 0.06) : runde(p * nachlass(weiter));
  if (betrag >= soll) { g.fertig(); w.gespraeche[`einig/${id}`] = { n: betrag, bis: plusTage(w.datum, 14), leihe, ...(weiter && !leihe && { weiter }) }; return { ok: true, text: `${vereinsName(w, s.verein!)} nimmt das Angebot an. Jetzt fehlt die Einigung mit ${s.name}.` }; }
  const ende = g.nein(), nah = betrag >= soll * 0.75;
  return { ok: false, text: ende ? `${vereinsName(w, s.verein!)} bricht die Gespräche ab.` : nah ? `${vereinsName(w, s.verein!)} fordert ${geld(soll)}.` : `${vereinsName(w, s.verein!)} lehnt ab, das Angebot ist deutlich zu niedrig.`, ...(nah && !ende && { forderung: soll }) };
}
export const einigung = (w: Welt, id: string) => { const e = w.gespraeche[`einig/${id}`]; return e && e.bis > w.datum ? { abloese: e.n, leihe: !!e.leihe, bis: e.bis, weiter: e.weiter ?? 0, klausel: !!e.klausel } : null; };

/** Forderung des Spielers. Wechsel zu schwächeren Vereinen kosten mehr, ablösefreie Spieler verlangen Handgeld. */
export function forderung(w: Welt, s: Spieler, nach: string, leihe = false): { gehalt: number; handgeld: number; absage?: string } {
  const will = s.verein === nach ? null : absage(w, s, nach); if (will) return { gehalt: 0, handgeld: 0, absage: will };
  if (leihe) return { gehalt: s.gehalt, handgeld: 0 };
  const st = staerke(s), ziel = niveau(w, nach), jetzt = s.verein ? niveau(w, s.verein) : ziel - 4, bleibt = s.verein === nach, frei = !bleibt && abloesefrei(w, s), jahre = alter(s.geb, w.datum), treue = bleibt ? 1 : treuerabatt(w, s, nach), vertraut = treue < 1;
  if (bleibt && s.karriereende) return { gehalt: 0, handgeld: 0, absage: `${s.name} beendet im Sommer die Karriere.` };
  if (!bleibt && st > ziel + (vertraut ? 21 : 8 + (s.verein ? 0 : 5))) return { gehalt: 0, handgeld: 0, absage: `${s.name} sucht einen stärkeren Verein.` };
  // Wer bei einem deutlich stärkeren Verein gebraucht wird, steigt nicht freiwillig so weit ab.
  if (!bleibt && !vertraut && s.verein && !frei && !s.liste && s.wunsch !== 'spielzeit' && jetzt - ziel > 8 && st > jetzt - 6) return { gehalt: 0, handgeld: 0, absage: `${s.name} möchte auf dem bisherigen Niveau weiterspielen.` };
  if (bleibt && s.zufrieden < 25) return { gehalt: 0, handgeld: 0, absage: `${s.name} ist unzufrieden und will nicht verlängern.` };
  if (bleibt && st > ziel + 10 && s.id.charCodeAt(s.id.length - 1) % 3 === 0) return { gehalt: 0, handgeld: 0, absage: `${s.name} möchte nicht verlängern und sucht eine neue Herausforderung.` };
  const markt = ueblichesGehalt(s), lust = bleibt ? 1.03 + Math.max(0, 60 - s.zufrieden) * 0.008 - (charakter(w, s).treue - 50) * 0.0008 : 1.08 + Math.max(0, jetzt - ziel) * 0.045 - Math.max(0, ziel - jetzt) * 0.012 - (s.wunsch === 'spielzeit' ? 0.05 : 0);
  const gehalt = runde(Math.max(markt * lust, s.verein ? s.gehalt * (jahre > 32 ? 0.75 : jahre > 30 ? 0.92 : bleibt ? 1 : 1.04) : 0) * (frei ? 1.18 : 1));
  if (vertraut) { const wenig = runde(markt * treue); return { gehalt: wenig, handgeld: runde(wenig * 0.2) }; }
  return { gehalt, handgeld: runde(gehalt * (frei ? 0.7 : bleibt ? 0.1 : 0.2)) };
}
export interface Vertragsangebot { gehalt: number; handgeld: number; jahre: number; /** Ausstiegsklausel, die der Vertrag bekommen soll */ klausel?: number | null }
/** Der Berater nennt seine Forderung. Mit einem etwas niedrigeren Angebot (bis 7 %) ist er noch einverstanden. */
export function bieteSpieler(w: Welt, id: string, a: Vertragsangebot): Antwort {
  const s = w.spieler[id], v = w.vereine[w.verein], bleibt = s.verein === v.id, e = einigung(w, id), frei = abloesefrei(w, s), g = gespraech(w, s, 'spieler');
  if (!bleibt) { const h = hindernis(w, s, v.id); if (h) return nein(h); if (!frei && !e) return nein(`Zuerst brauchst du eine Einigung mit ${vereinsName(w, s.verein!)}.`); }
  else if (s.leiheVon) return nein(`${s.name} ist nur ausgeliehen.`); else if (vereinbarung(w, id)) return nein(`${s.name} hat bereits bei einem anderen Verein unterschrieben.`);
  if (!(a.gehalt > 0) || !(a.handgeld >= 0) || !(a.jahre >= 1 && a.jahre <= 5)) return nein('Bitte gültige Werte eingeben.');
  const leihe = !!e?.leihe && !frei && !bleibt, f = forderung(w, s, v.id, leihe), abloese = bleibt || frei ? 0 : e!.abloese;
  if (a.klausel != null && !(a.klausel >= 10_000)) return nein('Bitte eine gültige Ausstiegsklausel eingeben.');
  if (!leihe && !a.klausel && klauselPflicht(w, v.id)) a = { ...a, klausel: klauselwahl(w, s, v.id).stufen[3].summe }; // In Spanien gehört eine Ausstiegssumme in jeden Vertrag.
  const honorar = bleibt ? 0 : provision(abloese, a.gehalt, leihe), k = leihe ? 1 : klauselfaktor(w, s, v.id, a.klausel); f.gehalt = runde(f.gehalt * k); f.handgeld = runde(f.handgeld * k);
  if (f.absage) return nein(f.absage); if (g.zu) return nein(`Der Berater von ${s.name} will vorerst nicht weiter verhandeln. Versuche es in zwei Wochen wieder.`);
  if (abloese + a.handgeld + honorar > v.konto) return nein(`Ablöse, Handgeld und die Provision der Berater (${geld(honorar)}) übersteigen dein Transferbudget von ${geld(v.konto)}.`);
  if (geplanterLohn(w, v.id) + a.gehalt - (bleibt ? s.gehalt : 0) > v.lohnrahmen && a.gehalt > (bleibt ? s.gehalt : 0)) return nein(`Damit läge die Gehaltssumme über dem Rahmen von ${geld(v.lohnrahmen)} im Jahr.`);
  // Ein höheres Handgeld kann ein etwas niedrigeres Gehalt ausgleichen und umgekehrt.
  if (a.gehalt * a.jahre + a.handgeld < (f.gehalt * a.jahre + f.handgeld) * 0.93 || a.gehalt < f.gehalt * 0.85) {
    return g.nein() ? nein(`Der Berater von ${s.name} bricht die Gespräche ab.`) : nein(`Der Berater von ${s.name} fordert ${geld(f.gehalt)} Gehalt im Jahr und ${geld(f.handgeld)} Handgeld.`);
  }
  if (bleibt) { s.gehalt = a.gehalt; s.vertragBis = laufzeit(w.datum, a.jahre); s.herkunft.vertrag = 'erzeugt'; setzeKlausel(s, a.klausel); delete s.wunsch; w.angebote = w.angebote.filter(o => !(o.klausel && o.spieler === id)); buche(v, 'handgeld', -a.handgeld); medienthema(w, 'vertrag', { s }); g.fertig(); return { ok: true, text: `${s.name} verlängert bis ${zeige(s.vertragBis)}.` }; }
  const x = vereinbare(w, s, v.id, { abloese, ...a, leihe, weiter: e?.weiter, gezogen: e?.klausel }); g.fertig(); delete w.gespraeche[`einig/${id}`];
  return { ok: true, text: x.vollzogen ? `${s.name} ist da und sofort spielberechtigt.` : `${s.name} kommt am ${zeige(x.termin)}.` };
}
const setzeKlausel = (s: Spieler, n?: number | null) => { if (n) s.klausel = n; else delete s.klausel; };
/** Vertragsende immer am 30. Juni. `jahre` zählt ab dem Wechseltermin. */
export const laufzeit = (ab: string, jahre: number) => saisonEnde(+ab.slice(0, 4) - (ab.slice(5) < '07-01' ? 1 : 0) + jahre - 1);

/** Trägt einen Wechsel ein und bucht das Geld. An einem Wechseltag wird er sofort vollzogen. */
export function vereinbare(w: Welt, s: Spieler, nach: string, a: Vertragsangebot & { abloese: number; leihe?: boolean; grund?: Verbindung; weiter?: number; gezogen?: boolean; rivalen?: number }): Wechsel {
  if (vereinbarung(w, s.id)) throw new Error('Für diesen Spieler gibt es schon eine Vereinbarung.');
  const frei = !!s.verein && !a.leihe && vorvertragErlaubt(w.datum, s.vertragBis), termin = frei ? plusTage(s.vertragBis, 1) : naechsterWechseltermin(w.datum), v = w.vereine[nach];
  const x: Wechsel = { id: w.zaehler++, spieler: s.id, name: s.name, von: s.verein, nach, abloese: frei || !s.verein ? 0 : a.abloese, handgeld: a.handgeld, gehalt: a.gehalt, vertragBis: a.leihe ? saisonEnde(+termin.slice(0, 4) - (termin.slice(5) < '07-01' ? 1 : 0)) : laufzeit(termin, a.jahre), termin, leihe: !!a.leihe, vereinbart: w.datum, vollzogen: false, ...(s.verein && !frei && rangImKader(w, s) < STAMM && { stamm: true }) };
  const grund = a.grund ?? (!x.leihe && spaeteJahre(w, s) >= 0 ? verbindung(w, s, nach) : null); if (grund) x.grund = grund;
  if (!x.leihe) { x.provision = provision(x.abloese, x.gehalt); if (a.klausel) x.neueKlausel = a.klausel; if (x.abloese) { if (a.weiter) x.weiter = a.weiter; if (a.gezogen) x.gezogen = true; if (a.rivalen) x.rivalen = a.rivalen; } }
  buche(v, 'provision', -(x.provision ?? 0)); buche(v, 'kaeufe', -x.abloese); buche(v, 'handgeld', -x.handgeld); if (x.von) buche(w.vereine[x.von], 'verkaeufe', x.abloese); zahleBeteiligung(w, s, x);
  trageEin(w, x); w.angebote = w.angebote.filter(o => o.spieler !== s.id); w.wuensche = w.wuensche.filter(i => i !== s.id);
  if ((x.von === w.verein || x.nach === w.verein) && !binIch(w, s.id)) nachricht(w, x.nach === w.verein ? `${s.name} kommt` : `${s.name} geht`, `${s.name} wechselt ${termin === w.datum ? 'sofort' : `zum ${zeige(termin)}`} ${x.leihe ? 'auf Leihbasis ' : ''}von ${x.von ? vereinsName(w, x.von) : 'der Liste der Vereinslosen'} zu ${v.name}. ${x.abloese ? `${x.leihe ? 'Leihgebühr' : x.gezogen ? 'Ausstiegsklausel' : 'Ablöse'}: ${geld(x.abloese)}.` : 'Ablösefrei.'}${x.weiter ? ` ${x.von === w.verein ? 'Wir bekommen' : `${vereinsName(w, x.von!)} bekommt`} ${prozent(x.weiter)} vom Gewinn eines Weiterverkaufs.` : ''}${x.beteiligt && x.von === w.verein ? ` Davon gehen ${geld(x.beteiligt.summe)} als Beteiligung an ${vereinsName(w, x.beteiligt.an)}.` : ''}${x.nach === w.verein && x.provision ? ` Die Berater erhalten ${geld(x.provision)}.` : ''}${x.grund ? ` ${s.name} ${WARUM[x.grund]}.` : ''}`, x.nach !== w.verein || w.modus === 'trainer', w.modus === 'trainer' ? 'Sportdirektor' : 'Geschäftsstelle');
  if (x.beteiligt?.an === w.verein && w.verein) { nachricht(w, `Wir verdienen am Weiterverkauf von ${s.name}`, `${s.name} wechselt für ${geld(x.abloese)} von ${vereinsName(w, x.von!)} zu ${v.name}. Unser Anteil beträgt ${geld(x.beteiligt.summe)}.`, false, 'Geschäftsführung'); w.post[0].spieler = s.id; }
  if (termin === w.datum) vollziehe(w, x);
  return x;
}
export function raeumePlatz(v: Verein, id: string) { const t = v.taktik; t.elf = t.elf.map(i => i === id ? null : i); t.bank = t.bank.filter(i => i !== id); vergiss(t, id); }
function vollziehe(w: Welt, x: Wechsel) {
  hakeAb(w, x); const s = w.spieler[x.spieler]; if (!s) return;
  if (x.von) raeumePlatz(w.vereine[x.von], s.id);
  if (x.von && !x.leihe && !s.frueher?.includes(x.von)) (s.frueher ??= []).push(x.von);
  if (x.leihe) { s.leiheVon = x.von; s.leiheEnde = x.vertragBis; } else { s.leiheVon = null; s.gehalt = x.gehalt; s.vertragBis = x.vertragBis; s.herkunft.vertrag = 'erzeugt'; setzeKlausel(s, x.neueKlausel); if (x.weiter && x.von) s.weiter = { an: x.von, anteil: x.weiter, basis: x.abloese }; else delete s.weiter; }
  delete s.wunsch;
  const nummern = new Set(kader(w, x.nach).map(k => k.nr)); if (!s.nr || nummern.has(s.nr)) { s.nr = 2; while (nummern.has(s.nr)) s.nr++; }
  wechsleImSpeicher(s, x.nach); s.seit = w.datum; s.liste = false; s.zufrieden = 75; delete s.versprochen; delete s.gemeldet;
}
/** Am 1. Januar und 1. Juli: alle fälligen Wechsel durchführen. */
export function wechseltag(w: Welt) {
  mitKaderspeicher(() => { for (const x of offen(w)) if (x.termin <= w.datum) vollziehe(w, x); });
  const alt = w.wechsel.filter(x => x.vollzogen && x.termin < plusTage(w.datum, -300)); if (alt.length > 250) { const weg = new Set(alt.slice(250)); w.wechsel = w.wechsel.filter(x => !weg.has(x)); }
}
/** Am 1. Juli: Wessen Vertrag ohne neue Vereinbarung endet, ist vereinslos. */
export function vertragsende(w: Welt) { mitKaderspeicher(() => endeVertraege(w)); }
function endeVertraege(w: Welt) {
  for (const s of Object.values(w.spieler)) {
    // Wer eine ganze Saison lang keinen Verein findet, hört auf. Um starke Spieler bemüht sich noch ein zweites Jahr jemand.
    if (binIch(w, s.id) && (!s.verein || w.vereint)) { if (s.verein && s.vertragBis < w.datum && !s.leiheVon) s.vertragBis = laufzeit(w.datum, 1); continue; } // Der Nutzer entscheidet selbst, wann Schluss ist.
    if (!s.verein) { if (s.vertragBis < plusTage(w.datum, staerke(s) >= TOP ? -400 : -300)) { if (alter(s.geb, w.datum) > 30) { merkeLaufbahn(w, s); verabschiede(w, s); } delete w.spieler[s.id]; } continue; }
    if (s.leiheVon || s.vertragBis >= w.datum || vereinbarung(w, s.id)) continue;
    const v = w.vereine[s.verein], k = kader(w, v.id);
    // KI-Vereine behalten so viele Spieler, dass sie antreten können.
    if (!selbst(w, v.id) && (k.length <= MIN_KADER || (s.pos === 'TW' && k.filter(x => x.pos === 'TW').length <= 2))) { s.vertragBis = laufzeit(w.datum, 1); continue; }
    raeumePlatz(v, s.id); if (v.id === w.verein && !binIch(w, s.id)) nachricht(w, `${s.name} verlässt den Verein`, `Der Vertrag von ${s.name} ist ausgelaufen.`);
    wechsleImSpeicher(s, null); s.nr = 0; s.liste = false; delete s.klausel; delete s.weiter; delete s.wunsch;
  }
}
export function loeseAuf(w: Welt, id: string) {
  const s = w.spieler[id], v = w.vereine[w.verein], k = abfindung(w, s);
  if (binIch(w, id)) throw new Error('Deinen eigenen Vertrag kannst du nicht auflösen.'); if (s.verein !== v.id || s.leiheVon || s.leiheAn) throw new Error('Dieser Vertrag lässt sich nicht auflösen.'); if (vereinbarung(w, id)) throw new Error('Für diesen Spieler gibt es schon eine Vereinbarung.');
  if (kuenftig(w, v.id) <= MIN_KADER) throw new Error(`Du brauchst mindestens ${MIN_KADER} Spieler.`); if (k > v.konto) throw new Error('Das Budget reicht für die Abfindung nicht.');
  buche(v, 'gehaelter', -k); raeumePlatz(v, id); wechsleImSpeicher(s, null); s.nr = 0; s.vertragBis = w.datum; delete s.klausel; delete s.weiter; delete s.wunsch; w.angebote = w.angebote.filter(a => a.spieler !== id);
}
export const abfindung = (w: Welt, s: Spieler) => runde(s.gehalt * Math.max(0, tageZwischen(w.datum, s.vertragBis) / 365) * 0.5);

/** `weiter`: Beteiligung am Weiterverkauf, die der Nutzer zusätzlich fordert */
export function beantworte(w: Welt, id: number, wie: 'annehmen' | 'ablehnen' | number, weiter?: number): Antwort {
  const a = w.angebote.find(x => x.id === id); if (!a) return nein('Dieses Angebot gilt nicht mehr.');
  const weg = () => { w.angebote = w.angebote.filter(x => x !== a); }, s = w.spieler[a.spieler], name = vereinsName(w, a.von);
  if (a.klausel && wie !== 'annehmen') return nein(`${name} zahlt die Ausstiegsklausel, das lässt sich nicht ablehnen. Du kannst ${s.name} bis zum ${zeige(a.frist)} nur noch mit einem neuen Vertrag überzeugen.`);
  if (wie === 'ablehnen') { weg(); return { ok: true, text: `Du lehnst das Angebot von ${name} ab.` }; }
  const betrag = wie === 'annehmen' ? a.abloese : wie, anteil = a.leihe ? 0 : wie === 'annehmen' ? a.weiter ?? 0 : weiter ?? a.weiter ?? 0, grenze = runde(a.grenze * nachlass(anteil));
  if (!(betrag > 0) || !(anteil >= 0 && anteil <= MAX_ANTEIL)) return nein('Bitte einen gültigen Betrag eingeben.');
  if (kuenftig(w, w.verein) <= MIN_KADER) return nein(`Du brauchst mindestens ${MIN_KADER} Spieler.`);
  if (betrag > grenze || betrag > w.vereine[a.von].konto) { if (betrag > grenze * 1.25 || a.nachgefragt) { weg(); return nein(`${name} zieht sich zurück.`); } a.nachgefragt = true; a.abloese = Math.min(grenze, Math.max(0, w.vereine[a.von].konto)); a.weiter = anteil; return nein(`${name} bietet höchstens ${geld(a.abloese)}${anteil ? ` und ${prozent(anteil)} vom Gewinn eines Weiterverkaufs` : ''}. Das ist das letzte Wort.`); }
  const f = forderung(w, s, a.von, a.leihe);
  vereinbare(w, s, a.von, { abloese: betrag, gehalt: f.gehalt || s.gehalt, handgeld: Math.min(f.handgeld, Math.max(0, w.vereine[a.von].konto - betrag)), jahre: 3, leihe: a.leihe, weiter: anteil, gezogen: a.klausel, klausel: a.leihe ? null : neueKlausel(w, s, a.von, new Zufall(a.id * 7919)) });
  return { ok: true, text: `${s.name} wechselt für ${geld(betrag)} zu ${name}.` };
}

/** Welche Position am dringendsten Verstärkung braucht. */
export function bedarf(w: Welt, v: string): { pos: Pos; stark: number }[] {
  const kommt = (wechselListe(w).zu.get(v) ?? []).map(x => w.spieler[x.spieler]).filter(s => !!s), k = [...kader(w, v).filter(s => vereinbarung(w, s.id)?.von !== v && !(s.leiheVon)), ...kommt], pl = FORMATIONEN[w.vereine[v].taktik.formation], frei = new Set(k);
  const zahl = new Map<Pos, number>(); for (const p of pl) zahl.set(p.pos, (zahl.get(p.pos) ?? 0) + 1);
  return pl.map(p => { let b: Spieler | null = null, w0 = 0; for (const s of frei) { const x = staerkeAuf(s, p.pos); if (x > w0) { w0 = x; b = s; } } if (b) frei.delete(b); const tiefe = k.filter(s => s.pos === p.pos).length; return { pos: p.pos, stark: Math.round(w0) - (tiefe < zahl.get(p.pos)! + 1 ? 4 : 0) }; }).sort((a, b) => a.stark - b.stark);
}
/** Vorschläge des eigenen Trainers: schwächste Position und passende, bezahlbare Spieler. */
export function trainerwuensche(w: Welt) {
  const v = w.verein, b = bedarf(w, v), n = niveau(w, v), konto = w.vereine[v].konto, erg: { pos: Pos; spieler: Spieler[] }[] = [];
  for (const { pos, stark } of b) {
    if (erg.some(e => e.pos === pos)) continue;
    const l = Object.values(w.spieler).filter(s => s.pos === pos && staerke(s) > stark + 1 && staerke(s) <= n + 8 && !hindernis(w, s, v) && alter(s.geb, w.datum) < 32).filter(s => abloesefrei(w, s) || (preis(w, s) ?? Infinity) <= konto).sort((a, c) => staerke(c) - staerke(a)).slice(0, 3);
    if (l.length) erg.push({ pos, spieler: l }); if (erg.length === 2) break;
  }
  return erg;
}

/** Wie rege ein Verein in diesem Monat verhandelt. Kurz vor den Wechselterminen am stärksten. */
const REGE = [0.12, 0.05, 0.08, 0.14, 0.3, 0.45, 0.02, 0.03, 0.03, 0.05, 0.14, 0.3];
/** Einmal pro Woche: KI-Vereine kaufen, verkaufen, verleihen und verlängern Verträge. */
export function marktwoche(w: Welt, z: Zufall) { mitKaderspeicher(() => woche(w, z)); }
function woche(w: Welt, z: Zufall) {
  for (const [k, g] of Object.entries(w.gespraeche)) if (g.bis <= w.datum) delete w.gespraeche[k];
  // Wird eine Klausel gezogen und der Vertrag nicht erneuert, geht der Spieler am Ende der Frist.
  for (const a of w.angebote.filter(a => a.klausel && a.frist <= w.datum)) { const s = w.spieler[a.spieler], v = w.vereine[a.von]; if (s?.verein !== w.verein || v.konto < a.abloese || hindernis(w, s, a.von) || !beantworte(w, a.id, 'annehmen').ok) nachricht(w, 'Der Wechsel kommt nicht zustande', `${v.name} zahlt die Ausstiegsklausel${s ? ` für ${s.name}` : ''} doch nicht.`, false, v.name); }
  for (const a of w.angebote) if (a.frist <= w.datum && !a.klausel) nachricht(w, 'Angebot abgelaufen', `${vereinsName(w, a.von)} hat keine Antwort zu ${w.spieler[a.spieler]?.name ?? 'dem Spieler'} bekommen und zieht das Angebot zurück.`);
  w.angebote = w.angebote.filter(a => a.frist > w.datum);
  const monat = +w.datum.slice(5, 7) - 1, spieler = nachPosition(w);
  for (const v of Object.values(w.vereine)) {
    if (selbst(w, v.id)) continue;
    verlaengere(w, v, z);
    const wunsch = v.id === w.verein && w.wuensche.length > 0;
    if (z.chance(REGE[monat] * (wunsch ? 1.8 : 1) * (v.id === w.verein ? (1 + einfluss(w, v.id, 'sportdirektor') * 0.25) * { ausgewogen: 1, jugend: 1, titel: 1.4, sparen: 0.5 }[w.fuehrung?.strategie ?? 'ausgewogen'] : haltung(w, v.id).eifer) * kauflust(w, v, v.hauptverein ? 0 : fehlt(w, v.id)))) kaufe(w, v, spieler, z);
  }
  if (selbst(w, w.verein)) bieteFuerListe(w, z);
}
function verlaengere(w: Welt, v: Verein, z: Zufall) {
  const n = niveau(w, v.id);
  for (const s of kader(w, v.id)) {
    // Um Leistungsträger bemüht sich jeder Verein früher und geht beim Gehalt weiter.
    if (s.leiheVon || s.karriereende || binIch(w, s.id) || tageZwischen(w.datum, s.vertragBis) > 420) continue; const wichtig = staerke(s) >= n - 1; if (vereinbarung(w, s.id) || !z.chance(wichtig ? 0.09 : 0.045)) continue;
    const a = alter(s.geb, w.datum), taugt = staerke(s) >= n - (a < 23 ? 14 : a > 31 ? 5 : 9); if (!taugt || a > 36) continue;
    const f = forderung(w, s, v.id); if (f.absage || geplanterLohn(w, v.id) + f.gehalt - s.gehalt > v.lohnrahmen * (wichtig ? 1.15 : 1.03)) continue;
    s.gehalt = f.gehalt; s.vertragBis = laufzeit(w.datum, a > 31 ? 2 : z.zahl(3, 4)); s.herkunft.vertrag = 'erzeugt'; setzeKlausel(s, neueKlausel(w, s, v.id, z)); if (s.wunsch === 'geld') delete s.wunsch; buche(v, 'handgeld', -Math.min(Math.max(0, v.konto), f.handgeld)); if (v.id === w.verein) medienthema(w, 'vertrag', { s });
    if (v.id === w.verein) nachricht(w, `${s.name} verlängert`, `Der Vertrag läuft jetzt bis ${zeige(s.vertragBis)}.`);
  }
}
/** Alle Spieler je Position, aufsteigend nach Stärke. So muss ein Verein nur den passenden Ausschnitt ansehen. */
interface Kandidat { s: Spieler; n: number }
type Auswahl = Partial<Record<Pos, { alle: Kandidat[]; /** Spätstarter, siehe `auffaellig` */ auf: Kandidat[] }>>;
function nachPosition(w: Welt): Auswahl {
  // Stärken sind kleine ganze Zahlen. Fächer je Stärke sind bei vielen tausend Spielern schneller als Sortieren.
  const faecher: Partial<Record<Pos, Kandidat[][]>> = {}; for (const s of Object.values(w.spieler)) { const n = staerke(s), f = faecher[s.pos] ??= []; (f[n] ??= []).push({ s, n }); }
  const r: Auswahl = {}; for (const [p, f] of Object.entries(faecher)) { const alle = f.flat(); r[p as Pos] = { alle, auf: alle.filter(x => auffaellig(x.s)) }; } return r;
}
/** Stelle des ersten Spielers, der mindestens so stark ist */
function abStaerke(l: Kandidat[], n: number) { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].n < n) a = m + 1; else b = m; } return a; }
/** Kein Verein kennt den ganzen Markt. Bei sehr vielen Kandidaten sieht er eine gleichmäßig verteilte Auswahl an, das hält die Rechenzeit auch mit 2.800 Vereinen klein. */
function stichprobe<T>(l: T[], von: number, bis: number, n: number, z: Zufall): T[] { const da = bis - von; if (da <= n) return l.slice(von, Math.max(von, bis)); const schritt = da / n, ab = z.next() * schritt; return Array.from({ length: n }, (_, i) => l[von + Math.floor(ab + i * schritt)]); }
/** Abgegebene Leistungsträger dieser Saison, für die noch kein Ersatz da ist */
function fehlt(w: Welt, id: string) { const o = wechselListe(w); return Math.max(0, (o.stamm.get(id) ?? 0) - (o.zu.get(id)?.length ?? 0)); }
function kaufe(w: Welt, v: Verein, markt: Auswahl, z: Zufall) {
  const zahl = kuenftig(w, v.id); if (zahl >= MAX_KADER - 3) return;
  const b = bedarf(w, v.id), ziel = b[z.next() < 0.6 ? 0 : z.zahl(1, 3)], n = niveau(w, v.id), rang = ansehen(w, v.id), oben = Math.min(n + 9, rang >= 83 ? 99 : Math.max(TOP, rang + TOP - anspruch(TOP) + 3)), m = markt[ziel.pos] ?? { alle: [], auf: [] }, ende = Math.floor(oben) + 1, l0 = linie(w, v.id), tief = l0.talent >= 0.5 ? 4 : -1;
  const alle = stichprobe(m.alle, abStaerke(m.alle, ziel.stark - tief), abStaerke(m.alle, ende), 250, z).concat(m.auf.slice(abStaerke(m.auf, ziel.stark - 5), abStaerke(m.auf, ende))), wunsch = v.id === w.verein ? w.wuensche.map(i => w.spieler[i]).filter(s => !!s) : [];
  const jung = haltung(w, v.id).jugend, darf = kaufpruefung(w, v.id), passt = (x: Kandidat) => x.s.verein !== v.id && (x.n >= ziel.stark + 1 || auffaellig(x.s) || (x.n >= ziel.stark - tief && x.s.pot >= ziel.stark + 5 && alter(x.s.geb, w.datum) <= l0.bis)) && alter(x.s.geb, w.datum) <= 32 && darf(x.s);
  const l = [...wunsch.filter(s => s.verein !== v.id && darf(s)), ...alle.filter(x => w.spieler[x.s.id] && x.n <= n + 9 && (abloesefrei(w, x.s) || marktwert(w, x.s) < v.konto) && passt(x)).map(x => ({ s: x.s, p: punkte(w, x, jung) + passung(w, v, x.s, x.n, abloesefrei(w, x.s)) })).sort((a, c) => c.p - a.p).map(x => x.s).filter(zuHaben(w, v, 8)).sort(() => z.next() - 0.5)];
  for (const s of l.slice(0, 5)) {
    const f = forderung(w, s, v.id), frei = abloesefrei(w, s), p = frei ? 0 : preis(w, s, v.id);
    if (f.absage || p === null || zuTeuer(w, s, p, v.id) || p + f.handgeld + provision(p, f.gehalt) > v.konto || (p > 3 * MIO && p > v.konto * l0.anteil && !wunsch.includes(s)) || geplanterLohn(w, v.id) + f.gehalt > v.lohnrahmen * 1.02) continue;
    if (s.verein && selbst(w, s.verein) && !frei) { if (!w.angebote.some(a => a.spieler === s.id)) angebot(w, s, v, p, z); return; }
    const jahre = alter(s.geb, w.datum) > 29 ? 2 : z.zahl(3, 4), gezogen = !frei && ziehtKlausel(s, p), weiter = frei || gezogen ? 0 : neueBeteiligung(w, s, s.verein!, z), abloese = weiter ? runde(p * nachlass(weiter)) : p;
    if (brauchtFreigabe(w, s, v.id, abloese)) { legeVor(w, s, { nach: v.id, abloese, gehalt: f.gehalt, handgeld: f.handgeld, jahre, ...(weiter && { weiter }), ...(gezogen && { gezogen }) }); return; }
    const k = staerke(s) >= TOP && v.id !== w.verein ? bieterstreit(w, s, v, p, z) : null;
    if (k) { vereinbare(w, s, k.v.id, { abloese: k.p, gehalt: k.f.gehalt, handgeld: k.f.handgeld, jahre, rivalen: k.rivalen, gezogen: !frei && ziehtKlausel(s, k.p), klausel: neueKlausel(w, s, k.v.id, z) }); return; }
    vereinbare(w, s, v.id, { abloese, gehalt: f.gehalt, handgeld: f.handgeld, jahre, weiter, gezogen, klausel: neueKlausel(w, s, v.id, z) }); return;
  }
  // Zu wenig Geld: einen Ergänzungsspieler leihen.
  if (v.konto < 3 * MIO || z.chance(l0.leihe)) {
    const s = alle.find(x => w.spieler[x.s.id] && x.s.verein && !selbst(w, x.s.verein) && x.n <= n + 3 && passt(x) && rangImKader(w, x.s) >= 16 && preis(w, x.s) !== null && !abloesefrei(w, x.s))?.s;
    if (s && geplanterLohn(w, v.id) + s.gehalt <= v.lohnrahmen * 1.02) { const g = Math.min(v.konto, runde(preis(w, s)! * 0.06)); vereinbare(w, s, v.id, { abloese: Math.max(0, g), gehalt: s.gehalt, handgeld: 0, jahre: 1, leihe: true }); }
  }
}
/**
 * Um Topspieler bemühen sich mehrere Vereine. Das treibt den Preis, und der Spieler geht meistens zum angesehensten. null: Niemand sonst ist interessiert.
 * Der Verein des Nutzers nimmt daran nicht von selbst teil.
 */
function bieterstreit(w: Welt, s: Spieler, erster: Verein, p: number, z: Zufall): { v: Verein; p: number; f: ReturnType<typeof forderung>; rivalen: number } | null {
  const st = staerke(s), frei = abloesefrei(w, s), kann = (v: Verein) => {
    const q = frei ? 0 : preis(w, s, v.id); if (q === null || v.konto < q * 1.1 || zuTeuer(w, s, q, v.id)) return null; const f = forderung(w, s, v.id); return f.absage || q * 1.1 + f.handgeld + provision(q, f.gehalt) > v.konto || geplanterLohn(w, v.id) + f.gehalt > v.lohnrahmen * 1.02 ? null : { v, q, f };
  };
  const andere = Object.values(w.vereine).filter(v => v !== erster && v.id !== s.verein && v.id !== w.verein && v.weg && v.konto > p && v.niveau > st - 9 && kader(w, v.id).filter(x => x.pos === s.pos && staerke(x) >= st).length < 1 && !hindernis(w, s, v.id)).flatMap(v => kann(v) ?? []).sort((a, b) => ansehen(w, b.v.id) - ansehen(w, a.v.id)).slice(0, 3);
  const ich = kann(erster); if (!andere.length || !ich) return null; const x = z.gewichtet([ich, ...andere], y => Math.exp(ansehen(w, y.v.id) * 0.35)), mehr = 1 + andere.length * 0.03;
  return { v: x.v, p: frei ? 0 : s.klausel ? Math.min(s.klausel, runde(x.q * mehr)) : runde(x.q * mehr), f: x.f, rivalen: andere.length };
}
/** Lässt die ersten `n` Spieler durch, die ihr Verein abgibt, die bezahlbar sind und die kommen wollen. */
const zuHaben = (w: Welt, v: Verein, n: number) => (s: Spieler) => { const p = n > 0 && !abloesefrei(w, s) ? preis(w, s, v.id) : 0; if (n <= 0 || p === null || p > v.konto || zuTeuer(w, s, p, v.id) || forderung(w, s, v.id).absage) return false; n--; return true; };
/** Spätstarter sprechen sich herum: Scouts kennen sie, auch wenn sie noch keine Verstärkung sind. */
const auffaellig = (s: Spieler) => !!s.durchbruch && s.pot - staerke(s) > 4;
const punkte = (w: Welt, { s, n }: Kandidat, jung = 1) => n + (auffaellig(s) ? 8 : 0) + Math.max(0, 26 - alter(s.geb, w.datum)) * 0.5 * jung + (s.verein ? 0 : 1);
function angebot(w: Welt, s: Spieler, v: Verein, p: number, z: Zufall, leihe = false) {
  if (!leihe && ziehtKlausel(s, p)) {
    const a: Angebot = { id: w.zaehler++, spieler: s.id, von: v.id, abloese: p, grenze: p, frist: plusTage(w.datum, 14), leihe, klausel: true }; w.angebote.unshift(a);
    nachricht(w, `${v.name} zieht die Klausel von ${s.name}`, `${v.name} zahlt die Ausstiegsklausel von ${geld(p)}. Ablehnen können wir nicht. Nur wenn ${s.name} bis zum ${zeige(a.frist)} einen neuen Vertrag bei uns unterschreibt, bleibt der Spieler.`, true, 'Geschäftsführung'); w.post[0].spieler = s.id; return;
  }
  const grenze = runde(Math.min(v.konto, p * (0.95 + z.next() * 0.3))), a: Angebot = { id: w.zaehler++, spieler: s.id, von: v.id, abloese: runde(grenze * (0.75 + z.next() * 0.2)), grenze, frist: plusTage(w.datum, 14), leihe };
  w.angebote.unshift(a); nachricht(w, `Angebot für ${s.name}`, `${v.name} bietet ${geld(a.abloese)}${leihe ? ' Leihgebühr' : ''}. Das Angebot gilt bis ${zeige(a.frist)}.`, true, v.name);
  w.post[0].spieler = s.id;
}
/** Für Spieler auf der eigenen Transferliste melden sich Interessenten. */
function bieteFuerListe(w: Welt, z: Zufall) {
  for (const s of kader(w, w.verein)) {
    if (!s.liste || vereinbarung(w, s.id) || w.angebote.some(a => a.spieler === s.id) || !z.chance(0.3)) continue;
    const p = preis(w, s); if (p === null) continue; // Wie viel ein reicher Verein drauflegt, steckt in der Spanne des Angebots.
    const l = Object.values(w.vereine).filter(v => v.id !== w.verein && v.konto >= p && !hindernis(w, s, v.id) && !forderung(w, s, v.id).absage && staerke(s) >= niveau(w, v.id) - 9 && geplanterLohn(w, v.id) + s.gehalt < v.lohnrahmen * 1.02);
    if (l.length) angebot(w, s, z.aus(l), p, z);
  }
}
/** Berater bieten dem Sportdirektor einmal im Monat einen passenden Spieler an. */
export function beraterAngebot(w: Welt, z: Zufall) {
  if (!w.verein || !selbst(w, w.verein) || !z.chance(0.6)) return;
  const n = niveau(w, w.verein), l = Object.values(w.spieler).filter(s => s.verein !== w.verein && staerke(s) >= n - 5 && staerke(s) <= n + 6 && !hindernis(w, s, w.verein) && (abloesefrei(w, s) || s.liste || (s.verein && rangImKader(w, s) > 13 && (preis(w, s) ?? Infinity) <= w.vereine[w.verein].konto)));
  if (l.length) { const s = z.aus(l); nachricht(w, `Berater bietet ${s.name} an`, `${s.name} (${s.pos}, ${alter(s.geb, w.datum)}, Stärke ${staerkeText(w, s)}) sucht eine neue Aufgabe. ${abloesefrei(w, s) ? 'Er ist ablösefrei zu haben.' : `Derzeit spielt er bei ${vereinsName(w, s.verein!)}, der Marktwert liegt bei ${geld(marktwert(w, s))}.`}`); w.post[0].spieler = s.id; w.post[0].von = `Berater von ${s.name}`; }
}
/** Monatliche Buchung von Einnahmen und Gehältern. */
export function monatsabschluss(w: Welt) {
  monatsbuchung(w);
  if (w.verein && selbst(w, w.verein)) {
    const m = w.datum.slice(5, 7), l = kader(w, w.verein).filter(s => !s.leiheVon && !binIch(w, s.id) && !vereinbarung(w, s.id) && s.vertragBis <= saisonEnde(w.saison)).map(s => s.name);
    if (l.length && ['11', '01', '04'].includes(m)) nachricht(w, `${l.length} ${l.length === 1 ? 'Vertrag läuft' : 'Verträge laufen'} aus`, `Am ${zeige(saisonEnde(w.saison))} enden die Verträge von ${l.join(', ')}.${m !== '11' ? ' Andere Vereine dürfen jetzt mit ihnen verhandeln.' : ' Ab dem 1. Januar dürfen andere Vereine mit ihnen verhandeln.'}`, true, 'Geschäftsführung');
  }
}
/** Mehrmals im Jahr erscheinen neue Marktwerte. Über den eigenen Kader kommt eine Nachricht. */
export function marktwertUpdate(w: Welt) {
  if (!istWerttag(w.datum)) return; const l = werttag(w); if (!w.verein || !l.length) return;
  const nenne = (b: typeof l) => b.slice(0, 3).map(x => `${x.s.name} (${geld(x.vorher)} auf ${geld(x.jetzt)})`).join(', '), hoch = l.filter(x => x.jetzt > x.vorher), tief = l.filter(x => x.jetzt < x.vorher);
  nachricht(w, 'Neue Marktwerte', [`Der Kader ist jetzt ${geld(runde(kaderwert(w, w.verein)))} wert.`, hoch.length && `Im Wert gestiegen: ${nenne(hoch)}.`, tief.length && `Im Wert gefallen: ${nenne(tief)}.`].filter(Boolean).join(' '), false, 'Wechselbude'); w.post[0].spieler = l[0].s.id;
}
/** Prämien nach Tabellenplatz. Der Haushalt passt sich dem sportlichen Erfolg an. */
export function saisonpraemie(w: Welt, tabellen: Record<string, { verein: string }[]>) {
  for (const t of Object.values(tabellen)) t.forEach((x, i) => { const v = w.vereine[x.verein], q = 1 - i / (t.length - 1); buche(v, 'praemien', runde(v.einnahmen * 0.12 * q)); v.einnahmen = Math.round(v.einnahmen * (0.985 + 0.03 * q)); v.lohnrahmen = Math.round(v.lohnrahmen * (0.985 + 0.03 * q));
    // Sehr hohe Überschüsse gehen zum größten Teil in die Rücklagen des Vereins.
    const grenze = v.einnahmen * 0.5; if (v.konto > grenze) { const rest = Math.round((v.konto - grenze) * 0.7 + (v.id === w.verein ? 0 : Math.max(0, v.konto - v.einnahmen * 0.8) * 0.3)); v.konto -= rest; const platz = v.finanzen ? Math.max(0, Math.round(v.einnahmen * 0.6) - v.finanzen.ruecklage) : 0; if (v.finanzen) v.finanzen.ruecklage += Math.min(rest, platz); if (v.id === w.verein) nachricht(w, 'Neues Transferbudget', `${platz ? `Die Geschäftsführung legt ${geld(Math.min(rest, platz))} in die Rücklage für Bauprojekte.` : 'Die Rücklage für Bauprojekte ist gut gefüllt.'}${rest > platz ? ` ${geld(rest - platz)} gehen an Steuern und Gesellschafter.` : ''} Für Transfers stehen dir ${geld(v.konto)} zur Verfügung.`, false, 'Geschäftsführung'); } });
}
/** Nach Auf- oder Abstieg nähern sich Einnahmen und Gehaltsrahmen der neuen Liga an. Absteiger zahlen 20 % weniger Gehalt. */
export function ligawechsel(w: Welt, id: string, hoch: boolean) {
  const v = w.vereine[id], vorher = v.einnahmen, mitte = (f: 'einnahmen' | 'lohnrahmen') => { const l = w.ligen.find(x => x.id === v.liga)!.vereine.filter(x => x !== id && !w.vereine[x].hauptverein).map(x => w.vereine[x][f]).sort((a, b) => a - b); return l[l.length >> 1] ?? v[f]; };
  for (const f of ['einnahmen', 'lohnrahmen'] as const) { const neu = Math.sqrt(v[f] * mitte(f)); v[f] = Math.round(hoch ? Math.max(v[f], neu) : Math.min(v[f], neu)); }
  v.niveau += hoch ? 1.5 : -1.5; if (hoch) buche(v, 'tv', (v.einnahmen - vorher) * 0.6);
  if (!hoch) for (const s of kader(w, id)) if (!s.leiheVon) s.gehalt = runde(s.gehalt * 0.8);
}
/** Aufsteiger nutzen den 1. Juli: Mit dem höheren Budget holt die KI sofort bis zu fünf Verstärkungen. */
export function verstaerkeAufsteiger(w: Welt, vereine: string[], z: Zufall) { mitKaderspeicher(() => { const m = nachPosition(w); for (const id of vereine) if (!selbst(w, id)) for (let i = 0; i < 5; i++) kaufe(w, w.vereine[id], m, z); }); }
