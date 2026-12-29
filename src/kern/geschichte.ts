/**
 * Fußballgeschichte einer Karriere: ewige Tabellen, Sieger, Rekorde, Derbys, Auszeichnungen, Ruhmeshalle und Laufbahnen.
 * Ausgewertet wird einmal im Jahr am Saisonende, solange alle Spiele und Statistiken noch da sind. Unter dem Jahr zählt nur die Bilanz der Trainer mit.
 * Die Geschichte beginnt mit der Karriere. Echte Rekorde aus der Zeit davor stehen nicht darin. Die Gewichte der Wahlen sind gewählt, nicht gemessen.
 */
import { INTERIM } from './karriere.ts';
import { ehre, ruhmeshalle, stelleWahlAuf, waehle } from './ehrungen.ts';
import { rivalitaet } from './fans.ts';
import { istDerby } from './derbys.ts';
import { niveau } from './markt.ts';
import { GAST, pokalLiga } from './pokal.ts';
import { saisonStart } from './regeln.ts';
import { SUPERPOKALE } from './superpokal.ts';
import { saisoneintraege } from './saisonwerte.ts';
import type { Bestwert, Ergebnis, Ewig, Geschichte, Geschichtssaison, Spiel, Spieler, TabellenZeile, Trainerakte, Vereinsrekorde, Welt, Wettbewerbsrekorde } from './typen.ts';
import { staerke } from './staerke.ts';
import { duell } from './trainerwelt.ts';

const LISTE = 10, WELTLISTE = 25, VEREINSLISTE = 5, SENSATIONEN = 40, TRANSFERS = 40, LAUFBAHNEN = 1500;
export const pokalschluessel = (name: string) => `pokal/${name}`;
type Hist = Spieler['hist'][number];

/* ---------- Anlegen ---------- */
/** Legt die Geschichte an. Bei älteren Spielständen kommt hinein, was sich noch belegen lässt: Tabellen, Sieger, Wechsel und die Werte aktiver Spieler. */
export function ergaenzeGeschichte(w: Welt) {
  if (w.geschichte) return;
  const g: Geschichte = w.geschichte = { seit: w.saison, saisons: [], ewig: {}, vereine: {}, leute: {}, wettbewerbe: {}, vereinsrekorde: {}, welt: { tore: [], spiele: [], vorlagen: [], titel: [] }, transfers: [], sensationen: [], derbys: {}, trainer: {}, laufbahnen: {}, ruhm: [] };
  for (const a of w.archiv) {
    const meister = Object.fromEntries(Object.entries(a.tabellen).flatMap(([l, t]) => t[0] ? [[l, [a.meister?.[l] ?? t[0].verein] as [string]]] : []));
    trageTabellenEin(g, a.tabellen, a.saison, meister); g.saisons.push({ saison: a.saison, meister, pokale: (a.pokale ?? []).map(p => [p.name, p.sieger]) });
  }
  if (!w.archiv.length) return;
  for (const x of w.wechsel) merkeTransfer(w, g, x.termin.slice(5) < '07-01' ? +x.termin.slice(0, 4) - 1 : +x.termin.slice(0, 4), x);
  const da = new Set<string>(); for (const s of Object.values(w.spieler)) if (s.hist.length) werteSpieler(w, g, s, s.hist, da); raeumeAuf(w, g);
}

/* ---------- Bestenlisten ---------- */
/** Trägt einen Wert ein. Ein Spieler steht nur einmal darin, bei Saisonwerten einmal je Saison. */
function setze(l: Bestwert[], x: Bestwert, n: number) {
  const i = l.findIndex(y => y[0] === x[0] && y[3] === x[3]); if (i < 0 && l.length >= n && l[l.length - 1][1] >= x[1]) return;
  if (i >= 0) l.splice(i, 1); let j = l.length; while (j && l[j - 1][1] < x[1]) j--; l.splice(j, 0, x); if (l.length > n) l.length = n;
}
const wettbewerb = (g: Geschichte, id: string): Wettbewerbsrekorde => g.wettbewerbe[id] ??= { jaeger: [], tore: [], spiele: [], vorlagen: [] };
const vereinsrekorde = (g: Geschichte, id: string): Vereinsrekorde => g.vereinsrekorde[id] ??= { tore: [], spiele: [] };

