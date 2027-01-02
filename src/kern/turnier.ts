/**
 * Nationalteams und Turniere: WM, EM, Afrika-Cup, Copa América, Asienmeisterschaft und Gold Cup.
 * Vereine stellen ihre Nationalspieler ab. Wer in der Spielwelt vorkommt, spielt mit seinen echten Attributen, sammelt Länderspiele und
 * kann sich verletzen. Spieler anderer Vereine stehen als `Externer` nur mit einer geschätzten Stärke bei ihrer Nation.
 * Die Spiele liegen in `w.turniere`, nie in `w.spiele`, damit sie Liga und Pokal nicht berühren. Berechnet werden sie in einer
 * kleinen eigenen Spielwelt mit nur zwei Mannschaften und denselben Regeln wie Vereinsspiele.
 * Die Qualifikation wird aus der Weltrangliste mit etwas Zufall abgeleitet und nicht ausgespielt.
 */
import { bereiteVor, besteElf } from './aufstellung.ts';
import { alter, plusTage, zeige, tageZwischen } from './datum.ts';
import { nachVerletzung } from './lebenslauf.ts';
import { stufe } from './finanzen.ts';
import { entscheideRueckspiel, siegerVon } from './relegation.ts';
import { berechneKomplett, elferstand, fertigeMaenner, type Partie } from './spiel.ts';
import { begleite } from './grashalm.ts';
import { staerke } from './staerke.ts';
import { tabelle } from './tabelle.ts';
import { einsatzminuten, VERLETZUNGEN } from './tag.ts';
import { analysiereSpiel } from './analyse.ts';
import { nachLaenderspiel, nachTurnier, trainerNominierung, verpasst } from './nationaltrainer.ts';
import { ausgaben, gesperrt, WETTKAMPF, WM26, WM_PLAETZE, type Ausgabe } from './turnierdaten.ts';
import type { Externer, Konf, Laenderspiel, Nation, Nominierter, Pos, Spieler, Startdaten, TabellenZeile, Turnier, Verein, Welt } from './typen.ts';
import { attributeFuer, leereStatistik, nachricht } from './welt.ts';
import { laendertrainer, nationalbilanz } from './trainerwelt.ts';
import { streuwert, Zufall } from './zufall.ts';

export const BUCHSTABEN = 'ABCDEFGHIJKL';
/** Tage vor Turnierbeginn: Auslosung, Bekanntgabe der Kader, Abreise */
export const AUSLOSUNG = 120, NOMINIERUNG = 14, ABREISE = 7;
export const KADER = 26;
const  SOLL: [Pos, number][] = [['TW', 3], ['IV', 5], ['LV', 2], ['RV', 2], ['DM', 2], ['ZM', 3], ['OM', 2], ['LA', 2], ['RA', 2], ['ST', 3]];
/** So viele einsatzbereite Spieler bleiben einem Verein mindestens, wenn er während des Turniers selbst spielt. */
const REST = 15;

/** In der Kaderdatei kommen für manche Länder mehrere Kürzel vor. */
const KUERZEL: Record<string, string> = { KOS: 'KVX', DRC: 'COD', SER: 'SRB', SLO: 'SVN', ROM: 'ROU', LAT: 'LVA', LIT: 'LTU', NGR: 'NGA', SPA: 'ESP', SPAIN: 'ESP', JAP: 'JPN', MOROCCO: 'MAR', GHANA: 'GHA', URUGUAY: 'URU', ECUADOR: 'ECU', SWI: 'SUI', CHE: 'SUI', DNK: 'DEN', CUR: 'CUW', GBS: 'GNB', TGO: 'TOG', PHL: 'PHI', GIN: 'GUI', GMB: 'GAM', GRC: 'GRE', MRT: 'MTN', SIN: 'SGP' };
export const landCode = (nat: string) => KUERZEL[nat] ?? nat;

/** Übliche Stärke eines Nationalspielers nach Weltranglistenpunkten, geeicht an den Spielern der Kaderdatei. */
export const niveauVon = (punkte: number) => 72 + (punkte - 1500) * 0.033;
const externStaerke = (n: { punkte: number }, name: string, caps: number, reserve = false) => Math.round(Math.max(38, Math.min(84, niveauVon(n.punkte) - 3 + Math.min(4, caps / 15) - (reserve ? 2 : 0) + new Zufall(streuwert('nation/' + name)).normal() * 2)));

