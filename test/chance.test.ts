import { expect, test } from 'vitest';
import { Chance, fliege, LATTE, PFOSTEN, RADIUS, TORLINIE, VORLAGEN, type Ball, type Chancenart, type Kicker } from '../src/3d/chance.ts';

const POS = ['TW', 'IV', 'IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LA', 'RA', 'ST'], elf = (t: string, wert: number): Kicker[] => POS.map((pos, i) => ({ id: `${t}${i}`, name: `Spieler ${t}${i}`, nr: i + 1, pos, cm: 182, tempo: 78, antritt: 78, trick: wert, pass: wert, schuss: wert, kopf: wert, halten: wert }));
const ARTEN = Object.keys(VORLAGEN) as Chancenart[], DT = 1 / 60;
/** Einfacher Mitspieler am Bildschirm: schießt in Tornähe in die Ecke, spielt sonst den vordersten freien Mitspieler an. */
const entscheide = (c: Chance) => {
  const finger = () => c.z.normal() * 0.035, tipp = () => c.z.normal() * 0.08;
  const b = c.ball, w = Math.hypot(TORLINIE - b.x, b.z), ecke = (c.z.chance(0.5) ? 1 : -1) * 2.7, breit = Math.abs(b.z) < 14;
  if (c.kopf) { c.ziele(Math.atan2(ecke - b.z, TORLINIE - b.x) + finger(), 0.9); c.triff(tipp(), 0.25 + tipp()); return; }
  if (w < 27 && breit) { c.ziele(Math.atan2(ecke - b.z, TORLINIE - b.x) + finger(), 0.85); c.triff(tipp(), (c.art === 'freistoss' ? -0.42 : -0.18) + tipp()); return; }
  const an = c.leute.filter(f => !f.team && f !== c.am).sort((p, q) => q.x - Math.abs(q.z) * 0.5 - p.x + Math.abs(p.z) * 0.5)[0], d = Math.hypot(an.x - b.x, an.z - b.z), t = d / 17, x = an.x + (b.x < 41 ? 5 * t : 1), z = an.z + an.vz * t, hoch = c.art === 'flanke';
  c.ziele(Math.atan2(z - b.z, x - b.x), hoch ? 0.5 : Math.min(0.75, 0.2 + d / 55)); c.triff(0, hoch ? -0.55 : 0.2);
};
const spiele = (art: Chancenart, saat: number, a: number, b: number) => { const c = new Chance(art, [elf('a', a), elf('b', b)], saat); let i = 0, sprung = 0; const vor = new Map(c.leute.map(f => [f, [f.x, f.z]])); let bv = [c.ball.x, c.ball.z], ballsprung = 0, tief = 9, heil = true;
  for (; i < 60 * 60 && !c.ausgang; i++) { if (c.phase === 'wahl') entscheide(c); c.rechne(DT); for (const f of c.leute) { const v = vor.get(f)!; sprung = Math.max(sprung, Math.hypot(f.x - v[0], f.z - v[1]) / DT); vor.set(f, [f.x, f.z]); heil &&= Number.isFinite(f.x + f.z + f.blick); } ballsprung = Math.max(ballsprung, Math.hypot(c.ball.x - bv[0], c.ball.z - bv[1])); tief = Math.min(tief, c.ball.y); bv = [c.ball.x, c.ball.z]; }
  expect(heil).toBe(true); expect(ballsprung).toBeLessThan(1.2); expect(tief).toBeGreaterThanOrEqual(RADIUS - 1e-9);
  for (let k = 0; k < 120; k++) c.rechne(DT); return { c, i, sprung }; };

