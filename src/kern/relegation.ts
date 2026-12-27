/** Relegation: Hin- und Rückspiel zwischen dem Drittletzten der oberen und dem Dritten der unteren Liga. */
import { plusTage, zeige } from './datum.ts';
import { aufstiegsregel, relegationspaar } from './regeln.ts';
import { staerke } from './staerke.ts';
import { tabelle } from './tabelle.ts';
import type { Spiel, Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import type { Zufall } from './zufall.ts';

const kennung = (liga: string) => `rel-${liga}`;
export const alleTabellen = (w: Welt) => Object.fromEntries(w.ligen.map(l => [l.id, tabelle(l.vereine, w.spiele.filter(s => s.liga === l.id))]));

/** Am 26. Mai stehen die Tabellen fest. Dann werden die Relegationsspiele angesetzt. */
export function planeRelegation(w: Welt) {
  if (w.datum.slice(5) !== '05-26') return;
  const t = alleTabellen(w);
  for (const oben of w.ligen) {
    const unten = w.ligen.find(l => l.land === oben.land && l.stufe === oben.stufe + 1); if (!unten || !aufstiegsregel(oben.land).relegation) continue;
    const p = relegationspaar(t[oben.id], t[unten.id], w.vereine, oben.land); if (!p) continue;
    const [o, u] = p, tag1 = plusTage(w.datum, oben.stufe), basis = { liga: kennung(oben.id), erg: null };
    const neu: Spiel[] = [{ ...basis, id: `${basis.liga}-${w.saison}-1`, tag: 1, runde: 'Relegation, Hinspiel', datum: tag1, h: o, a: u }, { ...basis, id: `${basis.liga}-${w.saison}-2`, tag: 2, runde: 'Relegation, Rückspiel', datum: plusTage(tag1, 4), h: u, a: o }];
    w.spiele.push(...neu);
    if (p.includes(w.verein)) nachricht(w, 'Wir spielen in der Relegation', `Es geht gegen ${vereinsName(w, o === w.verein ? u : o)}. Hinspiel am ${zeige(neu[0].datum)}, Rückspiel am ${zeige(neu[1].datum)}. Der Sieger spielt nächste Saison in der ${oben.name}.`, true, 'Vorstand');
  }
  w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));
}
/** Steht es nach Hin- und Rückspiel gleich, entscheidet direkt ein Elfmeterschießen (vereinfacht, ohne Verlängerung). */
export function entscheideRueckspiel(w: Welt, s: Spiel, z: Zufall) {
  if (!s.liga.startsWith('rel-') || s.tag !== 2) return;
  const hin = w.spiele.find(x => x.liga === s.liga && x.tag === 1)!; if (s.erg![0] + hin.erg![1] !== s.erg![1] + hin.erg![0]) return;
  const quote = (v: string, g: string) => { const e = w.vereine[v].taktik.elf.flatMap(i => i && w.spieler[i] ? [w.spieler[i]] : []), tw = w.vereine[g].taktik.elf.flatMap(i => i && w.spieler[i]?.pos === 'TW' ? [w.spieler[i]] : [])[0]; return 0.76 + ((e.length ? e.reduce((n, x) => n + x.attr[4] * 0.5 + x.attr[22] * 0.5, 0) / e.length : 60) - (tw ? staerke(tw) : 60)) * 0.003; };
  const q = [quote(s.h, s.a), quote(s.a, s.h)], tore: [number, number] = [0, 0];
  for (let i = 0; i < 5; i++) { for (const k of [0, 1] as const) { if (z.chance(q[k])) tore[k]++; const rest = [5 - i - 1, 5 - i - (k ? 1 : 0)]; if (tore[0] > tore[1] + rest[1] || tore[1] > tore[0] + rest[0]) { s.elfer = tore; return; } } }
  while (tore[0] === tore[1]) { const a = z.chance(q[0]), b = z.chance(q[1]); if (a) tore[0]++; if (b) tore[1]++; }
  s.elfer = tore;
}
/** Sieger je oberer Liga, sobald das Rückspiel gespielt ist. */
export function relegationssieger(w: Welt): Record<string, string> {
  const r: Record<string, string> = {};
  for (const l of w.ligen) {
    const [hin, rueck] = [1, 2].map(n => w.spiele.find(s => s.liga === kennung(l.id) && s.tag === n)); if (!hin?.erg || !rueck?.erg) continue;
    const d = rueck.erg[0] + hin.erg[1] - rueck.erg[1] - hin.erg[0] || rueck.elfer![0] - rueck.elfer![1]; r[l.id] = d > 0 ? rueck.h : rueck.a;
  }
  return r;
}
