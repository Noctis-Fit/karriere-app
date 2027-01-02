/**
 * Spielberechnung in Schritten von 20 Sekunden. In jedem Schritt versucht der ballführende Spieler eine Aktion (Pass, Steilpass,
 * Dribbling, Flanke, Schuss). Welche, hängt von Spielstil und Attributen ab. Über den Erfolg entscheiden die Teamstärke
 * und der direkte Vergleich mit dem Gegenspieler, zum Beispiel Tempo gegen Tempo beim Steilpass.
 * Live-Ansicht und Sofortberechnung nutzen dieselbe Funktion `schritt`, daher gelten dieselben Regeln.
 */
import { beruhige, brisanz, MUTPUNKTE, nachChance, nachFoul, nachPlatzverweis, nachTreffer, stimmungsbild } from './emotion.ts';
import { fuehre, merkeChance, neueGrundlage, neuerCoach, wecke, type Bild, type Coach } from './gegnerki.ts';
import { kulisse, rueckhalt } from './fans.ts';
import { ablaufVon, type Ablauf } from './ablauf.ts';
import { beginne, bewerte, erfasse, vorSchritt, type Mitschrift } from './analyse.ts';
import { FORMATIONEN, formationsname } from './formationen.ts';
import { abzug, staerkeAuf } from './staerke.ts';
import { besteElf, kaderstaerke } from './aufstellung.ts';
import { formwert } from './form.ts';
import { DICHTE, trifft } from './belastung.ts';
import { chemiebonus } from './chemie.ts';
import { trainerbonus } from './stab.ts';
import { coacht } from './trainerteam.ts';
import type { Chancenergebnis } from './selbst.ts';
import { stilId } from './stile.ts';
import { wechselspiel, wirkung, type Wirkung } from './taktikwirkung.ts';
import { rolleAusIdee, eignung, SPIELERROLLEN, spielweise } from './rollen.ts';
import { NEUTRAL, setzeIdee, setzeVorgaben, TAKTIKEN, vorgabenVon } from './taktiken.ts';
import { spieleDerLiga } from './spielbuch.ts';
import { beginneSzenen, erfasseSzene, vorSzene } from './szenen.ts';
import type { Anweisung, Ereignis, EreignisArt, Pos, Schuetzen, Szenenmitschrift, Ansprache, Spiel, Spieler, Taktik, TeamWerte, Verein, Vorgaben, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

export interface Mann { id: string; platz: number; fit: number; seit: number; gelb: boolean; note: number; /** Erwartete Tore und Vorlagen in diesem Spiel */ xg?: number; xa?: number; /** Zuversicht (-1 bis 1) und Ärger (0 bis 1), siehe emotion.ts */ mut?: number; wut?: number }
export interface Team {
  verein: string; formation: string; ausrichtung: -1 | 0 | 1; pressing: -1 | 0 | 1;
  elf: Mann[]; bank: string[]; raus: string[]; wechsel: number; ki: boolean; anweisungen: Record<string, Anweisung>;
  /** Spielidee und die daraus folgenden, vollständigen Vorgaben */ stil?: string; vorgaben: Vorgaben; /** Rolle je Spieler */ rollen: Record<string, string>; schuetzen: Schuetzen;
  plan?: Taktik['plan']; /** Taktik vor der Umstellung in der Schlussphase */ vorher?: Pick<Team, 'stil' | 'vorgaben' | 'ausrichtung' | 'pressing'>; /** Für welchen Spielstand zuletzt umgestellt wurde */ lage?: -1 | 0 | 1;
  /** Nur Mannschaften, die der Computer führt */ coach?: Coach;
  k: Kraefte; /** Zuschlag auf die Mannschaftsteile für dieses Spiel (Saisonverlauf und Abstand zum Gegner) */ bonus?: number; /** Zuschlag je Spieler durch Ansprachen (kabine.ts) */ zuspruch?: Record<string, number>;
}
/** Stärken eines Teams je Mannschaftsteil. Flanken: 0 = links, 1 = Mitte, 2 = rechts (aus eigener Sicht). */
interface Kraefte { aufbau: number; mitte: number; angriff: [number, number, number]; abwehr: [number, number, number]; tw: Torwart; m: Record<string, Koennen>; /** Wirkung der taktischen Vorgaben */ w: Wirkung }
/** Werte des Torwarts bei normalen Schüssen, bei Flanken und allein gegen den Stürmer. */
interface Torwart { schuss: number; hoch: number; eins: number }
/** Was ein Spieler gerade abrufen kann: Attribute, gemindert durch Müdigkeit, fremde Position und schlechte Form. */
export interface Koennen { stil: string; /** Rolle auf der jetzigen Position und wie gut sie passt (-1 bis 1) */ rolle?: string; eignung: number; pass: number; dribbling: number; tempo: number; schuss: number; kopf: number; flanke: number; zweikampf: number; stellung: number; ruhe: number; kraft?: number }
/** Eine sichtbare Aktion. x und y sind der Zielort aus Sicht des Heimteams. `gegner` ist der Gegenspieler im Duell. */
export interface Zug {
  art: 'pass' | 'steil' | 'lang' | 'dribbling' | 'flanke' | 'schuss' | 'kopfball' | 'foul' | 'klaerung' | Standard | 'abseits' | 'gelb' | 'rot' | 'behandlung' | 'var';
  team: 0 | 1; von: string; an?: string; gegner?: string; ok: boolean; x: number; y: number; ausgang?: 'tor' | 'gehalten' | 'vorbei' | 'geblockt' | 'pfosten';
  /** Kurzer Pass in einer Ballstafette */ kurz?: boolean; /** Der Gegenspieler geht mit einer Grätsche in den Zweikampf */ graetsche?: boolean;
  /** Der Ball geht ins Seitenaus */ aus?: boolean; /** Schuss vom Elfmeterpunkt */ elfmeter?: boolean; /** Direkter Freistoß aufs Tor */ freistoss?: boolean;
  /** Der Treffer zählt nicht */ zurueck?: boolean; /** Güte der Chance */ xg?: number; /** Ort des Abschlusses, x und y sind das Ziel */ ab?: [number, number]; /** Anzeige beim VAR: was geprüft wird und die Entscheidung */ grund?: string; text?: string;
}
/** Ruhender Ball. `von` führt aus, x und y sind der Ort. `ball` ist der Schiedsrichterball. */
/** Bei einer Ecke steht in `gegner`, wer den Ball zuletzt berührt hat. */
export type Standard = 'ecke' | 'einwurf' | 'freistoss' | 'indirekt' | 'abstoss' | 'ball' | 'elfmeter';
export interface Elfmeterschiessen { schuetzen: [string[], string[]]; serie: [boolean[], boolean[]]; dran: 0 | 1 }
export interface Partie {
  /** Auf neutralem Platz gibt es keinen Heimvorteil. */ neutral?: boolean; /** Stärke des Heimvorteils durch die Fans, 1 ist normal */ rueckhalt?: number;
  /** Nur in Entscheidungsspielen: Tore beider Vereine aus dem Hinspiel. Bei Gleichstand gibt es Verlängerung. */ hin?: [number, number]; /** Letzter Schritt der ersten und zweiten Hälfte der Verlängerung */ halb3?: number; ende3?: number;
  regel?: Ablauf; /** Der nächste Schritt beginnt mit einem ruhenden Ball */ ruhe?: Standard | null;
  /** Unterbrechungen dieses Abschnitts in Sekunden und die angezeigte Nachspielzeit in Minuten */ ausfall?: number; nach?: number | null;
  elfer?: Elfmeterschiessen; /** Letzter Schritt vor dem Elfmeterschießen */ spielende?: number;
  /** So oft hat der Nutzer als Co-Trainer schon einen Rat gegeben */ rat?: number;
  id: string; teams: [Team, Team]; schritt: number; ende1: number; ende2: number; pause: boolean; fertig: boolean;
  besitz: 0 | 1; zone: 0 | 1 | 2; seite: 0 | 1 | 2; halter: string | null; ballX: number; ballY: number; konter: boolean;
  /** Vorteil aus der letzten Aktion: 1 nach gewonnenem Dribbling, 2 nach Steilpass hinter die Abwehr */
  frei: 0 | 1 | 2; vorher: string | null; zug: Zug[]; /** Der Gegner setzt nach dem Ballverlust sofort nach: Der nächste Schritt wird schwerer */ hetze?: number;
  tore: [number, number]; hz: [number, number]; werte: [TeamWerte, TeamWerte]; ereignisse: Ereignis[]; zufall: number;
  /** Woher die Chancen beider Teams bisher kamen, für die Trainer */ bild?: [Bild, Bild]; /** Wie sehr das Spiel aufgeladen ist, ohne Angabe normal */ hitze?: number; /** Jugendspiele: keine Meldungen über Gefühle */ stumm?: true; /** Über diese Spieler gab es schon eine Meldung */ launen?: string[];
  /** Ansprachen des Nutzers in diesem Spiel (kabine.ts) */ ansprachen?: Ansprache[];
  /** Kurz berechnet, ohne einzelne Aktionen */ kurz?: true;
  /** Vorgegebener Ausgang der nächsten eigenen Chance, vom Nutzer selbst gespielt (selbst.ts) */ fest?: Chancenergebnis;
  /** Mitschrift für die Spielanalyse, nur bei Spielen des Nutzers (analyse.ts) */ analyse?: Mitschrift; /** Wichtige Szenen zum erneuten Ansehen, nur bei Spielen des Nutzers (szenen.ts) */ szenen?: Szenenmitschrift;
}
export const MAX_WECHSEL = 5;
/** In der Verlängerung ist ein sechster Wechsel erlaubt. */
export const maxWechsel = (p: Partie) => MAX_WECHSEL + (p.ende3 ? 1 : 0);
/** Tore aus dem Hinspiel aus Sicht der Vereine dieses Spiels. Null, wenn das Spiel unentschieden enden darf. */
export function hinspielTore(w: Welt, s: Spiel): [number, number] | null {
  if (s.vorteil || !ablaufVon(w, s).entscheidung) return null;
  return hinspiel(w, s);
}
function hinspiel(w: Welt, s: Spiel): [number, number] {
  const e = spieleDerLiga(w.spiele, s.liga).find(x => x.paar === s.paar && x.tag === 1)?.erg; return e ? [e[1], e[0]] : [0, 0];
}
const HEIMVORTEIL = 2.5;
/**
 * Anteil des Stärkeunterschieds, den Außenseiter durch Einsatz und Favoriten durch Schonung ausgleichen. So gewählt, dass die Punkte einer
 * Bundesligasaison so weit auseinanderliegen wie in den echten Saisons 2023/24 bis 2025/26 (Streuung 16,7 Punkte, ohne den Meister 13,9).
 */
const AUSGLEICH = 0.35;
/** Jeder Verein erwischt bessere und schlechtere Halbserien, unabhängig vom Kader. */
const SCHWANKUNG = 1.8;
/** Zählt der ganze Kader, nicht die Elf. Eine schwache Aufstellung oder ein Loch in der Abwehr wird deshalb nicht ausgeglichen. */
const saisonverlauf = (w: Welt, verein: string) => new Zufall(streuwert(`${w.saat}/${w.saison}/${verein}/${w.datum.slice(5) < '07-01' ? 2 : 1}`)).normal() * SCHWANKUNG;
const leer = (): TeamWerte => ({ schuesse: 0, aufsTor: 0, xg: 0, besitz: 0, ecken: 0, fouls: 0, paesse: 0, angekommen: 0, graetschen: 0, geblockt: 0 });
const sig = (x: number) => 1 / (1 + Math.exp(-x));

export function neuePartie(w: Welt, s: Spiel): Partie {
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s.id}`));
  const team = (id: string): Team => {
    const v = w.vereine[id], t = v.taktik;
    return {
      verein: id, formation: t.formation, ausrichtung: t.ausrichtung, pressing: t.pressing, ki: istKi(w, v), anweisungen: { ...t.anweisungen }, ...(t.stil && { stil: t.stil }), vorgaben: vorgabenVon(t), rollen: { ...t.rollen }, schuetzen: { ...t.schuetzen }, ...(t.plan && !istKi(w, v) && { plan: { ...t.plan } }),
      elf: t.elf.flatMap((sid, platz) => sid ? [{ id: sid, platz, fit: w.spieler[sid].fit, seit: 0, gelb: false, note: 6.4 }] : []),
      bank: [...t.bank], raus: [], wechsel: 0, k: null as unknown as Kraefte,
    };
  };
  const regel = ablaufVon(w, s), hin = regel.entscheidung && hinspiel(w, s);
  const p: Partie = {
    id: s.id, ...(hin && { hin }), ...(s.neutral ? { neutral: true } : { rueckhalt: rueckhalt(w, s) }), ...(brisanz(s) > 1 && { hitze: brisanz(s) }), ...(s.ohneReporter && { stumm: true as const }), teams: [team(s.h), team(s.a)], schritt: 0, ende1: 141, ende2: 291, regel, ruhe: null, ausfall: 0, pause: false, fertig: false,
    besitz: z.chance(0.5) ? 0 : 1, zone: 0, seite: 1, halter: null, ballX: 0.5, ballY: 0.5, konter: false, frei: 0, vorher: null, zug: [],
    tore: [0, 0], hz: [0, 0], werte: [leer(), leer()], ereignisse: [], zufall: 0,
  };
  p.zufall = z.s; if (!s.ohneReporter && w.verein && (s.h === w.verein || s.a === w.verein)) p.analyse = beginne(); if (w.verein && (s.h === w.verein || s.a === w.verein)) p.szenen = beginneSzenen();
  const [x, y] = p.teams.map(t => kaderstaerke(w, t.verein, 50)), ausgleich = (x - y) * AUSGLEICH / 2;
  p.teams.forEach((t, i) => { t.bonus = saisonverlauf(w, t.verein) + trainerbonus(w, w.vereine[t.verein]) + chemiebonus(w, t.verein, w.vereine[t.verein].taktik) + (i ? ausgleich : -ausgleich); t.k = kraefte(w, t); if (t.ki) t.coach = neuerCoach(w, t, (i ? y - x : x - y) + (p.neutral ? 0 : i ? -HEIMVORTEIL : HEIMVORTEIL)); });
  melde(p, 'anstoss', null, `Anpfiff im ${w.vereine[s.h].stadion}.${kulisse(w, s)}`);
  return p;
}
const istKi = (w: Welt, v: Verein) => v.id !== w.verein || !coacht(w);

export function minute(p: Partie): string {
  if (p.elfer) return p.ende3 ? '120' : '90';
  if (p.ende3 && p.schritt > p.ende2) {
    const zweite = p.schritt > (p.halb3 ?? Infinity), n = Math.floor((p.schritt - (zweite ? p.halb3! : p.ende2)) / 3) + 1, basis = zweite ? 105 : 90, lang = p.halb3 ? 15 : 30;
    return n > lang ? `${basis + lang}+${n - lang}` : `${basis + n}`;
  }
  const erste = p.schritt <= p.ende1, m = Math.floor((erste ? p.schritt : p.schritt - p.ende1) / 3) + 1;
  return erste ? (m > 45 ? `45+${m - 45}` : `${m}`) : (m > 45 ? `90+${m - 45}` : `${m + 45}`);
}
function melde(p: Partie, art: EreignisArt, team: 0 | 1 | null, text: string, spieler?: string, vorlage?: string, mehr?: Partial<Ereignis>) {
  p.ereignisse.push({ min: minute(p), art, team, text, ...(spieler && { spieler }), ...(vorlage && { vorlage }), ...mehr });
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

/**
 * Was von der Leistung übrig ist. Bis etwa zwei Drittel der Kraft lässt ein Spieler nur langsam nach, danach bricht er ein.
 * Ein Spieler mit wenig Ausdauer fällt deshalb in der Schlussphase deutlich ab, ein frischer Einwechselspieler hilft sofort.
 */
export const frische = (fit: number) => 0.72 + 0.28 * Math.min(1, fit / 90) - Math.max(0, 66 - fit) * 0.0045;
/** Laufarbeit je Position: Sechser, Achter und Außen laufen am meisten, Innenverteidiger weniger, der Torwart kaum. Gewählt, im Mittel der Elf wie bisher. */
export const LAUFARBEIT: Record<Pos, number> = { TW: 0.35, IV: 0.95, RV: 1.12, LV: 1.12, DM: 1.1, ZM: 1.15, OM: 1.07, RA: 1.12, LA: 1.12, ST: 1 };
export function wirksam(s: Spieler, pos: Pos, fit: number, anw?: Anweisung, mut = 0) {
  return staerkeAuf(s, pos) * frische(fit) + mut * MUTPUNKTE + formwert(s) + (s.zufrieden - 70) * 0.025 - (anw === 'schonen' ? 3 : 0);
}
export function kraefte(w: Welt, t: Team): Kraefte {
  const m: Record<string, Koennen> = {}, pl = FORMATIONEN[t.formation], su = { aufbau: 0, mitte: 0, aufbauG: 0, mitteG: 0 };
  const an = [0, 0, 0], anG = [0, 0, 0], ab = [0, 0, 0], abG = [0, 0, 0]; let tw: Torwart = { schuss: 15, hoch: 15, eins: 15 };
  for (const x of t.elf) {
    const { pos, y } = pl[x.platz], s = w.spieler[x.id], anw = t.anweisungen[x.id], v = wirksam(s, pos, x.fit, anw, x.mut) + (t.bonus ?? 0) + (t.zuspruch?.[x.id] ?? 0);
    m[x.id] = koennen(s, pos, x, anw, t.k?.m?.[x.id]?.stil ?? stilId(s), t);
    if (pos === 'TW') { const st = staerkeAuf(s, pos), a = s.attr; tw = { schuss: v + ((a[23] + a[24]) / 2 - st) * 0.7, hoch: v + ((a[25] * 0.6 + a[23] * 0.4) - st) * 0.8, eins: v + ((a[27] + a[23]) / 2 - st) * 0.8 }; }
    const g = TEIL[pos], sw = spielweise(m[x.id]), offensiv = (anw === 'offensiver' ? 1.3 : anw === 'defensiver' ? 0.65 : 1) * sw.vorn, defensiv = (anw === 'offensiver' ? 0.7 : anw === 'defensiver' ? 1.3 : anw === 'härter' ? 1.12 : 1) * sw.hinten;
    su.aufbau += v * g.aufbau; su.aufbauG += g.aufbau; su.mitte += v * g.mitte; su.mitteG += g.mitte;
    for (const c of [0, 1, 2]) {
      const naehe = Math.max(0, 1 - Math.abs(y - [0.12, 0.5, 0.88][c]) * 1.7);
      an[c] += v * g.angriff * naehe * offensiv; anG[c] += g.angriff * naehe * offensiv;
      ab[c] += v * g.abwehr * naehe * defensiv; abG[c] += g.abwehr * naehe * defensiv;
    }
  }
  const mittel = (x: number, g: number, norm: number, hebel: number) => (g > 0 ? x / g : 30) + (g - norm) * hebel;
  const a = t.ausrichtung, wi = wirkung(t.elf.map(x => ({ s: w.spieler[x.id], pos: pl[x.platz].pos, fit: x.fit })), { ...NEUTRAL, ...t.vorgaben, pressing: t.pressing ?? 0 }), n = wi.netto;
  return {
    aufbau: mittel(su.aufbau, su.aufbauG, NORM.aufbau, 1) + n, mitte: mittel(su.mitte, su.mitteG, NORM.mitte, 3) + n,
    angriff: [0, 1, 2].map(c => mittel(an[c], anG[c], NORM.angriff * (c === 1 ? 1.25 : 0.8), 3) + a * 8.5 + n) as [number, number, number],
    abwehr: [0, 1, 2].map(c => mittel(ab[c], abG[c], NORM.abwehr * (c === 1 ? 1.35 : 0.65), 3) - a * 9 + n) as [number, number, number],
    tw, m, w: wi,
  };
}
function koennen(s: Spieler, pos: Pos, { fit, mut = 0, wut = 0 }: Mann, anw: Anweisung | undefined, stil: string, t: Team): Koennen {
  const gewollt = t.rollen?.[s.id], rolle = gewollt && SPIELERROLLEN[gewollt]?.pos.includes(pos) ? gewollt : rolleAusIdee(s, t.stil, pos, stil), passt = rolle ? eignung(s, rolle, pos, stil) : 0;
  const a = s.attr, f = frische(fit), plus = mut * MUTPUNKTE + formwert(s) + (s.zufrieden - 70) * 0.025 - (anw === 'schonen' ? 3 : 0) - abzug(s.pos, pos) * 0.5 + passt * 2 + (t.zuspruch?.[s.id] ?? 0);
  const w = (x: number) => Math.round((x * f + plus) * 10) / 10;
  return {
    stil, ...(rolle && { rolle }), eignung: Math.round(passt * 100) / 100, pass: w(a[2] * 0.55 + a[18] * 0.2 + a[6] * 0.1 + a[16] * 0.15) - wut * 3, dribbling: w(a[1] * 0.55 + a[0] * 0.2 + a[12] * 0.25),
    // Müde Beine kosten vor allem Tempo.
    tempo: w((a[8] * 0.6 + a[9] * 0.4) * (0.85 + 0.15 * Math.min(1, fit / 85))), schuss: w(a[4] * 0.75 + a[22] * 0.25),
    kopf: w(a[5] * 0.55 + a[13] * 0.25 + a[11] * 0.2 + ((s.cm ?? 183) - 183) * 0.3), flanke: w(a[3] * 0.8 + a[2] * 0.2),
    zweikampf: w(a[7] * 0.6 + a[11] * 0.2 + a[20] * 0.2) + (anw === 'härter' ? 3 : 0) + wut * 2, stellung: w(a[15] * 0.5 + a[14] * 0.25 + a[17] * 0.25), ruhe: w(a[6] * 0.6 + a[0] * 0.2 + a[11] * 0.2) - wut * 3, kraft: w(a[11]),
  };
}
/** Rechnet die Stärken nach einer Ansprache neu. */
export const erneuereKraefte = (w: Welt, t: Team) => { t.k = kraefte(w, t); };
/** Ergänzt laufende Spiele aus älteren App-Versionen um neue Angaben. */
export function passePartieAn(w: Welt, p: Partie | null): Partie | null {
  if (p) { p.zug ??= []; p.frei ??= 0; p.vorher ??= null; for (const t of p.teams) { if (!t.vorgaben) { const v = w.vereine[t.verein]?.taktik; t.stil = v?.stil; t.vorgaben = vorgabenVon(v ?? {}); t.rollen = { ...v?.rollen }; t.schuetzen = { ...v?.schuetzen }; t.k = kraefte(w, t); } else if (!t.k?.m || !t.k.w) t.k = kraefte(w, t); if (t.ki && !t.coach) { t.coach = neuerCoach(w, t, 0); delete t.plan; delete t.vorher; } } const s = p.regel ? null : w.spiele.find(x => x.id === p.id); if (s) p.regel = ablaufVon(w, s); }
  return p;
}

/** Zählt einen Wert der Spielstatistik hoch. In Spielen aus älteren Versionen kann er noch fehlen. */
const zaehle = (x: TeamWerte, k: 'paesse' | 'angekommen' | 'graetschen' | 'geblockt', n = 1) => { x[k] = (x[k] ?? 0) + n; };
const mann = (t: Team, id: string) => t.elf.find(m => m.id === id);
function waehle(w: Welt, t: Team, z: Zufall, g: (pos: Pos, s: Spieler, y: number, x: number) => number, ausser?: string) {
  const pl = FORMATIONEN[t.formation], l = t.elf.filter(m => m.id !== ausser);
  return w.spieler[z.gewichtet(l, m => g(pl[m.platz].pos, w.spieler[m.id], pl[m.platz].y, pl[m.platz].x)).id];
}
/** Wer den Ball in Mittelfeld und Angriff bekommt. */
const ANSPIEL: [Record<Pos, number>, Record<Pos, number>] = [
  { TW: 0, IV: 0.2, RV: 0.9, LV: 0.9, DM: 1.3, ZM: 1.5, OM: 1, RA: 0.7, LA: 0.7, ST: 0.3 }, { TW: 0, IV: 0.02, RV: 0.55, LV: 0.55, DM: 0.12, ZM: 0.6, OM: 1.4, RA: 1.4, LA: 1.4, ST: 1.4 },
];
const AUFBAU: Record<Pos, number> = { TW: 0.5, IV: 1.4, RV: 0.9, LV: 0.9, DM: 1.1, ZM: 0.4, OM: 0, RA: 0, LA: 0, ST: 0 };
/** Mittlerer Vorsprung des Angreifers je Aktion. Wird abgezogen, damit normale Duelle ausgeglichen sind. */
const ABSTAND = { aufbau: 6, pass: 0, steil: 0, dribbling: -4, dribblingVorn: 0, flanke: 0, passVorn: -3, fern: 0 };
/** Gleicht aus, wie oft im Mittel ein zweiter Verteidiger hilft */
const DOPPELN = 3;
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

/** Führt einen Schritt aus und schreibt ihn für Noten und Analyse mit. Gibt false zurück, sobald das Spiel beendet ist. */
export function schritt(w: Welt, p: Partie): boolean {
  if (p.fertig) return false; const vor = vorSchritt(p), n = p.ereignisse.length; if (p.szenen) vorSzene(p, p.szenen); const weiter = rechne(w, p); if (p.szenen) erfasseSzene(p, p.szenen, n); if (p.fest) delete p.fest; if (vor) { bewerte(p, vor); if (p.analyse) erfasse(p, p.analyse, vor); } return weiter;
}
function rechne(w: Welt, p: Partie): boolean {
  p.zug = []; const ruhe = p.ruhe ?? null, hetze = p.hetze ?? 0; p.ruhe = null; if (hetze) p.hetze = 0;
  if (p.elfer) return elfmeterschuss(w, p);
  if (p.pause) { p.nach = null; p.pause = false; p.besitz = p.besitz ? 0 : 1; p.zone = 0; p.ballX = p.ballY = 0.5; p.halter = null; p.frei = 0; }
  if (!p.schritt && p.analyse) p.analyse.anfang = p.teams.map(t => ({ pressing: t.pressing, vorgaben: { ...t.vorgaben } }));
  const z = new Zufall(p.zufall); p.schritt++;
  const b = p.besitz, g = (1 - b) as 0 | 1, ich = p.teams[b], er = p.teams[g];
  p.werte[b].besitz++;
  // Hier stellen Trainer um und wechseln aus, Formation und Kräfte gelten deshalb erst danach.
  const verletzt = p.schritt % 3 === 0 && minuteVorbei(w, p, z), pl = FORMATIONEN[ich.formation];
  // Wer führt, verwaltet den Vorsprung. Wer zurückliegt, geht mehr Risiko ein.
  const stand = nummer(p.tore[b] - p.tore[g], -2, 2), heim = (p.neutral ? 0 : (b === 0 ? HEIMVORTEIL : -HEIMVORTEIL) * (p.rueckhalt ?? 1)) - stand * 4;
  // Angaben zum Ort gelten hier aus Sicht des angreifenden Teams und werden für die Ansicht umgerechnet.
  const ort = (x: number, y: number) => { p.ballX = b === 0 ? x : 1 - x; p.ballY = b === 0 ? y : 1 - y; };
  const zug = (art: Zug['art'], ok: boolean, von: string, x: number, y: number, mehr: Partial<Zug> = {}) => { ort(x, y); p.zug.push({ art, team: b, von, ok, x: p.ballX, y: p.ballY, ...mehr }); };
  const bekommt = (id: string) => { p.vorher = p.halter; p.halter = id; };
  const wi = ich.k.w, we = er.k.w, ws = wechselspiel(ich.vorgaben, { ...er.vorgaben, pressing: er.pressing });
  /** Ballverlust an `an`. Wie oft daraus ein Konter wird, hängt von der Ausrichtung beider Mannschaften ab. */
  const verliere = (zone: 0 | 1 | 2, konter: number, an: string) => {
    p.besitz = g; p.zone = zone; p.frei = 0; p.vorher = null; p.halter = an;
    // Wer sofort nachsetzt, holt sich den Ball oft zurück. Gelingt es nicht, ist hinten offen.
    if (wi.nachsetzen > 0) p.hetze = wi.nachsetzen; p.konter = z.chance(nummer(konter + we.konter + wi.raum * 0.12 + Math.max(0, wi.nachsetzen) * 0.1 - Math.max(0, -wi.nachsetzen) * 0.4, 0, 0.75));
  };
  const waehleMann = (f: (pos: Pos, k: Koennen, y: number) => number, ausser?: string | null) => { const l = ich.elf.length > 1 ? ich.elf.filter(m => m.id !== ausser) : ich.elf; return z.gewichtet(l, m => f(pl[m.platz].pos, ich.k.m[m.id], pl[m.platz].y)).id; };
  const yVon = (id: string) => { const q = pl[mann(ich, id)!.platz]; return nummer(q.y + spielweise(ich.k.m[id]).innen * Math.sign(0.5 - q.y) + (z.next() - 0.5) * 0.14, 0.05, 0.95); };

  if (!p.halter || !mann(ich, p.halter)) p.halter = waehleMann(pos => p.zone === 0 ? AUFBAU[pos] : ANSPIEL[p.zone === 1 ? 0 : 1][pos]);
  if (ruhe === 'einwurf' && !verletzt && ich.elf.length > 1) {
    // Der Einwurf geht zu einem Mitspieler in der Nähe, der dann weiterspielt.
    const x0 = b === 0 ? p.ballX : 1 - p.ballX, y0 = b === 0 ? p.ballY : 1 - p.ballY, werfer = p.halter, q = z.gewichtet(ich.elf.filter(m => m.id !== werfer), m => pl[m.platz].pos === 'TW' ? 0.001 : 1 / (0.015 + abstand(pl[m.platz], x0, y0) ** 2)).id;
    zug('pass', true, werfer, nummer(x0 + (z.next() - 0.35) * 0.14, 0.03, 0.95), y0 < 0.5 ? 0.1 + z.next() * 0.1 : 0.8 + z.next() * 0.1, { an: q, kurz: true }); p.halter = q;
  }
  const steht = !!ruhe && ruhe !== 'einwurf', orig = p.halter;
  let h = p.halter, k = ich.k.m[h], bx = b === 0 ? p.ballX : 1 - p.ballX, by = b === 0 ? p.ballY : 1 - p.ballY;
  const da = (id: string) => { h = id; k = ich.k.m[h]; bx = b === 0 ? p.ballX : 1 - p.ballX; by = b === 0 ? p.ballY : 1 - p.ballY; };
  /** Wo ein Mitspieler gerade ungefähr steht. Die Mannschaft verschiebt sich mit dem Ball. */
  const stehtBei = (m: Mann) => { const q = pl[m.platz], st = spielweise(ich.k.m[m.id]); return { pos: q.pos, x: nummer(q.x * 0.72 + bx * 0.46 - 0.05 + st.x, 0.05, 0.93), y: nummer(0.5 + (q.y - 0.5) * 0.92 + (by - 0.5) * 0.2 + st.innen * Math.sign(0.5 - q.y), 0.05, 0.95) }; };
  /** Kurzer, sicherer Pass zu einem Mitspieler in der Nähe. `zurueck` sucht einen hinter dem Ball. */
  const kurzpass = (zurueck: boolean, zuletzt: string | null) => {
    const l = ich.elf.filter(m => m.id !== h); if (!l.length) return; const orte = l.map(stehtBei);
    // Im Angriffsdrittel wandert der Ball eher auf die Seite, auf der die Abwehr schwächer ist, und bei Flügelspiel nach außen.
    const seiten = ([0, 1, 2] as const).map(c => p.zone < 2 || zurueck ? 1 : (c === 1 ? 1 : wi.fluegel ** 0.5) * Math.exp((ich.k.angriff[c] - er.k.abwehr[2 - c]) / 20));
    const i = z.gewichtet(l.map((_, i) => i), i => {
      const q = ich.k.m[l[i].id], o = orte[i], dx = (o.x - bx) * 105, dy = (o.y - by) * 68, d = Math.hypot(dx, dy);
      return (o.pos === 'TW' ? (p.zone === 0 ? 0.35 : 0.002) : 1) * (l[i].id === zuletzt ? 0.45 : 1) * (0.6 + q.pass / 180) * spielweise(q).neigung.pass ** 1.5 * seiten[o.y < 0.32 ? 0 : o.y > 0.68 ? 2 : 1] * (zurueck ? (dx < 2 ? 1 : 0.12) : 1) * (d < 4 ? 0.3 : 1) / (60 + (d - 11) ** 2);
    }), n = l[i], o = orte[i];
    zug('pass', true, h, o.x, o.y, { an: n.id, kurz: true }); bekommt(n.id); da(n.id); p.seite = o.y < 0.32 ? 0 : o.y > 0.68 ? 2 : 1;
  };
  const verletztOderElfer = verletzt || ruhe === 'elfmeter' || ruhe === 'ecke', direkt = ruhe === 'freistoss' && p.zone === 2;
  const gefoult = !verletztOderElfer && !steht && z.chance(0.08 * we.foul);
  /** Taktisches Foul: Der nächste Gegner stoppt den Konter im Mittelfeld und nimmt Gelb in Kauf. Wer schon verwarnt ist, lässt es. */
  const stopper = p.konter && p.zone === 1 && !verletztOderElfer && !steht && !gefoult && z.chance(0.04 * we.graetsche) ? naechster(er, 1 - bx, 1 - by) : null, bremst = stopper && !mann(er, stopper)!.gelb && stopper !== torwart(er) ? stopper : null;
  // Ballstafette vor der eigentlichen Aktion. Bei Kontern, nach Durchbrüchen und bei Standards vor dem Tor geht es direkt.
  if (!verletztOderElfer && !gefoult && !bremst && !direkt && !p.konter && !p.frei && ich.elf.length > 3 && p.halter) {
    let n = Math.round(([2.5, 2.25, 1.15][p.zone] + wi.geduld - 1) * (0.35 + z.next() * 1.3)), zuletzt = orig; if (ruhe && n > 1) n--;
    for (; n > 0; n--) { const v = h; kurzpass(false, zuletzt); zuletzt = v; }
  }
  const neigung = spielweise(k).neigung, zurueck = (weit: number) => { const l = ich.elf.filter(m => m.id !== h); if (l.length) for (let i = 0; i < weit; i++) kurzpass(true, null); };
  /** Sichere Ballbesitzphase: Die Mannschaft lässt den Ball laufen und wartet auf eine Lücke. */
  const ruhig = !ruhe && !p.konter && !p.frei && z.chance(nummer([0.14, 0.2, 0.2][p.zone] * (wi.geduld + we.passiv) + Math.max(0, stand) * 0.03, 0, 0.6));
  /** Der Verteidiger geht zu Boden. Aus aussichtsloser Lage und bei harter Gangart häufiger. */
  const rutscht = (d: string, basis: number) => { const e = er.k.m[d], ja = z.chance(nummer((basis + (k.tempo - e.tempo) * 0.004) * we.graetsche * (mann(er, d)?.gelb ? 0.55 : 1), 0.02, 0.75)); if (ja) zaehle(p.werte[g], 'graetschen'); return ja; };
  /** Zweikampf Mann gegen Mann: Kraft zählt mit, Verwarnte gehen vorsichtiger hinein, und steht ein zweiter Verteidiger nah genug, hilft er. Im Mittel hebt sich das auf. */
  const imDuell = (d: string, x: number, y: number) => {
    const e = er.k.m[d], qd = FORMATIONEN[er.formation]; let nah = Infinity;
    for (const m of er.elf) { const q = qd[m.platz]; if (m.id !== d && q.pos !== 'TW') nah = Math.min(nah, Math.hypot((q.x - (1 - x) * 0.85) * 1.5, q.y - (1 - y))); }
    return ((k.kraft ?? 60) - (e.kraft ?? 60)) * 0.12 + (mann(er, d)?.gelb ? 2.5 : 0) + (z.chance(nummer(0.62 - nah * 1.5 - er.k.w.raum * 0.3, 0.05, 0.6)) ? -9 : 0) + DOPPELN;
  };
  /** Ball im Seitenaus: Der Zug endet an der Linie, `werfer` bringt ihn wieder ins Spiel. Gibt false zurück, wenn der Ball im Feld bleibt. */
  const insAus = (art: Zug['art'], x: number, y: number, chance: number, d: string, eigen: boolean, mehr: Partial<Zug> = {}) => {
    if ((y > 0.34 && y < 0.66) || !z.chance(chance * (y < 0.2 || y > 0.8 ? 1.6 : 0.8))) return false;
    const y1 = y < 0.5 ? 0.004 : 0.996; zug(art, false, h, x, y1, { gegner: d, aus: true, ...mehr }); const t = eigen ? ich : er, yt = eigen ? y1 : 1 - y1, xt = eigen ? x : 1 - x;
    ruhenderBall(p, 'einwurf', eigen ? b : g, naechster(t, xt, yt), p.ballX, p.ballY); return true;
  };
  const fertig = () => { zaehlePaesse(p); p.zufall = z.s; return zeitpunkt(w, p, z); };
  if (verletzt) ruhenderBall(p, 'ball', b, h, p.ballX, p.ballY);
  else if (ruhe === 'elfmeter') elfmeter(w, p, z);
  else if (direkt && bx > 0.65 && Math.abs(by - 0.5) < 0.27 && z.chance(0.55)) abschluss(w, p, z, 'freistoss', 0, chance(p, z, ich, er, 0, 'freistoss', 0));
  else if (gefoult) foul(w, p, z, g);
  else if (bremst) foul(w, p, z, g, bremst, true);
  else if (ruhig) { zurueck(1 + +z.chance(0.5)); if (p.zone === 2 && z.chance(0.35)) p.zone = 1; }
  else if (p.zone === 0) {
    // Hohes Pressing stört den Aufbau, öffnet aber Räume, wenn es überspielt wird.
    const d = gegenspieler(w, p, z, bx, by), e = er.k.m[d], lang = z.chance(nummer(0.1 * neigung.lang + er.pressing * 0.06 + wi.lang + hetze * 0.3, 0.02, 0.5));
    const an = waehleMann((pos, q, y) => ANSPIEL[lang ? 1 : 0][pos] * (lang ? hoch3(q.kopf) : 1) * (1.2 - Math.abs(y - by)), h);
    const duell = lang ? (k.pass + ich.k.m[an].kopf) / 2 - (e.kopf + e.stellung) / 2 + 2 : (k.pass + k.ruhe) / 2 - (e.zweikampf + e.tempo) / 2 * (er.pressing > 0 ? 1.03 : 1) - ABSTAND.aufbau;
    const q = sig(1.18 + (ich.k.aufbau - er.k.mitte + heim * 2.3 + duell * 0.5) / 116 - we.druck + wi.sicherheit + ws.aufbau - hetze - (lang ? 0.55 : 0));
    const x = (lang ? 0.64 : 0.47) + (z.next() - 0.5) * 0.14, y = yVon(an);
    if (z.chance(q)) { zug(lang ? 'lang' : 'pass', true, h, x, y, { an }); p.zone = 1; p.frei = 0; p.konter = p.konter && z.chance(0.6) || z.chance(nummer((lang ? 0.2 : 0) + Math.max(0, we.raum) * (0.12 + Math.max(0, wi.konter) * 0.5) + Math.max(0, ws.tief) * 0.4, 0, 0.5)); bekommt(an); }
    else {
      const xv = lang ? x : 0.36 + z.next() * 0.1; if (lang && z.chance(KOPF)) kopfverletzung(w, p, z, an, d, g, x, y);
      else if (!lang && z.chance(0.4)) zurueck(1);
      else if (insAus(lang ? 'lang' : 'pass', xv, y, 0.9, d, false)) p.zone = 1;
      // Zweiter Ball: Nach einem verlorenen Kopfballduell landet er oft wieder bei der eigenen Mannschaft.
      else if (lang && z.chance(0.3)) { zug('lang', false, h, x, y, { an, gegner: d }); const m2 = waehleMann(pos => ANSPIEL[0][pos], an); p.zug.push({ art: 'klaerung', team: g, von: d, an: m2, ok: false, x: b === 0 ? x - 0.1 : 1.1 - x, y: p.ballY }); ort(x - 0.1, y); p.zone = 1; p.konter = false; p.vorher = null; p.halter = m2; }
      else { zug(lang ? 'lang' : 'pass', false, h, xv, y, { an, gegner: d }); verliere(er.pressing > 0 && z.chance(0.2) ? 2 : 1, er.pressing > 0 ? 0.3 : 0.05, d); }
    }
  } else if (p.zone === 1) {
    const art = z.gewichtet(['pass', 'steil', 'dribbling'] as const, a => a === 'pass' ? neigung.pass : a === 'steil' ? 0.3 * wi.steil * neigung.steil * hoch3(k.pass) : steht ? 0 : 0.3 * wi.dribbling * neigung.dribbling * hoch3(k.dribbling));
    // Angriffe laufen öfter über die Seite, auf der die Abwehr des Gegners schwächer ist.
    p.seite = z.gewichtet([0, 1, 2] as const, c => (c === 1 ? 2 : wi.fluegel) * Math.exp((ich.k.angriff[c] - er.k.abwehr[2 - c]) / 15)); const zy = [0.12, 0.5, 0.88][p.seite];
    const an = art === 'dribbling' ? h : waehleMann((pos, q, y) => ANSPIEL[1][pos] * Math.max(0.08, 1 - Math.abs(y - zy) * 1.7) * (art === 'steil' ? hoch3(q.tempo) ** 1.5 * spielweise(q).tiefe : 1), h);
    const y = art === 'dribbling' ? nummer(by + (z.next() - 0.5) * 0.25, 0.06, 0.94) : yVon(an), d = gegenspieler(w, p, z, art === 'steil' ? 0.75 : 0.62, y), e = er.k.m[d];
    if (art === 'dribbling') p.seite = y < 0.32 ? 0 : y > 0.68 ? 2 : 1;
    const duell = art === 'pass' ? k.pass - e.stellung - ABSTAND.pass : art === 'steil' ? k.pass * 0.45 + ich.k.m[an].tempo * 0.55 - e.tempo * 0.55 - e.stellung * 0.45 - ABSTAND.steil
      : k.dribbling * 0.55 + k.tempo * 0.45 - e.zweikampf * 0.55 - e.tempo * 0.45 - ABSTAND.dribbling + imDuell(d, 0.62, y);
    const gr = art === 'dribbling' ? rutscht(d, 0.2) : art === 'pass' && rutscht(d, 0.02), mehr: Partial<Zug> = gr ? { graetsche: true } : {};
    const q = sig(-0.2 + (ich.k.mitte - er.k.mitte + heim * 2.4 + duell * (art === 'pass' ? 0.6 : art === 'dribbling' ? 2.8 : 2)) / 110 + (p.konter ? 0.55 : 0) + (art === 'steil' ? -0.6 + we.raum + ws.tief : art === 'dribbling' ? -0.1 : 0.05 - we.enge) + (p.seite === 1 ? we.mitteOffen + ws.mitte : we.aussenOffen + ws.aussen) + (p.konter ? ws.tief : 0) + wi.sicherheit * 0.7 + wi.weg - hetze);
    const x = (art === 'steil' ? 0.82 : 0.73) + (z.next() - 0.5) * 0.1;
    // Nach einer verpassten Grätsche liegt der Verteidiger am Boden, der Weg ist offen.
    if (z.chance(q)) { zug(art, true, h, x, y, { an, gegner: d, ...mehr }); p.zone = 2; p.frei = art === 'steil' ? 2 : art === 'dribbling' ? (gr && z.chance(0.4) ? 2 : 1) : 0; if (art !== 'dribbling') bekommt(an); }
    else if (gr && z.chance(0.24)) foul(w, p, z, g, d);
    else if (z.chance(art === 'steil' ? 0.42 : art === 'dribbling' ? 0.4 : 0.66)) {
      if (insAus(art, x - 0.06, y, 0.5, d, true, mehr)) { p.zone = 1; return fertig(); }
      // Kein Durchkommen: zurück in den Aufbau.
      p.konter = false; p.frei = 0; zurueck(1); if (z.chance(0.45)) { const hinten = waehleMann((pos, _, y2) => AUFBAU[pos] * (1.2 - Math.abs(y2 - by)), h); zug('pass', true, h, 0.3 + z.next() * 0.08, yVon(hinten), { an: hinten }); p.zone = 0; bekommt(hinten); }
    } else if (art === 'steil' && z.chance(0.38 + we.abseits)) abseits(w, p, an, d, x, y, h, zug);
    else if (insAus(art, art === 'steil' ? 0.76 : 0.6, y, 1, d, false, mehr)) p.zone = 1;
    else { mann(er, d)!.note += 0.03; zug(art, false, h, art === 'steil' ? 0.76 : 0.6, y, { an, gegner: d, ...mehr }); verliere(1, ich.ausrichtung > 0 ? 0.4 : 0.06, d); }
  } else {
    // Unsere linke Seite trifft auf die rechte Abwehrseite des Gegners.
    const aussen = p.seite !== 1, frei = p.frei, d = gegenspieler(w, p, z, aussen ? 0.76 : 0.86, by), e = er.k.m[d];
    const art = ruhe === 'ecke' ? 'flanke' : z.gewichtet(['pass', 'dribbling', 'flanke', 'fern'] as const, a => a === 'pass' ? 0.9 * neigung.pass * hoch3(k.pass) : a === 'dribbling' ? (steht ? 0 : 1) * (frei === 2 ? 2.2 : 0.6 * wi.dribbling) * neigung.dribbling * hoch3(Math.max(k.dribbling, frei === 2 ? k.tempo : 0))
      : a === 'flanke' ? (steht ? 2.5 : aussen ? 1.5 : 0) * wi.flanke * neigung.flanke * hoch3(k.flanke) : (steht ? 0 : 0.42) * (wi.fern + Math.max(0, we.block) * 2) * neigung.fern * hoch3(k.schuss));
    const an = art === 'pass' || art === 'flanke' ? waehleMann((pos, q) => SCHUETZE[pos] * spielweise(q).box * hoch3(art === 'flanke' ? q.kopf : q.schuss) ** 1.3, h) : h;
    const luftmann = art === 'flanke' ? gegenspieler(w, p, z, 0.93, 0.5) : d, luft = er.k.m[luftmann];
    const duell = art === 'flanke' ? (k.flanke + ich.k.m[an].kopf) / 2 - (luft.kopf * 0.45 + luft.stellung * 0.2 + e.zweikampf * 0.35) - ABSTAND.flanke : art === 'pass' ? k.pass - (e.stellung + e.zweikampf) / 2 - ABSTAND.passVorn
      : art === 'dribbling' ? (k.dribbling + k.tempo) / 2 - (e.zweikampf + e.tempo) / 2 - ABSTAND.dribblingVorn + imDuell(d, aussen ? 0.76 : 0.86, by) : k.schuss - e.stellung - ABSTAND.fern;
    const kraft = (ich.k.angriff[p.seite] - er.k.abwehr[2 - p.seite]) * (aussen ? 1.5 : 0.58) + heim * 1.4 + duell * (art === 'dribbling' || aussen ? 0.68 : 0.7);
    const gr = art === 'dribbling' && rutscht(d, 0.2), mehr: Partial<Zug> = gr ? { graetsche: true } : {};
    if (z.chance(sig(-0.66 + kraft / 36 + (p.konter ? 0.4 : 0) + (frei === 2 ? 0.45 : frei ? 0.15 : 0) + (aussen ? we.aussenOffen + ws.aussen : we.mitteOffen + ws.mitte) + (p.konter ? ws.tief : 0) - we.block * 0.6 - hetze * 0.5))) {
      // Der Ort des Abschlusses passt zur Güte der Chance: Gute Chancen entstehen nah am Tor, schwache weit weg oder aus spitzem Winkel.
      const c = chance(p, z, ich, er, kraft, art, gr ? 2 : frei), o = schussort(z, c, art, by);
      if (art === 'pass' || art === 'flanke') { zug(art, true, h, o.x, o.y, { an }); bekommt(an); } else if (art === 'dribbling') zug('dribbling', true, h, o.x, o.y, { an: h, gegner: d, ...mehr }); else ort(o.x, o.y);
      abschluss(w, p, z, art, frei, c);
    } else if (gr && z.chance(0.26)) foul(w, p, z, g, d);
    else if (art !== 'flanke' && z.chance(art === 'dribbling' ? 0.36 : 0.58)) {
      if (insAus('pass', nummer(bx, 0.6, 0.9), by, 0.45, d, true)) { p.zone = 2; return fertig(); }
      p.konter = false; p.frei = 0; zurueck(1); if (z.chance(0.7)) p.zone = 1;
    } else if (art === 'flanke' && ruhe !== 'einwurf' && z.chance(KOPF)) kopfverletzung(w, p, z, an, luftmann, g, 0.93, 0.5);
    else if (art === 'pass' && z.chance(0.09 + Math.max(0, we.abseits) * 0.3)) abseits(w, p, an, d, 0.86, nummer(by, 0.25, 0.75), h, zug);
    else if (art !== 'flanke' && insAus(art === 'fern' ? 'pass' : art, 0.84, by, 0.65, d, false, mehr)) p.zone = 0;
    else {
      mann(er, d)!.note += 0.03;
      const tw = art === 'flanke' && z.chance(0.27) ? er.elf.find(m => FORMATIONEN[er.formation][m.platz].pos === 'TW')?.id : undefined, vorn = art === 'flanke' ? 0.94 : 0.84, y = art === 'flanke' ? 0.42 + z.next() * 0.16 : by;
      zug(art === 'fern' ? 'pass' : art, false, h, vorn, y, { an: an === h ? undefined : an, gegner: tw ?? luftmann, ...mehr });
      const klaert = (an2: string | undefined, x1: number, y1: number) => p.zug.push({ art: 'klaerung', team: g, von: luftmann, an: an2, ok: an2 === undefined, x: b === 0 ? x1 : 1 - x1, y: b === 0 ? y1 : 1 - y1 });
      // Ohne Torwart am Ball klärt ein Verteidiger: ins Toraus, zur Seite, zu einem Gegner vor dem Strafraum oder zum eigenen Mann.
      const wie = tw ? 1 : z.next(), ecken = art === 'flanke' ? 0.36 : 0.24, zweiter = art === 'flanke' ? 0.32 : 0.1;
      if (wie < ecken) { const y1 = (art === 'flanke' ? z.next() < 0.5 : by < 0.5) ? 0.2 + z.next() * 0.15 : 0.65 + z.next() * 0.15; klaert(undefined, 0.998, y1); p.ballY = b === 0 ? y1 : 1 - y1; ecke(p, z, luftmann); }
      else if (wie < ecken + zweiter) { const m2 = waehleMann(pos => ANSPIEL[0][pos] * (pos === 'IV' ? 0.2 : 1), an), y1 = 0.3 + z.next() * 0.4; klaert(m2, 0.72, y1); ort(0.72, y1); p.zone = z.chance(0.6) ? 2 : 1; p.seite = 1; p.konter = false; p.frei = 0; p.vorher = null; p.halter = m2; }
      else verliere(0, ich.ausrichtung > 0 ? 0.3 : 0.12, tw ?? luftmann);
    }
  }
  return fertig();
}
/** Zählt die Pässe dieses Schritts für die Statistik. Flanken und lange Bälle gehören dazu. */
function zaehlePaesse(p: Partie) {
  for (const q of p.zug) if ((q.art === 'pass' && !q.elfmeter) || q.art === 'steil' || q.art === 'lang' || q.art === 'flanke') { zaehle(p.werte[q.team], 'paesse'); if (q.ok) zaehle(p.werte[q.team], 'angekommen'); }
}
/** So viel Kraft kommt in der Halbzeit zurück */
export const PAUSE = 2;
/** Prüft nach jedem Schritt Nachspielzeit, Pausen und Abpfiff. */
function zeitpunkt(w: Welt, p: Partie, z: Zufall): boolean {
  const n = p.schritt, stand = `${p.tore[0]}:${p.tore[1]}`, gleich = !!p.hin && p.tore[0] + p.hin[0] === p.tore[1] + p.hin[1];
  /** Tafel mit der Nachspielzeit: Grundwert plus Unterbrechungen durch Tore, Wechsel, Karten, Verletzungen und VAR. */
  const tafel = (grund: number) => { const m = nummer(Math.round(grund + (p.ausfall ?? 0) / 60 + z.next() * 0.8 - 0.4), 0, 12); p.nach = m; p.ausfall = 0; if (m) melde(p, 'nachspielzeit', null, m === 1 ? 'Es gibt eine Minute Nachspielzeit.' : `Es gibt ${m} Minuten Nachspielzeit.`); return n + m * 3 + (m ? z.zahl(0, 1) : 0); };
  const pause = (text: string) => { p.pause = true; melde(p, 'halbzeit', null, text); for (const t of p.teams) { for (const m of t.elf) { beruhige(m, 0.5); m.fit = Math.min(99, m.fit + PAUSE); } /* Worte von vorhin wirken nur noch halb. */ for (const id in t.zuspruch) t.zuspruch[id] /= 2; t.k = kraefte(w, t); } for (const t of [0, 1] as const) if (p.teams[t].ki) fuehre(w, p, t, z, true); p.ausfall = 0; };
  if (n === 135) { p.ende1 = tafel(0.3); p.ende2 = p.ende1 + 150; }
  else if (n === p.ende1 + 135) p.ende2 = tafel(0.5);
  else if (p.halb3 && n === p.ende2 + 45) { p.halb3 = tafel(0.4); p.ende3 = p.halb3 + 48; }
  else if (p.halb3 && n === p.halb3 + 45) p.ende3 = tafel(0.7);
  // Ein Elfmeter wird auch nach Ablauf der Zeit noch ausgeführt.
  if (p.ruhe === 'elfmeter') { if (n === p.ende1) { p.ende1++; p.ende2++; } else if (n === p.ende3) p.ende3++; else if (n === p.halb3) { p.halb3++; p.ende3!++; } else if (n === p.ende2 && !p.ende3) p.ende2++; }
  if (n === p.ende1) { p.hz = [...p.tore]; pause(`Halbzeit. Es steht ${stand}.`); }
  else if (n === p.halb3) pause(`Halbzeit der Verlängerung. Es steht ${stand}.`);
  else if (n === p.ende2 && !p.ende3 && gleich && p.regel?.verlaengerung !== false) { p.halb3 = n + 48; p.ende3 = n + 96; pause(`Nach 90 Minuten steht es ${stand}. Es gibt Verlängerung.`); }
  else if (n >= (p.ende3 ?? p.ende2)) {
    p.spielende = n; p.nach = null;
    if (gleich && p.regel?.elfmeter !== false) {
      melde(p, 'halbzeit', null, `Nach ${p.ende3 ? 120 : 90} Minuten steht es ${stand}. Jetzt entscheidet das Elfmeterschießen.`); p.pause = true;
      const reihe = (t: Team) => [...t.elf].sort((a, b) => punktgenau(t.k.m[b.id]) - punktgenau(t.k.m[a.id])).map(m => m.id);
      p.elfer = { schuetzen: [reihe(p.teams[0]), reihe(p.teams[1])], serie: [[], []], dran: z.chance(0.5) ? 0 : 1 };
    } else { p.fertig = true; melde(p, 'ende', null, `Abpfiff${p.ende3 ? ' nach Verlängerung' : ''}. Endstand ${stand}.`); }
  }
  p.zufall = z.s; return !p.fertig;
}

/** Bringt den Ball zur Ruhe. x und y gelten aus Sicht des Heimteams. */
function ruhenderBall(p: Partie, art: Standard, team: 0 | 1, von: string, x: number, y: number, ok = true) {
  p.besitz = team; p.halter = von; p.konter = false; p.frei = 0; p.vorher = null; p.ruhe = art; p.ballX = nummer(x, 0.004, 0.996); p.ballY = nummer(y, 0.004, 0.996);
  if (ok) p.zug.push({ art, team, von, ok: true, x: p.ballX, y: p.ballY });
}
/** Ungefährer Abstand eines Spielers zum Ball bei x, y. Die Mannschaft verschiebt sich mit dem Ball. */
const abstand = (q: { x: number; y: number }, x: number, y: number) => Math.hypot((q.x * 0.72 + x * 0.46 - 0.05 - x) * 1.5, q.y - y);
/** Feldspieler mit der nächsten Grundposition, Ort aus Sicht des eigenen Teams. */
function naechster(t: Team, x: number, y: number) {
  const pl = FORMATIONEN[t.formation]; let b = t.elf[0], d = Infinity;
  for (const m of t.elf) { const q = pl[m.platz], e = abstand(q, x, y) + (q.pos === 'TW' ? 9 : 0); if (e < d) { d = e; b = m; } } return b.id;
}
const torwart = (t: Team) => t.elf.find(m => FORMATIONEN[t.formation][m.platz].pos === 'TW')?.id ?? t.elf[0].id;
const punktgenau = (k: Koennen) => k.schuss * 0.65 + k.ruhe * 0.35;
/** Bester Mann für ruhende Bälle in Tornähe. */
const spezialist = (t: Team, wert: (k: Koennen) => number, wofuer?: keyof Schuetzen) => { const fest = wofuer && t.schuetzen?.[wofuer]; if (fest && mann(t, fest)) return fest; const l = t.elf.filter(m => FORMATIONEN[t.formation][m.platz].pos !== 'TW'); return (l.length ? l : t.elf).reduce((a, b) => wert(t.k.m[b.id]) > wert(t.k.m[a.id]) ? b : a).id; };
/** Anteil der verlorenen Kopfballduelle, bei denen zwei Köpfe zusammenprallen. */
const KOPF = 0.017;

function abseits(w: Welt, p: Partie, an: string, d: string, x: number, y: number, h: string, zug: (art: Zug['art'], ok: boolean, von: string, x: number, y: number, mehr?: Partial<Zug>) => void) {
  const b = p.besitz, g = (1 - b) as 0 | 1; zug('steil', true, h, x, y, { an, gegner: d }); p.werte[b].abseits = (p.werte[b].abseits ?? 0) + 1;
  p.zug.push({ art: 'abseits', team: b, von: an, ok: false, x: p.ballX, y: p.ballY }); melde(p, 'abseits', b, `Abseits: ${w.spieler[an].name} (${w.vereine[p.teams[b].verein].name}) startet zu früh.`, an);
  ruhenderBall(p, 'indirekt', g, d, p.ballX, p.ballY); p.zone = 0;
}
/** Zwei Spieler prallen mit den Köpfen zusammen. Der Schiedsrichter unterbricht sofort, danach gibt es Schiedsrichterball. */
function kopfverletzung(w: Welt, p: Partie, z: Zufall, eigener: string, gegner: string, g: 0 | 1, x: number, y: number) {
  const b = p.besitz, hx = b === 0 ? x : 1 - x, hy = b === 0 ? y : 1 - y; p.ausfall = (p.ausfall ?? 0) + 100;
  p.zug.push({ art: 'lang', team: b, von: p.halter!, an: eigener, gegner, ok: false, x: hx, y: hy }, { art: 'behandlung', team: b, von: eigener, gegner, ok: true, x: hx, y: hy, text: 'Kopfverletzung' });
  melde(p, 'unterbrechung', null, `Zusammenprall mit den Köpfen: ${w.spieler[eigener].name} und ${w.spieler[gegner].name} werden behandelt. Der Schiedsrichter unterbricht das Spiel.`);
  for (const [i, id] of [[b, eigener], [g, gegner]] as const) if (z.chance(0.1)) scheideAus(w, p, i, id, `${w.spieler[id].name} (${w.vereine[p.teams[i].verein].name}) kann nach dem Zusammenprall nicht weiterspielen. Verdacht auf Gehirnerschütterung.`, true);
  ruhenderBall(p, 'ball', g, x > 0.84 ? torwart(p.teams[g]) : mann(p.teams[g], gegner) ? gegner : naechster(p.teams[g], 1 - x, 1 - y), hx, hy); p.zone = x > 0.84 ? 0 : 1;
}
function scheideAus(w: Welt, p: Partie, i: 0 | 1, id: string, text: string, kopf = false) {
  const t = p.teams[i], pos = FORMATIONEN[t.formation][mann(t, id)!.platz].pos; melde(p, 'verletzung', i, text, id, undefined, kopf ? { kopf } : undefined); p.ausfall = (p.ausfall ?? 0) + 60;
  const neu = t.wechsel < maxWechsel(p) && bester(t.bank.map(x => w.spieler[x]), pos);
  if (neu) wechsle(w, p, i, id, neu.id); else { entferne(t, id); t.k = kraefte(w, t); }
}
/** Trefferquote vom Punkt. Im Mittel gehen gut drei von vier Elfmetern ins Tor. */
const punktquote = (k: Koennen, tw: number) => nummer(0.77 + (punktgenau(k) - 72) * 0.003 - (tw - 74) * 0.0045, 0.5, 0.92);

/** Schreibt einen Treffer gut und legt den Ball auf den Anstoßpunkt. */
function treffer(w: Welt, p: Partie, m: Mann, vorlage?: Mann) {
  const b = p.besitz, g = (1 - b) as 0 | 1, er = p.teams[g]; p.werte[b].aufsTor++; p.tore[b]++; m.note += 1; if (vorlage) vorlage.note += 0.6; p.ausfall = (p.ausfall ?? 0) + 45;
  for (const x of er.elf) x.note -= FORMATIONEN[er.formation][x.platz].x < 0.3 ? 0.2 : 0.08;
  for (const x of p.teams[b].elf) x.note += 0.07;
  nachTreffer(w, p, b, m.id, vorlage?.id); wecke(p);
}
const zumAnstoss = (p: Partie) => { p.besitz = p.besitz ? 0 : 1; p.zone = 1; p.halter = null; p.konter = false; p.frei = 0; p.vorher = null; p.ballX = p.ballY = 0.5; };

/** Ein Elfmeter im laufenden Spiel. */
function elfmeter(w: Welt, p: Partie, z: Zufall) {
  const b = p.besitz, g = (1 - b) as 0 | 1, er = p.teams[g], id = p.halter!, m = mann(p.teams[b], id)!, tw = torwart(er), wer = `${w.spieler[id].name} (${w.vereine[p.teams[b].verein].name})`, we = p.werte[b]; we.schuesse++; we.xg += 0.77;
  const fest = p.fest; delete p.fest; const tor = fest ? fest.ausgang === 'tor' : z.chance(punktquote(p.teams[b].k.m[id], er.k.tw.schuss)), gehalten = !tor && (fest ? fest.ausgang === 'gehalten' : z.chance(0.72)), x = b === 0 ? 0.996 : 0.004, y = tor || gehalten ? 0.455 + z.next() * 0.09 : z.chance(0.5) ? 0.41 : 0.59;
  p.zug.push({ art: 'schuss', team: b, von: id, ok: tor, x, y, ausgang: tor ? 'tor' : gehalten ? 'gehalten' : 'vorbei', elfmeter: true, xg: 0.77 });
  if (tor) { treffer(w, p, m); melde(p, 'tor', b, `Tor! ${wer} verwandelt den Elfmeter. Neuer Stand ${p.tore[0]}:${p.tore[1]}.`, id); return zumAnstoss(p); }
  m.note -= 0.8; nachChance(w, p, m, 0.77, gehalten ? mann(er, tw) : undefined); if (gehalten) { we.aufsTor++; mann(er, tw)!.note += 0.9; }
  melde(p, 'elfmeter', b, gehalten ? `${wer} scheitert vom Punkt. ${w.spieler[tw].name} hält den Elfmeter.` : `${wer} schießt den Elfmeter am Tor vorbei.`, id);
  if (gehalten && z.chance(0.4)) ecke(p, z, tw); else { ruhenderBall(p, 'abstoss', g, tw, b === 0 ? 0.95 : 0.05, 0.5, !gehalten); if (gehalten) p.ruhe = null; p.zone = 0; }
}
/** Ecke für das Team am Ball. Es gibt sie nur, wenn ein Gegner den Ball zuletzt berührt hat, das ist `durch`. */
function ecke(p: Partie, z: Zufall, durch: string) {
  const b = p.besitz, ich = p.teams[b]; p.werte[b].ecken++; p.zone = 2; const x = b === 0 ? 0.995 : 0.005, y = p.ballY !== 0.5 ? (p.ballY < 0.5 ? 0.01 : 0.99) : z.chance(0.5) ? 0.01 : 0.99;
  const fest = ich.schuetzen?.ecke;
  ruhenderBall(p, 'ecke', b, fest && mann(ich, fest) ? fest : z.gewichtet(ich.elf.filter((m, _, l) => l.length < 2 || FORMATIONEN[ich.formation][m.platz].pos !== 'TW'), q => hoch3(ich.k.m[q.id].flanke) ** 3).id, x, y); p.zug.at(-1)!.gegner = durch; p.seite = (b === 0 ? y : 1 - y) < 0.5 ? 0 : 2;
}
/** Ein Schuss im Elfmeterschießen. Beide Teams schießen auf dasselbe Tor. */
function elfmeterschuss(w: Welt, p: Partie): boolean {
  const z = new Zufall(p.zufall), e = p.elfer!, t = e.dran, g = (1 - t) as 0 | 1, n = e.serie[t].length, id = e.schuetzen[t][n % e.schuetzen[t].length], tw = torwart(p.teams[g]); p.schritt++; p.pause = false; p.besitz = t; p.halter = id;
  const fest = p.fest; delete p.fest; const tor = fest ? fest.ausgang === 'tor' : z.chance(punktquote(p.teams[t].k.m[id], p.teams[g].k.tw.schuss) - 0.01), gehalten = !tor && (fest ? fest.ausgang === 'gehalten' : z.chance(0.7)), y = tor || gehalten ? 0.455 + z.next() * 0.09 : z.chance(0.5) ? 0.41 : 0.59; e.serie[t].push(tor);
  p.zug.push({ art: 'elfmeter', team: t, von: id, ok: true, x: 0.895, y: 0.5 }, { art: 'schuss', team: t, von: id, ok: tor, x: 0.996, y, ausgang: tor ? 'tor' : gehalten ? 'gehalten' : 'vorbei', elfmeter: true });
  const [h, a] = elferstand(p)!; p.ballX = 0.895; p.ballY = 0.5;
  melde(p, 'elfer', t, `${w.spieler[id].name} (${w.vereine[p.teams[t].verein].name}) ${tor ? 'trifft' : gehalten ? `scheitert an ${w.spieler[tw].name}` : 'schießt vorbei'}. Elfmeterschießen ${h}:${a}.`, id, undefined, { treffer: tor });
  e.dran = g; const rest = e.serie.map(s => Math.max(0, 5 - s.length)), gleichViele = e.serie[0].length === e.serie[1].length, alle = rest[0] + rest[1] === 0;
  if (alle ? gleichViele && h !== a : h > a + rest[1] || a > h + rest[0]) { p.fertig = true; melde(p, 'ende', null, `${w.vereine[p.teams[h > a ? 0 : 1].verein].name} gewinnt das Elfmeterschießen ${Math.max(h, a)}:${Math.min(h, a)}.`); }
  p.zufall = z.s; return !p.fertig;
}
/** Treffer beider Teams im Elfmeterschießen. */
export const elferstand = (p: Partie): [number, number] | null => p.elfer ? [p.elfer.serie[0].filter(Boolean).length, p.elfer.serie[1].filter(Boolean).length] : null;

/** Wie wichtig der letzte Schritt für die Zusammenfassung ist: 4 Tore, Elfmeter, Platzverweise, VAR und Großchancen, 3 gute Chancen und Verletzungen, 2 weitere Abschlüsse und Karten, 1 Spiel im Angriffsdrittel. */
export function gewicht(p: Partie): 0 | 1 | 2 | 3 | 4 {
  let g = p.zone === 2 ? 1 : 0;
  for (const q of p.zug) g = Math.max(g, q.ausgang === 'pfosten' || q.art === 'var' || q.art === 'rot' || q.art === 'elfmeter' || q.elfmeter || q.ausgang === 'tor' || (q.xg ?? 0) >= 0.3 ? 4 : q.art === 'behandlung' || (q.xg ?? 0) >= 0.13 ? 3 : q.ausgang || q.art === 'gelb' || q.art === 'abseits' ? 2 : 0);
  return g as 0 | 1 | 2 | 3 | 4;
}

type Schussart = 'pass' | 'dribbling' | 'flanke' | 'fern' | 'freistoss';
/** Güte der Chance: Anteil solcher Schüsse, die ein durchschnittlicher Schütze gegen einen durchschnittlichen Torwart verwandelt. */
function chance(p: Partie, z: Zufall, ich: Team, er: Team, kraft: number, art: Schussart, frei: 0 | 1 | 2) {
  if (art === 'freistoss') return nummer(Math.exp(-3.1 + z.normal() * 0.3), 0.02, 0.15);
  return nummer(Math.exp(GRUNDCHANCE + kraft / 122 + z.normal() * 0.68 + (p.konter ? 0.25 : 0) + (frei === 2 && art === 'dribbling' ? 0.45 : art === 'fern' ? -0.85 : art === 'flanke' ? -0.12 : 0.08) + ich.k.w.chance - er.k.w.block), 0.015, 0.62);
}
/** Abschlussort aus Sicht des Angreifers. Aus der Güte folgt die Entfernung, geeicht an echten Schüssen (StatsBomb, Bundesliga): 22 % Trefferchance aus 7 m, 8 % aus 17 m, 3 % aus 22 m. */
function schussort(z: Zufall, xg: number, art: Schussart, by: number) {
  const d = nummer((-0.5 - Math.log(xg)) / 0.125 * (art === 'flanke' ? 0.5 : 1) + z.normal() * 1.2, art === 'flanke' ? 4 : 5, art === 'flanke' ? 12 : 31), winkel = nummer((by - 0.5) * 1.1 + z.normal() * 0.28, -0.85, 0.85);
  return { x: 1 - Math.cos(winkel) * d / 105, y: 0.5 + Math.sin(winkel) * d / 68 };
}
/** Der Ballhalter schließt ab. `art` ist die Aktion davor, `frei` = 2 heißt: allein auf dem Weg zum Tor. */
function abschluss(w: Welt, p: Partie, z: Zufall, art: Schussart, frei: 0 | 1 | 2, xg: number) {
  xg = Math.min(0.9, xg * (p.regel?.tore ?? 1));
  const b = p.besitz, g = (1 - b) as 0 | 1, ich = p.teams[b], er = p.teams[g], sx = p.ballX, sy = p.ballY; let hoch = art === 'flanke', allein = frei === 2 && art === 'dribbling';
  // Hat der Nutzer die Szene selbst gespielt, stehen Ausgang, Schütze und Vorlage fest.
  const fest = p.fest; if (fest) { delete p.fest; if (fest.schuetze && mann(ich, fest.schuetze)) p.halter = fest.schuetze; p.vorher = fest.vorlage; hoch = fest.kopf; allein &&= !hoch; }
  const s = w.spieler[p.halter!], k = ich.k.m[s.id], v = p.vorher && p.vorher !== s.id && mann(ich, p.vorher) && (fest || z.chance(art === 'fern' ? 0.6 : 0.88)) ? w.spieler[p.vorher] : null;
  // Abschlussstärke gegen den passenden Torwartwert.
  const tw = allein ? er.k.tw.eins : hoch ? er.k.tw.hoch : er.k.tw.schuss;
  const tor = xg * Math.exp(((hoch ? k.kopf : k.schuss) - 76) / 62 - (tw - 74) / 70);
  const m = mann(ich, s.id)!, wer = `${s.name} (${w.vereine[ich.verein].name})`;
  const schuss = (ausgang: Zug['ausgang'], mehr?: Partial<Zug>) => {
    const seite = z.chance(0.5) ? -1 : 1; p.ballX = b === 0 ? 0.996 : 0.004;
    // Schwache Schützen verziehen weiter.
    p.ballY = ausgang === 'vorbei' ? 0.5 + seite * (0.068 + Math.abs(z.normal()) * (0.05 + Math.max(0, 85 - k.schuss) * 0.0012)) : ausgang === 'pfosten' ? 0.5 + seite * 0.0545 : 0.455 + z.next() * 0.09;
    if (ausgang === 'geblockt') { const e = 0.25 + z.next() * 0.3; p.ballX = sx + (p.ballX - sx) * e; p.ballY = sy + (p.ballY - sy) * e; }
    p.zug.push({ art: hoch ? 'kopfball' : 'schuss', team: b, von: s.id, ok: ausgang === 'tor', x: p.ballX, y: p.ballY, ausgang, xg, ab: [sx, sy], ...(art === 'freistoss' && { freistoss: true }), ...mehr });
  };
  const tw1 = torwart(er), zumTorwart = () => { p.besitz = g; p.zone = 0; p.halter = tw1; };
  /** Freier Ball nach Block, Abpraller oder Pfosten. Der Angreifer kommt mit `eigen` als Erster hin. */
  const abpraller = (eigen: number) => {
    const t = z.chance(eigen) ? b : g, ex = t === 0 ? p.ballX : 1 - p.ballX, ey = t === 0 ? p.ballY : 1 - p.ballY, wer = naechster(p.teams[t], nummer(ex, 0.1, 0.86), ey); p.besitz = t; p.halter = wer === s.id && t === b ? naechster({ ...ich, elf: ich.elf.filter(x => x.id !== s.id) }, ex, ey) : wer; p.zone = t === b ? 2 : 0; p.seite = ey < 0.32 ? 0 : ey > 0.68 ? 2 : 1;
  };
  if (art !== 'freistoss') merkeChance(p, b, p.seite, xg, p.konter || frei === 2, hoch);
  p.konter = false; p.frei = 0; p.vorher = null; p.halter = null;
  if (fest?.ausgang === 'verloren') { const d = naechster(er, b === 0 ? 1 - sx : sx, b === 0 ? 1 - sy : sy); mann(er, d)!.note += 0.03; p.zug.push({ art: 'dribbling', team: b, von: s.id, gegner: d, ok: false, x: sx, y: sy }); p.besitz = g; p.zone = 0; p.halter = d; return; }
  if (fest?.ausgang === 'abseits') { p.werte[b].abseits = (p.werte[b].abseits ?? 0) + 1; p.zug.push({ art: 'abseits', team: b, von: s.id, ok: false, x: sx, y: sy }); melde(p, 'abseits', b, `Abseits: ${wer} startet zu früh.`, s.id); ruhenderBall(p, 'indirekt', g, naechster(er, b === 0 ? 1 - sx : sx, b === 0 ? 1 - sy : sy), sx, sy); p.zone = 0; return; }
  if (!fest && art !== 'fern' && art !== 'freistoss' && z.chance(0.011)) {
    // Der Ball ist im Netz, der Treffer zählt aber nicht. Knappe Fälle klärt der VAR, sonst hebt der Assistent die Fahne.
    schuss('tor', { zurueck: true }); const handspiel = z.chance(0.2), grund = handspiel ? 'Handspiel' : 'Abseits', spaet = p.regel?.var && z.chance(0.65);
    if (!handspiel) p.werte[b].abseits = (p.werte[b].abseits ?? 0) + 1;
    if (spaet) { p.ausfall = (p.ausfall ?? 0) + 110; p.zug.push({ art: 'var', team: b, von: s.id, ok: false, x: p.ballX, y: p.ballY, grund: `Tor, mögliches ${grund}`, text: `Kein Tor: ${grund}` }); melde(p, 'var', b, `Das Tor von ${wer} zählt nach Videobeweis nicht: ${grund}.`, s.id); }
    else { p.zug.push({ art: 'abseits', team: b, von: s.id, ok: false, x: p.ballX, y: p.ballY, ...(handspiel && { text: 'Handspiel' }) }); melde(p, 'abseits', b, `${wer} trifft, aber der Schiedsrichter hatte schon gepfiffen: ${grund}. Es bleibt beim ${p.tore[0]}:${p.tore[1]}.`, s.id); }
    ruhenderBall(p, handspiel ? 'freistoss' : 'indirekt', g, tw1, b === 0 ? 0.92 : 0.08, 0.5); p.zone = 0; return;
  }
  const we = p.werte[b]; we.schuesse++; we.xg += xg;
  if (fest ? fest.ausgang === 'tor' : z.chance(Math.min(0.85, tor))) {
    treffer(w, p, m, v ? mann(ich, v.id) : undefined);
    const wie = hoch ? z.aus(['köpft nach einer Flanke ein', 'trifft per Kopf']) : allein ? z.aus(['läuft der Abwehr davon und trifft', 'behält allein vor dem Torwart die Nerven']) : art === 'freistoss' ? z.aus(['verwandelt einen direkten Freistoß', 'zirkelt den Freistoß über die Mauer ins Tor']) : art === 'fern' ? z.aus(['trifft aus der Distanz', 'zieht von der Strafraumgrenze ab und trifft'])
      : art === 'dribbling' ? z.aus(['setzt sich im Dribbling durch und trifft', 'lässt seinen Gegenspieler stehen und schiebt ein']) : xg > 0.3 ? z.aus(['schiebt aus kurzer Distanz ein', 'muss nur noch vollenden']) : z.aus(['trifft mit einem platzierten Schuss', 'lässt dem Torwart keine Chance']);
    melde(p, 'tor', b, `Tor! ${wer} ${wie}.${v ? ` Vorlage: ${v.name}.` : ''} Neuer Stand ${p.tore[0]}:${p.tore[1]}.`, s.id, v?.id);
    schuss('tor');
    if (p.regel?.var && z.chance(0.05)) { p.ausfall = (p.ausfall ?? 0) + 80; const grund = z.aus(['mögliches Abseits', 'mögliches Foul', 'mögliches Handspiel']); p.zug.push({ art: 'var', team: b, von: s.id, ok: true, x: p.ballX, y: p.ballY, grund: `Tor, ${grund}`, text: 'Das Tor zählt' }); melde(p, 'var', b, `Der VAR prüft den Treffer (${grund}). Das Tor zählt.`); }
    return zumAnstoss(p);
  }
  const keeper = er.elf.find(x => FORMATIONEN[er.formation][x.platz].pos === 'TW'), wurf = z.next(); nachChance(w, p, m, xg);
  // Fernschüsse und Schüsse im Gedränge bleiben oft an einem Verteidiger hängen. Allein vor dem Torwart steht niemand mehr im Weg.
  const block = allein ? 0.08 : art === 'fern' ? 0.42 : hoch ? 0.14 : art === 'freistoss' ? 0.3 : 0.32, halt = block + (1 - block) * 0.36, los = !fest ? wurf : fest.ausgang === 'geblockt' ? 0 : fest.ausgang === 'gehalten' ? block : 1;
  if (los < block) {
    const d = art === 'freistoss' ? naechster(er, 0.1, 0.5) : gegenspieler(w, p, z, b === 0 ? sx : 1 - sx, b === 0 ? sy : 1 - sy), rutscht = art !== 'freistoss' && !hoch && z.chance(0.3 * er.k.w.graetsche);
    zaehle(we, 'geblockt'); mann(er, d)!.note += 0.06; if (rutscht) zaehle(p.werte[g], 'graetschen'); if (xg > 0.17) melde(p, 'chance', b, `${wer} zieht ab, doch ${w.spieler[d].name} wirft sich ${rutscht ? 'mit einer Grätsche ' : ''}dazwischen.`, s.id);
    schuss('geblockt', { gegner: d, ...(rutscht && { graetsche: true }) });
    if (z.chance(0.32)) ecke(p, z, d); else { p.besitz = b; abpraller(0.4); } return;
  }
  if (los < halt) {
    we.aufsTor++; m.note += 0.05; if (keeper) keeper.note += 0.12 + xg * 0.6;
    if (xg > 0.12) melde(p, 'chance', b, `${wer} ${art === 'freistoss' ? 'zirkelt den Freistoß aufs Tor' : hoch ? 'köpft aufs Tor' : allein ? 'läuft allein aufs Tor zu' : 'prüft den Torwart'}${keeper ? `, doch ${w.spieler[keeper.id].name} hält` : ''}.`, s.id);
    // Der Torwart hält fest, lenkt zur Ecke oder lässt nach vorn abprallen.
    schuss('gehalten'); const los2 = z.next(); if (los2 < 0.3) ecke(p, z, tw1); else zumTorwart(); return;
  }
  m.note -= xg * 0.5;
  if (fest ? fest.ausgang === 'pfosten' : z.chance(0.055)) { melde(p, 'chance', b, z.aus([`${wer} trifft den Pfosten.`, `${wer} trifft die Latte.`]), s.id); schuss('pfosten'); if (z.chance(0.55)) { p.ballX = b === 0 ? 0.93 : 0.07; abpraller(0.3); } else { ruhenderBall(p, 'abstoss', g, tw1, b === 0 ? 0.95 : 0.05, p.ballY < 0.5 ? 0.42 : 0.58); p.zone = 0; } return; }
  if (xg > 0.17) melde(p, 'chance', b, hoch ? z.aus([`${wer} köpft knapp vorbei.`, `${wer} setzt den Kopfball über das Tor.`]) : z.aus([`${wer} vergibt eine große Chance.`, `${wer} schießt knapp vorbei.`, `${wer} trifft nur das Außennetz.`]), s.id);
  // Hat kein Gegner den Ball berührt, gibt es Abstoß und keine Ecke.
  schuss('vorbei'); ruhenderBall(p, 'abstoss', g, tw1, b === 0 ? 0.95 : 0.05, p.ballY < 0.5 ? 0.42 : 0.58); p.zone = 0;
}
/** Grundwert der Torchance. Zusammen mit Elfmetern und direkten Freistößen ergibt das rund drei Tore je Spiel. */
const GRUNDCHANCE = -2.565;

/** `t` ist das Team, das foult. Der Gefoulte bekommt Freistoß oder, im Strafraum, Elfmeter. */
function foul(w: Welt, p: Partie, z: Zufall, t: 0 | 1, taeter?: string, taktisch = false) {
  const b = p.besitz, team = p.teams[t], ich = p.teams[b], opfer = p.halter!, ex = t === 0 ? p.ballX : 1 - p.ballX, ey = t === 0 ? p.ballY : 1 - p.ballY,
    // Es foult meist, wer in der Nähe des Balls ist.
    s = taeter ? w.spieler[taeter] : waehle(w, team, z, (pos, s, y, x) => FOUL[pos] * (s.attr[20] / 65) * (1 + (mann(team, s.id)?.wut ?? 0) * 1.5) * (mann(team, s.id)?.gelb ? 0.7 : 1) * (team.anweisungen[s.id] === 'härter' ? 2 : 1) / (0.03 + abstand({ x, y }, ex, ey) ** 2)), m = mann(team, s.id)!, rutscht = !!taeter && !taktisch || z.chance(0.2 * team.k.w.graetsche), video = !!p.regel?.var, verein = w.vereine[team.verein].name;
  const strafraum = p.zone === 2 && (b === 0 ? p.ballX : 1 - p.ballX) > 0.68 && z.chance(0.062 * (p.frei === 2 ? 2 : p.frei ? 1.5 : 1)), wx = strafraum ? 0.87 + z.next() * 0.07 : b === 0 ? p.ballX : 1 - p.ballX, wy = strafraum ? nummer((b === 0 ? p.ballY : 1 - p.ballY) + (z.next() - 0.5) * 0.2, 0.24, 0.76) : b === 0 ? p.ballY : 1 - p.ballY;
  p.ballX = b === 0 ? wx : 1 - wx; p.ballY = b === 0 ? wy : 1 - wy; const x = p.ballX, y = p.ballY;
  const zeige = (art: 'gelb' | 'rot' | 'var', ok = true, mehr: Partial<Zug> = {}) => p.zug.push({ art, team: t, von: s.id, ok, x, y, ...mehr });
  p.zug.push({ art: 'foul', team: b, von: opfer, gegner: s.id, ok: true, x, y, ...(rutscht && { graetsche: true }) }); if (rutscht) zaehle(p.werte[t], 'graetschen');
  if (strafraum) {
    const lauf = z.next(), gefoult = w.spieler[opfer].name, pruefung = (grund: string, text: string, ok: boolean) => { p.ausfall = (p.ausfall ?? 0) + 110; zeige('var', ok, { grund, text }); };
    if (lauf < 0.22 && !video) { melde(p, 'elfmeter', b, `${gefoult} fällt im Strafraum, doch der Schiedsrichter lässt weiterspielen. Einen Videobeweis gibt es hier nicht.`, opfer); p.zug.pop(); p.besitz = t; p.zone = 0; p.halter = torwart(team); p.konter = false; p.frei = 0; return; }
    if (lauf > 0.9 && video) { melde(p, 'var', b, `Elfmeter für ${w.vereine[ich.verein].name}? Der VAR greift ein, der Schiedsrichter nimmt die Entscheidung zurück.`); pruefung('Elfmeter nach Zweikampf', 'Kein Elfmeter', false); ruhenderBall(p, 'ball', t, torwart(team), x, y); p.zone = 0; return; }
    if (lauf < 0.22) { pruefung('Foul im Strafraum', 'Elfmeter', true); melde(p, 'var', b, `Der VAR meldet sich: ${s.name} hat ${gefoult} im Strafraum gefoult.`); }
  }
  p.werte[t].fouls++; p.konter = false; const karten = +m.gelb;
  karte: {
    const rot = z.chance(strafraum ? 0.03 : rutscht ? 0.008 : 0.0025), kontrolle = video ? z.next() : 1;
    if (rot && kontrolle > 0.12) {
      if (kontrolle < 0.35) { p.ausfall = (p.ausfall ?? 0) + 110; zeige('gelb'); zeige('var', false, { grund: 'Grobes Foul', text: 'Rot statt Gelb' }); }
      zeige('rot'); platzverweis(w, p, t, m, `Rote Karte für ${s.name} ${strafraum ? 'nach einer Notbremse' : 'nach grobem Foulspiel'}${kontrolle < 0.35 ? ', entschieden nach Videobeweis' : ''}.`); break karte;
    }
    if (rot) { p.ausfall = (p.ausfall ?? 0) + 110; zeige('rot'); zeige('var', false, { grund: 'Platzverweis', text: 'Gelb statt Rot' }); melde(p, 'var', t, `Die Rote Karte für ${s.name} wird nach Videobeweis zurückgenommen, es bleibt bei Gelb.`, s.id); if (m.gelb) break karte; }
    else if (!z.chance((m.gelb ? 0.025 : strafraum ? 0.4 : taktisch ? 0.75 : rutscht ? 0.27 : 0.145) + (m.wut ?? 0) * 0.1 + Math.max(0, team.pressing) * 0.02)) break karte;
    // Seit 2026/27 darf der VAR auch bei einer klar falschen zweiten Gelben Karte eingreifen.
    if (m.gelb && video && z.chance(0.08)) { p.ausfall = (p.ausfall ?? 0) + 110; zeige('gelb'); zeige('var', false, { grund: 'Zweite Gelbe Karte', text: 'Keine Karte' }); melde(p, 'var', t, `Die zweite Gelbe Karte für ${s.name} wird nach Videobeweis zurückgenommen.`, s.id); break karte; }
    p.ausfall = (p.ausfall ?? 0) + 20;
    if (m.gelb) { zeige('rot', true, { text: 'Gelb-Rot' }); platzverweis(w, p, t, m, `Gelb-Rot für ${s.name}.`); break karte; }
    m.gelb = true; m.note -= 0.2; if (!rot) zeige('gelb'); melde(p, 'gelb', t, taktisch ? `Taktisches Foul gegen den Konter, Gelb für ${s.name} (${verein}).` : `Gelbe Karte für ${s.name} (${verein}).`, s.id);
  }
  nachFoul(w, p, m, mann(ich, opfer), +m.gelb > karten);
  if (strafraum) {
    melde(p, 'elfmeter', b, `Elfmeter für ${w.vereine[ich.verein].name}! ${s.name} hat ${w.spieler[opfer].name} gefoult.`, opfer);
    ruhenderBall(p, 'elfmeter', b, spezialist(ich, punktgenau, 'elfmeter'), b === 0 ? 0.895 : 0.105, 0.5); p.zone = 2; p.seite = 1; return;
  }
  // Gefährliches Spiel und Behinderung ohne Kontakt führen zu einem indirekten Freistoß.
  const zone = p.zone, indirekt = z.chance(0.04), nah = zone === 2 && Math.abs(wy - 0.5) < 0.27;
  if (zone === 2) melde(p, 'freistoss', b, `${indirekt ? 'Indirekter Freistoß' : 'Freistoß'} für ${w.vereine[ich.verein].name} in guter Position nach Foul von ${s.name}.`, opfer);
  ruhenderBall(p, indirekt ? 'indirekt' : 'freistoss', b, zone === 2 ? spezialist(ich, k => nah ? k.schuss + k.ruhe * 0.4 : k.flanke, 'freistoss') : opfer, x, y); p.zone = zone;
}
function platzverweis(w: Welt, p: Partie, t: 0 | 1, m: Mann, text: string) {
  const team = p.teams[t]; m.note -= 1.5; melde(p, 'rot', t, text, m.id); entferne(team, m.id); nachPlatzverweis(w, p, t); wecke(p); team.k = kraefte(w, team);
}
function entferne(t: Team, id: string) { fertigeMaenner(t).push(mann(t, id)!); t.elf = t.elf.filter(m => m.id !== id); t.raus.push(id); }
/** Ausgewechselte Spieler mit ihrer Note, für die Statistik nach dem Spiel. */
export const fertigeMaenner = (t: Team & { fertige?: Mann[] }) => (t.fertige ??= []);

function bester(l: Spieler[], pos: Pos): Spieler | undefined {
  let b: Spieler | undefined, hoch = -Infinity; for (const s of l) { const x = staerkeAuf(s, pos); if (x > hoch) { hoch = x; b = s; } } return b;
}
/** Müdigkeit, Verletzungen und Wechsel. Gibt true zurück, wenn das Spiel wegen einer Verletzung unterbrochen wurde. */
function minuteVorbei(w: Welt, p: Partie, z: Zufall): boolean {
  let unterbrochen = false;
  for (const i of [0, 1] as const) {
    const t = p.teams[i];
    for (const m of t.elf) {
      const s = w.spieler[m.id]; beruhige(m);
      // Wer dem Ball hinterherläuft, verbraucht mehr Kraft.
      m.fit = Math.max(20, m.fit - (0.52 - s.attr[10] / 330) * t.k.w.kraft * LAUFARBEIT[FORMATIONEN[t.formation][m.platz].pos] * (p.besitz === i ? 0.94 : 1.06) * (t.anweisungen[m.id] === 'schonen' ? 0.6 : 1));
    }
    if (p.schritt % 15 === 0) { t.k = kraefte(w, t); const l = stimmungsbild(w, p, i); if (l) melde(p, 'emotion', i, l.text, l.spieler); }
    const opfer = z.chance(0.0021 * DICHTE * (1 + t.pressing * 0.1)) ? z.aus(t.elf) : null;
    if (opfer && trifft(z, w.spieler[opfer.id], w.datum, opfer.fit)) {
      const m = opfer, s = w.spieler[m.id];
      p.zug.push({ art: 'behandlung', team: i, von: s.id, ok: true, x: p.ballX, y: p.ballY, text: 'Verletzung' }); unterbrochen = true;
      scheideAus(w, p, i, m.id, `${s.name} (${w.vereine[t.verein].name}) verletzt sich und kann nicht weiterspielen.`);
    }
    const min = p.schritt > p.ende1 ? 45 + (p.schritt - p.ende1) / 3 : 0;
    if (t.ki) fuehre(w, p, i, z); else if (min >= 70 && Math.floor(min) % 3 === 0) schlussphase(w, p, i);
  }
  return unterbrochen;
}

/** Wechselt aus. Wirft einen Fehler mit verständlicher Begründung, wenn der Wechsel nicht erlaubt ist. */
export function wechsle(w: Welt, p: Partie, i: 0 | 1, raus: string, rein: string) {
  const t = p.teams[i], m = mann(t, raus);
  if (p.fertig) throw new Error('Das Spiel ist beendet.');
  if (p.elfer) throw new Error('Im Elfmeterschießen darf nicht mehr gewechselt werden.');
  if (!m) throw new Error('Dieser Spieler steht nicht auf dem Platz.');
  if (!t.bank.includes(rein)) throw new Error('Dieser Spieler sitzt nicht auf der Bank.');
  if (t.wechsel >= maxWechsel(p)) throw new Error(`Alle ${maxWechsel(p)} Wechsel sind aufgebraucht.`);
  p.ausfall = (p.ausfall ?? 0) + 25; const platz = m.platz; entferne(t, raus); t.wechsel++; t.bank = t.bank.filter(x => x !== rein);
  t.elf.push({ id: rein, platz, fit: w.spieler[rein].fit, seit: p.schritt, gelb: false, note: 6.4 }); t.k = kraefte(w, t);
  melde(p, 'wechsel', i, `Wechsel bei ${w.vereine[t.verein].name}: ${w.spieler[rein].name} kommt für ${w.spieler[raus].name}.`, rein);
}
/** Meldung über eine Umstellung im Ticker */
export const meldeTaktik = (p: Partie, i: 0 | 1, text: string) => melde(p, 'taktik', i, text);
/** Für Mannschaften des Nutzers: stellt in den letzten 20 Minuten auf die vorbereitete Spielidee um und bei verändertem Spielstand wieder zurück. */
function schlussphase(w: Welt, p: Partie, i: 0 | 1) {
  const t = p.teams[i], lage = Math.sign(p.tore[i] - p.tore[1 - i]) as -1 | 0 | 1; if (!t.plan || lage === (t.lage ?? 0)) return; t.lage = lage;
  const idee = lage > 0 ? t.plan.fuehrung : lage < 0 ? t.plan.rueckstand : undefined; t.vorher ??= { stil: t.stil, vorgaben: t.vorgaben, ausrichtung: t.ausrichtung, pressing: t.pressing };
  if (idee && TAKTIKEN[idee]) { const x = TAKTIKEN[idee]; t.stil = idee; t.vorgaben = vorgabenVon({ stil: idee }); t.ausrichtung = x.ausrichtung ?? 0; t.pressing = x.pressing; melde(p, 'taktik', i, `${w.vereine[t.verein].name} stellt um: ${x.name}.`); }
  else Object.assign(t, t.vorher);
  t.k = kraefte(w, t);
}
export type Eingriff = Partial<Pick<Taktik, 'formation' | 'ausrichtung' | 'pressing' | 'anweisungen' | 'stil' | 'vorgaben' | 'rollen' | 'schuetzen'>>;
/** Taktik während des Spiels ändern. Bei neuer Formation werden die Spieler passend umgestellt. */
export function aendereTaktik(w: Welt, p: Partie, i: 0 | 1, neu: Eingriff) {
  if (p.fertig) throw new Error('Das Spiel ist beendet.');
  const t = p.teams[i];
  if (neu.formation && neu.formation !== t.formation) {
    if (!FORMATIONEN[neu.formation]) throw new Error('Unbekannte Formation.');
    const auf = t.elf.map(m => ({ ...w.spieler[m.id], fit: 100, form: 0, phase: undefined, verletzt: null, sperre: 0 })), { elf } = besteElf(auf, neu.formation);
    t.formation = neu.formation;
    for (const m of t.elf) m.platz = elf.indexOf(m.id);
    melde(p, 'taktik', i, `${w.vereine[t.verein].name} stellt auf ${formationsname(neu.formation)} um.`);
  }
  // Wer selbst eingreift, hebt den vorbereiteten Plan für dieses Spiel auf.
  if (neu.stil || neu.vorgaben || neu.ausrichtung !== undefined || neu.pressing !== undefined) { delete t.plan; delete t.vorher; }
  if (neu.stil) { const x = { ...t } as unknown as Taktik; setzeIdee(x, neu.stil); t.stil = x.stil; t.ausrichtung = x.ausrichtung; t.pressing = x.pressing; t.vorgaben = vorgabenVon(x); melde(p, 'taktik', i, `${w.vereine[t.verein].name} stellt um: ${TAKTIKEN[neu.stil].name}.`); }
  if (neu.vorgaben) { const x = { stil: t.stil, vorgaben: t.vorgaben }; setzeVorgaben(x, neu.vorgaben); t.vorgaben = vorgabenVon(x); }
  if (neu.rollen) t.rollen = { ...neu.rollen }; if (neu.schuetzen) t.schuetzen = { ...neu.schuetzen };
  if (neu.ausrichtung !== undefined) t.ausrichtung = neu.ausrichtung;
  if (neu.pressing !== undefined) t.pressing = neu.pressing;
  if (neu.anweisungen) t.anweisungen = neu.anweisungen;
  if (neu.formation || neu.stil || neu.vorgaben || neu.ausrichtung !== undefined || neu.pressing !== undefined) neueGrundlage(p, t);
  t.k = kraefte(w, t);
}
export function berechneKomplett(w: Welt, s: Spiel): Partie { const p = neuePartie(w, s); while (schritt(w, p)); return p; }
export const gespielteMinuten = (p: Partie, m: Mann, bis = p.spielende ?? p.schritt) => { const ende = p.ende3 ?? p.ende2, voll = p.ende3 ? 120 : 90; return Math.min(voll, Math.max(1, Math.round((bis - m.seit) / ende * voll))); };
