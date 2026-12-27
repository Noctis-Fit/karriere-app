/**
 * Spielberechnung in Schritten von 20 Sekunden. In jedem Schritt versucht der ballführende Spieler eine Aktion (Pass, Steilpass,
 * Dribbling, Flanke, Schuss). Welche, hängt von Spielstil und Attributen ab. Über den Erfolg entscheiden die Teamstärke
 * und der direkte Vergleich mit dem Gegenspieler, zum Beispiel Tempo gegen Tempo beim Steilpass.
 * Live-Ansicht und Sofortberechnung nutzen dieselbe Funktion `schritt`, daher gelten dieselben Regeln.
 */
import { FORMATIONEN } from './formationen.ts';
import { abzug, staerke, staerkeAuf } from './staerke.ts';
import { besteElf, kader } from './aufstellung.ts';
import { trainerbonus } from './stab.ts';
import { STILE, stilId } from './stile.ts';
import type { Anweisung, Ereignis, EreignisArt, Pos, Spiel, Spieler, Taktik, TeamWerte, Verein, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

export interface Mann { id: string; platz: number; fit: number; seit: number; gelb: boolean; note: number }
export interface Team {
  verein: string; formation: string; ausrichtung: -1 | 0 | 1; pressing: -1 | 0 | 1;
  elf: Mann[]; bank: string[]; raus: string[]; wechsel: number; ki: boolean; anweisungen: Record<string, Anweisung>;
  k: Kraefte; /** Zuschlag auf die Mannschaftsteile für dieses Spiel (Saisonverlauf und Abstand zum Gegner) */ bonus?: number;
}
/** Stärken eines Teams je Mannschaftsteil. Flanken: 0 = links, 1 = Mitte, 2 = rechts (aus eigener Sicht). */
interface Kraefte { aufbau: number; mitte: number; angriff: [number, number, number]; abwehr: [number, number, number]; tw: Torwart; m: Record<string, Koennen> }
/** Werte des Torwarts bei normalen Schüssen, bei Flanken und allein gegen den Stürmer. */
interface Torwart { schuss: number; hoch: number; eins: number }
/** Was ein Spieler gerade abrufen kann: Attribute, gemindert durch Müdigkeit, fremde Position und schlechte Form. */
export interface Koennen { stil: string; pass: number; dribbling: number; tempo: number; schuss: number; kopf: number; flanke: number; zweikampf: number; stellung: number; ruhe: number }
/** Eine sichtbare Aktion. x und y sind der Zielort aus Sicht des Heimteams. `gegner` ist der Gegenspieler im Duell. */
export interface Zug {
  art: 'pass' | 'steil' | 'lang' | 'dribbling' | 'flanke' | 'schuss' | 'kopfball' | 'foul' | 'ecke';
  team: 0 | 1; von: string; an?: string; gegner?: string; ok: boolean; x: number; y: number; ausgang?: 'tor' | 'gehalten' | 'vorbei';
}
export interface Partie {
  /** Auf neutralem Platz gibt es keinen Heimvorteil. */ neutral?: boolean;
  /** Nur in Entscheidungsspielen: Tore beider Vereine aus dem Hinspiel. Bei Gleichstand gibt es Verlängerung. */ hin?: [number, number]; /** Bei Gleichstand folgt direkt das Elfmeterschießen. */ ohneVerlaengerung?: boolean; /** Letzter Schritt der Verlängerung */ ende3?: number;
  id: string; teams: [Team, Team]; schritt: number; ende1: number; ende2: number; pause: boolean; fertig: boolean;
  besitz: 0 | 1; zone: 0 | 1 | 2; seite: 0 | 1 | 2; halter: string | null; ballX: number; ballY: number; konter: boolean;
  /** Vorteil aus der letzten Aktion: 1 nach gewonnenem Dribbling, 2 nach Steilpass hinter die Abwehr */
  frei: 0 | 1 | 2; vorher: string | null; zug: Zug[];
  tore: [number, number]; hz: [number, number]; werte: [TeamWerte, TeamWerte]; ereignisse: Ereignis[]; zufall: number;
}
export const MAX_WECHSEL = 5;
/** In der Verlängerung ist ein sechster Wechsel erlaubt. */
export const maxWechsel = (p: Partie) => MAX_WECHSEL + (p.ende3 ? 1 : 0);
/** Tore aus dem Hinspiel aus Sicht der Vereine dieses Spiels. Null, wenn das Spiel unentschieden enden darf. */
export function hinspielTore(w: Welt, s: Spiel): [number, number] | null {
  if ((!s.paar && !s.liga.startsWith('rel-')) || s.tag !== 2 || s.vorteil) return null;
  const e = w.spiele.find(x => x.liga === s.liga && x.paar === s.paar && x.tag === 1)?.erg; return e ? [e[1], e[0]] : [0, 0];
}
const HEIMVORTEIL = 2.5;
/** Anteil des Stärkeunterschieds, den Außenseiter durch Einsatz und Favoriten durch Schonung ausgleichen. */
const AUSGLEICH = 0.45;
/** Jeder Verein erwischt bessere und schlechtere Halbserien, unabhängig vom Kader. */
const SCHWANKUNG = 1.8;
/** Zählt der ganze Kader, nicht die Elf. Eine schwache Aufstellung oder ein Loch in der Abwehr wird deshalb nicht ausgeglichen. */
const kaderstaerke = (w: Welt, v: string) => { const l = kader(w, v).map(staerke).sort((a, b) => b - a).slice(0, 14); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 50; };
const saisonverlauf = (w: Welt, verein: string) => new Zufall(streuwert(`${w.saat}/${w.saison}/${verein}/${w.datum.slice(5) < '07-01' ? 2 : 1}`)).normal() * SCHWANKUNG;
const leer = (): TeamWerte => ({ schuesse: 0, aufsTor: 0, xg: 0, besitz: 0, ecken: 0, fouls: 0 });
const sig = (x: number) => 1 / (1 + Math.exp(-x));

export function neuePartie(w: Welt, s: Spiel): Partie {
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s.id}`));
  const team = (id: string): Team => {
    const v = w.vereine[id], t = v.taktik;
    return {
      verein: id, formation: t.formation, ausrichtung: t.ausrichtung, pressing: t.pressing, ki: istKi(w, v), anweisungen: { ...t.anweisungen },
      elf: t.elf.flatMap((sid, platz) => sid ? [{ id: sid, platz, fit: w.spieler[sid].fit, seit: 0, gelb: false, note: 6.4 }] : []),
      bank: [...t.bank], raus: [], wechsel: 0, k: null as unknown as Kraefte,
    };
  };
  const hin = hinspielTore(w, s);
  const p: Partie = {
    id: s.id, ...(hin && { hin }), ...(s.ablauf?.verlaengerung === false && { ohneVerlaengerung: true }), ...(s.neutral && { neutral: true }), teams: [team(s.h), team(s.a)], schritt: 0, ende1: 135 + z.zahl(2, 10), ende2: 0, pause: false, fertig: false,
    besitz: z.chance(0.5) ? 0 : 1, zone: 0, seite: 1, halter: null, ballX: 0.5, ballY: 0.5, konter: false, frei: 0, vorher: null, zug: [],
    tore: [0, 0], hz: [0, 0], werte: [leer(), leer()], ereignisse: [], zufall: 0,
  };
  p.ende2 = p.ende1 + 135 + z.zahl(8, 22);
  p.zufall = z.s;
  const [x, y] = p.teams.map(t => kaderstaerke(w, t.verein)), ausgleich = (x - y) * AUSGLEICH / 2;
  p.teams.forEach((t, i) => { t.bonus = saisonverlauf(w, t.verein) + trainerbonus(w, w.vereine[t.verein]) + (i ? ausgleich : -ausgleich); t.k = kraefte(w, t); });
  melde(p, 'anstoss', null, `Anpfiff im ${w.vereine[s.h].stadion}.`);
  return p;
}
const istKi = (w: Welt, v: Verein) => w.modus !== 'trainer' || v.id !== w.verein;

export function minute(p: Partie): string {
  if (p.ende3 && p.schritt > p.ende2) { const n = Math.floor((p.schritt - p.ende2) / 3) + 1; return n > 30 ? `120+${n - 30}` : `${90 + n}`; }
  const erste = p.schritt <= p.ende1, m = Math.floor((erste ? p.schritt : p.schritt - p.ende1) / 3) + 1;
  return erste ? (m > 45 ? `45+${m - 45}` : `${m}`) : (m > 45 ? `90+${m - 45}` : `${m + 45}`);
}
function melde(p: Partie, art: EreignisArt, team: 0 | 1 | null, text: string, spieler?: string, vorlage?: string) {
  p.ereignisse.push({ min: minute(p), art, team, text, ...(spieler && { spieler }), ...(vorlage && { vorlage }) });
}

const TEIL: Record<Pos, { aufbau: number; mitte: number; angriff: number; abwehr: number }> = {
  TW: { aufbau: 0.5, mitte: 0, angriff: 0, abwehr: 0 }, IV: { aufbau: 1, mitte: 0.15, angriff: 0.05, abwehr: 1.3 },
  RV: { aufbau: 0.8, mitte: 0.4, angriff: 0.4, abwehr: 1 }, LV: { aufbau: 0.8, mitte: 0.4, angriff: 0.4, abwehr: 1 },
  DM: { aufbau: 0.8, mitte: 1, angriff: 0.2, abwehr: 0.8 }, ZM: { aufbau: 0.5, mitte: 1.2, angriff: 0.5, abwehr: 0.45 },
  OM: { aufbau: 0.1, mitte: 0.8, angriff: 1, abwehr: 0.15 }, RA: { aufbau: 0, mitte: 0.4, angriff: 1.1, abwehr: 0.2 },
  LA: { aufbau: 0, mitte: 0.4, angriff: 1.1, abwehr: 0.2 }, ST: { aufbau: 0, mitte: 0.15, angriff: 1.3, abwehr: 0.05 },
};
/** Normalbesetzung einer 4-2-3-1. Mehr Personal in einem Mannschaftsteil gibt Bonus, weniger gibt Abzug. */
const NORM = { aufbau: 5.8, mitte: 4.35, angriff: 1.55, abwehr: 1.95 };

export function wirksam(s: Spieler, pos: Pos, fit: number, anw?: Anweisung) {
  return staerkeAuf(s, pos) * (0.72 + 0.28 * Math.min(1, fit / 90)) + s.form * 0.3 + (s.zufrieden - 70) * 0.025 - (anw === 'schonen' ? 3 : 0);
}
export function kraefte(w: Welt, t: Team): Kraefte {
  const m: Record<string, Koennen> = {}, pl = FORMATIONEN[t.formation], su = { aufbau: 0, mitte: 0, aufbauG: 0, mitteG: 0 };
  const an = [0, 0, 0], anG = [0, 0, 0], ab = [0, 0, 0], abG = [0, 0, 0]; let tw: Torwart = { schuss: 15, hoch: 15, eins: 15 };
  for (const x of t.elf) {
    const { pos, y } = pl[x.platz], s = w.spieler[x.id], anw = t.anweisungen[x.id], v = wirksam(s, pos, x.fit, anw) + (t.bonus ?? 0);
    m[x.id] = koennen(s, pos, x.fit, anw, t.k?.m?.[x.id]?.stil ?? stilId(s));
    if (pos === 'TW') { const st = staerkeAuf(s, pos), a = s.attr; tw = { schuss: v + ((a[23] + a[24]) / 2 - st) * 0.7, hoch: v + ((a[25] * 0.6 + a[23] * 0.4) - st) * 0.8, eins: v + ((a[27] + a[23]) / 2 - st) * 0.8 }; }
    const g = TEIL[pos], offensiv = anw === 'offensiver' ? 1.3 : anw === 'defensiver' ? 0.65 : 1, defensiv = anw === 'offensiver' ? 0.7 : anw === 'defensiver' ? 1.3 : anw === 'härter' ? 1.12 : 1;
    su.aufbau += v * g.aufbau; su.aufbauG += g.aufbau; su.mitte += v * g.mitte; su.mitteG += g.mitte;
    for (const c of [0, 1, 2]) {
      const naehe = Math.max(0, 1 - Math.abs(y - [0.12, 0.5, 0.88][c]) * 1.7);
      an[c] += v * g.angriff * naehe * offensiv; anG[c] += g.angriff * naehe * offensiv;
      ab[c] += v * g.abwehr * naehe * defensiv; abG[c] += g.abwehr * naehe * defensiv;
    }
  }
  const mittel = (x: number, g: number, norm: number, hebel: number) => (g > 0 ? x / g : 30) + (g - norm) * hebel;
  const a = t.ausrichtung;
  return {
    aufbau: mittel(su.aufbau, su.aufbauG, NORM.aufbau, 1), mitte: mittel(su.mitte, su.mitteG, NORM.mitte, 3),
    angriff: [0, 1, 2].map(c => mittel(an[c], anG[c], NORM.angriff * (c === 1 ? 1.25 : 0.8), 3) + a * 8.5) as [number, number, number],
    abwehr: [0, 1, 2].map(c => mittel(ab[c], abG[c], NORM.abwehr * (c === 1 ? 1.35 : 0.65), 3) - a * 7.5) as [number, number, number],
    tw, m,
  };
}
function koennen(s: Spieler, pos: Pos, fit: number, anw: Anweisung | undefined, stil: string): Koennen {
  const a = s.attr, f = 0.72 + 0.28 * Math.min(1, fit / 90), plus = s.form * 0.3 + (s.zufrieden - 70) * 0.025 - (anw === 'schonen' ? 3 : 0) - abzug(s.pos, pos) * 0.5;
  const w = (x: number) => Math.round((x * f + plus) * 10) / 10;
  return {
    stil, pass: w(a[2] * 0.55 + a[18] * 0.2 + a[6] * 0.1 + a[16] * 0.15), dribbling: w(a[1] * 0.55 + a[0] * 0.2 + a[12] * 0.25),
    // Müde Beine kosten vor allem Tempo.
    tempo: w((a[8] * 0.6 + a[9] * 0.4) * (0.85 + 0.15 * Math.min(1, fit / 85))), schuss: w(a[4] * 0.75 + a[22] * 0.25),
    kopf: w(a[5] * 0.55 + a[13] * 0.25 + a[11] * 0.2 + ((s.cm ?? 183) - 183) * 0.3), flanke: w(a[3] * 0.8 + a[2] * 0.2),
    zweikampf: w(a[7] * 0.6 + a[11] * 0.2 + a[20] * 0.2) + (anw === 'härter' ? 3 : 0), stellung: w(a[15] * 0.5 + a[14] * 0.25 + a[17] * 0.25), ruhe: w(a[6] * 0.6 + a[0] * 0.2 + a[11] * 0.2),
  };
}
/** Ergänzt laufende Spiele aus älteren App-Versionen um neue Angaben. */
export function passePartieAn(w: Welt, p: Partie | null): Partie | null {
  if (p) { p.zug ??= []; p.frei ??= 0; p.vorher ??= null; for (const t of p.teams) if (!t.k?.m) t.k = kraefte(w, t); }
  return p;
}

const mann = (t: Team, id: string) => t.elf.find(m => m.id === id);
function waehle(w: Welt, t: Team, z: Zufall, g: (pos: Pos, s: Spieler, y: number) => number, ausser?: string) {
  const pl = FORMATIONEN[t.formation], l = t.elf.filter(m => m.id !== ausser);
  return w.spieler[z.gewichtet(l, m => g(pl[m.platz].pos, w.spieler[m.id], pl[m.platz].y)).id];
}
/** Wer den Ball in Mittelfeld und Angriff bekommt. */
const ANSPIEL: [Record<Pos, number>, Record<Pos, number>] = [
  { TW: 0, IV: 0.2, RV: 0.9, LV: 0.9, DM: 1.3, ZM: 1.5, OM: 1, RA: 0.7, LA: 0.7, ST: 0.3 }, { TW: 0, IV: 0.02, RV: 0.55, LV: 0.55, DM: 0.12, ZM: 0.6, OM: 1.4, RA: 1.4, LA: 1.4, ST: 1.4 },
];
const AUFBAU: Record<Pos, number> = { TW: 0.5, IV: 1.4, RV: 0.9, LV: 0.9, DM: 1.1, ZM: 0.4, OM: 0, RA: 0, LA: 0, ST: 0 };
/** Mittlerer Vorsprung des Angreifers je Aktion. Wird abgezogen, damit normale Duelle ausgeglichen sind. */
const ABSTAND = { aufbau: 6, pass: 0, steil: 0, dribbling: -4, dribblingVorn: 0, flanke: 0, passVorn: -3, fern: 0 };
const hoch3 = (x: number) => { const q = x / 72; return q * q * q; };
const SCHUETZE: Record<Pos, number> = { TW: 0, IV: 0.25, RV: 0.25, LV: 0.25, DM: 0.4, ZM: 0.8, OM: 1.7, RA: 2, LA: 2, ST: 3.8 };
const FOUL: Record<Pos, number> = { TW: 0.05, IV: 1.4, RV: 1.1, LV: 1.1, DM: 1.6, ZM: 1.1, OM: 0.6, RA: 0.6, LA: 0.6, ST: 0.7 };

/** Ort eines Spielers für Zweikämpfe: Grundposition, im Ballbesitz weiter vorn. Aus Sicht des eigenen Teams. */
function gegenspieler(w: Welt, p: Partie, z: Zufall, x: number, y: number): string {
  const t = p.teams[1 - p.besitz], pl = FORMATIONEN[t.formation];
  // Der Ort des Balls, gespiegelt in die Sicht des verteidigenden Teams.
  return z.gewichtet(t.elf, m => { const q = pl[m.platz]; if (q.pos === 'TW') return 0.0001; const dx = q.x - (1 - x) * 0.85, dy = (q.y - (1 - y)) * 0.8; const e = 0.012 + dx * dx + dy * dy; return 1 / (e * Math.sqrt(e)); }).id;
}
const nummer = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Führt einen Schritt aus. Gibt false zurück, sobald das Spiel beendet ist. */
export function schritt(w: Welt, p: Partie): boolean {
  if (p.fertig) return false;
  p.zug = [];
  if (p.pause) { p.pause = false; p.besitz = p.besitz ? 0 : 1; p.zone = 0; p.ballX = p.ballY = 0.5; p.halter = null; p.frei = 0; }
  const z = new Zufall(p.zufall); p.schritt++;
  const b = p.besitz, g = (1 - b) as 0 | 1, ich = p.teams[b], er = p.teams[g], pl = FORMATIONEN[ich.formation];
  p.werte[b].besitz++;
  if (p.schritt % 3 === 0) minuteVorbei(w, p, z);
  // Wer führt, verwaltet den Vorsprung. Wer zurückliegt, geht mehr Risiko ein.
  const stand = nummer(p.tore[b] - p.tore[g], -2, 2), heim = (p.neutral ? 0 : b === 0 ? HEIMVORTEIL : -HEIMVORTEIL) - stand * 4;
  // Angaben zum Ort gelten hier aus Sicht des angreifenden Teams und werden für die Ansicht umgerechnet.
  const ort = (x: number, y: number) => { p.ballX = b === 0 ? x : 1 - x; p.ballY = b === 0 ? y : 1 - y; };
  const zug = (art: Zug['art'], ok: boolean, von: string, x: number, y: number, mehr: Partial<Zug> = {}) => { ort(x, y); p.zug.push({ art, team: b, von, ok, x: p.ballX, y: p.ballY, ...mehr }); };
  const bekommt = (id: string) => { p.vorher = p.halter; p.halter = id; };
  const verliere = (zone: 0 | 1 | 2, konter: boolean, an: string) => { p.besitz = g; p.zone = zone; p.konter = konter; p.frei = 0; p.vorher = null; p.halter = an; };
  const waehleMann = (f: (pos: Pos, k: Koennen, y: number) => number, ausser?: string | null) => { const l = ich.elf.length > 1 ? ich.elf.filter(m => m.id !== ausser) : ich.elf; return z.gewichtet(l, m => f(pl[m.platz].pos, ich.k.m[m.id], pl[m.platz].y)).id; };
  const yVon = (id: string) => { const q = pl[mann(ich, id)!.platz]; return nummer(q.y + (STILE[ich.k.m[id].stil].innen ?? 0) * Math.sign(0.5 - q.y) + (z.next() - 0.5) * 0.14, 0.05, 0.95); };

  if (!p.halter || !mann(ich, p.halter)) p.halter = waehleMann(pos => p.zone === 0 ? AUFBAU[pos] : ANSPIEL[p.zone === 1 ? 0 : 1][pos]);
  const h = p.halter, k = ich.k.m[h], neigung = STILE[k.stil].neigung, bx = b === 0 ? p.ballX : 1 - p.ballX, by = b === 0 ? p.ballY : 1 - p.ballY;
  if (z.chance(0.075)) foul(w, p, z, g);
  else if (p.zone === 0) {
    // Hohes Pressing stört den Aufbau, öffnet aber Räume, wenn es überspielt wird.
    const d = gegenspieler(w, p, z, bx, by), e = er.k.m[d], lang = z.chance(nummer(0.1 * (neigung.lang ?? 1) + er.pressing * 0.06, 0.02, 0.4));
    const an = waehleMann((pos, q, y) => ANSPIEL[lang ? 1 : 0][pos] * (lang ? hoch3(q.kopf) : 1) * (1.2 - Math.abs(y - by)), h);
    const duell = lang ? (k.pass + ich.k.m[an].kopf) / 2 - (e.kopf + e.stellung) / 2 + 2 : (k.pass + k.ruhe) / 2 - (e.zweikampf + e.tempo) / 2 * (er.pressing > 0 ? 1.03 : 1) - ABSTAND.aufbau;
    const q = sig(1.05 + (ich.k.aufbau - er.k.mitte + heim * 1.8 + duell * 0.5) / 125 - er.pressing * 0.24 - (lang ? 0.45 : 0));
    const x = (lang ? 0.64 : 0.47) + (z.next() - 0.5) * 0.14, y = yVon(an);
    if (z.chance(q)) { zug(lang ? 'lang' : 'pass', true, h, x, y, { an }); p.zone = 1; p.frei = 0; p.konter = er.pressing > 0 && z.chance(0.08) || lang && z.chance(0.3); bekommt(an); }
    else { zug(lang ? 'lang' : 'pass', false, h, lang ? x : 0.36 + z.next() * 0.1, y, { an, gegner: d }); verliere(er.pressing > 0 && z.chance(0.14) ? 2 : 1, er.pressing > 0, d); }
  } else if (p.zone === 1) {
    const art = z.gewichtet(['pass', 'steil', 'dribbling'] as const, a => a === 'pass' ? neigung.pass ?? 1 : a === 'steil' ? 0.3 * (neigung.steil ?? 1) * hoch3(k.pass) : 0.3 * (neigung.dribbling ?? 1) * hoch3(k.dribbling));
    // Angriffe laufen öfter über die Seite, auf der die Abwehr des Gegners schwächer ist.
    p.seite = z.gewichtet([0, 1, 2] as const, c => (c === 1 ? 2 : 1) * Math.exp((ich.k.angriff[c] - er.k.abwehr[2 - c]) / 15)); const zy = [0.12, 0.5, 0.88][p.seite];
    const an = art === 'dribbling' ? h : waehleMann((pos, q, y) => ANSPIEL[1][pos] * Math.max(0.08, 1 - Math.abs(y - zy) * 1.7) * (art === 'steil' ? hoch3(q.tempo) ** 1.5 * (STILE[q.stil].tiefe ?? 1) : 1), h);
    const y = art === 'dribbling' ? nummer(by + (z.next() - 0.5) * 0.25, 0.06, 0.94) : yVon(an), d = gegenspieler(w, p, z, art === 'steil' ? 0.75 : 0.62, y), e = er.k.m[d];
    if (art === 'dribbling') p.seite = y < 0.32 ? 0 : y > 0.68 ? 2 : 1;
    const duell = art === 'pass' ? k.pass - e.stellung - ABSTAND.pass : art === 'steil' ? k.pass * 0.45 + ich.k.m[an].tempo * 0.55 - e.tempo * 0.55 - e.stellung * 0.45 - ABSTAND.steil
      : k.dribbling * 0.55 + k.tempo * 0.45 - e.zweikampf * 0.55 - e.tempo * 0.45 - ABSTAND.dribbling;
    const q = sig(-0.12 + (ich.k.mitte - er.k.mitte + heim * 1.9 + duell * (art === 'pass' ? 0.6 : 2)) / 118 + (p.konter ? 0.55 : 0) + (art === 'steil' ? -0.6 : art === 'dribbling' ? -0.1 : 0.05));
    const x = (art === 'steil' ? 0.82 : 0.73) + (z.next() - 0.5) * 0.1;
    if (z.chance(q)) { zug(art, true, h, x, y, { an, gegner: d }); p.zone = 2; p.frei = art === 'steil' ? 2 : art === 'dribbling' ? 1 : 0; if (art !== 'dribbling') bekommt(an); }
    else if (z.chance(0.45)) {
      // Kein Durchkommen: zurück in den Aufbau.
      const hinten = waehleMann((pos, _, y2) => AUFBAU[pos] * (1.2 - Math.abs(y2 - by)), h); zug('pass', true, h, 0.3 + z.next() * 0.08, yVon(hinten), { an: hinten }); p.zone = 0; p.konter = false; p.frei = 0; bekommt(hinten);
    } else { mann(er, d)!.note += 0.03; zug(art, false, h, art === 'steil' ? 0.76 : 0.6, y, { an, gegner: d }); verliere(1, ich.ausrichtung > 0 && z.chance(0.4), d); }
  } else {
    // Unsere linke Seite trifft auf die rechte Abwehrseite des Gegners.
    const aussen = p.seite !== 1, frei = p.frei, d = gegenspieler(w, p, z, aussen ? 0.76 : 0.86, by), e = er.k.m[d];
    const art = by < 0.03 || by > 0.97 ? 'flanke' : z.gewichtet(['pass', 'dribbling', 'flanke', 'fern'] as const, a => a === 'pass' ? 0.9 * (neigung.pass ?? 1) * hoch3(k.pass) : a === 'dribbling' ? (frei === 2 ? 2.2 : 0.6) * (neigung.dribbling ?? 1) * hoch3(Math.max(k.dribbling, frei === 2 ? k.tempo : 0))
      : a === 'flanke' ? (aussen ? 1.5 : 0) * (neigung.flanke ?? 1) * hoch3(k.flanke) : 0.42 * (neigung.fern ?? 1) * hoch3(k.schuss));
    const an = art === 'pass' || art === 'flanke' ? waehleMann((pos, q) => SCHUETZE[pos] * (STILE[q.stil].box ?? 1) * hoch3(art === 'flanke' ? q.kopf : q.schuss) ** 1.3, h) : h;
    const luft = art === 'flanke' ? er.k.m[gegenspieler(w, p, z, 0.93, 0.5)] : e;
    const duell = art === 'flanke' ? (k.flanke + ich.k.m[an].kopf) / 2 - (luft.kopf * 0.45 + luft.stellung * 0.2 + e.zweikampf * 0.35) - ABSTAND.flanke : art === 'pass' ? k.pass - (e.stellung + e.zweikampf) / 2 - ABSTAND.passVorn
      : art === 'dribbling' ? (k.dribbling + k.tempo) / 2 - (e.zweikampf + e.tempo) / 2 - ABSTAND.dribblingVorn : k.schuss - e.stellung - ABSTAND.fern;
    const kraft = (ich.k.angriff[p.seite] - er.k.abwehr[2 - p.seite]) * (aussen ? 1.4 : 0.4) + heim * 1.1 + duell * (art === 'dribbling' || aussen ? 0.68 : 0.48);
    if (z.chance(sig(-0.66 + kraft / 43 + (p.konter ? 0.4 : 0) + (frei === 2 ? 0.45 : frei ? 0.15 : 0)))) {
      const y = 0.5 + (by - 0.5) * (art === 'fern' ? 0.6 : 0.3) + (z.next() - 0.5) * 0.16, x = art === 'fern' ? 0.79 : art === 'flanke' ? 0.93 : 0.89;
      if (art === 'pass' || art === 'flanke') { zug(art, true, h, x, y, { an }); bekommt(an); } else if (art === 'dribbling') zug('dribbling', true, h, x, y, { an: h, gegner: d }); else ort(x, y);
      abschluss(w, p, z, kraft, art, frei);
    } else if (z.chance(0.3)) {
      const an2 = waehleMann((pos, _, y) => ANSPIEL[0][pos] * (1.2 - Math.abs(y - by)), h); zug('pass', true, h, 0.55, yVon(an2), { an: an2 }); p.zone = 1; p.konter = false; p.frei = 0; bekommt(an2);
    } else {
      mann(er, d)!.note += 0.03;
      const tw = art === 'flanke' && z.chance(0.35) ? er.elf.find(m => FORMATIONEN[er.formation][m.platz].pos === 'TW')?.id : undefined;
      zug(art === 'fern' ? 'pass' : art, false, h, art === 'flanke' ? 0.94 : 0.84, art === 'flanke' ? 0.42 + z.next() * 0.16 : by, { an: an === h ? undefined : an, gegner: tw ?? d }); verliere(0, z.chance(0.15 + Math.max(0, ich.ausrichtung) * 0.15), tw ?? d);
    }
  }
  p.zufall = z.s;
  if (p.schritt === p.ende1) { p.pause = true; p.hz = [...p.tore]; melde(p, 'halbzeit', null, `Halbzeit. Es steht ${p.tore[0]}:${p.tore[1]}.`); for (const t of [0, 1] as const) if (p.teams[t].ki) kiWechsel(w, p, t, z); p.zufall = z.s; }
  if (p.schritt === p.ende2 && p.hin && !p.ohneVerlaengerung && p.tore[0] + p.hin[0] === p.tore[1] + p.hin[1]) {
    melde(p, 'halbzeit', null, `Nach 90 Minuten steht es ${p.tore[0]}:${p.tore[1]}. Es gibt Verlängerung.`); p.ende3 = p.ende2 + 90 + z.zahl(1, 6); p.pause = true;
    for (const t of [0, 1] as const) if (p.teams[t].ki) kiWechsel(w, p, t, z);
    p.zufall = z.s;
  } else if (p.schritt >= (p.ende3 ?? p.ende2)) { p.fertig = true; melde(p, 'ende', null, `Abpfiff${p.ende3 ? ' nach Verlängerung' : ''}. Endstand ${p.tore[0]}:${p.tore[1]}.`); }
  return !p.fertig;
}

/** Der Ballhalter schließt ab. `art` ist die Aktion davor, `frei` = 2 heißt: allein auf dem Weg zum Tor. */
function abschluss(w: Welt, p: Partie, z: Zufall, kraft: number, art: 'pass' | 'dribbling' | 'flanke' | 'fern', frei: 0 | 1 | 2) {
  const b = p.besitz, g = (1 - b) as 0 | 1, ich = p.teams[b], er = p.teams[g], hoch = art === 'flanke', allein = frei === 2 && art === 'dribbling';
  const s = w.spieler[p.halter!], k = ich.k.m[s.id], v = p.vorher && p.vorher !== s.id && mann(ich, p.vorher) && z.chance(art === 'fern' ? 0.6 : 0.88) ? w.spieler[p.vorher] : null;
  const xg = nummer(Math.exp(-2.285 + kraft / 130 + z.normal() * 0.68 + (p.konter ? 0.25 : 0) + (allein ? 0.45 : art === 'fern' ? -0.85 : hoch ? -0.12 : 0.08)), 0.02, 0.62);
  // Abschlussstärke gegen den passenden Torwartwert.
  const tw = allein ? er.k.tw.eins : hoch ? er.k.tw.hoch : er.k.tw.schuss;
  const tor = xg * Math.exp(((hoch ? k.kopf : k.schuss) - 76) / 62 - (tw - 74) / 74);
  const we = p.werte[b]; we.schuesse++; we.xg += xg;
  const m = mann(ich, s.id)!, wer = `${s.name} (${w.vereine[ich.verein].name})`;
  const schuss = (ausgang: Zug['ausgang']) => { p.ballX = b === 0 ? 0.996 : 0.004; p.ballY = ausgang === 'vorbei' ? (z.chance(0.5) ? 0.4 : 0.6) + (z.next() - 0.5) * 0.06 : 0.455 + z.next() * 0.09; p.zug.push({ art: hoch ? 'kopfball' : 'schuss', team: b, von: s.id, ok: ausgang === 'tor', x: p.ballX, y: p.ballY, ausgang }); };
  p.konter = false; p.frei = 0; p.vorher = null; p.halter = null;
  if (z.chance(Math.min(0.85, tor))) {
    we.aufsTor++; p.tore[b]++; m.note += 1; if (v) mann(ich, v.id)!.note += 0.6;
    for (const x of er.elf) x.note -= FORMATIONEN[er.formation][x.platz].x < 0.3 ? 0.2 : 0.08;
    for (const x of ich.elf) x.note += 0.07;
    const wie = hoch ? z.aus(['köpft nach einer Flanke ein', 'trifft per Kopf']) : allein ? z.aus(['läuft der Abwehr davon und trifft', 'behält allein vor dem Torwart die Nerven']) : art === 'fern' ? z.aus(['trifft aus der Distanz', 'zieht von der Strafraumgrenze ab und trifft'])
      : art === 'dribbling' ? z.aus(['setzt sich im Dribbling durch und trifft', 'lässt seinen Gegenspieler stehen und schiebt ein']) : xg > 0.3 ? z.aus(['schiebt aus kurzer Distanz ein', 'muss nur noch vollenden']) : z.aus(['trifft mit einem platzierten Schuss', 'lässt dem Torwart keine Chance']);
    melde(p, 'tor', b, `Tor! ${wer} ${wie}.${v ? ` Vorlage: ${v.name}.` : ''} Neuer Stand ${p.tore[0]}:${p.tore[1]}.`, s.id, v?.id);
    schuss('tor'); p.besitz = g; p.zone = 1; p.ballX = p.ballY = 0.5; return;
  }
  const keeper = er.elf.find(x => FORMATIONEN[er.formation][x.platz].pos === 'TW'), gehalten = z.chance(0.36);
  if (gehalten) {
    we.aufsTor++; m.note += 0.05; if (keeper) keeper.note += 0.12 + xg * 0.6;
    if (xg > 0.12) melde(p, 'chance', b, `${wer} ${hoch ? 'köpft aufs Tor' : allein ? 'läuft allein aufs Tor zu' : 'prüft den Torwart'}${keeper ? `, doch ${w.spieler[keeper.id].name} hält` : ''}.`, s.id);
  } else { m.note -= xg * 0.5; if (xg > 0.17) melde(p, 'chance', b, hoch ? z.aus([`${wer} köpft knapp vorbei.`, `${wer} setzt den Kopfball über das Tor.`]) : z.aus([`${wer} vergibt eine große Chance.`, `${wer} schießt knapp vorbei.`, `${wer} trifft nur das Außennetz.`]), s.id); }
  schuss(gehalten ? 'gehalten' : 'vorbei');
  if (z.chance(0.38)) {
    we.ecken++; p.zone = 2; p.seite = 1; const x = b === 0 ? 0.995 : 0.005, y = z.chance(0.5) ? 0.01 : 0.99, l = ich.elf.filter(q => FORMATIONEN[ich.formation][q.platz].pos !== 'TW');
    const wer2 = z.gewichtet(l.length ? l : ich.elf, q => hoch3(ich.k.m[q.id].flanke) ** 3).id;
    p.zug.push({ art: 'ecke', team: b, von: wer2, ok: true, x, y });
    if (z.chance(0.6)) { p.besitz = g; p.zone = 0; p.halter = keeper?.id ?? null; } else { p.halter = wer2; p.seite = (b === 0 ? y : 1 - y) < 0.5 ? 0 : 2; }
    p.ballX = x; p.ballY = y;
  } else { p.besitz = g; p.zone = 0; p.halter = keeper?.id ?? null; }
}

/** `t` ist das Team, das foult. */
function foul(w: Welt, p: Partie, z: Zufall, t: 0 | 1) {
  const team = p.teams[t], s = waehle(w, team, z, (pos, x) => FOUL[pos] * (x.attr[20] / 65) * (team.anweisungen[x.id] === 'härter' ? 2 : 1));
  p.werte[t].fouls += 1; p.konter = false; const m = mann(team, s.id)!;
  if (p.halter) p.zug.push({ art: 'foul', team: p.besitz, von: p.halter, gegner: s.id, ok: true, x: p.ballX, y: p.ballY });
  if (z.chance(0.004)) return platzverweis(w, p, t, m, `Rote Karte für ${s.name} nach grobem Foulspiel.`);
  if (!z.chance((m.gelb ? 0.025 : 0.17) + Math.max(0, team.pressing) * 0.02)) return;
  if (m.gelb) return platzverweis(w, p, t, m, `Gelb-Rot für ${s.name}.`);
  m.gelb = true; m.note -= 0.2; melde(p, 'gelb', t, `Gelbe Karte für ${s.name} (${w.vereine[team.verein].name}).`, s.id);
}
function platzverweis(w: Welt, p: Partie, t: 0 | 1, m: Mann, text: string) {
  const team = p.teams[t]; m.note -= 1.5; melde(p, 'rot', t, text, m.id); entferne(team, m.id); team.k = kraefte(w, team);
}
function entferne(t: Team, id: string) { fertigeMaenner(t).push(mann(t, id)!); t.elf = t.elf.filter(m => m.id !== id); t.raus.push(id); }
/** Ausgewechselte Spieler mit ihrer Note, für die Statistik nach dem Spiel. */
export const fertigeMaenner = (t: Team & { fertige?: Mann[] }) => (t.fertige ??= []);

function bester(l: Spieler[], pos: Pos): Spieler | undefined {
  let b: Spieler | undefined, hoch = -Infinity; for (const s of l) { const x = staerkeAuf(s, pos); if (x > hoch) { hoch = x; b = s; } } return b;
}
function minuteVorbei(w: Welt, p: Partie, z: Zufall) {
  for (const i of [0, 1] as const) {
    const t = p.teams[i];
    for (const m of t.elf) {
      const s = w.spieler[m.id];
      m.fit = Math.max(20, m.fit - (0.52 - s.attr[10] / 330) * (1 + t.pressing * 0.16) * (t.anweisungen[m.id] === 'schonen' ? 0.6 : 1));
    }
    if (p.schritt % 15 === 0) t.k = kraefte(w, t);
    if (z.chance(0.0021 * (1 + t.pressing * 0.1))) {
      const m = z.gewichtet(t.elf, x => 1.6 - x.fit / 100), s = w.spieler[m.id];
      melde(p, 'verletzung', i, `${s.name} (${w.vereine[t.verein].name}) verletzt sich und kann nicht weiterspielen.`, s.id);
      const pos = FORMATIONEN[t.formation][m.platz].pos;
      const neu = t.wechsel < maxWechsel(p) && bester(t.bank.map(id => w.spieler[id]), pos);
      if (neu) wechsle(w, p, i, m.id, neu.id); else { entferne(t, m.id); t.k = kraefte(w, t); }
    }
    const min = p.schritt > p.ende1 ? 45 + (p.schritt - p.ende1) / 3 : 0;
    if (t.ki && min >= 58 && (min < 90 || !!p.ende3) && Math.floor(min) % 8 === 2) kiWechsel(w, p, i, z);
  }
}

/** Wechselt aus. Wirft einen Fehler mit verständlicher Begründung, wenn der Wechsel nicht erlaubt ist. */
export function wechsle(w: Welt, p: Partie, i: 0 | 1, raus: string, rein: string) {
  const t = p.teams[i], m = mann(t, raus);
  if (p.fertig) throw new Error('Das Spiel ist beendet.');
  if (!m) throw new Error('Dieser Spieler steht nicht auf dem Platz.');
  if (!t.bank.includes(rein)) throw new Error('Dieser Spieler sitzt nicht auf der Bank.');
  if (t.wechsel >= maxWechsel(p)) throw new Error(`Alle ${maxWechsel(p)} Wechsel sind aufgebraucht.`);
  const platz = m.platz; entferne(t, raus); t.wechsel++; t.bank = t.bank.filter(x => x !== rein);
  t.elf.push({ id: rein, platz, fit: w.spieler[rein].fit, seit: p.schritt, gelb: false, note: 6.4 }); t.k = kraefte(w, t);
  melde(p, 'wechsel', i, `Wechsel bei ${w.vereine[t.verein].name}: ${w.spieler[rein].name} kommt für ${w.spieler[raus].name}.`, rein);
}
function kiWechsel(w: Welt, p: Partie, i: 0 | 1, z: Zufall) {
  const t = p.teams[i], pl = FORMATIONEN[t.formation], diff = p.tore[i] - p.tore[1 - i], spaet = p.schritt > p.ende1 + 75;
  if (spaet) { const neu = diff < 0 ? 1 : diff > 0 && p.schritt > p.ende1 + 105 ? -1 : 0; if (neu !== t.ausrichtung) { t.ausrichtung = neu; t.k = kraefte(w, t); } }
  if (t.wechsel >= maxWechsel(p) || !t.bank.length) return;
  const feld = t.bank.map(id => w.spieler[id]).filter(s => s.pos !== 'TW');
  const kandidaten = t.elf.filter(m => pl[m.platz].pos !== 'TW').map(m => {
    const pos = pl[m.platz].pos, neu = bester(feld, pos);
    return neu ? { m, neu, plus: wirksam(neu, pos, neu.fit) - wirksam(w.spieler[m.id], pos, m.fit) + (m.gelb ? 1.5 : 0) } : null;
  }).filter(x => !!x).sort((a, b) => b.plus - a.plus);
  if (kandidaten[0] && kandidaten[0].plus > (spaet ? -6 : -1) && z.chance(0.85)) wechsle(w, p, i, kandidaten[0].m.id, kandidaten[0].neu.id);
}

/** Taktik während des Spiels ändern. Bei neuer Formation werden die Spieler passend umgestellt. */
export function aendereTaktik(w: Welt, p: Partie, i: 0 | 1, neu: Partial<Pick<Taktik, 'formation' | 'ausrichtung' | 'pressing' | 'anweisungen'>>) {
  if (p.fertig) throw new Error('Das Spiel ist beendet.');
  const t = p.teams[i];
  if (neu.formation && neu.formation !== t.formation) {
    if (!FORMATIONEN[neu.formation]) throw new Error('Unbekannte Formation.');
    const auf = t.elf.map(m => ({ ...w.spieler[m.id], fit: 100, form: 0, verletzt: null, sperre: 0 })), { elf } = besteElf(auf, neu.formation);
    t.formation = neu.formation;
    for (const m of t.elf) m.platz = elf.indexOf(m.id);
    melde(p, 'taktik', i, `${w.vereine[t.verein].name} stellt auf ${neu.formation} um.`);
  }
  if (neu.ausrichtung !== undefined) t.ausrichtung = neu.ausrichtung;
  if (neu.pressing !== undefined) t.pressing = neu.pressing;
  if (neu.anweisungen) t.anweisungen = neu.anweisungen;
  t.k = kraefte(w, t);
}
export function berechneKomplett(w: Welt, s: Spiel): Partie { const p = neuePartie(w, s); while (schritt(w, p)); return p; }
export const gespielteMinuten = (p: Partie, m: Mann, bis = p.schritt) => { const ende = p.ende3 ?? p.ende2, voll = p.ende3 ? 120 : 90; return Math.min(voll, Math.max(1, Math.round((bis - m.seit) / ende * voll))); };
