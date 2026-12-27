import { FORMATIONEN } from './formationen.ts';
import { staerkeAuf } from './staerke.ts';
import type { Spieler, Taktik, Verein, Welt } from './typen.ts';

/**
 * Zwischenspeicher für Kader. Er gilt nur innerhalb von `mitKaderspeicher`, also während eines Spieltags oder einer
 * Marktwoche. Wechselt dabei ein Spieler den Verein, muss `leereKaderspeicher` folgen.
 */
let speicher: Map<string, Spieler[]> | null = null;
export function mitKaderspeicher<T>(f: () => T): T { const vorher = speicher; speicher = new Map(); try { return f(); } finally { speicher = vorher; } }
export const leereKaderspeicher = () => { speicher?.clear(); };
export function kader(w: Welt, verein: string): Spieler[] {
  if (!speicher) return Object.values(w.spieler).filter(s => s.verein === verein && !s.leiheAn);
  if (!speicher.size) for (const s of Object.values(w.spieler)) if (s.verein && !s.leiheAn) { const k = speicher.get(s.verein); if (k) k.push(s); else speicher.set(s.verein, [s]); }
  return (speicher.get(verein) ?? []).slice();
}
export const einsatzbereit = (s: Spieler) => !s.verletzt && s.sperre === 0;
export const BANK = 9;

const wert = (s: Spieler, pos: Parameters<typeof staerkeAuf>[1]) => staerkeAuf(s, pos) * (0.55 + 0.45 * Math.min(1, s.fit / 92)) + s.form * 0.4;

/** Wählt die bestmögliche Elf: erst gierig, dann durch paarweisen Tausch verbessert. */
export function besteElf(spieler: Spieler[], formation: string): { elf: (string | null)[]; bank: string[] } {
  const plaetze = FORMATIONEN[formation], da = spieler.filter(einsatzbereit), elf: (Spieler | null)[] = plaetze.map(() => null);
  const paare = plaetze.flatMap((p, i) => da.map(s => ({ i, s, w: wert(s, p.pos) }))).sort((a, b) => b.w - a.w);
  const weg = new Set<string>();
  for (const { i, s } of paare) if (!elf[i] && !weg.has(s.id)) { elf[i] = s; weg.add(s.id); }
  for (let runde = 0; runde < 3; runde++) {
    for (let i = 0; i < 11; i++) {
      for (let j = i + 1; j < 11; j++) {
        const a = elf[i], b = elf[j]; if (!a || !b) continue;
        if (wert(a, plaetze[j].pos) + wert(b, plaetze[i].pos) > wert(a, plaetze[i].pos) + wert(b, plaetze[j].pos) + 0.01) { elf[i] = b; elf[j] = a; }
      }
      for (const s of da) if (!weg.has(s.id) && elf[i] && wert(s, plaetze[i].pos) > wert(elf[i]!, plaetze[i].pos) + 0.01) { weg.delete(elf[i]!.id); elf[i] = s; weg.add(s.id); }
    }
  }
  const rest = da.filter(s => !weg.has(s.id)).sort((a, b) => wert(b, b.pos) - wert(a, a.pos));
  const tw = rest.find(s => s.pos === 'TW');
  return { elf: elf.map(s => s?.id ?? null), bank: [...(tw ? [tw] : []), ...rest.filter(s => s.pos !== 'TW')].slice(0, BANK).map(s => s.id) };
}

/** Findet Gründe, warum eine Aufstellung so nicht antreten kann. */
export function maengel(w: Welt, v: Verein): string[] {
  const t = v.taktik, m: string[] = [];
  const namen = (l: (string | null)[]) => l.map(i => i && w.spieler[i]).filter((s): s is Spieler => !!s);
  if (namen(t.elf).filter(s => s.verein === v.id && !s.leiheAn).length < 11) m.push('Es sind nicht alle elf Plätze besetzt.');
  for (const s of namen(t.elf)) if (s.verletzt) m.push(`${s.name} ist verletzt.`); else if (s.sperre) m.push(`${s.name} ist gesperrt.`);
  if (new Set(t.elf).size < 11) m.push('Ein Spieler ist doppelt aufgestellt.');
  return m;
}

/** Stellt Vereine mit KI-Trainer neu auf und ersetzt bei allen anderen nur nicht einsatzbereite Spieler. */
export function bereiteVor(w: Welt, v: Verein): Taktik {
  const t = v.taktik, k = kader(w, v.id);
  if (t.auto) { Object.assign(t, besteElf(k, t.formation)); return t; }
  const plaetze = FORMATIONEN[t.formation], frei = new Map(k.filter(einsatzbereit).map(s => [s.id, s])), benutzt = new Set<string>();
  t.elf = plaetze.map((_, i) => { const id = t.elf[i]; if (id && frei.has(id) && !benutzt.has(id)) { benutzt.add(id); return id; } return null; });
  t.elf = t.elf.map((id, i) => {
    if (id) return id;
    const s = [...frei.values()].filter(x => !benutzt.has(x.id)).sort((a, b) => wert(b, plaetze[i].pos) - wert(a, plaetze[i].pos))[0];
    if (s) benutzt.add(s.id); return s?.id ?? null;
  });
  const rest = [...frei.values()].filter(s => !benutzt.has(s.id));
  t.bank = t.bank.filter(id => rest.some(s => s.id === id)).slice(0, BANK);
  for (const s of rest.sort((a, b) => wert(b, b.pos) - wert(a, a.pos))) if (t.bank.length < BANK && !t.bank.includes(s.id)) t.bank.push(s.id);
  return t;
}

/** Setzt einen Spieler auf einen Platz der Elf oder der Bank. Ist er schon eingeteilt, tauschen beide die Plätze. */
export function setzeEin(w: Welt, v: Verein, ziel: { ort: 'elf' | 'bank'; nr: number }, id: string) {
  const t = v.taktik, s = w.spieler[id];
  if (!s || s.verein !== v.id || s.leiheAn) throw new Error('Dieser Spieler gehört nicht zum Kader.');
  if (!einsatzbereit(s)) throw new Error(`${s.name} ist ${s.verletzt ? 'verletzt' : 'gesperrt'}.`);
  if (ziel.nr < 0 || ziel.nr >= (ziel.ort === 'elf' ? 11 : BANK)) throw new Error('Diesen Platz gibt es nicht.');
  const alt = (ziel.ort === 'elf' ? t.elf[ziel.nr] : t.bank[ziel.nr]) ?? null, e = t.elf.indexOf(id), b = t.bank.indexOf(id);
  if (alt === id) return;
  if (e >= 0) t.elf[e] = alt; else if (b >= 0) { if (alt) t.bank[b] = alt; else t.bank.splice(b, 1); }
  if (ziel.ort === 'elf') t.elf[ziel.nr] = id; else if (ziel.nr < t.bank.length) t.bank[ziel.nr] = id; else t.bank.push(id);
}
/** Neue Formation mit denselben elf Spielern, passend verteilt. */
export function wechsleFormation(w: Welt, v: Verein, formation: string) {
  if (!FORMATIONEN[formation]) throw new Error('Unbekannte Formation.');
  const t = v.taktik, elf = t.elf.flatMap(i => i && w.spieler[i] ? [{ ...w.spieler[i], fit: 100, form: 0, verletzt: null, sperre: 0 }] : []);
  t.formation = formation; t.elf = besteElf(elf, formation).elf;
}
