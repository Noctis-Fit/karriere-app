/** Lesende Sichten auf die drei Netzwerke Meckerecke, Linsensalat und Zappelfilm. */
import { tageZwischen } from './kern/datum.ts';
import { postsperre } from './kern/medien.ts';
import { DREHBUCH } from './kern/fehdentexte.ts';
import { laufend } from './kern/fehden.ts';
import { absichten, eigeneMotive, FILTER, livefragen, liveBereit, MOTIVE, trends } from './kern/netz.ts';
import { folgt, follower, konto, kontoVon, NETZE, NETZNAMEN, netzVon, type Konto } from './kern/netzbasis.ts';
import { HAUSLISTE, hausVon, kontoname, sprecher } from './kern/medienhaeuser.ts';
import { mitarbeiter, GRASHALMTEAM } from './kern/grashalmteam.ts';
import { ABSICHTEN, KLAENGE, LIVEFRAGEN, UMFRAGEN } from './kern/netztexte.ts';
import type { Beitrag, Fehde, Filter, Motiv, Netzname, Partei, Spieler, Welt } from './kern/typen.ts';
import { vereinsName } from './kern/welt.ts';
import { streuwert, Zufall } from './kern/zufall.ts';
import { kader } from './kern/aufstellung.ts';
import { geschuetzt } from './kern/schutz.ts';
import type { Person } from './3d/studio.ts';
import { IN_3D } from './kern/motive.ts';
import { sendungZu, showleute } from './showansichten.ts';

