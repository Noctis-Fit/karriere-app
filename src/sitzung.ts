/** Verbindet Spielkern und Speicher. Läuft im Hintergrund-Thread, die Oberfläche ruft nur diese Methoden auf. */
import { ansichten, chancenbild, jugendZeile, kurzlage, liveanalyse, spielbild, spielZeile, szenenfilm, type Szenenfilm, type Ansichten, type Spielbild } from './ansichten.ts';
import { besteElf, kader, mitKaderspeicher, setzeEin, wechsleFormation } from './kern/aufstellung.ts';
import { alsEingriff, benenneUm, entferne, ergaenzeAus, findeVariante, gespielt, leereBibliothek, merke, merkeFormation, vergissFormation, wendeAn, wendeLiveAn, type Bibliothek, type Ziel as Merkziel, type Zuwachs } from './kern/bibliothek.ts';
import { FORMATIONEN } from './kern/formationen.ts';
import { auftragAus, moeglich, type Auftrag, type Chancenergebnis } from './kern/selbst.ts';
import { aendereTaktik, berechneKomplett, neuePartie, passePartieAn, schritt, wechsle, type Partie } from './kern/spiel.ts';
import { vorbericht, type Vorbericht } from './kern/vorbericht.ts';
import { eigenesSpielHeute, naechstesSpiel, spieleDesTages, uebernimm, vorDemSpiel, weiter, type Ziel } from './kern/tag.ts';
import type { Rehaplan, Amt, Anweisung, Belastung, Bereich, Gespraechsthema, Modus, Rolle, Schwerpunkt, Spielart, Startdaten, Strategie, Taktik, Ton, Trainingsziel, Vorschlag, Welt } from './kern/typen.ts';
import { MODUSNAME } from './kern/spielerwahl.ts';
import { benennePartieUm } from './kern/umbenennung.ts';
import { stelleUm, VERSION } from './kern/version.ts';
import { ERSTE_SAISON, neueWelt, uebernimmAussehen, uebernimmLaufbahn, uebernimmStile } from './kern/welt.ts';
import { uebernimmTrainer } from './kern/trainertaktik.ts';
import { besteRolle, SPIELERROLLEN } from './kern/rollen.ts';
import { stilId } from './kern/stile.ts';
import { setzeIdee, setzeVorgaben, TAKTIKEN, vorgabenVon } from './kern/taktiken.ts';
import { ergaenzeTrainerwelt, uebernimmNationaltrainer, uebernimmTrainerdaten } from './kern/trainerwelt.ts';
import { ergaenzeWerte } from './kern/marktwert.ts';
import { ergaenzeNationen } from './kern/turnier.ts';
import { bewirbVerband, eigenesLaenderspiel, lehneVerbandAb, schliesseLaenderspielAb, tauscheNominierten, teamwelt, tritAlsNationaltrainerZurueck, uebernimmLand } from './kern/nationaltrainer.ts';
import { ergaenzeKlauseln } from './kern/klauseln.ts';
import { beantworte, bieteSpieler, bieteVerein, loeseAuf, MAX_WUENSCHE, type Vertragsangebot } from './kern/markt.ts';
import { ANLAGEN, baue, ergaenzeFinanzen, PREISE, schichteUm, tilge, type Plan } from './kern/finanzen.ts';
import { bewirb, ergaenzeKarriere, lehneAb, nimmAn, tritZurueck } from './kern/karriere.ts';
import { beauftrage, beobachte, brichAb, entlasse, ergaenzeScouting, plane, stelleEin, type Bestellung } from './kern/scouting.ts';
import { aendereRahmen, aktuell, amtsname, bewirbIntern, delegiere, entscheideFreigabe, holeInvestor, setzeAnspruch, setzeStrategie, unterschreibeSponsor } from './kern/aemter.ts';
import { besetzeRolle, entlasseTrainer, ergaenzeStab, verpflichteTrainer } from './kern/stab.ts';
import { ergaenzeGeschichte } from './kern/geschichte.ts';
import { ergaenzeFans, fanschritt, type Fanschritt } from './kern/fans.ts';
import { ergaenzeVereinswelt } from './kern/vereinswelt.ts';
import { beantworteFrage, ergaenzeMedien, medienthema, veroeffentliche } from './kern/medien.ts';
import { handle, type Aktion } from './kern/netz.ts';
import { ergaenzeMessenger, messenger, type Messengeraktion } from './kern/messenger.ts';
import { antwortePresse, haltePresse } from './kern/presse.ts';
import { antworteShow, beantworteEinladung, frageAn } from './kern/shows.ts';
import { verschiebe, verschiebeGrund } from './kern/zweite.ts';
import { ergaenzeJugend, schickRunter, uebernimmVerein, wechsleTeam, ziehHoch } from './kern/jugend.ts';
import { eigeneJugendspiele, YL, type Jugendspiel } from './kern/jugendliga.ts';
import { berechneJugendspiel, betreutesSpielHeute, jugendspieleHeute, jugendwelt, vorJugendspiel, werteJugendspiel } from './kern/jugendspiel.ts';
import { betreue, empfehle, foerdere, rate, schlageVor, setzeSchwerpunkt } from './kern/trainerarbeit.ts';
import { arbeitVon, binIch, coacht, gesperrt, istCheftrainer, istCoTrainer, istJugendtrainer, istSpieler, unterChef } from './kern/trainerteam.ts';
import { holeSpezialist, holeZurueck, schone, setzeReha } from './kern/medizin.ts';
import { halteAnsprache, setzeKapitaen } from './kern/kabine.ts';
import { beantwortePost } from './kern/post.ts';
import { holeMitspieler, kuendigeEndeAn, lehneAngebotAb, nimmAngebotAn, setzeTraining, setzeVerhalten, sprich, verhandle, type Spielerwahl } from './kern/spielerkarriere.ts';
import { saisonStart } from './kern/regeln.ts';
import { alter, plusTage, tageZwischen, zeige as zeigeTag } from './kern/datum.ts';
import { casinozug, type Zug } from './kern/casino/index.ts';
import { beendeSanierung, entnimm, geheAnDieBoerse, gruende, handle as handleAktien, kaufe, legeEin, lehneAngebotAb as lehneAnteilsangebotAb, nimmAngebotAn as nimmAnteilsangebot, nimmGeldgeber, setzeLangziel, starteBesitz, stockeAuf, sucheKaeufer } from './kern/besitz.ts';
import type { Besitzwahl, Neugruendung } from './kern/besitzwahl.ts';
import { ergaenzePrivat, setzeLimit } from './kern/privat.ts';
import { gibAb, zahleAus, type Abgabe } from './kern/wetten.ts';
import { WEITESTER } from './kern/kalender.ts';
import { entferneDoppelte, pruefeWelt } from './kern/pruefung.ts';
import { GEWICHTE } from './kern/staerke.ts';
import { streuwert } from './kern/zufall.ts';
import { Ablage, entpackeZeilen, KEIN_STAND, type Meta } from './speicher/ablage.ts';
import { baueDatei, liesDatei, neueMarke, vereine, vergleiche, type Abgleich, type Dateikopf, type Verhaeltnis } from './speicher/abgleich.ts';
import { liesZeilen, schreibeZeilen, type Inhalt } from './speicher/packen.ts';

