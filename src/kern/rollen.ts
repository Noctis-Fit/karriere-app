/**
 * Spielerrollen: Aufgabe eines Spielers auf seiner Position. Der Spielstil (stile.ts) beschreibt, wie ein Spieler von sich aus spielt,
 * die Rolle, was der Trainer von ihm verlangt. Beides wird verrechnet. Passt die Rolle nicht zu den Attributen, leidet die Leistung.
 */
import { STILE, ueblich, type Neigung } from './stile.ts';
import { staerkeAuf } from './staerke.ts';
import { TAKTIKEN } from './taktiken.ts';
import { ATTRIBUTE, type Attribut, type Pos, type Spieler } from './typen.ts';

export interface Spielerrolle {
  name: string; text: string; pos: Pos[]; /** Darauf kommt es an */ braucht: Attribut[]; /** Spielstile, die dazu passen */ stile?: string[]; neigung?: Partial<Neigung>;
  tiefe?: number; box?: number; x?: number; innen?: number; /** Beitrag zu Angriff und Abwehr, 1 ist normal */ vorn?: number; hinten?: number;
}
const AV: Pos[] = ['LV', 'RV'], FL: Pos[] = ['LA', 'RA'];
export const SPIELERROLLEN: Record<string, Spielerrolle> = {
  libero_tw: { name: 'Mitspielender Torwart', text: 'Steht hoch, läuft lange Bälle ab und ist der erste Aufbauspieler.', pos: ['TW'], braucht: ['Passspiel', 'Technik unter Druck', 'Eins-gegen-eins'], stile: ['mitspielend'], neigung: { pass: 1.4, lang: 0.6 }, x: 0.04 },
  linie_tw: { name: 'Torwart auf der Linie', text: 'Bleibt im Tor und schlägt den Ball weit nach vorn.', pos: ['TW'], braucht: ['Reflexe', 'Abschläge'], stile: ['linie'], neigung: { lang: 1.7 }, x: -0.02 },
  strafraum_tw: { name: 'Strafraumchef', text: 'Kommt bei Flanken heraus und ordnet die Abwehr.', pos: ['TW'], braucht: ['Strafraumbeherrschung', 'Fangtechnik', 'Führung'], stile: ['strafraum'] },

  ballspielend: { name: 'Aufbauender Innenverteidiger', text: 'Eröffnet das Spiel mit scharfen Pässen durch die Linien.', pos: ['IV'], braucht: ['Passspiel', 'Übersicht', 'Technik unter Druck'], stile: ['aufbau'], neigung: { pass: 1.2, steil: 1.7, lang: 1.2 } },
  vorstopper: { name: 'Vorstopper', text: 'Rückt heraus und stellt den Stürmer früh, notfalls hart.', pos: ['IV'], braucht: ['Zweikampf', 'Aggressivität', 'Kraft', 'Kopfball'], stile: ['zweikampf'], neigung: { steil: 0.5, dribbling: 0.5 }, x: 0.03, hinten: 1.08 },
  libero: { name: 'Libero', text: 'Sichert hinter der Abwehr ab und stößt mit Ball ins Mittelfeld vor.', pos: ['IV'], braucht: ['Stellungsspiel', 'Spielintelligenz', 'Passspiel', 'Ballkontrolle'], stile: ['aufbau', 'schnell'], neigung: { dribbling: 1.7, steil: 1.4, pass: 1.1 }, x: -0.03, vorn: 1.1 },
  halbverteidiger: { name: 'Halbverteidiger', text: 'Äußerer Mann der Dreierkette, der mit nach vorn geht und hinterläuft.', pos: ['IV'], braucht: ['Geschwindigkeit', 'Ausdauer', 'Passspiel'], stile: ['schnell'], neigung: { dribbling: 1.4, flanke: 1.4 }, x: 0.07, vorn: 1.3, hinten: 0.92 },
  absicherung: { name: 'Absichernder Innenverteidiger', text: 'Bleibt immer hinten und verteidigt einfach.', pos: ['IV'], braucht: ['Stellungsspiel', 'Konzentration', 'Entscheidungen'], stile: ['schnell', 'zweikampf'], neigung: { steil: 0.4, dribbling: 0.3 }, x: -0.03, vorn: 0.6, hinten: 1.08 },

  hinterlaufend: { name: 'Hinterlaufender Außenverteidiger', text: 'Schiebt außen am Flügelspieler vorbei und flankt.', pos: AV, braucht: ['Ausdauer', 'Geschwindigkeit', 'Flanken'], stile: ['schiene'], neigung: { flanke: 1.5, dribbling: 1.2 }, tiefe: 1.4, x: 0.1, innen: -0.02, vorn: 1.35, hinten: 0.86 },
  fluegellaeufer: { name: 'Flügelläufer', text: 'Beackert die ganze Seite allein, vorn wie hinten.', pos: AV, braucht: ['Ausdauer', 'Geschwindigkeit', 'Dribbling', 'Flanken'], stile: ['schiene'], neigung: { flanke: 1.3, dribbling: 1.3 }, tiefe: 1.3, x: 0.08, innen: -0.03, vorn: 1.25, hinten: 0.95 },
  invers_av: { name: 'Einrückender Außenverteidiger', text: 'Zieht im Aufbau neben den Sechser und schafft Überzahl im Zentrum.', pos: AV, braucht: ['Passspiel', 'Technik unter Druck', 'Spielintelligenz'], stile: ['einrueckend'], neigung: { pass: 1.3, steil: 1.3, flanke: 0.4 }, x: 0.03, innen: 0.19 },
  absichernd: { name: 'Absichernder Außenverteidiger', text: 'Bleibt hinten und schließt die Seite.', pos: AV, braucht: ['Zweikampf', 'Stellungsspiel', 'Kopfball'], stile: ['absicherer'], neigung: { flanke: 0.6, dribbling: 0.4 }, tiefe: 0.4, x: -0.06, vorn: 0.6, hinten: 1.2 },

  anker: { name: 'Ankersechser', text: 'Hält die Position vor der Abwehr und schließt das Zentrum.', pos: ['DM', 'ZM'], braucht: ['Stellungsspiel', 'Konzentration', 'Spielintelligenz'], stile: ['abraeumer', 'regisseur'], neigung: { steil: 0.6, dribbling: 0.4, fern: 0.5 }, tiefe: 0.4, box: 0.4, x: -0.05, vorn: 0.6, hinten: 1.22 },
  abraeumer: { name: 'Abräumer', text: 'Jagt den Ball und unterbricht Angriffe.', pos: ['DM', 'ZM'], braucht: ['Zweikampf', 'Aggressivität', 'Ausdauer', 'Kraft'], stile: ['abraeumer'], neigung: { steil: 0.5, dribbling: 0.6 }, box: 0.5, x: -0.02, vorn: 0.7, hinten: 1.22 },
  regisseur: { name: 'Tiefer Spielmacher', text: 'Holt den Ball bei den Verteidigern ab und verteilt ihn.', pos: ['DM', 'ZM'], braucht: ['Passspiel', 'Übersicht', 'Technik unter Druck'], stile: ['regisseur'], neigung: { pass: 1.3, steil: 1.7, lang: 1.6, dribbling: 0.5 }, box: 0.4, x: -0.04 },
  abkippend: { name: 'Abkippender Sechser', text: 'Lässt sich zwischen die Innenverteidiger fallen, damit die Außen aufrücken.', pos: ['DM'], braucht: ['Passspiel', 'Stellungsspiel', 'Entscheidungen'], stile: ['regisseur'], neigung: { pass: 1.4, lang: 1.3, dribbling: 0.4 }, box: 0.2, x: -0.1, vorn: 0.5, hinten: 1.18 },
  boxtobox: { name: 'Box-to-Box', text: 'Arbeitet von Strafraum zu Strafraum und stößt nach.', pos: ['ZM', 'DM'], braucht: ['Ausdauer', 'Zweikampf', 'Abschluss'], stile: ['boxtobox'], neigung: { fern: 1.4, dribbling: 1.1 }, tiefe: 1.6, box: 1.7, x: 0.05, vorn: 1.15 },
  balleroberer: { name: 'Balleroberer', text: 'Setzt den Gegner sofort unter Druck und spielt danach einfach weiter.', pos: ['ZM', 'DM'], braucht: ['Zweikampf', 'Aggressivität', 'Ausdauer'], stile: ['abraeumer', 'boxtobox'], neigung: { steil: 0.7, dribbling: 0.7 }, x: 0.02, vorn: 0.85, hinten: 1.18 },
  mezzala: { name: 'Mezzala', text: 'Achter im Halbraum, der nach außen ausweicht und in den Strafraum stößt.', pos: ['ZM'], braucht: ['Dribbling', 'Passspiel', 'Abschluss'], stile: ['taktgeber', 'boxtobox'], neigung: { dribbling: 1.4, steil: 1.3, fern: 1.3 }, tiefe: 1.4, box: 1.4, x: 0.06, innen: -0.05, vorn: 1.25, hinten: 0.85 },
  carrilero: { name: 'Seitenläufer', text: 'Sichert die Seite hinter dem Außenspieler ab, wichtig in der Raute.', pos: ['ZM'], braucht: ['Ausdauer', 'Stellungsspiel', 'Teamwork'], stile: ['boxtobox', 'abraeumer'], neigung: { pass: 1.2, steil: 0.7 }, x: -0.01, innen: -0.07, hinten: 1.12 },
  spielmacher: { name: 'Spielmacher', text: 'Lenkt den Angriff und sucht den öffnenden Pass.', pos: ['ZM', 'OM'], braucht: ['Passspiel', 'Übersicht', 'Ballkontrolle'], stile: ['taktgeber', 'zehner'], neigung: { pass: 1.2, steil: 1.9 }, box: 0.7, vorn: 1.1, hinten: 0.9 },
  stosser: { name: 'Nachstoßender Achter', text: 'Läuft hinter den Stürmern in den Strafraum.', pos: ['ZM', 'OM'], braucht: ['Abschluss', 'Beschleunigung', 'Spielintelligenz'], stile: ['boxtobox', 'schatten'], neigung: { fern: 1.4, pass: 0.9 }, tiefe: 1.8, box: 2, x: 0.08, vorn: 1.25, hinten: 0.82 },

  freigeist: { name: 'Freigeist', text: 'Klassischer Zehner ohne feste Aufgabe. Verteidigt kaum.', pos: ['OM', 'ST'], braucht: ['Übersicht', 'Dribbling', 'Ballkontrolle'], stile: ['zehner', 'dribbler'], neigung: { steil: 1.9, dribbling: 1.4 }, vorn: 1.25, hinten: 0.5 },
  schatten: { name: 'Schattenstürmer', text: 'Kommt aus der Tiefe in den Rücken der Abwehr.', pos: ['OM'], braucht: ['Abschluss', 'Beschleunigung', 'Stellungsspiel'], stile: ['schatten'], neigung: { fern: 1.3, steil: 0.7 }, tiefe: 1.8, box: 1.7, x: 0.07, vorn: 1.2, hinten: 0.8 },
  pressing_zehner: { name: 'Pressender Zehner', text: 'Führt das Pressing an und schaltet nach Ballgewinn um.', pos: ['OM'], braucht: ['Ausdauer', 'Aggressivität', 'Teamwork'], stile: ['schatten'], neigung: { steil: 1.2 }, x: 0.03, hinten: 1.4 },

  breitengeber: { name: 'Breitengeber', text: 'Steht an der Linie, geht ins Dribbling und flankt.', pos: FL, braucht: ['Flanken', 'Geschwindigkeit', 'Dribbling'], stile: ['fluegel'], neigung: { flanke: 1.9, dribbling: 1.3, fern: 0.4 }, box: 0.6, innen: -0.06 },
  invers: { name: 'Inverser Flügel', text: 'Zieht nach innen und schließt ab.', pos: FL, braucht: ['Abschluss', 'Dribbling', 'Beweglichkeit'], stile: ['invers', 'dribbler'], neigung: { fern: 1.8, dribbling: 1.4, flanke: 0.5 }, box: 1.5, innen: 0.12, vorn: 1.08 },
  halbraum: { name: 'Spielmacher im Halbraum', text: 'Rückt ein und bereitet Chancen vor.', pos: FL, braucht: ['Passspiel', 'Übersicht', 'Ballkontrolle'], stile: ['halbraum'], neigung: { steil: 1.9, pass: 1.3, dribbling: 0.8 }, box: 0.7, x: -0.03, innen: 0.15 },
  raumdeuter: { name: 'Raumdeuter', text: 'Selten am Ball, aber immer im freien Raum vor dem Tor.', pos: FL, braucht: ['Stellungsspiel', 'Spielintelligenz', 'Abschluss'], stile: ['invers'], neigung: { dribbling: 0.5, flanke: 0.6, fern: 0.8 }, tiefe: 1.8, box: 2.1, x: 0.05, innen: 0.13, vorn: 1.12, hinten: 0.75 },
  konterfluegel: { name: 'Konterflügel', text: 'Wartet auf den Ballgewinn und sprintet in den freien Raum.', pos: FL, braucht: ['Geschwindigkeit', 'Beschleunigung', 'Dribbling'], stile: ['sprinter'], neigung: { dribbling: 1.4, steil: 0.7 }, tiefe: 2.3, x: 0.05, hinten: 0.85 },
  defensivfluegel: { name: 'Defensiver Flügel', text: 'Hilft dem Außenverteidiger und schließt die Seite.', pos: FL, braucht: ['Ausdauer', 'Teamwork', 'Zweikampf'], neigung: { dribbling: 0.8, fern: 0.7 }, box: 0.7, x: -0.07, vorn: 0.8, hinten: 1.9 },

  komplett: { name: 'Kompletter Stürmer', text: 'Kann alles: abschließen, ablegen, in die Tiefe gehen.', pos: ['ST'], braucht: ['Abschluss', 'Ballkontrolle', 'Kraft', 'Geschwindigkeit'], stile: ['mitspieler', 'strafraumstuermer'], tiefe: 1.2, box: 1.1 },
  strafraum: { name: 'Strafraumstürmer', text: 'Lauert im Strafraum auf den letzten Kontakt.', pos: ['ST'], braucht: ['Abschluss', 'Stellungsspiel', 'Nervenstärke'], stile: ['strafraumstuermer'], neigung: { dribbling: 0.5, fern: 0.6, steil: 0.5 }, box: 1.7, x: 0.04, hinten: 0.7 },
  zielspieler: { name: 'Zielspieler', text: 'Behauptet lange Bälle und legt ab.', pos: ['ST'], braucht: ['Kopfball', 'Kraft', 'Sprungkraft'], stile: ['zielspieler'], neigung: { dribbling: 0.4, pass: 1.3 }, tiefe: 0.5, box: 1.4, x: 0.02 },
  falsche_neun: { name: 'Falsche Neun', text: 'Lässt sich fallen, zieht Verteidiger mit und bedient die Außen.', pos: ['ST'], braucht: ['Passspiel', 'Übersicht', 'Ballkontrolle', 'Technik unter Druck'], stile: ['mitspieler'], neigung: { pass: 1.4, steil: 1.9, dribbling: 1.2 }, tiefe: 0.5, box: 0.8, x: -0.1 },
  mitspielend: { name: 'Hängende Spitze', text: 'Verbindet Mittelfeld und Angriff und arbeitet mit zurück.', pos: ['ST', 'OM'], braucht: ['Passspiel', 'Ballkontrolle', 'Teamwork'], stile: ['mitspieler', 'schatten'], neigung: { pass: 1.2, steil: 1.4 }, x: -0.05, hinten: 1.2 },
  konterstuermer: { name: 'Konterstürmer', text: 'Bleibt auf der letzten Linie und startet in die Tiefe.', pos: ['ST'], braucht: ['Geschwindigkeit', 'Beschleunigung', 'Abschluss'], stile: ['sprinter'], neigung: { dribbling: 1.3, steil: 0.6 }, tiefe: 2.3, x: 0.06, hinten: 0.7 },
  pressingstuermer: { name: 'Pressender Stürmer', text: 'Erster Verteidiger: läuft die Innenverteidiger an.', pos: ['ST'], braucht: ['Ausdauer', 'Aggressivität', 'Teamwork'], tiefe: 1.2, x: 0.02, vorn: 0.95, hinten: 2.4 },
  ausweichend: { name: 'Ausweichender Stürmer', text: 'Zieht auf die Seite und schafft Platz für andere.', pos: ['ST'], braucht: ['Geschwindigkeit', 'Dribbling', 'Ausdauer'], stile: ['sprinter', 'schatten'], neigung: { dribbling: 1.4, flanke: 1.4 }, tiefe: 1.5, box: 0.9, innen: -0.12 },
};
export const rollenFuer = (pos: Pos) => Object.keys(SPIELERROLLEN).filter(r => SPIELERROLLEN[r].pos.includes(pos));
const INDEX = Object.fromEntries(Object.entries(SPIELERROLLEN).map(([id, r]) => [id, r.braucht.map(a => ATTRIBUTE.indexOf(a))]));
/** Wie gut ein Spieler die Rolle ausfüllt: -1 gar nicht, 0 ordentlich, 1 wie gemacht dafür. Gemessen an seiner eigenen Stärke. */
export function eignung(s: Spieler, rolle: string, pos: Pos, stil: string): number {
  const r = SPIELERROLLEN[rolle]; if (!r?.pos.includes(pos)) return 0; const st = staerkeAuf(s, pos), l = INDEX[rolle]; let n = 0; for (const i of l) n += s.attr[i] - st - ueblich(pos, i);
  return Math.max(-1, Math.min(1, n / l.length / 9 + (r.stile?.includes(stil) ? 0.35 : -0.15)));
}
/** Rollen, die ein KI-Trainer aus seiner Spielidee ableitet. Er verlangt nur, was der Spieler auch kann. */
export function rolleAusIdee(s: Spieler, idee: string | undefined, pos: Pos, stil: string): string | undefined {
  let best: string | undefined, hoch = 0.15; for (const r of TAKTIKEN[idee ?? '']?.rollen?.[pos] ?? []) { const e = eignung(s, r, pos, stil); if (e > hoch) { hoch = e; best = r; } } return best;
}
/** Beste Rolle für den Spieler auf dieser Position, für den Vorschlag des Co-Trainers */
export const besteRolle = (s: Spieler, pos: Pos, stil: string) => rollenFuer(pos).map(r => ({ r, e: eignung(s, r, pos, stil) })).sort((a, b) => b.e - a.e)[0]?.r;

