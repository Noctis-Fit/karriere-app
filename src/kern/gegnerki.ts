/**
 * Der Trainer am Spielfeldrand, für alle Mannschaften, die der Computer führt. Etwa alle acht Minuten schaut er auf Spielstand, Zeit, Kräfte und darauf,
 * woher die Chancen des Gegners kommen. Danach greift er an, sichert ab, antwortet auf die Taktik des Gegners oder wechselt aus.
 * Er weiß nur, was man auf dem Platz sieht. Wie schnell er reagiert, hängt an seinem Können und daran, wie flexibel er ist.
 */
import { besteElf } from './aufstellung.ts';
import { FORMATIONEN } from './formationen.ts';
import { kraefte, maxWechsel, meldeTaktik, wechsle, wirksam, type Partie, type Team } from './spiel.ts';
import { staerkeAuf } from './staerke.ts';
import { gegenmittel, type Taktikwerte } from './taktikwirkung.ts';
import { vorgabenVon } from './taktiken.ts';
import { binIch, zuneigung } from './trainerteam.ts';
import type { Pos, Spieler, Stufe, Vorgaben, Welt } from './typen.ts';
import type { Zufall } from './zufall.ts';

/** Woher die Chancen eines Teams kamen, in erwarteten Toren: links, Mitte, rechts, hinter die Abwehr, Flanken */
export type Bild = [number, number, number, number, number];
/** Wie offensiv der Trainer spielen lässt: -2 nur noch verteidigen, 0 wie geplant, 3 alles nach vorn */
export type Gang = -2 | -1 | 0 | 1 | 2 | 3;
export type Grundlage = Pick<Team, 'formation' | 'stil' | 'vorgaben' | 'ausrichtung' | 'pressing'>;
/** Fähigkeit des Trainers, ein Spiel zu lesen, und was er heute schon getan hat */
export interface Coach { /** Anteil der Gelegenheiten, bei denen er handelt */ blick: number; /** Kaderstärke gegenüber dem Gegner, mit Heimvorteil */ abstand: number; /** Nächster Blick aufs Spiel */ naechster: number; gang: Gang; basis: Grundlage; antworten: number; fenster: number }

/** Als Fußballer: Vertraut der Trainer dem Nutzer, bleibt dieser länger auf dem Platz und kommt früher hinein. */
const lust = (w: Welt, id: string) => binIch(w, id) ? zuneigung(w) : 0;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export function neuerCoach(w: Welt, t: Team, abstand: number): Coach {
  const x = w.trainer?.[w.vereine[t.verein].trainer]; const blick = klemme(0.3 + (x?.flexibel ?? 0.4) * 0.35 + ((x?.koennen ?? 60) - 60) * 0.008, 0.15, 0.95); return { blick, abstand, naechster: Math.round((92 - blick * 40) / 3) * 3, gang: 0, basis: grundlage(t), antworten: 0, fenster: 0 };
}
const grundlage = (t: Team): Grundlage => ({ formation: t.formation, stil: t.stil, vorgaben: { ...t.vorgaben }, ausrichtung: t.ausrichtung, pressing: t.pressing });
/** Jemand anders hat umgestellt, zum Beispiel auf Rat des Co-Trainers. Darauf baut der Trainer auf und lässt es eine Weile wirken. */
export function neueGrundlage(p: Partie, t: Team) { if (t.coach) Object.assign(t.coach, { basis: grundlage(t), gang: 0, naechster: p.schritt + 36 }); }
/** Nach Toren und Platzverweisen schaut der Trainer bald wieder hin. */
export const wecke = (p: Partie) => { for (const t of p.teams) if (t.coach) t.coach.naechster = Math.min(t.coach.naechster, p.schritt + 6); };

