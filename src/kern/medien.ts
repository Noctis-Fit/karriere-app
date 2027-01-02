/**
 * Social Media und Öffentlichkeit. Jeder Beitrag folgt aus einer Lage der Spielwelt: Ergebnisse, Tabelle, Wechsel, Stimmung.
 * Eigener Zufall, damit Beiträge den Ablauf der übrigen Spielwelt nicht verschieben.
 */
import { kader } from './aufstellung.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { istDerby } from './derbys.ts';
import { abloesefrei, marktwert, niveau, selbst, vereinbarung, zeigeGeld } from './markt.ts';
import { hausFuer, kontoname, reporter, sprecher } from './medienhaeuser.ts';
import { FANS, TALK, TEXTE } from './medientexte.ts';
import { geschuetzt } from './schutz.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import { spieleVonVerein } from './spielbuch.ts';
import type { Beitrag, Fragenart, Haus, Kommentar, Medien, Spiel, Spieler, Netzname, Stimme, Wechsel, Welt } from './typen.ts';
import { ergaenzeNetz, kuerze, NETZE, spiegle, tag } from './netzbasis.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';
import { wirkung } from './fans.ts';
import { abschiedstext, rivalitaet } from './trainerwelt.ts';
import { binIch, unterChef } from './trainerteam.ts';

const INTERIM = 'Interimstrainer', NORMAL = 60, FRIST = 14;
export const klemme = (x: number, a = 0, b = 100) => Math.min(b, Math.max(a, x));
type Felder = Partial<Record<'s' | 'v' | 'g' | 'e' | 't' | 'n' | 'x', string | number>>;
const fuelle = (t: string, f: Felder) => t.replace(/\{(\w)\}/g, (_, k: keyof Felder) => String(f[k] ?? ''));
export const wuerfel = (w: Welt, was: string) => new Zufall(streuwert(`${w.saat}/medien/${w.datum}/${was}/${w.medien!.nr}`));

/** Legt die Öffentlichkeit an, auch bei Spielständen aus früheren Versionen und nach einem Vereinswechsel. */
export function ergaenzeMedien(w: Welt) {
  const letzter = w.wechsel.reduce((n, x) => Math.max(n, x.id), 0);
  w.medien ??= { verein: w.verein, nr: 1, beitraege: [], fragen: [], stimmung: NORMAL, glaube: 70, wechsel: letzter, trainer: {}, wort: [], eigene: [], zuletzt: {} };
  const m = w.medien; ergaenzeNetz(w); if (m.verein === w.verein) return;
  // Die Stimmung bleibt beim alten Verein. Im neuen zählt die der dortigen Fans, ein Neuanfang mildert sie.
  const alt = w.vereine[m.verein]?.fans; if (alt) alt.stimmung = Math.round(m.stimmung * 10) / 10; m.stimmung = (NORMAL + (w.vereine[w.verein]?.fans?.stimmung ?? NORMAL)) / 2; m.verein = w.verein; m.wort = []; m.eigene = []; m.zuletzt = {}; delete m.ansage; for (const f of m.fragen) if (f.gewaehlt === undefined) f.frist = '';
  m.fragen = m.fragen.filter(f => f.frist);
}
export const fans = (m: Medien, d: number) => { m.stimmung = klemme(m.stimmung + d); };
export const vertrauen = (w: Welt, d: number) => { if (w.vorstand) w.vorstand.vertrauen = klemme(w.vorstand.vertrauen + d); };
export const laune = (s: Spieler | undefined, d: number) => { if (s) s.zufrieden = klemme(s.zufrieden + d); };
export const team = (w: Welt, d: number, ausser?: string) => { for (const s of kader(w, w.verein)) if (s.id !== ausser) laune(s, d); };

/* ---------- Beiträge ---------- */
export const fanname = (z: Zufall) => `${z.aus(FANS)}_${String(z.zahl(1, 99)).padStart(2, '0')}`;
/** Reaktionen passend zum Thema. `mix` nennt die Absender der Reihe nach. */
export function reaktionen(w: Welt, z: Zufall, thema: string, mix: Stimme[], f: Felder, verein: string, ohne?: string): Kommentar[] {
  const texte = new Set<string>(), namen = new Set<string>(), l: Kommentar[] = [], [ton, ersatz] = thema.split('|');
  for (const art of mix) {
    const pool = (TEXTE[`${ton}.${art}`] ?? TEXTE[`${ersatz ?? 'gut'}.${art}`] ?? []).filter(t => !texte.has(t)); if (!pool.length) continue;
    const t = z.aus(pool); let name = fanname(z);
    if (art === 'presse') name = reporter(w, z); else if (art === 'talk') name = z.aus(TALK); else if (art === 'vorstand') name = w.stab?.verein === verein && w.stab.personen.geschaeftsfuehrer ? `${w.stab.personen.geschaeftsfuehrer.name}, Geschäftsführung` : `Vereinsführung ${vereinsName(w, verein)}`;
    else if (art === 'spieler') { const k = kader(w, verein).filter(s => s.id !== ohne && !namen.has(s.name)); if (!k.length) continue; name = z.aus(k).name; }
    if (namen.has(name)) continue; texte.add(t); namen.add(name); l.push({ name, art, text: fuelle(t, f) });
  }
  return l;
}
interface Neu { thema: string; art: Stimme; name?: string; verein?: string; s?: Spieler; f?: Felder; mix?: Stimme[]; mixThema?: string; text?: string; wucht?: number; /** Medienhaus; ohne Angabe passt es zum Thema */ haus?: Haus; /** Sehr große Meldung */ gross?: boolean; extra?: Partial<Beitrag> }
export function poste(w: Welt, z: Zufall, n: Neu): Beitrag {
  const m = w.medien!, v = n.verein ?? w.verein, f: Felder = { v: vereinsName(w, v), ...(n.s && { s: n.s.name }), ...n.f };
  const name = n.name ?? (n.art === 'verein' ? vereinsName(w, v) : n.art === 'spieler' ? n.s!.name : n.art === 'talk' ? z.aus(TALK) : n.art === 'presse' ? kontoname(w, n.haus ?? hausFuer(z, n.thema, n.gross), v, n.gross) : fanname(z));
  // Reichweite: Bekannte Vereine und Spieler erreichen mehr Menschen.
  const basis = v && w.vereine[v] ? Math.exp((niveau(w, v) - 55) * 0.16) * 140 : 900, person = n.art === 'spieler' && n.s ? Math.exp((staerke(n.s) - niveau(w, v)) * 0.09) : n.art === 'presse' || n.art === 'talk' ? 0.35 : 1;
  const b: Beitrag = { id: m.nr++, datum: w.datum, name, art: n.art, ...(v && { verein: v }), ...(n.s && { spieler: n.s.id }), text: n.text ?? fuelle(z.aus(TEXTE[`${n.thema}.${n.art === 'spieler' ? 'selbst' : n.art}`]), f), likes: Math.max(12, Math.round(basis * person * (n.wucht ?? 1) * (0.6 + z.next() * 0.9))), kommentare: reaktionen(w, z, n.mixThema ?? n.thema, n.mix ?? ['fan', 'fan', 'fan'], f, v, n.s?.id), ...n.extra };
  if (v && w.vereine[v]) b.tags = [tag(w.vereine[v].name)];
  m.beitraege.unshift(b); spiegle(w, z, b, n.thema); kuerze(w); return b;
}
/** Wie `faellig`, merkt sich aber nichts */
export const faelligAb = (w: Welt, was: string, tage: number) => { const l = w.medien?.zuletzt[was]; return !l || tageZwischen(l, w.datum) >= tage; };
/** Darf ein Ereignis dieser Art wieder vorkommen? Merkt sich den Tag. */
export function faellig(w: Welt, was: string, tage: number) { const l = w.medien!.zuletzt[was]; if (l && tageZwischen(l, w.datum) < tage) return false; w.medien!.zuletzt[was] = w.datum; return true; }

