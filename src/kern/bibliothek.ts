/**
 * Taktikbibliothek: gespeicherte Taktiken mit Varianten. Sie liegt auf dem Gerät neben den Spielständen und gilt für alle Karrieren.
 * Rollen und Anweisungen hängen deshalb am Platz in der Formation und nicht am Spieler. Nur wer die Startelf mitspeichert, merkt sich auch Namen.
 */
import { bereiteVor, einsatzbereit, wechsleFormation } from './aufstellung.ts';
import { FORMATIONEN, formationsKennung, formationsname, NAMENSLAENGE, saubererName } from './formationen.ts';
import { SPIELERROLLEN } from './rollen.ts';
import { aendereTaktik, type Eingriff, type Partie, type Team } from './spiel.ts';
import { ideenname, setzeIdee, setzeVorgaben, TAKTIKEN, vorgabenVon } from './taktiken.ts';
import type { Anweisung, Schuetzen, Stufe, Taktik, Verein, Vorgaben, Welt } from './typen.ts';

/** Ein Spieler in einer gespeicherten Startelf. Der Name schützt davor, dass in einer anderen Karriere jemand anders dieselbe Kennung trägt. */
interface Kopf { id: string; name: string }
export interface Variante {
  name: string; formation: string; stil: string; ausrichtung: Stufe; pressing: Stufe; /** Abweichungen von der Spielidee */ vorgaben?: Partial<Vorgaben>; plan?: Taktik['plan'];
  /** Je Platz der Formation */ rollen: (string | null)[]; anweisungen: (Anweisung | null)[];
  /** Nur mit gespeicherter Startelf */ elf?: (Kopf | null)[]; schuetzen?: Partial<Record<keyof Schuetzen, Kopf>>;
}
export interface Eintrag { id: number; name: string; varianten: Variante[] }
export interface Bibliothek { fassung: 1; eintraege: Eintrag[]; /** Kennungen eigener Formationen */ formationen: string[] }
export const MAX_EINTRAEGE = 40, MAX_VARIANTEN = 8, MAX_FORMATIONEN = 30, GRUND = 'Grundordnung';
export const leereBibliothek = (): Bibliothek => ({ fassung: 1, eintraege: [], formationen: [] });

/** Hält die jetzige Taktik eines Vereins fest. */
export function halteFest(w: Welt, t: Taktik, name: string, mitElf: boolean): Variante {
  const kopf = (id?: string | null): Kopf | null => { const s = id ? w.spieler[id] : null; return s ? { id: s.id, name: s.name } : null; }, sch = Object.entries(t.schuetzen ?? {}).flatMap(([k, id]) => { const x = kopf(id); return x ? [[k, x]] : []; });
  return { name: saubererName(name, GRUND), formation: t.formation, stil: t.stil ?? 'ausgewogen', ausrichtung: t.ausrichtung, pressing: t.pressing, ...(t.vorgaben && { vorgaben: { ...t.vorgaben } }), ...(t.plan && { plan: { ...t.plan } }),
    rollen: t.elf.map(id => (id && t.rollen?.[id]) || null),
    // „Kräfte schonen“ gilt dem Spieler und nicht dem Platz.
    anweisungen: t.elf.map(id => { const a = id ? t.anweisungen[id] : undefined; return a && (mitElf || a !== 'schonen') ? a : null; }),
    ...(mitElf && { elf: t.elf.map(kopf), ...(sch.length && { schuetzen: Object.fromEntries(sch) }) }) };
}
function pruefe(v: Variante) { if (!FORMATIONEN[v.formation] || !TAKTIKEN[v.stil]) throw new Error('Diese Taktik lässt sich nicht mehr lesen.'); }
const passt = (rolle: string | null | undefined, formation: string, platz: number) => !!rolle && !!SPIELERROLLEN[rolle]?.pos.includes(FORMATIONEN[formation][platz].pos);
/** Überträgt, was am Platz hängt, auf die Spieler, die dort stehen. */
function jePlatz(v: Variante, elf: (string | null | undefined)[], vorher: Record<string, Anweisung>) {
  // Wer gerade Kräfte schont, tut das weiter, solange die gespeicherte Taktik nichts anderes sagt.
  const rollen: Record<string, string> = {}, anweisungen: Record<string, Anweisung> = v.elf ? {} : Object.fromEntries(Object.entries(vorher).filter(([, a]) => a === 'schonen'));
  elf.forEach((id, i) => { if (!id) return; if (passt(v.rollen[i], v.formation, i)) rollen[id] = v.rollen[i]!; const a = v.anweisungen[i]; if (a) anweisungen[id] = a; }); return { rollen, anweisungen };
}
const gueltigerPlan = (p: Taktik['plan']) => { const l = Object.entries(p ?? {}).filter(([, x]) => x && TAKTIKEN[x]); return l.length ? Object.fromEntries(l) as Taktik['plan'] : undefined; };

