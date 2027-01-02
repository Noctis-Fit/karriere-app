/** Das Leben neben dem Platz: Urlaub in den Pausen, freie Tage, Trainingslager und ab und zu ein Skandal. Richtet sich nach dem Spielplan jedes Vereins. */
import { kader } from './aufstellung.ts';
import { alter, plusTage, tageZwischen } from './datum.ts';
import { FANLEBEN, LEBEN, MITSPIELER, PRIVATECHO, SKANDALCLIP, SKANDALE, SKANDALECHO, SKANDALVEREIN, VEREINSURLAUB, type Skandalart, type Zeitraum } from './lebenstexte.ts';
import { niveau } from './markt.ts';
import { faellig, fanname, fans, frage, laune, poste, vertrauen, wuerfel } from './medien.ts';
import { kontoname, sprecher } from './medienhaeuser.ts';
import { neuer } from './meldungen.ts';
import { kuerze, lege, ueblich } from './netzbasis.ts';
import { geschuetzt } from './schutz.ts';
import { staerke } from './staerke.ts';
import { spieleVonVerein } from './spielbuch.ts';
import type { Beitrag, Motiv, Netzname, Skandal, Spieler, Welt } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import type { Zufall } from './zufall.ts';

/** Privates und Skandale gibt es nur von Erwachsenen. */
export const privat = (w: Welt, s: Spieler) => !geschuetzt(w, s) && alter(s.geb, w.datum) >= 18;
/** Tage seit dem letzten und bis zum nächsten Spiel */
function abstand(w: Welt, v: string) { let vor = 999, nach = 999; for (const s of spieleVonVerein(w, v)) { const d = tageZwischen(s.datum, w.datum); if (d > 0) vor = Math.min(vor, d); else if (d <= 0 && !s.erg) nach = Math.min(nach, -d); } return { vor, nach }; }
/** In welcher Zeit des Jahres ein Verein gerade steckt. `null` heißt: Heute ist Spieltag oder die Vorbereitung darauf. */
export function zeitraum(w: Welt, v: string): Zeitraum | null {
  const { vor, nach } = abstand(w, v), monat = w.datum.slice(5, 7), tag = +w.datum.slice(8);
  if ((monat === '06' || (monat === '07' && tag <= 12)) && vor >= 2 && nach >= 6) return 'sommer'; if ((monat === '07' || monat === '08') && vor > 20 && nach >= 2) return 'lager';
  if ((monat === '12' || monat === '01') && vor + nach >= 12) { if (nach >= (monat === '12' ? 6 : 9)) return 'winter'; if (nach >= 3) return 'lager'; }
  return nach >= 2 ? 'alltag' : null;
}
/** Wählt einen Spieler: aus dem eigenen Kader, der eigenen Liga oder von einem großen Verein. Bekannte kommen öfter dran. */
function wer(w: Welt, z: Zufall, eigene: number, ok: (s: Spieler) => boolean): Spieler | null {
  const l = meineLiga(w), oben = w.ligen.flatMap(x => x.vereine).filter(v => w.vereine[v].niveau >= 80), q = z.next(), v = w.verein && q < eigene ? w.verein : q < 0.8 || !oben.length ? z.aus(l.vereine) : z.aus(oben), k = kader(w, v).filter(s => privat(w, s) && ok(s)); if (!k.length) return null;
  const n = niveau(w, v); return z.gewichtet(k, s => 1.13 ** (staerke(s) - n));
}
const setze = (t: string, w: Welt, s: Spieler, verein = s.verein!, haus = '') => t.replace(/\{s\}/g, s.name).replace(/\{v\}/g, vereinsName(w, verein)).replace(/\{h\}/g, haus);
function echo(w: Welt, z: Zufall, b: Beitrag, texte: readonly string[], n: number) { const l = [...texte]; b.kommentare = []; while (n-- && l.length) b.kommentare.push({ name: fanname(z), art: 'fan', text: l.splice(z.zahl(0, l.length - 1), 1)[0] }); return b; }

