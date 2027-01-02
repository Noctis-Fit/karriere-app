/** Lesende Sichten auf Talkshows und Pressekonferenzen */
import type { Person } from './3d/studio.ts';
import { plusTage, tageZwischen } from './kern/datum.ts';
import { faelligAb } from './kern/medien.ts';
import { aufPodium, pressetermin } from './kern/presse.ts';
import { SHOWNAMEN, SHOWS } from './kern/showdaten.ts';
import { mitarbeiterliste, naechsterTermin, offeneFrage, OHNE } from './kern/shows.ts';
import type { Beitrag, Sendung, Showgast, Welt } from './kern/typen.ts';
import { vereinsName } from './kern/welt.ts';

const PULT: Showgast['art'][] = ['presse'];
/** Wer im Studio zu sehen ist. Bei Pressekonferenzen sitzen die Fragenden im Saal, nicht auf dem Podium. */
const imBild = (s: Sendung) => s.art === 'presse' ? s.gaeste.filter(g => !PULT.includes(g.art)) : s.gaeste;
function figur(w: Welt, g: Showgast): Person {
  const s = g.spieler ? w.spieler[g.spieler] : undefined; if (s) return { id: s.id, name: s.name, nr: s.nr, cm: s.cm, ...(s.pos === 'TW' && { tw: true }), ...(s.aussehen && { aussehen: s.aussehen }) };
  return g.art === 'ich' ? { id: 'ich', name: g.name, nr: null, cm: 182, jacke: true } : { id: `p/${g.name}`, name: g.name, nr: null, cm: 181, ...(g.verein && { jacke: true }) };
}
export const sendungZu = (w: Welt, id: number | undefined) => id === undefined ? undefined : [...(w.medien?.shows?.sendungen ?? []), ...(w.medien?.shows?.presse ?? [])].find(s => s.id === id);
/** Figuren für das Bild eines Beitrags aus einer Sendung, solange sie gespeichert ist */
export const showleute = (w: Welt, b: Beitrag) => { const s = sendungZu(w, b.sendung); return s ? imBild(s).map(g => figur(w, g)) : null; };
const kurz = (s: Sendung) => ({ id: s.id, art: s.art, nr: s.nr, datum: s.datum, titel: s.titel, zuschauer: s.zuschauer, offen: !!s.offen, dabei: s.gaeste.some(g => g.art === 'ich'), gaeste: s.gaeste.filter(g => g.art !== 'gastgeber' && g.name !== 'Pressestelle').map(g => g.name) });

export const showansichten = {
  shows(w: Welt) {
    const sh = w.medien?.shows, e = sh?.einladung, an = pressetermin(w), offen = sh?.presse.find(p => p.offen);
    return { dabei: aufPodium(w), sendungen: (sh?.sendungen ?? []).map(kurz), presse: (sh?.presse ?? []).map(kurz), termin: offen ? { id: offen.id, titel: offen.titel, spiel: offen.spiel! } : an ? { id: null, titel: `${an.wann === 'vor' ? 'Vor' : 'Nach'} dem Spiel gegen ${vereinsName(w, an.spiel.h === w.verein ? an.spiel.a : an.spiel.h)}`, spiel: an.spiel.id } : null, frosch: sh?.frosch.saison === w.saison ? sh.frosch.summe : 0,
      einladung: e && e.status !== 'abgesagt' ? { ...e, name: SHOWS[e.show].name, gastgeber: SHOWS[e.show].gastgeber, wann: SHOWS[e.show].wann, vertreter: e.vertreter ?? null } : null, vertretung: mitarbeiterliste(w).map(g => ({ name: g.name, rolle: g.rolle })),
      programm: SHOWNAMEN.map(id => ({ id, name: SHOWS[id].name, bio: SHOWS[id].bio, wann: SHOWS[id].wann, farbe: SHOWS[id].farbe, kurz: SHOWS[id].kurz, naechste: naechsterTermin(id, plusTage(w.datum, 1)), anfragbar: !!w.verein && (!e || e.status === 'abgesagt') && faelligAb(w, `anfrage/${id}`, SHOWS[id].pause) && !['06', '07'].includes(naechsterTermin(id, plusTage(w.datum, 1)).slice(5, 7)) })) };
  },
  /** Eine Sendung zum Ansehen. Bei offenen Fragen endet der Text an der Stelle, an der der Nutzer antworten muss. */
  sendung(w: Welt, id: number) {
    const s = sendungZu(w, id); if (!s) return null; const k = offeneFrage(s), wartet = k < 0 ? -1 : s.zeilen.findIndex(z => z.frage === k), da = imBild(s), zeilen = (wartet < 0 ? s.zeilen : s.zeilen.slice(0, wartet + 1)).map((z, i) => {
      const q = s.fragen?.[z.frage ?? z.echo ?? -1], wahl = q?.gewaehlt, text = z.frage !== undefined ? wahl === undefined ? '' : wahl < 0 ? OHNE : q!.antworten[wahl] : z.echo !== undefined ? wahl === undefined || wahl < 0 ? 'Auch das ist eine Antwort.' : q!.echo![wahl] : z.text;
      return { nr: i, wer: z.wer, platz: da.indexOf(s.gaeste[z.wer]), text, heiss: !!z.heiss, quak: !!z.quak, frage: z.frage !== undefined && wahl === undefined ? q!.antworten : null };
    });
    return { ...kurz(s), gaeste: s.gaeste, wochen: tageZwischen(s.datum, w.datum), sendername: s.art === 'presse' ? 'Pressekonferenz' : SHOWS[s.art].name, motiv: s.art === 'graetsche' ? 'talk' as const : s.art === 'sofa' ? 'show' as const : 'presse' as const, farbe: s.art === 'presse' ? w.vereine[s.verein!]?.farbe ?? '#5b6470' : SHOWS[s.art].farbe, saat: s.id, leute: da.map(g => figur(w, g)), kapitel: s.kapitel.filter(x => x.ab < zeilen.length), zeilen, fertig: k < 0, ...(s.art === 'graetsche' && { sender: 'Krawallkanal' }) };
  },
};