/* ---------- Eigene Spiele ---------- */
export const eigeneSpiele = (w: Welt) => spieleVonVerein(w, w.verein).filter(s => s.erg);
/** Ausgang aus Sicht des eigenen Vereins: 1 Sieg, 0 Remis, -1 Niederlage */
export const ausgang = (w: Welt, s: Spiel) => Math.sign((s.erg![0] - s.erg![1]) || (s.elfer ? s.elfer[0] - s.elfer[1] : 0)) * (s.h === w.verein ? 1 : -1) || 0;
/** Länge der laufenden Serie ohne Sieg oder mit Siegen und Niederlagen in Folge */
export function serie(w: Welt) {
  const l = eigeneSpiele(w).slice(-12).map(s => ausgang(w, s)).reverse(), n = (f: (x: number) => boolean) => { const i = l.findIndex(x => !f(x)); return i < 0 ? l.length : i; };
  return { siege: n(x => x > 0), niederlagen: n(x => x < 0), sieglos: n(x => x <= 0) };
}
/** Nach einem eigenen Spiel: Verein, Spieler und Presse melden sich, die Stimmung der Fans folgt dem Ergebnis. */
export function medienspiel(w: Welt, s: Spiel) {
  const m = w.medien; if (!m || !w.verein) return; const z = wuerfel(w, s.id), heim = s.h === w.verein, g = heim ? s.a : s.h, d = ausgang(w, s), derby = istDerby(w.verein, g), tore = heim ? s.erg! : [s.erg![1], s.erg![0]];
  const vorteil = niveau(w, w.verein) - niveau(w, g) + (s.neutral ? 0 : heim ? 2.5 : -2.5), erwartet = 1 / (1 + 10 ** (-vorteil / 13)), hoch = Math.abs(tore[0] - tore[1]) >= 4, coup = d > 0 && erwartet < 0.3;
  fans(m, wirkung(w, w.verein, s));
  const f: Felder = { g: vereinsName(w, g), e: `${tore[0]}:${tore[1]}${s.elfer ? ` (Elfmeterschießen ${s.elfer[heim ? 0 : 1]}:${s.elfer[heim ? 1 : 0]})` : ''}` }, k = kader(w, w.verein), treffer = new Map<string, number>(); for (const e of s.ereignisse ?? []) if (e.art === 'tor' && e.spieler && w.spieler[e.spieler]?.verein === w.verein) treffer.set(e.spieler, (treffer.get(e.spieler) ?? 0) + 1);
  if (d > 0) {
    const thema = derby ? 'derbysieg' : 'sieg', fan = coup ? 'ueberraschung' : thema;
    poste(w, z, { thema, art: 'verein', f, mixThema: `${fan}|sieg`, mix: ['fan', 'fan', 'fan'], wucht: derby ? 2 : 1 }).kommentare.push(...reaktionen(w, z, `${thema}|sieg`, ['gegner'], f, g));
    const [id, n] = [...treffer].sort((a, b) => b[1] - a[1])[0] ?? [], held = id ? w.spieler[id] : z.aus(k); if (held) poste(w, z, { thema: (n ?? 0) >= 2 ? 'tore' : 'sieg', art: 'spieler', s: held, f: { ...f, n }, mixThema: (n ?? 0) >= 2 ? 'lobspieler' : 'spielerpost', mix: ['fan', 'fan', 'spieler'] });
    if (coup || z.chance(0.35)) poste(w, z, { thema: coup ? 'ueberraschung' : 'sieg', art: 'presse', f, mixThema: 'sieg', mix: ['fan', 'fan'] });
  } else if (d === 0) { poste(w, z, { thema: 'remis', art: 'verein', f, mix: ['fan', 'fan', 'gegner'] }); if (z.chance(0.25)) poste(w, z, { thema: 'remis', art: 'presse', f, mix: ['fan'] }); }
  else {
    poste(w, z, { thema: 'niederlage', art: 'verein', f, mixThema: hoch ? 'klatsche' : derby ? 'derbyniederlage' : 'niederlage', mix: ['fan', 'fan', 'fan'] }).kommentare.push(...reaktionen(w, z, derby ? 'derbyniederlage' : 'niederlage', ['gegner'], f, g));
    // Es melden sich Spieler, die Verantwortung übernehmen.
    const anfuehrer = [...k].sort((a, b) => b.attr[21] - a.attr[21]).slice(0, 4); if (anfuehrer.length && z.chance(0.55)) poste(w, z, { thema: 'niederlage', art: 'spieler', s: z.aus(anfuehrer), f, mix: ['fan', 'fan'] });
    if (hoch || z.chance(0.4)) poste(w, z, { thema: hoch ? 'klatsche' : 'niederlage', art: 'presse', f, mix: ['fan', 'fan'] });
  }
}

