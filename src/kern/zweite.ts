/**
 * Erste und zweite Mannschaft eines Vereins. Spieler dürfen jederzeit ohne Transfer zwischen beiden wechseln.
 * Zweitvertretungen erkennt man am Feld `hauptverein`.
 */
import { kader, mitKaderspeicher, wechsleImSpeicher } from './aufstellung.ts';
import { alter } from './datum.ts';
import { staerke } from './staerke.ts';
import type { Spieler, Welt } from './typen.ts';
import { istU21, zuAltFuerU21 } from './u21.ts';
import { nachricht, vereinsName } from './welt.ts';
import { vergiss } from './taktiken.ts';

const KLEINSTER = 18, GROESSTER = 36;
/** Die andere Mannschaft desselben Vereins, falls beide im Spiel sind. */
export function partner(w: Welt, verein: string): string | null {
  let m = paare.get(w.vereine);
  if (!m) { paare.set(w.vereine, m = new Map()); for (const v of Object.values(w.vereine)) if (v.hauptverein && w.vereine[v.hauptverein]) { m.set(v.id, v.hauptverein); m.set(v.hauptverein, v.id); } }
  return m.get(verein) ?? null;
}
/** Welche Mannschaften zusammengehören, ändert sich im Spiel nie. */
const paare = new WeakMap<object, Map<string, string>>();
/** Warum der Nutzer diesen Spieler nicht zwischen den Mannschaften verschieben kann. null heißt erlaubt. */
export function verschiebeGrund(w: Welt, s: Spieler): string | null {
  const nach = s.verein && partner(w, s.verein); if (!nach || (s.verein !== w.verein && nach !== w.verein)) return 'Dieser Spieler gehört zu keiner deiner Mannschaften.';
  if (istU21(w, nach) && zuAltFuerU21(w, s)) return `${s.name} ist für die U21 zu alt.`;
  if (s.leiheAn) return `${s.name} ist derzeit verliehen.`;
  const k = kader(w, s.verein!);
  if (k.length <= KLEINSTER) return `${vereinsName(w, s.verein!)} braucht mindestens ${KLEINSTER} Spieler.`;
  if (s.pos === 'TW' && k.filter(x => x.pos === 'TW').length <= 1) return `${vereinsName(w, s.verein!)} braucht einen Torhüter.`;
  if (kader(w, nach).length >= GROESSTER) return `Der Kader von ${vereinsName(w, nach)} ist mit ${GROESSTER} Spielern voll.`;
  // Wer nur die zweite Mannschaft führt, bekommt keine Stammkräfte der ersten.
  if (s.verein !== w.verein && !w.vereine[s.verein!].hauptverein && rang(k, s) < 18) return `${s.name} wird in der ersten Mannschaft gebraucht.`;
  return null;
}
const rang = (k: Spieler[], s: Spieler) => k.filter(x => staerke(x) > staerke(s)).length;

export function verschiebe(w: Welt, s: Spieler) {
  const von = w.vereine[s.verein!], nach = partner(w, von.id)!, t = von.taktik;
  t.elf = t.elf.map(i => i === s.id ? null : i); t.bank = t.bank.filter(i => i !== s.id); vergiss(t, s.id);
  const nummern = new Set(kader(w, nach).map(k => k.nr)); if (!s.nr || nummern.has(s.nr)) { s.nr = 2; while (nummern.has(s.nr)) s.nr++; }
  wechsleImSpeicher(s, nach); delete s.versprochen;
  for (const x of w.wechsel) if (!x.vollzogen && x.spieler === s.id) x.von = nach;
  w.angebote = w.angebote.filter(a => a.spieler !== s.id || nach === w.verein);
}
/** Einmal im Monat verteilen KI-Vereine ihre Spieler neu. Führt der Nutzer die erste Mannschaft, entscheidet er selbst. */
export function betreueZweite(w: Welt) { mitKaderspeicher(() => betreue(w)); }
function betreue(w: Welt) {
  for (const z of Object.values(w.vereine)) {
    const erste = z.hauptverein; if (!erste || !w.vereine[erste] || erste === w.verein) continue;
    const u21 = istU21(w, z.id), eins = () => kader(w, erste).sort((a, b) => staerke(b) - staerke(a)), zwei = () => kader(w, z.id).sort((a, b) => staerke(b) - staerke(a));
    const bewege = (s: Spieler, hoch: boolean) => { verschiebe(w, s); if (z.id === w.verein) nachricht(w, hoch ? `${s.name} rückt auf` : `${s.name} kommt zu uns`, hoch ? `${vereinsName(w, erste)} holt ${s.name} in die erste Mannschaft.` : `${s.name} soll bei uns Spielpraxis sammeln.`, false, 'Sportliche Leitung'); };
    // Hoch: wer zu den besten 18 der ersten Mannschaft gehören würde, oder wenn dort Spieler fehlen.
    for (let i = 0; i < 3; i++) {
      const e = eins(), l = zwei(); if (l.length <= 20) break;
      const tw = e.filter(s => s.pos === 'TW').length < 2, not = e.filter(s => !s.verletzt).length < 18, grenze = staerke(e[Math.min(17, e.length - 1)]);
      const s = tw ? l.find(x => x.pos === 'TW') : l.find(x => (x.pos !== 'TW' || rang(e.filter(y => y.pos === 'TW'), x) === 0) && (not || (staerke(x) > grenze && e.length < 30))); if (!s) break; bewege(s, true);
    }
    // Runter: junge Spieler ohne Aussicht auf Einsätze.
    for (let i = 0; i < 4; i++) {
      const e = eins(), l = zwei(), eng = l.length < 20; if (e.length <= 22 || l.length >= (eng ? 36 : 30) || (e.length <= 24 && !eng)) break;
      const s = [...e].reverse().find(x => !x.leiheVon && !(u21 && zuAltFuerU21(w, x)) && alter(x.geb, w.datum) <= (eng ? 23 : 21) && rang(e, x) >= 20 && (x.pos !== 'TW' || e.filter(y => y.pos === 'TW').length > 3)); if (!s) break; bewege(s, false);
    }
  }
}
