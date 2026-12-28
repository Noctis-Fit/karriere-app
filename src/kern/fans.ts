/**
 * Fans und Fankultur aller Vereine: Stimmung, Erwartung, aktive Fanszene, Rivalitäten, Freundschaften und Proteste.
 * Die Stimmung des eigenen Vereins steht in `w.medien.stimmung`, die aller anderen in `v.fans.stimmung`. Gelesen und geändert wird sie nur über `stimmung` und `stimme`.
 * Bekannte Rivalitäten und Freundschaften stehen mit Quellen in derbys.ts, neue entstehen im Spiel. Namen und Wesen der Fangruppen sind erfunden.
 * Eigener Zufall aus der Saat, damit Fans den Ablauf der übrigen Welt nur über ihre Wirkung verändern. Alle Stärken der Wirkung sind gewählt, nicht gemessen.
 */
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen } from './datum.ts';
import { bekannteFreunde, bekannteRivalen, paar } from './derbys.ts';
import { buche, interesse, plaetze } from './finanzen.ts';
import { landVon } from './lebenslauf.ts';
import { niveau, selbst } from './markt.ts';
import { faellig, poste, ruhe, vertrauen, wuerfel } from './medien.ts';
import { geschuetzt } from './schutz.ts';
import { spieleVonVerein } from './spielbuch.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import { unterChef } from './trainerteam.ts';
import type { Fanlage, Fanprotest, Protestgrund, Spiel, TabellenZeile, Verein, Welt } from './typen.ts';
import { trageEin } from './vereinswelt.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const INTERIM = 'Interimstrainer', NORMAL = 60, klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), kurz = (x: number) => Math.round(x * 10) / 10;
/** Ab dieser Hitze gilt eine Paarung als neue Rivalität, auf `KALT` fällt sie zurück, wenn sie einschläft. */
const HEISS = 24, KALT = 12, SCHONZEIT = 56, SPERRE = 28;
type Fanverein = Verein & { fans: Fanlage };
const mitFans = (w: Welt) => w.ligen.flatMap(l => l.art === 'u21' ? [] : l.vereine.map(id => w.vereine[id]).filter(v => v.fans)) as Fanverein[];
const kultur = (w: Welt) => w.fankultur!;

/** Legt die Fans an, auch in Spielständen aus früheren Versionen und für Vereine, die neu dazukommen. */
export function ergaenzeFans(w: Welt) {
  w.fankultur ??= { hitze: {}, freunde: [], getrennt: [], wechsel: w.wechsel.reduce((n, x) => Math.max(n, x.id), 0) };
  for (const v of Object.values(w.vereine)) if (v.weg && !v.fans) v.fans = { stimmung: v.id === w.verein && w.medien ? kurz(w.medien.stimmung) : NORMAL, trainer: [v.trainer, plusTage(w.datum, -SCHONZEIT)] };
}

/* ---------- Stimmung ---------- */
const eigener = (w: Welt, id: string) => !!w.verein && id === w.verein && w.medien?.verein === id;
export const stimmung = (w: Welt, id: string) => eigener(w, id) ? w.medien!.stimmung : w.vereine[id]?.fans?.stimmung ?? NORMAL;
export function stimme(w: Welt, id: string, d: number) { if (eigener(w, id)) w.medien!.stimmung = klemme(w.medien!.stimmung + d, 0, 100); else { const f = w.vereine[id]?.fans; if (f) f.stimmung = kurz(klemme(f.stimmung + d, 0, 100)); } }

/* ---------- Erwartung ---------- */
/** Woran Fans ihren Verein messen, auf der Skala des Vereinsniveaus. Ein großer Name und ein Aufschwung wecken mehr Hoffnung, als der Kader hergibt. */
export function anspruch(w: Welt, id: string) { const n = niveau(w, id), g = w.vereine[id]?.weg; return g ? n + klemme((g.tradition - n) * 0.4, -1.5, 3) + g.schwung * 0.8 + (g.investor ? 1 : 0) - (g.umbau ? 1.5 : 0) : n; }
/** Tabellenplatz, den die Fans jedes Vereins einer Liga erwarten */
export function erwartungen(w: Welt, liga: { vereine: string[] }) { const a = new Map(liga.vereine.map(id => [id, anspruch(w, id)])); return new Map([...liga.vereine].sort((x, y) => a.get(y)! - a.get(x)!).map((id, i) => [id, i + 1])); }
/** Wohin sich die Stimmung ohne neue Ergebnisse bewegt. Hängt von Tabelle, Erwartung und Eintrittspreis ab. */
function ruhepuls(v: Verein, platz: number, erwartet: number, vereine: number, gespielt: number) { return NORMAL + (gespielt >= 6 ? klemme((erwartet - platz) / vereine * 55, -22, 20) : 0) - ((v.finanzen?.preis ?? 1) - 1) * 35; }