/* ---------- Tabellen ---------- */
const PLATZ_UND_PUNKTE = 4, LEER = '----', zwei = (n: number) => Math.min(1295, Math.max(0, n)).toString(36).padStart(2, '0');
function trageTabellenEin(g: Geschichte, tabellen: Record<string, TabellenZeile[]>, saison: number, meister: Geschichtssaison['meister']) {
  for (const [liga, t] of Object.entries(tabellen)) t.forEach((z, i) => {
    const l = g.ewig[liga] ??= {}, e: Ewig = l[z.verein] ??= [0, 0, 0, 0, 0, 0, 0, 0, 0, 999], platz = meister[liga]?.[0] === z.verein ? 1 : i + 1;
    [1, z.sp, z.s, z.u, z.n, z.tore, z.gegen, z.punkte, +(platz === 1)].forEach((x, k) => { e[k] += x; }); e[9] = Math.min(e[9], platz);
    const v = g.vereine[z.verein] ??= { ab: saison, ligen: [], reihe: '' }; if (v.ligen.at(-1)?.[1] !== liga) v.ligen.push([saison, liga]);
    v.reihe = v.reihe.padEnd((saison - v.ab) * PLATZ_UND_PUNKTE, '-') + zwei(platz) + zwei(z.punkte);
  });
}
/** Platz und Punkte je Saison, die jüngste zuerst */
export function saisonsVon(g: Geschichte, verein: string): { saison: number; liga: string; platz: number; punkte: number }[] {
  const v = g.vereine[verein]; if (!v) return []; const l = [];
  for (let i = 0; i * PLATZ_UND_PUNKTE < v.reihe.length; i++) { const t = v.reihe.slice(i * PLATZ_UND_PUNKTE, (i + 1) * PLATZ_UND_PUNKTE), saison = v.ab + i; if (t !== LEER) l.push({ saison, liga: ligaIn(g, verein, saison)!, platz: parseInt(t.slice(0, 2), 36), punkte: parseInt(t.slice(2), 36) }); }
  return l.reverse();
}
export function ligaIn(g: Geschichte, verein: string, saison: number): string | null { const l = g.vereine[verein]?.ligen; if (!l) return null; for (let i = l.length - 1; i >= 0; i--) if (l[i][0] <= saison) return l[i][1]; return null; }

/* ---------- Titel ---------- */
/** Liga und Pokale, die ein Verein in einer Saison gewonnen hat */
export function vereinstitel(g: Geschichte, verein: string, saison: number): { name: string; liga: boolean }[] {
  const s = g.saisons.find(x => x.saison === saison), liga = ligaIn(g, verein, saison); if (!s) return [];
  return [...(liga && s.meister[liga]?.[0] === verein ? [{ name: liga, liga: true }] : []), ...s.pokale.filter(p => p[1] === verein).map(p => ({ name: pokalschluessel(p[0]), liga: false }))];
}
/** Titel eines Spielers. In der Liga zählen mindestens fünf Einsätze, im Pokal einer. */
export function spielertitel(g: Geschichte, hist: Hist[]): [saison: number, wettbewerb: string][] {
  return hist.flatMap(h => vereinstitel(g, h.verein, h.saison).filter(t => t.liga ? h.sp >= 5 : !!h.pokal?.sp).map((t): [number, string] => [h.saison, t.name]));
}
const SUPER = new Set(Object.values(SUPERPOKALE).map(p => pokalschluessel(p.name)));
/** Zählt für Rekorde und Ruhm: Meister einer ersten Liga und Pokale, aber keine Superpokale */
export const grosserTitel = (w: Welt, id: string) => { if (id.startsWith('pokal/')) return !SUPER.has(id); const l = w.ligen.find(x => x.id === id); return l?.stufe === 1 && l.art !== 'u21'; };