const spielminute = (p: Partie) => p.schritt <= p.ende1 ? Math.min(45, p.schritt / 3) : Math.min(p.schritt > p.ende2 ? 120 : 90, 45 + (p.schritt - p.ende1) / 3);
/** Welche Gangart Spielstand, Zeit und Kräfteverhältnis verlangen. `stand` zählt das Hinspiel mit, `ko`: Ein Unentschieden hilft niemandem. */
export function gangart(min: number, stand: number, abstand: number, ko = false): Gang {
  if (min > 90) { const m = min - 30; return m < 80 ? 0 : stand < 0 ? 3 : stand > 0 ? -2 : 0; }
  if (stand <= -3) return min < 60 ? 1 : abstand < -4 ? -1 : 1;
  if (stand < 0) return min < 45 ? 0 : min < 60 ? (abstand > -8 ? 1 : 0) : min < 74 ? (stand < -1 ? 2 : 1) : min < 84 ? 2 : 3;
  if (stand === 0) return ko || min < 62 ? 0 : abstand > 8 ? (min < 78 ? 1 : 2) : abstand > 4 ? (min < 75 ? 0 : 1) : abstand < -5 && min >= 70 ? -1 : 0;
  if (stand === 1) return min >= 85 ? -2 : min >= (abstand < -4 ? 62 : 76) ? -1 : 0;
  return min >= 78 && stand === 2 ? -1 : 0;
}

/** Verteilt Spieler auf Plätze, sodass sie zusammen möglichst stark sind. Wer übrig ist, bleibt draußen. */
export function verteile(l: { s: Spieler; fit: number; lust?: number }[], plaetze: Pos[]): number[] {
  const g = plaetze.map(pos => l.map(x => staerkeAuf(x.s, pos) * (0.6 + 0.4 * Math.min(1, x.fit / 90)) + (x.lust ?? 0))), wer = plaetze.map(() => -1), frei = new Set(l.keys());
  for (const { i, j } of plaetze.flatMap((_, i) => l.map((_, j) => ({ i, j }))).sort((a, b) => g[b.i][b.j] - g[a.i][a.j])) if (wer[i] < 0 && frei.has(j)) { wer[i] = j; frei.delete(j); }
  for (let runde = 0; runde < 3; runde++) for (let i = 0; i < wer.length; i++) {
    for (let k = i + 1; k < wer.length; k++) if (wer[i] >= 0 && wer[k] >= 0 && g[i][wer[k]] + g[k][wer[i]] > g[i][wer[i]] + g[k][wer[k]] + 0.01) [wer[i], wer[k]] = [wer[k], wer[i]];
    for (const j of [...frei]) if (wer[i] >= 0 && g[i][j] > g[i][wer[i]] + 0.01) { frei.add(wer[i]); frei.delete(j); wer[i] = j; }
  }
  return wer;
}
/** In Unterzahl bleiben vorn Plätze leer, nicht in der Abwehr. */
function besetzteplaetze(formation: string, n: number): number[] {
  const pl = FORMATIONEN[formation], l = pl.map((_, i) => i);
  while (l.length > n) { const st = l.filter(i => pl[i].pos === 'ST').length, weg = [...l].reverse().find(i => pl[i].pos === 'OM') ?? (st > 1 ? [...l].reverse().find(i => pl[i].pos === 'ST') : undefined) ?? [...l].reverse().find(i => ['LA', 'RA'].includes(pl[i].pos)) ?? [...l].reverse().find(i => pl[i].pos === 'ZM') ?? l.at(-1)!; l.splice(l.indexOf(weg), 1); }
  return l;
}
/** Neue Formation, dabei kommen bis zu `neue` passende Spieler von der Bank. Gibt zurück, wie viele eingewechselt wurden. */
function ordne(w: Welt, p: Partie, i: 0 | 1, formation: string, neue: number): number {
  const t = p.teams[i], frei = besetzteplaetze(formation, t.elf.length), pos = frei.map(x => FORMATIONEN[formation][x].pos), feld = t.elf.map(m => ({ s: w.spieler[m.id], fit: m.fit, lust: lust(w, m.id) }));
  const bank = t.bank.map(id => w.spieler[id]).filter(s => s.pos !== 'TW').map(s => ({ s, fit: s.fit, lust: lust(w, s.id) })), n = Math.min(neue, maxWechsel(p) - t.wechsel);
  let pool = feld; for (let k = 0; k < n; k++) {
    // Erst sehen, welchem Platz am meisten geholfen wäre, dann den Besten dafür dazunehmen.
    const wer = verteile(pool, pos); let hilf: (typeof bank)[0] | null = null, plus = 3;
    for (const b of bank) if (!pool.includes(b)) pos.forEach((q, j) => { const jetzt = pool[wer[j]], d = wirksam(b.s, q, b.fit) + b.lust - wirksam(jetzt.s, q, jetzt.fit) - jetzt.lust; if (q !== 'TW' && d > plus) { plus = d; hilf = b; } });
    if (!hilf) break; pool = [...pool, hilf];
  }
  const wer = verteile(pool, pos).map(j => pool[j].s.id), raus = t.elf.filter(m => !wer.includes(m.id)).map(m => m.id), rein = wer.filter(id => !t.elf.some(m => m.id === id));
  rein.forEach((id, k) => wechsle(w, p, i, raus[k], id)); t.formation = formation; for (const m of t.elf) m.platz = frei[wer.indexOf(m.id)]; return rein.length;
}

