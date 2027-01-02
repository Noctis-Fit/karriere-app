/**
 * Eigenständige Trainerwelt: Jeder Trainer hat ein Ansehen, ein Alter, eine Herkunft und einen Vertrag. Er wird entlassen, tritt zurück, wechselt den Verein
 * oder das Land, übernimmt ein Nationalteam und hört irgendwann auf. Dazu kommen Rivalitäten, auch mit dem Nutzer.
 * Echt sind nur Angaben aus der Kaderdatei (Geburtsdatum, Land, Nationaltrainer). Alles andere ist geschätzt, neue Trainer haben erfundene Namen.
 * Entlassen und eingestellt wird einmal pro Woche in karriere.ts, die Regeln dafür stehen hier. Die Wahrscheinlichkeiten sind gewählt, nicht gemessen.
 */
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { istDerby } from './derbys.ts';
import { grosserTitel } from './geschichte.ts';
import { INTERIM, macheFrei } from './karriere.ts';
import { landVon } from './lebenslauf.ts';
import { niveau } from './markt.ts';
import { fans, poste, vertrauen, wuerfel } from './medien.ts';
import { beschaeftigt, erwarteteRunden, landesstaerke } from './nationaltrainer.ts';
import { GAST } from './pokal.ts';
import { neuesProfil, profil } from './stab.ts';
import { landesformation, landname } from './turnier.ts';
import { WETTKAMPF } from './turnierdaten.ts';
import { istCheftrainer } from './trainerteam.ts';
import type { Laenderspiel, Spiel, Startdaten, TabellenZeile, Trainerprofil, Trainerrivalen, Trainerwechsel, Trainerwelt, Turnier, Verein, Welt } from './typen.ts';
import { trageEin } from './vereinswelt.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), PROTOKOLL = 200, RIVALEN = 80, DUELLE = 250;
/** Ab hier gilt ein Verhältnis als Rivalität, die Folgen hat. */
export const RIVAL = 30;
const echter = (w: Welt, name?: string): name is string => !!name && name !== INTERIM && name !== w.nutzer && !/^unbekannt$/i.test(name);
const leer = (): Trainerwelt => ({ wechsel: [], rivalen: [], national: {}, turniere: [], duelle: {} });
const welt = (w: Welt) => w.trainerwelt ??= leer();
const runde = (x: number) => Math.round(x * 10) / 10;

/* ---------- Person ---------- */
/** Länder mit gemeinsamer Sprache oder engem Austausch. Dorthin wechseln Trainer leichter. */
const RAEUME = ['GER AUT SUI LIE LUX', 'ENG SCO WAL NIR IRL USA AUS CAN NZL', 'ESP ARG URU COL CHI MEX PER ECU PAR VEN BOL AND', 'POR BRA ANG CPV MOZ', 'FRA BEL SUI LUX MAR ALG TUN SEN CIV MLI CMR', 'NED BEL', 'ITA SUI SMR MLT', 'SWE NOR DEN FIN ISL FRO', 'CRO SRB BIH SVN MNE MKD KVX', 'CZE SVK POL', 'GRE CYP', 'ROU MDA', 'TUR AZE', 'UKR BLR RUS KAZ GEO ARM', 'EST LVA LTU', 'KSA UAE QAT EGY JOR IRQ KUW BHR OMA'].map(r => new Set(r.split(' ')));
const nah = (a?: string | null, b?: string | null) => !!a && !!b && RAEUME.some(r => r.has(a) && r.has(b));
/** Alter eines Trainers. Ohne bekanntes Geburtsdatum hängt der geschätzte Jahrgang fest am Namen. */
export function traineralter(w: Welt, name: string): { jahre: number; geschaetzt: boolean } {
  const g = w.trainer?.[name]?.geb, jahr = g ? +g.slice(0, 4) : 1963 + Math.abs(streuwert(`trainer/${name}/geb`)) % 26, schon = !g || g.length < 10 || w.datum.slice(5) >= g.slice(5);
  return { jahre: +w.datum.slice(0, 4) - jahr - (schon ? 0 : 1), geschaetzt: !g };
}
/** Ansehen eines Trainers auf der Skala des Vereinsniveaus. Für den Nutzer gilt sein eigener Ruf. */
export const rufVon = (w: Welt, name: string) => name === w.nutzer ? w.ruf ?? 60 : w.trainer?.[name]?.ruf ?? (w.trainer?.[name]?.koennen ?? 60) + 6;
const aendereRuf = (p: Trainerprofil, d: number) => { p.ruf = runde(klemme((p.ruf ?? p.koennen + 6) + d, 35, 97)); };

