import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { hindernis } from '../src/kern/markt.ts';
import { geschuetzt } from '../src/kern/schutz.ts';
import { ligatabelle } from '../src/kern/tabelle.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Startdaten, Welt } from '../src/kern/typen.ts';
import { teilrunde, zuAltFuerU21 } from '../src/kern/u21.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { verschiebeGrund } from '../src/kern/zweite.ts';
import { testdaten } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
/** 24 Vereine mit je einer U21, deren Liga nicht alle Paarungen spielt */
function u21daten(): Startdaten {
  const d = testdaten(24); d.wettbewerbe.push({ id: 'u', name: 'U21-Liga', land: 'GER', stufe: 21, art: 'u21' });
  const zwei = d.vereine.map(v => ({ ...v, id: `${v.id}u`, name: `${v.name} U21`, liga: 'u', staerke: 58, hauptverein: v.id }));
  d.spieler.push(...zwei.flatMap(v => (['TW', 'IV', 'IV', 'LV', 'RV', 'DM', 'ZM', 'ZM', 'LA', 'RA', 'ST', 'ST'] as const).map((pos, i) => ({ name: `Jung${v.id}${i} Talent${v.id}${i}`, nr: 40 + i, nat: 'GER', geb: i % 3 ? `200${5 + i % 3}-03-04` : null, cm: 180, pos, posStatus: 'vorläufig' as const, verein: v.id, leiheVon: null, leiheAn: null, staerke: null })))); d.vereine.push(...zwei); return d;
}
const welt = (verein = 'v0', modus: 'trainer' | 'sportdirektor' = 'trainer') => neueWelt(u21daten(), { id: 't', name: 'T', nutzer: 'Ich', modus, verein, saat: 5 });
const bis = (w: Welt, datum: string) => { while (w.datum < datum) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); if (w.vorstand) w.vorstand.vertrauen = 90; } };

test('Spielplan der U21: jeder 20 Spiele, zehn daheim, kein Gegner doppelt, auch bei 31 Vereinen', () => {
  for (const n of [31, 24, 23]) {
    const v = Array.from({ length: n }, (_, i) => `t${i}`), r = teilrunde(v, 20, new Zufall(n)), alle = r.flat(); expect(r.length).toBe(n % 2 ? 21 : 20); expect(alle.length).toBe(n * 10);
    for (const x of v) { expect(alle.filter(p => p[0] === x).length).toBe(10); expect(alle.filter(p => p[1] === x).length).toBe(10); } expect(new Set(alle.map(p => [...p].sort().join())).size).toBe(alle.length); for (const t of r) expect(new Set(t.flat()).size).toBe(t.length * 2);
  }
});
test('Eine Saison: Play-offs der besten 16, kein Auf- und Abstieg, danach greift die Altersgrenze', () => {
  const w = welt(), liga = w.ligen.find(l => l.id === 'u')!, vereine = [...liga.vereine].sort(); expect(kader(w, 'v3u').every(s => !zuAltFuerU21(w, s))).toBe(true); expect(kader(w, 'v3u').length).toBeGreaterThanOrEqual(20);
  expect(kader(w, 'v3u').filter(s => s.herkunft.geb === 'geschätzt').some(s => !s.geb.endsWith('-01-01'))).toBe(true);
  bis(w, '2027-06-22'); const ko = w.spiele.filter(s => s.liga === 'rel-u'); expect(ko.map(s => s.runde!.split(', ')[1])).toEqual([...Array(8).fill('Achtelfinale'), ...Array(4).fill('Viertelfinale'), 'Halbfinale', 'Halbfinale', 'Finale']); expect(ko.every(s => s.erg)).toBe(true);
  expect(ko[0].h).toBe(ligatabelle(liga, w.spiele)[0].verein); expect(ansichten.liga(w, { liga: 'u' }).relegation.length).toBe(15);
  bis(w, '2027-07-08'); expect([...w.ligen.find(l => l.id === 'u')!.vereine].sort()).toEqual(vereine); const f = ko.at(-1)!; expect([f.h, f.a]).toContain(w.archiv[0].meister!.u);
  for (const v of vereine) { const k = kader(w, v); expect(k.length).toBeGreaterThanOrEqual(20); expect(k.length).toBeLessThanOrEqual(36); expect(k.filter(s => zuAltFuerU21(w, s)).map(s => s.name)).toEqual([]); }
  // Talente rücken aus der eigenen U19 auf, manche kommen von anderen Vereinen.
  const neu = Object.values(w.spieler).filter(s => s.verein && s.geb.startsWith('2008')); expect(neu.some(s => w.vereine[s.verein!].hauptverein)).toBe(true); expect(neu.some(s => !w.vereine[s.verein!].hauptverein)).toBe(true);
});
test('Zu alte Spieler dürfen nicht in die U21', () => {
  const w = welt('v0', 'sportdirektor'), alt = kader(w, 'v0').find(s => s.geb < '2000')!, fremd = kader(w, 'v5').find(s => s.geb < '2000')!; expect(verschiebeGrund(w, alt)).toContain('zu alt'); expect(hindernis(w, fremd, 'v0u')).toContain('zu alt');
});
test('Echte Spieler ohne bekanntes Geburtsdatum bleiben bis 21 aus Gerüchten heraus', () => {
  const w = welt(), s = kader(w, 'v3u').find(s => s.herkunft.geb === 'geschätzt' && s.herkunft.staerke !== 'erzeugt')!; s.geb = '2006-03-04'; expect(geschuetzt(w, s)).toBe(true); s.herkunft.geb = 'vorläufig'; expect(geschuetzt(w, s)).toBe(false);
});
test('Eigene U19: Übriggebliebene gehen in die U21 oder zu einem anderen Verein', () => {
  const w = welt(); bis(w, '2027-06-20'); const gehen = w.jugend!.kader.filter(s => s.geb.startsWith('2008')).map(s => s.name + s.geb); bis(w, '2027-07-05');
  const da = Object.values(w.spieler).filter(s => gehen.includes(s.name + s.geb)); expect(da.length).toBeGreaterThan(gehen.length / 2); expect(da.every(s => s.verein)).toBe(true); expect(da.some(s => s.verein === 'v0u')).toBe(true); expect(da.filter(s => !['v0', 'v0u'].includes(s.verein!)).every(s => s.ausbildung === 'v0')).toBe(true);
  expect(w.post.some(p => p.titel === 'Abschied aus der U19' || p.titel === 'Neue Spieler aus der Jugend')).toBe(true);
});