export const PLAETZE: { platz: string; modus: Spielart; nr: number }[] = (['trainer', 'sportdirektor', 'spieler', 'alles', 'besitzer'] as const).flatMap(modus => [1, 2, 3].map(nr => ({ platz: `${modus}-${nr}`, modus, nr })));
/** Das Wenige aus der Kaderdatei, das der Startbildschirm braucht. Die Fassung steigt, wenn sich der Aufbau ändert. */
const KURZFASSUNG = 3;
/** Kommen nur neue Aussehensmerkmale dazu, soll ein laufender Spielstand sie trotzdem übernehmen. */
const aussehenKennung = (d: Startdaten) => { const l = d.spieler.filter(s => s.aussehen); return l.length ? `/${streuwert(JSON.stringify(l.map(s => [s.name, s.aussehen]))) >>> 0}` : ''; };
/** Ebenso Jugendklubs und frühere Vereine */
const laufbahnKennung = (d: Startdaten) => { const n = d.spieler.filter(s => s.jugend || s.frueher).length; return n ? `/v${n}` : ''; };
const fasseKurz = (d: Startdaten) => ({ fassung: KURZFASSUNG, kennung: `${d.stand}/${d.spieler.length}${aussehenKennung(d)}${laufbahnKennung(d)}${d.trainer ? `/t${streuwert(JSON.stringify(d.trainer)) >>> 0}` : ''}`, stand: d.stand, status: d.status, spieler: d.spieler.length, ligen: d.wettbewerbe.map(l => ({ id: l.id, name: l.name, land: l.land, stufe: l.stufe, ...(l.art && { art: l.art }) })), vereine: d.vereine.filter(v => v.liga !== 'gast').map(v => ({ id: v.id, name: v.name, farbe: v.farbe, liga: v.liga, trainer: v.trainer, stadion: v.stadion, staerke: v.staerke, /** Zweite Mannschaft oder U21 */ ...(v.hauptverein && { zweite: true as const }) })) });
type Datenkurz = ReturnType<typeof fasseKurz>;
/** Kennung der Karriere. Sie folgt aus der Spielwelt selbst, deshalb gilt sie auch für ältere Stände und auf jedem Gerät. */
const karriereVon = (w: Welt) => `${(w.saat >>> 0).toString(36)}-${(streuwert(`${w.nutzer}/${w.start ?? w.modus}`) >>> 0).toString(36)}`;
/** Was eine Datei enthält und was sie für dieses Gerät bedeutet. `neu`: Die Karriere gibt es hier nicht. */
export interface Dateilage { kopf: Omit<Dateikopf, 'spiel' | 'taktiken'>; /** Taktiken und Formationen, die es hier noch nicht gibt */ taktiken: Zuwachs; stand: Verhaeltnis | 'neu'; /** Die Datei stammt aus einer App ohne Abgleich, die Reihenfolge ist unbekannt */ unklar: boolean; /** Dieselbe Karriere auf diesem Gerät */ hier: Meta | null; /** Erster freier Platz in diesem Modus */ frei: string | null }
export type Uebernahme = 'laden' | 'ersetzen' | 'behalten' | 'beide';
/** Zeitgeber für verzögertes Sichern. Tests sichern sofort, im Hintergrund-Thread entscheidet der Arbeiter. */
export interface Planer { (sichern: () => Promise<void>, dauer: number): void }

/** Zwischenstand beim Simulieren. `halt` fehlt, solange es weitergeht. */
export interface Etappe { datum: string; halt: null | 'ziel' | 'spiel' | 'nachricht' | 'amt'; spiele: ReturnType<typeof spielZeile>[]; post: { id: number; von: string; titel: string; text: string }[] }
/** So lange rechnet eine Etappe höchstens (Millisekunden), danach erfährt die Oberfläche den Stand und kann anhalten. */
const ETAPPE = 150, /** Nach so vielen Tagen wird zwischendurch gespeichert */ SICHERN = 30;

export function pruefeStartdaten(d: any): Startdaten {
  if (d?.format !== 1 || !Array.isArray(d.vereine) || !Array.isArray(d.spieler) || !Array.isArray(d.wettbewerbe)) throw new Error('Das ist keine gültige Kaderdatei.');
  const v = new Set(d.vereine.map((x: any) => x.id)), falsch = d.spieler.find((s: any) => !v.has(s.verein));
  if (falsch) throw new Error(`Kaderdatei fehlerhaft: ${falsch.name} gehört zu einem unbekannten Verein.`);
  // Eine unbekannte Position ließe später das Anlegen der Karriere scheitern. Solche Feldspieler beginnen im Mittelfeld, als Schätzung gekennzeichnet.
  for (const s of d.spieler) if (!Object.hasOwn(GEWICHTE, s.pos)) { s.pos = 'ZM'; s.posStatus = 'geschätzt'; }
  return d;
}
/** Ein Programmfehler während einer Berechnung. `cause` enthält den Auslöser für das Fehlerprotokoll. */
export class Rechenfehler extends Error { override name = 'Rechenfehler'; }
export class Sitzung {
  private w: Welt | null = null; private p: Partie | null = null; private platz = '';
  private ablage: Ablage; private saat: () => number;
  private planer: Planer | null; private offen: 'nein' | 'spiel' | 'alles' = 'nein'; private dauer = 0; /** Es gibt etwas Neues, das noch nicht gespeichert ist */ private neues = false;
  constructor(ablage: Ablage, saat = () => (Math.random() * 2 ** 31) | 0, planer: Planer | null = null) { this.ablage = ablage; this.saat = saat; this.planer = planer; }
  /** Die Welt des laufenden Spiels: bei Länderspielen eine kleine Welt mit beiden Mannschaften, sonst der ganze Spielstand. */
  private a: { id: string; welt: Welt } | null = null;
  /** Das laufende Jugendspiel. Seine Kennung enthält anders als bei allen übrigen Spielen einen Schrägstrich. */
  private get jugendspiel(): Jugendspiel | null { const id = this.p?.id; return id?.includes('/') ? eigeneJugendspiele(this.welt).find(s => s.id === id) ?? null : null; }
  private jugendarena(s: Jugendspiel): Welt { const w = this.welt; if (this.a?.id !== s.id || this.a.welt.id !== w.id) this.a = { id: s.id, welt: jugendwelt(w, s.alter, s) }; return this.a.welt; }
  private get arena(): Welt { const w = this.welt, j = this.jugendspiel; if (j) return this.jugendarena(j); const l = eigenesLaenderspiel(w); if (!l) return w; if (this.a?.id !== l.id || this.a.welt.id !== w.id) this.a = { id: l.id, welt: teamwelt(w, l)! }; return this.a.welt; }
  private get welt() { if (!this.w) throw new Error(KEIN_STAND); return this.w; }
  private get partie() { if (!this.p) throw new Error('Es läuft kein Spiel.'); return this.p; }
  private meta(platz: string, w: Welt) { const v = w.vereine[w.verein]; return { karriere: karriereVon(w), platz, name: w.nutzer, verein: w.verein, vereinName: v?.name ?? 'Ohne Verein', farbe: v?.farbe ?? '#5b6470', modus: w.modus, amt: amtsname(w), datum: w.datum, saison: w.saison, lage: kurzlage(w) }; }
  /**
   * Merkt vor, dass sich etwas geändert hat. Mit Planer wird gesammelt und erst nach einer Pause gesichert, denn ein großer Spielstand
   * kostet auf dem iPhone mehrere Sekunden und viel Arbeitsspeicher. Im laufenden Spiel ändert sich nur die Partie, dann genügt sie.
   */
  private async sichere(was: 'spiel' | 'alles' = 'alles', /** Gelesene Nachrichten machen aus dem Stand keinen neueren */ neu = true) {
    this.neues ||= neu;
    if (this.offen !== 'alles') this.offen = was; if (this.planer) this.planer(() => this.sichereJetzt(), this.dauer); else await this.sichereJetzt();
  }
  /** Schreibt vorgemerkte Änderungen. Die Oberfläche ruft das auch auf, bevor die App in den Hintergrund geht. */
  async sichereJetzt() {
    const was = this.offen; if (!this.w || was === 'nein') return; this.offen = 'nein'; const t = Date.now(), { neues } = this;
    try { if (was === 'spiel' && this.p) await this.ablage.speichereSpiel(this.platz, JSON.stringify(this.p)); else { this.neues = false; await this.ablage.speichere(this.meta(this.platz, this.w), schreibeZeilen({ welt: this.w, partie: this.p }), { geaendert: neues }); } }
    catch (e) { this.offen = was; this.neues ||= neues; throw e; } this.dauer = Date.now() - t;
  }
  private async lies(b: Uint8Array, beiUmstellung?: () => void): Promise<Inhalt> { const { welt: roh, partie } = await liesZeilen(entpackeZeilen(b)); if (roh.version < VERSION) beiUmstellung?.(); if (roh.version < 4) benennePartieUm(roh, partie); const welt = stelleUm(roh); pruefeWelt(welt); entferneDoppelte(welt); mitKaderspeicher(() => { ergaenzeWerte(welt); ergaenzeKlauseln(welt); ergaenzeFinanzen(welt); ergaenzeKarriere(welt); ergaenzeScouting(welt); ergaenzeStab(welt); ergaenzeMedien(welt); ergaenzeMessenger(welt); ergaenzeVereinswelt(welt); ergaenzeFans(welt); ergaenzeGeschichte(welt); ergaenzePrivat(welt); }); return { welt, partie: passePartieAn(welt, partie) }; }
  private async datenKurz(): Promise<Datenkurz | null> {
    const k = await this.ablage.datenKurz<Datenkurz>(); if (k?.fassung === KURZFASSUNG) return k;
    const d = await this.ablage.daten<Startdaten>(); if (!d) return null; const n = fasseKurz(d); await this.ablage.setzeDaten(null, n); return n;
  }

