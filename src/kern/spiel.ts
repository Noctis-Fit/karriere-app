/**
 * Spielberechnung in Schritten von 20 Sekunden. Jeder Schritt ist eine Aktion des ballführenden Teams.
 * Live-Ansicht und Sofortberechnung nutzen dieselbe Funktion `schritt`, daher gelten dieselben Regeln.
 */
import { FORMATIONEN } from './formationen.ts';
import { staerkeAuf } from './staerke.ts';
import { besteElf } from './aufstellung.ts';
import type { Anweisung, Ereignis, EreignisArt, Pos, Spiel, Spieler, Taktik, TeamWerte, Verein, Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';

export interface Mann { id: string; platz: number; fit: number; seit: number; gelb: boolean; note: number }
export interface Team {
  verein: string; formation: string; ausrichtung: -1 | 0 | 1; pressing: -1 | 0 | 1;
  elf: Mann[]; bank: string[]; raus: string[]; wechsel: number; ki: boolean; anweisungen: Record<string, Anweisung>;
  k: Kraefte;
}
/** Stärken eines Teams je Mannschaftsteil. Flanken: 0 = links, 1 = Mitte, 2 = rechts (aus eigener Sicht). */
interface Kraefte { aufbau: number; mitte: number; angriff: [number, number, number]; abwehr: [number, number, number]; tw: number }
export interface Partie {
  id: string; teams: [Team, Team]; schritt: number; ende1: number; ende2: number; pause: boolean; fertig: boolean;
  besitz: 0 | 1; zone: 0 | 1 | 2; seite: 0 | 1 | 2; halter: string | null; ballX: number; ballY: number; konter: boolean;
  tore: [number, number]; hz: [number, number]; werte: [TeamWerte, TeamWerte]; ereignisse: Ereignis[]; zufall: number;
}
export const MAX_WECHSEL = 5;
const HEIMVORTEIL = 2;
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
  const p: Partie = {
    id: s.id, teams: [team(s.h), team(s.a)], schritt: 0, ende1: 135 + z.zahl(2, 10), ende2: 0, pause: false, fertig: false,
    besitz: z.chance(0.5) ? 0 : 1, zone: 0, seite: 1, halter: null, ballX: 0.5, ballY: 0.5, konter: false,
    tore: [0, 0], hz: [0, 0], werte: [leer(), leer()], ereignisse: [], zufall: 0,
  };
  p.ende2 = p.ende1 + 135 + z.zahl(8, 22);
  p.zufall = z.s;
  for (const t of p.teams) t.k = kraefte(w, t);
  melde(p, 'anstoss', null, `Anpfiff im ${w.vereine[s.h].stadion}.`);
  return p;
}
const istKi = (w: Welt, v: Verein) => w.modus !== 'trainer' || v.id !== w.verein;

export function minute(p: Partie): string {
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
  const pl = FORMATIONEN[t.formation], su = { aufbau: 0, mitte: 0, aufbauG: 0, mitteG: 0 };
  const an = [0, 0, 0], anG = [0, 0, 0], ab = [0, 0, 0], abG = [0, 0, 0]; let tw = 15;
  for (const m of t.elf) {
    const { pos, y } = pl[m.platz], s = w.spieler[m.id], anw = t.anweisungen[m.id], v = wirksam(s, pos, m.fit, anw);
    if (pos === 'TW') tw = v;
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
    angriff: [0, 1, 2].map(c => mittel(an[c], anG[c], NORM.angriff * (c === 1 ? 1.25 : 0.8), 3) + a * 2.6) as [number, number, number],
    abwehr: [0, 1, 2].map(c => mittel(ab[c], abG[c], NORM.abwehr * (c === 1 ? 1.35 : 0.65), 3) - a * 2.4) as [number, number, number],
    tw,
  };
}

