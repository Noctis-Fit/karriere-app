/**
 * Kurzberechnung für Spiele fremder Ligen. Sie benutzt dieselben Mannschaftsteile wie das ausführliche Spiel und liefert dasselbe
 * Ergebnisformat, berechnet aber keine einzelnen Aktionen. Die Zahlen sind an 2.000 ausführlich berechneten Spielen geeicht:
 * Tore je Mannschaft hängen vom Abstand zwischen Angriff und gegnerischer Abwehr, vom Heimvorteil und von der Taktik ab: Pressing, Raum hinter der gegnerischen Abwehr und wie sehr der Gegner den Ball hält.
 * Wie gut die Taktik zu den Spielern passt, steckt schon in den Mannschaftsteilen.
 */
import { FORMATIONEN } from './formationen.ts';
import { DICHTE, trifft } from './belastung.ts';
import { formwert } from './form.ts';
import { fertigeMaenner, LAUFARBEIT, neuePartie, PAUSE, type Mann, type Partie, type Team } from './spiel.ts';
import { vorteil } from './taktikwirkung.ts';
import type { EreignisArt, Pos, Spiel, Welt } from './typen.ts';
import { Zufall } from './zufall.ts';

const TORE: Record<Pos, number> = { TW: 0, IV: 0.35, RV: 0.35, LV: 0.35, DM: 0.45, ZM: 0.8, OM: 1.6, RA: 1.9, LA: 1.9, ST: 3.4 }, VORLAGE: Record<Pos, number> = { TW: 0.02, IV: 0.3, RV: 1, LV: 1, DM: 0.7, ZM: 1.2, OM: 1.9, RA: 1.8, LA: 1.8, ST: 1 };
const FOUL: Record<Pos, number> = { TW: 0.05, IV: 1.4, RV: 1.1, LV: 1.1, DM: 1.6, ZM: 1.1, OM: 0.6, RA: 0.6, LA: 0.6, ST: 0.7 };
const schnitt = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const zahlAus = (z: Zufall, erwartet: number) => { let n = 0, p = Math.exp(-erwartet), s = p; const u = z.next(); while (u > s && n < 9) { n++; p *= erwartet / n; s += p; } return n; };

