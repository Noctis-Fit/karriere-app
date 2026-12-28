import { merkeStand } from './saisonwerte.ts';
import { FORMATIONEN } from './formationen.ts';
import { formwert } from './form.ts';
import { staerke, staerkeAuf } from './staerke.ts';
import type { Spieler, Taktik, Verein, Welt } from './typen.ts';

/**
 * Zwischenspeicher für Kader. Er gilt nur innerhalb von `mitKaderspeicher`, also während die Zeit läuft. Wechselt dabei ein Spieler den Verein, muss das über `wechsleImSpeicher` geschehen. Fähigkeiten der Profis
 * dürfen sich darin nur ändern, wenn danach `baueKaderspeicher` oder `verwirfKaderspeicher` folgt, denn auch die Stärken je Verein werden gemerkt.
 */
let speicher: Map<string, Spieler[]> | null = null;
/** Spieler, zu denen der Zwischenspeicher gehört. Jugend- und Länderspiele laufen in einer eigenen kleinen Spielwelt, beim Wechsel der Welt entsteht er neu. */
let gehoert: Welt['spieler'] | null = null;
const pruefe = (w: Welt) => { if (gehoert !== w.spieler) { verwirfKaderspeicher(); gehoert = w.spieler; } };
/** Stärken je Verein, absteigend. Entsteht bei Bedarf und verfällt mit jedem Wechsel. */
let gemerkt = new Map<string, number[]>();
export function mitKaderspeicher<T>(f: () => T): T { if (speicher) return f(); speicher = new Map(); try { return f(); } finally { speicher = gehoert = null; gemerkt = new Map(); } }
/** Nach Änderungen, die am Zwischenspeicher vorbeigehen. Beim nächsten Zugriff entsteht er neu. */
export function verwirfKaderspeicher() { if (speicher) { speicher = new Map(); gemerkt = new Map(); } }
const lege = (m: Map<string, Spieler[]>, s: Spieler) => { if (!s.verein || s.leiheAn) return; const k = m.get(s.verein); if (k) k.push(s); else m.set(s.verein, [s]); };
/** Baut den Zwischenspeicher nebenbei neu auf, wenn ohnehin alle Spieler durchlaufen werden. Die Rückgabe nimmt jeden Spieler einmal entgegen. */
export function baueKaderspeicher(w: Welt): (s: Spieler) => void { if (!speicher) return () => {}; gehoert = w.spieler; const m = speicher = new Map(); gemerkt = new Map(); return s => lege(m, s); }
/** Vereinswechsel eines Spielers im Zwischenspeicher nachführen, statt alles neu zu lesen. */
export function wechsleImSpeicher(s: Spieler, nach: string | null) {
  if (s.verein) gemerkt.delete(s.verein); if (nach) gemerkt.delete(nach);
  const alt = s.verein && speicher?.get(s.verein), i = alt ? alt.indexOf(s) : -1; if (i >= 0) (alt as Spieler[]).splice(i, 1);
  if (s.verein !== nach) merkeStand(s); s.verein = nach; if (nach && speicher?.size && !s.leiheAn) { const k = speicher.get(nach); if (k) k.push(s); else speicher.set(nach, [s]); }
}
export function kader(w: Welt, verein: string): Spieler[] {
  if (!speicher) return Object.values(w.spieler).filter(s => s.verein === verein && !s.leiheAn);
  pruefe(w); if (!speicher.size) for (const s of Object.values(w.spieler)) lege(speicher, s);
  return (speicher.get(verein) ?? []).slice();
}
/** Stärken aller Spieler eines Vereins, die stärkste zuerst. Nur lesen, die Liste gehört dem Zwischenspeicher. */
export function staerken(w: Welt, verein: string): readonly number[] {
  if (speicher) pruefe(w); let l = speicher ? gemerkt.get(verein) : undefined;
  if (!l) { l = kader(w, verein).map(staerke).sort((a, b) => b - a); if (speicher) gemerkt.set(verein, l); }
  return l;
}
/** Mittel der 14 stärksten Spieler, `leer` für Vereine ohne Kader. */
export function kaderstaerke(w: Welt, verein: string, leer: number): number {
  const l = staerken(w, verein), n = Math.min(14, l.length); if (!n) return leer; let summe = 0; for (let i = 0; i < n; i++) summe += l[i]; return summe / n;
}
/** So viele Mitspieler sind stärker. 0 heißt, niemand im Kader ist besser. */
export function rangImKader(w: Welt, s: Spieler): number { const l = staerken(w, s.verein!), n = staerke(s); let i = 0; while (i < l.length && l[i] > n) i++; return i; }
export const einsatzbereit = (s: Spieler) => !s.verletzt && s.sperre === 0 && !s.abgestellt;
export const BANK = 9;

/** Was ein Spieler heute auf dieser Position bringt */
export const guete = (s: Spieler, pos: Parameters<typeof staerkeAuf>[1]) => staerkeAuf(s, pos) * (0.55 + 0.45 * Math.min(1, s.fit / 92)) + formwert(s) * 1.2;

