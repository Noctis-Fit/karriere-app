import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { weiter, eigenesSpielHeute, uebernimm, vorDemSpiel } from '../src/kern/tag.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { ergaenzeVereinswelt, haltung, trageEin, vereinsjahr, zielzuschlag, ZIELE } from '../src/kern/vereinswelt.ts';
import { saisonziel, vorstandsziel } from '../src/kern/post.ts';
import type { TabellenZeile, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { schreibeZeilen, liesZeilen } from '../src/speicher/packen.ts';
import { testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const zeile = (verein: string, i: number): TabellenZeile => ({ verein, sp: 34, s: 0, u: 0, n: 0, tore: 0, gegen: 0, punkte: 90 - i * 3 });
/** Zwei Ligen mit je 18 Vereinen */
const zweiLigen = () => { const d = testdaten(36); d.wettbewerbe.push({ id: 'de2', name: 'Zweite Testliga', land: 'GER', stufe: 2 }); d.vereine.forEach((v, i) => { if (i >= 18) v.liga = 'de2'; v.staerke = 84 - i * 0.7; }); return d; };
/** Rechnet Jahre nur in der Vereinswelt weiter. `ordne` bestimmt die Tabelle. */
function jahre(w: Welt, n: number, ordne: (l: string[]) => string[] = l => l) {
  const vorher = new Map(Object.values(w.vereine).map(v => [v.id, v.liga]));
  for (let i = 0; i < n; i++) { const t = Object.fromEntries(w.ligen.map(l => [l.id, ordne([...l.vereine]).map(zeile)])); w.saison++; w.datum = `${w.saison}-07-01`; vereinsjahr(w, t, w.saison - 1, vorher); }
}

test('Alte Spielstände bekommen Entwicklung und Chronik nachträglich', () => {
  const w = testwelt(); for (const v of Object.values(w.vereine)) delete v.weg; delete w.chronik; ergaenzeVereinswelt(w);
  expect(w.chronik).toEqual([]); for (const v of Object.values(w.vereine)) { expect(v.weg!.tradition).toBe(v.niveau); expect(ZIELE[v.weg!.ziel]).toBeTruthy(); }
  const vorher = JSON.stringify(w.vereine); ergaenzeVereinswelt(w); expect(JSON.stringify(w.vereine)).toBe(vorher);
});
test('Ohne Investoren und Krisen bleibt der Haushalt der Liga gleich, das mittlere Niveau immer', () => {
  const w = testwelt(), summe = () => Object.values(w.vereine).reduce((n, v) => n + v.einnahmen, 0), mitte = () => Object.values(w.vereine).reduce((n, v) => n + v.niveau, 0) / 18, s = summe(), m = mitte();
  jahre(w, 1); expect(mitte()).toBeCloseTo(m, 1); if (!w.chronik!.some(e => ['investor', 'krise', 'ausstieg'].includes(e.art))) expect(Math.abs(summe() / s - 1)).toBeLessThan(0.03);
});
test('Dauerhafter Erfolg macht reicher und angesehener, dauerhafter Misserfolg ärmer', () => {
  // Der Schwächste gewinnt vier Jahre lang, der Stärkste wird Letzter. Gerechnet über mehrere Welten, weil Zufall dabei ist.
  let gut = 0, schlecht = 0, rang = 0; for (let saat = 1; saat <= 6; saat++) { const w = testwelt('sportdirektor', saat), a = w.vereine.v17, b = w.vereine.v1, [x, y, n] = [a.einnahmen, b.einnahmen, a.niveau]; jahre(w, 4, l => ['v17', ...l.filter(v => v !== 'v17' && v !== 'v1'), 'v1']); gut += a.einnahmen / x; schlecht += b.einnahmen / y; rang += a.niveau - n; }
  expect(gut / 6).toBeGreaterThan(1.08); expect(schlecht / 6).toBeLessThan(0.97); expect(rang / 6).toBeGreaterThan(0.5);
});
test('Hohe Schulden führen zum Umbau, der nach zwei bis drei Jahren endet', () => {
  const w = testwelt(), v = w.vereine.v6, lohn = v.lohnrahmen; v.finanzen!.schulden = v.finanzen!.kredit = v.einnahmen * 0.8; jahre(w, 1);
  if (v.weg!.investor) throw new Error('Diese Saat bringt einen Investor, bitte eine andere wählen.');
  expect(v.weg!.umbau).toBeTruthy(); expect(v.weg!.ziel).toBe('sanieren'); expect(v.lohnrahmen).toBeLessThan(lohn); expect(Object.values(w.spieler).filter(s => s.verein === 'v6' && s.liste).length).toBe(5); expect(haltung(w, 'v6').eifer).toBeLessThan(0.5);
  expect(w.chronik!.some(e => e.art === 'krise' && e.verein === 'v6')).toBe(true); v.finanzen!.schulden = 0; jahre(w, 3); expect(v.weg!.umbau).toBeUndefined(); expect(v.weg!.ziel).not.toBe('sanieren');
});
test('Im Verein des Nutzers ändert sich das Saisonziel, verkauft wird nichts ohne ihn', () => {
  const w = testwelt(), v = w.vereine[w.verein]; v.finanzen!.schulden = v.finanzen!.kredit = v.einnahmen * 0.8; jahre(w, 1); expect(v.weg!.umbau).toBeTruthy();
  expect(Object.values(w.spieler).some(s => s.verein === w.verein && s.liste)).toBe(false); expect(w.post.some(n => n.titel === 'Wir müssen sparen' && n.wichtig)).toBe(true); expect(zielzuschlag(w)).toBe(2); vorstandsziel(w); expect(w.ziel).toBe(saisonziel(w) + 2);
  expect(haltung(w, w.verein)).toEqual({ eifer: 1, jugend: 1, druck: 1 });
});
test('Über Jahrzehnte entstehen Investoren, Ausstiege und Krisen in glaubhafter Zahl, und nichts läuft davon', () => {
  const w = neueWelt(zweiLigen(), { id: 't', name: 'T', nutzer: 'Ich', modus: 'sportdirektor', verein: 'v5', saat: 11 }); jahre(w, 40);
  const n = (a: string) => w.chronik!.filter(e => e.art === a).length; expect(n('investor')).toBeGreaterThan(2); expect(n('investor')).toBeLessThan(40); expect(n('ausstieg')).toBeGreaterThan(0); expect(n('krise')).toBeGreaterThan(4); expect(n('krise')).toBeLessThan(60);
  for (const v of Object.values(w.vereine)) { expect(v.niveau).toBeGreaterThan(40); expect(v.niveau).toBeLessThan(95); expect(v.einnahmen).toBeGreaterThan(0); expect(Number.isInteger(v.lohnrahmen)).toBe(true); expect(v.weg!.verlauf.length).toBeLessThanOrEqual(10); }
});
test('Die Chronik bleibt begrenzt und behält das Wichtige', () => {
  const w = testwelt(); trageEin(w, 'sensation', 'v1', 'groß', 3); for (let i = 0; i < 1100; i++) trageEin(w, 'ziel', 'v2', `${i}`); expect(w.chronik!.length).toBe(1000); expect(w.chronik!.at(-1)!.text).toBe('groß');
});
test('Eine echte Saison: Werdegang steht im Vereinsprofil und übersteht das Speichern', async () => {
  const w = testwelt('trainer', 4); while (w.saison === 2026) { const s = eigenesSpielHeute(w); if (s) { vorDemSpiel(w, s); uebernimm(w, s, berechneKomplett(w, s)); } weiter(w, 'tag'); }
  const p = ansichten.kader(w, 'v3').profil!; expect(p.verlauf).toHaveLength(1); expect(p.verlauf[0].saison).toBe('2026/27'); expect(ansichten.fussballwelt(w, 'land').chronik.length).toBe(w.chronik!.length);
  const zeilen = [...schreibeZeilen({ welt: w, partie: null })], z = (async function* () { yield* zeilen; })(); expect((await liesZeilen(z)).welt.vereine).toEqual(JSON.parse(JSON.stringify(w.vereine)));
});
