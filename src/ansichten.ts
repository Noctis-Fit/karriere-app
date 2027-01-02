/** Lesende Sichten auf die Spielwelt für die Oberfläche. Hier wird nichts verändert. */
import { aufstellungsMaengel, eigenesSpielHeute, einsatzminuten, naechstesSpiel } from './kern/tag.ts';
import { besteElf, einsatzbereit, kader } from './kern/aufstellung.ts';
import { alter, plusTage, tageZwischen } from './kern/datum.ts';
import { erwartungen, fahrtkosten, fanhindernis, type Fanschritt, freunde, protesttext, rivalen, rueckhalt, stimmung, szene, WESEN } from './kern/fans.ts';
import { INVESTOREN, lage, ZIELE } from './kern/vereinswelt.ts';
import { amtVon, EXROLLEN } from './kern/ehemalige.ts';
import { analysiereSpiel, schwaechen, type Hebel } from './kern/analyse.ts';
import { formlage } from './kern/form.ts';
import { WARUM } from './kern/lebenslauf.ts';
import { FORMATIONEN, formationsname } from './kern/formationen.ts';
import { aufstiegsreihe, darueber, darunter, hauptrunde, mitOberem, regelFuer, saisonEnde, saisonName, saisonStart, spielplaetze, teilung } from './kern/regeln.ts';
import { maxWechsel, minute, type Partie, elferstand, gewicht } from './kern/spiel.ts';
import { mitarbeiter } from './kern/grashalmteam.ts';
import { festeEinnahmen, gesperrt, grenzeFuer, insolvenzpunkte, kaderkosten, reichweite, schluessel, spieltEuropa, trikotverkauf } from './kern/wirtschaft.ts';
import type { Auftrag } from './kern/selbst.ts';
import { trikots } from './ui/farben.ts';
import { besetzung, kommentiere } from './kern/grashalm.ts';
import { charakter, charaktertyp, TYPEN } from './kern/charakter.ts';
import { eingewoehnung, gesamtwert, paare } from './kern/chemie.ts';
import { anfaellig, belastung, risiko } from './kern/belastung.ts';
import { darfBehandeln, geschont, HOECHSTENS_SCHONEN, lastname, phase, PHASEN, PLAENE, rehahindernis, rehastand, risikostufe, rueckkehrhindernis, spezialisthindernis, spezialistKosten, TEILE } from './kern/medizin.ts';
import { EINZELN, kabinenlage, kapitaen, redezeit, vertrauen } from './kern/kabine.ts';
import { geschuetzt } from './kern/schutz.ts';
import { rohwert, staerke, staerkeAuf } from './kern/staerke.ts';
import { honorarsatz, klauselwahl, MAX_ANTEIL, nachlass } from './kern/klauseln.ts';
import { linie, WUNSCHTEXT } from './kern/transferstrategie.ts';
import { kennwerte, stilId, stilVon } from './kern/stile.ts';
import { szenenliste } from './kern/szenen.ts';
import { ligatabelle } from './kern/tabelle.ts';
import { spieleVonVerein } from './kern/spielbuch.ts';
import { privatVon } from './kern/privat.ts';
import { boersenerloes, boersenhindernis, entnahmehindernis, entnehmbar, handelbar, kaufkarte, kaufliste, kursText, LANGZIELE, preisVon, rundenangebote, sanierungslage, verkaeuflich, vereinswert, zielwahl } from './kern/besitz.ts';
import { type Anweisung, AEMTER, ATTRIBUTE, GRUPPEN, type Rehaplan, type Szenen, type Amt, type Bereich, type Schwerpunkt, type Ehemaliger, type Laenderspiel, type Nominierter, type Pokal, type Pos, type Rolle, type Spiel, type Spielanalyse, type Spieler, type TabellenZeile, type Welt } from './kern/typen.ts';
import { meineLiga } from './kern/welt.ts';
import { GAST, istLigaspiel, ligaphase, pokalLiga } from './kern/pokal.ts';
import { siegerVon } from './kern/relegation.ts';
import { darfNominieren, eigenesLaenderspiel, eigenesTurnier, landesstaerke, naechstes, turnierziel, verbandschance } from './kern/nationaltrainer.ts';
import { abstellGrund, BUCHSTABEN, farbe, gruppentabelle, kandidaten, NOMINIERUNG, ABREISE, schuetzen } from './kern/turnier.ts';
import { ausgaben, WETTKAMPF } from './kern/turnierdaten.ts';
import { EINFLUESSE, runde, schaetzung, vertragsaufschlag, type Einfluss } from './kern/marktwert.ts';
import { abfindung, abloesefrei, einigung, forderung, geplanterLohn, hindernis, marktwert, niveau, offen, selbst, trainerwuensche, vereinbarung, zeigeGeld } from './kern/markt.ts';

import { stufe, ANLAGEN, ARTEN, bauhindernis, jahresgehalt, jeBesucher, kosten, kreditrahmen, MAX_STUFE, plaetze, unterhalt, type Plan } from './kern/finanzen.ts';
import { aktuell, amtshindernis, AMTSNAME, anfangsamt, AUFGABEN, gesucht, gremium, investition, investorAb, sponsoren, STRATEGIEN, suchbar } from './kern/aemter.ts';
import { abfindungPerson, amtRang, bewerber, darfBesetzen, ROLLEN, ROLLENLISTE, trainerabfindung, trainerkandidaten } from './kern/stab.ts';
import { amt, INTERIM, chance, waehlbareLaender } from './kern/karriere.ts';
import { abfindungScout, besuchbar, gutachten, kenntnis, maxScouts, schaetze, schaetzePotenzial, schaetzeStaerke, SUCHWOCHEN, VEREINSWOCHEN } from './kern/scouting.ts';
import { termine, WEITESTER } from './kern/kalender.ts';
import { ansageplatz, postsperre, serie, THEMEN, themen, TOENE, type Ton } from './kern/medien.ts';
import { partner, verschiebeGrund } from './kern/zweite.ts';
import { jugendansichten, team } from './jugendansichten.ts';
import { geschichtsansichten } from './geschichtsansichten.ts';
import { traineransichten } from './traineransichten.ts';
import { rufVon, traineralter, vertragsende } from './kern/trainerwelt.ts';
import { aussichtBei, AUSSICHT, BELASTUNG, gespraechshindernis, prognose, THEMEN as SPIELERTHEMEN, TRAINING, trainingswert, trainingsziele, zielstand } from './kern/spielerkarriere.ts';
import { runterGrund, teamFuer } from './kern/jugend.ts';
import { eigeneJugendspiele, type Jugendspiel } from './kern/jugendliga.ts';
import { betreutesSpielHeute, jugendlage, jugendspieleHeute } from './kern/jugendspiel.ts';
import { beratungsspiel, darfTeamWechseln, MAX_RAT, MAX_VORSCHLAEGE, trainierte, vorschlaegeFuer } from './kern/trainerarbeit.ts';
import { arbeitVon, BEREICHE, binIch, coacht, istCheftrainer, istCoTrainer, istJugendtrainer, istSpieler, MAX_FOERDERN, meinSpieler, SCHWERPUNKTE, unterChef, absetzbar, blockiert } from './kern/trainerteam.ts';
import { geruechtestand, netzansichten, ungelesenNetz } from './netzansichten.ts';
import { handyansichten, ungelesenMail, ungelesenMessenger } from './handyansichten.ts';
import { sendungZu, showansichten } from './showansichten.ts';
import { wettansichten } from './wettansichten.ts';
import { eignung, rolleAusIdee, rollenFuer, spielweise } from './kern/rollen.ts';
import { ideenname, TAKTIKEN, vorgabenVon } from './kern/taktiken.ts';
import { gegenmittel, passung } from './kern/taktikwirkung.ts';
import { laune } from './kern/emotion.ts';
import { vorliebeVon, vorliebe } from './kern/trainertaktik.ts';
/** Spielidee des Trainers für Vereins- und Personalseite, mit Herkunft der Angabe */
const trainerinfo = (w: Welt, name: string) => { const p = name === w.nutzer ? undefined : w.trainer?.[name]; return { alter: p ? traineralter(w, name) : null, ruf: p ? Math.round(rufVon(w, name)) : null, vertrag: vertragsende(p) }; };
const trainertaktik = (w: Welt, v: Welt['vereine'][string]) => { const x = vorliebeVon(w, v), u = v.taktik.umstellung; return x && { idee: ideenname(x.stil), stil: x.stil, formation: x.formation, andere: x.andere, belegt: x.belegt, bekannt: x.bekannt, quelle: x.quelle ?? null, flexibel: x.flexibel, jetzt: u ? { formation: u.formation, idee: ideenname(u.stil) } : null }; };

/** Namen der Vereine, soweit sie im Spiel vorkommen, ohne Doppelte */
const namen = (w: Welt, l?: string[]) => [...new Set((l ?? []).flatMap(id => w.vereine[id]?.name ?? []))];
/** Langfristige Lage eines Vereins für seine Seite. Fehlt bei Zweitvertretungen und Gastvereinen. */
function profil(w: Welt, id: string) {
  const v = w.vereine[id], g = v.weg; if (!g) return null; const d = g.tradition - v.niveau;
  return { ziel: ZIELE[g.ziel].name, text: ZIELE[g.ziel].text, seit: g.zielSeit, transfers: { name: linie(w, id).name, text: linie(w, id).text }, lage: lage(v), rang: d > 3 ? 'Großer Name, der bessere Zeiten kannte' : d < -3 ? 'Aufsteiger der letzten Jahre' : null,
    investor: g.investor ? { name: g.investor.name, art: INVESTOREN[g.investor.art], seit: g.investor.seit } : null, umbauBis: g.umbau ? g.umbau.bis + 1 : null,
    verlauf: [...g.verlauf].reverse().map(([s, l, p]) => ({ saison: saisonName(s), liga: w.ligen.find(x => x.id === l)?.name ?? '', platz: p })), ereignisse: (w.chronik ?? []).filter(e => e.verein === id).slice(0, 8).map(e => ({ id: e.id, datum: e.datum, text: e.text })) };
}
/** Klausel und Weiterverkaufsbeteiligung. Klauseln aus der Zeit vor der Karriere sind geschätzt. */
const vertragsdetails = (w: Welt, s: Spieler) => ({ klausel: s.klausel ?? null, klauselGeschaetzt: !!s.klausel && s.herkunft.vertrag !== 'erzeugt', weiter: s.weiter && w.vereine[s.weiter.an] ? { an: w.vereine[s.weiter.an].name, anteil: s.weiter.anteil, basis: s.weiter.basis } : null });
/** Fans eines Vereins: Stimmung, Erwartung, Fanszene, Rivalen und Freunde. Fehlt bei Zweitvertretungen und Gastvereinen. */
function fanlage(w: Welt, id: string) {
  const v = w.vereine[id], f = v?.fans; if (!f) return null; const l = w.ligen.find(x => x.id === v.liga)!, t = ligatabelle(l, w.spiele), x = szene(v), p = f.protest;
  return { stimmung: Math.round(stimmung(w, id)), erwartet: erwartungen(w, l).get(id)!, platz: t[0]?.sp ? t.findIndex(z => z.verein === id) + 1 : null, szene: x && { name: x.name, bezug: x.bezug, mitglieder: x.mitglieder, wesen: WESEN[x.art].name, text: WESEN[x.art].text }, beirat: !!f.beirat,
    protest: p ? { text: protesttext(w, id)!, grund: p.grund, stufe: p.stufe, seit: p.seit } : null, rivalen: rivalen(w, id).slice(0, 8).map(r => ({ ...vk(w, r.id), art: r.art })), freunde: freunde(w, id).map(r => vk(w, r)) };
}
const imAmt = (w: Welt, id: string) => (w.ehemalige ?? []).flatMap(e => { const a = amtVon(e); return a?.verein === id ? [{ name: e.name, was: EXROLLEN[a.was], hier: e.vereine.includes(id) }] : []; });

