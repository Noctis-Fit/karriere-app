/**
 * Pokalwettbewerbe: nationale Pokale im K.-o.-System und die drei Europapokale mit Ligaphase.
 * Ein Wettbewerb kennt nur seine Teilnehmer und die laufende Runde. Alles andere steht in den Spielen (`liga` = `pokal-<id>`).
 */
import { buche } from './finanzen.ts';
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { paarungen } from './spielplan.ts';
import { siegerVon } from './relegation.ts';
import { tabelle } from './tabelle.ts';
import type { Pokal, Spiel, Startdaten, TabellenZeile, Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

export const GAST = 'gast';
export const pokalLiga = (id: string) => `pokal-${id}`;
export const istLigaspiel = (w: Welt, s: Spiel) => !s.liga.startsWith('pokal-') && !s.liga.startsWith('rel-');
const NAMEN: Record<string, string> = { GER: 'DFB-Pokal', ENG: 'FA Cup', ESP: 'Copa del Rey', ITA: 'Coppa Italia', FRA: 'Coupe de France', NED: 'KNVB-Pokal', POR: 'Taça de Portugal', BEL: 'Belgischer Pokal', AUT: 'ÖFB-Cup', SUI: 'Schweizer Cup', GRE: 'Griechischer Pokal', KSA: 'Königspokal',
  ALB: 'Albanischer Pokal', AND: 'Copa Constitució', ARM: 'Armenischer Pokal', AZE: 'Aserbaidschanischer Pokal', BLR: 'Belarussischer Pokal', BIH: 'Bosnischer Pokal', BUL: 'Bulgarischer Pokal', DEN: 'Dänischer Pokal', EST: 'Estnischer Pokal', FRO: 'Färöischer Pokal', FIN: 'Finnischer Pokal', GEO: 'Georgischer Pokal',
  GIB: 'Rock Cup', ISL: 'Isländischer Pokal', ISR: 'Israelischer Pokal', KAZ: 'Kasachischer Pokal', KVX: 'Kosovarischer Pokal', CRO: 'Kroatischer Pokal', LVA: 'Lettischer Pokal', LTU: 'Litauischer Pokal', LUX: 'Coupe de Luxembourg', MLT: 'FA Trophy (Malta)', MDA: 'Moldauischer Pokal', MNE: 'Montenegrinischer Pokal', NIR: 'Irish Cup',
  MKD: 'Nordmazedonischer Pokal', NOR: 'Norwegischer Pokal', POL: 'Polnischer Pokal', IRL: 'FAI Cup', ROU: 'Cupa României', RUS: 'Russischer Pokal', SMR: 'Coppa Titano', SCO: 'Scottish Cup', SWE: 'Schwedischer Pokal', SRB: 'Serbischer Pokal', SVK: 'Slowakischer Pokal', SVN: 'Slowenischer Pokal', CZE: 'Tschechischer Pokal', TUR: 'Türkischer Pokal', UKR: 'Ukrainischer Pokal', HUN: 'Magyar Kupa', WAL: 'Welsh Cup', CYP: 'Zyprischer Pokal' };
/** Saudi-Arabien gehört nicht zur UEFA, russische Vereine sind dort seit 2022 ausgeschlossen. */
const OHNE_EUROPA = new Set(['KSA', 'RUS']);
const EUROPA = ['cl', 'el', 'ecl'] as const;
type Europa = (typeof EUROPA)[number];
export const EUROPANAMEN: Record<Europa, string> = { cl: 'Champions League', el: 'Europa League', ecl: 'Conference League' };

/** Termine der Saison 2026/27. Spätere Jahre übernehmen Woche und Wochentag. */
const RUNDEN: [number, string, string][] = [[128, '1. Runde', '2026-08-08'], [64, '1. Runde', '2026-08-22'], [32, '2. Runde', '2026-10-28'], [16, 'Achtelfinale', '2026-12-02'], [8, 'Viertelfinale', '2027-02-10'], [4, 'Halbfinale', '2027-04-21'], [2, 'Finale', '2027-05-29']];
const LIGAPHASE: Record<Europa, string[]> = {
  cl: ['2026-09-08', '2026-10-13', '2026-10-20', '2026-11-03', '2026-11-24', '2026-12-08', '2027-01-19', '2027-01-27'],
  el: ['2026-09-16', '2026-10-15', '2026-10-22', '2026-11-05', '2026-11-26', '2026-12-10', '2027-01-21', '2027-01-28'],
  ecl: ['2026-10-15', '2026-10-22', '2026-11-05', '2026-11-26', '2026-12-10', '2026-12-17'],
};
const KO = ['Zwischenrunde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
const KOTERMIN: Record<Europa, string[]> = {
  cl: ['2027-02-16', '2027-03-09', '2027-04-06', '2027-04-27', '2027-06-05'], el: ['2027-02-18', '2027-03-11', '2027-04-08', '2027-04-29', '2027-05-26'], ecl: ['2027-02-18', '2027-03-11', '2027-04-08', '2027-04-29', '2027-06-02'],
};
/** Dasselbe Datum in einer anderen Saison: gleicher Wochentag, höchstens drei Tage Abweichung im Kalender. */
export function inSaison(datum: string, saison: number): string {
  const jahre = saison - 2026; if (!jahre) return datum;
  const ziel = `${+datum.slice(0, 4) + jahre}${datum.slice(4)}`; let d = plusTage(datum, 364 * jahre); while (tageZwischen(d, ziel) > 3) d = plusTage(d, 7); return d;
}

/** Prämien in Euro, geschätzt nach den zuletzt veröffentlichten Verteilungen. Ligaphase: Start, Sieg, Remis. K.-o.: je erreichter Runde. */
const PRAEMIE: Record<Europa, { start: number; sieg: number; remis: number; ko: number[]; titel: number }> = {
  cl: { start: 18.6e6, sieg: 2.1e6, remis: 0.7e6, ko: [1e6, 11e6, 12.5e6, 15e6, 18.5e6], titel: 6.5e6 }, el: { start: 4.3e6, sieg: 0.45e6, remis: 0.15e6, ko: [0.3e6, 1.75e6, 2.5e6, 4.2e6, 7e6], titel: 6e6 }, ecl: { start: 3.2e6, sieg: 0.4e6, remis: 0.13e6, ko: [0.2e6, 0.8e6, 1.3e6, 2.5e6, 4e6], titel: 3e6 },
};
const POKALGELD: Record<string, number> = { GER: 1, ENG: 0.8, ESP: 0.6, ITA: 0.7, FRA: 0.4 };
const praemieKo = (land: string, plaetze: number) => ({ 64: 0.2, 32: 0.4, 16: 0.8, 8: 1.7, 4: 3.4, 2: 3 }[plaetze] ?? 0) * 1e6 * (POKALGELD[land] ?? 0.15);

const mische = <T>(l: T[], z: Zufall) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = z.zahl(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const spieleVon = (w: Welt, p: Pokal) => w.spiele.filter(s => s.liga === pokalLiga(p.id));
const landVon = (w: Welt, v: string) => w.vereine[v].land ?? w.ligen.find(l => l.id === w.vereine[v].liga)?.land ?? '';
const stufeVon = (w: Welt, v: string) => w.ligen.find(l => l.id === w.vereine[v].liga)?.stufe ?? 9;
const wuerfel = (w: Welt, p: Pokal, was: string) => new Zufall(streuwert(`${w.saat}/${w.saison}/${p.id}/${was}`));

/** Sucht rund um den Wunschtermin einen Tag, an dem beide Vereine genug Pause haben. */
export function freierTermin(w: Welt, h: string, a: string, ziel: string, frueh = plusTage(w.datum, 1), weit = 6, pause = 2): string {
  const belegt: number[] = []; for (const s of w.spiele) if (!s.erg && (s.h === h || s.a === h || s.h === a || s.a === a)) belegt.push(Date.parse(s.datum) / 864e5);
  const start = Date.parse(ziel) / 864e5, ab = Date.parse(frueh) / 864e5;
  for (let abstand = pause; abstand > 0; abstand--) for (let i = 0; i <= weit * 2; i++) { const t = start + (i % 2 ? (i + 1) / 2 : -i / 2); if (t >= ab && belegt.every(b => Math.abs(b - t) >= abstand)) return plusTage(ziel, t - start); }
  let d = ziel < frueh ? frueh : ziel; while (belegt.includes(Date.parse(d) / 864e5)) d = plusTage(d, 1); return d;
}
/** Setzt eine Runde an. Bei zwei Spielen hat `h` im Rückspiel Heimrecht. */
function setzeAn(w: Welt, p: Pokal, nr: number, name: string, paare: [string, string][], ziel: string, spiele: 1 | 2, neutral = false) {
  const basis = { liga: pokalLiga(p.id), erg: null };
  paare.forEach(([h, a], i) => {
    const paar = `${nr}-${i}`, tag = (n: number) => plusTage(ziel, n + (paare.length > 2 && i >= paare.length / 2 ? 1 : 0)), id = `${basis.liga}-${w.saison}-${paar}`;
    if (spiele === 1) w.spiele.push({ ...basis, id, paar, tag: 2, runde: name, datum: freierTermin(w, h, a, tag(0)), h, a, ...(neutral && { neutral: true }) });
    else { const d1 = freierTermin(w, h, a, tag(0)), d2 = freierTermin(w, h, a, tag(7), plusTage(d1, 3)); w.spiele.push({ ...basis, id: `${id}-1`, paar, tag: 1, runde: `${name}, Hinspiel`, datum: d1, h: a, a: h }, { ...basis, id: `${id}-2`, paar, tag: 2, runde: `${name}, Rückspiel`, datum: d2, h, a }); }
    if (h === w.verein || a === w.verein) { const l = w.spiele.slice(-spiele); nachricht(w, `${p.name}: ${name}`, `Unser Gegner ist ${vereinsName(w, h === w.verein ? a : h)}. ${spiele === 1 ? `${neutral ? 'Gespielt wird auf neutralem Platz' : h === w.verein ? 'Wir spielen zu Hause' : 'Wir spielen auswärts'} am ${zeige(l[0].datum)}.` : `Hinspiel am ${zeige(l[0].datum)} ${l[0].h === w.verein ? 'zu Hause' : 'auswärts'}, Rückspiel am ${zeige(l[1].datum)}.`}`, false, 'Geschäftsstelle'); }
  });
}
const zahle = (w: Welt, v: string, betrag: number) => { buche(w.vereine[v], 'praemien', betrag); };

/** Nationale Pokale: Der unterklassige Verein hat Heimrecht, das Finale findet auf neutralem Platz statt. */
function loseNational(w: Welt, p: Pokal, nr: number, vereine: string[], freilose: string[]) {
  const plaetze = 2 ** Math.ceil(Math.log2(vereine.length + freilose.length)), z = wuerfel(w, p, `runde${nr}`);
  const [, runde, ziel] = RUNDEN.find(r => r[0] === plaetze)!, name = plaetze > 16 ? `${nr}. Runde` : runde, datum = inSaison(ziel, w.saison);
  let paare: [string, string][] = [];
  if (p.land === 'GER' && plaetze >= 32 && !freilose.length) {
    // Wie im echten Pokal: Amateure und die vier schwächsten Zweitligisten kommen in einen Topf und haben Heimrecht.
    const klein = vereine.filter(v => stufeVon(w, v) > 2), gross = mische(vereine.filter(v => stufeVon(w, v) <= 2), z).sort((a, b) => plaetze === 64 ? w.vereine[b].niveau - w.vereine[a].niveau : 0);
    while (klein.length < vereine.length / 2 && plaetze === 64) klein.push(gross.pop()!);
    const topf = mische(klein, z), rest = mische(gross, z); while (topf.length && rest.length) paare.push([topf.pop()!, rest.pop()!]); const l = [...topf, ...rest]; while (l.length > 1) paare.push([l.pop()!, l.pop()!]);
  } else { const l = mische(vereine, z); while (l.length > 1) { const a = l.pop()!, b = l.pop()!; paare.push(stufeVon(w, a) >= stufeVon(w, b) ? [a, b] : [b, a]); } }
  for (const v of vereine) zahle(w, v, praemieKo(p.land!, plaetze)); p.frei = freilose; p.runde = nr;
  setzeAn(w, p, nr, name, mische(paare, z), datum, 1, plaetze === 2);
}
/** So viele Spiele hat jeder Verein in der Ligaphase. */
const spieltageVon = (id: string) => LIGAPHASE[id as Europa].length;
/** Ligaphase: Aus vielen möglichen Runden werden die mit den wenigsten Duellen zweier Vereine desselben Landes gewählt. */
function loseLigaphase(w: Welt, p: Pokal) {
  const z = wuerfel(w, p, 'ligaphase'), n = spieltageVon(p.id), land = new Map(p.teilnehmer.map(v => [v, landVon(w, v)])); let best: [string, string][][] = [], fehler = Infinity;
  for (let i = 0; i < 40 && fehler; i++) { const r = paarungen(p.teilnehmer, z).slice(0, p.teilnehmer.length - 1).map(t => ({ t, f: t.filter(([a, b]) => land.get(a) === land.get(b)).length })).sort((a, b) => a.f - b.f).slice(0, n), f = r.reduce((s, x) => s + x.f, 0); if (f < fehler) { fehler = f; best = r.map(x => x.t); } }
  const heim = new Map<string, number>();
  best.forEach((tag, i) => mische(tag, z).forEach(([a, b], j) => {
    const [h, g] = (heim.get(a) ?? 0) <= (heim.get(b) ?? 0) ? [a, b] : [b, a]; heim.set(h, (heim.get(h) ?? 0) + 1); heim.set(g, (heim.get(g) ?? 0) - 1);
    const ziel = plusTage(inSaison(LIGAPHASE[p.id as Europa][i], w.saison), p.id === 'cl' && j >= tag.length / 2 ? 1 : 0);
    w.spiele.push({ id: `${pokalLiga(p.id)}-${w.saison}-L${i}-${j}`, liga: pokalLiga(p.id), tag: i + 1, runde: `Ligaphase, ${i + 1}. Spieltag`, datum: freierTermin(w, h, g, ziel, plusTage(w.datum, 1), 3), h, a: g, erg: null });
  }));
}
export const ligaphase = (w: Welt, p: Pokal): TabellenZeile[] => tabelle(p.teilnehmer, spieleVon(w, p).filter(s => !s.paar));

/** Noch nicht ausgeloste Runden mit ihrem üblichen Termin, solange der Verein im Wettbewerb ist. */
export function kommendeRunden(w: Welt, verein: string): { pokal: string; runde: string; datum: string }[] {
  return (w.pokale ?? []).flatMap(p => {
    if (p.sieger || p.art === 'super' || !p.teilnehmer.includes(verein)) return [];
    const alle = spieleVon(w, p), runde = alle.filter(s => s.paar?.startsWith(`${p.runde}-`)), meine = runde.filter(s => s.h === verein || s.a === verein);
    const dabei = p.runde === 0 || p.frei?.includes(verein) || (meine.length ? meine.some(s => !s.erg) || siegerVon(meine, meine.length) === verein : p.art === 'europa' && p.runde === 1 && ligaphase(w, p).findIndex(z => z.verein === verein) < 8);
    if (!dabei) return []; const r = (name: string, ziel: string) => ({ pokal: p.name, runde: name, datum: inSaison(ziel, w.saison) });
    if (p.art === 'europa') return KO.slice(p.runde).map((name, i) => r(name, KOTERMIN[p.id as Europa][p.runde + i])).filter(x => x.datum > w.datum);
    let n = new Set(runde.map(s => s.paar)).size + (p.frei?.length ?? 0), nr = p.runde; const l: ReturnType<typeof r>[] = [];
    for (; n > 1; n = Math.ceil(n / 2)) { const plaetze = 2 ** Math.ceil(Math.log2(n)), x = RUNDEN.find(y => y[0] === plaetze)!; nr++; l.push(r(plaetze > 16 ? `${nr}. Runde` : x[1], x[2])); } return l.filter(x => x.datum > w.datum);
  });
}

/** Prüft täglich, ob eine Runde beendet ist, und lost die nächste aus. */
export function planePokale(w: Welt) {
  let neu = false; const je = new Map<string, Spiel[]>(); for (const s of w.spiele) if (s.liga.startsWith('pokal-')) { const l = je.get(s.liga); if (l) l.push(s); else je.set(s.liga, [s]); }
  for (const p of w.pokale ?? []) {
    if (p.sieger || p.art === 'super') continue; const alle = je.get(pokalLiga(p.id)) ?? []; if (alle.some(s => !s.erg)) continue;
    if (p.art === 'ko') {
      const runde = [...new Set(alle.filter(s => s.paar?.startsWith(`${p.runde}-`)).map(s => s.paar!))], sieger = runde.map(x => siegerVon(alle.filter(s => s.paar === x), 1)!);
      if (sieger.length === 1 && !p.frei?.length) kroene(w, p, sieger[0]); else { loseNational(w, p, p.runde + 1, [...sieger, ...(p.frei ?? [])], []); neu = true; }
    } else { europarunde(w, p, alle); neu = true; }
  }
  if (neu) w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));
}
function kroene(w: Welt, p: Pokal, v: string) {
  p.sieger = v; zahle(w, v, p.art === 'europa' ? PRAEMIE[p.id as Europa].titel : praemieKo(p.land!, 2) * 0.5);
  nachricht(w, v === w.verein ? `Wir gewinnen: ${p.name}!` : `${p.name}: ${vereinsName(w, v)} holt den Titel`, v === w.verein ? `Glückwunsch zum Titel. Die ganze Stadt feiert.` : `${vereinsName(w, v)} gewinnt das Finale.`, v === w.verein, v === w.verein ? 'Vorstand' : 'Geschäftsstelle');
}
function europarunde(w: Welt, p: Pokal, alle: Spiel[]) {
  const id = p.id as Europa, geld = PRAEMIE[id], t = ligaphase(w, p).map(x => x.verein), rang = new Map(t.map((v, i) => [v, i])), z = wuerfel(w, p, `ko${p.runde}`), ziel = (i: number) => inSaison(KOTERMIN[id][i], w.saison);
  if (p.runde === 0) {
    for (const x of ligaphase(w, p)) zahle(w, x.verein, x.s * geld.sieg + x.u * geld.remis);
    // Plätze 9 bis 16 treffen auf 17 bis 24 und haben im Rückspiel Heimrecht.
    const paare = [0, 1, 2, 3].flatMap(g => { const gesetzt = mische(t.slice(8 + g * 2, 10 + g * 2), z), los = mische(t.slice(22 - g * 2, 24 - g * 2), z); return gesetzt.map((v, i): [string, string] => [v, los[i]]); });
    for (const x of paare.flat()) zahle(w, x, geld.ko[0]); p.runde = 1; setzeAn(w, p, 1, KO[0], paare, ziel(0), 2);
    if (rang.has(w.verein)) { const r = rang.get(w.verein)! + 1; nachricht(w, `${p.name}: Ligaphase beendet`, `Wir schließen auf Platz ${r} ab. ${r <= 8 ? 'Damit stehen wir direkt im Achtelfinale.' : r <= 24 ? 'Wir spielen in der Zwischenrunde um den Einzug ins Achtelfinale.' : 'Damit sind wir ausgeschieden.'}`, true, 'Vorstand'); }
    return;
  }
  const paare = [...new Set(alle.filter(s => s.paar?.startsWith(`${p.runde}-`)).map(s => s.paar!))].sort((a, b) => +a.split('-')[1] - +b.split('-')[1]), sieger = paare.map(x => { const l = alle.filter(s => s.paar === x); return siegerVon(l, l.length)!; });
  if (sieger.length === 1) return kroene(w, p, sieger[0]);
  let naechste: [string, string][];
  if (p.runde === 1) {
    // Die beiden Besten treffen auf die Sieger aus den Plätzen 15 bis 18 und so weiter. Die Reihenfolge ergibt den Turnierbaum.
    const topf = [0, 1, 2, 3].map(g => { const o = mische(t.slice(g * 2, g * 2 + 2), z), u = mische(sieger.slice(6 - g * 2, 8 - g * 2), z); return o.map((v, i): [string, string] => [v, u[i]]); });
    naechste = [0, 1].flatMap(i => [topf[0][i], topf[3][i], topf[1][i], topf[2][i]]);
  } else { naechste = []; for (let i = 0; i < sieger.length; i += 2) { const [a, b] = [sieger[i], sieger[i + 1]]; naechste.push(rang.get(a)! < rang.get(b)! ? [a, b] : [b, a]); } }
  for (const x of naechste.flat()) zahle(w, x, geld.ko[p.runde]);
  p.runde++; setzeAn(w, p, p.runde, KO[p.runde - 1], naechste, ziel(p.runde - 1), naechste.length === 1 ? 1 : 2, naechste.length === 1);
}

const erste = (w: Welt, liga: string, t?: TabellenZeile[]) => (t ? t.map(z => z.verein) : [...w.ligen.find(l => l.id === liga)!.vereine].sort((a, b) => w.vereine[b].niveau - w.vereine[a].niveau)).filter(v => !w.vereine[v].hauptverein);
/** Mehr Vereine nimmt kein Landespokal auf, die Qualifikation der übrigen Amateure entfällt. Bei 84 Vereinen steigen die besten 44 erst in der Runde der letzten 64 ein, wie in England. */
const POKALGROESSE = 84;
/** Alle Vereine eines Landes für den Pokal, der Rang geht über die Ebenen. Staffeln derselben Ebene wechseln sich ab, damit keine bevorzugt wird. */
function pokalfeld(w: Welt, land: string, tabellen: Record<string, TabellenZeile[]> | null): string[] {
  const stufen = new Map<number, string[][]>(); for (const l of w.ligen) if (l.land === land) stufen.set(l.stufe, [...(stufen.get(l.stufe) ?? []), erste(w, l.id, tabellen?.[l.id])]);
  const je = [...stufen].sort((a, b) => a[0] - b[0]).map(([stufe, ls]) => { const r: string[] = []; for (let i = 0; ls.some(l => l[i]); i++) for (const l of ls) if (l[i]) r.push(l[i]); return { stufe, r }; });
  if (land !== 'GER' || je.length < 4) return je.flatMap(x => x.r).slice(0, POKALGROESSE);
  // DFB-Pokal: die ersten beiden Ligen, die besten vier der 3. Liga und 24 Plätze für die Landesverbände, verteilt auf 3. Liga, Regionalliga und Oberliga.
  const [a, b, c, d, e = { stufe: 5, r: [] }] = je, f = e.r.slice(0, 5), g = d.r.slice(0, 19 - f.length); return [...a.r, ...b.r, ...c.r.slice(0, 4), ...c.r.slice(4, 4 + 64 - a.r.length - b.r.length - 4 - g.length - f.length), ...g, ...f];
}
/** Legt die Pokale einer neuen Saison an. `tabellen` sind die Abschlusstabellen der Vorsaison. */
export function neuePokale(w: Welt, tabellen: Record<string, TabellenZeile[]> | null, d?: Startdaten) {
  const alt = w.pokale ?? [], gaeste = Object.values(w.vereine).filter(v => v.liga === GAST); w.pokale = [];
  for (const land of new Set(w.ligen.map(l => l.land))) {
    const id = `nat${land}`, name = NAMEN[land]; if (!name) continue;
    const vereine = pokalfeld(w, land, tabellen), kommt = d?.pokale?.find(p => p.id === id);
    const p: Pokal = { id, name, art: 'ko', land, runde: 1, teilnehmer: vereine };
    if (kommt) {
      p.teilnehmer = [...new Set(kommt.spiele.flatMap(s => [s.h, s.a]))]; for (const v of p.teilnehmer) zahle(w, v, praemieKo(land, 64));
      kommt.spiele.forEach((s, i) => w.spiele.push({ id: `${pokalLiga(id)}-${w.saison}-1-${i}`, liga: pokalLiga(id), paar: `1-${i}`, tag: 2, runde: '1. Runde', datum: freierTermin(w, s.h, s.a, s.datum, s.datum, 3, 1), h: s.h, a: s.a, erg: null }));
    } else {
      if (land === 'GER' && vereine.length < 64) p.teilnehmer = [...vereine, ...gaeste.filter(v => v.land === 'GER').map(v => v.id)].slice(0, 64);
      if (p.teilnehmer.length < 4) continue;
      const n = p.teilnehmer.length, voll = 2 ** Math.floor(Math.log2(n)), spieler = n === voll ? n : (n - voll) * 2; // Die besten Vereine haben in der ersten Runde ein Freilos.
      loseNational(w, p, 1, p.teilnehmer.slice(n - spieler), p.teilnehmer.slice(0, n - spieler));
    }
    w.pokale.push(p);
  }
  if (d?.pokale) {
    w.europa = { plaetze: {}, gaeste: {} };
    for (const id of EUROPA) {
      const q = d.pokale.find(p => p.id === id); if (!q) continue; const teilnehmer = [...new Set(q.spiele.flatMap(s => [s.h, s.a]))], plaetze: Record<string, number> = {};
      for (const v of teilnehmer) if (w.vereine[v].liga !== GAST) plaetze[landVon(w, v)] = (plaetze[landVon(w, v)] ?? 0) + 1;
      w.europa.plaetze[id] = plaetze; w.europa.gaeste[id] = teilnehmer.filter(v => w.vereine[v].liga === GAST);
      q.spiele.forEach((s, i) => w.spiele.push({ id: `${pokalLiga(id)}-${w.saison}-L${i}`, liga: pokalLiga(id), tag: s.tag, runde: `Ligaphase, ${s.tag}. Spieltag`, datum: freierTermin(w, s.h, s.a, s.datum, s.datum, 3, 1), h: s.h, a: s.a, erg: null }));
      melde(w, { id, name: EUROPANAMEN[id], art: 'europa', runde: 0, teilnehmer });
    }
  } else if (tabellen && w.ligen.length > 3) {
    const weg = new Set<string>(), sieger = (id: string) => alt.find(p => p.id === id)?.sieger, feld: Record<Europa, string[]> = { cl: [], el: [], ecl: [] }, reihe = new Map(w.ligen.filter(l => l.stufe === 1 && !OHNE_EUROPA.has(l.land)).map(l => [l.land, erste(w, l.id, tabellen[l.id])]));
    const nimm = (id: Europa, v: string | undefined) => { if (v && !weg.has(v) && w.vereine[v]) { weg.add(v); feld[id].push(v); } };
    // Titelverteidiger und Sieger der Europa League spielen in der Champions League, der Sieger der Conference League in der Europa League.
    nimm('cl', sieger('cl')); nimm('cl', sieger('el'));
    for (const id of EUROPA) {
      if (id === 'el') nimm('el', sieger('ecl'));
      for (const [land, l] of reihe) {
        const soll = w.europa?.plaetze[id]?.[land] ?? 0; let n = 0;
        if (id === 'el' && soll) { const s = sieger(`nat${land}`); if (s && !weg.has(s) && w.vereine[s]?.liga !== GAST) { nimm('el', s); n++; } }
        for (const v of l) { if (n >= soll || feld[id].length >= 36) break; if (!weg.has(v)) { nimm(id, v); n++; } }
      }
      for (const v of w.europa?.gaeste[id] ?? []) if (feld[id].length < 36) nimm(id, v);
      // Fehlen Gastvereine, etwa in älteren Spielständen, rücken die stärksten übrigen Vereine nach.
      const rest = [...reihe.values()].flat().filter(v => !weg.has(v)).sort((a, b) => w.vereine[b].niveau - w.vereine[a].niveau); while (feld[id].length < 36 && rest.length) nimm(id, rest.shift());
      if (feld[id].length === 36) { const p: Pokal = { id, name: EUROPANAMEN[id], art: 'europa', runde: 0, teilnehmer: feld[id] }; loseLigaphase(w, p); melde(w, p); }
    }
  }
  w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));
}
function melde(w: Welt, p: Pokal) {
  w.pokale!.push(p); for (const v of p.teilnehmer) zahle(w, v, PRAEMIE[p.id as Europa].start);
  if (p.teilnehmer.includes(w.verein)) nachricht(w, `Wir spielen in der ${p.name}`, `Unsere Gegner in der Ligaphase: ${spieleVon(w, p).filter(s => s.h === w.verein || s.a === w.verein).sort((a, b) => a.datum.localeCompare(b.datum)).map(s => s.h === w.verein ? `${vereinsName(w, s.a)} (H)` : `${vereinsName(w, s.h)} (A)`).join(', ')}.`, true, 'Vorstand');
}
