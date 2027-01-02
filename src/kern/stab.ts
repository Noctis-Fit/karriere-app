/**
 * Menschen im Verein: Mitarbeiterstab mit Können und Wirkung, dazu Profile aller Trainer und die Trainersuche.
 * Die Namen der Mitarbeiter sind erfunden, weil es keine verlässlichen freien Daten gibt. Trainernamen stammen aus der Kaderdatei, ihr Können ist geschätzt.
 */
import { besteElf, kader } from './aufstellung.ts';
import { plusTage } from './datum.ts';
import { FORMATIONEN } from './formationen.ts';
import { buche } from './finanzen.ts';
import { INTERIM, macheFrei } from './karriere.ts';
import { niveau, zeigeGeld } from './markt.ts';
import { exbewerber, rueckkehrInsAmt } from './ehemalige.ts';
import { staerke } from './staerke.ts';
import { AEMTER, type Amt, type Person, type Rolle, type Trainerprofil, type Verein, type Welt } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { ideenname } from './taktiken.ts';
import { grundtaktik, vorliebe } from './trainertaktik.ts';
import { pruefeMitglieder } from './trainerteam.ts';
import { amtsantritt, rufVon } from './trainerwelt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const ROLLEN: Record<Rolle, { name: string; aufgabe: string; lohn: number; rang: number }> = {
  praesident: { name: 'Präsident', aufgabe: 'Vertritt den Verein, gibt die Ziele vor und wird von den Mitgliedern gewählt. Viel Gelassenheit dämpft den Ärger nach Niederlagen.', lohn: 0, rang: 4 },
  geschaeftsfuehrer: { name: 'Geschäftsführer', aufgabe: 'Verantwortet Haushalt, Sponsoren und Stadion. Mehr Können bringt mehr Geld von Sponsoren.', lohn: 300_000, rang: 3 },
  sportvorstand: { name: 'Geschäftsführer Sport', aufgabe: 'Legt die sportliche Strategie fest. Mehr Können hebt die Leistung der Akademie.', lohn: 280_000, rang: 2 },
  sportdirektor: { name: 'Sportdirektor', aufgabe: 'Führt Transfers und Verträge, wenn du es nicht selbst tust. Mehr Können heißt mehr Abschlüsse.', lohn: 200_000, rang: 1 },
  cotrainer: { name: 'Co-Trainer', aufgabe: 'Leitet das tägliche Training. Spieler entwickeln sich schneller.', lohn: 90_000, rang: -1 },
  torwarttrainer: { name: 'Torwarttrainer', aufgabe: 'Verbessert die Torhüter und empfiehlt die Nummer eins.', lohn: 60_000, rang: -1 },
  athletiktrainer: { name: 'Athletiktrainer', aufgabe: 'Steuert die Belastung. Die Spieler erholen sich schneller.', lohn: 55_000, rang: -1 },
  analyst: { name: 'Spielanalyst', aufgabe: 'Wertet eigene Spiele aus und lernt den nächsten Gegner kennen.', lohn: 50_000, rang: -1 },
  jugendleiter: { name: 'Jugendleiter', aufgabe: 'Führt die Akademie. Jeden Sommer rücken bessere Talente auf.', lohn: 70_000, rang: 0 },
  jugendtrainer: { name: 'U19-Trainer', aufgabe: 'Trainiert die U19 und die U17. Talente entwickeln sich schneller.', lohn: 45_000, rang: 0 },
  arzt: { name: 'Mannschaftsarzt', aufgabe: 'Stellt Diagnosen. Verletzungen dauern kürzer.', lohn: 90_000, rang: 0 },
  physio: { name: 'Physiotherapeut', aufgabe: 'Baut verletzte Spieler wieder auf. Sie kommen fitter zurück.', lohn: 45_000, rang: 0 },
};
/** Der U19-Trainer kam später dazu und steht hinten, damit die übrigen Personen in bestehenden Karrieren dieselben bleiben. */
export const ROLLENLISTE = [...(Object.keys(ROLLEN) as Rolle[]).filter(r => r !== 'jugendtrainer'), 'jugendtrainer'] as Rolle[];
/** Der Cheftrainer steht auf 0, Co-Trainer und Jugendtrainer darunter. */
export const amtRang = (a: Amt) => a === 'spieler' ? -9 : AEMTER.indexOf(a) - AEMTER.indexOf('trainer');
/** Nicht jeder Verein hat einen Präsidenten. Bei Werksvereinen und Kapitalgesellschaften führt ein Aufsichtsrat. */
export const hatPraesident = (w: Welt, id: string) => { const v = w.vereine[id]; return !v.hauptverein && !/Leverkusen|Wolfsburg/.test(v.name) && !['ENG', 'KSA'].includes(w.ligen.find(l => l.id === v.liga)?.land ?? ''); };
const besetzbar = (w: Welt, id: string, r: Rolle) => r !== 'praesident' || hatPraesident(w, id);
const norm = (w: Welt, id: string) => klemme(Math.round(w.vereine[id].niveau - 8), 35, 85);
const lohn = (r: Rolle, k: number) => Math.round(ROLLEN[r].lohn * Math.exp((k - 62) * 0.045) / 5000) * 5000;