/** Bilder aus dem Vereinsleben: Hier stehen auch bei eigenen Beiträgen die Spieler im Bild. */
const VEREINSBILD = new Set<Motiv>(['jubel', 'tor', 'training', 'trick', 'kabine', 'tanz', 'trikot', 'pokal', 'reha', 'lager']);
const ERSATZ: Konto = { id: '', name: 'Gelöschtes Konto', handle: 'gelöscht', art: 'fan', bio: '', verifiziert: false, farbe: '#5b6470', kurz: '–', verein: null };
/** Reaktionen sammeln sich über einige Tage. */
const gewachsen = (w: Welt, b: Beitrag) => Math.round(b.likes * (1 - Math.exp(-(tageZwischen(b.datum, w.datum) + 0.5) / 0.9)));
const wann = (w: Welt, d: string) => { const t = tageZwischen(d, w.datum); return t <= 0 ? 'heute' : t === 1 ? 'gestern' : t < 14 ? `vor ${t} Tagen` : t < 60 ? `vor ${Math.floor(t / 7)} Wochen` : `vor ${Math.floor(t / 30)} Monaten`; };
const nachname = (s?: Spieler) => s?.name.split(' ').at(-1) ?? '';
/** Gerüchte sind gekennzeichnet, nach der Klärung mit ihrem Ausgang. */
export const geruechtestand = (b: Beitrag) => b.geruecht ? b.ausgang ?? 'offen' as const : null;
const person = (x: Spieler, neutral = false): Person => ({ id: neutral ? `neutral/${x.id}` : x.id, name: x.name, nr: x.nr, cm: x.cm, ...(x.pos === 'TW' && { tw: true }), ...(!neutral && x.aussehen && { aussehen: x.aussehen }) });
/** Wer auf den Bildern eines Beitrags zu sehen ist: zuerst der Absender oder der Spieler, um den es geht, dahinter Mitspieler. Echte Minderjährige bekommen eine neutrale Figur und stehen nie im Hintergrund. */
export function leute(w: Welt, b: Beitrag): Person[] {
  const show = showleute(w, b); if (show) return show;
  const s = b.spieler ? w.spieler[b.spieler] : undefined, eigene = (b.motive ?? []).some(m => VEREINSBILD.has(m));
  const erste: Person[] = b.art === 'ich' && !s && !eigene ? [{ id: 'ich', name: w.nutzer, nr: null, cm: 182, jacke: true }] : s ? [person(s, geschuetzt(w, s))] : b.art === 'trainer' || b.art === 'vorstand' ? [{ id: `p/${b.name}`, name: b.name.split(', ')[0], nr: null, cm: 181, jacke: true }] : b.art === 'fan' || b.art === 'gegner' ? [{ id: `f/${b.name}`, name: '', nr: null, cm: null }] : [];
  const v = s?.verein ?? b.verein, k = v && b.art !== 'fan' && b.motive?.[0] !== 'presse' ? kader(w, v).filter(x => x !== s && x.pos !== 'TW' && !geschuetzt(w, x)) : [], z = new Zufall(streuwert(`leute/${b.id}`)); while (erste.length < 4 && k.length) erste.push(person(k.splice(z.zahl(0, k.length - 1), 1)[0]));
  return erste.length ? erste : [{ id: `x/${b.id}`, name: '', nr: null, cm: null }];
}
function zeile(w: Welt, b: Beitrag) {
  const n = w.medien!.netz!, id = kontoVon(b), k = konto(w, id) ?? ERSATZ, s = b.spieler ? w.spieler[b.spieler] : undefined, mag = n.mag.includes(b.id), geteilt = n.geteilt.includes(b.id), likes = gewachsen(w, b) + +mag, v = b.verein ? w.vereine[b.verein] : undefined;
  return { id: b.id, konto: k, wann: wann(w, b.datum), tage: tageZwischen(b.datum, w.datum), text: b.text, form: b.form ?? 'text' as const, motive: b.motive ?? [], leute: b.motive?.some(m => IN_3D.has(m)) ? leute(w, b) : [], ort: b.ort ?? null, foto: b.foto ?? null, video: b.video ?? null, filter: b.filter ?? 'normal' as Filter, klang: b.klang ?? null, tags: b.tags ?? [], ich: b.art === 'ich', eigener: !!w.verein && b.verein === w.verein, werbung: b.werbung ?? null, bearbeitet: !!b.bearbeitet, highlight: !!b.highlight, viral: !!b.viral, duett: !!b.duett, geruecht: geruechtestand(b),
    farbe: v?.farbe ?? k.farbe, /** Aufschrift im Bild: Ergebnis oder Name und Nummer auf dem Trikot */ schrift: b.text.match(/\d+:\d+/)?.[0] ?? '', ruecken: s ? { name: nachname(s), nr: s.nr } : null, spieler: s?.id ?? null, /** Ausschnitt aus einer Sendung, die sich noch ansehen lässt, und wer darin spricht */ sendung: sendungZu(w, b.sendung)?.id ?? null, sprecher: b.platz ?? null,
    likes, aufrufe: Math.round(likes * (9 + Math.abs(streuwert(String(b.id))) % 14)), geteiltZahl: Math.round(likes * 0.06) + +geteilt, mag, geteilt, gemerkt: n.gemerkt.includes(b.id), gesehen: n.gesehen.includes(b.id), angeheftet: n.angeheftet[netzVon(b)] === b.id,
    kommentare: b.kommentare.map((x, i) => ({ nr: i, konto: konto(w, kommentarkonto(w, b, x)) ?? { ...ERSATZ, name: x.name }, art: x.art, text: x.text, auf: x.auf ?? null, mag: !!x.mag, likes: x.art === 'ich' ? 0 : Math.round(gewachsen(w, b) * 0.02 / (i + 1)) + +!!x.mag })), kommentarZahl: Math.round(gewachsen(w, b) * 0.012) + b.kommentare.length,
    umfrage: b.umfrage ? { ...b.umfrage, frage: b.umfrage.frage || null, meine: b.umfrage.meine ?? null, stimmenZahl: Math.round(gewachsen(w, b) * 1.7) + 1, offen: b.umfrage.meine !== undefined || b.art === 'ich' } : null, zitat: b.zitat ? { ...b.zitat, leute: b.duett ? leute(w, w.medien!.beitraege.find(x => x.id === b.zitat!.id) ?? { ...b, id: b.zitat.id, art: 'fan', name: b.zitat.name, spieler: undefined }) : [] } : null };
}
/** Kommentare nennen nur Namen. Spieler werden über den Kader des Vereins gefunden. */
function kommentarkonto(w: Welt, b: Beitrag, x: Beitrag['kommentare'][0]) {
  if (x.art === 'ich') return 'ich'; if (x.art === 'spieler') { const s = (b.spieler && w.spieler[b.spieler]?.name === x.name ? w.spieler[b.spieler] : null) ?? Object.values(w.spieler).find(s => s.verein === b.verein && s.name === x.name) ?? Object.values(w.spieler).find(s => s.name === x.name); return s ? `s/${s.id}` : `f/${x.name}`; }
  return x.art === 'verein' && b.verein && vereinsName(w, b.verein) === x.name ? `v/${b.verein}` : kontoVon({ art: x.art, name: x.name });
}
/** Ein laufender Streit mit den Beteiligten und dem jüngsten Wortwechsel */
function streit(w: Welt, f: Fehde) {
  const wer = (p: Partei) => { const id = p.art === 'ich' ? 'ich' : kontoVon({ art: p.art, name: p.name, verein: p.verein, spieler: p.spieler }); return konto(w, id) ?? { ...ERSATZ, name: p.name }; };
  return { id: f.id, titel: DREHBUCH[f.art].titel, a: wer(f.a), b: wer(f.b), hitze: f.hitze, dich: f.b.art === 'ich', eigener: !!w.verein && (f.a.verein === w.verein || f.b.verein === w.verein), gewaehlt: f.gewaehlt ?? null, worte: w.medien!.beitraege.filter(b => b.fehde === f.id && netzVon(b) === 'meckerecke' && !b.umfrage).slice(0, 2).reverse().map(b => ({ id: b.id, name: b.name.split(', ')[0], text: b.text })) };
}
const LEER: Beitrag = { id: 0, datum: '', name: '', art: 'ich', text: '', likes: 0, kommentare: [] };
export type Netzbeitrag = ReturnType<typeof zeile>;
const karte = (w: Welt, netz: Netzname, k: Konto) => ({ ...k, follower: follower(w, k.id, netz), folge: folgt(w, netz, k.id), stumm: w.medien!.netz!.stumm.includes(k.id) });
const alle = (w: Welt, netz: Netzname) => w.medien!.beitraege.filter(b => netzVon(b) === netz);
const neueChats = (w: Welt, netz: Netzname) => w.medien!.netz!.chats.filter(c => c.netz === netz && c.neu).length;
const ungelesen = (w: Welt, netz: Netzname) => neueChats(w, netz) + w.medien!.netz!.hinweise.filter(h => h.netz === netz && h.neu).length;
export const ungelesenNetz = (w: Welt) => w.medien?.netz ? NETZNAMEN.reduce((s, x) => s + ungelesen(w, x), 0) : 0;
/** Wie stark ein Beitrag in „Für dich“ gewichtet wird: Nähe zum eigenen Verein, gefolgte Konten, Reaktionen, Alter */
const gewicht = (w: Welt, netz: Netzname, b: Beitrag) => (b.art === 'ich' ? 1 : 0) + (b.verein === w.verein ? 2 : 0) + (folgt(w, netz, kontoVon(b)) ? 1.5 : 0) + Math.log10(b.likes + 1) * 0.6 + (b.viral ? 1.5 : 0) + (b.fehde ? 1 : 0) - tageZwischen(b.datum, w.datum) * 0.55;

