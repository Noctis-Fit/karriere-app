/** Was der Nutzer in den Netzwerken tun kann, und was sich dort Tag für Tag von selbst ergibt. */
import { geschuetzt } from './schutz.ts';
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen } from './datum.ts';
import { misch, type Einmischung } from './fehden.ts';
import { buche } from './finanzen.ts';
import { streue } from './geruechte.ts';
import { abloesefrei, bedarf, vereinbarung, zeigeGeld } from './markt.ts';
import { ausgang, eigeneSpiele, faellig, fanname, fans, klemme, laune, poste as presse, ruhe, serie, team, veroeffentliche, vertrauen, wuerfel, type Thema, type Ton } from './medien.ts';
import { alltag, follower, klangFuer, kommentare, konto, kontoVon, kuerze, lege, melde, NETZE, NETZNAMEN, netzVon, tag } from './netzbasis.ts';
import { ABSICHTEN, ANTWORTEN, CHATANTWORT, FANPOST, FIRMEN, KLAENGE, LIVEFRAGEN, SPIELTAG, UMFRAGEN, type Absicht, type Laune, type Umfrageart } from './netztexte.ts';
import type { Beitrag, Chat, Eigenvideo, Filter, Form, Motiv, Netzname, Umfrage, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import { zeitraum } from './leben.ts';
import type { Zeitraum } from './lebenstexte.ts';
import type { Zufall } from './zufall.ts';

export const MOTIVE: Record<Motiv, string> = { talk: 'Sonntagsgrätsche', show: 'Sofakonferenz', presse: 'Pressekonferenz', tafel: 'Anzeigetafel', jubel: 'Jubel', tor: 'Torszene', kurve: 'Fankurve', stadion: 'Stadion', training: 'Training', trick: 'Balltrick', kabine: 'Kabine', tanz: 'Kabinentanz', trikot: 'Trikot', portrait: 'Porträt', taktik: 'Taktiktafel', bus: 'Mannschaftsbus', pokal: 'Pokal', torte: 'Torte', reha: 'Aufbautraining', bau: 'Baustelle',
  strand: 'Strand', pool: 'Pool', berge: 'Berge', schnee: 'Schnee', flug: 'Abflug', stadt: 'In der Stadt', cafe: 'Café', kueche: 'Küche', grill: 'Grillen', zocken: 'Konsole', hund: 'Mit Hund', golf: 'Golf', fitness: 'Kraftraum', lager: 'Trainingslager', nacht: 'Nachts', auto: 'Auto' };
/** Pokal und Anzeigetafel stehen nur zur Wahl, wenn es dafür einen Anlass gibt. */
const PAUSE: Partial<Record<Motiv, Zeitraum[]>> = { strand: ['sommer', 'winter'], pool: ['sommer'], berge: ['sommer'], schnee: ['winter'], flug: ['sommer', 'winter'], lager: ['lager'] };
/** Urlaubsbilder gibt es nur in den Pausen. */
export const eigeneMotive = (w: Welt): Motiv[] => (Object.keys(MOTIVE) as Motiv[]).filter(m => PAUSE[m] ? !!w.verein && PAUSE[m].includes(zeitraum(w, w.verein) ?? 'alltag') : m === 'nacht' || m === 'auto' || m === 'talk' || m === 'show' || m === 'presse' ? false : m === 'pokal' ? w.archiv.some(a => a.pokale?.some(p => p.sieger === w.verein) || Object.values(a.tabellen).some(t => t[0]?.verein === w.verein)) : m === 'tafel' ? eigeneSpiele(w).length > 0 : m === 'bau' ? !!w.vereine[w.verein]?.finanzen?.bau.length : m !== 'torte' && m !== 'reha');
export const FILTER: Record<Filter, string> = { normal: 'Ohne', gold: 'Goldene Stunde', grau: 'Schwarzweiß', nacht: 'Nacht' };
const FORMEN: Record<Netzname, Form[]> = { meckerecke: ['text', 'foto'], linsensalat: ['foto', 'karussell', 'story'], zappelfilm: ['video'] };
const netz = (w: Welt) => w.medien!.netz!, finde = (w: Welt, id: number) => { const b = w.medien!.beitraege.find(x => x.id === id); if (!b) throw new Error('Dieser Beitrag wurde inzwischen gelöscht.'); return b; };
const schalte = <T>(l: T[], x: T) => { const i = l.indexOf(x); if (i < 0) l.push(x); else l.splice(i, 1); return i < 0; };
/** Ereignisse, die unabhängig vom Verein eine Pause brauchen */
const bereit = (w: Welt, was: string, tage: number) => { const l = netz(w).zuletzt[was]; return !l || tageZwischen(l, w.datum) >= tage; };
const nutze = (w: Welt, was: string, tage: number) => { if (!bereit(w, was, tage)) return false; netz(w).zuletzt[was] = w.datum; return true; };
export const liveBereit = (w: Welt) => !!w.verein && bereit(w, 'live', 7);

export interface NeuerBeitrag { netz: Netzname; form: Form; thema: Thema; ton: Ton; spieler?: string; text?: string; motive?: Motiv[]; foto?: string; video?: Eigenvideo; filter?: Filter; klang?: number; zitat?: number; duett?: boolean; umfrage?: { art?: Umfrageart; frage?: string; optionen?: string[] } }
export type Aktion =
  | { art: 'mag' | 'merke' | 'teile' | 'hefte' | 'loesche' | 'highlight'; id: number } | { art: 'magKommentar'; id: number; nr: number } | { art: 'stimme'; id: number; nr: number } | { art: 'kommentiere'; id: number; wie: keyof typeof ANTWORTEN; text?: string; auf?: number } | { art: 'bearbeite'; id: number; text: string }
  | { art: 'folge'; netz: Netzname; konto: string } | { art: 'stumm'; konto: string } | { art: 'gesehen'; ids: number[] } | { art: 'gelesen'; netz: Netzname; chat?: string } | { art: 'schreibe'; netz: Netzname; konto: string; absicht: Absicht; text?: string } | { art: 'fehde'; id: number; was: Einmischung } | { art: 'koop'; ja: boolean } | { art: 'live'; antworten: number[] } | { art: 'profil'; handle: string; bio: string } | { art: 'poste'; b: NeuerBeitrag };

/** Führt eine Aktion aus und gibt einen Hinweis zurück, wenn sie eine Folge hat. */
export function handle(w: Welt, a: Aktion): string | null {
  const n = netz(w);
  switch (a.art) {
    case 'mag': { const b = finde(w, a.id); return schalte(n.mag, b.id) ? geruechtDurchLike(w, b) : null; }
    case 'merke': return schalte(n.gemerkt, finde(w, a.id).id) ? 'Gemerkt. Du findest den Beitrag in deinem Profil.' : 'Nicht mehr gemerkt.';
    case 'teile': { const b = finde(w, a.id); if (b.art === 'ich') throw new Error('Eigene Beiträge kannst du anheften, aber nicht teilen.'); return schalte(n.geteilt, b.id) ? 'Mit deinen Followern geteilt.' : 'Nicht mehr geteilt.'; }
    case 'magKommentar': { const k = finde(w, a.id).kommentare[a.nr]; if (!k) throw new Error('Diesen Kommentar gibt es nicht.'); k.mag = !k.mag; return null; }
    case 'stimme': { const u = finde(w, a.id).umfrage; if (!u?.optionen[a.nr]) throw new Error('Diese Antwort gibt es nicht.'); if (u.meine !== undefined) throw new Error('Du hast schon abgestimmt.'); u.meine = a.nr; return null; }
    case 'kommentiere': return kommentiere(w, a);
    case 'hefte': { const b = eigener(w, a.id), x = netzVon(b); if (n.angeheftet[x] === b.id) { delete n.angeheftet[x]; return 'Nicht mehr angeheftet.'; } n.angeheftet[x] = b.id; return 'Oben in deinem Profil angeheftet.'; }
    case 'highlight': { const b = eigener(w, a.id); if (b.form !== 'story') throw new Error('Nur Storys können Highlights werden.'); b.highlight = !b.highlight; return b.highlight ? 'Als Highlight gespeichert.' : 'Kein Highlight mehr.'; }
    case 'bearbeite': { const b = eigener(w, a.id), t = a.text.trim(); if (tageZwischen(b.datum, w.datum) > 1) throw new Error('Beiträge lassen sich nur bis zum nächsten Tag bearbeiten.'); pruefeText(t, netzVon(b)); if (t !== b.text) { b.text = t; b.bearbeitet = true; b.tags = tags(w, t); } return null; }
    case 'loesche': return loesche(w, a.id);
    case 'folge': if (!konto(w, a.konto) || a.konto === 'ich') throw new Error('Diesem Konto kannst du nicht folgen.'); schalte(n.folgt, `${a.netz}/${a.konto}`); return null;
    case 'stumm': return schalte(n.stumm, a.konto) ? 'Stummgeschaltet. Beiträge dieses Kontos erscheinen nicht mehr im Feed.' : 'Nicht mehr stumm.';
    case 'gesehen': for (const i of a.ids) if (!n.gesehen.includes(i)) n.gesehen.push(i); return null;
    case 'gelesen': if (a.chat) { const c = n.chats.find(c => c.netz === a.netz && c.konto === a.chat); if (c) delete c.neu; } else for (const h of n.hinweise) if (h.netz === a.netz) delete h.neu; return null;
    case 'schreibe': return schreibe(w, a);
    case 'fehde': return misch(w, a.id, a.was);
    case 'koop': return kooperation(w, a.ja);
    case 'live': return live(w, a.antworten);
    case 'profil': { const h = a.handle.toLowerCase().replace(/[^a-z0-9_.äöüß]/g, '').slice(0, 24), bio = a.bio.trim().slice(0, 150); if (h.length < 3) throw new Error('Der Kontoname braucht mindestens drei Zeichen.'); n.handle = h; n.bio = bio; return 'Profil gespeichert.'; }
    case 'poste': return poste(w, a.b);
  }
  throw new Error('Unbekannte Aktion.');
}
const eigener = (w: Welt, id: number) => { const b = finde(w, id); if (b.art !== 'ich') throw new Error('Das ist nicht dein Beitrag.'); return b; };
const tags = (w: Welt, text: string) => [...new Set([...(w.verein ? [tag(vereinsName(w, w.verein))] : []), ...(text.match(/#[\p{L}\p{N}]+/gu) ?? [])])];
function pruefeText(t: string, x: Netzname) { if (!t) throw new Error('Der Text ist leer.'); if (t.length > NETZE[x].zeichen) throw new Error(`Ein Beitrag darf höchstens ${NETZE[x].zeichen} Zeichen haben.`); }

/** Ein „Gefällt mir“ für einen fremden Spieler bleibt nicht immer unbemerkt. */
function geruechtDurchLike(w: Welt, b: Beitrag) {
  const s = b.art === 'spieler' && b.spieler ? w.spieler[b.spieler] : undefined; if (!s || !w.verein || s.verein === w.verein || !s.verein || vereinbarung(w, s.id)) return null;
  const z = wuerfel(w, `like/${b.id}`); if (!z.chance(0.25) || !nutze(w, 'like', 30)) return null;
  presse(w, z, { thema: 'wunsch', art: 'presse', s, verein: w.verein, text: `${w.nutzer} gefällt ein Beitrag von ${s.name}. Zufall, oder plant ${vereinsName(w, w.verein)} einen Wechsel?`, mix: ['fan', 'fan'] }); return `Dein „Gefällt mir“ für ${s.name} ist aufgefallen. Erste Gerüchte machen die Runde.`;
}
function loesche(w: Welt, id: number) {
  const b = eigener(w, id), m = w.medien!, n = netz(w); m.beitraege = m.beitraege.filter(x => x !== b); for (const x of NETZNAMEN) if (n.angeheftet[x] === id) delete n.angeheftet[x]; n.hinweise = n.hinweise.filter(h => h.beitrag !== id);
  // Was provoziert hat, ist längst als Bildschirmfoto unterwegs.
  if (b.ton !== 'provokant' || !w.verein || tageZwischen(b.datum, w.datum) > 3 || !nutze(w, 'geloescht', 20)) return 'Beitrag gelöscht.';
  m.glaube = klemme(m.glaube - 3); presse(w, wuerfel(w, 'geloescht'), { thema: 'fuehrung', art: 'presse', text: `Gelöscht, aber nicht vergessen: Ein Beitrag von ${w.nutzer} macht als Bildschirmfoto die Runde.`, mixThema: 'schlecht', mix: ['fan', 'fan'] }); return 'Gelöscht. Bildschirmfotos davon sind aber schon im Umlauf.';
}
function kommentiere(w: Welt, a: Extract<Aktion, { art: 'kommentiere' }>) {
  const b = finde(w, a.id), A = ANTWORTEN[a.wie], text = (a.text ?? '').trim() || A?.text; if (!A) throw new Error('Unbekannte Antwort.'); if (text.length > 280) throw new Error('Ein Kommentar darf höchstens 280 Zeichen haben.');
  if (b.kommentare.filter(k => k.art === 'ich').length >= 3) throw new Error('Drei Kommentare unter einem Beitrag sind genug.');
  const z = wuerfel(w, `kommentar/${b.id}/${b.kommentare.length}`), auf = a.auf === undefined ? undefined : b.kommentare[a.auf], art = auf?.art ?? b.art, wer = auf?.name ?? b.name, m = w.medien!; if (auf?.art === 'ich') throw new Error('Das ist dein eigener Kommentar.');
  const pool = art === 'fan' || art === 'gegner' ? A.fan : art === 'spieler' ? A.spieler : A.andere, neu = [{ name: w.nutzer, art: 'ich' as const, text, ...(auf && { auf: auf.name }) }, ...(art === 'ich' ? [] : [{ name: wer, art, text: z.aus(pool), auf: w.nutzer }])];
  if (auf) { let i = a.auf! + 1; while (b.kommentare[i]?.auf) i++; b.kommentare.splice(i, 0, ...neu); } else b.kommentare.push(...neu);
  const s = art === 'spieler' ? w.spieler[b.art === 'spieler' && !auf ? b.spieler! : ''] ?? kader(w, w.verein).find(x => x.name === wer) : undefined; if (!w.verein) return null;
  if (s?.verein === w.verein && faellig(w, `kommentar/${s.id}`, 14)) { const d = { lob: 2, dank: 1.5, konter: -2.5, witz: 1 }[a.wie]; laune(s, d); return d > 0 ? `${s.name} freut sich über deinen Kommentar.` : `${s.name} hätte das lieber unter vier Augen besprochen.`; }
  if ((art === 'fan' || art === 'gegner') && faellig(w, 'fankommentar', 4)) { fans(m, a.wie === 'konter' ? -0.4 : 0.5); return null; }
  return null;
}

/* ---------- Eigene Beiträge ---------- */
/** Bildet eine Umfrage. Fertige Fragen beantworten die Fans nach der tatsächlichen Lage. */
function umfrage(w: Welt, z: Zufall, o: NonNullable<NeuerBeitrag['umfrage']>): Umfrage {
  const verteile = (g: number[]) => { const s = g.reduce((a, b) => a + b, 0), r = g.map(x => Math.round(x / s * 100)); r[0] += 100 - r.reduce((a, b) => a + b, 0); return r; }, streu = (x: number) => Math.max(0.05, x * (0.8 + z.next() * 0.4));
  if (o.art === 'spieler') { const l = kader(w, w.verein).sort((a, b) => b.form - a.form).slice(0, 4); return { optionen: l.map(s => s.name), stimmen: verteile(l.map(s => streu(12 + s.form))) }; }
  if (o.art === 'position') { const NAME: Record<string, string> = { TW: 'Tor', RV: 'Außenverteidigung', LV: 'Außenverteidigung', IV: 'Innenverteidigung', DM: 'Mittelfeld', ZM: 'Mittelfeld', OM: 'Mittelfeld', RA: 'Außenbahn', LA: 'Außenbahn', ST: 'Sturm' }, g = new Map<string, number>(); bedarf(w, w.verein).forEach((b, i) => { const x = NAME[b.pos]; g.set(x, Math.max(g.get(x) ?? 0, 10 - i)); }); for (const x of ['Sturm', 'Mittelfeld', 'Innenverteidigung', 'Außenbahn']) if (g.size < 4 && !g.has(x)) g.set(x, 1.5); const l = [...g].sort((a, b) => b[1] - a[1]).slice(0, 4); return { optionen: l.map(x => x[0]), stimmen: verteile(l.map(x => streu(x[1]))) }; }
  if (o.art === 'ziel') { const st = w.medien!.stimmung; return { optionen: ['Mehr als erwartet', 'Genau das Saisonziel', 'Es wird schwer'], stimmen: verteile([streu(st), streu(45), streu(100 - st)]) }; }
  const l = (o.optionen ?? []).map(x => x.trim()).filter(Boolean); if (l.length < 2 || l.length > 4 || l.some(x => x.length > 30)) throw new Error('Eine Umfrage braucht zwei bis vier Antworten mit höchstens 30 Zeichen.'); return { frage: (o.frage ?? '').trim().slice(0, 80), optionen: l, stimmen: verteile(l.map(() => streu(10))) };
}
function poste(w: Welt, o: NeuerBeitrag): string {
  const m = w.medien!, n = netz(w), x = o.netz; if (!FORMEN[x]?.includes(o.form)) throw new Error('Dieses Format gibt es hier nicht.'); if (!w.verein) throw new Error('Ohne Verein kannst du zurzeit nichts veröffentlichen.');
  const wahl = eigeneMotive(w), motive = (o.motive ?? []).filter(y => wahl.includes(y)).slice(0, 4), bild = o.form !== 'text'; if (bild && !motive.length && !o.foto && !o.video) throw new Error('Wähle zuerst ein Bild.'); if (o.form === 'karussell' && motive.length < 2) throw new Error('Ein Karussell braucht mindestens zwei Bilder.');
  if (o.foto && (x === 'zappelfilm' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.foto) || o.foto.length > 160_000)) throw new Error('Dieses Foto lässt sich nicht verwenden.');
  const v = bild ? o.video : undefined; if (v && (o.form === 'karussell' || o.foto || !/^v[a-z0-9-]{6,40}$/.test(v.id) || !(v.von >= 0) || !(v.dauer > 0 && v.dauer <= 60))) throw new Error('Dieses Video lässt sich nicht verwenden.');
  const z = wuerfel(w, `netz/${x}`), alt = o.zitat === undefined ? undefined : finde(w, o.zitat); if (o.umfrage?.art && !UMFRAGEN[o.umfrage.art]) throw new Error('Unbekannte Umfrage.'); const u = o.umfrage && { ...(o.umfrage.art && { frage: UMFRAGEN[o.umfrage.art] }), ...umfrage(w, z, o.umfrage) };
  const folge = veroeffentliche(w, { thema: o.thema, ton: o.ton, ...(o.spieler && { spieler: o.spieler }), ...(o.text && { text: o.text }), netz: x }), b = m.beitraege.find(y => y.art === 'ich')!;
  // Reichweite hängt an den eigenen Followern. Auf Zappelfilm kann ein Beitrag weit darüber hinaus laufen.
  const viral = x === 'zappelfilm' ? z.chance(o.ton === 'provokant' ? 0.16 : 0.1) : z.chance(0.03), q = (o.ton === 'sachlich' ? 0.8 : 1.15) * (bild && x === 'meckerecke' ? 1.2 : 1) * (o.form === 'story' ? 0.4 : 1);
  if (x !== 'meckerecke') { b.netz = x; b.kommentare = o.form === 'story' ? [] : [...b.kommentare.slice(0, 3), ...kommentare(z, x, 'gut', 3)]; }
  Object.assign(b, { form: o.form, ton: o.ton, tags: tags(w, b.text), likes: Math.max(20, Math.round(n.ich[x] * 0.06 * q * (viral ? 10 : 1) * (0.7 + z.next() * 0.6))) }, bild && { motive: motive.length ? motive : [v ? 'portrait' : 'stadion'], ...(o.foto && { foto: o.foto }), ...(v && { video: { id: v.id, von: v.von, dauer: v.dauer } }), filter: FILTER[o.filter!] ? o.filter : 'normal' }, x === 'zappelfilm' && !v && { klang: KLAENGE[o.klang ?? -1] ? o.klang : klangFuer(z, motive[0]) }, u && { umfrage: u }, viral && { viral: true }, alt && { zitat: auszug(w, alt), ...(o.duett && x === 'zappelfilm' && { duett: true }) });
  const plus = Math.round(b.likes * (viral ? 0.12 : 0.04)); n.ich[x] += plus; n.plus[x] += plus; if (u) fans(m, 0.5); if (viral) fans(m, 1);
  melde(w, x, `${zahl(b.likes)} Menschen werden deinen Beitrag voraussichtlich mögen. ${plus ? `${zahl(plus)} folgen dir neu.` : ''}`.trim(), b.id); kuerze(w); return viral ? `${folge} Dein Beitrag geht gerade durch die Decke!` : folge;
}
const zahl = (n: number) => n.toLocaleString('de');
const auszug = (w: Welt, b: Beitrag) => ({ id: b.id, name: b.name, text: b.text, ...(b.motive && { motiv: b.motive[0] }), farbe: konto(w, kontoVon(b))?.farbe ?? '#5b6470' });
function kooperation(w: Welt, ja: boolean) {
  const n = netz(w), k = n.koop; if (!k || !w.verein) throw new Error('Dieses Angebot gibt es nicht mehr.'); delete n.koop; if (!ja) return 'Angebot abgelehnt.';
  const z = wuerfel(w, 'koop'), b = lege(w, z, { netz: k.netz, name: w.nutzer, art: 'ich', verein: w.verein, text: k.text, werbung: k.firma, form: k.netz === 'zappelfilm' ? 'video' : k.netz === 'linsensalat' ? 'foto' : 'text', ...(k.netz !== 'meckerecke' && { motive: ['portrait' as const] }), laune: 'neutral', likes: n.ich[k.netz] * 0.035 });
  buche(w.vereine[w.verein], 'sponsoren', k.summe); fans(w.medien!, -0.8); melde(w, k.netz, `Deine Anzeige für ${k.firma} ist online.`, b.id); kuerze(w); return `${zeigeGeld(k.summe)} fließen in das Transferbudget. Einige Fans mögen keine Werbung.`;
}
export const livefragen = (w: Welt) => { const l = LIVEFRAGEN.map((_, i) => i), z = wuerfel({ ...w, medien: { ...w.medien!, nr: 0 } }, 'live'); return Array.from({ length: 4 }, () => l.splice(z.zahl(0, l.length - 1), 1)[0]); };
function live(w: Welt, antworten: number[]) {
  if (!liveBereit(w)) throw new Error('Einen Livestream gibt es höchstens einmal pro Woche.'); const l = livefragen(w), m = w.medien!, n = netz(w), summe = [0, 0, 0]; if (antworten.length !== l.length) throw new Error('Beantworte zuerst alle Fragen.');
  const a = l.map((f, i) => { const x = LIVEFRAGEN[f].antworten[antworten[i]]; if (!x) throw new Error('Diese Antwort gibt es nicht.'); x.w.forEach((d, j) => { summe[j] += d; }); return x; }); nutze(w, 'live', 7);
  fans(m, summe[0]); vertrauen(w, summe[1]); team(w, summe[2]); const plus = Math.round(n.ich.zappelfilm * (0.01 + Math.max(0, summe[0]) * 0.004)) + 20; n.ich.zappelfilm += plus; n.plus.zappelfilm += plus;
  const b = lege(w, wuerfel(w, 'aufzeichnung'), { netz: 'zappelfilm', name: w.nutzer, art: 'ich', verein: w.verein, text: `Aufzeichnung meines Livestreams: „${a[0].text}“ #Fragestunde`, motive: ['portrait'], klang: 3, laune: summe[0] > 1 ? 'gut' : 'neutral', likes: n.ich.zappelfilm * 0.05 }); kuerze(w); melde(w, 'zappelfilm', `Dein Livestream ist als Aufzeichnung online. ${zahl(plus)} folgen dir neu.`, b.id);
  return summe[0] > 1.5 ? 'Ein starker Auftritt. Die Fans feiern dich.' : summe[0] < 0 ? 'Der Livestream kam bei den Fans nicht gut an.' : 'Der Livestream kam ordentlich an.';
}

/* ---------- Direktnachrichten ---------- */
const chat = (w: Welt, x: Netzname, id: string): Chat => { const l = netz(w).chats; let c = l.find(c => c.netz === x && c.konto === id); if (!c) l.unshift(c = { netz: x, konto: id, zeilen: [] }); else l.unshift(...l.splice(l.indexOf(c), 1)); if (l.length > 30) l.length = 30; return c; };
/** Welche Nachrichten zu diesem Konto passen */
export function absichten(w: Welt, id: string): Absicht[] { const s = id.startsWith('s/') ? w.spieler[id.slice(2)] : null; if (!s) return id === 'ich' ? [] : ['gruss']; return s.verein === w.verein && w.verein ? ['lob', 'mut'] : w.verein ? ['lob', 'interesse'] : ['lob']; }
function schreibe(w: Welt, a: Extract<Aktion, { art: 'schreibe' }>) {
  if (!konto(w, a.konto) || !absichten(w, a.konto).includes(a.absicht)) throw new Error('Diese Nachricht passt hier nicht.'); const text = (a.text ?? '').trim() || ABSICHTEN[a.absicht].text; if (text.length > 500) throw new Error('Eine Nachricht darf höchstens 500 Zeichen haben.');
  const c = chat(w, a.netz, a.konto); if (c.offen) throw new Error('Warte zuerst auf die Antwort.'); c.zeilen.push({ datum: w.datum, ich: true, text }); if (c.zeilen.length > 40) c.zeilen.splice(0, c.zeilen.length - 40); c.offen = a.absicht; return null;
}
/** Am nächsten Tag kommt die Antwort. Unzufriedene Spieler verraten dabei etwas über ihre Lage. */
function antworteChats(w: Welt) {
  for (const c of netz(w).chats) {
    if (!c.offen || c.zeilen.at(-1)!.datum >= w.datum) continue; const z = wuerfel(w, `chat/${c.konto}`), s = c.konto.startsWith('s/') ? w.spieler[c.konto.slice(2)] : null, eigen = !!s && !!w.verein && s.verein === w.verein, art = c.offen as Absicht; delete c.offen; if (!konto(w, c.konto)) continue;
    let l: readonly string[] = CHATANTWORT.fan;
    if (!s) l = c.konto.startsWith('v/') ? CHATANTWORT.verein : c.konto.startsWith('p/') ? CHATANTWORT.presse : CHATANTWORT.fan;
    else if (art === 'interesse') { l = !s.verein ? CHATANTWORT.frei : abloesefrei(w, s) || tageZwischen(w.datum, s.vertragBis) < 300 ? CHATANTWORT.auslauf : s.zufrieden < 50 || s.liste ? CHATANTWORT.offen : CHATANTWORT.treu; if (w.verein && s.verein && !geschuetzt(w, s) && z.chance(0.15)) streue(w, z, z.aus(['krawall', 'wechselbude', 'koffer'] as const), true, { art: 'wunsch', spieler: s.id, verein: s.verein, ziel: w.verein }); }
    else { const frisch = !eigen || faellig(w, `chat/${s.id}`, 14), mut = art === 'mut'; l = mut ? s.zufrieden > 72 && s.form >= 0 ? CHATANTWORT.mutunnoetig : CHATANTWORT.mut : frisch ? CHATANTWORT.lob : CHATANTWORT.lobwieder; if (eigen && frisch) { laune(s, l === CHATANTWORT.mutunnoetig ? 0.5 : 2.5); if (mut && s.form < 0) s.form = klemme(s.form + 0.5, -10, 10); } }
    c.zeilen.push({ datum: w.datum, ich: false, text: z.aus(l) }); c.neu = true;
  }
}

/* ---------- Was von selbst geschieht ---------- */
const stimmung = (w: Welt): Laune => { const s = w.medien!.stimmung; return s > 66 ? 'gut' : s < 42 ? 'schlecht' : 'neutral'; };
export function netztag(w: Welt) {
  const n = netz(w), z = wuerfel(w, 'netztag'); antworteChats(w); if (n.koop && n.koop.frist < w.datum) delete n.koop; if (!w.verein) return;
  const heute = w.spiele.find(s => s.datum === w.datum && !s.erg && (s.h === w.verein || s.a === w.verein)), likes = follower(w, `v/${w.verein}`, 'linsensalat') * 0.012;
  if (heute && nutze(w, 'spieltag', 1)) lege(w, z, { netz: 'linsensalat', name: vereinsName(w, w.verein), art: 'verein', verein: w.verein, form: 'story', motive: [heute.a === w.verein ? 'bus' : 'stadion'], text: z.aus(SPIELTAG).replace('{g}', vereinsName(w, heute.h === w.verein ? heute.a : heute.h)), laune: 'gut', likes });
  else if (z.chance(0.4)) { const x = z.aus(['linsensalat', 'linsensalat', 'zappelfilm', 'zappelfilm', 'meckerecke'] as const); alltag(w, z, x, x === 'meckerecke' ? 'fan' : z.aus(['verein', 'spieler', 'spieler', 'fan'] as const)); }
  if (z.chance(0.12)) { const l = meineLiga(w).vereine.filter(v => v !== w.verein); if (l.length) alltag(w, z, z.aus(['linsensalat', 'zappelfilm'] as const), z.aus(['verein', 'spieler'] as const), z.aus(l)); }
  kuerze(w);
}
export function netzwoche(w: Welt) {
  const n = netz(w), m = w.medien!, z = wuerfel(w, 'netzwoche'), se = w.verein ? serie(w) : { siege: 0, niederlagen: 0, sieglos: 0 }, letzte = w.verein ? eigeneSpiele(w).filter(s => tageZwischen(s.datum, w.datum) <= 7).reduce((a, s) => a + ausgang(w, s), 0) : 0;
  for (const x of NETZNAMEN) {
    const eigene = m.beitraege.filter(b => b.art === 'ich' && netzVon(b) === x && tageZwischen(b.datum, w.datum) <= 7).length, vorher = n.ich[x];
    n.ich[x] = Math.round(vorher * (1 + (eigene ? 0.004 + Math.min(eigene, 4) * 0.002 : -0.001) + letzte * 0.003 + Math.min(se.siege, 5) * 0.001)); n.plus[x] = n.ich[x] - vorher;
    if (w.verein) n.verein[x] = Math.round(n.verein[x] * (1 + 0.0008 + letzte * 0.0012 + (m.stimmung - 60) * 0.00003)); if (eigene) melde(w, x, `Deine Woche: ${n.plus[x] >= 0 ? '+' : '−'}${zahl(Math.abs(n.plus[x]))} Follower.`);
  }
  if (!w.verein) return;
  if (z.chance(0.18) && nutze(w, 'fanpost', 14)) { const x = z.aus(NETZNAMEN), c = chat(w, x, `f/${fanname(z)}`); c.zeilen.push({ datum: w.datum, ich: false, text: z.aus(FANPOST[stimmung(w)]) }); c.neu = true; }
  if (!n.koop && !ruhe(w) && z.chance(0.12) && nutze(w, 'koop', 45)) {
    const x = z.aus(NETZNAMEN), [firma, ware] = z.aus(FIRMEN), v = w.vereine[w.verein], summe = Math.max(1000, Math.round(Math.min(v.einnahmen * 0.0015, n.ich[x] * 0.4 + 2000) / 1000) * 1000);
    n.koop = { netz: x, firma, ware, summe, frist: plusTage(w.datum, 14), text: `Anzeige: Mit ${ware} von ${firma} durch die Saison.` }; melde(w, x, `${firma} bietet ${zeigeGeld(summe)} für einen Werbebeitrag.`);
  }
}
/** Schlagwörter der letzten zehn Tage, gewichtet nach Reaktionen */
export function trends(w: Welt, x: Netzname) {
  const r = new Map<string, { n: number; g: number }>(); for (const b of w.medien!.beitraege) { const t = tageZwischen(b.datum, w.datum); if (netzVon(b) !== x || t > 10) continue; for (const y of b.tags ?? []) { const e = r.get(y) ?? { n: 0, g: 0 }; e.n += Math.round(b.likes * 0.2) + 3; e.g += b.likes / (1 + t * 0.4); r.set(y, e); } }
  return [...r].sort((a, b) => b[1].g - a[1].g).slice(0, 8).map(([name, e]) => ({ name, beitraege: e.n }));
}
