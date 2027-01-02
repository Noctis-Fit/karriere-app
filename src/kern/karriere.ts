/**
 * Die Laufbahn des Nutzers: Vertrauen des Vorstands, Entlassung, eigener Vertrag, Angebote anderer Vereine und der Berater.
 * Ohne Verein ist `w.verein` leer. Auch KI-Vereine entlassen Trainer und besetzen die Stelle neu.
 */
import { besteElf, kader } from './aufstellung.ts';
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { aktuell, amtshindernis, AMTSNAME, amtsname, AUFGABEN, bieteAmt, gesucht, gremium, setzeAmt, sponsorbonus } from './aemter.ts';
import { niveau } from './markt.ts';
import { legeNieder, oeffneVerbaende, verbandssaat, verbandswoche } from './nationaltrainer.ts';
import { amtRang, einfluss, ergaenzeStab, rueckeNach, setzeTrainer } from './stab.ts';
import { saisonEnde } from './regeln.ts';
import { ligatabelle } from './tabelle.ts';
import { AEMTER, type Amt, type Job, type Spiel, type Stelle, type TabellenZeile, type Trainerwechselart, type Welt } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { vorstandsziel } from './post.ts';
import { fandruck } from './fans.ts';
import { haltung } from './vereinswelt.ts';
import { bekannterTrainer } from './ehemalige.ts';
import { landVon } from './lebenslauf.ts';
import { abgang, amtsende, findeNachfolger, pflegeMarkt, trainervertrag, verbaendewoche, type Umworben } from './trainerwelt.ts';
import { streuwert, Zufall } from './zufall.ts';
import { leereTaktik } from './taktiken.ts';
import { gesperrt as amtRuht, istCheftrainer, istCoTrainer, istJugendtrainer, istSpieler, unterChef, absetzbar } from './trainerteam.ts';
import { abgesetzt } from './besitz.ts';
import { beendeInterim, beginneInterim, interimsangebot, nachProfispiel, trainerurteil, trainerwoche } from './trainerarbeit.ts';

export const INTERIM = 'Interimstrainer', SCHONFRIST = 8, BEWAEHRUNG = 4;
const BERATER = 'Dein Berater';
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export function amt(w: Welt) { return amtsname(w); }
/** Geschätztes Jahresgehalt für das Amt. */
const ANTEIL: Record<Amt, number> = { jugendtrainer: 0.05, cotrainer: 0.15, trainer: 1, sportdirektor: 0.6, sportvorstand: 0.9, geschaeftsfuehrer: 1, praesident: 0.4, spieler: 1 };
export const lohn = (w: Welt, n: number, a = aktuell(w)) => Math.max(40_000, Math.round(250_000 * Math.exp((n - 62) * 0.15) * ANTEIL[a] / 10_000) * 10_000);

/** Um so viel darf der Ruf unter dem Niveau des Vereins liegen. Für Co-Trainer und Jugendtrainer stellen Vereine niedrigere Ansprüche. */
const NACHLASS: Record<Amt, number> = { jugendtrainer: 10, cotrainer: 5, trainer: 0, sportdirektor: 0, sportvorstand: 0, geschaeftsfuehrer: 0, praesident: 0, spieler: 0 };
/** Ergänzt die Laufbahn bei neuen Karrieren und bei Spielständen aus früheren Versionen. */
export function ergaenzeKarriere(w: Welt) {
  if (w.laufbahn) return;
  const n = niveau(w, w.verein);
  w.laufbahn = [{ verein: w.verein, amt: aktuell(w), von: w.datum }]; w.ruf = n - NACHLASS[aktuell(w)]; w.berater = { auftrag: 'offen', land: null };
  w.stellen = []; w.jobs = []; w.trainerfrei = []; w.vorstand = { vertrauen: 60, seit: w.datum }; w.vertrag = { bis: saisonEnde(w.saison + 1), gehalt: lohn(w, n) };
}

const ligaspiele = (w: Welt, seit: string) => w.spiele.filter(s => s.erg && s.datum >= seit && (s.h === w.verein || s.a === w.verein) && s.liga === meineLiga(w).id);
const punkte = (w: Welt, l: Spiel[]) => l.reduce((n, s) => { const d = (s.erg![0] - s.erg![1]) * (s.h === w.verein ? 1 : -1); return n + (d > 0 ? 3 : d === 0 ? 1 : 0); }, 0);
const rang = (w: Welt, verein: string, liga: string[]) => [...liga].sort((a, b) => niveau(w, b) - niveau(w, a)).indexOf(verein) + 1;

