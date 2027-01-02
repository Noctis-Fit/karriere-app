/**
 * Medizinische Abteilung: Diagnosen, Reha, Belastungssteuerung und Rückfälle.
 * Häufigkeit, Ausfallzeit und Rückfallquote der Verletzungen folgen der Verletzungsstudie der UEFA (16 Spielzeiten, pmc.ncbi.nlm.nih.gov/articles/PMC7146935).
 * Insgesamt gibt es im Spiel bewusst weniger Ausfälle als dort. Wirkung von Reha, Ärzten und Spezialisten ist gewählt.
 * Für alle Vereine gelten dieselben Verletzungen und Rückfälle. Diagnose, Reha und Krankenakte gibt es beim eigenen Verein.
 */
import { kader } from './aufstellung.ts';
import { anfaellig, belastung, risiko } from './belastung.ts';
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { buche, stufe } from './finanzen.ts';
import { nachVerletzung } from './lebenslauf.ts';
import { geschuetzt } from './schutz.ts';
import { einfluss } from './stab.ts';
import { binIch, coacht, istSpieler, unterChef } from './trainerteam.ts';
import type { Koerperteil, Medizin, Rehaplan, Spieler, Verletzung, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const TEILE: Record<Koerperteil, { name: string; verdacht: string }> = {
  oberschenkel: { name: 'Oberschenkel', verdacht: 'Oberschenkelverletzung' }, wade: { name: 'Wade', verdacht: 'Wadenverletzung' }, leiste: { name: 'Leiste', verdacht: 'Leistenverletzung' }, knie: { name: 'Knie', verdacht: 'Knieverletzung' },
  sprunggelenk: { name: 'Sprunggelenk', verdacht: 'Sprunggelenksverletzung' }, fuss: { name: 'Fuß', verdacht: 'Fußverletzung' }, ferse: { name: 'Achillessehne', verdacht: 'Verletzung an der Achillessehne' }, ruecken: { name: 'Rücken', verdacht: 'Rückenverletzung' }, kopf: { name: 'Kopf', verdacht: 'Kopfverletzung' },
};
/** Name, Körperteil, Tage von und bis, Gewicht im Spiel und im Training, Rückfallquote */
const ARTEN: [string, Koerperteil, number, number, number, number, number][] = [
  ['Prellung', 'oberschenkel', 3, 9, 9, 4, 0.02], ['Prellung', 'fuss', 3, 9, 5, 3, 0.04], ['Prellung', 'knie', 3, 9, 4, 2, 0.03],
  ['Muskelverhärtung', 'oberschenkel', 3, 9, 5, 7, 0.16], ['Muskelverhärtung', 'wade', 3, 9, 1.5, 2, 0.15],
  ['Muskelfaserriss', 'oberschenkel', 9, 30, 15, 14, 0.17], ['Muskelfaserriss', 'wade', 9, 28, 4, 4, 0.14], ['Muskelbündelriss', 'oberschenkel', 35, 60, 1.2, 0.8, 0.18],
  ['Adduktorenzerrung', 'leiste', 5, 24, 8, 10, 0.18], ['Bänderdehnung', 'sprunggelenk', 5, 21, 7, 6, 0.14], ['Bänderriss im Sprunggelenk', 'sprunggelenk', 30, 65, 1.8, 0.9, 0.14],
  ['Innenbandverletzung', 'knie', 12, 42, 4.2, 2.4, 0.1], ['Meniskusriss', 'knie', 28, 75, 0.8, 0.6, 0.23], ['Knorpelschaden', 'knie', 20, 85, 1, 1.1, 0.36], ['Kreuzbandriss', 'knie', 180, 250, 1, 0.5, 0.07],
  ['Mittelfußbruch', 'fuss', 60, 100, 0.7, 0.4, 0.15], ['Reizung der Achillessehne', 'ferse', 6, 32, 1.4, 2.6, 0.38], ['Rückenbeschwerden', 'ruecken', 3, 15, 1.4, 2.6, 0.19],
];
export const PLAENE: Record<Rehaplan, { name: string; text: string; zeit: number; rueck: number }> = {
  vorsichtig: { name: 'Vorsichtig', text: 'Dauert ein Viertel länger, halbiert das Rückfallrisiko.', zeit: 1.25, rueck: 0.5 }, normal: { name: 'Normal', text: 'Die übliche Dauer.', zeit: 1, rueck: 1 }, zuegig: { name: 'Zügig', text: 'Ein Fünftel kürzer, doppeltes Rückfallrisiko.', zeit: 0.8, rueck: 2 },
};
/** So lange nach der Rückkehr ist ein Spieler noch anfällig */
const NACHWIRKUNG = 60; const quote = (art: string, teil?: Koerperteil) => ARTEN.find(a => a[0] === art && (!teil || a[1] === teil))?.[6] ?? 0.1;
/** Würfelt eine Verletzung ohne Folgen für die Spielwelt (auch für Jugendspiele). */
export function wuerfleVerletzung(z: Zufall, x: { kopf?: boolean; training?: boolean } = {}): { art: string; teil: Koerperteil; tage: number } {
  if (x.kopf) return { art: 'Gehirnerschütterung', teil: 'kopf', tage: z.zahl(7, 14) }; const a = z.gewichtet(ARTEN, a => a[x.training ? 5 : 4]); return { art: a[0], teil: a[1], tage: z.zahl(a[2], a[3]) };
}
export function medizinVon(w: Welt): Medizin {
  if (w.medizin?.verein !== w.verein) w.medizin = { verein: w.verein, geschont: [], akte: w.medizin?.akte.filter(a => binIch(w, a.id)) ?? [] }; return w.medizin;
}
/** Wer über Reha und Belastung dieses Spielers bestimmt: wer die Mannschaft führt, als Fußballer nur über sich selbst */
export const darfBehandeln = (w: Welt, id: string) => !!w.verein && w.spieler[id]?.verein === w.verein && !w.spieler[id].leiheAn && (binIch(w, id) || !istSpieler(w) && (coacht(w) || !unterChef(w)));
const betreut = (w: Welt, s: Spieler) => !!w.verein && s.verein === w.verein && !s.leiheAn;
const wuerfel = (w: Welt, s: Spieler, was: string) => new Zufall(streuwert(`${w.saat}/${w.datum}/${s.id}/${was}`));

/** Ein Spieler verletzt sich. Beim eigenen Verein steht zuerst nur ein Verdacht fest, die genaue Diagnose folgt nach ein bis drei Tagen. */
export function verletze(w: Welt, s: Spieler, x: { kopf?: boolean; training?: boolean; wo?: string } = {}) {
  const z = wuerfel(w, s, 'verletzung'), alt = x.kopf ? null : anfaellig(s, w.datum), rueck = !!alt && z.chance(klemme(alt.k * 3, 0.05, 0.85)), neu = rueck ? { art: alt!.art, teil: alt!.teil, tage: 0 } : wuerfleVerletzung(z, x);
  if (rueck) { const a = ARTEN.find(a => a[0] === neu.art && a[1] === neu.teil) ?? ARTEN[0]; neu.tage = z.zahl(a[2], a[3]) * 1.2; }
  const tage = Math.max(3, Math.round(neu.tage * (1.15 - stufe(w, s.verein, 'medizin') * 0.05 - einfluss(w, s.verein, 'arzt') * 0.08))), eigen = betreut(w, s);
  const v: Verletzung = s.verletzt = { art: neu.art, teil: neu.teil, seit: w.datum, bis: plusTage(w.datum, tage), ...(rueck && { rueckfall: true as const }) }; delete s.anfaellig;
  const wo = x.wo ? `${x.wo} ` : ''; if (!eigen) { nachVerletzung(w, s, tage); return; }
  const m = medizinVon(w); m.geschont = m.geschont.filter(id => id !== s.id);
  if (tage >= 10 && !x.kopf) {
    // Je besser der Arzt, desto näher liegt die erste Schätzung. Nach oben irrt man sich eher.
    const gut = klemme(0.34 - einfluss(w, s.verein, 'arzt') * 0.1 - (stufe(w, s.verein, 'medizin') - 3) * 0.03, 0.12, 0.5), schaetzung = Math.max(5, Math.round(tage * (1 + (z.next() * 2 - 0.9) * gut)));
    v.echt = { art: v.art, bis: v.bis, klar: plusTage(w.datum, z.zahl(1, 3)) }; v.art = TEILE[neu.teil].verdacht; v.bis = plusTage(w.datum, schaetzung);
    nachricht(w, `${s.name} fällt aus`, `${wo}Erster Befund: ${v.art}. Am ${zeige(v.echt.klar)} folgt die genaue Diagnose. Erste Schätzung: Rückkehr um den ${zeige(v.bis)}.`, false, 'Mannschaftsarzt');
  } else { nachricht(w, `${s.name} fällt aus`, `${wo}Diagnose: ${v.art}${rueck ? ', ein Rückfall' : ''}. Voraussichtliche Rückkehr am ${zeige(v.bis)}.`, false, 'Mannschaftsarzt'); nachVerletzung(w, s, tage); }
  w.post[0].spieler = s.id;
}
/** Jeden Tag für verletzte Spieler. Gibt true zurück, sobald der Spieler wieder gesund ist. */
export function heiltag(w: Welt, s: Spieler): boolean {
  const v = s.verletzt!; if (v.echt && (v.echt.klar <= w.datum || !betreut(w, s))) {
    const e = v.echt; delete v.echt; v.art = e.art; v.bis = e.bis; const tage = tageZwischen(w.datum, v.bis);
    if (betreut(w, s)) { nachricht(w, `Diagnose bei ${s.name}: ${v.art}`, `Die Untersuchung ist abgeschlossen.${v.rueckfall ? ' Es ist ein Rückfall, die alte Verletzung war noch nicht ausgeheilt.' : ''} Voraussichtliche Rückkehr am ${zeige(v.bis)}.${darfBehandeln(w, s.id) && tage >= 10 ? ' Unter „Medizin“ kannst du die Reha bestimmen.' : ''}`, tage >= 28, 'Mannschaftsarzt'); w.post[0].spieler = s.id; }
    nachVerletzung(w, s, tageZwischen(v.seit ?? w.datum, v.bis));
  }
  if (v.bis > w.datum) return false; gesund(w, s, 1); return true;
}
function gesund(w: Welt, s: Spieler, hast: number) {
  const v = s.verletzt!, tage = v.seit ? tageZwischen(v.seit, w.datum) : 0, eigen = betreut(w, s);
  if (v.teil && v.teil !== 'kopf') {
    // Trainer anderer Vereine entscheiden unterschiedlich: Jeder fünfte Spieler kommt früh zurück, jeder fünfte besonders ausgeruht.
    const plan = eigen ? PLAENE[v.plan ?? 'normal'].rueck : [0.5, 1, 1, 1, 2][(streuwert(`${s.id}/${v.seit}`) >>> 0) % 5], k = quote(v.art, v.teil) * plan * hast * (v.spezialist ? 0.7 : 1) * (1.12 - stufe(w, s.verein, 'medizin') * 0.04 - einfluss(w, s.verein, 'physio') * 0.2);
    s.anfaellig = { art: v.art, teil: v.teil, k: Math.round(klemme(k, 0.01, 0.9) * 100) / 100, bis: plusTage(w.datum, NACHWIRKUNG) };
  }
  if (eigen && v.seit && !geschuetzt(w, s)) { const m = medizinVon(w); m.akte.unshift({ id: s.id, art: v.art, teil: v.teil ?? 'knie', von: v.seit, bis: w.datum, tage, ...(v.rueckfall && { rueckfall: true as const }) }); if (m.akte.length > 200) m.akte.length = 200; }
  s.verletzt = null; s.fit = 72 + einfluss(w, s.verein, 'physio') * 6;
}
const KLINIK = 0.012;
/** Kosten für einen Spezialisten: richten sich nach dem Gehalt, mindestens 10.000 Euro */
export const spezialistKosten = (s: Spieler) => Math.max(10_000, Math.round(s.gehalt * KLINIK / 1000) * 1000);
/** Wie weit die Reha ist, 0 bis 1 */
export const rehastand = (w: Welt, v: Verletzung) => v.seit ? klemme(tageZwischen(v.seit, w.datum) / Math.max(1, tageZwischen(v.seit, v.bis)), 0, 1) : 0;
export const PHASEN = ['Ruhe', 'Aufbau', 'Lauftraining', 'Mannschaftstraining'] as const;
export const phase = (w: Welt, v: Verletzung) => { const x = rehastand(w, v); return v.echt || x < 0.25 ? 0 : x < 0.6 ? 1 : x < 0.85 ? 2 : 3; };
/** Warum sich die Reha gerade nicht ändern lässt */
export function rehahindernis(w: Welt, s: Spieler): string | null {
  const v = s.verletzt; if (!v) return `${s.name} ist nicht verletzt.`; if (!darfBehandeln(w, s.id)) return 'Darüber entscheidet der Trainer.'; if (v.echt) return 'Erst muss die genaue Diagnose feststehen.'; if (!v.seit || s.karriereende?.grund === 'verletzung') return 'Hier lässt sich nichts mehr ändern.';
  if (v.teil === 'kopf') return 'Nach einer Gehirnerschütterung gilt ein fester Ablauf bis zur Rückkehr.'; return tageZwischen(w.datum, v.bis) < 4 ? 'Die Reha ist fast abgeschlossen.' : null;
}
/** Ändert das Tempo der Reha. Der Rest der Ausfallzeit wird neu berechnet. */
export function setzeReha(w: Welt, id: string, plan: Rehaplan) {
  const s = w.spieler[id], g = s ? rehahindernis(w, s) : 'Diesen Spieler gibt es nicht.'; if (g) throw new Error(g); if (!PLAENE[plan]) throw new Error('Diesen Plan gibt es nicht.'); const v = s.verletzt!, alt = v.plan ?? 'normal'; if (alt === plan) return;
  if (v.gewechselt) throw new Error('Der Plan wurde schon geändert.');
  v.bis = plusTage(w.datum, Math.max(3, Math.round(tageZwischen(w.datum, v.bis) * PLAENE[plan].zeit / PLAENE[alt].zeit))); v.plan = plan; v.gewechselt = true;
}
export function spezialisthindernis(w: Welt, s: Spieler): string | null {
  const g = rehahindernis(w, s); if (g) return g; if (istSpieler(w)) return 'Darüber entscheidet der Verein.'; if (s.verletzt!.spezialist) return 'Ein Spezialist behandelt schon.'; if (tageZwischen(w.datum, s.verletzt!.bis) < 21) return 'Das lohnt sich erst ab drei Wochen Ausfall.';
  return w.vereine[w.verein].konto < spezialistKosten(s) ? 'Das Budget reicht dafür nicht.' : null;
}
export function holeSpezialist(w: Welt, id: string) {
  const s = w.spieler[id], g = s ? spezialisthindernis(w, s) : 'Diesen Spieler gibt es nicht.'; if (g) throw new Error(g); const v = s.verletzt!; buche(w.vereine[w.verein], 'betrieb', -spezialistKosten(s)); v.spezialist = true; v.bis = plusTage(w.datum, Math.round(tageZwischen(w.datum, v.bis) * 0.9));
}
export function rueckkehrhindernis(w: Welt, s: Spieler): string | null {
  const v = s.verletzt; if (!v || !darfBehandeln(w, s.id) || v.echt || !v.seit || v.teil === 'kopf' || s.karriereende?.grund === 'verletzung') return 'Das geht zurzeit nicht.'; return phase(w, v) < 3 ? 'Erst im Mannschaftstraining möglich.' : null;
}
/** Holt einen Spieler aus dem Mannschaftstraining vorzeitig zurück. Ihm fehlt Fitness, und das Rückfallrisiko steigt auf das Zweieinhalbfache. */
export function holeZurueck(w: Welt, id: string) { const s = w.spieler[id], g = s ? rueckkehrhindernis(w, s) : 'Diesen Spieler gibt es nicht.'; if (g) throw new Error(g); gesund(w, s, 2.5); s.fit = Math.min(s.fit, 62); }

export const HOECHSTENS_SCHONEN = 6;
export const geschont = (w: Welt, id: string) => w.medizin?.verein === w.verein && w.medizin.geschont.includes(id);
/** Weniger Training: schnellere Erholung und weniger Trainingsverletzungen, dafür entwickelt sich der Spieler langsamer. */
export function schone(w: Welt, id: string, an: boolean) {
  const s = w.spieler[id]; if (!s || !darfBehandeln(w, id)) throw new Error('Darüber entscheidet der Trainer.'); const m = medizinVon(w); m.geschont = m.geschont.filter(x => x !== id && w.spieler[x]?.verein === w.verein);
  if (!an) return; if (s.verletzt) throw new Error(`${s.name} ist verletzt.`); if (m.geschont.length >= HOECHSTENS_SCHONEN) throw new Error(`Du kannst höchstens ${HOECHSTENS_SCHONEN} Spieler gleichzeitig schonen.`); m.geschont.push(id);
}
/** Zusätzliche Erholung am Tag und Faktor für die Entwicklung im Monat */
export const schonerholung = (w: Welt, s: Spieler) => s.verein === w.verein && geschont(w, s.id) ? 1.2 : 0;
export const schonentwicklung = (w: Welt, s: Spieler) => s.verein === w.verein && geschont(w, s.id) ? 0.5 : 1;
/** Verletzungen im Training je Spieler und Woche */
const TRAININGSRISIKO = 0.0085;
/** Montags: Trainingsverletzungen bei allen Vereinen und ein Hinweis auf gefährdete eigene Spieler */
export function medizinwoche(w: Welt) {
  const monat = w.datum.slice(5, 7); if (monat === '06') return; const z = new Zufall(streuwert(`${w.saat}/${w.datum}/training`));
  for (const s of Object.values(w.spieler)) {
    if (!s.verein || s.leiheAn) continue; const p = z.next(); if (p > 0.05 || s.verletzt || s.abgestellt || binIch(w, s.id)) continue; if (p < TRAININGSRISIKO * risiko(s, w.datum) * (s.verein === w.verein && geschont(w, s.id) ? 0.4 : 1)) verletze(w, s, { training: true, wo: 'Im Training verletzt.' });
  }
  if (!w.verein || !coacht(w)) return; const m = medizinVon(w); if (m.gewarnt && tageZwischen(m.gewarnt, w.datum) < 21) return;
  const k = kader(w, w.verein).filter(s => !s.verletzt && !s.abgestellt && !geschuetzt(w, s) && !geschont(w, s.id) && risikostufe(risiko(s, w.datum)) === 'hoch').sort((a, b) => risiko(b, w.datum) - risiko(a, w.datum)).slice(0, 3); if (!k.length) return;
  m.gewarnt = w.datum; const a = anfaellig(k[0], w.datum); nachricht(w, `Verletzungsrisiko: ${k[0].name}`, `${a ? `Die alte Verletzung (${a.art}) ist noch nicht vergessen.` : belastung(k[0], w.datum) > 3 ? 'Die vielen Spiele hinterlassen Spuren.' : 'Die Fitnesswerte machen mir Sorgen.'} Eine Pause oder weniger Training würde helfen.${k.length > 1 ? ` Gefährdet sind auch: ${k.slice(1).map(s => s.name).join(', ')}.` : ''}`, false, 'Athletiktrainer'); w.post[0].spieler = k[0].id;
}
export const risikostufe = (r: number) => r < 1.15 ? 'niedrig' as const : r < 1.6 ? 'erhöht' as const : 'hoch' as const;
export const lastname = (n: number) => n < 1.2 ? 'niedrig' as const : n < 2.7 ? 'normal' as const : n < 3.7 ? 'hoch' as const : 'sehr hoch' as const;
