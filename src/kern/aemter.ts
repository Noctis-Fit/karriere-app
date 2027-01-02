/**
 * Ämter des Nutzers: Aufstieg im Verein und die Befugnisse der Vereinsführung.
 * `modus` unterscheidet weiter nur Trainer und Vereinsführung, `amt` nennt das genaue Amt.
 */
import { buche } from './finanzen.ts';
import { medienthema } from './medien.ts';
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { geplanterLohn, hindernis, preis, abloesefrei, vereinbare, zeigeGeld } from './markt.ts';
import { neueKlausel, provision } from './klauseln.ts';
import { amtRang, hatPraesident } from './stab.ts';
import { istCoTrainer, istJugendtrainer, istSpieler, pruefeMitglieder } from './trainerteam.ts';
import { AEMTER, type Amt, type Freigabe, type Fuehrung, type Spieler, type Strategie, type Verein, type Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import { unterAuflagen } from './wirtschaft.ts';
import { streuwert, Zufall } from './zufall.ts';

export const AMTSNAME: Record<Amt, string> = { jugendtrainer: 'Jugendtrainer', cotrainer: 'Co-Trainer', trainer: 'Cheftrainer', sportdirektor: 'Sportdirektor', sportvorstand: 'Geschäftsführer Sport', geschaeftsfuehrer: 'Geschäftsführer', praesident: 'Präsident', spieler: 'Spieler' };
export const AUFGABEN: Record<Amt, string> = {
  jugendtrainer: 'Du betreust die U19 oder die U17: Aufstellung, Taktik, Eingriffe im Spiel und Training. Talente empfiehlst du dem Cheftrainer.',
  cotrainer: 'Du leitest das Training der Profis, berätst den Cheftrainer vor und während der Spiele und springst ein, wenn er gehen muss.',
  trainer: 'Aufstellung, Taktik, Einzelanweisungen, Eingriffe im Spiel, Wunschspieler und der eigene Stab.',
  sportdirektor: 'Transfers, Leihen, Verträge, Scouting, Trainersuche, Stab, Haushalt und Ausbau.',
  sportvorstand: 'Alles aus dem Amt des Sportdirektors, dazu sportliche Strategie, Gehaltsrahmen und die Wahl des Sportdirektors. Transfers kannst du abgeben.',
  geschaeftsfuehrer: 'Haushalt, Sponsoren, Stadion, sportliche Strategie und die Besetzung der sportlichen Leitung. Die Transfers führt der Sportdirektor, du gibst große Summen frei.',
  praesident: 'Vereinsziele, Geschäftsführung, Investoren und Großprojekte. Dein Rückhalt bei den Mitgliedern entscheidet über die Wiederwahl.',
  spieler: 'Du spielst selbst: Training, Gespräche mit dem Trainer, Vertrag und deine Szenen im Spiel. Aufstellung und Transfers des Vereins bestimmen andere.',
};
export const aktuell = (w: Welt): Amt => w.amt ?? w.modus;
/** Amt zu Beginn, für Stationen aus alten Spielständen ohne eigene Angabe */
export const anfangsamt = (w: Welt): Amt => w.start === 'besitzer' ? 'praesident' : !w.start || w.start === 'alles' ? w.modus : w.start;
/** Bezeichnung des Nutzers, im gemeinsamen Modus mit allen Aufgaben */
export const amtsname = (w: Welt) => w.besitz ? 'Klubbesitzer' : w.vereint ? w.ich ? 'Spielertrainer und Sportdirektor' : 'Cheftrainer und Sportdirektor' : AMTSNAME[aktuell(w)];
export const gremium = (w: Welt) => w.besitz ? w.besitz.mitglieder ? 'Mitgliederversammlung' : w.besitz.anteil < 50 ? 'Gesellschafter' : 'Geschäftsführung' : aktuell(w) === 'praesident' ? 'Mitgliederversammlung' : aktuell(w) === 'geschaeftsfuehrer' ? 'Aufsichtsrat' : istJugendtrainer(w) ? 'Jugendleiter' : istCoTrainer(w) && !w.interim || istSpieler(w) ? 'Cheftrainer' : 'Vorstand';
export function setzeAmt(w: Welt, a: Amt) { w.amt = a; w.modus = amtRang(a) <= 0 ? 'trainer' : 'sportdirektor'; delete w.interim; delete w.arbeit; if (w.jugend) delete w.jugend.taktik; if (w.fuehrung) { w.fuehrung.delegiert = amtRang(a) >= 3; w.fuehrung.freigaben = []; } }
/** Tage, die der Nutzer schon gearbeitet hat, auf Wunsch nur in einem Amt. */
const dienst = (w: Welt, a?: Amt) => w.laufbahn!.filter(l => !a || (l.amt ?? anfangsamt(w)) === a).reduce((n, l) => n + tageZwischen(l.von, l.bis ?? w.datum), 0);
/** Ämter, für die andere Vereine den Nutzer nehmen: bekannte Ämter und nach zwei Jahren die nächste Stufe. Präsident wird man nur im eigenen Verein. */
export function suchbar(w: Welt): Amt[] { if (w.vereint) return ['sportdirektor']; const da = AEMTER.filter(a => a === aktuell(w) || dienst(w, a) > 0), hoch = Math.max(...da.map(amtRang)); return AEMTER.filter(a => a !== 'praesident' && (da.includes(a) || (amtRang(a) === hoch + 1 && dienst(w) >= 700) || (a === 'cotrainer' && hoch === 0 && !w.verein))); }
export const gesucht = (w: Welt): Amt => { if (istSpieler(w)) return 'trainer'; const l = suchbar(w), a = w.berater?.amt ?? aktuell(w); return l.includes(a) ? a : l.at(-1) ?? 'geschaeftsfuehrer'; };

/** Warum der Nutzer dieses Amt im eigenen Verein noch nicht bekommt. null: Bewerbung ist möglich. */
export function amtshindernis(w: Welt, a: Amt): string | null {
  const jetzt = aktuell(w), r = amtRang(a), c = amtRang(jetzt); if (!w.verein || a === jetzt) return 'Dieses Amt hast du schon.';
  if (w.vereint) return 'In dieser Karriere behältst du alle Aufgaben gleichzeitig.'; if (istSpieler(w)) return 'Ein Amt kannst du nach deiner Karriere als Spieler übernehmen.';
  if (a === 'praesident' && !hatPraesident(w, w.verein)) return 'Dieser Verein hat keinen Präsidenten.'; if (w.anfrage) return 'Über deine letzte Bewerbung ist noch nicht entschieden.';
  if (w.jobs!.some(j => j.verein === w.verein)) return 'Es liegt schon ein Angebot des Vereins vor.';
  if (a === 'praesident' ? c < 2 : r > c + 1) return `Zuerst musst du ${AMTSNAME[a === 'praesident' ? 'sportvorstand' : AEMTER[AEMTER.indexOf(a as (typeof AEMTER)[number]) - 1]]} werden.`;
  if (a === 'trainer' && c === -1 && !w.interim && !['05', '06', '07'].includes(w.datum.slice(5, 7))) return `${w.vereine[w.verein].trainer} ist im Amt. Bewerben kannst du dich ab Mai. Muss der Cheftrainer vorher gehen, übernimmst du als Interimstrainer.`;
  const seit = w.laufbahn!.at(-1)!.von, tage = tageZwischen(seit, w.datum); if (tage < 300) return `Möglich ab ${zeige(plusTage(seit, 300))}, nach zehn Monaten im jetzigen Amt.`;
  if (w.sperre && w.sperre > w.datum) return `Eine neue Bewerbung ist ab ${zeige(w.sperre)} möglich.`;
  const soll = a === 'praesident' ? 70 : r > c ? 65 : 55; return w.vorstand!.vertrauen < soll ? `Dafür brauchst du mindestens ${soll} von 100 Vertrauen.` : null;
}
export function bewirbIntern(w: Welt, a: Amt) {
  const h = amtshindernis(w, a); if (h) throw new Error(h); w.anfrage = { amt: a, am: plusTage(w.datum, a === 'praesident' ? 21 : 7) };
  nachricht(w, a === 'praesident' ? 'Du kandidierst als Präsident' : `Deine Bewerbung als ${AMTSNAME[a]}`, a === 'praesident' ? `Die Mitglieder wählen am ${zeige(w.anfrage.am)}. Je größer das Vertrauen in dich, desto besser deine Aussichten.` : 'Wir beraten uns und melden uns in einer Woche.', false, 'Vorstand');
}
/** Bietet dem Nutzer ein anderes Amt im eigenen Verein an. */
export function bieteAmt(w: Welt, a: Amt, gehalt: number, text: string) {
  w.jobs!.push({ id: w.zaehler++, verein: w.verein, amt: a, jahre: 3, gehalt, frist: plusTage(w.datum, 28) });
  nachricht(w, `Neues Amt: ${AMTSNAME[a]}`, `${text} Du findest das Angebot unter „Karriere“. ${AUFGABEN[a]}`, true, 'Vorstand');
}

/* ---------- Befugnisse der Vereinsführung ---------- */
function fuehrung(w: Welt, ab: Amt): Fuehrung { if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); if (amtRang(aktuell(w)) < amtRang(ab)) throw new Error(`Das darf erst: ${AMTSNAME[ab]}.`); return w.fuehrung!; }
export const STRATEGIEN: Record<Strategie, { name: string; text: string }> = {
  ausgewogen: { name: 'Ausgewogen', text: 'Kein besonderer Schwerpunkt.' },
  jugend: { name: 'Jugend', text: 'Die Akademie arbeitet eine Stufe besser, das kostet im Jahr 1,5 % der Einnahmen. Das Saisonziel wird etwas leichter.' },
  titel: { name: 'Erfolg sofort', text: 'Der Sportdirektor kauft häufiger ein. Das Saisonziel wird schwerer.' },
  sparen: { name: 'Sparen', text: 'Jeden Monat gehen 5 % der festen Einnahmen in die Rücklage, der Sportdirektor kauft seltener. Das Saisonziel wird leichter.' },
};
export function setzeStrategie(w: Welt, s: Strategie) { const f = fuehrung(w, 'sportvorstand'); pruefeMitglieder(w); if (!STRATEGIEN[s]) throw new Error('Diese Strategie gibt es nicht.'); f.strategie = s; }
export function delegiere(w: Welt, an: boolean) { const f = fuehrung(w, 'sportvorstand'); f.delegiert = an; if (!an) f.freigaben = []; else w.angebote = []; }
/** Gehaltsrahmen einmal je Saison um 10 % verändern. */
export function aendereRahmen(w: Welt, hoch: boolean) {
  const f = fuehrung(w, 'sportvorstand'), v = w.vereine[w.verein]; pruefeMitglieder(w); if (f.rahmen === w.saison) throw new Error('Den Gehaltsrahmen kannst du nur einmal je Saison ändern.');
  if (hoch && unterAuflagen(v)) throw new Error('Die Lizenzauflagen erlauben keinen höheren Gehaltsrahmen.');
  const neu = Math.round(v.lohnrahmen * (hoch ? 1.1 : 0.9)); if (!hoch && neu < geplanterLohn(w, v.id)) throw new Error('Die Verträge der Spieler kosten schon mehr.'); if (hoch && neu > v.einnahmen * 0.85) throw new Error('Mehr als 85 % der Einnahmen dürfen nicht in Gehälter fließen.'); v.lohnrahmen = neu; f.rahmen = w.saison;
}
export function setzeAnspruch(w: Welt, a: -1 | 0 | 1) { const f = fuehrung(w, 'praesident'); pruefeMitglieder(w); if (![-1, 0, 1].includes(a)) throw new Error('Unbekannter Anspruch.'); f.anspruch = a; }
export interface Sponsorangebot { name: string; faktor: number; bonus: number; jahre: number; unmut: number }
/** Drei Angebote je Saison: verlässlich, erfolgsabhängig oder umstritten. Die Firmen sind erfunden. */
export function sponsoren(w: Welt): Sponsorangebot[] {
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${w.verein}/sponsor`)), n = (l: string[]) => z.aus(l), x = () => z.next() * 0.02;
  return [{ name: n(['Stadtwerke Nordlicht', 'Versicherung Leuchtturm', 'Bank am Ring']), faktor: 1.03 + x(), bonus: 0, jahre: 3, unmut: 0 }, { name: n(['Sportmarke Kometa', 'Getränke Quellgold', 'Autohaus Falke']), faktor: 0.92 + x(), bonus: 0.22 + x(), jahre: 2, unmut: 0 }, { name: n(['Wettbüro Jackpot', 'Kreditportal Blitz', 'Kryptobörse Nova']), faktor: 1.13 + x(), bonus: 0, jahre: 2, unmut: 8 }];
}
export function unterschreibeSponsor(w: Welt, nr: number) {
  const f = fuehrung(w, 'geschaeftsfuehrer'), s = sponsoren(w)[nr]; if (!s) throw new Error('Dieses Angebot gibt es nicht.'); if (f.sponsor && f.sponsor.bis >= w.datum) throw new Error('Der laufende Vertrag gilt noch.');
  f.sponsor = { name: s.name, faktor: s.faktor, bonus: s.bonus, bis: `${w.saison + s.jahre}-06-30` }; w.vorstand!.vertrauen = Math.max(0, w.vorstand!.vertrauen - s.unmut); if (s.unmut) medienthema(w, 'sponsor');
}
export const investition = (v: Verein) => Math.round(v.einnahmen * 0.25 / 1e5) * 1e5;
export const investorAb = (w: Welt) => w.fuehrung?.investor ? plusTage(w.fuehrung.investor, 1095) : null;
export function holeInvestor(w: Welt) {
  if (w.besitz) throw new Error('Als Klubbesitzer vergibst du dafür Anteile.'); const f = fuehrung(w, 'praesident'), ab = investorAb(w), v = w.vereine[w.verein]; if (ab && ab > w.datum) throw new Error(`Der nächste Investor ist erst ab ${zeige(ab)} möglich.`);
  f.investor = w.datum; buche(v, 'sponsoren', investition(v), 'ruecklage'); w.vorstand!.vertrauen = Math.max(0, w.vorstand!.vertrauen - 15); nachricht(w, 'Ein Investor steigt ein', `${zeigeGeld(investition(v))} fließen in die Rücklage. Viele Mitglieder sehen das kritisch.`, false, 'Geschäftsführung'); medienthema(w, 'investor');
}
/** Zu- oder Abschlag auf das Saisonziel */
export const zielwunsch = (w: Welt) => !w.fuehrung ? 0 : { ausgewogen: 0, jugend: 1, titel: -1, sparen: 1 }[w.fuehrung.strategie] - w.fuehrung.anspruch * 2;
/** Einfluss auf die Sponsoreneinnahmen des eigenen Vereins */
export const sponsorfaktor = (w: Welt) => !w.fuehrung ? 1 : (w.fuehrung.sponsor && w.fuehrung.sponsor.bis >= w.datum ? w.fuehrung.sponsor.faktor : 1) * (1 + w.fuehrung.anspruch * 0.03);
export function sponsorbonus(w: Welt, zielErreicht: boolean) {
  const s = w.fuehrung?.sponsor, v = w.vereine[w.verein]; if (!s?.bonus || !zielErreicht || s.bis < plusTage(w.datum, -2)) return; const n = Math.round(v.einnahmen * 0.35 * s.bonus); buche(v, 'sponsoren', n); nachricht(w, `Bonus von ${s.name}`, `Wir haben das Saisonziel erreicht. Der Sponsor zahlt ${zeigeGeld(n)} extra.`, false, 'Geschäftsführung');
}

/* ---------- Freigaben ---------- */
/** Große Transfers des Sportdirektors legt der Verein dem Nutzer vor, wenn er die Verhandlungen abgegeben hat. */
export const brauchtFreigabe = (w: Welt, s: Spieler, nach: string, summe: number) => !!w.verein && w.modus === 'sportdirektor' && !!w.fuehrung?.delegiert && (nach === w.verein || s.verein === w.verein) && summe > w.vereine[w.verein].einnahmen * 0.03;
export function legeVor(w: Welt, s: Spieler, x: Omit<Freigabe, 'id' | 'spieler' | 'frist'>) {
  const l = w.fuehrung!.freigaben; if (l.length >= 3 || l.some(y => y.spieler === s.id) || (w.gespraeche[`freigabe/${s.id}`]?.bis ?? '') > w.datum) return; const kauf = x.nach === w.verein;
  l.push({ id: w.zaehler++, spieler: s.id, frist: plusTage(w.datum, 14), ...x });
  nachricht(w, kauf ? `Freigabe nötig: ${s.name}` : `${vereinsName(w, x.nach)} will ${s.name}`, `${kauf ? `Ich möchte ${s.name} (${s.pos}) von ${s.verein ? vereinsName(w, s.verein) : 'der Liste der Vereinslosen'} holen.` : `Ich würde das Angebot für ${s.name} (${s.pos}) annehmen.`} Ablöse: ${zeigeGeld(x.abloese)}. Entscheide unter „Personal und Ämter“ bis ${zeige(plusTage(w.datum, 14))}.`, true, 'Sportdirektor'); w.post[0].spieler = s.id;
}
export function entscheideFreigabe(w: Welt, id: number, ja: boolean): string {
  const f = fuehrung(w, 'sportvorstand'), x = f.freigaben.find(y => y.id === id); if (!x) throw new Error('Dieser Vorgang ist nicht mehr offen.'); f.freigaben = f.freigaben.filter(y => y !== x);
  const s = w.spieler[x.spieler], v = w.vereine[x.nach]; if (!ja) { w.gespraeche[`freigabe/${x.spieler}`] = { n: 1, bis: plusTage(w.datum, 120) }; return 'Der Transfer ist abgelehnt.'; }
  if (!s || s.verein === x.nach || hindernis(w, s, x.nach) || (!abloesefrei(w, s) && preis(w, s) === null)) return 'Der Transfer ist inzwischen nicht mehr möglich.'; if (x.abloese + x.handgeld + provision(x.abloese, x.gehalt) > v.konto) return 'Dafür reicht das Budget inzwischen nicht mehr.';
  vereinbare(w, s, x.nach, { abloese: x.abloese, gehalt: x.gehalt, handgeld: x.handgeld, jahre: x.jahre, weiter: x.weiter, gezogen: x.gezogen, klausel: neueKlausel(w, s, x.nach, new Zufall(x.id * 7919)) }); return `Der Transfer von ${s.name} ist freigegeben.`;
}
/** Einmal je Woche: alte Freigaben verfallen. */
export function fuehrungswoche(w: Welt) { const f = w.fuehrung; if (f) f.freigaben = f.freigaben.filter(x => x.frist > w.datum && w.spieler[x.spieler]); }
/** Am Monatsersten: Kosten und Wirkung der Strategie. */
export function fuehrungsmonat(w: Welt) {
  const f = w.fuehrung, v = w.vereine[w.verein]; if (!f || !v?.finanzen) return; if (f.strategie === 'jugend') buche(v, 'betrieb', -v.einnahmen * 0.015 / 12);
  if (f.strategie === 'sparen') { const n = Math.min(Math.max(0, v.konto), Math.round(v.einnahmen * 0.05 / 12)); v.konto -= n; v.finanzen.ruecklage += n; }
}