/** Ergänzt fehlende Angaben, auch in Spielständen aus früheren Versionen. Bekannte Werte bleiben unverändert. */
export function ergaenzeTrainerwelt(w: Welt) {
  const t = welt(w);
  for (const v of Object.values(w.vereine)) {
    if (!echter(w, v.trainer) || v.liga === GAST) continue; const p = profil(w, v.trainer); if (p.ruf !== undefined) continue;
    const n = niveau(w, v.id); p.ruf = runde(klemme(n + (p.koennen - (n - 6)) * 0.35, 35, 97)); p.vertrag ??= w.saison + Math.abs(streuwert(`trainer/${v.trainer}/vertrag`)) % 3; p.seit ??= w.datum;
    if (!p.nat) { const l = landVon(w, v.id); if (l) { p.nat = l; p.natGeschaetzt = true; } }
  }
  for (const n of w.trainerfrei ?? []) if (echter(w, n)) profil(w, n).frei ??= w.datum;
  for (const e of w.ehemalige ?? []) { const p = e.trainer ? w.trainer?.[e.name] : undefined; if (p && !p.geb) { p.geb = e.geb; p.nat = e.nat; delete p.natGeschaetzt; } }
  if (w.nationen && !Object.keys(t.national).length) for (const land of Object.keys(w.nationen)) {
    if (w.nationaltrainer?.land === land) continue; const z = new Zufall(streuwert(`${w.saat}/bank/${land}`));
    // Mit echten Angaben ist ein fehlender Name eine freie Stelle, ohne sie steht dort ein erfundener Trainer.
    if (!t.echt) neuerLandestrainer(w, land, z); else t.national[land] = { seit: w.datum, bis: plusTage(w.datum, z.zahl(14, 60)) };
  }
}
/** Trägt Geburtsdaten und Länder echter Trainer ein. Was die Kaderdatei nicht kennt, bleibt geschätzt. */
export function uebernimmTrainerdaten(w: Welt, d: Startdaten) {
  for (const [name, x] of Object.entries(d.trainerdaten?.leute ?? {})) {
    const p = w.trainer && Object.hasOwn(w.trainer, name) ? w.trainer[name] : undefined; if (!p || p.erfunden || name === w.nutzer) continue;
    if (x.geb && !p.geb) p.geb = x.geb; if (x.nat && (!p.nat || p.natGeschaetzt)) { p.nat = x.nat; delete p.natGeschaetzt; }
  }
}
/** Setzt die echten Nationaltrainer ein, solange noch keine anderen im Amt waren. Wer schon einen Verein im Spiel trainiert, übernimmt kein zweites Amt. */
export function uebernimmNationaltrainer(w: Welt, d: Startdaten) {
  const l = d.trainerdaten?.nationaltrainer, t = welt(w); if (!l || !w.nationen || Object.keys(t.national).length) return; t.echt = true; const imAmt = new Set(Object.values(w.vereine).map(v => v.trainer));
  // Die Namen haben den Stand der Kaderdatei. Turniere davor haben diese Trainer oft nicht verantwortet.
  t.turniere = (w.turniere ?? []).map(x => x.id);
  for (const land of Object.keys(w.nationen)) {
    if (w.nationaltrainer?.land === land) continue; const name = l[land]; if (!name || imAmt.has(name) || name === w.nutzer) { t.national[land] = { seit: w.datum, bis: plusTage(w.datum, 14 + Math.abs(streuwert(land)) % 50) }; continue; }
    const p = (w.trainer ??= {})[name] ??= { ...neuesProfil(name, landesstaerke(w, land), landesformation(land)) }, x = d.trainerdaten!.leute[name]; if (x?.geb) p.geb ??= x.geb; if (x?.nat) p.nat ??= x.nat;
    tritLandAn(w, land, name); aendereRuf(p, klemme(landesstaerke(w, land), 40, 95) + (p.koennen - (landesstaerke(w, land) - 6)) * 0.35 - rufVon(w, name)); imAmt.add(name);
  }
}