/* ---------- Fanszene ---------- */
const FORM = ['Kollektiv', 'Bündnis', 'Szene', 'Block', 'Freundeskreis'], WORT = ['Morgenrot', 'Leuchtfeuer', 'Sturmglocke', 'Rückenwind', 'Windrose', 'Paukenschlag', 'Wellenbrecher', 'Funkenflug', 'Nachtwache', 'Donnerhall', 'Dauerton', 'Fernweh', 'Wolkenbruch', 'Kompass'];
export const WESEN = {
  laut: { name: 'laut', text: 'Sie singen 90 Minuten durch. Der Heimvorteil ist etwas größer.', heim: 0.06, protest: 1 },
  kritisch: { name: 'kritisch', text: 'Sie sagen offen ihre Meinung und protestieren schneller.', heim: 0, protest: 1.5 },
  treu: { name: 'treu', text: 'Sie stehen auch in schlechten Zeiten hinter der Mannschaft und protestieren selten.', heim: 0, protest: 0.55 },
  kreativ: { name: 'kreativ', text: 'Sie sind für große Choreografien bekannt. In Derbys hilft das besonders.', heim: 0, protest: 1 },
} as const;
/** Aktive Fanszene eines Vereins. Folgt fest aus seiner Kennung und wird nicht gespeichert. Sehr kleine Vereine haben keine. */
export function szene(v: Verein) {
  const n = v.finanzen?.nachfrage ?? 0; if (!v.fans || n < 1200) return null; const h = Math.abs(streuwert(`${v.id}/fanszene`)), art = (Object.keys(WESEN) as (keyof typeof WESEN)[])[(h >>> 3) % 4];
  return { name: `${FORM[h % FORM.length]} ${WORT[(h >>> 8) % WORT.length]}`, art, mitglieder: Math.round(n * (0.02 + (h % 100) / 5000) / 10) * 10 };
}

/* ---------- Rivalen und Freunde ---------- */
/** Bis zu dieser Entfernung (km) gelten Vereine derselben Liga ohne bekannten Rivalen als Nachbarn mit eigenem Derby. */
const NAH = 30;
const entfernung = (a: [number, number], b: [number, number]) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371; };
const karten = new WeakMap<Welt['ligen'], { saison: number; je: Map<string, string> }>();
/** Nächster Verein der eigenen Liga, einmal je Saison berechnet */
function nachbar(w: Welt, id: string) {
  let karte = karten.get(w.ligen);
  if (karte?.saison !== w.saison) {
    const je = new Map<string, string>(); karten.set(w.ligen, karte = { saison: w.saison, je });
    for (const l of w.ligen) { const da = l.vereine.map(x => w.vereine[x]).filter(v => v?.ort && v.fans); for (const v of da) { if (bekannteRivalen(v.id).length) continue; let nah = NAH, wer = ''; for (const x of da) if (x !== v) { const d = entfernung(v.ort!, x.ort!); if (d < nah) { nah = d; wer = x.id; } } if (wer) je.set(v.id, wer); } }
  }
  return karte.je.get(id);
}
/** 0 keine, 1 Nachbarn, 2 im Spiel entstanden, 3 bekannte Rivalität */
export function rivalitaet(w: Welt, a: string, b: string): 0 | 1 | 2 | 3 { return bekannteRivalen(a).includes(b) ? 3 : (w.fankultur?.hitze[paar(a, b)] ?? 0) >= HEISS ? 2 : nachbar(w, a) === b || nachbar(w, b) === a ? 1 : 0; }
export function befreundet(w: Welt, a: string, b: string) { const p = paar(a, b), k = w.fankultur; return !!k && !k.getrennt.includes(p) && (k.freunde.includes(p) || bekannteFreunde(a).includes(b)); }
export function rivalen(w: Welt, id: string): { id: string; art: 1 | 2 | 3 }[] {
  const heiss = Object.entries(w.fankultur?.hitze ?? {}).filter(([p, h]) => h >= HEISS && p.split('/').includes(id)).map(([p]) => p.split('/').find(x => x !== id)!), l = new Set([...bekannteRivalen(id), ...heiss, ...(nachbar(w, id) ? [nachbar(w, id)!] : [])]);
  return [...l].filter(x => w.vereine[x]).map(x => ({ id: x, art: rivalitaet(w, id, x) as 1 | 2 | 3 })).sort((a, b) => b.art - a.art || +(w.vereine[b.id].liga === w.vereine[id].liga) - +(w.vereine[a.id].liga === w.vereine[id].liga));
}
export const freunde = (w: Welt, id: string) => [...new Set([...bekannteFreunde(id), ...(w.fankultur?.freunde ?? []).filter(p => p.split('/').includes(id)).map(p => p.split('/').find(x => x !== id)!)])].filter(x => w.vereine[x] && befreundet(w, id, x));
/** Ein Anlass heizt das Verhältnis zweier Fanlager auf. Gezählt wird auch bei bekannten Rivalen nicht, die sind es ohnehin. */
function heize(w: Welt, a: string, b: string, d: number) {
  if (!w.vereine[a]?.fans || !w.vereine[b]?.fans || bekannteRivalen(a).includes(b)) return; const k = kultur(w), p = paar(a, b), vorher = k.hitze[p] ?? 0, h = k.hitze[p] = kurz(Math.min(70, vorher + d));
  if (befreundet(w, a, b)) { if (h >= 18) { k.freunde = k.freunde.filter(x => x !== p); k.getrennt.push(p); chronik(w, 'fanfreundschaft', a, `Die Fanfreundschaft zwischen ${vereinsName(w, a)} und ${vereinsName(w, b)} ist zerbrochen.`); } return; }
  if (vorher < HEISS && h >= HEISS) chronik(w, 'rivalitaet', a, `Aus ${vereinsName(w, a)} gegen ${vereinsName(w, b)} ist eine neue Rivalität geworden. Beide Fanlager fiebern diesen Spielen entgegen.`, b);
}
const gewicht = (v: Verein): 1 | 2 | 3 => { const n = Math.max(v.niveau, v.weg?.tradition ?? 0); return n >= 80 ? 3 : n >= 68 ? 2 : 1; };
function chronik(w: Welt, art: 'protest' | 'rivalitaet' | 'fanfreundschaft', verein: string, text: string, zweiter?: string) {
  // Proteste kleiner Vereine anderer Ligen würden die gemeinsame Chronik überfüllen.
  if (art !== 'protest' || gewicht(w.vereine[verein]) > 1 || w.vereine[verein].liga === meineLiga(w).id) trageEin(w, art, verein, text, gewicht(w.vereine[verein])); if (w.verein && (verein === w.verein || zweiter === w.verein) && art !== 'protest') nachricht(w, art === 'rivalitaet' ? 'Eine neue Rivalität' : 'Neues aus der Fanszene', text, false, 'Fanbeauftragter');
}

