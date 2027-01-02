/**
 * Die Talkshows Sonntagsgrätsche und Sofakonferenz. Worüber geredet wird, folgt aus der Spielwelt: Ergebnisse, Tabelle, Wechsel, Gerüchte.
 * Am Tisch sitzen Trainer, Experten, Reporter, Spieler und Mitarbeiter des eigenen Vereins. Eingeladen, kommt auch der Nutzer.
 * Eigener Zufall wie in medien.ts. Zugespitztes sagen nur erfundene Personen, echte Minderjährige kommen nicht vor.
 */
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen, wochentag, zeige } from './datum.ts';
import { istDerby } from './derbys.ts';
import { beginne, laufend } from './fehden.ts';
import { marktwert, niveau, zeigeGeld } from './markt.ts';
import { ergaenzeMedien, faellig, fanname, fans, klemme, poste, ruhe, serie, team, vertrauen, wuerfel } from './medien.ts';
import { sprecher } from './medienhaeuser.ts';
import { lege, melde, ueblich } from './netzbasis.ts';
import { CHATFRAGEN, FRAGEBOGEN, type Fragevorlage, type Lage } from './pressetexte.ts';
import { HUBERT, REPORTER, GRASHALMTEAM } from './grashalmteam.ts';
import { coacht, istSpieler } from './trainerteam.ts';
import { geschuetzt } from './schutz.ts';
import { SHOWS, SHOWNAMEN } from './showdaten.ts';
import * as T from './showtexte.ts';
import { ROLLEN } from './stab.ts';
import { ligatabelle } from './tabelle.ts';
import type { Einladung, Haus, Partei, Rolle, Sendung, Showfrage, Showgast, Showname, Shows, Welt, Wortmeldung } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, type Zufall } from './zufall.ts';

const MERKE = 12, SAETZE = 170, FRAGEN = 3, DECKEL = 0.8;
/** So antwortet, wer eine Frage bis zum nächsten Tag offenlässt. */
export const OHNE = 'Dazu möchte ich heute nichts sagen.';
export type Felder = Partial<Record<'v' | 'g' | 't' | 'c' | 's' | 'n' | 'e' | 'l' | 'a' | 'x' | 'w' | 'q', string | number>>;
export const fuelle = (t: string, f: Felder) => t.replace(/\{(\w)\}/g, (_, k: keyof Felder) => String(f[k] ?? ''));

export function ergaenzeShows(w: Welt): Shows {
  ergaenzeMedien(w); return w.medien!.shows ??= { nr: { graetsche: 0, sofa: 0 }, sendungen: [], presse: [], frosch: { saison: w.saison, summe: 0 }, gesagt: [], woche: { ab: w.datum, vorstand: 0, team: 0 } };
}
/** Wählt einen Satz, der lange nicht gefallen ist. */
export function satz<X>(sh: Shows, z: Zufall, l: readonly X[], text: (x: X) => string = String): X {
  const alter = (x: X) => sh.gesagt.lastIndexOf(streuwert(text(x))), neu = l.filter(x => alter(x) < 0), wahl = neu.length ? z.aus(neu) : [...l].sort((a, b) => alter(a) - alter(b))[0];
  sh.gesagt.push(streuwert(text(wahl))); if (sh.gesagt.length > SAETZE) sh.gesagt.splice(0, sh.gesagt.length - SAETZE); return wahl;
}
/** Die ersten Sätze einer Wortmeldung, kurz genug für eine Schlagzeile */
export function kurzzitat(t: string, laenge = 130) { let r = ''; for (const x of t.match(/[^.!?]+[.!?]+/g) ?? [t]) { if (r && (r + x).length > laenge) break; r += x; } return r.trim(); }