/* ---------- Täglich: Wechsel, Trainer, Spieler ---------- */
const summe = (x: Wechsel) => x.leihe ? 'auf Leihbasis' : x.abloese ? `für ${zeigeGeld(x.abloese)}` : 'ablösefrei';
function wechselbeitraege(w: Welt, z: Zufall) {
  const m = w.medien!, stand = m.wechsel, liga = meineLiga(w); let welt = 0;
  // Die Liste kann neueste oder älteste Einträge vorn haben, deshalb zählt die Kennung.
  for (const x of w.wechsel.filter(x => x.id > stand).sort((a, b) => a.id - b.id)) {
    m.wechsel = Math.max(m.wechsel, x.id); const s = w.spieler[x.spieler]; if (!s) continue; const f: Felder = { s: x.name, x: summe(x) };
    if (w.verein && x.nach === w.verein) {
      const wert = marktwert(w, s), n = niveau(w, w.verein), teuer = x.abloese > wert * 1.35 && x.abloese > w.vereine[w.verein].einnahmen * 0.05, schwach = staerke(s) < n - 5 && alter(s.geb, w.datum) > 22;
      poste(w, z, { thema: 'zugang', art: 'verein', f, s, mixThema: `${teuer ? 'zugangteuer' : schwach ? 'zugangschwach' : 'zugang'}|zugang`, mix: ['fan', 'fan', 'presse', 'spieler'], wucht: 1.6 }); fans(m, teuer ? -2 : schwach ? -1 : staerke(s) >= n ? 3 : 1);
      poste(w, z, { thema: 'zugang', art: 'spieler', s, verein: w.verein, f, mix: ['fan', 'fan', 'spieler'] });
    } else if (w.verein && x.von === w.verein) {
      const star = !!x.stamm && staerke(s) >= niveau(w, w.verein) - 1; poste(w, z, { thema: 'abgang', art: 'verein', s, f: { ...f, g: vereinsName(w, x.nach) }, mixThema: `${star ? 'abgangstar' : 'abgang'}|abgang`, mix: ['fan', 'fan', 'fan', 'presse'], wucht: 1.4 });
      const gut = !x.leihe && x.abloese > marktwert(w, s) * 1.25; if (!x.leihe) fans(m, star ? gut ? -3 : -7 : gut ? 1 : 0);
      const wort = m.wort.find(y => y.art === 'spieler' && y.wer === s.id && y.bis >= w.datum); if (wort && selbst(w, w.verein)) brich(w, z, wort, `${x.name} sollte bleiben. Das hattest du öffentlich gesagt.`);
    } else if (welt < 2 && !x.leihe && x.von && (x.abloese >= 60e6 || (x.abloese >= 4e6 && x.abloese > w.vereine[x.nach].einnahmen * 0.09 && w.vereine[x.nach].liga === liga.id))) { welt++; poste(w, z, { thema: 'grosstransfer', art: 'presse', gross: x.abloese >= 60e6, verein: x.nach, s, f: { ...f, g: vereinsName(w, x.von) }, mix: x.abloese >= 60e6 ? ['fan', 'fan', 'talk'] : ['fan', 'fan'] }); }
  }
}
/** Ein öffentliches Versprechen wurde gebrochen. */
function brich(w: Welt, z: Zufall, wort: Medien['wort'][0], text: string) {
  const m = w.medien!; m.wort = m.wort.filter(x => x !== wort); m.glaube = klemme(m.glaube - 18); fans(m, -5);
  poste(w, z, { thema: 'fuehrung', art: 'presse', text: `Wort gebrochen bei ${vereinsName(w, w.verein)}: ${text.replace('Das hattest du öffentlich gesagt.', 'So hatte es der Verein öffentlich angekündigt.')}`, mixThema: 'schlecht', mix: ['fan', 'fan', 'talk'], wucht: 1.5 });
  nachricht(w, 'Deine Glaubwürdigkeit leidet', `${text} Fans und Medien glauben dir jetzt weniger.`, false, 'Medienabteilung');
}
function trainerbeitraege(w: Welt, z: Zufall) {
  const m = w.medien!, neu: Record<string, string> = {};
  for (const id of meineLiga(w).vereine) {
    const t = w.vereine[id].trainer, alt = m.trainer[id]; neu[id] = t; if (!alt || alt === t || t === w.nutzer) continue;
    if (t === INTERIM && alt !== w.nutzer) {
      poste(w, z, { thema: 'entlassung', art: 'verein', verein: id, f: { t: alt }, ...((text = abschiedstext(w, id, alt)) => text && { text })(), mix: ['fan', 'fan', 'presse'] });
      const wort = id === w.verein && m.wort.find(x => x.art === 'trainer' && x.wer === alt && x.bis >= w.datum); if (wort && w.modus === 'sportdirektor') brich(w, z, wort, `${alt} sollte Trainer bleiben. Das hattest du öffentlich gesagt.`);
    } else if (t !== INTERIM) poste(w, z, { thema: 'neutrainer', art: 'verein', verein: id, f: { t }, mix: ['fan', 'fan', 'presse'] });
  }
  m.trainer = neu;
}
function spielertag(w: Welt, z: Zufall) {
  const tag = w.datum.slice(5);
  for (const s of kader(w, w.verein)) {
    if (s.geb.slice(5) === tag && tag !== '01-01' && s.herkunft.geb !== 'geschätzt') poste(w, z, { thema: 'geburtstag', art: 'spieler', s, f: { n: alter(s.geb, w.datum) }, mix: ['fan', 'fan', 'spieler'] });
    if (s.verletzt && tageZwischen(w.datum, s.verletzt.bis) > 40 && faellig(w, `ausfall/${s.id}`, 250)) poste(w, z, { thema: 'ausfall', art: 'spieler', s, mix: ['fan', 'fan', 'spieler'] });
    if (!s.verletzt && w.medien!.zuletzt[`ausfall/${s.id}`]) { delete w.medien!.zuletzt[`ausfall/${s.id}`]; poste(w, z, { thema: 'comeback', art: 'spieler', s, mix: ['fan', 'fan'] }); }
    const n = s.hist.filter(h => h.verein === w.verein).reduce((a, h) => a + h.sp + (h.pokal?.sp ?? 0), 0) + s.stat.sp + (s.pokal?.sp ?? 0); if (n && n % 100 === 0 && faellig(w, `jubilaeum/${s.id}`, 300)) poste(w, z, { thema: 'jubilaeum', art: 'spieler', s, f: { n }, mix: ['fan', 'fan', 'fan'] });
  }
}
export function medientag(w: Welt) {
  ergaenzeMedien(w); const m = w.medien!, z = wuerfel(w, 'tag');
  wechselbeitraege(w, z); trainerbeitraege(w, z); if (w.verein) spielertag(w, z);
  for (const f of m.fragen) if (f.gewaehlt === undefined && f.frist < w.datum) { f.gewaehlt = -1; f.folge = 'Du hast dich nicht geäußert. Die Medien haben sich ihren eigenen Reim darauf gemacht.'; fans(m, -1); }
  m.fragen = m.fragen.slice(0, 20); m.wort = m.wort.filter(x => x.bis >= w.datum); m.eigene = m.eigene.filter(x => tageZwischen(x.datum, w.datum) < 60);
  if (w.datum.endsWith('-06-30')) saisonfazit(w, z);
}
/** Am letzten Tag der Saison: Titel und die Abrechnung mit dem öffentlich ausgegebenen Ziel. */
function saisonfazit(w: Welt, z: Zufall) {
  const m = w.medien!, l = meineLiga(w), t = ligatabelle(l, w.spiele); if (!t[0].sp) return;
  poste(w, z, { thema: 'titel', art: t[0].verein === w.verein ? 'verein' : 'presse', gross: true, verein: t[0].verein, f: { x: `die Meisterschaft (${l.name})` }, mix: ['fan', 'fan', 'fan'], wucht: 3 });
  for (const p of w.pokale ?? []) if (p.sieger && (p.sieger === w.verein || p.name === 'Champions League')) poste(w, z, { thema: 'titel', art: p.sieger === w.verein ? 'verein' : 'presse', gross: true, verein: p.sieger, f: { x: `den Wettbewerb ${p.name}` }, mix: ['fan', 'fan'], wucht: 3 });
  if (!w.verein) return; const platz = t.findIndex(x => x.verein === w.verein) + 1; if (platz === 1) fans(m, 12);
  if (m.ansage?.saison === w.saison) {
    const da = platz <= m.ansage.platz; m.glaube = klemme(m.glaube + (da ? 12 : -14)); fans(m, da ? 4 : -7); vertrauen(w, da ? 3 : -5);
    poste(w, z, { thema: 'fuehrung', art: 'presse', text: da ? `Versprochen und gehalten: ${vereinsName(w, w.verein)} wollte mindestens Platz ${m.ansage.platz} und landet auf Platz ${platz}.` : `Große Worte, Platz ${platz}: ${vereinsName(w, w.verein)} verfehlt das selbst ausgerufene Ziel, mindestens Platz ${m.ansage.platz}.`, mixThema: da ? 'gut' : 'schlecht', mix: ['fan', 'fan', 'talk'] }); delete m.ansage;
  }
}