/* ---------- Spieltag ---------- */
const ergebnis = (s: Spiel, heim: boolean) => { const d = (s.erg![0] - s.erg![1]) || (s.elfer ? s.elfer[0] - s.elfer[1] : 0); return Math.sign(heim ? d : -d); };
/** Um so viel ändert ein Ergebnis die Stimmung im Verein `id`. Gemessen wird am Anspruch der Fans, Derbys zählen mehr. */
export function wirkung(w: Welt, id: string, s: Spiel) {
  const heim = s.h === id, g = heim ? s.a : s.h, d = ergebnis(s, heim), r = rivalitaet(w, id, g), erwartet = 1 / (1 + 10 ** (-(anspruch(w, id) - niveau(w, g) + (s.neutral ? 0 : heim ? 2.5 : -2.5)) / 13));
  return ((d > 0 ? 1.03 : d === 0 ? 0.48 : 0.03) - erwartet) * 7 * (r >= 2 ? 1.7 : r ? 1.35 : befreundet(w, id, g) ? 0.75 : 1) - (d < 0 && Math.abs(s.erg![0] - s.erg![1]) >= 4 ? 3 : 0);
}
/** Nach jedem Spiel. Den eigenen Verein übernimmt `medienspiel`, dort melden sich die Fans auch zu Wort. */
export function fanspiel(w: Welt, s: Spiel, rote: number) {
  if (!w.fankultur) return; for (const id of [s.h, s.a]) { if (w.vereine[id].fans && !eigener(w, id)) stimme(w, id, wirkung(w, id, s)); if (w.vereine[id].fans?.fahrt === s.id) delete w.vereine[id].fans!.fahrt; }
  if (w.vereine[s.h].liga !== w.vereine[s.a].liga) { if (/^(Endspiel|Finale)$/.test(s.runde ?? '')) heize(w, s.h, s.a, 8); return; }
  const h = (rote >= 2 ? 5 : 0) + (s.runde && !s.neutral ? 4 : /^(Endspiel|Finale)$/.test(s.runde ?? '') ? 12 : 0); if (h) heize(w, s.h, s.a, h);
}
/** Mehr oder weniger Andrang im Stadion durch Stimmung, Gegner und Proteste. 1 ist der Normalfall. */
export function andrang(w: Welt, s: Spiel) {
  const v = w.vereine[s.h], f = v.fans; if (!f) return 1; const r = rivalitaet(w, s.h, s.a), p = f.protest?.stufe ?? 0;
  return (1 + (stimmung(w, s.h) - NORMAL) / 700) * (r >= 2 ? 1.1 : r ? 1.06 : befreundet(w, s.h, s.a) ? 1.04 : 1) * (p === 3 ? 0.78 : p === 2 ? 0.94 : 1);
}
/** Stärke des Heimvorteils im Verhältnis zum Normalfall. Volle, gut gelaunte Ränge helfen, bei einem Stimmungsboykott fehlt viel davon. Ganz verschwindet er nie. */
export function rueckhalt(w: Welt, s: Spiel) {
  const v = w.vereine[s.h], f = v?.fans; if (!f || !v.finanzen || s.neutral) return 1;
  const voll = Math.min(1, interesse(w, s) / Math.max(1, plaetze(v))), r = rivalitaet(w, s.h, s.a), x = szene(v), p = f.protest?.stufe ?? 0;
  return klemme((1 + (stimmung(w, s.h) - NORMAL) * 0.005 + (voll - 0.8) * 0.25 + (x ? WESEN[x.art].heim : 0) + (r ? x?.art === 'kreativ' ? 0.16 : 0.08 : befreundet(w, s.h, s.a) ? -0.1 : 0) - (w.vereine[s.a].fans?.fahrt === s.id ? 0.15 : 0)) * (p === 3 ? 0.5 : p === 2 ? 0.65 : 1), 0.4, 1.3);
}
/** Satz zum Anpfiff, wenn auf den Rängen etwas Besonderes passiert */
export function kulisse(w: Welt, s: Spiel) {
  const v = w.vereine[s.h], x = v?.fans && !s.neutral ? szene(v) : null; if (!x) return ''; const p = v.fans!.protest;
  return p && p.stufe > 1 ? p.stufe === 3 ? ' Ganze Blöcke bleiben aus Protest leer.' : ' Die Kurve schweigt aus Protest.' : rivalitaet(w, s.h, s.a) ? ' Zum Derby zeigt die Kurve eine große Choreografie.' : befreundet(w, s.h, s.a) ? ' Beide Fanlager begrüßen sich mit Applaus.' : '';
}