test('nur der Jahrgang bekannt: das Geburtsdatum gilt als geschätzt und der Spieler bleibt bis 21 geschützt', () => {
  const d = testdaten(), [a, b] = d.spieler.filter(s => s.verein === 'v0'); a.geb = b.geb = '2006-03-04'; a.gebStatus = 'geschätzt';
  const w = neueWelt(d, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: 'v0', saat: 5 }), hier = (n: string) => Object.values(w.spieler).find(s => s.name === n && s.verein === 'v0')!;
  expect(hier(a.name).geb).toBe('2006-03-04'); expect(hier(a.name).herkunft.geb).toBe('geschätzt'); expect(geschuetzt(w, hier(a.name))).toBe(true); expect(geschuetzt(w, hier(b.name))).toBe(false);
});
test('Zu starke Talente gehen zum 1. Juli auf Leihe und kommen zurück, der eigene Verein entscheidet selbst', () => {
  const w = welt('v5'), stark = (v: string) => { const s = kader(w, v).filter(x => x.pos !== 'TW' && !w.wechsel.some(y => y.spieler === x.id && !y.vollzogen)).sort((a, b) => b.geb.localeCompare(a.geb))[0]; s.attr = s.attr.map(() => w.vereine[v].niveau + 12); s.pot = 90; s.vertragBis = '2031-06-30'; return s; };
  bis(w, '2027-06-20'); while (w.datum < '2027-06-28') { weiter(w, 'tag'); if (eigenesSpielHeute(w)) spieleDesTages(w); } expect(w.datum).toBe('2027-06-28'); const a = stark('v3u'), b = stark('v5u'); bis(w, '2027-07-08'); // Ohne schon vereinbarten Wechsel. Erst kurz vorher stark, sonst kauft ihn im Winter ein anderer Verein.
  const jetzt = w.spieler[a.id];
  if (jetzt.leiheVon) { expect(jetzt.leiheVon).toBe('v3u'); expect(w.vereine[jetzt.verein!].hauptverein).toBeUndefined(); } else expect(jetzt.verein).toBe('v3'); // geliehen oder schon bei den Profis
  expect(w.spieler[b.id].leiheVon).toBeNull(); const leihen = w.wechsel.filter(x => x.leihe && x.von?.endsWith('u') && x.vereinbart === '2027-07-01'); expect(leihen.length).toBeGreaterThan(0); expect(leihen.map(x => x.von)).not.toContain('v5u');
  for (const v of w.ligen.find(l => l.id === 'u')!.vereine) expect(kader(w, v).length).toBeGreaterThanOrEqual(18); const id = leihen[0].spieler, heim = leihen[0].von!; bis(w, '2028-07-08'); const s = w.spieler[id]; if (s?.leiheVon === heim) expect(s.leiheEnde! > '2028-07-08').toBe(true); // höchstens eine neue Leihe, keine liegen gebliebene
});