/** Übernimmt die Nationalteams der Kaderdatei. Geht auch in laufenden Karrieren. Gibt zurück, ob etwas ergänzt wurde. */
export function ergaenzeNationen(w: Welt, d: Pick<Startdaten, 'nationen' | 'spieler' | 'vereine'>): boolean {
  if (w.nationen || !d.nationen?.length) return false;
  const da = new Map<string, Spieler[]>(); for (const s of Object.values(w.spieler)) { s.nat = landCode(s.nat); const l = da.get(s.name); if (l) l.push(s); else da.set(s.name, [s]); }
  const fremd = new Map(d.spieler.map(s => [s.name, s])), niveau = new Map(d.vereine.map(v => [v.id, v.staerke]));
  w.nationen = {}; w.turniere ??= []; w.turnierarchiv ??= []; const wm: Record<string, Nominierter[]> = {};
  for (const x of d.nationen) {
    const n: Nation = w.nationen[x.id] = { id: x.id, name: x.name, konf: x.konf, punkte: x.punkte ?? 1000, extern: [] };
    for (const k of x.kader) {
      const s = da.get(k.name)?.find(s => !k.geb || s.herkunft.geb === 'geschätzt' || Math.abs(+s.geb.slice(0, 4) - +k.geb.slice(0, 4)) <= 1);
      if (s) { s.nat = x.id; s.laenderspiele ??= k.caps; if (k.wm) (wm[x.id] ??= []).push(ausSpieler(s)); continue; }
      const f = fremd.get(k.name), geb = k.geb ?? `${2026 - (k.caps > 30 ? 30 : 25)}-01-01`;
      const e: Externer = { name: k.name, pos: k.pos, geb, ...(k.cm && { cm: k.cm }), caps: k.caps, st: f ? Math.round(f.staerke ?? (niveau.get(f.verein) ?? 60) - 4) : externStaerke(n, k.name, k.caps, k.reserve), ...(k.wm && { wm: true }) };
      n.extern.push(e); if (k.wm) (wm[x.id] ??= []).push(ausExtern(e));
    }
  }
  if (w.datum === '2026-07-01') beginneWm26(w, wm);
  return true;
}
const ausSpieler = (s: Spieler): Nominierter => ({ id: s.id, name: s.name, pos: s.pos, geb: s.geb, ...(s.cm && { cm: s.cm }), st: staerke(s), sp: 0, tore: 0, gelb: 0, sperre: 0 });
const ausExtern = (e: Externer): Nominierter => ({ name: e.name, pos: e.pos, geb: e.geb, ...(e.cm && { cm: e.cm }), st: e.st, sp: 0, tore: 0, gelb: 0, sperre: 0 });
export const landname = (w: Welt, id: string) => w.nationen![id]?.name ?? id;
const leeresTurnier = (a: Ausgabe): Turnier => ({ id: `${a.art}${a.jahr}`, art: a.art, jahr: a.jahr, name: `${WETTKAMPF[a.art].name} ${a.jahr}`, ort: a.ort, gastgeber: a.gastgeber, beginn: a.beginn, ende: a.ende, ...(a.offen && { offen: true }), phase: 'gruppen', gruppen: [], spiele: [], kader: {}, raus: [] });
const teilnehmer = (t: Turnier) => t.gruppen.flat();

/** Die Karriere beginnt mitten in der WM 2026. Gruppenphase und die ersten Spiele der K.-o.-Runde sind die echten Ergebnisse. */
function beginneWm26(w: Welt, kader: Record<string, Nominierter[]>) {
  const t = leeresTurnier(WM26.ausgabe); t.phase = 'ko'; t.tabellen = WM26.tabellen; t.gruppen = WM26.tabellen.map(g => g.map(z => z.verein)); if (teilnehmer(t).some(l => !w.nationen![l])) return;
  for (const [nr, h, a, erg, elfer] of WM26.runde1) {
    const s = koSpiel(t, nr, h, a, WETTKAMPF.wm.format.runden[0].spiele.find(x => x[0] === nr)![3], 'Sechzehntelfinale'); t.spiele.push(s);
    if (erg) { const um = s.h !== h; s.erg = um ? [erg[1], erg[0]] : [...erg]; if (elfer) { s.elfer = um ? [elfer[1], elfer[0]] : [...elfer]; s.verlaengert = true; } t.raus.push(siegerVon([s], 1) === h ? a : h); }
  }
  const dabei = new Set(WM26.runde1.flatMap(x => [x[1], x[2]])); t.raus.push(...teilnehmer(t).filter(l => !dabei.has(l)));
  for (const l of teilnehmer(t)) { const k = kader[l] ?? [], drin = new Set(k.map(x => x.name)); t.kader[l] = [...k, ...stelleAuf(w, t, l).filter(x => !drin.has(x.name))].slice(0, Math.max(KADER, k.length)); }
  t.spiele.sort((a, b) => a.datum.localeCompare(b.datum) || a.nr - b.nr); w.turniere!.push(t); reiseAb(w, t);
  const meine = eigene(w, t); if (meine.length) nachricht(w, 'Die WM läuft noch', `In den USA, Kanada und Mexiko hat die K.-o.-Runde begonnen. Noch dabei sind von uns: ${liste(w, meine)}. Sie stoßen erst nach dem Aus ihrer Mannschaft zu uns.`, false, 'Geschäftsstelle');
}