/* ---------- Proteste ---------- */
export const GRUND: Record<Protestgrund, string> = { trainer: 'gegen den Trainer', spieler: 'gegen einen Spieler', vorstand: 'gegen die Vereinsführung', preise: 'gegen die Eintrittspreise', investor: 'gegen den Investor' };
export const STUFE = { 1: 'Spruchbänder und Pfiffe', 2: 'Stimmungsboykott', 3: 'Leere Blöcke' } as const;
/** Wie stark Fanproteste die Entlassung eines Trainers beschleunigen. 1 ist der Normalfall. */
export const fandruck = (w: Welt, id: string) => { const p = w.vereine[id]?.fans?.protest; return p?.grund === 'trainer' ? [1.25, 1.5, 1.8][p.stufe - 1] : 1; };
const wen = (w: Welt, v: Fanverein, p: Fanprotest) => p.grund === 'spieler' ? `gegen ${w.spieler[p.wer!]?.name ?? 'einen Spieler'}` : p.grund === 'trainer' ? `gegen Trainer ${p.wer}` : GRUND[p.grund];
export const protesttext = (w: Welt, id: string) => { const v = w.vereine[id] as Fanverein, p = v.fans?.protest; return p ? `${STUFE[p.stufe]} ${wen(w, v, p)}` : null; };

function anlass(w: Welt, z: Zufall, v: Fanverein): Fanprotest | null {
  const g = v.weg!, n = niveau(w, v.id), frisch = tageZwischen(v.fans.trainer[1], w.datum) < SCHONZEIT || v.trainer === INTERIM, preis = v.finanzen?.preis ?? 1, mitte = [...kader(w, v.id)].sort((a, b) => b.gehalt - a.gehalt).slice(0, 8);
  const l = mitte.filter(s => !s.leiheAn && !s.verletzt && !geschuetzt(w, s) && s.stat.sp >= 4 && s.form < -3 && staerke(s) >= n - 3);
  const wahl: [Protestgrund, number][] = [['trainer', frisch ? 0 : 3], ['vorstand', 1 + (g.umbau || v.finanzen?.notlage ? 3 : 0) + (frisch ? 2 : 0)], ['spieler', l.length ? 0.8 : 0], ['preise', preis > 1.1 ? 4 : 0], ['investor', investorNeu(w, v) ? 4 : 0]];
  const grund = z.gewichtet(wahl, x => x[1])[0]; return { grund, seit: w.datum, stufe: 1, ...(grund === 'trainer' ? { wer: v.trainer } : grund === 'spieler' ? { wer: z.aus(l).id } : {}) };
}
const investorNeu = (w: Welt, v: Verein) => (v.weg?.investor && w.saison - v.weg.investor.seit <= 1) || (v.id === w.verein && !!w.fuehrung?.investor && tageZwischen(w.fuehrung.investor, w.datum) < 200);
/** Ist der Grund des Protests aus der Welt? */
const erledigt = (w: Welt, v: Fanverein, p: Fanprotest) => p.grund === 'trainer' ? v.trainer !== p.wer : p.grund === 'spieler' ? w.spieler[p.wer!]?.verein !== v.id : p.grund === 'preise' ? (v.finanzen?.preis ?? 1) <= 1 : p.grund === 'investor' ? !v.weg?.investor && !(v.id === w.verein && w.fuehrung?.investor) : false;
function beginne(w: Welt, z: Zufall, v: Fanverein, p: Fanprotest) { v.fans.protest = p; rede(w, z, v, 'beginn'); }
function beende(w: Welt, z: Zufall, v: Fanverein, wie: 'erfolg' | 'ruhe') { rede(w, z, v, wie); delete v.fans.protest; v.fans.ruhe = plusTage(w.datum, wie === 'erfolg' ? 84 : 56); stimme(w, v.id, wie === 'erfolg' ? 8 : 3); }