export const POS_REIHE: Pos[] = ['TW', 'RV', 'IV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'];
const vk = (w: Welt, id: string) => { const v = w.vereine[id]; if (!v && w.nationen?.[id]) return { id: '', name: w.nationen[id].name, kurz: id, farbe: farbe(id) }; if (!v) return { id: '', name: 'Ohne Verein', kurz: '–', farbe: '#5b6470' }; return { id, name: v.name, kurz: v.kurz, farbe: v.farbe }; };
export const spielZeile = (w: Welt, s: Spiel) => ({ id: s.id, tag: s.tag, pokal: w.pokale?.find(p => s.liga === pokalLiga(p.id))?.name ?? null, runde: s.runde ?? `${s.tag}. Spieltag`, elfer: s.elfer ?? null, verlaengert: !!s.verlaengert, datum: s.datum, h: vk(w, s.h), a: vk(w, s.a), erg: s.erg, bericht: !!s.ereignisse, eigenes: s.h === w.verein || s.a === w.verein });
/** Ein Jugendspiel im selben Aufbau wie `spielZeile` */
export const jugendZeile = (w: Welt, s: Jugendspiel): ReturnType<typeof spielZeile> => { const x = w.jugend!.spiele[s.id], v = (id: string) => { const t = team(w, id); return { ...t, name: `${t.name} ${s.alter}` }; }; return { id: s.id, tag: s.tag, pokal: s.wettbewerb, runde: s.runde, elfer: x?.elfer ?? null, verlaengert: false, datum: s.datum, h: v(s.h), a: v(s.a), erg: x?.e ?? null, bericht: !!x?.bericht, eigenes: true }; };
/** Alle Ligen und Pokale für die Auswahl */
const wettbewerbe = (w: Welt) => [...w.ligen.map(x => ({ id: x.id, name: x.name, land: x.land })), ...(w.pokale ?? []).map(p => ({ id: pokalLiga(p.id), name: p.name, land: p.art === 'europa' ? 'Europapokale' : p.art === 'super' ? 'Superpokale' : 'Pokale' })), ...[...(w.turniere ?? [])].reverse().map(t => ({ id: `turnier-${t.id}`, name: t.name, land: 'Nationalturniere' }))];
const platzName = (w: Welt, s: Spiel) => s.ort ?? (s.neutral ? 'Neutraler Platz' : w.vereine[s.h].stadion);
const laendername = (w: Welt, id: string) => ({ id, name: w.nationen?.[id]?.name ?? id });
const ligaTabelle = (w: Welt, id: string) => { return ligatabelle(w.ligen.find(x => x.id === id)!, w.spiele); };
/** Bedeutung der Tabellenplätze: Aufstieg, Relegation oder Abstieg. */
function zonen(w: Welt, id: string, t: { verein: string }[]) {
  const l = w.ligen.find(x => x.id === id)!, z: Record<string, 'auf' | 'relauf' | 'relab' | 'ab'> = {}, hoch = darueber(w.ligen, l), tief = darunter(w.ligen, l);
  if (l.art === 'u21') { for (const x of t.slice(0, 16)) z[x.verein] = 'relauf'; return z; }
  // Bei mehreren Staffeln entscheidet der Platz über alle Staffeln hinweg, so wie beim Aufstieg am Saisonende. Führen sie in mehrere höhere Ligen, bedienen sich diese nacheinander.
  const hier = new Set(t.map(x => x.verein)), weg = new Set<string>();
  for (const oben of hoch) {
    const r = regelFuer(w.ligen, oben), plaetze = spielplaetze(r), tabellen = Object.fromEntries(darunter(w.ligen, oben).map(s => [s.id, s.id === id ? t as TabellenZeile[] : ligaTabelle(w, s.id)]));
    aufstiegsreihe(w.ligen, oben, tabellen, w.vereine, w.saison).filter(v => !weg.has(v)).forEach((v, i) => { if (i < r.direkt) { weg.add(v); if (hier.has(v)) z[v] = 'auf'; } else if (hier.has(v) && plaetze.includes(i + 1)) z[v] = 'relauf'; });
  }
  if (tief.length) { const r = regelFuer(w.ligen, l), oben = mitOberem(r); t.slice(-r.direkt - (r.runden.length ? 1 : 0)).forEach((x, i) => { z[x.verein] = oben && i === 0 ? 'relab' : 'ab'; }); }
  return z;
}
const form = (w: Welt, v: string) => w.spiele.filter(s => s.erg && (s.h === v || s.a === v)).slice(-5).map(s => { const d = (s.erg![0] - s.erg![1]) * (s.h === v ? 1 : -1); return d > 0 ? 'S' : d < 0 ? 'N' : 'U'; });
const status = (s: Spieler) => s.leiheAn ? `Verliehen an ${s.leiheAn}` : s.verletzt ? `${s.verletzt.art}` : s.sperre ? `Gesperrt (${s.sperre})` : s.abgestellt ? 'Beim Nationalteam' : s.karriereende ? 'Hört im Sommer auf' : '';
/** `staerke` ist bei fremden Spielern geschätzt, `unsicher` gibt die mögliche Abweichung an. */
const zeile = (w: Welt, s: Spieler, st = schaetzeStaerke(w, s)) => ({
  id: s.id, name: s.name, nr: s.nr, pos: s.pos, nat: s.nat, stil: stilVon(s).name, alter: alter(s.geb, w.datum), geschaetztesAlter: s.herkunft.geb === 'geschätzt', staerke: st.wert, unsicher: st.u, fit: Math.round(s.fit), form: Math.round(s.form), phase: formlage(s), phaseSeit: s.phase?.seit ?? null,
  status: status(s), bis: s.verletzt?.bis ?? null, bereit: einsatzbereit(s) && !s.leiheAn, sp: s.stat.sp, tore: s.stat.tore, vor: s.stat.vor, note: s.stat.sp ? s.stat.note / s.stat.sp : null, vertragBis: s.vertragBis, wert: marktwert(w, s), liste: s.liste, stimmung: s.zufrieden >= 60 ? 'zufrieden' : s.zufrieden >= 40 ? 'unruhig' : 'unzufrieden', leiheVon: s.leiheVon ? w.vereine[s.leiheVon]?.name ?? s.leiheVon : null,
});
export type KaderZeile = ReturnType<typeof zeile>;
const sortiert = (l: Spieler[]) => l.sort((a, b) => POS_REIHE.indexOf(a.pos) - POS_REIHE.indexOf(b.pos) || staerke(b) - staerke(a));
/** Zeilen fremder Spieler, sortiert nach der geschätzten Stärke */
const zeilen = (w: Welt, l: Spieler[]) => l.map(s => zeile(w, s)).sort((a, b) => POS_REIHE.indexOf(a.pos) - POS_REIHE.indexOf(b.pos) || b.staerke - a.staerke);

/** Wie weit der eigene Verein in einem Pokal ist */
function pokalstand(w: Welt, p: Pokal): { stand: string; aus: boolean } {
  const alle = w.spiele.filter(s => s.liga === pokalLiga(p.id)), meine = alle.filter(s => s.h === w.verein || s.a === w.verein), offen = meine.find(s => !s.erg), letztes = meine.at(-1), da = (stand: string) => ({ stand, aus: false });
  if (p.sieger === w.verein) return da('Sieger'); if (offen) return da(offen.runde!.split(',')[0]); if (p.frei?.includes(w.verein)) return da('Freilos');
  if (letztes && !letztes.paar) { if (p.runde === 0) return da('Ligaphase'); if (p.runde === 1 && ligaphase(w, p).findIndex(z => z.verein === w.verein) < 8) return da('Achtelfinale'); }
  if (letztes?.paar) { const l = alle.filter(s => s.paar === letztes.paar); if (siegerVon(l, l.length) === w.verein) return da('Weiter'); }
  return { stand: 'Ausgeschieden', aus: true };
}
/** Die Schlagzeile: der neueste Pressetext über den eigenen Verein, sonst die neueste Nachricht im Postfach */
function schlagzeile(w: Welt) {
  const b = w.medien?.beitraege.filter(x => x.verein === w.verein && x.art !== 'ich' && !x.netz), m = b?.find(x => x.art === 'presse' && (mitarbeiter(x.name)?.rolle ?? 'reporter') === 'reporter' && tageZwischen(x.datum, w.datum) <= 14) ?? b?.find(x => x.art === 'verein' && tageZwischen(x.datum, w.datum) <= 21) ?? b?.[0], p = w.post[0];
  if (!m) return p ? { titel: p.titel, text: p.text, von: p.von ?? 'Geschäftsstelle', datum: p.datum, bild: 'presse' as const } : null;
  // Der erste Satz wird zur Überschrift. Ein Punkt nach einer Zahl beendet keinen Satz.
  const t = m.text.match(/^(.{14,}?[^\d][.!?])\s+(.+)$/s), titel = (t?.[1] ?? m.text).replace(/([^.])\.$/, '$1');
  return { titel, text: t?.[2] ?? '', von: m.name, datum: m.datum, bild: /Pokal|League|Titel|Meister|Trophäe/.test(m.text) ? 'pokal' as const : /\d+:\d+/.test(m.text) ? m.id % 2 ? 'stadion' as const : 'ball' as const : m.id % 3 ? 'presse' as const : 'stadion' as const };
}
/** Güte der voraussichtlichen Elf je Mannschaftsteil. Fremde Spieler zählen mit ihrer geschätzten Stärke. */
function qualitaet(w: Welt, id: string) {
  const v = w.vereine[id], k = kader(w, id), pl = FORMATIONEN[v.taktik.formation], elf = (v.taktik.auto || id !== w.verein ? besteElf(k, v.taktik.formation).elf : v.taktik.elf).map((x, i) => ({ s: x ? w.spieler[x] : undefined, pos: pl[i].pos })).filter((x): x is { s: Spieler; pos: Pos } => !!x.s);
  const mittel = (p: Pos[]) => { const l = elf.filter(x => p.includes(x.pos)).map(x => schaetzeStaerke(w, x.s).wert + staerkeAuf(x.s, x.pos) - staerkeAuf(x.s, x.s.pos)); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null; };
  return { teile: [mittel(['TW']), mittel(['IV', 'LV', 'RV']), mittel(['DM', 'ZM', 'OM']), mittel(['LA', 'RA', 'ST'])], gesamt: mittel(POS_REIHE), hoch: elf.filter(x => formlage(x.s) === 'hoch').length, tief: elf.filter(x => formlage(x.s) === 'tief').length };
}
/** Kurzfassung der Karriere für Startbildschirm und Home. Ohne Verein gibt es keine. */
export function kurzlage(w: Welt) {
  if (!w.verein) return null; const l = meineLiga(w), t = ligaTabelle(w, l.id), i = t.findIndex(z => z.verein === w.verein), n = naechstesSpiel(w), gespielt = t[i].sp > 0;
  return { datum: w.datum, kurz: w.vereine[w.verein].kurz, land: l.land, liga: l.name, platz: gespielt ? i + 1 : null, punkte: t[i].punkte, naechstes: n ? { datum: n.datum, heim: n.h === w.verein, gegner: w.vereine[n.h === w.verein ? n.a : n.h].name } : null, news: schlagzeile(w),
    pokale: (w.pokale ?? []).filter(p => p.teilnehmer.includes(w.verein) && (p.art !== 'super' || !p.sieger || p.sieger === w.verein)).map(p => ({ name: p.name, europa: p.art === 'europa', ...pokalstand(w, p) })).sort((a, b) => +a.aus - +b.aus || +b.europa - +a.europa) };
}
export type Kurzlage = NonNullable<ReturnType<typeof kurzlage>>;

