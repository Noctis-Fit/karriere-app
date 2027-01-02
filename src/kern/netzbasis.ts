/**
 * Grundlage der drei simulierten Netzwerke Meckerecke, Linsensalat und Zappelfilm: Konten, Reichweite und Beiträge aus der Spielwelt.
 * Alles bleibt auf dem Gerät. Es gibt keine Verbindung zu echten Netzwerken.
 */
import { kader } from './aufstellung.ts';
import { tageZwischen } from './datum.ts';
import { marktwert } from './markt.ts';
import { HAEUSER, haushandle, hausVon, startkonten } from './medienhaeuser.ts';
import { TUERSPALT, mitarbeiter, vereinsreporter } from './grashalmteam.ts';
import { FANS } from './medientexte.ts';
import { ALLTAG, FOTOTEXTE, KLAENGE, KOMMENTARE, FILMTEXTE, type Laune } from './netztexte.ts';
import { gastgeberVon, SHOWS, showVon } from './showdaten.ts';
import { ROLLEN } from './stab.ts';
import type { Beitrag, Form, Kommentar, Motiv, Netz, Netzname, Rolle, Spieler, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

/** `anteil`: Reichweite im Vergleich zu Linsensalat, `merke`: so viele Beiträge bleiben gespeichert */
export const NETZE: Record<Netzname, { name: string; zeichen: number; anteil: number; merke: number }> = {
  meckerecke: { name: 'Meckerecke', zeichen: 280, anteil: 0.35, merke: 120 }, linsensalat: { name: 'Linsensalat', zeichen: 500, anteil: 1, merke: 90 }, zappelfilm: { name: 'Zappelfilm', zeichen: 300, anteil: 0.6, merke: 50 },
};
export const NETZNAMEN = Object.keys(NETZE) as Netzname[];
export const MAX_FOTOS = 10;
export const netzVon = (b: Beitrag): Netzname => b.netz ?? 'meckerecke';
const schlicht = (t: string) => t.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
export const tag = (name: string) => `#${schlicht(name.replace(/^\d+\. /, '').replace(/\b(FC|SV|VfL|VfB|TSG|1899|SC|FSV|04|05|09|07)\b/g, '')) || schlicht(name)}`;
export const handleVon = (name: string) => schlicht(name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '')).slice(0, 22) || 'konto';