/* ---------- Gäste ---------- */
const experte = (name: string): Showgast => ({ art: 'experte', name, rolle: 'Grashalm Sport' });
const trainergast = (w: Welt, v: string): Showgast => ({ art: 'trainer', name: w.vereine[v].trainer, rolle: `Trainer ${vereinsName(w, v)}`, verein: v });
/** Alle Mitarbeiter des eigenen Vereins, die auftreten können, samt Scouts */
export function mitarbeiterliste(w: Welt): Showgast[] {
  if (!w.verein) return []; const name = vereinsName(w, w.verein), t = sprecher(w, w.verein), l: Showgast[] = [];
  if (t) l.push(trainergast(w, w.verein));
  if (w.stab?.verein === w.verein) for (const r of Object.keys(w.stab.personen) as Rolle[]) { const p = w.stab.personen[r]!; if (p.name !== w.nutzer) l.push({ art: 'funktionaer', name: p.name, rolle: `${ROLLEN[r].name} ${name}`, verein: w.verein }); }
  if (w.scouting?.verein === w.verein) for (const s of w.scouting.scouts) l.push({ art: 'funktionaer', name: s.name, rolle: `Scout ${name}`, verein: w.verein });
  return l;
}
export const ichGast = (w: Welt): Showgast => ({ art: 'ich', name: w.nutzer, rolle: `${w.besitz ? 'Klubbesitzer' : istSpieler(w) ? 'Spieler' : w.vereint ? 'Trainer und Sportdirektor' : coacht(w) ? 'Trainer' : ROLLEN[(w.amt === 'trainer' ? 'sportdirektor' : w.amt) as Rolle]?.name ?? 'Sportdirektor'} ${vereinsName(w, w.verein)}`, verein: w.verein });
function trainerauswahl(w: Welt, z: Zufall, ausser: Set<string>): Showgast | null {
  const l = [...meineLiga(w).vereine.filter(v => v !== w.verein && !w.vereine[v].hauptverein && sprecher(w, v)).map(v => trainergast(w, v)), ...(w.trainerfrei ?? []).filter(n => n !== w.nutzer).slice(0, 5).map((name): Showgast => ({ art: 'trainer', name, rolle: 'Trainer, zurzeit ohne Verein' }))].filter(g => !ausser.has(g.name)); return l.length ? z.aus(l) : null;
}
function spielergast(w: Welt, z: Zufall, ausser: Set<string>): Showgast | null {
  const l = meineLiga(w).vereine.flatMap(v => kader(w, v)).filter(s => !geschuetzt(w, s) && !s.leiheAn && !ausser.has(s.name)); if (!l.length) return null;
  const s = z.gewichtet(l, s => (marktwert(w, s) / 1e6 + 0.05) * (s.verein === w.verein ? 3 : 1)); return { art: 'spieler', name: s.name, rolle: vereinsName(w, s.verein!), verein: s.verein!, spieler: s.id };
}
/** Letzte Auftritte, damit nicht jede Woche dieselben Leute am Tisch sitzen */
const zuletztDa = (sh: Shows, show: Showname, n: number) => new Set(sh.sendungen.filter(s => s.art === show).slice(0, n).flatMap(s => s.gaeste.filter(g => g.art !== 'gastgeber' && g.art !== 'experte').map(g => g.name)));

/* ---------- Themen ---------- */
interface Thema { art: T.Themenart; f: Felder; g: number; /** Vereine, um die es geht */ um: string[] }
/** Was in der Liga gerade los ist. `g`: wie dringend darüber geredet werden muss */
function themen(w: Welt, z: Zufall): Thema[] {
  const l = meineLiga(w), r: Thema[] = [], ab = plusTage(w.datum, -8), name = (v: string) => vereinsName(w, v), t = ligatabelle(l, w.spiele), f = { l: l.name }, neu = (art: T.Themenart, g: number, um: string[], x: Felder) => { r.push({ art, g, um, f: { ...f, ...x } }); };
  const spiele = w.spiele.filter(s => s.erg && s.datum >= ab && s.erg[0] !== s.erg[1] && (s.liga === l.id || s.h === w.verein || s.a === w.verein)).map(s => { const heim = s.erg![0] > s.erg![1], v = heim ? s.h : s.a, g = heim ? s.a : s.h; return { v, g, derby: istDerby(v, g), coup: niveau(w, g) - niveau(w, v), e: `${Math.max(...s.erg!)}:${Math.min(...s.erg!)}`, wert: niveau(w, v) + niveau(w, g) + Math.abs(s.erg![0] - s.erg![1]) * 1.5 + (v === w.verein || g === w.verein ? 4 : 0) }; });
  const derby = spiele.find(s => s.derby), coup = [...spiele].sort((a, b) => b.coup - a.coup)[0], top = [...spiele].filter(s => s !== derby && s !== coup).sort((a, b) => b.wert - a.wert)[0], fs = (s: typeof spiele[0]) => ({ v: name(s.v), g: name(s.g), e: s.e });
  if (derby) neu('derby', 6, [derby.v, derby.g], fs(derby)); if (coup && coup !== derby && coup.coup > 5) neu('ueberraschung', 5, [coup.v, coup.g], fs(coup)); if (top) neu('spiel', 5, [top.v, top.g], fs(top));
  if (t[0].sp >= 5 && t.length > 3) {
    const d = t[0].punkte - t[1].punkte; if (d > 0) neu('spitze', d <= 4 ? 4 : 2, [t[0].verein, t[1].verein], { v: name(t[0].verein), g: name(t[1].verein), n: d === 1 ? 'einen Punkt' : `${d} Punkte` });
    const u = t.at(-1)!; neu('keller', 2, [u.verein], { v: name(u.verein), n: u.punkte });
    const staerken = [...l.vereine].sort((a, b) => niveau(w, b) - niveau(w, a)), tief = t.map((x, i) => ({ v: x.verein, n: i + 1, d: i - staerken.indexOf(x.verein) })).filter(x => x.d >= 5 && x.v !== w.verein && sprecher(w, x.v)).sort((a, b) => b.d - a.d)[0]; if (tief) neu('trainer', 5, [tief.v], { v: name(tief.v), n: tief.n, t: w.vereine[tief.v].trainer });
    const j = l.vereine.flatMap(v => kader(w, v)).filter(s => s.stat.tore >= 4 && !geschuetzt(w, s)).sort((a, b) => b.stat.tore - a.stat.tore)[0]; if (j) neu('torjaeger', 3, [j.verein!], { s: j.name, v: name(j.verein!), n: j.stat.tore });
  }
  const wechsel = w.wechsel.filter(x => x.vollzogen && !x.leihe && x.von && x.abloese > 0 && x.termin >= plusTage(w.datum, -30) && w.vereine[x.nach] && w.vereine[x.von] && (l.vereine.includes(x.nach) || x.abloese > 5e7) && w.spieler[x.spieler] && !geschuetzt(w, w.spieler[x.spieler])).sort((a, b) => b.abloese - a.abloese)[0]; if (wechsel) neu('transfer', 5, [wechsel.nach, wechsel.von!], { s: wechsel.name, v: name(wechsel.nach), g: name(wechsel.von!), x: zeigeGeld(wechsel.abloese) });
  const ger = (w.medien!.geruechte ?? []).filter(x => !x.ausgang && x.art !== 'unruhe' && x.spieler && w.spieler[x.spieler] && !geschuetzt(w, w.spieler[x.spieler])).map(x => ({ x, b: w.medien!.beitraege.find(b => b.id === x.beitrag) })).filter(x => x.b && x.b.text.length < 170); if (ger.length) { const { x, b } = z.aus(ger); neu('geruecht', 3, [x.verein, x.ziel].filter(v => !!v) as string[], { x: b!.text }); }
  if (w.verein) { const s = serie(w), v = name(w.verein); if (s.siege >= 3) neu('eigenlauf', 6, [w.verein], { v, n: s.siege }); else if (s.sieglos >= 4) neu('eigenkrise', 6, [w.verein], { v, n: s.sieglos }); }
  neu('these', 2.5, [], {});
  // Was zuletzt schon Thema war, kommt seltener wieder dran.
  const titel = new Set((w.medien!.shows?.sendungen ?? []).slice(0, 3).flatMap(s => s.kapitel.map(k => k.titel))); for (const x of r) if (x.art !== 'these' && titel.has(fuelle(T.THEMENTEXTE[x.art].titel, x.f))) x.g *= 0.35; return r;
}