/** Nach jedem eigenen Spiel: Das Vertrauen folgt dem Ergebnis, gemessen an der Stärke des Gegners. */
export function nachSpiel(w: Welt, s: Spiel) {
  const v = w.vorstand; if (!v || !w.verein || istJugendtrainer(w) || istSpieler(w)) return;
  const heim = s.h === w.verein, g = heim ? s.a : s.h, d = (s.erg![0] - s.erg![1]) * (heim ? 1 : -1) || (s.elfer ? (s.elfer[0] - s.elfer[1]) * (heim ? 1 : -1) : 0);
  const erwartet = 1 / (1 + 10 ** (-(niveau(w, w.verein) - niveau(w, g) + (s.neutral ? 0 : heim ? 2.5 : -2.5)) / 13));
  if (istCoTrainer(w)) return nachProfispiel(w, s, d, erwartet);
  v.vertrauen = klemme(v.vertrauen + ((d > 0 ? 1 : d === 0 ? 0.45 : 0) - erwartet) * (w.modus === 'trainer' ? 8 : amtRang(aktuell(w)) > 1 ? 3 : 5) * (d < 0 ? 1 - einfluss(w, w.verein, 'praesident') * 0.12 : 1), 0, 100);
  if (v.frist && absetzbar(w)) {
    const l = ligaspiele(w, plusTage(v.frist.ab, 1)), p = punkte(w, l), rest = BEWAEHRUNG - l.length;
    if (p >= v.frist.punkte) { delete v.frist; v.vertrauen = Math.max(v.vertrauen, 45); nachricht(w, 'Der Vorstand spricht dir das Vertrauen aus', `Du hast ${p} ${p === 1 ? 'Punkt' : 'Punkte'} geholt und die Vorgabe erfüllt. Wir machen gemeinsam weiter.`, true, gremium(w)); }
    else if (p + rest * 3 < v.frist.punkte) entlasse(w, `Du solltest in ${BEWAEHRUNG} Ligaspielen mindestens ${v.frist.punkte} Punkte holen. Das ist nicht mehr möglich.`);
    return;
  }
  pruefe(w);
}
/** Einmal pro Woche: Der Tabellenplatz zählt im Vergleich zum Saisonziel. */
function vorstandswoche(w: Welt) {
  if (istSpieler(w)) return; if (unterChef(w)) return trainerwoche(w);
  const v = w.vorstand!, l = meineLiga(w), t = ligatabelle(l, w.spiele), platz = t.findIndex(x => x.verein === w.verein) + 1; if (!w.verein || t[platz - 1].sp < 6 || !w.ziel || w.datum.slice(5, 7) === '07') return;
  const soll = 62 + klemme((w.ziel - platz) * 5, -50, 30); v.vertrauen += (soll - v.vertrauen) * 0.07;
  if (w.modus === 'sportdirektor' && w.vereine[w.verein].konto < 0) v.vertrauen -= 1.5;
  v.vertrauen = klemme(v.vertrauen, 0, 100); if (!v.frist) pruefe(w);
}
function pruefe(w: Welt) {
  const v = w.vorstand!; if (v.vertrauen > 50) delete v.gewarnt; if (!absetzbar(w)) { delete v.frist; return; }
  if (ligaspiele(w, v.seit).length < SCHONFRIST) return;
  if (v.vertrauen < 22) {
    const offen = w.spiele.filter(s => !s.erg && s.liga === meineLiga(w).id && (s.h === w.verein || s.a === w.verein)).length; if (offen < BEWAEHRUNG) return; // Dann zählt das Urteil am Saisonende.
    const l = meineLiga(w).vereine, q = rang(w, w.verein, l) / l.length, soll = q < 0.25 ? 7 : q < 0.6 ? 5 : 4; v.frist = { ab: w.datum, punkte: soll };
    nachricht(w, 'Krisengespräch', `So kann es nicht weitergehen. Aus den nächsten ${BEWAEHRUNG} Ligaspielen erwarten wir mindestens ${soll} Punkte. Sonst müssen wir uns trennen.`, true, gremium(w));
  } else if (v.vertrauen < 38 && !v.gewarnt) { v.gewarnt = w.datum; nachricht(w, 'Deine Arbeit steht auf dem Prüfstand', 'Wir sind mit der Entwicklung nicht zufrieden. Wenn die Ergebnisse nicht besser werden, müssen wir über deine Zukunft sprechen.', true, gremium(w)); }
}

