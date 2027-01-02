/** Erzeugt aus den Startdaten eine neue Spielwelt. Alle Schätzwerte entstehen hier und werden gekennzeichnet. */
import type { Amt } from './typen.ts';
import { besteElf, kader, mitKaderspeicher } from './aufstellung.ts';
import { alter, plusTage } from './datum.ts';
import { FORMATIONEN } from './formationen.ts';
import { hauptrunde, saisonEnde, saisonStart, spieltage, teilung, untereLiga } from './regeln.ts';
import { paarungen, spieltermine } from './spielplan.ts';
import { GEWICHTE, rohwert } from './staerke.ts';
import { ATTRIBUTE, type Liga, type Modus, type Pos, type Rolle, type Spiel, type Spieler, type Startdaten, type Statistik, type Welt } from './typen.ts';
import { streuwert, Zufall } from './zufall.ts';
import { istCoTrainer } from './trainerteam.ts';
import { VERSION } from './version.ts';
import { ergaenzeMarkt } from './markt.ts';
import { ergaenzeFinanzen } from './finanzen.ts';
import { ergaenzeKarriere } from './karriere.ts';
import { ergaenzeScouting } from './scouting.ts';
import { ergaenzeStab } from './stab.ts';
import { ergaenzeMedien } from './medien.ts';
import { ergaenzeMessenger } from './messenger.ts';
import { ergaenzeGeschichte } from './geschichte.ts';
import { vorstandsziel } from './post.ts';
import { ergaenzeFans } from './fans.ts';
import { ergaenzeVereinswelt } from './vereinswelt.ts';
import { ergaenzeTrainerwelt, uebernimmNationaltrainer, uebernimmTrainerdaten } from './trainerwelt.ts';
import { ergaenzeJugend } from './jugend.ts';
import { GAST, neuePokale } from './pokal.ts';
import { ersteSuperpokale } from './superpokal.ts';
import { u21Plan } from './u21.ts';
import { ergaenzeNationen } from './turnier.ts';
import { praege, STILE, stileFuer } from './stile.ts';
import { uebernimmTrainer } from './trainertaktik.ts';
import { beginneLaufbahn, stelleSpielerAuf, type Spielerwahl } from './spielerkarriere.ts';

export const ERSTE_SAISON = 2026;
export const leereStatistik = (): Statistik => ({ sp: 0, min: 0, tore: 0, vor: 0, gelb: 0, rot: 0, note: 0 });
/** Zwei Nachkommastellen genügen für Noten, Form und Potenzial. Ungerundete Zahlen sind im Spielstand mehr als doppelt so lang. */
export const kurzeZahl = (x: number) => Math.round(x * 100) / 100;
/** Werte einer abgeschlossenen Saison für den Lebenslauf. Die Summe der Noten genügt auf eine Stelle. */
export const saisonwerte = (s: Statistik): Statistik => { const { xg: _, xa: __, ...r } = s; return { ...r, note: Math.round(s.note * 10) / 10 }; };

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
  return praege(a.map((v, i) => Math.max(5, Math.min(99, g.has(i) ? v + d : v))), pos, stil ?? z.aus(stileFuer(pos)), profil).map(v => Math.round(v * 100) / 100);
}
/** Nennt keine Quelle ein Geburtsdatum, wird eines erfunden. Es gilt überall als geschätzt. */
const erfundenerTag = (name: string, jahr: number) => { const z = new Zufall(streuwert(`geburtstag/${name}`)); return `${jahr}-0${z.zahl(1, 6)}-${String(z.zahl(1, 28)).padStart(2, '0')}`; };
/** Kader der U21 bestehen fast nur aus jungen Spielern ohne Rückennummer. Das drückt ihre Stärke hier nicht, denn das Niveau des Vereins meint schon eine U21. */
const schaetzeU21 = (niveau: number, jahre: number, z: Zufall) => Math.max(38, niveau - 6 + (jahre - 19) * 1.2 + z.normal() * 3);
function schaetzeStaerke(niveau: number, nr: number, jahre: number, verliehen: boolean, z: Zufall) {
  const rolle = verliehen ? -9 : nr === 0 ? -11 : nr <= 11 ? -3 : nr <= 24 ? -5 : nr <= 33 ? -8 : -12;
  return Math.max(Math.min(42, niveau - 8), Math.min(80, niveau + rolle + (jahre < 21 ? (jahre - 21) * 1.6 : 0) + z.normal() * 1.8));
}
export function schaetzePotenzial(staerke: number, jahre: number, z: Zufall) {
  return kurzeZahl(Math.min(97, staerke + Math.max(0, 27 - jahre) * Math.max(0, 0.75 + z.normal() * 0.65)));
}