export const netzansichten = {
  /** Kacheln der drei Netzwerke */
  netze(w: Welt) { return NETZNAMEN.map(id => ({ id, name: NETZE[id].name, neu: ungelesen(w, id), follower: w.medien!.netz!.ich[id] })); },
  netz(w: Welt, netz: Netzname) {
    const n = w.medien!.netz!, l = alle(w, netz).filter(b => !n.stumm.includes(kontoVon(b))), feed = l.filter(b => b.form !== 'story'), fuer = [...feed].sort((a, b) => gewicht(w, netz, b) - gewicht(w, netz, a)).slice(0, 40);
    // Storys gelten heute und morgen und stehen je Konto zusammen. Ungesehene kommen zuerst.
    const st = new Map<string, Beitrag[]>(); for (const b of l.filter(b => b.form === 'story' && tageZwischen(b.datum, w.datum) <= 1).reverse()) st.set(kontoVon(b), [...st.get(kontoVon(b)) ?? [], b]);
    return { netz, name: NETZE[netz].name, dabei: !!w.verein, sperre: w.verein ? postsperre(w, netz) : 'Ohne Verein kannst du zurzeit nichts veröffentlichen.', ich: karte(w, netz, konto(w, 'ich')!), plus: n.plus[netz], fuerDich: fuer.map(b => zeile(w, b)), folgeIch: feed.filter(b => b.art === 'ich' || folgt(w, netz, kontoVon(b))).slice(0, 40).map(b => zeile(w, b)),
      storys: [...st].map(([id, x]) => ({ konto: konto(w, id) ?? ERSATZ, neu: x.some(b => !n.gesehen.includes(b.id)), teile: x.map(b => zeile(w, b)) })).sort((a, b) => +(b.konto.id === 'ich') - +(a.konto.id === 'ich') || +b.neu - +a.neu), trends: trends(w, netz), beef: laufend(w).map(f => streit(w, f)), koop: n.koop?.netz === netz ? n.koop : null, live: netz === 'zappelfilm' && liveBereit(w), neueHinweise: n.hinweise.filter(h => h.netz === netz && h.neu).length, neueChats: neueChats(w, netz),
      vorschlaege: [...new Set(l.map(kontoVon))].filter(id => id !== 'ich' && !folgt(w, netz, id)).map(id => konto(w, id)).filter(k => !!k && k.verifiziert).slice(0, 5).map(k => karte(w, netz, k!)) };
  },
  netzprofil(w: Welt, netz: Netzname, id: string) {
    const n = w.medien!.netz!, k = konto(w, id); if (!k) throw new Error('Dieses Konto gibt es nicht mehr.'); const l = alle(w, netz).filter(b => kontoVon(b) === id), fest = n.angeheftet[netz], ich = id === 'ich';
    return { ...karte(w, netz, k), ich, folgtZahl: ich ? n.folgt.filter(x => x.startsWith(`${netz}/`)).length : 40 + Math.abs(streuwert(id)) % 600, likes: l.reduce((s, b) => s + gewachsen(w, b), 0), plus: ich ? n.plus[netz] : null, quote: (h => h ? w.medien!.quoten?.[h] ?? [0, 0] : null)(id.startsWith('p/') ? mitarbeiter(id.slice(2))?.quote ? id.slice(2) : hausVon(id.slice(2)) : undefined), spieler: id.startsWith('s/') ? id.slice(2) : null, verein: id.startsWith('v/') ? id.slice(2) : null, absichten: absichten(w, id).map(a => ({ id: a, name: ABSICHTEN[a].name, text: ABSICHTEN[a].text })),
      beitraege: l.filter(b => b.form !== 'story').sort((a, b) => +(b.id === fest) - +(a.id === fest)).slice(0, 40).map(b => zeile(w, b)), highlights: l.filter(b => b.highlight).map(b => zeile(w, b)), archiv: ich ? l.filter(b => b.form === 'story' && !b.highlight).map(b => zeile(w, b)) : [],
      gemerkt: ich ? alle(w, netz).filter(b => n.gemerkt.includes(b.id)).map(b => zeile(w, b)) : [], geteilt: ich ? alle(w, netz).filter(b => n.geteilt.includes(b.id)).map(b => zeile(w, b)) : [], stumme: ich ? n.stumm.map(x => konto(w, x)).filter(x => !!x) : [], gefolgt: ich ? n.folgt.filter(x => x.startsWith(`${netz}/`)).map(x => konto(w, x.slice(netz.length + 1))).filter(x => !!x) : [] };
  },
  netzsuche(w: Welt, netz: Netzname, text: string) {
    const q = text.trim().toLocaleLowerCase('de').replace(/^@/, ''); if (q.length < 2) return { konten: [], beitraege: [] }; const hat = (t: string) => t.toLocaleLowerCase('de').includes(q), konten: Konto[] = [];
    if (!q.startsWith('#')) { for (const v of Object.values(w.vereine)) if (hat(v.name)) konten.push(konto(w, `v/${v.id}`)!); for (const s of Object.values(w.spieler)) if (hat(s.name)) konten.push(konto(w, `s/${s.id}`)!); for (const id of new Set([...['Grashalm Sport', ...HAUSLISTE.map(h => kontoname(w, h)), ...GRASHALMTEAM.map(m => m.name), ...Object.keys(w.vereine).map(v => sprecher(w, v)).filter(t => t !== null), ...Object.values(w.stab?.personen ?? {}).map(p => p.name)].map(x => `p/${x}`), ...alle(w, netz).map(kontoVon)])) if (/^[fp]\//.test(id) && hat(id.slice(2))) konten.push(konto(w, id)!); }
    return { konten: konten.map(k => karte(w, netz, k)).sort((a, b) => b.follower - a.follower).slice(0, 12), beitraege: alle(w, netz).filter(b => b.form !== 'story' && (q.startsWith('#') ? b.tags?.some(t => t.toLocaleLowerCase('de') === q) : hat(b.text) || hat(b.name))).slice(0, 30).map(b => zeile(w, b)) };
  },
  netzpost(w: Welt, netz: Netzname) {
    const n = w.medien!.netz!; return { hinweise: n.hinweise.filter(h => h.netz === netz).map(h => ({ ...h, wann: wann(w, h.datum), da: h.beitrag !== undefined && w.medien!.beitraege.some(b => b.id === h.beitrag) })), chats: n.chats.filter(c => c.netz === netz).map(c => ({ id: c.konto, konto: konto(w, c.konto) ?? ERSATZ, neu: !!c.neu, wartet: !!c.offen, zeilen: c.zeilen.map(z => ({ ...z, wann: wann(w, z.datum) })), absichten: konto(w, c.konto) ? absichten(w, c.konto).map(a => ({ id: a, name: ABSICHTEN[a].name, text: ABSICHTEN[a].text })) : [] })) };
  },
  netzwahl(w: Welt, netz: Netzname) { return { zeichen: NETZE[netz].zeichen, motive: eigeneMotive(w).map(m => [m, MOTIVE[m]] as [Motiv, string]), filter: Object.entries(FILTER) as [Filter, string][], klaenge: KLAENGE.map((n, i) => [i, n] as [number, string]), umfragen: UMFRAGEN, farbe: w.vereine[w.verein]?.farbe ?? '#5b6470', ich: leute(w, { ...LEER, motive: ['portrait'] }), team: leute(w, { ...LEER, verein: w.verein, motive: ['jubel'] }), figuren: Object.fromEntries((w.verein ? kader(w, w.verein) : []).map(s => [s.id, person(s, geschuetzt(w, s))])) as Record<string, Person>, imVerein: [...VEREINSBILD], ergebnis: (s => s ? `${s.erg![0]}:${s.erg![1]}` : '')(w.spiele.filter(s => s.erg && (s.h === w.verein || s.a === w.verein)).at(-1)) }; },
  livestream(w: Welt) { return { bereit: liveBereit(w), zuschauer: Math.round(w.medien!.netz!.ich.zappelfilm * 0.03) + 40, farbe: w.vereine[w.verein]?.farbe ?? '#5b6470', ich: leute(w, { ...LEER, motive: ['portrait'] }), fragen: livefragen(w).map(i => ({ frage: LIVEFRAGEN[i].frage, antworten: LIVEFRAGEN[i].antworten.map(a => ({ text: a.text, echo: a.echo })) })) }; },
};