/* ---------- Protokoll ---------- */
/** Ab dieser Stärke eines Vereins oder Landes steht ein Trainerwechsel in der gemeinsamen Chronik. */
const WELTWEIT = 84;
/** Hält Bewegungen fest, die über den Verein hinaus interessieren. */
function notiere(w: Welt, x: Omit<Trainerwechsel, 'datum'>) {
  const t = welt(w), v = x.verein ? w.vereine[x.verein] : undefined, n = v ? niveau(w, v.id) : x.land ? landesstaerke(w, x.land) : rufVon(w, x.trainer); if (n < 68 && !(v && (v.id === w.verein || v.liga === meineLiga(w).id))) return;
  t.wechsel.unshift({ datum: w.datum, ...x }); if (t.wechsel.length > PROTOKOLL) t.wechsel.length = PROTOKOLL; if (n < WELTWEIT) return;
  // Die gemeinsame Chronik nimmt nur das auf, was weltweit auffällt. Alles andere steht im Protokoll der Trainerwelt.
  if (v && x.art === 'neu') trageEin(w, 'trainer', v.id, `${x.trainer} ist neuer Trainer von ${v.name}${x.woher ? ` und kommt von ${vereinsName(w, x.woher)}` : ''}.`, 2);
  else if (v && x.art === 'entlassen') trageEin(w, 'trainer', v.id, `${v.name} entlässt ${x.trainer}.`, 1);
  else if (v && x.art === 'zurueck') trageEin(w, 'trainer', v.id, `${x.trainer} tritt bei ${v.name} zurück.`, 1);
  else if (v && x.art === 'ruhestand') trageEin(w, 'trainer', v.id, `${x.trainer} beendet die Trainerlaufbahn.`, 2);
  else if (x.art === 'verband' && x.land) trageEin(w, 'nationaltrainer', '', `${x.trainer} ist neuer Nationaltrainer: ${landname(w, x.land)}.`, 2).land = x.land;
}
/** Text zum Abschied eines Trainers für die Netzwerke. Leer bei einer gewöhnlichen Entlassung. */
export function abschiedstext(w: Welt, verein: string, name: string): string {
  const x = w.trainerwelt?.wechsel.find(x => x.verein === verein && x.trainer === name && x.art !== 'neu'), v = vereinsName(w, verein); if (!x || tageZwischen(x.datum, w.datum) > 10) return '';
  return { zurueck: `${name} tritt als Trainer von ${v} zurück.${x.grund ? ` ${x.grund}` : ''}`, auslauf: `${name} und ${v} gehen getrennte Wege. Der Vertrag wird nicht verlängert.`, ruhestand: `${name} hört auf. Danke für alles, Trainer!`, abgeworben: `${name} verlässt ${v} und übernimmt einen anderen Verein.`, verband: `${name} verlässt ${v} und wird Nationaltrainer.` }[x.art as string] ?? '';
}
/** Neuer Trainer eines Vereins: Vertrag, Beginn der Amtszeit, Eintrag. Aufgerufen, wenn er schon eingetragen ist. */
export function amtsantritt(w: Welt, v: Verein, name: string, woher?: string) {
  if (!echter(w, name)) return; const p = profil(w, name), z = new Zufall(streuwert(`${w.saat}/${w.datum}/${v.id}/${name}`)); if (p.ruf === undefined) p.ruf = runde(p.koennen + 6);
  p.vertrag = w.saison + (w.datum.slice(5) < '07-01' && w.datum.slice(5) > '04-15' ? z.zahl(2, 3) : z.zahl(1, 2)); p.seit = w.datum; delete p.frei; delete p.geht; delete p.gefragt;
  for (const [land, x] of Object.entries(w.trainerwelt?.national ?? {})) if (x.trainer === name) verlasseLand(w, land, false);
  // Wer kurz nach einer Entlassung kommt, bekommt es mit dem Vorgänger zu tun.
  const alt = w.trainerwelt?.wechsel.find(x => x.verein === v.id && x.art === 'entlassen' && tageZwischen(x.datum, w.datum) < 90)?.trainer ?? (w.laufbahn?.some(l => l.verein === v.id && l.grund === 'Entlassen' && l.bis && tageZwischen(l.bis, w.datum) < 90) ? w.nutzer : undefined);
  if (alt && alt !== name) schuere(w, alt, name, alt === w.nutzer ? 35 : 22, `${name} folgte bei ${v.name} auf ${alt}`); notiere(w, { art: 'neu', trainer: name, verein: v.id, ...(woher && { woher }) });
}
/** Ein Trainer verlässt seinen Verein. Aufgerufen aus `macheFrei`, solange er noch eingetragen ist. */
export function amtsende(w: Welt, v: Verein, art: Trainerwechsel['art'], grund?: string) {
  const name = v.trainer; if (!echter(w, name)) return; const p = profil(w, name); if (art !== 'abgeworben' && art !== 'verband') p.frei = w.datum; delete p.seit; delete p.geht; delete p.vertrag; if (art === 'entlassen') aendereRuf(p, -1.2); else if (art === 'zurueck') aendereRuf(p, -0.5);
  notiere(w, { art, trainer: name, verein: v.id, ...(grund && { grund }) });
  if (art === 'ruhestand') gehInRuhestand(w, name);
}
/** Er steht danach nicht mehr zur Verfügung, auch nicht als früherer Spieler. */
function gehInRuhestand(w: Welt, name: string) {
  w.trainerfrei = w.trainerfrei?.filter(n => n !== name); const e = w.ehemalige?.find(e => e.trainer && e.name === name); if (e) { delete e.trainer; delete e.ziel; delete e.ab; } const p = w.trainer?.[name]; if (p) delete p.frei;
}