/* ---------- Alltag und Urlaub ---------- */
export function privatpost(w: Welt, z: Zufall, s: Spieler, zeit: Zeitraum): Beitrag {
  const L = LEBEN[zeit], id = `s/${s.id}`, monat = +w.datum.slice(5, 7), grillen = monat >= 4 && monat <= 9, wahl = (Object.entries(L.gewicht) as [Motiv, number][]).filter(([m]) => (m !== 'grill' || grillen) && (!s.verletzt || !['fitness', 'lager', 'golf', 'berge'].includes(m)));
  if (z.chance(0.13)) { const b = poste(w, z, { thema: 'privat', art: 'spieler', s, verein: s.verein!, text: neuer(w, z, L.worte), mix: [], wucht: 0.8 }); return echo(w, z, b, PRIVATECHO, z.zahl(2, 3)); }
  const motiv = z.gewichtet(wahl, x => x[1])[0], x = L.szenen[motiv]!, q = z.next(), netz: Netzname = q < 0.24 ? 'zappelfilm' : 'linsensalat', form = netz === 'zappelfilm' ? undefined : q < 0.46 ? 'story' as const : undefined, motive: Motiv[] = [motiv];
  // Manche Beiträge haben mehrere Bilder zum Wischen.
  if (netz === 'linsensalat' && !form && z.chance(0.35)) { const rest = wahl.map(y => y[0]).filter(m => m !== motiv && m !== 'flug'); motive.push(z.aus(rest)); }
  const b = lege(w, z, { netz, name: s.name, art: 'spieler', spieler: s.id, verein: s.verein!, text: neuer(w, z, x.texte), motive, ...(form && { form }), ...(x.ort && { ort: x.ort }), laune: 'gut', likes: ueblich(w, id, netz) * 1.25 }); if (form) return b;
  echo(w, z, b, PRIVATECHO, z.zahl(1, 3)); const k = kader(w, s.verein!).filter(m => m !== s && privat(w, m)); if (k.length && z.chance(0.75)) b.kommentare.unshift({ name: z.aus(k).name, art: 'spieler', text: z.aus(z.chance(0.8) ? MITSPIELER[motiv] ?? MITSPIELER.sonst : MITSPIELER.sonst) }); return b;
}
export function lebenstag(w: Welt) {
  const z = wuerfel(w, 'leben'), mal = w.verein ? zeitraum(w, w.verein) : 'alltag', pause = mal === 'sommer' || mal === 'winter';
  for (let n = pause ? z.zahl(1, 3) : mal === 'lager' ? z.zahl(1, 2) : z.chance(0.6) ? 1 : 0; n--;) {
    const s = wer(w, z, 0.45, s => { const l = w.medien!.zuletzt[`leben/${s.id}`]; return !l || tageZwischen(l, w.datum) >= 9; }), zeit = s && zeitraum(w, s.verein!); if (!s || !zeit) continue; faellig(w, `leben/${s.id}`, 9); privatpost(w, z, s, zeit);
  }
  if (w.verein && mal && mal !== 'alltag' && faellig(w, `leben/verein/${mal}`, 12)) lege(w, z, { netz: 'linsensalat', name: vereinsName(w, w.verein), art: 'verein', verein: w.verein, text: neuer(w, z, VEREINSURLAUB[mal]), motive: [mal === 'lager' ? 'lager' : mal === 'winter' ? 'kabine' : 'stadion'], laune: 'gut', likes: ueblich(w, `v/${w.verein}`, 'linsensalat') });
  if (w.verein && z.chance(0.05)) { const x = z.aus(FANLEBEN); if (faellig(w, `leben/fan/${x.motiv}`, 60)) { const name = fanname(z); lege(w, z, { netz: z.aus(['linsensalat', 'zappelfilm'] as const), name, art: 'fan', verein: w.verein, text: x.text, motive: [x.motiv], laune: 'gut', likes: ueblich(w, `f/${name}`, 'linsensalat') }); } }
  for (const k in w.medien!.zuletzt) if (/^leben\/(?!verein|fan)/.test(k) && tageZwischen(w.medien!.zuletzt[k], w.datum) > 9) delete w.medien!.zuletzt[k];
}