// ---------- Teilnehmer und Auslosung ----------
/** Rangfolge nach einer gedachten Qualifikation: Weltranglistenpunkte mit Zufall */
function rangfolge(w: Welt, laender: string[], z: Zufall) { return laender.filter(l => w.nationen![l]).map(l => ({ l, p: w.nationen![l].punkte + z.normal() * 40 })).sort((a, b) => b.p - a.p).map(x => x.l); }
const verband = (w: Welt, k: Konf, jahr: number) => Object.values(w.nationen!).filter(n => n.konf === k && !gesperrt(n.id, jahr)).map(n => n.id);
function qualifiziert(w: Welt, a: Ausgabe, z: Zufall): string[] {
  const x = WETTKAMPF[a.art], platz = x.format.gruppen * x.format.groesse, drin = new Set<string>((a.sicher ?? []).filter(l => w.nationen![l])), rest = (k: Konf) => rangfolge(w, verband(w, k, a.jahr).filter(l => !drin.has(l)), z);
  const fuelle = (k: Konf, bis: number) => { for (const l of rest(k)) if (drin.size < bis) drin.add(l); };
  for (const g of a.lose ?? []) for (const l of rangfolge(w, g.aus, z).slice(0, g.n)) drin.add(l);
  if (a.art === 'wm') { for (const [k, n] of Object.entries(WM_PLAETZE) as [Konf, number][]) { const schon = [...drin].filter(l => w.nationen![l].konf === k).length; fuelle(k, drin.size + Math.max(0, n - schon)); } }
  // Zwei Plätze sind für Gastgeber der EM reserviert, die sich nicht sportlich qualifizieren.
  else if (a.art === 'em') { const r = rest('UEFA'), direkt = r.slice(0, platz - 2), gast = r.slice(platz - 2).filter(l => a.gastgeber.includes(l)).slice(0, 2); for (const l of [...direkt, ...gast, ...r.slice(platz - 2)]) if (drin.size < platz) drin.add(l); }
  else if (a.art === 'copa') { for (const l of verband(w, 'CONMEBOL', a.jahr)) drin.add(l); for (const l of ausGoldCup(w, a.jahr)) if (drin.size < platz) drin.add(l); fuelle('CONCACAF', platz); }
  if (x.konf) fuelle(x.konf, platz);
  return [...drin].slice(0, platz);
}
/** Die sechs Gäste der Copa América sind die besten Teams des letzten Gold Cups, Gäste aus anderen Verbänden zählen nicht. */
function ausGoldCup(w: Welt, jahr: number): string[] {
  const t = w.turniere!.find(t => t.art === 'gold' && t.sieger && t.jahr < jahr); if (!t) return [];
  const runden = WETTKAMPF.gold.format.runden.map(r => new Set(r.spiele.map(s => s[0]))), weit = (l: string) => runden.reduce((n, r) => n + +t.spiele.some(s => r.has(s.nr) && (s.h === l || s.a === l)), t.sieger === l ? 1 : 0);
  return teilnehmer(t).filter(l => w.nationen![l].konf === 'CONCACAF').sort((a, b) => weit(b) - weit(a) || w.nationen![b].punkte - w.nationen![a].punkte).slice(0, 6);
}
/** Vier Töpfe nach Weltrangliste, Gastgeber in Topf 1. Bei der WM treffen in der Gruppe höchstens zwei Teams aus Europa und sonst keine zwei eines Verbands aufeinander. */
function loseGruppen(w: Welt, a: Ausgabe, feld: string[], z: Zufall): string[][] {
  const f = WETTKAMPF[a.art].format, n = f.gruppen, gast = a.gastgeber.slice(0, n), reihe = [...feld].sort((x, y) => +gast.includes(y) - +gast.includes(x) || w.nationen![y].punkte - w.nationen![x].punkte), k = (l: string) => w.nationen![l].konf;
  for (let versuch = 0; versuch < 400; versuch++) {
    const g: string[][] = Array.from({ length: n }, () => []); let gut = true;
    for (let t = 0; t < reihe.length && gut; t += n) {
      const offen = new Set(g.keys());
      for (const l of mische(reihe.slice(t, t + n), z)) {
        const frei = [...offen].filter(i => a.art !== 'wm' || versuch > 300 || g[i].filter(x => k(x) === k(l)).length < (k(l) === 'UEFA' ? 2 : 1));
        if (!frei.length) { gut = false; break; } const i = z.aus(frei); g[i].push(l); offen.delete(i);
      }
    }
    if (gut) return g;
  }
  throw new Error('Die Auslosung ist nicht möglich.');
}
const mische = <T>(l: T[], z: Zufall) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = z.zahl(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };
/** Paarungen einer Gruppe je Spieltag. In Achtergruppen trifft jeder auf genau einen Gegner aus jedem Topf. */
const VIER = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]]], ACHT = [[[0, 6], [2, 4], [1, 7], [3, 5]], [[0, 4], [2, 6], [1, 5], [3, 7]], [[0, 2], [4, 6], [1, 3], [5, 7]], [[1, 0], [3, 2], [5, 4], [7, 6]]];
function legeAn(w: Welt, a: Ausgabe) {
  const z = new Zufall(streuwert(`${w.saat}/${a.art}${a.jahr}`)), t = leeresTurnier(a), f = WETTKAMPF[a.art].format;
  t.gruppen = a.gruppen ?? loseGruppen(w, a, qualifiziert(w, a, z), z); if (t.gruppen.some(g => g.length !== f.groesse || g.some(l => !w.nationen![l]))) return;
  t.gruppen.forEach((g, i) => (f.groesse === 8 ? ACHT : VIER).forEach((tag, m) => tag.forEach(([x, y], j) => {
    const [ab, laenge] = f.tage[m], [h, b] = a.gastgeber.includes(g[y]) && !a.gastgeber.includes(g[x]) ? [g[y], g[x]] : [g[x], g[y]], nr = 1000 + m * 100 + i * 10 + j;
    const versatz = f.groesse === 8 ? Math.floor((i * tag.length + j) * laenge / (t.gruppen.length * tag.length)) : Math.floor(i * laenge / t.gruppen.length);
    t.spiele.push({ id: `${t.id}-${nr}`, liga: `turnier-${t.id}`, tag: m + 1, runde: `Gruppe ${BUCHSTABEN[i]}, ${m + 1}. Spieltag`, gruppe: BUCHSTABEN[i], nr, datum: plusTage(a.beginn, ab + versatz), h, a: b, erg: null, ablauf: { var: true }, ...(!a.gastgeber.includes(h) && { neutral: true }) });
  })));
  t.spiele.sort((x, y) => x.datum.localeCompare(y.datum) || x.nr - y.nr);
  w.turniere = [...w.turniere!.filter(x => x.art !== t.art), t]; verpasst(w, t);
}