const mann = (t: Team, id: string) => t.elf.find(m => m.id === id);
function waehle(w: Welt, t: Team, z: Zufall, g: (pos: Pos, s: Spieler, y: number) => number, ausser?: string) {
  const pl = FORMATIONEN[t.formation], l = t.elf.filter(m => m.id !== ausser);
  return w.spieler[z.gewichtet(l, m => g(pl[m.platz].pos, w.spieler[m.id], pl[m.platz].y)).id];
}
const SCHUETZE: Record<Pos, number> = { TW: 0, IV: 0.25, RV: 0.25, LV: 0.25, DM: 0.4, ZM: 0.8, OM: 1.7, RA: 2, LA: 2, ST: 3.4 };
const VORLAGE: Record<Pos, number> = { TW: 0.03, IV: 0.2, RV: 1, LV: 1, DM: 0.7, ZM: 1.3, OM: 2.2, RA: 2, LA: 2, ST: 1 };
const FOUL: Record<Pos, number> = { TW: 0.05, IV: 1.4, RV: 1.1, LV: 1.1, DM: 1.6, ZM: 1.1, OM: 0.6, RA: 0.6, LA: 0.6, ST: 0.7 };

/** Führt einen Schritt aus. Gibt false zurück, sobald das Spiel beendet ist. */
export function schritt(w: Welt, p: Partie): boolean {
  if (p.fertig) return false;
  if (p.pause) { p.pause = false; p.besitz = p.besitz ? 0 : 1; p.zone = 0; p.ballX = p.ballY = 0.5; }
  const z = new Zufall(p.zufall); p.schritt++;
  const b = p.besitz, g = (1 - b) as 0 | 1, ich = p.teams[b], er = p.teams[g];
  p.werte[b].besitz++;
  if (p.schritt % 3 === 0) minuteVorbei(w, p, z);
  // Wer führt, verwaltet den Vorsprung. Wer zurückliegt, geht mehr Risiko ein.
  const stand = Math.max(-2, Math.min(2, p.tore[b] - p.tore[g]));
  const heim = (b === 0 ? HEIMVORTEIL : -HEIMVORTEIL) - stand * 4;
  const verliere = (zone: 0 | 1 | 2, konter: boolean) => { p.besitz = g; p.zone = zone; p.konter = konter; };
  if (z.chance(0.075)) foul(w, p, z, g);
  else if (p.zone === 0) {
    // Hohes Pressing stört den Aufbau, öffnet aber Räume, wenn es überspielt wird.
    const q = sig(1.05 + (ich.k.aufbau - er.k.mitte + heim) / 48 - er.pressing * 0.24);
    if (z.chance(q)) { p.zone = 1; p.konter = er.pressing > 0 && z.chance(0.22); } else verliere(er.pressing > 0 && z.chance(0.35) ? 2 : 1, er.pressing > 0);
  } else if (p.zone === 1) {
    const q = sig(-0.12 + (ich.k.mitte - er.k.mitte + heim) / 48 + (p.konter ? 0.55 : 0));
    if (z.chance(q)) { p.zone = 2; p.seite = z.aus([0, 1, 1, 2] as const); }
    else if (z.chance(0.45)) p.zone = 0; else verliere(1, ich.ausrichtung > 0 && z.chance(0.4));
  } else {
    // Unsere linke Seite trifft auf die rechte Abwehrseite des Gegners.
    const kraft = ich.k.angriff[p.seite] - er.k.abwehr[2 - p.seite] + heim;
    if (z.chance(sig(-0.66 + kraft / 41 + (p.konter ? 0.4 : 0)))) abschluss(w, p, z, kraft);
    else if (z.chance(0.3)) { p.zone = 1; p.konter = false; } else verliere(0, z.chance(0.15 + Math.max(0, ich.ausrichtung) * 0.15));
  }
  // Ballposition für die 2D-Ansicht, immer aus Sicht des Heimteams (0 = eigenes Tor)
  const jetzt = p.teams[p.besitz], x = [0.24, 0.5, 0.77][p.zone] + (z.next() - 0.5) * 0.16, y = p.zone === 2 ? [0.17, 0.5, 0.83][p.seite] + (z.next() - 0.5) * 0.2 : 0.15 + z.next() * 0.7;
  p.ballX = p.besitz === 0 ? x : 1 - x; p.ballY = p.besitz === 0 ? y : 1 - y;
  const pl = FORMATIONEN[jetzt.formation];
  let nah = 9; for (const m of jetzt.elf) { const q = pl[m.platz], d = (q.x + 0.08 - x) ** 2 + ((q.y - y) * 0.65) ** 2; if (d < nah) { nah = d; p.halter = m.id; } }
  p.zufall = z.s;
  if (p.schritt === p.ende1) { p.pause = true; p.hz = [...p.tore]; melde(p, 'halbzeit', null, `Halbzeit. Es steht ${p.tore[0]}:${p.tore[1]}.`); for (const t of [0, 1] as const) if (p.teams[t].ki) kiWechsel(w, p, t, z); p.zufall = z.s; }
  if (p.schritt >= p.ende2) { p.fertig = true; melde(p, 'ende', null, `Abpfiff. Endstand ${p.tore[0]}:${p.tore[1]}.`); }
  return !p.fertig;
}