export function berechneKurz(w: Welt, s: Spiel): Partie {
  const p = neuePartie(w, s), z = new Zufall(p.zufall), pos = (t: Team, m: Mann) => FORMATIONEN[t.formation][m.platz].pos;
  const erwartet = ([0, 1] as const).map(i => { const a = p.teams[i], b = p.teams[1 - i]; return Math.exp(0.311 + (p.neutral ? 0.078 : 0.078 + (i ? -0.078 : 0.077) * (p.rueckhalt ?? 1)) + (schnitt(a.k.angriff) - schnitt(b.k.abwehr)) * 0.043 + a.pressing * 0.11 + b.k.w.raum * 0.3 - b.k.w.passiv * 0.12 - (b.k.w.geduld - 1) * 0.09 + vorteil(a.vorgaben, { ...b.vorgaben, pressing: b.pressing }) * 0.35); });
  const koennen = (m: Mann, attribut: number) => Math.max(5, w.spieler[m.id].attr[attribut] + formwert(w.spieler[m.id]));
  const melde = (min: number, art: EreignisArt, team: 0 | 1, text: string, spieler: string, vorlage?: string) => p.ereignisse.push({ min: `${min}`, art, team, text, spieler, ...(vorlage && { vorlage }) });
  const verschleiss = (t: Team, m: Mann, minuten: number) => { m.fit = Math.max(20, m.fit - minuten * (0.52 - w.spieler[m.id].attr[10] / 330) * (1 + t.pressing * 0.16) * LAUFARBEIT[pos(t, m)]); };
  const schrittBei = (min: number) => min <= 45 ? min * 3 : min <= 90 ? p.ende1 + (min - 45) * 3 : p.ende2 + (min - 90) * 3;
  const raus = (t: Team, m: Mann) => { fertigeMaenner(t).push(m); t.elf = t.elf.filter(x => x !== m); };
  const tausche = (i: 0 | 1, m: Mann, neu: string, min: number) => {
    const t = p.teams[i]; raus(t, m); t.raus.push(m.id); t.wechsel++; t.bank = t.bank.filter(x => x !== neu); t.elf.push({ id: neu, platz: m.platz, fit: w.spieler[neu].fit, seit: schrittBei(min), gelb: false, note: 6.4 });
    melde(min, 'wechsel', i, `Wechsel bei ${w.vereine[t.verein].name}: ${w.spieler[neu].name} kommt für ${w.spieler[m.id].name}.`, neu);
  };
  const abschnitt = (von: number, bis: number) => {
    const laenge = (bis - von) / 90;
    for (const i of [0, 1] as const) {
      const t = p.teams[i], e = p.teams[1 - i], stand = Math.max(-2, Math.min(2, p.tore[i] - p.tore[1 - i]));
      for (const m of t.elf) verschleiss(t, m, bis - von);
      // Wer führt, verwaltet den Vorsprung.
      for (let n = zahlAus(z, erwartet[i] * laenge * Math.exp(-stand * 0.12)); n > 0; n--) {
        const m = z.gewichtet(t.elf, x => TORE[pos(t, x)] * (koennen(x, 4) / 60) ** 2 + 0.0001), v = t.elf.length > 1 && z.chance(0.72) ? z.gewichtet(t.elf.filter(x => x !== m), x => VORLAGE[pos(t, x)] * (koennen(x, 2) / 60) ** 2 + 0.0001) : null;
        p.tore[i]++; p.werte[i].aufsTor++; m.note += 1; if (v) v.note += 0.6; for (const x of e.elf) x.note -= FORMATIONEN[e.formation][x.platz].x < 0.3 ? 0.2 : 0.08; for (const x of t.elf) x.note += 0.07;
        melde(z.zahl(von + 1, bis), 'tor', i, `Tor für ${w.vereine[t.verein].name}.`, m.id, v?.id);
      }
      for (let n = zahlAus(z, 1.75 * laenge); n > 0; n--) { const m = z.gewichtet(t.elf, x => FOUL[pos(t, x)]); if (!m.gelb) { m.gelb = true; m.note -= 0.2; } }
      if (z.chance(0.07 * laenge) && t.elf.length > 8) { const m = z.gewichtet(t.elf, x => FOUL[pos(t, x)]), min = z.zahl(von + 1, bis); m.note -= 1.5; melde(min, 'rot', i, `Rote Karte für ${w.spieler[m.id].name}.`, m.id); raus(t, m); erwartet[i] *= 0.7; erwartet[1 - i] *= 1.3; }
      const opfer = z.chance(0.21 * DICHTE * laenge) && t.elf.length > 8 ? z.aus(t.elf) : null;
      if (opfer && trifft(z, w.spieler[opfer.id], w.datum, opfer.fit)) {
        const m = opfer, min = z.zahl(von + 1, bis); melde(min, 'verletzung', i, `${w.spieler[m.id].name} verletzt sich.`, m.id);
        const neu = t.wechsel < 5 ? ersatz(t, m) : null; if (neu) tausche(i, m, neu, min); else raus(t, m);
      }
    }
  };
  /** Bester Ersatz derselben Position, sonst ein beliebiger Feldspieler */
  const ersatz = (t: Team, m: Mann) => { const da = t.bank.map(id => w.spieler[id]), tw = pos(t, m) === 'TW'; return (da.find(x => x.pos === pos(t, m)) ?? da.find(x => (x.pos === 'TW') === tw))?.id ?? null; };
  abschnitt(0, 15); abschnitt(15, 30); abschnitt(30, 45); p.hz = [...p.tore]; for (const t of p.teams) for (const m of t.elf) m.fit = Math.min(99, m.fit + PAUSE);
  for (const [von, bis] of [[45, 60], [60, 75], [75, 90]]) {
    abschnitt(von, bis); if (bis === 90) break;
    for (const i of [0, 1] as const) { const t = p.teams[i]; for (let n = bis === 60 ? 1 : 3; n > 0 && t.wechsel < 5; n--) { const m = t.elf.filter(x => pos(t, x) !== 'TW' && !x.seit).sort((a, b) => a.fit - b.fit)[0], neu = m && ersatz(t, m); if (m && neu && z.chance(0.92)) tausche(i, m, neu, bis); } }
  }
  if (p.hin && p.regel?.verlaengerung !== false && p.tore[0] + p.hin[0] === p.tore[1] + p.hin[1]) { p.ende3 = p.ende2 + 90; abschnitt(90, 105); abschnitt(105, 120); }
  p.schritt = p.ende3 ?? p.ende2; p.fertig = true; p.kurz = true;
  for (const i of [0, 1] as const) { const x = p.werte[i]; x.xg = erwartet[i]; x.schuesse = x.aufsTor + zahlAus(z, 8); x.aufsTor += zahlAus(z, 3); for (const m of p.teams[i].elf) m.note += z.normal() * 0.2 + 0.12; }
  p.ereignisse.sort((a, b) => +a.min - +b.min); p.zufall = z.s; return p;
}
