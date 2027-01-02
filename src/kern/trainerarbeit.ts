/**
 * Alltag als Co-Trainer und Jugendtrainer: Training, Vorschläge an den Cheftrainer, Empfehlungen für Talente und die Vertretung nach einer Entlassung.
 * Den Cheftrainer führt der Computer. Er folgt einem Rat, wenn er dem Nutzer vertraut und der Vorschlag sportlich passt. Alle Zahlen sind geschätzt.
 */
import { besteElf, einsatzbereit, guete, kader, verwirfKaderspeicher } from './aufstellung.ts';
import { bieteAmt } from './aemter.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { FORMATIONEN } from './formationen.ts';
import { hochGrund, ziehHoch } from './jugend.ts';
import { jugendlage } from './jugendspiel.ts';
import { stand, YL } from './jugendliga.ts';
import { entlasse, INTERIM, lohn } from './karriere.ts';
import { niveau } from './markt.ts';
import { saisonEnde } from './regeln.ts';
import { wirksam, type Eingriff, type Partie } from './spiel.ts';
import { rohwert, staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import { leereTaktik, setzeIdee, TAKTIKEN } from './taktiken.ts';
import { arbeitVon, BEREICHE, istCoTrainer, istJugendtrainer, MAX_FOERDERN, SCHWERPUNKTE, unterChef } from './trainerteam.ts';
import { vorliebeVon } from './trainertaktik.ts';
import type { Bereich, Schwerpunkt, Spiel, Spieler, Verein, Vorschlag, Welt } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const vertrauen = (w: Welt) => w.vorstand?.vertrauen ?? 60;
const bewege = (w: Welt, d: number) => { if (w.vorstand) w.vorstand.vertrauen = klemme(w.vorstand.vertrauen + d, 0, 100); };
/** Co-Trainer und Jugendtrainer leiten ein Training. Spieler stehen auch unter dem Cheftrainer, leiten aber keines. */
const leitet = (w: Welt) => istCoTrainer(w) || istJugendtrainer(w);
const chefname = (w: Welt) => w.vereine[w.verein].trainer;

/* ---------- Training ---------- */
/** Spieler, die der Nutzer trainiert: als Co-Trainer die Profis, als Jugendtrainer seine Mannschaft */
export const trainierte = (w: Welt): Spieler[] => istCoTrainer(w) ? kader(w, w.verein) : istJugendtrainer(w) ? (w.jugend?.kader ?? []).filter(s => s.team === arbeitVon(w).team) : [];
export function setzeSchwerpunkt(w: Welt, s: Schwerpunkt) { if (!leitet(w)) throw new Error('Das Training leiten der Co-Trainer und der Jugendtrainer.'); if (!SCHWERPUNKTE[s]) throw new Error('Diesen Schwerpunkt gibt es nicht.'); arbeitVon(w).schwerpunkt = s; }
/** Einzeltraining für einen Spieler. `null` beendet es. */
export function foerdere(w: Welt, id: string, bereich: Bereich | null) {
  if (!leitet(w)) throw new Error('Das Training leiten der Co-Trainer und der Jugendtrainer.'); const a = arbeitVon(w), l = trainierte(w), s = l.find(x => x.id === id), andere = a.foerdern.filter(f => f.id !== id && l.some(x => x.id === f.id));
  if (!bereich) { a.foerdern = andere; return; } if (!s) throw new Error('Diesen Spieler trainierst du nicht.'); if (!BEREICHE[bereich] || (bereich === 'tor' && s.pos !== 'TW')) throw new Error('Das passt nicht zu diesem Spieler.');
  if (andere.length >= MAX_FOERDERN) throw new Error(`Einzeltraining ist für höchstens ${MAX_FOERDERN} Spieler möglich.`); a.foerdern = [...andere, { id, bereich, ab: Math.round(rohwert(s.attr, s.pos) * 10) / 10 }];
}
const runde = (x: number) => Math.round(klemme(x, 5, 99) * 100) / 100;
/** Am Monatsersten, nach der normalen Entwicklung. Ein Schwerpunkt verschiebt das Wachstum, Einzeltraining kommt dazu. Über sein Potenzial wächst niemand hinaus. */
export function trainingsmonat(w: Welt) {
  if (!leitet(w)) return; const a = arbeitVon(w), l = trainierte(w), b = a.schwerpunkt; a.foerdern = a.foerdern.filter(f => l.some(s => s.id === f.id));
  if (b !== 'ausgewogen') for (const s of l) for (let i = 0; i < s.attr.length; i++) if (s.attr[i] > 25) {
    const drin = b !== 'erholung' && i >= BEREICHE[b].von && i < BEREICHE[b].bis; if (drin && rohwert(s.attr, s.pos) >= s.pot + 1) continue; s.attr[i] = runde(s.attr[i] + (b === 'erholung' ? -0.02 : drin ? 0.1 : i < 23 ? -0.04 : 0));
  }
  for (const f of a.foerdern) { const s = l.find(x => x.id === f.id)!, x = BEREICHE[f.bereich], luft = s.pot - rohwert(s.attr, s.pos), plus = luft > 0 && alter(s.geb, w.datum) < 30 ? klemme(luft * 0.04, 0.05, 0.6) : 0; if (plus) for (let i = x.von; i < x.bis; i++) if (s.attr[i] > 25) s.attr[i] = runde(s.attr[i] + plus); }
  verwirfKaderspeicher(); // Die Stärken haben sich geändert.
  if (!['10', '01', '04'].includes(w.datum.slice(5, 7)) || !a.foerdern.length) return;
  const text = a.foerdern.map(f => { const s = l.find(x => x.id === f.id)!, d = rohwert(s.attr, s.pos) - f.ab; if (d >= 1) bewege(w, 1); return `${s.name}: ${d >= 0.5 ? `${d.toFixed(1).replace('.', ',')} Punkte besser als zu Beginn` : 'noch kein klarer Fortschritt'}`; });
  nachricht(w, 'So wirkt dein Einzeltraining', `${text.join('. ')}. Der Schwerpunkt im Training ist zurzeit: ${SCHWERPUNKTE[b].name}.`, false, 'Spielanalyst');
}
/** Zusätzliche Erholung am Tag durch den Trainingsschwerpunkt */
export const trainingserholung = (w: Welt) => !leitet(w) ? 0 : { ausgewogen: 0, technik: 0, kopf: 0, athletik: -0.4, erholung: 0.9 }[arbeitVon(w).schwerpunkt];

/* ---------- Der Co-Trainer berät den Cheftrainer ---------- */
export const MAX_VORSCHLAEGE = 2, MAX_RAT = 3;
/** Vorschläge sind in der Woche vor dem nächsten Spiel möglich. */
export const beratungsspiel = (w: Welt): Spiel | null => { const s = istCoTrainer(w) && !w.interim ? w.spiele.find(x => !x.erg && (x.h === w.verein || x.a === w.verein)) : null; return s && tageZwischen(w.datum, s.datum) <= 7 ? s : null; };
export const vorschlaegeFuer = (w: Welt, spiel: string): Vorschlag[] => istCoTrainer(w) ? (arbeitVon(w).vorschlaege ?? []).filter(x => x.spiel === spiel) : [];
/** Platz, auf dem ein Spieler der Elf am meisten hilft, und der Unterschied zum bisherigen Spieler */
export function besterPlatz(w: Welt, elf: (string | null)[], formation: string, s: Spieler) { let nr = -1, plus = -Infinity; FORMATIONEN[formation].forEach((p, i) => { const x = elf[i] ? w.spieler[elf[i]!] : null; if (!x || (p.pos === 'TW') !== (s.pos === 'TW')) return; const d = guete(s, p.pos) - guete(x, p.pos); if (d > plus) { plus = d; nr = i; } }); return { nr, plus }; }
export function schlageVor(w: Welt, art: Vorschlag['art'], wert: string): Vorschlag {
  if (!istCoTrainer(w)) throw new Error('Vorschläge macht der Co-Trainer.'); if (w.interim) throw new Error('Zurzeit entscheidest du selbst.'); const spiel = beratungsspiel(w); if (!spiel) throw new Error('Über die Aufstellung sprecht ihr in der Woche vor dem nächsten Spiel.');
  const da = vorschlaegeFuer(w, spiel.id); if (da.length >= MAX_VORSCHLAEGE) throw new Error('Für dieses Spiel hat der Cheftrainer genug gehört.'); if (da.some(x => x.art === art && x.wert === wert)) throw new Error('Das hast du schon vorgeschlagen.');
  const v = w.vereine[w.verein], x = vorliebeVon(w, v), k = kader(w, v.id), z = new Zufall(streuwert(`${w.saat}/${spiel.id}/${art}/${wert}`)), elf = besteElf(k, v.taktik.formation).elf, offen = x?.flexibel ?? 0.4; let punkte = (vertrauen(w) - 55) / 10 + z.normal() * 0.6, ja = '', nein = '';
  if (art === 'spieler') {
    const s = k.find(y => y.id === wert); if (!s) throw new Error('Dieser Spieler gehört nicht zum Kader.'); if (!einsatzbereit(s)) throw new Error(`${s.name} kann nicht spielen.`); if (elf.includes(s.id)) throw new Error(`${s.name} ist für die Startelf schon vorgesehen.`);
    const { plus } = besterPlatz(w, elf, v.taktik.formation, s); punkte += 1 + plus * 0.45; ja = `Gute Idee. ${s.name} beginnt.`; nein = plus < -5 ? `${s.name} ist dafür noch nicht weit genug.` : `Ich vertraue der Elf, die ich im Kopf habe. ${s.name} bleibt auf der Bank.`;
  } else if (art === 'formation') {
    if (!FORMATIONEN[wert]) throw new Error('Unbekannte Formation.'); if (wert === v.taktik.formation) throw new Error('So spielen wir schon.'); punkte += (x?.formation === wert || x?.andere.includes(wert) ? 1.2 : -1.2) + offen * 2 - 0.8; ja = `Einverstanden, wir versuchen es im ${wert}.`; nein = `Das ${wert} passt nicht zu dem, was wir trainiert haben.`;
  } else {
    const t = TAKTIKEN[wert]; if (!t) throw new Error('Unbekannte Spielidee.'); if (wert === (v.taktik.stil ?? 'ausgewogen')) throw new Error('Diese Idee spielen wir schon.'); punkte += (TAKTIKEN[v.taktik.stil ?? 'ausgewogen'].gruppe === t.gruppe ? 1.2 : -0.8) + offen * 2 - 0.8; ja = `Ja, gegen diesen Gegner passt „${t.name}“.`; nein = `„${t.name}“ ist nicht mein Fußball.`;
  }
  const r: Vorschlag = { spiel: spiel.id, art, wert, ja: punkte > 0, text: punkte > 0 ? ja : nein }, a = arbeitVon(w); a.vorschlaege = [...(a.vorschlaege ?? []).filter(y => y.spiel === spiel.id), r]; if (punkte < -2) bewege(w, -1); return r;
}
/** Vor dem Anpfiff: angenommene Vorschläge zu System und Idee. Die Aufstellung folgt danach mit `setzeWunschspieler`. */
export function setzeWunschsystem(w: Welt, v: Verein, s: Spiel) {
  if (v.id !== w.verein || w.interim) return; for (const x of vorschlaegeFuer(w, s.id)) if (x.ja && x.art === 'formation') v.taktik.formation = x.wert; else if (x.ja && x.art === 'idee') { setzeIdee(v.taktik, x.wert); v.taktik.pressing = TAKTIKEN[x.wert].pressing; }
}
export function setzeWunschspieler(w: Welt, v: Verein, s: Spiel) {
  if (v.id !== w.verein || w.interim) return; const t = v.taktik, fest: string[] = []; for (const x of vorschlaegeFuer(w, s.id)) {
    const y = x.ja && x.art === 'spieler' ? w.spieler[x.wert] : null; if (!y || y.verein !== v.id || !einsatzbereit(y)) continue; fest.push(y.id); if (t.elf.includes(y.id)) continue;
    const { nr } = besterPlatz(w, t.elf.map(id => id && fest.includes(id) ? null : id), t.formation, y); if (nr < 0) continue; const raus = t.elf[nr]!; t.elf[nr] = y.id; t.bank = [raus, ...t.bank.filter(id => id !== y.id)].slice(0, 9);
  }
}
/** Ein Rat während des Spiels. Der Cheftrainer hört höchstens dreimal je Spiel zu. */
export function rate(w: Welt, p: Partie, i: 0 | 1, was: { raus: string; rein: string } | Eingriff): { ja: boolean; text: string } {
  if (!istCoTrainer(w)) throw new Error('Während des Spiels entscheidet der Trainer.'); if (!p.schritt) throw new Error('Das Spiel hat noch nicht begonnen. Vorschläge zur Aufstellung machst du vorher unter „Training“.'); if ((p.rat ?? 0) >= MAX_RAT) throw new Error('Der Cheftrainer hat heute genug Ratschläge gehört.');
  const t = p.teams[i], stand = p.tore[i] - p.tore[1 - i], z = new Zufall(streuwert(`${p.id}/${p.schritt}/${JSON.stringify(was)}`)); let punkte = (vertrauen(w) - 50) / 12 + z.normal() * 0.5, nein = 'Ich lasse es so laufen.';
  if ('raus' in was) {
    const m = t.elf.find(x => x.id === was.raus); if (!m || !t.bank.includes(was.rein)) throw new Error('Dieser Wechsel ist nicht möglich.'); const pos = FORMATIONEN[t.formation][m.platz].pos, neu = w.spieler[was.rein], plus = wirksam(neu, pos, neu.fit) - wirksam(w.spieler[m.id], pos, m.fit);
    punkte += plus * 0.3 + (m.fit < 65 ? 1 : 0) + (m.gelb ? 0.5 : 0) + (p.schritt < p.ende1 ? -1.5 : 0.8); if (p.schritt < p.ende1) nein = 'Dafür ist es noch zu früh.'; else if (plus < -4) nein = `${neu.name} hilft uns gerade nicht weiter.`;
  } else {
    const mutiger = (was.ausrichtung ?? t.ausrichtung) - t.ausrichtung; punkte += mutiger ? (stand < 0 ? mutiger : stand > 0 ? -mutiger : 0) * 1.5 : 0; if (was.formation || was.stil) { punkte -= 0.8; nein = 'Jetzt alles umzustellen, bringt nur Unruhe.'; }
  }
  p.rat = (p.rat ?? 0) + 1; return punkte > 0 ? { ja: true, text: 'Der Cheftrainer folgt deinem Rat.' } : { ja: false, text: `${chefname(w)}: „${nein}“` };
}

/* ---------- Talente empfehlen ---------- */
/** Co-Trainer und Jugendtrainer ziehen niemanden selbst hoch. Der Cheftrainer entscheidet sofort, nach einer Absage erst wieder in sechs Wochen. */
export function empfehle(w: Welt, id: string, verein = w.verein): { ja: boolean; text: string } {
  if (!leitet(w)) throw new Error(unterChef(w) ? 'Über Talente entscheidet der Cheftrainer.' : 'Als Verantwortlicher entscheidest du selbst.'); const g = hochGrund(w, id, verein); if (g) throw new Error(g); const s = w.jugend!.kader.find(x => x.id === id)!, k = `empfehlung/${id}`, alt = w.gespraeche[k]; if (alt && alt.bis > w.datum) throw new Error(`Über ${s.name} sprecht ihr erst ab ${zeige(alt.bis)} wieder.`);
  const n = niveau(w, verein), st = staerke(s), bonus = (vertrauen(w) - 50) / 12;
  if (st + bonus >= n - 12 || (s.pot >= n + 1 && st + bonus >= n - 17)) { ziehHoch(w, id, verein); arbeitVon(w).aufgerueckt++; bewege(w, 4); return { ja: true, text: `${s.name} gehört ab sofort zu ${vereinsName(w, verein)}.` }; }
  w.gespraeche[k] = { n: 1, bis: plusTage(w.datum, 42) }; return { ja: false, text: `${chefname(w)}: „${s.pot >= n ? `${s.name} hat Talent, braucht aber noch Zeit.` : `Bei ${s.name} sehe ich das zurzeit nicht.`}“` };
}
/** Wechsel zwischen U19 und U17: im Juli oder in den ersten zwei Wochen im Amt */
export const darfTeamWechseln = (w: Welt) => istJugendtrainer(w) && (w.datum.slice(5, 7) === '07' || tageZwischen(arbeitVon(w).seit, w.datum) <= 14);
export function betreue(w: Welt, team: 'U19' | 'U17') { if (!darfTeamWechseln(w)) throw new Error('Die Mannschaft kannst du nur im Juli und in den ersten zwei Wochen im Amt wechseln.'); const a = arbeitVon(w); if (a.team === team) return; a.team = team; a.foerdern = []; delete w.jugend!.taktik; }

/* ---------- Vertrauen ---------- */
/** Nach einem Spiel der Profis als Co-Trainer. `d`: Vorzeichen des Ergebnisses, `erwartet`: Siegchance */
export function nachProfispiel(w: Welt, s: Spiel, d: number, erwartet: number) {
  const punkte = (d > 0 ? 1 : d === 0 ? 0.45 : 0) - erwartet; bewege(w, punkte * (w.interim ? 7 : 2)); const l = vorschlaegeFuer(w, s.id).filter(x => x.ja); if (l.length) bewege(w, d > 0 ? 2 * l.length : d < 0 ? -1.5 * l.length : 0); if (w.arbeit) delete w.arbeit.vorschlaege;
}
/** Nach einem Spiel der betreuten Mannschaft als Jugendtrainer */
export function nachJugendspiel(w: Welt, st: [number, number], erg: [number, number], ich: 0 | 1) { const d = erg[ich] - erg[1 - ich]; bewege(w, ((d > 0 ? 1 : d === 0 ? 0.45 : 0) - 1 / (1 + 10 ** (-(st[ich] - st[1 - ich]) / 13))) * 7); }
/** Einmal pro Woche. Statt einer Bewährungsfrist gibt es ein Gespräch. Bleibt das Vertrauen sechs Wochen lang tief, endet die Zusammenarbeit. */
export function trainerwoche(w: Welt) {
  const v = w.vorstand!; let soll = 60; if (istJugendtrainer(w)) { const l = jugendlage(w, arbeitVon(w).team); if (l && l.sp >= 4) soll = 62 + klemme((l.ziel - l.platz) * 5, -45, 28); } else { const t = ligatabelle(meineLiga(w), w.spiele), platz = t.findIndex(x => x.verein === w.verein) + 1; if (t[platz - 1]?.sp >= 6 && w.ziel) soll = 62 + klemme((w.ziel - platz) * 2, -20, 15); }
  v.vertrauen += (soll - v.vertrauen) * 0.05; const wer = istJugendtrainer(w) ? 'Jugendleiter' : 'Cheftrainer'; if (v.vertrauen > 45) delete v.gewarnt; if (w.interim) return;
  if (v.vertrauen < 32 && !v.gewarnt) { v.gewarnt = w.datum; nachricht(w, 'Wir müssen reden', `So stelle ich mir unsere Zusammenarbeit nicht vor. Ich möchte in den nächsten Wochen eine Verbesserung sehen.`, true, wer); }
  else if (v.vertrauen < 24 && v.gewarnt && tageZwischen(v.gewarnt, w.datum) >= 42) entlasse(w, 'Das Vertrauen ist aufgebraucht.');
}
/** Vor dem Saisonwechsel festhalten, wie die Jugendsaison ausging. */
export function haltJugendsaisonFest(w: Welt) {
  if (!istJugendtrainer(w)) return; const a = arbeitVon(w), ende = saisonEnde(w.saison), l = jugendlage(w, a.team, plusTage(ende, 1)); if (!l) { delete a.saison; return; }
  const j = w.jugend!; a.saison = { platz: l.platz, ziel: l.ziel, titel: stand(w, j.ligen.find(x => x.id === l.liga)!, plusTage(ende, 1)).meister === j.verein || (a.team === 'U19' && !!j.yl && stand(w, YL, plusTage(ende, 1)).meister === j.verein) };
}
/** Urteil am 1. Juli. Liefert, wie sich der Ruf ändert. */
export function trainerurteil(w: Welt, platz: number, titel: number): number {
  const a = arbeitVon(w); if (!istJugendtrainer(w)) return klemme(((w.ziel ?? platz) - platz) * 0.2, -1, 1.5) + titel * 0.6 + (vertrauen(w) - 60) * 0.02;
  const x = a.saison, auf = Math.min(3, a.aufgerueckt); a.aufgerueckt = 0; delete a.saison; if (x) nachricht(w, `Deine Saison mit der ${a.team}`, `${x.titel ? 'Ihr habt einen Titel gewonnen, herzlichen Glückwunsch! ' : ''}Platz ${x.platz}, erwartet war mindestens Platz ${x.ziel}.${auf ? ` Auf deine Empfehlung ${auf === 1 ? 'ist ein Talent' : `sind ${auf} Talente`} zu den Profis gekommen.` : ''}`, true, 'Jugendleiter');
  return (x ? klemme((x.ziel - x.platz) * 0.3, -1, 1.5) + (x.titel ? 1 : 0) : 0) + auf * 0.4;
}

/* ---------- Interimstrainer ---------- */
/** Der Cheftrainer ist weg: Der Co-Trainer betreut die Mannschaft, bis der Vorstand entschieden hat. */
export function beginneInterim(w: Welt) {
  if (!istCoTrainer(w) || w.interim) return; const v = w.vereine[w.verein], bis = w.stellen!.find(s => s.verein === v.id && s.amt === 'trainer')?.bis; w.interim = { seit: w.datum }; leereTaktik(v.taktik); v.taktik.auto = false; Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation)); if (w.arbeit) delete w.arbeit.vorschlaege; w.vorstand!.vertrauen = Math.max(55, vertrauen(w));
  nachricht(w, 'Du übernimmst als Interimstrainer', `Der Cheftrainer ist nicht mehr im Verein. ${bis ? `Bis etwa ${zeige(bis)} ` : 'Bis zur Entscheidung '}stellst du auf, bestimmst die Taktik und greifst im Spiel ein. Überzeugst du uns, bieten wir dir den Posten an.`, true, 'Vorstand');
}
export function beendeInterim(w: Welt) { if (!w.interim) return; delete w.interim; const v = w.vereine[w.verein]; if (v) { leereTaktik(v.taktik); v.taktik.auto = true; } }
/** Vor der Neubesetzung: Bietet der Vorstand dem Interimstrainer die Stelle an? Dann wartet er mit der Suche noch zwei Wochen. */
export function interimsangebot(w: Welt): boolean {
  const x = w.interim; if (!x || x.gefragt || w.vereine[w.verein].trainer !== INTERIM) return false; const l = w.spiele.filter(s => s.erg && s.datum >= x.seit && (s.h === w.verein || s.a === w.verein)), p = l.reduce((n, s) => { const d = (s.erg![0] - s.erg![1]) * (s.h === w.verein ? 1 : -1); return n + (d > 0 ? 3 : d ? 0 : 1); }, 0);
  x.gefragt = true; if (!(vertrauen(w) >= 72 || (l.length >= 2 && p / l.length >= 1.6))) return false;
  bieteAmt(w, 'trainer', lohn(w, niveau(w, w.verein), 'trainer'), l.length ? `Du hast als Interimstrainer ${p} ${p === 1 ? 'Punkt' : 'Punkte'} aus ${l.length} ${l.length === 1 ? 'Spiel' : 'Spielen'} geholt und uns überzeugt.` : 'Du kennst die Mannschaft, und wir vertrauen dir.'); return true;
}