const weltrang = (w: Welt, land: string) => 1 + Object.values(w.nationen!).filter(n => n.punkte > w.nationen![land].punkte).length;
/** Stand der Reha eines verletzten Spielers */
function rehalage(w: Welt, s: Spieler) {
  const v = s.verletzt; if (!v) return null; const g = rehahindernis(w, s), sg = spezialisthindernis(w, s), rg = rueckkehrhindernis(w, s), rest = tageZwischen(w.datum, v.bis), plan = v.plan ?? 'normal';
  return { id: s.id, name: s.name, pos: s.pos, art: v.art, teil: v.teil ? TEILE[v.teil].name : null, seit: v.seit ?? null, bis: v.bis, tage: rest, klar: v.echt?.klar ?? null, rueckfall: !!v.rueckfall && !v.echt, stand: Math.round(rehastand(w, v) * 100), phase: PHASEN[phase(w, v)], plan, grund: g ?? (v.gewechselt ? 'Der Plan lässt sich nur einmal ändern.' : null), darf: darfBehandeln(w, s.id),
    plaene: (Object.keys(PLAENE) as Rehaplan[]).map(id => ({ id, name: PLAENE[id].name, text: PLAENE[id].text, bis: plusTage(w.datum, Math.max(3, Math.round(rest * PLAENE[id].zeit / PLAENE[plan].zeit))) })), spezialist: { da: !!v.spezialist, kosten: spezialistKosten(s), grund: sg }, rueckkehr: !rg };
}
function risikolage(w: Welt, s: Spieler) {
  const wert = risiko(s, w.datum), a = anfaellig(s, w.datum); return { id: s.id, name: s.name, pos: s.pos, fit: Math.round(s.fit), last: lastname(belastung(s, w.datum)), risiko: risikostufe(wert), wert, alt: a ? { art: a.art, bis: a.bis } : null, geschont: geschont(w, s.id), darf: darfBehandeln(w, s.id) };
}
const nationalamt = (w: Welt) => { const n = w.nationaltrainer; return n ? { land: n.land, name: vk(w, n.land).name, rang: weltrang(w, n.land), vertrauen: Math.round(n.vertrauen), bis: n.bis, gehalt: n.gehalt, s: n.s, u: n.u, n: n.n, naechstes: naechstes(w), ziel: turnierziel(w) } : null; };
/** Was den Marktwert spürbar hebt oder senkt, das Stärkste zuerst. Das Potenzial fremder Spieler bleibt verborgen, bis wir sie gut kennen. */
function einfluesse(w: Welt, s: Spieler, k: number) {
  return (Object.entries(schaetzung(w, s).einfluss) as [Einfluss, number][]).filter(([n, f]) => Math.abs(f - 1) >= 0.02 && (n !== 'perspektive' || k >= 90)).sort((a, b) => Math.abs(Math.log(b[1])) - Math.abs(Math.log(a[1]))).map(([n, f]) => ({ name: EINFLUESSE[n], prozent: Math.round((f - 1) * 100) }));
}
/** Analyse eines Spiels mit den Schwächen beider Teams. Ein Ratschlag für die eigene Mannschaft lässt sich übernehmen, solange die Taktik ihn noch nicht enthält. */
function spielanalyse(w: Welt, a: Spielanalyse, h: string, g: string) {
  const mein: 0 | 1 | null = h === w.verein || h === w.nationaltrainer?.land ? 0 : g === w.verein || g === w.nationaltrainer?.land ? 1 : null, v = w.verein && mein !== null && coacht(w) ? w.vereine[w.verein] : null;
  const jetzt = (x: Hebel) => v && (x.feld === 'pressing' || x.feld === 'ausrichtung' ? v.taktik[x.feld] : vorgabenVon(v.taktik)[x.feld]);
  return { ...a, mein, schwaechen: ([0, 1] as const).map(t => schwaechen(a, t).map(b => ({ ...b, stand: !b.hebel || !v || t !== mein ? null : jetzt(b.hebel) === b.hebel.wert ? 'gesetzt' as const : 'offen' as const }))) };
}
/** Zwischenstand der Analyse für die Pause */
export const liveanalyse = (w: Welt, p: Partie) => { const a = analysiereSpiel(w, p, einsatzminuten(w, p)); return a ? spielanalyse(w, a, p.teams[0].verein, p.teams[1].verein) : null; };
export type Analyseansicht = ReturnType<typeof spielanalyse>;
/** Fernsehgeld, Trikots, Kaderkosten und Lizenz des eigenen Vereins */
function wirtschaftslage(w: Welt, v: Welt['vereine'][string]) {
  const x = v.finanzen!, m = festeEinnahmen(w, v), t = trikotverkauf(w, v), k = kaderkosten(w, v), l = w.ligen.find(l => l.id === v.liga), eu = spieltEuropa(w, v.id), laender = Object.entries(w.wirtschaft?.laender ?? {}).map(([land, y]) => ({ land, punkte: Math.round(y.punkte.reduce((a, b) => a + b, 0) * 10) / 10, faktor: y.faktor })).sort((a, b) => b.punkte - a.punkte), rang = laender.findIndex(y => y.land === l?.land);
  return {
    fernsehen: x.tv && l && l.art !== 'u21' ? { jahr: Math.round(m.tv * 12), platz: x.tv.platz, erwartet: x.tv.erwartet, plus: x.tv.ist - x.tv.soll, stufe: x.tv.stufe, schluessel: schluessel(l.land), liga: l.name, staerke: rang < 0 ? null : { rang: rang + 1, von: laender.length, ...laender[rang] } } : null,
    trikots: { jahr: Math.round(t.jahr), faktor: t.faktor, liste: t.liste.map(y => ({ id: y.s.id, name: y.s.name, nr: y.s.nr, stueck: y.stueck })) },
    kader: { quote: k.quote, kosten: k.kosten, basis: k.basis, grenze: grenzeFuer(w, v, eu), europa: eu, erste: !x.jahre?.length, urteil: x.urteil ?? null },
    lizenz: x.lizenz ?? null, reichweite: reichweite(w, v), sperre: gesperrt(w, v.id), vorgemerkt: x.vorgemerkt ?? null, abzug: l?.strafen?.[v.id] ?? 0, insolvenz: l ? insolvenzpunkte(l) : 9, offen: x.offen ?? 0,
  };
}
export const ansichten = {
  /** Die Nationalmannschaft des Nutzers: Kader und, vor der Abreise, die Auswahl zum Tauschen. Ohne benannten Kader die stärksten Spieler des Landes. */
  nationalteam(w: Welt) {
    const n = w.nationaltrainer; if (!n) return null; const t = eigenesTurnier(w), auswahl = t ?? w.turniere?.at(-1), darf = darfNominieren(w);
    const z = (x: Nominierter, grund: string | null = null) => { const s = x.id ? w.spieler[x.id] : undefined; return { id: s?.id ?? null, name: x.name, pos: x.pos, alter: alter(x.geb, w.datum), staerke: s ? staerke(s) : Math.round(x.st), sp: x.sp, tore: x.tore, verein: s?.verein ? w.vereine[s.verein]?.name ?? '' : '', fit: s ? Math.round(s.fit) : null, status: s?.verletzt ? `${s.verletzt.art}` : x.sperre ? 'Gesperrt' : '', grund }; };
    const sortiere = (l: Nominierter[]) => [...l].sort((a, b) => POS_REIHE.indexOf(a.pos) - POS_REIHE.indexOf(b.pos) || b.st - a.st);
    return { ...nationalamt(w)!, turnier: t ? { id: t.id, name: t.name, beginn: t.beginn } : null, darf, abreise: t ? plusTage(t.beginn, -ABREISE) : null, nominierungAm: naechstes(w) ? plusTage(naechstes(w)!.beginn, -NOMINIERUNG) : null,
      kader: t ? sortiere(t.kader[n.land]).map(x => z(x)) : [], auswahl: auswahl ? (darf ? kandidaten(w, auswahl, n.land).slice(0, 60).map(x => z(x, abstellGrund(w, auswahl, x))) : t ? [] : kandidaten(w, { ...auswahl, kader: {} }, n.land).slice(0, 40).map(x => z(x))) : [] };
  },
  ...netzansichten, ...handyansichten, ...showansichten, ...jugendansichten, ...geschichtsansichten, ...wettansichten, ...traineransichten,
  kopf(w: Welt) {
    const heute = eigenesSpielHeute(w) ?? eigenesLaenderspiel(w), jung = betreutesSpielHeute(w), l = meineLiga(w), land = w.nationaltrainer?.land ?? '';
    return { datum: w.datum, saison: saisonName(w.saison), modus: w.modus, amt: land ? 'Nationaltrainer' : amt(w), nation: land || null, freigaben: w.fuehrung?.freigaben.length ?? 0, nutzer: w.nutzer, verein: vk(w, land || w.verein), liga: l.id, ligaName: l.name, /** Karriere als Fußballer */ spieler: istSpieler(w), vereint: !!w.vereint, /** Karriere als Klubbesitzer */ besitzer: !!w.besitz, ich: meinSpieler(w)?.id ?? null, angebote: w.ich?.angebote.length ?? 0,  spielHeute: heute ? spielZeile(w, heute) : jung ? jugendZeile(w, jung) : null, /** Weitere Spiele der U19 und U17 zum Ansehen */ jugendHeute: w.verein ? jugendspieleHeute(w).filter(s => s.id !== jung?.id).map(s => jugendZeile(w, s)) : [], coacht: coacht(w), /** Mannschaft des Jugendtrainers */ betreut: istJugendtrainer(w) ? arbeitVon(w).team : null, arbeit: istCoTrainer(w) ? 'cotrainer' as const : istJugendtrainer(w) ? 'jugendtrainer' as const : null, interim: !!w.interim, /** Ungelesene Mails und Unterhaltungen */ ungelesen: ungelesenMail(w), chats: ungelesenMessenger(w), fragen: w.medien?.fragen.filter(f => f.gewaehlt === undefined).length ?? 0, netz: ungelesenNetz(w) };
  },
  zentrale(w: Welt) {
    if (!w.verein) return null;
    const n = naechstesSpiel(w), t = ligaTabelle(w, meineLiga(w).id), platz = (v: string) => w.vereine[v].liga === GAST ? null : (w.vereine[v].liga === meineLiga(w).id ? t : ligaTabelle(w, w.vereine[v].liga)).findIndex(z => z.verein === v) + 1, ich = platz(w.verein)! - 1, von = Math.max(0, Math.min(t.length - 5, ich - 2));
    const k = kader(w, w.verein);
    return {
      ich: istSpieler(w) && meinSpieler(w) ? { prognose: prognose(w, n ?? undefined), vertrauen: Math.round(w.ich!.trainer), angebote: w.ich!.angebote.length } : null, lage: kurzlage(w)!, naechstes: n && { ...spielZeile(w, n), platzH: platz(n.h), platzA: platz(n.a), formH: form(w, n.h), formA: form(w, n.a), stadion: platzName(w, n), trainerH: w.vereine[n.h].trainer, trainerA: w.vereine[n.a].trainer, qualitaetH: qualitaet(w, n.h), qualitaetA: qualitaet(w, n.a) },
      gestartet: t[ich].sp > 0, tabelle: t.slice(von, von + 5).map((z, i) => ({ ...z, platz: von + i + 1, v: vk(w, z.verein) })),
      letzte: w.spiele.filter(s => s.erg && (s.h === w.verein || s.a === w.verein)).slice(-4).reverse().map(s => spielZeile(w, s)),
      ausfaelle: k.filter(s => !einsatzbereit(s)).map(s => zeile(w, s)), inForm: k.filter(s => s.phase && !s.leiheAn).sort((a, b) => b.phase!.kraft - a.phase!.kraft).map(s => zeile(w, s)), angebote: w.angebote.length, muede: k.filter(s => einsatzbereit(s) && s.fit < 75).map(s => zeile(w, s)),
      post: w.post.filter(p => !p.chat).slice(0, 5).map(p => ({ id: p.id, von: p.von, titel: p.titel, text: p.text, datum: p.datum, gelesen: p.gelesen, offen: !!p.antworten && p.beantwortet === undefined })), maengel: aufstellungsMaengel(w), kaderGroesse: k.length, schnittAlter: k.reduce((s, x) => s + alter(x.geb, w.datum), 0) / k.length,
    };
  },
  kader(w: Welt, id: string = w.verein) {
    const v = w.vereine[id], alle = Object.values(w.spieler).filter(s => s.verein === id);
    return { verein: { ...vk(w, id), stadion: v.stadion, kapazitaet: v.kapazitaet, trainer: v.trainer, formation: formationsname(v.taktik.formation), quelle: v.quelle, taktik: trainertaktik(w, v) }, eigener: id === w.verein, besuch: (s => s && { ...spielZeile(w, s), geplant: w.scouting?.reise === s.id })(w.verein ? besuchbar(w, id) : null), beobachtet: w.scouting?.scouts.some(c => c.auftrag?.art === 'verein' && c.auftrag.ziel === id) ?? false, partner: partner(w, id) ? vk(w, partner(w, id)!) : null, ligaName: w.ligen.find(l => l.id === v.liga)?.name ?? 'Gastverein im Pokal',
      profil: profil(w, id), fans: fanlage(w, id), ehemalige: imAmt(w, id), spieler: zeilen(w, alle.filter(s => !s.leiheAn)), verliehen: zeilen(w, alle.filter(s => s.leiheAn)) };
  },
  /** Chronik der Fußballwelt, dazu die Vereine, die sich in den letzten Jahren am stärksten verändert haben. */
  fussballwelt(w: Welt, nur: 'alle' | 'land' = 'alle') {
    const land = meineLiga(w).land, da = w.ligen.filter(l => l.art !== 'u21' && (nur === 'alle' || l.land === land)), ligen = new Map(da.map(l => [l.id, l])), hier = (id: string) => ligen.has(w.vereine[id]?.liga ?? '');
    const weg = da.flatMap(l => l.vereine).map(id => w.vereine[id]).filter(v => v.weg), kurz = (v: Welt['vereine'][string]) => ({ ...vk(w, v.id), liga: ligen.get(v.liga)!.name, land: ligen.get(v.liga)!.land });
    // Sprünge zählen in Ligen: Ein Aufstieg ist mehr wert als jeder Tabellenplatz.
    const sprung = weg.flatMap(v => { const a = v.weg!.verlauf[0], von = a && w.ligen.find(l => l.id === a[1]); return von ? [{ ...kurz(v), von: von.name, seit: saisonName(a[0]), d: von.stufe - ligen.get(v.liga)!.stufe, n: v.niveau }] : []; });
    return { land, chronik: (w.chronik ?? []).filter(e => e.land ? nur === 'alle' || e.land === land : hier(e.verein) && (nur === 'land' || (e.art !== 'ziel' && (e.gewicht > 1 || w.vereine[e.verein].liga === meineLiga(w).id)))).slice(0, 80).map(e => ({ id: e.id, datum: e.datum, art: e.art, text: e.text, land: e.land ? w.nationen?.[e.land]?.name ?? e.land : null, verein: vk(w, e.verein) })),
      hoch: sprung.filter(x => x.d > 0).sort((a, b) => b.d - a.d || b.n - a.n).slice(0, 8), tief: sprung.filter(x => x.d < 0).sort((a, b) => a.d - b.d || b.n - a.n).slice(0, 8),
      proteste: weg.filter(v => v.fans?.protest).sort((a, b) => b.fans!.protest!.stufe - a.fans!.protest!.stufe || b.niveau - a.niveau).slice(0, 12).map(v => ({ ...kurz(v), was: protesttext(w, v.id)!, seit: v.fans!.protest!.seit })),
      investoren: weg.filter(v => v.weg!.investor).sort((a, b) => b.niveau - a.niveau).slice(0, 12).map(v => ({ ...kurz(v), investor: v.weg!.investor!.name, seit: v.weg!.investor!.seit })), umbau: weg.filter(v => v.weg!.umbau).sort((a, b) => b.niveau - a.niveau).slice(0, 12).map(v => ({ ...kurz(v), bis: v.weg!.umbau!.bis + 1 })) };
  },
  /** Frühere Spieler und was sie heute im Fußball machen: alle des eigenen Vereins und die bekanntesten der übrigen. */
  ehemalige(w: Welt) {
    const z = (e: Ehemaliger) => ({ id: e.id, akte: !!w.geschichte?.laufbahnen[e.id], name: e.name, pos: e.pos, nat: e.nat, alter: alter(e.geb, w.datum), ruf: e.ruf, ende: e.ende, grund: e.grund, verein: w.vereine[e.vereine[0]]?.name ?? null, amt: (a => a && { was: EXROLLEN[a.was], verein: a.verein && w.vereine[a.verein] ? { id: a.verein, name: w.vereine[a.verein].name } : null, seit: a.von })(amtVon(e)), stationen: e.stationen.filter(a => a.bis).map(a => `${EXROLLEN[a.was]}${a.verein ? ` bei ${w.vereine[a.verein]?.name ?? a.verein}` : ''} (${a.von.slice(0, 4)} bis ${a.bis!.slice(0, 4)})`) });
    const l = [...(w.ehemalige ?? [])].sort((a, b) => b.ruf - a.ruf); return { mein: l.filter(e => e.mein).map(z), amt: l.filter(e => amtVon(e)).slice(0, 100).map(z), alle: l.slice(0, 100).map(z) };
  },
  spieler(w: Welt, id: string) {
    const s = w.spieler[id]; if (!s) throw new Error('Dieser Spieler ist nicht mehr aktiv.');
    const v = vereinbarung(w, s.id), andere = s.verein && partner(w, s.verein), unsere = !!andere && (s.verein === w.verein || andere === w.verein), k = kenntnis(w, s), ca = (x: number, name: string) => { const e = schaetze(w, s, x, name, k, 12); return { name, wert: e.wert, u: e.u }; };
    return { ...zeile(w, s), nation: w.nationen?.[s.nat]?.name ?? null, laenderspiele: s.laenderspiele ?? null, laendertore: s.laendertore ?? 0, geb: s.geb, ausbildung: s.ausbildung ? w.vereine[s.ausbildung]?.name ?? null : null, jugendvereine: namen(w, s.jugendvereine), frueher: namen(w, s.frueher), karriereende: s.karriereende ?? null, absturz: s.absturz?.gemeldet ? { seit: s.absturz.seit, vorher: s.absturz.vorher, vorbei: !!s.absturz.ende } : null, gehalt: s.gehalt, ich: binIch(w, s.id), eigener: s.verein === w.verein, wechselIntern: unsere ? { nach: vk(w, andere), zweite: !!w.vereine[andere].hauptverein, grund: verschiebeGrund(w, s) } : null, jugend: ((t, meiner) => t && meiner ? { team: t, grund: runterGrund(w, s) } : null)(w.jugend ? teamFuer(w.saison, +s.geb.slice(0, 4)) : null, !!w.verein && (s.verein === w.verein || unsere)), modus: w.modus, bestimmt: !unterChef(w) || !!w.interim, wuenscht: istCheftrainer(w), handelt: selbst(w, w.verein), wunsch: w.wuensche.includes(s.id), wechselwunsch: s.wunsch ? WUNSCHTEXT[s.wunsch] : null, ...vertragsdetails(w, s), vereinbart: v && { nach: w.vereine[v.nach].name, termin: v.termin }, cm: s.cm, verein: s.verein ? vk(w, s.verein) : null, herkunft: s.herkunft, stat: s.stat, pokal: s.pokal ?? null, stilText: stilVon(s).text, stilHerkunft: s.stil ? 'eingeschätzt' : 'aus den Attributen abgeleitet', kennwerte: s.pos === 'TW' ? [] : kennwerte(s).map(x => ca(x.wert, x.name)),
      medizin: w.verein && s.verein === w.verein && !s.leiheAn ? { reha: rehalage(w, s), risiko: s.verletzt ? null : risikolage(w, s), akte: geschuetzt(w, s) ? [] : (w.medizin?.verein === w.verein ? w.medizin.akte : []).filter(a => a.id === s.id).slice(0, 8).map(a => ({ ...a, teil: TEILE[a.teil].name })) } : null,
      /** Bei anderen Vereinen erst nach gründlicher Beobachtung bekannt */ charakter: s.verein === w.verein || k >= 60 ? { ...TYPEN[charaktertyp(w, s)], jung: geschuetzt(w, s), werte: charakter(w, s), vertrauen: s.verein === w.verein && coacht(w) ? Math.round(vertrauen(w, s.id)) : null, neu: eingewoehnung(w, s) < 1 ? Math.round(eingewoehnung(w, s) * 100) : null } : null,
      werte: s.werte ?? [], einfluesse: einfluesse(w, s, k),
      kenntnis: Math.round(k), pot: schaetzePotenzial(w, s, k), gutachten: gutachten(w, s), beobachtet: w.scouting?.liste.includes(s.id) ?? false, scout: w.scouting?.scouts.find(c => c.auftrag?.art === 'spieler' && c.auftrag.ziel === s.id)?.name ?? null,
      gruppen: GRUPPEN.filter(g => (g.name === 'Torhüter') === (s.pos === 'TW') || (g.name !== 'Torhüter' && g.name !== 'Technik') || s.pos !== 'TW').filter(g => g.name !== 'Torhüter' || s.pos === 'TW').map(g => ({ name: g.name, werte: ATTRIBUTE.slice(g.von, g.bis).map((n, i) => ca(s.attr[g.von + i], n)) })),
      andere: POS_REIHE.filter(p => p !== s.pos).map(p => ({ pos: p, wert: Math.round(staerkeAuf(s, p)) + schaetzeStaerke(w, s, k).wert - staerke(s) })).filter(x => x.wert >= schaetzeStaerke(w, s, k).wert - 9).sort((a, b) => b.wert - a.wert),
      hist: s.hist.map(h => ({ ...h, saisonName: saisonName(h.saison), vereinName: w.vereine[h.verein]?.name ?? h.verein })).reverse() };
  },
  taktik(w: Welt) {
    const t = w.vereine[w.verein].taktik, pl = FORMATIONEN[t.formation], drin = new Set([...t.elf, ...t.bank]);
    const m = (id: string | null, pos?: Pos) => { const s = id ? w.spieler[id] : null; return s && s.verein === w.verein && !s.leiheAn ? { ...zeile(w, s), hier: Math.round(staerkeAuf(s, pos ?? s.pos)), anweisung: t.anweisungen[s.id] ?? null, ...rolle(s, pos ?? s.pos) } : null; };
    const rolle = (s: Spieler, pos: Pos) => { const stil = stilId(s); return { rolle: t.rollen?.[s.id] ?? null, auto: rolleAusIdee(s, t.stil, pos, stil) ?? null, rollen: rollenFuer(pos).map(id => ({ id, passt: Math.round(eignung(s, id, pos, stil) * 100) / 100 })).sort((a, b) => b.passt - a.passt) }; };
    return { stil: t.stil ?? 'ausgewogen', vorgaben: vorgabenVon(t), passt: passung(pl.flatMap((p, i) => { const s = w.spieler[t.elf[i] ?? '']; return s && s.verein === w.verein && !s.leiheAn ? [{ s, pos: p.pos, fit: s.fit }] : []; }), { ...vorgabenVon(t), pressing: t.pressing }), angepasst: !!t.vorgaben, plan: t.plan ?? {}, schuetzen: t.schuetzen ?? {}, werte: Object.fromEntries(kader(w, w.verein).filter(s => !s.leiheAn).map(s => [s.id, { name: s.name, ecke: Math.round(s.attr[3]), freistoss: Math.round((s.attr[4] + s.attr[3]) / 2), elfmeter: Math.round((s.attr[4] * 2 + s.attr[22]) / 3) }])),  formation: t.formation, formationen: Object.keys(FORMATIONEN), ausrichtung: t.ausrichtung, pressing: t.pressing, auto: t.auto, darf: coacht(w), trainer: w.vereine[w.verein].trainer,
      plaetze: pl.map((p, i) => ({ ...p, spieler: m(t.elf[i], p.pos) })), bank: t.bank.map(id => m(id)!).filter(x => !!x), rest: sortiert(kader(w, w.verein).filter(s => !drin.has(s.id))).map(s => m(s.id)!), maengel: aufstellungsMaengel(w) };
  },
  /** Medizinische Abteilung: Verletzte, Reha, Belastung und Risiko des eigenen Kaders */
  medizin(w: Welt) {
    if (!w.verein) return null; const da = sortiert(kader(w, w.verein).filter(s => !s.leiheAn)), p = w.stab?.verein === w.verein ? w.stab.personen : {}, m = w.medizin?.verein === w.verein ? w.medizin : null, ab = saisonStart(w.saison), akte = (m?.akte ?? []).filter(a => a.bis >= ab), krank = da.filter(s => s.verletzt && s.karriereende?.grund !== 'verletzung');
    return { stab: ([['Mannschaftsarzt', p.arzt], ['Physiotherapeut', p.physio], ['Athletiktrainer', p.athletiktrainer]] as const).map(([rolle, x]) => ({ rolle, name: x?.name ?? null, koennen: x?.koennen ?? null })), stufe: stufe(w, w.verein, 'medizin'), faelle: akte.length + krank.length, tage: akte.reduce((n, a) => n + a.tage, 0) + krank.reduce((n, s) => n + (s.verletzt!.seit ? tageZwischen(s.verletzt!.seit, w.datum) : 0), 0), rueckfaelle: akte.filter(a => a.rueckfall).length + krank.filter(s => s.verletzt!.rueckfall).length, frei: HOECHSTENS_SCHONEN - (m?.geschont.filter(id => w.spieler[id]?.verein === w.verein).length ?? 0), verein: !istSpieler(w),
      verletzte: krank.map(s => rehalage(w, s)!).sort((a, b) => a.bis.localeCompare(b.bis)), kader: da.filter(s => !s.verletzt).map(s => risikolage(w, s)).sort((a, b) => b.wert - a.wert) };
  },
  /** Die Kabine des eigenen Vereins: Charaktere, Vertrauen, Zusammenspiel der Elf und die letzten Ansprachen */
  kabine(w: Welt) {
    if (!w.verein) return null; const t = w.vereine[w.verein].taktik, l = paare(w, t), kap = kapitaen(w, t.elf), k = w.kabine?.verein === w.verein ? w.kabine : null, da = sortiert(kader(w, w.verein).filter(s => !s.leiheAn));
    return { darf: coacht(w), formation: t.formation, chemie: Math.round(gesamtwert(l)), paare: l, plaetze: FORMATIONEN[t.formation].map((p, i) => { const s = t.elf[i] ? w.spieler[t.elf[i]!] : null; return { ...p, spieler: s ? { id: s.id, name: s.name } : null }; }), kapitaen: kap ? w.spieler[kap].name : null, stimmung: da.length ? Math.round(da.reduce((n, s) => n + s.zufrieden, 0) / da.length) : 0, vertrauen: da.length ? Math.round(da.reduce((n, s) => n + vertrauen(w, s.id), 0) / da.length) : 50,
      spieler: da.map(s => ({ id: s.id, name: s.name, pos: s.pos, typ: charaktertyp(w, s), typname: TYPEN[charaktertyp(w, s)].name, zufrieden: Math.round(s.zufrieden), vertrauen: Math.round(vertrauen(w, s.id)), neu: eingewoehnung(w, s) < 1 ? Math.round(eingewoehnung(w, s) * 100) : null, kapitaen: s.id === kap, gewaehlt: s.id === k?.kapitaen, elf: t.elf.includes(s.id), jung: geschuetzt(w, s) })),
      reden: (k?.reden ?? []).slice(0, 15).map(r => ({ ...r, name: r.wer ? w.spieler[r.wer]?.name ?? 'früherer Spieler' : null })) };
  },
  liga(w: Welt, p: { liga?: string; tag?: number } = {}) {
    const id = p.liga ?? meineLiga(w).id, l = w.ligen.find(x => x.id === id)!, alle = w.spiele.filter(s => s.liga === id), tage = Math.max(...alle.map(s => s.tag));
    const offen = alle.find(s => !s.erg), tag = p.tag ?? (offen ? Math.max(1, alle.some(s => s.tag === offen.tag && s.erg) ? offen.tag : offen.tag - (alle.some(s => s.erg) ? 1 : 0)) : tage);
    const t = ligaTabelle(w, id), zone = zonen(w, id, t), g = teilung(l), geteilt = g && tage > hauptrunde(g) ? g.gruppen : null, gruppe = (i: number) => { let ab = 0; for (const x of geteilt ?? []) { if (i === ab) return x.name; ab += x.plaetze; } return null; };
    return { id, name: l.name, saison: saisonName(w.saison), ligen: wettbewerbe(w), tag, tage, spieltag: alle.find(s => s.tag === tag)?.runde?.includes(',') ? `${tag}. Spieltag (Gruppenphase)` : `${tag}. Spieltag`, relegationName: l.art === 'u21' ? 'Play-offs um die Meisterschaft' : regelFuer(w.ligen, l).runden.length > 1 ? 'Aufstiegsspiele' : 'Relegation', relegation: w.spiele.filter(s => s.liga === `rel-${id}` || darueber(w.ligen, l).some(x => s.liga === `rel-${x.id}`)).map(s => spielZeile(w, s)),
      tabelle: t.map((z, i) => ({ ...z, zone: zone[z.verein] ?? null, gruppe: gruppe(i), platz: i + 1, v: vk(w, z.verein), form: form(w, z.verein), ich: z.verein === w.verein })),
      spiele: alle.filter(s => s.tag === tag).map(s => spielZeile(w, s)),
      jaeger: Object.values(w.spieler).filter(s => s.stat.tore && s.verein && w.vereine[s.verein]?.liga === id).sort((a, b) => b.stat.tore - a.stat.tore || b.stat.vor - a.stat.vor).slice(0, 15).map(s => ({ id: s.id, name: s.name, v: vk(w, s.verein!), tore: s.stat.tore, vor: s.stat.vor, sp: s.stat.sp })) };
  },
  /** Ein Pokalwettbewerb mit einer Runde, bei Europapokalen dazu die Tabelle der Ligaphase. */
  pokal(w: Welt, q: { id: string; runde?: number }) {
    const p = w.pokale!.find(x => x.id === q.id)!, alle = w.spiele.filter(s => s.liga === pokalLiga(p.id)), name = (s: Spiel) => s.runde!.replace(/, (Hin|Rück)spiel$/, ''), runden = [...new Set(alle.map(name))];
    const offen = alle.find(s => !s.erg), letzte = offen ? runden.indexOf(name(offen)) : runden.length - 1, nr = Math.min(q.runde ?? letzte, runden.length - 1), t = p.art === 'europa' ? ligaphase(w, p) : null;
    return { id: p.id, name: p.name, saison: saisonName(w.saison), art: p.art, ligen: wettbewerbe(w), runde: nr, runden, sieger: p.sieger ? vk(w, p.sieger) : null, dabei: p.teilnehmer.includes(w.verein), frei: nr === runden.length - 1 && !p.sieger ? (p.frei ?? []).map(v => vk(w, v)) : [],
      hinweis: p.art === 'ko' && !w.vereine[p.teilnehmer.at(-1)!].land && p.id !== 'natGER' ? 'Gespielt wird nur mit den Vereinen der enthaltenen Ligen.' : null,
      tabelle: t?.map((z, i) => ({ ...z, platz: i + 1, v: vk(w, z.verein), ich: z.verein === w.verein, zone: i < 8 ? 'auf' as const : i < 24 ? 'relauf' as const : null })) ?? null, spiele: alle.filter(s => name(s) === runden[nr]).map(s => spielZeile(w, s)) };
  },
  /** Ein Nationalturnier. `land` wählt den Kader aus, sonst steht der Sieger, ein Land mit eigenen Spielern oder das erste Land da. */
  turnier(w: Welt, q: { id: string; land?: string }) {
    const t = w.turniere!.find(x => x.id === q.id)!, name = (id: string) => laendername(w, id), zeileL = (s: Laenderspiel) => ({ id: s.id, datum: s.datum, h: name(s.h), a: name(s.a), erg: s.erg, elfer: s.elfer ?? null, verlaengert: !!s.verlaengert, ort: s.ort ?? null, tore: s.tore ?? null });
    const eigene = Object.entries(t.kader).flatMap(([l, k]) => k.flatMap(n => { const s = n.id ? w.spieler[n.id] : undefined; return s && w.verein && s.verein === w.verein ? [{ id: s.id, name: s.name, land: name(l), sp: n.sp, tore: n.tore, raus: t.raus.includes(l) && t.sieger !== l }] : []; })).sort((a, b) => +a.raus - +b.raus || b.tore - a.tore || b.sp - a.sp);
    const mitKader = t.phase !== 'fertig' && Object.values(t.kader).some(k => k.length), land = q.land ?? eigene[0]?.land.id ?? t.gastgeber.find(l => t.kader[l]) ?? t.gruppen[0][0], ko = new Set(t.spiele.filter(s => s.paar).flatMap(s => [s.h, s.a])), jahr = +w.datum.slice(0, 4);
    return { id: t.id, name: t.name, ort: t.ort, beginn: t.beginn, ende: t.ende, offen: !!t.offen, phase: t.phase, sieger: t.sieger ? name(t.sieger) : null, spaeter: !!t.tabellen, ligen: wettbewerbe(w), eigene,
      gruppen: t.gruppen.map((_, i) => ({ name: `Gruppe ${BUCHSTABEN[i]}`, tabelle: gruppentabelle(t, i).map(z => ({ ...z, land: name(z.verein), weiter: t.phase !== 'gruppen' && ko.has(z.verein) ? 'auf' as const : null })), spiele: t.spiele.filter(s => s.gruppe === BUCHSTABEN[i]).map(zeileL) })),
      runden: [...new Set(t.spiele.filter(s => s.paar).map(s => s.runde!))].reverse().map(r => ({ name: r, spiele: t.spiele.filter(s => s.paar && s.runde === r).map(zeileL) })),
      laender: t.gruppen.flat().map(name).sort((a, b) => a.name.localeCompare(b.name, 'de')), schuetzen: schuetzen(t).slice(0, 10).map(s => ({ ...s, land: name(s.land) })),
      kader: mitKader ? { land, spieler: [...t.kader[land]].sort((a, b) => POS_REIHE.indexOf(a.pos) - POS_REIHE.indexOf(b.pos)).map(n => { const s = n.id ? w.spieler[n.id] : undefined; return { id: s?.id ?? null, name: n.name, pos: n.pos, alter: alter(n.geb, w.datum), sp: n.sp, tore: n.tore, verein: s ? s.verein ? w.vereine[s.verein]?.name ?? null : 'Ohne Verein' : null, eigener: !!s && s.verein === w.verein, erzeugt: !!w.nationen?.[land]?.extern.find(e => e.name === n.name)?.erzeugt }; }) } : null,
      kommende: [jahr, jahr + 1, jahr + 2].flatMap(ausgaben).filter(a => a.beginn > w.datum && a.beginn > t.beginn).sort((a, b) => a.beginn.localeCompare(b.beginn)).slice(0, 6).map(a => ({ name: `${WETTKAMPF[a.art].name} ${a.jahr}`, ort: a.ort, beginn: a.beginn, offen: !!a.offen })),
      archiv: [...(w.turnierarchiv ?? [])].reverse().filter(a => a.name === WETTKAMPF[t.art].name && a.jahr !== t.jahr).map(a => ({ name: `${a.name} ${a.jahr}`, text: `${name(a.sieger).name} (${a.ergebnis} gegen ${name(a.zweiter).name})`, jaeger: a.jaeger ? `Torjäger: ${a.jaeger.name}, ${a.jaeger.tore}` : '' })) };
  },
  /** Termine vom Saisonbeginn bis ein Jahr voraus. */
  kalender(w: Welt) {
    const land = w.nationaltrainer?.land, ich = land ?? w.verein, jung = new Map(istJugendtrainer(w) ? eigeneJugendspiele(w).map(s => [s.id, s]) : []);
    return { heute: w.datum, von: saisonStart(w.saison), bis: plusTage(w.datum, WEITESTER), saisonEnde: saisonEnde(w.saison), termine: termine(w).map(({ spiel: s, jugendspiel, ...t }) => {
      // Für den Jugendtrainer zählen die Spiele seiner Mannschaft, die der Profis laufen nebenher.
      if (istJugendtrainer(w)) {
        if (s && s.h !== land && s.a !== land) { const z = spielZeile(w, s); return { ...t, art: 'verein' as const, titel: `Profis: ${z.h.name} gegen ${z.a.name}`, text: `${z.pokal ? `${z.pokal}, ` : ''}${z.runde}${s.erg ? `. Endstand ${s.erg[0]}:${s.erg[1]}` : ''}`, spiel: null }; }
        const x = jugendspiel ? jung.get(jugendspiel) : undefined; if (x && x.alter === arbeitVon(w).team) { const z = jugendZeile(w, x), heim = x.h === w.jugend!.verein, d = z.erg ? (z.erg[0] - z.erg[1] || (z.elfer ? z.elfer[0] - z.elfer[1] : 0)) * (heim ? 1 : -1) : 0; return { ...t, art: 'spiel' as const, titel: `${heim ? 'Gegen' : 'Bei'} ${heim ? z.a.name : z.h.name}`, text: `${x.wettbewerb}, ${x.runde}`, spiel: { ...z, heim, gegner: heim ? z.a : z.h, ausgang: z.erg ? d > 0 ? 'S' as const : d < 0 ? 'N' as const : 'U' as const : null } }; }
      }
      if (!s) return { ...t, spiel: null }; const z = spielZeile(w, s), heim = s.h === ich, d = s.erg ? (s.erg[0] - s.erg[1] || (s.elfer ? s.elfer[0] - s.elfer[1] : 0)) * (heim ? 1 : -1) : 0, turnier = w.turniere?.find(x => x.spiele.some(y => y.id === s.id))?.name;
      return { ...t, titel: `${heim ? 'Gegen' : s.neutral ? 'Gegen' : 'Bei'} ${heim ? z.a.name : z.h.name}`, text: `${z.pokal ?? turnier ?? w.ligen.find(l => l.id === s.liga)?.name ?? ''}${z.pokal || turnier || w.ligen.some(l => l.id === s.liga) ? ', ' : ''}${z.runde}`, spiel: { ...z, heim, gegner: heim ? z.a : z.h, ausgang: s.erg ? d > 0 ? 'S' as const : d < 0 ? 'N' as const : 'U' as const : null } };
    }) };
  },
  spielplan(w: Welt) { return w.spiele.filter(s => s.h === w.verein || s.a === w.verein).map(s => spielZeile(w, s)); },
  bericht(w: Welt, id: string) {
    const js = id.includes('/') && w.jugend ? eigeneJugendspiele(w).find(x => x.id === id) : undefined, jx = js && w.jugend!.spiele[id], jb = jx?.bericht;
    if (js && jx) return { ...jugendZeile(w, js), hz: jb?.hz ?? null, reportage: null, ereignisse: jb?.ereignisse ?? [], werte: jb?.werte ?? null, analyse: null, szenen: [] as Szenenzeile[], zuschauer: null, stadion: js.neutral ? 'Neutraler Platz' : `Nachwuchsstadion von ${team(w, js.h).name}`, andere: [] };
    const l = w.turniere?.flatMap(t => t.spiele).find(x => x.id === id);
    if (l?.erg) return { ...spielZeile(w, l), pokal: w.turniere!.find(t => t.spiele.includes(l))!.name, runde: l.runde!, hz: l.hz ?? null, reportage: l.reportage ?? null, ereignisse: l.ereignisse ?? [], werte: l.werte ?? null, analyse: l.analyse ? spielanalyse(w, l.analyse, l.h, l.a) : null, szenen: [] as Szenenzeile[], zuschauer: null, stadion: l.ort ?? (l.neutral ? 'Neutraler Platz' : `Heimspiel für ${vk(w, l.h).name}`), andere: [] };
    const s = w.spiele.find(x => x.id === id); if (!s?.erg) throw new Error('Zu diesem Spiel gibt es keinen Bericht.');
    return { ...spielZeile(w, s), hz: s.hz ?? null, reportage: s.reportage ?? null, ereignisse: s.ereignisse ?? [], werte: s.werte ?? null, analyse: s.analyse ? spielanalyse(w, s.analyse, s.h, s.a) : null, szenen: szenenliste(s.szenen?.liste ?? []), zuschauer: s.zuschauer ?? null, stadion: platzName(w, s), andere: w.spiele.filter(x => x.liga === s.liga && (s.paar || !istLigaspiel(w, s) ? x.runde === s.runde : x.tag === s.tag) && x.id !== s.id && x.erg).map(x => spielZeile(w, x)) };
  },
  post(w: Welt) { return w.post.filter(p => !p.chat).map(p => ({ ...p, spieler: p.spieler && w.spieler[p.spieler] ? p.spieler : undefined })); },
  /** Spielersuche auf dem Transfermarkt. */
  markt(w: Welt, f: { pos?: string; art?: 'alle' | 'frei' | 'liste'; maxAlter?: number; maxWert?: number; name?: string } = {}) {
    const n = (f.name ?? '').trim().toLocaleLowerCase('de');
    const l = Object.values(w.spieler).filter(s => s.verein !== w.verein && !s.leiheAn && (!f.pos || s.pos === f.pos) && (!f.maxAlter || alter(s.geb, w.datum) <= f.maxAlter) && (!n || s.name.toLocaleLowerCase('de').includes(n))
      && (f.art === 'frei' ? abloesefrei(w, s) : f.art === 'liste' ? s.liste : true) && (!f.maxWert || marktwert(w, s) <= f.maxWert) && !vereinbarung(w, s.id)).map(s => ({ s, st: schaetzeStaerke(w, s) })).sort((a, b) => b.st.wert - a.st.wert);
    return { anzahl: l.length, spieler: l.slice(0, 60).map(({ s, st }) => ({ ...zeile(w, s, st), v: s.verein ? vk(w, s.verein) : null, frei: abloesefrei(w, s) })) };
  },
  transfers(w: Welt) {
    const v = w.vereine[w.verein], sp = (id: string) => zeile(w, w.spieler[id]), z = (x: Welt['wechsel'][0]) => ({ id: x.id, spieler: w.spieler[x.spieler] ? x.spieler : null, name: x.name, von: x.von ? vk(w, x.von) : null, nach: vk(w, x.nach), abloese: x.abloese, termin: x.termin, leihe: x.leihe, vereinbart: x.vereinbart, grund: x.grund ? WARUM[x.grund] : null, gezogen: !!x.gezogen, weiter: x.weiter ?? 0, beteiligt: x.beteiligt ? { an: w.vereine[x.beteiligt.an]?.name ?? '', summe: x.beteiligt.summe } : null, rivalen: x.rivalen ?? 0 });
    return { modus: w.modus, wuenscht: istCheftrainer(w), handelt: selbst(w, w.verein), konto: v.konto, lohn: geplanterLohn(w, v.id), lohnrahmen: v.lohnrahmen, trainer: v.trainer, einnahmen: v.einnahmen, linie: { name: linie(w, v.id).name, text: linie(w, v.id).text },
      angebote: selbst(w, w.verein) ? w.angebote.map(a => ({ id: a.id, s: sp(a.spieler), von: vk(w, a.von), abloese: a.abloese, frist: a.frist, leihe: a.leihe, klausel: !!a.klausel, weiter: a.weiter ?? 0 })) : [],
      eigene: offen(w).filter(x => x.von === v.id || x.nach === v.id).map(z), ticker: w.wechsel.slice(0, 40).map(z),
      wuensche: w.wuensche.filter(i => w.spieler[i]).map(sp), vorschlaege: trainerwuensche(w).map(x => ({ pos: x.pos, spieler: x.spieler.map(s => zeile(w, s)) })) };
  },
  /** Alles, was für ein Verhandlungsfenster nötig ist. */
  verhandlung(w: Welt, id: string) {
    const s = w.spieler[id], eigener = s.verein === w.verein, e = einigung(w, id), frei = !eigener && abloesefrei(w, s), leihe = !!e?.leihe && !frei, v = w.vereine[w.verein], f = forderung(w, s, w.verein, leihe);
    return { ...zeile(w, s), eigener, frei, einigung: e, leihe, verein: s.verein ? w.vereine[s.verein].name : null, forderung: f, ...vertragsdetails(w, s), klauselwahl: klauselwahl(w, s, w.verein), honorar: { fest: eigener || leihe ? 0 : (frei ? 0 : e?.abloese ?? 0) * 0.06, satz: eigener || leihe ? 0 : honorarsatz(frei ? 0 : e?.abloese ?? 0) }, anteile: [0, 0.1, 0.2, MAX_ANTEIL].map(n => ({ n, nachlass: 1 - nachlass(n) })), wechselwunsch: s.wunsch ? WUNSCHTEXT[s.wunsch] : null, gehalt: s.gehalt, konto: v.konto, lohnFrei: v.lohnrahmen - geplanterLohn(w, w.verein), abfindung: eigener ? abfindung(w, s) : 0,
      hindernis: eigener ? (s.leiheVon ? `${s.name} ist nur ausgeliehen.` : vereinbarung(w, id) ? `${s.name} hat bereits bei einem anderen Verein unterschrieben.` : null) : hindernis(w, s, w.verein), vorschlag: s.verein && !frei ? runde(marktwert(w, s) * vertragsaufschlag(s, w.datum)) : marktwert(w, s), text: zeigeGeld(s.gehalt) };
  },
  archiv(w: Welt) {
    return w.archiv.map(a => {
      const ich = a.verein ?? w.verein, eigene = Object.entries(a.tabellen).find(([, t]) => t.some(z => z.verein === ich)), titel = (a.pokale ?? []).filter(p => ich && p.sieger === ich).map(p => p.name);
      const [liga, t] = eigene ?? Object.entries(a.tabellen).find(([id]) => id === w.letzteLiga) ?? Object.entries(a.tabellen)[0], z = eigene && t.find(x => x.verein === ich)!;
      return { saison: saisonName(a.saison), verein: eigene ? vk(w, ich).name : null, liga: w.ligen.find(l => l.id === liga)!.name, meister: w.vereine[a.meister?.[liga] ?? t[0].verein].name, platz: z ? t.indexOf(z) + 1 : null, punkte: z ? z.punkte : null, titel, jaeger: a.torjaeger[0] ?? null,
        pokale: (a.pokale ?? []).filter(p => ['Champions League', 'Europa League', 'Conference League'].includes(p.name) || p.name === w.pokale?.find(x => x.land === w.ligen.find(l => l.id === liga)!.land)?.name).map(p => ({ name: p.name, sieger: w.vereine[p.sieger]?.name ?? p.sieger })) };
    }).reverse();
  },
  /** Finanzen, Zuschauer, Stadion und Anlagen des eigenen Vereins. */
  finanzen(w: Welt, plaetzeNeu = 2000) {
    const v = w.vereine[w.verein], x = v?.finanzen; if (!v || !x) return null;
    const heim = w.spiele.filter(s => s.h === v.id && s.erg && s.zuschauer && !s.neutral), plan = (p: Plan) => ({ ...kosten(v, p), hindernis: bauhindernis(w, v, p, false), mitKredit: bauhindernis(w, v, p, true) });
    return { chef: w.modus === 'sportdirektor', konto: v.konto, ruecklage: x.ruecklage, schulden: x.schulden, kreditrahmen: kreditrahmen(v), lohn: jahresgehalt(w, v.id), lohnrahmen: v.lohnrahmen, buch: x.buch, vorjahr: x.vorjahr, preis: x.preis, ...wirtschaftslage(w, v), jeBesucher: jeBesucher(w, v),
      stadion: { name: v.stadion || 'Stadion', kapazitaet: v.kapazitaet, offen: plaetze(v), schnitt: heim.length ? Math.round(heim.reduce((n, s) => n + s.zuschauer!, 0) / heim.length) : null, interesse: Math.round(x.nachfrage / x.preis), ausbau: plan({ art: 'stadion', plaetze: plaetzeNeu }) },
      anlagen: ARTEN.map(a => ({ art: a, name: ANLAGEN[a].name, wirkung: ANLAGEN[a].wirkung, stufe: x.stufen[a], max: MAX_STUFE, ausbau: x.stufen[a] < MAX_STUFE ? { ...plan({ art: a }), unterhalt: unterhalt(a, x.stufen[a] + 1) - unterhalt(a, x.stufen[a]) } : null })),
      bau: x.bau.map(b => ({ ...b, name: b.art === 'stadion' ? `Stadionausbau um ${b.plaetze!.toLocaleString('de')} Plätze` : ANLAGEN[b.art].name })) };
  },
  /** Fanszene des eigenen Vereins mit allem, was der Nutzer für sie tun kann */
  fans(w: Welt) {
    const v = w.vereine[w.verein], f = v && fanlage(w, v.id); if (!f) return null; const heim = spieleVonVerein(w, v.id).find(s => !s.erg && s.h === v.id && !s.neutral), fest = w.spiele.filter(s => s.h === v.id && s.erg && s.zuschauer && !s.neutral);
    return { ...f, name: v.name, chef: w.modus === 'sportdirektor', ziel: w.ziel ?? null, preis: v.finanzen!.preis, auslastung: fest.length ? Math.round(fest.reduce((n, s) => n + s.zuschauer!, 0) / fest.length / v.kapazitaet * 100) : null,
      heimspiel: heim ? { gegner: vk(w, heim.a), datum: heim.datum, rueckhalt: Math.round(rueckhalt(w, heim) * 100) } : null, fahrtkosten: fahrtkosten(v), schritte: Object.fromEntries((['gespraech', 'hart', 'preise', 'fahrt', 'beirat'] as const).map(x => [x, fanhindernis(w, x)])) as Record<Fanschritt, string | null>,
      chronik: (w.chronik ?? []).filter(e => ['protest', 'rivalitaet', 'fanfreundschaft'].includes(e.art) && w.vereine[e.verein]?.liga === v.liga).slice(0, 8).map(e => ({ id: e.id, datum: e.datum, text: e.text })) };
  },
  /** Scoutingabteilung: Scouts, Aufträge, Beobachtungsliste und Berichte. */
  scouting(w: Welt) {
    const a = w.scouting; if (!w.verein || !a || a.verein !== w.verein) return null;
    const n = niveau(w, w.verein), sp = (ids: string[]) => ids.map(i => w.spieler[i]).filter(s => !!s).map(s => { const k = kenntnis(w, s); return { ...zeile(w, s, schaetzeStaerke(w, s, k)), v: s.verein ? vk(w, s.verein) : null, kenntnis: Math.round(k), pot: schaetzePotenzial(w, s, k), frei: abloesefrei(w, s), urteil: gutachten(w, s, n)?.split('. ')[0].replace(/\.$/, '') ?? null }; });
    const ziel = (x: { art: string; ziel?: string }) => x.ziel ? (x.art === 'verein' ? w.vereine[x.ziel]?.name : w.spieler[x.ziel]?.name) ?? null : null, r = a.reise ? w.spiele.find(s => s.id === a.reise) : null;
    return { chef: w.modus === 'sportdirektor', max: maxScouts(w), laender: [...new Set(w.ligen.map(l => l.land))], reise: r ? spielZeile(w, r) : null, liste: sp(a.liste),
      scouts: a.scouts.map(c => ({ ...c, abfindung: abfindungScout(c), auftrag: c.auftrag && { ...c.auftrag, name: ziel(c.auftrag), von: c.auftrag.art === 'suche' ? SUCHWOCHEN : c.auftrag.art === 'verein' ? VEREINSWOCHEN : null, kenntnis: c.auftrag.art === 'spieler' && w.spieler[c.auftrag.ziel!] ? Math.round(kenntnis(w, w.spieler[c.auftrag.ziel!])) : null, spieler: sp(c.auftrag.funde) } })),
      bewerber: a.bewerber, berichte: a.berichte.map(b => ({ ...b, name: ziel(b), spieler: sp(b.funde) })) };
  },
  /** Ämter, Mitarbeiter, Trainer und Befugnisse im eigenen Verein. `rolle` lädt die Bewerber für eine Aufgabe. */
  personal(w: Welt, rolle: Rolle | null = null) {
    if (!w.verein || w.stab?.verein !== w.verein) return null; const v = w.vereine[w.verein], ich = aktuell(w), rang = amtRang(ich), f = w.fuehrung!, chef = w.modus === 'sportdirektor', p = w.trainer?.[v.trainer], z = (x: { koennen: number }) => x.koennen, ab = investorAb(w);
    return { besitzer: !!w.besitz, amt: amt(w), aufgaben: w.besitz ? 'Du bestimmst Ziele, Strategie und die Besetzung aller Ämter. Anteile und Geld verwaltest du unter „Mein Verein und Anteile“.' : w.vereint ? 'Du planst den Kader, stellst auf und führst die Mannschaft.' : AUFGABEN[ich], chef, vertrauen: Math.round(w.vorstand!.vertrauen), konto: v.konto, anfrage: w.anfrage ? { amt: AMTSNAME[w.anfrage.amt], am: w.anfrage.am } : null,
      aemter: AEMTER.filter(a => !w.besitz && a !== ich && !(w.vereint && a === 'trainer') && (a !== 'praesident' || w.stab!.personen.praesident)).map(a => ({ amt: a, name: AMTSNAME[a], person: a === 'trainer' ? v.trainer : w.stab!.personen[a]?.name ?? null, aufgaben: AUFGABEN[a], hindernis: amtshindernis(w, a) })),
      vereint: !!w.vereint, trainer: { name: v.trainer, ...trainerinfo(w, v.trainer), interim: v.trainer === INTERIM, ich: istCheftrainer(w), koennen: p ? z(p) : null, jugend: p?.jugend ?? null, taktik: trainertaktik(w, v), formation: formationsname(v.taktik.formation), pressing: v.taktik.pressing, abfindung: trainerabfindung(w), kandidaten: chef && v.trainer === INTERIM ? trainerkandidaten(w).map(k => ({ ...k, ...trainerinfo(w, k.name), idee: ideenname(vorliebe(k.name, k.profil).stil), verein: k.verein ? vk(w, k.verein) : null })) : [] },
      stab: ROLLENLISTE.filter(r => w.stab!.personen[r]).map(r => { const x = w.stab!.personen[r]!; return { rolle: r, titel: ROLLEN[r].name, aufgabe: ROLLEN[r].aufgabe, ...x, darf: darfBesetzen(w, r), abfindung: abfindungPerson(x) }; }), norm: w.stab.norm, bewerber: rolle && darfBesetzen(w, rolle) ? bewerber(w, rolle) : [],
      fuehrung: rang < 2 ? null : { delegiert: f.delegiert, strategie: f.strategie, strategien: Object.entries(STRATEGIEN).map(([id, s]) => ({ id: id as keyof typeof STRATEGIEN, ...s })), rahmen: v.lohnrahmen, rahmenFrei: f.rahmen !== w.saison, lohn: geplanterLohn(w, v.id),
        freigaben: f.freigaben.filter(x => w.spieler[x.spieler]).map(x => ({ ...x, s: zeile(w, w.spieler[x.spieler]), kauf: x.nach === w.verein, von: w.spieler[x.spieler].verein ? vk(w, w.spieler[x.spieler].verein!) : null, zu: vk(w, x.nach) })),
        sponsor: rang < 3 ? null : { laufend: f.sponsor && f.sponsor.bis >= w.datum ? f.sponsor : null, angebote: sponsoren(w) }, praesident: rang < 4 ? null : { anspruch: f.anspruch, investition: investition(v), investorAb: ab && ab > w.datum ? ab : null } } };
  },
  /** Arbeitsplatz von Co-Trainer und Jugendtrainer: Training, Einzeltraining, Ratschläge vor dem Spiel und die Lage der betreuten Mannschaft. */
  arbeit(w: Welt) {
    if (!unterChef(w)) return null; const a = arbeitVon(w), co = istCoTrainer(w), v = w.vereine[w.verein], spiel = beratungsspiel(w), da = spiel ? vorschlaegeFuer(w, spiel.id) : [], elf = new Set(besteElf(kader(w, w.verein), v.taktik.formation).elf), l = trainierte(w);
    const was = (x: (typeof da)[0]) => x.art === 'spieler' ? `${w.spieler[x.wert]?.name ?? 'Spieler'} in die Startelf` : x.art === 'formation' ? `Formation ${x.wert}` : `Spielidee ${ideenname(x.wert)}`, pot = (s: Spieler): [number, number] => { const st = staerke(s), h = Math.max(st, Math.round(s.pot)); return [Math.max(st, h - 4), Math.min(97, h + 4)]; };
    return { amt: co ? 'cotrainer' as const : 'jugendtrainer' as const, interim: !!w.interim, chef: v.trainer, vertrauen: Math.round(w.vorstand!.vertrauen), team: a.team, teamwechsel: darfTeamWechseln(w), lage: co ? null : jugendlage(w, a.team), aufgerueckt: a.aufgerueckt,
      schwerpunkt: a.schwerpunkt, schwerpunkte: Object.entries(SCHWERPUNKTE).map(([id, x]) => ({ id: id as Schwerpunkt, ...x })), bereiche: Object.entries(BEREICHE).map(([id, x]) => [id as Bereich, x.name] as [Bereich, string]), hoechstens: MAX_FOERDERN,
      spieler: [...l].sort((x, y) => POS_REIHE.indexOf(x.pos) - POS_REIHE.indexOf(y.pos) || staerke(y) - staerke(x)).map(s => { const f = a.foerdern.find(x => x.id === s.id); return { id: s.id, name: s.name, pos: s.pos, alter: alter(s.geb, w.datum), staerke: staerke(s), pot: pot(s), fit: Math.round(s.fit), bereich: f?.bereich ?? null, plus: f ? Math.round((rohwert(s.attr, s.pos) - f.ab) * 10) / 10 : null }; }),
      beratung: !co || w.interim ? null : { spiel: spiel ? spielZeile(w, spiel) : null, frei: MAX_VORSCHLAEGE - da.length, vorschlaege: da.map(x => ({ was: was(x), ja: x.ja, text: x.text })), formation: formationsname(v.taktik.formation), formationen: Object.keys(FORMATIONEN).filter(f => f !== v.taktik.formation), stil: ideenname(v.taktik.stil ?? 'ausgewogen'), ideen: Object.entries(TAKTIKEN).filter(([id]) => id !== (v.taktik.stil ?? 'ausgewogen')).map(([id, x]) => [id, x.name] as [string, string]), spieler: sortiert(kader(w, w.verein).filter(s => einsatzbereit(s) && !elf.has(s.id))).map(s => ({ id: s.id, name: s.name, pos: s.pos, staerke: staerke(s) })) } };
  },
  /** Die eigene Laufbahn: Vertrauen, Vertrag, Berater, Angebote und freie Stellen. */
  karriere(w: Welt) {
    const v = w.vorstand!, ich = (id: string) => ({ v: vk(w, id), liga: w.ligen.find(l => l.id === w.vereine[id].liga)?.name ?? '', platz: (t => t[0].sp ? t.findIndex(z => z.verein === id) + 1 : null)(ligaTabelle(w, w.vereine[id].liga)), staerke: Math.round(niveau(w, id)) });
    return { modus: w.modus, amt: amt(w), dabei: !!w.verein, vertrauen: w.verein ? Math.round(v.vertrauen) : null, frist: w.verein ? v.frist ?? null : null, ziel: istJugendtrainer(w) ? jugendlage(w, arbeitVon(w).team)?.ziel ?? null : w.ziel ?? null, gremium: w.verein ? gremium(w) : '', vertrag: w.vertrag ?? null, ruf: Math.round(w.ruf!), berater: w.berater!, laender: waehlbareLaender(w),
      sucht: gesucht(w), suchbar: suchbar(w).map(a => [a, AMTSNAME[a]] as [Amt, string]),
      jobs: w.jobs!.map(j => ({ ...j, ...ich(j.verein), amtsname: AMTSNAME[j.amt ?? w.modus], intern: j.verein === w.verein })), laufbahn: [...w.laufbahn!].reverse().map(l => ({ ...l, amtsname: w.besitz ? 'Klubbesitzer' : l.land ? 'Nationaltrainer' : AMTSNAME[l.amt ?? anfangsamt(w)], v: vk(w, l.land ?? l.verein) })),
      stellen: w.stellen!.filter(s => s.amt === gesucht(w) && s.verein !== w.verein && !w.jobs!.some(j => j.verein === s.verein)).map(s => ({ ...ich(s.verein), id: s.verein, beworben: !!s.antwortAm, abgelehnt: !!s.abgelehnt, chance: chance(w, s.verein) })).sort((a, b) => b.staerke - a.staerke),
      nation: nationalamt(w), verband: w.verband ? { angebote: w.verband.angebote.map(a => ({ ...a, name: vk(w, a.land).name, staerke: Math.round(landesstaerke(w, a.land)), rang: weltrang(w, a.land) })),
        stellen: w.verband.stellen.filter(s => !w.verband!.angebote.some(a => a.land === s.land)).map(s => ({ land: s.land, name: vk(w, s.land).name, rang: weltrang(w, s.land), staerke: Math.round(landesstaerke(w, s.land)), beworben: !!s.antwortAm, abgelehnt: !!s.abgelehnt, chance: verbandschance(w, s.land) })).sort((a, b) => a.rang - b.rang) } : null };
  },
  /** Der eigene Verein: Anteile, Geld, Börse, Ziele, Angebote und Stationen */
  besitz(w: Welt) {
    const b = w.besitz; if (!b) return null; const v = w.verein ? w.vereine[w.verein] : null, p = privatVon(w), stationen = [...b.stationen].reverse();
    if (!v) return { vermoegen: p.konto, verein: null, stationen };
    const x = v.finanzen!, wert = vereinswert(w, v), a = b.boerse, l = meineLiga(w), t = ligaTabelle(w, l.id), runden = rundenangebote(w), san = sanierungslage(w);
    return { vermoegen: p.konto, stationen, verein: { ...vk(w, v.id), liga: l.name, platz: t[0].sp ? t.findIndex(z => z.verein === v.id) + 1 : null, wert, meins: Math.round(wert * b.anteil / 100), anteil: b.anteil, gezahlt: b.gezahlt, eingelegt: b.eingelegt, entnommen: b.entnommen, mitglieder: b.mitglieder, absetzbar: absetzbar(w), blockiert: blockiert(w), rueckhalt: Math.round(w.vorstand!.vertrauen), ziel: w.ziel ?? null,
      konto: v.konto, ruecklage: x.ruecklage, schulden: x.schulden, eigner: [...b.andere].sort((c, d) => d.anteil - c.anteil).map(e => { const n = verkaeuflich(b, e); return { ...e, kaufbar: n, pakete: [...new Set([5, 10, n].filter(k => k <= n && k > 0))].map(k => ({ punkte: k, preis: preisVon(w, e, k) })) }; }),
      runden: runden.map(r => ({ ...r, verein: Math.round(r.preis / (1 - r.anteil / 100)) })), rundeFrei: b.runde !== w.saison && !b.rettung, entnahme: { hindernis: entnahmehindernis(w), hoechstens: entnehmbar(v, false), kredit: entnehmbar(v, true) },
      boerse: a ? { ...a, kursText: kursText(a.kurs), wert: Math.round(a.kurs * a.stueck), handelbar: handelbar(w), punkt: Math.round(a.kurs * a.stueck / 100) } : null, boersengang: a ? null : { hindernis: boersenhindernis(w), mengen: [15, 25, 40].map(n => ({ n, verein: boersenerloes(w, n, 'verein'), ich: n < b.anteil ? boersenerloes(w, n, 'ich') : null })) },
      langziel: b.ziel ? { ...b.ziel, name: LANGZIELE[b.ziel.art].name, ist: b.ziel.art === 'stadion' ? v.kapazitaet : b.ziel.art === 'jugend' ? x.stufen.jugend : b.ziel.art === 'finanzen' ? x.ruecklage : null } : null, zielwahl: b.ziel ? [] : zielwahl(w), sanierung: san, rettung: b.rettung ?? null, sucht: !!b.sucht, angebote: b.angebote } };
  },
  /** Vereine einer Liga, die der Klubbesitzer kaufen kann */
  kaufliste(w: Welt, liga: string, nurBereite = true) { if (!w.besitz) return null; const id = w.ligen.some(l => l.id === liga) ? liga : meineLiga(w).id; return { liga: id, ligen: w.ligen.filter(l => l.art !== 'u21').map(l => ({ id: l.id, name: l.name, land: l.land })), vereine: kaufliste(w, id, nurBereite).map(v => ({ ...kaufkarte(w, v), v: vk(w, v.id) })).sort((a, b) => b.wert - a.wert) }; },
  /** Der Spieler, den der Nutzer verkörpert: Rolle, Training, Gespräche, Angebote, Vertrag und Laufbahn */
  meinspieler(w: Welt) {
    const s = meinSpieler(w), i = w.ich; if (!s || !i) return null; const spieler = istSpieler(w), n = s.verein ? naechstesSpiel(w, s.verein) : null, x = vereinbarung(w, s.id), sp = s.stat.sp + (s.pokal?.sp ?? 0), sum = (k: 'min' | 'tore' | 'vor') => s.stat[k] + (s.pokal?.[k] ?? 0), tab = (id: string) => { const l = w.ligen.find(l => l.id === w.vereine[id].liga), t = l && ligaTabelle(w, l.id); return { liga: l?.name ?? '', platz: t?.[0].sp ? t.findIndex(z => z.verein === id) + 1 : null }; };
    return { ...zeile(w, s), cm: s.cm, aussehen: s.aussehen, spieler, pot: schaetzePotenzial(w, s, 100), v: s.verein ? vk(w, s.verein) : null, trainer: s.verein ? w.vereine[s.verein].trainer : null, vertrauen: Math.round(i.trainer), rolle: s.verein ? AUSSICHT[aussichtBei(w, s, s.verein)] : null, versprochen: i.versprochen ?? null,
      naechstes: n && spielZeile(w, n), prognose: spieler ? prognose(w, n ?? undefined) : null, saison: { sp, min: sum('min'), tore: sum('tore'), vor: sum('vor'), note: sp ? (s.stat.note + (s.pokal?.note ?? 0)) / sp : null },
      ziele: s.verein ? i.ziele.map(z => ({ art: z.art, soll: z.soll, ist: zielstand(s, z) })) : [], spiele: i.spiele.map(g => ({ ...g, v: vk(w, g.gegner), bericht: w.spiele.some(y => y.id === g.id) })),
      training: { ...i.training, ziele: trainingsziele(s).map(k => ({ id: k, name: TRAINING[k].name, wert: Math.round(trainingswert(s, k)) })), lasten: Object.entries(BELASTUNG).map(([id, b]) => ({ id: id as keyof typeof BELASTUNG, name: b.name, text: b.text })) }, verhalten: i.verhalten ?? null,
      vertrag: s.verein ? { bis: s.vertragBis, gehalt: s.gehalt, leihe: s.leiheVon ? { von: w.vereine[s.leiheVon]?.name ?? s.leiheVon, bis: s.leiheEnde ?? null } : null } : null, verdient: i.verdient, wechsel: x && { v: vk(w, x.nach), termin: x.termin, leihe: x.leihe }, wunsch: i.wunsch ?? null,
      angebote: i.angebote.map(a => ({ ...a, v: vk(w, a.verein), ...tab(a.verein), staerke: Math.round(niveau(w, a.verein)), aussichtsname: AUSSICHT[a.aussicht] })), gespraeche: spieler && s.verein ? (Object.keys(SPIELERTHEMEN) as (keyof typeof SPIELERTHEMEN)[]).filter(t => t !== 'bleiben' || i.wunsch).map(t => ({ id: t, ...SPIELERTHEMEN[t], hindernis: gespraechshindernis(w, t) })) : [],
      ende: s.karriereende?.am ?? null, laufbahn: spieler ? [...w.laufbahn!].reverse().map(l => ({ ...l, v: vk(w, l.verein) })) : [], stationen: s.hist.map(h => ({ saison: saisonName(h.saison), v: vk(w, h.verein), sp: h.sp + (h.pokal?.sp ?? 0), tore: h.tore + (h.pokal?.tore ?? 0), vor: h.vor + (h.pokal?.vor ?? 0), note: h.sp + (h.pokal?.sp ?? 0) ? (h.note + (h.pokal?.note ?? 0)) / (h.sp + (h.pokal?.sp ?? 0)) : null })).reverse(), laenderspiele: s.laenderspiele ?? 0, laendertore: s.laendertore ?? 0 };
  },
  /** Presse und Talkrunden, offene Fragen der Medien und Stimmung der Fans. Die Netzwerke haben eigene Ansichten. */
  medien(w: Welt) {
    const m = w.medien!, sp = (id?: string) => id && w.spieler[id] ? id : null;
    return { dabei: !!w.verein, verein: w.verein, nutzer: w.nutzer, stimmung: Math.round(m.stimmung), glaube: Math.round(m.glaube), ansage: m.ansage?.saison === w.saison ? m.ansage.platz : null, sperre: w.verein ? postsperre(w) : null, serie: w.verein ? serie(w) : null,
      wort: m.wort.map(x => ({ art: x.art, name: x.art === 'spieler' ? w.spieler[x.wer]?.name ?? '' : x.wer, bis: x.bis })).filter(x => x.name),
      fragen: m.fragen.map(f => ({ ...f, spieler: sp(f.spieler) })), beitraege: m.beitraege.filter(b => b.art === 'presse' || b.art === 'talk').map(b => ({ ...b, sendung: sendungZu(w, b.sendung)?.id, geruecht: geruechtestand(b), spieler: sp(b.spieler), v: b.verein && w.vereine[b.verein] ? vk(w, b.verein) : null, eigener: !!w.verein && b.verein === w.verein })) };
  },
  /** Auswahl für einen eigenen Beitrag */
  beitragswahl(w: Welt) {
    const toene = Object.keys(TOENE) as Ton[];
    return { toene: toene.map(t => [t, TOENE[t]] as [Ton, string]), platz: ansageplatz(w), themen: themen(w).map(t => ({ id: t.id, name: THEMEN[t.id].name, hinweis: THEMEN[t.id].hinweis, spieler: t.spieler.map(s => ({ id: s.id, name: s.name, form: Math.round(s.form) })), braucht: !!THEMEN[t.id].spieler, text: Object.fromEntries(toene.map(x => [x, THEMEN[t.id].text[x].replace('{n}', String(ansageplatz(w)))])) as Record<Ton, string> })) };
  },
  datenlage(w: Welt) {
    const l = Object.values(w.spieler), z = (f: 'geb' | 'pos' | 'staerke' | 'vertrag') => { const r: Record<string, number> = {}; for (const s of l) r[s.herkunft[f]] = (r[s.herkunft[f]] ?? 0) + 1; return r; };
    return { stand: w.datenstand, spieler: l.length, felder: { Geburtsdatum: z('geb'), Position: z('pos'), 'Stärke und Attribute': z('staerke'), Vertragsende: z('vertrag') }, vereine: Object.values(w.vereine).map(v => ({ name: v.name, quelle: v.quelle })) };
  },
};
export type Ansichten = typeof ansichten;

