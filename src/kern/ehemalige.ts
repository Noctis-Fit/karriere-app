/**
 * Ehemalige Spieler nach der Karriere: Manche werden Trainer, Sportdirektor, Scout oder übernehmen eine andere Aufgabe im Fußball, am liebsten bei Vereinen,
 * mit denen sie etwas verbindet. Trainer beginnen im Nachwuchs oder als Assistent und landen danach auf dem üblichen Trainermarkt.
 */
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { INTERIM } from './karriere.ts';
import { poste, wuerfel } from './medien.ts';
import { GAST } from './pokal.ts';
import { ROLLEN, profil } from './stab.ts';
import { staerke } from './staerke.ts';
import type { Ehemaliger, Exrolle, Person, Rolle, Spieler, Verein, Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), HOECHSTENS = 600;
export const EXROLLEN: Record<Exrolle, string> = {
  cheftrainer: 'Cheftrainer', cotrainer: 'Co-Trainer', jugendtrainer: 'Jugendtrainer', torwarttrainer: 'Torwarttrainer', sportdirektor: 'Sportdirektor', sportvorstand: 'Geschäftsführer Sport', geschaeftsfuehrer: 'Geschäftsführer', praesident: 'Präsident',
  jugendleiter: 'Jugendleiter', scout: 'Scout', berater: 'Spielerberater', experte: 'TV-Experte',
};
/** Ämter im Stab des Nutzers, die ein Ehemaliger mit diesem Berufswunsch übernehmen kann. Die obersten Ämter erst nach einigen Jahren. */
const STABROLLEN: Partial<Record<Exrolle, Rolle[]>> = { cheftrainer: ['cotrainer'], cotrainer: ['cotrainer'], jugendtrainer: ['jugendtrainer', 'jugendleiter', 'cotrainer'], torwarttrainer: ['torwarttrainer'], sportdirektor: ['sportdirektor', 'sportvorstand', 'jugendleiter'] };
const OBEN: Rolle[] = ['sportvorstand', 'geschaeftsfuehrer', 'praesident'];

