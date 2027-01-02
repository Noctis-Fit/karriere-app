/** Zeitfortschritt: Spieltage, Erholung, Entwicklung und Saisonwechsel. */
import { baueKaderspeicher, bereiteVor, besteElf, kader, maengel, mitKaderspeicher, verwirfKaderspeicher, wechsleImSpeicher } from './aufstellung.ts';
import { alter, plusTage, tageZwischen, wochentag, zeige } from './datum.ts';
import { entwickle, spaetstarter } from './entwicklung.ts';
import { formwoche, nachEinsatz } from './form.ts';
import { nachkarriere } from './ehemalige.ts';
import { absturzwoche, beendeKarriere, karriereentscheidung, nachVerletzung, vereinssuche, verfalle } from './lebenslauf.ts';
import { FORMATIONEN } from './formationen.ts';
import { analysiereSpiel } from './analyse.ts';
import { aufUndAbstieg, saisonEnde, saisonName, saisonStart } from './regeln.ts';
import { vereinsjahr } from './vereinswelt.ts';
import { fanjahr, fanspiel, fanwoche } from './fans.ts';
import { baufortschritt, finanzjahr, spieltag, stufe } from './finanzen.ts';
import { eigenerVertrag, karrierewoche, nachSpiel, saisonurteil } from './karriere.ts';
import { monatspost, spielerwoche, vorbericht, vorstandsziel } from './post.ts';
import { medienspiel, medientag, medienwoche } from './medien.ts';
import { netztag, netzwoche } from './netz.ts';
import { messengertag, messengerwoche } from './messenger.ts';
import { geruechtetag } from './geruechte.ts';
import { fehdentag } from './fehden.ts';
import { lebenstag, skandaltag } from './leben.ts';
import { analysebeitrag, begleite, grashalmtag } from './grashalm.ts';
import { meldungstag } from './meldungen.ts';
import { pressetag } from './presse.ts';
import { showtag } from './shows.ts';
import { privattag } from './privat.ts';
import { werteWetten } from './wetten.ts';
import { wettaufsicht } from './wettskandal.ts';
import { lottotag } from './casino/lotto.ts';
import { besitzjahr, besitzmonat, besitztag, besitzwoche } from './besitz.ts';
import { fuehrungsmonat, fuehrungswoche } from './aemter.ts';
import { einfluss, stabsommer } from './stab.ts';
import { kabinenwoche, nachDerKabine } from './kabine.ts';
import { ligastaerke, lizenztag, pruefeKaderkosten, verteileAlle, wirtschaftsstart } from './wirtschaft.ts';
import { zaehleGemeinsam } from './chemie.ts';
import { berechneKomplett, elferstand, fertigeMaenner, gespielteMinuten, type Mann, type Partie } from './spiel.ts';
import { spieleAm, spieleVonVerein } from './spielbuch.ts';
import { staerke } from './staerke.ts';
import { ergaenzeGeschichte, geschichtstag, schreibeSaison, trainerbilanz } from './geschichte.ts';
import { saisoneintraege } from './saisonwerte.ts';
import { beraterAngebot, ligawechsel, marktwertUpdate, marktwoche, monatsabschluss, saisonpraemie, selbst, ueblichesGehalt, verstaerkeAufsteiger, vertragsende, wechseltag } from './markt.ts';
import { kaderplanung } from './transferstrategie.ts';
import { GAST, istLigaspiel, neuePokale, planePokale, pokalLiga } from './pokal.ts';
import { alleTabellen, entscheideRueckspiel, planeGruppen, planeRelegation, relegationssieger } from './relegation.ts';
import { eigenesLaenderspiel } from './nationaltrainer.ts';
import { nachBesuch, scoutwoche } from './scouting.ts';
import { neueSuperpokale, planeSuperpokale, superteilnehmer } from './superpokal.ts';
import { altereNationen, rufeZurueck, spieleTurniere, turnierkalender } from './turnier.ts';
import type { Pos, Spiel, Spieler, Welt } from './typen.ts';
import { berechneKurz } from './kurzspiel.ts';
import { attributeFuer, kurzeZahl, leereStatistik, meineLiga, nachricht, neuerSpielplan, schaetzePotenzial, vereinsName } from './welt.ts';
import { trainersaison } from './trainerwelt.ts';
import { sommertaktik, waehleTaktik, werteTaktik } from './trainertaktik.ts';
import { binIch, istCoTrainer, istJugendtrainer, meinSpieler } from './trainerteam.ts';
import { folgeVerein, meinSpielVorbei, neueSpielersaison, setzeMich, spielererholung, spielerkarrierewoche, spielermonat, spielersaison } from './spielerkarriere.ts';
import { haltJugendsaisonFest, setzeWunschspieler, setzeWunschsystem, trainingserholung, trainingsmonat } from './trainerarbeit.ts';
import { betreutesSpielHeute, jugendspieleHeute } from './jugendspiel.ts';
import { Zufall } from './zufall.ts';
import { altersgrenze, planeU21, u21Meister } from './u21.ts';
import { betreueZweite } from './zweite.ts';
import { jugendabschluss, jugendmonat, jugendneustart, jugendtag, jugendwechsel, type Nachschub } from './jugend.ts';