/** Alles, was die 3D-Szene braucht, um eine Chance selbst zu spielen. Die eigene Mannschaft steht zuerst, Werte von 0 bis 1 nach heutiger Verfassung. */
export function chancenbild(w: Welt, p: Partie, a: Auftrag, mein: 0 | 1) {
  const farben = trikots(w.vereine[p.teams[0].verein].farbe, w.vereine[p.teams[1].verein].farbe), wert = (x: number) => Math.round(Math.max(0.05, Math.min(1, (x - 40) / 52)) * 100) / 100;
  const team = (i: 0 | 1) => { const t = p.teams[i]; return { ...vk(w, t.verein), farbe: farben[i], elf: [...t.elf].sort((x, y) => x.platz - y.platz).map(m => { const x = w.spieler[m.id], k = t.k.m[m.id], g = x.attr, f = 0.8 + 0.2 * Math.min(1, m.fit / 85); return {
    id: m.id, name: x.name, nr: x.nr, pos: FORMATIONEN[t.formation][m.platz].pos, cm: x.cm, ...(x.aussehen && { aussehen: x.aussehen }), tempo: g[8] * f, antritt: g[9] * f, trick: wert(k.dribbling), pass: wert(k.pass * 0.8 + k.flanke * 0.2), schuss: wert(k.schuss * 0.8 + k.ruhe * 0.2), kopf: wert(k.kopf), halten: wert(g[23] * 0.6 + g[24] * 0.2 + g[27] * 0.2) }; }) }; };
  return { ...a, mein, min: minute(p), stand: [p.tore[mein], p.tore[1 - mein]] as [number, number], elfer: !!p.elfer, teams: [team(mein), team((1 - mein) as 0 | 1)] as [ReturnType<typeof team>, ReturnType<typeof team>] };
}
export type Chancenbild = ReturnType<typeof chancenbild>;

