/** Was Medienhäuser, Trainer, Spieler, Vereine, Mitarbeiter und Fans Tag für Tag veröffentlichen. Jede Meldung beruht auf der Spielwelt. */
import { plusTage, tageZwischen } from './datum.ts';
import { INTERIM } from './karriere.ts';
import { marktwert, niveau, zeigeGeld } from './markt.ts';
import { faellig, poste, wuerfel } from './medien.ts';
import { alltag, lege } from './netzbasis.ts';
import { landVon } from './medienhaeuser.ts';
import { MELDUNGEN, SCOUT, STAB, TRAINER } from './meldungstexte.ts';
import { pokalLiga } from './pokal.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import type { Beitrag, Haus, Motiv, Rolle, Spiel, Stimme, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import type { Zufall } from './zufall.ts';

type Felder = Partial<Record<'v' | 'g' | 'e' | 'x' | 's' | 'n', string | number>>;
const fuelle = (t: string, f: Felder) => t.replace(/\{(\w)\}/g, (_, k: keyof Felder) => String(f[k] ?? ''));
const stand = (s: Spiel) => ({ sieger: s.erg![0] >= s.erg![1] ? s.h : s.a, verlierer: s.erg![0] >= s.erg![1] ? s.a : s.h, remis: s.erg![0] === s.erg![1], e: `${Math.max(...s.erg!)}:${Math.min(...s.erg!)}` });
const echterTrainer = (w: Welt, v: string) => { const t = w.vereine[v].trainer; return t && t !== INTERIM && t !== w.nutzer ? t : null; };
/** Nimmt nach Möglichkeit einen Text, der zuletzt nicht zu lesen war. */
const neuer = (w: Welt, z: Zufall, l: readonly string[]) => { const da = new Set(w.medien!.beitraege.slice(0, 80).map(b => b.text)), frisch = l.filter(t => !da.has(t)); return z.aus(frisch.length ? frisch : l); };