  async start() {
    const m = new Map((await this.ablage.uebersicht()).map(x => [x.platz, x])), d = await this.datenKurz();
    // Der Startbildschirm zeigt die zuletzt gespielte Karriere. Ältere Stände haben noch keine Kurzfassung, dann wird sie einmal berechnet.
    const zuletzt = [...m.values()].sort((a, b) => b.gespeichert.localeCompare(a.gespeichert))[0] as Meta | undefined;
    if (zuletzt && zuletzt.lage === undefined) try { zuletzt.lage = kurzlage((await this.ablage.erste(zuletzt.platz, b => this.lies(b))).inhalt.welt); } catch { /* Beim Öffnen erscheint die Fehlermeldung. */ }
    return { zuletzt: zuletzt?.platz ?? null, plaetze: PLAETZE.map(p => ({ ...p, stand: (m.get(p.platz) ?? null) as Meta | null })),
      daten: d };
  }
  /** Nimmt die Datei selbst entgegen, damit ihr Text nicht zusätzlich in der Oberfläche liegt. */
  async ladeDaten(datei: string | Blob) { let d; try { d = JSON.parse(typeof datei === 'string' ? datei : await datei.text()); } catch { throw new Error('Die Datei lässt sich nicht lesen.'); } pruefeStartdaten(d); await this.ablage.setzeDaten(d, fasseKurz(d)); }
  /** `laender`: Diese Länder spielt die App vollständig mit. Ohne Angabe sind es alle. */
  async neu(o: { platz: string; verein: string; nutzer: string; /** Nur im Trainermodus: Beginn als Co-Trainer oder Jugendtrainer */ amt?: 'trainer' | 'cotrainer' | 'jugendtrainer'; /** Der eigene Spieler, als Fußballer und im gemeinsamen Modus */ ich?: Spielerwahl; /** Vermögen und erster Verein eines Klubbesitzers */ besitz?: Besitzwahl; laender?: string[]; /** Untere Ligen auch in den anderen Ländern */ unten?: boolean }) {
    const d = await this.ablage.daten<Startdaten>(), ort = PLAETZE.find(p => p.platz === o.platz);
    if (!d) throw new Error('Zuerst die Kaderdatei laden.'); if (!ort) throw new Error('Unbekannter Speicherplatz.');
    if ((await this.ablage.uebersicht()).some(m => m.platz === o.platz)) throw new Error('Dieser Speicherplatz ist belegt.');
    const spielt = ort.modus === 'spieler' || ort.modus === 'alles', modus: Modus = ort.modus === 'spieler' ? 'trainer' : ort.modus === 'alles' || ort.modus === 'besitzer' ? 'sportdirektor' : ort.modus;
    await this.sichereJetzt(); this.w = this.p = null; const w = neueWelt(d, { id: o.platz, name: o.nutzer, nutzer: o.nutzer, modus, ...(spielt && { ich: o.ich }), ...(ort.modus === 'spieler' && { amt: 'spieler' as const }), ...(ort.modus === 'alles' && { vereint: true }), verein: o.verein, saat: this.saat(), ...(o.amt && ort.modus === 'trainer' && { amt: o.amt }), ...(o.laender && { laender: o.laender, unten: o.unten }) }); if (ort.modus === 'besitzer') { if (!o.besitz) throw new Error('Zuerst brauchst du ein Vermögen.'); starteBesitz(w, o.besitz); } this.w = w; this.w.daten = fasseKurz(d).kennung; ergaenzePrivat(this.w); this.platz = o.platz; await this.sichere();
  }
  /** Spieler eines Vereins, die der Nutzer verkörpern kann: alle ab 18 Jahren, die dem Verein gehören */
  async uebernehmbar(verein: string) { const d = await this.ablage.daten<Startdaten>(); return (d?.spieler ?? []).filter(s => s.verein === verein && !s.leiheVon && !s.leiheAn && s.geb && alter(s.geb, saisonStart(ERSTE_SAISON)) >= (s.gebStatus === 'geschätzt' ? 22 : 18)).map(s => ({ name: s.name, pos: s.pos, nr: s.nr, alter: alter(s.geb!, saisonStart(ERSTE_SAISON)) })); }
  /** `fassung`: genau diese ältere Sicherung zurückholen. Der bisherige Stand bleibt dabei als Sicherung erhalten. */
  async lade(platz: string, fassung?: number) {
    await this.sichereJetzt(); this.w = this.p = this.a = null; this.neues = false; let umgestellt = false;
    const g = await this.ablage.erste(platz, b => this.lies(b, () => { umgestellt = true; }), fassung), i = g.inhalt, spiel = await this.ablage.spiel(platz, g.fassung); if (spiel) i.partie = passePartieAn(i.welt, JSON.parse(spiel));
    // Eine neuere Kaderdatei kann Spielstile enthalten, die der Spielstand noch nicht kennt. Nur dann wird sie ganz gelesen.
    const kennung = (await this.datenKurz())?.kennung;
    if (kennung !== i.welt.daten || !i.welt.nationen || !i.welt.jugend) { const d = await this.ablage.daten<Startdaten>(); if (d) { uebernimmStile(i.welt, d); uebernimmAussehen(i.welt, d); uebernimmLaufbahn(i.welt, d); mitKaderspeicher(() => { uebernimmTrainer(i.welt, d); uebernimmTrainerdaten(i.welt, d); }); ergaenzeNationen(i.welt, d); uebernimmNationaltrainer(i.welt, d); i.welt.daten = kennung; } ergaenzeJugend(i.welt, d ?? undefined); }
    mitKaderspeicher(() => ergaenzeTrainerwelt(i.welt));
    // Der Stand von vorher bleibt, falls mit der Umstellung oder dem älteren Stand etwas nicht stimmt.
    if (fassung !== undefined) await this.ablage.behalte(platz, undefined, fassung); else if (umgestellt || g.beschaedigt) await this.ablage.behalte(platz, g.fassung);
    this.w = i.welt; this.p = i.partie; this.platz = platz; if (fassung !== undefined) { this.offen = 'alles'; this.neues = true; await this.sichereJetzt(); }
    return { live: !!i.partie, hinweis: g.beschaedigt ? `Die neueste Fassung war beschädigt. Geladen wurde der Stand vom ${zeigeTag(i.welt.datum)}.` : null };
  }
  /**
   * Führt eine Berechnung aus, die viele Teile der Spielwelt ändert. Bricht sie mit einem Programmfehler ab, wäre die Welt nur halb geändert
   * und dürfte nie gespeichert werden. Dann gilt wieder der letzte gespeicherte Stand. Gewöhnliche Hinweise an den Nutzer ändern nichts und gehen nur weiter.
   */
  private async sicher<T>(f: () => T): Promise<T> {
    try { return f(); } catch (e) {
      if (!(e instanceof Error) || e.name === 'Error') throw e;
      const { platz } = this, datum = this.w?.datum; this.offen = 'nein'; this.neues = false; this.gesichert = null; this.w = this.p = null; let danach = 'Bitte öffne die Karriere neu.';
      try { await this.lade(platz); danach = 'Der letzte gespeicherte Stand ist wieder geladen.'; } catch { /* Dann bleibt keine Karriere geöffnet. */ }
      throw new Rechenfehler(`Beim Berechnen ist ein Fehler aufgetreten (${datum}). ${danach}`, { cause: e });
    }
  }
  async schliesse() { if (this.w) { this.offen = 'alles'; await this.sichereJetzt(); } this.w = this.p = null; }
  /** Nummern der eigenen Videos, die Beiträge dieser Karriere noch zeigen */
  async videos() { return { platz: this.platz, ids: (this.welt.medien?.beitraege ?? []).flatMap(b => b.video ? [b.video.id] : []) }; }
  async loesche(platz: string) { if (this.platz === platz) { this.w = this.p = null; this.offen = 'nein'; this.neues = false; } await this.ablage.loesche(platz); }
  /** Packt eine Karriere als Datei. Der Stand bekommt dabei eine Marke, an der ihn das andere Gerät erkennt. */
  async exportiere(platz: string, geraet = 'Gerät') {
    await this.sichereJetzt(); const g = await this.ablage.gepackt(platz), spiel = await this.ablage.spiel(platz, g.fassung); let m = await this.ablage.meta(platz);
    // Stände aus älteren Fassungen der App kennen ihre Kennung noch nicht, sie steht nur in der Spielwelt.
    if (!m!.abgleich) { const { welt } = await liesZeilen(entpackeZeilen(g.inhalt)); await this.ablage.setzeAbgleich(platz, () => ({ id: karriereVon(welt), marken: [], offen: true })); }
    // Ist die neueste Fassung beschädigt, enthält die Datei eine ältere und darf nicht als der jetzige Stand gelten.
    if (!g.beschaedigt) m = await this.ablage.markiere(platz);
    const taktiken = await this.liesBibliothek(), ort = PLAETZE.find(p => p.platz === platz)!, jetzt = new Date(), zwei = (n: number) => String(n).padStart(2, '0');
    const zeit = `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())} ${zwei(jetzt.getHours())}.${zwei(jetzt.getMinutes())}`, marke = g.beschaedigt ? null : m!.abgleich!.marken.at(-1)!;
    const kopf = (): Dateikopf => ({ abgleich: { id: m!.abgleich!.id, marken: m!.abgleich!.marken, offen: false }, name: m!.name, vereinName: m!.vereinName, farbe: m!.farbe, amt: m!.amt, modus: ort.modus, datum: m!.datum, saison: m!.saison, lage: m!.lage, zeit: jetzt.toISOString(), geraet, ...(spiel && { spiel }), ...((taktiken.eintraege.length || taktiken.formationen.length) && { taktiken }) });
    return { platz, marke, name: `${m!.vereinName.replace(/[\\/:*?"<>|]/g, ' ')}, ${ort.modus === 'trainer' ? 'Trainer' : MODUSNAME[ort.modus]} ${ort.nr}, ${m!.datum}, gesichert ${zeit}.karriere`, inhalt: g.beschaedigt ? g.inhalt : baueDatei(kopf(), g.inhalt) };
  }
  /** Der Nutzer hat diese Dateien abgelegt. */
  async merkeGesichert(l: { platz: string; marke: string | null }[]) { for (const { platz, marke } of l) { const m = await this.ablage.meta(platz); if (marke && m?.abgleich?.marken.includes(marke)) await this.ablage.setzeAbgleich(platz, a => a && { ...a, gesichert: { zeit: new Date().toISOString(), datum: m.datum, marke } }); } }