const verein = (w: Welt, id: string) => w.vereine[id]?.hauptverein ?? id;
/** Vereine, mit denen den Spieler etwas verbindet, der wichtigste zuerst */
function vertraute(w: Welt, s: Spieler): string[] {
  const einsaetze = new Map<string, number>(); for (const h of s.hist) einsaetze.set(verein(w, h.verein), (einsaetze.get(verein(w, h.verein)) ?? 0) + h.sp);
  return [...new Set([...(s.verein ? [verein(w, s.verein)] : []), ...[...einsaetze].filter(x => x[1] > 4).sort((a, b) => b[1] - a[1]).map(x => x[0]), ...(s.ausbildung ? [s.ausbildung] : []), ...(s.jugendvereine ?? []), ...(s.frueher ?? [])].map(id => verein(w, id)))].filter(id => w.vereine[id] && w.vereine[id].liga !== GAST).slice(0, 8);
}
/** Übernimmt einen Spieler am Ende der Laufbahn in die Liste der Ehemaligen und legt fest, was er danach machen möchte. */
export function verabschiede(w: Welt, s: Spieler) {
  const z = new Zufall(streuwert(`${w.saat}/${s.id}/danach`)), a = alter(s.geb, w.datum), st = staerke(s), [klug, fuehrung, uebersicht] = [s.attr[14], s.attr[21], s.attr[16]], kopf = (klug + fuehrung + uebersicht) / 3;
  // Mit dem Alter sinkt die Stärke. Für den Namen zählt die beste Zeit.
  const ruf = Math.round(Math.max(st + klemme(a - 30, 0, 8) * 0.9, s.absturz?.vorher ?? 0)), v = vertraute(w, s), mein = !!w.verein && v.includes(w.verein) && (s.verein === w.verein || s.hist.some(h => h.verein === w.verein)), tw = s.pos === 'TW', u = z.next(), kluge = klemme(1 + (kopf - st) * 0.03, 0.6, 1.5);
  const wahl: [Exrolle, number][] = [['cheftrainer', 0.2 * kluge], ['cotrainer', 0.08], ['jugendtrainer', 0.1], ['torwarttrainer', tw ? 0.35 : 0], ['sportdirektor', 0.08 * kluge], ['scout', 0.06], ['berater', 0.05], ['experte', ruf >= 78 ? 0.08 : 0]];
  let ziel: Exrolle | undefined, summe = 0; for (const [r, p] of wahl) if (!ziel && u < (summe += p)) ziel = r;
  // Im großen Spiel hören jedes Jahr Hunderte auf. Gemerkt werden bekannte Namen und die Spieler des eigenen Vereins.
  if (!mein && (ruf < 72 || (!ziel && ruf < 78))) return;
  const e: Ehemaliger = { id: s.id, name: s.name, geb: s.geb, nat: s.nat, pos: s.pos, ruf, ende: w.datum, grund: s.karriereende?.grund ?? 'alter', vereine: v, ...(mein && { mein: true }), koennen: Math.round(klemme(kopf * 0.6 + ruf * 0.33 + z.normal() * 6, 35, 92)), stationen: [], ...(ziel && { ziel, ab: plusTage(w.datum, z.zahl(60, 800)) }) };
  w.ehemalige = [e, ...(w.ehemalige ?? []).filter(x => x.id !== s.id)];
  if (w.ehemalige.length > HOECHSTENS) { const weg = [...w.ehemalige].filter(x => !x.mein && !amtVon(x)).sort((x, y) => x.ende.localeCompare(y.ende))[0] ?? w.ehemalige.at(-1)!; w.ehemalige = w.ehemalige.filter(x => x !== weg); }
}
/** Das heutige Amt, falls er eines hat */
export const amtVon = (e: Ehemaliger) => { const l = e.stationen.at(-1); return l && !l.bis ? l : null; };
function beginne(w: Welt, e: Ehemaliger, was: Exrolle, wo: string | null) { const da = amtVon(e); if (da?.was === was && da.verein === wo) return; if (da) da.bis = w.datum; e.stationen.push({ was, verein: wo, von: w.datum }); delete e.ab; }
function hoereAuf(w: Welt, e: Ehemaliger, wieder: number) { const da = amtVon(e); if (da) da.bis = w.datum; e.ab = plusTage(w.datum, wieder); }