/** Meldungen der Häuser: Ergebnisse, Ausland, Tabelle, Torjäger, Marktwerte, Verträge, Ausfälle, Umfragen */
function nachrichten(w: Welt, z: Zufall, gestern: Spiel[]) {
  const l = meineLiga(w), t = ligatabelle(l, w.spiele), laeuft = t[0].sp >= 3, wahl: [number, () => Beitrag | void][] = [], fremd = (s: Spiel) => s.h !== w.verein && s.a !== w.verein;
  const bringe = (haus: Haus, texte: readonly string[], f: Felder, verein: string, o: { spieler?: string; motiv?: Motiv; mixThema?: string; gross?: boolean; extra?: Partial<Beitrag> } = {}) => {
    const s = o.spieler ? w.spieler[o.spieler] : undefined, b = poste(w, z, { thema: 'meldung', art: 'presse', haus, verein, s, text: fuelle(neuer(w, z, texte), f), mixThema: o.mixThema ?? 'meldung', mix: ['fan', 'fan'], gross: o.gross, extra: o.extra });
    if (o.motiv) for (const [netz, p, q] of [['boom', 0.45, 3], ['trak', 0.25, 4]] as const) if (z.chance(p)) lege(w, z, { netz, name: b.name, art: 'presse', verein, ...(s && { spieler: s.id }), text: b.text, motive: [o.motiv], laune: 'neutral', likes: b.likes * q }); return b;
  };
  const nah = gestern.filter(s => s.liga === l.id && fremd(s)), fern = gestern.filter(s => fremd(s) && s.liga !== l.id && landVon(w, s.h) !== l.land && Math.min(niveau(w, s.h), niveau(w, s.a)) >= 76);
  if (nah.length) wahl.push([6, () => { const s = z.aus(nah), x = stand(s); bringe(z.aus(['dicker', 'schier', 'twofootball'] as const), x.remis ? MELDUNGEN.remis : MELDUNGEN.ergebnis, { v: vereinsName(w, x.sieger), g: vereinsName(w, x.verlierer), e: x.e }, x.sieger, { motiv: 'tafel' }); }]);
  if (fern.length) wahl.push([4, () => { const s = z.gewichtet(fern, s => 1.2 ** (niveau(w, s.h) + niveau(w, s.a) - 150)), x = stand(s), liga = w.ligen.find(y => y.id === s.liga), wo = liga?.name ?? w.pokale?.find(p => pokalLiga(p.id) === s.liga)?.name ?? 'Pokal'; bringe('schier', x.remis ? MELDUNGEN.auslandremis : liga ? MELDUNGEN.ausland : MELDUNGEN.europa, { v: vereinsName(w, x.sieger), g: vereinsName(w, x.verlierer), e: x.e, x: wo }, x.sieger, { motiv: 'tafel', gross: true }); }]);
  if (laeuft && nah.length && faellig(w, 'meldung/spitze', 10)) wahl.push([3, () => bringe(z.aus(['schier', 'dicker'] as const), MELDUNGEN.spitze, { v: vereinsName(w, t[0].verein), g: vereinsName(w, t[1].verein), n: t[0].punkte, x: l.name }, t[0].verein)]);
  const spieler = Object.values(w.spieler).filter(s => s.verein && !s.leiheAn && w.vereine[s.verein].liga === l.id);
  if (laeuft) wahl.push([1, () => { if (!faellig(w, 'meldung/torjaeger', 21)) return; const j = [...spieler].filter(s => s.stat.tore).sort((a, b) => b.stat.tore - a.stat.tore).slice(0, 3); if (j.length === 3) bringe('dicker', MELDUNGEN.torjaeger, { x: l.name, s: j.map((s, i) => `${i + 1}. ${s.name} (${s.stat.tore})`).join(', ') }, j[0].verein!, { spieler: j[0].id }); }],
    [1, () => { const s = spieler.filter(s => s.stat.tore >= 6 && s.form > 3); if (!s.length || !faellig(w, 'meldung/form', 14)) return; const x = z.aus(s); bringe(z.aus(['mord1', 'twofootball'] as const), MELDUNGEN.form, { s: x.name, v: vereinsName(w, x.verein!), n: x.stat.tore }, x.verein!, { spieler: x.id, motiv: 'tor', mixThema: 'lobspieler' }); }]);
  if (!w.medien!.zuletzt['meldung/marktwert'] || tageZwischen(w.medien!.zuletzt['meldung/marktwert'], w.datum) >= 5) wahl.push([1.5, () => { faellig(w, 'meldung/marktwert', 5); const k = [...spieler].sort((a, b) => staerke(b) - staerke(a)).slice(0, 80); if (!k.length) return; const s = z.gewichtet(k, s => s.verein === w.verein ? 4 : 1); bringe('transferramsch', MELDUNGEN.marktwert, { s: s.name, v: vereinsName(w, s.verein!), x: zeigeGeld(marktwert(s, w.datum)) }, s.verein!, { spieler: s.id, motiv: 'trikot' }); }]);
  if (!gestern.length && ['07', '08'].includes(w.datum.slice(5, 7))) {
    const erstes = w.spiele.find(s => s.liga === l.id && !s.erg), tage = erstes ? tageZwischen(w.datum, erstes.datum) : 0, summe = new Map<string, number>(); for (const x of w.wechsel) if (x.vereinbart >= `${w.saison}-06-01` && x.abloese && w.vereine[x.nach].liga === l.id) summe.set(x.nach, (summe.get(x.nach) ?? 0) + x.abloese);
    if (t[0].sp === 0 && tage > 2) wahl.push([1, () => { if (faellig(w, 'meldung/start', 9)) bringe('schier', MELDUNGEN.start, { n: tage, x: l.name }, w.verein || l.vereine[0], { motiv: 'stadion' }); }]);
    if (t[0].sp === 0) wahl.push([1, () => { if (!faellig(w, 'meldung/meister', 200)) return; const k = [...l.vereine].sort((a, b) => niveau(w, b) - niveau(w, a)).slice(0, 3), g = k.map(v => 1.25 ** (niveau(w, v) - niveau(w, k[0])) * 60), p = g.map(x => Math.round(x / (g.reduce((a, b) => a + b, 0) + 12) * 100)); bringe('twofootball', MELDUNGEN.meister, { x: l.name }, k[0], { extra: { umfrage: { optionen: [...k.map(v => vereinsName(w, v)), 'Ein anderer Verein'], stimmen: [...p, 100 - p.reduce((a, b) => a + b, 0)] } } }); }]);
    if (summe.size) wahl.push([1, () => { if (!faellig(w, 'meldung/bilanz', 12)) return; const [v, x] = [...summe].sort((a, b) => b[1] - a[1])[0]; bringe(z.aus(['schier', 'dicker'] as const), MELDUNGEN.bilanz, { v: vereinsName(w, v), x: zeigeGeld(x), s: l.name }, v); }]);
  }
  const aus = spieler.filter(s => { const d = tageZwischen(w.datum, s.vertragBis); return d > 60 && d < 300 && staerke(s) >= niveau(w, s.verein!) - 1; }); if (aus.length) wahl.push([1, () => { if (!faellig(w, 'meldung/vertrag', 12)) return; const s = z.aus(aus); bringe(z.aus(['transferramsch', 'dicker'] as const), MELDUNGEN.vertrag, { s: s.name, v: vereinsName(w, s.verein!) }, s.verein!, { spieler: s.id, mixThema: 'wunsch' }); }]);
  // Vollzogene Wechsel der eigenen Liga, über die sonst niemand schreibt
  const frisch = w.wechsel.filter(x => x.vollzogen && !x.leihe && x.von && x.von !== w.verein && x.nach !== w.verein && tageZwischen(x.termin, w.datum) <= 12 && w.spieler[x.spieler]?.verein === x.nach && w.vereine[x.nach].liga === l.id && !w.medien!.beitraege.some(b => b.spieler === x.spieler && b.verein === x.nach)); if (frisch.length) wahl.push([5, () => { const x = z.aus(frisch); bringe('transferramsch', MELDUNGEN.fix, { s: x.name, v: vereinsName(w, x.von!), g: vereinsName(w, x.nach), x: x.abloese ? `für ${zeigeGeld(x.abloese)}` : 'ablösefrei' }, x.nach, { spieler: x.spieler, motiv: 'trikot', mixThema: 'zugang' }); }]);
  const verletzt = spieler.filter(s => s.verein !== w.verein && s.verletzt && tageZwischen(w.datum, s.verletzt.bis) > 20 && staerke(s) >= niveau(w, s.verein!) && !w.medien!.zuletzt[`meldung/ausfall/${s.id}`]); if (verletzt.length) wahl.push([1.5, () => { const s = z.aus(verletzt); faellig(w, `meldung/ausfall/${s.id}`, 60); bringe(z.aus(['dicker', 'schier', 'mord1'] as const), MELDUNGEN.ausfall, { s: s.name, v: vereinsName(w, s.verein!), x: s.verletzt!.art }, s.verein!, { spieler: s.id, mixThema: 'ausfall' }); }]);
  const bald = w.spiele.filter(s => !s.erg && s.datum >= w.datum && s.datum <= plusTage(w.datum, 2) && (s.h === w.verein || s.a === w.verein || s.liga === l.id)); if (bald.length) wahl.push([2.5, () => {
    if (!faellig(w, 'meldung/vorschau', 5)) return; const s = bald.find(s => !fremd(s)) ?? z.gewichtet(bald, s => niveau(w, s.h) + niveau(w, s.a) - 90), p = 1 / (1 + 10 ** (-(niveau(w, s.h) - niveau(w, s.a) + 2.5) / 13)), h = Math.round(p * 78), a = Math.round((1 - p) * 78);
    bringe('twofootball', MELDUNGEN.vorschau, { v: vereinsName(w, s.h), g: vereinsName(w, s.a) }, s.h, { extra: { umfrage: { optionen: [vereinsName(w, s.h), 'Unentschieden', vereinsName(w, s.a)], stimmen: [h, 100 - h - a, a] } } }); }]);
  if (w.verein) wahl.push([0.6, () => { if (!faellig(w, 'meldung/stimmung', 45)) return; const n = w.medien!.stimmung; bringe('mord1', MELDUNGEN.stimmung, { v: vereinsName(w, w.verein), x: n >= 78 ? 'begeistert' : n >= 63 ? 'zufrieden' : n >= 48 ? 'geteilter Meinung' : 'sauer' }, w.verein, { motiv: 'kurve' }); }]);
  for (let n = gestern.length && z.chance(0.6) ? 2 : 1; n-- && wahl.length;) { const x = z.gewichtet(wahl, x => x[0]); wahl.splice(wahl.indexOf(x), 1); x[1](); }
}