/* ---------- Wöchentlich: Gerüchte, Debatten und die übrige Liga ---------- */
const FRAGEN: Record<Fragenart, string[]> = {
  geruecht: ['Er bleibt bei uns.', 'Gerüchte kommentiere ich nicht.', 'Wenn die Summe stimmt, reden wir.'],
  forderung: ['Das klären wir intern.', 'So etwas gehört nicht in die Öffentlichkeit. Das weiß er.', 'Ich kann ihn verstehen.'],
  krise: ['Die Verantwortung trage ich.', 'Die Mannschaft muss jetzt liefern.', 'Wir bleiben ruhig und arbeiten weiter.'],
  trainer: ['Der Trainer steht nicht zur Debatte.', 'Wir erwarten jetzt Ergebnisse.', 'Dazu sage ich nichts.'],
  disziplin: ['Er zahlt eine Geldstrafe.', 'Ich spreche mit ihm unter vier Augen.', 'Er fehlt im nächsten Spiel.'],
  streit: ['Beide kommen zu mir ins Büro.', 'Training ist Emotion. Kein Thema.', 'Beide zahlen eine Strafe.'],
  interview: ['Das ist das Verdienst der Mannschaft.', 'Wir schauen nur auf das nächste Spiel.', 'Wir wollen ganz nach oben.'],
  provokation: ['Die Antwort geben wir auf dem Platz.', 'Dazu äußere ich mich nicht.', 'Dort nimmt man den Mund ganz schön voll.'],
};
const offeneFragen = (w: Welt) => w.medien!.fragen.filter(f => f.gewaehlt === undefined);
export function frage(w: Welt, z: Zufall, art: Fragenart, text: string, extra: { spieler?: string; zweiter?: string } = {}) {
  if (unterChef(w) && !w.interim) return; const m = w.medien!, name = reporter(w, z); if (offeneFragen(w).length >= 2) return;
  m.fragen.unshift({ id: m.nr++, art, datum: w.datum, frist: plusTage(w.datum, FRIST), name, text, antworten: FRAGEN[art], ...extra });
  nachricht(w, 'Die Medien wollen eine Antwort', `${name}, fragt: „${text}“ Antworten kannst du unter „Medien“ bis zum ${zeige(plusTage(w.datum, FRIST))}.`, false, 'Medienabteilung');
}
export const ruhe = (w: Welt) => ['06', '07'].includes(w.datum.slice(5, 7));
const landDes = (w: Welt, v: string) => w.ligen.find(l => l.id === w.vereine[v].liga)?.land;
/** Ein Verein, der sportlich und finanziell zu diesem Spieler passt */
export function interessent(w: Welt, z: Zufall, s: Spieler) {
  const st = staerke(s), wert = marktwert(w, s), l = w.ligen.flatMap(x => x.vereine).filter(id => id !== s.verein && !w.vereine[id].hauptverein && w.vereine[id].konto > wert * 0.7 && Math.abs(niveau(w, id) - st) < 4);
  return l.length ? z.gewichtet(l, id => landDes(w, id) === landDes(w, s.verein!) ? 3 : 1) : null;
}
function eigeneWoche(w: Welt, z: Zufall) {
  const m = w.medien!, k = kader(w, w.verein).filter(s => !s.leiheVon), n = niveau(w, w.verein), se = serie(w), t = ligatabelle(meineLiga(w), w.spiele), platz = t.findIndex(x => x.verein === w.verein) + 1, name = vereinsName(w, w.verein), sp = t[platz - 1].sp;
  if (!w.vereine[w.verein].fans) m.stimmung += (NORMAL - m.stimmung) * 0.04; m.glaube += (70 - m.glaube) * 0.01;
  vertrauen(w, (m.stimmung < 35 ? -0.6 : m.stimmung > 78 ? 0.3 : 0) * (w.amt === 'praesident' ? 2 : 1));
  if (ruhe(w)) return;
  // Spieler im Blickpunkt
  const stark = k.filter(s => s.form > 5 && s.stat.sp >= 4), schwach = k.filter(s => s.form < -4 && s.stat.sp >= 4 && staerke(s) >= n - 4);
  if (stark.length && z.chance(0.3) && faellig(w, 'lob', 14)) { const s = z.aus(stark); poste(w, z, { thema: 'lobspieler', art: 'presse', s, mix: ['fan', 'fan', 'spieler'] }); laune(s, 1); }
  if (schwach.length && se.siege < 2 && z.chance(0.35) && faellig(w, 'kritik', 14)) { const s = z.aus(schwach); poste(w, z, { thema: 'kritikspieler', art: 'presse', s, mix: ['fan', 'fan', 'talk', 'spieler'] }); laune(s, -2); }
  // Unzufriedene Spieler werden öffentlich laut, disziplinierte seltener.
  const erwachsen = k.filter(s => !geschuetzt(w, s) && !binIch(w, s.id)), laut = erwachsen.filter(s => s.zufrieden < 38 && !s.verletzt && !s.versprochen);
  if (laut.length && z.chance(0.4) && faellig(w, 'forderung', 35)) { const s = z.gewichtet(laut, x => 110 - x.attr[19]); poste(w, z, { thema: 'forderung', art: 'spieler', s, mix: ['fan', 'fan', 'presse', 'vorstand'], mixThema: 'forderung|schlecht' }); frage(w, z, 'forderung', `${s.name} zeigt öffentlich Unzufriedenheit. Wie gehst du damit um?`, { spieler: s.id }); }
  const leicht = erwachsen.filter(s => s.attr[19] < 55 && s.zufrieden < 58); if (leicht.length && z.chance(0.05) && faellig(w, 'disziplin', 120)) { const s = z.aus(leicht); poste(w, z, { thema: 'disziplin', art: 'presse', s, mix: ['fan', 'fan', 'vorstand'], mixThema: 'disziplin|schlecht' }); fans(m, -1); frage(w, z, 'disziplin', `Es heißt, ${s.name} halte sich nicht an die Regeln. Was sind die Folgen?`, { spieler: s.id }); }
  const hitzig = erwachsen.filter(s => s.attr[20] > 68); if (hitzig.length > 1 && se.sieglos >= 3 && z.chance(0.12) && faellig(w, 'streit', 120)) { const a = z.aus(hitzig), b = z.aus(hitzig.filter(x => x !== a)); poste(w, z, { thema: 'streit', art: 'presse', s: a, f: { x: b.name }, mix: ['fan', 'fan', 'fan'] }); frage(w, z, 'streit', `${a.name} und ${b.name} sollen aneinandergeraten sein. Wie reagierst du?`, { spieler: a.id, zweiter: b.id }); }
  const ende = k.filter(s => !binIch(w, s.id) && staerke(s) >= n && tageZwischen(w.datum, s.vertragBis) < 500 && s.zufrieden < 66); if (ende.length && z.chance(0.06) && faellig(w, 'interview', 60)) poste(w, z, { thema: 'interview', art: 'spieler', s: z.aus(ende), mix: ['fan', 'fan', 'fan'] });
  // Trainerdebatte und Kritik an der Führung nur bei wirklich schlechter Lage
  const tief = sp >= 6 && !!w.ziel && platz > w.ziel + 3, krise = se.niederlagen >= 3 || se.sieglos >= 5, tr = w.vereine[w.verein].trainer;
  if ((krise || tief) && se.siege < 2 && tr !== INTERIM && z.chance(krise && tief ? 0.8 : 0.35) && faellig(w, 'debatte', 21)) {
    poste(w, z, { thema: 'debatte', art: z.chance(0.5) ? 'talk' : 'presse', f: { t: tr, n: platz }, mix: ['fan', 'fan', 'vorstand'] }); fans(m, -1.5);
    if (w.modus === 'trainer' || w.vereint) frage(w, z, 'krise', `${name} steht auf Platz ${platz}. Wer trägt die Verantwortung?`); else frage(w, z, 'trainer', `Ist ${tr} noch der richtige Trainer?`);
  } else if (krise && z.chance(0.4) && faellig(w, 'krise', 28)) frage(w, z, 'krise', `Seit ${se.sieglos} Spielen kein Sieg. Was läuft falsch?`);
  if (m.stimmung < 36 && w.modus === 'sportdirektor' && z.chance(0.4) && faellig(w, 'fuehrung', 35)) { poste(w, z, { thema: 'fuehrung', art: 'presse', mix: ['fan', 'fan', 'vorstand'] }); vertrauen(w, -1); }
  if (se.siege >= 3 && z.chance(0.35) && faellig(w, 'erfolg', 45)) frage(w, z, 'interview', `${se.siege} Siege in Folge und Platz ${platz}. Wohin führt der Weg?`);
  const naechstes = w.spiele.find(s => !s.erg && (s.h === w.verein || s.a === w.verein)), g = naechstes && (naechstes.h === w.verein ? naechstes.a : naechstes.h);
  if (g && tageZwischen(w.datum, naechstes.datum) <= 7 && !!sprecher(w, g) && z.chance(istDerby(w.verein, g) ? 0.7 : rivalitaet(w, w.vereine[g].trainer, w.vereine[w.verein].trainer) ? 0.5 : 0.06) && faellig(w, 'provokation', 30)) { poste(w, z, { thema: 'provokation', art: 'trainer', name: `${w.vereine[g].trainer}, Trainer ${vereinsName(w, g)}`, verein: g, f: { v: name }, mix: ['fan', 'fan', 'fan'] }); frage(w, z, 'provokation', `Hast du die Worte von ${w.vereine[g].trainer} vor dem Spiel gegen ${vereinsName(w, g)} gehört?`); }
}
/** Themen aus der übrigen Liga: Tabellenspitze, Tabellenende, Trainerdebatten, Überraschungen und Spieler in Form. */
function ligawoche(w: Welt, z: Zufall) {
  if (ruhe(w)) return; const l = meineLiga(w), t = ligatabelle(l, w.spiele); if (t[0].sp < 4) return; const ab = plusTage(w.datum, -7), staerken = new Map(l.vereine.map(id => [id, niveau(w, id)])), rang = [...l.vereine].sort((a, b) => staerken.get(b)! - staerken.get(a)!);
  const coup = w.spiele.filter(s => s.erg && s.datum >= ab && s.liga === l.id && s.h !== w.verein && s.a !== w.verein && s.erg[0] !== s.erg[1]).map(s => { const [v, g] = s.erg![0] > s.erg![1] ? [s.h, s.a] : [s.a, s.h]; return { s, v, g, d: staerken.get(g)! - staerken.get(v)! }; }).sort((a, b) => b.d - a.d)[0];
  if (coup && coup.d > 6) poste(w, z, { thema: 'sensation', art: 'presse', verein: coup.v, f: { g: vereinsName(w, coup.g), e: `${Math.max(...coup.s.erg!)}:${Math.min(...coup.s.erg!)}` }, mix: ['fan', 'fan'] });
  const tiefe = t.map((x, i) => ({ v: x.verein, platz: i + 1, zuTief: i - rang.indexOf(x.verein) })).filter(x => x.v !== w.verein && x.zuTief >= 5 && w.vereine[x.v].trainer !== INTERIM && w.vereine[x.v].trainer !== w.nutzer); if (tiefe.length && z.chance(0.35)) { const x = z.aus(tiefe); if (faellig(w, `debatte/${x.v}`, 45)) poste(w, z, { thema: 'debatte', art: z.chance(0.5) ? 'talk' : 'presse', verein: x.v, f: { t: w.vereine[x.v].trainer, n: x.platz }, mix: ['fan', 'fan'] }); }
  if (z.chance(0.2) && faellig(w, 'liga', 28)) poste(w, z, { thema: 'liga', art: 'talk', verein: t[0].verein, f: { x: l.name }, mix: ['fan', 'fan'] });
  if (t[0].sp > 12 && z.chance(0.12) && faellig(w, 'keller', 45)) poste(w, z, { thema: 'keller', art: 'presse', verein: t.at(-1)!.verein, f: { x: l.name }, mixThema: 'niederlage', mix: ['fan'] });
  if (z.chance(0.4)) { const s = l.vereine.filter(v => v !== w.verein).flatMap(v => kader(w, v)).filter(s => s.form > 6 && s.stat.tore >= 5); if (s.length) { const x = z.aus(s); if (faellig(w, `form/${x.id}`, 60)) poste(w, z, { thema: 'form', art: 'spieler', s: x, verein: x.verein!, f: { n: x.stat.tore }, mix: ['fan', 'fan', 'spieler'], mixThema: 'form|spielerpost' }); } }
}
export function medienwoche(w: Welt) {
  ergaenzeMedien(w); const z = wuerfel(w, 'woche'), m = w.medien!; if (w.verein) eigeneWoche(w, z); ligawoche(w, z);
  if (w.datum.slice(5, 7) >= '01' && w.datum.slice(5, 7) <= '05' && z.chance(0.12) && faellig(w, 'frei', 30)) { const n = w.verein ? niveau(w, w.verein) : 70, l = Object.values(w.spieler).filter(s => s.verein && s.verein !== w.verein && abloesefrei(w, s) && !vereinbarung(w, s.id) && Math.abs(staerke(s) - n) < 5 && landDes(w, s.verein) === meineLiga(w).land); if (l.length) { const s = z.aus(l); poste(w, z, { thema: 'frei', art: 'presse', s, verein: s.verein!, f: { g: vereinsName(w, s.verein!) }, mixThema: 'wunsch', mix: ['fan', 'fan'] }); } }
  for (const [k, d] of Object.entries(m.zuletzt)) if (!k.startsWith('ausfall/') && tageZwischen(d, w.datum) > 400) delete m.zuletzt[k];
}