/** Verlässt den Verein. Danach ist der Nutzer ohne Verein, bis er ein Angebot annimmt. */
export function verlasse(w: Welt, grund: string) {
  const v = w.vereine[w.verein], z = w.laufbahn!.at(-1)!; z.bis = w.datum; z.grund = grund; w.letzteLiga = v.liga;
  if (istCheftrainer(w)) { v.trainer = INTERIM; v.taktik.auto = true; leereTaktik(v.taktik); } beendeInterim(w); delete w.arbeit;
  w.stellen = w.stellen!.filter(s => s.verein !== v.id); delete w.anfrage; delete w.sperre; if (w.fuehrung) w.fuehrung.freigaben = []; w.stellen.push({ verein: v.id, amt: aktuell(w), seit: w.datum, bis: plusTage(w.datum, 14) });
  if (v.trainer === INTERIM && !w.stellen.some(s => s.verein === v.id && s.amt === 'trainer')) w.stellen.push({ verein: v.id, amt: 'trainer', seit: w.datum, bis: plusTage(w.datum, 21) });
  w.wuensche = []; w.angebote = []; w.gespraeche = {}; for (const p of w.post) if (p.antworten && p.beantwortet === undefined) delete p.antworten;
  w.jobs = w.jobs!.filter(j => j.verein !== v.id); delete w.vorstand!.frist; delete w.vorstand!.gewarnt; delete w.vertrag; delete w.ziel; w.verein = ''; if (!w.besitz) oeffneVerbaende(w, verbandssaat(w));
}
export function entlasse(w: Welt, grund: string) {
  if (w.besitz) return abgesetzt(w, grund);
  const name = vereinsName(w, w.verein); verlasse(w, 'Entlassen'); w.ruf = w.ruf! - 1.5;
  nachricht(w, aktuell(w) === 'praesident' ? 'Du bist abgewählt' : `${name} trennt sich von dir`, `${grund} Du bist ab sofort nicht mehr ${amt(w)}. Wir danken dir für deine Arbeit.`, true, gremium(w));
  nachricht(w, 'Kopf hoch', 'Ich höre mich sofort bei anderen Vereinen um. Lass die Zeit weiterlaufen, ich melde mich, sobald es ein Angebot gibt. Unter „Karriere“ kannst du dich auch selbst bewerben.', false, BERATER);
}
export function tritZurueck(w: Welt) { if (w.besitz) throw new Error('Als Klubbesitzer gibst du den Verein ab, indem du deine Anteile verkaufst.'); if (istSpieler(w)) throw new Error('Als Spieler wechselst du über ein Angebot den Verein. Äußere dafür einen Wechselwunsch.'); if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); const name = vereinsName(w, w.verein); verlasse(w, 'Zurückgetreten'); w.ruf = w.ruf! - 0.5; nachricht(w, 'Dein Rücktritt', `Du bist als ${amt(w)} von ${name} zurückgetreten. Ich suche jetzt einen neuen Verein für dich.`, false, BERATER); }

