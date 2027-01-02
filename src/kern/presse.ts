/**
 * Pressekonferenzen vor und nach den eigenen Spielen. Sie sind freiwillig: Das Angebot ergibt sich aus dem Spielplan, erst wer hingeht, legt eine an.
 * Die Fragen folgen aus der Lage: Gegner, Serie, Verletzte, Gerüchte, Spielverlauf. Im Amt über dem Trainer sitzt der Trainer mit auf dem Podium.
 */
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen } from './datum.ts';
import { istDerby } from './derbys.ts';
import { niveau } from './markt.ts';
import { ausgang, eigeneSpiele, poste, serie, wuerfel } from './medien.ts';
import { kontoname, reporter, sprecher } from './medienhaeuser.ts';
import { lege, ueblich } from './netzbasis.ts';
import { GAST } from './pokal.ts';
import { FRAGEBOGEN, PK_BEGINN, PK_ENDE, PK_ERSATZ, PK_GEGNER, PK_NACHBAR, PK_ZEILE, type Fragevorlage, type Lage } from './pressetexte.ts';
import { coacht } from './trainerteam.ts';
import { mitarbeiter } from './grashalmteam.ts';
import { geschuetzt } from './schutz.ts';
import { alsFrage, ergaenzeShows, frageIch, fuelle, ichGast, kurzzitat, offeneFrage, satz, wirke, type Bau, type Felder } from './shows.ts';
import { ligatabelle } from './tabelle.ts';
import type { Sendung, Showgast, Spiel, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import type { Zufall } from './zufall.ts';

const MERKE = 8, JE_RUNDE = 3, WIRKUNG = 0.5;
const gegnerVon = (w: Welt, s: Spiel) => s.h === w.verein ? s.a : s.h;
const ligaspiel = (w: Welt, s: Spiel) => s.liga === meineLiga(w).id;
/** Zu welchem Spiel gerade eine Pressekonferenz ansteht: am Tag davor und am Spieltag, danach bis zum folgenden Tag */
/** Wer unter einem Cheftrainer arbeitet, überlässt ihm das Podium. Als Interimstrainer sitzt der Nutzer selbst dort. */
export const aufPodium = (w: Welt) => !!w.verein && (coacht(w) || w.modus === 'sportdirektor');
export function pressetermin(w: Welt): { spiel: Spiel; wann: 'vor' | 'nach' } | null {
  if (!aufPodium(w)) return null; const da = new Set((w.medien?.shows?.presse ?? []).map(p => `${p.spiel}/${p.wann}`)), nach = eigeneSpiele(w).at(-1), vor = w.spiele.find(s => !s.erg && (s.h === w.verein || s.a === w.verein));
  if (nach && tageZwischen(nach.datum, w.datum) <= 1 && !da.has(`${nach.id}/nach`)) return { spiel: nach, wann: 'nach' };
  return vor && tageZwischen(w.datum, vor.datum) <= 1 && !da.has(`${vor.id}/vor`) ? { spiel: vor, wann: 'vor' } : null;
}
type Fall = [Lage, Felder?];
function vorher(w: Welt, z: Zufall, s: Spiel): Fall[] {
  const g = gegnerVon(w, s), l: Fall[] = [], k = kader(w, w.verein).filter(x => !geschuetzt(w, x)), se = serie(w), t = ligatabelle(meineLiga(w), w.spiele), platz = t.findIndex(x => x.verein === w.verein) + 1, dort = t.findIndex(x => x.verein === g) + 1, sp = t[platz - 1]?.sp ?? 0, d = niveau(w, w.verein) - niveau(w, g) + (s.neutral ? 0 : s.h === w.verein ? 2.5 : -2.5);
  if (istDerby(w.verein, g)) l.push(['derby']); if (!ligaspiel(w, s) && w.vereine[g].liga !== GAST || s.runde) l.push(['pokal']); if (ligaspiel(w, s) && !eigeneSpiele(w).some(x => ligaspiel(w, x))) l.push(['auftakt']);
  if (se.sieglos >= 3) l.push(['krise', { n: se.sieglos }]); if (se.siege >= 3) l.push(['lauf', { n: se.siege }]);
  if (ligaspiel(w, s) && sp >= 6) { if (platz <= 3 && dort <= 3) l.push(['spitzenspiel']); else if (platz > 1 && platz <= 5) l.push(['verfolger', { n: platz }]); if (platz > t.length - 4) l.push(['keller', { n: platz }]); }
  const wort = w.medien!.beitraege.find(b => b.art === 'trainer' && b.verein === g && b.motive?.[0] === 'presse' && tageZwischen(b.datum, w.datum) <= 2); if (wort) l.push(['gegnerwort', { t: w.vereine[g].trainer, x: wort.text }]);
  const weg = k.filter(x => x.verletzt && x.stat.sp >= 3).sort((a, b) => b.stat.sp - a.stat.sp)[0], heiss = k.filter(x => x.form > 5 && !x.verletzt).sort((a, b) => b.form - a.form)[0], kalt = k.filter(x => x.form < -4 && x.stat.sp >= 4 && !x.verletzt)[0]; if (weg) l.push(['verletzt', { s: weg.name }]); if (heiss) l.push(['inform', { s: heiss.name }]); if (kalt) l.push(['formtief', { s: kalt.name }]);
  const ger = (w.medien!.geruechte ?? []).find(x => !x.ausgang && x.spieler && w.spieler[x.spieler]?.verein === w.verein && !geschuetzt(w, w.spieler[x.spieler])); if (ger) l.push(['geruecht', { s: w.spieler[ger.spieler!].name }]);
  if (d > 6) l.push(['favorit']); else if (d < -6) l.push(['aussenseiter']); return l;
}
const mal = (n: number) => ['', 'einmal', 'doppelt', 'dreifach'][n] ?? `${n}-mal`;
function nachher(w: Welt, s: Spiel): Fall[] {
  const g = gegnerVon(w, s), heim = s.h === w.verein, d = ausgang(w, s), hoch = Math.abs(s.erg![0] - s.erg![1]) >= 3, derby = istDerby(w.verein, g), l: Fall[] = [], tore = new Map<string, number>(), ich = heim ? 0 : 1;
  for (const e of s.ereignisse ?? []) if (e.art === 'tor' && e.spieler && w.spieler[e.spieler]?.verein === w.verein) tore.set(e.spieler, (tore.get(e.spieler) ?? 0) + 1);
  if (derby && d) l.push([d > 0 ? 'derbysieg' : 'derbyniederlage']); l.push([d > 0 ? hoch ? 'hochsieg' : 'sieg' : d === 0 ? 'remis' : hoch ? 'klatsche' : 'niederlage']); if (s.elfer) l.push(['elfmeter']); if (d < 0 && s.runde && !ligaspiel(w, s)) l.push(['pokalaus']);
  const held = [...tore].sort((a, b) => b[1] - a[1])[0], rot = (s.ereignisse ?? []).find(e => e.art === 'rot' && e.spieler && w.spieler[e.spieler]?.verein === w.verein); if (held && held[1] >= 2 && !geschuetzt(w, w.spieler[held[0]])) l.push(['held', { s: w.spieler[held[0]].name, n: mal(held[1]) }]); if (rot && !geschuetzt(w, w.spieler[rot.spieler!])) l.push(['rot', { s: w.spieler[rot.spieler!].name }]);
  const letztes = (s.ereignisse ?? []).filter(e => e.art === 'tor').at(-1); if (letztes && !s.elfer && Math.abs(s.erg![0] - s.erg![1]) === 1 && parseInt(letztes.min) >= 86 && (letztes.team === ich) === d > 0) l.push(['spaet']);
  if (s.erg![1 - ich] === 0 && d > 0) l.push(['zunull']); return l;
}
/** Beginnt die Pressekonferenz, die gerade ansteht. */
export function haltePresse(w: Welt): number {
  const an = pressetermin(w); if (!an) throw new Error('Zurzeit ist keine Pressekonferenz angesetzt.'); const sh = ergaenzeShows(w), { spiel, wann } = an, z = wuerfel(w, `pk/${spiel.id}/${wann}`), g = gegnerVon(w, spiel), t = sprecher(w, g), eigen = sprecher(w, w.verein), name = vereinsName(w, w.verein), e = spiel.erg ? spiel.h === w.verein ? spiel.erg : [spiel.erg[1], spiel.erg[0]] : null;
  const f: Felder = { v: name, g: vereinsName(w, g), t: t ?? 'der Trainer', c: eigen ?? 'der Trainer', ...(e && { e: `${e[0]}:${e[1]}` }) }, gaeste: Showgast[] = [{ art: 'funktionaer', name: 'Pressestelle', rolle: name, verein: w.verein }, ichGast(w)];
  if (w.modus === 'sportdirektor' && eigen) gaeste.push({ art: 'trainer', name: eigen, rolle: `Trainer ${name}`, verein: w.verein }); else if (wann === 'nach' && t) gaeste.push({ art: 'trainer', name: t, rolle: `Trainer ${vereinsName(w, g)}`, verein: g });
  const s: Sendung = { id: w.medien!.nr++, art: 'presse', nr: 0, datum: w.datum, titel: `${wann === 'vor' ? 'Vor' : 'Nach'} dem Spiel gegen ${vereinsName(w, g)}`, gaeste, zeilen: [], kapitel: [{ titel: 'Pressekonferenz', ab: 0 }], zuschauer: 0, verein: w.verein, spiel: spiel.id, wann, offen: true }, b: Bau = { sh, z, s }, podium = gaeste.length;
  s.zeilen.push({ wer: 0, text: fuelle(satz(sh, z, PK_BEGINN[wann]), f) });
  if (wann === 'nach' && gaeste[2]?.verein === g) { const d = ausgang(w, spiel); s.zeilen.push({ wer: 2, text: fuelle(satz(sh, z, PK_NACHBAR[d > 0 ? 'niederlage' : d < 0 ? 'sieg' : 'remis']), f) }); }
  // Zuerst die Fragen zur Lage, der Rest sind allgemeine. Keine Vorlage kommt doppelt vor.
  const passt = (v: Fragevorlage) => (!v.nur || v.nur === w.modus) && (eigen || !v.frage.includes('{c}')), faelle = wann === 'vor' ? vorher(w, z, spiel) : nachher(w, spiel), wahl: [Fragevorlage, Felder][] = []; if (wann === 'vor') faelle.sort(() => z.next() - 0.5);
  const dazu = (l: readonly Fragevorlage[], x: Felder = {}) => { const frei = l.filter(v => passt(v) && !wahl.some(y => y[0] === v)); if (frei.length) wahl.push([satz(sh, z, frei, v => v.frage), x]); }; for (const [lage, x] of faelle.slice(0, wann === 'vor' ? 2 : JE_RUNDE)) dazu(FRAGEBOGEN[lage], x); while (wahl.length < JE_RUNDE) dazu(FRAGEBOGEN[wann === 'vor' ? 'allgemein' : 'danach']);
  for (const [v, x] of wahl) { const [n, h] = reporter(w, z).split(', '); let wer = gaeste.findIndex((y, i) => i >= podium && y.name === n); if (wer < 0) wer = gaeste.push({ art: 'presse', name: n, rolle: h ?? (mitarbeiter(n) ? 'Grashalm Sport' : 'Presse') }) - 1; frageIch(b, alsFrage(v, { ...f, ...x }), wer); }
  s.zeilen.push({ wer: 0, text: satz(sh, z, PK_ENDE) }); sh.presse.unshift(s); if (sh.presse.length > MERKE) sh.presse.length = MERKE; return s.id;
}
export function antwortePresse(w: Welt, id: number, nr: number) {
  const s = w.medien!.shows?.presse.find(x => x.id === id), k = s ? offeneFrage(s) : -1, q = s?.fragen?.[k]; if (!s || !q) throw new Error('Diese Pressekonferenz ist schon vorbei.'); if (!q.antworten[nr]) throw new Error('Diese Antwort gibt es nicht.');
  q.gewaehlt = nr; wirke(w, q.wirkung[nr], WIRKUNG); if (offeneFrage(s) < 0) schliesse(w, s);
}
/** Die schärfste Antwort wird zur Schlagzeile und zum Ausschnitt in den Netzwerken. */
function schliesse(w: Welt, s: Sendung) {
  delete s.offen; const q = [...s.fragen!].filter(x => (x.gewaehlt ?? -1) >= 0).sort((a, b) => b.gewaehlt! - a.gewaehlt!)[0]; if (!q || !w.verein || s.verein !== w.verein) return;
  const z = wuerfel(w, `pkecho/${s.id}`), f: Felder = { a: w.nutzer, v: vereinsName(w, w.verein), q: kurzzitat(q.antworten[q.gewaehlt!]) }, extra = { sendung: s.id, platz: 1 }, haus = z.aus(['grashalm', 'kreidestrich', 'krawall'] as const), summe = q.wirkung[q.gewaehlt!][0];
  poste(w, z, { thema: 'presse', art: 'presse', haus, text: fuelle(z.aus(PK_ZEILE[q.gewaehlt!]), f), mixThema: summe >= 0.3 ? 'gut' : 'meldung', mix: ['fan', 'fan'], extra });
  const netz = z.aus(['zappelfilm', 'linsensalat'] as const); lege(w, z, { netz, name: kontoname(w, 'grashalm'), art: 'presse', verein: w.verein, text: fuelle('{a} auf der Pressekonferenz: „{q}“', f), motive: ['presse'], laune: summe >= 0.3 ? 'gut' : 'neutral', likes: ueblich(w, `v/${w.verein}`, netz) * 0.6, ...extra });
}
/** Täglich: Offene Runden enden, der nächste Gegner spricht, und wer nicht kommt, wird vertreten. */
export function pressetag(w: Welt) {
  const sh = ergaenzeShows(w); for (const s of sh.presse) if (s.offen && s.datum < w.datum) { for (const q of s.fragen!) q.gewaehlt ??= -1; schliesse(w, s); } if (!w.verein) return;
  const morgen = plusTage(w.datum, 1), gestern = plusTage(w.datum, -1), z = wuerfel(w, 'pressetag'), clip = (name: string, verein: string, text: string) => { const netz = z.aus(['zappelfilm', 'linsensalat'] as const); lege(w, z, { netz, name, art: 'trainer', verein, text, motive: ['presse'], laune: 'neutral', likes: ueblich(w, `v/${verein}`, netz) * 0.4 }); };
  const vor = w.spiele.find(s => !s.erg && s.datum === morgen && (s.h === w.verein || s.a === w.verein)), g = vor && gegnerVon(w, vor), t = g && sprecher(w, g); if (t && z.chance(0.45)) clip(`${t}, Trainer ${vereinsName(w, g)}`, g, fuelle(satz(sh, z, PK_GEGNER), { v: vereinsName(w, w.verein) }));
  const nach = w.spiele.find(s => s.erg && s.datum === gestern && (s.h === w.verein || s.a === w.verein)), co = w.stab?.verein === w.verein ? w.stab.personen.cotrainer : undefined; if (nach && coacht(w) && co && !sh.presse.some(p => p.spiel === nach.id && p.wann === 'nach') && z.chance(0.2)) clip(`${co.name}, Co-Trainer ${vereinsName(w, w.verein)}`, w.verein, satz(sh, z, PK_ERSATZ));
}