/** Entscheidungen des Nutzers, über die die Öffentlichkeit spricht. */
export function medienthema(w: Welt, thema: 'vertrag' | 'preis' | 'preisrunter' | 'investor' | 'sponsor' | 'ausbau', o: { s?: Spieler; x?: string } = {}) {
  if (!w.verein || !w.medien) return; ergaenzeMedien(w); const m = w.medien, z = wuerfel(w, thema);
  if (thema === 'vertrag') { const wichtig = staerke(o.s!) >= niveau(w, w.verein) - 1; fans(m, wichtig ? 2.5 : 0.3); if (wichtig || z.chance(0.4)) poste(w, z, { thema, art: 'spieler', s: o.s, mix: ['fan', 'fan', 'spieler'] }); return; }
  if (thema === 'preis' && w.vereine[w.verein].fans?.beirat) fans(m, -5); // Der Fanbeirat fühlt sich übergangen.
  fans(m, { preis: -6, preisrunter: 5, investor: -7, sponsor: -4, ausbau: 3 }[thema]);
  poste(w, z, { thema, art: thema === 'ausbau' ? 'verein' : 'presse', f: { x: o.x }, mix: thema === 'investor' ? ['fan', 'fan', 'fan', 'talk'] : ['fan', 'fan', 'fan'], wucht: 1.3 });
}