/* ---------- Gespräch ---------- */
export interface Bau { sh: Shows; z: Zufall; s: Sendung }
const sag = (b: Bau, wer: number, text: string, extra: Partial<Wortmeldung> = {}) => { b.s.zeilen.push({ wer, text, ...extra }); };
const kapitel = (b: Bau, titel: string) => { b.s.kapitel.push({ titel, ab: b.s.zeilen.length }); };
const plaetze = (b: Bau, art: Showgast['art'][]) => b.s.gaeste.map((g, i) => ({ g, i })).filter(x => art.includes(x.g.art));
export const alsFrage = (v: Fragevorlage, f: Felder, echo?: string[]): Showfrage => ({ text: fuelle(v.frage, f), antworten: v.antworten.map(a => fuelle(a[0], f)), wirkung: v.antworten.map(a => [a[1], a[2], a[3]]), ...(echo && { echo }) });
/** Stellt dem Nutzer eine Frage. Seine Antwort und die Erwiderung stehen in eigenen Zeilen. */
export function frageIch(b: Bau, q: Showfrage, wer = 0) { const ich = b.s.gaeste.findIndex(g => g.art === 'ich'), l = b.s.fragen ??= []; l.push(q); sag(b, wer, q.text); sag(b, ich, '', { frage: l.length - 1 }); if (q.echo) sag(b, wer, '', { echo: l.length - 1 }); }
const showecho = (b: Bau, show: Showname) => T.REAKTION[show].map(l => satz(b.sh, b.z, l));
function bespreche(w: Welt, b: Bau, t: Thema, wechsel: number) {
  const { sh, z } = b, x = T.THEMENTEXTE[t.art], ex = plaetze(b, ['experte', 'presse']); if (t.art === 'these') ex.sort((p, q) => +(q.g.name === HUBERT) - +(p.g.name === HUBERT)); else for (let i = wechsel; i--;) ex.push(ex.shift()!);
  const [p, q] = ex, eigen = t.art.startsWith('eigen'), s = (l: readonly string[], a = '') => fuelle(satz(sh, z, l), { ...t.f, a }); kapitel(b, s([x.titel]));
  // These, Widerspruch und Erwiderung stehen in den Texten an derselben Stelle und gehören zusammen.
  const these = satz(sh, z, x.pro), nr = x.pro.indexOf(these), je = (l: readonly string[]) => t.art === 'these' ? s(l) : fuelle(l[nr], t.f);
  sag(b, 0, s(x.frage, p.g.name)); sag(b, p.i, fuelle(these, t.f), { heiss: true }); sag(b, q.i, je(x.contra)); if (z.chance(0.75)) sag(b, p.i, je(x.spitz));
  // Wer selbst betroffen ist, bekommt hier nicht das Wort: Eine passende Antwort kennt nur er selbst.
  const gaeste = plaetze(b, ['trainer', 'funktionaer']).filter(y => eigen ? true : !y.g.verein || !t.um.includes(y.g.verein)); gaeste.sort((a, c) => eigen ? +(c.g.verein === w.verein) - +(a.g.verein === w.verein) : 0);
  const c = eigen ? gaeste[0] : gaeste[wechsel % (gaeste.length || 1)]; if (c) { sag(b, 0, s(x.nach, c.g.name)); sag(b, c.i, s(c.g.verein && c.g.verein === w.verein ? x.klub : x.gast, p.g.name)); }
}
/** Eine Frage an den Nutzer, passend zur Lage seines Vereins */
function eigeneFrage(w: Welt, b: Bau, show: Showname, schon: number) {
  const s = serie(w), lage: Lage = !schon && s.sieglos >= 4 ? 'showkrise' : !schon && s.siege >= 3 ? 'showlauf' : 'show', gegner = z0(b, meineLiga(w).vereine.filter(v => v !== w.verein)), v = satz(b.sh, b.z, show === 'sofa' && schon ? CHATFRAGEN : FRAGEBOGEN[lage], y => y.frage);
  frageIch(b, alsFrage(v, { v: vereinsName(w, w.verein), g: vereinsName(w, gegner), n: lage === 'showkrise' ? s.sieglos : s.siege }, showecho(b, show)));
}
const z0 = <X>(b: Bau, l: X[]) => b.z.aus(l);