/** Stellt die Mannschaft vor dem Spiel um. Liefert die Namen aus der gespeicherten Startelf, die heute nicht spielen können. */
export function wendeAn(w: Welt, v: Verein, x: Variante): string[] {
  pruefe(x); const t = v.taktik, da = (k?: Kopf | null) => { const s = k ? w.spieler[k.id] : undefined; return s && s.name === k!.name && s.verein === v.id && !s.leiheAn ? s : undefined; }, fehlt: string[] = [];
  if (x.formation !== t.formation) wechsleFormation(w, v, x.formation);
  if (x.elf) {
    const vorher = t.elf.filter((id): id is string => !!id), elf = x.elf.map(k => { const s = da(k); if (s && einsatzbereit(s)) return s.id; if (k) fehlt.push(k.name); return null; });
    // Kennt der Kader niemanden davon, stammt die Taktik aus einer anderen Karriere. Dann bleibt die eigene Elf.
    if (elf.some(Boolean)) { t.elf = elf; t.bank = [...vorher.filter(id => !elf.includes(id)), ...t.bank.filter(id => !elf.includes(id))]; bereiteVor(w, v); } else fehlt.length = 0;
    const sch = Object.entries(x.schuetzen ?? {}).flatMap(([k, y]) => { const s = da(y); return s ? [[k, s.id]] : []; }); if (sch.length) t.schuetzen = Object.fromEntries(sch);
  }
  setzeIdee(t, x.stil); t.pressing = x.pressing; t.ausrichtung = x.ausrichtung; if (x.vorgaben) setzeVorgaben(t, x.vorgaben);
  const plan = gueltigerPlan(x.plan); if (plan) t.plan = plan; else delete t.plan;
  Object.assign(t, jePlatz(x, t.elf, t.anweisungen)); return fehlt;
}
/** Was eine Variante im laufenden Spiel ändert, auch als Frage an den Cheftrainer. */
export function alsEingriff(t: Team, x: Variante): Eingriff {
  pruefe(x); return { ...(x.formation !== t.formation && { formation: x.formation }), ...(x.stil !== (t.stil ?? 'ausgewogen') && { stil: x.stil }), ausrichtung: x.ausrichtung, pressing: x.pressing };
}
/** Wechselt im laufenden Spiel auf eine gespeicherte Taktik. Gewechselt wird niemand, wer auf dem Platz steht, wird passend verteilt. */
export function wendeLiveAn(w: Welt, p: Partie, i: 0 | 1, x: Variante) {
  const t = p.teams[i], { formation, ...rest } = alsEingriff(t, x); if (formation) aendereTaktik(w, p, i, { formation });
  // Wer in der gespeicherten Startelf steht, bekommt seinen Platz und tauscht dafür mit dem, der dort gerade steht.
  x.elf?.forEach((k, platz) => { const m = k && t.elf.find(m => m.id === k.id && w.spieler[m.id].name === k.name); if (!m || m.platz === platz) return; const tw = (n: number) => FORMATIONEN[t.formation][n].pos === 'TW'; if (tw(platz) !== tw(m.platz)) return; const dort = t.elf.find(o => o.platz === platz); if (dort) dort.platz = m.platz; m.platz = platz; });
  const elf = Array.from({ length: 11 }, (_, n) => t.elf.find(m => m.platz === n)?.id);
  aendereTaktik(w, p, i, { ...rest, vorgaben: vorgabenVon(x), ...jePlatz(x, elf, t.anweisungen) });
  // Der Plan der neuen Taktik gilt erst, wenn sich der Spielstand noch einmal ändert. Sonst stellte er in der Schlussphase sofort wieder um.
  const plan = gueltigerPlan(x.plan); if (plan) { t.plan = plan; t.lage = Math.sign(p.tore[i] - p.tore[1 - i]) as -1 | 0 | 1; }
}