/* ---------- Antworten auf Medienfragen ---------- */
export function beantworteFrage(w: Welt, id: number, nr: number): string {
  const m = w.medien!, f = m.fragen.find(x => x.id === id); if (!f || !f.antworten[nr]) throw new Error('Diese Frage gibt es nicht.'); if (f.gewaehlt !== undefined) throw new Error('Diese Frage ist schon beantwortet.'); if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.');
  const z = wuerfel(w, `frage/${id}`), s = f.spieler ? w.spieler[f.spieler] : undefined, s2 = f.zweiter ? w.spieler[f.zweiter] : undefined, da = !!s && s.verein === w.verein, q = 0.4 + m.glaube / 100; let folge = '', gut = true;
  if (f.spieler && !da) folge = 'Der Spieler ist nicht mehr im Verein. Das Thema hat sich erledigt.';
  else switch (`${f.art}/${nr}`) {
    case 'geruecht/0': laune(s, 5 * q); fans(m, 2 * q); m.wort.push({ art: 'spieler', wer: s!.id, bis: plusTage(w.datum, 150) }); folge = `Die Fans sind beruhigt, ${s!.name} freut sich. Verkaufst du ihn in den nächsten fünf Monaten trotzdem, leidet deine Glaubwürdigkeit.`; break;
    case 'geruecht/1': folge = 'Das Gerücht bleibt im Umlauf, Schaden richtet es nicht an.'; break;
    case 'geruecht/2': laune(s, -6); fans(m, -2); gut = false; folge = `${s!.name} fühlt sich nicht mehr gebraucht. Andere Vereine wissen jetzt, dass du gesprächsbereit bist.`; if (selbst(w, w.verein)) s!.liste = true; break;
    case 'forderung/0': laune(s, 3); vertrauen(w, 0.5); folge = 'Der Vorstand schätzt deine ruhige Art. Der Spieler erwartet jetzt das Gespräch.'; break;
    case 'forderung/1': laune(s, -8); team(w, 0.6, s!.id); fans(m, 1); gut = z.chance(0.5); folge = `Die Mannschaft sieht klare Regeln, ${s!.name} ist verärgert.`; break;
    case 'forderung/2': laune(s, 9); team(w, -0.6, s!.id); vertrauen(w, -1); folge = `${s!.name} fühlt sich ernst genommen. Mitspieler fragen sich, ob man nur laut werden muss.`; break;
    case 'krise/0': team(w, 2.5); fans(m, 2.5); vertrauen(w, -1.5); folge = 'Die Mannschaft ist dir dankbar. Der Druck auf dich steigt.'; break;
    case 'krise/1': team(w, -2.5); fans(m, 1); gut = false; folge = 'Viele Fans geben dir recht. In der Kabine kommt der Satz schlecht an.'; break;
    case 'krise/2': fans(m, -1.5); vertrauen(w, 0.5); folge = 'Der Vorstand sieht es ähnlich. Ungeduldigen Fans reicht das nicht.'; break;
    case 'trainer/0': m.wort = m.wort.filter(x => x.art !== 'trainer'); m.wort.push({ art: 'trainer', wer: w.vereine[w.verein].trainer, bis: plusTage(w.datum, 60) }); team(w, 1.2); fans(m, m.stimmung < 45 ? -1.5 : 1); folge = 'Es kehrt etwas Ruhe ein. Entlässt du den Trainer in den nächsten zwei Monaten, leidet deine Glaubwürdigkeit.'; break;
    case 'trainer/1': team(w, -0.6); fans(m, 1.5); gut = false; folge = 'Die Aussage erhöht den Druck auf den Trainer und die Mannschaft.'; break;
    case 'trainer/2': fans(m, -1); gut = false; folge = 'Keine Antwort ist auch eine Antwort. Die Debatte geht weiter.'; break;
    case 'disziplin/0': laune(s, -4); team(w, 0.6, s!.id); fans(m, 1); folge = 'Angemessen, finden die meisten. Das Thema ist damit erledigt.'; break;
    case 'disziplin/1': laune(s, 3); fans(m, -0.5); folge = `${s!.name} dankt dir für das Vertrauen. Einige hätten sich eine Strafe gewünscht.`; break;
    case 'disziplin/2': laune(s, -9); s!.sperre += 1; vertrauen(w, 1); fans(m, 1); folge = `${s!.name} fehlt im nächsten Spiel. Der Vorstand begrüßt die klare Haltung.`; break;
    case 'streit/0': laune(s, 2); laune(s2, 2); folge = 'Die beiden sprechen sich aus.'; break;
    case 'streit/1': fans(m, 0.5); folge = 'Die Aufregung legt sich schnell.'; break;
    case 'streit/2': laune(s, -4); laune(s2, -4); team(w, 0.8, s!.id); vertrauen(w, 0.5); folge = 'Ein klares Zeichen an die Mannschaft. Beide Spieler sind verstimmt.'; break;
    case 'interview/0': team(w, 1.8); folge = 'Die Mannschaft freut sich über das Lob.'; break;
    case 'interview/1': vertrauen(w, 0.5); folge = 'Sachlich und unaufgeregt. Der Vorstand ist zufrieden.'; break;
    case 'interview/2': fans(m, 3.5); setzeAnsage(w); folge = `Die Fans träumen mit. Alle erwarten jetzt mindestens Platz ${m.ansage!.platz}. Am Saisonende wirst du daran gemessen.`; break;
    case 'provokation/0': fans(m, 1.5); team(w, 0.5); folge = 'Ein guter Satz. Die Vorfreude wächst.'; break;
    case 'provokation/1': folge = 'Damit ist die Sache für dich erledigt.'; break;
    case 'provokation/2': fans(m, 2.5); vertrauen(w, -1); gut = false; folge = 'Die Fans lieben es. Der Vorstand hätte sich mehr Zurückhaltung gewünscht.'; break;
  }
  f.gewaehlt = nr; f.folge = folge; if (!f.spieler || da) poste(w, z, { thema: 'gut', art: 'ich', name: w.nutzer, text: f.antworten[nr], mixThema: gut ? 'gut' : 'schlecht', mix: ['fan', 'fan', 'presse'] }); return folge;
}
/** Öffentliches Ziel: deutlich ehrgeiziger als das Saisonziel des Vorstands */
export const ansageplatz = (w: Welt) => Math.max(1, Math.min((w.ziel ?? 5) - 2, Math.round((w.ziel ?? 5) * 0.7)));
function setzeAnsage(w: Welt) { w.medien!.ansage ??= { saison: w.saison, platz: ansageplatz(w) }; }

