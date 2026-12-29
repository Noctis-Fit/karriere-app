import { FESTE_NAMEN, fanname } from '../src/kern/fannamen.ts';
import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { bekannteFreunde, bekannteRivalen, istDerby } from '../src/kern/derbys.ts';
import { andrang, anspruch, befreundet, ergaenzeFans, erwartungen, fandruck, fanhindernis, fanjahr, fanschritt, fanspiel, fanwoche, fahrtkosten, kulisse, rivalitaet, rueckhalt, stimme, stimmung, szene, wirkung } from '../src/kern/fans.ts';
import { interesse } from '../src/kern/finanzen.ts';
import { karrierewoche } from '../src/kern/karriere.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { berechneKomplett, neuePartie } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Protestgrund, Spiel, TabellenZeile, Welt } from '../src/kern/typen.ts';
import { liesZeilen, schreibeZeilen } from '../src/speicher/packen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const spiel = (h: string, a: string, erg: [number, number] | null = null): Spiel => ({ id: `x${h}${a}`, liga: 'de1', tag: 1, datum: '2026-10-10', h, a, erg });
const protest = (w: Welt, id: string, grund: Protestgrund, stufe: 1 | 2 | 3 = 1, wer?: string) => { w.vereine[id].fans!.protest = { grund, stufe, seit: w.datum, ...(wer && { wer }) }; };
const zeile = (verein: string, punkte: number): TabellenZeile => ({ verein, sp: 34, s: 0, u: 0, n: 0, tore: 0, gegen: 0, punkte });