/* ---------- Konten ---------- */
/** Kennung eines Kontos: `ich`, `v/Verein`, `s/Spieler`, `f/Fan` oder `p/Name` für Presse, Talkrunden und Trainer */
export const kontoVon = (b: Pick<Beitrag, 'art' | 'name' | 'verein' | 'spieler'>) => b.art === 'ich' ? 'ich' : b.art === 'verein' && b.verein ? `v/${b.verein}` : b.art === 'spieler' && b.spieler ? `s/${b.spieler}` : b.art === 'fan' || b.art === 'gegner' ? `f/${b.name}` : `p/${b.art === 'presse' ? b.name.split(', ').at(-1) : b.name.split(', ')[0]}`;
export interface Konto { id: string; name: string; handle: string; art: 'ich' | 'verein' | 'spieler' | 'fan' | 'presse' | 'person'; bio: string; verifiziert: boolean; farbe: string; kurz: string; verein: string | null }
const FARBEN = ['#8a5a44', '#4a6b8a', '#6b5b95', '#5a7d5a', '#a0683c', '#7a4a5e', '#3f7f7a'];
const zeichen = (n: string) => n.split(/[\s_]+/).map(t => t[0] ?? '').join('').slice(0, 2).toUpperCase();
/** Löst eine Kennung auf. Beendet ein Spieler die Karriere, verschwindet sein Konto. */
export function konto(w: Welt, id: string): Konto | null {
  const [art, ...rest] = id.split('/'), wer = rest.join('/'), n = w.medien!.netz!;
  if (id === 'ich') return { id, name: w.nutzer, handle: n.handle, art: 'ich', bio: n.bio, verifiziert: true, farbe: w.vereine[w.verein]?.farbe ?? '#5b6470', kurz: zeichen(w.nutzer), verein: w.verein || null };
  if (art === 'v') { const v = w.vereine[wer]; return v ? { id, name: v.name, handle: handleVon(v.name), art: 'verein', bio: `Offizielles Konto im Spiel. Zuhause: ${v.stadion || 'unser Stadion'}.`, verifiziert: true, farbe: v.farbe, kurz: v.kurz, verein: wer } : null; }
  if (art === 's') { const s = w.spieler[wer]; if (!s) return null; const v = s.verein ? w.vereine[s.verein] : null; return { id, name: s.name, handle: handleVon(s.name), art: 'spieler', bio: v ? `Spieler bei ${v.name}. Simuliertes Konto.` : 'Zurzeit ohne Verein. Simuliertes Konto.', verifiziert: true, farbe: v?.farbe ?? '#5b6470', kurz: zeichen(s.name), verein: s.verein }; }
  if (art === 'p') { const p = medienkonto(id, wer) ?? person(w, id, wer); if (p) return p; }
  return { id, name: wer, handle: art === 'f' && !wer.includes(' ') ? wer : handleVon(wer), art: art === 'f' ? 'fan' : 'presse', bio: wer.startsWith('Fanlager ') ? 'Laut, treu und immer im Block.' : art === 'f' ? 'Fußball, mehr brauche ich nicht.' : 'Berichte und Meinungen aus der Fußballwelt.', verifiziert: art === 'p', farbe: FARBEN[Math.abs(streuwert(wer)) % FARBEN.length], kurz: zeichen(wer), verein: null };
}
function medienkonto(id: string, name: string): Konto | null { const sh = showVon(name), gg = gastgeberVon(name), y = SHOWS[(sh ?? gg)!]; if (y) return { id, name, handle: handleVon(name), art: 'presse', bio: sh ? y.bio : `Gastgeber von ${y.name}.`, verifiziert: true, farbe: y.farbe, kurz: sh ? y.kurz : zeichen(name), verein: null }; const m = mitarbeiter(name); if (m) return { id, name, handle: handleVon(name), art: 'presse', bio: `Grashalm Sport. ${m.thema}.`, verifiziert: true, farbe: HAEUSER.grashalm.farbe, kurz: zeichen(name), verein: null }; const h = hausVon(name), x = h && HAEUSER[h]; return x ? { id, name, handle: haushandle(name), art: 'presse', bio: x.bio, verifiziert: true, farbe: x.farbe, kurz: x.kurz, verein: null } : null; }
/** Trainer, Mitarbeiter und Scouts. Wer den Verein verlässt, behält sein Konto. */
function person(w: Welt, id: string, name: string): Konto | null {
  const als = (was: string, verein: string | null): Konto => ({ id, name, handle: handleVon(name), art: 'person', bio: `${was}. Simuliertes Konto.`, verifiziert: true, farbe: w.vereine[verein ?? '']?.farbe ?? '#5b6470', kurz: zeichen(name), verein });
  const v = Object.values(w.vereine).find(v => v.trainer === name), rolle = w.stab && (Object.keys(w.stab.personen) as Rolle[]).find(r => w.stab!.personen[r]!.name === name); if (v) return als(`Trainer von ${v.name}`, v.id); if (rolle) return als(`${ROLLEN[rolle].name} bei ${vereinsName(w, w.stab!.verein)}`, w.stab!.verein);
  if (w.scouting?.scouts.some(s => s.name === name)) return als(`Scout bei ${vereinsName(w, w.scouting.verein)}`, w.scouting.verein); return w.trainer?.[name] ? als('Trainer, zurzeit ohne Verein', null) : null;
}
const vereinsfans = (niveau: number) => 15_000 * Math.exp((niveau - 50) * 0.22);
/** Follower eines Kontos. Sie folgen aus Vereinsniveau und Marktwert und sind keine echten Zahlen. */
export function follower(w: Welt, id: string, netz: Netzname): number {
  const n = w.medien!.netz!, streu = 0.6 + (Math.abs(streuwert(`${id}/${netz}`)) % 1000) / 1250, q = NETZE[netz].anteil * streu;
  if (id === 'ich') return n.ich[netz]; if (id === `v/${n.vereinId}`) return n.verein[netz];
  if (id.startsWith('v/')) return Math.round(vereinsfans(w.vereine[id.slice(2)].niveau) * q);
  if (id.startsWith('s/')) return Math.round(400 + 12_000 * (marktwert(w, w.spieler[id.slice(2)]) / 1e6) ** 1.35 * q);
  const haus = id.startsWith('p/') ? hausVon(id.slice(2)) : undefined; if (haus) return Math.round(HAEUSER[haus].reichweite * NETZE[netz].anteil * (0.9 + streu * 0.1) * (id.slice(2) === HAEUSER[haus].name ? 1 : 0.3));
  const m = id.startsWith('p/') ? mitarbeiter(id.slice(2)) : undefined; if (m) return Math.round(m.reichweite * q);
  const show = id.startsWith('p/') ? showVon(id.slice(2)) ?? gastgeberVon(id.slice(2)) : undefined; if (show) return Math.round(SHOWS[show].reichweite * q);
  const p = id.startsWith('p/') ? person(w, id, id.slice(2)) : null; if (p) return Math.round((p.bio.startsWith('Trainer') ? vereinsfans(p.verein ? w.vereine[p.verein].niveau : 60) * 0.12 : 1800) * q);
  return Math.round((id.startsWith('p/') ? 420_000 : 900) * q);
}