/* ---------- Trennung ---------- */
export interface Lage { verein: string; /** Plätze unter der eigenen Stärke, umgerechnet auf eine Liga mit 18 Vereinen */ zuTief: number; /** Ungeduld des Vereins, 1 ist normal */ druck: number; /** Ende Mai bis Mitte Juni */ sommer: boolean; /** Der Nutzer entscheidet als Sportdirektor selbst über Entlassungen und Verträge */ selbst: boolean }
export interface Abgang { art: 'entlassen' | 'zurueck' | 'auslauf' | 'ruhestand'; grund?: string }
const PUNKTE: Record<string, number> = { S: 3, U: 1, N: 0 };
/** Entscheidet einmal pro Woche, ob ein Trainer geht. */
export function abgang(w: Welt, z: Zufall, l: Lage): Abgang | null {
  const v = w.vereine[l.verein], name = v.trainer; if (!echter(w, name)) return null; const p = profil(w, name), n = niveau(w, v.id), ruf = rufVon(w, name), serie = v.taktik.serie ?? '', krise = serie.length === 5 && [...serie].reduce((a, c) => a + PUNKTE[c], 0) <= 2 && l.zuTief >= 1;
  if (!l.selbst) {
    // Bekannte Vereine stehen stärker unter Beobachtung und handeln schneller.
    const eile = klemme((n - 55) / 12, 0.45, 2.6), q = ((l.zuTief >= 3 ? (l.zuTief - 2) * 0.0055 : 0) + (krise ? 0.03 : 0)) * l.druck * eile;
    if (z.chance(q)) return z.chance(0.13) ? { art: 'zurueck', grund: 'Als Grund gilt die sportliche Lage.' } : { art: 'entlassen' };
  }
  if (v.weg?.umbau?.seit === w.saison && z.chance(0.004)) return { art: 'zurueck', grund: 'Über den Sparkurs gab es keine Einigung.' };
  if (!l.sommer) return null;
  const alter = traineralter(w, name).jahre; if (alter >= 62 && z.chance((alter - 61) * 0.012)) return { art: 'ruhestand' };
  if (ruf > n + 6 && p.seit && tageZwischen(p.seit, w.datum) > 500 && z.chance(0.03)) return { art: 'zurueck', grund: 'Gesucht wird eine größere Aufgabe.' };
  if (p.geht !== undefined && p.geht <= w.saison) return { art: 'auslauf' }; if (p.vertrag === undefined || p.vertrag > w.saison) return null;
  // Auslaufender Vertrag: Beide Seiten müssen wollen. Über seinen eigenen Trainer entscheidet der Sportdirektor vorher selbst.
  if (l.selbst) { p.vertrag = w.saison + 1; if (p.gefragt === w.saison) nachricht(w, `${name} bleibt ein weiteres Jahr`, 'Du hast dich nicht entschieden. Der Vorstand hat den Vertrag deshalb um ein Jahr verlängert.', false, 'Vorstand'); return null; }
  const bleibt = klemme(0.86 - Math.max(0, l.zuTief) * 0.09 * l.druck - Math.max(0, ruf - n - 2) * 0.07, 0.1, 0.92); if (!z.chance(bleibt)) return { art: 'auslauf' }; p.vertrag = w.saison + z.zahl(1, 3); return null;
}
/** Im März des letzten Vertragsjahres fragt der Vorstand den Sportdirektor, ob es mit dem Trainer weitergeht. */
export function trainervertrag(w: Welt, z: Zufall) {
  if (w.modus !== 'sportdirektor' || w.vereint || !w.verein || w.datum.slice(5, 7) !== '03') return; const name = w.vereine[w.verein].trainer, p = echter(w, name) ? w.trainer?.[name] : undefined; if (!p || p.vertrag !== w.saison || p.gefragt === w.saison) return; p.gefragt = w.saison;
  if (rufVon(w, name) > niveau(w, w.verein) + 4 && z.chance(0.35)) { p.geht = w.saison; nachricht(w, `${name} verlässt uns im Sommer`, 'Mein Vertrag läuft aus, und ich möchte danach etwas Neues beginnen. Bis dahin gebe ich alles für den Verein.', true, `Trainer ${name}`); return; }
  nachricht(w, `Der Vertrag von ${name} läuft aus`, `Der Vertrag endet am 30. Juni. Soll ${name} Trainer bleiben? Ohne deine Antwort verlängert der Vorstand im Mai um ein Jahr.`, true, 'Vorstand');
  w.post[0].antworten = [{ text: 'Wir verlängern um zwei Jahre.', art: 'trainerbleibt' }, { text: 'Wir trennen uns im Sommer.', art: 'trainergeht' }];
}
export function antworteTrainervertrag(w: Welt, art: 'trainerbleibt' | 'trainergeht', titel: string): string {
  const name = w.verein ? w.vereine[w.verein].trainer : '', p = echter(w, name) ? w.trainer?.[name] : undefined; if (!p || w.modus !== 'sportdirektor' || !titel.includes(name) || p.gefragt !== w.saison || p.vertrag !== w.saison) return 'Diese Entscheidung ist nicht mehr nötig.';
  if (art === 'trainergeht') { p.geht = w.saison; return `${name} verlässt den Verein am Saisonende. Eine Abfindung fällt nicht an.`; } p.vertrag = w.saison + 2; delete p.geht; return `${name} hat bis zum 30. Juni ${p.vertrag + 1} verlängert.`;
}

