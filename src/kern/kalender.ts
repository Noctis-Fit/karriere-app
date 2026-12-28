/** Alle Termine des Nutzers für den Kalender: Spiele, mögliche Pokalrunden, Fristen, Wechsel, Rückkehrer und Turniere. Hier wird nichts verändert. */
import { ANLAGEN } from './finanzen.ts';
import { kader } from './aufstellung.ts';
import { plusTage } from './datum.ts';
import { eigeneJugendspiele } from './jugendliga.ts';
import { offen, selbst } from './markt.ts';
import { eigenesTurnier } from './nationaltrainer.ts';
import { kommendeRunden } from './pokal.ts';
import { saisonEnde, saisonStart } from './regeln.ts';
import { ABREISE, NOMINIERUNG } from './turnier.ts';
import { ausgaben, WETTKAMPF } from './turnierdaten.ts';
import type { Spiel, Welt } from './typen.ts';
import { vereinsName } from './welt.ts';

/** So weit darf der Nutzer höchstens auf einmal vorausrechnen. */
export const WEITESTER = 365;
/** `frist`: Bis dahin wartet eine Entscheidung. `vielleicht`: Pokalrunde, die nur bei einem Weiterkommen stattfindet, der Tag ist der übliche Termin. */
export type Terminart = 'spiel' | 'vielleicht' | 'frist' | 'wechsel' | 'verein' | 'kader' | 'turnier' | 'jugend';
export type Terminziel = 'transfers' | 'karriere' | 'personal' | 'medien' | 'finanzen' | 'jugend' | 'nationalteam' | 'netz' | 'spieler';
export interface Termin { datum: string; art: Terminart; titel: string; text?: string; spiel?: Spiel; ziel?: Terminziel; spieler?: string; /** Kennung des Jugendspiels, Alter und eigene Seite */ jugendspiel?: string }

const liste = (l: string[], n = 6) => l.length > n ? `${l.slice(0, n).join(', ')} und ${l.length - n} weitere` : l.join(', ');