/** Legt das Konto des Nutzers an und füllt die Netzwerke, auch bei älteren Spielständen. */
export function ergaenzeNetz(w: Welt) {
  const m = w.medien!, je = (f: (n: Netzname) => number) => Object.fromEntries(NETZNAMEN.map(n => [n, Math.round(f(n))])) as Record<Netzname, number>, neu = !m.netz;
  if (!m.netz) { const start = 2500 * Math.exp(((w.ruf ?? 60) - 50) * 0.13); m.netz = { handle: handleVon(w.nutzer), bio: 'Fußball ist mein Beruf und mein Leben.', ich: je(n => start * NETZE[n].anteil), verein: je(() => 0), vereinId: '', plus: je(() => 0), folgt: [], stumm: [], mag: [], gemerkt: [], geteilt: [], gesehen: [], angeheftet: {}, hinweise: [], chats: [], zuletzt: {} }; }
  const n = m.netz, land = meineLiga(w).land;
  // Mit dem Land wechseln die Konten mit Kürzel. Ältere Spielstände lösen dabei die früheren Redaktionen ab.
  if (n.land !== land) { n.folgt = n.folgt.filter(x => !/\/p\/(Rasenreport|Ballkurier|Flutlichtblatt|Grashalm Sport [A-Z]{2}|Wechselbude [A-Z]{2})$/.test(x)); for (const x of NETZNAMEN) for (const p of startkonten(w)) if (!n.land || /[ .][A-Za-z]{2}$/.test(p)) folge(n, `${x}/p/${p}`); n.land = land; }
  if (n.vereinId !== w.verein) { n.vereinId = w.verein; delete n.koop; if (w.verein) { n.verein = je(x => vereinsfans(w.vereine[w.verein].niveau) * NETZE[x].anteil); for (const x of NETZNAMEN) folge(n, `${x}/v/${w.verein}`); } if (n.reporter) folgeReportern(w, n); }
  if (!n.reporter) { n.reporter = true; folge(n, `meckerecke/p/${TUERSPALT}`); folgeReportern(w, n); }
  if (neu && w.verein) { const z = new Zufall(streuwert(`${w.saat}/netz/${w.verein}`)); for (const [netz, wer] of [['linsensalat', 'verein'], ['linsensalat', 'spieler'], ['linsensalat', 'fan'], ['zappelfilm', 'verein'], ['zappelfilm', 'spieler'], ['zappelfilm', 'fan'], ['zappelfilm', 'fan']] as const) alltag(w, z, netz, wer); }
}
/** Wer einen Verein übernimmt, folgt dort auch den Reportern, die über ihn berichten. */
const folgeReportern = (w: Welt, n: Netz) => { for (const m of vereinsreporter(w.verein)) folge(n, `meckerecke/p/${m.name}`); };
const folge = (n: Netz, x: string) => { if (!n.folgt.includes(x)) n.folgt.push(x); };
export const folgt = (w: Welt, netz: Netzname, id: string) => w.medien!.netz!.folgt.includes(`${netz}/${id}`);
export function melde(w: Welt, netz: Netzname, text: string, beitrag?: number) { const l = w.medien!.netz!.hinweise; l.unshift({ datum: w.datum, netz, text, ...(beitrag && { beitrag }), neu: true }); if (l.length > 60) l.length = 60; }

