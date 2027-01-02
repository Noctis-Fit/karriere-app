/**
 * Karriereverläufe: Welche Vereine für einen Topspieler infrage kommen, die Rückkehr zu vertrauten Vereinen am Ende der Laufbahn,
 * das Karriereende durch Alter oder Verletzung und der seltene Absturz. Was danach kommt, steht in ehemalige.ts.
 * Entscheidungen fallen mit eigenem Zufall, damit sie den Ablauf der übrigen Spielwelt nicht verschieben. Alle Zahlen sind gewählt, nicht gemessen.
 */
import { kader } from './aufstellung.ts';
import { brauchtFreigabe, legeVor } from './aemter.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { rivalitaet } from './fans.ts';
import { istDerby } from './derbys.ts';
import { verabschiede } from './ehemalige.ts';
import { merkeLaufbahn } from './geschichte.ts';
import { buche } from './finanzen.ts';
import { dauerhaft } from './form.ts';
import { abloesefrei, forderung, geplanterLohn, hindernis, niveau, preis, raeumePlatz, selbst, vereinbare, vereinbarung } from './markt.ts';
import { poste, wuerfel } from './medien.ts';
import { GAST } from './pokal.ts';
import { neueKlausel, provision } from './klauseln.ts';
import { saisonEnde } from './regeln.ts';
import { staerke } from './staerke.ts';
import type { Antwort, Spieler, Verbindung, Welt } from './typen.ts';
import { binIch } from './trainerteam.ts';
import { istU21 } from './u21.ts';
import { nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const wurf = (w: Welt, s: Spieler, was: string) => new Zufall(streuwert(`${w.saat}/${s.id}/${was}`)).next();

/* ---------- Ansehen und Verbindungen ---------- */
/** Ansehen eines Vereins: zur Hälfte der heutige Kader, zur Hälfte sein gewachsener Rang. Ein gutes Jahr macht noch keinen Topverein. */
export const ansehen = (w: Welt, id: string) => (niveau(w, id) + w.vereine[id].niveau) / 2;
/** Ab dieser Stärke gilt ein Spieler als Topspieler und achtet auf das Ansehen des Vereins. */
export const TOP = 80;
/** Jahre, um die ein Spieler älter ist als zu Beginn seiner späten Phase. Torhüter spielen länger. Unter 0: noch nicht so weit. */
export const spaeteJahre = (w: Welt, s: Spieler) => alter(s.geb, w.datum) - (s.pos === 'TW' ? 35 : 32);
const laender = new WeakMap<object, Map<string, string>>();
export function landVon(w: Welt, id: string) { let m = laender.get(w.ligen); if (!m) laender.set(w.ligen, m = new Map(w.ligen.map(l => [l.id, l.land]))); const v = w.vereine[id]; return v?.land ?? m.get(v?.liga ?? '') ?? null; }
const stamm = (w: Welt, id: string) => w.vereine[id]?.hauptverein ?? id;
/** Was einen Spieler mit einem Verein verbindet: die Jugend, eine frühere Station oder die Heimat */
export function verbindung(w: Welt, s: Spieler, verein: string): Verbindung | null {
  const v = stamm(w, verein); if (s.ausbildung && stamm(w, s.ausbildung) === v || s.jugendvereine?.some(x => stamm(w, x) === v)) return 'jugend';
  if (s.frueher?.some(x => stamm(w, x) === v) || s.hist.some(h => h.sp > 4 && stamm(w, h.verein) === v)) return 'frueher'; return landVon(w, verein) === s.nat ? 'heimat' : null;
}
export const WARUM: Record<Verbindung, string> = { jugend: 'kehrt zu seinem Jugendklub zurück', frueher: 'kehrt zu einem früheren Verein zurück', heimat: 'spielt wieder in seiner Heimat' };
/** Für vertraute Vereine verzichten Spieler am Ende der Laufbahn auf Geld. */
export function treuerabatt(w: Welt, s: Spieler, nach: string) { if (spaeteJahre(w, s) < 0) return 1; const v = verbindung(w, s, nach); return v === 'jugend' ? 0.5 : v === 'frueher' ? 0.6 : v === 'heimat' ? 0.75 : 1; }

/** Welches Ansehen ein Topspieler mindestens erwartet, noch ohne Rücksicht auf Alter und Verbindung */
export const anspruch = (st: number) => Math.min(83, 75.5 + (st - TOP));
/** Warum der Spieler grundsätzlich nicht zu diesem Verein will. null: Gespräche sind möglich. */
export function absage(w: Welt, s: Spieler, nach: string): string | null {
  const st = staerke(s); if (st < 74) return null; const ziel = ansehen(w, nach), spaet = spaeteJahre(w, s), jetzt = s.verein ? ansehen(w, s.verein) : 0, wichtig = !!s.verein && st >= jetzt - 2, vertraut = spaet >= 0 ? verbindung(w, s, nach) : null;
  if (s.verein && wichtig && (istDerby(s.verein, nach) || rivalitaet(w, s.verein, nach) === 2) && wurf(w, s, `rivale/${s.verein}`) < 0.65) return `${s.name} will nicht zu einem Erzrivalen wechseln.`;
  if (st < TOP) return null;
  if (vertraut && ziel >= st - (vertraut === 'heimat' ? 15 : 20)) return null;
  // Mit den Jahren, auf der Transferliste und ohne Verein sinken die Ansprüche. Wenige Spieler gehen auch in der besten Zeit einen ungewöhnlichen Weg.
  const nachlass = Math.max(0, spaet + 1) * 1.5 + (s.liste || s.wunsch === 'spielzeit' ? 2 : 0) + (s.verein ? 0 : Math.max(0, tageZwischen(s.vertragBis, w.datum) / 30 - 1) * 1.5) + (wurf(w, s, `eigenwillig/${w.saison}`) < 0.03 ? 6 : 0);
  if (ziel < anspruch(st) - nachlass) return `${s.name} wechselt nur zu einem Topverein.`;
  if (!s.verein || s.liste || s.wunsch === 'spielzeit' || spaet >= 0 || s.zufrieden < 45) return null;
  if (!abloesefrei(w, s) && w.wechsel.some(x => x.spieler === s.id && x.nach === s.verein && x.termin <= w.datum && x.termin > plusTage(w.datum, -500))) return `${s.name} ist erst seit Kurzem bei ${vereinsName(w, s.verein)} und will sich dort durchsetzen.`;
  if (wichtig && jetzt - ziel > 3) return `${s.name} möchte auf dem bisherigen Niveau weiterspielen.`;
  if (wichtig && !s.wunsch && ziel < jetzt + 2 && !abloesefrei(w, s) && wurf(w, s, `treu/${w.saison}`) < 0.6) return `${s.name} fühlt sich bei ${vereinsName(w, s.verein)} wohl und will bleiben.`;
  return null;
}

/* ---------- Spieler suchen selbst einen Verein ---------- */
/**
 * Einmal je Woche: Topspieler ohne Vertrag und ältere Spieler, deren Vertrag endet oder die kaum noch gebraucht werden, suchen über ihren Berater einen Verein.
 * Ältere zieht es dabei oft zu ihrem Jugendklub, zu früheren Vereinen oder in die Heimat.
 */
export function vereinssuche(w: Welt) {
  const z = new Zufall(streuwert(`${w.saat}/${w.datum}/suche`)), monat = +w.datum.slice(5, 7), vereine = Object.values(w.vereine).filter(v => v.liga !== GAST && !v.hauptverein && !istU21(w, v.id));
  let werte: { id: string; n: number; land: string | null }[] | null = null; const liste = () => werte ??= vereine.map(v => ({ id: v.id, n: ansehen(w, v.id), land: landVon(w, v.id) }));
  for (const s of Object.values(w.spieler)) {
    const spaet = spaeteJahre(w, s); if ((spaet < 0 && s.verein && s.vertragBis > saisonEnde(w.saison)) || s.leiheVon || s.leiheAn || s.karriereende) continue;
    const st = staerke(s), frei = abloesefrei(w, s); if (st < (spaet >= 0 ? 64 : 76)) continue;
    const p = !s.verein ? 0.35 : frei && monat <= 6 ? (spaet >= 0 ? 0.07 : 0.05) : spaet >= 1 && [5, 6, 11, 12].includes(monat) ? 0.012 : 0;
    if (!p || !z.chance(p) || vereinbarung(w, s.id) || (s.verein && selbst(w, s.verein) && !frei)) continue;
    // Wer noch Vertrag hat und gebraucht wird, bleibt.
    if (s.verein && !frei && kader(w, s.verein).filter(x => staerke(x) > staerke(s)).length < 11) continue;
    const heim = spaet >= 0 && wurf(w, s, 'heimweh') < 0.65, passt = (x: { id: string; n: number }, tief: number) => x.id !== s.verein && x.n >= st - tief && x.n <= st + 3;
    let l: { id: string; g: number }[] = [];
    if (heim) l = liste().filter(x => passt(x, 20)).flatMap(x => { const v = x.land === s.nat || s.hist.length || s.frueher || s.jugendvereine || s.ausbildung ? verbindung(w, s, x.id) : null; return v ? [{ id: x.id, g: (v === 'jugend' ? 60 : v === 'frueher' ? 25 : 1) * Math.exp((x.n - st) * 0.12) }] : []; });
    if (!l.length) l = liste().filter(x => passt(x, st >= TOP ? 14 : 9)).map(x => ({ id: x.id, g: Math.exp((x.n - st) * 0.25) }));
    for (let i = 0; i < 6 && l.length; i++) { const x = z.gewichtet(l, y => y.g); l = l.filter(y => y !== x); if (versuche(w, s, x.id, frei)) break; }
  }
}
/** Führt den Wechsel aus, wenn beide Vereine und der Spieler zustimmen. Vereinen des Nutzers wird der Spieler nur angeboten. */
function versuche(w: Welt, s: Spieler, nach: string, frei: boolean): boolean {
  const v = w.vereine[nach]; if (hindernis(w, s, nach)) return false; const f = forderung(w, s, nach), abloese = frei ? 0 : preis(w, s, nach); if (f.absage || abloese === null || abloese + f.handgeld + provision(abloese, f.gehalt) > v.konto) return false;
  const grund = spaeteJahre(w, s) >= 0 ? verbindung(w, s, nach) : null;
  if (selbst(w, nach)) {
    const k = `rueckkehr/${s.id}`; if (w.gespraeche[k]) return false; w.gespraeche[k] = { n: 1, bis: plusTage(w.datum, 150) };
    nachricht(w, `${s.name} möchte zu uns`, `${grund === 'jugend' ? `${s.name} hat bei uns in der Jugend gespielt und würde gern zurückkehren` : grund === 'frueher' ? `${s.name} war schon einmal bei uns und würde gern zurückkehren` : grund === 'heimat' ? `${s.name} würde die Laufbahn gern in der Heimat ausklingen lassen` : `${s.name} sucht einen neuen Verein`} (${s.pos}, ${alter(s.geb, w.datum)} Jahre).${treuerabatt(w, s, nach) < 1 ? ' Dafür würde der Spieler auf Gehalt verzichten.' : ''}`, true, `Berater von ${s.name}`); w.post[0].spieler = s.id; return true;
  }
  if (geplanterLohn(w, nach) + f.gehalt > v.lohnrahmen * (staerke(s) >= TOP ? 1.12 : 1.06)) return false;
  const jahre = spaeteJahre(w, s) >= 2 ? 1 : spaeteJahre(w, s) >= -2 ? 2 : 3; if (brauchtFreigabe(w, s, nach, abloese)) { legeVor(w, s, { nach, abloese: abloese, gehalt: f.gehalt, handgeld: f.handgeld, jahre }); return true; }
  const x = vereinbare(w, s, nach, { abloese: abloese, gehalt: f.gehalt, handgeld: f.handgeld, jahre, klausel: neueKlausel(w, s, nach, new Zufall(streuwert(`${w.saat}/${w.datum}/${s.id}/klausel`))), ...(grund && { grund }) });
  if (grund && grund !== 'heimat' && staerke(s) >= 76 && w.medien && nach !== w.verein && s.verein !== w.verein) poste(w, wuerfel(w, `heimkehr/${s.id}`), { thema: 'grosstransfer', art: 'presse', verein: nach, s, text: `${s.name} ${WARUM[grund]}: Ab dem ${zeige(x.termin)} trägt der Routinier das Trikot von ${v.name}.`, mixThema: 'gut', mix: ['fan', 'fan', 'fan'] });
  return true;
}

/* ---------- Karriereende ---------- */
/** Anteil der Spieler, die in diesem Alter aufhören. Torhüter zählen drei Jahre jünger. */
const ENDE: Record<number, number> = { 33: 0.05, 34: 0.12, 35: 0.25, 36: 0.42, 37: 0.6, 38: 0.78, 39: 0.9 };
const ABSCHIED: Antwort[] = [{ text: 'Danke für alles. Du bekommst einen würdigen Abschied.', art: 'abschied' }, { text: 'Häng noch ein Jahr dran. Wir brauchen dich.', art: 'weitermachen' }];
/** Am Monatsersten von Februar bis Mai entscheidet jeder ältere Spieler einmal, ob er im Sommer aufhört. Wer lange keinen Verein findet, entscheidet auch sonst. */
export function karriereentscheidung(w: Welt) {
  const monat = +w.datum.slice(5, 7), datum = saisonEnde(w.saison);
  for (const s of Object.values(w.spieler)) {
    const a = alter(s.geb, w.datum) - (s.pos === 'TW' ? 3 : 0); if (a < 33 || s.karriereende || binIch(w, s.id)) continue; const ohne = !s.verein && tageZwischen(s.vertragBis, w.datum) > 150;
    if (!ohne && monat !== 2 + (streuwert(`${s.id}/${w.saison}`) >>> 0) % 4) continue; if (vereinbarung(w, s.id)) continue;
    const st = staerke(s), min = s.stat.min + (s.pokal?.min ?? 0), p = a >= 40 ? 1 : ENDE[a] * (st >= TOP ? 0.6 : 1) * (min > 1500 ? 0.75 : min < 450 ? 1.5 : 1) * (s.vertragBis > datum ? 0.7 : 1) * (ohne ? 2 : 1);
    if (wurf(w, s, `ende/${w.datum}`) >= p) continue; s.karriereende = { am: datum, grund: 'alter' }; s.liste = false; w.angebote = w.angebote.filter(o => o.spieler !== s.id);
    if (s.verein && s.verein === w.verein && !s.leiheVon) { nachricht(w, 'Im Sommer ist Schluss', `Ich habe lange nachgedacht. Mit ${alter(s.geb, w.datum)} Jahren möchte ich nach dieser Saison meine Karriere beenden. Du sollst es als Erstes von mir erfahren.`, true, s.name); Object.assign(w.post[0], { spieler: s.id, antworten: ABSCHIED }); }
    if (w.medien && s.verein && (st >= 80 || s.verein === w.verein)) poste(w, wuerfel(w, `ende/${s.id}`), { thema: 'interview', art: 'presse', verein: s.verein, s, gross: st >= 84, text: `${s.name} beendet im Sommer die Karriere. Bis dahin will der Profi von ${vereinsName(w, s.verein)} noch einmal alles geben.`, mixThema: 'gut', mix: ['fan', 'fan', 'spieler'] });
  }
}
/** Der Nutzer bittet einen Spieler, noch ein Jahr weiterzumachen. Zufriedene Spieler lassen sich eher überreden. */
export function ueberrede(w: Welt, s: Spieler): string {
  if (!s.karriereende) return `${s.name} spielt ohnehin weiter.`; if (s.karriereende.grund === 'verletzung') return `${s.name} kann nach der Verletzung nicht weiterspielen.`;
  if (wurf(w, s, `ueberreden/${w.saison}`) >= klemme((s.zufrieden - 35) / 100 - Math.max(0, spaeteJahre(w, s) - 3) * 0.08, 0.05, 0.6)) return `${s.name} dankt dir für die Worte, bleibt aber bei der Entscheidung.`;
  delete s.karriereende; const bis = saisonEnde(w.saison + 1); if (s.vertragBis < bis) { s.vertragBis = bis; s.herkunft.vertrag = 'erzeugt'; } return `${s.name} macht noch ein Jahr weiter und bleibt bis ${zeige(s.vertragBis)}.`;
}
/** Nach einer schweren Verletzung: Selten ist sie das Ende der Laufbahn, manchmal findet ein Spieler danach nicht mehr zurück. */
export function nachVerletzung(w: Welt, s: Spieler, tage: number) {
  if (tage < 60) return; const a = alter(s.geb, w.datum), schwer = tage >= 150 ? 1 : 0.25, z = new Zufall(streuwert(`${w.saat}/${w.datum}/${s.id}/schwer`)), oft = 1 + (s.schwere ?? 0) * 0.8; s.schwere = (s.schwere ?? 0) + 1;
  if (s.karriereende || binIch(w, s.id)) return; // Beim Spieler des Nutzers bleibt es bei der Verletzung.
  if (z.chance((a < 28 ? 0.012 : a < 31 ? 0.03 : a < 33 ? 0.07 : 0.16) * schwer * oft)) {
    // Der Vertrag läuft bis zum Sommer weiter, gespielt wird nicht mehr.
    s.karriereende = { am: saisonEnde(w.saison), grund: 'verletzung' }; s.verletzt = { art: `Karriereende nach ${s.verletzt!.art}`, bis: plusTage(saisonEnde(w.saison), 1) }; s.liste = false; w.angebote = w.angebote.filter(o => o.spieler !== s.id);
    for (const x of w.wechsel) if (!x.vollzogen && x.spieler === s.id) storniere(w, x.id);
    if (s.verein === w.verein) { nachricht(w, `${s.name} muss die Karriere beenden`, `Die Untersuchungen sind eindeutig: Nach dieser Verletzung ist Leistungssport mit ${a} Jahren nicht mehr möglich. Der Vertrag läuft bis zum Saisonende aus.`, true, 'Mannschaftsarzt'); w.post[0].spieler = s.id; }
    if (w.medien && s.verein && (staerke(s) >= 80 || s.verein === w.verein)) poste(w, wuerfel(w, `ende/${s.id}`), { thema: 'ausfall', art: 'presse', verein: s.verein, s, gross: staerke(s) >= 84, text: `Bittere Nachricht für ${vereinsName(w, s.verein)}: ${s.name} muss die Karriere mit ${a} Jahren verletzungsbedingt beenden.`, mixThema: 'ausfall|gut', mix: ['fan', 'fan', 'spieler'] });
  } else if (z.chance(0.03 * schwer * oft)) stuerzeAb(w, s, 'verletzung', s.verletzt!.bis);
}
/** Ein vereinbarter Wechsel platzt. Ablöse und Handgeld fließen zurück. */
function storniere(w: Welt, id: number) {
  const x = w.wechsel.find(y => y.id === id)!; buche(w.vereine[x.nach], 'kaeufe', x.abloese); buche(w.vereine[x.nach], 'handgeld', x.handgeld); buche(w.vereine[x.nach], 'provision', x.provision ?? 0); if (x.von) buche(w.vereine[x.von], 'verkaeufe', -x.abloese + (x.beteiligt?.summe ?? 0)); if (x.beteiligt && w.vereine[x.beteiligt.an]) buche(w.vereine[x.beteiligt.an], 'verkaeufe', -x.beteiligt.summe); w.wechsel = w.wechsel.filter(y => y !== x);
  if (x.nach === w.verein || x.von === w.verein) nachricht(w, `Der Wechsel von ${x.name} platzt`, 'Nach der schweren Verletzung kommt der Transfer nicht zustande. Das Geld fließt zurück.', true, 'Geschäftsstelle');
}
/** Am 1. Juli: Wer aufgehört hat, verlässt die Spielwelt als Spieler. Gibt true zurück, wenn der Spieler nicht mehr da ist. */
export function beendeKarriere(w: Welt, s: Spieler): boolean {
  if (!s.karriereende || s.karriereende.am >= w.datum) return false; const ich = binIch(w, s.id), mein = s.verein && s.verein === w.verein && !ich;
  if (mein) nachricht(w, `${s.name} beendet die Karriere`, `Mit ${alter(s.geb, w.datum)} Jahren hört ${s.name} auf${s.karriereende.grund === 'verletzung' ? ', weil die Verletzung keine Rückkehr zulässt' : ''}. Danke für alles.`, false, 'Geschäftsstelle');
  if (s.verein) raeumePlatz(w.vereine[s.verein], s.id); merkeLaufbahn(w, s); if (!ich) verabschiede(w, s); delete w.spieler[s.id]; return true;
}

/* ---------- Absturz ---------- */
/** Beginnt einen Absturz: Über viele Monate verliert der Spieler 9 bis 17 Stärkepunkte. */
function stuerzeAb(w: Welt, s: Spieler, grund: 'form' | 'verletzung', ab: string) {
  if (s.absturz || alter(s.geb, w.datum) < 20) return; const z = new Zufall(streuwert(`${w.saat}/${s.id}/absturz`)), monate = z.zahl(9, 15), verlust = 9 + z.next() * 8;
  s.absturz = { seit: ab, bis: plusTage(ab, monate * 30), vorher: staerke(s), tempo: Math.round(verlust / monate * 100) / 100, grund };
}
/** Einmal je Woche: Wer seit einem halben Jahr in einem Tief ohne Rückkehr steckt, stürzt in jedem dritten Fall völlig ab. */
export function absturzwoche(w: Welt) {
  for (const s of Object.values(w.spieler)) {
    if (!s.absturz && !binIch(w, s.id) && dauerhaft(s)) { const tage = tageZwischen(s.phase!.seit, w.datum); if (tage >= 182 && tage < 189 && wurf(w, s, 'absturz') < 0.34) stuerzeAb(w, s, 'form', w.datum); }
    const x = s.absturz; if (!x || x.ende || x.gemeldet || tageZwischen(x.seit, w.datum) < 120) continue; x.gemeldet = true;
    if (s.verein === w.verein && w.verein) { nachricht(w, `${s.name} stürzt ab`, `${x.grund === 'verletzung' ? 'Seit der schweren Verletzung' : 'Seit dem langen Formtief'} baut ${s.name} immer weiter ab. Aus einem Spieler mit Stärke ${x.vorher} ist in wenigen Monaten einer mit Stärke ${staerke(s)} geworden. Wir müssen überlegen, wie es weitergeht.`, true, 'Co-Trainer'); w.post[0].spieler = s.id; }
    if (w.medien && s.verein && x.vorher >= 80) poste(w, wuerfel(w, `absturz/${s.id}`), { thema: 'kritikspieler', art: 'presse', verein: s.verein, s, text: `Vom Leistungsträger zum Sorgenkind: ${s.name} findet bei ${vereinsName(w, s.verein)} einfach nicht mehr zu alter Stärke.`, mix: ['fan', 'fan', 'talk'] });
  }
}
/** Am Monatsersten statt der üblichen Entwicklung. Gibt false zurück, wenn kein Absturz läuft. Am Ende findet einer von fünf den Weg zurück. */
export function verfalle(w: Welt, s: Spieler): boolean {
  const x = s.absturz; if (!x || x.ende || x.seit > w.datum) return false;
  for (let i = 0; i < s.attr.length; i++) if (s.attr[i] > 25) s.attr[i] = Math.round(Math.max(20, s.attr[i] - x.tempo) * 100) / 100;
  if (x.bis <= w.datum) { const st = staerke(s); x.ende = true; if (dauerhaft(s)) delete s.phase; x.comeback = alter(s.geb, w.datum) < 29 && wurf(w, s, 'comeback') < 0.2; s.pot = st + (x.comeback ? (x.vorher - st) * 0.8 : 1); }
  return true;
}