/** Termine vom Saisonbeginn bis ein Jahr nach dem heutigen Tag, nach Datum sortiert. Am selben Tag stehen Spiele vorn. */
export function termine(w: Welt): Termin[] {
  const r: Termin[] = [], von = saisonStart(w.saison), bis = plusTage(w.datum, WEITESTER), v = w.verein, land = w.nationaltrainer?.land, name = (id: string) => w.spieler[id]?.name ?? 'Spieler';
  const neu = (datum: string | undefined, art: Terminart, titel: string, o: Omit<Termin, 'datum' | 'art' | 'titel'> = {}) => { if (datum && datum >= von && datum <= bis) r.push({ datum, art, titel, ...o }); };
  // Fristen laufen in die Zukunft. Abgelaufene räumt das Spiel erst mit der nächsten Woche weg.
  const frist = (datum: string, titel: string, text: string, ziel: Terminziel) => { if (datum >= w.datum) neu(datum, 'frist', titel, { text, ziel }); };

  if (v) for (const s of w.spiele) if (s.h === v || s.a === v) neu(s.datum, 'spiel', '', { spiel: s });
  if (land) for (const t of w.turniere ?? []) for (const s of t.spiele) if (s.h === land || s.a === land) neu(s.datum, 'spiel', '', { spiel: s });
  if (v) for (const x of kommendeRunden(w, v)) neu(x.datum, 'vielleicht', `${x.pokal}: ${x.runde}`, { text: 'Nur wenn wir weiterkommen. Der genaue Tag steht nach der Auslosung fest.' });
  const reise = w.scouting?.reise && w.spiele.find(s => s.id === w.scouting!.reise && !s.erg); if (reise) neu(reise.datum, 'verein', 'Spielbesuch', { text: `Du siehst dir ${vereinsName(w, reise.h)} gegen ${vereinsName(w, reise.a)} an.` });

  const k = v ? kader(w, v) : [];
  for (const jahr of [w.saison, w.saison + 1, w.saison + 2]) {
    neu(`${jahr}-07-01`, 'verein', 'Saisonstart und Wechseltermin', { text: 'Vereinbarte Transfers werden wirksam, der neue Spielplan steht fest.' });
    neu(`${jahr}-01-01`, 'verein', 'Wechseltermin im Winter', { text: 'Vereinbarte Transfers werden wirksam. Ab heute darf man Spieler ablösefrei für den Sommer verpflichten, deren Vertrag ausläuft.' });
    const ende = saisonEnde(jahr - 1), aus = ende >= w.datum ? k.filter(s => s.vertragBis === ende && !s.leiheVon && !offen(w).some(x => x.spieler === s.id)).map(s => s.name) : [];
    neu(ende, 'verein', 'Saisonende', aus.length ? { text: `Auslaufende Verträge: ${liste(aus)}.` } : {});
  }
  if (v) {
    for (const x of offen(w)) if (x.nach === v) neu(x.termin, 'wechsel', `${x.name} kommt`, { text: `${x.leihe ? 'Leihe' : 'Wechsel'} von ${x.von ? vereinsName(w, x.von) : 'der Liste der Vereinslosen'}.`, spieler: x.spieler }); else if (x.von === v) neu(x.termin, 'wechsel', `${x.name} geht`, { text: `${x.leihe ? 'Leihe' : 'Wechsel'} zu ${vereinsName(w, x.nach)}.`, spieler: x.spieler });
    if (selbst(w, v)) for (const a of w.angebote) frist(a.frist, `Angebot für ${name(a.spieler)}`, `${vereinsName(w, a.von)} wartet bis heute auf eine Antwort.`, 'transfers');
    for (const x of w.fuehrung?.freigaben ?? []) frist(x.frist, `Freigabe: ${name(x.spieler)}`, 'Der Transfer wartet auf deine Entscheidung.', 'personal');
    for (const s of k) {
      if (s.verletzt && s.karriereende?.grund !== 'verletzung') neu(s.verletzt.bis, 'kader', `${s.name} ist wieder fit`, { text: `Voraussichtliche Rückkehr nach: ${s.verletzt.art}.`, spieler: s.id });
      if (s.versprochen) neu(s.versprochen.bis, 'kader', `Dein Versprechen an ${s.name}`, { text: `Bis dahin erwartet er drei Einsätze. Bisher sind es ${Math.max(0, s.stat.sp + (s.pokal?.sp ?? 0) - s.versprochen.sp)}.`, spieler: s.id });
    }
    for (const b of w.vereine[v].finanzen?.bau ?? []) neu(b.fertig, 'verein', b.art === 'stadion' ? 'Der Stadionausbau ist fertig' : `Ausbau fertig: ${ANLAGEN[b.art].name}`, { ziel: 'finanzen' });
    if (w.fuehrung?.sponsor) neu(w.fuehrung.sponsor.bis, 'verein', `Der Vertrag mit ${w.fuehrung.sponsor.name} endet`, { ziel: 'personal' });
    if (w.vertrag) neu(w.vertrag.bis, 'verein', 'Dein eigener Vertrag endet', { ziel: 'karriere' });
    if (w.jugend?.verein) for (const s of eigeneJugendspiele(w)) { const e = w.jugend.spiele[s.id]?.e; neu(s.datum, 'jugend', `${s.alter}: ${s.namen[0]} gegen ${s.namen[1]}`, { text: `${s.wettbewerb}, ${s.runde}${e ? `. Endstand ${e[0]}:${e[1]}` : ''}`, ziel: 'jugend', jugendspiel: s.id }); }
  }
  for (const j of w.jobs ?? []) frist(j.frist, `Angebot von ${vereinsName(w, j.verein)}`, 'Der Verein wartet auf deine Antwort.', 'karriere');
  for (const a of w.verband?.angebote ?? []) frist(a.frist, `Angebot als Nationaltrainer: ${w.nationen?.[a.land]?.name ?? a.land}`, 'Der Verband wartet auf deine Antwort.', 'karriere');
  for (const f of w.medien?.fragen ?? []) if (f.gewaehlt === undefined) frist(f.frist, `Medienfrage von ${f.name}`, f.text, 'medien');
  const koop = w.medien?.netz?.koop; if (koop && v) frist(koop.frist, `Werbeangebot von ${koop.firma}`, 'Danach verfällt das Angebot.', 'netz');

  if (land) { neu(w.nationaltrainer!.bis, 'verein', 'Dein Vertrag beim Verband endet', { ziel: 'karriere' }); const t = eigenesTurnier(w); if (t) neu(plusTage(t.beginn, -ABREISE), 'frist', `Der Kader für ${t.name} steht fest`, { text: 'Bis dahin kannst du Spieler austauschen.', ziel: 'nationalteam' }); }
  if (w.nationen) for (const jahr of [w.saison, w.saison + 1, w.saison + 2]) for (const a of ausgaben(jahr)) {
    const n = `${WETTKAMPF[a.art].name} ${a.jahr}`, text = `${a.ort}${a.offen ? '. Termin noch nicht bestätigt' : ''}.`;
    if (a.beginn > saisonStart(2026)) neu(plusTage(a.beginn, -NOMINIERUNG), 'turnier', `${n}: Nominierung der Kader`, { text }); neu(a.beginn, 'turnier', `${n} beginnt`, { text }); neu(a.ende, 'turnier', `${n}: Finale`, { text });
  }
  const rang = (t: Termin) => t.art === 'spiel' ? 0 : t.art === 'frist' ? 1 : t.art === 'jugend' ? 3 : 2;
  return r.sort((a, b) => a.datum.localeCompare(b.datum) || rang(a) - rang(b));
}