/** `jugend`: hält auch vor dem nächsten Spiel der eigenen U19 oder U17 an, um es anzusehen */
export type Ziel = 'tag' | 'woche' | 'spiel' | 'ereignis' | 'jugend';
export type Halt = 'spiel' | 'ereignis' | 'ziel';

/** Heutiges Spiel der Profis. Der Jugendtrainer hat dort nichts zu tun, für ihn läuft es im Hintergrund. */
export const eigenesSpielHeute = (w: Welt) => istJugendtrainer(w) ? null : spieleAm(w, w.datum).find(s => !s.erg && (s.h === w.verein || s.a === w.verein)) ?? null;
export const naechstesSpiel = (w: Welt, verein = w.verein) => spieleVonVerein(w, verein).find(s => !s.erg) ?? null;

/** Lässt die Zeit laufen und hält vor eigenen Spielen und nach wichtigen Ereignissen an. */
export const weiter = (w: Welt, ziel: Ziel): Halt => mitKaderspeicher(() => laufe(w, ziel));
function laufe(w: Welt, ziel: Ziel): Halt {
  const heute = () => !!eigenesSpielHeute(w) || !!eigenesLaenderspiel(w) || !!betreutesSpielHeute(w); if (heute()) return 'spiel';
  const bis = ziel === 'tag' ? 1 : ziel === 'woche' ? 7 : 400;
  for (let i = 0; i < bis; i++) {
    const vorher = w.zaehler;
    spieleDesTages(w);
    naechsterTag(w);
    if (heute() || (ziel === 'jugend' && jugendspieleHeute(w).length)) return 'spiel';
    if (w.post.some(n => n.id >= vorher && n.wichtig)) return 'ereignis';
  }
  return 'ziel';
}

/** Vor dem eigenen Spiel: prüft die Aufstellung und stellt den Gegner auf. */
export function vorDemSpiel(w: Welt, s: Spiel) { for (const v of [s.h, s.a]) { const x = w.vereine[v]; rufeZurueck(w, kader(w, v)); waehleTaktik(w, x, s); setzeWunschsystem(w, x, s); bereiteVor(w, x); setzeWunschspieler(w, x, s); setzeMich(w, x, s); } }
export const aufstellungsMaengel = (w: Welt) => !w.verein || w.vereine[w.verein].taktik.auto ? [] : maengel(w, w.vereine[w.verein]);

export function spieleDesTages(w: Welt, ausser?: string) {
  const heute = spieleAm(w, w.datum).filter(s => !s.erg && s.id !== ausser); if (!heute.length) return;
  // Eigene Liga und eigene Pokalspiele werden Aktion für Aktion berechnet, alle anderen in der Kurzform.
  const liga = meineLiga(w)?.id, genau = (s: Spiel) => s.liga === liga || s.h === w.verein || s.a === w.verein;
  mitKaderspeicher(() => { for (const s of heute) { vorDemSpiel(w, s); uebernimm(w, s, genau(s) ? berechneKomplett(w, s) : berechneKurz(w, s)); } });
}