/** Spielstil und Rolle verrechnet: was der Spieler am Ball sucht, wohin er sich bewegt und wie viel er vorn und hinten beiträgt. */
export interface Spielweise { neigung: Neigung; tiefe: number; box: number; x: number; innen: number; vorn: number; hinten: number }
const speicher = new Map<string, Map<string | undefined, Spielweise>>();
export function spielweise(k: { stil: string; rolle?: string }): Spielweise {
  let von = speicher.get(k.stil); if (!von) speicher.set(k.stil, von = new Map()); const da = von.get(k.rolle); if (da) return da;
  const s = STILE[k.stil], r = SPIELERROLLEN[k.rolle ?? ''], n = (a: keyof Neigung) => r ? Math.sqrt(s?.neigung[a] ?? 1) * (r.neigung?.[a] ?? 1) : s?.neigung[a] ?? 1, mal = (a: 'tiefe' | 'box') => r ? Math.sqrt(s?.[a] ?? 1) * (r[a] ?? 1) : s?.[a] ?? 1, plus = (a: 'x' | 'innen') => r ? (s?.[a] ?? 0) * 0.35 + (r[a] ?? 0) : s?.[a] ?? 0;
  const w: Spielweise = { neigung: { pass: n('pass'), steil: n('steil'), dribbling: n('dribbling'), flanke: n('flanke'), fern: n('fern'), lang: n('lang') }, tiefe: mal('tiefe'), box: mal('box'), x: plus('x'), innen: plus('innen'), vorn: r?.vorn ?? 1, hinten: r?.hinten ?? 1 };
  von.set(k.rolle, w); return w;
}