test('Alte Spielstände bekommen Fans nachträglich, die eigene Stimmung bleibt', () => {
  const w = testwelt(); for (const v of Object.values(w.vereine)) delete v.fans; delete w.fankultur; w.medien!.stimmung = 33; ergaenzeFans(w); expect(stimmung(w, 'v0')).toBe(33); expect(stimmung(w, 'v3')).toBe(60);
  const vorher = JSON.stringify(w); ergaenzeFans(w); expect(JSON.stringify(w)).toBe(vorher);
});
test('Der eigene Verein hat nur eine Stimmung, die der Medien', () => { const w = testwelt(); stimme(w, 'v0', 7); expect(w.medien!.stimmung).toBe(67); expect(ansichten.fans(w)!.stimmung).toBe(67); expect(ansichten.medien(w).stimmung).toBe(67); });
test('Tradition und Aufschwung heben den Anspruch, ein Umbau senkt ihn', () => {
  const w = testwelt(), v = w.vereine.v6, n = (v.weg!.tradition = 70, anspruch(w, 'v6')); v.weg!.tradition += 20; expect(anspruch(w, 'v6')).toBeGreaterThan(n + 1); expect(erwartungen(w, w.ligen[0]).get('v6')!).toBeLessThan(7); const vorher = anspruch(w, 'v6'); v.weg!.umbau = { seit: 2026, bis: 2028 }; expect(anspruch(w, 'v6')).toBeLessThan(vorher - 1);
});
test('Ergebnisse wirken gemessen am Anspruch, Derbys stärker', () => {
  const w = testwelt(), normal = wirkung(w, 'v5', spiel('v5', 'v4', [0, 1])); expect(normal).toBeLessThan(0); expect(wirkung(w, 'v0', spiel('v0', 'v17', [0, 1]))).toBeLessThan(wirkung(w, 'v17', spiel('v17', 'v0', [0, 1])));
  w.fankultur!.hitze['v4/v5'] = 40; expect(rivalitaet(w, 'v5', 'v4')).toBe(2); expect(wirkung(w, 'v5', spiel('v5', 'v4', [0, 1]))).toBeCloseTo(normal * 1.7);
});
test('Stimmung, Protest und Preise verändern Andrang und Heimvorteil', () => {
  const w = testwelt(), s = spiel('v5', 'v4'), gut = rueckhalt(w, s), viele = interesse(w, s); stimme(w, 'v5', -40); expect(rueckhalt(w, s)).toBeLessThan(gut); expect(interesse(w, s)).toBeLessThan(viele);
  protest(w, 'v5', 'vorstand', 3); expect(rueckhalt(w, s)).toBeLessThan(0.65); expect(andrang(w, s)).toBeLessThan(0.8); expect(neuePartie(w, s).rueckhalt).toBe(rueckhalt(w, s)); expect(rueckhalt(w, { ...s, neutral: true })).toBe(1); if (szene(w.vereine.v5)) expect(kulisse(w, s)).toContain('Protest');
});
test('Weniger Rückhalt heißt weniger Punkte zu Hause', () => {
  const w = testwelt(), punkte = (stufe: 0 | 3) => { let n = 0; for (let i = 0; i < 250; i++) { const s = { ...spiel('v5', 'v4'), id: `p${i}` }; if (stufe) protest(w, 'v5', 'vorstand', 3); else delete w.vereine.v5.fans!.protest; const p = berechneKomplett(w, s), d = p.tore[0] - p.tore[1]; n += d > 0 ? 3 : d ? 0 : 1; } return n; };
  expect(punkte(0)).toBeGreaterThan(punkte(3));
});
test('Protest gegen den Trainer endet mit dessen Abschied und erhöht vorher den Druck', () => {
  const w = testwelt(); w.datum = '2026-10-05'; w.vereine.v5.fans!.stimmung = 20; protest(w, 'v5', 'trainer', 3, w.vereine.v5.trainer); expect(fandruck(w, 'v5')).toBe(1.8); expect(fandruck(w, 'v4')).toBe(1);
  w.vereine.v5.trainer = 'Jemand Neues'; fanwoche(w); expect(w.vereine.v5.fans!.protest).toBeUndefined(); expect(stimmung(w, 'v5')).toBeGreaterThan(25); expect(w.vereine.v5.fans!.ruhe).toBeTruthy();
});
test('Schlechte Stimmung führt zu Protesten, gute nicht', () => {
  const w = testwelt(); let schlecht = 0, gut = 0; for (let i = 0; i < 12; i++) { w.datum = `2026-${i < 4 ? '09' : i < 8 ? '10' : '11'}-0${1 + i % 4}`; for (let j = 1; j < 18; j++) w.vereine[`v${j}`].fans!.stimmung = j < 9 ? 20 : 75; fanwoche(w); }
  for (let j = 1; j < 18; j++) if (w.vereine[`v${j}`].fans!.protest) j < 9 ? schlecht++ : gut++; expect(schlecht).toBeGreaterThan(3); expect(gut).toBe(0);
});
test('Teure Karten: Die Fans protestieren, Preise senken beendet es', () => {
  const w = testwelt(); w.datum = '2026-10-05'; w.vereine.v0.finanzen!.preis = 1.4; expect(fanhindernis(w, 'preise')).toBeTruthy(); protest(w, 'v0', 'preise', 2); fanschritt(w, 'preise'); expect(w.vereine.v0.finanzen!.preis).toBe(1); expect(w.vereine.v0.fans!.protest).toBeUndefined(); expect(stimmung(w, 'v0')).toBeGreaterThan(60);
});
test('Schritte: Treffen, Fahrt und Fanbeirat haben Kosten, Wirkung und Sperren', () => {
  const w = testwelt(); w.datum = '2026-08-01'; const v = w.vereine.v0, geld = v.konto, m = w.medien!.stimmung; fanschritt(w, 'gespraech'); expect(() => fanschritt(w, 'gespraech')).toThrow('Treffen'); fanschritt(w, 'fahrt'); expect(v.konto).toBe(geld - fahrtkosten(v)); expect(() => fanschritt(w, 'fahrt')).toThrow('bezahlt');
  const s = w.spiele.find(x => x.id === v.fans!.fahrt)!; expect(s.a).toBe('v0'); const mit = rueckhalt(w, s); delete v.fans!.fahrt; expect(rueckhalt(w, s)).toBeGreaterThan(mit); v.fans!.fahrt = s.id; fanspiel(w, { ...s, erg: [1, 1] }, 0); expect(v.fans!.fahrt).toBeUndefined(); expect(fanhindernis(w, 'fahrt')).toContain('Tagen');
  fanschritt(w, 'beirat'); expect(ansichten.fans(w)!.beirat).toBe(true); expect(w.medien!.stimmung).toBeGreaterThan(m + 6); expect(fanhindernis(w, 'hart')).toContain('niemand');
  const t = testwelt('trainer'); expect(fanhindernis(t, 'fahrt')).toContain('Vereinsführung'); expect(fanhindernis(t, 'gespraech')).toBeNull();
});
test('Als Trainer kostet ein Protest gegen dich Vertrauen', () => { const w = testwelt('trainer'); w.datum = '2026-10-05'; w.medien!.stimmung = 20; protest(w, 'v0', 'trainer', 2, w.nutzer); const v = w.vorstand!.vertrauen; fanwoche(w); expect(w.vorstand!.vertrauen).toBeLessThan(v - 1); });
test('Aus engen Titelkämpfen wird eine Rivalität, und sie steht in der Chronik', () => {
  const w = testwelt(), t = { de1: ['v2', 'v3', ...w.ligen[0].vereine.filter(v => v !== 'v2' && v !== 'v3')].map((v, i) => zeile(v, 80 - i * (i > 1 ? 4 : 1))) }, vorher = new Map(Object.values(w.vereine).map(v => [v.id, v.liga]));
  for (let i = 0; i < 4 && rivalitaet(w, 'v2', 'v3') < 2; i++) fanjahr(w, t, 2026 + i, vorher); expect(rivalitaet(w, 'v2', 'v3')).toBe(2); expect(w.chronik!.some(e => e.art === 'rivalitaet')).toBe(true); expect(ansichten.kader(w, 'v2').fans!.rivalen.map(r => r.id)).toContain('v3');
});
test('Bekannte Freundschaften und Rivalitäten widersprechen sich nicht', () => {
  for (const a of ['schalke', 'bayern', 'hamburg', 'hertha', 'frankfurt', 'gladbach', 'napoli', 'hellasverona', 'juventus', 'arkagdynia']) { expect(bekannteRivalen(a).length + bekannteFreunde(a).length).toBeGreaterThan(0); for (const b of bekannteFreunde(a)) { expect(istDerby(a, b)).toBe(false); expect(bekannteFreunde(b)).toContain(a); } }
  const w = testwelt(); w.fankultur!.freunde.push('v1/v2'); expect(befreundet(w, 'v2', 'v1')).toBe(true);
});
test('Beim Vereinswechsel bleibt die Stimmung beim alten Verein', async () => {
  const { ergaenzeMedien } = await import('../src/kern/medien.ts'), w = testwelt(); w.medien!.stimmung = 25; w.vereine.v4.fans!.stimmung = 80; w.verein = 'v4'; ergaenzeMedien(w); expect(stimmung(w, 'v0')).toBe(25); expect(stimmung(w, 'v4')).toBe(70);
});
test('Eine ganze Saison läuft durch, bleibt im Rahmen und übersteht das Speichern', async () => {
  const w = testwelt('sportdirektor', 5); while (w.saison === 2026) { const s = eigenesSpielHeute(w); if (s) { vorDemSpiel(w, s); uebernimm(w, s, berechneKomplett(w, s)); } weiter(w, 'tag'); }
  const l = Object.values(w.vereine).map(v => stimmung(w, v.id)); expect(Math.min(...l)).toBeGreaterThanOrEqual(0); expect(Math.max(...l)).toBeLessThanOrEqual(100); expect(ansichten.fussballwelt(w).proteste).toBeTruthy();
  const zeilen = [...schreibeZeilen({ welt: w, partie: null })]; const r = await liesZeilen((async function* () { yield* zeilen; })()); expect(r.welt.vereine).toEqual(JSON.parse(JSON.stringify(w.vereine))); expect(r.welt.fankultur).toEqual(w.fankultur);
});
test('Namen der Fanszenen: Bezug zum Verein, keiner doppelt, weniger bekannte tragen den Vereinsnamen', () => {
  const l = [...FESTE_NAMEN.values()]; expect(l.length).toBeGreaterThan(250); expect(new Set(l.map(x => x.name)).size).toBe(l.length); expect(l.every(x => x.name && x.bezug?.endsWith('.'))).toBe(true);
  expect(fanname({ id: 'schalke', name: 'FC Schalke 04', liga: 'de2' }, 3).name).toContain('Königsblau'); expect(fanname({ id: 'x', name: 'TSV 1860 Rosenheim', liga: 'de5' }, 0)).toEqual({ name: 'Block 1860 Rosenheim' }); expect(fanname({ id: 'x', name: 'Grimsby Town', liga: 'en4' }, 0).name).toBe('Grimsby Town Faithful');
  const w = testwelt(); let n = 0; for (const v of Object.values(w.vereine)) { const x = szene(v); if (x) { n++; expect(x.name).toContain(v.name.split(' ').at(-1)!); } } expect(n).toBeGreaterThan(5);
});
test('Protest gegen den Trainer führt bei schwachem Tabellenplatz öfter zur Trennung', () => {
  const w = testwelt(); w.datum = '2026-12-07'; const l = w.ligen.find(l => l.vereine.includes('v0'))!, v = [...l.vereine].filter(id => id !== w.verein).sort((a, b) => w.vereine[b].niveau - w.vereine[a].niveau)[0];
  for (const s of w.spiele) if (s.liga === l.id && s.datum < w.datum) s.erg = s.h === v ? [0, 3] : s.a === v ? [3, 0] : [1, 1]; // Der Favorit verliert alles
  const quote = (stufe: 0 | 3) => { let n = 0; for (let i = 0; i < 400; i++) { const x = structuredClone(w); if (stufe) protest(x, v, 'trainer', stufe, x.vereine[v].trainer); karrierewoche(x, new Zufall(i)); if (x.stellen!.some(s => s.verein === v && s.amt === 'trainer')) n++; } return n; };
  const ohne = quote(0), mit = quote(3); expect(ohne).toBeGreaterThan(10); expect(mit).toBeGreaterThan(ohne * 1.3);
});
