/**
 * Wie Vereine auf dem Transfermarkt handeln: Jeder verfolgt eine Linie, die aus Ziel, Geldgeber, Lage und Gewohnheit folgt.
 * Dazu kommen Wechselwünsche der Spieler und die Kaderplanung der KI-Vereine vor den Wechselterminen.
 * Die Linie wird nicht gespeichert. Ändert sich das Ziel eines Vereins (vereinswelt.ts), ändert sich auch sein Verhalten.
 * Alle Gewichte sind gewählt, nicht gemessen. Die festen Zuordnungen in GEWOHNT sind unsere Einschätzung.
 */
import { kader, rangImKader, staerken } from './aufstellung.ts';
import { alter, tageZwischen, zeige } from './datum.ts';
import { ansehen, landVon } from './lebenslauf.ts';
import { marktwert } from './marktwert.ts';
import { abloesefrei, MIN_KADER, niveau, ueblichesGehalt, vereinbarung } from './markt.ts';
import { poste, wuerfel } from './medien.ts';
import { GAST } from './pokal.ts';
import { spieleVonVerein } from './spielbuch.ts';
import { staerke } from './staerke.ts';
import type { Spieler, Verein, Wechselwunsch, Welt } from './typen.ts';
import { binIch } from './trainerteam.ts';
import { istU21 } from './u21.ts';
import { vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export type Transferlinie = 'stars' | 'handel' | 'erfahrung' | 'sparsam' | 'heimat' | 'ausverkauf' | 'ausgewogen';
/**
 * `von`, `bis`: bevorzugtes Alter der Zugänge, `talent`: wie sehr künftige Stärke zählt, `sparen`: wie sehr der Preis abschreckt, `frei`: Reiz ablösefreier Spieler, `heimat`: Reiz von Spielern aus dem eigenen Land,
 * `eifer`: wie oft der Verein kauft, `leihe`: Anteil der Wochen, in denen er statt eines Kaufs eine Leihe sucht, `anteil`: größter Teil des Budgets für einen Spieler,
 * `stamm`: so viele der besten 17 gibt er je Saison höchstens ab, `halten`: Aufschlag auf Leistungsträger, `beteiligung`: wie gern er sich am Weiterverkauf beteiligen lässt
 */
interface Linie { name: string; text: string; von: number; bis: number; talent: number; sparen: number; frei: number; heimat: number; eifer: number; leihe: number; anteil: number; stamm: number; halten: number; beteiligung: number }
export const LINIEN: Record<Transferlinie, Linie> = {
  stars: { name: 'Fertige Spieler', text: 'Holt Spieler im besten Alter, zahlt dafür viel und gibt Leistungsträger kaum her.', von: 22, bis: 30, talent: 0.15, sparen: 0.3, frei: 1, heimat: 0, eifer: 1.15, leihe: 0.08, anteil: 0.9, stamm: 2, halten: 1.12, beteiligung: 0.7 },
  handel: { name: 'Entwickeln und verkaufen', text: 'Kauft junge Spieler mit Zukunft, entwickelt sie und verkauft sie mit Gewinn. Lässt sich oft am Weiterverkauf beteiligen.', von: 17, bis: 23, talent: 0.7, sparen: 0.8, frei: 1, heimat: 0, eifer: 1.1, leihe: 0.1, anteil: 0.6, stamm: 3, halten: 0.96, beteiligung: 1.5 },
  erfahrung: { name: 'Erfahrung sofort', text: 'Sucht erfahrene Spieler, die sofort helfen, am liebsten zu überschaubaren Preisen.', von: 25, bis: 32, talent: 0, sparen: 0.9, frei: 2.5, heimat: 1, eifer: 1.1, leihe: 0.2, anteil: 0.7, stamm: 2, halten: 1, beteiligung: 0.8 },
  sparsam: { name: 'Ablösefrei und auf Leihe', text: 'Achtet auf jeden Euro und setzt auf ablösefreie Spieler und Leihen.', von: 20, bis: 30, talent: 0.15, sparen: 1.8, frei: 5, heimat: 0.5, eifer: 0.9, leihe: 0.4, anteil: 0.4, stamm: 2, halten: 1, beteiligung: 1.2 },
  heimat: { name: 'Spieler aus dem eigenen Land', text: 'Setzt auf einheimische Spieler und wechselt den Kader nur langsam.', von: 19, bis: 29, talent: 0.3, sparen: 0.7, frei: 1.5, heimat: 7, eifer: 0.8, leihe: 0.12, anteil: 0.7, stamm: 2, halten: 1.08, beteiligung: 1 },
  ausverkauf: { name: 'Verkaufen und sparen', text: 'Muss Gehälter loswerden, gibt auch Leistungsträger ab und holt fast nur ablösefreie Spieler und Leihen.', von: 18, bis: 29, talent: 0.3, sparen: 3, frei: 7, heimat: 0.5, eifer: 1, leihe: 0.6, anteil: 0.25, stamm: 4, halten: 0.82, beteiligung: 1.4 },
  ausgewogen: { name: 'Ausgewogen', text: 'Sucht passende Spieler ohne festen Schwerpunkt.', von: 20, bis: 29, talent: 0.25, sparen: 0.6, frei: 1.5, heimat: 0.5, eifer: 1, leihe: 0.15, anteil: 0.75, stamm: 2, halten: 1, beteiligung: 1 },
};
/** Vereine, die seit Jahren für ihre Linie bekannt sind. In einer Finanzkrise müssen auch sie verkaufen. */
const GEWOHNT: Record<string, Transferlinie> = {
  athleticbilbao: 'heimat', realmadrid: 'stars', parissaintgermain: 'stars', dortmund: 'handel', leipzig: 'handel', brightonhovealbion: 'handel', benfica: 'handel', porto: 'handel', sportingcp: 'handel', ajax: 'handel', redbullsalzburg: 'handel', clubbrugge: 'handel', genk: 'handel', monaco: 'handel', lille: 'handel', strasbourg: 'handel', udinese: 'handel', atalanta: 'handel',
};
export function linieVon(w: Welt, id: string): Transferlinie {
  const v = w.vereine[id], g = v?.weg; if (!v) return 'ausgewogen';
  // Führt der Nutzer den Verein, gilt seine sportliche Strategie.
  if (id === w.verein && w.modus === 'sportdirektor') return ({ ausgewogen: 'ausgewogen', jugend: 'handel', titel: 'stars', sparen: 'sparsam' } as const)[w.fuehrung?.strategie ?? 'ausgewogen'];
  if (g?.umbau || g?.ziel === 'sanieren' || v.finanzen?.notlage) return 'ausverkauf';
  if (GEWOHNT[id]) return GEWOHNT[id]; if (!g) return v.hauptverein ? 'handel' : 'ausgewogen';
  const art = (streuwert(`${id}/linie`) >>> 0) % 10;
  switch (g.ziel) {
    case 'titel': return 'stars'; case 'talente': return 'handel';
    case 'europa': return g.investor ? 'stars' : art < 4 ? 'handel' : art < 6 ? 'stars' : 'ausgewogen';
    case 'aufstieg': return g.investor || art < 3 ? 'stars' : art < 8 ? 'erfahrung' : 'ausgewogen';
    case 'klasse': return art < 5 ? 'erfahrung' : art < 8 ? 'sparsam' : 'ausgewogen';
    default: return art < 3 ? 'handel' : art < 5 ? 'sparsam' : art < 7 ? 'heimat' : 'ausgewogen';
  }
}
export const linie = (w: Welt, id: string) => LINIEN[linieVon(w, id)];

/** Wie gut ein Spieler zur Linie des Vereins passt, in Stärkepunkten. */
export function passung(w: Welt, v: Verein, s: Spieler, n: number, frei: boolean): number {
  const l = linie(w, v.id), a = alter(s.geb, w.datum), zukunft = a <= 24 ? klemme(s.pot - n, 0, 12) : 0, neben = a < l.von ? l.von - a : a > l.bis ? a - l.bis : 0;
  return zukunft * l.talent - neben * 0.6 + (frei ? l.frei : -l.sparen * 8 * Math.min(1, marktwert(w, s) / Math.max(1, v.konto))) + (s.nat === landVon(w, v.id) ? l.heimat : 0) + (s.wunsch ? 2 : 0) + (s.liste ? 1 : 0);
}
/** Die erste englische Liga gibt mit Abstand am meisten aus (Sommer 2026: rund 3,2 Milliarden Euro, Serie A 1,1, LaLiga und Bundesliga je 0,7). */
export const reicheLiga = (w: Welt, id: string) => { const l = w.ligen.find(x => x.id === w.vereine[id]?.liga); return l?.land === 'ENG' && l.stufe === 1; };
/** Volle Kassen und verkaufte Leistungsträger machen einen Verein aktiver, leere Kassen vorsichtiger. */
export const kauflust = (w: Welt, v: Verein, verloren: number) => linie(w, v.id).eifer * klemme(0.6 + v.konto / Math.max(1, v.einnahmen) * 1.1, 0.6, 1.6) * (reicheLiga(w, v.id) ? 1.5 : 0.85) * (1 + Math.min(2, verloren) * 0.3);

/**
 * Wer mehr Geld hat, dem werden höhere Preise genannt. Vereinen der ersten englischen Liga sagt man das besonders nach.
 * 1 heißt: gleich reiche Vereine.
 */
export function reichtumsaufschlag(w: Welt, nach: string, von: string): number {
  const k = w.vereine[nach], v = w.vereine[von]; if (!k || !v) return 1;
  return klemme(1 + 0.08 * Math.log(Math.max(1, k.einnahmen) / Math.max(1, v.einnahmen)), 0.97, 1.3) * (reicheLiga(w, nach) && landVon(w, von) !== 'ENG' ? 1.08 : 1);
}

/** Wer Geld hat, muss keinen Leistungsträger verkaufen und verlangt entsprechend mehr. Einen direkten Konkurrenten stärkt niemand gern. */
export function rueckhalt(w: Welt, von: string, nach?: string): number {
  const v = w.vereine[von], k = nach ? w.vereine[nach] : undefined;
  return (1 + 0.2 * klemme(v.konto / Math.max(1, v.einnahmen) - 0.2, 0, 0.8)) * (k && k.liga === v.liga && Math.abs(k.niveau - v.niveau) < 5 ? 1.15 : 1);
}

/**
 * Mit einem gesunden Verein lässt sich über die wichtigsten Spieler meistens gar nicht reden, solange sie nicht selbst gehen wollen und der Vertrag noch läuft.
 * Wer trotzdem kaufen will, muss weit über Wert bieten. Entschieden wird je Spieler und Saison.
 */
export function unverkaeuflich(w: Welt, s: Spieler, rang: number): boolean {
  const v = w.vereine[s.verein!], l = linieVon(w, v.id); if (rang >= 14 || s.liste || s.wunsch || l === 'ausverkauf' || v.konto < v.einnahmen * 0.05 || tageZwischen(w.datum, s.vertragBis) < 500) return false;
  return (streuwert(`${w.saat}/${s.id}/${w.saison}/bleibt`) >>> 0) % 100 < (l === 'handel' ? 40 : 60) + klemme((v.niveau - 72) * 2, 0, 24);
}
const HOECHSTENS: Record<Transferlinie, number> = { stars: 1.75, handel: 1.4, erfahrung: 1.45, sparsam: 1.2, heimat: 1.5, ausverkauf: 1.1, ausgewogen: 1.5 };
/** So viel zahlt ein KI-Verein höchstens, gemessen am Marktwert. Für die teuersten Spieler geht niemand weit über Wert. */
export const hoechstens = (w: Welt, id: string, wert: number) => 1 + (HOECHSTENS[linieVon(w, id)] - 1) * (reicheLiga(w, id) ? 1.25 : 0.8) * klemme(1.3 - wert / 250e6, 0.5, 1);

/* ---------- Wechselwünsche und Kaderplanung ---------- */
export const WUNSCHTEXT: Record<Wechselwunsch, string> = { spielzeit: 'Möchte zu einem Verein, bei dem mehr Einsätze möglich sind.', aufstieg: 'Möchte zu einem stärkeren Verein wechseln.', geld: 'Fühlt sich unterbezahlt und ist offen für Angebote.' };
/** Was einen Spieler zu einem Wechsel bewegt: die Einsatzzeit, der sportliche Anspruch oder das Gehalt. null: Er ist zufrieden. */
export function wechselgrund(w: Welt, s: Spieler): Wechselwunsch | null {
  const a = alter(s.geb, w.datum), v = s.verein!, st = staerke(s), n = niveau(w, v), rang = rangImKader(w, s); if (a < 20 || a > 32) return null;
  const spiele = spieleVonVerein(w, v).filter(x => x.erg).length, min = s.stat.min + (s.pokal?.min ?? 0);
  if (spiele >= 12 && !s.verletzt && s.pos !== 'TW' && rang < 24 && st >= n - 7 && min / (spiele * 90) < 0.2) return 'spielzeit';
  if (st >= n + 5 && a <= 30 && ansehen(w, v) < 82) return 'aufstieg';
  if (rang < 11 && s.gehalt < ueblichesGehalt(s) * 0.62) return 'geld';
  return null;
}
/** Monate, zu deren Beginn Spieler und Vereine ihre Lage neu bewerten: vor dem Winter und vor dem Sommer */
const PLANUNG = new Set(['11', '12', '05', '06']);
/**
 * Am Monatsersten vor den Wechselterminen. Spieler anderer Vereine äußern Wechselwünsche, KI-Vereine setzen überzählige Spieler auf die Transferliste.
 * Im Verein des Nutzers melden sich Spieler über das Postfach (post.ts), dort geschieht hier nichts.
 */
export function kaderplanung(w: Welt) {
  if (!PLANUNG.has(w.datum.slice(5, 7))) return; const z = new Zufall(streuwert(`${w.saat}/${w.datum}/kaderplanung`)), laut: Spieler[] = [];
  for (const v of Object.values(w.vereine)) {
    if (v.id === w.verein || v.liga === GAST || v.hauptverein || istU21(w, v.id)) continue; const k = kader(w, v.id), da = k.filter(s => !binIch(w, s.id) && !s.leiheVon && !s.karriereende && !vereinbarung(w, s.id));
    const muss = linieVon(w, v.id) === 'ausverkauf'; for (const s of da) {
      if (!muss) s.liste = false; // Die Liste entsteht vor jedem Wechseltermin neu.
      const g = wechselgrund(w, s); if (!g) { delete s.wunsch; continue; } if (s.wunsch) s.wunsch = g;
      if (!s.wunsch && z.chance(g === 'geld' ? 0.12 : 0.22)) { s.wunsch = g; if (staerke(s) >= 83 && !abloesefrei(w, s)) laut.push(s); }
      // Wer nicht spielt und gehen will, darf meistens gehen.
      if (s.wunsch === 'spielzeit' && !s.liste && z.chance(0.5)) s.liste = true;
    }
    planeAbgaenge(w, v, k.length, da);
  }
  const s = laut.sort((a, b) => staerke(b) - staerke(a))[0];
  if (s && w.medien) poste(w, wuerfel(w, `wunsch/${s.id}`), { thema: 'wechselwunsch', art: 'presse', verein: s.verein!, s, gross: true, text: `${s.name} will ${vereinsName(w, s.verein!)} verlassen. ${{ spielzeit: 'Der Profi ist mit den Einsatzzeiten unzufrieden.', aufstieg: 'Der Profi sieht sich bei einem größeren Verein.', geld: 'Es geht um das Gehalt.' }[s.wunsch!]} Der Vertrag läuft bis ${zeige(s.vertragBis)}.`, mixThema: 'schlecht', mix: ['fan', 'fan', 'talk'] });
}
/** Behält ein Verein mehr Spieler, als er braucht, bietet er die schwächsten an. In einer Krise kommen die höchsten Gehälter dazu. */
function planeAbgaenge(w: Welt, v: Verein, groesse: number, da: Spieler[]) {
  const l = staerken(w, v.id), grenze = l[Math.min(l.length - 1, 21)] ?? 0; let frei = groesse - Math.max(MIN_KADER + 3, 26);
  for (const s of [...da].sort((a, b) => staerke(a) - staerke(b))) {
    if (frei <= 0) break; if (s.liste || staerke(s) > grenze || s.pos === 'TW') continue; const a = alter(s.geb, w.datum); if (a < 22 && s.pot >= v.niveau - 3) continue;
    s.liste = true; frei--;
  }
  if (linieVon(w, v.id) === 'ausverkauf' && da.filter(s => s.liste).length < 6) { const s = da.filter(x => !x.liste && x.pos !== 'TW').sort((a, b) => b.gehalt - a.gehalt)[0]; if (s) s.liste = true; }
}