/* ---------- Skandale ---------- */
/** Passt die Geschichte in die Woche des Vereins? */
function passt(w: Welt, s: Spieler, art: Skandalart) {
  if (SKANDALE[art].hart && s.herkunft.staerke !== 'erzeugt') return false; const { vor, nach } = abstand(w, s.verein!), zeit = zeitraum(w, s.verein!); if (zeit === 'sommer' || zeit === 'winter') return art === 'like';
  switch (art) { case 'nachtleben': return nach <= 3 && nach >= 1 && !s.verletzt; case 'bus': case 'friseur': return nach <= 2 || vor <= 1; case 'kabine': return vor <= 1 && !s.verletzt && s.stat.sp > 0; case 'golf': return !!s.verletzt; case 'lieferdienst': return zeit === 'lager' || nach > 2; case 'gerangel': case 'streik': return !s.verletzt; default: return true; }
}
export function enthuelle(w: Welt, z: Zufall, s: Spieler, art: Skandalart, wahr = z.chance(0.75)): Skandal {
  const m = w.medien!, x = SKANDALE[art], haus = z.aus(['krawall', 'krawall', 'krawall', 'stollenfunk', 'kreidestrich'] as const), verein = s.verein!, eigen = verein === w.verein;
  const b = poste(w, z, { thema: 'skandal', art: 'presse', haus, s, verein, text: setze(neuer(w, z, x.enthuellung), w, s), mix: [], wucht: 2.2, extra: { form: 'foto', motive: [x.motiv] } }); echo(w, z, b, SKANDALECHO, z.zahl(3, 5));
  if (z.chance(0.7)) lege(w, z, { netz: 'linsensalat', name: b.name, art: 'presse', spieler: s.id, verein, text: b.text, motive: [x.motiv], laune: 'schlecht', likes: b.likes * 2 });
  const k: Skandal = { id: m.nr++, art, spieler: s.id, verein, haus, datum: w.datum, naechste: plusTage(w.datum, 1), stufe: 0, wahr, beitrag: b.id }; (m.skandale ??= []).unshift(k); if (m.skandale.length > 12) m.skandale.length = 12;
  if (eigen) { fans(m, -0.8); vertrauen(w, -0.3); frage(w, z, 'disziplin', setze(x.frage, w, s), { spieler: s.id }); } else if (wahr) { s.form = Math.max(-10, s.form - 0.6); laune(s, -2); } return k;
}
function weiter(w: Welt, z: Zufall, k: Skandal) {
  const s = w.spieler[k.spieler], x = SKANDALE[k.art as Skandalart], m = w.medien!; if (!s || s.verein !== k.verein || !x) { k.stufe = 3; return; }
  const alt = m.beitraege.find(b => b.id === k.beitrag), zitat = alt && { zitat: { id: alt.id, name: alt.name, text: alt.text } }; k.stufe++; k.naechste = plusTage(w.datum, z.zahl(1, 2));
  if (k.stufe === 1) {
    const name = fanname(z); if (z.chance(0.75)) echo(w, z, lege(w, z, { netz: 'zappelfilm', name, art: 'fan', verein: k.verein, spieler: s.id, text: setze(z.aus(SKANDALCLIP), w, s), motive: [x.motiv], laune: 'neutral', likes: (alt?.likes ?? 500) * 2 }), SKANDALECHO, 3);
    // Für den eigenen Verein spricht der Nutzer, wenn er die Frage der Medien beantwortet.
    if (k.verein !== w.verein) { const t = sprecher(w, k.verein), tr = t !== null && z.chance(0.5); poste(w, z, { thema: 'skandal', art: tr ? 'trainer' : 'verein', ...(tr && { name: `${t}, Trainer ${vereinsName(w, k.verein)}` }), verein: k.verein, text: setze(z.aus(SKANDALVEREIN[tr && k.wahr ? 'trainer' : 'verein']), w, s), mixThema: 'gut', mix: ['fan', 'fan'], extra: zitat }); } return;
  }
  k.stufe = 3; if (k.wahr && k.art === 'wetten') s.sperre += z.zahl(4, 8); if (k.wahr) { const b = poste(w, z, { thema: 'skandal', art: 'spieler', s, verein: k.verein, text: setze(neuer(w, z, x.gestaendnis), w, s), mixThema: 'gut', mix: ['fan', 'fan', 'spieler'], extra: zitat }); b.likes = Math.round(b.likes * 1.4); if (k.verein === w.verein) fans(m, 0.8); return; }
  poste(w, z, { thema: 'skandal', art: 'presse', name: alt?.name ?? kontoname(w, k.haus, k.verein), haus: k.haus, s, verein: k.verein, text: setze(x.klarstellung, w, s), mixThema: 'schlecht', mix: ['fan', 'fan', 'spieler'], extra: zitat });
  if (k.verein === w.verein) { fans(m, 1); const f = m.fragen.find(f => f.art === 'disziplin' && f.spieler === s.id && f.datum === k.datum); if (f?.gewaehlt === 1) laune(s, 4); else if (f?.gewaehlt !== undefined) { laune(s, -5); nachricht(w, `${s.name} ist enttäuscht`, `Der Bericht über ${s.name} war falsch. Er hätte sich gewünscht, dass du zuerst mit ihm sprichst.`, false, s.name); } }
}
export function skandaltag(w: Welt) {
  const z = wuerfel(w, 'skandal'), m = w.medien!; for (const k of m.skandale ?? []) if (k.stufe < 3 && k.naechste <= w.datum) weiter(w, z, k);
  if (!z.chance(0.05) || (m.skandale ?? []).some(k => tageZwischen(k.datum, w.datum) < 16)) { kuerze(w); return; }
  const s = wer(w, z, 0.3, s => !(m.skandale ?? []).some(k => k.spieler === s.id)); if (!s) return; const l = (Object.keys(SKANDALE) as Skandalart[]).filter(a => passt(w, s, a) && !(m.skandale ?? []).slice(0, 4).some(k => k.art === a)); if (l.length) enthuelle(w, z, s, z.gewichtet(l, a => SKANDALE[a].hart ? 2 : 1)); kuerze(w);
}