export const VERLETZUNGEN: [string, number, number, number][] = [
  ['Prellung', 3, 8, 30], ['Muskelverhärtung', 5, 12, 26], ['Muskelfaserriss', 14, 32, 18], ['Bänderdehnung', 12, 28, 14], ['Bänderriss im Sprunggelenk', 35, 70, 6], ['Mittelfußbruch', 60, 100, 3], ['Kreuzbandriss', 180, 270, 2],
];
/** Schreibt Ergebnis, Statistik, Karten und Verletzungen eines beendeten Spiels in die Spielwelt. */
export function uebernimm(w: Welt, s: Spiel, p: Partie) {
  if (s.erg) throw new Error('Dieses Spiel wurde bereits gewertet.');
  if (!p.fertig) throw new Error('Das Spiel läuft noch.');
  const z = new Zufall(p.zufall), eigenes = s.h === w.verein || s.a === w.verein, liga = istLigaspiel(w, s), europa = !!w.pokale?.some(q => q.art === 'europa' && pokalLiga(q.id) === s.liga), stat = (x: Spieler) => liga ? x.stat : x.pokal ??= leereStatistik();
  s.erg = [...p.tore]; s.hz = p.hz; mitKaderspeicher(() => spieltag(w, s)); if (p.ende3) s.verlaengert = true;
  const elfer = elferstand(p); if (elfer) s.elfer = elfer; else entscheideRueckspiel(w, s, z);
  trainerbilanz(w, s);
  if (eigenes && s.elfer) nachricht(w, (s.elfer[0] > s.elfer[1]) === (s.h === w.verein) ? 'Sieg im Elfmeterschießen' : 'Niederlage im Elfmeterschießen', `${s.verlaengert ? 'Auch nach der Verlängerung' : 'Nach 90 Minuten'} gab es keinen Sieger. ${vereinsName(w, s.elfer[0] > s.elfer[1] ? s.h : s.a)} gewinnt das Elfmeterschießen mit ${Math.max(...s.elfer)}:${Math.min(...s.elfer)}.`, true, 'Geschäftsstelle');
  if (eigenes) { s.ereignisse = p.ereignisse; s.werte = p.werte; mitKaderspeicher(() => begleite(w, s)); }
  // Genau berechnete Spiele bewerten Pässe, Zweikämpfe und Vorarbeit mit, deshalb bleibt dort weniger dem Zufall überlassen.
  const noten = new Map<string, number>(), streuung = p.kurz ? 0.3 : 0.24;
  for (const i of [0, 1] as const) {
    const t = p.teams[i], sieg = Math.sign(p.tore[i] - p.tore[1 - i]);
    werteTaktik(w, w.vereine[t.verein], sieg > 0 ? 'S' : sieg ? 'N' : 'U');
    for (const x of kader(w, t.verein)) if (x.sperre > 0) x.sperre--;
    for (const [m, bis] of einsaetze(w, p, i)) {
      const x = w.spieler[m.id], note = Math.max(3, Math.min(10, m.note + sieg * 0.35 + (p.tore[1 - i] === 0 && FORMATIONEN[t.formation][m.platz].x < 0.3 ? 0.5 : 0) + z.normal() * streuung)), min = gespielteMinuten(p, m, bis); noten.set(m.id, note);
      const st = stat(x); st.sp++; st.min += min; if (!p.kurz) { st.xg = kurzeZahl((st.xg ?? 0) + (m.xg ?? 0)); st.xa = kurzeZahl((st.xa ?? 0) + (m.xa ?? 0)); } st.note = kurzeZahl(st.note + note); x.fit = Math.round(m.fit); if (europa) x.europa = (x.europa ?? 0) + 1;
      x.form = kurzeZahl(Math.max(-10, Math.min(10, x.form * 0.75 + (note - 6.5) * 1.6))); nachEinsatz(x, note, w.datum);
      if (m.gelb) { st.gelb++; if (liga && ++x.gelb % 5 === 0) { x.sperre += 1; if (t.verein === w.verein) nachricht(w, `${x.name} ist gesperrt`, `Nach der ${x.gelb}. Gelben Karte fehlt ${x.name} im nächsten Ligaspiel.`, false, 'Co-Trainer'); } }
    }
  }
  if (eigenes) s.analyse = analysiereSpiel(w, p, einsatzminuten(w, p), noten);
  if (eigenes) { nachDerKabine(w, p); zaehleGemeinsam(w, einsatzminuten(w, p)); }
  haltMeinSpielFest(w, s, p, noten);
  for (const e of p.ereignisse) {
    const x = e.spieler ? w.spieler[e.spieler] : null; if (!x) continue;
    if (e.art === 'tor') { stat(x).tore++; if (e.vorlage) stat(w.spieler[e.vorlage]).vor++; }
    if (e.art === 'rot') { stat(x).rot++; x.sperre += e.text.startsWith('Gelb-Rot') ? 1 : z.zahl(2, 4); if (x.verein === w.verein) nachricht(w, `${x.name} ist gesperrt`, `${e.text} Die Sperre gilt für ${x.sperre} ${x.sperre === 1 ? 'Spiel' : 'Spiele'}.`, false, 'Co-Trainer'); }
    if (e.art === 'verletzung') {
      const [art, a, b] = e.kopf ? ['Gehirnerschütterung', 7, 14] as const : z.gewichtet(VERLETZUNGEN, v => v[3]); x.verletzt = { art, bis: plusTage(w.datum, Math.max(3, Math.round(z.zahl(a, b) * (1.15 - stufe(w, x.verein, 'medizin') * 0.05 - einfluss(w, x.verein, 'arzt') * 0.08)))) };
      if (x.verein === w.verein) nachricht(w, `${x.name} fällt aus`, `Diagnose: ${art}. Voraussichtliche Rückkehr am ${zeige(x.verletzt.bis)}.`, false, 'Mannschaftsarzt');
      nachVerletzung(w, x, tageZwischen(w.datum, x.verletzt.bis));
    }
  }
  mitKaderspeicher(() => fanspiel(w, s, p.ereignisse.filter(e => e.art === 'rot').length));
  if (eigenes) { mitKaderspeicher(() => { medienspiel(w, s); analysebeitrag(w, s); }); nachSpiel(w, s); } else nachBesuch(w, s, p.teams.flatMap(t => [...t.elf, ...fertigeMaenner(t)].map(m => m.id)));
}
/** Einsatz, Note und Tore des Spielers, den der Nutzer verkörpert */
function haltMeinSpielFest(w: Welt, s: Spiel, p: Partie, noten: Map<string, number>) {
  const ich = meinSpieler(w), i = p.teams.findIndex(t => t.verein === ich?.verein) as 0 | 1 | -1; if (!ich || i < 0) return; const m = einsaetze(w, p, i as 0 | 1).find(([m]) => m.id === ich.id), tore = p.ereignisse.filter(e => e.art === 'tor');
  meinSpielVorbei(w, s, m?.[0], m ? gespielteMinuten(p, m[0], m[1]) : 0, noten.get(ich.id), tore.filter(e => e.spieler === ich.id).length, tore.filter(e => e.vorlage === ich.id).length, p.teams[i as 0 | 1].bank.includes(ich.id), !!ich.verletzt || !!ich.abgestellt || !m && ich.sperre > 0);
}
/** Alle eingesetzten Spieler eines Teams mit dem Schritt, in dem ihr Einsatz endete */
function einsaetze(w: Welt, p: Partie, i: 0 | 1): [Mann, number][] {
  const t = p.teams[i]; return [...t.elf.map(m => [m, p.spielende ?? p.schritt] as [Mann, number]), ...fertigeMaenner(t).map(m => {
    const e = p.ereignisse.find(e => (e.art === 'rot' && e.spieler === m.id) || (e.art === 'wechsel' && e.text.endsWith(`für ${w.spieler[m.id].name}.`)) || (e.art === 'verletzung' && e.spieler === m.id));
    return [m, schrittAus(p, e?.min)] as [Mann, number];
  })];
}
/** Einsatzminuten je Spieler */
export const einsatzminuten = (w: Welt, p: Partie) => new Map(([0, 1] as const).flatMap(i => einsaetze(w, p, i).map(([m, bis]) => [m.id, gespielteMinuten(p, m, bis)] as const)));
/** Rechnet eine Minutenangabe wie "67" oder "45+2" in einen Spielschritt zurück. */
function schrittAus(p: Partie, min?: string) {
  if (!min) return p.spielende ?? p.schritt;
  const [a, b] = min.split('+').map(Number);
  if (a > 90) return b ? (a === 105 && p.halb3 ? p.halb3 : p.ende3!) : a > 105 && p.halb3 ? p.halb3 + (a - 105) * 3 : p.ende2 + (a - 90) * 3;
  return b ? (a === 45 ? p.ende1 : p.ende2) : a <= 45 ? a * 3 : p.ende1 + (a - 45) * 3;
}