  private async oeffneDatei(datei: Blob | Uint8Array) {
    const { kopf, stand } = liesDatei(datei instanceof Uint8Array ? datei : new Uint8Array(await datei.arrayBuffer())); if (kopf) return { kopf, stand, unklar: false, inhalt: null };
    const inhalt = await this.lies(stand), w = inhalt.welt, { karriere, name, vereinName, farbe, amt, datum, saison, lage } = this.meta('', w);
    return { stand, unklar: true, inhalt, kopf: { abgleich: { id: karriere, marken: [], offen: true }, name, vereinName, farbe, amt, modus: w.start ?? w.modus, datum, saison, lage, zeit: '', geraet: '' } as Dateikopf };
  }
  private async lageVon(kopf: Dateikopf, unklar: boolean): Promise<Dateilage> {
    const alle = await this.ablage.uebersicht(), belegt = new Set(alle.map(m => m.platz)); let hier: Meta | null = null;
    for (let m of alle) {
      // Auch ein älterer Stand auf diesem Gerät soll erkannt werden, bevor eine Datei ein zweites Mal dieselbe Karriere anlegt.
      if (!m.abgleich && m.name === kopf.name && PLAETZE.find(p => p.platz === m.platz)?.modus === kopf.modus) try { const id = karriereVon((await liesZeilen(entpackeZeilen((await this.ablage.gepackt(m.platz)).inhalt))).welt); m = (await this.ablage.setzeAbgleich(m.platz, () => ({ id, marken: [], offen: true })))!; } catch { /* Ein beschädigter Stand bleibt, wie er ist. */ }
      if (m.abgleich?.id === kopf.abgleich.id) { hier = m; break; }
    }
    const { spiel: _, taktiken, ...rest } = kopf; return { kopf: rest, taktiken: ergaenzeAus(await this.liesBibliothek(), taktiken ?? leereBibliothek(), kopf.geraet), unklar, hier, stand: hier ? vergleiche(hier.abgleich!, kopf.abgleich) : 'neu', frei: PLAETZE.find(p => p.modus === kopf.modus && !belegt.has(p.platz))?.platz ?? null };
  }
  /** Beurteilt eine Datei, ohne etwas zu ändern. */
  async pruefeDatei(datei: Blob | Uint8Array): Promise<Dateilage> { await this.sichereJetzt(); const d = await this.oeffneDatei(datei); return this.lageVon(d.kopf, d.unklar); }
  /**
   * Übernimmt eine Datei. `laden`: als Karriere, die es hier noch nicht gibt. `ersetzen`: anstelle des hiesigen Stands, der als Sicherung bleibt.
   * `behalten`: Der hiesige Stand gilt und löst beim nächsten Sichern die Datei ab. `beide`: Die Datei wird zu einer eigenen, zweiten Karriere.
   */
  async uebernimm(datei: Blob | Uint8Array, wie: Uebernahme, platz?: string): Promise<string> {
    await this.sichereJetzt(); const d = await this.oeffneDatei(datei), { kopf } = d, l = await this.lageVon(kopf, d.unklar), hier = l.hier;
    if ((wie === 'ersetzen' || wie === 'behalten') && !hier) throw new Error('Diese Karriere gibt es auf diesem Gerät nicht mehr.');
    if (wie === 'laden' && hier) throw new Error('Diese Karriere gibt es auf diesem Gerät schon.');
    if (wie === 'behalten') { await this.ablage.setzeAbgleich(hier!.platz, a => a && { ...a, marken: vereine(a.marken, kopf.abgleich.marken), offen: true }); return hier!.platz; }
    const ziel = wie === 'ersetzen' ? hier!.platz : platz ?? l.frei; if (!ziel) throw new Error('In diesem Modus sind alle drei Plätze belegt.');
    if (wie !== 'ersetzen' && await this.ablage.meta(ziel)) throw new Error('Dieser Speicherplatz ist belegt.');
    // Erst wenn sich die Datei ganz öffnen ließ, ändert sich etwas auf dem Gerät.
    const { welt } = d.inhalt ?? await this.lies(d.stand), beginn = welt.start ?? welt.modus; if (!ziel.startsWith(`${beginn}-`)) throw new Error(`Diese Karriere gehört in den Modus ${MODUSNAME[beginn]}.`);
    if (this.platz === ziel) { this.w = this.p = null; this.offen = 'nein'; this.neues = false; }
    // Zurück auf einen älteren Stand ist selbst eine Änderung, sonst holte das andere Gerät den verworfenen wieder.
    const a = kopf.abgleich, abgleich: Abgleich = wie === 'beide' ? { id: neueMarke(), marken: [], offen: true } : { id: a.id, marken: vereine(a.marken, hier?.abgleich?.marken ?? []), offen: d.unklar || l.stand === 'aelter' };
    if (wie === 'ersetzen') await this.ablage.behalte(ziel);
    await this.ablage.lege(this.meta(ziel, welt), d.stand, { abgleich }); if (kopf.spiel) await this.ablage.speichereSpiel(ziel, kopf.spiel, false); return ziel;
  }
  /** Nimmt die gespeicherten Taktiken aus einer Datei auf. Eigene bleiben, wie sie sind. */
  async uebernimmTaktiken(datei: Blob | Uint8Array): Promise<Zuwachs> { const { kopf } = liesDatei(datei instanceof Uint8Array ? datei : new Uint8Array(await datei.arrayBuffer())); return this.aendereBibliothek(b => ergaenzeAus(b, kopf?.taktiken ?? leereBibliothek(), kopf?.geraet ?? 'Datei')); }
  /** Lädt eine Datei auf einen bestimmten freien Platz. Gibt es die Karriere schon, entsteht eine zweite. */
  async importiere(platz: string, b: Uint8Array) { await this.uebernimm(b, (await this.pruefeDatei(b)).hier ? 'beide' : 'laden', platz); }

  async zeige<K extends keyof Ansichten>(name: K, ...a: Parameters<Ansichten[K]> extends [any, ...infer R] ? R : never): Promise<ReturnType<Ansichten[K]>> { const w = name === 'taktik' ? this.feld : this.welt; const f = () => (ansichten[name] as any)(w, ...a);
    // Die Ansicht des Nationalteams mischt zwei Spielwelten, dort gilt der Zwischenspeicher nicht.
    return name === 'nationalteam' ? f() : mitKaderspeicher(f); }
  async gelesen(id?: number) { for (const n of this.welt.post) if (id === undefined || n.id === id) n.gelesen = true; await this.sichere('alles', false); }
  async weiter(ziel: Ziel) { if (this.p) throw new Error('Zuerst das laufende Spiel beenden.'); const h = await this.sicher(() => weiter(this.welt, ziel)); await this.sichere(); return h; }