/** Wählt die bestmögliche Elf: erst gierig, dann durch paarweisen Tausch verbessert. */
export function besteElf(spieler: Spieler[], formation: string): { elf: (string | null)[]; bank: string[] } {
  const plaetze = FORMATIONEN[formation], da = spieler.filter(einsatzbereit), n = da.length, elf: number[] = plaetze.map(() => -1);
  // Jeder Wert wird nur einmal berechnet: g[Platz][Spieler]
  const jePos = new Map<string, number[]>(), g = plaetze.map(p => { let l = jePos.get(p.pos); if (!l) jePos.set(p.pos, l = da.map(s => guete(s, p.pos))); return l; });
  const paare: { i: number; s: number; w: number }[] = []; for (let i = 0; i < plaetze.length; i++) for (let s = 0; s < n; s++) paare.push({ i, s, w: g[i][s] });
  paare.sort((a, b) => b.w - a.w);
  const drin = new Array<boolean>(n).fill(false);
  for (const { i, s } of paare) if (elf[i] < 0 && !drin[s]) { elf[i] = s; drin[s] = true; }
  for (let runde = 0; runde < 3; runde++) {
    for (let i = 0; i < 11; i++) {
      for (let j = i + 1; j < 11; j++) {
        const a = elf[i], b = elf[j]; if (a < 0 || b < 0) continue;
        if (g[j][a] + g[i][b] > g[i][a] + g[j][b] + 0.01) { elf[i] = b; elf[j] = a; }
      }
      for (let s = 0; s < n; s++) if (!drin[s] && elf[i] >= 0 && g[i][s] > g[i][elf[i]] + 0.01) { drin[elf[i]] = false; elf[i] = s; drin[s] = true; }
    }
  }
  const rest = da.filter((_, i) => !drin[i]).map(s => ({ s, w: guete(s, s.pos) })).sort((a, b) => b.w - a.w).map(x => x.s);
  const tw = rest.find(s => s.pos === 'TW');
  return { elf: elf.map(i => da[i]?.id ?? null), bank: [...(tw ? [tw] : []), ...rest.filter(s => s.pos !== 'TW')].slice(0, BANK).map(s => s.id) };
}

/** Findet Gründe, warum eine Aufstellung so nicht antreten kann. */
export function maengel(w: Welt, v: Verein): string[] {
  const t = v.taktik, m: string[] = [];
  const namen = (l: (string | null)[]) => l.map(i => i && w.spieler[i]).filter((s): s is Spieler => !!s);
  if (namen(t.elf).filter(s => s.verein === v.id && !s.leiheAn).length < 11) m.push('Es sind nicht alle elf Plätze besetzt.');
  for (const s of namen(t.elf)) if (s.verletzt) m.push(`${s.name} ist verletzt.`); else if (s.sperre) m.push(`${s.name} ist gesperrt.`); else if (s.abgestellt) m.push(`${s.name} ist beim Nationalteam.`);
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
    const s = [...frei.values()].filter(x => !benutzt.has(x.id)).sort((a, b) => guete(b, plaetze[i].pos) - guete(a, plaetze[i].pos))[0];
    if (s) benutzt.add(s.id); return s?.id ?? null;
  });
  const rest = [...frei.values()].filter(s => !benutzt.has(s.id));
  t.bank = t.bank.filter(id => rest.some(s => s.id === id)).slice(0, BANK);
  for (const s of rest.sort((a, b) => guete(b, b.pos) - guete(a, a.pos))) if (t.bank.length < BANK && !t.bank.includes(s.id)) t.bank.push(s.id);
  return t;
}

/** Setzt einen Spieler auf einen Platz der Elf oder der Bank. Ist er schon eingeteilt, tauschen beide die Plätze. */
export function setzeEin(w: Welt, v: Verein, ziel: { ort: 'elf' | 'bank'; nr: number }, id: string) {
  const t = v.taktik, s = w.spieler[id];
  if (!s || s.verein !== v.id || s.leiheAn) throw new Error('Dieser Spieler gehört nicht zum Kader.');
  if (!einsatzbereit(s)) throw new Error(`${s.name} ist ${s.verletzt ? 'verletzt' : s.sperre ? 'gesperrt' : 'beim Nationalteam'}.`);
  if (ziel.nr < 0 || ziel.nr >= (ziel.ort === 'elf' ? 11 : BANK)) throw new Error('Diesen Platz gibt es nicht.');
  const alt = (ziel.ort === 'elf' ? t.elf[ziel.nr] : t.bank[ziel.nr]) ?? null, e = t.elf.indexOf(id), b = t.bank.indexOf(id);
  if (alt === id) return;
  if (e >= 0) t.elf[e] = alt; else if (b >= 0) { if (alt) t.bank[b] = alt; else t.bank.splice(b, 1); }
  if (ziel.ort === 'elf') t.elf[ziel.nr] = id; else if (ziel.nr < t.bank.length) t.bank[ziel.nr] = id; else t.bank.push(id);
}
/** Neue Formation mit denselben elf Spielern, passend verteilt. */
export function wechsleFormation(w: Welt, v: Verein, formation: string) {
  if (!FORMATIONEN[formation]) throw new Error('Unbekannte Formation.');
  const t = v.taktik, elf = t.elf.flatMap(i => i && w.spieler[i] ? [{ ...w.spieler[i], fit: 100, form: 0, phase: undefined, verletzt: null, sperre: 0, abgestellt: undefined }] : []);
  t.formation = formation; t.elf = besteElf(elf, formation).elf;
}
