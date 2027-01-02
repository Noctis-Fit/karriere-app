/** Lesende Sichten auf das Handy: Messenger Flüsterpost und die Zahlen auf dem Startbildschirm */
import { tageZwischen } from './kern/datum.ts';
import { ergaenzeMessenger, fragenAn, fragetext, kontakte, kurzantworten, NAH, nahe, personen, type Kontakt } from './kern/messenger.ts';
import { FRAGEN } from './kern/messengertexte.ts';
import type { Messengerchat, Welt } from './kern/typen.ts';
import { streuwert } from './kern/zufall.ts';

const FARBEN = ['#8a5a44', '#4a6b8a', '#6b5b95', '#5a7d5a', '#a0683c', '#7a4a5e', '#3f7f7a'];
const wann = (w: Welt, d: string) => { const t = tageZwischen(d, w.datum); return t <= 0 ? 'Heute' : t === 1 ? 'Gestern' : `${+d.slice(8)}.${+d.slice(5, 7)}.${d.slice(0, 4) === w.datum.slice(0, 4) ? '' : d.slice(0, 4)}`; };
const bild = (w: Welt, id: string, name: string) => ({ farbe: (id.startsWith('s/') && w.vereine[w.spieler[id.slice(2)]?.verein ?? '']?.farbe) || FARBEN[Math.abs(streuwert(name)) % FARBEN.length], kurz: name.split(/\s+/).map(t => t[0] ?? '').join('').slice(0, 2).toUpperCase() });
const kopf = (w: Welt, c: Messengerchat) => ({ id: c.id, name: c.name, was: c.was, ...bild(w, c.id, c.name), neu: !!c.neu, wann: wann(w, c.zeilen.at(-1)!.datum), letzte: c.zeilen.at(-1)!.text, ich: c.zeilen.at(-1)!.ich });
const person = (w: Welt, k: Kontakt) => ({ id: k.id, name: k.name, was: k.was, ...bild(w, k.id, k.name), naehe: Math.round(k.naehe), nahe: nahe(w, k) });
export const ungelesenMail = (w: Welt) => w.post.filter(n => !n.gelesen && !n.chat).length;
export const ungelesenMessenger = (w: Welt) => w.messenger?.chats.filter(c => c.neu).length ?? 0;

export const handyansichten = {
  messenger(w: Welt) {
    const m = ergaenzeMessenger(w); return { chats: m.chats.map(c => kopf(w, c)), personen: personen(w).sort((a, b) => b.naehe - a.naehe).map(k => person(w, k)), ab: NAH };
  },
  messengerchat(w: Welt, id: string) {
    const m = ergaenzeMessenger(w), c = m.chats.find(c => c.id === id), alle = personen(w).find(k => k.id === id), k = kontakte(w).find(k => k.id === id); if (!c && !alle) return null; const name = c?.name ?? alle!.name;
    // Auf das Anliegen eines Spielers antwortet man mit denselben Folgen wie in der Mail.
    const letzte = c?.zeilen.at(-1), post = letzte?.post === undefined ? undefined : w.post.find(p => p.id === letzte.post), offen = post?.antworten && post.beantwortet === undefined ? post : undefined;
    return { id, name, was: alle?.was ?? c!.was, ...bild(w, id, name), naehe: alle ? Math.round(alle.naehe) : null, erreichbar: !!k, neu: !!c?.neu, wartet: !!c?.frage, hinweis: c?.hinweis && letzte?.ich ? c.hinweis : null, spieler: id.startsWith('s/') && w.spieler[id.slice(2)] ? id.slice(2) : null,
      zeilen: (c?.zeilen ?? []).map((z, i, l) => ({ ich: z.ich, text: z.text, tag: l[i - 1]?.datum === z.datum ? null : wann(w, z.datum), gelesen: z.ich && !(c!.frage && i === l.length - 1), spieler: z.spieler && w.spieler[z.spieler] ? { id: z.spieler, name: w.spieler[z.spieler].name } : null })),
      post: offen ? { id: offen.id, antworten: offen.antworten!.map(a => a.text) } : null, schnell: k && c && !offen ? kurzantworten(c).map(a => a.text) : [], fragen: k && !offen ? fragenAn(w, k).map(f => ({ id: f, name: FRAGEN[f].name as string, text: fragetext(w, f) })) : [] };
  },
};