  /**
   * Rechnet eine Etappe auf dem Weg zum Tag `bis`. Die Oberfläche ruft sie auf, bis `halt` gesetzt ist, und beendet eine vom Nutzer abgebrochene Simulation mit `simulationEnde`.
   * Am Zieltag ist es Morgen: Ein eigenes Spiel an diesem Tag ist noch nicht gespielt. `spiele`: eigene Spiele unterwegs berechnen statt davor anzuhalten. `nachrichten`: bei wichtigen Nachrichten anhalten.
   * Verliert oder wechselt der Nutzer sein Amt, hält die Simulation immer an.
   */
  async simuliere(bis: string, o: { spiele: boolean; nachrichten: boolean; /** So viele Tage rechnet eine Etappe höchstens. Ohne Angabe entscheidet nur die Zeit. */ tage?: number }): Promise<Etappe> {
    const w = this.ohneSpiel(); if (!/^\d{4}-\d\d-\d\d$/.test(bis) || bis > plusTage(w.datum, WEITESTER)) throw new Error('So weit lässt sich nicht vorausrechnen.');
    const e: Etappe = { datum: w.datum, halt: null, spiele: [], post: [] }, beginn = Date.now(), amt = () => `${w.verein}/${w.nationaltrainer?.land ?? ''}/${aktuell(w)}`, vorher = amt();
    this.gesichert ??= w.datum; const stopp = o.tage ? plusTage(w.datum, o.tage) : bis;
    await this.sicher(() => mitKaderspeicher(() => { while (!e.halt) {
        if (w.datum >= bis) { e.halt = 'ziel'; break; } const neu = w.zaehler, heute = eigenesSpielHeute(w) ?? eigenesLaenderspiel(w), jung = heute ? null : betreutesSpielHeute(w);
        if (heute || jung) { if (!o.spiele) { e.halt = 'spiel'; break; } this.rechneSpiel(); e.spiele.push(heute ? spielZeile(w, heute) : jugendZeile(w, jung!)); }
        if (amt() === vorher) weiter(w, 'tag');
        const post = w.post.filter(n => n.id >= neu && n.wichtig).reverse(); if (amt() !== vorher) e.halt = 'amt'; else if (o.nachrichten && post.length) e.halt = 'nachricht';
        if (e.halt) e.post = post.map(n => ({ id: n.id, von: n.von ?? 'Geschäftsstelle', titel: n.titel, text: n.text }));
        if (w.datum >= stopp || Date.now() - beginn > ETAPPE) break;
      } }));
    // Am Zieltag ist das Ziel erreicht, auch wenn die Zeit der Etappe gerade ablief.
    if (!e.halt && w.datum >= bis) e.halt = 'ziel';
    e.datum = w.datum; if (e.halt) await this.simulationEnde(); else if (tageZwischen(this.gesichert!, w.datum) >= SICHERN) { await this.sichere(); this.gesichert = w.datum; }
    return e;
  }
  private gesichert: string | null = null;
  /** Speichert den Stand einer beendeten oder angehaltenen Simulation. */
  async simulationEnde() { this.gesichert = null; this.offen = 'alles'; this.neues = true; await this.sichereJetzt(); }

