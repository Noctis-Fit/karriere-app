/**
 * Karriere als Fußballer: Der Nutzer verkörpert einen Spieler. Den Trainer, den Verein und den Markt führt der Computer.
 * Der Trainer stellt nach Leistung auf, sein Vertrauen verschiebt die Entscheidung. Angebote kommen von echten Vereinen der Spielwelt, sie zahlen aus ihrem Konto.
 * `w.verein` folgt immer dem Verein des Spielers und ist leer, solange er vereinslos ist. Alle Zahlen sind von uns geschätzt.
 */
import { besteElf, bereiteVor, einsatzbereit, guete, kader, verwirfKaderspeicher, wechsleImSpeicher } from './aufstellung.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { buche } from './finanzen.ts';
import { FORMATIONEN } from './formationen.ts';
import { uebernimmVerein } from './jugend.ts';
import { klauselPflicht, klauselwahl } from './klauseln.ts';
import { INTERIM, nachSpielerlaufbahn } from './karriere.ts';
import { abloesefrei, forderung, geplanterLohn, marktwert, niveau, preis, raeumePlatz, ueblichesGehalt, vereinbare, vereinbarung, wechselhindernis, zeigeGeld } from './markt.ts';
import { vorstandsziel } from './post.ts';
import { naechsterWechseltermin, saisonEnde, spieltage, vorvertragErlaubt } from './regeln.ts';
import { geschuetzt } from './schutz.ts';
import { zahleHandgeld } from './privat.ts';
import { ergaenzeScouting } from './scouting.ts';
import type { Mann } from './spiel.ts';
import { ergaenzeStab } from './stab.ts';
import { GEWICHTE, rohwert, staerke } from './staerke.ts';
import { ALTER, GROESSE, type Spielerwahl } from './spielerwahl.ts';
import { STILE, stileFuer } from './stile.ts';
import { ligatabelle } from './tabelle.ts';
import { besterPlatz } from './trainerarbeit.ts';
import { binIch, gesperrt, istSpieler, meinSpieler, zuneigung } from './trainerteam.ts';
import type { Anweisung, Aussicht, Belastung, Eigenspiel, Gespraechsthema, Pos, Spiel, Spieler, Spielerangebot, Spielerich, Spielerziel, Trainingsziel, Verein, Welt } from './typen.ts';
import { attributeFuer, leereStatistik, meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const BERATER = 'Dein Berater', TRAINER = 'Cheftrainer';
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const wuerfel = (w: Welt, wofuer: string) => new Zufall(streuwert(`${w.saat}/${w.datum}/${wofuer}`));
const saisonwerte = (s: Spieler) => { const p = s.pokal; return { sp: s.stat.sp + (p?.sp ?? 0), min: s.stat.min + (p?.min ?? 0), tore: s.stat.tore + (p?.tore ?? 0), vor: s.stat.vor + (p?.vor ?? 0), note: s.stat.note + (p?.note ?? 0) }; };
const bewege = (w: Welt, d: number) => { if (w.ich) w.ich.trainer = Math.round(klemme(w.ich.trainer + d, 0, 100) * 100) / 100; };

/* ---------- Beginn ---------- */
export { ALTER, GROESSE, TALENTE, type Spielerwahl, type Talent } from './spielerwahl.ts';
/** Setzt den Spieler des Nutzers in die neue Welt. Kommt vor den Geldwerten und der ersten Aufstellung. */
export function stelleSpielerAuf(w: Welt, o: Spielerwahl): Spieler {
  let s: Spieler;
  if (o.art === 'echt') {
    const da = kader(w, w.verein).find(x => x.name === o.name); if (!da) throw new Error('Diesen Spieler gibt es in deinem Verein nicht.'); if (da.leiheVon) throw new Error(`${da.name} ist nur ausgeliehen. Wähle einen Spieler, der dem Verein gehört.`);
    if (geschuetzt(w, da)) throw new Error('Echte Spieler unter 18 Jahren kannst du nicht übernehmen.'); s = da;
  } else {
    const name = o.name.trim().replace(/\s+/g, ' '); if (name.length < 3 || name.length > 40) throw new Error('Bitte einen Namen mit 3 bis 40 Zeichen eingeben.');
    if (Object.values(w.spieler).some(x => x.name === name)) throw new Error(`${name} gibt es in dieser Fußballwelt schon. Wähle einen anderen Namen oder übernimm einen vorhandenen Spieler.`);
    if (!(o.alter >= ALTER[0] && o.alter <= ALTER[1]) || !(o.cm >= GROESSE[0] && o.cm <= GROESSE[1]) || !GEWICHTE[o.pos]) throw new Error('Bitte gültige Angaben machen.');
    const z = new Zufall(streuwert(`${w.saat}/ich/${name}`)), n = niveau(w, w.verein), abstand = o.alter <= 18 ? 8 : o.alter <= 20 ? 6 : o.alter <= 23 ? 3.5 : 2, st = klemme(n - abstand, 35, 84), jung = Math.max(0, 28 - o.alter);
    const pot = klemme({ solide: Math.max(st + 2, Math.min(n + 3, st + jung * 1.3)), gross: Math.max(st + 4, Math.min(87, st + 4 + jung * 2)), ausnahme: Math.max(st + 6, Math.min(94, st + 10 + jung * 2.8)) }[o.talent], st, 95);
    const stil = o.stil && STILE[o.stil] && stileFuer(o.pos).includes(o.stil) ? o.stil : z.aus(stileFuer(o.pos)), nummern = new Set(kader(w, w.verein).map(x => x.nr)), id = `s${w.zaehler++}`; let nr = 2; while (nummern.has(nr)) nr++;
    s = w.spieler[id] = {
      id, name, nr, nat: o.nat, geb: `${w.saison - o.alter}-0${z.zahl(1, 6)}-${String(z.zahl(1, 28)).padStart(2, '0')}`, cm: Math.round(o.cm), pos: o.pos, attr: attributeFuer(st, o.pos, o.alter, z, stil), pot: Math.round(pot * 10) / 10, stil, ...(o.aussehen && { aussehen: o.aussehen }),
      verein: w.verein, leiheVon: null, leiheAn: null, vertragBis: saisonEnde(w.saison + 2), gehalt: 0, liste: false, zufrieden: 75, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [],
      herkunft: { geb: 'erzeugt', pos: 'erzeugt', staerke: 'erzeugt', vertrag: 'erzeugt' },
    };
    s.gehalt = ueblichesGehalt(s); verwirfKaderspeicher();
  }
  w.nutzer = w.name = s.name; w.ich = { id: s.id, verein: w.verein, trainer: 55, chef: w.vereine[w.verein].trainer, training: { ziel: schwaechstes(s), last: 'normal' }, gespraeche: {}, angebote: [], ziele: [], spiele: [], verdient: 0, beste: staerke(s) };
  return s;
}
/** Nach dem Aufbau der übrigen Welt: Ziele setzen, den Vertrag des Spielers als eigenen führen. */
export function beginneLaufbahn(w: Welt) {
  const s = meinSpieler(w); if (!s) return; setzeZiele(w, s); if (istSpieler(w)) gleicheVertragAb(w, s);
}
/** Vertrag und Gehalt des Nutzers sind die seines Spielers. Bei einer Leihe zählt das Ende des Vertrags beim Stammverein. */
function gleicheVertragAb(w: Welt, s: Spieler) { if (s.verein) w.vertrag = { bis: s.vertragBis, gehalt: s.gehalt }; else delete w.vertrag; }

/* ---------- Rolle im Verein ---------- */
export const AUSSICHT: Record<Aussicht, string> = { stamm: 'Stammspieler', rotation: 'Rotationsspieler', ergaenzung: 'Ergänzungsspieler', perspektive: 'Spieler für die Zukunft' };
/** Welche Rolle der Spieler in diesem Kader hätte, nur nach der Stärke auf seiner Position */
export function aussichtBei(w: Welt, s: Spieler, verein: string): Aussicht {
  const pl = FORMATIONEN[w.vereine[verein].taktik.formation], plaetze = Math.max(1, pl.filter(p => p.pos === s.pos).length), n = staerke(s), vor = kader(w, verein).filter(x => x.id !== s.id && x.pos === s.pos && staerke(x) > n).length;
  return vor < plaetze ? 'stamm' : vor < plaetze * 2 ? 'rotation' : vor < plaetze * 2 + 1 ? 'ergaenzung' : 'perspektive';
}
const ANTEIL: Record<Aussicht, number> = { stamm: 0.62, rotation: 0.45, ergaenzung: 0.28, perspektive: 0.12 };
const TREFFER: Record<Pos, number> = { TW: 0, IV: 0.05, LV: 0.12, RV: 0.12, DM: 0.1, ZM: 0.2, OM: 0.34, LA: 0.36, RA: 0.36, ST: 0.42 };
function setzeZiele(w: Welt, s: Spieler) {
  const i = w.ich!, l = meineLiga(w); if (!s.verein) { i.ziele = []; return; } const t = ligatabelle(l, w.spiele).find(x => x.verein === s.verein), rest = Math.max(4, spieltage(l) - (t?.sp ?? 0)), da = saisonwerte(s), einsaetze = Math.max(2, Math.round(rest * ANTEIL[aussichtBei(w, s, s.verein)])), treffer = Math.round(einsaetze * TREFFER[s.pos]);
  i.ziele = [{ art: 'einsaetze', soll: einsaetze, ab: da.sp }, ...(treffer >= 2 ? [{ art: 'beteiligungen', soll: treffer, ab: da.tore + da.vor } as Spielerziel] : []), { art: 'note', soll: 6.7, ab: 0 }];
}
export function zielstand(s: Spieler, z: Spielerziel): number { const d = saisonwerte(s); return z.art === 'einsaetze' ? d.sp - z.ab : z.art === 'beteiligungen' ? d.tore + d.vor - z.ab : d.sp ? d.note / d.sp : 0; }
/** Am 30. Juni, bevor die Statistik neu beginnt */
export function spielersaison(w: Welt) {
  const s = meinSpieler(w), i = w.ich; if (!s || !i || !s.verein) return; const d = saisonwerte(s), l = i.ziele.map(z => ({ z, ok: d.sp > 0 && zielstand(s, z) >= z.soll })), n = l.filter(x => x.ok).length;
  if (!w.vereint) bewege(w, l.length ? (n / l.length - 0.4) * 12 : 0);
  nachricht(w, 'Deine Saison in Zahlen', `${d.sp} ${d.sp === 1 ? 'Einsatz' : 'Einsätze'}, ${d.tore} ${d.tore === 1 ? 'Tor' : 'Tore'}, ${d.vor} ${d.vor === 1 ? 'Vorlage' : 'Vorlagen'}${d.sp ? `, Durchschnittsnote ${(d.note / d.sp).toFixed(1).replace('.', ',')}` : ''}. ${l.length ? `Du hast ${n} von ${l.length} Zielen erreicht.` : ''}`.trim(), true, w.vereint ? 'Co-Trainer' : TRAINER);
}
/** Nach dem Saisonwechsel, wenn Verein und Kader feststehen */
export function neueSpielersaison(w: Welt) { const s = meinSpieler(w); if (s) setzeZiele(w, s); }

/* ---------- Aufstellung ---------- */
/** Nach der Aufstellung durch den Trainer: Wie viel er dem Spieler zutraut, gibt bei knappen Entscheidungen den Ausschlag. */
export function setzeMich(w: Welt, v: Verein, spiel?: Spiel) {
  const s = meinSpieler(w); if (!s || !istSpieler(w) || v.id !== s.verein || v.id !== w.verein) return; const t = v.taktik, i = w.ich!, lust = zuneigung(w);
  delete t.anweisungen[s.id]; if (i.verhalten) t.anweisungen[s.id] = i.verhalten; if (!einsatzbereit(s)) return;
  const platz = t.elf.indexOf(s.id), stamm = FORMATIONEN[t.formation];
  // Manchmal probiert der Trainer etwas aus. Je Spiel steht das fest, damit Vorschau und Anpfiff zusammenpassen.
  const laune = spiel ? new Zufall(streuwert(`${w.saat}/${spiel.id}/ich`)).normal() * 0.8 : 0;
  if (platz >= 0) {
    if (lust + laune >= 0) return; const pos = stamm[platz].pos, ersatz = t.bank.map(id => w.spieler[id]).filter(x => x && x.verein === v.id && (x.pos === 'TW') === (s.pos === 'TW')).sort((a, b) => guete(b, pos) - guete(a, pos))[0];
    if (ersatz && guete(ersatz, pos) > guete(s, pos) + lust + laune) { t.elf[platz] = ersatz.id; t.bank = t.bank.map(id => id === ersatz.id ? s.id : id); } return;
  }
  const { nr, plus } = besterPlatz(w, t.elf, t.formation, s);
  if (nr >= 0 && plus + lust + laune > 0) { const raus = t.elf[nr]!; t.elf[nr] = s.id; t.bank = t.bank.includes(s.id) ? t.bank.map(id => id === s.id ? raus : id) : [raus, ...t.bank].slice(0, 9); return; }
  if (t.bank.includes(s.id)) { if (i.trainer < 20) t.bank = t.bank.filter(id => id !== s.id); return; }
  if (i.trainer < 45) return; const platzhalter = t.bank.map(id => (w.spieler[id]?.pos === 'TW') === (s.pos === 'TW')).lastIndexOf(true); if (platzhalter >= 0) t.bank[platzhalter] = s.id; else t.bank.push(s.id);
}
export type Rollenprognose = 'startelf' | 'bank' | 'tribuene' | 'ausfall';
/** So würde der Trainer heute aufstellen. Bis zum Spiel können sich Fitness, Form und System noch ändern. */
export function prognose(w: Welt, spiel?: Spiel): Rollenprognose | null {
  const s = meinSpieler(w); if (!s?.verein || s.verein !== w.verein) return null; if (!einsatzbereit(s)) return 'ausfall'; const v = { ...w.vereine[w.verein], taktik: structuredClone(w.vereine[w.verein].taktik) };
  bereiteVor(w, v); setzeMich(w, v, spiel); return v.taktik.elf.includes(s.id) ? 'startelf' : v.taktik.bank.includes(s.id) ? 'bank' : 'tribuene';
}

/* ---------- Nach dem Spiel ---------- */
/** Hält das eigene Spiel fest. `mann` fehlt, wenn der Spieler nicht eingesetzt war. */
export function meinSpielVorbei(w: Welt, spiel: Spiel, mann: Pick<Mann, 'seit'> | undefined, min: number, note: number | undefined, tore: number, vor: number, bank: boolean, ausfall: boolean) {
  const s = meinSpieler(w), i = w.ich; if (!s?.verein || !i || (spiel.h !== s.verein && spiel.a !== s.verein)) return; const heim = spiel.h === s.verein;
  const rolle: Eigenspiel['rolle'] = mann ? mann.seit === 0 ? 'startelf' : 'eingewechselt' : ausfall ? 'ausfall' : bank ? 'bank' : 'tribuene';
  i.spiele.unshift({ id: spiel.id, datum: spiel.datum, gegner: heim ? spiel.a : spiel.h, heim, erg: [...spiel.erg!] as [number, number], rolle, min: Math.round(min), ...(note !== undefined && { note: Math.round(note * 10) / 10 }), tore, vor }); i.spiele.length = Math.min(i.spiele.length, 12);
  if (!istSpieler(w)) return;
  if (mann && note !== undefined) bewege(w, (note - 6.4) * 2.4 * Math.min(1, min / 60) + 0.25); else if (rolle === 'tribuene') s.zufrieden = Math.max(20, s.zufrieden - 0.6);
}

/* ---------- Training ---------- */
export const TRAINING: Record<Trainingsziel, { name: string; attr: number[]; tw?: true }> = {
  tempo: { name: 'Tempo und Antritt', attr: [8, 9] }, schuss: { name: 'Abschluss', attr: [4, 22] }, passen: { name: 'Passspiel und Übersicht', attr: [2, 18] }, dribbling: { name: 'Dribbling und Ballkontrolle', attr: [0, 1, 12] }, flanken: { name: 'Flanken', attr: [3] }, kopfball: { name: 'Kopfball', attr: [5, 13] },
  defensive: { name: 'Zweikampf und Stellungsspiel', attr: [7, 15] }, physis: { name: 'Kraft', attr: [11] }, ausdauer: { name: 'Ausdauer', attr: [10] }, ruhe: { name: 'Entscheidungen unter Druck', attr: [6, 14, 16, 17] },
  reflexe: { name: 'Reflexe', attr: [23], tw: true }, strafraum: { name: 'Strafraumbeherrschung und Fangen', attr: [25, 28], tw: true }, eins: { name: 'Eins gegen eins und Stellungsspiel', attr: [24, 27], tw: true }, fuss: { name: 'Abschläge', attr: [26], tw: true },
};
export const BELASTUNG: Record<Belastung, { name: string; text: string; wachstum: number; erholung: number; risiko: number; vertrauen: number }> = {
  locker: { name: 'Locker', text: 'Du bleibst frisch, entwickelst dich aber langsamer.', wachstum: 0.55, erholung: 0.6, risiko: 0, vertrauen: -4 },
  normal: { name: 'Normal', text: 'Ein gutes Gleichgewicht aus Fortschritt und Erholung.', wachstum: 1, erholung: 0, risiko: 0, vertrauen: 0 },
  hart: { name: 'Hart', text: 'Du lernst schneller, und der Trainer sieht deinen Einsatz. Die Erholung dauert länger, und das Verletzungsrisiko steigt.', wachstum: 1.4, erholung: -0.9, risiko: 0.005, vertrauen: 4 },
};
export const trainingsziele = (s: Spieler) => (Object.keys(TRAINING) as Trainingsziel[]).filter(k => s.pos === 'TW' ? TRAINING[k].tw || ['tempo', 'ruhe'].includes(k) : !TRAINING[k].tw);
/** Wie viel ein Trainingsziel auf der eigenen Position zählt */
const nutzen = (s: Spieler, k: Trainingsziel) => TRAINING[k].attr.reduce((n, a) => n + (GEWICHTE[s.pos].find(g => g[0] === a)?.[1] ?? 0), 0);
export const trainingswert = (s: Spieler, k: Trainingsziel) => TRAINING[k].attr.reduce((n, a) => n + s.attr[a], 0) / TRAINING[k].attr.length;
/** Wo auf der eigenen Position am meisten fehlt */
export function schwaechstes(s: Spieler): Trainingsziel { const n = staerke(s); return trainingsziele(s).map(k => ({ k, w: nutzen(s, k) * (n + 14 - trainingswert(s, k)) })).sort((a, b) => b.w - a.w)[0].k; }
export function setzeTraining(w: Welt, ziel: Trainingsziel, last: Belastung) {
  const s = meinSpieler(w); if (!s || !w.ich) throw new Error('Du spielst zurzeit nicht selbst.'); if (!trainingsziele(s).includes(ziel) || !BELASTUNG[last]) throw new Error('Dieses Training gibt es nicht.'); w.ich.training = { ziel, last };
}
export const spielererholung = (w: Welt, id: string) => binIch(w, id) ? BELASTUNG[w.ich!.training.last].erholung : 0;
/** Am Monatsersten, nach der normalen Entwicklung. Über sein Potenzial wächst auch der eigene Spieler nicht hinaus. */
export function spielermonat(w: Welt) {
  const s = meinSpieler(w), i = w.ich; if (!s || !i) return; holeMitspieler(w); const { ziel, last } = i.training, luft = s.pot - rohwert(s.attr, s.pos), jahre = alter(s.geb, w.datum), faktor = BELASTUNG[last].wachstum * (jahre < 21 ? 1.2 : jahre < 25 ? 1 : jahre < 30 ? 0.7 : 0.35);
  if (!s.verletzt) for (const a of TRAINING[ziel].attr) if (luft > 0 || jahre >= 30) s.attr[a] = Math.round(klemme(s.attr[a] + klemme(luft * 0.035, 0.06, 0.45) * faktor * (s.attr[a] > 88 ? 0.4 : 1), 5, 99) * 100) / 100;
  verwirfKaderspeicher(); if (s.verein) i.verdient += Math.round(s.gehalt / 12); i.beste = Math.max(i.beste, staerke(s));
  if (istSpieler(w) && s.verein && s.vertragBis === saisonEnde(w.saison) && !vereinbarung(w, s.id) && ['01', '04', '06'].includes(w.datum.slice(5, 7))) nachricht(w, 'Dein Vertrag läuft aus', `Dein Vertrag endet am ${zeige(s.vertragBis)}. ${w.datum.slice(5, 7) === '01' ? 'Ab jetzt darfst du mit anderen Vereinen für den Sommer verhandeln. ' : ''}Unter „Mein Spieler“ kannst du nach einer Verlängerung fragen.`, true, BERATER);
}

/* ---------- Jede Woche ---------- */
/** Montags: Vertrauen, Verletzungsrisiko im harten Training, neuer Trainer, Angebote */
export function spielerkarrierewoche(w: Welt) {
  const s = meinSpieler(w), i = w.ich; if (!s || !i) return; const z = wuerfel(w, 'spielerwoche');
  if (s.verein && !s.verletzt && !s.abgestellt && z.chance(BELASTUNG[i.training.last].risiko)) { const tage = z.zahl(7, 24); s.verletzt = { art: 'Muskelfaserriss', teil: 'oberschenkel', seit: w.datum, bis: plusTage(w.datum, tage) }; nachricht(w, 'Verletzung im Training', `Du hast dich im harten Training am Muskel verletzt und fällst bis etwa ${zeige(s.verletzt.bis)} aus.`, true, 'Mannschaftsarzt'); }
  meldeNominierung(w, s, i); if (!istSpieler(w)) return;
  if (s.verein) {
    const chef = w.vereine[s.verein].trainer;
    if (chef !== i.chef) { i.chef = chef; delete i.versprochen; i.gespraeche = {}; i.trainer = 50 + (i.trainer - 50) * 0.3; if (chef !== INTERIM) nachricht(w, 'Neuer Trainer, neue Chance', `${chef} macht sich ein eigenes Bild von der Mannschaft. Was vorher war, zählt nur noch wenig.`, false, BERATER); }
    const k = kader(w, s.verein).map(staerke).sort((a, b) => b - a).slice(0, 14), n = k.reduce((a, b) => a + b, 0) / (k.length || 1); bewege(w, (52 + klemme((staerke(s) - n) * 1.5, -14, 14) + BELASTUNG[i.training.last].vertrauen - (i.wunsch ? 5 : 0) - i.trainer) * 0.035);
    if (i.versprochen && i.versprochen < w.datum) delete i.versprochen;
  }
  sucheAngebote(w, s, i, z);
}
function meldeNominierung(w: Welt, s: Spieler, i: Spielerich) {
  const t = w.turniere?.find(t => t.phase !== 'fertig' && Object.values(t.kader).some(k => k.some(n => n.id === s.id))); if (!t || i.turnier === t.id) return; i.turnier = t.id; bewege(w, 2);
  nachricht(w, `Du fährst zum Turnier: ${t.name}`, `Du stehst im Aufgebot deines Landes. Das Turnier beginnt am ${zeige(t.beginn)}. Die Spiele der Nationalmannschaft berechnet die App, deine Szenen spielst du dort nicht selbst.`, true, 'Nationaltrainer');
}

/* ---------- Angebote ---------- */
/** Wann Vereine verhandeln: vor allem vor dem 1. Juli und dem 1. Januar */
const REGE = [0.05, 0.03, 0.05, 0.09, 0.14, 0.2, 0.02, 0.02, 0.02, 0.04, 0.09, 0.14];
export const MAX_ANGEBOTE = 4;
function sucheAngebote(w: Welt, s: Spieler, i: Spielerich, z: Zufall) {
  for (const a of i.angebote) if (a.frist <= w.datum) nachricht(w, 'Angebot abgelaufen', `${vereinsName(w, a.verein)} wartet nicht länger auf deine Antwort.`, false, BERATER);
  i.angebote = i.angebote.filter(a => a.frist > w.datum); if (vereinbarung(w, s.id) || s.karriereende || s.leiheVon || gesperrt(w)) return;
  const frei = !s.verein, d = saisonwerte(s), gut = d.sp >= 5 ? klemme((d.note / d.sp - 6.6) * 0.18, -0.03, 0.12) : 0, vorvertrag = !frei && vorvertragErlaubt(w.datum, s.vertragBis), p = frei ? 0.7 : i.wunsch ? 0.4 : (REGE[+w.datum.slice(5, 7) - 1] + gut) * (vorvertrag ? 2.5 : 1);
  if (i.angebote.length < MAX_ANGEBOTE && z.chance(p)) macheAngebot(w, s, i, z, i.wunsch === 'leihe' && !frei ? 'leihe' : 'wechsel');
  if (!frei && tageZwischen(w.datum, s.vertragBis) <= 420 && !i.wunsch && z.chance(0.12)) verlaengerung(w, s, i);
}
const gedaechtnis = (i: Spielerich, was: string) => i.abgesagt?.[was] ?? '';
/** Ein Verein der Spielwelt, der den Spieler brauchen und bezahlen kann, meldet sich. */
function macheAngebot(w: Welt, s: Spieler, i: Spielerich, z: Zufall, art: 'wechsel' | 'leihe', anzahl = 1): number {
  const n = staerke(s), leihe = art === 'leihe', frei = abloesefrei(w, s), jahre = alter(s.geb, w.datum), abloese = frei ? 0 : preis(w, s); if (abloese === null || (leihe && !s.verein)) return 0; const zahlt = leihe ? Math.round(abloese * 0.06 / 1000) * 1000 : abloese;
  const jung = jahre < 23, alle = w.ligen.filter(l => l.art !== 'u21' || !s.verein).flatMap(l => l.vereine).filter(id => id !== s.verein && w.vereine[id].konto >= zahlt && Math.abs(w.vereine[id].niveau - n) < (s.verein ? 14 : 22) && !i.angebote.some(a => a.verein === id) && gedaechtnis(i, id) < plusTage(w.datum, -120));
  const heim = w.ligen.find(l => l.vereine.includes(s.verein ?? i.verein))?.land, passend: { id: string; g: number; aussicht: Aussicht }[] = []; for (let k = 0; k < 60 && alle.length; k++) {
    const id = alle.splice(z.zahl(0, alle.length - 1), 1)[0], m = niveau(w, id), d = m - n; if (d > (jung ? 12 : 7) || d < (leihe ? -12 : -9)) continue; const aussicht = aussichtBei(w, s, id); if (aussicht === 'perspektive' && !(jung && s.pot > m + 2)) continue; if (leihe && aussicht !== 'stamm' && aussicht !== 'rotation') continue;
    passend.push({ id, aussicht, g: (1 + Math.max(0, d + 6)) * (w.ligen.find(l => l.vereine.includes(id))?.land === heim ? 2.5 : 1) * (aussicht === 'stamm' ? 1.6 : 1) });
  }
  let gemacht = 0; while (passend.length && gemacht < anzahl && i.angebote.length < MAX_ANGEBOTE) {
    const x = z.gewichtet(passend, p => p.g); passend.splice(passend.indexOf(x), 1); if (wechselhindernis(w, s, x.id)) continue; const v = w.vereine[x.id], f = forderung(w, s, x.id, leihe); if (f.absage) continue;
    const gehalt = leihe ? s.gehalt : Math.round(f.gehalt * (0.92 + z.next() * 0.2) / 1000) * 1000, handgeld = Math.round(Math.min(f.handgeld, Math.max(0, v.konto - zahlt)) / 1000) * 1000; if (geplanterLohn(w, x.id) + gehalt > v.lohnrahmen * 1.08) continue;
    const a: Spielerangebot = { id: w.zaehler++, verein: x.id, art, abloese: zahlt, gehalt, handgeld, jahre: leihe ? 1 : jahre > 32 ? z.zahl(1, 2) : z.zahl(2, 4), frist: plusTage(w.datum, 14), aussicht: x.aussicht }; i.angebote.push(a); gemacht++;
    nachricht(w, `${v.name} will dich ${leihe ? 'ausleihen' : 'verpflichten'}`, `${v.name} sieht dich als ${AUSSICHT[x.aussicht]}. ${leihe ? 'Dein Gehalt bleibt gleich.' : `Geboten werden ${zeigeGeld(gehalt)} im Jahr und ${zeigeGeld(handgeld)} Handgeld.`} ${zahlt && s.verein ? `Mit ${vereinsName(w, s.verein)} ist sich der Verein über ${zeigeGeld(zahlt)} einig.` : ''} Antworte bis ${zeige(a.frist)} unter „Mein Spieler“.`.replace(/ {2,}/g, ' '), true, BERATER);
  }
  return gemacht;
}
function verlaengerung(w: Welt, s: Spieler, i: Spielerich): string | null {
  if (i.angebote.some(a => a.art === 'verlaengerung')) return 'Ein Angebot zur Verlängerung liegt schon auf dem Tisch.'; if (gedaechtnis(i, 'verlaengerung') > plusTage(w.datum, -60)) return 'Der Verein hat dir erst vor Kurzem ein Angebot gemacht.'; if (s.leiheVon) return 'Über deinen Vertrag spricht dein Stammverein nach der Leihe mit dir.';
  const v = w.vereine[s.verein!], aussicht = aussichtBei(w, s, v.id), jahre = alter(s.geb, w.datum); if (i.trainer < 35 && aussicht !== 'stamm') return 'Der Trainer plant ohne dich. Der Verein bietet dir zurzeit keinen neuen Vertrag an.'; if (aussicht === 'perspektive' && jahre > 23) return 'Der Verein plant auf deiner Position mit anderen Spielern.';
  const f = forderung(w, { ...s, zufrieden: Math.max(60, s.zufrieden), id: 's0' }, v.id), gehalt = Math.round(Math.max(s.gehalt * 1.02, f.gehalt) * (0.95 + i.trainer / 1000) / 1000) * 1000; if (geplanterLohn(w, v.id) + gehalt - s.gehalt > v.lohnrahmen * 1.12) return 'Der Gehaltsrahmen ist ausgeschöpft. Zurzeit kann dir der Verein nichts anbieten.';
  const a: Spielerangebot = { id: w.zaehler++, verein: v.id, art: 'verlaengerung', abloese: 0, gehalt, handgeld: Math.min(Math.max(0, v.konto), f.handgeld), jahre: jahre > 32 ? 1 : jahre > 28 ? 2 : 3, frist: plusTage(w.datum, 21), aussicht }; i.angebote.push(a);
  nachricht(w, 'Dein Verein will verlängern', `${v.name} bietet dir ${a.jahre} ${a.jahre === 1 ? 'weiteres Jahr' : 'weitere Jahre'} und ${zeigeGeld(gehalt)} im Jahr. Antworte bis ${zeige(a.frist)} unter „Mein Spieler“.`, true, 'Sportdirektor'); return null;
}
/** In Spanien gehört eine Ausstiegssumme in jeden Vertrag. Auch sie ersetzt nicht die Zustimmung des Nutzers. */
const pflichtklausel = (w: Welt, s: Spieler, verein: string) => klauselPflicht(w, verein) ? klauselwahl(w, s, verein).stufen[3].summe : null;
const hole = (w: Welt, id: number) => { const s = meinSpieler(w), a = w.ich?.angebote.find(x => x.id === id); if (!s || !a || a.frist <= w.datum) throw new Error('Dieses Angebot gilt nicht mehr.'); return { s, a, i: w.ich! }; };
export function nimmAngebotAn(w: Welt, id: number): string {
  const { s, a, i } = hole(w, id), v = w.vereine[a.verein];
  if (w.spiele.some(x => x.datum === w.datum && !x.erg && w.verein && (x.h === w.verein || x.a === w.verein))) throw new Error('Heute ist noch ein Spiel. Danach kannst du unterschreiben.');
  if (a.art === 'verlaengerung') {
    if (s.verein !== a.verein) throw new Error('Dieses Angebot gilt nicht mehr.'); s.gehalt = a.gehalt; s.vertragBis = `${+s.vertragBis.slice(0, 4) + a.jahre}-06-30`; s.herkunft.vertrag = 'erzeugt'; buche(v, 'handgeld', -a.handgeld); i.verdient += a.handgeld; zahleHandgeld(w, a.handgeld);
    i.angebote = i.angebote.filter(x => x !== a); delete i.wunsch; s.liste = false; s.zufrieden = Math.max(s.zufrieden, 75); bewege(w, 4); gleicheVertragAb(w, s); delete s.wunsch; const k = pflichtklausel(w, s, v.id); if (k) s.klausel = k; else delete s.klausel; return `Du hast bis ${zeige(s.vertragBis)} verlängert.`;
  }
  if (gesperrt(w)) throw new Error(`Bis zum Ende deiner Sperre am ${zeige(w.privat!.sperre!.bis)} darfst du den Verein nicht wechseln.`);
  const h = wechselhindernis(w, s, a.verein); if (h) { i.angebote = i.angebote.filter(x => x !== a); throw new Error(h); } if (v.konto < a.abloese) { i.angebote = i.angebote.filter(x => x !== a); throw new Error(`${v.name} kann die Ablöse nicht mehr bezahlen und zieht sich zurück.`); }
  const x = vereinbare(w, s, a.verein, { abloese: a.abloese, gehalt: a.gehalt, handgeld: a.handgeld, jahre: a.jahre, leihe: a.art === 'leihe', klausel: a.art === 'leihe' ? null : pflichtklausel(w, s, a.verein) }); i.angebote = []; delete i.wunsch; i.verdient += a.handgeld; zahleHandgeld(w, a.handgeld); s.liste = false;
  if (x.vollzogen) { folgeVerein(w); return `Willkommen bei ${v.name}! Du bist sofort spielberechtigt.`; }
  nachricht(w, `Du wechselst zu ${v.name}`, `Der Wechsel gilt ab dem ${zeige(x.termin)}${s.verein ? `. Bis dahin spielst du weiter für ${vereinsName(w, s.verein)}` : ''}.`, false, BERATER); return `Einig! Am ${zeige(x.termin)} wechselst du zu ${v.name}.`;
}
export function lehneAngebotAb(w: Welt, id: number) { const { a, i } = hole(w, id); i.angebote = i.angebote.filter(x => x !== a); (i.abgesagt ??= {})[a.art === 'verlaengerung' ? 'verlaengerung' : a.verein] = w.datum; }
/** Mehr Gehalt verlangen, einmal je Angebot. Wer für den Verein wichtig ist, hat bessere Karten. */
export function verhandle(w: Welt, id: number): { ok: boolean; text: string } {
  const { a, i } = hole(w, id), v = w.vereine[a.verein]; if (a.art === 'leihe') throw new Error('Bei einer Leihe bleibt dein Gehalt gleich.'); if (a.nachverhandelt) throw new Error('Mehr ist nicht drin. Das ist das letzte Angebot.'); a.nachverhandelt = true;
  const z = wuerfel(w, `verhandle/${id}`), p = z.next(), gut = { stamm: 0.65, rotation: 0.5, ergaenzung: 0.35, perspektive: 0.35 }[a.aussicht];
  if (p < gut) { a.gehalt = Math.round(a.gehalt * (1.06 + z.next() * 0.08) / 1000) * 1000; return { ok: true, text: `${v.name} geht mit: ${zeigeGeld(a.gehalt)} im Jahr.` }; }
  if (p > 0.92) { i.angebote = i.angebote.filter(x => x !== a); (i.abgesagt ??= {})[a.art === 'verlaengerung' ? 'verlaengerung' : a.verein] = w.datum; return { ok: false, text: `${v.name} ist verärgert und zieht das Angebot zurück.` }; }
  return { ok: false, text: `${v.name} bleibt beim bisherigen Angebot.` };
}

/* ---------- Gespräche ---------- */
export const THEMEN: Record<Gespraechsthema, { name: string; text: string; mit: string }> = {
  einsatz: { name: 'Mehr Einsatzzeit verlangen', text: 'Sagt der Trainer zu, bevorzugt er dich sechs Wochen lang. Sagt er nein, kostet das etwas Vertrauen.', mit: TRAINER }, rat: { name: 'Um Rat fragen', text: 'Der Trainer sagt dir, woran du arbeiten sollst, und stellt dein Training darauf ein.', mit: TRAINER },
  vertrag: { name: 'Nach einem neuen Vertrag fragen', text: 'Der Verein macht dir ein Angebot, wenn er weiter mit dir plant.', mit: 'Sportdirektor' }, wechsel: { name: 'Wechselwunsch äußern', text: 'Dein Berater sucht aktiv einen Verein. Beim Trainer verlierst du Vertrauen.', mit: BERATER }, leihe: { name: 'Um eine Leihe bitten', text: 'Dein Berater sucht einen Verein, bei dem du bis zum Saisonende mehr spielst.', mit: BERATER }, bleiben: { name: 'Wunsch zurücknehmen', text: 'Du möchtest doch bleiben. Der Trainer freut sich.', mit: TRAINER },
};
const PAUSE: Record<Gespraechsthema, number> = { einsatz: 35, rat: 28, vertrag: 45, wechsel: 28, leihe: 28, bleiben: 0 };
/** Warum dieses Gespräch gerade nicht geht. null: Es ist möglich. */
export function gespraechshindernis(w: Welt, t: Gespraechsthema): string | null {
  const s = meinSpieler(w), i = w.ich; if (!s || !i || !istSpieler(w)) return 'Das geht nur als Spieler.'; if (!s.verein) return 'Du bist zurzeit ohne Verein.'; const ab = i.gespraeche[t]; if (ab && ab > w.datum) return `Darüber sprecht ihr erst ab ${zeige(ab)} wieder.`;
  const x = vereinbarung(w, s.id); if (x && t !== 'rat' && t !== 'einsatz') return `Du wechselst am ${zeige(x.termin)} zu ${vereinsName(w, x.nach)}.`; if (['einsatz', 'rat'].includes(t) && w.vereine[s.verein].trainer === INTERIM && t === 'einsatz') return 'Der Interimstrainer macht keine Zusagen.';
  if (t === 'einsatz') { if (i.versprochen) return `Der Trainer hat dir bis ${zeige(i.versprochen)} mehr Einsätze zugesagt.`; const l = i.spiele.slice(0, 5); if (l.length < 3) return 'Warte die ersten Spiele ab.'; if (l.filter(g => g.rolle === 'startelf').length >= 4) return 'Du spielst doch fast immer von Beginn an.'; }
  if (t === 'wechsel' || t === 'leihe') { if (i.wunsch) return 'Dein Berater sucht schon.'; if (s.leiheVon) return 'Bis zum Ende der Leihe bleibst du hier.'; if (s.karriereende) return 'Du hast dein Karriereende angekündigt.'; } if (t === 'leihe' && s.vertragBis <= saisonEnde(w.saison)) return 'Dein Vertrag endet schon im Sommer.';
  if (t === 'bleiben' && !i.wunsch) return 'Du hast keinen Wechselwunsch geäußert.'; if (t === 'vertrag' && s.karriereende) return 'Du hast dein Karriereende angekündigt.'; if (t === 'vertrag' && tageZwischen(w.datum, s.vertragBis) > 730) return 'Dein Vertrag läuft noch mehr als zwei Jahre.'; return null;
}
export function sprich(w: Welt, t: Gespraechsthema): { ok: boolean; text: string } {
  const h = gespraechshindernis(w, t); if (h) throw new Error(h); const s = meinSpieler(w)!, i = w.ich!, chef = w.vereine[s.verein!].trainer; i.gespraeche[t] = plusTage(w.datum, PAUSE[t]);
  if (t === 'einsatz') {
    const v = w.vereine[s.verein!], elf = besteElf(kader(w, v.id), v.taktik.formation).elf, plus = elf.includes(s.id) ? 3 : besterPlatz(w, elf, v.taktik.formation, s).plus, punkte = (i.trainer - 50) / 8 + plus * 0.35 + 1 + wuerfel(w, 'einsatz').normal() * 0.6;
    if (punkte > 0) { i.versprochen = plusTage(w.datum, 42); bewege(w, 1); return { ok: true, text: `${chef}: „Du hast recht. In den nächsten sechs Wochen bekommst du deine Chance.“` }; }
    bewege(w, -2); return { ok: false, text: `${chef}: „${plus < -5 ? 'Auf deiner Position sind andere zurzeit klar besser. Arbeite weiter an dir.' : 'Zeig mir im Training, dass du bereit bist. Dann reden wir wieder.'}“` };
  }
  if (t === 'rat') { const k = schwaechstes(s); i.training.ziel = k; bewege(w, 1.5); return { ok: true, text: `${chef}: „Arbeite an diesem Punkt: ${TRAINING[k].name}. Das bringt dich auf deiner Position am weitesten.“ Dein Training ist darauf eingestellt.` }; }
  if (t === 'vertrag') { const g = verlaengerung(w, s, i); return g ? { ok: false, text: g } : { ok: true, text: 'Das Angebot liegt vor. Du findest es unter „Mein Spieler“.' }; }
  if (t === 'bleiben') { delete i.wunsch; s.liste = false; bewege(w, 3); return { ok: true, text: `${chef}: „Das freut mich. Dann nach vorn schauen.“` }; }
  i.wunsch = t; if (t === 'wechsel') { s.liste = true; bewege(w, -8); return { ok: true, text: 'Dein Berater hört sich ab sofort um. Der Trainer ist enttäuscht.' }; }
  bewege(w, -2); return { ok: true, text: 'Dein Berater sucht einen Verein, der dich bis zum Saisonende ausleiht.' };
}
export function setzeVerhalten(w: Welt, a: Anweisung | null) { if (!w.ich) throw new Error('Du spielst zurzeit nicht selbst.'); if (a) w.ich.verhalten = a; else delete w.ich.verhalten; }

/* ---------- Vereinswechsel ---------- */
/** Führt `w.verein` nach, wenn der Spieler den Verein gewechselt hat, vereinslos wurde oder aufgehört hat. */
export function folgeVerein(w: Welt, /** Der Verein hat den Vertrag gekündigt */ gekuendigt = false) {
  const i = w.ich; if (!i) return; const s = w.spieler[i.id]; if (!s) return endeLaufbahn(w); if (!istSpieler(w)) return; const neu = s.verein ?? '', alt = w.verein; if (neu === alt) { gleicheVertragAb(w, s); return; }
  if (alt) { const l = w.laufbahn!.at(-1)!; l.bis = w.datum; l.grund = !neu ? gekuendigt ? 'Vertrag aufgelöst' : 'Vertrag ausgelaufen' : s.leiheVon ? 'Verliehen' : w.vereine[alt].hauptverein === neu || w.vereine[neu].hauptverein === alt ? 'In die andere Mannschaft des Vereins' : 'Zu einem anderen Verein gewechselt'; w.letzteLiga = w.vereine[alt].liga; }
  w.verein = neu; i.verein = neu || alt; w.wuensche = []; w.angebote = []; w.gespraeche = {}; w.jobs = []; delete w.ziel; delete w.anfrage; delete w.sperre; for (const p of w.post) if (p.antworten && p.beantwortet === undefined) delete p.antworten;
  delete i.wunsch; delete i.versprochen; i.gespraeche = {}; i.angebote = []; w.vorstand = { vertrauen: 60, seit: w.datum }; gleicheVertragAb(w, s); ergaenzeStab(w); uebernimmVerein(w); ergaenzeScouting(w);
  if (!neu) {
    setzeZiele(w, s); if (gesperrt(w)) { nachricht(w, 'Du bist ohne Verein', `Während deiner Sperre stellt dich kein Verein ein. Ab dem ${zeige(w.privat!.sperre!.bis)} suche ich einen neuen Verein für dich.`, true, BERATER); return; }
    nachricht(w, 'Du bist ohne Verein', `Dein Vertrag ${gekuendigt ? 'ist aufgelöst' : 'ist ausgelaufen'}. Ich suche einen neuen Verein für dich. ${naechsterWechseltermin(w.datum) === w.datum ? 'Wer heute unterschreibt, ist sofort spielberechtigt.' : `Spielberechtigt bist du ab dem nächsten Wechseltermin am ${zeige(naechsterWechseltermin(w.datum))}.`}`, true, BERATER); macheAngebot(w, s, i, wuerfel(w, 'frei'), 'wechsel', 3); return;
  }
  const v = w.vereine[neu]; w.laufbahn!.push({ verein: neu, amt: 'spieler', von: w.datum }); i.chef = v.trainer; i.trainer = 55; setzeZiele(w, s);
  nachricht(w, `Willkommen bei ${v.name}`, `${v.trainer === INTERIM ? 'Zurzeit betreut uns ein Interimstrainer.' : `Dein Trainer ist ${v.trainer}.`} Er plant mit dir als ${AUSSICHT[aussichtBei(w, s, neu)]}.${s.leiheVon ? ` Die Leihe endet am ${zeige(s.leiheEnde ?? saisonEnde(w.saison))}.` : ''}`, true, v.trainer === INTERIM ? 'Vorstand' : TRAINER); vorstandsziel(w);
}

/** Der Verein löst den Vertrag des eigenen Spielers auf, ohne Abfindung. Eine Leihe und ein schon vereinbarter Wechsel enden damit auch. */
export function verliereVertrag(w: Welt, grund: string) {
  const s = meinSpieler(w); if (!s?.verein) return; const v = w.vereine[s.verein]; raeumePlatz(v, s.id); w.wechsel = w.wechsel.filter(x => x.spieler !== s.id || x.vollzogen); w.angebote = w.angebote.filter(a => a.spieler !== s.id);
  wechsleImSpeicher(s, null); s.leiheVon = s.leiheAn = null; delete s.leiheEnde; s.nr = 0; s.vertragBis = w.datum; delete s.klausel; delete s.weiter; delete s.wunsch; s.liste = false;
  nachricht(w, `${v.name} trennt sich von dir`, grund, true, 'Vorstand'); folgeVerein(w, true);
}
/** Gemeinsamer Modus: Übernimmt der Nutzer einen anderen Verein, holt er seinen Spieler zum nächsten Wechseltermin nach. Der neue Verein zahlt, was er kann. */
export function holeMitspieler(w: Welt) {
  const s = meinSpieler(w); if (!w.vereint || !s || !w.verein || s.verein === w.verein || s.karriereende || vereinbarung(w, s.id)) return; const alt = s.verein, v = w.vereine[w.verein], frei = abloesefrei(w, s);
  const x = vereinbare(w, s, v.id, { abloese: frei ? 0 : Math.round(Math.min(preis(w, s) ?? marktwert(w, s), Math.max(0, v.konto) * 0.6) / 1000) * 1000, gehalt: s.gehalt || ueblichesGehalt(s), handgeld: 0, jahre: 3, klausel: pflichtklausel(w, s, v.id) });
  nachricht(w, x.vollzogen ? 'Du spielst jetzt auch hier' : 'Du kommst auch als Spieler', `${x.vollzogen ? `Ab sofort stehst du im Kader von ${v.name}` : `Als Spieler gehörst du ab dem ${zeige(x.termin)} zu ${v.name}`}. ${x.abloese ? `Die Ablöse an ${vereinsName(w, alt!)} beträgt ${zeigeGeld(x.abloese)}.` : 'Eine Ablöse fällt nicht an.'}`, true, 'Geschäftsstelle');
}

/* ---------- Karriereende ---------- */
/** Ankündigung und Rücknahme. Die Karriere endet zum 30. Juni. Darüber entscheidet nur der Nutzer. */
export function kuendigeEndeAn(w: Welt, an: boolean) {
  const s = meinSpieler(w), i = w.ich; if (!s || !i) throw new Error('Du spielst zurzeit nicht selbst.'); if (!an) { delete s.karriereende; return; } if (vereinbarung(w, s.id)) throw new Error('Du hast schon bei einem anderen Verein unterschrieben.');
  s.karriereende = { am: saisonEnde(w.saison), grund: 'alter' }; i.angebote = []; delete i.wunsch; s.liste = false; nachricht(w, 'Dein letztes Jahr als Spieler', `Nach dem ${zeige(s.karriereende.am)} hörst du auf. Bis dahin kannst du es dir anders überlegen.`, false, BERATER);
}
function endeLaufbahn(w: Welt) {
  const i = w.ich!, spieler = istSpieler(w); delete w.ich; if (!spieler) { nachricht(w, 'Deine Karriere als Spieler ist vorbei', 'Du bist jetzt nur noch Cheftrainer und Sportdirektor.', true, 'Geschäftsstelle'); return; }
  nachricht(w, 'Deine Karriere als Spieler ist vorbei', 'Deine Erfahrung ist gefragt. Vereine bieten dir einen Einstieg als Trainer an, die Angebote findest du unter „Meine Karriere“.', true, BERATER); delete w.vertrag; nachSpielerlaufbahn(w, i.beste);
}