/* ---------- Eigene Beiträge ---------- */
export type Ton = 'sachlich' | 'emotional' | 'provokant';
export const TOENE: Record<Ton, string> = { sachlich: 'Sachlich', emotional: 'Emotional', provokant: 'Provokant' };
export type Thema = 'sieg' | 'niederlage' | 'lob' | 'kritik' | 'schutz' | 'trainer' | 'ziel' | 'fans' | 'zugang' | 'frei';
export const THEMEN: Record<Thema, { name: string; spieler?: true; hinweis: string; text: Record<Ton, string> }> = {
  sieg: { name: 'Zum letzten Sieg', hinweis: 'Hebt die Laune der Mannschaft und der Fans.', text: { sachlich: 'Ein verdienter Sieg. Wir haben als Mannschaft gut gearbeitet und wissen, was wir noch besser machen müssen.', emotional: 'Was für ein Spiel! Ich bin stolz auf diese Mannschaft und auf euch da draußen.', provokant: 'Manche hatten uns schon abgeschrieben. Schönen Gruß.' } },
  niederlage: { name: 'Zur letzten Niederlage', hinweis: 'Kann den Ärger der Fans dämpfen.', text: { sachlich: 'Das war zu wenig. Wir analysieren die Fehler und werden im nächsten Spiel anders auftreten.', emotional: 'Diese Niederlage tut mir für euch leid. Ihr habt alles gegeben. Wir müssen euch etwas zurückgeben.', provokant: 'Über manche Entscheidung des Schiedsrichters sollte man heute noch einmal nachdenken.' } },
  lob: { name: 'Einen Spieler loben', spieler: true, hinweis: 'Freut den Spieler. Ohne gute Leistung wirkt das Lob unglaubwürdig.', text: { sachlich: '{s} arbeitet jeden Tag hart. Das sieht man auf dem Platz.', emotional: 'Was {s} gerade leistet, ist außergewöhnlich. Es ist ein Geschenk, mit ihm zu arbeiten.', provokant: 'Wer an {s} gezweifelt hat, darf sich jetzt gern melden.' } },
  kritik: { name: 'Einen Spieler kritisieren', spieler: true, hinweis: 'Verärgert den Spieler. Nervenstarke Spieler kann es anspornen.', text: { sachlich: 'Von {s} erwarten wir mehr. Das weiß er, und daran arbeiten wir.', emotional: 'Ich bin enttäuscht. {s} kann so viel mehr, und das muss er jetzt zeigen.', provokant: 'Wer so spielt wie {s} zuletzt, braucht sich über einen Platz auf der Bank nicht zu wundern.' } },
  schutz: { name: 'Einen Spieler in Schutz nehmen', spieler: true, hinweis: 'Hilft Spielern, die in der Kritik stehen.', text: { sachlich: 'Jeder Spieler hat schwächere Wochen. {s} hat unser volles Vertrauen.', emotional: '{s} ist einer von uns. Wer ihn angreift, greift uns alle an.', provokant: 'Die Kritik an {s} kommt von Leuten, die noch nie auf diesem Niveau gespielt haben.' } },
  trainer: { name: 'Dem Trainer den Rücken stärken', hinweis: 'Bringt Ruhe. Entlässt du ihn kurz danach, verlierst du Glaubwürdigkeit.', text: { sachlich: 'Wir sind von der Arbeit unseres Trainers überzeugt. Daran ändern einzelne Ergebnisse nichts.', emotional: 'Unser Trainer lebt diesen Verein. Wir gehen diesen Weg zusammen.', provokant: 'Die Trainerdebatte führen nur die, die uns nichts gönnen.' } },
  ziel: { name: 'Ein großes Ziel ausgeben', hinweis: 'Begeistert die Fans. Am Saisonende wirst du daran gemessen.', text: { sachlich: 'Wir trauen uns in dieser Saison mehr zu, als viele erwarten. Unser Ziel heißt mindestens Platz {n}.', emotional: 'Lasst uns gemeinsam träumen! Wir wollen mindestens Platz {n}, und wir wollen es mit euch schaffen.', provokant: 'Die Konkurrenz darf sich warm anziehen. Unter Platz {n} machen wir es nicht.' } },
  fans: { name: 'Den Fans danken', hinweis: 'Verbessert die Stimmung. Zu oft wiederholt, verliert es seine Wirkung.', text: { sachlich: 'Danke für eure Unterstützung zu Hause und auswärts. Sie hilft der Mannschaft sehr.', emotional: 'Ihr seid der Grund, warum wir das alles tun. Danke, dass ihr immer da seid!', provokant: 'Die besten Fans der Liga? Die Frage stellt sich nicht. Das seid ihr.' } },
  zugang: { name: 'Einen Neuzugang begrüßen', spieler: true, hinweis: 'Hilft dem neuen Spieler beim Ankommen.', text: { sachlich: 'Willkommen, {s}. Er passt sportlich und menschlich gut zu uns.', emotional: 'Herzlich willkommen in unserer Familie, {s}! Wir freuen uns riesig auf dich.', provokant: '{s} hätte überall hingehen können. Er hat sich für uns entschieden. Das sagt alles.' } },
  frei: { name: 'Freier Beitrag', hinweis: 'Ein Einblick in deinen Alltag. Hält dich im Gespräch, bewegt aber sonst wenig.', text: { sachlich: 'Guten Morgen vom Trainingsgelände. Heute steht viel auf dem Plan.', emotional: 'Kurz durchatmen, einmal über den Rasen schauen. Ich liebe diesen Beruf.', provokant: 'Andere reden. Wir arbeiten.' } },
};
/** Themen, die zur aktuellen Lage passen, mit den Spielern, die dafür infrage kommen. */
export function themen(w: Welt): { id: Thema; spieler: Spieler[] }[] {
  if (!w.verein || !w.medien) return []; const letztes = eigeneSpiele(w).at(-1), d = letztes && tageZwischen(letztes.datum, w.datum) <= 5 ? ausgang(w, letztes) : null, k = kader(w, w.verein), t = ligatabelle(meineLiga(w), w.spiele).find(x => x.verein === w.verein)!, l: { id: Thema; spieler: Spieler[] }[] = [];
  if (d === 1) l.push({ id: 'sieg', spieler: [] }); if (d === -1) l.push({ id: 'niederlage', spieler: [] });
  const neu = w.wechsel.filter(x => x.nach === w.verein && x.vollzogen && tageZwischen(x.termin, w.datum) <= 30).map(x => w.spieler[x.spieler]).filter(s => s?.verein === w.verein); if (neu.length) l.push({ id: 'zugang', spieler: neu });
  const nachForm = [...k].sort((a, b) => b.form - a.form || staerke(b) - staerke(a)); if (k.length) l.push({ id: 'lob', spieler: nachForm }, { id: 'kritik', spieler: [...nachForm].reverse().filter(s => !geschuetzt(w, s)) }); const muede = [...nachForm].reverse().filter(s => s.form < 0 && s.stat.sp > 0); if (muede.length) l.push({ id: 'schutz', spieler: muede });
  if (w.modus === 'sportdirektor' && !w.vereint && w.vereine[w.verein].trainer !== INTERIM) l.push({ id: 'trainer', spieler: [] });
  if (!w.medien.ansage && (w.ziel ?? 1) > 1 && t.sp < 24 && !ruhe(w)) l.push({ id: 'ziel', spieler: [] });
  l.push({ id: 'fans', spieler: [] }, { id: 'frei', spieler: [] }); return l;
}
/** Je Netzwerk ist ein eigener Beitrag am Tag möglich. */
export const postsperre = (w: Welt, netz: Netzname = 'meckerecke') => w.medien!.eigene.some(x => x.datum === w.datum && (x.netz ?? 'meckerecke') === netz) ? 'Heute hast du schon etwas veröffentlicht. Morgen geht es weiter.' : null;
export const vorlage = (w: Welt, t: Thema, ton: Ton, s?: Spieler) => fuelle(THEMEN[t].text[ton], { s: s?.name, n: ansageplatz(w) });