const ANGRIFF = ['4-2-4', '3-4-3', '4-1-3-2', '4-3-3'], ABWEHR = ['5-4-1', '5-3-2', '4-5-1'];
/** Formation, für die Elf und Bank am besten taugen */
function passendste(w: Welt, p: Partie, i: 0 | 1, l: string[]): string {
  const t = p.teams[i], alle = [...t.elf.map(m => ({ ...w.spieler[m.id], fit: m.fit })), ...t.bank.slice(0, 5).map(id => w.spieler[id])].map(s => ({ ...s, verletzt: null, sperre: 0, abgestellt: undefined })), da = new Map(alle.map(s => [s.id, s]));
  const wert = (f: string) => besteElf(alle, f).elf.reduce((n, id, k) => n + (id ? staerkeAuf(da.get(id)!, FORMATIONEN[f][k].pos) : 0), 0); return l.map(f => [f, wert(f)] as const).sort((a, b) => b[1] - a[1])[0][0];
}
const name = (w: Welt, t: Team) => w.vereine[t.verein].name, werte = (t: Pick<Team, 'vorgaben' | 'pressing'>): Taktikwerte => ({ ...t.vorgaben, pressing: t.pressing });

export function schalte(w: Welt, p: Partie, i: 0 | 1, gang: Gang, stand: number) {
  const t = p.teams[i], c = t.coach!, b = c.basis, alt = c.gang, voll = t.elf.length === 11; c.gang = gang; const st = (x: number) => klemme(x, -1, 1) as Stufe;
  const setze = (x: Partial<Grundlage>, vorgaben: Partial<Vorgaben> = {}) => Object.assign(t, { stil: b.stil, ausrichtung: b.ausrichtung, pressing: b.pressing, ...x, vorgaben: { ...(x.vorgaben ?? b.vorgaben), ...vorgaben } });
  const frisch = t.elf.reduce((n, m) => n + m.fit, 0) / t.elf.length > 66, platz = maxWechsel(p) - t.wechsel, was = stand > 0 ? 'die Führung' : 'das Unentschieden';
  if (gang === 3) { setze({ stil: 'brechstange', vorgaben: vorgabenVon({ stil: 'brechstange' }), ausrichtung: 1, pressing: frisch ? 1 : b.pressing }); const f = voll ? passendste(w, p, i, ANGRIFF) : t.formation; if (voll) ordne(w, p, i, f, Math.min(2, platz)); meldeTaktik(p, i, `${name(w, t)} wirft alles nach vorn${voll && f !== b.formation ? ` und stellt auf ${f} um` : ''}.`); }
  else if (gang === -2) { setze({ stil: 'ergebnis', vorgaben: vorgabenVon({ stil: 'ergebnis' }), ausrichtung: -1, pressing: -1 }); const f = voll ? passendste(w, p, i, ABWEHR) : t.formation; if (voll) ordne(w, p, i, f, Math.min(1, platz)); meldeTaktik(p, i, `${name(w, t)} verteidigt nur noch${voll && f !== b.formation ? ` und stellt auf ${f} um` : ''}.`); }
  else {
    if (voll && t.formation !== b.formation) ordne(w, p, i, b.formation, 0);
    if (gang === 2) setze({ ausrichtung: 1, pressing: st(b.pressing + +frisch) }, { risiko: 1, linie: Math.max(0, b.vorgaben.linie) as Stufe }); else if (gang === 1) setze({ ausrichtung: st(b.ausrichtung + 1) });
    else if (gang === -1) setze({ ausrichtung: st(b.ausrichtung - 1) }, { linie: -1, risiko: -1 }); else setze({});
    meldeTaktik(p, i, gang === 2 ? `${name(w, t)} geht mehr Risiko und rückt weit auf.` : gang === 1 ? (alt > 1 ? `${name(w, t)} nimmt etwas Risiko heraus.` : `${name(w, t)} wird offensiver.`) : gang === -1 ? (stand < -1 ? `${name(w, t)} will ein Debakel verhindern und steht tiefer.` : `${name(w, t)} zieht sich zurück und sichert ${was} ab.`) : `${name(w, t)} kehrt zur Ausgangstaktik zurück.`);
  }
  t.k = kraefte(w, t);
}