const nummer = (w: Welt, e: Ehemaliger, was: string) => new Zufall(streuwert(`${w.saat}/${w.datum}/${e.id}/${was}`));
/** Einmal im Monat: Neue Aufgaben beginnen, alte enden. Ämter bei Trainern und im eigenen Stab folgen dem, was dort wirklich passiert ist. */
export function nachkarriere(w: Welt) {
  if (!w.ehemalige?.length) return; const trainer = new Map(Object.values(w.vereine).filter(v => v.trainer && v.trainer !== INTERIM).map(v => [v.trainer, v.id])), stab = new Map(w.stab && w.stab.verein === w.verein && w.verein ? (Object.entries(w.stab.personen) as [Rolle, Person][]).map(([r, p]) => [p.name, r]) : []);
  for (const e of w.ehemalige) {
    const z = nummer(w, e, 'amt'), da = amtVon(e), chef = trainer.get(e.name), rolle = stab.get(e.name), mein = !!w.verein && da?.verein === w.verein;
    if (e.trainer && chef) { if (da?.was !== 'cheftrainer' || da.verein !== chef) { const erstes = !e.stationen.some(x => x.was === 'cheftrainer'); beginne(w, e, 'cheftrainer', chef); melde(w, e, chef, erstes); } continue; }
    if (rolle) { beginne(w, e, rolle as Exrolle, w.verein); continue; }
    // Trainer ohne Verein warten auf dem Trainermarkt. Wer im Stab des Nutzers ersetzt wurde, sucht neu.
    if (da?.was === 'cheftrainer' || mein) { hoereAuf(w, e, z.zahl(90, 400)); continue; }
    if (alter(e.geb, w.datum) > 67) { if (da) { hoereAuf(w, e, 0); } delete e.ab; delete e.ziel; w.trainerfrei = w.trainerfrei?.filter(n => n !== e.name); continue; }
    if (da) {
      const tage = tageZwischen(da.von, w.datum);
      if (e.ziel === 'cheftrainer' && !e.trainer && tage > 330 && z.chance(0.07)) { werdeTrainer(w, e); continue; }
      if (tage > 700 && z.chance(0.015)) hoereAuf(w, e, z.zahl(30, 400)); continue;
    }
    if (!e.ziel || !e.ab || e.ab > w.datum || (e.trainer && w.trainerfrei?.includes(e.name) && !z.chance(0.03))) continue;
    if (e.ziel === 'berater' || e.ziel === 'experte') { beginne(w, e, e.ziel, null); continue; }
    const was: Exrolle = e.ziel === 'cheftrainer' ? (z.chance(0.6) ? 'jugendtrainer' : 'cotrainer') : e.ziel, wo = findeVerein(w, e, z); if (wo) { beginne(w, e, was, wo); if (was === 'sportdirektor') melde(w, e, wo, true); } else e.ab = plusTage(w.datum, 90);
  }
}
/** Meist ein vertrauter Verein, sonst einer in der Heimat. Im eigenen Verein des Nutzers bewerben sich Ehemalige und werden nicht einfach eingesetzt. */
function findeVerein(w: Welt, e: Ehemaliger, z: Zufall): string | null {
  const l = e.vereine.filter(id => id !== w.verein && w.vereine[id] && !w.vereine[id].hauptverein); if (l.length && z.chance(0.75)) return z.gewichtet(l, id => 1 / (1 + l.indexOf(id)));
  const heim = w.ligen.filter(x => x.land === e.nat && x.art !== 'u21').flatMap(x => x.vereine).filter(id => id !== w.verein && !w.vereine[id].hauptverein && Math.abs(w.vereine[id].niveau - e.ruf + 8) < 10); return heim.length ? z.aus(heim) : l.length ? z.aus(l) : null;
}
function werdeTrainer(w: Welt, e: Ehemaliger) {
  // Trainer werden über ihren Namen geführt. Gibt es ihn schon, bleibt der Ehemalige in seinem Amt.
  if (w.trainer?.[e.name] || e.name === w.nutzer || Object.values(w.vereine).some(v => v.trainer === e.name)) { e.ziel = 'cotrainer'; return; }
  const p = profil(w, e.name); p.koennen = e.koennen; if (e.stationen.some(x => x.was === 'jugendtrainer')) p.jugend = Math.min(97, p.jugend + 10); e.trainer = true; (w.trainerfrei ??= []).push(e.name);
}
/** Vereine setzen gern auf bekannte Gesichter: ein freier Trainer, der hier gespielt hat und dessen Können zum Verein passt. */
export function bekannterTrainer(w: Welt, v: Verein, z: Zufall): string | null {
  const frei = new Set(w.trainerfrei), l = (w.ehemalige ?? []).filter(e => e.trainer && frei.has(e.name) && e.koennen > v.niveau - 16); if (!l.length) return null;
  const hier = l.filter(e => e.vereine.includes(v.id)); if (hier.length && z.chance(0.6)) return z.aus(hier).name;
  const passt = l.filter(e => Math.abs(e.koennen - (v.niveau - 6)) < 5); return passt.length && z.chance(0.12) ? z.aus(passt).name : null;
}
/** Frühere Profis warten lieber auf eine passende Stelle, als einen viel kleineren Verein zu trainieren. */
export const zuGross = (w: Welt, name: string, n: number) => (w.ehemalige ?? []).some(e => e.trainer && e.name === name && e.koennen > n + 8);
function melde(w: Welt, e: Ehemaliger, wo: string, erstes: boolean) {
  const mein = wo === w.verein, was = EXROLLEN[amtVon(e)!.was]; if (!mein && !e.mein && !(erstes && e.ruf >= 82)) return; const alt = e.vereine.includes(wo);
  if (e.mein && !mein) nachricht(w, `${e.name} hat eine neue Aufgabe`, `Unser früherer Spieler ist jetzt ${was} bei ${vereinsName(w, wo)}.`, false, 'Geschäftsstelle');
  if (w.medien && erstes && e.ruf >= 82) poste(w, wuerfel(w, `ex/${e.id}`), { thema: 'neutrainer', art: 'presse', verein: wo, text: `Vom Rasen ${was === 'Cheftrainer' ? 'auf die Trainerbank' : 'ins Büro'}: Der frühere Profi ${e.name} wird ${was} bei ${vereinsName(w, wo)}${alt ? ' und kehrt damit zu einem vertrauten Verein zurück' : ''}.`, f: { t: e.name }, mix: ['fan', 'fan', 'fan'] });
}