const gleich = (x: Variante, t: Pick<Team, 'formation' | 'stil' | 'ausrichtung' | 'pressing'>, vorgaben: Vorgaben) => { const v = vorgabenVon(x); return x.formation === t.formation && x.stil === (t.stil ?? 'ausgewogen') && x.ausrichtung === t.ausrichtung && x.pressing === t.pressing && (Object.keys(v) as (keyof Vorgaben)[]).every(k => v[k] === vorgaben[k]); };
/** Welche gespeicherte Taktik gerade gespielt wird. Unterscheiden sich zwei nur in den Rollen, zählt die ähnlichere. */
export function gespielt(b: Bibliothek, t: Pick<Team, 'formation' | 'stil' | 'ausrichtung' | 'pressing'>, vorgaben: Vorgaben, elf: (string | null | undefined)[], rollen: Record<string, string>): { eintrag: number; nr: number } | null {
  let beste: { eintrag: number; nr: number } | null = null, punkte = -1;
  for (const e of b.eintraege) e.varianten.forEach((x, nr) => { if (!gleich(x, t, vorgaben)) return; const n = elf.filter((id, i) => ((id && rollen[id]) || null) === x.rollen[i]).length; if (n > punkte) { punkte = n; beste = { eintrag: e.id, nr }; } });
  return beste;
}

/* ---------- Verwalten ---------- */
export const finde = (b: Bibliothek, id: number) => { const e = b.eintraege.find(x => x.id === id); if (!e) throw new Error('Diese Taktik gibt es nicht mehr.'); return e; };
export const findeVariante = (b: Bibliothek, id: number, nr: number) => { const v = finde(b, id).varianten[nr]; if (!v) throw new Error('Diese Variante gibt es nicht mehr.'); return v; };
/** Neue Taktik, neue Variante einer Taktik (`eintrag`) oder Ersatz für eine vorhandene (`eintrag` und `nr`) */
export interface Ziel { name?: string; elf: boolean; eintrag?: number; nr?: number }
export function merke(b: Bibliothek, w: Welt, t: Taktik, z: Ziel): { eintrag: number; nr: number } {
  if (z.eintrag === undefined) {
    if (b.eintraege.length >= MAX_EINTRAEGE) throw new Error(`Mehr als ${MAX_EINTRAEGE} Taktiken passen nicht in die Bibliothek.`); const id = Math.max(0, ...b.eintraege.map(e => e.id)) + 1;
    b.eintraege.push({ id, name: saubererName(z.name ?? '', `${formationsname(t.formation)} ${ideenname(t.stil)}`), varianten: [halteFest(w, t, GRUND, z.elf)] }); return { eintrag: id, nr: 0 };
  }
  const e = finde(b, z.eintrag);
  if (z.nr !== undefined) { const alt = findeVariante(b, z.eintrag, z.nr); e.varianten[z.nr] = halteFest(w, t, alt.name, z.elf); return { eintrag: e.id, nr: z.nr }; }
  if (e.varianten.length >= MAX_VARIANTEN) throw new Error(`Mehr als ${MAX_VARIANTEN} Varianten je Taktik sind nicht möglich.`);
  e.varianten.push(halteFest(w, t, saubererName(z.name ?? '', `Variante ${e.varianten.length + 1}`), z.elf)); return { eintrag: e.id, nr: e.varianten.length - 1 };
}
export function benenneUm(b: Bibliothek, id: number, name: string, nr?: number) { const x = nr === undefined ? finde(b, id) : findeVariante(b, id, nr); x.name = saubererName(name, x.name); }
/** Löscht eine Variante oder ohne `nr` die ganze Taktik. Mit der letzten Variante verschwindet auch die Taktik. */
export function entferne(b: Bibliothek, id: number, nr?: number) { const e = finde(b, id); if (nr !== undefined) { findeVariante(b, id, nr); e.varianten.splice(nr, 1); } if (nr === undefined || !e.varianten.length) b.eintraege = b.eintraege.filter(x => x !== e); }
/** Merkt eine eigene Formation, `statt` ersetzt eine vorhandene. Gespeicherte Taktiken behalten ihre Formation, sie steckt in ihnen selbst. */
export function merkeFormation(b: Bibliothek, f: string, statt?: string) {
  if (!FORMATIONEN[f] || Object.hasOwn(FORMATIONEN, f)) throw new Error('Diese Formation geht so nicht.'); const name = formationsname(f), i = statt ? b.formationen.indexOf(statt) : -1;
  if (Object.hasOwn(FORMATIONEN, name) || b.formationen.some((x, n) => n !== i && formationsname(x) === name)) throw new Error(`Eine Formation „${name}“ gibt es schon. Wähle einen anderen Namen.`);
  if (i >= 0) b.formationen[i] = f; else { if (b.formationen.length >= MAX_FORMATIONEN) throw new Error(`Mehr als ${MAX_FORMATIONEN} eigene Formationen sind nicht möglich.`); b.formationen.push(f); }
}
export function vergissFormation(b: Bibliothek, f: string) { b.formationen = b.formationen.filter(x => x !== f); }

