/** Erzeugt aus den Startdaten eine neue Spielwelt. Alle Schätzwerte entstehen hier und werden gekennzeichnet. */
import { besteElf, kader, mitKaderspeicher } from './aufstellung.ts';
import { alter, plusTage } from './datum.ts';
import { FORMATIONEN } from './formationen.ts';
import { alleSpieltage, hauptrunde, saisonEnde, saisonStart, teilung } from './regeln.ts';
import { paarungen, spieltermine } from './spielplan.ts';
import { GEWICHTE, rohwert } from './staerke.ts';
import { ATTRIBUTE, type Liga, type Modus, type Pos, type Rolle, type Spiel, type Spieler, type Startdaten, type Statistik, type Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';
import { VERSION } from './version.ts';
import { ergaenzeMarkt } from './markt.ts';
import { ergaenzeFinanzen } from './finanzen.ts';
import { ergaenzeKarriere } from './karriere.ts';
import { ergaenzeScouting } from './scouting.ts';
import { ergaenzeStab } from './stab.ts';
import { ergaenzeMedien } from './medien.ts';
import { vorstandsziel } from './post.ts';
import { GAST, neuePokale } from './pokal.ts';
import { praege, STILE, stileFuer } from './stile.ts';

export const ERSTE_SAISON = 2026;
export const leereStatistik = (): Statistik => ({ sp: 0, min: 0, tore: 0, vor: 0, gelb: 0, rot: 0, note: 0 });

/** Verteilt eine Gesamtstärke auf einzelne Attribute, passend zu Position und Spielstil. Ohne Vorgabe wird ein Stil ausgelost. */
export function attributeFuer(staerke: number, pos: Pos, jahre: number, z: Zufall, stil?: string, profil?: Record<string, number>): number[] {
  const g = new Map(GEWICHTE[pos].map(([i, w]) => [i, w]));
  const a = ATTRIBUTE.map((_, i) => {
    if (i >= 23) return pos === 'TW' ? staerke + z.normal() * 4 : 8 + z.next() * 10;
    if (pos === 'TW' && !g.has(i)) return i < 8 ? 22 + z.next() * 22 : staerke - 18 + z.normal() * 7;
    let v = staerke + (g.has(i) ? 1 : -9) + z.normal() * (g.has(i) ? 4.5 : 8);
    if (i >= 8 && i < 14) v += jahre > 30 ? (30 - jahre) * 1.3 : 1;
    if (i >= 14 && i < 23) v += (jahre - 25) * 0.7;
    return v;
  });
  const d = staerke - rohwert(a, pos);
  return praege(a.map((v, i) => Math.max(5, Math.min(99, g.has(i) ? v + d : v))), pos, stil ?? z.aus(stileFuer(pos)), profil);
}
function schaetzeStaerke(niveau: number, nr: number, jahre: number, verliehen: boolean, z: Zufall) {
  const rolle = verliehen ? -9 : nr === 0 ? -11 : nr <= 11 ? -3 : nr <= 24 ? -5 : nr <= 33 ? -8 : -12;
  return Math.max(42, Math.min(80, niveau + rolle + (jahre < 21 ? (jahre - 21) * 1.6 : 0) + z.normal() * 1.8));
}
export function schaetzePotenzial(staerke: number, jahre: number, z: Zufall) {
  return Math.min(97, staerke + Math.max(0, 27 - jahre) * Math.max(0, 0.75 + z.normal() * 0.65));
}

export function neueWelt(d: Startdaten, o: { id: string; name: string; nutzer: string; modus: Modus; verein: string; saat: number }): Welt {
  const datum = saisonStart(ERSTE_SAISON), kennungen = new Set(d.vereine.map(v => v.id));
  if (!kennungen.has(o.verein)) throw new Error('Unbekannter Verein');
  const w: Welt = {
    version: VERSION, id: o.id, name: o.name, nutzer: o.nutzer, saat: o.saat, zufall: o.saat, datum, saison: ERSTE_SAISON, modus: o.modus, verein: o.verein,
    datenstand: `${d.stand} (${d.status})`, ligen: d.wettbewerbe.map(l => ({ id: l.id, name: l.name, land: l.land, stufe: l.stufe, vereine: d.vereine.filter(v => v.liga === l.id).map(v => v.id) })),
    vereine: {}, spieler: {}, spiele: [], post: [], archiv: [], zaehler: 1, wechsel: [], angebote: [], wuensche: [], gespraeche: {},
  };
  for (const v of d.vereine) {
    if (!FORMATIONEN[v.formation]) throw new Error(`Formation ${v.formation} von ${v.name} ist unbekannt`);
    w.vereine[v.id] = {
      id: v.id, name: v.name, kurz: v.kurz, farbe: v.farbe, liga: v.liga, stadion: v.stadion, kapazitaet: v.kapazitaet, niveau: v.staerke, quelle: v.quelle, ...(v.land && { land: v.land }), ...(v.hauptverein && kennungen.has(v.hauptverein) && { hauptverein: v.hauptverein }), konto: undefined as unknown as number, einnahmen: 0, lohnrahmen: 0,
      trainer: o.modus === 'trainer' && v.id === o.verein ? o.nutzer : v.trainer,
      taktik: { formation: v.formation, ausrichtung: 0, pressing: 0, elf: Array(11).fill(null), bank: [], anweisungen: {}, auto: true },
    };
  }
  for (const s of d.spieler) {
    // Schätzwerte hängen nur am Namen, damit ein Spieler in jedem Spielstand gleich startet.
    const z = new Zufall(streuwert(s.name + s.verein)), geb = s.geb ?? `${2026 - (s.nr > 33 || !s.nr ? z.zahl(18, 20) : z.zahl(21, 27))}-01-01`, jahre = alter(geb, datum);
    const st = s.staerke ?? schaetzeStaerke(w.vereine[s.verein].niveau, s.nr, jahre, !!s.leiheAn, z), id = `s${w.zaehler++}`, stil = s.stil && STILE[s.stil] ? s.stil : undefined;
    w.spieler[id] = {
      id, name: s.name, nr: s.nr, nat: s.nat, geb, cm: s.cm, pos: s.pos, attr: attributeFuer(st, s.pos, jahre, z, stil, s.profil), pot: schaetzePotenzial(st, jahre, z), ...(stil && { stil }),
      verein: s.verein, leiheVon: s.leiheVon, leiheAn: s.leiheAn, vertragBis: s.leiheVon ? saisonEnde(ERSTE_SAISON) : saisonEnde(ERSTE_SAISON + z.zahl(0, jahre > 32 ? 1 : 3)),
      gehalt: undefined as unknown as number, liste: false, zufrieden: 70, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [],
      herkunft: { geb: s.geb ? 'vorläufig' : 'geschätzt', pos: s.posStatus, staerke: 'geschätzt', vertrag: 'geschätzt' },
    };
  }
  for (const v of d.vereine) if (v.liga === GAST) fuelleKader(w, v.id);
  for (const l of d.wettbewerbe) {
    if (l.spielplan) w.spiele.push(...l.spielplan.map((p, i): Spiel => ({ id: `${l.id}-${i}`, liga: l.id, tag: p.tag, datum: p.datum, h: p.h, a: p.a, erg: null })));
    else w.spiele.push(...neuerSpielplan(w, w.ligen.find(x => x.id === l.id)!));
  }
  w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));
  mitKaderspeicher(() => { for (const v of Object.values(w.vereine)) Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation)); ergaenzeMarkt(w); });
  const mein = w.vereine[o.verein];
  mein.taktik.auto = o.modus !== 'trainer';
  nachricht(w, `Willkommen bei ${mein.name}`, o.modus === 'trainer'
    ? `Du bist neuer Cheftrainer. Lege Formation, Startelf und Anweisungen fest.`
    : `Du bist neuer Sportdirektor. Trainer ${mein.trainer} stellt die Mannschaft auf. Du kümmerst dich um Transfers und Verträge. Heute vereinbarte Wechsel gelten sofort, spätere erst ab dem 1. Januar.`, true, 'Vorstand');
  mitKaderspeicher(() => { ergaenzeFinanzen(w); ergaenzeKarriere(w); ergaenzeScouting(w); ergaenzeStab(w); ergaenzeMedien(w); vorstandsziel(w); }); neuePokale(w, null, d);
  return w;
}
const GRUNDKADER: [Pos, number][] = [['TW', 2], ['IV', 4], ['LV', 2], ['RV', 2], ['DM', 2], ['ZM', 3], ['OM', 1], ['LA', 2], ['RA', 2], ['ST', 3]];
/** Von manchen Gastvereinen gibt es keinen freien Kader. Fehlende Spieler werden erfunden und als erzeugt gekennzeichnet. */
function fuelleKader(w: Welt, verein: string) {
  const v = w.vereine[verein], da = kader(w, verein), z = new Zufall(streuwert('gast/' + verein)), alle = Object.values(w.spieler).filter(s => s.name.includes(' ')), land = alle.filter(s => s.nat === v.land), namen = (land.length > 30 ? land : alle).map(s => s.name.split(' '));
  for (const [pos, n] of GRUNDKADER) for (let i = da.filter(s => s.pos === pos).length; i < n && kader(w, verein).length < 23; i++) {
    const jahre = z.zahl(19, 32), st = Math.max(42, v.niveau - 4 + z.normal() * 2), id = `s${w.zaehler++}`;
    w.spieler[id] = { id, name: `${z.aus(namen)[0]} ${z.aus(namen).at(-1)}`, nr: 40 + kader(w, verein).length, nat: v.land!, geb: `${ERSTE_SAISON - jahre}-0${z.zahl(1, 6)}-${z.zahl(10, 28)}`, cm: z.zahl(172, 194), pos, attr: attributeFuer(st, pos, jahre, z), pot: schaetzePotenzial(st, jahre, z), verein, leiheVon: null, leiheAn: null, vertragBis: saisonEnde(ERSTE_SAISON + z.zahl(0, 3)), gehalt: undefined as unknown as number, liste: false, zufrieden: 70, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [], herkunft: { geb: 'erzeugt', pos: 'erzeugt', staerke: 'erzeugt', vertrag: 'erzeugt' } };
  }
}
/** Übernimmt Spielstile einer neueren Kaderdatei in eine laufende Karriere. Die Gesamtstärke bleibt gleich. */
export function uebernimmStile(w: Welt, d: Startdaten): number {
  const neu = new Map(d.spieler.filter(s => s.stil && STILE[s.stil]).map(s => [s.name, s])); let n = 0;
  for (const s of Object.values(w.spieler)) {
    const q = neu.get(s.name); if (!q || s.stil || s.herkunft.staerke === 'erzeugt' || (q.geb && q.geb !== s.geb)) continue;
    s.attr = praege(s.attr, s.pos, q.stil!, q.profil); s.stil = q.stil; n++;
  }
  return n;
}
/** Üblicher Saisonstart, wenn kein echter Spielplan vorliegt. */
const BEGINN: Record<string, string> = { SUI: '07-25', AUT: '08-01', BEL: '07-25', NED: '08-07', POR: '08-07', ENG: '08-14', ESP: '08-14', KSA: '08-13', GER2: '08-05', GER3: '08-05', ENG2: '08-08' };
/** Spieltage der ganzen Saison, bei Ligen mit Teilung einschließlich der Gruppenphase. */
export function ligatermine(w: Welt, l: Liga): string[] { const t = teilung(l); return spieltermine(w.saison, t ? alleSpieltage(t) : (l.vereine.length - 1) * 2, BEGINN[l.land + (l.stufe > 1 ? l.stufe : '')] ?? BEGINN[l.land]); }
export function neuerSpielplan(w: Welt, l: Liga): Spiel[] {
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${l.id}`)), doppelt = paarungen(l.vereine, z), g = teilung(l), r = g ? Array.from({ length: hauptrunde(g) }, (_, i) => doppelt[i % doppelt.length]) : doppelt, t = ligatermine(w, l);
  return r.flatMap((tag, i) => tag.map(([h, a], j): Spiel => {
    const samstag = new Date(t[i] + 'T00:00:00Z').getUTCDay() === 6;
    return { id: `${l.id}-${w.saison}-${i}-${j}`, liga: l.id, tag: i + 1, datum: samstag && i < r.length - 2 ? plusTage(t[i], j === 0 ? -1 : j > 6 ? 1 : 0) : t[i], h, a, erg: null };
  }));
}
/** Mitarbeiter schreiben unter ihrem Namen. */
const ABSENDER: Record<string, Rolle> = { 'Co-Trainer': 'cotrainer', Torwarttrainer: 'torwarttrainer', Athletiktrainer: 'athletiktrainer', Spielanalyst: 'analyst', Mannschaftsarzt: 'arzt', Physiotherapeut: 'physio', Jugendleiter: 'jugendleiter', Sportdirektor: 'sportdirektor', 'Geschäftsführung': 'geschaeftsfuehrer' };
export function nachricht(w: Welt, titel: string, text: string, wichtig = false, von = 'Geschäftsstelle') {
  const p = ABSENDER[von] && w.stab?.verein === w.verein && w.stab.personen[ABSENDER[von]]; if (p) von = `${von === 'Geschäftsführung' ? 'Geschäftsführer' : von} ${p.name}`;
  w.post.unshift({ id: w.zaehler++, datum: w.datum, titel, text, wichtig, von, gelesen: false });
  if (w.post.length > 200) w.post.length = 200;
}
export const vereinsName = (w: Welt, id: string) => w.vereine[id]?.name ?? id;
/** Eigene Liga. Ohne Verein ist es die Liga des letzten Vereins. */
export const meineLiga = (w: Welt) => { const id = w.vereine[w.verein]?.liga ?? w.letzteLiga; return w.ligen.find(l => l.id === id) ?? w.ligen[0]; };
export type { Spieler };
