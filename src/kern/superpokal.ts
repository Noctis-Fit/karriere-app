/**
 * Superpokale: Meister gegen Pokalsieger, in Spanien, Saudi-Arabien und zunächst in der Türkei mit vier Vereinen, dazu der UEFA-Superpokal.
 * Die Teilnehmer der Saison 2026/27 stehen in der Kaderdatei, danach ergeben sie sich aus der abgelaufenen Saison.
 * Die Wettbewerbe liegen mit der Art `super` in `w.pokale`, die Spiele wie alle Pokalspiele in `w.spiele`.
 */
import { zeige } from './datum.ts';
import { buche } from './finanzen.ts';
import { freierTermin, inSaison, pokalLiga } from './pokal.ts';
import { siegerVon } from './relegation.ts';
import type { Pokal, Spiel, Startdaten, TabellenZeile, Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';

interface Superpokal {
  name: string;
  /** Üblicher Termin, angegeben für 2026/27. Spätere Jahre übernehmen Woche und Wochentag. */ termin: string;
  /** Bereits festgelegte Termine einzelner Saisons */ fest?: Record<number, string>;
  /** Heimrecht. Ohne Angabe wird auf neutralem Platz gespielt. */ heim?: 'meister' | 'gegner'; ort?: string; orte?: Record<number, string>;
  /** Vier Teilnehmer: Abstand des Finales zum ersten Halbfinale in Tagen */ finale?: number; /** Letzte Saison mit vier Teilnehmern */ vierBis?: number;
  /** Bei Gleichstand gibt es Verlängerung, sonst sofort Elfmeterschießen. */ verlaengerung?: boolean;
  /** Holt der Meister auch den Pokal, spielt der unterlegene Finalist statt des Vizemeisters. */ finalist?: boolean;
  /** Prämie je Teilnehmer in Euro, geschätzt */ geld: number;
}
export const UEFA = 'UEFA';
/** Termine und Regeln laut den Artikeln der Wikipedia zur Ausgabe 2026/27, für Deutschland auch 2027 laut DFL. In Ländern ohne Eintrag gibt es keinen Superpokal. */
export const SUPERPOKALE: Record<string, Superpokal> = {
  UEFA: { name: 'UEFA-Superpokal', termin: '2026-08-12', orte: { 2026: 'Red Bull Arena, Salzburg', 2027: 'Johan Cruijff ArenA, Amsterdam', 2028: 'Astana Arena, Astana' }, geld: 4e6 },
  GER: { name: 'Franz-Beckenbauer-Supercup', termin: '2026-08-15', fest: { 2026: '2026-08-22', 2027: '2027-08-14' }, heim: 'gegner', geld: 1.5e6 },
  ENG: { name: 'Community Shield', termin: '2026-08-09', fest: { 2026: '2026-08-16' }, ort: 'Wembley-Stadion, London', geld: 1e6 },
  ESP: { name: 'Supercopa de España', termin: '2027-01-06', fest: { 2026: '2027-02-02' }, finale: 4, ort: 'Saudi-Arabien', verlaengerung: true, geld: 3e6 },
  ITA: { name: 'Supercoppa Italiana', termin: '2026-12-22', heim: 'meister', verlaengerung: true, finalist: true, geld: 2e6 },
  FRA: { name: 'Trophée des Champions', termin: '2026-08-08', fest: { 2026: '2026-08-16' }, heim: 'gegner', geld: 0.5e6 },
  NED: { name: 'Johan-Cruijff-Schaal', termin: '2026-08-02', heim: 'meister', geld: 0.3e6 },
  POR: { name: 'Supertaça Cândido de Oliveira', termin: '2026-08-01', ort: 'Neutraler Platz in Portugal', verlaengerung: true, finalist: true, geld: 0.3e6 },
  BEL: { name: 'Belgischer Superpokal', termin: '2026-07-19', fest: { 2026: '2026-07-31' }, heim: 'meister', geld: 0.2e6 },
  GRE: { name: 'Griechischer Superpokal', termin: '2026-08-12', heim: 'gegner', geld: 0.1e6 },
  KSA: { name: 'Saudischer Superpokal', termin: '2026-08-19', fest: { 2026: '2026-12-19' }, finale: 4, ort: 'Neutraler Platz', geld: 1e6 },
  TUR: { name: 'Türkischer Superpokal', termin: '2027-01-05', finale: 4, vierBis: 2026, ort: 'Neutraler Platz in der Türkei', geld: 0.4e6 },
  POL: { name: 'Polnischer Superpokal', termin: '2026-07-16', heim: 'meister', geld: 0.1e6 },
  ROU: { name: 'Supercupa României', termin: '2026-07-12', heim: 'meister', geld: 0.1e6 },
  BUL: { name: 'Bulgarischer Superpokal', termin: '2026-09-09', ort: 'Wassil-Lewski-Stadion, Sofia', geld: 0.05e6 },
  RUS: { name: 'Russischer Superpokal', termin: '2026-07-18', ort: 'Neutraler Platz in Russland', geld: 0.2e6 },
  ISR: { name: 'Israelischer Superpokal', termin: '2026-07-16', ort: 'Neutraler Platz in Israel', geld: 0.05e6 },
  MLT: { name: 'Maltesischer Superpokal', termin: '2026-09-07', ort: 'Nationalstadion, Ta’ Qali', geld: 0.01e6 },
  ALB: { name: 'Albanischer Superpokal', termin: '2026-12-27', ort: 'Neutraler Platz in Albanien', geld: 0.02e6 },
  KVX: { name: 'Kosovarischer Superpokal', termin: '2027-01-24', ort: 'Neutraler Platz im Kosovo', geld: 0.02e6 },
  ARM: { name: 'Armenischer Superpokal', termin: '2027-03-11', ort: 'Neutraler Platz in Armenien', geld: 0.02e6 },
  KAZ: { name: 'Kasachischer Superpokal', termin: '2027-02-27', ort: 'Neutraler Platz in Kasachstan', geld: 0.02e6 },
  FRO: { name: 'Färöischer Superpokal', termin: '2027-02-27', ort: 'Neutraler Platz auf den Färöern', geld: 0.01e6 },
  IRL: { name: 'President of Ireland’s Cup', termin: '2027-01-30', heim: 'meister', geld: 0.01e6 },
};
const kennung = (land: string) => `sup${land}`;
const landVon = (p: Pokal) => p.id.slice(3);
export const istSuperpokal = (p: Pick<Pokal, 'art'>) => p.art === 'super';
const termin = (x: Superpokal, saison: number) => x.fest?.[saison] ?? inSaison(x.termin, saison);
const ortVon = (x: Superpokal, saison: number) => x.orte ? x.orte[saison] ?? 'Neutraler Platz' : x.ort;

/** Teilnehmer der nächsten Superpokale. Muss am Saisonende laufen, solange Pokalsieger und Endspiele noch in der Spielwelt stehen. */
export function superteilnehmer(w: Welt, tabellen: Record<string, TabellenZeile[]>): Record<string, string[]> {
  const r: Record<string, string[]> = {}, pokal = (id: string) => w.pokale?.find(p => p.id === id)?.sieger;
  const cl = pokal('cl'), el = pokal('el'); if (cl && el && cl !== el) r[UEFA] = [cl, el];
  for (const l of w.ligen) {
    const x = SUPERPOKALE[l.land], t = tabellen[l.id]; if (l.stufe !== 1 || !x || !t) continue;
    const reihe = t.map(z => z.verein).filter(v => !w.vereine[v].hauptverein), sieger = pokal(`nat${l.land}`), finale = w.spiele.filter(s => s.liga === pokalLiga(`nat${l.land}`) && s.runde === 'Finale').at(-1), zweiter = sieger && finale ? (finale.h === sieger ? finale.a : finale.h) : undefined;
    const [meister, vize] = reihe; if (!meister || !vize) continue;
    if (x.finale && w.saison + 1 <= (x.vierBis ?? Infinity)) {
      const feld = [...new Set([meister, vize, sieger, zweiter, ...reihe].filter((v): v is string => !!v))].slice(0, 4); if (feld.length < 4) continue;
      r[l.land] = [feld[0], feld[3], feld[2], feld[1]]; // Meister gegen unterlegenen Finalisten, Pokalsieger gegen Vizemeister
    } else r[l.land] = [meister, sieger && sieger !== meister ? sieger : (x.finalist && zweiter) || vize];
  }
  return r;
}
interface Ansetzung { datum: string; h: string; a: string; ort?: string }
function lege(w: Welt, land: string, spiele: Ansetzung[], echt: boolean, finale?: string, ort?: string) {
  const x = SUPERPOKALE[land], vier = spiele.length > 1, p: Pokal = { id: kennung(land), name: x.name, art: 'super', land, runde: 1, teilnehmer: spiele.flatMap(s => [s.h, s.a]), ...(finale && { finale }), ...(ort && { ort }) };
  w.pokale!.push(p); spiele.forEach((s, i) => ansetzen(w, p, s, i, vier ? 'Halbfinale' : 'Finale', echt));
  for (const v of p.teilnehmer) buche(w.vereine[v], 'praemien', x.geld);
}
function ansetzen(w: Welt, p: Pokal, s: Ansetzung, i: number, runde: string, echt: boolean) {
  const x = SUPERPOKALE[landVon(p)], liga = pokalLiga(p.id), neutral = !x.heim || runde === 'Halbfinale' || p.runde > 1, ort = s.ort ?? p.ort;
  // Echte Ansetzungen bleiben stehen, solange am selben Tag kein anderes Spiel liegt.
  const datum = freierTermin(w, s.h, s.a, s.datum, undefined, 5, echt ? 1 : 2);
  const spiel: Spiel = { id: `${liga}-${w.saison}-${p.runde}-${i}`, liga, paar: `${p.runde}-${i}`, tag: 2, runde, datum, h: s.h, a: s.a, erg: null, ablauf: { entscheidung: true, verlaengerung: !!x.verlaengerung }, ...(neutral && { neutral: true, ...(ort && { ort }) }) };
  w.spiele.push(spiel);
  if (s.h === w.verein || s.a === w.verein) nachricht(w, `${p.name}: ${runde}`, `Am ${zeige(datum)} spielen wir gegen ${vereinsName(w, s.h === w.verein ? s.a : s.h)}${neutral ? ` (${ort ?? 'neutraler Platz'})` : s.h === w.verein ? ' zu Hause' : ' auswärts'} um den Superpokal.${x.verlaengerung ? '' : ' Bei Gleichstand nach 90 Minuten folgt sofort das Elfmeterschießen.'}`, false, 'Geschäftsstelle');
}
const sortiere = (w: Welt) => w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));