/** Antwort auf das, was im Spiel zu sehen ist. Höchstens vier Eingriffe je Spiel, jeder mit Begründung. */
function antworte(w: Welt, p: Partie, i: 0 | 1): boolean {
  const t = p.teams[i], c = t.coach!, er = p.teams[1 - i], b = p.bild?.[1 - i], b0 = c.basis; if (c.antworten >= 4) return false;
  const mache = (text: string, vorgaben: Partial<Vorgaben>, pressing?: Stufe) => { Object.assign(t.vorgaben, vorgaben); b0.vorgaben = { ...b0.vorgaben, ...vorgaben }; if (pressing !== undefined) t.pressing = b0.pressing = pressing; c.antworten++; if (b) for (let k = 0; k < 5; k++) b[k] *= 0.4; t.k = kraefte(w, t); meldeTaktik(p, i, `${name(w, t)} reagiert: ${text}.`); return true; };
  // Müde Mannschaften können nicht weiter vorn stören.
  if (c.gang < 2 && t.pressing > -1 && (t.pressing > 0 || t.vorgaben.gegenpressing > 0) && t.elf.reduce((n, m) => n + m.fit, 0) / t.elf.length < 68) return mache('weniger Pressing, die Kräfte lassen nach', { gegenpressing: 0 }, Math.min(0, t.pressing) as Stufe);
  if (b) {
    const alle = b[0] + b[1] + b[2];
    if (b[3] > 0.4 && b[3] > alle * 0.35 && t.vorgaben.linie > -1 && c.gang < 2) return mache('Die Abwehr steht tiefer, weil der Gegner zu oft dahinter kam', { linie: (t.vorgaben.linie - 1) as Stufe });
    // Die rechte Angriffsseite des Gegners trifft auf unseren Linksverteidiger.
    const seite = b[2] > b[0] ? 2 : 0, av = t.elf.find(m => FORMATIONEN[t.formation][m.platz].pos === (seite ? 'LV' : 'RV')); if (av && b[seite] > 0.45 && b[seite] > alle * 0.5 && !t.anweisungen[av.id] && !binIch(w, av.id)) { t.anweisungen = { ...t.anweisungen, [av.id]: 'defensiver' }; return mache(`${w.spieler[av.id].name} bleibt hinten, über ${seite ? 'links' : 'rechts'} kam zu viel durch`, {}); }
  }
  const g = c.gang < 3 && c.gang > -2 ? gegenmittel(werte(t), werte(er)) : null; return !!g && mache(g.text, g.neu);
}