/* ---------- Spieler ---------- */
/** Karrierewerte eines Spielers neu zusammenzählen und in alle Listen eintragen */
function werteSpieler(w: Welt, g: Geschichte, s: Spieler, hist: Hist[], beruehrt: Set<string>) {
  const ligen = new Map<string, [number, number, number, string]>(), vereine = new Map<string, [number, number]>(), alle = [0, 0, 0]; let sieger = '';
  for (const h of hist) {
    const l = ligaIn(g, h.verein, h.saison), p = h.pokal; beruehrt.add(h.verein);
    if (l) { const x = ligen.get(l) ?? [0, 0, 0, '']; ligen.set(l, [x[0] + h.sp, x[1] + h.tore, x[2] + h.vor, h.verein]); }
    const v = vereine.get(h.verein) ?? [0, 0], sp = h.sp + (p?.sp ?? 0), tore = h.tore + (p?.tore ?? 0); vereine.set(h.verein, [v[0] + sp, v[1] + tore]); alle[0] += sp; alle[1] += tore; alle[2] += h.vor + (p?.vor ?? 0); sieger = h.verein;
  }
  for (const [l, [sp, tore, vor, v]] of ligen) { const r = wettbewerb(g, l); setze(r.spiele, [s.id, sp, v], LISTE); if (tore) setze(r.tore, [s.id, tore, v], LISTE); if (vor) setze(r.vorlagen, [s.id, vor, v], LISTE); }
  // Kurze Gastspiele sagen nichts aus und würden bei Hunderten Vereinen nur Platz kosten.
  for (const [v, [sp, tore]] of vereine) { if (sp >= 30) setze(vereinsrekorde(g, v).spiele, [s.id, sp, v], VEREINSLISTE); if (tore >= 8) setze(vereinsrekorde(g, v).tore, [s.id, tore, v], VEREINSLISTE); }
  setze(g.welt.spiele, [s.id, alle[0], sieger], WELTLISTE); if (alle[1]) setze(g.welt.tore, [s.id, alle[1], sieger], WELTLISTE); if (alle[2]) setze(g.welt.vorlagen, [s.id, alle[2], sieger], WELTLISTE);
  const titel = spielertitel(g, hist).filter(t => grosserTitel(w, t[1])).length; if (titel) setze(g.welt.titel, [s.id, titel, sieger], WELTLISTE);
}
function merkeTransfer(w: Welt, g: Geschichte, saison: number, x: Welt['wechsel'][number]) {
  if (!x.vollzogen || x.leihe || x.abloese <= 0 || !x.von) return;
  if (g.transfers.some(t => t[0] === x.spieler && t[3] === saison && t[2] === x.nach)) return;
  const i = g.transfers.findIndex(t => t[1] < x.abloese); g.transfers.splice(i < 0 ? g.transfers.length : i, 0, [x.spieler, x.abloese, x.nach, saison, x.von]); if (g.transfers.length > TRANSFERS) g.transfers.length = TRANSFERS;
  const n = vereinsrekorde(g, x.nach), a = vereinsrekorde(g, x.von); if (x.abloese > (n.kauf?.[1] ?? 0)) n.kauf = [x.spieler, x.abloese, x.von, saison]; if (x.abloese > (a.verkauf?.[1] ?? 0)) a.verkauf = [x.spieler, x.abloese, x.nach, saison];
  // Ein Spieler kann inzwischen weg sein. Sein Name steht im Wechsel.
  if (!w.spieler[x.spieler] && !g.leute[x.spieler]) g.leute[x.spieler] = [x.name, '', 'ZM'];
}