/**
 * Beschränkt die Startdaten auf die gewählten Länder, damit auch schwächere Geräte flüssig bleiben. Das Land des eigenen Vereins ist immer dabei.
 * Vereine anderer Länder, die 2026/27 im Europapokal antreten, bleiben als Gastvereine erhalten.
 * Ohne `unten` spielen untere Ligen (ab der dritten Ebene, in Deutschland ab der Regionalliga) nur im Land des eigenen Vereins mit.
 */
export function beschraenke(d: Startdaten, laender: string[], verein: string, unten = true): Startdaten {
  const eigene = d.vereine.find(v => v.id === verein)?.liga, land = new Map(d.wettbewerbe.map(l => [l.id, l.land])), heim = land.get(eigene ?? '') ?? '', da = new Set(d.wettbewerbe.filter(l => l.land === heim || (laender.includes(l.land) && (unten || !untereLiga(l)))).map(l => l.id));
  if (da.size === d.wettbewerbe.length) return d;
  const pokal = new Set((d.pokale ?? []).flatMap(p => p.spiele.flatMap(s => [s.h, s.a])));
  const vereine = d.vereine.flatMap(v => v.liga === GAST || da.has(v.liga) ? [v] : pokal.has(v.id) ? [{ ...v, land: land.get(v.liga)!, liga: GAST }] : []), drin = new Set(vereine.map(v => v.id)), name = new Map(d.vereine.map(v => [v.id, v.name]));
  // Leihgeber aus nicht gewählten Ländern stehen nur noch mit ihrem Namen da, so wie andere Vereine außerhalb der Spielwelt.
  const spieler = d.spieler.filter(s => drin.has(s.verein)).map(s => s.leiheVon && !drin.has(s.leiheVon) && name.has(s.leiheVon) ? { ...s, leiheVon: name.get(s.leiheVon)! } : s);
  // Jugendteams von Vereinen, die nicht mitspielen, bleiben als Gegner mit ihrem Namen erhalten.
  const team = (v: string) => v.startsWith('~') || drin.has(v) ? v : `~${name.get(v) ?? v}`, laenderDa = new Set(d.wettbewerbe.filter(l => da.has(l.id)).map(l => l.land));
  const jugend = d.jugend && { ...d.jugend, spieler: d.jugend.spieler.filter(s => drin.has(s[0])), gruppen: Object.fromEntries(Object.entries(d.jugend.gruppen).map(([id, g]) => [id, g.map(l => l.map(team))])), meister: d.jugend.meister.map(([l, v]): [string, string] => [l, laenderDa.has(l) ? team(v) : `~${name.get(v) ?? v.replace(/^~/, '')}`]) };
  return { ...d, wettbewerbe: d.wettbewerbe.filter(l => da.has(l.id)), vereine, spieler, ...(jugend && { jugend }) };
}
export function neueWelt(alles: Startdaten, o: { id: string; name: string; nutzer: string; modus: Modus; /** Beginn als Co-Trainer oder Jugendtrainer, nur im Trainermodus */ amt?: Extract<Amt, 'trainer' | 'cotrainer' | 'jugendtrainer' | 'spieler'>; /** Der eigene Spieler, als Fußballer und im gemeinsamen Modus */ ich?: Spielerwahl; /** Sportdirektor, Cheftrainer und Spieler zugleich */ vereint?: boolean; verein: string; saat: number; laender?: string[]; unten?: boolean }): Welt {
  const d = o.laender ? beschraenke(alles, o.laender, o.verein, o.unten) : alles;
  const datum = saisonStart(ERSTE_SAISON), kennungen = new Set(d.vereine.map(v => v.id));
  if (!kennungen.has(o.verein)) throw new Error('Unbekannter Verein');
  const chef = !!o.vereint || (o.modus === 'trainer' && (o.amt ?? 'trainer') === 'trainer'), w: Welt = {
    ...(o.modus === 'trainer' && { amt: o.amt ?? 'trainer' }), version: VERSION, id: o.id, name: o.name, nutzer: o.nutzer, saat: o.saat, zufall: o.saat, datum, saison: ERSTE_SAISON, modus: o.modus, verein: o.verein,
    datenstand: `${d.stand} (${d.status})`, ligen: d.wettbewerbe.map(l => ({ id: l.id, name: l.name, land: l.land, stufe: l.stufe, ...(l.art && { art: l.art }), ...(l.ueber && { ueber: l.ueber }), vereine: d.vereine.filter(v => v.liga === l.id).map(v => v.id) })),
    ...(o.vereint && { vereint: true, start: 'alles' as const }), ...(o.amt === 'spieler' && { start: 'spieler' as const }), vereine: {}, spieler: {}, spiele: [], post: [], archiv: [], zaehler: 1, wechsel: [], angebote: [], wuensche: [], gespraeche: {},
  };
  for (const v of d.vereine) {
    // Bekannte Trainer beginnen mit ihrer üblichen Formation. Der Nutzer übernimmt die zuletzt gespielte des Vereins.
    const ueblich = d.trainer && Object.hasOwn(d.trainer, v.trainer) && !(chef && v.id === o.verein) && FORMATIONEN[d.trainer[v.trainer].formation] ? d.trainer[v.trainer].formation : v.formation;
    if (!FORMATIONEN[v.formation]) throw new Error(`Formation ${v.formation} von ${v.name} ist unbekannt`);
    w.vereine[v.id] = {
      id: v.id, name: v.name, kurz: v.kurz, farbe: v.farbe, liga: v.liga, stadion: v.stadion, kapazitaet: v.kapazitaet, niveau: v.staerke, quelle: v.quelle, ...(v.land && { land: v.land }), ...(v.ort && { ort: v.ort }), ...(v.hauptverein && kennungen.has(v.hauptverein) && { hauptverein: v.hauptverein }), konto: undefined as unknown as number, einnahmen: 0, lohnrahmen: 0,
      trainer: chef && v.id === o.verein ? o.nutzer : v.trainer,
      taktik: { formation: ueblich, ausrichtung: 0, pressing: 0, elf: Array(11).fill(null), bank: [], anweisungen: {}, auto: true },
    };
  }
  const u21 = new Set(w.ligen.flatMap(l => l.art === 'u21' ? l.vereine : []));
  for (const s of d.spieler) {
    // Schätzwerte hängen nur am Namen, damit ein Spieler in jedem Spielstand gleich startet.
    const z = new Zufall(streuwert(s.name + s.verein)), geb = s.geb ?? erfundenerTag(s.name, 2026 - (u21.has(s.verein) || s.nr > 33 || !s.nr ? z.zahl(18, 20) : z.zahl(21, 27))), jahre = alter(geb, datum);
    const st = s.staerke ?? (u21.has(s.verein) ? schaetzeU21(w.vereine[s.verein].niveau, jahre, z) : schaetzeStaerke(w.vereine[s.verein].niveau, s.nr, jahre, !!s.leiheAn, z)), id = `s${w.zaehler++}`, stil = s.stil && STILE[s.stil] ? s.stil : undefined;
    w.spieler[id] = {
      id, name: s.name, nr: s.nr, nat: s.nat, geb, cm: s.cm, pos: s.pos, attr: attributeFuer(st, s.pos, jahre, z, stil, s.profil), pot: schaetzePotenzial(st, jahre, z), ...(stil && { stil }), ...(s.aussehen && { aussehen: s.aussehen }), ...(s.jugend && { jugendvereine: s.jugend }), ...(s.frueher && { frueher: s.frueher }),
      verein: s.verein, leiheVon: s.leiheVon, leiheAn: s.leiheAn, vertragBis: s.leiheVon ? saisonEnde(ERSTE_SAISON) : saisonEnde(ERSTE_SAISON + z.zahl(0, jahre > 32 ? 1 : 3)),
      gehalt: undefined as unknown as number, liste: false, zufrieden: 70, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [],
      herkunft: { geb: s.geb && s.gebStatus !== 'geschätzt' ? 'vorläufig' : 'geschätzt', pos: s.posStatus, staerke: 'geschätzt', vertrag: 'geschätzt' },
    };
  }
  const da = new Map<string, number>(), tw = new Map<string, number>(); for (const s of d.spieler) if (!s.leiheAn) { da.set(s.verein, (da.get(s.verein) ?? 0) + 1); if (s.pos === 'TW') tw.set(s.verein, (tw.get(s.verein) ?? 0) + 1); }
  const namen = namenslisten(d); mitKaderspeicher(() => { for (const v of d.vereine) if (v.liga === GAST || (da.get(v.id) ?? 0) < 20 || (tw.get(v.id) ?? 0) < 2) fuelleKader(w, v.id, v.land ?? w.ligen.find(l => l.id === v.liga)!.land, namen, u21.has(v.id)); });
  if (o.ich) { stelleSpielerAuf(w, o.ich); if (chef) w.vereine[o.verein].trainer = w.nutzer; } else if (o.amt === 'spieler' || o.vereint) throw new Error('Zuerst brauchst du einen Spieler.');
  for (const l of d.wettbewerbe) {
    if (l.spielplan) w.spiele.push(...l.spielplan.map((p, i): Spiel => ({ id: `${l.id}-${i}`, liga: l.id, tag: p.tag, datum: p.datum, h: p.h, a: p.a, erg: null })));
    else w.spiele.push(...neuerSpielplan(w, w.ligen.find(x => x.id === l.id)!));
  }
  w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));
  mitKaderspeicher(() => { for (const v of Object.values(w.vereine)) Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation)); ergaenzeMarkt(w); });
  const mein = w.vereine[o.verein];
  mein.taktik.auto = !chef;
  nachricht(w, `Willkommen bei ${mein.name}`, o.vereint ? 'Du bist Sportdirektor, Cheftrainer und Spieler in einer Person. Du planst den Kader, stellst auf und spielst selbst. Deinen Spieler findest du unter „Mein Spieler“.'
    : o.amt === 'spieler' ? `Du gehörst ab heute zum Kader von ${mein.trainer}. Er stellt nach Leistung auf. Training, Gespräche und Angebote findest du unter „Mein Spieler“.` : chef
    ? `Du bist neuer Cheftrainer. Lege Formation, Startelf und Anweisungen fest.`
    : o.amt === 'cotrainer' ? `Du bist neuer Co-Trainer von ${mein.trainer}. Du leitest das Training und berätst ihn vor und während der Spiele. Beides findest du unter „Team“ und dann „Training“.`
    : o.amt === 'jugendtrainer' ? `Du bist neuer Trainer unserer U19. Unter „Team“ stellst du auf, planst das Training und siehst deinen Kader. Statt der U19 kannst du in den ersten zwei Wochen auch die U17 übernehmen.`
    : `Du bist neuer Sportdirektor. Trainer ${mein.trainer} stellt die Mannschaft auf. Du kümmerst dich um Transfers und Verträge. Heute vereinbarte Wechsel gelten sofort, spätere erst ab dem 1. Januar.`, true, 'Vorstand');
  mitKaderspeicher(() => { ergaenzeFinanzen(w); ergaenzeKarriere(w); ergaenzeScouting(w); ergaenzeStab(w); uebernimmTrainer(w, d); uebernimmTrainerdaten(w, d); ergaenzeMedien(w); ergaenzeMessenger(w); ergaenzeVereinswelt(w); ergaenzeFans(w); vorstandsziel(w); }); neuePokale(w, null, d); ersteSuperpokale(w, d); ergaenzeNationen(w, alles); ergaenzeJugend(w, d); ergaenzeGeschichte(w); uebernimmNationaltrainer(w, alles); mitKaderspeicher(() => { ergaenzeTrainerwelt(w); beginneLaufbahn(w); });
  return w;
}
const GRUNDKADER: [Pos, number][] = [['TW', 2], ['IV', 4], ['LV', 2], ['RV', 2], ['DM', 2], ['ZM', 3], ['OM', 1], ['LA', 2], ['RA', 2], ['ST', 3]];
/** Kleine Länder mit wenigen bekannten Spielern leihen sich die Namen beim Nachbarn. */
const NACHBAR: Record<string, string> = { SMR: 'ITA', AND: 'ESP', GIB: 'ENG', LIE: 'SUI', MLT: 'ITA', LUX: 'FRA', FRO: 'DEN', NIR: 'ENG', WAL: 'ENG', KVX: 'ALB', CYP: 'GRE', MDA: 'ROU', BLR: 'RUS', KAZ: 'RUS' };
type Namen = Map<string, string[][]>;
function namenslisten(d: Startdaten): Namen { const n: Namen = new Map([['', []]]); for (const s of d.spieler) { const t = s.name.split(' '); if (t.length < 2) continue; n.get('')!.push(t); const l = n.get(s.nat); if (l) l.push(t); else n.set(s.nat, [t]); } return n; }
/** Von manchen Vereinen gibt es keinen vollständigen freien Kader. Fehlende Spieler werden erfunden und als erzeugt gekennzeichnet. */
function fuelleKader(w: Welt, verein: string, land: string, listen: Namen, jung = false) {
  const v = w.vereine[verein], da = kader(w, verein), z = new Zufall(streuwert('gast/' + verein)), eigene = listen.get(land) ?? [], nachbar = listen.get(NACHBAR[land] ?? '') ?? [], namen = eigene.length > 30 ? eigene : nachbar.length > 30 ? nachbar : listen.get('')!; let zahl = da.length;
  const fuege = (pos: Pos) => {
    const jahre = jung ? z.zahl(17, 20) : z.zahl(19, 32), st = Math.max(35, v.niveau - 4 + z.normal() * 2), id = `s${w.zaehler++}`;
    w.spieler[id] = { id, name: `${z.aus(namen)[0]} ${z.aus(namen).at(-1)}`, nr: 40 + zahl++, nat: land, geb: `${ERSTE_SAISON - jahre}-0${z.zahl(1, 6)}-${z.zahl(10, 28)}`, cm: z.zahl(172, 194), pos, attr: attributeFuer(st, pos, jahre, z), pot: schaetzePotenzial(st, jahre, z), verein, leiheVon: null, leiheAn: null, vertragBis: saisonEnde(ERSTE_SAISON + z.zahl(0, 3)), gehalt: undefined as unknown as number, liste: false, zufrieden: 70, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [], herkunft: { geb: 'erzeugt', pos: 'erzeugt', staerke: 'erzeugt', vertrag: 'erzeugt' } };
  };
  for (const [pos, n] of GRUNDKADER) for (let i = da.filter(s => s.pos === pos).length; i < n && (zahl < 23 || pos === 'TW'); i++) fuege(pos);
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
/** Übernimmt hinterlegte Merkmale für die 3D-Ansicht. Eine neue Kaderdatei wirkt so auch in laufenden Karrieren. */
export function uebernimmAussehen(w: Welt, d: Startdaten) {
  const neu = new Map(d.spieler.filter(s => s.aussehen).map(s => [s.name, s])); if (!neu.size) return;
  for (const s of Object.values(w.spieler)) { const q = neu.get(s.name); if (q && s.herkunft.staerke !== 'erzeugt' && (!q.geb || q.geb === s.geb)) s.aussehen = q.aussehen; }
}
/** Übernimmt Jugendklubs und frühere Vereine einer neueren Kaderdatei in eine laufende Karriere. Was im Spiel dazukam, bleibt erhalten. */
export function uebernimmLaufbahn(w: Welt, d: Startdaten) {
  const neu = new Map(d.spieler.filter(s => s.jugend || s.frueher).map(s => [`${s.name}/${s.geb}`, s])); if (!neu.size) return;
  for (const s of Object.values(w.spieler)) { const q = neu.get(`${s.name}/${s.geb}`); if (!q) continue; if (q.jugend) s.jugendvereine = q.jugend; const l = [...new Set([...(q.frueher ?? []), ...(s.frueher ?? [])])]; if (l.length) s.frueher = l; }
}
/** Üblicher Saisonstart, wenn kein echter Spielplan vorliegt. */
const BEGINN: Record<string, string> = { SUI: '07-25', AUT: '08-01', BEL: '07-25', NED: '08-07', POR: '08-07', ENG: '08-14', ESP: '08-14', KSA: '08-13', GER2: '08-05', GER3: '08-05', ENG2: '08-08', ENG21: '08-21', TUR: '08-14', CYP: '08-21', ISR: '08-21', GIB: '08-15', MLT: '08-08', AND: '09-12', SMR: '08-29', ALB: '08-21', LUX: '08-01', SCO: '08-01', NIR: '08-08', WAL: '08-08' };
/**
 * Lange Winterpause. `kalt` sind Länder, deren echte Saison dem Kalenderjahr folgt: Im Spiel beginnt auch dort alles am 1. Juli,
 * gespielt wird von Juli bis November und von März bis Juni. `mittel` sind Länder mit Pause von Mitte Dezember bis Anfang Februar.
 */
const KALT = new Set(['NOR', 'SWE', 'FIN', 'EST', 'LVA', 'LTU', 'FRO', 'ISL', 'IRL', 'GEO', 'KAZ', 'BLR']), MITTEL = new Set(['DEN', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BUL', 'SRB', 'CRO', 'SVN', 'BIH', 'MNE', 'MKD', 'KVX', 'UKR', 'RUS', 'MDA', 'ARM', 'AZE']);
/** Spieltage der ganzen Saison, bei Ligen mit Teilung einschließlich der Gruppenphase. */
export function ligatermine(w: Welt, l: Liga): string[] {
  if (KALT.has(l.land)) return spieltermine(w.saison, spieltage(l), '07-11', ['11-20', '03-05'], '06-14');
  const ab = BEGINN[l.land + (l.stufe > 1 ? l.stufe : '')] ?? BEGINN[l.land];
  return MITTEL.has(l.land) ? spieltermine(w.saison, spieltage(l), ab ?? '07-24', ['12-14', '02-08']) : spieltermine(w.saison, spieltage(l), ab, undefined, l.art === 'u21' ? '04-10' : undefined);
}
export function neuerSpielplan(w: Welt, l: Liga): Spiel[] {
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${l.id}`)), doppelt = l.art === 'u21' ? u21Plan(l, z) : paarungen(l.vereine, z), g = teilung(l), r = Array.from({ length: g ? hauptrunde(g) : spieltage(l) }, (_, i) => doppelt[i % doppelt.length]), t = ligatermine(w, l);
  return r.flatMap((tag, i) => tag.map(([h, a], j): Spiel => {
    const samstag = new Date(t[i] + 'T00:00:00Z').getUTCDay() === 6;
    return { id: `${l.id}-${w.saison}-${i}-${j}`, liga: l.id, tag: i + 1, datum: samstag && i < r.length - 2 ? plusTage(t[i], j === 0 ? -1 : j > 6 ? 1 : 0) : t[i], h, a, erg: null };
  }));
}
/** Mitarbeiter schreiben unter ihrem Namen. */
const ABSENDER: Record<string, Rolle> = { 'Co-Trainer': 'cotrainer', Torwarttrainer: 'torwarttrainer', Athletiktrainer: 'athletiktrainer', Spielanalyst: 'analyst', Mannschaftsarzt: 'arzt', Physiotherapeut: 'physio', Jugendleiter: 'jugendleiter', Sportdirektor: 'sportdirektor', 'Geschäftsführung': 'geschaeftsfuehrer' };
export function nachricht(w: Welt, titel: string, text: string, wichtig = false, von = 'Geschäftsstelle') {
  if (von === 'Co-Trainer' && istCoTrainer(w)) von = 'Spielanalyst'; // Der Nutzer schreibt sich nicht selbst.
  const p = ABSENDER[von] && w.stab?.verein === w.verein && w.stab.personen[ABSENDER[von]]; if (p) von = `${von === 'Geschäftsführung' ? 'Geschäftsführer' : von} ${p.name}`;
  w.post.unshift({ id: w.zaehler++, datum: w.datum, titel, text, wichtig, von, gelesen: false });
  if (w.post.length > 200) w.post.length = 200;
}
export const vereinsName = (w: Welt, id: string) => w.vereine[id]?.name ?? id;
/** Eigene Liga. Ohne Verein ist es die Liga des letzten Vereins. */
export const meineLiga = (w: Welt) => { const id = w.vereine[w.verein]?.liga ?? w.letzteLiga; return w.ligen.find(l => l.id === id) ?? w.ligen[0]; };
export type { Spieler };
