/**
 * Taktikwahl der KI-Trainer. Jeder Trainer beginnt mit seiner üblichen Taktik: bei bekannten Trainern aus der Kaderdatei (`belegt` oder Einschätzung),
 * sonst fest aus Namen und Formation des Vereins abgeleitet (geschätzt). Nach den ersten Spielen weicht er je nach Gegner und Laune ab,
 * in einer Krise stellt er um. Bringt das neue System Punkte, bleibt er dabei.
 */
import { besteElf, kader } from './aufstellung.ts';
import { FORMATIONEN } from './formationen.ts';
import { setzeIdee, TAKTIKEN, vorgabenVon } from './taktiken.ts';
import { gegenmittel, type Gegenmittel, type Taktikwerte } from './taktikwirkung.ts';
import { spieleVonVerein } from './spielbuch.ts';
import type { Spiel, Startdaten, Stufe, Trainerprofil, Trainertaktik, Verein, Vorgaben, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

/** So viele Spiele bleibt ein neuer Trainer ohne Ausnahme bei seiner üblichen Taktik. */
export const EINGEWOEHNUNG = 4;
/** Ab diesem Unterschied in Stärkepunkten stellt sich der Außenseiter tiefer auf. */
const UEBERLEGEN = 6;
export interface Vorliebe extends Trainertaktik { andere: string[]; flexibel: number; /** Aus der Kaderdatei, nicht aus dem Namen abgeleitet */ bekannt: boolean }
/** Was unbekannten Trainern zugetraut wird, mit Gewicht. Historische Ideen kommen dort nicht vor. */
const UEBLICH: [string, number][] = [['ausgewogen', 3], ['mittelfeldpressing', 3], ['gegenpressing', 2], ['kontrolle', 2], ['positionsspiel', 1.5], ['umschalten', 2], ['konter', 2], ['kompakt', 2], ['tieferblock', 1], ['fluegelspiel', 2], ['direkt', 2], ['automatismen', 1], ['vertikal', 0.7], ['redbull', 0.7], ['hohelinie', 0.6], ['kickandrush', 0.6], ['cholismo', 0.6], ['ueberladen', 0.5], ['manndeckung', 0.4], ['locken', 0.3]];
const speicher = new Map<string, Vorliebe>();
/** Übliche Taktik eines Trainers. Geschätztes wird jedes Mal gleich berechnet und nicht gespeichert. */
export function vorliebe(name: string, p: Trainerprofil): Vorliebe {
  if (p.stil && TAKTIKEN[p.stil]) return { formation: p.formation, andere: p.andere ?? [], stil: p.stil, pressing: p.pressing, ...(p.vorgaben && { vorgaben: p.vorgaben }), belegt: !!p.belegt, ...(p.quelle && { quelle: p.quelle }), flexibel: p.flexibel ?? 0.4, bekannt: true };
  const k = `${name}/${p.formation}/${p.pressing}`, da = speicher.get(k); if (da) return da;
  const z = new Zufall(streuwert(`taktik/${name}`)), l = UEBLICH.filter(([i]) => TAKTIKEN[i].pressing === p.pressing), stil = z.gewichtet(l, ([i, g]) => g * (TAKTIKEN[i].formationen.includes(p.formation) ? 3 : 1))[0];
  const reihe = p.formation[0], andere = [...new Set([...TAKTIKEN[stil].formationen, ...Object.keys(FORMATIONEN).filter(f => f[0] === reihe)])].filter(f => f !== p.formation), erste = z.aus(andere.slice(0, 5));
  const v: Vorliebe = { formation: p.formation, andere: [erste, z.aus(andere.filter(f => f !== erste))], stil, pressing: p.pressing, belegt: false, flexibel: Math.round(z.next() * 7 + 1) / 10, bekannt: false };
  if (speicher.size > 6000) speicher.clear(); speicher.set(k, v); return v;
}
export const vorliebeVon = (w: Welt, v: Verein): Vorliebe | null => { const p = w.trainer?.[v.trainer]; return p && v.trainer !== w.nutzer ? vorliebe(v.trainer, p) : null; };
/** Was die Mannschaft zurzeit spielt: die übliche Taktik des Trainers oder das System nach einer Umstellung. */
function grund(v: Verein, x: Vorliebe) { const u = v.taktik.umstellung; return u ? { formation: u.formation, stil: u.stil, pressing: TAKTIKEN[u.stil].pressing, vorgaben: undefined } : x; }
function setze(v: Verein, g: { formation: string; stil: string; pressing: Stufe; vorgaben?: Partial<Vorgaben> }) {
  const t = v.taktik; setzeIdee(t, g.stil); t.formation = g.formation; t.pressing = g.pressing; t.ausrichtung = 0; if (g.vorgaben) t.vorgaben = { ...g.vorgaben };
}
/** Ein Trainer fängt an. Er lässt seine übliche Taktik spielen, was vorher war, zählt nicht mehr. */
export function grundtaktik(w: Welt, v: Verein) { const x = vorliebeVon(w, v), t = v.taktik; if (!x || !t.auto) return; delete t.umstellung; delete t.serie; delete t.spiele; delete t.plan; setze(v, x); }

/**
 * Was ein Trainer vor dem Spiel über den Gegner weiß. Bei Mannschaften des Computers ist es deren übliche Taktik, bei deiner nur, was du zuletzt gezeigt hast.
 * `klar`: Wer immer gleich spielt, ist leicht auszurechnen (0 bis 1).
 */
export function beobachtet(w: Welt, id: string): (Taktikwerte & { klar: number }) | null {
  const v = w.vereine[id], x = v && vorliebeVon(w, v); if (!v) return null;
  if (x && v.taktik.auto) { const g = grund(v, x); return { ...vorgabenVon(g), pressing: g.pressing, klar: 1 - x.flexibel * 0.6 }; }
  const l = spieleVonVerein(w, id).flatMap(s => s.erg && s.analyse ? [s.analyse.anfang?.[s.h === id ? 0 : 1] ?? s.analyse.taktik[s.h === id ? 0 : 1]] : []).slice(-5), letzte = l.at(-1); if (!letzte) return null;
  const gleich = (a: typeof letzte) => a.pressing === letzte.pressing && a.vorgaben.linie === letzte.vorgaben.linie && a.vorgaben.passweg === letzte.vorgaben.passweg && a.vorgaben.fokus === letzte.vorgaben.fokus && a.vorgaben.umschalten === letzte.vorgaben.umschalten;
  return { ...letzte.vorgaben, pressing: letzte.pressing, klar: l.filter(gleich).length / 5 };
}
/** Der Matchplan: eine Abweichung von der eigenen Taktik, mit der der Trainer auf diesen Gegner antwortet. Gleiche Spiele ergeben immer denselben Plan. */
export function matchplan(w: Welt, v: Verein, s: Spiel): Gegenmittel | null {
  const x = vorliebeVon(w, v), t = v.taktik; if (!x || !t.auto || (t.spiele ?? 0) < EINGEWOEHNUNG) return null; const er = beobachtet(w, s.h === v.id ? s.a : s.h); if (!er) return null;
  const g = grund(v, x), z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s.id}/${v.id}/plan`)); return z.chance(0.2 + x.flexibel * 0.4 + er.klar * 0.3) ? gegenmittel({ ...vorgabenVon(g), pressing: g.pressing }, er) : null;
}
/** Taktik für das nächste Spiel. Nur für Vereine, deren Trainer der Computer führt. Die Aufstellung folgt danach. */
export function waehleTaktik(w: Welt, v: Verein, s: Spiel) {
  const x = vorliebeVon(w, v), t = v.taktik; if (!x || !t.auto) return; const g = grund(v, x); setze(v, g);
  if ((t.spiele ?? 0) < EINGEWOEHNUNG) return;
  const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${s.id}/${v.id}`)), gegner = w.vereine[s.h === v.id ? s.a : s.h];
  if (x.andere.length && z.chance(x.flexibel * 0.4)) t.formation = z.aus(x.andere);
  const plan = matchplan(w, v, s); if (plan) t.vorgaben = { ...t.vorgaben, ...plan.neu };
  if (gegner && gegner.niveau - v.niveau > UEBERLEGEN && z.chance(0.25 + x.flexibel * 0.6)) { t.vorgaben = { ...t.vorgaben, linie: -1, umschalten: 1 }; t.pressing = Math.max(-1, t.pressing - 1) as Stufe; }
}
const PUNKTE: Record<string, number> = { S: 3, U: 1, N: 0 };
/** Nach dem Spiel: Ergebnis merken und nach fünf Spielen entscheiden, ob das System noch das richtige ist. */
export function werteTaktik(w: Welt, v: Verein, erg: 'S' | 'U' | 'N') {
  const x = vorliebeVon(w, v), t = v.taktik; if (!x || !t.auto) return; t.spiele = (t.spiele ?? 0) + 1; t.serie = ((t.serie ?? '') + erg).slice(-5); if (t.serie.length < 5) return;
  const punkte = [...t.serie].reduce((a, c) => a + PUNKTE[c], 0), z = new Zufall(streuwert(`${w.saat}/${w.datum}/${v.id}/krise`)), meldung = (titel: string, text: string) => { if (v.id === w.verein) nachricht(w, titel, text, false, v.trainer); };
  if (t.umstellung && !t.umstellung.fest) {
    t.serie = '';
    if (punkte >= 7) { t.umstellung.fest = true; meldung('Wir bleiben bei der neuen Taktik', `${punkte} Punkte aus fünf Spielen. Das ${t.umstellung.formation} mit der Idee „${TAKTIKEN[t.umstellung.stil].name}“ passt zu uns, wir spielen so weiter.`); }
    else if (punkte <= 4) { delete t.umstellung; meldung('Zurück zur alten Taktik', `Die Umstellung hat nicht geholfen. Wir spielen wieder im ${x.formation} mit der Idee „${TAKTIKEN[x.stil].name}“.`); }
  } else if (punkte <= 3 && z.chance(0.2 + x.flexibel * 0.6)) { const u = t.umstellung = neuesSystem(x, z, grund(v, x), true); t.serie = ''; meldung('Ich stelle um', `Nur ${punkte} ${punkte === 1 ? 'Punkt' : 'Punkte'} aus fünf Spielen, so geht es nicht weiter. Ab sofort spielen wir im ${u.formation}. Die Idee dahinter: ${TAKTIKEN[u.stil].name}.`); }
}
/** Verwandte Idee und andere Formation. In der Krise wird es eher vorsichtiger. */
function neuesSystem(x: Vorliebe, z: Zufall, jetzt: { formation: string; stil: string }, krise: boolean) {
  const gruppe = TAKTIKEN[jetzt.stil].gruppe, stil = z.gewichtet(UEBLICH.filter(([i]) => i !== jetzt.stil), ([i, g]) => g * (TAKTIKEN[i].gruppe === gruppe ? 4 : 1) * (krise && ['Defensive', 'Umschalten'].includes(TAKTIKEN[i].gruppe) ? 2 : 1))[0];
  const l = [...new Set([x.formation, ...x.andere, ...TAKTIKEN[stil].formationen])].filter(f => f !== jetzt.formation); return { formation: z.aus(l), stil };
}
/** Im Sommer entwickeln manche Trainer ihre Taktik weiter. Alte Serien zählen nicht mehr. */
export function sommertaktik(w: Welt) {
  for (const v of Object.values(w.vereine)) {
    const x = vorliebeVon(w, v), t = v.taktik; if (!x || !t.auto) continue; delete t.serie; if (t.umstellung && !t.umstellung.fest) delete t.umstellung;
    const z = new Zufall(streuwert(`${w.saat}/${w.saison}/${v.id}/sommer`));
    if ((t.spiele ?? 0) > 20 && z.chance(0.04 + x.flexibel * 0.16)) { const u = t.umstellung = { ...neuesSystem(x, z, grund(v, x), false), fest: true }; if (v.id === w.verein) nachricht(w, 'Neue Ideen für die neue Saison', `Ich möchte unser Spiel weiterentwickeln. Wir beginnen im ${u.formation} mit der Idee „${TAKTIKEN[u.stil].name}“.`, false, v.trainer); }
    setze(v, grund(v, x));
  }
}
/** Trägt die Taktiken echter Trainer aus der Kaderdatei ein. Bereits bekannte bleiben, wie sie sind, damit laufende Karrieren ihre Entwicklung behalten. */
export function uebernimmTrainer(w: Welt, d: Startdaten) {
  if (!d.trainer || !w.trainer) return; const neu = new Set<string>();
  for (const [name, q] of Object.entries(d.trainer)) {
    const p = Object.hasOwn(w.trainer, name) ? w.trainer[name] : undefined; if (!p || p.stil || name === w.nutzer || !FORMATIONEN[q.formation] || !TAKTIKEN[q.stil]) continue;
    const andere = (q.andere ?? []).filter(f => FORMATIONEN[f]); Object.assign(p, { formation: q.formation, pressing: q.pressing, stil: q.stil, belegt: q.belegt, flexibel: Math.min(0.8, 0.2 + andere.length * 0.2), ...(andere.length && { andere }), ...(q.vorgaben && { vorgaben: q.vorgaben }), ...(q.quelle && { quelle: q.quelle }) }); neu.add(name);
  }
  for (const v of Object.values(w.vereine)) if (neu.has(v.trainer) && v.taktik.auto) { const alt = v.taktik.formation; grundtaktik(w, v); if (v.taktik.formation !== alt) Object.assign(v.taktik, besteElf(kader(w, v.id), v.taktik.formation)); }
}
