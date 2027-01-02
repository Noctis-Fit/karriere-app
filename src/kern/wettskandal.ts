/**
 * Folgen von Wetten für den Nutzer. Wie im echten Fußball ist es Spielern, Trainern und Funktionären verboten, auf Fußball zu wetten. Meist merkt es niemand.
 * Je näher die Wette am eigenen Verein liegt, desto auffälliger ist sie. Fliegt der Nutzer auf, folgen Schlagzeilen, eine Ermittlung und ein Urteil:
 * Einstellung, Geldstrafe, Sperre oder das Ende des Vertrags. Betroffen ist immer nur die Figur des Nutzers, nie ein echter Spieler oder Trainer.
 */
import { plusTage, tageZwischen, wochentag, zeige } from './datum.ts';
import { entlasse } from './karriere.ts';
import { fans, poste, vertrauen, wuerfel } from './medien.ts';
import { legeNieder } from './nationaltrainer.ts';
import { bucheprivat, ergaenzePrivat, euro, mitZufall, monatsgeld } from './privat.ts';
import { verliereVertrag } from './spielerkarriere.ts';
import { spieleVonVerein } from './spielbuch.ts';
import { gesperrt, istCheftrainer, istSpieler, meinSpieler } from './trainerteam.ts';
import type { Tipp, Welt, Wettschwere } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import type { Wettspiel } from './wetten.ts';
import { partner } from './zweite.ts';

const GERICHT = 'Sportgericht', HOECHST = 250, /** Auffälligkeit je Tipp und Schwere */ GEWICHT = [0.08, 0.6, 6, 30] as const;
export const VERGEHEN: Record<Wettschwere, string> = { 0: 'Wetten auf Fußballspiele', 1: 'Wetten auf Spiele im eigenen Wettbewerb', 2: 'Wetten auf Spiele der eigenen Mannschaft', 3: 'Wetten gegen die eigene Mannschaft' };
/** Warum der Nutzer zurzeit nicht wetten kann */
export const wettsperre = (w: Welt) => w.privat?.ermittlung ? 'Dein Wettkonto ist eingefroren, solange gegen dich ermittelt wird.' : gesperrt(w) ? `Dein Wettkonto ist bis zum Ende deiner Sperre am ${zeige(w.privat!.sperre!.bis)} geschlossen.` : null;

/** Würde sich der Tipp über eine Niederlage der Mannschaft auf dieser Seite freuen? */
function gegen(t: Pick<Tipp, 'markt' | 'wahl'>, heim: boolean) {
  const [i, j] = t.wahl.split(':').map(Number); if (t.markt === 'ergebnis') return heim ? i < j : j < i;
  const er = heim ? '2' : '1', ich = heim ? '1' : '2'; return ['sieger', 'halbzeit', 'vorsprung'].includes(t.markt) ? t.wahl[0] === er : t.markt === 'doppelt' && !t.wahl.includes(ich);
}
export function schwere(w: Welt, t: Pick<Tipp, 'art' | 'liga' | 'markt' | 'wahl'>, s: Pick<Wettspiel, 'h' | 'a'>): Wettschwere | null {
  if (!w.verein && !w.nationaltrainer) return null; // Ohne Amt ist Wetten erlaubt.
  const ich = w.ich?.id, auswahl = ich ? w.turniere?.flatMap(x => Object.entries(x.kader).filter(([, k]) => k.some(n => n.id === ich)).map(([l]) => l)) ?? [] : []; const eigene = new Set([...auswahl, w.verein, w.verein && partner(w, w.verein), w.nationaltrainer?.land].filter(Boolean)), h = eigene.has(s.h), a = eigene.has(s.a); if (h && a) return 2; if (h || a) return gegen(t, h) ? 3 : 2;
  if (t.art === 'jugend') return w.jugend?.verein && (t.liga === 'YL' ? w.jugend.yl?.st[w.jugend.verein] : w.jugend.ligen.find(l => l.id === t.liga)?.st[w.jugend.verein]) !== undefined ? 1 : 0;
  if (t.art === 'land') return w.nationaltrainer && w.turniere?.find(x => x.id === t.liga)?.gruppen.flat().includes(w.nationaltrainer.land) ? 1 : 0;
  return w.verein && (w.vereine[w.verein].liga === t.liga || w.pokale?.some(p => `pokal-${p.id}` === t.liga && p.teilnehmer.includes(w.verein))) ? 1 : 0;
}
/** Merkt sich einen verbotenen Tipp. Hohe Einsätze fallen schneller auf. */
export function merkeVerstoss(w: Welt, t: Tipp, s: Wettspiel, einsatz: number) {
  const n = schwere(w, t, s); if (n === null) return; const p = ergaenzePrivat(w), groesse = Math.max(0.3, Math.min(3, Math.sqrt(einsatz / Math.max(400, monatsgeld(w).netto * 0.04))));
  p.verstoesse[n]++; p.verdacht = Math.min(HOECHST, p.verdacht + GEWICHT[n] * groesse);
}