const REDE = {
  beginn: ['Es reicht. Wir protestieren {gegen}.', 'Wir haben lange geschwiegen. Ab heute hört ihr uns: Protest {gegen}.', 'Am Wochenende hängen unsere Banner verkehrt herum. Unser Protest richtet sich {gegen}.'],
  schweigen: ['Ab sofort keine Gesänge mehr, bis sich etwas ändert. Unser Protest {gegen} geht weiter.', 'Beim nächsten Heimspiel bleibt es bei uns still.'], leer: ['Wir bleiben draußen. Unser Block bleibt beim nächsten Heimspiel leer.', 'Leere Ränge sind die letzte Sprache, die man hier versteht.'],
  erfolg: ['Unser Protest hat etwas bewirkt. Jetzt stehen wir wieder zusammen.', 'Man hat uns zugehört. Am Wochenende wird es wieder laut.'], ruhe: ['Wir beenden den Protest. Die Mannschaft braucht uns jetzt.', 'Genug geschwiegen. Im nächsten Heimspiel singen wir wieder.'],
  choreo: ['Für das Spiel gegen {g} haben wir wochenlang gemalt und genäht. Kommt früh in den Block!', 'Derbyzeit. Gegen {g} zählt jede Stimme.'], freund: ['Gegen {g} treffen wir Freunde. Nach dem Spiel feiern beide Fanlager zusammen.', 'Besuch von Freunden: Willkommen, {g}!'], fahrt: ['Der Verein bezahlt uns die Busse zum nächsten Auswärtsspiel. Wir kommen mit allem, was Beine hat.'],
} as const;
const NEUES = { beginn: 'Fans protestieren', schweigen: 'Die Kurve schweigt', leer: 'Fans bleiben dem Stadion fern', erfolg: 'Der Fanprotest ist beendet', ruhe: 'Der Fanprotest ist beendet' } as const;
/** Wortmeldung der Fanszene. Im eigenen Verein kommt dazu eine Nachricht, in der eigenen Liga ein Beitrag. */
function rede(w: Welt, z: Zufall, v: Fanverein, was: keyof typeof NEUES) {
  const p = v.fans.protest!, x = szene(v)!, gegen = wen(w, v, p), eigen = v.id === w.verein, schlecht = was !== 'erfolg' && was !== 'ruhe', name = vereinsName(w, v.id);
  if (was === 'leer') chronik(w, 'protest', v.id, `Der Fanprotest bei ${name} ${gegen} erreicht seinen Höhepunkt. Ganze Blöcke bleiben leer.`);
  if (eigen) nachricht(w, NEUES[was], `${x.name}: „${z.aus(REDE[was]).replace('{gegen}', gegen)}“ ${{ beginn: 'Unter „Fans“ kannst du das Gespräch suchen.', schweigen: 'Ohne Stimmung ist unser Heimvorteil deutlich kleiner.', leer: 'Es kommen weniger Zuschauer, und der Heimvorteil ist fast weg.', erfolg: '', ruhe: '' }[was]}`.trim(), schlecht, 'Fanbeauftragter');
  if (w.medien && (eigen || (v.liga === meineLiga(w).id && was !== 'schweigen'))) poste(w, wuerfel(w, `fans/${v.id}/${was}`), { thema: 'fankultur', art: 'fan', name: x.name, verein: v.id, text: z.aus(REDE[was]).replace('{gegen}', gegen), mixThema: schlecht ? 'schlecht' : 'gut', mix: ['fan', 'fan', 'presse'], wucht: 1.4 });
}