/* ---------- Bewerbungen beim Verein des Nutzers ---------- */
/** Ein Ehemaliger, der sich diesen Monat auf eine Aufgabe im Stab bewirbt. Wer hier gespielt hat, meldet sich deutlich öfter. */
export function exbewerber(w: Welt, r: Rolle, lohn: (k: number) => number): Person | null {
  const norm = w.stab?.norm ?? 60, l = (w.ehemalige ?? []).filter(e => {
    if (!e.ziel || !(STABROLLEN[e.ziel]?.includes(r) || (OBEN.includes(r) && e.ruf >= 80 && e.vereine.includes(w.verein)))) return false; const da = amtVon(e); if (da && (da.was === 'cheftrainer' || da.verein === w.verein)) return false;
    const jahre = tageZwischen(e.ende, w.datum) / 365; if (jahre < (OBEN.includes(r) ? 4 : r === 'sportdirektor' ? 1 : 0.1) || alter(e.geb, w.datum) > 67 || Object.values(w.stab?.personen ?? {}).some(p => p.name === e.name)) return false;
    return new Zufall(streuwert(`${w.saat}/${w.datum.slice(0, 7)}/${e.id}/${r}`)).next() < (e.vereine.includes(w.verein) ? 0.5 : 0.03) && e.koennen > norm - 16;
  }).sort((a, b) => +b.vereine.includes(w.verein) - +a.vereine.includes(w.verein) || b.koennen - a.koennen); const e = l[0]; if (!e) return null;
  return { name: e.name, koennen: e.koennen, gehalt: lohn(e.koennen), frueher: `Früher Spieler${e.vereine.includes(w.verein) ? ' bei uns' : `, zuletzt bei ${vereinsName(w, e.vereine[0] ?? '')}`}. Karriereende ${zeige(e.ende)}.` };
}
/** Am 1. Juli kehrt manchmal ein früherer Spieler in ein Amt zurück, über das der Nutzer nicht entscheidet. */
export function rueckkehrInsAmt(w: Welt, darf: (r: Rolle) => boolean, lohn: (r: Rolle, k: number) => number) {
  if (!w.verein || w.stab?.verein !== w.verein) return; const z = new Zufall(streuwert(`${w.saat}/${w.datum}/${w.verein}/rueckkehr`));
  for (const r of Object.keys(w.stab.personen) as Rolle[]) {
    if (darf(r) || r === w.amt || !z.chance(0.3)) continue; const p = exbewerber(w, r, k => lohn(r, k)), e = p && w.ehemalige!.find(x => x.name === p.name); if (!e?.vereine.includes(w.verein)) continue;
    const alt = w.stab.personen[r]!.name; w.stab.personen[r] = p!; beginne(w, e, r as Exrolle, w.verein); nachricht(w, `${e.name} ist neuer ${ROLLEN[r].name}`, `${e.name} hat früher für uns gespielt und folgt auf ${alt}.`, true, 'Vorstand'); return;
  }
}
/** Scout unter den Bewerbern: Name und Blick für Spieler */
export function exscout(w: Welt): { name: string; land: string; koennen: number } | null {
  const l = (w.ehemalige ?? []).filter(e => e.ziel === 'scout' && amtVon(e)?.verein !== w.verein && new Zufall(streuwert(`${w.saat}/${w.datum.slice(0, 7)}/${e.id}/scout`)).next() < (e.vereine.includes(w.verein) ? 0.4 : 0.02)); return l[0] ? { name: l[0].name, land: l[0].nat, koennen: l[0].koennen } : null;
}