/* ---------- Spiele ---------- */
const abstand = (e?: Ergebnis) => e ? Math.abs(e[3] - e[4]) * 100 + e[3] + e[4] : -1, tore = (e?: Ergebnis) => e ? e[3] + e[4] : -1;
/** Alle Spiele der Saison: höchste Siege, Derbys, Sensationen und Serien */
function werteSpiele(w: Welt, g: Geschichte, stark: Map<string, number>) {
  const pokale = new Map((w.pokale ?? []).map(p => [pokalLiga(p.id), pokalschluessel(p.name)])), ligen = new Set(w.ligen.map(l => l.id)), u21 = new Set(w.ligen.filter(l => l.art === 'u21').map(l => l.id)), serie = new Map<string, number>(), neu: Geschichte['sensationen'] = [];
  for (const s of w.spiele) {
    if (!s.erg) continue; const e: Ergebnis = [w.saison, s.h, s.a, ...s.erg], d = s.erg[0] - s.erg[1], wo = pokale.get(s.liga) ?? (ligen.has(s.liga) ? s.liga : null);
    if (wo) { const r = wettbewerb(g, wo); if (d && abstand(e) > abstand(r.sieg)) r.sieg = e; if (tore(e) > tore(r.torreich)) r.torreich = e; }
    if (d && wo) { const [sieger, verlierer] = d > 0 ? [s.h, s.a] : [s.a, s.h], a = vereinsrekorde(g, sieger), b = vereinsrekorde(g, verlierer); if (abstand(e) > abstand(a.sieg)) a.sieg = e; if (abstand(e) > abstand(b.pleite)) b.pleite = e; }
    if (ligen.has(s.liga)) for (const [v, x] of [[s.h, d], [s.a, -d]] as const) {
      const n = x < 0 ? 0 : (serie.get(v) ?? 0) + 1; serie.set(v, n); const r = wettbewerb(g, s.liga); if (n > (r.serie?.[2] ?? 4)) r.serie = [w.saison, v, n];
    }
    if (istDerby(s.h, s.a) || rivalitaet(w, s.h, s.a) === 2) {
      const [a, b] = [s.h, s.a].sort(), x = g.derbys[`${a}/${b}`] ??= { b: [0, 0, 0, 0, 0, 0], letzte: [] }, um = s.h !== a, da = um ? -d : d;
      x.b[0]++; x.b[da > 0 ? 1 : da ? 3 : 2]++; x.b[4] += s.erg[um ? 1 : 0]; x.b[5] += s.erg[um ? 0 : 1]; if (d && abstand(e) > abstand(x.hoch)) x.hoch = e; x.letzte.unshift(e); if (x.letzte.length > 6) x.letzte.length = 6;
    }
    // Bei Hin- und Rückspielen zählt nur, wer nach diesem Spiel wirklich gewonnen hat, im Elfmeterschießen nur bei einem einzelnen Spiel.
    const einzeln = !s.paar || !/spiel$/.test(s.runde ?? '') || s.runde === 'Endspiel', aus = d || (s.elfer && einzeln ? s.elfer[0] - s.elfer[1] : 0); if (!wo || !aus || u21.has(s.liga)) continue;
    const [gut, schwach] = aus > 0 ? [s.a, s.h] : [s.h, s.a], vor = (stark.get(gut) ?? 0) - (stark.get(schwach) ?? 99) + (s.neutral ? 0 : aus > 0 ? -2.5 : 2.5) + Math.max(0, Math.abs(d) - 1);
    if (vor >= 8) neu.push([Math.round(vor * 10) / 10, wo, e, ...(!d ? [s.elfer!] as [[number, number]] : [] as unknown as [])]);
  }
  // Höchstens acht je Saison, damit nicht ein Jahr die ganze Liste füllt.
  g.sensationen = [...g.sensationen, ...neu.sort((a, b) => b[0] - a[0]).slice(0, 8)].sort((a, b) => b[0] - a[0]).slice(0, SENSATIONEN);
}

/* ---------- Trainer ---------- */
/** Nach jedem Spiel: Bilanz beider Trainer. Interimstrainer haben im Spiel keinen Namen und zählen nicht. */
export function trainerbilanz(w: Welt, s: Spiel) {
  const g = w.geschichte; if (!g || !s.erg) return; const d = s.erg[0] - s.erg[1] || (s.elfer && !s.vorteil && s.paar && !/spiel$/.test(s.runde ?? '') ? s.elfer[0] - s.elfer[1] : 0);
  for (const [id, x] of [[s.h, d], [s.a, -d]] as const) {
    const v = w.vereine[id]; if (!v?.trainer || v.trainer === INTERIM || v.liga === GAST) continue;
    const a: Trainerakte = g.trainer[v.trainer] ??= { st: [], titel: [] }; let t = a.st.find(y => !y.bis && y.verein === id); if (!t) a.st.push(t = { verein: id, von: w.datum, sp: 0, s: 0, u: 0, n: 0 });
    t.sp++; t[x > 0 ? 's' : x ? 'n' : 'u']++;
  }
  duell(w, s, d);
}
/** Schließt Stationen, die nicht mehr laufen, und erkennt Namensgleichheit */
function schliesseStationen(w: Welt, g: Geschichte) {
  for (const [name, a] of Object.entries(g.trainer)) { let offen = 0; for (const t of a.st) if (!t.bis) { if (w.vereine[t.verein]?.trainer !== name) t.bis = w.datum; else offen++; } if (offen > 1) a.mehrere = true; }
}
export const summe = (a: Trainerakte) => a.st.reduce((x, t) => ({ sp: x.sp + t.sp, s: x.s + t.s, u: x.u + t.u, n: x.n + t.n }), { sp: 0, s: 0, u: 0, n: 0 });

