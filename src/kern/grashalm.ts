/**
 * Die Mitarbeiter von Grashalm Sport bei der Arbeit: Reporter mit Vereinsnachrichten, Kommentatoren und Experten vor, während und nach den Spielen.
 * Nachrichten und Analysen beruhen auf der Spielwelt. Die Stimmen im Live-Ticker verändern den Spielverlauf nicht.
 */
import { formationsname } from './formationen.ts';
import { kader } from './aufstellung.ts';
import { alter, plusTage, tageZwischen } from './datum.ts';
import { istDerby } from './derbys.ts';
import { niveau, vereinbarung, zeigeGeld } from './markt.ts';
import { widersprich } from './fehden.ts';
import { geschuetzt } from './schutz.ts';
import { faellig, fanname, poste, wuerfel } from './medien.ts';
import { landVon } from './medienhaeuser.ts';
import { neuer } from './meldungen.ts';
import { HUBERT, REPORTER, vereinsreporter, type Mitarbeiter } from './grashalmteam.ts';
import { ANALYSE, EXPERTEN, HITZIG, HOTFRAGE, HOTTAKES, STIMMEN, TICKER, VEREINSNEWS, VORSCHAU, type Tickerlage } from './grashalmtexte.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import { spieleAm, spieleVonVerein } from './spielbuch.ts';
import type { Beitrag, Ereignis, Reportage, Spiel, Spieler, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

type Felder = Partial<Record<'v' | 'g' | 'h' | 'a' | 'e' | 'x' | 's' | 't' | 'n', string | number>>;
const fuelle = (t: string, f: Felder) => t.replace(/\{(\w)\}/g, (_, k: keyof Felder) => String(f[k] ?? ''));
const dabei = (w: Welt, v: string) => !!w.vereine[v] && w.vereine[v].liga !== 'gast';
const melde = (w: Welt, z: Zufall, name: string, verein: string, text: string, o: { spieler?: string; wucht?: number; extra?: Partial<Beitrag> } = {}) => poste(w, z, { thema: 'meldung', art: 'presse', haus: 'grashalm', name, verein, s: o.spieler ? w.spieler[o.spieler] : undefined, text, mixThema: 'meldung', mix: ['fan', 'fan'], wucht: o.wucht, extra: o.extra });

/* ---------- Wer ein Spiel begleitet ---------- */
/** Spitzenspiel: Derby oder zwei der fünf stärksten Mannschaften der Liga */
function topspiel(w: Welt, s: Spiel) {
  if (istDerby(s.h, s.a)) return true; const l = w.ligen.find(l => l.id === s.liga); if (!l) return false;
  const oben = l.vereine.map(v => [v, niveau(w, v)] as const).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]); return oben.includes(s.h) && oben.includes(s.a);
}
const BESETZT = new WeakMap<Spiel, Reportage>();
/** Kommentar und Expertenrunde für ein Spiel, je nach Schwerpunkt der Mitarbeiter */
export function besetzung(w: Welt, s: Spiel): Reportage {
  if (s.reportage) return s.reportage; const da = BESETZT.get(s); if (da) return da;
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/grashalm/${s.id}`)), nation = !!w.nationen?.[s.h] && !!w.nationen[s.a], laender = nation ? [s.h, s.a] : [landVon(w, s.h), landVon(w, s.a)], hat = (...l: string[]) => laender.some(x => !!x && l.includes(x)), liga = w.ligen.find(l => l.id === s.liga), stufe = nation ? 1 : liga?.stufe ?? 1, bayern = s.h === 'bayern' || s.a === 'bayern';
  let kommentar: string, experte: string;
  if (hat('GER')) {
    if (stufe > 1) [kommentar, experte] = [z.aus(['Nils Nieselregen', 'Holger Hoppla', 'Kuno Keksdose', 'Egon Senfglas']), z.aus(['Anton Abakus', 'Veit Vesperbrot', 'Hubert Hitzkopf'])];
    else { const gross = nation || !liga || topspiel(w, s); kommentar = gross ? z.aus(['Bruno Paukenschlag', 'Bruno Paukenschlag', 'Sören Scherenschnitt']) : z.aus(['Nils Nieselregen', 'Nils Nieselregen', 'Nils Nieselregen', 'Bruno Paukenschlag', 'Sören Scherenschnitt', 'Egon Senfglas', 'Holger Hoppla', 'Kuno Keksdose']); experte = nation || (bayern && z.chance(0.65)) ? 'Gustav Gugelhupf' : hat('ITA') ? 'Frieda Fernrohr' : z.aus(['Hubert Hitzkopf', 'Hubert Hitzkopf', 'Anton Abakus', 'Anton Abakus', 'Veit Vesperbrot', 'Veit Vesperbrot', 'Gustav Gugelhupf', 'Frieda Fernrohr']); }
  } else if (hat('ENG') && stufe === 1) [kommentar, experte] = ['Jonte Querlatte', 'Piet Pudelmütze'];
  else if (hat('ESP', 'FRA') && stufe === 1) kommentar = experte = 'Kasimir Konfetti';
  else { kommentar = z.aus(['Holger Hoppla', 'Kuno Keksdose', 'Egon Senfglas']); experte = hat('ITA') ? 'Frieda Fernrohr' : nation ? 'Gustav Gugelhupf' : z.aus(['Holger Hoppla', 'Kuno Keksdose'].filter(n => n !== kommentar)); }
  const r = { kommentar, experte }; BESETZT.set(s, r); return r;
}

/* ---------- Stimmen im Live-Ticker ---------- */
/** So oft meldet sich jemand zu einem Ereignis. Tore, Anpfiff, Pause und Abpfiff bekommen immer eine Stimme. */
const OFT: Partial<Record<Ereignis['art'], number>> = { anstoss: 1, tor: 1, halbzeit: 1, ende: 1, rot: 1, elfmeter: 0.6, var: 0.6, verletzung: 0.6, chance: 0.4, nachspielzeit: 0.25, gelb: 0.15, elfer: 0.3 };
const EXPERTENSACHE: Ereignis['art'][] = ['halbzeit', 'rot', 'elfmeter'];
/** Ergänzt die Ereignisse ab Nummer `ab` um Stimmen. Gleiche Spiele ergeben immer gleiche Stimmen, auch nach dem Laden. */
export function kommentiere(w: Welt, s: Spiel, alle: Ereignis[], ab = 0): Ereignis[] {
  if (s.ohneReporter) return alle.slice(ab); if (ab >= alle.length) return []; const { kommentar, experte } = besetzung(w, s), namen = [s.h, s.a].map(v => vereinsName(w, v)), tore = [0, 0], zahl: Record<string, number> = {}, aus: Ereignis[] = [], start = (n: string) => Math.abs(streuwert(`${w.saat}/${w.saison}/${s.id}/${n}`));
  alle.forEach((e, i) => {
    let lage: Tickerlage = e.art as Tickerlage; const t = e.team ?? 0, davor = [...tore];
    if (e.art === 'tor') { tore[t]++; lage = davor[t] === davor[1 - t] ? 'fuehrung' : tore[t] === tore[1 - t] ? 'ausgleich' : tore[t] < tore[1 - t] ? 'anschluss' : 'ausbau'; }
    // Zur Pause spricht das Studio über die Mannschaft, die vorn liegt.
    let vorn: number = t; if (e.art === 'halbzeit') { lage = tore[0] === tore[1] ? 'pausegleich' : 'pausevorn'; vorn = tore[1] > tore[0] ? 1 : 0; }
    const oft = OFT[e.art] ?? 0, z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s.id}/stimme/${i}`)), spricht = !!oft && z.chance(oft), nr = (n: string) => zahl[n] = (zahl[n] ?? -1) + 1;
    // Gezählt wird auch vor `ab`, damit sich Texte im selben Spiel erst spät wiederholen.
    let stimme: Ereignis['stimme']; if (spricht) {
      const paar = kommentar === 'Jonte Querlatte' && e.art === 'tor', wer = EXPERTENSACHE.includes(e.art) || (paar && (tore[0] + tore[1]) % 2 === 0) ? experte : kommentar, eigen = STIMMEN[wer], sorte = e.art === 'tor' ? 'tor' : e.art === 'halbzeit' ? 'pause' : e.art === 'chance' ? 'chance' : ['anstoss', 'rot', 'elfmeter'].includes(e.art) ? e.art as 'anstoss' | 'rot' | 'elfmeter' : null, persoenlich = sorte && eigen?.[sorte], n = nr(sorte ?? e.art), p = persoenlich ?? [], k = !persoenlich ? null : wer === HUBERT ? p[(start(e.art) + n) % p.length] : (start(e.art) + n) % 2 === 0 && n < p.length * 2 ? p[Math.floor(n / 2) % p.length] : null, allgemein: readonly string[] = TICKER[lage];
      const text = k ?? allgemein[(start(lage) + nr(`allgemein/${lage}`)) % allgemein.length]; stimme = { name: wer, text: fuelle(text, { h: namen[0], a: namen[1], v: namen[vorn], g: namen[1 - vorn], s: e.spieler ? w.spieler[e.spieler]?.name : '', e: `${tore[0]}:${tore[1]}` }) };
    }
    if (i >= ab) aus.push(stimme ? { ...e, stimme } : e);
  });
  return aus;
}