/** Ist der Nutzer auch Spieler, fehlt er in allen Spielen seines Vereins bis zum Ende der Sperre. */
function sperreSpieler(w: Welt) {
  const s = meinSpieler(w), e = w.privat?.sperre; if (!s || !e) return; if (e.bis <= w.datum) { s.sperre = 0; return; }
  s.sperre = Math.max(1, s.verein ? spieleVonVerein(w, s.verein).filter(x => !x.erg && x.datum >= w.datum && x.datum < e.bis).length : 0);
}
/** Jeden Tag: Sperren enden, Urteile fallen. Einmal in der Woche prüft die Aufsicht, ob etwas auffällt. */
export function wettaufsicht(w: Welt) {
  const p = ergaenzePrivat(w);
  sperreSpieler(w);
  if (p.sperre && p.sperre.bis <= w.datum) { delete p.sperre; if (istCheftrainer(w) && w.verein) w.vereine[w.verein].taktik.auto = false; nachricht(w, 'Deine Sperre ist vorbei', istSpieler(w) && w.verein ? 'Ab heute darfst du wieder spielen.' : w.verein || w.nationaltrainer ? 'Ab heute darfst du dein Amt wieder ausüben.' : 'Ab heute darfst du wieder im Fußball arbeiten. Ich höre mich nach einer neuen Aufgabe für dich um.', true, w.verein || w.nationaltrainer ? GERICHT : 'Dein Berater'); }
  if (p.ermittlung) { if (p.ermittlung.urteil <= w.datum) urteile(w); return; }
  if (wochentag(w.datum) !== 1) return; p.verdacht *= 0.93; if (p.verdacht < 0.5) { p.verdacht = 0; p.verstoesse = [0, 0, 0, 0]; }
  if (p.verdacht && (w.verein || w.nationaltrainer) && !p.sperre && mitZufall(w, z => z.chance(0.012 * (p.verdacht / 100) ** 1.3))) return enthuelleWetten(w);
  casinogerede(w);
}
const ANTWORTEN = [{ text: 'Ich gebe alles zu und bitte um Entschuldigung.', art: 'gestehen' as const }, { text: 'Die Vorwürfe sind falsch.', art: 'leugnen' as const }, { text: 'Dazu sage ich nichts, bis es ein Urteil gibt.', art: 'schweigen' as const }];
const SCHLAGZEILE: Record<Wettschwere, string[]> = {
  0: ['WETT-WIRBEL! {n} soll mit eigenem Konto auf Fußballspiele gewettet haben. Das ist allen verboten, die im Fußball arbeiten.'],
  1: ['WETT-SKANDAL! {n} soll auf Spiele im eigenen Wettbewerb gewettet haben. Der Verband ermittelt.'],
  2: ['WETT-SKANDAL bei {v}! {n} soll auf Spiele der eigenen Mannschaft gesetzt haben. Der Verband ermittelt.'],
  3: ['UNFASSBAR! {n} soll GEGEN die eigene Mannschaft gewettet haben. {v} droht ein Beben.'],
};
const verein = (w: Welt) => w.verein ? vereinsName(w, w.verein) : w.nationen?.[w.nationaltrainer?.land ?? '']?.name ?? 'Der Verband';
/** So nennt die Presse den Nutzer. Hat er einen echten Spieler übernommen, fällt dessen Name nicht: Harte Vorwürfe gibt es nur gegen erfundene Personen. */
const wer = (w: Welt) => { const s = meinSpieler(w); return s && s.herkunft.staerke !== 'erzeugt' ? 'Ein Spieler' : w.nutzer; };
export function enthuelleWetten(w: Welt) {
  const p = ergaenzePrivat(w), n = ([3, 2, 1, 0] as const).find(i => p.verstoesse[i]) ?? 0, z = wuerfel(w, 'wetten'), text = z.aus(SCHLAGZEILE[n]).replace('{n}', wer(w)).replace('{v}', verein(w));
  p.ermittlung = { seit: w.datum, urteil: plusTage(w.datum, z.zahl(12, 20)), schwere: n }; p.akte.unshift({ datum: w.datum, text: `Ermittlung eröffnet: ${VERGEHEN[n]}` });
  if (w.medien) { poste(w, z, { thema: 'fuehrung', art: 'presse', haus: 'krawall', gross: true, text, mixThema: 'schlecht', mix: ['fan', 'fan', 'fan', 'gegner', 'talk'], wucht: 4 }); poste(w, z, { thema: 'fuehrung', art: 'presse', haus: 'grashalm', text: `Der Verband bestätigt Ermittlungen gegen ${wer(w)}. Es geht um ${VERGEHEN[n]}. Ein Urteil wird bis zum ${zeige(p.ermittlung.urteil)} erwartet.`, mixThema: 'schlecht', mix: ['fan', 'fan'], wucht: 2 }); fans(w.medien, [-3, -7, -14, -30][n]); w.medien.glaube = Math.max(0, w.medien.glaube - [4, 10, 18, 35][n]); }
  vertrauen(w, [-3, -8, -16, -35][n]); if (w.ich) w.ich.trainer = Math.max(0, w.ich.trainer - [2, 6, 14, 35][n]);
  nachricht(w, 'Ermittlung wegen Wetten', `Uns liegen Hinweise auf ${VERGEHEN[n]} vor. Das ist allen Spielern, Trainern und Funktionären verboten. Wir entscheiden bis zum ${zeige(p.ermittlung.urteil)}. Dein Wettkonto ist so lange eingefroren. Möchtest du dich äußern?`, true, GERICHT); w.post[0].antworten = [...ANTWORTEN];
}
export function antworteErmittlung(w: Welt, art: 'gestehen' | 'leugnen' | 'schweigen'): string {
  const e = w.privat?.ermittlung; if (!e) return 'Das Verfahren ist schon abgeschlossen.'; e.antwort = art; const z = wuerfel(w, 'aussage');
  if (art === 'schweigen') return 'Deine Anwälte teilen mit, dass du dich vorerst nicht äußerst.';
  if (w.medien) { poste(w, z, { thema: 'fuehrung', art: 'presse', haus: 'grashalm', text: art === 'gestehen' ? `${wer(w)} räumt die Wetten ein: „Das war ein schwerer Fehler. Ich bitte alle um Entschuldigung.“` : `${wer(w)} weist die Wettvorwürfe zurück: „Daran ist nichts wahr.“`, mixThema: art === 'gestehen' ? 'gut' : 'schlecht', mix: ['fan', 'fan', 'talk'], wucht: 2 }); if (art === 'gestehen') { fans(w.medien, 2); w.medien.glaube = Math.min(100, w.medien.glaube + 5); } }
  return art === 'gestehen' ? 'Dein Geständnis wird sich mildernd auswirken.' : 'Kann der Verband die Wetten beweisen, fällt die Strafe härter aus.';
}
/** Spanne der Sperre in Tagen, Geldstrafe als Anteil am Jahresgehalt, Aussicht auf Einstellung und auf die Trennung vom Verein */
export const STRAFEN: Record<Wettschwere, { sperre: [number, number]; geld: number; frei: number; weg: number }> = {
  0: { sperre: [0, 0], geld: 0.02, frei: 0.55, weg: 0 }, 1: { sperre: [21, 60], geld: 0.08, frei: 0.2, weg: 0.05 }, 2: { sperre: [60, 160], geld: 0.2, frei: 0.08, weg: 0.4 }, 3: { sperre: [200, 400], geld: 0.5, frei: 0.02, weg: 1 },
};
function urteile(w: Welt) {
  const p = ergaenzePrivat(w), e = p.ermittlung!, s = STRAFEN[e.schwere], z = wuerfel(w, 'urteil'), was = VERGEHEN[e.schwere], g = e.antwort === 'gestehen', l = e.antwort === 'leugnen'; delete p.ermittlung; p.verdacht = 0; p.verstoesse = [0, 0, 0, 0];
  const melde = (text: string, gut = false) => { p.akte.unshift({ datum: w.datum, text }); p.akte.length = Math.min(p.akte.length, 20); if (w.medien) poste(w, z, { thema: 'fuehrung', art: 'presse', haus: 'grashalm', gross: true, text: `Urteil gegen ${wer(w)}: ${text}`, mixThema: gut ? 'gut' : 'schlecht', mix: ['fan', 'fan', 'talk'], wucht: 3 }); };
  if (z.chance(g ? s.frei * 0.5 : l ? s.frei * 1.6 : s.frei)) { melde('Das Verfahren ist eingestellt.', true); vertrauen(w, 4); nachricht(w, 'Verfahren eingestellt', 'Die Beweise reichen nicht aus. Dein Wettkonto ist wieder frei. Wir weisen noch einmal darauf hin, dass Wetten auf Fußball für dich verboten sind.', true, GERICHT); return; }
  const faktor = g ? 0.7 : l ? 1.3 : 1, tage = Math.round(z.zahl(...s.sperre) * faktor), jahr = monatsgeld(w).brutto * 12, geld = Math.round(Math.min(p.konto, Math.max(1500, jahr * s.geld * faktor)) / 100) * 100;
  if (geld) bucheprivat(w, -geld, 'Geldstrafe des Sportgerichts'); const teile = [geld ? `eine Geldstrafe von ${euro(geld)}` : '', tage ? `eine Sperre bis zum ${zeige(plusTage(w.datum, tage))}` : ''].filter(Boolean).join(' und ') || 'ein Verweis';
  if (tage) p.sperre = { seit: w.datum, bis: plusTage(w.datum, tage) }; sperreSpieler(w); melde(`${teile[0].toUpperCase()}${teile.slice(1)} wegen ${was}.`.replace('Eine Geldstrafe', 'Geldstrafe').replace('und eine Sperre', 'und Sperre'));
  nachricht(w, tage ? 'Du bist gesperrt' : 'Urteil des Sportgerichts', `Das Urteil lautet: ${teile}. Der Grund: ${was}.${tage ? ` ${istSpieler(w) ? 'In dieser Zeit darfst du nicht spielen und den Verein nicht wechseln.' : 'In dieser Zeit ruht dein Amt. Du darfst nicht aufstellen, keine Transfers führen und kein neues Amt annehmen.'}` : ''}`, true, GERICHT);
  w.ruf = (w.ruf ?? 60) - [0.2, 1, 2.5, 6][e.schwere];
  const weg = z.chance(g ? s.weg * (e.schwere === 3 ? 0.92 : 0.6) : s.weg);
  if (weg && istSpieler(w)) return verliereVertrag(w, 'Nach dem Urteil des Sportgerichts lösen wir deinen Vertrag mit sofortiger Wirkung auf.');
  if (weg && w.verein) return entlasse(w, 'Nach dem Urteil des Sportgerichts lösen wir deinen Vertrag mit sofortiger Wirkung auf.');
  if (weg && w.nationaltrainer) { legeNieder(w, 'Vertrag aufgelöst'); nachricht(w, 'Der Verband trennt sich von dir', 'Nach dem Urteil des Sportgerichts lösen wir deinen Vertrag mit sofortiger Wirkung auf.', true, 'Verband'); return; }
  if (!tage || !w.verein) return;
  if (istCheftrainer(w)) { w.vereine[w.verein].taktik.auto = true; nachricht(w, 'Ich übernehme, bis du zurück bist', 'Ich stelle während deiner Sperre auf und leite die Spiele. Danach gehört die Mannschaft wieder dir.', false, 'Co-Trainer'); }
}
/** Das Casino ist erlaubt. Wer dort sehr viel verliert, liest das selten auch in der Zeitung. */
function casinogerede(w: Welt) {
  const p = w.privat!, n = p.monat.casino; if (!w.medien || !w.verein || wer(w) !== w.nutzer || n < 25_000 || n < p.monat.start * 0.35 || !mitZufall(w, z => z.chance(0.05))) return; const l = w.medien.zuletzt['casino']; if (l && tageZwischen(l, w.datum) < 120) return; w.medien.zuletzt['casino'] = w.datum;
  poste(w, wuerfel(w, 'casino'), { thema: 'fuehrung', art: 'presse', haus: 'krawall', text: `Lange Nächte im Online-Casino? ${wer(w)} soll dort in wenigen Wochen ein kleines Vermögen verspielt haben.`, mixThema: 'schlecht', mix: ['fan', 'fan', 'fan', 'talk'], wucht: 2 }); fans(w.medien, -3); vertrauen(w, -4);
  nachricht(w, 'Bericht über deine Casino-Nächte', 'Verboten ist das nicht, aber es wirft kein gutes Licht auf den Verein. Wir bitten dich, damit aufzuhören.', false, 'Vorstand');
}
