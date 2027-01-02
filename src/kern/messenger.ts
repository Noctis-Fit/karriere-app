/**
 * Messenger Flüsterpost auf dem Handy: Spieler und Mitarbeiter, zu denen der Nutzer ein gutes Verhältnis hat, schreiben ihm privat.
 * Jeder Anlass folgt aus der Spielwelt. Eigener Zufall, der Rest der Spielwelt bleibt davon unberührt.
 * In der Karriere als Fußballer schreiben Mitspieler und der Trainer. Beim Trainer ist das Verhältnis sein Vertrauen (`w.ich.trainer`). Der eigene Spieler ist nie Kontakt oder Thema.
 * Minderjährige kommen hier nie vor, weder als Kontakt noch als Thema.
 */
import { kader } from './aufstellung.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { zeitraum } from './leben.ts';
import { bedarf } from './markt.ts';
import { ausgang, klemme, laune, ruhe } from './medien.ts';
import { ANLAESSE, FRAGEN, REAKTION, UNTER_SPIELERN, type Anlass, type Frage, type Kurzantwort } from './messengertexte.ts';
import { geschuetzt } from './schutz.ts';
import { spieleAm } from './spielbuch.ts';
import { prognose } from './spielerkarriere.ts';
import { amtRang, ROLLEN } from './stab.ts';
import { amtVonNutzer, binIch, istJugendtrainer, istSpieler } from './trainerteam.ts';
import type { Antwort, Messenger, Messengerchat, Nachricht, Rolle, Spieler, Welt } from './typen.ts';
import { vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

/** Ab `NAH` schreibt jemand privat. Ein bestehender Kontakt endet erst unter `FERN`. */
export const NAH = 62, FERN = 50;
/** Der Trainer schreibt seinem Spieler schon, wenn er ihm nicht misstraut. */
const TRAINER_AB = 40;
const MAX_CHATS = 40, MAX_ZEILEN = 40;
/** `s/Spieler`, `r/Aufgabe/Name` für Mitarbeiter, `t/Name` für den Cheftrainer */
export interface Kontakt { id: string; name: string; was: string; naehe: number; spieler?: Spieler; rolle?: Rolle; ex?: boolean }
/** Sympathie von -16 bis 16, fest je Person und Karriere */
const chemie = (w: Welt, id: string) => Math.abs(streuwert(`${w.saat}/chemie/${id}`)) % 33 - 16;
const wuerfel = (w: Welt, was: string) => new Zufall(streuwert(`${w.saat}/messenger/${w.datum}/${was}`));
const erwachsen = (w: Welt, s: Spieler) => !binIch(w, s.id) && alter(s.geb, w.datum) >= 18 && !geschuetzt(w, s);
/** Ist das der Trainer, unter dem der Nutzer als Spieler steht? */
const meinTrainer = (w: Welt, id: string) => id.startsWith('t/') && istSpieler(w) && !!w.ich;
const oben = (w: Welt, k: Kontakt) => !!k.rolle && ROLLEN[k.rolle].rang > 0 && ROLLEN[k.rolle].rang > amtRang(amtVonNutzer(w)) && !istSpieler(w);

/** Wohin sich ein Verhältnis von selbst entwickelt: bei Spielern nach ihrer Zufriedenheit, bei Mitspielern nach den eigenen Leistungen auf dem Platz, bei Mitarbeitern nach dem Rückhalt im Verein */
function ziel(w: Welt, id: string, s?: Spieler) { if (s && istSpieler(w)) { const l = w.ich?.spiele.slice(0, 5).flatMap(g => g.note ?? []) ?? []; return klemme(56 + (l.length ? (l.reduce((a, b) => a + b, 0) / l.length - 6.4) * 6 : 0) + chemie(w, id)); }
  return klemme(s ? 52 + (s.zufrieden - 70) * 0.9 + chemie(w, id) : 56 + ((w.vorstand?.vertrauen ?? 60) - 60) * 0.3 + chemie(w, id)); }
/** Alle, mit denen ein Kontakt möglich ist: erwachsene Spieler, Mitarbeiter, der Cheftrainer und frühere Spieler, die in Verbindung blieben */
export function personen(w: Welt): Kontakt[] {
  const m = w.messenger!, l: Kontakt[] = [], dazu = (id: string, k: Omit<Kontakt, 'id' | 'naehe'>) => l.push({ id, ...k, naehe: meinTrainer(w, id) ? w.ich!.trainer : m.naehe[id] ?? 50 });
  if (w.verein) {
    if (!istJugendtrainer(w)) for (const s of kader(w, w.verein)) if (erwachsen(w, s)) dazu(`s/${s.id}`, { name: s.name, was: `${istSpieler(w) ? 'Mitspieler' : 'Spieler'}, ${s.pos}`, spieler: s });
    for (const [r, p] of Object.entries(w.stab?.verein === w.verein ? w.stab.personen : {}) as [Rolle, { name: string }][]) dazu(`r/${r}/${p.name}`, { name: p.name, was: ROLLEN[r].name, rolle: r });
    const t = w.vereine[w.verein].trainer; if (t && t !== w.nutzer && amtVonNutzer(w) !== 'trainer' && !w.interim && w.trainer?.[t]) dazu(`t/${t}`, { name: t, was: istSpieler(w) ? 'Dein Trainer' : 'Cheftrainer' });
  }
  const da = new Set(l.map(k => k.id));
  for (const id of Object.keys(m.naehe)) { const s = id.startsWith('s/') && !da.has(id) ? w.spieler[id.slice(2)] : undefined; if (s?.verein && s.verein !== w.verein && !w.vereine[s.verein]?.hauptverein && erwachsen(w, s)) dazu(id, { name: s.name, was: `${istSpieler(w) ? 'Früherer Mitspieler' : 'Früher bei dir'}, jetzt ${vereinsName(w, s.verein)}`, spieler: s, ex: true }); }
  return l;
}
const chatVon = (w: Welt, id: string) => w.messenger!.chats.find(c => c.id === id);
export const nahe = (w: Welt, k: Kontakt) => k.naehe >= (meinTrainer(w, k.id) ? TRAINER_AB : chatVon(w, k.id) ? FERN : NAH);
/** Alle, die dem Nutzer schreiben und denen er schreiben kann */
export const kontakte = (w: Welt) => personen(w).filter(k => nahe(w, k));

/** Richtet den Messenger ein, auch in älteren Spielständen und nach einem Vereinswechsel. */
export function ergaenzeMessenger(w: Welt) {
  const m: Messenger = w.messenger ??= { verein: '', naehe: {}, chats: [], zuletzt: {} }; if (m.verein === w.verein) return m;
  // Frühere Spieler bleiben nur dann in Verbindung, wenn das Verhältnis gut war.
  for (const id of Object.keys(m.naehe)) if (!id.startsWith('s/') || m.naehe[id] < NAH) delete m.naehe[id];
  m.verein = w.verein; if (!w.verein) return m;
  // Wer schon länger im Verein arbeitet, kennt die Leute. Neue müssen sich ein Verhältnis erst erarbeiten.
  const da = w.laufbahn?.at(-1), kennt = !!da && tageZwischen(da.von, w.datum) > 60, l = personen(w).filter(k => !k.ex);
  for (const k of l) m.naehe[k.id] = Math.round(kennt ? ziel(w, k.id, k.spieler) : 50 + chemie(w, k.id) * 0.5);
  if (!kennt) { const k = l.filter(k => k.rolle).sort((a, b) => b.naehe - a.naehe)[0]; if (k) { m.naehe[k.id] = NAH + 4; melde(w, { ...k, naehe: NAH + 4 }, 'willkommen', wuerfel(w, 'willkommen')); } }
  return m;
}
function chat(w: Welt, k: Kontakt): Messengerchat {
  const l = w.messenger!.chats; let c = chatVon(w, k.id); if (c) l.splice(l.indexOf(c), 1); else c = { id: k.id, name: k.name, was: k.was, zeilen: [] };
  l.unshift(c); c.was = k.was; if (l.length > MAX_CHATS) l.length = MAX_CHATS; return c;
}
function zeile(w: Welt, c: Messengerchat, ich: boolean, text: string, mehr: { post?: number; spieler?: string } = {}) { c.zeilen.push({ datum: w.datum, ich, text, ...mehr }); if (c.zeilen.length > MAX_ZEILEN) c.zeilen.splice(0, c.zeilen.length - MAX_ZEILEN); if (!ich) c.neu = true; }
/** Schreibt dem Nutzer, was ansteht. `e` füllt die Lücken im Text. */
function melde(w: Welt, k: Kontakt, a: Anlass, z: Zufall, e: Record<string, string> = {}, spieler?: string) {
  // Zwei Personen schreiben nicht kurz nacheinander denselben Satz.
  const c = chat(w, k), roh: string[] = ANLAESSE[a].texte, alt = w.messenger!.chats.flatMap(x => x.zeilen.slice(-3).map(y => y.text)), frisch = roh.filter(t => !alt.includes(t));
  zeile(w, c, false, z.aus(frisch.length ? frisch : roh).replace(/\{(\w+)\}/g, (_, x) => e[x]), spieler ? { spieler } : {}); c.anlass = a; w.messenger!.zuletzt[k.id] = w.datum;
}
/** Für andere Teile des Spiels: Diese Person schreibt dem Nutzer, falls das Verhältnis gut ist. Kennungen wie in `Kontakt`. */
export function schreibeDir(w: Welt, id: string, text: string): boolean { const k = w.messenger && kontakte(w).find(k => k.id === id); if (!k) return false; const c = chat(w, k); zeile(w, c, false, text); delete c.anlass; return true; }

const lange = (w: Welt, was: string, tage: number) => { const l = w.messenger!.zuletzt[was]; return !l || tageZwischen(l, w.datum) >= tage; };
const einmal = (w: Welt, was: string, tage: number) => { if (!lange(w, was, tage)) return false; w.messenger!.zuletzt[was] = w.datum; return true; };
/** Verhältnis und Stimmung ändern sich, wenn auch der Nutzer sich kümmert. */
function wirke(w: Welt, k: Kontakt, nah: number, stimmung = 0) { if (meinTrainer(w, k.id)) { w.ich!.trainer = klemme(w.ich!.trainer + nah * 0.3); return; } const m = w.messenger!; m.naehe[k.id] = klemme((m.naehe[k.id] ?? 50) + nah); if (k.spieler?.verein === w.verein && stimmung) laune(k.spieler, stimmung); }

/* ---------- Was von selbst geschieht ---------- */
export function messengertag(w: Welt) {
  const m = ergaenzeMessenger(w), z = wuerfel(w, 'tag'), l = kontakte(w); reagiere(w, l, z);
  if (w.datum.endsWith('-01')) for (const x of Object.keys(m.zuletzt)) if (tageZwischen(m.zuletzt[x], w.datum) > 120) delete m.zuletzt[x];
  // Wer noch auf eine Antwort wartet, hakt nicht nach. Am Tag schreiben höchstens zwei Personen.
  const frei = l.filter(k => { const c = chatVon(w, k.id); return !c?.neu && !c?.frage && lange(w, k.id, c?.anlass ? 12 : 6); }); let n = 0;
  const los = (k: Kontakt | undefined, a: Anlass, e: Record<string, string> = {}, spieler?: string) => { if (!k || n >= 2) return; n++; frei.splice(frei.indexOf(k), 1); melde(w, k, a, z, e, spieler); };
  const einer = (f: (k: Kontakt) => unknown) => { const x = frei.filter(f); return x.length ? z.aus(x) : undefined; }, eigen = (k: Kontakt) => k.spieler && !k.ex;
  if (w.verein && istSpieler(w)) alsSpieler(w, z, frei, los, einer, () => n);
  else if (w.verein) {
    const wir = (tag: string) => spieleAm(w, tag).find(s => s.h === w.verein || s.a === w.verein), gegner = (s: { h: string; a: string }) => vereinsName(w, s.h === w.verein ? s.a : s.h), elf = w.vereine[w.verein].taktik.elf;
    const angebot = frei.find(k => eigen(k) && w.modus === 'sportdirektor' && w.angebote.some(a => a.spieler === k.spieler!.id) && lange(w, `angebot/${k.id}`, 60));
    if (angebot) { w.messenger!.zuletzt[`angebot/${angebot.id}`] = w.datum; los(angebot, 'angebot', { v: vereinsName(w, w.angebote.find(a => a.spieler === angebot.spieler!.id)!.von) }); }
    los(frei.find(k => eigen(k) && geburtstag(w, k.spieler!)), 'geburtstag');
    const gestern = wir(plusTage(w.datum, -1));
    if (gestern?.erg) {
      const d = ausgang(w, gestern), g = gegner(gestern), schuetze = frei.find(k => eigen(k) && gestern.ereignisse?.some(e => e.art === 'tor' && e.spieler === k.spieler!.id));
      if (schuetze && d >= 0 && z.chance(0.6)) los(schuetze, 'tor'); else if (d && z.chance(0.4)) los(einer(k => eigen(k) && elf.includes(k.spieler!.id)), d > 0 ? 'sieg' : 'niederlage', { g });
    }
    const morgen = wir(plusTage(w.datum, 1));
    if (morgen && !morgen.erg) { const ex = einer(k => k.ex && (k.spieler!.verein === morgen.h || k.spieler!.verein === morgen.a)); if (ex && z.chance(0.7)) los(ex, 'exgegner'); else if (z.chance(0.12)) los(einer(k => eigen(k) && elf.includes(k.spieler!.id)), 'vorspiel', { g: gegner(morgen) }); }
    const krank = einer(k => eigen(k) && k.spieler!.verletzt); if (krank) { const bis = krank.spieler!.verletzt!.bis, t = tageZwischen(w.datum, bis); if (t > 1 && t <= 4) los(krank, 'zurueck'); else if (t > 14 && z.chance(0.08)) los(krank, 'verletzt', { tag: zeige(bis) }); }
    // Vertrauliches: Hinweise, die der Nutzer sonst erst später oder gar nicht bekäme
    if (z.chance(0.14)) { const s = kader(w, w.verein).filter(s => s.zufrieden < 52 && erwachsen(w, s) && !l.some(k => k.spieler === s)).sort((a, b) => a.zufrieden - b.zufrieden)[0]; if (s && lange(w, `tipp/${s.id}`, 45) && einmal(w, 'tipp', 14)) { m.zuletzt[`tipp/${s.id}`] = w.datum; los(einer(k => eigen(k) || k.rolle === 'cotrainer'), 'tipp', { s: s.name }, s.id); } }
    const v = w.vorstand?.vertrauen ?? 60; if ((v > 76 || v < 44) && z.chance(0.12)) { const k = einer(k => oben(w, k)); if (k && einmal(w, 'lage', 30)) los(k, v > 76 ? 'gutelage' : 'schlechtelage'); }
    if (z.chance(0.1)) { const s = kader(w, w.verein).find(s => s.verletzt && erwachsen(w, s) && (t => t > 1 && t <= 8)(tageZwischen(w.datum, s.verletzt.bis))), k = s && einer(k => k.rolle === 'arzt' || k.rolle === 'physio'); if (k) los(k, 'arztgut', { s: s.name, tag: zeige(s.verletzt!.bis) }, s.id); }
    if (!ruhe(w) && z.chance(0.07)) { const s = kader(w, w.verein).filter(s => !elf.includes(s.id) && !s.verletzt && s.form > 3 && erwachsen(w, s)).sort((a, b) => b.form - a.form)[0], k = s && einer(k => ['cotrainer', 'athletiktrainer', 'analyst'].includes(k.rolle ?? '')); if (k) los(k, 'formtipp', { s: s.name }, s.id); }
    if (z.chance(0.05)) { const b = bedarf(w, w.verein)[0], k = b && einer(k => k.id.startsWith('t/') || k.rolle === 'sportdirektor'); if (k && einmal(w, 'luecke', 45)) los(k, 'luecke', { pos: b.pos }); }
    if (z.chance(0.03)) los(einer(k => eigen(k) && k.spieler!.form > 6), 'form');
    if (!n && z.chance(0.13)) { const k = einer(k => !k.ex); if (k) { const x = k.spieler ? zeitraum(w, w.verein) ?? 'alltag' : null; if (!x) los(k, z.chance(0.3) ? 'kaffee' : 'kollege'); else if (x === 'alltag' || einmal(w, `${x}/${k.id}`, 60)) los(k, x === 'alltag' && z.chance(0.2) ? 'bitte' : x); } }
  }
  if (z.chance(0.05)) { const k = einer(k => k.ex); if (k && lange(w, `ex/${k.id}`, 50)) { m.zuletzt[`ex/${k.id}`] = w.datum; const s = k.spieler!; los(k, w.verein && !istSpieler(w) && s.zufrieden < 52 ? 'exrueck' : 'exgruss', { v: vereinsName(w, s.verein!), pos: s.pos }); } }
}
/** Der Tag eines Fußballers: Mitspieler schreiben von gleich zu gleich, der Trainer über Aufstellung und Leistung. */
function alsSpieler(w: Welt, z: Zufall, frei: Kontakt[], los: (k: Kontakt | undefined, a: Anlass, e?: Record<string, string>, spieler?: string) => void, einer: (f: (k: Kontakt) => unknown) => Kontakt | undefined, zahl: () => number) {
  const wir = (tag: string) => spieleAm(w, tag).find(s => s.h === w.verein || s.a === w.verein), gegner = (s: { h: string; a: string }) => vereinsName(w, s.h === w.verein ? s.a : s.h), elf = w.vereine[w.verein].taktik.elf, mit = (k: Kontakt) => k.spieler && !k.ex;
  const chef = () => frei.find(k => meinTrainer(w, k.id)), gestern = wir(plusTage(w.datum, -1)), morgen = wir(plusTage(w.datum, 1));
  los(frei.find(k => mit(k) && geburtstag(w, k.spieler!)), 'mitgeburtstag');
  if (gestern?.erg) {
    const d = ausgang(w, gestern), g = gegner(gestern), ich = w.ich!.spiele.find(x => x.id === gestern.id), schuetze = frei.find(k => mit(k) && gestern.ereignisse?.some(e => e.art === 'tor' && e.spieler === k.spieler!.id));
    if (ich?.note !== undefined && (ich.note >= 7.3 || ich.note <= 5.7) && z.chance(0.6)) los(chef(), ich.note >= 7.3 ? 'trainerlob' : 'trainerkritik');
    if (ich?.tore && z.chance(0.8)) los(einer(mit), 'mitglueckwunsch'); else if (schuetze && d >= 0 && z.chance(0.5)) los(schuetze, 'mittor'); else if (d && z.chance(0.35)) los(einer(k => mit(k) && elf.includes(k.spieler!.id)), d > 0 ? 'mitsieg' : 'mitniederlage', { g });
  }
  if (morgen && !morgen.erg) {
    const ex = einer(k => k.ex && (k.spieler!.verein === morgen.h || k.spieler!.verein === morgen.a)), t = chef();
    if (t && z.chance(0.35) && prognose(w, morgen) === 'startelf') los(t, 'trainerelf', { g: gegner(morgen) }); if (ex && z.chance(0.7)) los(ex, 'exgegner'); else if (z.chance(0.12)) los(einer(k => mit(k) && elf.includes(k.spieler!.id)), 'mitvorspiel', { g: gegner(morgen) });
  }
  const krank = einer(k => mit(k) && k.spieler!.verletzt); if (krank) { const bis = krank.spieler!.verletzt!.bis, t = tageZwischen(w.datum, bis); if (t > 1 && t <= 4) los(krank, 'mitzurueck'); else if (t > 14 && z.chance(0.08)) los(krank, 'mitverletzt', { tag: zeige(bis) }); }
  if (zahl() || !z.chance(0.13)) return; const fit = (k: Kontakt) => mit(k) && !k.spieler!.verletzt && !w.spieler[w.ich!.id]?.verletzt, k = (z.chance(0.75) && einer(fit)) || einer(k => !!k.rolle || fit(k)); if (!k) return; if (!k.spieler) return los(k, 'kollege');
  const x = zeitraum(w, w.verein) ?? 'alltag'; if (x === 'alltag' || einmal(w, `${x}/${k.id}`, 60)) los(k, x === 'alltag' ? 'mitalltag' : x === 'sommer' ? 'mitsommer' : x === 'lager' ? 'mitlager' : x);
}
/** Einmal pro Woche nähern oder entfernen sich alle ein wenig. Frühere Spieler verlieren sich ohne Kontakt langsam aus den Augen. */
export function messengerwoche(w: Welt) {
  const m = ergaenzeMessenger(w), da = new Set<string>();
  for (const k of personen(w)) { da.add(k.id); const x = k.ex ? k.naehe - 0.35 : k.naehe + (ziel(w, k.id, k.spieler) - k.naehe) * 0.1; if (k.ex && x < FERN) da.delete(k.id); else m.naehe[k.id] = Math.round(x * 10) / 10; }
  for (const id of Object.keys(m.naehe)) if (!da.has(id)) delete m.naehe[id];
}
const geburtstag = (w: Welt, s: Spieler) => s.geb.slice(5) === w.datum.slice(5) && !['geschätzt', 'erzeugt'].includes(s.herkunft.geb);

/** Antworten auf das, was der Nutzer am Vortag geschrieben hat */
function reagiere(w: Welt, l: Kontakt[], z: Zufall) {
  for (const c of w.messenger!.chats) {
    const f = c.frage; if (!f || c.zeilen.at(-1)!.datum >= w.datum) continue; delete c.frage; const k = l.find(k => k.id === c.id); if (!k) continue;
    if (f.startsWith('echo/')) { zeile(w, c, false, f.slice(5)); continue; }
    zeile(w, c, false, auskunft(w, k, f as Frage, z));
  }
}
/** Die Auskunft stimmt immer mit der Lage überein. Namen nennt nur, wer dem Nutzer sehr nahesteht. */
function auskunft(w: Welt, k: Kontakt, f: Frage, z: Zufall): string {
  const s = k.spieler, sag = (x: keyof typeof REAKTION) => z.aus(REAKTION[x]);
  switch (f) {
    case 'trainersicht': { const v = w.ich?.trainer ?? 50; return sag(v >= 62 ? 'sichtgut' : v < 42 ? 'sichtschlecht' : 'sichtmittel'); }
    case 'lob': { const neu = einmal(w, `lob/${k.id}`, 14); if (neu) wirke(w, k, 3, 2); return sag(neu ? 'lob' : 'lobwieder'); }
    case 'mut': { const noetig = !s || s.zufrieden < 68 || s.form < 0; if (einmal(w, `mut/${k.id}`, 14)) wirke(w, k, noetig ? 3 : 1, noetig ? 2.5 : 0.5); return sag(noetig ? 'mut' : 'mutunnoetig'); }
    case 'geburtstag': wirke(w, k, 4, 1.5); return sag('geburtstag');
    case 'befinden': if (einmal(w, `befinden/${k.id}`, 14)) wirke(w, k, 2); return s ? sag(s.zufrieden > 72 ? 'gut' : s.zufrieden < 55 ? 'schlecht' : 'mittel') : sag('personal');
    case 'stimmung': { const t = kader(w, w.verein), x = t.reduce((a, s) => a + s.zufrieden, 0) / (t.length || 1), wer = k.naehe >= 72 && !istSpieler(w) ? t.filter(y => y !== s && y.zufrieden < 55 && erwachsen(w, y)).sort((a, b) => a.zufrieden - b.zufrieden)[0] : undefined; return `${sag(x > 70 ? 'teamgut' : x < 58 ? 'teamschlecht' : 'teammittel')}${wer ? ` Um ${wer.name} solltest du dich kümmern, er ist unzufrieden.` : ''}`; }
    case 'rueckhalt': { const v = w.vorstand?.vertrauen ?? 60; return sag(v > 66 ? 'obengut' : v < 44 ? 'obenschlecht' : 'obenmittel'); }
    case 'verletzte': { const t = kader(w, w.verein).filter(s => s.verletzt && erwachsen(w, s)).sort((a, b) => a.verletzt!.bis.localeCompare(b.verletzt!.bis)); return t.length ? `${t.slice(0, 5).map(s => `${s.name}: voraussichtlich am ${zeige(s.verletzt!.bis)} zurück.`).join(' ')}${t.length > 5 ? ` Dazu ${t.length - 5} weitere.` : ''}` : sag('keine'); }
  }
}
/** Womit der Nutzer diese Person anschreiben kann */
export function fragenAn(w: Welt, k: Kontakt): Frage[] {
  const s = k.spieler, l: Frage[] = s && geburtstag(w, s) && lange(w, `gratuliert/${k.id}`, 300) ? ['geburtstag'] : [];
  if (meinTrainer(w, k.id)) return ['trainersicht', 'stimmung'];
  if (k.ex) return [...l, 'befinden', 'lob']; if (s) return [...l, 'befinden', 'lob', 'mut', 'stimmung'];
  return [...(oben(w, k) ? ['rueckhalt' as const] : []), ...(k.rolle === 'arzt' || k.rolle === 'physio' ? ['verletzte' as const] : []), ...(k.id.startsWith('t/') || ['cotrainer', 'torwarttrainer', 'athletiktrainer', 'physio'].includes(k.rolle ?? '') ? ['stimmung' as const] : []), 'befinden', 'lob'];
}
export const fragetext = (w: Welt, f: Frage): string => (istSpieler(w) && UNTER_SPIELERN[f]) || FRAGEN[f].text;
/** Antwortmöglichkeiten auf die jüngste Nachricht einer Person */
export const kurzantworten = (c: Messengerchat): Kurzantwort[] => c.anlass ? ANLAESSE[c.anlass as Anlass]?.antworten ?? [] : [];

/* ---------- Was der Nutzer tut ---------- */
export type Messengeraktion = { art: 'gelesen'; id: string } | { art: 'antworte'; id: string; nr: number } | { art: 'schreibe'; id: string; frage: Frage; text?: string };
export function messenger(w: Welt, a: Messengeraktion): null {
  ergaenzeMessenger(w); const c = chatVon(w, a.id); if (a.art === 'gelesen') { if (c) delete c.neu; return null; }
  const k = kontakte(w).find(k => k.id === a.id); if (!k) throw new Error('Zu dieser Person hast du zurzeit keinen engen Kontakt.');
  if (a.art === 'antworte') {
    const r = c && kurzantworten(c)[a.nr]; if (!r) throw new Error('Diese Antwort gibt es nicht mehr.'); zeile(w, c, true, r.text); delete c.anlass; delete c.neu; if (r.echo) c.frage = `echo/${r.echo}`; wirke(w, k, r.nah, r.laune); return null;
  }
  if (!fragenAn(w, k).includes(a.frage)) throw new Error('Diese Nachricht passt hier nicht.'); if (c?.frage) throw new Error('Warte zuerst auf die Antwort.');
  const text = (a.text ?? '').trim() || fragetext(w, a.frage); if (text.length > 500) throw new Error('Eine Nachricht darf höchstens 500 Zeichen haben.');
  if (a.frage === 'geburtstag') w.messenger!.zuletzt[`gratuliert/${k.id}`] = w.datum; const n = chat(w, k); zeile(w, n, true, text); n.frage = a.frage; delete n.anlass; delete n.neu; return null;
}

/* ---------- Verbindung zur Mail ---------- */
/** Spieler mit gutem Verhältnis schreiben ihr Anliegen in den Messenger statt eine Mail. Die Nachricht selbst bleibt in `w.post`, damit Antworten und Folgen gleich sind. */
export function leiteWeiter(w: Welt, s: Spieler, p: Nachricht) {
  const k = w.messenger && kontakte(w).find(k => k.spieler === s && !k.ex); if (!k) return; p.chat = true; p.gelesen = true; const c = chat(w, k); delete c.anlass; zeile(w, c, false, p.text, { post: p.id }); w.messenger!.zuletzt[k.id] = w.datum;
}
const NACH_ANTWORT: Partial<Record<Antwort['art'], number>> = { versprechen: 4, entschuldigen: 4, plan: 4, abschied: 3, weitermachen: 2, hart: -8, gehen: -8 };
/** Nach einer Antwort auf das Anliegen eines Spielers ändert sich auch das Verhältnis. */
export function nachAntwort(w: Welt, p: Nachricht, nr: number, folge: string) {
  const m = w.messenger, a = p.antworten?.[nr]; if (!m || !p.spieler || !a) return; const id = `s/${p.spieler}`, d = NACH_ANTWORT[a.art]; if (d && m.naehe[id] !== undefined) m.naehe[id] = klemme(m.naehe[id] + d);
  const c = p.chat && chatVon(w, id); if (c) { zeile(w, c, true, a.text); c.hinweis = folge; delete c.neu; }
}