/* ---------- Saisonende ---------- */
/** Schreibt die abgelaufene Saison in die Geschichte. Läuft vor Auf- und Abstieg, solange Ligen, Spiele und Statistiken vollständig sind. */
export function schreibeSaison(w: Welt, tabellen: Record<string, TabellenZeile[]>) {
  const g = w.geschichte!, saison = w.saison; if (g.saisons.at(-1)?.saison === saison) return; schliesseStationen(w, g);
  const trainer = (v: string) => { const t = w.vereine[v]?.trainer; return t && t !== INTERIM ? t : undefined; }, sieg = (v: string): [string, string?] => { const t = trainer(v); return t ? [v, t] : [v]; };
  const vorher = { ...g.welt, transfer: g.transfers[0], reif: g.saisons.length >= 3 };
  const meisterVon = w.archiv.at(-1)?.meister ?? {}, s: Geschichtssaison = {
    saison, meister: Object.fromEntries(Object.entries(tabellen).flatMap(([l, t]) => t[0]?.sp ? [[l, sieg(meisterVon[l] ?? t[0].verein)]] : [])),
    pokale: (w.pokale ?? []).flatMap(p => p.sieger ? [[p.name, ...sieg(p.sieger)] as Geschichtssaison['pokale'][number]] : []),
  };
  g.saisons.push(s); trageTabellenEin(g, tabellen, saison, s.meister);
  for (const [l, [, t]] of Object.entries(s.meister)) if (t && g.trainer[t]) g.trainer[t].titel.push([saison, l]);
  for (const [p, , t] of s.pokale) if (t && g.trainer[t]) g.trainer[t].titel.push([saison, pokalschluessel(p)]);
  const brueche: Rekordbruch[] = [], reif = (l: string) => vorher.reif && g.saisons.filter(x => x.meister[l]).length > 3;
  for (const [l, t] of Object.entries(tabellen)) {
    const r = wettbewerb(g, l), sp = Math.max(...t.map(z => z.sp)), max = (f: (z: TabellenZeile) => number) => t.reduce((a, z) => f(z) > f(a) ? z : a, t[0]); if (!sp || !t[0]) continue; const p = max(z => z.punkte), q = max(z => -z.punkte), a = max(z => z.tore), b = max(z => -z.gegen);
    if (p.punkte > (r.punkte?.[2] ?? -1)) { if (r.punkte && reif(l)) brueche.push({ art: 'punkte', liga: l, verein: p.verein, wert: p.punkte, alt: r.punkte[2] }); r.punkte = [saison, p.verein, p.punkte, p.sp]; }
    if (q.punkte < (r.wenigste?.[2] ?? 999)) r.wenigste = [saison, q.verein, q.punkte, q.sp]; if (a.tore > (r.angriff?.[2] ?? -1)) r.angriff = [saison, a.verein, a.tore]; if (b.gegen < (r.abwehr?.[2] ?? 999)) r.abwehr = [saison, b.verein, b.gegen];
  }
  const stark = new Map(Object.values(w.vereine).map(v => [v.id, niveau(w, v.id)])); werteSpiele(w, g, stark);
  for (const x of w.wechsel) if (x.vollzogen && x.termin >= saisonStart(saison)) merkeTransfer(w, g, saison, x);
  if (vorher.transfer && vorher.reif && g.transfers[0] !== vorher.transfer) brueche.push({ art: 'transfer', verein: g.transfers[0][2], spieler: g.transfers[0][0], wert: g.transfers[0][1], alt: vorher.transfer[1] });
  const jahr: Jahr = new Map(), weltbeste = g.welt.tore[0]?.slice() as Bestwert | undefined;
  for (const x of Object.values(w.spieler)) {
    const e = saisoneintraege(x, saison); if (!e.length) continue; jahr.set(x.id, e); werteSpieler(w, g, x, [...x.hist, ...e], new Set());
    const je = new Map<string, [number, string]>(); for (const h of e) { const l = ligaIn(g, h.verein, saison); if (l && h.tore) je.set(l, [(je.get(l)?.[0] ?? 0) + h.tore, h.verein]); }
    for (const [l, [n, v]] of je) { const r = wettbewerb(g, l), top = r.jaeger[0]; if (top && n > top[1] && reif(l)) { const da = brueche.find(b => b.art === 'jaeger' && b.liga === l); if (da) Object.assign(da, { verein: v, spieler: x.id, wert: n }); else brueche.push({ art: 'jaeger', liga: l, verein: v, spieler: x.id, wert: n, alt: top[1] }); } setze(r.jaeger, [x.id, n, v, saison], LISTE); }
  }
  const spitze = g.welt.tore[0]; if (weltbeste && vorher.reif && spitze[0] !== weltbeste[0]) brueche.push({ art: 'weltjaeger', verein: spitze[2], spieler: spitze[0], wert: spitze[1], alt: weltbeste[1] });
  ehre(w, g, s, tabellen, jahr, stark, brueche); stelleWahlAuf(w, g, s, tabellen, jahr, stark); ruhmeshalle(w, g, null); raeumeAuf(w, g);
}
export type Jahr = Map<string, Hist[]>;
/** Ein neuer Rekord, der einen alten ablöst. Gemeldet wird erst, wenn die Geschichte mindestens drei Saisons alt ist. */
export interface Rekordbruch { art: 'punkte' | 'jaeger' | 'transfer' | 'weltjaeger'; liga?: string; verein: string; spieler?: string; wert: number; alt: number }

