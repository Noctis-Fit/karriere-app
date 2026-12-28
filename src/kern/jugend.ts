/**
 * U19 und U17. Nur der Nachwuchs des eigenen Vereins wird vollständig gespeichert. Alle anderen Jugendspieler entstehen bei Bedarf
 * aus festen Startwerten und sind deshalb bei jedem Ansehen dieselben. Echte Spieler stehen mit wenigen Angaben im Spielstand.
 */
import { besteElf, einsatzbereit, kader, mitKaderspeicher, wechsleImSpeicher } from './aufstellung.ts';
import { saisoneintraege } from './saisonwerte.ts';
import { alter, plusTage } from './datum.ts';
import { entwickle } from './entwicklung.ts';
import { stufe } from './finanzen.ts';
import { formVon, REGIONAL, type Jugendalter } from './jugendformen.ts';
import { eigeneJugendspiele, stand, toreAus, YL, type Jugendspiel } from './jugendliga.ts';
import { ueblichesGehalt, vereinbarung } from './markt.ts';
import { GAST } from './pokal.ts';
import { saisonEnde } from './regeln.ts';
import { einfluss } from './stab.ts';
import { staerke } from './staerke.ts';
import type { Jugendliga, Jugendspieler, Pos, Spieler, Startdaten, Welt } from './typen.ts';
import { attributeFuer, leereStatistik, nachricht, schaetzePotenzial, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';
import { vermittler } from './u21.ts';
import { partner } from './zweite.ts';
import { verstaerkung } from './youthleague.ts';
import { vergiss } from './taktiken.ts';
import { istJugendtrainer, unterChef } from './trainerteam.ts';
import { trainingserholung } from './trainerarbeit.ts';

export type { Jugendalter };
export const JAHRGANG = 11, GROESSTE_JUGEND = 30;
/** Zwei aufeinanderfolgende Jahrgänge ergeben zusammen eine vollständige Mannschaft. */
const VORLAGE: Pos[][] = [['TW', 'IV', 'IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LA', 'RA', 'ST'], ['TW', 'IV', 'IV', 'RV', 'LV', 'ZM', 'ZM', 'DM', 'RA', 'LA', 'ST']];
export const jahr = (s: { geb: string }) => +s.geb.slice(0, 4);
/** Jüngster und ältester Jahrgang: U17 spielt mit 15 und 16, U19 mit 17 und 18 Jahren (am Saisonstart). */
export const teamFuer = (saison: number, geburtsjahr: number): Jugendalter | null => geburtsjahr >= saison - 16 ? 'U17' : geburtsjahr >= saison - 18 ? 'U19' : null;
const jahrgaenge = (saison: number, a: Jugendalter) => a === 'U17' ? [saison - 16, saison - 15] : [saison - 18, saison - 17];
/** Die Nachwuchsabteilung gehört zum Hauptverein, auch wenn der Nutzer nur die zweite Mannschaft führt. */
export const jugendverein = (w: Welt, id = w.verein) => w.vereine[id]?.hauptverein ?? id;
const landVon = (w: Welt, id: string) => { const v = w.vereine[id]; return v.land ?? w.ligen.find(l => l.id === v.liga)!.land; };

export interface Talent { schluessel: string; name: string; nat: string; geb: string; /** Nur der Jahrgang ist bekannt */ etwa?: boolean; pos: Pos; st: number; pot: number; echt: boolean; saat: number }
const akademie = (w: Welt, id: string) => stufe(w, id, 'jugend') + einfluss(w, id, 'jugendleiter') + (id === w.verein ? einfluss(w, id, 'sportvorstand') * 0.5 + (w.fuehrung?.strategie === 'jugend' ? 1 : 0) : 0);
const RUECKSTAND: Record<number, number> = { 19: 1.5, 18: 0, 17: -2.5, 16: -6, 15: -9 };
/** Nennt die Quelle kein Geburtsdatum, wird eines erfunden. Es gilt überall als geschätzt. */
const erfundenerTag = (j: string, saat: number) => { const z = new Zufall(saat ^ 0x2f6e2b1); return `${j}-${String(z.zahl(1, 12)).padStart(2, '0')}-${String(z.zahl(1, 28)).padStart(2, '0')}`; };
/** Alle Talente eines Vereins aus einem Geburtsjahr: erst die echten, dann erzeugte bis zur vollen Zahl. */
export function talente(w: Welt, verein: string, geburtsjahr: number): Talent[] {
  const j = w.jugend; if (!j) return []; const v = w.vereine[verein], weg = new Set(j.weg.filter(x => x.startsWith(verein + '/'))), jahre = w.saison - geburtsjahr, stufen = (akademie(w, verein) - 3), echte = (j.echt[verein] ?? []).filter(x => +x[2].slice(0, 4) === geburtsjahr), offen = [...VORLAGE[geburtsjahr % 2]];
  // Wer für ein Land spielt oder eine eigene Seite hat, ist stärker eingeschätzt als ein Name aus einer Kaderliste.
  const werte = (z: Zufall, echt: boolean) => {
    const st = Math.max(25, Math.min(76, v.niveau - 25 + (RUECKSTAND[jahre] ?? 0) + stufen * 0.8 + (echt ? 4 : 0) + z.normal() * 4)), t = z.next() - stufen * 0.001, [a, b] = echt ? [0.025, 0.195] : [0.0027, 0.018];
    return { st, pot: t < a ? 86 + z.next() * 10 : t < b ? 78 + z.next() * 8 : Math.min(90, schaetzePotenzial(st, jahre, z) + 3) };
  };
  const r: Talent[] = echte.map(([name, nat, geb, pos]) => { const i = offen.indexOf(pos); offen.splice(i >= 0 ? i : offen.length - 1, 1); const saat = streuwert(`${verein}/${name}`); return { schluessel: `${verein}/${name}`, name, nat, geb: geb.endsWith('~') ? erfundenerTag(geb.slice(0, 4), saat) : geb.length === 7 ? `${geb}-15` : geb, ...(geb.endsWith('~') && { etwa: true }), pos, ...werte(new Zufall(saat), !geb.endsWith('~')), echt: true, saat }; });
  const land = landVon(w, verein), namen = j.namen[land] ?? j.namen['']; if (namen?.length) offen.forEach((pos, i) => {
    const saat = streuwert(`${w.saat}/${verein}/${geburtsjahr}/${i}`), z = new Zufall(saat), a = z.zahl(0, namen.length - 1), b = (a + z.zahl(1, Math.max(1, namen.length - 1))) % namen.length; // nie Vor- und Nachname derselben Person
    r.push({ schluessel: `${verein}/${geburtsjahr}/${i}`, name: `${namen[a].split('|')[0]} ${namen[b].split('|')[1]}`, nat: land, geb: `${geburtsjahr}-${String(z.zahl(1, 12)).padStart(2, '0')}-${String(z.zahl(1, 28)).padStart(2, '0')}`, pos, ...werte(z, false), echt: false, saat });
  });
  return r.filter(t => !weg.has(t.schluessel));
}
export const mannschaft = (w: Welt, verein: string, a: Jugendalter) => jahrgaenge(w.saison, a).flatMap(j => talente(w, verein, j));
/** Stärke der ersten Elf: bester Torhüter und die zehn besten Feldspieler */
function elfstaerke(l: { pos: Pos; st: number }[]) {
  const tw = Math.max(20, ...l.filter(t => t.pos === 'TW').map(t => t.st)), feld = l.filter(t => t.pos !== 'TW').map(t => t.st).sort((a, b) => b - a).slice(0, 10); while (feld.length < 10) feld.push(20);
  return Math.round((tw + feld.reduce((a, b) => a + b, 0)) / 11 * 10) / 10;
}
export function alsSpieler(w: Welt, t: Talent, verein: string): Spieler {
  const z = new Zufall(t.saat ^ 0x5bd1e995), jahre = w.saison - jahr(t), quelle = t.echt ? 'vorläufig' : 'erzeugt';
  const s: Spieler = { id: `s${w.zaehler++}`, name: t.name, nr: 0, nat: t.nat, geb: t.geb, cm: t.echt ? null : t.pos === 'TW' ? z.zahl(183, 197) : z.zahl(168, 192), pos: t.pos, attr: attributeFuer(t.st, t.pos, jahre, z).map(x => Math.round(x * 10) / 10), pot: Math.round(t.pot * 10) / 10,
    verein, leiheVon: null, leiheAn: null, vertragBis: saisonEnde(w.saison + 2), gehalt: 0, liste: false, zufrieden: 70, fit: 95, form: 0, verletzt: null, sperre: 0, gelb: 0, stat: leereStatistik(), hist: [], herkunft: { geb: t.etwa ? 'geschätzt' : quelle, pos: quelle, staerke: t.echt ? 'geschätzt' : 'erzeugt', vertrag: t.echt ? 'geschätzt' : 'erzeugt' } };
  return s;
}
const hole = (w: Welt, verein: string, a: Jugendalter): Jugendspieler[] => mannschaft(w, verein, a).map(t => ({ ...alsSpieler(w, t, verein), team: a, schluessel: t.schluessel }));

/** Namen aus den Startdaten je Land, damit erzeugte Talente landestypisch heißen. Feste Listen, sonst änderten sich die Namen im Lauf der Jahre. */
function namenslisten(w: Welt): Record<string, string[]> {
  const r: Record<string, string[]> = { '': [] }, voll = 90, spieler = Object.values(w.spieler), schritt = Math.max(1, Math.floor(spieler.length / 300));
  spieler.forEach((s, i) => { const t = s.name.split(' '); if (t.length !== 2 || t[1].length < 3 || t[0].length < 3) return; const l = r[s.nat] ??= []; if (l.length < voll) l.push(t.join('|')); if (i % schritt === 0 && r[''].length < voll) r[''].push(t.join('|')); });
  if (!r[''].length) r[''] = spieler.slice(0, voll).filter(s => s.name.includes(' ')).map(s => `${s.name.split(' ')[0]}|${s.name.split(' ').at(-1)}`);
  const laender = new Set(Object.keys(w.vereine).map(v => landVon(w, v))); for (const l of Object.keys(r)) if (l && (!laender.has(l) || r[l].length < 25)) delete r[l]; return r;
}
/** Legt die Jugend in neuen Karrieren an und ergänzt sie in Spielständen aus früheren Fassungen. */
export function ergaenzeJugend(w: Welt, d?: Startdaten) {
  if (!w.jugend) {
    const echt: NonNullable<Welt['jugend']>['echt'] = {}; for (const [verein, ...s] of d?.jugend?.spieler ?? []) if (w.vereine[verein] && teamFuer(w.saison, +s[2].slice(0, 4))) (echt[verein] ??= []).push(s);
    w.jugend = { verein: '', seit: w.datum, kader: [], echt, weg: [], namen: namenslisten(w), ligen: [], spiele: {}, titel: [], ...(d?.jugend?.stand && { stand: d.jugend.stand }) };
    const fest = w.saison === 2026 ? d?.jugend : undefined; w.jugend.ligen = bildeLigen(w, d?.jugend?.gruppen ?? {}); neueYouthLeague(w, fest?.meister ?? [], d?.jugend?.rang);
  }
  // Laufende Karrieren übernehmen die Regel vor dem ersten Spieltag, sonst zur nächsten Saison. Schon gespielte Ergebnisse ändern sich so nicht.
  uebernimmVerein(w); const y = w.jugend.yl; if (y && !y.verstaerkt && w.datum < `${w.saison}-09-01`) neueYouthLeague(w, y.meister.map(t => [t.startsWith('~') ? y.fremd?.find(f => f[1] === t)?.[0] ?? t : landVon(w, t), t]), y.rang);
}
/** Beim Vereinswechsel des Nutzers wird der Nachwuchs des neuen Vereins geladen. */
export function uebernimmVerein(w: Welt) {
  const j = w.jugend, neu = jugendverein(w) || ''; if (!j || j.verein === neu) return;
  for (const s of j.kader) if (!s.schluessel) zuDenProfis(w, s, j.verein);
  delete j.taktik; j.verein = neu; j.seit = w.datum; j.kader = neu ? [...hole(w, neu, 'U19'), ...hole(w, neu, 'U17')] : [];
}
function zuDenProfis(w: Welt, s: Jugendspieler, verein: string | null) { const { team: _t, schluessel: _s, ...rest } = s; w.spieler[s.id] = { ...rest, verein: null }; wechsleImSpeicher(w.spieler[s.id], verein); return w.spieler[s.id]; }

// ---- Hochziehen und zurückschicken ----
/** Mannschaften des Nutzers, in die ein Talent aufrücken kann */
export const ziele = (w: Welt): string[] => { const p = partner(w, w.verein); return !w.verein ? [] : p && w.vereine[p].hauptverein === w.verein ? [w.verein, p] : [w.verein]; };
export function hochGrund(w: Welt, id: string, verein = w.verein): string | null {
  const s = w.jugend?.kader.find(x => x.id === id); if (!s) return 'Dieser Spieler gehört nicht zu deiner Jugend.'; if (!ziele(w).includes(verein)) return 'In diese Mannschaft kannst du niemanden holen.';
  if (jahr(s) > w.saison - 16) return `${s.name} ist für die Profis noch zu jung.`; if (kader(w, verein).length >= 36) return 'Der Kader ist mit 36 Spielern voll.'; return null;
}
export function ziehHoch(w: Welt, id: string, verein = w.verein): Spieler {
  const g = hochGrund(w, id, verein); if (g) throw new Error(g); const j = w.jugend!, s = j.kader.find(x => x.id === id)!; j.kader = j.kader.filter(x => x !== s); if (s.schluessel) j.weg.push(s.schluessel);
  const neu = zuDenProfis(w, s, verein), nummern = new Set(kader(w, verein).filter(x => x !== neu).map(x => x.nr));
  if (!neu.nr || nummern.has(neu.nr)) { neu.nr = 30; while (nummern.has(neu.nr)) neu.nr++; }
  // Das erste Mal bei den Profis gibt es einen Vertrag. Eine Ablöse fällt nie an.
  if (!neu.gehalt) { neu.gehalt = ueblichesGehalt(neu); neu.vertragBis = saisonEnde(w.saison + 2); }
  neu.zufrieden = Math.min(100, neu.zufrieden + 10); return neu;
}
export function runterGrund(w: Welt, s: Spieler): string | null {
  if (!w.jugend || !s.verein || !ziele(w).includes(s.verein)) return 'Dieser Spieler gehört zu keiner deiner Mannschaften.'; const a = teamFuer(w.saison, jahr(s));
  if (!a) return `${s.name} ist für die U19 zu alt.`; if (s.leiheVon || s.leiheAn) return 'Leihspieler können nicht in der Jugend spielen.'; if (vereinbarung(w, s.id)) return `Für ${s.name} ist schon ein Wechsel vereinbart.`;
  const k = kader(w, s.verein); if (k.length <= 18) return `${vereinsName(w, s.verein)} braucht mindestens 18 Spieler.`; if (s.pos === 'TW' && k.filter(x => x.pos === 'TW').length <= 2) return 'Die Mannschaft braucht mindestens zwei Torhüter.';
  if (w.jugend.kader.filter(x => x.team === a).length >= GROESSTE_JUGEND) return `Die ${a} ist mit ${GROESSTE_JUGEND} Spielern voll.`; return null;
}
export function schickRunter(w: Welt, id: string) {
  const s = w.spieler[id]; if (!s) throw new Error('Dieser Spieler ist nicht mehr aktiv.'); const g = runterGrund(w, s); if (g) throw new Error(g);
  const v = w.vereine[s.verein!], t = v.taktik; t.elf = t.elf.map(i => i === id ? null : i); t.bank = t.bank.filter(i => i !== id); vergiss(t, id);
  w.angebote = w.angebote.filter(a => a.spieler !== id); w.wuensche = w.wuensche.filter(x => x !== id); if (w.scouting) w.scouting.liste = w.scouting.liste.filter(x => x !== id);
  wechsleImSpeicher(s, null); delete w.spieler[id]; delete s.versprochen; s.liste = false; s.zufrieden = Math.max(0, s.zufrieden - 6);
  w.jugend!.kader.push({ ...s, verein: w.jugend!.verein, team: teamFuer(w.saison, jahr(s))! });
}
export function wechsleTeam(w: Welt, id: string) {
  const j = w.jugend!, s = j.kader.find(x => x.id === id); if (!s) throw new Error('Dieser Spieler gehört nicht zu deiner Jugend.'); const ziel = s.team === 'U17' ? 'U19' : 'U17', von = j.kader.filter(x => x.team === s.team);
  if (ziel === 'U17' && teamFuer(w.saison, jahr(s)) !== 'U17') throw new Error(`${s.name} ist für die U17 zu alt.`); if (j.kader.filter(x => x.team === ziel).length >= GROESSTE_JUGEND) throw new Error(`Die ${ziel} ist voll.`);
  if (von.length <= 14 || (s.pos === 'TW' && von.filter(x => x.pos === 'TW').length <= 1)) throw new Error(`Die ${s.team} braucht ihn, sonst fehlen Spieler.`); s.team = ziel;
}

// ---- Ligen ----
const kurzeStaffeln = (w: Welt, l: string[], groesse: number): string[][] => {
  const n = Math.ceil(l.length / groesse); if (n < 2) return l.length > 1 ? [l] : [];
  // Nachbarn spielen zusammen: Aufteilung entlang der größeren Ausdehnung, ohne Koordinaten nach dem Alphabet.
  const ort = (id: string) => w.vereine[id].ort ?? null, alle = l.every(ort); let r = [...l].sort((a, b) => w.vereine[a].name.localeCompare(w.vereine[b].name));
  if (alle) { const weite = (i: 0 | 1) => { const x = l.map(id => ort(id)![i]); return (Math.max(...x) - Math.min(...x)) * (i ? 0.63 : 1); }, i = weite(0) > weite(1) ? 0 : 1; r = r.sort((a, b) => ort(a)![i] - ort(b)![i]); }
  return Array.from({ length: n }, (_, i) => r.slice(Math.round(i * r.length / n), Math.round((i + 1) * r.length / n)));
};
function bildeLigen(w: Welt, fest: Record<string, string[][]>): Jugendliga[] {
  const r: Jugendliga[] = [], je = new Map<string, string[]>(); for (const l of w.ligen) for (const v of l.vereine) if (!w.vereine[v].hauptverein) { const x = je.get(l.land); if (x) x.push(v); else je.set(l.land, [v]); }
  for (const [land, vereine] of je) for (const a of ['U19', 'U17'] as const) {
    const id = `${land}-${a}`, form = formVon(land, a), vorgabe = fest[id]?.map(g => g.filter(t => t.startsWith('~') || (w.vereine[t] && w.vereine[t].liga !== GAST))), drin = new Set(vorgabe?.flat()), rest = vereine.filter(v => !drin.has(v)).sort((x, y) => w.vereine[y].niveau - w.vereine[x].niveau);
    let gruppen = vorgabe;
    if (!gruppen) { gruppen = []; if (form.tausch && Array.isArray(form.groesse)) { gruppen.push(rest.splice(0, form.groesse[0])); const unten: string[][] = form.groesse.slice(1, rest.length < 12 ? 2 : undefined).map(() => []); rest.splice(0, unten.length * form.groesse[1]).forEach((v, i) => unten[i % unten.length].push(v)); gruppen.push(...unten.filter(g => g.length > 1)); }
      else if (Array.isArray(form.groesse)) for (const g of form.groesse) { const teil = rest.splice(0, g); if (teil.length > 3) gruppen.push(teil); else if (gruppen.length) gruppen.at(-1)!.push(...teil); } else gruppen = kurzeStaffeln(w, rest.splice(0, form.zweite ? Math.max(1, Math.floor(16 * form.zweite.gruppen / form.zweite.je)) * form.groesse : rest.length), form.groesse); }
    if (gruppen.length) r.push(staerken(w, { id, land, alter: a, gruppen, st: {} }));
    if (rest.length > 1) r.push(staerken(w, { id: `${id}-R`, land, alter: a, regional: true, gruppen: kurzeStaffeln(w, rest, 14), st: {} }));
  }
  return r;
}
/** Hält die Stärke aller Mannschaften für die Saison fest. Vereine außerhalb des Spiels liegen etwas unter dem schwächsten bekannten. */
function staerken(w: Welt, l: Jugendliga): Jugendliga {
  l.st = {}; const teams = l.gruppen.flat(); for (const t of teams) if (!t.startsWith('~')) l.st[t] = w.jugend?.verein === t ? elfstaerke(w.jugend.kader.filter(s => s.team === l.alter).map(s => ({ pos: s.pos, st: staerke(s) }))) : elfstaerke(mannschaft(w, t, l.alter));
  const min = Math.min(45, ...Object.values(l.st)); for (const t of teams) if (t.startsWith('~')) l.st[t] = Math.round((min - 3 + new Zufall(streuwert(t + w.saison)).normal() * 2) * 10) / 10; return l;
}
export const formDer = (l: Jugendliga) => l.regional ? REGIONAL(l.alter) : formVon(l.land, l.alter);
/** Teilnehmer der Youth League: Vereine der Champions League und die Jugendmeister der übrigen Länder */
function neueYouthLeague(w: Welt, meister: [string, string][], rang = w.jugend?.yl?.rang ?? []) {
  const j = w.jugend!, cl = w.pokale?.find(p => p.id === 'cl'); if (!cl) { delete j.yl; return; }
  const weg = meister.filter(([land, t]) => !cl.teilnehmer.includes(t) && (t.startsWith('~') || w.vereine[t]) && land), platz = (l: string) => { const i = rang.indexOf(l); return i < 0 ? 99 : i; }; weg.sort((a, b) => platz(a[0]) - platz(b[0]));
  const st: Record<string, number> = {}, u19 = new Map(j.ligen.filter(l => l.alter === 'U19').flatMap(l => Object.entries(l.st)));
  for (const t of [...cl.teilnehmer, ...weg.map(x => x[1])]) st[t] = w.vereine[t] ? elfstaerke([...(j.verein === t ? j.kader.filter(s => s.team === 'U19').map(s => ({ pos: s.pos, st: staerke(s) })) : mannschaft(w, t, 'U19')), ...verstaerkung(w, t).map(s => ({ pos: s.pos, st: staerke(s) }))]) : u19.get(t) ?? 36;
  // Länder, die nicht mitgespielt werden, schicken jedes Jahr denselben Vertreter.
  j.yl = { verstaerkt: true, teilnehmer: [...cl.teilnehmer], meister: weg.map(x => x[1]), st, rang, fremd: weg.filter(([land]) => !w.ligen.some(l => l.land === land)) };
}

// ---- Zeitablauf ----
const plan = new WeakMap<object, { datum: string; verein: string }>();
/** Einmal am Tag: Nach live gespielten Spielen erholen sich die Talente, Verletzte kommen zurück. */
function pflege(w: Welt) {
  const j = w.jugend!, plus = 4.4 + stufe(w, j.verein, 'medizin') * 0.2 + (istJugendtrainer(w) ? trainingserholung(w) : 0); for (const s of j.kader) { if (s.fit < 95) s.fit = Math.min(95, Math.round((s.fit + plus + s.attr[10] / 40) * 10) / 10); if (s.verletzt && s.verletzt.bis <= w.datum) { s.verletzt = null; s.fit = 72; } }
}
/** Einmal am Tag: wertet die Jugendspiele des eigenen Vereins vom Vortag. Alle anderen Ergebnisse stehen fest und werden erst beim Ansehen berechnet. */
export function jugendtag(w: Welt) {
  const j = w.jugend; if (!j) return; uebernimmVerein(w); if (!j.verein) return; pflege(w); const p = plan.get(j); if (p && p.verein === j.verein && w.datum <= p.datum) return;
  const alle = eigeneJugendspiele(w); for (const s of alle) if (!j.spiele[s.id] && s.datum < w.datum && s.datum >= j.seit) spiele(w, s);
  // Bis zum nächsten eigenen Spiel ist nichts zu tun. Neue Phasen werden wöchentlich geprüft.
  const n = alle.find(s => s.datum >= w.datum)?.datum; plan.set(j, { datum: n && n < plusTage(w.datum, 6) ? n : plusTage(w.datum, 6), verein: j.verein });
}
const TORE: Record<Pos, number> = { TW: 0, IV: 0.4, RV: 0.4, LV: 0.4, DM: 0.6, ZM: 1, OM: 2, RA: 2.2, LA: 2.2, ST: 4 };
/** Mannschaft einer Altersklasse. Sind zu wenige gesund, helfen Spieler der anderen aus. */
export function kaderFuer(w: Welt, a: Jugendalter, yl = false): Jugendspieler[] {
  const l = w.jugend!.kader.filter(s => s.team === a); if (yl && w.jugend!.yl?.verstaerkt) l.push(...verstaerkung(w, w.jugend!.verein).map(s => ({ ...s, sperre: 0, stat: leereStatistik(), team: a }))); let da = l.filter(einsatzbereit).length; if (da < 11) for (const s of w.jugend!.kader) if (s.team !== a && da < 14 && einsatzbereit(s) && (a === 'U19' || teamFuer(w.saison, jahr(s)) === 'U17')) { l.push(s); da++; } return l;
}
/** Wer am Spieltag aufläuft: die Besten, mit etwas Wechsel, damit alle Talente Einsätze sammeln */
function aufstellung(w: Welt, a: Jugendalter, z: Zufall, yl: boolean) {
  const l = kaderFuer(w, a, yl), e = besteElf(l.map(s => ({ ...s, form: z.normal() * 9 })), w.vereine[w.jugend!.verein].taktik.formation), finde = (id: string | null) => l.find(s => s.id === id)!; return { elf: e.elf.map(finde).filter(Boolean), bank: e.bank.map(finde).filter(s => s && s.pos !== 'TW').slice(0, 4) };
}
function spiele(w: Welt, s: Jugendspiel) {
  const j = w.jugend!, z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s.id}/${j.verein}`)), ich = s.h === j.verein ? 0 : 1, { elf, bank } = aufstellung(w, s.alter, z, s.liga === YL), st: [number, number] = [s.st[0], s.st[1]];
  st[ich] = elf.length < 11 ? 20 : elf.reduce((a, x) => a + staerke(x), 0) / 11; const [a, b] = s.erwartet(st), erg: [number, number] = [toreAus(z, a), toreAus(z, b)], tore: [number, string, string?][] = [];
  for (let i = 0; i < erg[ich]; i++) { const t = z.gewichtet(elf, x => TORE[x.pos] * (x.attr[4] / 50) ** 2 + 0.001), v = z.chance(0.7) ? z.gewichtet(elf.filter(x => x !== t), x => (TORE[x.pos] + 0.5) * (x.attr[2] / 50) ** 2 + 0.001) : undefined; t.stat.tore++; if (v) v.stat.vor++; tore.push(v ? [z.zahl(2, 90), t.name, v.name] : [z.zahl(2, 90), t.name]); }
  const sieg = Math.sign(erg[ich] - erg[1 - ich]); for (const [l, min] of [[elf, 80], [bank, 25]] as const) for (const x of l) { x.stat.sp++; x.stat.min += min; x.stat.note += Math.max(3, Math.min(10, 6.4 + sieg * 0.35 + tore.filter(t => t[1] === x.name).length * 0.8 + z.normal() * 0.5)); if (w.spieler[x.id]) w.spieler[x.id].fit = Math.max(40, x.fit - min / 4); }
  // Vor dem Entscheid im Elfmeterschießen zählt bei zwei Spielen die Summe.
  const hin = s.hin, gleich = s.ko && (hin ? erg[0] + hin[1] === erg[1] + hin[0] : erg[0] === erg[1]), elfer = gleich ? (z.chance(0.5) ? [z.zahl(4, 5), 3] : [3, z.zahl(4, 5)]) as [number, number] : undefined;
  for (const x of j.kader) if (x.sperre > 0 && x.team === s.alter) x.sperre--;
  j.spiele[s.id] = { e: erg, ...(elfer && { elfer }), tore: tore.sort((x, y) => x[0] - y[0]) }; meldeErgebnis(w, s, erg, elfer, tore);
}
/** Über Spiele der K.-o.-Runden und der Youth League berichtet der Jugendleiter. */
export function meldeErgebnis(w: Welt, s: Jugendspiel, erg: [number, number], elfer: [number, number] | undefined, tore: [number, string, string?][]) {
  const ich = s.h === w.jugend!.verein ? 0 : 1, sieg = Math.sign(erg[ich] - erg[1 - ich]);
  if (s.ko || s.liga === YL) { const g = s.namen[1 - ich], n = `${erg[0]}:${erg[1]}${elfer ? `, ${elfer[0]}:${elfer[1]} im Elfmeterschießen` : ''}`, d = elfer ? elfer[ich] - elfer[1 - ich] : sieg; nachricht(w, `${s.alter}: ${d > 0 ? 'Sieg' : d < 0 ? 'Niederlage' : 'Remis'} gegen ${g}`, `${s.wettbewerb}, ${s.runde}: ${s.namen[0]} gegen ${s.namen[1]} endet ${n}.${tore.length ? ` Unsere Tore: ${tore.map(t => `${t[1]} (${t[0]}.)`).join(', ')}.` : ''}`, false, 'Jugendleiter'); }
}
/** Am Monatsersten: Talente entwickeln sich, der Jugendleiter berichtet. */
export function jugendmonat(w: Welt, z: Zufall) {
  const j = w.jugend; if (!j?.verein || !w.verein) return; const training = 0.82 + akademie(w, j.verein) * 0.06 + einfluss(w, j.verein, 'jugendtrainer') * 0.05; for (const s of j.kader) entwickle(s, w.datum, z, training);
  const m = w.datum.slice(5, 7); if (!['10', '01', '04', '05'].includes(m)) return;
  if (m === '05') { const raus = j.kader.filter(s => jahr(s) < w.saison - 17).sort((a, b) => b.pot - a.pot); if (raus.length) nachricht(w, 'Wer rückt aus der U19 auf?', `Am 30. Juni endet für ${raus.length} Talente die Zeit in der U19. Du kannst sie bis dahin auf der Seite Jugend ${unterChef(w) && !w.interim ? 'dem Cheftrainer empfehlen' : 'hochziehen'}. Am meisten traue ich ${raus.slice(0, 3).map(s => `${s.name} (${s.pos})`).join(', ')} zu. Fehlen uns Spieler, schlage ich im Sommer selbst welche vor. Die übrigen gehen in unsere zweite Mannschaft, falls wir eine haben und sie gut genug sind, oder zu einem anderen Verein.`, true, 'Jugendleiter'); return; }
  const gut = [...j.kader].filter(s => s.stat.sp > 3).sort((a, b) => b.stat.note / b.stat.sp - a.stat.note / a.stat.sp)[0], jaeger = [...j.kader].sort((a, b) => b.stat.tore - a.stat.tore)[0], reif = [...j.kader].filter(s => jahr(s) <= w.saison - 16).sort((a, b) => staerke(b) - staerke(a))[0];
  if (gut && jaeger && reif) nachricht(w, 'Bericht aus der Jugend', `${gut.name} (${gut.team}) spielt bisher am besten. ${jaeger.stat.tore ? `Die meisten Tore hat ${jaeger.name} (${jaeger.team}) mit ${jaeger.stat.tore}. ` : ''}Am weitesten für die Profis ist ${reif.name} (${reif.pos}, ${alter(reif.geb, w.datum)}).`, false, 'Jugendleiter');
}

/** Saisonende, noch vor dem Wechsel auf den 1. Juli: Titel festhalten, Auf- und Abstieg zwischen den Stufen vormerken. */
export function jugendabschluss(w: Welt) {
  const j = w.jugend; if (!j) return; const meister: Record<string, string> = {}, folge: Record<string, string[]> = {};
  for (const l of j.ligen) { const s = stand(w, l, saisonEnde(w.saison)); if (s.meister && !l.regional) meister[l.id] = s.meister; if (l.alter === 'U19' && !l.regional && s.meister) folge[l.land] = [s.meister, ...s.gruppen.filter(g => g.oben).flatMap(g => g.tabelle.map(z => z.verein))]; const f = formDer(l); if (s.stufen) l.gruppen = s.stufen; else if (f.tausch && l.gruppen.length > 1) l.gruppen = tausche(s.gruppen.map(g => g.tabelle.map(z => z.verein)), f.tausch); }
  const yl = j.yl && stand(w, YL, saisonEnde(w.saison)).meister; if (yl) meister[YL] = yl;
  j.titel.push({ saison: w.saison, meister }); if (j.titel.length > 30) j.titel.shift(); j.folge = folge;
  for (const [id, m] of Object.entries(meister)) if (m === j.verein) nachricht(w, id === YL ? 'Unsere U19 gewinnt die Youth League!' : `Unsere ${id.split('-')[1]} ist Meister!`, 'Glückwunsch an die Mannschaft und an alle, die in der Nachwuchsarbeit helfen.', true, 'Jugendleiter');
}
/** Die letzten der obersten Stufe tauschen mit den besten der Stufen darunter. */
function tausche(g: string[][], n: number): string[][] { const r = g.map(x => [...x]), ab = r[0].splice(-n), auf: string[] = []; for (let i = 0; i < n; i++) { const k = 1 + i % (r.length - 1); auf.push(r[k].shift()!); r[k].push(ab[i]); } r[0].push(...auf); return r; }

/** Talente für die Kader: `eigen` aus der eigenen U19, `fremd` von anderen Vereinen desselben Landes */
export interface Nachschub { eigen(verein: string, pos: Pos | null): Spieler | null; fremd(verein: string, pos: Pos): Spieler | null }
/** Neue Saison: Jahrgänge rücken auf. Liefert die Talente, die in die Kader aufrücken können. */
export function jugendwechsel(w: Welt): Nachschub {
  const j = w.jugend; if (!j) return { eigen: () => null, fremd: () => null }; const vorrat = new Map<string, Talent[]>();
  for (const s of [...j.kader]) {
    s.hist.push(...saisoneintraege(s, w.saison - 1)); s.stat = leereStatistik(); delete s.pokal; delete s.teile; if (s.vertragBis < w.datum) s.vertragBis = saisonEnde(w.saison);
    const t = teamFuer(w.saison, jahr(s)); if (t) { if (s.team === 'U17') s.team = t; continue; } if (!s.schluessel) { j.kader = j.kader.filter(x => x !== s); zuDenProfis(w, s, j.verein); }
  }
  const pool = (haupt: string) => { let l = vorrat.get(haupt); if (!l) vorrat.set(haupt, l = talente(w, haupt, w.saison - 19).sort((a, b) => b.pot + b.st - a.pot - a.st)); return l; };
  const hole = (t: Talent, verein: string, haupt: string) => { const s = alsSpieler(w, t, verein); s.verein = null; s.gehalt = ueblichesGehalt(s); if (haupt !== (w.vereine[verein].hauptverein ?? verein)) s.ausbildung = haupt; w.spieler[s.id] = s; wechsleImSpeicher(s, verein); return s; };
  let rest: Map<string, { t: Talent; haupt: string }[]> | null = null; const genommen = new Set<Talent>();
  return {
    eigen(verein, pos) {
      const v = w.vereine[verein], haupt = v.hauptverein ?? verein;
      // In die erste Mannschaft kommt ohne Not nur, wer dort bald helfen kann. Die anderen gehen in die zweite Mannschaft oder zu einem anderen Verein.
      const gut = (st: number, pot: number) => !!pos || !!v.hauptverein || (st >= v.niveau - 17 && pot >= v.niveau - 2);
      if (haupt === j.verein) { const s = j.kader.filter(s => !teamFuer(w.saison, jahr(s)) && (!pos || s.pos === pos) && gut(staerke(s), s.pot)).sort((a, b) => b.pot + staerke(b) - a.pot - staerke(a))[0]; if (!s) return null; j.kader = j.kader.filter(x => x !== s); const p = zuDenProfis(w, s, verein); p.gehalt ||= ueblichesGehalt(p); p.vertragBis = saisonEnde(w.saison + 2); return p; }
      const l = pool(haupt), i = l.findIndex(t => (!pos || t.pos === pos) && gut(t.st, t.pot)); return i < 0 ? null : hole(l.splice(i, 1)[0], verein, haupt);
    },
    fremd(verein, pos) {
      const v = w.vereine[verein], land = landVon(w, verein), haupt = v.hauptverein ?? verein;
      if (!rest) { rest = new Map(); for (const x of Object.values(w.vereine)) if (!x.hauptverein && x.id !== j.verein) for (const t of pool(x.id)) { const k = `${landVon(w, x.id)}/${t.pos}`, l = rest.get(k); if (l) l.push({ t, haupt: x.id }); else rest.set(k, [{ t, haupt: x.id }]); } for (const l of rest.values()) l.sort((a, b) => b.t.st - a.t.st); }
      // Der stärkste Übriggebliebene, der nicht viel zu gut für diesen Verein ist
      const x = rest.get(`${land}/${pos}`)?.find(x => x.t.st <= v.niveau - 6 && x.haupt !== haupt && !genommen.has(x.t)); if (!x || x.t.st < v.niveau - 26) return null; genommen.add(x.t); return hole(x.t, verein, x.haupt);
    },
  };
}
/** Nach dem Aufrücken: wer übrig ist, geht. Der jüngste Jahrgang kommt dazu, Ligen und Youth League werden neu angelegt. */
export function jugendneustart(w: Welt) {
  const j = w.jugend; if (!j) return; const gehen = j.kader.filter(s => !teamFuer(w.saison, jahr(s)));
  j.kader = j.kader.filter(s => !gehen.includes(s)); if (gehen.length && w.verein) mitKaderspeicher(() => {
    // Wer nicht hochgezogen wurde, geht in die zweite Mannschaft, wenn er gut genug ist. Sonst sucht er sich einen neuen Verein.
    const zwei = w.vereine[j.verein].hauptverein ? null : partner(w, j.verein), { vermittle } = vermittler(w), land = landVon(w, j.verein), intern: string[] = [], weg: string[] = []; let ohne = 0;
    for (const s of gehen.sort((a, b) => staerke(b) - staerke(a))) {
      if (zwei && kader(w, zwei).length < 30 && staerke(s) >= w.vereine[zwei].niveau - 16) { const p = zuDenProfis(w, s, zwei); p.gehalt ||= ueblichesGehalt(p); p.vertragBis = saisonEnde(w.saison + 1); p.nr = 0; intern.push(p.name); continue; }
      const p = zuDenProfis(w, s, null), ziel = vermittle(p, land, j.verein); if (ziel) weg.push(`${p.name} (${vereinsName(w, ziel)})`); else { delete w.spieler[p.id]; ohne++; }
    }
    nachricht(w, 'Abschied aus der U19', `${intern.length ? `In die Mannschaft ${vereinsName(w, zwei!)} rücken auf: ${intern.join(', ')}. ` : ''}${weg.length ? `Zu anderen Vereinen wechseln: ${weg.join(', ')}. ` : ''}${ohne ? `${ohne} ${ohne === 1 ? 'Spieler findet' : 'Spieler finden'} keinen Verein.` : ''}`.trim(), false, 'Jugendleiter');
  });
  if (j.verein) for (const t of talente(w, j.verein, w.saison - 15)) j.kader.push({ ...alsSpieler(w, t, j.verein), team: 'U17', schluessel: t.schluessel });
  for (const v of Object.keys(j.echt)) { j.echt[v] = j.echt[v].filter(x => +x[2].slice(0, 4) >= w.saison - 18); if (!j.echt[v].length) delete j.echt[v]; }
  j.weg = j.weg.filter(x => { const [v, a, b] = x.split('/'); return b ? +a >= w.saison - 18 : (j.echt[v] ?? []).some(e => e[0] === a); });
  j.spiele = {}; j.seit = w.datum; for (const l of j.ligen) staerken(w, l);
  const cl = new Set(w.pokale?.find(p => p.id === 'cl')?.teilnehmer), kandidat = Object.entries(j.folge ?? {}).flatMap(([land, l]): [string, string][] => { const t = l.slice(0, 3).find(x => !cl.has(x)); return t && land !== 'KSA' && land !== 'RUS' ? [[land, t]] : []; });
  neueYouthLeague(w, [...kandidat, ...(j.yl?.fremd ?? [])]); delete j.folge; plan.delete(j);
}
