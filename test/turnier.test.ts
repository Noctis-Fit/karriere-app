import { describe, expect, it } from 'vitest';
import { einsatzbereit } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { ansichten } from '../src/ansichten.ts';
import { altereNationen, ergaenzeNationen, gruppentabelle, rufeZurueck, spieleTurniere, turnierkalender, verteileDritte } from '../src/kern/turnier.ts';
import { ausgaben, WETTKAMPF, WM26, WM_PLAETZE } from '../src/kern/turnierdaten.ts';
import type { Konf, Startdaten, Turnierart, Welt } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten, testwelt } from './hilfe.ts';

const LAENDER: Record<Konf, string> = {
  UEFA: 'ESP FRA ENG POR BEL NED GER SUI ITA CRO NOR DEN AUT TUR SWE UKR HUN POL GRE WAL SCO SRB SVK SVN CZE IRL BIH ROU RUS', CONMEBOL: 'ARG BRA COL URU ECU PAR VEN CHI PER BOL',
  CAF: 'MAR SEN EGY CIV NGA ALG COD CMR MLI RSA BFA TUN GHA CPV GUI ANG BEN GAB UGA ZAM MOZ COM LBY GAM EQG MAD TAN TOG NIG KEN GNB SDN RWA ZIM NAM MWI SLE CGO BDI BOT LBR ETH LES SSD SOM ERI',
  AFC: 'JPN IRN AUS KOR KSA UZB QAT IRQ UAE JOR OMA SYR THA PLE CHN BHR VIE TJK KGZ IDN PRK KUW YEM SGP', CONCACAF: 'MEX USA CAN PAN CRC JAM HON CUW HAI GUA SLV TRI SUR NCA DOM GUY PUR CUB LCA VIN GUF ARU', OFC: 'NZL FIJ',
};
const POS = ['TW', 'TW', 'TW', 'IV', 'IV', 'IV', 'IV', 'LV', 'LV', 'RV', 'RV', 'DM', 'DM', 'ZM', 'ZM', 'ZM', 'OM', 'OM', 'LA', 'LA', 'RA', 'RA', 'ST', 'ST', 'ST', 'ST'] as const;
/** Alle Nationen mit je 26 erfundenen Spielern. Deutschland stellt nur Spieler der Testliga. */
function daten(): Startdaten {
  const d = testdaten();
  d.nationen = (Object.entries(LAENDER) as [Konf, string][]).flatMap(([konf, l]) => l.split(' ').map((id, i) => ({ id, name: `Land ${id}`, konf, punkte: 1800 - i * 14, kader: id === 'GER'
    ? d.spieler.slice(0, 26).map(s => ({ name: s.name, pos: s.pos, geb: s.geb, caps: 10, wm: true })) : POS.map((pos, n) => ({ name: `Vor${n} ${id}${n}`, pos, geb: `${1996 + n % 8}-01-01`, caps: n, wm: true })) })));
  return d;
}
const D = daten(), welt = () => testwelt('sportdirektor', 7, D);
/** Lässt nur den Turnierkalender laufen, ohne Vereinsspiele. */
function laufe(w: Welt, von: string, bis: string) { w.datum = von; while (w.datum < bis) { spieleTurniere(w); w.datum = plusTage(w.datum, 1); turnierkalender(w); } }
const turnier = (w: Welt, id: string) => w.turniere!.find(t => t.id === id)!;