/** Erste Saison: echte Ansetzungen aus der Kaderdatei. Fehlt ein Verein in der Spielwelt, entfällt der Wettbewerb. */
export function ersteSuperpokale(w: Welt, d: Pick<Startdaten, 'superpokale'>) {
  w.pokale ??= [];
  for (const s of d.superpokale ?? []) if (SUPERPOKALE[s.land] && s.spiele.every(x => w.vereine[x.h] && w.vereine[x.a]) && (s.land === UEFA || w.ligen.some(l => l.land === s.land))) lege(w, s.land, s.spiele, true, s.finale, s.ort);
  sortiere(w);
}
/** Neue Saison, aufzurufen nach dem Auslosen der übrigen Pokale. */
export function neueSuperpokale(w: Welt, feld: Record<string, string[]>) {
  w.pokale ??= [];
  for (const [land, f] of Object.entries(feld)) {
    const x = SUPERPOKALE[land], datum = termin(x, w.saison), ort = ortVon(x, w.saison); if (f.some(v => !w.vereine[v])) continue;
    if (f.length === 4) lege(w, land, [{ datum, h: f[0], a: f[1] }, { datum: nach(datum, 1), h: f[2], a: f[3] }], false, nach(datum, x.finale!), ort);
    else lege(w, land, [x.heim === 'gegner' ? { datum, h: f[1], a: f[0] } : { datum, h: f[0], a: f[1] }], false, undefined, ort);
  }
  sortiere(w);
}
const nach = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