/* ---------- Vor und nach dem Spiel ---------- */
function vorschau(w: Welt, z: Zufall, s: Spiel) {
  const { kommentar, experte } = besetzung(w, s), wer = z.chance(0.5) ? kommentar : experte, d = niveau(w, s.h) - niveau(w, s.a) + (s.neutral ? 0 : 2.5), derby = istDerby(s.h, s.a), fav = Math.abs(d) >= 5, f = { h: vereinsName(w, s.h), a: vereinsName(w, s.a), x: vereinsName(w, d > 0 ? s.h : s.a) };
  if (wer === HUBERT) return tippe(w, z, s, d);
  melde(w, z, wer, s.h === w.verein || s.a === w.verein ? w.verein : s.h, fuelle(neuer(w, z, derby ? VORSCHAU.derby : fav ? VORSCHAU.favorit : VORSCHAU.allgemein), f));
}
/** Kurze Analyse aus Ergebnis und Spielwerten */
export function analysiere(w: Welt, s: Spiel): { name: string; text: string } {
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/analyse/${s.id}`)), { experte: name } = besetzung(w, s), [x, y] = s.erg!, elfer = s.elfer && x === y, sieger = (elfer ? s.elfer![0] > s.elfer![1] : x >= y) ? 0 : 1, v = [s.h, s.a], f = { v: vereinsName(w, v[sieger]), g: vereinsName(w, v[1 - sieger]), e: `${s.erg![sieger]}:${s.erg![1 - sieger]}` }, p = s.werte, xg = p ? p[sieger].xg - p[1 - sieger].xg : 0;
  const lage: keyof typeof ANALYSE = elfer ? 'elfer' : x === y ? 'remis' : p && xg < -0.4 ? 'glueck' : Math.abs(x - y) >= 3 && (!p || xg > 0.8) ? 'klar' : p && xg > 0.6 ? 'verdient' : Math.abs(x - y) >= 2 ? 'normal' : 'eng', saetze: string[] = [z.aus<string>(ANALYSE[lage])];
  if (p) { const ball = p[0].besitz + p[1].besitz || 1, mehr = p[0].besitz >= p[1].besitz ? 0 : 1, anteil = Math.round(p[mehr].besitz / ball * 100); saetze.push(z.chance(0.5) && anteil >= 54 ? `${vereinsName(w, v[mehr])} hatte ${anteil} Prozent Ballbesitz.` : `Schüsse aufs Tor: ${p[0].aufsTor} für ${vereinsName(w, s.h)}, ${p[1].aufsTor} für ${vereinsName(w, s.a)}.`); }
  const eigen = STIMMEN[name]?.analyse; if (eigen && z.chance(name === HUBERT ? 1 : 0.7)) saetze.push(z.aus(eigen)); return { name, text: fuelle(saetze.join(' '), f) };
}
/** Hält nach einem Spiel des Nutzers fest, wer es begleitet hat, samt Stimmen und Analyse. */
export function begleite(w: Welt, s: Spiel) { if (!s.ereignisse) return; s.ereignisse = kommentiere(w, s, s.ereignisse); s.reportage = { ...besetzung(w, s), analyse: analysiere(w, s) }; }
/** Die Analyse des eigenen Spiels erscheint auch auf Meckerecke. */
export function analysebeitrag(w: Welt, s: Spiel) { const a = s.reportage?.analyse; if (a && w.medien && w.verein) melde(w, wuerfel(w, `analyse/${s.id}`), a.name, w.verein, a.text, { wucht: 1.2 }); }

/* ---------- Nachrichten der Reporter ---------- */
/** Ein Reporter für ein Thema: Wer den Verein des Nutzers begleitet, kommt häufiger dran. */
export function waehleReporter(w: Welt, z: Zufall): Mitarbeiter { const heim = meineLiga(w).land === 'GER'; return z.gewichtet(REPORTER, m => !m.vereine ? 3 : !m.vereine.some(v => dabei(w, v)) ? 0 : m.vereine.includes(w.verein) ? 4 : heim ? 1 : 0.25); }
function vereinsnews(w: Welt, z: Zufall) {
  const m = waehleReporter(w, z), nah = (m.vereine ?? []).filter(v => dabei(w, v)), v = nah.includes(w.verein) ? w.verein : nah.length ? z.aus(nah) : w.verein && !vereinsreporter(w.verein).length && z.chance(0.5) ? w.verein : z.aus(meineLiga(w).vereine), name = vereinsName(w, v), k = kader(w, v), n = niveau(w, v), wahl: [number, () => void][] = [];
  const bringe = (texte: readonly string[], f: Felder, spieler?: string, verein = v) => melde(w, z, m.name, verein, fuelle(neuer(w, z, texte), { v: name, ...f }), { spieler });
  const lang = k.filter(s => s.verletzt && tageZwischen(w.datum, s.verletzt.bis) > 14 && staerke(s) >= n - 4); if (lang.length) wahl.push([2, () => { const s = z.aus(lang); if (faellig(w, `reporter/ausfall/${s.id}`, 25)) bringe(VEREINSNEWS.ausfall, { s: s.name, x: s.verletzt!.art }, s.id); }]);
  const spiel = spieleVonVerein(w, v).find(s => !s.erg && s.datum >= w.datum); if (spiel && tageZwischen(w.datum, spiel.datum) <= 3) wahl.push([3, () => { if (!faellig(w, `reporter/spiel/${v}`, 5)) return; const aus = k.filter(s => s.verletzt && s.verletzt.bis > spiel.datum), g = vereinsName(w, spiel.h === v ? spiel.a : spiel.h); bringe(aus.length ? VEREINSNEWS.spielaus : VEREINSNEWS.spielvoll, { g, x: `${aus.slice(0, 4).map(s => s.name).join(', ')}${aus.length > 4 ? ` und ${aus.length - 4} weitere` : ''}` }); }]);
  const ende = k.filter(s => !s.leiheVon && staerke(s) >= n - 2 && tageZwischen(w.datum, s.vertragBis) < 330 && !vereinbarung(w, s.id)); if (ende.length && w.datum.slice(5) > '07-31') wahl.push([1.2, () => { const s = z.aus(ende); if (faellig(w, `reporter/vertrag/${s.id}`, 90)) bringe(VEREINSNEWS.vertrag, { s: s.name }, s.id); }]);
  const fix = w.wechsel.filter(x => x.von && w.spieler[x.spieler] && tageZwischen(x.vereinbart, w.datum) <= 4 && (nah.length ? x.nach === v || x.von === v : x.nach === w.verein || x.von === w.verein || x.abloese >= 15e6) && !w.medien!.zuletzt[`reporter/fix/${x.id}`]); if (fix.length) wahl.push([6, () => { const x = z.aus(fix); faellig(w, `reporter/fix/${x.id}`, 90); bringe(VEREINSNEWS.fix, { s: x.name, v: vereinsName(w, x.von!), g: vereinsName(w, x.nach), x: x.leihe ? 'auf Leihbasis' : x.abloese ? `für ${zeigeGeld(x.abloese)}` : 'ablösefrei' }, x.spieler, nah.length ? v : x.nach); }]);
  const liga = w.ligen.find(l => l.id === w.vereine[v].liga); if (liga) { const t = ligatabelle(liga, w.spiele), i = t.findIndex(x => x.verein === v); if (t[i]?.sp >= 4) wahl.push([0.8, () => { if (faellig(w, `reporter/lage/${v}`, 28)) bringe(VEREINSNEWS.lage, { n: t[i].sp, x: i + 1 }); }]); }
  const form = k.filter(s => s.form > 3 && s.stat.sp >= 3); if (form.length) wahl.push([1.2, () => { const s = z.aus(form); if (faellig(w, `reporter/form/${s.id}`, 30)) bringe(VEREINSNEWS.form, { s: s.name }, s.id); }]);
  wahl.push([0.7, () => { if (faellig(w, `reporter/alltag/${m.name}`, 12)) bringe(VEREINSNEWS.alltag, {}); }]); z.gewichtet(wahl, x => x[0])[1]();
}

/* ---------- Steile Thesen von Hubert Hitzkopf ---------- */
type These = keyof typeof HOTTAKES;
function behaupte(w: Welt, z: Zufall, art: These, verein: string, f: Felder, o: { spieler?: string; extra?: Partial<Beitrag> } = {}) {
  const b = melde(w, z, HUBERT, verein, fuelle(neuer(w, z, HOTTAKES[art]), f), { spieler: o.spieler, wucht: 2, extra: o.extra }), echo = [...HITZIG]; b.kommentare = [];
  for (let i = z.zahl(3, 5); i--;) b.kommentare.push({ name: fanname(z), art: 'fan', text: echo.splice(z.zahl(0, echo.length - 1), 1)[0] }); return b;
}
/** Vor einem Spiel tippt er auf den Außenseiter. Am Tag danach meldet er sich wieder, egal wie es ausging. */
function tippe(w: Welt, z: Zufall, s: Spiel, d: number) { const v = d > 0 ? s.a : s.h, g = d > 0 ? s.h : s.a, b = behaupte(w, z, 'tipp', s.h === w.verein || s.a === w.verein ? w.verein : v, { v: vereinsName(w, v), g: vereinsName(w, g) }); w.medien!.tipp = { spiel: s.id, verein: v, beitrag: b.id }; }
function rueckblick(w: Welt, z: Zufall) {
  const m = w.medien!, t = m.tipp; if (!t) return; const s = w.spiele.find(s => s.id === t.spiel); if (s && !s.erg) return; delete m.tipp; if (!s || !w.vereine[t.verein]) return;
  const tore = s.erg![0] - s.erg![1] || (s.elfer ? s.elfer[0] - s.elfer[1] : 0), recht = tore !== 0 && (tore > 0 ? s.h : s.a) === t.verein, alt = m.beitraege.find(b => b.id === t.beitrag); behaupte(w, z, recht ? 'recht' : 'falsch', t.verein, { v: vereinsName(w, t.verein) }, { extra: alt && { zitat: { id: alt.id, name: alt.name, text: alt.text } } });
}
/** Eine These zur Lage der Liga. Sie widerspricht meistens dem, was gerade alle denken. */
export function hottake(w: Welt, z: Zufall) {
  const l = meineLiga(w), t = ligatabelle(l, w.spiele), name = (v: string) => vereinsName(w, v), wahl: [number, () => [Beitrag, string?] | void][] = [], sag = (art: These, v: string, f: Felder, spieler?: string): [Beitrag, string] => [behaupte(w, z, art, v, { v: name(v), ...f }, { spieler }), v], nah = () => w.verein && z.chance(0.25) ? w.verein : z.aus(l.vereine), k = (v: string) => kader(w, v).filter(s => !s.leiheAn && !s.verletzt), frei = (s: Spieler) => !geschuetzt(w, s);
  if (t[0].sp >= 4 && t[0].sp < (l.vereine.length - 1) * 2 - 3) wahl.push([1.5, () => { if (faellig(w, 'hottake/spitze', 30)) return sag('spitze', t[0].verein, {}); }], [1.2, () => { if (faellig(w, 'hottake/keller', 30)) return sag('keller', t.at(-1)!.verein, {}); }]);
  wahl.push([2, () => { const s = l.vereine.flatMap(k).filter(s => s.form > 3 && s.stat.sp >= 4 && frei(s)); if (!s.length) return; const x = z.gewichtet(s, s => 1.1 ** (staerke(s) - 70) * (s.verein === w.verein ? 3 : 1)); if (faellig(w, `hottake/star/${x.id}`, 90)) return sag('star', x.verein!, { s: x.name }, x.id); }]);
  wahl.push([1.2, () => { const v = nah(), s = k(v).filter(s => alter(s.geb, w.datum) <= 21 && s.pot >= niveau(w, v)); if (!s.length) return; const x = z.aus(s); if (faellig(w, `hottake/talent/${x.id}`, 120)) return sag('talent', v, { s: x.name }, x.id); }]);
  wahl.push([1.3, () => { const e = k(nah()).filter(frei); if (!e.length) return; const a = z.aus(e), s = l.vereine.filter(v => v !== a.verein).flatMap(k).filter(s => s.pos === a.pos && frei(s) && staerke(s) > staerke(a) && staerke(s) - staerke(a) < 5); if (!s.length) return; const b = z.aus(s); if (faellig(w, `hottake/duell/${a.id}`, 120)) return sag('duell', a.verein!, { s: a.name, t: b.name }, a.id); }]);
  const teuer = w.wechsel.filter(x => x.abloese >= 5e6 && !x.leihe && w.spieler[x.spieler] && frei(w.spieler[x.spieler]) && tageZwischen(x.vereinbart, w.datum) <= 14 && (x.nach === w.verein || w.vereine[x.nach].liga === l.id || x.abloese >= 50e6)); if (teuer.length) wahl.push([2.5, () => { const x = z.gewichtet(teuer, x => x.abloese / 1e6); if (faellig(w, `hottake/teuer/${x.id}`, 60)) return sag('teuer', x.nach, { s: x.name, x: zeigeGeld(x.abloese) }, x.spieler); }]);
  wahl.push([1.2, () => { const v = nah(); if (faellig(w, `hottake/taktik/${v}`, 60)) return sag('taktik', v, { x: formationsname(w.vereine[v].taktik.formation) }); }], [1, () => { if (faellig(w, 'hottake/allgemein', 10)) return [behaupte(w, z, 'allgemein', w.verein, {})]; }]);
  while (wahl.length) {
    const x = z.gewichtet(wahl, x => x[0]), r = x[1](); wahl.splice(wahl.indexOf(x), 1); if (!r) continue; const [b, v] = r;
    if (z.chance(0.3)) { const ja = z.zahl(18, 38), nein = z.zahl(25, 45); b.umfrage = { frage: 'Hat Hubert recht?', optionen: [...HOTFRAGE], stimmen: [ja, nein, 100 - ja - nein] }; }
    if (z.chance(0.1)) widersprich(w, z, b.id, v); return;
  }
}

/* ---------- Experten und Kommentatoren ohne aktuelles Spiel ---------- */
function expertentag(w: Welt, z: Zufall) {
  const l = meineLiga(w), t = ligatabelle(l, w.spiele), de = l.land === 'GER', runde = de ? ['Veit Vesperbrot', 'Anton Abakus', 'Gustav Gugelhupf', 'Frieda Fernrohr'] : l.land === 'ENG' ? ['Jonte Querlatte', 'Piet Pudelmütze'] : ['ESP', 'FRA'].includes(l.land) ? ['Kasimir Konfetti'] : l.land === 'ITA' ? ['Frieda Fernrohr'] : ['Holger Hoppla', 'Kuno Keksdose'], wahl: [number, () => void][] = [];
  const bringe = (wer: string, texte: readonly string[], f: Felder, verein: string, spieler?: string) => melde(w, z, wer, verein, fuelle(neuer(w, z, texte), f), { spieler });
  if (t[0].sp >= 5) wahl.push([3, () => { const rang = l.vereine.map(v => [v, niveau(w, v)] as const).sort((a, b) => b[1] - a[1]).map(x => x[0]), i = z.zahl(0, t.length - 1), v = t[i].verein, d = rang.indexOf(v) - i; if (faellig(w, `experte/verein/${v}`, 40)) bringe(de ? z.aus(['Veit Vesperbrot', 'Veit Vesperbrot', 'Anton Abakus']) : z.aus(runde), d >= 4 ? EXPERTEN.ueber : d <= -4 ? EXPERTEN.unter : EXPERTEN.plan, { v: vereinsName(w, v), n: i + 1 }, v); }]);
  wahl.push([1.5, () => { const v = z.aus(l.vereine); if (faellig(w, `experte/taktik/${v}`, 60)) bringe(z.aus(runde.filter(n => n !== HUBERT)), EXPERTEN.taktik, { v: vereinsName(w, v), x: formationsname(w.vereine[v].taktik.formation) }, v); }]);
  const neu = w.wechsel.filter(x => !x.leihe && x.von && w.spieler[x.spieler]?.verein === x.nach && tageZwischen(x.termin, w.datum) >= 0 && tageZwischen(x.termin, w.datum) < 40 && w.vereine[x.nach].liga === l.id); if (neu.length) wahl.push([1.5, () => { const x = z.gewichtet(neu, x => 1 + x.abloese / 1e6); if (faellig(w, `experte/transfer/${x.id}`, 90)) bringe(de ? 'Gustav Gugelhupf' : z.aus(runde), EXPERTEN.transfer, { s: x.name, v: vereinsName(w, x.nach), x: x.abloese ? `für ${zeigeGeld(x.abloese)}` : 'ablösefrei' }, x.nach, x.spieler); }]);
  if (de) wahl.push([1.5, () => { const s = w.ligen.filter(x => x.stufe === 1 && !x.art).flatMap(x => x.vereine).flatMap(v => kader(w, v)).filter(s => s.nat === 'GER' && !s.verletzt && !s.leiheAn && s.form > 1).map(s => [s, staerke(s)] as const).sort((a, b) => b[1] - a[1]).slice(0, 20); if (!s.length) return; const x = z.aus(s)[0]; if (faellig(w, 'experte/nation', 12) && faellig(w, `experte/nation/${x.id}`, 80)) bringe('Gustav Gugelhupf', EXPERTEN.nation, { s: x.name, v: vereinsName(w, x.verein!) }, x.verein!, x.id); }]);
  wahl.push([0.8, () => { if (faellig(w, 'experte/unterhaltung', 9)) bringe('Egon Senfglas', EXPERTEN.unterhaltung, {}, w.verein); }], [0.8, () => { if (faellig(w, 'experte/alltag', 9)) bringe(z.aus(de ? ['Bruno Paukenschlag', 'Sören Scherenschnitt', 'Nils Nieselregen', 'Holger Hoppla', 'Kuno Keksdose'] : runde), EXPERTEN.alltag, {}, w.verein); }]); z.gewichtet(wahl, x => x[0])[1]();
}
export function grashalmtag(w: Welt) {
  const z = wuerfel(w, 'grashalm'), l = meineLiga(w), eigen = (s: Spiel) => !!w.verein && (s.h === w.verein || s.a === w.verein), heute = spieleAm(w, w.datum).filter(s => !s.erg), meins = heute.find(eigen), gestern = plusTage(w.datum, -1);
  if (meins) { if (z.chance(0.8)) vorschau(w, z, meins); } else { const top = heute.filter(s => s.liga === l.id && topspiel(w, s)); if (top.length && z.chance(0.5)) vorschau(w, z, z.aus(top)); }
  const fertig = spieleAm(w, gestern).filter(s => s.erg && s.liga === l.id && !eigen(s)); if (fertig.length && z.chance(0.5)) { const s = z.gewichtet(fertig, s => topspiel(w, s) ? 4 : 1), a = analysiere(w, s); melde(w, z, a.name, s.erg![0] >= s.erg![1] ? s.h : s.a, a.text); }
  if (z.chance(l.land === 'GER' ? 0.5 : 0.3)) vereinsnews(w, z); if (z.chance(0.22)) expertentag(w, z);
  // Hubert Hitzkopf hat zu allem eine Meinung, in Deutschland fast jeden dritten Tag.
  rueckblick(w, z); if (z.chance(l.land === 'GER' ? 0.3 : 0.08)) hottake(w, z);
}