/** Eine Woche Protest: Er wächst, ebbt ab oder erreicht sein Ziel. */
function protestwoche(w: Welt, z: Zufall, v: Fanverein, mein: boolean) {
  const p = v.fans.protest!, s = stimmung(w, v.id), tage = tageZwischen(p.seit, w.datum); if (erledigt(w, v, p)) return beende(w, z, v, 'erfolg');
  if (s > 52 && p.grund !== 'preise' || tage > 126) return beende(w, z, v, 'ruhe');
  if (s > 44 && z.chance(0.3)) { if (p.stufe === 1) return beende(w, z, v, 'ruhe'); p.stufe--; } else if (p.stufe < 3 && tage >= 14 && z.chance((s < 22 ? 0.2 : s < 32 ? 0.09 : p.grund === 'preise' ? 0.08 : 0.02) / p.stufe)) { p.stufe++; rede(w, z, v, p.stufe === 2 ? 'schweigen' : 'leer'); }
  if (p.grund === 'spieler') { const x = w.spieler[p.wer!]; x.zufrieden = klemme(x.zufrieden - 1.5 * p.stufe, 0, 100); if (p.stufe > 1 && !selbst(w, v.id) && !x.leiheVon) x.liste = true; }
  if (mein) {
    // Als Trainer trifft der Protest gegen den Trainer den Nutzer, in den höheren Ämtern der gegen Führung, Preise und Investor.
    const ich = p.grund === 'trainer' ? p.wer === w.nutzer : p.grund !== 'spieler' && w.modus === 'sportdirektor'; vertrauen(w, ich ? -0.8 * p.stufe : p.grund === 'trainer' && w.modus === 'sportdirektor' ? -0.3 * p.stufe : 0); if (w.modus === 'sportdirektor') return;
  }
  if (p.grund === 'preise' && p.stufe > 1 && z.chance(0.35)) { v.finanzen!.preis = 1; return beende(w, z, v, 'erfolg'); }
  if (p.stufe < 3) return;
  if (p.grund === 'investor' && v.weg?.investor && v.weg.investor.geduld > 1 && z.chance(0.12)) v.weg.investor.geduld--;
  // Die Vereinsführung lenkt ein und denkt im Sommer neu über ihr Ziel nach.
  if (p.grund === 'vorstand' && z.chance(0.12)) { v.weg!.zielSeit = 0; chronik(w, 'protest', v.id, `Nach den Protesten lenkt die Führung von ${vereinsName(w, v.id)} ein und kündigt einen Neuanfang an.`); beende(w, z, v, 'erfolg'); }
}

