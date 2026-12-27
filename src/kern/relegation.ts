/** Entscheidungsspiele nach der Saison: Relegation, Aufstiegsspiele und die Teilung einer Liga in Gruppen. */
import { plusTage, zeige } from './datum.ts';
import { alleSpieltage, aufstiegsplaetze, aufstiegsregel, hauptrunde, mitOberem, teilung, type Paarung, type Teilnehmer } from './regeln.ts';
import { paarungen } from './spielplan.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import type { Liga, Spiel, TabellenZeile, Welt } from './typen.ts';
import { ligatermine, nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const kennung = (liga: string) => `rel-${liga}`;
export const alleTabellen = (w: Welt) => Object.fromEntries(w.ligen.map(l => [l.id, ligatabelle(l, w.spiele)]));
const fertig = (w: Welt, l: Liga) => { let n = 0; for (const s of w.spiele) if (s.liga === l.id) { if (!s.erg) return false; n = Math.max(n, s.tag); } const t = teilung(l); return !t || n >= alleSpieltage(t); };
const sortiere = (w: Welt) => w.spiele.sort((a, b) => a.datum.localeCompare(b.datum));

/** Nach der Hauptrunde: Ligen mit Teilung bekommen ihre Gruppenspiele. */
export function planeGruppen(w: Welt) {
  let neu = false;
  for (const l of w.ligen) {
    const t = teilung(l); if (!t) continue; const n = hauptrunde(t); let offen = false, da = false, letztes = '';
    for (const s of w.spiele) if (s.liga === l.id) { if (s.tag > n) { da = true; break; } if (!s.erg) { offen = true; break; } if (s.datum > letztes) letztes = s.datum; }
    if (da || offen || !letztes) continue;
    const termine = ligatermine(w, l).slice(n), tab = ligatabelle(l, w.spiele); let ab = 0;
    for (const g of t.gruppen) {
      const v = tab.slice(ab, ab + g.plaetze).map(z => z.verein), z = new Zufall(streuwert(`${w.saat}/${w.saison}/${l.id}/${g.name}`)); ab += g.plaetze;
      paarungen(v, z).slice(0, (g.plaetze - 1) * g.durchgaenge).forEach((tag, i) => tag.forEach(([h, a], j) => w.spiele.push({ id: `${l.id}-${w.saison}-${g.name}-${i}-${j}`, liga: l.id, tag: n + i + 1, runde: `${g.name}, ${i + 1}. Spieltag`, datum: termine[i], h, a, erg: null })));
      if (v.includes(w.verein)) nachricht(w, `Wir spielen in der ${g.name}`, `Die Hauptrunde der ${l.name} ist beendet. Es geht mit allen Punkten weiter gegen ${v.filter(x => x !== w.verein).map(x => vereinsName(w, x)).join(', ')}.`, true, 'Vorstand');
    }
    neu = true;
  }
  if (neu) sortiere(w);
}
const spieleVon = (w: Welt, liga: string, paar: string) => w.spiele.filter(s => s.liga === kennung(liga) && (s.paar ?? 'R') === paar);
/** Sieger einer Paarung, sobald alle Spiele beendet sind. */
function siegerVon(l: Spiel[], spiele: number): string | null {
  if (l.length < spiele || l.some(s => !s.erg)) return null;
  const r = l.at(-1)!, hin = l.length > 1 ? l[0] : null, d = r.erg![0] - r.erg![1] + (hin ? hin.erg![1] - hin.erg![0] : 0) || (r.elfer ? r.elfer[0] - r.elfer[1] : r.vorteil === r.a ? -1 : 1);
  return d > 0 ? r.h : r.a;
}
function loeseAuf(w: Welt, liga: string, x: Teilnehmer, reihe: string[], oben: TabellenZeile[], direkt: number, runden: Paarung[][]): string | null {
  if (typeof x === 'number') return reihe[x - 1] ?? null; if (x === 'oben') return oben.at(-direkt - 1)?.verein ?? null;
  const [art, l] = x.split(':'), s = l.split(',').map(id => siegerVon(spieleVon(w, liga, id), runden.flat().find(p => p.id === id)!.spiele)); if (s.some(v => !v)) return null;
  const nach = (s as string[]).sort((a, b) => reihe.indexOf(a) - reihe.indexOf(b)); return art === 'schlechter' ? nach.at(-1)! : nach[0];
}
/** Setzt die nächste Runde an, sobald die Tabellen feststehen und die vorige Runde beendet ist. */
export function planeRelegation(w: Welt) {
  const heute = w.datum.slice(5); if (heute < '05-01' || heute > '06-26') return; let neu = false;
  for (const oben of w.ligen) {
    const unten = w.ligen.find(l => l.land === oben.land && l.stufe === oben.stufe + 1), r = aufstiegsregel(oben.land); if (!unten || !r.runden.length) continue;
    const runde = r.runden.findIndex(x => x.some(p => !spieleVon(w, oben.id, p.id).length)); if (runde < 0) continue;
    if (runde && r.runden[runde - 1].some(p => !siegerVon(spieleVon(w, oben.id, p.id), p.spiele))) continue;
    if (!runde && (!fertig(w, unten) || (mitOberem(r) && !fertig(w, oben)))) continue;
    if (r.runden[runde].some(p => p.heim === 'oben' || p.gast === 'oben') && !fertig(w, oben)) continue;
    const reihe = aufstiegsplaetze(ligatabelle(unten, w.spiele), w.vereine), to = ligatabelle(oben, w.spiele), tag1 = plusTage(w.datum, runde ? 4 : 1 + oben.stufe);
    for (const p of r.runden[runde]) {
      const h = loeseAuf(w, oben.id, p.heim, reihe, to, r.direkt, r.runden), a = loeseAuf(w, oben.id, p.gast, reihe, to, r.direkt, r.runden); if (!h || !a) continue;
      const basis = { liga: kennung(oben.id), paar: p.id, erg: null, ...(p.neutral && { neutral: true }), ...(p.vorteil && { vorteil: reihe.indexOf(h) < reihe.indexOf(a) ? h : a }) }, id = `${basis.liga}-${w.saison}-${p.id}`;
      const l: Spiel[] = p.spiele === 1 ? [{ ...basis, id, tag: 2, runde: p.runde, datum: tag1, h, a }]
        : [{ ...basis, id: `${id}1`, tag: 1, runde: `${p.runde}, Hinspiel`, datum: tag1, h: a, a: h }, { ...basis, id: `${id}2`, tag: 2, runde: `${p.runde}, Rückspiel`, datum: plusTage(tag1, 4), h, a }];
      w.spiele.push(...l); neu = true;
      if (h === w.verein || a === w.verein) nachricht(w, p.runde.startsWith('Relegation') ? 'Wir spielen in der Relegation' : `Wir stehen in den Aufstiegsspielen`, `${p.runde}: Es geht gegen ${vereinsName(w, h === w.verein ? a : h)}. ${l.length > 1 ? `Hinspiel am ${zeige(l[0].datum)}, Rückspiel am ${zeige(l[1].datum)}` : `Das Spiel ist am ${zeige(l[0].datum)}`}.${basis.vorteil ? ` Bei Gleichstand kommt ${vereinsName(w, basis.vorteil)} als besser platzierter Verein weiter.` : ''}${runde === r.runden.length - 1 ? ` Der Sieger spielt nächste Saison in der ${oben.name}.` : ''}`, true, 'Vorstand');
    }
  }
  if (neu) sortiere(w);
}
/** Steht es am Ende einer Paarung gleich, entscheidet direkt ein Elfmeterschießen (vereinfacht, ohne Verlängerung). */
export function entscheideRueckspiel(w: Welt, s: Spiel, z: Zufall) {
  if (!s.liga.startsWith('rel-') || s.tag !== 2 || s.vorteil) return;
  const hin = w.spiele.find(x => x.liga === s.liga && x.paar === s.paar && x.tag === 1)?.erg ?? [0, 0]; if (s.erg![0] + hin[1] !== s.erg![1] + hin[0]) return;
  const quote = (v: string, g: string) => { const e = w.vereine[v].taktik.elf.flatMap(i => i && w.spieler[i] ? [w.spieler[i]] : []), tw = w.vereine[g].taktik.elf.flatMap(i => i && w.spieler[i]?.pos === 'TW' ? [w.spieler[i]] : [])[0]; return 0.76 + ((e.length ? e.reduce((n, x) => n + x.attr[4] * 0.5 + x.attr[22] * 0.5, 0) / e.length : 60) - (tw ? staerke(tw) : 60)) * 0.003; };
  const q = [quote(s.h, s.a), quote(s.a, s.h)], tore: [number, number] = [0, 0];
  for (let i = 0; i < 5; i++) { for (const k of [0, 1] as const) { if (z.chance(q[k])) tore[k]++; const rest = [5 - i - 1, 5 - i - (k ? 1 : 0)]; if (tore[0] > tore[1] + rest[1] || tore[1] > tore[0] + rest[0]) { s.elfer = tore; return; } } }
  while (tore[0] === tore[1]) { const a = z.chance(q[0]), b = z.chance(q[1]); if (a) tore[0]++; if (b) tore[1]++; }
  s.elfer = tore;
}
/** Sieger der letzten Runde je oberer Liga. */
export function relegationssieger(w: Welt): Record<string, string> {
  const r: Record<string, string> = {};
  for (const l of w.ligen) { const p = aufstiegsregel(l.land).runden.at(-1)?.[0], s = p && siegerVon(spieleVon(w, l.id, p.id), p.spiele); if (s) r[l.id] = s; }
  return r;
}