// ---------- Kader ----------
/** Der bestmögliche Kader, ausgewogen nach Positionen. Erfahrung im Nationalteam zählt mit. */
function stelleAuf(w: Welt, t: Turnier, land: string): Nominierter[] {
  const n = w.nationen![land], jeVerein = new Map<string, number>(), spielt = vereineImEinsatz(w, plusTage(t.beginn, -ABREISE), t.ende);
  const l: { n: Nominierter; wert: number; verein?: string }[] = n.extern.map(e => ({ n: ausExtern(e), wert: e.st + Math.min(4, e.caps / 15) }));
  for (const s of nationalspieler(w).get(land) ?? []) {
    if (s.verletzt && s.verletzt.bis > t.beginn || alter(s.geb, w.datum) < 17) continue;
    l.push({ n: ausSpieler(s), wert: staerke(s) + Math.min(4, (s.laenderspiele ?? 0) / 15) + s.form * 0.15, ...(s.verein && !s.leiheAn && spielt.has(s.verein) && { verein: s.verein }) });
  }
  l.sort((a, b) => b.wert - a.wert || a.n.name.localeCompare(b.n.name));
  const r: Nominierter[] = [], drin = new Set<string>();
  const nimm = (x: (typeof l)[number]) => {
    if (drin.has(x.n.name)) return false;
    if (x.verein) { const schon = jeVerein.get(x.verein) ?? unterwegs(w, x.verein); if (kaderzahl(w).get(x.verein)! - schon <= REST || (x.n.pos === 'TW' && torhueter(w, x.verein) < 2)) return false; jeVerein.set(x.verein, schon + 1); }
    drin.add(x.n.name); r.push(x.n); return true;
  };
  for (const [pos, soll] of SOLL) { let n = 0; for (const x of l) { if (n >= soll) break; if (x.n.pos === pos && nimm(x)) n++; } }
  for (const x of l) if (r.length < KADER && x.n.pos !== 'TW') nimm(x);
  // Von kleinen Verbänden sind nicht genug Spieler bekannt. Der Rest wird erfunden und bleibt als Spieler des Landes erhalten.
  const z = new Zufall(streuwert(`${land}/${t.id}`)); for (const [pos, soll] of SOLL) for (let i = r.filter(x => x.pos === pos).length; i < (pos === 'TW' ? 3 : Math.min(2, soll)) && r.length < KADER; i++) { const e = erfinde(w, n, pos, z); n.extern.push(e); r.push(ausExtern(e)); }
  while (r.length < 20) { const e = erfinde(w, n, z.aus(SOLL.slice(1))[0], z); n.extern.push(e); r.push(ausExtern(e)); }
  return r;
}
function erfinde(w: Welt, n: Nation, pos: Pos, z: Zufall, jahre = z.zahl(19, 29)): Externer {
  const namen = [...n.extern.map(e => e.name), ...(nationalspieler(w).get(n.id) ?? []).map(s => s.name)].filter(x => x.includes(' ')).map(x => x.split(' ')), belegt = new Set(n.extern.map(e => e.name)); let name = '';
  for (let i = 0; i < 40 && (!name || belegt.has(name)); i++) name = namen.length > 5 ? `${z.aus(namen)[0]} ${z.aus(namen).at(-1)}` : `${n.name} ${pos} ${i + 1}`;
  return { name, pos, geb: `${+w.datum.slice(0, 4) - jahre}-0${z.zahl(1, 9)}-${z.zahl(10, 28)}`, caps: 0, st: Math.round(Math.max(36, Math.min(80, niveauVon(n.punkte) - 7 + z.normal() * 2))), erzeugt: true };
}
/** Alle Spieler, die ein Land noch nachnominieren kann, die stärksten zuerst */
export function kandidaten(w: Welt, t: Turnier, land: string): Nominierter[] {
  const drin = new Set(t.kader[land]?.map(n => n.name)); return [...w.nationen![land].extern.map(ausExtern), ...(nationalspieler(w).get(land) ?? []).filter(s => !s.verletzt && alter(s.geb, w.datum) >= 17).map(ausSpieler)].filter(n => !drin.has(n.name)).sort((a, b) => b.st - a.st || a.name.localeCompare(b.name));
}
/** Gründe, warum ein Verein den Spieler nicht abstellt */
export function abstellGrund(w: Welt, t: Turnier, n: Nominierter): string | null {
  const s = n.id ? w.spieler[n.id] : undefined; if (!s?.verein || s.leiheAn || !vereineImEinsatz(w, plusTage(t.beginn, -ABREISE), t.ende).has(s.verein)) return null;
  return kaderzahl(w).get(s.verein)! - unterwegs(w, s.verein) <= REST || (s.pos === 'TW' && torhueter(w, s.verein) < 2) ? 'Der Verein stellt keinen weiteren Spieler ab.' : null;
}
/** Listen über alle Spieler, einmal je Tag und Spielwelt aufgebaut */
let stand: { w: Welt; datum: string; spieler: Map<string, Spieler[]>; zahl: Map<string, number>; tw: Map<string, number> } | null = null;
function lies(w: Welt) {
  if (stand?.w === w && stand.datum === w.datum) return stand; const spieler = new Map<string, Spieler[]>(), zahl = new Map<string, number>(), tw = new Map<string, number>();
  for (const s of Object.values(w.spieler)) { const l = spieler.get(s.nat); if (l) l.push(s); else spieler.set(s.nat, [s]); if (s.verein && !s.leiheAn) { zahl.set(s.verein, (zahl.get(s.verein) ?? 0) + 1); if (s.pos === 'TW') tw.set(s.verein, (tw.get(s.verein) ?? 0) + 1); } }
  return stand = { w, datum: w.datum, spieler, zahl, tw };
}
const nationalspieler = (w: Welt) => lies(w).spieler, kaderzahl = (w: Welt) => lies(w).zahl;
const nominiert = (w: Welt) => new Set((w.turniere ?? []).filter(t => t.phase !== 'fertig').flatMap(t => Object.entries(t.kader).flatMap(([l, k]) => t.raus.includes(l) ? [] : k.flatMap(x => x.id ?? []))));
const unterwegs = (w: Welt, verein: string) => { let n = 0; for (const id of nominiert(w)) if (w.spieler[id]?.verein === verein) n++; return n; };
const torhueter = (w: Welt, verein: string) => { let n = lies(w).tw.get(verein) ?? 0; for (const id of nominiert(w)) if (w.spieler[id]?.verein === verein && w.spieler[id].pos === 'TW') n--; return n; };
const vereineImEinsatz = (w: Welt, von: string, bis: string) => new Set(w.spiele.filter(s => !s.erg && s.datum >= von && s.datum <= bis).flatMap(s => [s.h, s.a]));