/* ---------- Woche und Jahr ---------- */
/** Wechsel zwischen Rivalen verärgern die Fans des abgebenden Vereins und heizen das Verhältnis auf. */
function wechselblick(w: Welt) {
  const k = kultur(w); let bis = k.wechsel;
  for (const x of w.wechsel) {
    if (x.id <= k.wechsel) continue; bis = Math.max(bis, x.id); if (x.leihe || !x.stamm || !x.von || !w.vereine[x.von]?.fans || !w.vereine[x.nach]?.fans) continue;
    const r = rivalitaet(w, x.von, x.nach); stimme(w, x.von, r >= 2 ? -6 : eigener(w, x.von) ? 0 : -1); if (r >= 2) stimme(w, x.nach, 3); if (w.vereine[x.von].liga === w.vereine[x.nach].liga) { const s = w.spieler[x.spieler]; heize(w, x.von, x.nach, s && staerke(s) >= niveau(w, x.nach) + 1 ? 9 : 4); }
  }
  k.wechsel = bis;
}
/** Jeden Montag: Stimmung, neue Trainer, Proteste aller Vereine und die Vorfreude auf Derbys. */
export function fanwoche(w: Welt) {
  ergaenzeFans(w); wechselblick(w); const pause = ruhe(w), z = new Zufall(streuwert(`${w.saat}/${w.datum}/fans`));
  for (const l of w.ligen) {
    if (l.art === 'u21') continue; const t = ligatabelle(l, w.spiele), soll = erwartungen(w, l), platz = new Map(t.map((x, i) => [x.verein, i + 1])), sp = t[0]?.sp ?? 0;
    for (const id of l.vereine) {
      const v = w.vereine[id] as Fanverein, f = v.fans; if (!f) continue; const mein = eigener(w, id);
      stimme(w, id, (ruhepuls(v, platz.get(id) ?? 1, soll.get(id)!, l.vereine.length, pause ? 0 : sp) - stimmung(w, id)) * (pause ? 0.08 : 0.055));
      if (v.trainer !== f.trainer[0]) { if (v.trainer !== INTERIM && stimmung(w, id) < 55) stimme(w, id, 5); f.trainer = [v.trainer, w.datum]; }
      const x = szene(v); if (!x) continue; if (f.protest) { if (pause && !erledigt(w, v, f.protest)) continue; protestwoche(w, z, v, mein); continue; } if (pause || (f.ruhe && f.ruhe > w.datum)) continue; delete f.ruhe;
      const s = stimmung(w, id), p = ((s < 28 ? 0.22 : s < 34 ? 0.1 : s < 40 ? 0.025 : 0) + ((v.finanzen?.preis ?? 1) > 1.1 && s < 56 ? 0.1 : 0) + (investorNeu(w, v) && s < 58 ? landVon(w, id) === 'GER' ? 0.06 : 0.015 : 0)) * WESEN[x.art].protest * (f.beirat ? 0.5 : 1);
      if (p && z.chance(p)) beginne(w, z, v, anlass(w, z, v)!);
    }
  }
  if (!pause && w.verein && w.vereine[w.verein].fans) vorfreude(w);
}
/** Vor Derbys und Spielen gegen Freunde meldet sich die eigene Fanszene. */
function vorfreude(w: Welt) {
  const s = spieleVonVerein(w, w.verein).find(x => !x.erg), x = szene(w.vereine[w.verein]); if (!s || !x || !w.medien || tageZwischen(w.datum, s.datum) > 7 || w.vereine[w.verein].fans!.protest) return; const g = s.h === w.verein ? s.a : s.h, r = rivalitaet(w, w.verein, g), freund = !r && befreundet(w, w.verein, g);
  if (!r && !freund || !faellig(w, `choreo/${s.id}`, 5)) return; const z = wuerfel(w, 'choreo'); poste(w, z, { thema: 'fankultur', art: 'fan', name: x.name, text: z.aus(REDE[r ? 'choreo' : 'freund']).replace('{g}', vereinsName(w, g)), mixThema: 'gut', mix: ['fan', 'fan'], wucht: 1.5 });
}
/** Einmal im Jahr nach Auf- und Abstieg. `tabellen` sind die Abschlusstabellen, `vorher` ist die Liga vor dem Sommer. */
export function fanjahr(w: Welt, tabellen: Record<string, TabellenZeile[]>, saison: number, vorher: Map<string, string>) {
  ergaenzeFans(w); const k = kultur(w), z = new Zufall(streuwert(`${w.saat}/${saison}/fanjahr`)), stufe = new Map(w.ligen.map(l => [l.id, l.stufe]));
  for (const [p, h] of Object.entries(k.hitze)) {
    const n = kurz(h * 0.85), [a, b] = p.split('/'), x = w.vereine[a], y = w.vereine[b]; if (n < 3 || !x || !y) delete k.hitze[p];
    // Eine entstandene Rivalität hält über Jahre. Sie schläft eher ein, wenn sich die Vereine nicht mehr begegnen.
    else k.hitze[p] = h < HEISS ? n : z.chance(x.liga === y.liga ? 0.05 : 0.25) ? KALT : Math.max(HEISS, n);
  }
  // Enge Titelkämpfe und knappe Abstiege bleiben im Gedächtnis.
  for (const [id, t] of Object.entries(tabellen)) {
    if (!stufe.has(id) || t.length < 4 || w.ligen.find(l => l.id === id)?.art === 'u21') continue; if (t[0].punkte - t[1].punkte <= 4) heize(w, t[0].verein, t[1].verein, 16);
    const ab = t.findIndex(x => (stufe.get(w.vereine[x.verein]?.liga) ?? 0) > stufe.get(id)!); if (ab > 0 && t[ab - 1].punkte - t[ab].punkte <= 2) heize(w, t[ab - 1].verein, t[ab].verein, 16);
  }
  for (const v of mitFans(w)) {
    const f = v.fans, d = (stufe.get(vorher.get(v.id) ?? v.liga) ?? 0) - stufe.get(v.liga)!; stimme(w, v.id, (NORMAL - stimmung(w, v.id)) * 0.35 + (d > 0 ? 10 : d < 0 ? -9 : 0) + (!eigener(w, v.id) && tabellen[vorher.get(v.id) ?? v.liga]?.[0]?.verein === v.id ? 8 : 0));
    if (f.protest) { if (f.protest.grund === 'spieler' || f.protest.grund === 'trainer') { delete f.protest; } else f.protest.stufe = 1; } delete f.fahrt;
    // KI-Vereine passen im Sommer die Preise an: In Not verlangen sie mehr, bei leeren Rängen weniger.
    if (v.finanzen && !(v.id === w.verein && w.modus === 'sportdirektor')) { const x = v.finanzen, not = !!v.weg?.umbau || x.notlage || x.schulden > v.einnahmen * 0.3; x.preis = not && z.chance(0.4) ? 1.2 : x.nachfrage < v.kapazitaet * 0.55 && z.chance(0.2) ? 0.8 : 1; }
  }
  // Der Feind meines Feindes: Selten nähern sich zwei Fanlager an, die denselben Rivalen haben.
  const laender = new Map<string, Fanverein[]>(); for (const v of mitFans(w)) if (szene(v)) { const l = landVon(w, v.id) ?? ''; (laender.get(l) ?? laender.set(l, []).get(l)!).push(v); }
  for (const l of laender.values()) {
    if (!z.chance(0.12)) continue; const a = z.aus(l), feind = z.aus([...rivalen(w, a.id), null]); if (!feind) continue;
    const b = rivalen(w, feind.id).map(x => x.id).filter(x => x !== a.id && w.vereine[x].fans && !rivalitaet(w, a.id, x) && !befreundet(w, a.id, x) && !k.getrennt.includes(paar(a.id, x)))[0]; if (!b) continue;
    k.freunde.push(paar(a.id, b)); chronik(w, 'fanfreundschaft', a.id, `Die Fans von ${a.name} und ${vereinsName(w, b)} schließen Freundschaft. Beide verbindet die Rivalität zu ${vereinsName(w, feind.id)}.`, b);
  }
}