/* ---------- Beiträge ---------- */
/** Entfernt alte Beiträge, je Netzwerk getrennt. Angeheftetes, Highlights und Gemerktes bleiben. */
export function kuerze(w: Welt) {
  const m = w.medien!, n = m.netz, zahl: Record<Netzname, number> = { meckerecke: 0, linsensalat: 0, zappelfilm: 0 }, fest = new Set([...Object.values(n?.angeheftet ?? {}), ...(n?.gemerkt ?? [])]); let fotos = 0;
  m.beitraege = m.beitraege.filter(b => { const x = netzVon(b); if (b.foto && ++fotos > MAX_FOTOS) { delete b.foto; b.motive ??= ['stadion']; } if (b.highlight) return true; if (b.form === 'story' && tageZwischen(b.datum, w.datum) > (b.art === 'ich' ? 14 : 1)) return false; return fest.has(b.id) || ++zahl[x] <= NETZE[x].merke; });
  if (n) { const da = new Set(m.beitraege.map(b => b.id)); for (const k of ['mag', 'gemerkt', 'geteilt', 'gesehen'] as const) if (n[k].length > 40) n[k] = n[k].filter(i => da.has(i)); }
}
const fanname = (z: Zufall) => `${z.aus(FANS)}_${String(z.zahl(1, 99)).padStart(2, '0')}`;
export function kommentare(z: Zufall, netz: Netzname, laune: Laune, n: number): Kommentar[] {
  const l: Kommentar[] = [], pool = KOMMENTARE[netz], da = new Set<string>();
  for (let i = 0; i < n * 3 && l.length < n; i++) { const text = z.aus(pool[z.chance(0.65) ? laune : 'neutral']); if (da.has(text)) continue; da.add(text); l.push({ name: fanname(z), art: 'fan', text }); }
  return l;
}
interface Bild { netz: 'linsensalat' | 'zappelfilm'; motive: Motiv[]; form?: Form; chance?: number; laune?: Laune; fan?: true }
/** Welche Ereignisse auf Linsensalat und Zappelfilm landen, und mit welchen Bildern. Schlüssel: Thema und Absender. */
const SPIEGEL: Record<string, Bild[]> = {
  'sieg.verein': [{ netz: 'linsensalat', motive: ['tafel', 'jubel', 'kurve'] }, { netz: 'zappelfilm', motive: ['tor'], chance: 0.6 }], 'sieg.spieler': [{ netz: 'linsensalat', motive: ['jubel'], chance: 0.7 }], 'tore.spieler': [{ netz: 'linsensalat', motive: ['jubel'] }, { netz: 'zappelfilm', motive: ['tor'] }],
  'derbysieg.verein': [{ netz: 'linsensalat', motive: ['tafel', 'kurve', 'jubel'] }, { netz: 'zappelfilm', motive: ['kurve'] }], 'derbysieg.spieler': [{ netz: 'linsensalat', motive: ['kurve'] }],
  'remis.verein': [{ netz: 'linsensalat', motive: ['tafel'], laune: 'neutral' }], 'niederlage.verein': [{ netz: 'linsensalat', motive: ['tafel'], laune: 'schlecht' }],
  'zugang.verein': [{ netz: 'linsensalat', motive: ['trikot', 'stadion'] }, { netz: 'zappelfilm', motive: ['trikot'] }], 'zugang.spieler': [{ netz: 'linsensalat', motive: ['portrait'] }], 'abgang.verein': [{ netz: 'linsensalat', motive: ['portrait'], laune: 'neutral' }],
  'vertrag.spieler': [{ netz: 'linsensalat', motive: ['trikot'] }], 'geburtstag.spieler': [{ netz: 'linsensalat', motive: ['torte'], form: 'story' }], 'jubilaeum.spieler': [{ netz: 'linsensalat', motive: ['portrait', 'jubel'] }], 'comeback.spieler': [{ netz: 'linsensalat', motive: ['training'] }, { netz: 'zappelfilm', motive: ['training'] }], 'ausfall.spieler': [{ netz: 'linsensalat', motive: ['reha'], form: 'story' }],
  'ausbau.verein': [{ netz: 'linsensalat', motive: ['bau'] }], 'neutrainer.verein': [{ netz: 'linsensalat', motive: ['taktik'], laune: 'neutral' }], 'titel.verein': [{ netz: 'linsensalat', motive: ['pokal', 'jubel', 'kurve'] }, { netz: 'zappelfilm', motive: ['pokal'] }],
  'form.spieler': [{ netz: 'linsensalat', motive: ['jubel'], chance: 0.5 }, { netz: 'zappelfilm', motive: ['tor'], chance: 0.5 }], 'lobspieler.presse': [{ netz: 'zappelfilm', motive: ['tor'], fan: true }], 'geruecht.presse': [{ netz: 'linsensalat', motive: ['portrait'], chance: 0.4, laune: 'neutral' }, { netz: 'zappelfilm', motive: ['portrait'], chance: 0.25, laune: 'neutral' }], 'grosstransfer.presse': [{ netz: 'linsensalat', motive: ['trikot'] }, { netz: 'zappelfilm', motive: ['trikot'], chance: 0.5 }], 'sensation.presse': [{ netz: 'linsensalat', motive: ['tafel'] }], 'titel.presse': [{ netz: 'linsensalat', motive: ['pokal'] }], 'provokation.trainer': [{ netz: 'zappelfilm', motive: ['portrait'], fan: true, laune: 'neutral' }],
};
/** Eigener Zufallsschritt je Klang, passend zur Stimmung des Videos */
export const klangFuer = (z: Zufall, m: Motiv) => m === 'kurve' || m === 'pokal' ? 1 : m === 'tanz' || m === 'kabine' ? 2 : m === 'portrait' || m === 'reha' ? 3 : z.zahl(0, KLAENGE.length - 1);
/** Trägt ein Ereignis, das auf Meckerecke erschien, mit eigenem Text und Bild in die anderen Netzwerke. */
export function spiegle(w: Welt, z: Zufall, b: Beitrag, thema: string) {
  const s = b.spieler ? w.spieler[b.spieler] : undefined;
  for (const x of SPIEGEL[`${thema}.${b.art}`] ?? []) {
    if (x.chance !== undefined && !z.chance(x.chance)) continue; const pool = (x.netz === 'linsensalat' ? FOTOTEXTE : FILMTEXTE)[`${thema}.${b.art}`], fan = x.fan && fanname(z);
    const erg = b.text.match(/\d+:\d+/)?.[0], text = pool ? z.aus(pool).replace(/\{s\}/g, s?.name ?? '').replace(/\{v\}/g, b.verein ? vereinsName(w, b.verein) : '').replace(/\{t\}/g, b.verein ? w.vereine[b.verein]?.trainer ?? '' : '') : b.text;
    lege(w, z, { netz: x.netz, name: fan || b.name, art: fan ? 'fan' : b.art, ...(b.verein && { verein: b.verein }), ...(s && { spieler: s.id }), ...(b.geruecht && { geruecht: b.geruecht }), text: erg && pool && x.motive[0] === 'tafel' ? `${erg}. ${text}` : text, motive: x.motive, form: x.form, laune: x.laune ?? 'gut', likes: b.likes * (x.netz === 'linsensalat' ? 3 : 4.5) });
  }
}
type Neu = Omit<Beitrag, 'id' | 'datum' | 'kommentare'> & { netz: Netzname; laune: Laune };
export function lege(w: Welt, z: Zufall, { laune, ...n }: Neu): Beitrag {
  const m = w.medien!, zappelfilm = n.netz === 'zappelfilm', viral = zappelfilm && z.chance(0.06), form: Form | undefined = n.form ?? (zappelfilm ? 'video' : n.motive ? n.motive.length > 1 ? 'karussell' : 'foto' : 'text'), tags = [...new Set([...(n.verein && w.vereine[n.verein] ? [tag(w.vereine[n.verein].name)] : []), ...(n.text.match(/#[\p{L}\p{N}]+/gu) ?? [])])];
  const b: Beitrag = { ...n, id: m.nr++, datum: w.datum, form, tags, likes: Math.max(12, Math.round(n.likes * (viral ? 8 : 1) * (0.7 + z.next() * 0.6))), kommentare: form === 'story' ? [] : kommentare(z, n.netz, laune, z.zahl(2, 4)), ...(zappelfilm && { klang: n.klang ?? klangFuer(z, n.motive![0]) }), ...(viral && { viral }) };
  m.beitraege.unshift(b); return b;
}
/** Reichweite eines Vereins oder Spielers als übliche Zahl der Reaktionen */
export const ueblich = (w: Welt, id: string, netz: Netzname) => Math.max(20, follower(w, id, netz) * 0.03);
export function alltag(w: Welt, z: Zufall, netz: Netzname, wer: 'verein' | 'spieler' | 'fan', verein = w.verein) {
  const zuletzt = new Set(w.medien!.beitraege.slice(0, 60).map(b => b.text)), l = ALLTAG.filter(x => x.netz === netz && x.wer === wer && !zuletzt.has(x.text)); if (!l.length) return null; const x = z.aus(l), k = wer === 'spieler' ? kader(w, verein) : []; if (wer === 'spieler' && !k.length) return null;
  const s: Spieler | null = wer === 'spieler' ? z.aus(k) : null, name = s?.name ?? (wer === 'verein' ? vereinsName(w, verein) : fanname(z));
  return lege(w, z, { netz, name, art: wer, verein, ...(s && { spieler: s.id }), text: x.text, ...(x.motiv && { motive: [x.motiv as Motiv] }), ...(x.story && { form: 'story' as const }), laune: 'gut', likes: ueblich(w, s ? `s/${s.id}` : wer === 'verein' ? `v/${verein}` : `f/${name}`, netz) });
}