type Namen = string[][];
function namen(w: Welt): Namen { const alle = Object.values(w.spieler).filter(s => s.name.includes(' ')), land = meineLiga(w).land, l = alle.filter(s => s.nat === land); return (l.length > 30 ? l : alle).map(s => s.name.split(' ')); }
const person = (z: Zufall, l: Namen, r: Rolle, mitte: number, streuung: number): Person => { const k = Math.round(klemme(mitte + z.normal() * streuung, 20, 97)); return { name: `${z.aus(l)[0]} ${z.aus(l).at(-1)}`, koennen: k, gehalt: lohn(r, k) }; };
/** Richtet den Stab ein, auch in älteren Spielständen und nach einem Vereinswechsel. */
export function ergaenzeStab(w: Welt) {
  w.amt ??= w.modus; w.start ??= w.modus;
  if (!w.trainer) { w.trainer = {}; for (const v of Object.values(w.vereine)) { if (!v.trainer || v.trainer === INTERIM || v.trainer === w.nutzer) continue; w.trainer[v.trainer] ??= neuesProfil(v.trainer, v.niveau, v.taktik.formation); if (v.taktik.formation === w.trainer[v.trainer].formation) grundtaktik(w, v); } }
  if (w.stab?.verein === w.verein) {
    if (w.verein && !w.stab.personen.jugendtrainer && w.amt !== 'jugendtrainer') { const p = w.stab.personen.jugendtrainer = person(new Zufall(streuwert(`${w.saat}/${w.verein}/u19`)), namen(w), 'jugendtrainer', w.stab.norm, 8); w.stab.grundgehalt += p.gehalt; }
    return;
  }
  w.fuehrung = { strategie: 'ausgewogen', anspruch: 0, delegiert: amtRang(w.amt) >= 3, freigaben: [] };
  if (!w.verein) { w.stab = { verein: '', norm: 60, grundgehalt: 0, personen: {} }; return; }
  const z = new Zufall(streuwert(`${w.saat}/${w.datum}/${w.verein}/stab`)), l = namen(w), n = norm(w, w.verein), personen: Partial<Record<Rolle, Person>> = {};
  for (const r of ROLLENLISTE) if (besetzbar(w, w.verein, r) && r !== w.amt) personen[r] = person(z, l, r, n, 8);
  w.stab = { verein: w.verein, norm: n, grundgehalt: 0, personen }; w.stab.grundgehalt = gehaelter(w);
}
const gehaelter = (w: Welt) => Object.values(w.stab!.personen).reduce((a, p) => a + p.gehalt, 0);
/** Wirkung eines Mitarbeiters im eigenen Verein: 0 ist das übliche Niveau des Vereins, höchstens 1,5. */
export function einfluss(w: Welt, verein: string | null, r: Rolle): number { const p = verein && verein === w.verein && w.stab?.verein === verein ? w.stab.personen[r] : null; return p ? klemme((p.koennen - w.stab!.norm) / 20, -1, 1.5) : 0; }