describe('WM 2026', () => {
  it('beginnt mit den echten Ergebnissen in der K.-o.-Runde', () => {
    const w = welt(), t = turnier(w, 'wm2026'), kanada = t.spiele.find(s => s.nr === 73)!;
    expect(t.phase).toBe('ko'); expect(t.spiele.filter(s => s.erg)).toHaveLength(7); expect(t.spiele).toHaveLength(16);
    expect([kanada.h, kanada.erg]).toEqual(['CAN', [1, 0]]); expect(t.raus).toContain('RSA'); expect(t.raus).toContain('GER'); expect(t.raus).not.toContain('CAN'); expect(t.raus).toHaveLength(16 + 7);
    for (const g of WM26.tabellen) { expect(g.reduce((n, z) => n + z.tore - z.gegen, 0)).toBe(0); expect(g.reduce((n, z) => n + z.s - z.n, 0)).toBe(0); for (const z of g) expect(z.s + z.u + z.n).toBe(3); }
  });
  it('endet am 19. Juli mit einem Weltmeister und lässt alle Spieler heimkehren', () => {
    const w = welt(); laufe(w, '2026-07-01', '2026-07-20'); const t = turnier(w, 'wm2026');
    expect(t.phase).toBe('fertig'); expect(t.spiele).toHaveLength(32); expect(t.spiele.at(-1)!.datum).toBe('2026-07-19'); expect(w.turnierarchiv).toHaveLength(1); expect(t.spiele.some(s => s.h === 'CAN' && s.nr === 90)).toBe(true);
    expect(Object.values(w.spieler).some(s => s.abgestellt)).toBe(false); expect(w.post.some(n => n.titel.includes('gewinnt: Weltmeisterschaft 2026'))).toBe(true);
  });
  it('fehlt ohne Nationalteams in der Kaderdatei, sie lassen sich später nachladen', () => {
    const w = testwelt(); expect(w.nationen).toBeUndefined(); expect(() => laufe(w, '2027-01-01', '2027-07-20')).not.toThrow();
    w.datum = '2027-08-01'; expect(ergaenzeNationen(w, D)).toBe(true); expect(ergaenzeNationen(w, D)).toBe(false); expect(w.turniere).toEqual([]);
  });
});
describe('Kalender', () => {
  const arten = (j: number) => ausgaben(j).map(a => `${a.art}${a.jahr}`).sort();
  it('kennt die Ausgaben bis 2034', () => {
    expect(arten(2027)).toEqual(['afrika2027', 'asien2027', 'gold2027']); expect(arten(2028)).toEqual(['afrika2028', 'copa2028', 'em2028']); expect(arten(2030)).toEqual(['wm2030']); expect(arten(2034)).toContain('wm2034');
    for (let j = 2027; j < 2060; j++) expect(new Set(arten(j)).size).toBe(ausgaben(j).length);
    expect(Object.values(WM_PLAETZE).reduce((a, b) => a + b, 0)).toBe(48);
  });
  it('hat vollständige Turnierbäume', () => {
    for (const x of Object.values(WETTKAMPF)) { const s = x.format.runden.flatMap(r => r.spiele), nrn = new Set(s.map(q => q[0])); expect(nrn.size).toBe(s.length); for (const [nr, h, a] of s) for (const q of [h, a]) if ('WL'.includes(q[0])) { expect(nrn.has(+q.slice(1))).toBe(true); expect(+q.slice(1)).not.toBe(nr); }
      const erste = x.format.runden[0].spiele.flatMap(q => [q[1], q[2]]); expect(new Set(erste).size).toBe(erste.length); }
  });
  it('verteilt die Gruppendritten der WM in jeder Kombination', () => {
    const plaetze = WETTKAMPF.wm.format.runden[0].spiele.flatMap(s => [s[1], s[2]]).filter(x => x.length > 2), alle = 'ABCDEFGHIJKL'.split(''); let n = 0;
    const suche = (ab: number, l: string[]) => { if (l.length === 8) { n++; const v = verteileDritte(plaetze, l); if (!v || new Set(Object.values(v)).size !== 8) throw new Error(l.join('')); return; } for (let i = ab; i < 12; i++) suche(i + 1, [...l, alle[i]]); };
    suche(0, []); expect(n).toBe(495);
  });
});
describe('Turniere ab 2027', () => {
  it.each([['gold2027', '2027-02-01', '2027-07-12', 16, 39], ['afrika2027', '2027-02-01', '2027-07-18', 24, 52], ['asien2027', '2027-08-01', '2028-01-22', 24, 51], ['em2028', '2028-02-01', '2028-07-10', 24, 51], ['copa2028', '2028-02-01', '2028-07-10', 16, 32], ['wm2030', '2030-02-01', '2030-07-22', 48, 104]])('%s wird vollständig gespielt', (id, von, bis, teams, spiele) => {
    const w = welt(); laufe(w, von, bis); const t = turnier(w, id), l = t.gruppen.flat(), konf = WETTKAMPF[t.art as Turnierart].konf;
    expect(t.phase).toBe('fertig'); expect(new Set(l).size).toBe(teams); expect(t.spiele).toHaveLength(spiele); expect(t.spiele.at(-1)!.datum).toBe(t.ende); expect(t.spiele[0].datum).toBe(t.beginn);
    for (const a of l) { const tage = t.spiele.filter(s => s.h === a || s.a === a).map(s => s.datum); for (let i = 1; i < tage.length; i++) expect(tage[i] > plusTage(tage[i - 1], 1)).toBe(true); }
    for (let i = 0; i < t.gruppen.length; i++) for (const z of gruppentabelle(t, i)) expect(z.sp).toBe(teams === 16 && t.art === 'gold' ? 4 : 3);
    if (konf && !['copa', 'gold'].includes(t.art)) for (const a of l) expect(w.nationen![a].konf).toBe(konf); if (t.jahr <= 2028) expect(l).not.toContain('RUS');
    if (t.art === 'wm') for (const g of t.gruppen) for (const k of Object.keys(LAENDER) as Konf[]) expect(g.filter(x => w.nationen![x].konf === k).length).toBeLessThanOrEqual(k === 'UEFA' ? 2 : 1);
    const d = ansichten.turnier(w, { id }); expect(d.sieger).not.toBeNull(); expect(d.runden[0].name).toBe('Finale');
  });
  it('stellt Nationalspieler ab, zählt ihre Länderspiele und gibt sie nach dem Aus frei', () => {
    const w = welt(); w.datum = '2028-02-01'; laufe(w, '2028-02-01', '2028-06-05'); const t = turnier(w, 'em2028'); if (!t.gruppen.flat().includes('GER')) throw new Error('Testdaten: GER fehlt');
    const ab = Object.values(w.spieler).filter(s => s.abgestellt); expect(ab).toHaveLength(26); expect(ab.every(s => s.nat === 'GER' && !einsatzbereit(s))).toBe(true); const vorher = new Map(ab.map(s => [s.id, s.laenderspiele ?? 0]));
    laufe(w, '2028-06-05', '2028-07-10'); expect(ab.some(s => s.laenderspiele! >= vorher.get(s.id)! + 3)).toBe(true); expect(Object.values(w.spieler).some(s => s.abgestellt)).toBe(false);
  });
  it('lässt Vereine nie ohne Mannschaft', () => {
    const w = welt(), k = Object.values(w.spieler).filter(s => s.verein === 'v0'); for (const s of k) s.abgestellt = 'x'; rufeZurueck(w, k);
    const da = k.filter(einsatzbereit); expect(da.length).toBeGreaterThanOrEqual(13); expect(da.some(s => s.pos === 'TW')).toBe(true);
  });
  it('lässt fremde Nationalspieler altern und ersetzt Aufhörende', () => {
    const w = welt(), n = w.nationen!.BRA.extern.length; for (let j = 2027; j < 2045; j++) { w.datum = `${j}-07-01`; altereNationen(w, new Zufall(j)); }
    expect(w.nationen!.BRA.extern).toHaveLength(n); expect(w.nationen!.BRA.extern.every(e => +e.geb.slice(0, 4) >= 2003)).toBe(true); expect(w.nationen!.BRA.extern.some(e => e.erzeugt)).toBe(true);
  });
});