/** Prüft täglich, ob das Finale angesetzt oder der Sieger geehrt werden kann. */
export function planeSuperpokale(w: Welt) {
  for (const p of w.pokale ?? []) {
    if (!istSuperpokal(p) || p.sieger) continue; const l = w.spiele.filter(s => s.liga === pokalLiga(p.id) && s.paar?.startsWith(`${p.runde}-`)); if (!l.length || l.some(s => !s.erg)) continue;
    const sieger = l.map(s => siegerVon([s], 1)!);
    if (sieger.length > 1) { p.runde++; ansetzen(w, p, { datum: p.finale!, h: sieger[0], a: sieger[1] }, 0, 'Finale', true); sortiere(w); continue; }
    const v = p.sieger = sieger[0], wir = v === w.verein; buche(w.vereine[v], 'praemien', SUPERPOKALE[landVon(p)].geld * 0.5);
    if (wir || p.teilnehmer.includes(w.verein) || w.ligen.some(x => x.land === p.land && x.id === w.vereine[w.verein]?.liga) || p.land === UEFA) nachricht(w, wir ? `Wir gewinnen: ${p.name}!` : `${p.name}: ${vereinsName(w, v)} holt den Titel`, wir ? 'Ein weiterer Pokal steht in der Vitrine. Glückwunsch!' : `${vereinsName(w, v)} gewinnt das Finale.`, wir, wir ? 'Vorstand' : 'Geschäftsstelle');
  }
}