/* ---------- Nachfolge ---------- */
/** Trainer im Amt, die für einen größeren Verein infrage kommen */
export interface Umworben { name: string; verein: string; n: number; land: string | null }
export interface Nachfolger { name: string; /** Verein, der ihn verliert */ von?: string }
/** Wie gern ein Trainer in ein Land geht: Heimat, vertrauter Sprachraum oder Fremde. Große Vereine holen Trainer aus aller Welt. */
const reiselust = (nat: string | undefined, land: string | null, n: number) => !nat || !land || nat === land ? 1 : (nah(nat, land) ? 0.45 : 0.12) + (n >= 76 ? 0.35 : 0);
/** Sucht einen Trainer, dessen Ansehen, Herkunft und Können zum Verein passen. Je länger die Suche dauert, desto eher bekommt ein Neuling die Chance. */
export function findeNachfolger(w: Welt, z: Zufall, v: Verein, seit: string, umworben: Umworben[]): Nachfolger | null {
  const n = niveau(w, v.id), land = landVon(w, v.id), ziel = n - 1, wartet = tageZwischen(seit, w.datum), breite = 4.5 + Math.min(3, wartet / 30), sommer = w.datum.slice(5) > '05-15' && w.datum.slice(5) < '07-20', talente = v.weg?.ziel === 'talente' || v.weg?.ziel === 'sanieren', l: [Nachfolger | null, number][] = [];
  const passt = (name: string, ruf: number) => { const p = profil(w, name); return Math.exp(-(((ruf - ziel) / breite) ** 2) + klemme(p.koennen - (n - 6), -12, 12) * 0.05 + (talente ? (p.jugend - 55) * 0.02 : 0)) * reiselust(p.nat, land, n); };
  const zuletzt = new Set((w.trainerwelt?.wechsel ?? []).filter(x => x.verein === v.id && x.art !== 'neu' && tageZwischen(x.datum, w.datum) < 900).map(x => x.trainer));
  for (const name of new Set(w.trainerfrei)) if (echter(w, name) && !zuletzt.has(name)) l.push([{ name }, passt(name, rufVon(w, name))]);
  for (const u of umworben) if (u.verein !== v.id && u.n < n - 1 && u.n > n - 14 && !zuletzt.has(u.name)) { const g = passt(u.name, Math.max(rufVon(w, u.name), ziel - 7)) * (sommer ? 0.7 : 0.12) * klemme((n - u.n) / 5, 0.3, 1.2); if (g > 0.01) l.push([{ name: u.name, von: u.verein }, g]); }
  for (const x of Object.values(w.trainerwelt?.national ?? {})) if (x.trainer && x.seit < plusTage(w.datum, -400) && echter(w, x.trainer)) { const g = passt(x.trainer, rufVon(w, x.trainer)) * 0.15; if (g > 0.01) l.push([{ name: x.trainer }, g]); }
  l.push([null, n >= 78 ? 0.01 + wartet / 2000 : n >= 70 ? 0.08 + wartet / 600 : 0.6 + wartet / 150]);
  const wahl = z.gewichtet(l, x => x[1])[0]; if (wahl) return wahl; const neu = neuling(w, z, land, n); return neu ? { name: neu } : null;
}
/** Neuer Trainer mit erfundenem Namen, zuvor Co-Trainer oder im Nachwuchs. So kommen Trainer nach, wenn andere aufhören. */
function neuling(w: Welt, z: Zufall, land: string | null, n: number, erfahren = false): string | null {
  const heim = land ? namen(w).get(land) : undefined, l = heim && heim.length > 15 ? heim : [...namen(w).values()].flat(); if (!l.length) return null; let name = '';
  for (let i = 0; i < 40 && !name; i++) { const x = `${z.aus(l).split(' ')[0]} ${z.aus(l).split(' ').at(-1)}`; if (!l.includes(x) && !w.trainer?.[x] && x !== w.nutzer && !w.geschichte?.trainer[x]) name = x; } if (!name) return null;
  const jahr = +w.datum.slice(0, 4) - (erfahren ? z.zahl(46, 60) : z.zahl(34, 46)), p: Trainerprofil = { ...neuesProfil(name, n), koennen: Math.round(klemme(n - 6 + z.normal() * 6, 30, 95)), geb: `${jahr}`, ...(land && { nat: land }), erfunden: true }; p.ruf = runde(klemme(n - (erfahren ? 1 : 4) + (p.koennen - (n - 6)) * 0.3, 35, 95)); (w.trainer ??= {})[name] = p; return name;
}
const namensspeicher = new WeakMap<Welt['spieler'], { stand: string; m: Map<string, string[]> }>();
/** Namen der Spieler nach Land, einmal je Saison zusammengestellt */
function namen(w: Welt) {
  const da = namensspeicher.get(w.spieler), stand = `${w.id}/${w.saison}`; if (da?.stand === stand) return da.m; const m = new Map<string, string[]>(), nimm = (land: string, n: string) => { if (n.includes(' ')) { const l = m.get(land); if (l) l.push(n); else m.set(land, [n]); } };
  for (const s of Object.values(w.spieler)) nimm(s.nat, s.name); for (const x of Object.values(w.nationen ?? {})) for (const e of x.extern) nimm(x.id, e.name); namensspeicher.set(w.spieler, { stand, m }); return m;
}
/** Wöchentlich: Wer lange keine Aufgabe findet oder zu alt ist, verlässt den Trainermarkt. */
export function pflegeMarkt(w: Welt) {
  for (const name of [...new Set(w.trainerfrei ?? [])]) {
    if (!echter(w, name)) { w.trainerfrei = w.trainerfrei!.filter(n => n !== name); continue; } const p = profil(w, name); p.frei ??= w.datum; const tage = tageZwischen(p.frei, w.datum), alter = traineralter(w, name).jahre; if (tage % 28 < 7 && tage > 90) aendereRuf(p, -0.12);
    if (alter > 67 && tage > 60 || tage > (alter > 58 ? 500 : 1000)) { if (rufVon(w, name) >= 72) notiere(w, { art: 'ruhestand', trainer: name }); gehInRuhestand(w, name); }
  }
}