/* ---------- Handeln ---------- */
export type Fanschritt = 'gespraech' | 'hart' | 'preise' | 'fahrt' | 'beirat';
export const fahrtkosten = (v: Verein) => Math.max(3000, Math.round((v.finanzen?.nachfrage ?? 0) * 0.04 * 45 / 1000) * 1000);
/** Warum dieser Schritt gerade nicht geht. null heißt, er ist möglich. */
export function fanhindernis(w: Welt, was: Fanschritt): string | null {
  const v = w.vereine[w.verein], f = v?.fans; if (!v || !f) return 'Zu diesem Verein gibt es keine eigene Fanszene.'; if (!szene(v)) return 'Der Verein hat keine organisierte Fanszene.'; const p = f.protest;
  if (unterChef(w)) return 'Mit den Fans sprechen Cheftrainer und Vereinsführung.'; if (['preise', 'fahrt', 'beirat'].includes(was) && w.modus !== 'sportdirektor') return 'Das entscheidet die Vereinsführung.';
  if (was === 'gespraech' || was === 'hart') { if (was === 'hart' && !p) return 'Zurzeit protestiert niemand.'; return f.gespraech && f.gespraech > w.datum ? `Das letzte Treffen ist noch nicht lange her. Das nächste ist in ${tageZwischen(w.datum, f.gespraech)} ${tageZwischen(w.datum, f.gespraech) === 1 ? 'Tag' : 'Tagen'} möglich.` : null; }
  if (was === 'preise') return p?.grund === 'preise' ? null : 'Die Preise sind gerade nicht das Thema.'; if (was === 'beirat') return f.beirat ? 'Den Fanbeirat gibt es schon.' : null;
  return f.fahrt ? 'Die nächste Fahrt ist schon bezahlt.' : f.fahrtAb && f.fahrtAb > w.datum ? `Die nächste Fahrt ist in ${tageZwischen(w.datum, f.fahrtAb)} Tagen möglich.` : !auswaerts(w) ? 'Zurzeit steht kein Auswärtsspiel an.' : v.konto < fahrtkosten(v) ? 'Dafür reicht das Transferbudget nicht.' : null;
}
const auswaerts = (w: Welt) => spieleVonVerein(w, w.verein).find(s => !s.erg && s.a === w.verein && !s.neutral);
export function fanschritt(w: Welt, was: Fanschritt): string {
  const g = fanhindernis(w, was); if (g) throw new Error(g); const v = w.vereine[w.verein] as Fanverein, f = v.fans, m = w.medien!, z = wuerfel(w, `fans/${was}`), p = f.protest;
  if (was === 'preise') { v.finanzen!.preis = 1; stimme(w, v.id, 5); beende(w, z, v, 'erfolg'); return 'Die Preise sind wieder normal. Die Fans beenden ihren Protest.'; }
  if (was === 'beirat') { f.beirat = true; stimme(w, v.id, 4); return 'Der Fanbeirat ist gegründet. Proteste entstehen seltener. Höhere Eintrittspreise nehmen euch die Fans dafür umso übler.'; }
  if (was === 'fahrt') { const s = auswaerts(w)!; buche(v, 'betrieb', -fahrtkosten(v)); f.fahrt = s.id; f.fahrtAb = plusTage(w.datum, SPERRE); stimme(w, v.id, 3); poste(w, z, { thema: 'fankultur', art: 'fan', name: szene(v)!.name, text: z.aus(REDE.fahrt), mixThema: 'gut', mix: ['fan', 'fan'] }); return `Viele Fans reisen mit zu ${vereinsName(w, s.h)}. Der Heimvorteil des Gegners ist dort kleiner.`; }
  f.gespraech = plusTage(w.datum, SPERRE);
  if (was === 'hart') {
    vertrauen(w, 1); if (z.chance(0.35)) { beende(w, z, v, 'ruhe'); return 'Der Vorstand steht hinter dir. Der Protest verläuft im Sande.'; }
    stimme(w, v.id, -4); if (p!.stufe < 3) { p!.stufe++; rede(w, z, v, p!.stufe === 2 ? 'schweigen' : 'leer'); } return 'Der Vorstand schätzt deine klare Haltung. Die Fans fühlen sich nicht ernst genommen, der Protest wird größer.';
  }
  const gut = z.chance(0.3 + m.glaube / 200); stimme(w, v.id, gut ? 4 : 1); if (!p) return gut ? 'Ein offenes Gespräch. Die Fans fühlen sich ernst genommen.' : 'Ein höfliches Gespräch ohne große Wirkung.';
  if (!gut) return 'Die Fans hören zu, glauben dir aber noch nicht. Der Protest geht weiter.'; if (p.stufe > 1) { p.stufe--; return 'Das Gespräch hilft. Die Fans fahren ihren Protest etwas zurück.'; } beende(w, z, v, 'ruhe'); return 'Das Gespräch hilft. Die Fans beenden ihren Protest.';
}