function neueSendung(w: Welt, sh: Shows, show: Showname, titel: string, gaeste: Showgast[], z: Zufall): Sendung {
  return { id: w.medien!.nr++, art: show, nr: ++sh.nr[show], datum: w.datum, titel, gaeste, zeilen: [], kapitel: [], zuschauer: Math.round((show === 'graetsche' ? 1_050_000 : 640_000) * (0.8 + z.next() * 0.5) / 1000) * 1000 };
}
const namen = (l: Showgast[]) => { const n = l.map(g => g.name); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`; };
/** Der Gast aus dem eigenen Verein: der Nutzer selbst, seine Vertretung oder ab und zu ein Mitarbeiter */
function vomVerein(w: Welt, z: Zufall, e: Einladung | undefined, sonst: number, ausser: Set<string>): Showgast | null {
  if (e?.status === 'ich') return ichGast(w); const l = mitarbeiterliste(w); if (e?.status === 'vertreter') return l.find(g => g.name === e.vertreter) ?? null;
  const frei = l.filter(g => !ausser.has(g.name)); return frei.length && z.chance(sonst) ? z.aus(frei) : null;
}
function graetsche(w: Welt, sh: Shows, e?: Einladung): Sendung {
  const z = wuerfel(w, 'graetsche'), da = zuletztDa(sh, 'graetsche', 3), klub = vomVerein(w, z, e, 0.4, da); if (sh.frosch.saison !== w.saison) sh.frosch = { saison: w.saison, summe: 0 };
  const fach = GRASHALMTEAM.filter(m => m.rolle === 'experte').map(m => m.name), erster = z.chance(0.5) ? HUBERT : z.aus(fach), zweiter = z.aus(fach.filter(n => n !== erster)), schreiber: Showgast = z.chance(0.5) ? { art: 'presse', name: 'Jannis Rehbein', rolle: 'Krawallkanal' } : { art: 'presse', name: z.aus(REPORTER).name, rolle: 'Grashalm Sport' };
  const gaeste: Showgast[] = [{ art: 'gastgeber', name: SHOWS.graetsche.gastgeber, rolle: 'Gastgeber' }, experte(erster), experte(zweiter), schreiber]; if (klub) gaeste.push(klub); while (gaeste.length < 6) { const t = trainerauswahl(w, z, new Set([...da, ...gaeste.map(g => g.name)])); if (!t) break; gaeste.push(t); }
  const alle = themen(w, z), wahl: Thema[] = [], ich = klub?.art === 'ich', dabei = new Set(gaeste.map(g => g.name)); while (wahl.length < 4 && alle.length) { const t = z.gewichtet(alle, x => x.g ** 1.5 * (x.um.includes(w.verein) && klub ? 2 : 1)); alle.splice(alle.indexOf(t), 1); if (t.f.t && dabei.has(String(t.f.t)) || (t.art === 'spiel' || t.art === 'ueberraschung') && wahl.some(y => y.um.some(v => t.um.includes(v)))) continue; wahl.push(t); }
  // In einer Länderspielpause gibt die Liga manchmal nichts her. Dann füllt die Runde den Sonntag mit weiteren Thesen.
  if (wahl.length < 2) while (wahl.length < 3) wahl.push({ art: 'these', g: 2.5, um: [], f: { l: meineLiga(w).name } });
  // Die steile These kommt zum Schluss, alles andere nach Dringlichkeit.
  wahl.sort((a, b) => +(a.art === 'these') - +(b.art === 'these') || b.g - a.g);
  const s = neueSendung(w, sh, 'graetsche', '', gaeste, z), b: Bau = { sh, z, s }; kapitel(b, 'Begrüßung'); sag(b, 0, satz(sh, z, T.SG_BEGINN)); sag(b, 0, fuelle(satz(sh, z, T.SG_RUNDE), { x: namen(gaeste.slice(1)) }));
  wahl.forEach((t, i) => { bespreche(w, b, t, i); if (t.art === 'these' && wahl[i - 1]?.art === 'these') s.kapitel.at(-1)!.titel = i > 1 && wahl[i - 2].art === 'these' ? 'Und noch eine These' : 'Die nächste These'; if (z.chance(0.6)) { const x = z.aus(plaetze(b, ['experte', 'presse'])); sag(b, x.i, satz(sh, z, T.PHRASEN)); sag(b, 0, satz(sh, z, T.FROSCH), { quak: true }); sh.frosch.summe += 2; } if (ich && i < FRAGEN) eigeneFrage(w, b, 'graetsche', i); });
  kapitel(b, 'Kassensturz'); sag(b, 0, fuelle(satz(sh, z, T.SG_ENDE), { n: sh.frosch.summe })); s.titel = s.kapitel[1]?.titel ?? 'Der Talk am Sonntag'; return s;
}
/** Quizfrage, deren Lösung in der Spielwelt steht */
function quiz(w: Welt, z: Zufall): { text: string; optionen: string[]; richtig: number } | null {
  const l = meineLiga(w), t = ligatabelle(l, w.spiele), name = (v: string) => vereinsName(w, v), nach = (f: (x: typeof t[0]) => number) => [...t].sort((a, b) => f(b) - f(a)), mische = (r: string, falsch: string[]) => { const n = [...new Set(falsch)].filter(x => x !== r), o = [r]; while (o.length < 3 && n.length) o.push(n.splice(z.zahl(0, n.length - 1), 1)[0]); if (o.length < 3) return null; o.sort(() => z.next() - 0.5); return { optionen: o, richtig: o.indexOf(r) }; };
  const wahl: (() => { text: string; optionen: string[]; richtig: number } | null)[] = [
    () => { const x = nach(a => a.tore); if (x[0].tore === x[1].tore) return null; const m = mische(name(x[0].verein), x.slice(1, 6).map(a => name(a.verein))); return m && { text: `Welcher Verein hat in der ${l.name} bisher die meisten Tore geschossen?`, ...m }; },
    () => { const x = nach(a => -a.gegen); if (x[0].gegen === x[1].gegen) return null; const m = mische(name(x[0].verein), x.slice(1, 6).map(a => name(a.verein))); return m && { text: `Wer hat in der ${l.name} die wenigsten Gegentore bekommen?`, ...m }; },
    () => { const x = l.vereine.flatMap(v => kader(w, v)).filter(s => s.stat.tore > 0 && !geschuetzt(w, s)).sort((a, b) => b.stat.tore - a.stat.tore); if (x.length < 5 || x[0].stat.tore === x[1].stat.tore) return null; const m = mische(x[0].name, x.slice(1, 6).map(s => s.name)); return m && { text: `Wer führt die Torjägerliste der ${l.name} an?`, ...m }; },
    () => { const v = z.aus(l.vereine.filter(v => w.vereine[v].stadion)); if (!v) return null; const m = mische(w.vereine[v].stadion, l.vereine.map(x => w.vereine[x].stadion).filter(x => !!x)); return m && { text: `In welchem Stadion spielt ${name(v)}?`, ...m }; },
    () => { const p = t[0].punkte, m = mische(String(p), [p - 3, p - 1, p + 2, p + 4].filter(x => x > 0).map(String)); return m && { text: `Wie viele Punkte hat der Tabellenführer der ${l.name}?`, ...m }; },
  ];
  while (wahl.length) { const q = wahl.splice(z.zahl(0, wahl.length - 1), 1)[0](); if (q) return q; } return null;
}
function sofa(w: Welt, sh: Shows, e?: Einladung): Sendung {
  const z = wuerfel(w, 'sofa'), da = zuletztDa(sh, 'sofa', 5), gaeste: Showgast[] = [{ art: 'gastgeber', name: SHOWS.sofa.gastgeber, rolle: 'Gastgeber' }], dazu = (g: Showgast | null) => { if (g && !gaeste.some(x => x.name === g.name)) gaeste.push(g); }, schon = () => new Set([...da, ...gaeste.map(g => g.name)]);
  dazu(vomVerein(w, z, e, 0.35, da)); dazu(spielergast(w, z, schon())); if (gaeste.length < 3) dazu(z.chance(0.55) ? trainerauswahl(w, z, schon()) : spielergast(w, z, schon())); dazu(experte(z.aus(GRASHALMTEAM.filter(m => m.rolle !== 'reporter')).name));
  const s = neueSendung(w, sh, 'sofa', '', gaeste, z), b: Bau = { sh, z, s }, ich = gaeste.some(g => g.art === 'ich'), prof = plaetze(b, ['experte'])[0], andere = plaetze(b, ['trainer', 'spieler', 'funktionaer']);
  kapitel(b, 'Ankommen'); sag(b, 0, satz(sh, z, T.SK_BEGINN)); gaeste.slice(1).forEach((g, i) => { sag(b, 0, fuelle(satz(sh, z, T.SK_GAST[g.art as keyof typeof T.SK_GAST]), { a: g.name, x: g.rolle })); if (g.art !== 'ich') sag(b, i + 1, satz(sh, z, T.SK_DANKE)); }); if (ich) eigeneFrage(w, b, 'sofa', 0);
  kapitel(b, 'Blitzrunde'); for (const x of andere) for (let i = 0; i < (andere.length > 1 ? 2 : 3); i++) { const [q, a] = satz(sh, z, T.BLITZ, y => y[0]); sag(b, 0, i ? q : `${x.g.name}, schnell: ${q}`); sag(b, x.i, z.aus(a)); }
  const t = themen(w, z).filter(x => x.art !== 'these' && !(x.f.t && gaeste.some(g => g.name === x.f.t))); if (t.length) { const x = z.gewichtet(t, y => y.g), tx = T.THEMENTEXTE[x.art], f = (l: readonly string[], a: string) => fuelle(satz(sh, z, l), { ...x.f, a }); kapitel(b, f([tx.titel], '')); sag(b, 0, f(tx.frage, prof.g.name)); sag(b, prof.i, f(tx.pro, prof.g.name), { heiss: true }); const c = andere.find(y => y.g.art === 'trainer' && !(y.g.verein && x.um.includes(y.g.verein))); if (c) { sag(b, 0, f(tx.nach, c.g.name)); sag(b, c.i, f(tx.gast, prof.g.name)); } }
  kapitel(b, 'Quiz'); sag(b, 0, satz(sh, z, T.QUIZ_AUF)); for (const x of ich ? [null, ...andere.slice(0, 1)] : andere.slice(0, 2)) {
    const q = quiz(w, z); if (!q || s.zeilen.some(y => y.text.endsWith(q.text))) continue; const loesung = q.optionen[q.richtig];
    if (!x) { frageIch(b, { text: `${w.nutzer}, deine Frage: ${q.text}`, antworten: q.optionen.map(o => `${o}.`), wirkung: q.optionen.map((_, i) => i === q.richtig ? [0.8, 0, 0.2] : [0.2, 0, 0]), richtig: q.richtig, echo: q.optionen.map((_, i) => i === q.richtig ? satz(sh, z, T.QUIZ_RICHTIG) : fuelle(satz(sh, z, T.QUIZ_FALSCH), { x: loesung })) }); continue; }
    const recht = z.chance(0.55), a = recht ? loesung : z.aus(q.optionen.filter((_, i) => i !== q.richtig)); sag(b, 0, `${x.g.name}: ${q.text}`); sag(b, x.i, `Ich sage: ${a}.`); sag(b, 0, recht ? satz(sh, z, T.QUIZ_RICHTIG) : fuelle(satz(sh, z, T.QUIZ_FALSCH), { x: loesung }));
  }
  kapitel(b, 'Rangliste'); const rang = [...meineLiga(w).vereine].sort((x, y) => niveau(w, y) - niveau(w, x)), drei = [rang[0], ...(rang.length > 7 ? [z.aus(rang.slice(1, 4)), z.aus(rang.slice(4, 8))] : rang.slice(1, 3))].sort(() => z.next() - 0.5).map(v => vereinsName(w, v)); sag(b, 0, fuelle(satz(sh, z, T.TOPFRAGE), { a: prof.g.name, l: meineLiga(w).name })); sag(b, prof.i, fuelle(satz(sh, z, T.TOPANTWORT), { x: `Eins: ${drei[0]}. Zwei: ${drei[1]}. Drei: ${drei[2]}` })); sag(b, 0, satz(sh, z, T.TOPPROTEST));
  if (ich) { kapitel(b, 'Der Chat fragt'); eigeneFrage(w, b, 'sofa', 1); }
  kapitel(b, 'Take des Abends'); sag(b, 0, fuelle(satz(sh, z, T.TAKEFRAGE), { a: prof.g.name })); sag(b, prof.i, satz(sh, z, T.TAKES), { heiss: true }); sag(b, 0, satz(sh, z, T.TAKEECHO)); sag(b, 0, satz(sh, z, T.SK_ENDE));
  s.titel = `Mit ${namen(gaeste.slice(1))}`; return s;
}

/* ---------- Aufruhr in den Medien ---------- */
const showfans = (z: Zufall, n: number) => { const l = [...T.SHOWFAN]; return Array.from({ length: n }, () => ({ name: fanname(z), art: 'fan' as const, text: l.splice(z.zahl(0, l.length - 1), 1)[0] })); };
const haus = (s: Sendung): Haus => s.art === 'graetsche' ? 'krawall' : 'stollenfunk';
/** Schlagzeile auf Meckerecke und Ausschnitte auf Zappelfilm und Linsensalat. `platz`: wer im Bild spricht */
function aufruhr(w: Welt, z: Zufall, s: Sendung, platz: number, zitat: string, wucht: number, verein?: string) {
  const show = SHOWS[s.art as Showname], q = kurzzitat(zitat), a = s.gaeste[platz].name, f = { a, q, w: show.name }, konto = `p/${show.name}`, extra = { sendung: s.id, platz };
  poste(w, z, { thema: 'talkshow', art: 'presse', haus: haus(s), verein, text: fuelle(z.aus(T.SCHLAGZEILE), f), mix: [], wucht, extra }).kommentare.push(...showfans(z, 3));
  for (const netz of ['zappelfilm', 'linsensalat'] as const) { const b = lege(w, z, { netz, name: show.name, art: 'presse', ...(verein && { verein }), text: fuelle(z.aus(T.CLIP), f), motive: [s.art === 'graetsche' ? 'talk' : 'show'], laune: 'neutral', likes: ueblich(w, konto, netz) * wucht, ...(netz === 'zappelfilm' && { klang: 0 }), ...extra }); b.kommentare = showfans(z, z.zahl(2, 3)); }
}
function sende(w: Welt, sh: Shows, s: Sendung) {
  const z = wuerfel(w, `echo/${s.id}`), show = SHOWS[s.art as Showname]; if (s.fragen?.length) s.offen = true; sh.sendungen.unshift(s); if (sh.sendungen.length > MERKE) sh.sendungen.length = MERKE;
  const heiss = s.zeilen.map((x, i) => ({ x, i })).filter(y => y.x.heiss), { x, i } = z.aus(heiss), k = s.kapitel.filter(y => y.ab <= i).at(-1)!, eigen = !!w.verein && k.titel.includes(vereinsName(w, w.verein)); aufruhr(w, z, s, x.wer, x.text, 1.6, eigen ? w.verein : undefined);
  const linsensalat = lege(w, z, { netz: 'linsensalat', name: show.name, art: 'presse', text: fuelle(z.aus(T.SHOWPOST), { n: s.nr, x: namen(s.gaeste.slice(1)) }), motive: [s.art === 'graetsche' ? 'talk' : 'show'], laune: 'gut', likes: ueblich(w, `p/${show.name}`, 'linsensalat'), sendung: s.id }); linsensalat.kommentare = showfans(z, 2);
  if (z.chance(0.5)) lege(w, z, { netz: 'zappelfilm', name: fanname(z), art: 'fan', text: `Meine Reaktion auf ${x.wer === 0 ? 'diese Sendung' : s.gaeste[x.wer].name} in der ${show.name}. Haltet mich fest.`, motive: ['portrait'], laune: 'neutral', likes: 900 });
  if (eigen) fans(w.medien!, k.titel.startsWith('Was ist los') ? -0.6 : 0.4);
  // Selten geht es danach in den Netzwerken weiter. Das betrifft nur die erfundenen Experten.
  const ex = s.gaeste.filter(g => g.art === 'experte'); if (ex.length > 1 && !laufend(w).length && !(w.medien!.fehden ?? []).some(f => f.art === 'talk' && tageZwischen(f.datum, w.datum) < 60) && z.chance(0.12)) { const partei = (g: Showgast): Partei => ({ art: 'presse', name: g.name }); beginne(w, z, 'talk', partei(ex[1]), partei(ex[0]), show.name); }
}

/* ---------- Der Nutzer als Gast ---------- */
/** Wirkung einer Antwort. Auf Vorstand und Mannschaft wirkt eine Woche zusammen nur begrenzt. */
export function wirke(w: Welt, [f, v, t]: readonly [number, number, number], staerke: number) {
  const sh = w.medien!.shows!; if (tageZwischen(sh.woche.ab, w.datum) >= 7) sh.woche = { ab: w.datum, vorstand: 0, team: 0 };
  const rest = (alt: number, d: number) => klemme(alt + d * staerke, -DECKEL, DECKEL) - alt, dv = rest(sh.woche.vorstand, v), dt = rest(sh.woche.team, t); sh.woche.vorstand += dv; sh.woche.team += dt; fans(w.medien!, f * staerke); vertrauen(w, dv); if (dt) team(w, dt);
}
export const offeneFrage = (s: Sendung) => s.offen ? s.fragen!.findIndex(q => q.gewaehlt === undefined) : -1;
/** Beantwortet die nächste offene Frage einer Talkshow. */
export function antworteShow(w: Welt, id: number, nr: number) {
  const s = w.medien!.shows?.sendungen.find(x => x.id === id), k = s ? offeneFrage(s) : -1, q = s?.fragen?.[k]; if (!s || !q) throw new Error('Diese Sendung ist schon vorbei.'); if (!q.antworten[nr]) throw new Error('Diese Antwort gibt es nicht.');
  q.gewaehlt = nr; wirke(w, q.wirkung[nr], 1); if (offeneFrage(s) < 0) schliesseShow(w, s);
}
function schliesseShow(w: Welt, s: Sendung) {
  delete s.offen; const l = s.fragen!.map((q, i) => ({ q, i })).filter(x => x.q.gewaehlt !== undefined && x.q.gewaehlt >= 0 && x.q.richtig === undefined).sort((a, b) => b.q.gewaehlt! - a.q.gewaehlt!); if (!l.length || !w.verein) return;
  const z = wuerfel(w, `ich/${s.id}`), { q } = l[0], show = SHOWS[s.art as Showname], n = w.medien!.netz!; aufruhr(w, z, s, s.gaeste.findIndex(g => g.art === 'ich'), q.antworten[q.gewaehlt!], 1.2 + q.gewaehlt! * 0.6, w.verein);
  for (const x of ['meckerecke', 'linsensalat', 'zappelfilm'] as const) { const plus = Math.round(n.ich[x] * (0.01 + 0.008 * q.gewaehlt!)) + 40; n.ich[x] += plus; n.plus[x] += plus; } melde(w, s.art === 'sofa' ? 'zappelfilm' : 'meckerecke', `Dein Auftritt in der ${show.name} macht die Runde.`, w.medien!.beitraege.find(b => b.sendung === s.id && (b.netz ?? 'meckerecke') === (s.art === 'sofa' ? 'zappelfilm' : 'meckerecke'))?.id);
}

/* ---------- Einladungen und Kalender ---------- */
const donnerstag = (d: string) => wochentag(d) === 4 && +d.slice(8) <= 7;
/** Nächster möglicher Sendetag ab `ab` */
export function naechsterTermin(show: Showname, ab: string) { let d = ab; while (show === 'graetsche' ? wochentag(d) !== 0 : !donnerstag(d)) d = plusTage(d, 1); return d; }
const SPIELPAUSE = 'In der Spielpause wird nicht gesendet.';
/** Gibt es an diesem Tag etwas zu besprechen? Die Sonntagsgrätsche braucht Spiele aus der Woche davor. */
function sendet(w: Welt, show: Showname, d: string) { if (['06', '07'].includes(d.slice(5, 7))) return false; const l = meineLiga(w).id, ab = plusTage(d, show === 'graetsche' ? -8 : -35); return w.spiele.some(s => s.liga === l && s.datum >= ab && s.datum < d); }
const einladbar = (w: Welt) => meineLiga(w).stufe;
function ladeEin(w: Welt, sh: Shows, show: Showname, datum: string, status: Einladung['status']) { sh.einladung = { show, datum, status }; }
export function frageAn(w: Welt, show: Showname): string {
  const sh = ergaenzeShows(w), x = SHOWS[show]; if (!w.verein) throw new Error('Ohne Verein lädt dich zurzeit niemand ein.'); if (sh.einladung && sh.einladung.status !== 'abgesagt') throw new Error('Du hast schon eine Einladung.');
  const d = naechsterTermin(show, plusTage(w.datum, 1)); if (!sendet(w, show, d)) throw new Error(SPIELPAUSE); if (!faellig(w, `anfrage/${show}`, x.pause)) throw new Error(`${x.name} hat vor Kurzem schon von dir gehört. Versuch es später noch einmal.`);
  const z = wuerfel(w, `anfrage/${show}`), ruf = w.ruf ?? 60; if (!z.chance(klemme(0.25 + (ruf - 40) * 0.02 - (einladbar(w) - 1) * 0.12, 0.1, 0.95))) return `${x.name} sagt dieses Mal ab. Die Runde ist schon voll.`;
  ladeEin(w, sh, show, d, 'ich'); return `${x.name} freut sich auf dich. Sendetag ist der ${zeige(d)}.`;
}
export function beantworteEinladung(w: Welt, was: 'ich' | 'abgesagt' | string) {
  const e = w.medien!.shows?.einladung; if (!e || e.datum <= w.datum) throw new Error('Diese Einladung gilt nicht mehr.'); delete e.vertreter;
  if (was === 'ich' || was === 'abgesagt') e.status = was; else { if (!mitarbeiterliste(w).some(g => g.name === was)) throw new Error('Diese Person arbeitet nicht mehr im Verein.'); e.status = 'vertreter'; e.vertreter = was; }
}
function einladungen(w: Welt, sh: Shows) {
  if (!w.verein || sh.einladung) return; const show: Showname | null = wochentag(w.datum) === 2 ? 'graetsche' : donnerstag(plusTage(w.datum, 7)) ? 'sofa' : null; if (!show) return;
  const d = naechsterTermin(show, plusTage(w.datum, 1)), z = wuerfel(w, `einladung/${show}`), s = serie(w), p = ([0.2, 0.12][einladbar(w) - 1] ?? 0.03) + (s.siege >= 3 || s.sieglos >= 4 ? 0.12 : 0) + ((w.ruf ?? 60) - 60) * 0.004; if (!sendet(w, show, d) || !z.chance(p) || !faellig(w, 'einladung', 35)) return;
  ladeEin(w, sh, show, d, 'offen'); const x = SHOWS[show]; nachricht(w, `Einladung zu ${x.name}`, `${x.gastgeber} hätte dich gern am ${zeige(d)} in der Sendung (${x.wann}). Du kannst selbst gehen, jemanden aus dem Verein schicken oder absagen. Antworten kannst du unter „Medien“.`, false, 'Medienabteilung');
}
/** Täglich: Sendungen, Einladungen und offene Fragen vom Vortag */
export function showtag(w: Welt) {
  const sh = ergaenzeShows(w), e = sh.einladung;
  for (const s of sh.sendungen) if (s.offen && s.datum < w.datum) { for (const q of s.fragen!) q.gewaehlt ??= -1; schliesseShow(w, s); }
  if (e && !(w.verein && mitgliedVon(w, e))) delete sh.einladung;
  for (const show of SHOWNAMEN) {
    if (show === 'graetsche' ? wochentag(w.datum) !== 0 : !donnerstag(w.datum)) continue; const da = sh.einladung?.show === show && sh.einladung.datum === w.datum ? sh.einladung : undefined; if (da) delete sh.einladung;
    if (ruhe(w) || !sendet(w, show, w.datum) || ligatabelle(meineLiga(w), w.spiele)[0].sp < 1) { if (da && da.status !== 'abgesagt') nachricht(w, `${SHOWS[show].name} fällt aus`, 'Die Sendung wurde kurzfristig aus dem Programm genommen.', false, 'Medienabteilung'); continue; }
    const s = (show === 'graetsche' ? graetsche : sofa)(w, sh, da); sende(w, sh, s);
    if (s.offen) nachricht(w, `Du bist heute in der ${SHOWS[show].name}`, `Die Sendung läuft. Unter „Medien“ kannst du sie ansehen und auf die Fragen von ${SHOWS[show].gastgeber} antworten. Bis morgen ist dafür Zeit.`, true, 'Medienabteilung');
  }
  einladungen(w, sh);
}
/** Eine Vertretung, die den Verein verlassen hat, kann nicht mehr auftreten. */
const mitgliedVon = (w: Welt, e: Einladung) => e.datum >= w.datum && (e.status !== 'vertreter' || mitarbeiterliste(w).some(g => g.name === e.vertreter));