interface Eigener { s: Spieler; land: string }
/** Spieler des Nutzers, deren Land noch im Turnier ist */
function eigene(w: Welt, t: Turnier, land?: string): Eigener[] { return Object.entries(t.kader).flatMap(([l, k]) => (land ? l !== land : t.raus.includes(l)) ? [] : k.flatMap(x => { const s = x.id ? w.spieler[x.id] : undefined; return s && w.verein && s.verein === w.verein && !s.leiheAn ? [{ s, land: l }] : []; })); }
const liste = (w: Welt, l: Eigener[]) => l.map(x => `${x.s.name} (${landname(w, x.land)})`).join(', ');
function nominiere(w: Welt, t: Turnier) {
  for (const l of teilnehmer(t)) t.kader[l] = stelleAuf(w, t, l);
  trainerNominierung(w, t); const meine = eigene(w, t); if (!meine.length) return; for (const x of meine) x.s.zufrieden = Math.min(100, x.s.zufrieden + 3);
  const fehlt = w.spiele.filter(s => (s.h === w.verein || s.a === w.verein) && s.datum >= plusTage(t.beginn, -ABREISE) && s.datum <= t.ende).length;
  nachricht(w, `${t.name}: ${meine.length === 1 ? 'ein Spieler' : `${meine.length} Spieler`} von uns dabei`, `Nominiert ${meine.length === 1 ? 'ist' : 'sind'} ${liste(w, meine)}. Die Abreise ist am ${zeige(plusTage(t.beginn, -ABREISE))}, das Turnier dauert vom ${zeige(t.beginn)} bis ${zeige(t.ende)}.${fehlt ? ' In dieser Zeit haben wir selbst Spiele. Die Nominierten fehlen, bis ihre Mannschaft ausscheidet.' : ''}`, !!fehlt, 'Geschäftsstelle');
}
function reiseAb(w: Welt, t: Turnier) { for (const [l, k] of Object.entries(t.kader)) if (!t.raus.includes(l)) for (const x of k) { const s = x.id ? w.spieler[x.id] : undefined; if (s) s.abgestellt = t.id; } }
function kehreHeim(w: Welt, t: Turnier, land: string) { for (const x of t.kader[land] ?? []) { const s = x.id ? w.spieler[x.id] : undefined; if (s?.abgestellt === t.id) delete s.abgestellt; } }