/** Veröffentlicht einen Beitrag des Nutzers. Wirkung und Reaktionen folgen aus Thema, Ton, Lage und Glaubwürdigkeit, nicht aus frei geändertem Text. */
export function veroeffentliche(w: Welt, o: { thema: Thema; ton: Ton; spieler?: string; text?: string; netz?: Netzname }): string {
  ergaenzeMedien(w); const m = w.medien!, wahl = themen(w).find(x => x.id === o.thema), T = THEMEN[o.thema]; if (!wahl || !TOENE[o.ton]) throw new Error('Dieses Thema passt gerade nicht.'); const netz = o.netz ?? 'meckerecke', zu = postsperre(w, netz); if (zu) throw new Error(zu);
  const s = T.spieler ? wahl.spieler.find(x => x.id === o.spieler) : undefined; if (T.spieler && !s) throw new Error('Wähle zuerst einen Spieler.');
  const text = (o.text ?? '').trim() || vorlage(w, o.thema, o.ton, s); if (text.length > NETZE[netz].zeichen) throw new Error(`Ein Beitrag darf höchstens ${NETZE[netz].zeichen} Zeichen haben.`);
  const z = wuerfel(w, 'eigener'), woche = m.eigene.filter(x => tageZwischen(x.datum, w.datum) < 7).length, gleiche = m.eigene.filter(x => x.thema === o.thema && x.spieler === s?.id && tageZwischen(x.datum, w.datum) < 30).length;
  // Wer ständig schreibt oder sich wiederholt, wird weniger gehört. Fehlende Glaubwürdigkeit schwächt gute Worte.
  const q = (0.4 + m.glaube / 100) * (o.ton === 'sachlich' ? 0.75 : 1.15) / (1 + woche * 0.4 + gleiche * 0.8), frech = o.ton === 'provokant'; let gut = true, thema = frech ? 'provoziert' : 'gut', folge = ''; const mix: Stimme[] = ['fan', 'fan', 'presse'];
  switch (o.thema) {
    case 'sieg': team(w, 1.5 * q); fans(m, 2.5 * q); mix.push('spieler', 'gegner'); folge = 'Mannschaft und Fans freuen sich mit dir.'; break;
    case 'niederlage': if (frech) { fans(m, 1.5 * q); vertrauen(w, -2); mix.push('vorstand', 'talk'); folge = 'Einige Fans stimmen dir zu. Der Vorstand hält Kritik am Schiedsrichter für unnötig.'; } else { fans(m, (o.ton === 'emotional' ? 3 : 2) * q); mix.push('gegner'); folge = 'Der Ärger der Fans lässt etwas nach.'; } break;
    case 'lob': { const passt = s!.form > -1.5; laune(s, (passt ? 6 : 3) * q); if (!passt) { gut = false; fans(m, -1.5); m.glaube = klemme(m.glaube - 2); } else fans(m, 0.8 * q); mix.push('spieler'); folge = passt ? `${s!.name} freut sich über das öffentliche Lob.` : `${s!.name} freut sich, viele Fans können das Lob aber nicht nachvollziehen.`; break; }
    case 'kritik': { const verdient = s!.form < -1.5, hart = o.ton === 'sachlich' ? 0.7 : frech ? 1.5 : 1; laune(s, -9 * hart); const spornt = s!.attr[22] >= 70; s!.form = klemme(s!.form + (spornt ? 1.5 : -1.5), -10, 10); if (verdient) fans(m, 1); else { fans(m, -2.5); team(w, -1.2 * hart, s!.id); } gut = verdient && !frech; mix.push('spieler', 'talk'); folge = `${s!.name} ist verärgert${spornt ? ', will es dir aber zeigen' : ' und verunsichert'}. ${verdient ? 'Nach den letzten Leistungen können viele Fans deine Worte verstehen.' : 'Mitspieler und Fans halten die Kritik für unfair.'}`; break; }
    case 'schutz': laune(s, 8 * q); s!.form = klemme(s!.form + 0.8 * q, -10, 10); team(w, 0.5 * q, s!.id); if (frech) fans(m, -1.5); mix.push('spieler'); folge = `${s!.name} spürt dein Vertrauen.${frech ? ' Manche Fans fühlen sich angegriffen.' : ''}`; break;
    case 'trainer': m.wort = m.wort.filter(x => x.art !== 'trainer'); m.wort.push({ art: 'trainer', wer: w.vereine[w.verein].trainer, bis: plusTage(w.datum, 60) }); team(w, 1 * q); if (m.stimmung < 42) { fans(m, -1.5); gut = false; } else fans(m, 1 * q); mix.push('spieler', 'talk'); folge = 'Du hast dich festgelegt. Entlässt du den Trainer in den nächsten zwei Monaten, leidet deine Glaubwürdigkeit.'; break;
    case 'ziel': setzeAnsage(w); fans(m, 4 * q); team(w, 0.8 * q); if (frech) vertrauen(w, -1); mix.push('vorstand', 'gegner', 'talk'); folge = `Die Fans sind begeistert. Am Saisonende wirst du an Platz ${m.ansage!.platz} gemessen.`; break;
    case 'fans': fans(m, (gleiche ? 0.6 : 2.5) * q); gut = gleiche < 3; mix.push('fan'); folge = gleiche ? 'Der Dank kommt an, wirkt aber langsam wie Routine.' : 'Die Fans danken es dir.'; break;
    case 'zugang': laune(s, 5 * q); fans(m, 1 * q); mix.push('spieler'); folge = `${s!.name} fühlt sich willkommen.`; break;
    case 'frei': fans(m, 0.6 * q); folge = 'Dein Beitrag ist online.'; break;
  }
  if (!gut) thema = 'schlecht'; if (frech && gut) vertrauen(w, -0.5); if (frech && !mix.includes('gegner')) mix.push('gegner');
  m.eigene.push({ datum: w.datum, thema: o.thema, ...(s && { spieler: s.id }), ...(o.netz && { netz }) });
  poste(w, z, { thema: 'gut', art: 'ich', name: w.nutzer, text, ...(s && { s }), mixThema: `${thema}|${gut ? 'gut' : 'schlecht'}`, mix, wucht: frech ? 1.8 : 1.1 }); return folge;
}