/** Am 1. Juli: Urteil über die abgelaufene Saison, danach das Ende des eigenen Vertrags. */
export function saisonurteil(w: Welt, platz: number, abstieg: boolean, titel: number) {
  if (istSpieler(w)) return; // Über Spieler urteilt spielerkarriere.ts
  if (!w.verein || !w.vorstand) return;
  sponsorbonus(w, platz <= (w.ziel ?? 0));
  const v = w.vorstand, ziel = w.ziel ?? platz, name = vereinsName(w, w.verein); delete v.frist; delete v.gewarnt;
  const unten = unterChef(w); w.ruf = w.ruf! + (unten ? trainerurteil(w, platz, titel) : klemme((ziel - platz) * 0.35, -2, 2.5) + titel * 1.2 + (niveau(w, w.verein) - w.ruf!) * 0.2);
  const kurz = tageZwischen(v.seit, w.datum) < 90;
  if (!unten && !kurz && absetzbar(w) && ((abstieg && v.vertrauen < 50) || (platz > ziel + 4 && v.vertrauen < 35))) return entlasse(w, abstieg ? 'Nach dem Abstieg wollen wir einen Neuanfang.' : `Wir haben die Saison auf Platz ${platz} beendet. Das Ziel war Platz ${ziel}.`);
  if (w.vertrag && w.vertrag.bis < w.datum) { verlasse(w, 'Vertrag ausgelaufen'); nachricht(w, 'Dein Vertrag ist ausgelaufen', `Die Zeit bei ${name} ist vorbei. Ich suche jetzt einen neuen Verein für dich.`, true, BERATER); return; }
  // Wer überzeugt, dem trägt der Verein von selbst das nächste Amt an.
  const naechstes = w.vereint ? undefined : AEMTER[AEMTER.indexOf(aktuell(w) as (typeof AEMTER)[number]) + 1]; if (v.vertrauen >= 78 && naechstes && naechstes !== 'praesident' && !amtshindernis(w, naechstes)) bieteAmt(w, naechstes, lohn(w, niveau(w, w.verein), naechstes), 'Wir sind sehr zufrieden mit dir und möchten dir mehr Verantwortung geben.');
  v.vertrauen = klemme(55 + (v.vertrauen - 50) * 0.4 + titel * 6, 35, 85);
}
/** Am 1. März des letzten Vertragsjahres bietet der Verein eine Verlängerung an, wenn der Vorstand zufrieden ist. */
export function eigenerVertrag(w: Welt) {
  if (istSpieler(w)) return;
  if (w.verein && w.datum.endsWith('-06-01') && w.vertrag?.bis === saisonEnde(w.saison) && w.post.some(p => p.beantwortet === undefined && p.antworten?.[0].art === 'verlaengern')) nachricht(w, 'Deine Antwort fehlt noch', `Der Verein wartet auf deine Entscheidung zur Verlängerung. Ohne Unterschrift endet dein Vertrag am ${zeige(w.vertrag.bis)}. Antworten kannst du unter „Nachrichten“.`, true, BERATER);
  if (!w.verein || !w.vertrag || !w.datum.endsWith('-03-01') || w.vertrag.bis !== saisonEnde(w.saison)) return;
  if (w.vorstand!.vertrauen < 45) { nachricht(w, 'Dein Vertrag läuft aus', `Wir werden deinen Vertrag nach dem ${zeige(w.vertrag.bis)} nicht verlängern.`, true, gremium(w)); return; }
  const gehalt = Math.max(w.vertrag.gehalt, Math.round(lohn(w, niveau(w, w.verein)) * 1.1 / 10_000) * 10_000);
  nachricht(w, 'Wir möchten mit dir verlängern', `Dein Vertrag endet am ${zeige(w.vertrag.bis)}. Wir bieten dir zwei weitere Jahre und ${geld(gehalt)} im Jahr.`, true, gremium(w));
  w.post[0].antworten = [{ text: 'Ich unterschreibe.', art: 'verlaengern' }, { text: 'Ich möchte danach etwas Neues machen.', art: 'auslaufen' }]; w.post[0].gehalt = gehalt;
}
export function antworteVorstand(w: Welt, art: 'verlaengern' | 'auslaufen', gehalt: number): string {
  if (!w.verein || !w.vertrag || w.vertrag.bis !== saisonEnde(w.saison)) return 'Dieses Angebot gilt nicht mehr.';
  if (art === 'auslaufen') return `Dein Vertrag endet am ${zeige(w.vertrag.bis)}.`;
  w.vertrag = { bis: saisonEnde(w.saison + 2), gehalt }; w.vorstand!.vertrauen = klemme(w.vorstand!.vertrauen + 5, 0, 100); return `Du hast bis ${zeige(w.vertrag.bis)} verlängert.`;
}
const geld = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString('de', { maximumFractionDigits: 2 })} Mio. €` : `${Math.round(n / 1000)}.000 €`;

/** Passt der Verein zum Ruf des Nutzers? Über 0 heißt, der Verein wäre ein Aufstieg. */
const abstand = (w: Welt, verein: string) => niveau(w, verein) - NACHLASS[gesucht(w)] - w.ruf!;
const gesperrt = (w: Welt, verein: string) => verein === w.verein || w.laufbahn!.some(l => l.verein === verein && l.bis && tageZwischen(l.bis, w.datum) < 540);
/** Einschätzung des Beraters zu einer Bewerbung */
export const chance = (w: Welt, verein: string) => { if (gesperrt(w, verein)) return 'keine' as const; const q = erfolg(w, verein); return q > 0.6 ? 'gut' as const : q > 0.25 ? 'offen' as const : 'gering' as const; };
const erfolg = (w: Welt, verein: string) => klemme(0.6 - abstand(w, verein) * 0.09, 0.03, 0.95);
function biete(w: Welt, verein: string, z: Zufall, warum: string) {
  const was = gesucht(w), j: Job = { id: w.zaehler++, verein, amt: was, jahre: z.zahl(2, 3), gehalt: lohn(w, niveau(w, verein), was), frist: plusTage(w.datum, 14) }; w.jobs!.push(j);
  nachricht(w, `${vereinsName(w, verein)} will dich`, `${warum} ${vereinsName(w, verein)} bietet dir einen Vertrag als ${AMTSNAME[was]} über ${j.jahre} Jahre mit ${geld(j.gehalt)} im Jahr. Das Angebot gilt bis ${zeige(j.frist)}. Du findest es unter „Karriere“.`, true, BERATER);
}
/** Einmal pro Woche: Vorstand, Trainerwechsel bei anderen Vereinen, Bewerbungen und Angebote. */
export function karrierewoche(w: Welt, z: Zufall) {
  if (!w.laufbahn) return;
  for (const j of w.jobs!) if (j.frist <= w.datum) nachricht(w, `Angebot von ${vereinsName(w, j.verein)} abgelaufen`, 'Der Verein hat sich anders entschieden.', false, BERATER);
  w.jobs = w.jobs!.filter(j => j.frist > w.datum);
  vorstandswoche(w); interneBewerbung(w, z); if (!istSpieler(w) && !w.besitz && (!amtRuht(w) || w.nationaltrainer)) verbandswoche(w, z); trainervertrag(w, z); pflegeMarkt(w);
  const tabellen = w.ligen.map(l => [l, ligatabelle(l, w.spiele)] as const);
  besetze(w, z, tabellen.map(x => x[1])); oeffne(w, z, tabellen); verbaendewoche(w); if (istSpieler(w) || w.besitz) return; // Vereine werben hier um Trainer und Funktionäre
  const frei = !w.verein && !w.nationaltrainer, auftrag = frei ? 'aktiv' : w.berater!.auftrag; if (frei) w.ruf = Math.max(50, w.ruf! - 0.05);
  if (amtRuht(w)) return; // Während einer Sperre stellt kein Verein den Nutzer ein.
  for (const s of w.stellen!) if (s.antwortAm && s.antwortAm <= w.datum) {
    delete s.antwortAm; s.abgelehnt = true; if (w.jobs.some(j => j.verein === s.verein)) continue;
    if (z.chance(erfolg(w, s.verein))) biete(w, s.verein, z, 'Deine Bewerbung war erfolgreich.');
    else nachricht(w, `Absage von ${vereinsName(w, s.verein)}`, 'Der Verein hat sich für einen anderen Kandidaten entschieden.', false, BERATER);
  }
  // Direkt nach dem Amtsantritt bleibt es ruhig.
  if (w.jobs.length >= 3 || (!frei && tageZwischen(w.laufbahn.at(-1)!.von, w.datum) < 120)) return;
  const passt = (id: string) => !gesperrt(w, id) && !w.jobs!.some(j => j.verein === id), a = (id: string) => abstand(w, id), wunsch = (id: string) => !w.berater!.land || landVon(w, id) === w.berater!.land;
  const offen = w.stellen!.filter(s => s.amt === gesucht(w) && !s.abgelehnt && !s.antwortAm && passt(s.verein) && a(s.verein) < 4 && a(s.verein) > (!w.verein ? -16 : -5) && (!w.verein || a(s.verein) > abstand(w, w.verein) - 3));
  const nah = offen.filter(s => wunsch(s.verein)), l = nah.length ? nah : auftrag === 'aktiv' ? offen : [];
  if (l.length && z.chance({ ruhig: 0.05, offen: 0.18, aktiv: 0.5 }[auftrag])) { biete(w, z.aus(l).verein, z, auftrag === 'aktiv' ? 'Ich habe mich umgehört und Erfolg gehabt.' : 'Ein Verein hat sich bei mir gemeldet.'); return; }
  // Wer lange ohne Verein ist, bekommt über den Berater auf jeden Fall wieder eine Chance.
  const seit = w.laufbahn.at(-1)!.bis; if (!frei || !seit || w.jobs.length || tageZwischen(seit, w.datum) < 42 || !z.chance(0.4)) return;
  const alle = w.ligen.flatMap(x => x.vereine).filter(id => passt(id) && a(id) < 0), nahe = alle.filter(wunsch), wahl = (nahe.length ? nahe : alle).sort((x, y) => a(y) - a(x)).slice(0, 12);
  if (wahl.length) { const id = z.aus(wahl); macheFrei(w, id, gesucht(w)); biete(w, id, z, 'Das hat gedauert, aber jetzt gibt es eine neue Aufgabe.'); }
}
/** Nach der Karriere als Spieler: erste Angebote als Co-Trainer oder Jugendtrainer, zuerst von früheren Vereinen. */
export function nachSpielerlaufbahn(w: Welt, beste: number) {
  const alt = w.verein, l = w.laufbahn!; if (alt) { l.at(-1)!.bis = w.datum; l.at(-1)!.grund = 'Karriere beendet'; w.letzteLiga = w.vereine[alt].liga; }
  setzeAmt(w, 'cotrainer'); w.verein = ''; delete w.ziel; w.ruf = klemme(beste - 8, 45, 82); w.jobs = []; w.vorstand = { vertrauen: 60, seit: w.datum }; ergaenzeStab(w);
  const z = new Zufall(streuwert(`${w.saat}/${w.datum}/danach`)), frueher = [...new Set(l.map(x => x.verein).reverse())].filter(id => w.vereine[id]), rest = w.ligen.filter(x => x.art !== 'u21').flatMap(x => x.vereine).filter(id => !frueher.includes(id) && Math.abs(niveau(w, id) - w.ruf! - 3) < 5), wahl = [...frueher.slice(0, 2), ...(rest.length ? [z.aus(rest)] : [])];
  wahl.forEach((id, i) => { const was: Amt = i === 1 ? 'jugendtrainer' : 'cotrainer'; if (was === 'jugendtrainer' && w.vereine[id].hauptverein) return; const j: Job = { id: w.zaehler++, verein: id, amt: was, jahre: 2, gehalt: lohn(w, niveau(w, id), was), frist: plusTage(w.datum, 28) }; w.jobs!.push(j); nachricht(w, `${vereinsName(w, id)} möchte dich behalten`.replace('möchte dich behalten', l.some(x => x.verein === id) ? 'möchte dich zurück' : 'will dich'), `${vereinsName(w, id)} bietet dir den Einstieg als ${AMTSNAME[was]} über 2 Jahre mit ${geld(j.gehalt)} im Jahr. Das Angebot gilt bis ${zeige(j.frist)}.`, true, BERATER); });
}
export function macheFrei(w: Welt, id: string, was: Stelle['amt'], tage = 21, art: Trainerwechselart = 'entlassen', grund?: string) {
  if (w.stellen!.some(s => s.verein === id && s.amt === was)) return;
  const v = w.vereine[id]; if (was === 'trainer') { if (art !== 'abgeworben' && art !== 'verband' && art !== 'ruhestand' && v.trainer && v.trainer !== INTERIM && !w.trainerfrei!.includes(v.trainer)) w.trainerfrei!.push(v.trainer); amtsende(w, v, art, grund); v.trainer = INTERIM; }
  w.stellen!.push({ verein: id, amt: was, seit: w.datum, bis: plusTage(w.datum, tage) }); if (was === 'trainer' && id === w.verein) beginneInterim(w);
}
type Tabellen = (readonly [Welt['ligen'][number], TabellenZeile[]])[];
/** KI-Vereine trennen sich von Trainern und Sportdirektoren, wenn sie weit unter ihren Möglichkeiten stehen oder die Saison endet. Wann ein Trainer geht, steht in trainerwelt.ts. */
function oeffne(w: Welt, z: Zufall, tabellen: Tabellen) {
  const sommer = w.datum.slice(5) > '05-20' && w.datum.slice(5) < '06-25';
  for (const [l, t] of tabellen) {
    if (t[0].sp < SCHONFRIST) continue; const r = [...l.vereine].map(id => [id, niveau(w, id)] as const).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    t.forEach((x, i) => {
      const eigener = x.verein === w.verein; if (eigener && (istCheftrainer(w) || w.interim)) return; const zuTief = i - r.indexOf(x.verein), druck = haltung(w, x.verein).druck, name = w.vereine[x.verein].trainer, selbst = eigener && !unterChef(w);
      const weg = w.stellen!.some(s => s.verein === x.verein && s.amt === 'trainer') ? null : abgang(w, z, { verein: x.verein, zuTief: zuTief * 18 / Math.max(10, t.length), druck: druck * fandruck(w, x.verein), sommer, selbst });
      if (weg) {
        const v = vereinsName(w, x.verein), bis = selbst ? 'Suche unter „Personal und Ämter“ einen Nachfolger, sonst entscheidet der Vorstand.' : istJugendtrainer(w) ? 'Bis ein Nachfolger gefunden ist, übernimmt ein Interimstrainer. Für die Jugend ändert sich nichts.' : '', grund = weg.grund ? ` ${weg.grund}` : '';
        if (eigener) nachricht(w, weg.art === 'entlassen' ? `Trennung von ${name}` : weg.art === 'zurueck' ? `${name} tritt zurück` : weg.art === 'ruhestand' ? `${name} beendet die Laufbahn` : `Der Vertrag von ${name} endet`, `${weg.art === 'entlassen' ? `Wir stehen auf Platz ${i + 1} und wollen einen Neuanfang.` : weg.art === 'zurueck' ? `${name} hat uns um die Auflösung des Vertrags gebeten.${grund}` : weg.art === 'ruhestand' ? `${name} hört nach dieser Saison als Trainer auf.` : `${name} verlässt uns nach dieser Saison.`} ${bis}`.trim(), true, 'Vorstand');
        macheFrei(w, x.verein, 'trainer', z.zahl(12, 28), weg.art, weg.grund);
        if (!eigener && l === meineLiga(w)) nachricht(w, weg.art === 'entlassen' ? `${v} entlässt ${name}` : weg.art === 'zurueck' ? `${name} tritt bei ${v} zurück` : weg.art === 'ruhestand' ? `${name} beendet die Laufbahn` : `${name} verlässt ${v}`, `Der Verein steht auf Platz ${i + 1}.${grund} Bis ein Nachfolger gefunden ist, übernimmt ein Interimstrainer.`, false, 'Liga');
      }
      const p = (zuTief >= 5 ? (zuTief - 3) * 0.007 * druck : 0) + (sommer ? 0.012 : 0); if (!eigener && gesucht(w) !== 'trainer' && z.chance(p * 0.5 + (amtRang(gesucht(w)) < 0 ? 0.0015 : 0))) macheFrei(w, x.verein, gesucht(w), 28);
    });
  }
}
/** Freie Trainerstellen neu besetzen: mit einem früheren Spieler, einem vereinslosen Trainer, einem erfolgreichen Trainer eines kleineren Vereins oder einem Neuling. */
function besetze(w: Welt, z: Zufall, tabellen: TabellenZeile[][]) {
  let liste: Umworben[] | null = null;
  const umworben = () => liste ??= tabellen.flatMap(t => t.slice(0, Math.ceil(t.length / 3))).map(x => x.verein).filter(id => (id !== w.verein || (!istCheftrainer(w) && !!w.vorstand && w.vorstand.seit < plusTage(w.datum, -120))) && !w.vereine[id].hauptverein && w.vereine[id].trainer !== INTERIM && (w.trainer?.[w.vereine[id].trainer]?.seit ?? '') < plusTage(w.datum, -200)).map(id => ({ name: w.vereine[id].trainer, verein: id, n: niveau(w, id), land: landVon(w, id) }));
  for (const s of w.stellen!.filter(s => s.bis <= w.datum)) {
    w.stellen = w.stellen!.filter(x => x !== s); if (s.amt !== 'trainer' || s.verein === w.verein && istCheftrainer(w)) continue;
    if (s.verein === w.verein && interimsangebot(w)) { s.bis = plusTage(w.datum, 14); w.stellen.push(s); continue; }
    const v = w.vereine[s.verein], bekannt = bekannterTrainer(w, v, z), neu = bekannt ? { name: bekannt } : findeNachfolger(w, z, v, s.seit, umworben().filter(u => w.vereine[u.verein].trainer === u.name)), von = neu && 'von' in neu ? neu.von ?? '' : '';
    if (!neu) { s.bis = plusTage(w.datum, 14); w.stellen.push(s); continue; } const name = neu.name; if (von) macheFrei(w, von, 'trainer', z.zahl(10, 24), 'abgeworben'); w.trainerfrei = w.trainerfrei!.filter(x => x !== name);
    if (v.id === w.verein && w.interim) { beendeInterim(w); nachricht(w, `${name} ist unser neuer Cheftrainer`, 'Danke, dass du eingesprungen bist. Ab heute arbeitest du wieder als Co-Trainer.', true, 'Vorstand'); }
    const kommt = von ? `Der Trainer kommt von ${vereinsName(w, von)}.` : w.trainer?.[name]?.erfunden && !w.trainer[name].frei && !w.geschichte?.trainer[name] ? 'Es ist die erste Stelle als Cheftrainer.' : 'Der Trainer war zuletzt ohne Verein.';
    setzeTrainer(w, v, name, von || undefined); w.jobs = w.jobs!.filter(j => j.verein !== v.id || (j.amt ?? w.modus) !== 'trainer');
    if (von === w.verein && von) nachricht(w, `${name} verlässt uns`, `${v.name} hat unseren Trainer abgeworben. ${unterChef(w) ? 'Der Vorstand sucht einen Nachfolger.' : 'Ein Interimstrainer übernimmt. Suche unter „Personal und Ämter“ einen Nachfolger, sonst entscheidet der Vorstand.'}`, true, 'Vorstand');
    if (v.liga === meineLiga(w).id || (von && von === w.verein)) nachricht(w, `${name} übernimmt ${v.name}`, kommt, false, 'Liga');
  }
}

const pruefeSperre = (w: Welt) => { if (amtRuht(w)) throw new Error(`Du bist bis zum ${zeige(w.privat!.sperre!.bis)} gesperrt.`); };
export function bewirb(w: Welt, verein: string) {
  pruefeSperre(w);
  const s = w.stellen!.find(x => x.verein === verein && x.amt === gesucht(w)); if (!s) throw new Error('Diese Stelle ist nicht mehr frei.');
  if (gesperrt(w, verein)) throw new Error('Dieser Verein stellt dich zurzeit nicht ein.'); if (s.antwortAm) throw new Error('Du hast dich dort schon beworben.'); if (s.abgelehnt) throw new Error('Dieser Verein hat sich schon entschieden.');
  s.antwortAm = plusTage(w.datum, 3); if (s.bis < plusTage(w.datum, 12)) s.bis = plusTage(w.datum, 12);
}
export function lehneAb(w: Welt, id: number) { const j = w.jobs!.find(x => x.id === id); w.jobs = w.jobs!.filter(x => x !== j); const s = w.stellen!.find(x => x.verein === j?.verein && x.amt === (j?.amt ?? w.modus)); if (s) s.abgelehnt = true; }
/** Nimmt ein Angebot an und wechselt sofort den Verein. */
export function nimmAn(w: Welt, id: number) {
  pruefeSperre(w);
  const j = w.jobs!.find(x => x.id === id); if (!j || j.frist < w.datum) throw new Error('Dieses Angebot gilt nicht mehr.');
  if (w.spiele.some(s => s.datum === w.datum && !s.erg && w.verein && (s.h === w.verein || s.a === w.verein))) throw new Error('Heute ist noch ein Spiel. Danach kannst du wechseln.');
  if (j.verein === w.verein) return wechsleAmt(w, j);
  if (w.nationaltrainer && w.turniere?.some(t => t.phase !== 'fertig' && t.kader[w.nationaltrainer!.land] && !t.raus.includes(w.nationaltrainer!.land))) throw new Error('Während eines Turniers kannst du den Verband nicht verlassen.');
  legeNieder(w, 'Zu einem Verein gewechselt'); delete w.verband; if (w.verein) verlasse(w, 'Zu einem anderen Verein gewechselt'); setzeAmt(w, j.amt ?? w.modus);
  const v = w.vereine[j.verein], alt = v.trainer; w.verein = v.id; w.jobs = []; w.stellen = w.stellen!.filter(s => !(s.verein === v.id && s.amt === aktuell(w)));
  for (const s of w.stellen) { delete s.antwortAm; delete s.abgelehnt; }
  if (istCheftrainer(w)) { if (alt && alt !== INTERIM && !w.trainerfrei!.includes(alt)) w.trainerfrei!.push(alt); amtsende(w, v, 'entlassen'); v.trainer = w.nutzer; v.taktik.auto = false; leereTaktik(v.taktik); }
  Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation)); w.wuensche = [];
  w.laufbahn!.push({ verein: v.id, amt: aktuell(w), von: w.datum }); ergaenzeStab(w); w.vorstand = { vertrauen: 60, seit: w.datum };
  // Zwischen dem 1. Januar und dem Saisonende beginnt die Laufzeit erst mit der nächsten Saison.
  w.vertrag = { bis: saisonEnde(w.saison + j.jahre - (w.datum.slice(5) < '07-01' ? 0 : 1)), gehalt: j.gehalt };
  nachricht(w, `Willkommen bei ${v.name}`, w.vereint ? 'Du bist unser neuer Cheftrainer und Sportdirektor. Du planst den Kader und stellst auf.' : istCheftrainer(w) ? 'Du bist unser neuer Cheftrainer. Die Aufstellung ist ein Vorschlag deiner Co-Trainer, du kannst sie sofort ändern.' : `Du bist jetzt ${amt(w)}. ${unterChef(w) ? `${AUFGABEN[aktuell(w)]} ` : ''}Die Mannschaft betreut ${v.trainer === INTERIM ? 'zurzeit ein Interimstrainer' : `Trainer ${v.trainer}`}.`, false, gremium(w));
  const t = ligatabelle(meineLiga(w), w.spiele), platz = t.findIndex(x => x.verein === v.id) + 1; vorstandsziel(w, t[0].sp > 5 ? Math.max(1, platz - 3) : 1);
}
export const waehlbareLaender = (w: Welt) => [...new Set(w.ligen.map(l => l.land))];
/** Entscheidung über eine Bewerbung im eigenen Verein. Das Vertrauen gibt den Ausschlag. */
function interneBewerbung(w: Welt, z: Zufall) {
  const a = w.anfrage; if (!a || a.am > w.datum || !w.verein) return; delete w.anfrage; const wahl = a.amt === 'praesident';
  if (z.chance(klemme((w.vorstand!.vertrauen - 40) / 45, 0.05, 0.95))) return bieteAmt(w, a.amt, lohn(w, niveau(w, w.verein), a.amt), wahl ? 'Die Mitglieder haben dich gewählt.' : 'Deine Bewerbung war erfolgreich.');
  w.sperre = plusTage(w.datum, 180); nachricht(w, wahl ? 'Die Wahl ist verloren' : 'Deine Bewerbung ist abgelehnt', wahl ? 'Die Mehrheit der Mitglieder hat anders gestimmt. Du bleibst in deinem jetzigen Amt.' : 'Wir möchten, dass du in deinem jetzigen Amt weitermachst. In einem halben Jahr können wir neu sprechen.', true, 'Vorstand');
}
/** Neues Amt im selben Verein. Vertrauen und Verein bleiben, Aufgaben und Rechte ändern sich. */
function wechsleAmt(w: Welt, j: Job) {
  const alt = aktuell(w) as (typeof AEMTER)[number], neu = j.amt! as typeof alt, v = w.vereine[w.verein], l = w.laufbahn!.at(-1)!; l.bis = w.datum; l.grund = 'Neues Amt im Verein'; w.jobs = w.jobs!.filter(x => x.verein !== v.id); beendeInterim(w);
  if (alt === 'trainer') { v.taktik.auto = true; leereTaktik(v.taktik); v.trainer = INTERIM; w.wuensche = []; w.stellen!.push({ verein: v.id, amt: 'trainer', seit: w.datum, bis: plusTage(w.datum, 28) }); }
  if (neu === 'trainer') { if (v.trainer !== INTERIM) w.trainerfrei!.push(v.trainer); amtsende(w, v, 'entlassen'); v.trainer = w.nutzer; v.taktik.auto = false; leereTaktik(v.taktik); w.stellen = w.stellen!.filter(s => s.verein !== v.id); w.angebote = []; }
  setzeAmt(w, neu); rueckeNach(w, alt, neu); w.laufbahn!.push({ verein: v.id, amt: neu, von: w.datum }); w.ruf = w.ruf! + 0.5; w.vorstand = { vertrauen: Math.max(60, w.vorstand!.vertrauen - 5), seit: w.datum };
  if (w.berater) delete w.berater.amt; w.vertrag = { bis: saisonEnde(w.saison + j.jahre - (w.datum.slice(5) < '07-01' ? 0 : 1)), gehalt: j.gehalt };
  nachricht(w, `Du bist jetzt ${amt(w)}`, `${AUFGABEN[neu]}${alt !== 'trainer' ? '' : unterChef(w) ? ' Der Vorstand sucht einen neuen Cheftrainer.' : ' Als Erstes brauchen wir einen neuen Trainer. Solange übernimmt ein Interimstrainer.'}`, false, gremium(w));
}