// ---------- Spiele ----------
function koSpiel(t: Turnier, nr: number, h: string, a: string, vorher: number, runde: string): Laenderspiel {
  const x = WETTKAMPF[t.art], tausch = t.gastgeber.includes(a) && !t.gastgeber.includes(h), neutral = !t.gastgeber.includes(tausch ? a : h), ort = t.id === 'wm2026' ? WM26.orte[nr] : runde === 'Finale' ? endspielort(t) : undefined;
  const verlaengerung = runde === 'Finale' || (x.verlaengerung === 'immer' && (runde !== 'Spiel um Platz 3' || t.art === 'wm'));
  return { id: `${t.id}-${nr}`, liga: `turnier-${t.id}`, tag: 2, paar: `${nr}`, runde, nr, datum: plusTage(t.ende, -vorher), h: tausch ? a : h, a: tausch ? h : a, erg: null, ablauf: { entscheidung: true, verlaengerung, var: true }, ...(neutral && { neutral: true }), ...(ort && { ort }) };
}
const endspielort = (t: Turnier) => ausgaben(+t.beginn.slice(0, 4)).find(a => a.art === t.art)?.endspielort;
export const gruppentabelle = (t: Turnier, i: number): TabellenZeile[] => t.tabellen?.[i] ?? tabelle(t.gruppen[i], t.spiele.filter(s => s.gruppe === BUCHSTABEN[i]));
const gruppeFertig = (t: Turnier, i: number) => !!t.tabellen || t.spiele.every(s => s.gruppe !== BUCHSTABEN[i] || s.erg);
/** Verteilt die besten Gruppendritten so auf die offenen Plätze, dass jede erlaubte Gruppe passt. */
export function verteileDritte(plaetze: string[], gruppen: string[]): Record<string, string> | null {
  const r: Record<string, string> = {}, frei = new Set(gruppen);
  const suche = (i: number): boolean => { if (i === plaetze.length) return true; for (const g of plaetze[i].slice(1)) if (frei.delete(g)) { r[plaetze[i]] = g; if (suche(i + 1)) return true; frei.add(g); } return false; };
  return suche(0) ? r : null;
}
function dritte(t: Turnier): Record<string, string> {
  const plaetze = WETTKAMPF[t.art].format.runden[0].spiele.flatMap(s => [s[1], s[2]]).filter(x => x[0] === '3' && x.length > 2); if (!plaetze.length || t.gruppen.some((_, i) => !gruppeFertig(t, i))) return {};
  const beste = t.gruppen.map((_, i) => ({ g: BUCHSTABEN[i], z: gruppentabelle(t, i)[2] })).sort((a, b) => b.z.punkte - a.z.punkte || (b.z.tore - b.z.gegen) - (a.z.tore - a.z.gegen) || b.z.tore - a.z.tore || a.g.localeCompare(b.g)).slice(0, plaetze.length);
  const v = verteileDritte(plaetze, beste.map(x => x.g)); return v ? Object.fromEntries(Object.entries(v).map(([p, g]) => [p, beste.find(x => x.g === g)!.z.verein])) : Object.fromEntries(plaetze.map((p, i) => [p, beste[i].z.verein]));
}
function loeseAuf(t: Turnier, x: string, d: Record<string, string>): string | null {
  if (x[0] === 'W' || x[0] === 'L') { const s = t.spiele.find(s => s.nr === +x.slice(1)), sieger = s && siegerVon([s], 1); return !s || !sieger ? null : x[0] === 'W' ? sieger : sieger === s.h ? s.a : s.h; }
  if (x[0] === '3' && x.length > 2) return d[x] ?? null; const i = BUCHSTABEN.indexOf(x[1]); return gruppeFertig(t, i) ? gruppentabelle(t, i)[+x[0] - 1].verein : null;
}
/** Setzt alle K.-o.-Spiele an, deren Teilnehmer feststehen, und beendet das Turnier nach dem Finale. */
export function planeRunden(w: Welt, t: Turnier) {
  const f = WETTKAMPF[t.art].format, offen = t.gruppen.some((_, i) => !gruppeFertig(t, i)), d = dritte(t); let neu = false;
  for (const r of f.runden) for (const [nr, x, y, vorher] of r.spiele) { if (t.spiele.some(s => s.nr === nr)) continue; const h = loeseAuf(t, x, d), a = loeseAuf(t, y, d); if (h && a) { t.spiele.push(koSpiel(t, nr, h, a, vorher, r.name)); neu = true; } }
  if (neu) t.spiele.sort((a, b) => a.datum.localeCompare(b.datum) || a.nr - b.nr);
  if (t.phase === 'gruppen' && !offen) { t.phase = 'ko'; const dabei = new Set(t.spiele.filter(s => s.paar).flatMap(s => [s.h, s.a])); for (const l of teilnehmer(t)) if (!dabei.has(l)) scheideAus(w, t, l, 'in der Gruppenphase'); }
  const finale = t.spiele.find(s => s.nr === f.runden.at(-1)!.spiele[0][0]), sieger = finale && siegerVon([finale], 1); if (!sieger || t.spiele.some(s => !s.erg) || t.phase === 'fertig') return;
  t.sieger = sieger; t.zweiter = sieger === finale.h ? finale.a : finale.h; const meine = eigene(w, t, sieger); for (const x of meine) x.s.zufrieden = Math.min(100, x.s.zufrieden + 8); if (w.nationaltrainer?.land === sieger) nachTurnier(w, t, null);
  for (const l of teilnehmer(t)) kehreHeim(w, t, l); t.phase = 'fertig';
  const [x, y] = sieger === finale.h ? finale.erg! : [finale.erg![1], finale.erg![0]], zusatz = finale.elfer ? `, ${Math.max(...finale.elfer)}:${Math.min(...finale.elfer)} im Elfmeterschießen` : finale.verlaengert ? ' nach Verlängerung' : '', j = schuetzen(t)[0];
  (w.turnierarchiv ??= []).push({ name: WETTKAMPF[t.art].name, jahr: t.jahr, ort: t.ort, sieger, zweiter: t.zweiter, ergebnis: `${x}:${y}${zusatz}`, ...(j && { jaeger: { name: j.name, land: j.land, tore: j.tore } }) });
  nachricht(w, `${landname(w, sieger)} gewinnt: ${t.name}`, `Finale: ${landname(w, sieger)} gegen ${landname(w, t.zweiter)} ${x}:${y}${zusatz}.${j ? ` Bester Torschütze ist ${j.name} (${landname(w, j.land)}) mit ${j.tore} Toren${t.tabellen ? ' seit dem 1. Juli' : ''}.` : ''}${meine.length ? ` Aus unserem Verein ${meine.length === 1 ? 'feiert' : 'feiern'} ${meine.map(m => m.s.name).join(', ')} den Titel.` : ''}`, false, 'Geschäftsstelle');
  // Beendete Turniere behalten nur Spieler, die getroffen haben.
  for (const l of Object.keys(t.kader)) t.kader[l] = t.kader[l].filter(n => n.tore);
}
export const schuetzen = (t: Turnier) => Object.entries(t.kader).flatMap(([land, k]) => k.filter(n => n.tore).map(n => ({ id: n.id, name: n.name, land, tore: n.tore, sp: n.sp }))).sort((a, b) => b.tore - a.tore || a.sp - b.sp || a.name.localeCompare(b.name));
function scheideAus(w: Welt, t: Turnier, land: string, wann: string) {
  if (t.raus.includes(land)) return; if (w.nationaltrainer?.land === land) nachTurnier(w, t, wann); const meine = eigene(w, t, land); t.raus.push(land); kehreHeim(w, t, land);
  if (meine.length) nachricht(w, `${landname(w, land)} ist ausgeschieden`, `Das Aus kam ${wann}. ${meine.map(x => x.s.name).join(', ')} ${meine.length === 1 ? 'steht' : 'stehen'} uns wieder zur Verfügung.`, false, 'Geschäftsstelle');
}
/** Zahlen für die Aufstellung eines Spielers, den es in der Spielwelt nicht (mehr) gibt */
function alsSpieler(n: Nominierter, land: string, id: string, datum: string): Spieler {
  const jahre = alter(n.geb, datum), z = new Zufall(streuwert('nation/' + n.name));
  return { id, name: n.name, nr: 0, nat: land, geb: n.geb, cm: n.cm ?? null, pos: n.pos, attr: attributeFuer(n.st, n.pos, jahre, z), pot: n.st, verein: land, leiheVon: null, leiheAn: null, vertragBis: datum, gehalt: 0, liste: false, zufrieden: 70, fit: 93, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [], herkunft: { geb: 'geschätzt', pos: 'geschätzt', staerke: 'geschätzt', vertrag: 'erzeugt' } };
}
/** Übliche Formation eines Nationalteams, solange kein Trainer eine andere mitbringt */
export const landesformation = (land: string) => FORMATION[land] ?? ['4-2-3-1', '4-3-3', '4-2-3-1', '3-5-2'][Math.abs(streuwert(land)) % 4];
const FORMATION: Record<string, string> = { GER: '4-2-3-1', ESP: '4-3-3', FRA: '4-2-3-1', ENG: '4-2-3-1', ITA: '3-5-2', ARG: '4-3-3', BRA: '4-2-3-1', NED: '4-3-3', POR: '4-3-3', BEL: '4-2-3-1' };
/** Kennung eines Kadermitglieds in der kleinen Spielwelt */
const kennung = (land: string, n: Nominierter) => n.id ?? `${land}/${n.name}`;
/** Die Mannschaft eines Landes als Verein der kleinen Spielwelt. Gesperrte und Verletzte fehlen. */
function mannschaft(w: Welt, t: Turnier, land: string, saat: string, ort?: string) {
  const da: Spieler[] = [], nimm = (n: Nominierter) => {
    const echt = n.id ? w.spieler[n.id] : undefined; if (n.sperre > 0 || echt?.verletzt) return; const id = kennung(land, n);
    const x = echt ? { ...echt, verein: land, leiheVon: null, leiheAn: null, sperre: 0, gelb: 0 } : alsSpieler(n, land, id, w.datum); delete x.abgestellt; da.push(x);
  };
  t.kader[land].forEach(nimm);
  // Fallen zu viele aus, werden Spieler nachnominiert.
  for (let i = 0; i < 40 && (da.length < 14 || !da.some(x => x.pos === 'TW')); i++) { const e = erfinde(w, w.nationen![land], da.some(x => x.pos === 'TW') ? 'ZM' : 'TW', new Zufall(streuwert(`${saat}/${land}/${i}`))), n = ausExtern(e); if (t.kader[land].some(x => x.name === n.name)) continue; t.kader[land].push(n); nimm(n); }
  const n = w.nationaltrainer?.land === land ? w.nationaltrainer : null, chef = n ? null : laendertrainer(w, land), formation = n?.taktik.formation ?? chef?.profil.formation ?? landesformation(land);
  const verein: Verein = { id: land, name: landname(w, land), kurz: land, farbe: farbe(land), liga: '', stadion: ort ?? 'Stadion', kapazitaet: 0, niveau: niveauVon(w.nationen![land].punkte), quelle: null, konto: 0, einnahmen: 0, lohnrahmen: 0, trainer: n ? w.nutzer : chef?.name ?? '', taktik: n?.taktik ?? { formation, ausrichtung: 0, pressing: chef?.profil.pressing ?? 0, anweisungen: {}, auto: true, ...besteElf(da, formation) } };
  return { da, verein };
}
/** Kräftige, gut lesbare Farbe je Land */
export const farbe = (land: string) => ['#b3262b', '#1d5fa8', '#1f7a43', '#8a5a00', '#5b3a8e', '#0f7480', '#a63d6f', '#4a5a6b'][Math.abs(streuwert(land)) % 8];
/** Die eigene kleine Spielwelt eines Länderspiels. Sie lässt sich jederzeit gleich wieder aufbauen, auch nach dem Laden eines Spielstands. */
export function landeswelt(w: Welt, t: Turnier, laender: string[], s?: Laenderspiel): Welt {
  const vereine: Welt['vereine'] = {}, spieler: Welt['spieler'] = {}, n = w.nationaltrainer?.land;
  for (const land of laender) { const m = mannschaft(w, t, land, s?.id ?? t.id, s?.ort); vereine[land] = m.verein; for (const x of m.da) spieler[x.id] = x; }
  const ich = n && laender.includes(n) ? n : ''; return { ...w, nebenwelt: true, modus: ich ? 'trainer' : 'sportdirektor', amt: ich ? 'trainer' : 'sportdirektor', interim: undefined, ich: undefined, vereint: undefined, verein: ich, vereine, spieler, spiele: s ? [s] : [], trainer: Object.fromEntries(laender.flatMap(l => { const c = laendertrainer(w, l); return c && l !== n ? [[c.name, c.profil]] : []; })), stab: undefined, scouting: undefined, zweite: undefined, post: [] } as Welt;
}
function spiele(w: Welt, t: Turnier, s: Laenderspiel) { const klein = landeswelt(w, t, [s.h, s.a], s); if (klein.verein) bereiteVor(klein, klein.vereine[klein.verein]); werte(w, t, s, klein, berechneKomplett(klein, s)); }
/** Übernimmt ein beendetes Länderspiel aus der kleinen in die große Spielwelt. */
export function werte(w: Welt, t: Turnier, s: Laenderspiel, klein: Welt, p: Partie) {
  if (s.erg) throw new Error('Dieses Spiel wurde bereits gewertet.'); if (!p.fertig) throw new Error('Das Spiel läuft noch.');
  const wer = new Map([s.h, s.a].flatMap(land => t.kader[land].map(n => [kennung(land, n), { n, land }] as const))); for (const { n } of wer.values()) if (n.sperre > 0) n.sperre--;
  if (klein.verein) { s.ereignisse = p.ereignisse; s.werte = p.werte; s.analyse = analysiereSpiel(klein, p, einsatzminuten(klein, p)); }
  const z = new Zufall(p.zufall); s.erg = [...p.tore]; s.hz = p.hz; if (p.ende3) s.verlaengert = true; const elfer = elferstand(p); if (elfer) s.elfer = elfer; else if (s.paar) entscheideRueckspiel(klein, s, z);
  if (klein.verein) begleite(klein, s);
  const name = (id: string) => wer.get(id)!.n.name; s.tore = p.ereignisse.filter(e => e.art === 'tor' && e.spieler).map(e => ({ min: e.min, team: e.team as 0 | 1, name: name(e.spieler!) }));
  for (const team of p.teams) for (const m of [...team.elf, ...fertigeMaenner(team)]) {
    const n = wer.get(m.id)!.n, x = w.spieler[m.id]; n.sp++; if (x) { x.fit = Math.round(m.fit); x.laenderspiele = (x.laenderspiele ?? 0) + 1; } else { const e = w.nationen![team.verein].extern.find(e => e.name === n.name); if (e) e.caps++; }
    if (m.gelb && ++n.gelb === 2) { n.gelb = 0; n.sperre = 1; }
  }
  for (const e of p.ereignisse) {
    if (!e.spieler) continue; const n = wer.get(e.spieler)!.n, x = w.spieler[e.spieler];
    if (e.art === 'tor') { n.tore++; if (x) x.laendertore = (x.laendertore ?? 0) + 1; }
    if (e.art === 'rot') n.sperre = e.text.startsWith('Gelb-Rot') ? 1 : 2;
    if (e.art === 'verletzung' && !x) n.sperre = Math.max(n.sperre, z.zahl(1, 4));
    if (e.art === 'verletzung' && x) {
      const [art, a, b] = z.gewichtet(VERLETZUNGEN, v => v[3]); x.verletzt = { art, bis: plusTage(w.datum, Math.max(3, Math.round(z.zahl(a, b) * (1.15 - stufe(w, x.verein, 'medizin') * 0.05)))) };
      if (x.verein === w.verein && !x.leiheAn) nachricht(w, `${x.name} verletzt sich beim Nationalteam`, `Im Spiel ${landname(w, s.h)} gegen ${landname(w, s.a)} hat sich ${x.name} verletzt. Diagnose: ${art}. Voraussichtliche Rückkehr am ${zeige(x.verletzt.bis)}.`, false, 'Mannschaftsarzt');
      nachVerletzung(w, x, tageZwischen(w.datum, x.verletzt.bis));
    }
  }
  nationalbilanz(w, s); if (klein.verein) nachLaenderspiel(w, s); punkte(w, t, s); if (s.runde === 'Viertelfinale') for (const l of [s.h, s.a]) for (const n of t.kader[l]) n.gelb = 0;
  // Verlierer des Halbfinales bleiben, wenn es ein Spiel um Platz 3 gibt.
  if (s.paar && !(s.runde === 'Halbfinale' && WETTKAMPF[t.art].format.runden.some(r => r.name === 'Spiel um Platz 3'))) { const v = siegerVon([s], 1) === s.h ? s.a : s.h; if (s.runde === 'Spiel um Platz 3') { scheideAus(w, t, s.h, 'nach dem Spiel um Platz 3'); scheideAus(w, t, s.a, 'nach dem Spiel um Platz 3'); } else scheideAus(w, t, v, s.runde === 'Finale' ? 'erst im Finale' : `im ${s.runde}`); }
}
/** Fortschreibung der Weltrangliste nach der Formel der FIFA */
function punkte(w: Welt, t: Turnier, s: Laenderspiel) {
  const h = w.nationen![s.h], a = w.nationen![s.a], erwartet = 1 / (1 + 10 ** ((a.punkte - h.punkte) / 600)), d = s.erg![0] - s.erg![1], wert = d ? +(d > 0) : s.elfer ? s.elfer[0] > s.elfer[1] ? 0.75 : 0.5 : 0.5, gewicht = t.art === 'wm' ? 50 : 35, x = gewicht * (wert - erwartet);
  const ko = !!s.paar; if (!ko || x > 0) h.punkte += x; const y = s.elfer ? gewicht * ((s.elfer[1] > s.elfer[0] ? 0.75 : 0.5) - (1 - erwartet)) : -x; if (!ko || y > 0) a.punkte += y;
}

