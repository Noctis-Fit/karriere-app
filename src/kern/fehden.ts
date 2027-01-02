/**
 * Beef in den Netzwerken: Zwei Parteien legen sich über mehrere Tage öffentlich an. Jeder Streit hat einen Anlass in der Spielwelt.
 * Der Nutzer kann Partei ergreifen, schlichten oder Öl ins Feuer gießen. Inhaltlich bleibt es beim Sport, nichts Privates und keine Beleidigungen.
 */
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen } from './datum.ts';
import { istDerby } from './derbys.ts';
import { TUERSPALT, HUBERT } from './grashalmteam.ts';
import { DREHBUCH, EINMISCHUNG, FAZIT, FEHDENECHO, REAKTIONSVIDEO, VERPUFFT, type Drehbuch } from './fehdentexte.ts';
import { niveau } from './markt.ts';
import { fanname, fans, klemme, laune, poste, team, vertrauen, wuerfel } from './medien.ts';
import { HAEUSER, kontoname, sprecher } from './medienhaeuser.ts';
import { kuerze, lege, melde } from './netzbasis.ts';
import { geschuetzt } from './schutz.ts';
import { ligatabelle } from './tabelle.ts';
import type { Beitrag, Fehde, Fehdenart, Haus, Partei, Spiel, Spieler, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import type { Zufall } from './zufall.ts';

const HOECHSTENS = 1, MERKE = 12;
export type Einmischung = 'a' | 'b' | 'schlichten' | 'oel';
export const laufend = (w: Welt) => (w.medien!.fehden ?? []).filter(f => !f.ende);
const kurz = (p: Partei) => p.name.split(', ')[0];
const fuelle = (w: Welt, f: Fehde, t: string) => t.replace(/\{a\}/g, kurz(f.a)).replace(/\{b\}/g, kurz(f.b)).replace(/\{v\}/g, f.a.verein ? vereinsName(w, f.a.verein) : f.b.verein ? vereinsName(w, f.b.verein) : kurz(f.a)).replace(/\{w\}/g, f.b.verein ? vereinsName(w, f.b.verein) : kurz(f.b)).replace(/\{e\}/g, f.e ?? '').replace(/\{n\}/g, w.nutzer);

/* ---------- Beteiligte ---------- */
const alsTrainer = (w: Welt, v: string): Partei | null => { const t = sprecher(w, v); return t ? { art: 'trainer', name: `${t}, Trainer ${vereinsName(w, v)}`, verein: v } : null; };
const alsSpieler = (s: Spieler, verein = s.verein!): Partei => ({ art: 'spieler', name: s.name, spieler: s.id, verein });
const alsVerein = (w: Welt, v: string): Partei => ({ art: 'verein', name: vereinsName(w, v), verein: v }), alsFans = (w: Welt, v: string): Partei => ({ art: 'fan', name: `Fanlager ${vereinsName(w, v)}`, verein: v });
const alsHaus = (w: Welt, h: Haus): Partei => ({ art: 'presse', name: kontoname(w, h), haus: h });
/** Hitzige Feldspieler geraten eher aneinander. */
const hitzkopf = (w: Welt, z: Zufall, v: string) => { const k = kader(w, v).filter(s => s.pos !== 'TW' && !s.verletzt && !s.leiheAn); return k.length ? z.gewichtet(k, s => 1.05 ** s.attr[20] * (s.stat.sp + 1)) : null; };
/** Ist die Partei noch da? Verkaufte Spieler und entlassene Trainer streiten nicht weiter. */
const dabei = (w: Welt, p: Partei) => p.art === 'ich' ? !!w.verein && p.verein === w.verein : p.art === 'spieler' ? w.spieler[p.spieler!]?.verein === p.verein || p.wechsel === true && !!w.spieler[p.spieler!] : p.art !== 'trainer' || w.vereine[p.verein!].trainer === kurz(p);

/* ---------- Ablauf ---------- */
function sage(w: Welt, z: Zufall, f: Fehde, wer: 'a' | 'b', text: string): Beitrag {
  const m = w.medien!, p = f[wer], letzter = f.letzter === undefined ? undefined : m.beitraege.find(b => b.id === f.letzter);
  const b = poste(w, z, { thema: 'fehde', art: p.art, name: p.art === 'ich' ? w.nutzer : p.name, ...(p.haus && { haus: p.haus }), s: p.spieler ? w.spieler[p.spieler] : undefined, verein: p.verein ?? f.a.verein ?? f.b.verein, text: fuelle(w, f, text), mix: [], wucht: 1 + f.hitze / 50, extra: { fehde: f.id, ...(letzter && { zitat: { id: letzter.id, name: letzter.name, text: letzter.text } }) } });
  const echo = [...FEHDENECHO]; for (let i = z.zahl(2, 4); i--;) b.kommentare.push({ name: fanname(z), art: 'fan', text: fuelle(w, f, echo.splice(z.zahl(0, echo.length - 1), 1)[0]) }); f.letzter = b.id; return b;
}
export function beginne(w: Welt, z: Zufall, art: Fehdenart, a: Partei, b: Partei, e?: string, /** Beitrag, auf den der erste Satz antwortet */ zu?: number): Fehde {
  const m = w.medien!, l = m.fehden ??= [], f: Fehde = { id: m.nr++, art, a, b, datum: w.datum, naechste: plusTage(w.datum, z.zahl(1, 2)), runde: 1, runden: z.zahl(2, 5), hitze: z.zahl(30, 60), ...(e && { e }), ...(zu !== undefined && { letzter: zu }) };
  l.unshift(f); if (l.length > MERKE) m.fehden = l.filter((x, i) => !x.ende || i < MERKE); sage(w, z, f, 'a', z.aus(DREHBUCH[art].auftakt));
  if (b.art === 'ich') melde(w, 'meckerecke', `${kurz(a)} legt sich mit dir an. Willst du antworten?`, f.letzter); else if (w.verein && (a.verein === w.verein || b.verein === w.verein)) melde(w, 'meckerecke', `${kurz(a)} gegen ${kurz(b)}. Du kannst dich einmischen.`, f.letzter);
  return f;
}
function beende(w: Welt, z: Zufall, f: Fehde, frieden: boolean, wer: 'a' | 'b' = z.chance(0.5) ? 'a' : 'b') {
  f.ende = frieden ? 'versöhnt' : 'verpufft'; if (frieden) { sage(w, z, f, f[wer].art === 'ich' ? 'a' : wer, z.aus(DREHBUCH[f.art][f[wer].art === 'ich' || wer === 'a' ? 'friedenA' : 'friedenB'])); return; }
  const neutral = (['stollenfunk', 'krawall', 'grashalm'] as const).filter(h => h !== f.a.haus && h !== f.b.haus); poste(w, z, { thema: 'fehde', art: 'presse', haus: z.aus(neutral), verein: f.a.verein ?? f.b.verein, text: fuelle(w, f, z.aus(VERPUFFT)), mixThema: 'meldung', mix: ['fan', 'fan'], extra: { fehde: f.id } });
}
const ABLAUF: (keyof Drehbuch)[] = ['auftakt', 'antwort', 'nachlegen', 'konter'];
function weiter(w: Welt, z: Zufall, f: Fehde) {
  if (!dabei(w, f.a) || !dabei(w, f.b)) { f.ende = 'verpufft'; return; }
  if (f.runde >= f.runden) return beende(w, z, f, z.chance(f.hitze < 60 ? 0.65 : 0.35));
  const wer = f.runde % 2 ? 'b' : 'a';
  // Für den Nutzer spricht niemand. Wer nicht antwortet, lässt den Streit ins Leere laufen.
  if (f[wer].art === 'ich') { if (f.gewaehlt === undefined || f.gewaehlt === 'schlichten') return beende(w, z, f, false); }
  const da = new Set(w.medien!.beitraege.filter(b => b.fehde === f.id).map(b => b.text)), texte = (DREHBUCH[f.art][ABLAUF[f.runde % 4]] as readonly string[]).filter(t => !da.has(fuelle(w, f, t)));
  if (!texte.length) return beende(w, z, f, z.chance(0.5)); if (f[wer].art !== 'ich') sage(w, z, f, wer, z.aus(texte)); f.runde++; f.hitze = klemme(f.hitze + z.zahl(4, 14)); f.naechste = plusTage(w.datum, z.zahl(1, 2));
  if (f.runde !== 2) return; const verein = f.a.verein ?? f.b.verein, likes = w.medien!.beitraege[0].likes * 3;
  if (z.chance(0.6)) { const x = Math.round(z.zahl(28, 52)), y = z.zahl(24, 40); poste(w, z, { thema: 'fehde', art: 'presse', haus: f.a.haus === 'stollenfunk' || f.b.haus === 'stollenfunk' ? 'grashalm' : 'stollenfunk', verein, text: fuelle(w, f, '{a} gegen {b}: Wer hat recht?'), mixThema: 'meldung', mix: ['fan'], extra: { fehde: f.id, umfrage: { optionen: [kurz(f.a), kurz(f.b), 'Beide sollen spielen'], stimmen: [x, y, 100 - x - y] } } }); }
  if (z.chance(0.6)) lege(w, z, { netz: 'zappelfilm', name: fanname(z), art: 'fan', verein, text: fuelle(w, f, z.aus(REAKTIONSVIDEO)), motive: ['portrait'], laune: 'neutral', likes, fehde: f.id });
  if (z.chance(0.45)) lege(w, z, { netz: 'linsensalat', name: HAEUSER.krawall.name, art: 'presse', verein, text: fuelle(w, f, '{a} gegen {b}: Es wird lauter!'), motive: ['portrait'], laune: 'neutral', likes, fehde: f.id });
}

/* ---------- Anlässe ---------- */
function anlass(w: Welt, z: Zufall): Fehde | null {
  const l = meineLiga(w), ab = plusTage(w.datum, -2), wahl: [number, () => Fehde | null][] = [], neu = (f: () => [Fehdenart, Partei | null, Partei | null, string?]) => () => { const [art, a, b, e] = f(); return a && b && kurz(a) !== kurz(b) && ![a, b].some(p => p.spieler && geschuetzt(w, w.spieler[p.spieler])) && !(w.medien!.fehden ?? []).some(x => (!x.ende || tageZwischen(x.datum, w.datum) < 40) && [x.a.name, x.b.name].some(n => n === a.name || (b.art !== 'presse' && n === b.name))) ? beginne(w, z, art, a, b, e) : null; };
  const erhitzt = (s: Spiel) => (istDerby(s.h, s.a) ? 5 : 0) + (Math.abs(s.erg![0] - s.erg![1]) >= 3 ? 1.5 : 0) + (s.h === w.verein || s.a === w.verein ? 2 : 0) + 0.4, spiele = w.spiele.filter(s => s.erg && s.datum >= ab && s.datum < w.datum && (s.liga === l.id || s.h === w.verein || s.a === w.verein));
  if (spiele.length) {
    const s = z.gewichtet(spiele, erhitzt), heim = s.erg![0] >= s.erg![1], sieger = heim ? s.h : s.a, verlierer = heim ? s.a : s.h, e = `${Math.max(...s.erg!)}:${Math.min(...s.erg!)}`, remis = s.erg![0] === s.erg![1], g = 1 + erhitzt(s);
    wahl.push([g, neu(() => ['trainer', alsTrainer(w, verlierer), alsTrainer(w, sieger)])], [g, neu(() => { const a = hitzkopf(w, z, sieger), b = hitzkopf(w, z, verlierer); return ['spieler', a && alsSpieler(a), b && alsSpieler(b)]; })], [g * 0.8, neu(() => ['fans', alsFans(w, sieger), alsFans(w, verlierer)])]);
    if (!remis) wahl.push([g * 0.8, neu(() => ['vereine', alsVerein(w, sieger), alsVerein(w, verlierer), e])]);
    if (w.verein && (s.h === w.verein || s.a === w.verein) && !(w.medien!.fehden ?? []).some(f => f.art === 'nutzer' && tageZwischen(f.datum, w.datum) < 30)) wahl.push([4, neu(() => ['nutzer', alsTrainer(w, s.h === w.verein ? s.a : s.h), { art: 'ich', name: w.nutzer, verein: w.verein }])]);
  }
  const falsch = (w.medien!.geruechte ?? []).filter(g => g.ausgang === 'falsch' && g.haus !== 'koffer' && g.spieler && w.spieler[g.spieler]?.verein && tageZwischen(g.klar, w.datum) <= 5); if (falsch.length) { const g = z.aus(falsch); wahl.push([1.3, neu(() => ['geruecht', alsSpieler(w.spieler[g.spieler!]), alsHaus(w, g.haus)])], [0.7, neu(() => ['medien', alsHaus(w, g.haus === 'kreidestrich' ? 'grashalm' : 'kreidestrich'), alsHaus(w, g.haus)])]); }
  // Theo Türspalt und Konrad Koffer streiten ab und zu, ob eine Transfermeldung stimmt. Es beginnt, wer die Meldung des anderen anzweifelt.
  const strittig = (w.medien!.geruechte ?? []).filter(g => !g.ausgang && (g.haus === 'koffer' || g.von === TUERSPALT) && g.spieler && w.spieler[g.spieler] && ['einigung', 'interesse', 'wunsch'].includes(g.art) && tageZwischen(g.datum, w.datum) <= 5); if (strittig.length) wahl.push([3, () => {
    const g = z.aus(strittig), paar = [{ art: 'presse' as const, name: TUERSPALT, haus: 'grashalm' as const }, alsHaus(w, 'koffer')], [a, b] = g.von ? paar.reverse() : paar, f = neu(() => ['transfernews', { ...a, verein: g.verein === w.verein || g.ziel === w.verein ? w.verein : g.verein }, b, w.spieler[g.spieler!].name])(); if (f) f.geruecht = g.id; return f;
  }]);
  const weg = w.wechsel.filter(x => x.stamm && x.von && !x.leihe && tageZwischen(x.vereinbart, w.datum) <= 12 && w.vereine[x.von].liga === l.id && w.spieler[x.spieler] && w.medien!.beitraege.some(b => b.spieler === x.spieler && b.art !== 'spieler' && !b.geruecht)); if (weg.length) { const x = z.gewichtet(weg, x => x.von === w.verein ? 4 : 1); wahl.push([3, neu(() => ['transfer', alsFans(w, x.von!), { ...alsSpieler(w.spieler[x.spieler], x.nach), wechsel: true }])]); }
  const t = ligatabelle(l, w.spiele); if (t[0].sp >= 6) { const n = new Map(l.vereine.map(v => [v, niveau(w, v)])), rang = [...l.vereine].sort((a, b) => n.get(b)! - n.get(a)!), tief = t.filter((x, i) => i - rang.indexOf(x.verein) >= 4); if (tief.length) { const v = z.gewichtet(tief, x => x.verein === w.verein ? 3 : 1).verein; wahl.push([1.5, neu(() => ['kritik', { ...alsHaus(w, 'krawall'), verein: v }, alsTrainer(w, v)])]); } }
  while (wahl.length) { const x = z.gewichtet(wahl, x => x[0]), f = x[1](); if (f) return f; wahl.splice(wahl.indexOf(x), 1); } return null;
}
/** Hat sich die umstrittene Meldung geklärt, räumt der Unterlegene es öffentlich ein. */
function rechneAb(w: Welt, z: Zufall) {
  for (const f of w.medien!.fehden ?? []) {
    if (f.geruecht === undefined || f.fazit) continue; const g = w.medien!.geruechte?.find(g => g.id === f.geruecht); if (g && !g.ausgang) continue;
    f.fazit = true; if (g) { f.ende = 'versöhnt'; sage(w, z, f, g.ausgang === 'wahr' ? 'a' : 'b', z.aus(FAZIT[g.ausgang === 'wahr' ? 'zweifel' : 'melder'])); }
  }
}
/** Jemand widerspricht einer steilen These von Hubert Hitzkopf: der betroffene Verein, sein Trainer oder ein anderer Experte. */
export function widersprich(w: Welt, z: Zufall, these: number, verein?: string) {
  const m = w.medien!; if (laufend(w).length >= HOECHSTENS || (m.fehden ?? []).some(f => f.art === 'hottake' && tageZwischen(f.datum, w.datum) < 60)) return;
  const experte = (): Partei => ({ art: 'presse', name: z.aus(['Gustav Gugelhupf', 'Veit Vesperbrot', 'Anton Abakus']), haus: 'grashalm' }), a = (verein && z.chance(0.6) ? z.chance(0.6) ? alsTrainer(w, verein) : alsVerein(w, verein) : null) ?? experte();
  beginne(w, z, 'hottake', a, { art: 'presse', name: HUBERT, haus: 'grashalm' }, undefined, these);
}
export function fehdentag(w: Welt) {
  const z = wuerfel(w, 'fehden'); rechneAb(w, z); for (const f of laufend(w)) if (f.naechste <= w.datum) weiter(w, z, f);
  const n = laufend(w).length, derby = w.spiele.some(s => s.datum === plusTage(w.datum, -1) && s.erg && istDerby(s.h, s.a) && (s.h === w.verein || s.a === w.verein)); if (n < HOECHSTENS && z.chance(derby ? 0.35 : 0.07)) anlass(w, z); kuerze(w);
}

/* ---------- Der Nutzer mischt mit ---------- */
export function misch(w: Welt, id: number, was: Einmischung): string {
  const m = w.medien!, f = m.fehden?.find(x => x.id === id); if (!f || f.ende) throw new Error('Dieser Streit ist schon vorbei.'); if (!w.verein) throw new Error('Ohne Verein hört dir gerade niemand zu.'); if (f.gewaehlt !== undefined) throw new Error('Du hast dich hier schon geäußert.'); const ich = f.b.art === 'ich'; if (!['a', 'b', 'schlichten', 'oel'].includes(was) || (ich && was === 'a')) throw new Error('Das geht hier nicht.');
  const z = wuerfel(w, `fehde/${id}`), n = m.netz!, eigen = (p: Partei) => p.art !== 'ich' && p.verein === w.verein && p.art !== 'presse', spieler = (p: Partei) => p.spieler ? w.spieler[p.spieler] : undefined, ruf = (q: number) => { const plus = Math.round(n.ich.meckerecke * q) + 10; n.ich.meckerecke += plus; n.plus.meckerecke += plus; };
  const schreibe = (texte: readonly string[], x = '') => { const alt = m.beitraege.find(b => b.id === f.letzter); poste(w, z, { thema: 'fehde', art: 'ich', name: w.nutzer, text: fuelle(w, f, z.aus(texte)).replace(/\{x\}/g, x), mixThema: was === 'schlichten' ? 'gut' : 'provoziert', mix: ['fan', 'fan', 'gegner'], wucht: 1.6, extra: { fehde: f.id, ...(alt && { zitat: { id: alt.id, name: alt.name, text: alt.text } }) } }); if (ich && was !== 'schlichten') f.letzter = m.beitraege.find(b => b.art === 'ich')!.id; };
  f.gewaehlt = was;
  if (was === 'schlichten') {
    schreibe(EINMISCHUNG.schlichten); const klappt = z.chance(klemme(0.35 + m.glaube / 160 - f.hitze / 250, 0.1, 0.9)); vertrauen(w, 0.5); if (!klappt) { fans(m, -0.3); return 'Beide Seiten bedanken sich und streiten weiter.'; }
    for (const p of [f.a, f.b]) if (eigen(p)) laune(spieler(p), 3); fans(m, 1); m.glaube = klemme(m.glaube + 1.5); beende(w, z, f, true); return 'Es hat geklappt, die beiden vertragen sich. Dein Ansehen steigt.';
  }
  if (was === 'oel') { schreibe(ich ? DREHBUCH.nutzer.konter : EINMISCHUNG.oel); f.hitze = klemme(f.hitze + 25); f.runden = Math.min(8, Math.max(f.runden, f.runde + 2)); if (ich) f.runde++; f.naechste = plusTage(w.datum, 1); ruf(0.02); fans(m, 0.6); vertrauen(w, -1.5); return 'Das Netz tobt, und viele folgen dir neu. Der Vorstand ist weniger begeistert.'; }
  if (ich) { schreibe(DREHBUCH.nutzer.antwort); f.runden = Math.max(f.runden, 3); f.runde++; f.hitze = klemme(f.hitze + 10); f.naechste = plusTage(w.datum, 1); ruf(0.012); fans(m, 1.5); team(w, 0.5); return 'Deine Antwort sitzt. Fans und Mannschaft stehen hinter dir.'; }
  const fuer = f[was], gegen = f[was === 'a' ? 'b' : 'a']; schreibe(EINMISCHUNG.fuer, kurz(fuer)); f.hitze = klemme(f.hitze + 8); ruf(0.006);
  if (eigen(fuer)) { laune(spieler(fuer), 4); fans(m, 1.5); team(w, 0.4); if (!eigen(gegen)) return `${kurz(fuer)} freut sich über deine Unterstützung. Die Fans auch.`; }
  if (eigen(gegen)) { laune(spieler(gegen), -5); fans(m, -2); team(w, -0.6, gegen.spieler); return `Du stellst dich gegen die eigenen Leute. Das kommt im Verein schlecht an.`; }
  fans(m, gegen.verein && istDerby(w.verein, gegen.verein) ? 1.2 : 0.2); return `Du hast dich auf die Seite von ${kurz(fuer)} gestellt. Das sorgt für Gesprächsstoff.`;
}
