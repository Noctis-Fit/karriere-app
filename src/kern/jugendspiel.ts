/**
 * Jugendspiele Aktion für Aktion, zum Ansehen oder, als Jugendtrainer, zum Coachen.
 * Dafür entsteht wie bei Länderspielen eine kleine Spielwelt mit nur zwei Mannschaften. Sie folgt vollständig aus dem Spielstand,
 * deshalb lässt sich ein angefangenes Spiel nach dem Laden fortsetzen. Zurück in den Spielstand gehen nur Ergebnis, Statistik und Ausfälle.
 */
import { bereiteVor, besteElf, einsatzbereit } from './aufstellung.ts';
import { plusTage } from './datum.ts';
import { stufe } from './finanzen.ts';
import { FORMATIONEN } from './formationen.ts';
import { alsSpieler, jugendverein, kaderFuer, mannschaft, meldeErgebnis, type Jugendalter, type Talent } from './jugend.ts';
import { eigeneJugendspiele, stand, teamName, YL, type Jugendspiel } from './jugendliga.ts';
import { berechneKomplett, elferstand, fertigeMaenner, gespielteMinuten, type Mann, type Partie } from './spiel.ts';
import { VERLETZUNGEN } from './tag.ts';
import { leereStatistik } from './welt.ts';
import { verstaerkung } from './youthleague.ts';
import { nachJugendspiel } from './trainerarbeit.ts';
import { arbeitVon, istJugendtrainer } from './trainerteam.ts';
import type { Jugendspieler, Pos, Spiel, Spieler, Taktik, Verein, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

/** Damit live etwa so viele Tore fallen wie in den übrigen Spielen der Jugendligen (3,3 bei gleich starken Mannschaften) */
const TORE = 1.45;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Heutige Spiele der eigenen U19 und U17, die noch nicht gespielt sind */
export const jugendspieleHeute = (w: Welt): Jugendspiel[] => { const j = w.jugend; return !j?.verein || j.verein !== jugendverein(w) || w.datum < j.seit ? [] : eigeneJugendspiele(w).filter(s => s.datum === w.datum && !j.spiele[s.id]); };
/** Das heutige Spiel der Mannschaft, die der Nutzer als Jugendtrainer betreut. Davor hält die Zeit an. */
export const betreutesSpielHeute = (w: Welt): Jugendspiel | null => istJugendtrainer(w) ? jugendspieleHeute(w).find(s => s.alter === arbeitVon(w).team) ?? null : null;
const betreut = (w: Welt, a: Jugendalter) => istJugendtrainer(w) && arbeitVon(w).team === a;

/** Taktik des Nutzers als Jugendtrainer. Beim Antritt stellt sie die Besten im System des Vereins auf. */
export function jugendtaktik(w: Welt): Taktik {
  const j = w.jugend!; if (j.taktik) return j.taktik; const formation = w.vereine[j.verein].taktik.formation;
  return j.taktik = { formation, ausrichtung: 0, pressing: 0, ...besteElf(kaderFuer(w, arbeitVon(w).team), formation), anweisungen: {}, auto: false };
}
const REIHE: Pos[] = ['TW', 'IV', 'IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LA', 'RA', 'ST'];
/** Mannschaft eines Vereins, der im Spiel sonst nicht vorkommt. Sie ist so stark, wie es die Jugendliga vorsieht. */
function fremde(w: Welt, team: string, a: Jugendalter, st: number, land: string): Talent[] {
  const j = w.jugend!, namen = j.namen[land] ?? j.namen[''], jahr = w.saison - (a === 'U17' ? 16 : 18);
  return Array.from({ length: 20 }, (_, i) => {
    const saat = streuwert(`${w.saat}/${w.saison}/${team}/${a}/${i}`), z = new Zufall(saat), v = z.zahl(0, namen.length - 1), n = (v + z.zahl(1, Math.max(1, namen.length - 1))) % namen.length;
    return { schluessel: `${team}/${i}`, name: `${namen[v].split('|')[0]} ${namen[n].split('|')[1]}`, nat: land, geb: `${jahr + i % 2}-${String(z.zahl(1, 12)).padStart(2, '0')}-${String(z.zahl(1, 28)).padStart(2, '0')}`, pos: REIHE[i % 11], st: klemme(st + (i < 11 ? 0 : -5) + z.normal() * 1.5, 20, 80), pot: st + 10, echt: false, saat };
  });
}
/** Auswahl für ein Spiel, das der Computer aufstellt: die Besten, mit etwas Wechsel, damit alle Einsätze sammeln */
function rotation(l: Spieler[], formation: string, z: Zufall): Pick<Taktik, 'elf' | 'bank'> { return besteElf(l.map(s => einsatzbereit(s) ? { ...s, form: klemme(z.normal() * 5, -9, 9) } : s), formation); }

/**
 * Spielwelt mit den Mannschaften eines Jugendspiels, ohne Spiel nur mit der eigenen. Betreut der Nutzer die Mannschaft, gilt seine Taktik und er darf eingreifen.
 * Alle anderen sehen zu.
 */
export function jugendwelt(w: Welt, a: Jugendalter, s?: Jugendspiel): Welt {
  const j = w.jugend!, ich = betreut(w, a), vereine: Welt['vereine'] = {}, spieler: Welt['spieler'] = {}, land = w.vereine[j.verein].land ?? w.ligen.find(l => l.id === w.vereine[j.verein].liga)!.land;
  for (const id of s ? [s.h, s.a] : [j.verein]) {
    const echt = w.vereine[id], eigen = id === j.verein, name = teamName(w, id), z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s?.id}/${id}/elf`));
    const l: Spieler[] = eigen ? kaderFuer(w, a, s?.liga === YL).map((x): Spieler => ({ ...x, verein: id })) : [...(echt ? mannschaft(w, id, a) : fremde(w, id, a, s!.st[s!.h === id ? 0 : 1], s!.liga === YL ? '' : land)).map((t, i) => ({ ...alsSpieler({ ...w, zaehler: 0 }, t, id), id: `j${i}/${id}` })), ...(echt && s!.liga === YL && w.jugend!.yl?.verstaerkt ? verstaerkung(w, id).map(x => ({ ...x, id: `p${x.id}/${id}`, verein: id, sperre: 0 })) : [])];
    // Profis behalten ihre Nummer, alle anderen bekommen die erste freie. Die Nummern gelten nur für dieses Spiel.
    const belegt = new Set<number>(); l.sort((x, y) => +(y.pos === 'TW') - +(x.pos === 'TW')); for (const x of l) if (x.nr && !belegt.has(x.nr)) belegt.add(x.nr); else x.nr = 0; let n = 1; for (const x of l) if (!x.nr) { while (belegt.has(n)) n++; x.nr = n; belegt.add(n); }
    const formation = echt?.taktik.formation ?? new Zufall(streuwert(id)).aus(Object.keys(FORMATIONEN));
    const taktik: Taktik = eigen && ich ? jugendtaktik(w) : { formation, ausrichtung: 0, pressing: 0, ...rotation(l, formation, z), anweisungen: {}, auto: false };
    vereine[id] = { ...(echt ?? { id, kurz: name.replace(/[^\p{L} ]/gu, '').split(' ').filter(Boolean).map(x => x[0]).join('').slice(0, 3).toUpperCase(), farbe: '#5b6470', kapazitaet: 0, niveau: 50, konto: 0, einnahmen: 0, lohnrahmen: 0, quelle: null }), name: `${name} ${a}`, liga: w.vereine[j.verein].liga, stadion: s?.neutral ? 'Stadion auf neutralem Platz' : `Nachwuchsstadion von ${name}`, trainer: eigen && ich ? w.nutzer : `${a}-Trainer`, taktik, /* Bei Jugendspielen gibt es weder Kurve noch Protest. */ fans: undefined } as Verein;
    for (const x of l) spieler[x.id] = x;
  }
  const liste: Spiel[] = []; if (s) {
    // Bei Gleichstand folgt wie in der Youth League sofort das Elfmeterschießen.
    liste.push({ id: s.id, liga: s.liga, tag: s.paar && s.hin !== undefined && s.hin !== null ? 2 : s.paar ? 1 : s.tag, datum: s.datum, h: s.h, a: s.a, erg: null, runde: s.runde, ...(s.paar && { paar: s.paar }), ...(s.neutral && { neutral: true }), ohneReporter: true, ablauf: { entscheidung: s.ko, verlaengerung: false, elfmeter: s.ko, var: false, tore: TORE } });
    if (s.ko && s.hin) liste.push({ id: `${s.id}/hin`, liga: s.liga, tag: 1, datum: s.datum, h: s.a, a: s.h, erg: s.hin, paar: s.paar });
  }
  return { ...w, nebenwelt: true, modus: ich ? 'trainer' : 'sportdirektor', amt: ich ? 'trainer' : 'sportdirektor', verein: j.verein, vereine, spieler, spiele: liste, trainer: {}, stab: undefined, scouting: undefined, medien: undefined, interim: undefined, ich: undefined, vereint: undefined, post: [] };
}
/** Letzte Prüfung vor dem Anpfiff: Ausgefallene ersetzt der nächstbeste Spieler. */
export function vorJugendspiel(klein: Welt) { for (const v of Object.values(klein.vereine)) bereiteVor(klein, v); }
export const berechneJugendspiel = (klein: Welt) => { vorJugendspiel(klein); return berechneKomplett(klein, klein.spiele[0]); };

const minuten = (min: string) => { const [a, b] = min.split('+').map(Number); return Math.min(90, a + (b || 0)); };
/** Schreibt ein beendetes Jugendspiel in den Spielstand. */
export function werteJugendspiel(w: Welt, s: Jugendspiel, p: Partie) {
  const j = w.jugend!, i = s.h === j.verein ? 0 : 1, z = new Zufall(p.zufall); if (j.spiele[s.id]) throw new Error('Dieses Spiel wurde bereits gewertet.'); if (!p.fertig) throw new Error('Das Spiel läuft noch.');
  // Verstärkung aus U21 und erster Mannschaft: Fitness und Verletzung zählen, die Statistik gehört zu ihren eigenen Ligen.
  const gaeste = s.liga === YL ? verstaerkung(w, j.verein).map((x): Jugendspieler => ({ ...x, stat: leereStatistik(), team: s.alter })) : [];
  const mein = new Map<string, Jugendspieler>([...j.kader, ...gaeste].map(x => [x.id, x])), erg: [number, number] = [...p.tore], elfer = elferstand(p) ?? undefined, sieg = Math.sign(erg[i] - erg[1 - i]), t = p.teams[i];
  for (const x of j.kader) if (x.sperre > 0 && x.team === s.alter) x.sperre--;
  for (const m of [...t.elf, ...fertigeMaenner(t)] as Mann[]) {
    const x = mein.get(m.id); if (!x) continue; const raus = p.ereignisse.find(e => (e.art === 'rot' && e.spieler === m.id) || (e.art === 'verletzung' && e.spieler === m.id) || (e.art === 'wechsel' && e.text.endsWith(`für ${x.name}.`)));
    x.stat.sp++; x.stat.min += t.elf.includes(m) ? gespielteMinuten(p, m) : Math.max(1, minuten(raus?.min ?? '90') - Math.round(m.seit / (p.ende2 || 1) * 90)); x.stat.note += klemme(m.note + sieg * 0.35 + z.normal() * 0.3, 3, 10); if (m.gelb) x.stat.gelb++; x.fit = Math.round(m.fit);
  }
  const tore: [number, string, string?][] = [];
  for (const e of p.ereignisse) {
    const x = e.spieler ? mein.get(e.spieler) : undefined; if (!x) continue;
    if (e.art === 'tor') { x.stat.tore++; const v = e.vorlage ? mein.get(e.vorlage) : undefined; if (v) v.stat.vor++; tore.push(v ? [minuten(e.min), x.name, v.name] : [minuten(e.min), x.name]); }
    if (e.art === 'rot') { x.stat.rot++; x.sperre += e.text.startsWith('Gelb-Rot') ? 1 : z.zahl(1, 3); }
    if (e.art === 'verletzung') { const [art, a, b] = e.kopf ? ['Gehirnerschütterung', 7, 14] as const : z.gewichtet(VERLETZUNGEN, v => v[3]); x.verletzt = { art, bis: plusTage(w.datum, Math.max(3, Math.round(z.zahl(a, b) * (1.15 - stufe(w, j.verein, 'medizin') * 0.05)))) }; }
  }
  for (const x of gaeste) if (x.stat.sp) { w.spieler[x.id].fit = x.fit; w.spieler[x.id].verletzt = x.verletzt; }
  j.spiele[s.id] = { e: erg, ...(elfer && { elfer }), tore, bericht: { datum: s.datum, tag: s.tag, runde: s.runde, wettbewerb: s.wettbewerb, alter: s.alter, h: s.h, a: s.a, hz: p.hz, ereignisse: p.ereignisse.map(e => ({ ...e, ...(e.spieler && !mein.has(e.spieler) && { spieler: undefined }), ...(e.vorlage && !mein.has(e.vorlage) && { vorlage: undefined }) })), werte: p.werte } };
  meldeErgebnis(w, s, erg, elfer, tore); if (betreut(w, s.alter)) nachJugendspiel(w, s.st, erg, i);
}

export interface Jugendlage { liga: string; gruppe: string; platz: number; von: number; sp: number; ziel: number }
/** Stand der Mannschaft in ihrer Liga. Das Ziel folgt aus der Stärke der Gegner, mit zwei Plätzen Spielraum. */
export function jugendlage(w: Welt, a: Jugendalter, heute = w.datum): Jugendlage | null {
  const j = w.jugend; if (!j?.verein) return null;
  for (const l of j.ligen) {
    if (l.alter !== a || l.st[j.verein] === undefined) continue; const g = stand(w, l, heute).gruppen.filter(g => g.tabelle.some(t => t.verein === j.verein)).at(-1); if (!g) continue;
    const i = g.tabelle.findIndex(t => t.verein === j.verein), rang = g.tabelle.filter(t => l.st[t.verein] > l.st[j.verein]).length + 1;
    return { liga: l.id, gruppe: g.name, platz: i + 1, von: g.tabelle.length, sp: g.tabelle[i].sp, ziel: Math.min(g.tabelle.length, rang === 1 ? 1 : rang + 2) };
  }
  return null;
}