function naechsterTag(w: Welt) {
  spieleTurniere(w);
  w.datum = plusTage(w.datum, 1); werteWetten(w); // vor dem Saisonwechsel, solange es die Spiele noch gibt
  const z = new Zufall(w.zufall), monat = w.datum.endsWith('-01');
  if (w.datum > saisonEnde(w.saison)) saisonwechsel(w, z); else if (w.datum.endsWith('-01-01')) { wechseltag(w); mitKaderspeicher(() => folgeVerein(w)); }
  planeGruppen(w); planeRelegation(w); planeU21(w); planePokale(w); planeSuperpokale(w); turnierkalender(w); baufortschritt(w);
  const erholung = new Map<string | null, number>(), merke = baueKaderspeicher(w);
  for (const s of Object.values(w.spieler)) {
    merke(s);
    if (s.fit >= 99 && !s.verletzt && !monat) continue;
    let e = erholung.get(s.verein); if (e === undefined) erholung.set(s.verein, e = 4.4 + stufe(w, s.verein, 'medizin') * 0.2 + einfluss(w, s.verein, 'athletiktrainer') * 0.3 + (s.verein === w.verein && istCoTrainer(w) ? trainingserholung(w) : 0));
    if (s.fit < 99) s.fit = Math.min(99, Math.round((s.fit + e + s.attr[10] / 40 + spielererholung(w, s.id)) * 10) / 10);
    if (s.verletzt && s.verletzt.bis <= w.datum) { if (s.verein === w.verein && !s.leiheAn) nachricht(w, `${s.name} ist zurück`, `${s.name} hat die Verletzung (${s.verletzt.art}) auskuriert und steht wieder zur Verfügung.`, false, 'Mannschaftsarzt'); s.verletzt = null; s.fit = 72 + einfluss(w, s.verein, 'physio') * 6; }
    if (monat && !verfalle(w, s)) entwickle(s, w.datum, z, 0.82 + stufe(w, s.verein, 'training') * 0.06 + einfluss(w, s.verein, 'cotrainer') * 0.06 + (s.pos === 'TW' ? einfluss(w, s.verein, 'torwarttrainer') * 0.12 : 0));
  }
  mitKaderspeicher(() => {
    if (monat) { betreueZweite(w); monatsabschluss(w); lizenztag(w); fuehrungsmonat(w); besitzmonat(w); beraterAngebot(w, z); kaderplanung(w); monatspost(w, z); jugendmonat(w, z); trainingsmonat(w); spielermonat(w); eigenerVertrag(w); karriereentscheidung(w); nachkarriere(w); folgeVerein(w); }
    marktwertUpdate(w);
    if (wochentag(w.datum) === 1) { formwoche(w); absturzwoche(w); marktwoche(w, z); vereinssuche(w); spielerwoche(w, z); kabinenwoche(w); karrierewoche(w, z); besitzwoche(w); spielerkarrierewoche(w); scoutwoche(w); fanwoche(w); fuehrungswoche(w); medienwoche(w); netzwoche(w); messengerwoche(w); }
    vorbericht(w); jugendtag(w); medientag(w); geruechtetag(w); meldungstag(w); grashalmtag(w); lebenstag(w); skandaltag(w); fehdentag(w); showtag(w); pressetag(w); netztag(w); messengertag(w); geschichtstag(w); privattag(w); besitztag(w); lottotag(w); wettaufsicht(w);
  });
  w.zufall = z.s;
}