/* ---------- Saisonende ---------- */
/** Nach dem letzten Spieltag: Ansehen und Können folgen der Saison, aus Titelkämpfen werden Rivalitäten, Altes verblasst. */
export function trainersaison(w: Welt, tabellen: Record<string, TabellenZeile[]>) {
  ergaenzeTrainerwelt(w); const t = welt(w), z = new Zufall(streuwert(`${w.saat}/${w.saison}/trainerwelt`)), g = w.geschichte; for (const r of t.rivalen) r.hitze = Math.round(r.hitze * 0.72); t.rivalen = t.rivalen.filter(r => r.hitze >= 12);
  for (const l of w.ligen) {
    const tab = tabellen[l.id]; if (!tab?.[0]?.sp || l.art === 'u21') continue; const rang = l.vereine.map(id => [id, niveau(w, id)] as const).sort((a, b) => b[1] - a[1]).map(x => x[0]), schnitt = l.vereine.reduce((a, id) => a + niveau(w, id), 0) / l.vereine.length;
    tab.forEach((x, i) => {
      const v = w.vereine[x.verein], name = v?.trainer; if (!v || !echter(w, name)) return; const p = profil(w, name); if ((p.seit ?? '') > `${w.saison + 1}-01-31`) return; const ueber = klemme((rang.indexOf(v.id) - i) / Math.max(1, tab.length - 1), -0.7, 0.7), alter = traineralter(w, name).jahre;
      const titel = (g?.trainer[name]?.titel ?? []).filter(y => y[0] === w.saison && grosserTitel(w, y[1])).reduce((a, y) => a + (y[1] === 'pokal/Champions League' ? 3 : 1), 0);
      aendereRuf(p, ueber * 6 + (i === 0 && l.stufe > 1 ? 0.8 : 0) + titel + (niveau(w, v.id) - rufVon(w, name)) * 0.15); p.koennen = Math.round(klemme(p.koennen + (alter < 46 ? 0.45 : alter > 62 ? -0.6 : 0) + ueber * 1.5 + z.normal() * 0.7, 25, 97));
    });
    const [a, b] = [tab[0], tab[1]]; if (l.stufe === 1 && b && a.punkte - b.punkte <= 4 && (schnitt >= 70 || l === meineLiga(w))) { const [x, y] = [w.vereine[a.verein]?.trainer, w.vereine[b.verein]?.trainer]; if (x && y) schuere(w, x, y, 28, `Titelkampf in der ${l.name}`); }
  }
  // Vergessene Trainer ohne Amt und ohne Bilanz brauchen keinen Platz im Spielstand.
  const da = new Set([...Object.values(w.vereine).map(v => v.trainer), ...(w.trainerfrei ?? []), ...Object.values(t.national).flatMap(x => x.trainer ?? []), ...t.wechsel.map(x => x.trainer), ...t.rivalen.flatMap(r => [r.a, r.b]), ...(w.ehemalige ?? []).filter(e => e.trainer).map(e => e.name)]);
  for (const name of Object.keys(w.trainer ?? {})) if (!da.has(name) && !g?.trainer[name] && !w.trainer![name].stil) delete w.trainer![name];
}