function abschluss(w: Welt, p: Partie, z: Zufall, kraft: number) {
  const b = p.besitz, g = (1 - b) as 0 | 1, ich = p.teams[b], er = p.teams[g], hoch = p.seite !== 1 && z.chance(0.5);
  const s = waehle(w, ich, z, (pos, x) => SCHUETZE[pos] * (x.attr[hoch ? 5 : 4] / 70) ** 3);
  const v = z.chance(0.76) ? waehle(w, ich, z, (pos, x, y) => VORLAGE[pos] * (x.attr[2] / 70) ** 3 * (p.seite === 1 ? 1 : Math.max(0.15, 1 - Math.abs(y - (p.seite ? 0.9 : 0.1)) * 1.6)), s.id) : null;
  const xg = Math.min(0.62, Math.max(0.02, Math.exp(-2.29 + kraft / 95 + z.normal() * 0.72 + (p.konter ? 0.25 : 0))));
  const koennen = s.attr[hoch ? 5 : 4] * 0.7 + s.attr[22] * 0.3;
  const tor = xg * Math.exp((koennen - 74) / 75 - (er.k.tw - 74) / 70);
  const we = p.werte[b]; we.schuesse++; we.xg += xg;
  const m = mann(ich, s.id)!, wer = `${s.name} (${w.vereine[ich.verein].name})`;
  p.konter = false;
  if (z.chance(Math.min(0.85, tor))) {
    we.aufsTor++; p.tore[b]++; m.note += 1; if (v) mann(ich, v.id)!.note += 0.6;
    for (const x of er.elf) x.note -= FORMATIONEN[er.formation][x.platz].x < 0.3 ? 0.2 : 0.08;
    for (const x of ich.elf) x.note += 0.07;
    const wie = hoch ? z.aus(['köpft nach einer Flanke ein', 'trifft per Kopf']) : xg > 0.3 ? z.aus(['schiebt aus kurzer Distanz ein', 'muss nur noch vollenden']) : z.aus(['trifft mit einem platzierten Schuss', 'zieht ab und trifft', 'lässt dem Torwart keine Chance']);
    melde(p, 'tor', b, `Tor! ${wer} ${wie}.${v ? ` Vorlage: ${v.name}.` : ''} Neuer Stand ${p.tore[0]}:${p.tore[1]}.`, s.id, v?.id);
    p.besitz = g; p.zone = 1; return;
  }
  if (z.chance(0.36)) {
    we.aufsTor++; m.note += 0.05; const tw = er.elf.find(x => FORMATIONEN[er.formation][x.platz].pos === 'TW'); if (tw) tw.note += 0.12 + xg * 0.6;
    if (xg > 0.12) melde(p, 'chance', b, `${wer} prüft den Torwart${tw ? `, doch ${w.spieler[tw.id].name} hält` : ''}.`, s.id);
  } else { m.note -= xg * 0.5; if (xg > 0.17) melde(p, 'chance', b, z.aus([`${wer} vergibt eine große Chance.`, `${wer} schießt knapp vorbei.`, `${wer} trifft nur das Außennetz.`]), s.id); }
  if (z.chance(0.38)) { we.ecken++; p.zone = 2; p.seite = 1; if (z.chance(0.6)) { p.besitz = g; p.zone = 0; } } else { p.besitz = g; p.zone = 0; }
}