/** Abschluss einer Saison am 30. Juni und Start der nächsten am 1. Juli. */
function saisonwechsel(w: Welt, z: Zufall) {
  spielersaison(w); haltJugendsaisonFest(w); jugendabschluss(w); ergaenzeGeschichte(w); const alt = w.saison, tabellen = alleTabellen(w), sieger = relegationssieger(w);
  const jaeger = Object.values(w.spieler).filter(s => s.stat.tore && s.verein && !s.leiheAn && w.vereine[s.verein].liga === meineLiga(w).id).sort((a, b) => b.stat.tore - a.stat.tore).slice(0, 20).map(s => ({ name: s.name, verein: s.verein!, tore: s.stat.tore }));
  const l = meineLiga(w), t = tabellen[l.id], platz = t.findIndex(x => x.verein === w.verein) + 1, titel = +((u21Meister(w, l) ?? t[0].verein) === w.verein) + (w.pokale ?? []).filter(p => w.verein && p.art !== 'super' && p.sieger === w.verein).length, superfeld = superteilnehmer(w, tabellen);
  w.archiv.push({ saison: alt, verein: w.verein, tabellen, ...(w.ligen.some(x => x.art) && { meister: Object.fromEntries(w.ligen.flatMap(x => { const m = u21Meister(w, x); return m ? [[x.id, m]] : []; })) }), torjaeger: jaeger, pokale: (w.pokale ?? []).flatMap(p => p.sieger ? [{ name: p.name, sieger: p.sieger }] : []) });
  mitKaderspeicher(() => { schreibeSaison(w, tabellen); trainersaison(w, tabellen); }); const u21 = u21Meister(w, l);
  const ligaVorher = new Map(Object.values(w.vereine).map(v => [v.id, v.liga])), tausch = aufUndAbstieg(w.ligen, tabellen, w.vereine, sieger, alt);
  for (const lg of w.ligen) for (const v of lg.vereine) w.vereine[v].liga = lg.id;
  saisonpraemie(w, tabellen); mitKaderspeicher(() => { ligastaerke(w); pruefeKaderkosten(w, ligaVorher); }); mitKaderspeicher(() => finanzjahr(w, new Map(Object.values(tabellen).flatMap(t => t.map((x, i) => [x.verein, 1 - i / (t.length - 1)] as [string, number]))), z));
  mitKaderspeicher(() => { for (const x of tausch) { for (const v of x.auf) ligawechsel(w, v, true); for (const v of x.ab) ligawechsel(w, v, false); } });
  for (const s of spaetstarter(w, z)) if (s.verein === w.verein) nachricht(w, `${s.name} überrascht alle`, `${s.name} hat eine starke Saison gespielt und kann noch deutlich besser werden, als wir dachten. Andere Vereine werden das bald bemerken.`, false, 'Scout');
  w.saison++; w.datum = saisonStart(w.saison); mitKaderspeicher(() => { wirtschaftsstart(w, tabellen); vereinsjahr(w, tabellen, alt, ligaVorher); verteileAlle(w, tabellen); fanjahr(w, tabellen, alt, ligaVorher); });
  for (const s of Object.values(w.spieler)) {
    s.hist.push(...saisoneintraege(s, alt)); s.stat = leereStatistik(); delete s.pokal; delete s.teile; delete s.europa; s.gelb = 0; s.form = 0;
    if (s.leiheAn) s.leiheAn = null;
    if (s.leiheVon) { if (w.vereine[s.leiheVon]) { s.verein = s.leiheVon; s.leiheVon = null; if (!s.leiheEnde && s.vertragBis < w.datum) s.vertragBis = saisonEnde(w.saison + 1); delete s.leiheEnde; } else { delete w.spieler[s.id]; continue; } }
    beendeKarriere(w, s);
  }
  verwirfKaderspeicher(); wechseltag(w); vertragsende(w); altersgrenze(w); betreueZweite(w);
  const namen = namensliste(w);
  const nachschub = jugendwechsel(w), neue: Spieler[] = [];
  mitKaderspeicher(() => {
    // Zuerst bedient sich jeder Verein in der eigenen U19. Danach suchen Vereine mit Lücken unter allen Talenten, die übrig geblieben sind.
    const vereine = Object.values(w.vereine), offen = vereine.map(v => jugend(w, v.id, nachschub));
    vereine.forEach((v, i) => { const auf = [...offen[i].auf, ...offen[i].fehlt.map(pos => nachschub.fremd(v.id, pos) ?? erzeuge(w, v.id, pos, z, namen))]; if (v.id === w.verein) neue.push(...auf); if (!selbst(w, v.id)) verkleinere(w, v.id); });
    sommertaktik(w);
    for (const v of vereine) if (v.taktik.auto) Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation));
  });
  verstaerkeAufsteiger(w, tausch.flatMap(x => x.auf), z);
  w.spiele = w.ligen.flatMap(x => neuerSpielplan(w, x)).sort((a, b) => a.datum.localeCompare(b.datum));
  neuePokale(w, tabellen); neueSuperpokale(w, superfeld); jugendneustart(w); altereNationen(w, z);
  nachricht(w, `Saison ${saisonName(alt)} beendet`, `${vereinsName(w, u21 ?? t[0].verein)} ist Meister der ${l.name}. ${w.verein ? `${vereinsName(w, w.verein)} beendet die Saison auf Platz ${platz}.` : ''}${jaeger[0] ? ` Bester Torschütze ist ${jaeger[0].name} mit ${jaeger[0].tore} Toren.` : ''}${tausch.filter(x => w.ligen.find(y => y.id === x.liga)!.land === l.land).map(x => ` Aufsteiger in die ${w.ligen.find(y => y.id === x.liga)!.name}: ${x.auf.map(v => vereinsName(w, v)).join(', ')}. Absteiger: ${x.ab.map(v => vereinsName(w, v)).join(', ')}.`).join('')}`, true);
  const hoch = tausch.some(x => x.auf.includes(w.verein)); if (hoch || tausch.some(x => x.ab.includes(w.verein))) nachricht(w, hoch ? 'Aufstieg geschafft' : 'Wir sind abgestiegen', `Wir spielen jetzt in der ${meineLiga(w).name}. ${hoch ? 'Einnahmen und Gehaltsrahmen steigen.' : 'Einnahmen und Gehaltsrahmen sinken, alle Gehälter werden um 20 % gekürzt.'}`, true, 'Vorstand');
  if (neue.length) nachricht(w, 'Neue Spieler aus der Jugend', `In den Profikader rücken auf: ${neue.map(s => `${s.name} (${s.pos}, ${alter(s.geb, w.datum)})`).join(', ')}.`, false, 'Jugendleiter');
  mitKaderspeicher(() => { const vorher = w.verein; folgeVerein(w); neueSpielersaison(w); if (w.verein !== vorher) { stabsommer(w); return; } const ziel = w.ziel ?? platz; saisonurteil(w, platz, tausch.some(x => x.ab.includes(w.verein)), titel); besitzjahr(w, platz, ziel); vorstandsziel(w); stabsommer(w); });
}