/* ---------- Nationaltrainer ---------- */
/** Trainer der KI für ein Land. Leer, wenn die Stelle frei ist oder der Nutzer sie hat. */
export function laendertrainer(w: Welt, land: string): { name: string; profil: Trainerprofil } | null { const name = w.trainerwelt?.national[land]?.trainer; return name && w.trainer?.[name] ? { name, profil: w.trainer[name] } : null; }
export const landIstFrei = (w: Welt, land: string) => !!w.trainerwelt?.national[land] && !w.trainerwelt.national[land].trainer;
function neuerLandestrainer(w: Welt, land: string, z: Zufall) { const name = neuling(w, z, land, klemme(landesstaerke(w, land), 42, 90), true); if (name) { profil(w, name).formation = landesformation(land); tritLandAn(w, land, name); } }
function tritLandAn(w: Welt, land: string, name: string) { const p = profil(w, name); (p.nation ??= []).push({ land, von: w.datum, sp: 0, s: 0, u: 0, n: 0 }); delete p.frei; w.trainerfrei = w.trainerfrei?.filter(n => n !== name); welt(w).national[land] = { trainer: name, seit: w.datum }; }
/** Der Trainer verlässt sein Nationalteam. `frei`: Er sucht danach eine neue Aufgabe. */
function verlasseLand(w: Welt, land: string, frei: boolean, bis = plusTage(w.datum, 21 + Math.abs(streuwert(`${land}/${w.datum}`)) % 50)) {
  const x = welt(w).national[land], name = x?.trainer; welt(w).national[land] = { seit: w.datum, bis }; if (!name) return; const p = profil(w, name), s = p.nation?.at(-1); if (s && !s.bis) s.bis = w.datum; notiere(w, { art: 'verbandsende', trainer: name, land });
  if (!frei) return; if (traineralter(w, name).jahre > 66) { notiere(w, { art: 'ruhestand', trainer: name }); return; } p.frei = w.datum; if (!w.trainerfrei?.includes(name)) (w.trainerfrei ??= []).push(name);
}
/** Eine Stelle, die dem Nutzer angeboten wird, ist wirklich frei und wird bis zum genannten Tag nicht anders besetzt. */
export function gibLandFrei(w: Welt, land: string, bis: string) { const x = welt(w).national[land]; if (x?.trainer) verlasseLand(w, land, true, bis); else welt(w).national[land] = { seit: x?.seit ?? w.datum, bis }; }
/** Der Nutzer übernimmt ein Nationalteam. */
export function uebergibLand(w: Welt, land: string) { if (welt(w).national[land]?.trainer) verlasseLand(w, land, true); delete welt(w).national[land]; }
/** Bilanz des Nationaltrainers nach einem Länderspiel. Das Elfmeterschießen entscheidet mit. */
export function nationalbilanz(w: Welt, s: Laenderspiel) {
  const d = Math.sign(s.erg![0] - s.erg![1] || (s.elfer ? s.elfer[0] - s.elfer[1] : 0)); for (const [land, x] of [[s.h, d], [s.a, -d]] as const) { const st = laendertrainer(w, land)?.profil.nation?.at(-1); if (st && !st.bis) { st.sp++; st[x > 0 ? 's' : x ? 'n' : 'u']++; } }
}
/** Nach einem Turnier zieht der Verband Bilanz: Das Ergebnis zählt im Vergleich zum Rang im Teilnehmerfeld. */
function turnierurteil(w: Welt, z: Zufall, t: Turnier) {
  const feld = t.gruppen.flat(), runden = WETTKAMPF[t.art].format.runden.filter(r => r.name !== 'Spiel um Platz 3'), konf = new Set(feld.map(l => w.nationen![l]?.konf));
  for (const land of Object.keys(welt(w).national)) {
    const c = laendertrainer(w, land); if (!c || !w.nationen![land]) continue; let gehen = 0;
    if (feld.includes(land)) {
      const d = runden.filter(r => t.spiele.some(s => s.runde === r.name && (s.h === land || s.a === land))).length + +(t.sieger === land) - erwarteteRunden(w, t, land); aendereRuf(c.profil, klemme(d * 1.2, -3, 3) + (t.sieger === land ? 3 : 0)); gehen = 0.16 + Math.max(0, -d) * 0.22;
      if (t.sieger === land) { const s = c.profil.nation?.at(-1); if (s) (s.titel ??= []).push(`${WETTKAMPF[t.art].name} ${t.jahr}`); gehen = 0.12; }
    } else if (konf.has(w.nationen![land].konf) && (WETTKAMPF[t.art].konf ?? w.nationen![land].konf) === w.nationen![land].konf && feld.filter(l => w.nationen![l].konf === w.nationen![land].konf && w.nationen![l].punkte < w.nationen![land].punkte).length > 2) { gehen = 0.3; aendereRuf(c.profil, -1); }
    if (z.chance(gehen)) verlasseLand(w, land, true);
  }
}
/** Einmal pro Woche: Verbände trennen sich von Trainern und besetzen freie Stellen, auch mit Vereinstrainern. */
export function verbaendewoche(w: Welt) {
  if (!w.nationen) return; const t = welt(w), z = new Zufall(streuwert(`${w.saat}/${w.datum}/verbaende`)); if (!Object.keys(t.national).length) ergaenzeTrainerwelt(w);
  for (const x of w.turniere ?? []) if (x.phase === 'fertig' && !t.turniere.includes(x.id)) { t.turniere.push(x.id); turnierurteil(w, z, x); }
  let umworben: Umworben[] | null = null; const sommer = w.datum.slice(5) > '05-25' && w.datum.slice(5) < '07-15';
  for (const land of Object.keys(w.nationen)) {
    if (w.nationaltrainer?.land === land) continue; const x = t.national[land] ??= { seit: w.datum, bis: w.datum };
    if (x.trainer) { if (!beschaeftigt(w, land) && z.chance(0.0045 + Math.max(0, traineralter(w, x.trainer).jahre - 68) * 0.004)) verlasseLand(w, land, true); continue; }
    if ((x.bis ?? '') > w.datum || beschaeftigt(w, land) || w.verband?.stellen.some(s => s.land === land && s.antwortAm) || w.verband?.angebote.some(a => a.land === land)) continue;
    const n = klemme(landesstaerke(w, land), 42, 92), l: [string | null, string | undefined, number][] = [], passt = (name: string) => { const p = profil(w, name); return Math.exp(-(((rufVon(w, name) - n) / 5) ** 2)) * (p.nat === land ? 1.6 : nah(p.nat, land) ? 0.4 : 0.2) * klemme((traineralter(w, name).jahre - 38) / 14, 0.15, 1.3); };
    for (const name of new Set(w.trainerfrei)) if (echter(w, name)) l.push([name, undefined, passt(name)]);
    if (sommer) { umworben ??= Object.values(w.vereine).filter(v => echter(w, v.trainer) && v.liga !== GAST && v.id !== w.verein && !v.hauptverein).map(v => ({ name: v.trainer, verein: v.id, n: 0, land: null })); for (const u of umworben) if (w.vereine[u.verein].trainer === u.name && w.trainer?.[u.name]?.nat === land && !w.trainer[u.name].natGeschaetzt) { const g = passt(u.name) * 0.05; if (g > 0.01) l.push([u.name, u.verein, g]); } }
    l.push([null, undefined, n < 65 ? 0.8 : 0.25]); const [name, von] = z.gewichtet(l, y => y[2]);
    if (!name) neuerLandestrainer(w, land, z); else { if (von) macheFrei(w, von, 'trainer', 21, 'verband'); tritLandAn(w, land, name); }
    const da = t.national[land].trainer; if (!da) { x.bis = plusTage(w.datum, 28); continue; } notiere(w, { art: 'verband', trainer: da, land, ...(von && { woher: von }) }); if (w.verband) w.verband.stellen = w.verband.stellen.filter(s => s.land !== land);
    if (w.medien && n >= 80) poste(w, wuerfel(w, `verband/${land}`), { thema: 'neutrainer', art: 'presse', ...(von && { verein: von }), gross: true, text: `${da} wird Nationaltrainer: ${landname(w, land)}${von ? `. ${vereinsName(w, von)} braucht einen neuen Trainer` : ''}.`, f: { t: da }, mix: ['fan', 'fan'] });
    if (von && w.vereine[von].liga === meineLiga(w).id) nachricht(w, `${da} wird Nationaltrainer`, `${vereinsName(w, von)} verliert den Trainer an ein Nationalteam: ${landname(w, land)}.`, false, 'Liga');
  }
}