function eigenerStand(w: Welt, p: Partie) {
  const s = istSpieler(w) ? meinSpieler(w) : null, t = s && p.teams.find(t => t.verein === w.verein); if (!s || !t || s.verein !== w.verein) return null; const m = t.elf.find(m => m.id === s.id);
  return { id: s.id, wo: m ? 'feld' as const : t.bank.includes(s.id) ? 'bank' as const : t.raus.includes(s.id) ? 'raus' as const : 'nicht' as const, note: m ? Math.max(3, Math.min(10, m.note)) : null, fit: Math.round(m?.fit ?? s.fit), verhalten: w.ich!.verhalten ?? null };
}
/** Momentaufnahme des laufenden Spiels für Live-Ticker und 2D-Ansicht. */
/** Was der Trainer jetzt in der Kabine sagen kann und wie die Spieler reagiert haben */
function rede(w: Welt, p: Partie) {
  const wann = redezeit(w, p); if (!wann) return null; const t = p.teams.find(t => t.verein === w.verein)!, da = (p.ansprachen ?? []).filter(a => a.wann === wann), alle = da.find(a => !a.wer) ?? null, einzeln = da.filter(a => a.wer), k = kapitaen(w, t.elf.map(m => m.id));
  return { wann, hinweis: kabinenlage(w, p).text, ton: alle?.ton ?? null, frei: EINZELN - einzeln.length, elf: [...t.elf].sort((a, b) => a.platz - b.platz).map(m => { const s = w.spieler[m.id], ich = einzeln.find(a => a.wer === m.id); return { id: m.id, name: s.name, pos: FORMATIONEN[t.formation][m.platz].pos, typ: TYPEN[charaktertyp(w, s)].name, jung: geschuetzt(w, s), kapitaen: k === m.id, note: wann === 'pause' ? Math.max(3, Math.min(10, m.note)) : null, form: s.form, vertrauen: Math.round(vertrauen(w, m.id)), reaktion: alle?.reaktion[m.id] ?? null, einzeln: ich ? { ton: ich.ton, reaktion: ich.reaktion[m.id] } : null }; }) };
}
/** Was ein Spieler auf dem Platz kann, je 0 bis 1 nach heutiger Kraft. Steuert sein Verhalten im 3D-Spiel (src/feld) und wird nirgends angezeigt. */
function feldkoennen(a: number[], fit: number, anw?: Anweisung) {
  const f = 0.85 + 0.15 * Math.min(1, fit / 85), w = (...l: [number, number][]) => Math.round(Math.max(0, Math.min(1, (l.reduce((s, [i, g]) => s + a[i] * g, 0) * f - 35) / 58)) * 100) / 100;
  return { pass: w([2, 1]), sicht: w([18, 0.7], [14, 0.3]), technik: w([0, 1]), ruhe: w([6, 0.7], [17, 0.3]), dribbling: w([1, 0.8], [0, 0.2]), entscheidung: w([16, 0.7], [14, 0.3]), antizipation: w([14, 0.6], [15, 0.4]), stellung: w([15, 1]), zweikampf: w([7, 0.8], [20, 0.2]),
    einsatz: Math.min(1, w([20, 0.5], [19, 0.5]) * (anw === 'härter' ? 1.2 : anw === 'schonen' ? 0.7 : 1)), ausdauer: w([10, 1]), kraft: w([11, 1]), wendig: w([12, 1]), kopf: w([5, 0.7], [13, 0.3]), schuss: w([4, 1]), flanke: w([3, 1]), halten: w([23, 0.6], [24, 0.4]) };
}
/** Ein Spieler auf dem Feld, für die Ansichten */
function mannbild(w: Welt, formation: string, m: { id: string; platz: number; fit: number; gelb: boolean; note: number }, mehr: { anw?: Anweisung; rolle?: Parameters<typeof spielweise>[0]['rolle']; laune?: ReturnType<typeof laune> | null }, ersatz?: Spieler) { const q = FORMATIONEN[formation][m.platz], x = (w.spieler[m.id] ?? ersatz!), st = stilVon(x), anw = mehr.anw, rolle = mehr.rolle, art = spielweise({ stil: stilId(x), rolle }); return { id: m.id, rolle: rolle ?? null, rollen: rollenFuer(q.pos).map(r => ({ id: r, passt: Math.round(eignung(x, r, q.pos, stilId(x)) * 100) / 100 })).sort((a, b) => b.passt - a.passt), name: x.name, nr: x.nr, pos: q.pos, x: q.x, y: q.y, fit: Math.round(m.fit), gelb: m.gelb, laune: mehr.laune ?? null, note: Math.max(3, Math.min(10, m.note)), hier: Math.round(staerkeAuf(x, q.pos)), stil: st.name, cm: x.cm, ...(x.aussehen && { aussehen: x.aussehen }),
        // Für die 2D-Ansicht: Tempo, Antritt und Laufwege des Spielers
        /* Finten und Zusammenspiel, je 0 bis 1 */ trick: Math.max(0, Math.min(1, (x.attr[1] * 0.6 + x.attr[12] * 0.4 - 48) / 42 * (0.55 + 0.45 * art.neigung.dribbling))), kombi: Math.max(0, Math.min(1, (x.attr[2] * 0.6 + x.attr[18] * 0.4 - 50) / 45 * (0.5 + 0.3 * art.neigung.pass + 0.2 * Math.min(1.5, art.neigung.steil)))),
        tempo: x.attr[8] * (0.8 + 0.2 * Math.min(1, m.fit / 85)), antritt: x.attr[9], lauf: { x: art.x + (anw === 'offensiver' ? 0.06 : anw === 'defensiver' ? -0.06 : 0), innen: art.innen, tiefe: art.tiefe, box: art.box, hinten: art.hinten },
        /* Für das Spielfeld in 3D */ koennen: feldkoennen(x.attr, m.fit, anw) }; }