/** Berechnet alle Länderspiele des laufenden Tages. Aufzurufen, bevor das Datum weitergestellt wird. */
export function spieleTurniere(w: Welt) {
  for (const t of w.turniere ?? []) { if (t.phase === 'fertig') continue; const heute = t.spiele.filter(s => !s.erg && s.datum <= w.datum); if (!heute.length || !Object.keys(t.kader).length) continue; for (const s of heute) spiele(w, t, s); planeRunden(w, t); }
}
/** Auslosung, Nominierung und Abreise. Aufzurufen an jedem neuen Tag. */
export function turnierkalender(w: Welt) {
  if (!w.nationen) return; const jahr = +w.datum.slice(0, 4);
  for (const a of [...ausgaben(jahr), ...ausgaben(jahr + 1)]) if (w.datum >= plusTage(a.beginn, -AUSLOSUNG) && w.datum <= plusTage(a.beginn, -NOMINIERUNG) && !w.turniere!.some(t => t.id === `${a.art}${a.jahr}`)) legeAn(w, a);
  for (const t of w.turniere!) { if (t.phase !== 'gruppen') continue; if (!Object.keys(t.kader).length && w.datum >= plusTage(t.beginn, -NOMINIERUNG)) nominiere(w, t); if (w.datum === plusTage(t.beginn, -ABREISE)) reiseAb(w, t); }
}
/** Neue Saison: Spieler außerhalb der Spielwelt altern, hören auf und werden durch erfundene Talente ersetzt. */
export function altereNationen(w: Welt, z: Zufall) {
  for (const n of Object.values(w.nationen ?? {})) n.extern = n.extern.map(e => {
    const a = alter(e.geb, w.datum), tw = e.pos === 'TW' ? 3 : 0; if (a >= 35 + tw && z.chance(0.4 + (a - 35 - tw) * 0.2)) return erfinde(w, n, e.pos, z, z.zahl(18, 21));
    const st = e.st + (a < 21 ? 2.2 : a < 24 ? 1.2 : a < 27 ? 0.4 : a > 32 + tw ? -1.6 : a > 30 + tw ? -0.7 : 0) + z.normal() * 0.6; return { ...e, st: Math.round(Math.max(36, Math.min(86, st)) * 10) / 10, wm: undefined };
  });
}
/** Ein Verein, dem trotz aller Vorsicht zu wenige Spieler bleiben, bekommt für sein Spiel die nötige Zahl zurück. */
export function rufeZurueck(w: Welt, k: Spieler[]) {
  const weg = k.filter(s => s.abgestellt && !s.verletzt && !s.sperre).sort((a, b) => staerke(a) - staerke(b)); if (!weg.length) return;
  let da = k.filter(s => !s.abgestellt && !s.verletzt && !s.sperre).length; if (!k.some(s => s.pos === 'TW' && !s.abgestellt && !s.verletzt && !s.sperre)) { const tw = weg.findIndex(s => s.pos === 'TW'); if (tw >= 0) { delete weg.splice(tw, 1)[0].abgestellt; da++; } }
  for (const s of weg) { if (da >= 13) break; delete s.abgestellt; da++; }
}