/* ---------- Rivalitäten ---------- */
const paar = (w: Welt, a: string, b: string) => w.trainerwelt?.rivalen.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
export const rivalitaet = (w: Welt, a: string, b: string): Trainerrivalen | null => { const r = paar(w, a, b); return r && r.hitze >= RIVAL ? r : null; };
/** Das Verhältnis zweier Trainer verschlechtert sich. */
export function schuere(w: Welt, a: string, b: string, plus: number, grund: string) {
  if (a === b || [a, b].some(x => !echter(w, x) && x !== w.nutzer)) return; const t = welt(w), da = paar(w, a, b); if (da) { if (plus >= 20) da.grund = grund; da.hitze = Math.min(100, da.hitze + plus); return; }
  t.rivalen.push({ a, b, hitze: Math.min(100, plus), grund, seit: w.datum, sp: 0, s: 0, u: 0, n: 0 }); if (t.rivalen.length > RIVALEN) t.rivalen = t.rivalen.sort((x, y) => +[y.a, y.b].includes(w.nutzer) - +[x.a, x.b].includes(w.nutzer) || y.hitze - x.hitze).slice(0, RIVALEN);
}
/** Nach jedem Spiel: Bilanz der Rivalen und der Duelle des Nutzers. `d` ist über 0 bei einem Heimsieg. */
export function duell(w: Welt, s: Spiel, d: number) {
  const h = w.vereine[s.h], a = w.vereine[s.a], t = w.trainerwelt; if (!t || !h?.trainer || !a?.trainer || h.trainer === INTERIM || a.trainer === INTERIM) return; const ich = istCheftrainer(w) && w.verein ? h.id === w.verein ? 1 : a.id === w.verein ? -1 : 0 : 0;
  if (istDerby(s.h, s.a) && (ich || Math.max(h.niveau, a.niveau) >= 72)) schuere(w, h.trainer, a.trainer, 9, `Derby zwischen ${h.name} und ${a.name}`);
  const r = t.rivalen.length ? paar(w, h.trainer, a.trainer) : undefined; if (r) { const x = r.a === h.trainer ? d : -d; r.sp++; r[x > 0 ? 's' : x ? 'n' : 'u']++; } if (!ich) return;
  const g = ich > 0 ? a.trainer : h.trainer, x = d * ich, b = t.duelle[g] ??= [0, 0, 0, 0]; b[0]++; b[x > 0 ? 1 : x ? 3 : 2]++; const l = Object.keys(t.duelle); if (l.length > DUELLE) { const weg = l.filter(n => n !== g).sort((p, q) => t.duelle[p][0] - t.duelle[q][0])[0]; delete t.duelle[weg]; }
  if (!r || r.hitze < RIVAL || !x) return; w.ruf = (w.ruf ?? 60) + Math.sign(x) * 0.2; vertrauen(w, Math.sign(x) * 1.5); r.hitze = Math.min(100, r.hitze + 4); if (!w.medien) return; fans(w.medien, Math.sign(x) * 1.5);
  poste(w, wuerfel(w, `duell/${s.id}`), { thema: 'interview', art: 'presse', verein: w.verein, text: `${w.nutzer} gegen ${g}: ${x > 0 ? 'Das Duell der Trainer geht dieses Mal an' : 'Im Duell der Trainer unterliegt'} ${w.nutzer}. Bilanz: ${b[1]} ${b[1] === 1 ? 'Sieg' : 'Siege'}, ${b[2]} Unentschieden, ${b[3]} ${b[3] === 1 ? 'Niederlage' : 'Niederlagen'}.`, mixThema: x > 0 ? 'gut' : 'schlecht', mix: ['fan', 'fan', 'gegner'] });
}
/** Hinweis im Vorbericht, wenn auf der anderen Bank ein Rivale sitzt oder jemand, gegen den es bisher schlecht lief */
export function duellhinweis(w: Welt, gegner: string): string {
  if (!istCheftrainer(w)) return ''; const name = w.vereine[gegner].trainer, r = rivalitaet(w, w.nutzer, name), b = w.trainerwelt?.duelle[name]; if (!r && !(b && b[0] >= 3 && b[3] > b[1] * 2)) return '';
  return `${r ? `Auf der anderen Bank sitzt dein Rivale ${name} (${r.grund}). Dieses Spiel zählt für Fans, Vorstand und deinen Ruf mehr als andere.` : `Gegen ${name} hast du bisher selten gewonnen.`}${b ? ` Bilanz: ${b[1]} ${b[1] === 1 ? 'Sieg' : 'Siege'}, ${b[2]} Unentschieden, ${b[3]} ${b[3] === 1 ? 'Niederlage' : 'Niederlagen'}.` : ''}`;
}
/** Vertragsende als Text */
export const vertragsende = (p?: Trainerprofil) => p?.vertrag === undefined ? null : zeige(`${p.vertrag + 1}-06-30`);
