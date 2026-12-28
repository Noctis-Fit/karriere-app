import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { themen } from '../src/kern/medien.ts';
import { jugendwechsel, mannschaft, runterGrund, schickRunter, wechsleTeam, ziehHoch } from '../src/kern/jugend.ts';
import { eigeneJugendspiele, jugendtermine, stand, YL } from '../src/kern/jugendliga.ts';
import { geschuetzt } from '../src/kern/schutz.ts';
import { paarungen } from '../src/kern/spielplan.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Startdaten, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { echteDaten, testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 120000 });
/** Der Vorstand bleibt geduldig, denn nach einer zufälligen Entlassung gäbe es keine eigene Jugend mehr. */
const bis = (w: Welt, datum: string) => { while (w.datum < datum) { if (w.vorstand) w.vorstand.vertrauen = 80; const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); } };
const mitEcht = (): Startdaten => ({ ...testdaten(), jugend: { stand: '2026-12-27', spieler: [['v0', 'Echter Junge', 'GER', '2010-05', 'ST'], ['v0', 'Alter Bekannter', 'GER', '2008-02-03', 'TW'], ['v3', 'Fremdes Talent', 'GER', '2009-07', 'OM']], gruppen: { 'GER-U19': [['v0', 'v1', 'v2', 'v3', '~TSV Beispiel'], ['v4', 'v5', 'v6', 'v7'], ['v8', 'v9', 'v10', 'v11'], ['v12', 'v13', 'v14', 'v15']] }, meister: [], rang: [] } });