/** Namen für alle Spieler, die irgendwo stehen, und Grenzen für alles, was wächst */
function raeumeAuf(w: Welt, g: Geschichte) {
  const da = new Set<string>(), nimm = (l: { 0: string }[]) => { for (const x of l) da.add(x[0]); };
  for (const r of Object.values(g.wettbewerbe)) { nimm(r.jaeger); nimm(r.tore); nimm(r.spiele); nimm(r.vorlagen); }
  for (const r of Object.values(g.vereinsrekorde)) { nimm(r.tore); nimm(r.spiele); if (r.kauf) da.add(r.kauf[0]); if (r.verkauf) da.add(r.verkauf[0]); }
  nimm(g.welt.tore); nimm(g.welt.spiele); nimm(g.welt.vorlagen); nimm(g.welt.titel); nimm(g.transfers); nimm(g.wahl?.spieler ?? []); nimm(g.wahl?.talente ?? []); for (const id of Object.keys(g.laufbahnen)) da.add(id); for (const r of g.ruhm) if (r.art === 'spieler') da.add(r.id);
  for (const s of g.saisons) { nimm(s.ballon ?? []); nimm(s.weltfussballer ?? []); if (s.welttalent) da.add(s.welttalent); for (const e of Object.values(s.ehrungen ?? {})) for (const id of [e.s, e.n, e.j?.[0]]) if (id) da.add(id); for (const l of [...Object.values(s.elf ?? {}), ...Object.values(s.mannschaft ?? {})]) for (const id of l) da.add(id); }
  for (const id of da) { const s = w.spieler[id]; if (s) g.leute[id] = [s.name, s.nat, s.pos]; } for (const id of Object.keys(g.leute)) if (!da.has(id)) delete g.leute[id];
  // Trainer ohne Amt, ohne Titel und mit wenigen Spielen fallen nach fünf Jahren heraus.
  const gewaehlt = new Set(g.saisons.flatMap(s => [s.welttrainer, ...Object.values(s.ehrungen ?? {}).map(e => e.t)])), ruhm = new Set(g.ruhm.map(r => r.id)), grenze = `${w.saison - 5}`;
  for (const [name, a] of Object.entries(g.trainer)) if (!a.titel.length && name !== w.nutzer && !gewaehlt.has(name) && !ruhm.has(name) && a.st.every(t => t.bis && t.bis < grenze) && summe(a).sp < 150) delete g.trainer[name];
  const l = Object.entries(g.laufbahnen); if (l.length > LAUFBAHNEN) for (const [id] of l.filter(([id]) => !ruhm.has(id)).sort((a, b) => a[1].ruf + a[1].titel.length * 2 + a[1].ehrungen.length * 3 - b[1].ruf - b[1].titel.length * 2 - b[1].ehrungen.length * 3).slice(0, l.length - LAUFBAHNEN)) delete g.laufbahnen[id];
}