/** Trainer, Spieler, Vereine und Fans melden sich nach fremden Spielen, der eigene Trainer nach eigenen. */
function nachspiel(w: Welt, z: Zufall, gestern: Spiel[]) {
  const l = meineLiga(w), melden = (s: Spiel, v: string, wer: Stimme) => {
    const g = s.h === v ? s.a : s.h, d = (s.erg![0] - s.erg![1]) * (s.h === v ? 1 : -1), thema = d > 0 ? 'sieg' : d < 0 ? 'niederlage' : 'remis', f = { g: vereinsName(w, g), e: s.h === v ? `${s.erg![0]}:${s.erg![1]}` : `${s.erg![1]}:${s.erg![0]}` }, t = echterTrainer(w, v);
    if (wer === 'trainer') { if (t) poste(w, z, { thema, art: 'trainer', name: `${t}, Trainer ${vereinsName(w, v)}`, verein: v, text: fuelle(neuer(w, z, TRAINER[thema]), f), mix: ['fan', 'fan'], f }); return; }
    if (wer === 'spieler' && thema !== 'remis') { const k = Object.values(w.spieler).filter(x => x.verein === v && !x.leiheAn && !x.verletzt && x.stat.sp); if (k.length) poste(w, z, { thema, art: 'spieler', s: z.aus(k), verein: v, f, mixThema: thema === 'sieg' ? 'spielerpost' : thema, mix: ['fan', 'fan'] }); return; }
    poste(w, z, { thema, art: wer === 'fan' ? 'fan' : 'verein', verein: v, f, mix: ['fan', 'fan'] });
  };
  const eigenes = gestern.find(s => s.h === w.verein || s.a === w.verein); if (eigenes) { if (z.chance(0.6)) melden(eigenes, w.verein, 'trainer'); if (z.chance(0.5)) melden(eigenes, w.verein, 'fan'); }
  const andere = gestern.filter(s => s.liga === l.id && s !== eigenes); if (!andere.length) return; const arten: Stimme[] = ['trainer', 'spieler', 'verein', 'fan'];
  for (let n = Math.min(andere.length, z.zahl(1, 2)); n--;) { const s = andere.splice(z.zahl(0, andere.length - 1), 1)[0]; melden(s, z.chance(0.5) ? s.h : s.a, z.aus(arten)); }
}
/** Menschen ohne besonderen Anlass: Trainer der Liga, der Stab des eigenen Vereins, Scouts, Stars aus anderen Ländern */
function menschen(w: Welt, z: Zufall) {
  const l = meineLiga(w), person = (name: string, art: Stimme, verein: string, text: string, motiv: string, likes: number) => { const netz = z.aus(['gewitter', 'gewitter', 'boom', 'boom', 'trak'] as const); if (netz === 'gewitter') poste(w, z, { thema: 'gut', art, name, verein, text, mix: ['fan', 'fan'], wucht: 0.5 }); else lege(w, z, { netz, name, art, verein, text, motive: [motiv as Motiv], laune: 'gut', likes }); };
  if (z.chance(0.2)) { const v = z.aus(l.vereine), t = echterTrainer(w, v); if (t) person(`${t}, Trainer ${vereinsName(w, v)}`, 'trainer', v, neuer(w, z, TRAINER.alltag), z.aus(['taktik', 'training']), 60 * Math.exp((niveau(w, v) - 50) * 0.1)); }
  if (w.verein && w.stab?.verein === w.verein && z.chance(0.2)) { const p = (Object.entries(w.stab.personen) as [Rolle, { name: string }][]).filter(([, p]) => p.name !== w.nutzer); if (p.length) { const [r, x] = z.aus(p); person(x.name, ['praesident', 'geschaeftsfuehrer', 'sportvorstand', 'sportdirektor'].includes(r) ? 'vorstand' : 'trainer', w.verein, neuer(w, z, STAB[r].texte), STAB[r].motiv, 300); } }
  if (w.verein && w.scouting?.verein === w.verein && w.scouting.scouts.length && z.chance(0.05)) person(z.aus(w.scouting.scouts).name, 'trainer', w.verein, neuer(w, z, SCOUT), 'stadion', 120);
  if (z.chance(0.18)) { const oben = w.ligen.flatMap(x => x.vereine).filter(v => v !== w.verein && w.vereine[v].niveau >= 80); if (oben.length) alltag(w, z, z.aus(['boom', 'boom', 'trak'] as const), z.chance(0.7) ? 'spieler' : 'verein', z.aus(oben)); }
}
export function meldungstag(w: Welt) {
  const z = wuerfel(w, 'meldungen'), tag = plusTage(w.datum, -1), gestern = w.spiele.filter(s => s.datum === tag && s.erg);
  nachspiel(w, z, gestern); if (z.chance(0.85)) nachrichten(w, z, gestern); menschen(w, z);
}