test('Chancen: jede Szene endet, Tore sind möglich, aber nicht geschenkt', () => {
  const alle: Record<string, Record<string, number>> = {}; let hoechst = 0, tore = 0, n = 0, wer = '';
  for (const art of ARTEN) { const z: Record<string, number> = alle[art] = {}; for (let s = 1; s <= 60; s++) { const { c, sprung } = spiele(art, s * 7919, 0.75, 0.75); expect(c.ausgang).not.toBeNull(); z[c.ausgang!] = (z[c.ausgang!] ?? 0) + 1; if (sprung > hoechst) { hoechst = sprung; wer = `${art} ${s}`; } n++; if (c.ausgang === 'tor') { tore++; expect(c.ball.x).toBeGreaterThan(TORLINIE); expect(Math.abs(c.ball.z)).toBeLessThan(PFOSTEN); expect(c.ball.y).toBeLessThan(LATTE); } } expect(z.tor ?? 0).toBeGreaterThan(0); }
  console.table(alle); console.log({ quote: tore / n, hoechst, wer }); expect(tore / n).toBeGreaterThan(0.12); expect(tore / n).toBeLessThan(0.6); expect(hoechst).toBeLessThan(14);
}, 30_000);
test('Chancen: gute Schützen treffen öfter als schwache', () => {
  const quote = (a: number, b: number) => { let t = 0; for (const art of ['allein', 'elfmeter', 'distanz'] as const) for (let s = 1; s <= 120; s++) if (spiele(art, s * 131, a, b).c.ausgang === 'tor') t++; return t / 360; }, gut = quote(0.95, 0.5), schwach = quote(0.2, 0.9); console.log({ gut, schwach }); expect(gut).toBeGreaterThan(schwach + 0.08);
}, 30_000);
test('Ballflug: Effet dreht zur richtigen Seite, tief getroffene Bälle steigen, Rollen endet', () => {
  const b: Ball = { x: 0, y: RADIUS, z: 0, vx: 24, vy: 5, vz: 0, effet: -0.25 }; for (let i = 0; i < 120; i++) fliege(b, 1 / 120); expect(b.z).toBeLessThan(-1); expect(b.z).toBeGreaterThan(-5);
  const r: Ball = { x: 0, y: RADIUS, z: 0, vx: 12, vy: 0, vz: 0, effet: 0 }; let t = 0; while (r.vx > 0.01 && t < 3000) { fliege(r, 1 / 120); t++; } expect(t).toBeLessThan(1500); expect(r.x).toBeGreaterThan(18); expect(r.x).toBeLessThan(45);
  const c = new Chance('elfmeter', [elf('a', 1), elf('b', 0.5)], 5); c.ziele(0, 0.8); c.triff(0, -0.7); let hoch = 0; for (let i = 0; i < 60; i++) { c.rechne(DT); hoch = Math.max(hoch, c.ball.y); } expect(hoch).toBeGreaterThan(3);
});
test('Chancen: Laufen mit Ball, Abseits und neu zielen', () => {
  const lauf = (trick: number) => { let durch = 0; for (let s = 1; s <= 80; s++) { const c = new Chance('distanz', [elf('a', trick), elf('b', 0.6)], s); expect(c.fuehre(c.ball.x + 8, c.ball.z - 1)).toBe(true); const x = c.am.x; let i = 0; while (c.phase === 'spiel' && i++ < 400) c.rechne(DT); if (c.phase === 'wahl') { durch++; expect(c.am.x).toBeGreaterThan(x + 3); expect(Math.hypot(c.ball.x - c.am.x, c.ball.z - c.am.z)).toBeLessThan(1.2); } } return durch; }, gut = lauf(0.95), schwach = lauf(0.05); console.log({ gut, schwach }); expect(gut).toBeGreaterThan(schwach + 10);
  const e = new Chance('elfmeter', [elf('a', 0.8), elf('b', 0.8)], 3); expect(e.fuehre(50, 0)).toBe(false); e.ziele(0.1, 0.5); expect(e.phase).toBe('treffen'); e.zurueck(); expect(e.phase).toBe('wahl');
  // Ein Mitspieler hinter der letzten Abwehrreihe steht im Abseits, sobald er angespielt wird.
  const c = new Chance('steil', [elf('a', 1), elf('b', 0.5)], 4), st = c.leute.find(f => f.m.pos === 'ST')!; for (const g of c.leute) if (g.team && !g.tw) { g.x = 30; g.z = 28; g.steht = 99; } st.x = 38; st.z = c.ball.z; expect(c.imAbseits(st)).toBe(true); c.ziele(0, 0.35); c.triff(0, 0.3); for (let i = 0; i < 400 && !c.ausgang && c.phase !== 'wahl'; i++) c.rechne(DT); expect(c.ausgang).toBe('abseits');
});