/* ---------- Unter dem Jahr ---------- */
/** Täglich: Am Monatsersten enden alte Trainerstationen, im Herbst und Winter finden die Wahlen statt. */
export function geschichtstag(w: Welt) { const g = w.geschichte; if (!g) return; if (w.datum.endsWith('-01')) schliesseStationen(w, g); waehle(w, g); }

/* ---------- Karriereende ---------- */
/** Auszeichnungen eines Spielers, die älteste zuerst. `liga` nennt die Kennung der Liga. */
export function ehrungenVon(g: Geschichte, id: string): { saison: number; was: 'spieler' | 'talent' | 'jaeger' | 'elf' | 'ballon' | 'weltfussballer' | 'welttalent'; liga?: string }[] {
  return g.saisons.flatMap(s => [
    ...Object.entries(s.ehrungen ?? {}).flatMap(([liga, e]) => [...(e.s === id ? [{ saison: s.saison, was: 'spieler' as const, liga }] : []), ...(e.n === id ? [{ saison: s.saison, was: 'talent' as const, liga }] : []), ...(e.j?.[0] === id ? [{ saison: s.saison, was: 'jaeger' as const, liga }] : [])]),
    ...Object.entries(s.elf ?? {}).flatMap(([liga, l]) => l.includes(id) ? [{ saison: s.saison, was: 'elf' as const, liga }] : []),
    ...(s.ballon?.[0]?.[0] === id ? [{ saison: s.saison, was: 'ballon' as const }] : []), ...(s.weltfussballer?.[0]?.[0] === id ? [{ saison: s.saison, was: 'weltfussballer' as const }] : []), ...(s.welttalent === id ? [{ saison: s.saison, was: 'welttalent' as const }] : []),
  ]);
}
/** Vor dem Abschied: Die Laufbahn bekannter Spieler und der Spieler des eigenen Vereins bleibt erhalten. */
export function merkeLaufbahn(w: Welt, s: Spieler) {
  const g = w.geschichte; if (!g || !s.hist.length) return; const st: [number, number, string, number, number, number][] = [];
  for (const h of s.hist) { const l = st.at(-1), sp = h.sp + (h.pokal?.sp ?? 0), t = h.tore + (h.pokal?.tore ?? 0), v = h.vor + (h.pokal?.vor ?? 0); if (l && l[2] === h.verein && l[1] >= h.saison - 1) { l[1] = h.saison; l[3] += sp; l[4] += t; l[5] += v; } else st.push([h.saison, h.saison, h.verein, sp, t, v]); }
  const titel = spielertitel(g, s.hist), ehrungen = ehrungenVon(g, s.id), ruf = Math.round(Math.max(staerke(s) + Math.min(8, Math.max(0, (+w.datum.slice(0, 4) - +s.geb.slice(0, 4)) - 30)) * 0.9, s.absturz?.vorher ?? 0)), mein = !!w.verein && st.some(x => x[2] === w.verein && x[3] >= 10);
  if (!mein && ruf < 80 && !ehrungen.length && !g.welt.tore.some(x => x[0] === s.id) && !g.welt.spiele.some(x => x[0] === s.id) && titel.filter(t => grosserTitel(w, t[1])).length < 4) return;
  g.leute[s.id] = [s.name, s.nat, s.pos]; g.laufbahnen[s.id] = { ruf, ende: w.datum, st, titel, ehrungen: ehrungen.map(e => [e.saison, e.liga ? `${e.was}/${e.liga}` : e.was]) }; ruhmeshalle(w, g, s);
}