/** `t` ist das Team, das foult. */
function foul(w: Welt, p: Partie, z: Zufall, t: 0 | 1) {
  const team = p.teams[t], s = waehle(w, team, z, (pos, x) => FOUL[pos] * (x.attr[20] / 65) * (team.anweisungen[x.id] === 'härter' ? 2 : 1));
  p.werte[t].fouls += 1; p.konter = false; const m = mann(team, s.id)!;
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
      const neu = t.wechsel < MAX_WECHSEL && t.bank.map(id => w.spieler[id]).sort((a, b) => staerkeAuf(b, pos) - staerkeAuf(a, pos))[0];
      if (neu) wechsle(w, p, i, m.id, neu.id); else { entferne(t, m.id); t.k = kraefte(w, t); }
    }
    const min = p.schritt > p.ende1 ? 45 + (p.schritt - p.ende1) / 3 : 0;
    if (t.ki && min >= 58 && min < 90 && Math.floor(min) % 8 === 2) kiWechsel(w, p, i, z);
  }
}

/** Wechselt aus. Wirft einen Fehler mit verständlicher Begründung, wenn der Wechsel nicht erlaubt ist. */
export function wechsle(w: Welt, p: Partie, i: 0 | 1, raus: string, rein: string) {
  const t = p.teams[i], m = mann(t, raus);
  if (p.fertig) throw new Error('Das Spiel ist beendet.');
  if (!m) throw new Error('Dieser Spieler steht nicht auf dem Platz.');
  if (!t.bank.includes(rein)) throw new Error('Dieser Spieler sitzt nicht auf der Bank.');
  if (t.wechsel >= MAX_WECHSEL) throw new Error(`Alle ${MAX_WECHSEL} Wechsel sind aufgebraucht.`);
  const platz = m.platz; entferne(t, raus); t.wechsel++; t.bank = t.bank.filter(x => x !== rein);
  t.elf.push({ id: rein, platz, fit: w.spieler[rein].fit, seit: p.schritt, gelb: false, note: 6.4 }); t.k = kraefte(w, t);
  melde(p, 'wechsel', i, `Wechsel bei ${w.vereine[t.verein].name}: ${w.spieler[rein].name} kommt für ${w.spieler[raus].name}.`, rein);
}
function kiWechsel(w: Welt, p: Partie, i: 0 | 1, z: Zufall) {
  const t = p.teams[i], pl = FORMATIONEN[t.formation], diff = p.tore[i] - p.tore[1 - i], spaet = p.schritt > p.ende1 + 75;
  if (spaet) { const neu = diff < 0 ? 1 : diff > 0 && p.schritt > p.ende1 + 105 ? -1 : 0; if (neu !== t.ausrichtung) { t.ausrichtung = neu; t.k = kraefte(w, t); } }
  if (t.wechsel >= MAX_WECHSEL || !t.bank.length) return;
  const kandidaten = t.elf.filter(m => pl[m.platz].pos !== 'TW').map(m => {
    const pos = pl[m.platz].pos, neu = t.bank.map(id => w.spieler[id]).filter(s => s.pos !== 'TW').sort((a, b) => staerkeAuf(b, pos) - staerkeAuf(a, pos))[0];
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
export const gespielteMinuten = (p: Partie, m: Mann, bis = p.schritt) => Math.min(90, Math.max(1, Math.round((bis - m.seit) / p.ende2 * 90)));