/* ---------- Abgleich mit dem anderen Gerät ---------- */
/** Inhalt ohne Rücksicht auf die Reihenfolge der Felder */
const inhalt = (x: unknown): string => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
const plaetze = (f: string) => inhalt(FORMATIONEN[f]), lesbar = (v: Variante) => !!FORMATIONEN[v.formation] && !!TAKTIKEN[v.stil] && Array.isArray(v.rollen) && Array.isArray(v.anweisungen);
/** `voll`: So viele passten wegen der Obergrenzen nicht mehr hinein. */
export interface Zuwachs { taktiken: number; formationen: number; voll: number }
/**
 * Nimmt auf, was `andere` zusätzlich enthält. Vorhandenes wird nie geändert oder gelöscht. Gleicher Inhalt kommt nicht doppelt hinein,
 * auch wenn er hier anders heißt. Trägt etwas anderes denselben Namen, bekommt das Neue den Zusatz `von`.
 */
export function ergaenzeAus(b: Bibliothek, andere: Bibliothek, von: string): Zuwachs {
  const r: Zuwachs = { taktiken: 0, formationen: 0, voll: 0 }; if (andere?.fassung !== 1) return r;
  const frei = (name: string, belegt: string[]) => { let n = name; for (let i = 1; belegt.includes(n); i++) { const zusatz = ` (${von}${i > 1 ? ` ${i}` : ''})`; n = saubererName(name.slice(0, Math.max(1, NAMENSLAENGE - zusatz.length)) + zusatz, name); } return n; };
  for (const f of andere.formationen ?? []) {
    if (!FORMATIONEN[f] || Object.hasOwn(FORMATIONEN, f) || b.formationen.some(x => plaetze(x) === plaetze(f))) continue;
    if (b.formationen.length >= MAX_FORMATIONEN) { r.voll++; continue; }
    const name = formationsname(f), neu = frei(name, [...Object.keys(FORMATIONEN), ...b.formationen.map(formationsname)]); b.formationen.push(neu === name ? f : formationsKennung(neu, FORMATIONEN[f])); r.formationen++;
  }
  for (const e of andere.eintraege ?? []) {
    const varianten = e.varianten.filter(lesbar).slice(0, MAX_VARIANTEN); if (!varianten.length || b.eintraege.some(x => inhalt(x.varianten) === inhalt(varianten))) continue;
    if (b.eintraege.length >= MAX_EINTRAEGE) { r.voll++; continue; }
    b.eintraege.push({ id: Math.max(0, ...b.eintraege.map(x => x.id)) + 1, name: frei(e.name, b.eintraege.map(x => x.name)), varianten: structuredClone(varianten) }); r.taktiken++;
  }
  return r;
}
