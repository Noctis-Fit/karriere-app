import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { FORMATIONEN } from '../src/kern/formationen.ts';
import { besteRolle, eignung, rollenFuer, SPIELERROLLEN, spielweise } from '../src/kern/rollen.ts';
import { aendereTaktik, neuePartie, passePartieAn, schritt } from '../src/kern/spiel.ts';
import { profil, setzeTrainer } from '../src/kern/stab.ts';
import { stilId, STILE } from '../src/kern/stile.ts';
import { NEUTRAL, setzeIdee, setzeVorgaben, TAKTIKEN, vergiss, vorgabenVon } from '../src/kern/taktiken.ts';
import { vorDemSpiel } from '../src/kern/tag.ts';
import { EINGEWOEHNUNG, uebernimmTrainer, vorliebeVon, waehleTaktik, werteTaktik } from '../src/kern/trainertaktik.ts';
import type { Startdaten, Taktik } from '../src/kern/typen.ts';
import { ATTRIBUTE } from '../src/kern/typen.ts';
import { echteDaten, testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const mitTrainern = (): Startdaten => ({ ...testdaten(), trainer: {
  'Trainer 1': { formation: '3-4-2-1', andere: ['3-4-3'], stil: 'manndeckung', pressing: 1, belegt: true, quelle: 'https://example.org/1' },
  'Trainer 2': { formation: '4-4-2', stil: 'cholismo', pressing: 0, vorgaben: { tempo: -1 }, belegt: false }, 'Niemand': { formation: '4-4-2', stil: 'konter', pressing: 0, belegt: false } } });

test('Spielideen, Rollen und Formationen sind in sich stimmig', () => {
  for (const [f, l] of Object.entries(FORMATIONEN)) { expect(l, f).toHaveLength(11); expect(l.filter(p => p.pos === 'TW'), f).toHaveLength(1); expect(f.split('-').reduce((a, n) => a + +n, 0), f).toBe(10); }
  for (const [id, t] of Object.entries(TAKTIKEN)) { for (const f of t.formationen) expect(FORMATIONEN[f], `${id} ${f}`).toBeTruthy(); for (const k of Object.keys(t.vorgaben)) expect(k in NEUTRAL, `${id} ${k}`).toBe(true); for (const [pos, l] of Object.entries(t.rollen ?? {})) for (const r of l) expect(SPIELERROLLEN[r]?.pos, `${id} ${r}`).toContain(pos); }
  for (const [id, r] of Object.entries(SPIELERROLLEN)) { for (const a of r.braucht) expect(ATTRIBUTE, id).toContain(a); for (const s of r.stile ?? []) expect(STILE[s], `${id} ${s}`).toBeTruthy(); }
  for (const pos of ['TW', 'IV', 'LV', 'RV', 'DM', 'ZM', 'OM', 'LA', 'RA', 'ST'] as const) expect(rollenFuer(pos).length, pos).toBeGreaterThanOrEqual(3);
});
test('Vorgaben: Die Idee gibt sie vor, gespeichert wird nur die Abweichung', () => {
  const t = { formation: '4-4-2', ausrichtung: 0, pressing: 0, elf: [], bank: [], anweisungen: {}, auto: false } as Taktik; setzeIdee(t, 'gegenpressing'); expect(t.pressing).toBe(1); expect(vorgabenVon(t).gegenpressing).toBe(1);
  setzeVorgaben(t, { linie: -1 }); expect(t.vorgaben).toEqual({ linie: -1 }); setzeVorgaben(t, { linie: 1 }); expect(t.vorgaben).toBeUndefined(); expect(() => setzeVorgaben(t, { linie: 5 as never })).toThrow(); expect(vorgabenVon({})).toEqual(NEUTRAL);
});
test('Rollen verändern Laufwege und passen je nach Spieler besser oder schlechter', () => {
  expect(spielweise({ stil: 'sprinter' }).tiefe).toBe(STILE.sprinter.tiefe); expect(spielweise({ stil: 'mitspieler', rolle: 'falsche_neun' }).x).toBeLessThan(-0.05); expect(spielweise({ stil: 'mitspieler', rolle: 'strafraum' }).box).toBeGreaterThan(1.3);
  const w = testwelt('trainer'), p = neuePartie(w, (vorDemSpiel(w, w.spiele.find(s => s.h === 'v0')!), w.spiele.find(s => s.h === 'v0')!)), t = p.teams[0], m = t.elf.find(m => FORMATIONEN[t.formation][m.platz].pos === 'ST')!, s = w.spieler[m.id], gut = besteRolle(s, 'ST', stilId(s))!, l = rollenFuer('ST').sort((a, b) => eignung(s, a, 'ST', stilId(s)) - eignung(s, b, 'ST', stilId(s)));
  expect(eignung(s, gut, 'ST', stilId(s))).toBeGreaterThan(eignung(s, l[0], 'ST', stilId(s))); aendereTaktik(w, p, 0, { rollen: { [m.id]: gut } }); const a = t.k.m[m.id]; aendereTaktik(w, p, 0, { rollen: { [m.id]: l[0] } }); const b = t.k.m[m.id];
  expect(a.rolle).toBe(gut); expect(b.rolle).toBe(l[0]); expect(a.schuss).toBeGreaterThan(b.schuss);
});
test('Echte Trainer beginnen mit ihrer üblichen Taktik und bleiben anfangs dabei', () => {
  const w = testwelt('trainer', 7, mitTrainern()), v = w.vereine.v1, x = vorliebeVon(w, v)!; expect(v.taktik).toMatchObject({ formation: '3-4-2-1', stil: 'manndeckung', pressing: 1 }); expect(x).toMatchObject({ belegt: true, bekannt: true, quelle: 'https://example.org/1' });
  expect(w.vereine.v2.taktik).toMatchObject({ formation: '4-4-2', vorgaben: { tempo: -1 } }); expect(w.trainer!.Niemand).toBeUndefined(); expect(w.vereine.v0.taktik.stil).toBeUndefined();
  const spiele = w.spiele.filter(s => s.h === 'v1' || s.a === 'v1').slice(0, EINGEWOEHNUNG); for (const s of spiele) { waehleTaktik(w, v, s); expect(v.taktik).toMatchObject({ formation: '3-4-2-1', stil: 'manndeckung', pressing: 1 }); }
  for (const u of Object.values(w.vereine)) if (u.id !== 'v0') { expect(TAKTIKEN[u.taktik.stil!], u.id).toBeTruthy(); expect(u.taktik.formation).toBe(vorliebeVon(w, u)!.formation); }
  expect(vorliebeVon(w, w.vereine.v5)).toMatchObject({ belegt: false, bekannt: false }); expect(vorliebeVon(testwelt('trainer', 99), w.vereine.v5)).toEqual(vorliebeVon(w, w.vereine.v5));
});
test('Später variiert der Trainer, in der Krise stellt er um, Erfolg bestätigt die Umstellung', () => {
  const w = testwelt('sportdirektor', 7, mitTrainern()), v = w.vereine.v1, t = v.taktik, p = w.trainer!['Trainer 1']; p.flexibel = 1; t.spiele = 10;
  const formen = new Set(w.spiele.filter(s => s.h === 'v1' || s.a === 'v1').map(s => { waehleTaktik(w, v, s); return t.formation; })); expect([...formen].sort()).toEqual(['3-4-2-1', '3-4-3']);
  for (let i = 0; i < 40 && !t.umstellung; i++) { w.datum = `2026-10-${String(i % 28 + 1).padStart(2, '0')}`; werteTaktik(w, v, 'N'); } expect(t.umstellung).toBeTruthy(); expect(t.umstellung!.formation === '3-4-2-1' && t.umstellung!.stil === 'manndeckung').toBe(false);
  const neu = { ...t.umstellung! }; for (const e of 'SSSNN') werteTaktik(w, v, e as 'S'); expect(t.umstellung).toEqual({ ...neu, fest: true }); waehleTaktik(w, v, w.spiele[0]); expect(t.stil).toBe(neu.stil);
  t.umstellung = neu; t.serie = ''; for (let i = 0; i < 5; i++) werteTaktik(w, v, 'N'); expect(t.umstellung).toBeUndefined();
  setzeTrainer(w, v, 'Trainer 2'); expect(t).toMatchObject({ formation: '4-4-2', stil: 'cholismo' }); expect(t.spiele).toBeUndefined(); expect(profil(w, 'Trainer 1').formation).toBe('3-4-2-1');
  expect(w.post.some(n => n.titel === 'Ich stelle um')).toBe(false);
});
test('Der eigene Trainer erklärt dem Sportdirektor eine Umstellung', () => {
  const w = testwelt('sportdirektor', 7, mitTrainern()), v = w.vereine.v0; profil(w, v.trainer).flexibel = 1; for (let i = 0; i < 60 && !v.taktik.umstellung; i++) { w.datum = `2026-10-${String(i % 28 + 1).padStart(2, '0')}`; werteTaktik(w, v, 'N'); } const n = w.post.find(n => n.titel === 'Ich stelle um')!; expect(n.von).toBe(v.trainer); expect(n.text).toContain(v.taktik.umstellung!.formation);
});
test('Laufende Karrieren übernehmen neue Trainerdaten einmal, alte Partien und Spielstände laufen weiter', () => {
  const w = testwelt('trainer'); expect(w.trainer!['Trainer 1'].stil).toBeUndefined(); for (const v of Object.values(w.vereine)) { delete v.taktik.stil; delete v.taktik.plan; }
  uebernimmTrainer(w, mitTrainern()); expect(w.vereine.v1.taktik.formation).toBe('3-4-2-1'); expect(w.vereine.v1.taktik.elf.filter(Boolean)).toHaveLength(11); w.trainer!['Trainer 1'].formation = '4-3-3'; uebernimmTrainer(w, mitTrainern()); expect(w.trainer!['Trainer 1'].formation).toBe('4-3-3');
  const s = w.spiele.find(s => s.h === 'v3')!; vorDemSpiel(w, s); const p = neuePartie(w, s); for (let i = 0; i < 30; i++) schritt(w, p); const alt = JSON.parse(JSON.stringify(p)); for (const t of alt.teams) { delete t.vorgaben; delete t.rollen; delete t.schuetzen; delete t.stil; } const neu = passePartieAn(w, alt)!; expect(neu.teams[0].vorgaben).toBeTruthy(); while (schritt(w, neu)); expect(neu.fertig).toBe(true);
});
test('Schützen und Plan für die Schlussphase gelten im Spiel', () => {
  const w = testwelt('trainer'), t = w.vereine.v0.taktik, s = w.spiele.find(s => s.h === 'v0')!; vorDemSpiel(w, s); t.schuetzen = { elfmeter: t.elf[2]! }; t.plan = { fuehrung: 'tieferblock', rueckstand: 'brechstange' };
  const p = neuePartie(w, s); while (p.schritt < 200) { if (p.pause) p.pause = false; schritt(w, p); } p.tore = [3, 0]; while (schritt(w, p) && p.teams[0].stil !== 'tieferblock') p.tore = [3, 0]; expect(p.teams[0].vorgaben.linie).toBe(-1); expect(p.ereignisse.some(e => e.text.includes('Tiefer Block'))).toBe(true);
  aendereTaktik(w, p, 0, { vorgaben: { tempo: 1 } }); expect(p.teams[0].plan).toBeUndefined(); expect(p.teams[0].vorgaben.tempo).toBe(1);
});
test('Verlässt ein Spieler den Verein, verliert er Rolle und Standards', () => {
  const t = { anweisungen: { a: 'schonen' }, rollen: { a: 'libero', b: 'anker' }, schuetzen: { ecke: 'a', elfmeter: 'b' } } as unknown as Taktik; vergiss(t, 'a'); expect(t).toEqual({ anweisungen: {}, rollen: { b: 'anker' }, schuetzen: { elfmeter: 'b' } });
});
test('Die Trainerdaten der echten Kaderdatei sind gültig', () => {
  const d = echteDaten(); if (!d?.trainer) return; expect(Object.keys(d.trainer).length).toBeGreaterThan(200);
  for (const [n, t] of Object.entries(d.trainer)) { for (const f of [t.formation, ...(t.andere ?? [])]) expect(FORMATIONEN[f], `${n} ${f}`).toBeTruthy(); expect(TAKTIKEN[t.stil], `${n} ${t.stil}`).toBeTruthy(); if (t.belegt) expect(t.quelle, n).toMatch(/^https:/); }
});
test('Die Taktikseite zeigt, wie gut die gesetzten Vorgaben zur Elf passen', () => {
  const w = testwelt(), t = w.vereine[w.verein].taktik, abwehr = () => FORMATIONEN[t.formation].flatMap((p, i) => ['IV', 'RV', 'LV'].includes(p.pos) ? [w.spieler[t.elf[i]!]] : []), tempo = (n: number) => { for (const s of abwehr()) for (const a of ['Geschwindigkeit', 'Beschleunigung'] as const) s.attr[ATTRIBUTE.indexOf(a)] = n; };
  setzeIdee(t, 'ausgewogen'); t.pressing = 0; expect(ansichten.taktik(w).passt).toEqual({});
  setzeVorgaben(t, { linie: 1 }); tempo(95); const schnell = ansichten.taktik(w).passt['linie+']; tempo(15); const langsam = ansichten.taktik(w).passt['linie+']; expect(schnell).toBeGreaterThan(0.5); expect(langsam).toBeLessThan(-0.5);
  t.pressing = 1; expect(ansichten.taktik(w).passt).toHaveProperty('pressing+'); t.elf[3] = null; expect(() => ansichten.taktik(w)).not.toThrow();
});