/** Wen darf der Nutzer in seinem Amt austauschen? Trainer bestimmen ihren Stab, alle anderen auch die Ebenen darunter. */
export const darfBesetzen = (w: Welt, r: Rolle) => ROLLEN[r].rang < amtRang(w.amt!) || (w.amt === 'trainer' && ROLLEN[r].rang < 0);
/** Drei Bewerber je Aufgabe, jeden Monat andere. */
export function bewerber(w: Welt, r: Rolle): Person[] { const z = new Zufall(streuwert(`${w.saat}/${w.datum.slice(0, 7)}/${w.verein}/${r}`)), l = namen(w), alle = Array.from({ length: 3 }, () => person(z, l, r, w.stab!.norm + 3, 11)), ex = exbewerber(w, r, k => lohn(r, k)); if (ex) alle[2] = ex; return alle; }
/** Am 1. Juli: Frühere Spieler übernehmen Ämter, die der Nutzer nicht selbst besetzt. */
export const stabsommer = (w: Welt) => rueckkehrInsAmt(w, r => darfBesetzen(w, r), lohn);
export const abfindungPerson = (p: Person) => Math.round(p.gehalt / 2);
export function besetzeRolle(w: Welt, r: Rolle, nr: number) {
  if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); if (!darfBesetzen(w, r)) throw new Error('Darüber entscheidet in deinem Amt jemand anderes.');
  const neu = bewerber(w, r)[nr], alt = w.stab!.personen[r], v = w.vereine[w.verein], kosten = alt ? abfindungPerson(alt) : 0; if (!neu) throw new Error('Diese Bewerbung gibt es nicht mehr.'); if (alt?.name === neu.name) throw new Error(`${neu.name} arbeitet schon hier.`);
  if (kosten > v.konto) throw new Error('Das Budget reicht für die Abfindung nicht.'); if (kosten) buche(v, 'gehaelter', -kosten); w.stab!.personen[r] = neu;
}
/** Nach einem Amtswechsel im Verein: Das neue Amt übernimmt der Nutzer, das alte bekommt eine neue Person. */
export function rueckeNach(w: Welt, alt: Rolle | 'trainer', neu: Rolle | 'trainer') {
  const z = new Zufall(streuwert(`${w.saat}/${w.datum}/nachfolge`)), p = w.stab!.personen; if (neu !== 'trainer') delete p[neu]; if (alt !== 'trainer') p[alt] = person(z, namen(w), alt, w.stab!.norm + 3, 8);
}
/** Am Monatsersten: Mehrkosten des Stabs und Berichte der Mitarbeiter. */
export function stabmonat(w: Welt, z: Zufall) {
  if (!w.verein || !w.stab) return; const v = w.vereine[w.verein], mehr = Math.round((gehaelter(w) - w.stab.grundgehalt) / 12), m = w.datum.slice(5, 7), k = kader(w, v.id); if (mehr) buche(v, 'betrieb', -mehr);
  if (['09', '02'].includes(m) && w.stab.personen.torwarttrainer) { const t = k.filter(s => s.pos === 'TW' && !s.verletzt).sort((a, b) => staerke(b) + b.form * 0.3 - staerke(a) - a.form * 0.3); if (t.length > 1) { nachricht(w, `Meine Nummer eins: ${t[0].name}`, `Im Training ist ${t[0].name} zurzeit am stärksten. Dahinter folgt ${t[1].name}.`, false, 'Torwarttrainer'); w.post[0].spieler = t[0].id; } }
  const muede = k.filter(s => !s.verletzt && s.fit < 80); if (muede.length >= 4) nachricht(w, 'Die Belastung ist hoch', `${muede.length} Spieler sind unter 80 Prozent Fitness, vor allem ${[...muede].sort((a, b) => a.fit - b.fit).slice(0, 3).map(s => s.name).join(', ')}. Mehr Wechsel würden helfen.`, false, 'Athletiktrainer');
  const l = w.spiele.filter(s => s.erg && s.werte && (s.h === v.id || s.a === v.id) && s.datum >= plusTage(w.datum, -31)); if (l.length >= 3 && z.chance(0.6)) {
    const x = l.reduce((a, s) => { const i = s.h === v.id ? 0 : 1; return { f: a.f + s.werte![i].xg, g: a.g + s.werte![1 - i].xg, t: a.t + s.erg![i], k: a.k + s.erg![1 - i] }; }, { f: 0, g: 0, t: 0, k: 0 }), n = (y: number) => (y / l.length).toFixed(1).replace('.', ',');
    nachricht(w, 'Auswertung des Monats', `In ${l.length} Spielen hatten wir im Schnitt ${n(x.f)} erwartete Tore und haben ${n(x.t)} geschossen. Zugelassen haben wir ${n(x.g)}, kassiert ${n(x.k)}. ${x.t < x.f - 1.5 ? 'Wir machen zu wenig aus unseren Chancen.' : x.k > x.g + 1.5 ? 'Wir bekommen mehr Gegentore, als die Chancen des Gegners hergeben.' : x.f < x.g ? 'Wir lassen mehr zu, als wir selbst erspielen.' : 'Die Richtung stimmt.'}`, false, 'Spielanalyst');
  }
}