test('Jeder Verein hat eine U19 und eine U17 mit passenden Jahrgängen, bei jedem Ansehen dieselben Spieler', () => {
  const w = testwelt('trainer', 7, mitEcht()); for (const v of Object.keys(w.vereine)) for (const [a, jung, alt] of [['U19', 2009, 2008], ['U17', 2011, 2010]] as const) {
    const l = mannschaft(w, v, a); expect(l.length).toBe(22); expect(l.filter(t => t.pos === 'TW').length).toBeGreaterThanOrEqual(2); for (const t of l) { expect(+t.geb.slice(0, 4)).toBeGreaterThanOrEqual(alt); expect(+t.geb.slice(0, 4)).toBeLessThanOrEqual(jung); } expect(mannschaft(w, v, a)).toEqual(l);
  }
  expect(mannschaft(w, 'v3', 'U19').filter(t => t.echt).map(t => t.name)).toEqual(['Fremdes Talent']); expect(w.jugend!.kader.length).toBe(44); expect(w.jugend!.kader.find(s => s.name === 'Echter Junge')).toMatchObject({ team: 'U17', herkunft: { geb: 'vorläufig' } });
  expect(Object.values(w.spieler).some(s => s.name === 'Echter Junge')).toBe(false); expect(JSON.stringify(w.jugend).length).toBeLessThan(90000);
});
test('Hochziehen und Zurückschicken ohne Transfer und ohne Kosten', () => {
  const w = testwelt('trainer'), konto = w.vereine.v0.konto, s = w.jugend!.kader.find(x => x.team === 'U19' && x.pos === 'ST')!, zahl = w.wechsel.length, vorher = kader(w, 'v0').length;
  const p = ziehHoch(w, s.id); expect(p.verein).toBe('v0'); expect(kader(w, 'v0').length).toBe(vorher + 1); expect(w.jugend!.kader.length).toBe(43); expect(p.gehalt).toBeGreaterThan(0); expect(mannschaft(w, 'v0', 'U19').some(t => t.schluessel === s.schluessel)).toBe(false);
  expect(runterGrund(w, p)).toBeNull(); w.vereine.v0.taktik.elf[0] = p.id; schickRunter(w, p.id); expect(w.spieler[p.id]).toBeUndefined(); expect(w.vereine.v0.taktik.elf).not.toContain(p.id); expect(w.jugend!.kader.find(x => x.id === p.id)).toMatchObject({ team: 'U19', attr: p.attr });
  expect([w.vereine.v0.konto, w.wechsel.length]).toEqual([konto, zahl]); ziehHoch(w, p.id); expect(w.spieler[p.id].verein).toBe('v0');
  const alt = kader(w, 'v0').find(x => x.geb < '2005')!; expect(runterGrund(w, alt)).toContain('zu alt'); expect(() => schickRunter(w, alt.id)).toThrow(); expect(() => ziehHoch(w, w.jugend!.kader.find(x => x.geb > '2011')!.id)).toThrow('zu jung');
  const u17 = w.jugend!.kader.find(x => x.team === 'U17' && x.pos === 'ZM')!; wechsleTeam(w, u17.id); expect(u17.team).toBe('U19'); wechsleTeam(w, u17.id); expect(u17.team).toBe('U17'); expect(() => wechsleTeam(w, w.jugend!.kader.find(x => x.team === 'U19' && x.pos === 'IV')!.id)).toThrow('zu alt');
});
test('DFB-Nachwuchsliga: Vorrunde, Meisterrunde, Hauptrunde und Endrunde bis zum Meister', () => {
  const w = testwelt('trainer', 7, mitEcht()), l = w.jugend!.ligen.find(l => l.id === 'GER-U19')!, vor = stand(w, l, '2026-08-01'); expect(vor.gruppen.length).toBe(4); expect(vor.gruppen.every(g => g.spiele.every(s => !s.erg))).toBe(true);
  const ganz = stand(w, l, '2027-06-30'); expect(ganz.gruppen.filter(g => g.phase === 'Meisterrunde').flatMap(g => g.tabelle).length).toBe(12); expect(ganz.meister).toBeTruthy(); expect(ganz.ko.at(-1)!.name).toBe('Finale'); for (const g of ganz.gruppen) for (const z of g.tabelle) expect(z.sp).toBe((g.tabelle.length - 1) * 2);
  const alle = ganz.gruppen.flatMap(g => g.spiele); for (const s of alle) expect(alle.filter(x => x.datum === s.datum && (x.h === s.h || x.a === s.h)).length).toBe(1);
  expect(w.jugend!.ligen.find(l => l.id === 'GER-U19-R')!.gruppen.flat().sort()).toEqual(['v16', 'v17']);
});
test('Eigene Jugendspiele werden gewertet, Talente sammeln Einsätze, der Saisonwechsel rückt die Jahrgänge auf', () => {
  const w = testwelt('trainer', 7, mitEcht()); bis(w, '2026-12-20'); const j = w.jugend!, fertig = eigeneJugendspiele(w).filter(s => s.erg); expect(fertig.length).toBeGreaterThan(8); for (const s of fertig) expect(j.spiele[s.id].e).toEqual(s.erg);
  const tore = fertig.reduce((n, s) => n + s.erg![s.h === 'v0' ? 0 : 1], 0); expect(j.kader.reduce((n, s) => n + s.stat.tore, 0)).toBe(tore); expect(j.kader.filter(s => s.stat.sp).length).toBeGreaterThan(24);
  const bleibt = j.kader.filter(s => s.geb >= '2009' && s.geb < '2010').map(s => s.id), auf = j.kader.filter(s => s.geb >= '2010' && s.geb < '2011').map(s => s.id), junger = mannschaft(w, 'v5', 'U17').filter(t => t.geb >= '2011').map(t => t.name).sort();
  bis(w, '2027-07-02'); expect(j.titel[0].saison).toBe(2026); expect(j.titel[0].meister['GER-U19']).toBeTruthy(); expect(j.kader.filter(s => s.team === 'U19').map(s => s.id)).toEqual(expect.arrayContaining([...bleibt, ...auf].filter(id => j.kader.some(s => s.id === id)))); expect(j.kader.every(s => +s.geb.slice(0, 4) >= 2009)).toBe(true);
  expect(j.kader.filter(s => s.geb >= '2012').length).toBe(11); expect(mannschaft(w, 'v5', 'U17').filter(t => t.geb < '2012').map(t => t.name).sort()).toEqual(junger); expect(j.spiele).toEqual({}); expect(w.post.some(n => n.titel === 'Neue Spieler aus der Jugend')).toBe(true);
  for (const v of Object.keys(w.vereine)) expect(kader(w, v).length).toBeGreaterThanOrEqual(18);
});
test('UEFA Youth League: Ligaphase wie bei den Profis, Meisterweg, K.-o.-Runden bis zum Sieger', () => {
  const d = testdaten(40), cl = d.vereine.slice(0, 36).map(v => v.id), spiele = paarungen(cl, new Zufall(3)).slice(0, 8).flatMap((t, i) => t.map(([h, a]) => ({ tag: i + 1, datum: ['2026-09-08', '2026-10-13', '2026-10-20', '2026-11-03', '2026-11-24', '2026-12-08', '2027-01-19', '2027-01-27'][i], h, a })));
  d.vereine.slice(20).forEach(v => { v.liga = 'gast'; v.land = 'FRA'; }); d.pokale = [{ id: 'cl', spiele }]; d.jugend = { stand: 'x', spieler: [], gruppen: {}, rang: ['GER', 'FRA'], meister: Array.from({ length: 50 }, (_, i): [string, string] => [`L${i}`, `~Meister ${i}`]) };
  const w = neueWelt(d, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: 'v0', saat: 4 }), s = stand(w, YL, '2027-06-30'); expect(s.gruppen[0].tabelle.every(z => z.sp === 6)).toBe(true); expect(s.ko.map(k => [k.name, k.spiele.length])).toEqual([['1. Runde', 20], ['2. Runde', 40], ['3. Runde', 20], ['Sechzehntelfinale', 16], ['Achtelfinale', 8], ['Viertelfinale', 4], ['Halbfinale', 2], ['Finale', 1]]);
  const t = s.gruppen[0].tabelle.map(z => z.verein), r32 = s.ko[3].spiele; expect(new Set(r32.flatMap(x => [x.h, x.a])).size).toBe(32); for (const x of r32) { const i = t.indexOf(x.h), k = t.indexOf(x.a); expect(i).toBeLessThan(16); if (i < 6) expect(k).toBeGreaterThanOrEqual(16); else expect(k).toBe(-1); }
  expect(s.meister).toBeTruthy(); expect(ansichten.jugendliga(w, { id: YL })!.name).toBe('UEFA Youth League'); expect(eigeneJugendspiele(w).filter(x => x.liga === YL).length).toBe(6);
});
test('Ansichten: eigener Nachwuchs mit Werten, fremder ohne', () => {
  const w = testwelt('trainer', 7, mitEcht()), ich = ansichten.jugend(w, {})!, sie = ansichten.jugend(w, { verein: 'v3' })!; expect(ich.eigener).toBe(true); expect(ich.spieler[0].staerke).toBeGreaterThan(20); expect(sie.spieler.every(s => s.staerke === null && s.hoch.length === 0)).toBe(true); expect(sie.echte).toBe(1); expect(ich.naechste.length).toBe(3); expect(ansichten.jugendliga(w, {})!.id).toBe('GER-U19');
});
test('Echte Minderjährige kommen nicht in Gerüchte oder Kritik', () => {
  const w = testwelt('trainer', 7, mitEcht()), s = ziehHoch(w, w.jugend!.kader.find(x => x.name === 'Echter Junge')!.id); expect(geschuetzt(w, s)).toBe(true); s.zufrieden = 5; expect(themen(w).find(t => t.id === 'kritik')!.spieler.some(x => x.id === s.id)).toBe(false);
  bis(w, '2026-12-01'); expect((w.medien!.geruechte ?? []).some(g => g.spieler === s.id)).toBe(false); expect(w.medien!.fragen.some(f => f.spieler === s.id)).toBe(false);
});
test('Ältere Spielstände ohne Jugend werden ergänzt', () => { const w = testwelt('trainer'); delete w.jugend; bis(w, '2026-07-10'); expect(w.jugend).toBeUndefined(); expect(ansichten.jugend(w, {})).toBeNull(); expect(jugendwechsel(w).eigen('v0', null)).toBeNull(); });
test('Sehr große Jugendstaffeln aus älteren Spielständen halten den Saisonwechsel nicht auf', () => {
  const t = jugendtermine(2026, 236, ['08-15', '05-09']); expect(t).toHaveLength(236); expect(t).toEqual([...t].sort()); expect(t[0] >= '2026-08-15' && t.at(-1)! <= '2027-05-09').toBe(true);
});
test.skipIf(!echteDaten())('Vereine aus Italien und Portugal: Jugendligen bleiben mit allen Amateurligen spielbar groß', () => {
  const d = echteDaten()!; for (const land of ['ITA', 'POR']) {
    const liga = d.wettbewerbe.find(l => l.land === land)!, w = neueWelt(d, { id: 't', name: 't', nutzer: 'Ich', modus: 'trainer', verein: d.vereine.find(v => v.liga === liga.id)!.id, saat: 1, laender: [land], unten: true });
    for (const l of w.jugend!.ligen) { expect(Math.max(...l.gruppen.map(g => g.length))).toBeLessThanOrEqual(20); expect(stand(w, l, '2027-06-30').gruppen.length).toBeGreaterThan(0); }
  }
}, 30000);
