/**
 * Merkt sich die wichtigen Szenen der eigenen Spiele: Tore, Strafstöße, Karten, Videobeweis, Pfostentreffer und große Chancen, jeweils mit zwei Spielzügen Anlauf.
 * Abgelegt werden nur die Spielzüge und wer wo stand. Die Bilder dazu rechnet das Feldspiel (src/feld) beim Ansehen. Am Verlauf eines Spiels ändert sich nichts.
 */
import { minute, type Partie } from './spiel.ts';
import type { Spiel, Szene, Szenenart, Szenenbild, Szenenmitschrift, Welt } from './typen.ts';

/** So viele Spielzüge Anlauf gehören zu einer Szene, und so viele Spiele behalten ihre Szenen. */
const ANLAUF = 2, SPIELE = 10, HOECHSTENS = 30;
export const beginneSzenen = (): Szenenmitschrift => ({ auf: [], letzte: [], liste: [] });
const rund = (x: number) => Math.round(x * 1000) / 1000;

function bild(p: Partie, m: Szenenmitschrift): Szenenbild {
  const auf = p.teams.map((t, i) => {
    const kern = (elf: (string | number)[][]) => JSON.stringify([i, t.formation, t.ausrichtung, t.pressing, t.vorgaben, elf.map(e => [e[0], e[1]])]), elf = t.elf.map(x => [x.id, x.platz, Math.round(x.fit)] as [string, number, number]), neu = kern(elf);
    let n = -1; for (let j = m.auf.length - 1; j >= 0 && n < 0; j--) { const a = m.auf[j]; if (a.team === i && JSON.stringify([i, a.formation, a.ausrichtung, a.pressing, a.vorgaben, a.elf.map(e => [e[0], e[1]])]) === neu) n = j; }
    return n < 0 ? m.auf.push({ team: i as 0 | 1, formation: t.formation, ausrichtung: t.ausrichtung, pressing: t.pressing, vorgaben: { ...t.vorgaben }, elf }) - 1 : n;
  }) as [number, number];
  return { s: p.schritt, tore: [...p.tore], b: p.besitz, h: p.halter, ort: [rund(p.ballX), rund(p.ballY)], auf, zug: p.zug.map(q => ({ ...q, x: rund(q.x), y: rund(q.y), ...(q.xg !== undefined && { xg: rund(q.xg) }), ...(q.ab && { ab: q.ab.map(rund) as [number, number] }) })), ...(p.ruhe && { ruhe: p.ruhe }), ...(p.pause && { pause: true as const }), ...(p.elfer && { elfer: true as const }) };
}
/** Was den letzten Spielzug sehenswert macht, sonst null */
function einordnen(p: Partie): { art: Szenenart; von: string; team: 0 | 1 } | null {
  const z = p.zug, als = (art: Szenenart, q?: Partie['zug'][0]) => q ? { art, von: q.von, team: q.team } : null;
  return als('tor', z.find(q => q.ausgang === 'tor' && !q.zurueck)) ?? als('var', z.find(q => q.art === 'var')) ?? als('aberkannt', z.find(q => q.zurueck)) ?? als('rot', z.find(q => q.art === 'rot')) ?? (p.ruhe === 'elfmeter' ? als('strafstoss', z.find(q => q.art === 'foul') ?? z.at(-1)) : null)
    ?? als('elfmeter', z.find(q => q.elfmeter && q.ausgang)) ?? als('pfosten', z.find(q => q.ausgang === 'pfosten')) ?? als('chance', z.find(q => q.ausgang && (q.xg ?? 0) >= 0.2)) ?? als('gelb', z.find(q => q.art === 'gelb'));
}
/** Vor dem ersten Spielzug und nach einer Pause steht der Anstoß am Anfang. */
export function vorSzene(p: Partie, m: Szenenmitschrift) { if (!m.letzte.length || p.pause) m.letzte = [bild(p, m)]; }
export function erfasseSzene(p: Partie, m: Szenenmitschrift, ereignisse: number) {
  m.letzte.push(bild(p, m)); if (m.letzte.length > ANLAUF + 1) m.letzte.shift(); const e = einordnen(p); if (!e || e.art !== 'tor' && m.liste.length >= HOECHSTENS) return;
  const neu = p.ereignisse.slice(ereignisse), passt = { tor: 'tor', var: 'var', rot: 'rot', gelb: 'gelb', elfmeter: 'elfer' } as Partial<Record<Szenenart, string>>, text = (neu.find(x => x.art === passt[e.art]) ?? neu[0])?.text ?? '';
  m.liste.push({ ...e, min: minute(p), text, bilder: [...m.letzte] });
}
/** Legt die Szenen am Spiel ab und räumt bei älteren Spielen auf, damit der Spielstand klein bleibt. */
export function legeSzenenAb(w: Welt, s: Spiel, m: Szenenmitschrift | undefined) {
  if (!m?.liste.length) return; const gebraucht = [...new Set(m.liste.flatMap(x => x.bilder.flatMap(b => b.auf)))];
  s.szenen = { auf: gebraucht.map(i => m.auf[i]), liste: m.liste.map(x => ({ ...x, bilder: x.bilder.map(b => ({ ...b, auf: b.auf.map(i => gebraucht.indexOf(i)) as [number, number] })) })) };
  const alt = w.spiele.filter(x => x.szenen).sort((a, b) => a.datum < b.datum ? 1 : -1); for (const x of alt.slice(SPIELE)) delete x.szenen;
}
/** Kurzform für Listen */
export const szenenliste = (l: Szene[]) => l.map((x, nr) => ({ nr, art: x.art, min: x.min, team: x.team, text: x.text, schritt: x.bilder.at(-1)!.s }));