/* ---------- Trainer ---------- */
/** Können und Vorlieben hängen fest am Namen, damit ein Trainer in jedem Verein derselbe bleibt. */
export function neuesProfil(name: string, n: number, formation?: string): Trainerprofil {
  const z = new Zufall(streuwert(`trainer/${name}`)), p = z.next(), koennen = Math.round(klemme(n - 6 + z.normal() * 7, 30, 97));
  return { formation: formation ?? z.aus(Object.keys(FORMATIONEN)), pressing: p < 0.28 ? -1 : p < 0.8 ? 0 : 1, koennen, jugend: Math.round(klemme(55 + z.normal() * 16, 15, 97)) };
}
export const profil = (w: Welt, name: string) => (w.trainer ??= {})[name] ??= neuesProfil(name, 66);
/** Vorteil im Spiel durch den Trainer, in Stärkepunkten. Der Nutzer selbst bekommt weder Vorteil noch Nachteil. */
export function trainerbonus(w: Welt, v: Verein): number { if (v.trainer === INTERIM) return -0.4; const p = w.trainer?.[v.trainer]; return p && v.trainer !== w.nutzer ? klemme((p.koennen - (v.niveau - 6)) / 14, -0.8, 0.8) : 0; }
/** Ein neuer Trainer bringt seine übliche Taktik mit. */
export function setzeTrainer(w: Welt, v: Verein, name: string, woher?: string) { const p = profil(w, name); v.trainer = name; amtsantritt(w, v, name, woher); if (!v.taktik.auto) return; grundtaktik(w, v); Object.assign(v.taktik, besteElf(kader(w, v.id), p.formation)); }
const trainerlohn = (n: number) => Math.round(250_000 * Math.exp((n - 62) * 0.15) / 10_000) * 10_000;
export interface Kandidat { name: string; verein: string | null; abloese: number; profil: Trainerprofil }
/** Trainer, die zum Verein passen und kommen würden: vereinslose und Trainer schwächerer Vereine. */
export function trainerkandidaten(w: Welt): Kandidat[] {
  const n = niveau(w, w.verein), frei = [...new Set(w.trainerfrei ?? [])].filter(t => t !== w.nutzer && t !== INTERIM).map((name): Kandidat => ({ name, verein: null, abloese: 0, profil: profil(w, name) })).filter(k => k.profil.koennen <= n + 5);
  const feste = Object.values(w.vereine).filter(v => v.liga !== 'gast' && v.id !== w.verein && v.trainer !== INTERIM && v.trainer !== w.nutzer).map(v => ({ v, n: niveau(w, v.id) })).filter(x => x.n < n - 1 && x.n > n - 14).map(({ v, n }): Kandidat => ({ name: v.trainer, verein: v.id, abloese: trainerlohn(Math.max(n, rufVon(w, v.trainer))) * 2, profil: profil(w, v.trainer) })).filter(k => rufVon(w, k.name) <= n + 5);
  const besser = (a: Kandidat, b: Kandidat) => b.profil.koennen - a.profil.koennen; return [...frei.sort(besser).slice(0, 5), ...feste.sort(besser).slice(0, 5)].sort(besser);
}
function chef(w: Welt) { if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); if (w.modus !== 'sportdirektor') throw new Error('Über den Trainer entscheidet die Vereinsführung.'); if (w.vereint) throw new Error('Der Cheftrainer bist du selbst.'); return w.vereine[w.verein]; }
export const trainerabfindung = (w: Welt) => trainerlohn(niveau(w, w.verein));
export function entlasseTrainer(w: Welt) {
  const v = chef(w), k = trainerabfindung(w), name = v.trainer; pruefeMitglieder(w); if (name === INTERIM) throw new Error('Zurzeit betreut ein Interimstrainer die Mannschaft.'); if (k > v.konto) throw new Error('Das Budget reicht für die Abfindung nicht.');
  buche(v, 'gehaelter', -k); macheFrei(w, v.id, 'trainer', 28); nachricht(w, `Trennung von ${name}`, `Ein Interimstrainer übernimmt. Suche unter „Personal und Ämter“ einen Nachfolger. Ohne deine Entscheidung besetzt der Vorstand die Stelle in vier Wochen selbst.`, false, 'Vorstand');
}
export function verpflichteTrainer(w: Welt, name: string) {
  const v = chef(w), k = trainerkandidaten(w).find(x => x.name === name); if (!k) throw new Error('Dieser Trainer steht nicht mehr zur Verfügung.'); if (v.trainer !== INTERIM) throw new Error('Zuerst musst du dich vom jetzigen Trainer trennen.'); if (k.abloese > v.konto) throw new Error('Das Budget reicht für die Ablöse nicht.');
  if (k.verein) { buche(v, 'kaeufe', -k.abloese); buche(w.vereine[k.verein], 'verkaeufe', k.abloese); macheFrei(w, k.verein, 'trainer', 21, 'abgeworben'); }
  w.trainerfrei = w.trainerfrei!.filter(t => t !== name); w.stellen = w.stellen!.filter(s => !(s.verein === v.id && s.amt === 'trainer')); setzeTrainer(w, v, name, k.verein ?? undefined);
  nachricht(w, `${name} ist unser neuer Trainer`, `${k.verein ? `Der Trainer kommt von ${vereinsName(w, k.verein)}, die Ablöse beträgt ${zeigeGeld(k.abloese)}.` : 'Der Trainer war zuletzt ohne Verein.'} Bevorzugt wird das ${k.profil.formation}, die Spielidee heißt „${ideenname(vorliebe(name, k.profil).stil)}“.`, false, 'Geschäftsstelle');
}