const SOLL: [Pos, number][] = [['TW', 3], ['IV', 4], ['LV', 2], ['RV', 2], ['DM', 2], ['ZM', 3], ['OM', 2], ['LA', 2], ['RA', 2], ['ST', 3]];
interface Namen { land: Map<string, string[][]>; alle: string[][]; belegt: Set<string> }
function namensliste(w: Welt): Namen {
  const r: Namen = { land: new Map(), alle: [], belegt: new Set() };
  for (const s of Object.values(w.spieler)) { r.belegt.add(s.name); if (!s.name.includes(' ')) continue; const t = s.name.split(' '), l = r.land.get(s.nat); r.alle.push(t); if (l) l.push(t); else r.land.set(s.nat, [t]); }
  return r;
}
/** Aus der eigenen U19 rücken so viele Spieler auf, wie dem Kader fehlen, dazu die besten. `fehlt` nennt die Positionen, die offen bleiben. */
function jugend(w: Welt, verein: string, nachschub: Nachschub): { auf: Spieler[]; fehlt: Pos[] } {
  const auf: Spieler[] = [], fehlt: Pos[] = [], k = kader(w, verein), luecken = SOLL.flatMap(([p, n]) => Array<Pos>(Math.max(0, n - k.filter(s => s.pos === p).length)).fill(p));
  for (const pos of luecken) { const s = nachschub.eigen(verein, pos); if (s) auf.push(s); else fehlt.push(pos); }
  for (let i = w.vereine[verein].hauptverein ? 4 : 2; i--;) { const s = nachschub.eigen(verein, null); if (s) auf.push(s); }
  return { auf, fehlt };
}
/** Findet sich nirgends ein Talent, entsteht ein neuer Spieler. Der Name wird aus Vor- und Nachnamen vorhandener Spieler desselben Landes neu kombiniert. */
function erzeuge(w: Welt, verein: string, pos: Pos, z: Zufall, liste: Namen): Spieler {
  const akademie = stufe(w, verein, 'jugend') + einfluss(w, verein, 'jugendleiter') + (verein === w.verein ? einfluss(w, verein, 'sportvorstand') * 0.5 + (w.fuehrung?.strategie === 'jugend' ? 1 : 0) : 0);
  const heim = w.vereine[verein].land ?? w.ligen.find(l => l.id === w.vereine[verein].liga)!.land, landsleute = liste.land.get(heim) ?? [], namen = landsleute.length > 30 ? landsleute : liste.alle, belegt = liste.belegt;
  let name = ''; for (let i = 0; i < 30 && (!name || belegt.has(name)); i++) name = `${z.aus(namen)[0]} ${z.aus(namen).at(-1)}`;
  belegt.add(name);
  const jahre = z.zahl(17, 19), st = Math.max(40, w.vereine[verein].niveau - 19 + (akademie - 3) * 0.8 + z.normal() * 4), id = `s${w.zaehler++}`;
  const talent = z.next() + (akademie - 3) * 0.006, pot = talent > 0.985 ? 86 + z.next() * 10 : talent > 0.9 ? 78 + z.next() * 8 : schaetzePotenzial(st, jahre, z) + 3;
  const s: Spieler = w.spieler[id] = {
    id, name, nr: 0, nat: heim, geb: `${w.saison - jahre}-${String(z.zahl(1, 6)).padStart(2, '0')}-${String(z.zahl(1, 28)).padStart(2, '0')}`, cm: z.zahl(172, 194), pos, attr: attributeFuer(st, pos, jahre, z), pot: kurzeZahl(pot),
    verein, leiheVon: null, leiheAn: null, vertragBis: saisonEnde(w.saison + 2), gehalt: 0, liste: false, zufrieden: 70, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [],
    herkunft: { geb: 'erzeugt', pos: 'erzeugt', staerke: 'erzeugt', vertrag: 'erzeugt' },
  };
  s.gehalt = ueblichesGehalt(s); wechsleImSpeicher(s, verein); return s;
}
function verkleinere(w: Welt, verein: string) {
  const k = kader(w, verein), zuviel = k.length - 29; if (zuviel <= 0) return;
  const wert = (s: Spieler) => staerke(s) + Math.max(0, s.pot - staerke(s)) * (alter(s.geb, w.datum) < 24 ? 0.7 : 0);
  let tw = k.filter(s => s.pos === 'TW').length; const grenze = Math.min(...Object.values(w.vereine).filter(v => v.liga !== GAST).map(v => v.niveau)) - 7;
  let rest = zuviel;
  for (const s of k.filter(s => !s.leiheVon && !binIch(w, s.id)).sort((a, b) => wert(a) - wert(b))) {
    if (!rest) break; if (s.pos === 'TW' && tw-- <= 3) continue; rest--; // mindestens drei Torhüter bleiben
    wechsleImSpeicher(s, null); if (staerke(s) < grenze) delete w.spieler[s.id]; else { s.nr = 0; s.liste = false; delete s.klausel; delete s.weiter; delete s.wunsch; s.vertragBis = plusTage(w.datum, -1); }
  }
}