  private chef() { const w = this.welt; if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); if (this.p) throw new Error('Zuerst das laufende Spiel beenden.'); if (w.modus !== 'sportdirektor') throw new Error('Das entscheidet die Vereinsführung.'); if (gesperrt(w)) throw new Error(`Du bist bis zum ${zeigeTag(w.privat!.sperre!.bis)} gesperrt. So lange ruht dein Amt.`); return w; }
  private haendler() { const w = this.chef(); if (w.fuehrung?.delegiert) throw new Error('Transfers und Verträge führt zurzeit dein Sportdirektor.'); return w; }
  async angebotVerein(id: string, betrag: number, leihe = false, weiter = 0) { const r = bieteVerein(this.haendler(), id, betrag, leihe, weiter); await this.sichere(); return r; }
  async angebotSpieler(id: string, a: Vertragsangebot) { const r = bieteSpieler(this.haendler(), id, a); await this.sichere(); return r; }
  async angebotBeantworten(id: number, wie: 'annehmen' | 'ablehnen' | number, weiter?: number) { const r = beantworte(this.haendler(), id, wie, weiter); await this.sichere(); return r; }
  async transferliste(id: string, an: boolean) { const s = this.haendler().spieler[id]; if (s?.verein !== this.welt.verein || s.leiheVon) throw new Error('Dieser Spieler lässt sich nicht anbieten.'); if (binIch(this.welt, id)) throw new Error('Das bist du selbst.'); s.liste = an; await this.sichere(); }
  async vertragAufloesen(id: string) { loeseAuf(this.haendler(), id); await this.sichere(); }
  private bestimmt() { const w = this.welt; if (unterChef(w) && !w.interim) throw new Error('Das entscheidet der Cheftrainer.'); }
  /** Als Co-Trainer oder Jugendtrainer: ein Talent für die Profis vorschlagen */
  async empfehle(id: string, verein?: string) { const r = empfehle(this.ohneSpiel(), id, verein); await this.sichere(); return r; }
  async schwerpunkt(s: Schwerpunkt) { setzeSchwerpunkt(this.ohneSpiel(), s); await this.sichere(); }
  async foerdere(id: string, bereich: Bereich | null) { foerdere(this.ohneSpiel(), id, bereich); await this.sichere(); }
  async schlageVor(art: Vorschlag['art'], wert: string) { const r = schlageVor(this.ohneSpiel(), art, wert); await this.sichere(); return r; }
  async betreue(team: 'U19' | 'U17') { betreue(this.ohneSpiel(), team); await this.sichere(); }
  /** Zwischen erster und zweiter Mannschaft darf in beiden Modi jederzeit gewechselt werden. */
  async verschiebe(id: string) { this.bestimmt(); if (this.p) throw new Error('Zuerst das laufende Spiel beenden.'); const s = this.welt.spieler[id], g = verschiebeGrund(this.welt, s); if (g) throw new Error(g); verschiebe(this.welt, s); await this.sichere(); }
  /** Zwischen Jugend und Profis wechselt ein Talent jederzeit ohne Transfer, in beiden Modi. */
  async jugendHoch(id: string, verein?: string) { this.bestimmt(); const s = ziehHoch(this.ohneSpiel(), id, verein); await this.sichere(); return s.id; }
  async jugendRunter(id: string) { this.bestimmt(); schickRunter(this.ohneSpiel(), id); await this.sichere(); }
  async jugendTeam(id: string) { if (!istJugendtrainer(this.welt)) this.bestimmt(); wechsleTeam(this.ohneSpiel(), id); await this.sichere(); }
  async wunsch(id: string, an: boolean) {
    const w = this.welt; if (!istCheftrainer(w)) throw new Error('Wunschspieler nennt der Cheftrainer.'); w.wuensche = w.wuensche.filter(i => i !== id && w.spieler[i]);
    if (an) { if (w.wuensche.length >= MAX_WUENSCHE) throw new Error(`Du kannst höchstens ${MAX_WUENSCHE} Wunschspieler nennen.`); if (w.spieler[id]?.verein === w.verein) throw new Error('Dieser Spieler ist schon im Verein.'); w.wuensche.push(id); } await this.sichere();
  }
  private ohneSpiel() { if (this.p) throw new Error('Zuerst das laufende Spiel beenden.'); return this.welt; }
  async jobAnnehmen(id: number) { nimmAn(this.ohneSpiel(), id); holeMitspieler(this.welt); uebernimmVerein(this.welt); ergaenzeScouting(this.welt); await this.sichere(); }
  async besitzKauf(id: string, anteil: number, kredit: boolean) { kaufe(this.ohneSpiel(), id, anteil, kredit); await this.sichere(); }
  async besitzGruendung(id: string, n: Neugruendung) { gruende(this.ohneSpiel(), id, n); await this.sichere(); }
  async besitzEinlage(betrag: number, topf: 'konto' | 'ruecklage' | 'schulden') { legeEin(this.chef(), betrag, topf); await this.sichere(); }
  async besitzEntnahme(betrag: number, kredit: boolean) { entnimm(this.chef(), betrag, kredit); await this.sichere(); }
  async besitzGeldgeber(nr: number, an: 'verein' | 'ich') { nimmGeldgeber(this.chef(), nr, an); await this.sichere(); }
  async besitzAufstocken(name: string, punkte: number) { stockeAuf(this.chef(), name, punkte); await this.sichere(); }
  async besitzBoerse(streu: number, an: 'verein' | 'ich') { geheAnDieBoerse(this.chef(), streu, an); await this.sichere(); }
  async besitzHandel(punkte: number) { handleAktien(this.chef(), punkte); await this.sichere(); }
  async besitzZiel(art: import('./kern/typen.ts').Langziel) { setzeLangziel(this.chef(), art); await this.sichere(); }
  async besitzSaniert() { beendeSanierung(this.chef()); await this.sichere(); }
  async besitzSuche(an: boolean) { sucheKaeufer(this.chef(), an); await this.sichere(); }
  async besitzAngebot(id: number, ja: boolean) { const w = this.chef(); if (ja) nimmAnteilsangebot(w, id); else lehneAnteilsangebotAb(w, id); await this.sichere(); }
  async jobAblehnen(id: number) { lehneAb(this.welt, id); await this.sichere(); }
  async bewerbe(verein: string) { bewirb(this.welt, verein); await this.sichere(); }
  async verbandBewerben(land: string) { bewirbVerband(this.ohneSpiel(), land); await this.sichere(); }
  async verbandAnnehmen(id: number) { uebernimmLand(this.ohneSpiel(), id); await this.sichere(); }
  async verbandAblehnen(id: number) { lehneVerbandAb(this.welt, id); await this.sichere(); }
  async nominiere(raus: string, rein: string) { tauscheNominierten(this.ohneSpiel(), raus, rein); await this.sichere(); }
  async ruecktritt() { const w = this.ohneSpiel(); if (w.nationaltrainer) tritAlsNationaltrainerZurueck(w); else tritZurueck(w); await this.sichere(); }
  async berater(b: Partial<NonNullable<Welt['berater']>>) { Object.assign(this.welt.berater!, b); await this.sichere(); }
  /* Karriere als Fußballer */
  async ichTraining(ziel: Trainingsziel, last: Belastung) { setzeTraining(this.ohneSpiel(), ziel, last); await this.sichere(); }
  async ichSprich(t: Gespraechsthema) { const w = this.ohneSpiel(), r = mitKaderspeicher(() => sprich(w, t)); await this.sichere(); return r; }
  async ichNimmAn(id: number) { const w = this.ohneSpiel(), r = mitKaderspeicher(() => nimmAngebotAn(w, id)); await this.sichere(); return r; }
  async ichLehneAb(id: number) { lehneAngebotAb(this.ohneSpiel(), id); await this.sichere(); }
  async ichVerhandle(id: number) { const r = verhandle(this.ohneSpiel(), id); await this.sichere(); return r; }
  async ichVerhalten(a: Anweisung | null) { setzeVerhalten(this.ohneSpiel(), a); await this.sichere(); }
  async ichEnde(an: boolean) { kuendigeEndeAn(this.ohneSpiel(), an); await this.sichere(); }
  /** Eigene Spielweise während des Spiels. Sie gilt auch für die nächsten Spiele. */
  async liveVerhalten(a: Anweisung | null, ab = 0) {
    const w = this.welt, p = this.partie, i = p.teams.findIndex(t => t.verein === w.verein) as 0 | 1, id = w.ich?.id; if (!id || !istSpieler(w) || this.arena !== w || i as number < 0) throw new Error('In diesem Spiel stehst du nicht im Kader.');
    setzeVerhalten(w, a); const n = { ...p.teams[i].anweisungen }; delete n[id]; if (a) n[id] = a; aendereTaktik(w, p, i, { anweisungen: n }); await this.sichere(); return spielbild(w, p, ab);
  }
  private scouts() { const w = this.welt; if (istSpieler(w)) throw new Error('Um das Scouting kümmert sich der Verein.'); return w; }
  async scoutauftrag(scout: number, b: Bestellung | null) { this.scouts(); if (b) beauftrage(this.welt, scout, b); else brichAb(this.welt, scout); await this.sichere(); }
  async beobachte(id: string, an: boolean) { beobachte(this.scouts(), id, an); await this.sichere(); }
  async spielbesuch(verein: string | null) { plane(this.scouts(), verein); await this.sichere(); }
  private personal() { const w = this.ohneSpiel(); if (w.modus !== 'sportdirektor') throw new Error('Über das Personal entscheidet der Sportdirektor.'); return w; }
  async scoutEinstellen(id: number) { stelleEin(this.personal(), id); await this.sichere(); }
  async scoutEntlassen(id: number) { entlasse(this.personal(), id); await this.sichere(); }
  async besetzeRolle(r: Rolle, nr: number) { besetzeRolle(this.ohneSpiel(), r, nr); await this.sichere(); }
  async trainerEntlassen() { entlasseTrainer(this.chef()); await this.sichere(); }
  async trainerVerpflichten(name: string) { verpflichteTrainer(this.chef(), name); await this.sichere(); }
  async bewerbeIntern(a: Amt) { bewirbIntern(this.ohneSpiel(), a); await this.sichere(); }
  async strategie(s: Strategie) { setzeStrategie(this.ohneSpiel(), s); await this.sichere(); }
  async delegiere(an: boolean) { delegiere(this.ohneSpiel(), an); await this.sichere(); }
  async gehaltsrahmen(hoch: boolean) { aendereRahmen(this.ohneSpiel(), hoch); await this.sichere(); }
  async anspruch(a: -1 | 0 | 1) { setzeAnspruch(this.ohneSpiel(), a); await this.sichere(); }
  async sponsor(nr: number) { unterschreibeSponsor(this.ohneSpiel(), nr); await this.sichere(); }
  async investor() { holeInvestor(this.ohneSpiel()); await this.sichere(); }
  async freigabe(id: number, ja: boolean) { const t = entscheideFreigabe(this.ohneSpiel(), id, ja); await this.sichere(); return t; }
  private bauherr() { const w = this.ohneSpiel(); if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); return w; }
  async baue(p: Plan, kredit = false) { const w = this.bauherr(); baue(w, w.vereine[w.verein], p, kredit && w.modus === 'sportdirektor'); medienthema(w, 'ausbau', { x: p.art === 'stadion' ? 'Der Stadionausbau' : `Der Ausbau (${ANLAGEN[p.art].name})` }); await this.sichere(); }
  async eintritt(preis: number) { const w = this.chef(); if (!PREISE.includes(preis)) throw new Error('Diesen Preis gibt es nicht.'); const f = w.vereine[w.verein].finanzen!, alt = f.preis; f.preis = preis; if (preis !== alt) medienthema(w, preis > alt ? 'preis' : 'preisrunter'); await this.sichere(); }
  async fans(was: Fanschritt) { const t = fanschritt(this.ohneSpiel(), was); await this.sichere(); return t; }
  async umschichten(betrag: number) { const w = this.chef(); schichteUm(w.vereine[w.verein], betrag); await this.sichere(); }
  async tilge(betrag: number) { const w = this.chef(); tilge(w.vereine[w.verein], betrag); await this.sichere(); }
  async medienantwort(id: number, nr: number) { const t = beantworteFrage(this.ohneSpiel(), id, nr); await this.sichere(); return t; }
  async haltePresse() { const id = haltePresse(this.ohneSpiel()); await this.sichere(); return id; }
  /** Antwort auf die nächste offene Frage in einer Talkshow oder Pressekonferenz */
  async sendungsantwort(id: number, nr: number) { const w = this.ohneSpiel(); mitKaderspeicher(() => (w.medien?.shows?.presse.some(p => p.id === id) ? antwortePresse : antworteShow)(w, id, nr)); await this.sichere(); }
  async einladung(was: string) { beantworteEinladung(this.ohneSpiel(), was); await this.sichere(); }
  async showanfrage(show: Parameters<typeof frageAn>[1]) { const t = frageAn(this.ohneSpiel(), show); await this.sichere(); return t; }
  async veroeffentliche(o: Parameters<typeof veroeffentliche>[1]) { const t = veroeffentliche(this.ohneSpiel(), o); await this.sichere(); return t; }
  /** Alles, was der Nutzer in den drei Netzwerken tut */
  async netz(a: Aktion) { const t = handle(this.ohneSpiel(), a); await this.sichere(); return t; }
  /** Schreiben und antworten im Messenger Flüsterpost */
  async messenger(a: Messengeraktion) { mitKaderspeicher(() => messenger(this.ohneSpiel(), a)); await this.sichere(); }
  /** Wett-App: Schein abgeben oder vorzeitig auszahlen lassen */
  async wette(a: Abgabe) { const w = this.ohneSpiel(), id = mitKaderspeicher(() => gibAb(w, a)); await this.sichere(); return id; }
  async wetteAuszahlen(id: number) { const w = this.ohneSpiel(), n = mitKaderspeicher(() => zahleAus(w, id)); await this.sichere(); return n; }
  async spiellimit(n: number | null) { setzeLimit(this.ohneSpiel(), n); await this.sichere(); }
  /** Casino: ein Zug in einem Casinospiel */
  async casino(z: Zug) { const r = casinozug(this.ohneSpiel(), z); await this.sichere(); return r; }
  async antworte(id: number, nr: number) { const t = beantwortePost(this.welt, id, nr); await this.sichere(); return t; }

  /** Als Nationaltrainer arbeitet die Aufstellung in der kleinen Welt des Turniers. Die Taktik selbst liegt im Spielstand. */
  private get feld(): Welt { const w = this.welt; if (istJugendtrainer(w)) { if (!w.jugend?.verein) throw new Error('Zu diesem Verein gibt es keine Jugendmannschaften.'); const heute = betreutesSpielHeute(w); return jugendwelt(w, arbeitVon(w).team, heute?.liga === YL ? heute : undefined); } if (w.verein || !w.nationaltrainer) return w; const k = teamwelt(w); if (!k) throw new Error('Zurzeit steht kein Turnier an.'); return k; }
  private eigeneTaktik(w = this.feld) { if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); if (!coacht(w)) throw new Error('Die Aufstellung bestimmt der Trainer.'); return w.vereine[w.verein]; }
  async setzeEin(ziel: { ort: 'elf' | 'bank'; nr: number }, id: string) { const w = this.feld; setzeEin(w, this.eigeneTaktik(w), ziel, id); await this.sichere(); }
  async besteElf() { const w = this.feld, v = this.eigeneTaktik(w); Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation)); await this.sichere(); }
  async taktik(n: Partial<Pick<Taktik, 'formation' | 'ausrichtung' | 'pressing' | 'stil' | 'vorgaben' | 'plan' | 'schuetzen'>>) {
    const w = this.feld, v = this.eigeneTaktik(w), t = v.taktik; if (n.formation) wechsleFormation(w, v, n.formation);
    if (n.stil) setzeIdee(t, n.stil); if (n.vorgaben) setzeVorgaben(t, n.vorgaben);
    if (n.ausrichtung !== undefined) t.ausrichtung = n.ausrichtung; if (n.pressing !== undefined) t.pressing = n.pressing;
    if (n.plan) { for (const x of Object.values(n.plan)) if (x && !TAKTIKEN[x]) throw new Error('Unbekannte Spielidee.'); t.plan = n.plan; if (!n.plan.fuehrung && !n.plan.rueckstand) delete t.plan; }
    if (n.schuetzen) { const da = kader(w, v.id); for (const x of Object.values(n.schuetzen)) if (x && !da.some(s => s.id === x)) throw new Error('Dieser Spieler gehört nicht zum Kader.'); t.schuetzen = n.schuetzen; } await this.sichere();
  }
  /** Rolle eines Spielers festlegen. `null` überlässt sie der Spielidee. */
  async rolle(id: string, rolle: string | null) { const t = this.eigeneTaktik().taktik; if (rolle && !SPIELERROLLEN[rolle]) throw new Error('Diese Rolle gibt es nicht.'); t.rollen = { ...t.rollen }; if (rolle) t.rollen[id] = rolle; else delete t.rollen[id]; await this.sichere(); }
  /** Der Co-Trainer gibt jedem in der Startelf die Rolle, die ihm am besten liegt. `false` nimmt alle Rollen zurück. */
  async rollenVorschlag(an: boolean) { const w = this.feld, t = this.eigeneTaktik(w).taktik; t.rollen = an ? Object.fromEntries(t.elf.flatMap((id, i) => { const s = id ? w.spieler[id] : null, r = s && besteRolle(s, FORMATIONEN[t.formation][i].pos, stilId(s)); return r ? [[id!, r]] : []; })) : {}; await this.sichere(); }
  async anweisung(id: string, a: Anweisung | null) { const t = this.eigeneTaktik().taktik; if (a) t.anweisungen[id] = a; else delete t.anweisungen[id]; await this.sichere(); }

  /* Die Taktikbibliothek gehört keiner Karriere. Sie liegt neben den Spielständen auf dem Gerät und wird sofort gesichert. */
  private async liesBibliothek() { return await this.ablage.sammlung<Bibliothek>('taktiken') ?? leereBibliothek(); }
  private async aendereBibliothek<T>(f: (b: Bibliothek) => T): Promise<T> { const b = await this.liesBibliothek(), r = f(b); await this.ablage.setzeSammlung('taktiken', b); return r; }
  /** Alle gespeicherten Taktiken und welche davon gerade gespielt wird, im laufenden Spiel nach dem Stand auf dem Platz */
  async bibliothek() {
    const b = await this.liesBibliothek(), p = this.p; if (p) { const t = p.teams[this.seite()]; return { ...b, jetzt: gespielt(b, t, t.vorgaben, Array.from({ length: 11 }, (_, i) => t.elf.find(m => m.platz === i)?.id), t.rollen) }; }
    const w = this.feld, t = w.vereine[w.verein]?.taktik; return { ...b, jetzt: t ? gespielt(b, t, vorgabenVon(t), t.elf, t.rollen ?? {}) : null };
  }
  async taktikMerken(z: Merkziel) { const w = this.feld, t = this.eigeneTaktik(w).taktik; return this.aendereBibliothek(b => merke(b, w, t, z)); }
  /** Übernimmt eine gespeicherte Taktik und nennt Spieler der gespeicherten Startelf, die heute fehlen. */
  async taktikAnwenden(eintrag: number, nr: number) { const x = findeVariante(await this.liesBibliothek(), eintrag, nr), w = this.feld, fehlt = wendeAn(w, this.eigeneTaktik(w), x); await this.sichere(); return fehlt; }
  async taktikUmbenennen(eintrag: number, name: string, nr?: number) { await this.aendereBibliothek(b => benenneUm(b, eintrag, name, nr)); }
  async taktikLoeschen(eintrag: number, nr?: number) { await this.aendereBibliothek(b => entferne(b, eintrag, nr)); }
  async formationMerken(f: string, statt?: string) { await this.aendereBibliothek(b => merkeFormation(b, f, statt)); }
  async formationLoeschen(f: string) { await this.aendereBibliothek(b => vergissFormation(b, f)); }

  /** Startet das heutige eigene Spiel. Fehlende Spieler werden vorher ersetzt. */
  async liveStart(id?: string): Promise<Spielbild> {
    if (this.p) return spielbild(this.arena, this.p);
    // Ohne Kennung beginnt das eigene Spiel, mit Kennung ein Spiel der U19 oder U17.
    const j = id ? jugendspieleHeute(this.welt).find(s => s.id === id) : betreutesSpielHeute(this.welt); if (id && !j) throw new Error('Dieses Jugendspiel ist heute nicht mehr offen.');
    if (j) { this.a = null; const klein = this.jugendarena(j); vorJugendspiel(klein); this.p = neuePartie(klein, klein.spiele[0]); await this.sichere(); return spielbild(klein, this.p); }
    const w = this.arena;
    const s = eigenesSpielHeute(w) ?? eigenesLaenderspiel(this.welt); if (!s) throw new Error('Heute ist kein Spiel.');
    vorDemSpiel(w, s); this.p = neuePartie(w, s); await this.sichere(); return spielbild(w, this.p);
  }
  async liveSchritt(n = 1, ab = 0): Promise<Spielbild> {
    const p = this.partie, w = this.arena; for (let i = 0; i < n && schritt(w, p); i++) if (p.pause) break;
    if (p.pause || p.fertig || p.schritt % 30 === 0) await this.sichere('spiel'); return spielbild(w, p, ab);
  }
  /**
   * Rechnet bis zur nächsten Szene ab der Wichtigkeit `ab` (siehe `gewicht`) und liefert die Bilder dazu: zuerst den Stand vor der Szene,
   * dann den Spielzug davor und die Szene selbst. Alles dazwischen läuft nur auf der Uhr weiter.
   */
  async liveSzene(ab: number, anzahl = 0, selbst = false): Promise<Spielbild[]> {
    let p = this.partie, warten: Auftrag | null = null; const w = this.arena, mein = this.seite(), nur = istSpieler(this.welt) ? this.welt.ich?.id : undefined; if (istSpieler(this.welt) && w !== this.welt) selbst = false; /* Als Fußballer spielt man nur die eigenen Szenen. */ let l: Spielbild[] = [], uebersprungen = 0, wichtig = false; const start = p.schritt;
    do {
      // Bringt der Schritt eine eigene Chance, geht das Spiel auf den Stand davor zurück und wartet auf das Ergebnis der gespielten Szene.
      const vorher = selbst && moeglich(p, mein) && (!nur || p.teams[mein].elf.some(m => m.id === nur)) ? JSON.stringify(p) : null, konter = p.konter; schritt(w, p);
      if (vorher && (warten = auftragAus(p, mein, konter, p.teams[mein].elf.find(m => FORMATIONEN[p.teams[mein].formation][m.platz].pos === 'TW')?.id, nur))) { p = this.p = JSON.parse(vorher) as Partie; warten.saat = p.zufall; const b = { ...spielbild(w, p, anzahl), gewicht: 4 as const, chance: chancenbild(w, p, warten, mein) }; if (l.length) l[l.length - 1] = b; else l.push({ ...b, raffer: true }); wichtig = true; break; }
      const b = spielbild(w, p, anzahl); wichtig = b.gewicht >= ab; l.push(b); if (l.length > 3) { l.shift(); uebersprungen++; }
    } while (!wichtig && !p.pause && !p.fertig);
    if (!wichtig) l = [{ ...l.at(-1)!, raffer: true }]; else if (l.length === 3) l[0] = { ...l[0], raffer: uebersprungen > 0 || ab > 0 };
    const alle = l.at(-1)!.ereignisse; let n = anzahl; l = l.map(b => { const e = alle.slice(n - anzahl, b.anzahl - anzahl); n = b.anzahl; return { ...b, ereignisse: e }; });
    if (p.pause || p.fertig || Math.floor(start / 30) !== Math.floor(p.schritt / 30)) await this.sichere('spiel'); return l;
  }
  /** Setzt das Spiel nach einer selbst gespielten Chance fort. Ohne Ergebnis entscheidet die Berechnung. */
  async liveChance(ergebnis: Chancenergebnis | null, ab = 0): Promise<Spielbild> {
    const p = this.partie, w = this.arena; if (!moeglich(p, this.seite())) throw new Error('Diese Chance ist schon vorbei.'); if (ergebnis) p.fest = ergebnis; schritt(w, p); await this.sichere('spiel'); return { ...spielbild(w, p, ab), raffer: true };
  }
  private seite(): 0 | 1 { const s = this.arena.spiele.find(x => x.id === this.partie.id)!; return s.h === this.arena.verein ? 0 : 1; }
  /** Analyse vor dem nächsten Spiel, bei schon geladenem Spiel mit der Taktik von dort */
  async vorbericht(): Promise<Vorbericht> {
    if (this.jugendspiel) throw new Error('Für Jugendspiele gibt es keine Analyse.');
    const w = this.arena, s = eigenesSpielHeute(w) ?? eigenesLaenderspiel(this.welt) ?? naechstesSpiel(w); if (!s) throw new Error('Zurzeit steht kein Spiel an.'); return vorbericht(w, s, this.p);
  }
  /** Eine Szene zum erneuten Ansehen, aus dem laufenden Spiel oder mit Kennung aus einem früheren */
  async wiederholung(id: string | null, nr: number): Promise<Szenenfilm> {
    if (id === null) { const w = this.arena, p = this.partie; return szenenfilm(w, w.spiele.find(s => s.id === p.id)!, p.szenen ?? { auf: [], liste: [] }, nr); }
    const s = this.welt.spiele.find(x => x.id === id); if (!s?.szenen) throw new Error('Diese Szene gibt es nicht mehr.'); return szenenfilm(this.welt, s, s.szenen, nr);
  }
  /** Analyse des laufenden Spiels bis zu diesem Augenblick */
  async liveAnalyse() { return liveanalyse(this.arena, this.partie); }
  /** Als Co-Trainer ist jeder Eingriff nur ein Rat. Lehnt der Cheftrainer ab, erscheint seine Antwort. */
  private async frage(was: Parameters<typeof rate>[3]) { const w = this.arena; if (!istCoTrainer(w) || w.interim) return; const r = rate(w, this.partie, this.partie.teams[0].verein === w.verein ? 0 : 1, was); if (!r.ja) { await this.sichere('spiel'); throw new Error(r.text); } }
  private meins() { const w = this.arena; if (!coacht(w) && !istCoTrainer(w)) throw new Error('Während des Spiels entscheidet der Trainer.'); return this.partie.teams[0].verein === w.verein ? 0 : 1; }
  async liveWechsel(raus: string, rein: string, ab = 0) { await this.frage({ raus, rein }); wechsle(this.arena, this.partie, this.meins(), raus, rein); await this.sichere('spiel'); return spielbild(this.arena, this.partie, ab); }
  async liveTaktik(n: Parameters<typeof aendereTaktik>[3], ab = 0) {
    if (n.formation && !FORMATIONEN[n.formation]) throw new Error('Unbekannte Formation.'); await this.frage(n);
    aendereTaktik(this.arena, this.partie, this.meins(), n); await this.sichere('spiel'); return spielbild(this.arena, this.partie, ab);
  }
  /** Ansprache an die Mannschaft oder an einen Spieler, vor dem Anpfiff oder in der Halbzeitpause */
  async liveAnsprache(ton: Ton, wer: string | null, ab = 0) { halteAnsprache(this.arena, this.partie, ton, wer ?? undefined); await this.sichere('spiel'); return spielbild(this.arena, this.partie, ab); }
  async reha(id: string, plan: Rehaplan) { setzeReha(this.ohneSpiel(), id, plan); await this.sichere(); }
  async spezialist(id: string) { holeSpezialist(this.ohneSpiel(), id); await this.sichere(); }
  async zurueckholen(id: string) { holeZurueck(this.ohneSpiel(), id); await this.sichere(); }
  async schonen(id: string, an: boolean) { schone(this.ohneSpiel(), id, an); await this.sichere(); }
  async kapitaen(id: string) { setzeKapitaen(this.ohneSpiel(), id); await this.sichere(); }
  /** Wechselt im laufenden Spiel auf eine gespeicherte Taktik. Als Co-Trainer zählt das als ein Rat. */
  async liveGespeichert(eintrag: number, nr: number, ab = 0) {
    const x = findeVariante(await this.liesBibliothek(), eintrag, nr), i = this.meins(); await this.frage(alsEingriff(this.partie.teams[i], x));
    wendeLiveAn(this.arena, this.partie, i, x); await this.sichere('spiel'); return spielbild(this.arena, this.partie, ab);
  }
  /** Wertet das beendete Spiel und rechnet die übrigen Partien des Tages. */
  async liveAbschluss() { const id = await this.sicher(() => this.werte()); await this.sichere(); return id; }
  private werte() { const w = this.welt, p = this.partie, j = this.jugendspiel; if (j) { werteJugendspiel(w, j, p); this.p = this.a = null; return j.id; } const l = eigenesLaenderspiel(w); if (l) { schliesseLaenderspielAb(w, l, this.arena, p); this.p = this.a = null; return l.id; } const s = w.spiele.find(x => x.id === p.id)!; uebernimm(w, s, p); this.p = null; spieleDesTages(w); return s.id; }
  async sofort() { const id = await this.sicher(() => this.rechneSpiel()); await this.sichere(); return id; }
  /** Berechnet das heutige oder schon laufende eigene Spiel bis zum Ende, ohne zu speichern. */
  private rechneSpiel() { return mitKaderspeicher(() => this.rechne()); }
  private rechne() {
    const w = this.welt, a = this.arena; if (this.p) { while (schritt(a, this.p)); return this.werte(); }
    const l = eigenesLaenderspiel(w); if (l) { vorDemSpiel(a, l); this.p = berechneKomplett(a, l); return this.werte(); }
    const j = betreutesSpielHeute(w); if (j) { this.a = null; this.p = berechneJugendspiel(this.jugendarena(j)); return this.werte(); }
    const s = eigenesSpielHeute(w); if (!s) throw new Error('Heute ist kein Spiel.');
    vorDemSpiel(w, s); uebernimm(w, s, berechneKomplett(w, s)); spieleDesTages(w); return s.id;
  }
}