export function spielbild(w: Welt, p: Partie, ab = 0) {
  const s = w.spiele.find(x => x.id === p.id)!;
  return {
    id: p.id, tag: s.tag, stadion: w.vereine[s.h].stadion, min: p.schritt ? minute(p) : '0', schritt: p.schritt, pause: p.pause, fertig: p.fertig, tore: [...p.tore] as [number, number], werte: p.werte.map(x => ({ ...x })),
    /** Angezeigte Nachspielzeit in Minuten */ nach: p.nach ?? null, var: !!p.regel?.var, ruhe: p.ruhe ?? null, gewicht: gewicht(p),
    /** Was nach der Pause kommt */ naechstes: p.elfer ? 'Elfmeterschießen' : p.ende3 ? (p.halb3 && p.schritt >= p.halb3 ? 'Zweite Hälfte der Verlängerung' : 'Verlängerung') : 'Zweite Halbzeit',
    elfer: p.elfer ? { serie: p.elfer.serie.map(x => [...x]), stand: elferstand(p)! } : null,
    /** Hier wurden ruhige Phasen übersprungen: Die Ansicht gleitet zu diesem Stand. */ raffer: false, /** Hier wartet eine eigene Chance darauf, dass man sie selbst spielt */ chance: null as Chancenbild | null,
    ball: { x: p.ballX, y: p.ballY }, besitz: p.besitz, halter: p.halter, zug: p.zug, ereignisse: kommentiere(w, s, p.ereignisse, ab), reportage: s.ohneReporter ? null : besetzung(w, s), anzahl: p.ereignisse.length, /** Szenen, die man erneut ansehen kann */ szenen: szenenliste(p.szenen?.liste ?? []),
    /** Kabine vor dem Anpfiff und zur Halbzeit, sonst null */ rede: rede(w, p),
    mein: (s.h === w.verein ? 0 : 1) as 0 | 1, darf: coacht(w), /** Als Fußballer: wo der eigene Spieler gerade ist */ eigen: eigenerStand(w, p), /** Was gegen die jetzige Taktik des Gegners hilft */ tipp: tippFuer(p, s.h === w.verein ? 0 : 1), /** Als Co-Trainer: so viele Ratschläge nimmt der Cheftrainer noch an */ rat: istCoTrainer(w) && !w.interim ? MAX_RAT - (p.rat ?? 0) : null, formationen: Object.keys(FORMATIONEN),
    teams: p.teams.map(t => ({
      ...vk(w, t.verein), formation: t.formation, ausrichtung: t.ausrichtung, pressing: t.pressing, wechselFrei: maxWechsel(p) - t.wechsel, anweisungen: { ...t.anweisungen }, stil: t.stil ?? 'ausgewogen', vorgaben: { ...t.vorgaben }, rollen: { ...t.rollen },
      elf: [...t.elf].sort((a, b) => a.platz - b.platz).map(m => mannbild(w, t.formation, m, { anw: t.anweisungen[m.id], rolle: t.k?.m?.[m.id]?.rolle, laune: p.stumm ? null : laune(w, m) })),
      bank: t.bank.map(id => { const x = w.spieler[id]; return { id, name: x.name, nr: x.nr, pos: x.pos, stil: stilVon(x).name, staerke: staerke(x), fit: Math.round(x.fit) }; }),
    })),
  };
}
const tippFuer = (p: Partie, i: 0 | 1) => { const werte = (t: Partie['teams'][0]) => ({ ...t.vorgaben, pressing: t.pressing }); return gegenmittel(werte(p.teams[i]), werte(p.teams[1 - i]))?.text ?? null; };
export type Spielbild = ReturnType<typeof spielbild>;
/** Was das Feldspiel von einem Stand braucht. Ein ganzes Spielbild passt immer. */
export type Feldbild = Pick<Spielbild, 'id' | 'schritt' | 'raffer' | 'tore' | 'ball' | 'halter' | 'besitz' | 'pause' | 'ruhe' | 'zug'> & { elfer: Pick<NonNullable<Spielbild['elfer']>, 'serie'> | null; teams: Pick<Spielbild['teams'][0], 'id' | 'name' | 'kurz' | 'farbe' | 'elf' | 'vorgaben' | 'pressing' | 'ausrichtung'>[] };
/** Eine gemerkte Szene, Spielzug für Spielzug. Wer inzwischen aufgehört hat, trägt Name und Nummer von damals. */
export function szenenfilm(w: Welt, s: Spiel, l: Szenen, nr: number) {
  const x = l.liste[nr]; if (!x) throw new Error('Diese Szene gibt es nicht mehr.'); const damals = new Map(s.analyse?.leute.map(m => [m.id, m])), muster = Object.values(w.spieler).find(y => y.attr.length)!;
  const bilder: Feldbild[] = x.bilder.map((b, i) => ({
    id: s.id, schritt: b.s, raffer: i === 0, tore: b.tore, ball: { x: b.ort[0], y: b.ort[1] }, halter: b.h, besitz: b.b, pause: !!b.pause, ruhe: b.ruhe ?? null, zug: b.zug, elfer: b.elfer ? { serie: [[true], []] } : null,
    teams: b.auf.map((n, t) => { const a = l.auf[n], v = vk(w, t ? s.a : s.h); return { id: v.id, name: v.name, kurz: v.kurz, farbe: v.farbe, vorgaben: a.vorgaben, pressing: a.pressing, ausrichtung: a.ausrichtung, elf: [...a.elf].sort((p, q) => p[1] - q[1]).map(([id, platz, fit]) => {
      const y = damals.get(id), m = mannbild(w, a.formation, { id, platz, fit, gelb: false, note: 6.5 }, {}, { ...muster, id, name: y?.name ?? 'Unbekannt', nr: y?.nr ?? 0, aussehen: undefined } as Spieler); return y ? { ...m, name: y.name, nr: y.nr } : m; }) }; }),
  }));
  return { id: s.id, art: x.art, min: x.min, team: x.team, text: x.text, tore: bilder.at(-1)!.tore, teams: bilder[0].teams.map(t => ({ name: t.name, kurz: t.kurz, farbe: t.farbe })), bilder };
}
export type Szenenfilm = ReturnType<typeof szenenfilm>;
export type Szenenzeile = ReturnType<typeof szenenliste>[0];