/** Auswechslungen in höchstens drei Unterbrechungen, die Halbzeit zählt nicht mit. */
function wechselAus(w: Welt, p: Partie, i: 0 | 1, z: Zufall, min: number, stand: number, pause: boolean) {
  const t = p.teams[i], c = t.coach!; if (t.wechsel >= maxWechsel(p) || !t.bank.length || (!pause && c.fenster >= (min > 90 ? 4 : 3))) return;
  const grenze = pause ? 2.5 : min < 55 ? 3 : min < 66 ? -3.5 : min < 80 ? -6.5 : -9, hoechstens = pause ? 1 : min < 55 ? 1 : 2, entschieden = Math.abs(stand) >= 3; let n = 0;
  for (; n < hoechstens && t.wechsel < maxWechsel(p); n++) {
    const pl = FORMATIONEN[t.formation], feld = t.bank.map(id => w.spieler[id]).filter(s => s.pos !== 'TW'); let best: { raus: string; rein: string; plus: number } | null = null;
    for (const m of t.elf) {
      const pos = pl[m.platz].pos; if (pos === 'TW' || m.seit) continue; const jetzt = wirksam(w.spieler[m.id], pos, m.fit, undefined, m.mut) + lust(w, m.id);
      // Verwarnte und Gereizte sind ein Risiko. Ist das Spiel entschieden, werden die Müden geschont.
      const extra = (m.gelb ? 1.5 + (m.wut ?? 0) * 6 : 0) + Math.max(0, 70 - m.fit) * (entschieden ? 0.3 : 0.08);
      for (const s of feld) { const plus = wirksam(s, pos, s.fit) + lust(w, s.id) - jetzt + extra; if (!best || plus > best.plus) best = { raus: m.id, rein: s.id, plus }; }
    }
    // Der letzte Wechsel bleibt für die Schlussphase, wenn er nicht wirklich hilft.
    if (!best || best.plus < (maxWechsel(p) - t.wechsel === 1 && min < 78 ? 2 : grenze) || !z.chance(0.88)) break; wechsle(w, p, i, best.raus, best.rein);
  }
  if (n && !pause) c.fenster++;
}

/** Einmal je Spielminute und in jeder Pause aufgerufen. Meistens gibt es nichts zu tun. */
export function fuehre(w: Welt, p: Partie, i: 0 | 1, z: Zufall, pause = false) {
  const t = p.teams[i], c = t.coach; if (!c || p.elfer || (!pause && p.schritt < c.naechster)) return;
  const min = spielminute(p), stand = p.tore[i] - p.tore[1 - i] + (p.hin ? p.hin[i] - p.hin[1 - i] : 0); c.naechster = p.schritt + (min >= 70 ? 18 : 24);
  // Zu zehnt: eine geordnete Viererkette, für einen fehlenden Verteidiger kommt einer von der Bank.
  if (t.elf.length < 11 && t.formation !== '4-4-1-1') { const f = ordne(w, p, i, '4-4-1-1', Math.min(1, maxWechsel(p) - t.wechsel)); if (f) c.fenster++; c.basis.formation = '4-4-1-1'; meldeTaktik(p, i, `${name(w, t)} ordnet sich in Unterzahl neu.`); t.k = kraefte(w, t); }
  const gang = gangart(min, stand, c.abstand - (11 - t.elf.length) * 5 + (11 - p.teams[1 - i].elf.length) * 5, !!p.hin);
  if (gang !== c.gang && (min >= 80 || z.chance(c.blick))) schalte(w, p, i, gang, stand); else if (min >= 20 && (min < 86 || p.schritt > p.ende2) && z.chance(c.blick * 0.8)) antworte(w, p, i);
  if (pause || min >= 50) wechselAus(w, p, i, z, min, stand, pause);
}
/** Merkt sich, woher eine Chance kam. */
export function merkeChance(p: Partie, b: 0 | 1, seite: 0 | 1 | 2, xg: number, tief: boolean, flanke: boolean) { const l = (p.bild ??= [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]])[b]; l[seite] += xg; if (tief) l[3] += xg; if (flanke) l[4] += xg; }
