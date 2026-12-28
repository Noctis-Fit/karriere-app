import { expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { amtVon, nachkarriere, verabschiede } from '../src/kern/ehemalige.ts';
import { absage, absturzwoche, beendeKarriere, karriereentscheidung, nachVerletzung, TOP, treuerabatt, ueberrede, verbindung, verfalle, vereinssuche } from '../src/kern/lebenslauf.ts';
import { forderung, vereinbare } from '../src/kern/markt.ts';
import { beantwortePost } from '../src/kern/post.ts';
import { bewerber } from '../src/kern/stab.ts';
import { staerke } from '../src/kern/staerke.ts';
import { weiter } from '../src/kern/tag.ts';
import type { Spieler, Welt } from '../src/kern/typen.ts';
import { uebernimmLaufbahn } from '../src/kern/welt.ts';
import { entpackeWelt, packeWelt } from '../src/speicher/packen.ts';
import { testdaten, testwelt } from './hilfe.ts';

const stark = (w: Welt, v: string, st: number, geb = '1999-05-05') => { const s = kader(w, v).find(x => x.pos === 'ST')!; for (let i = 0; i < 4; i++) { const d = st - staerke(s); s.attr = s.attr.map(a => Math.min(99, a + d)); } s.geb = geb; s.zufrieden = 60; return s; };
/** Wiederholt einen Versuch mit frischer Welt und wechselnder Saat, weil die Entscheidungen vom Zufall abhängen */
const zaehle = (n: number, f: (w: Welt, i: number) => boolean) => { let z = 0; const d = testdaten(); for (let i = 0; i < n; i++) if (f(testwelt('sportdirektor', i + 1, d), i)) z++; return z; };

test('Topspieler lehnen kleinere Vereine ab und reden mit großen', () => {
  const w = testwelt(), s = stark(w, 'v1', 88); expect(staerke(s)).toBeGreaterThanOrEqual(TOP);
  for (const v of ['v8', 'v12', 'v17']) expect(absage(w, s, v)).toContain('Topverein');
  expect(forderung(w, s, 'v12').absage).toBeTruthy(); s.zufrieden = 30; w.vereine.v0.niveau = 90; expect(absage(w, s, 'v0')).toBeNull();
  // Wer gerade erst gewechselt ist, bleibt vorerst.
  s.zufrieden = 60; w.datum = '2026-08-01'; vereinbare(w, s, 'v0', { abloese: 0, gehalt: 1e6, handgeld: 0, jahre: 4 }); w.wechsel[0].termin = '2026-07-01'; s.verein = 'v0'; w.vereine.v1.niveau = 99; expect(absage(w, s, 'v1')).toContain('erst seit Kurzem');
  const normal = kader(w, 'v12').find(x => staerke(x) < 74)!; expect(absage(w, normal, 'v13')).toBeNull();
});
test('Am Ende der Laufbahn geht es zum Jugendklub, zu früheren Vereinen oder in die Heimat, mit Nachlass beim Gehalt', () => {
  const w = testwelt(), s = stark(w, 'v1', 82, '1991-05-05'); s.nat = 'BRA'; expect(verbindung(w, s, 'v15')).toBeNull(); expect(absage(w, s, 'v15')).toBeTruthy();
  s.jugendvereine = ['v15']; s.frueher = ['v14']; expect([verbindung(w, s, 'v15'), verbindung(w, s, 'v14')]).toEqual(['jugend', 'frueher']); expect(absage(w, s, 'v15')).toBeNull(); expect(treuerabatt(w, s, 'v15')).toBe(0.5);
  s.nat = 'GER'; expect(verbindung(w, s, 'v13')).toBe('heimat');
  // In der besten Zeit zählt die Verbindung noch nicht.
  s.geb = '2000-05-05'; expect(absage(w, s, 'v15')).toContain('Topverein'); expect(treuerabatt(w, s, 'v15')).toBe(1);
});
test('Vereinslose Topspieler finden bald einen Verein', () => {
  const w = testwelt(), s = stark(w, 'v1', 84); s.verein = null; s.vertragBis = '2026-06-30'; for (const v of Object.values(w.vereine)) { v.konto = 1e8; v.lohnrahmen = 1e9; }
  for (let i = 0; i < 25 && !w.wechsel.some(x => x.spieler === s.id); i++) { vereinssuche(w); w.datum = plusTage(w.datum, 7); } expect(w.wechsel.some(x => x.spieler === s.id) || w.post.some(p => p.spieler === s.id)).toBe(true);
});
test('Karriereende: niemand unter 33, mit 40 jeder, am 1. Juli verschwindet der Spieler und bleibt als Ehemaliger', () => {
  const w = testwelt(), alt = stark(w, 'v0', 80, '1986-01-01'), jung = kader(w, 'v0').find(s => s.geb > '1996')!;
  for (const m of ['02', '03', '04', '05']) { w.datum = `2027-${m}-01`; karriereentscheidung(w); }
  expect(alt.karriereende).toEqual({ am: '2027-06-30', grund: 'alter' }); expect(jung.karriereende).toBeUndefined(); expect(w.post.some(p => p.spieler === alt.id && p.antworten?.length === 2)).toBe(true);
  expect(beendeKarriere(w, alt)).toBe(false); w.datum = '2027-07-01'; expect(beendeKarriere(w, alt)).toBe(true); expect(w.spieler[alt.id]).toBeUndefined();
  expect(w.ehemalige![0]).toMatchObject({ name: alt.name, mein: true, ende: '2027-07-01' }); expect(ansichten.ehemalige(w).mein[0].name).toBe(alt.name);
});
test('Der Nutzer kann Spieler manchmal zum Weitermachen überreden, nach einer Verletzung nie', () => {
  const ja = zaehle(60, w => { const s = kader(w, 'v0')[3]; s.geb = '1992-01-01'; s.zufrieden = 85; s.vertragBis = '2027-06-30'; s.karriereende = { am: '2027-06-30', grund: 'alter' }; ueberrede(w, s); return !s.karriereende && s.vertragBis === '2028-06-30'; }); expect(ja).toBeGreaterThan(10); expect(ja).toBeLessThan(50);
  const w = testwelt(), s = kader(w, 'v0')[3]; s.karriereende = { am: '2027-06-30', grund: 'verletzung' }; expect(ueberrede(w, s)).toContain('kann nach der Verletzung nicht'); expect(s.karriereende).toBeDefined();
  // Die Antwort im Postfach führt zur selben Entscheidung.
  const a = kader(w, 'v0')[5]; a.geb = '1986-01-01'; for (const m of ['02', '03', '04', '05']) { w.datum = `2027-${m}-01`; karriereentscheidung(w); } const p = w.post.find(x => x.spieler === a.id)!; expect(beantwortePost(w, p.id, 0)).toBeTruthy(); expect(a.karriereende).toBeDefined();
});
test('Schwere Verletzungen beenden selten die Karriere, leichte nie. Ein vereinbarter Wechsel platzt dann', () => {
  const w0 = testwelt(), bei = (geb: string, tage: number) => { const s = kader(w0, 'v3')[4]; let n = 0; s.geb = geb; for (let i = 0; i < 400; i++) { w0.saat = i; delete s.karriereende; delete s.schwere; delete s.absturz; s.verletzt = { art: 'Kreuzbandriss', bis: plusTage(w0.datum, tage) }; nachVerletzung(w0, s, tage); if (s.karriereende) n++; } return n; };
  expect(bei('1998-01-01', 30)).toBe(0); const jung = bei('2002-01-01', 220), alt = bei('1991-01-01', 220); expect(jung).toBeLessThan(14); expect(alt).toBeGreaterThan(30); expect(alt).toBeLessThan(110);
  for (let i = 1; i < 60; i++) {
    const w = testwelt('sportdirektor', i), s = kader(w, 'v3')[4]; w.datum = '2026-08-01'; const vorher = w.vereine.v0.konto, bei3 = w.vereine.v3.konto; s.geb = '1990-01-01'; vereinbare(w, s, 'v0', { abloese: 1e6, gehalt: 1e6, handgeld: 1e5, jahre: 2 }); s.verletzt = { art: 'Kreuzbandriss', bis: plusTage(w.datum, 220) }; nachVerletzung(w, s, 220);
    if (!s.karriereende) continue; expect(w.wechsel).toHaveLength(0); expect([w.vereine.v0.konto, w.vereine.v3.konto]).toEqual([vorher, bei3]); return;
  }
  throw new Error('Kein Fall gefunden.');
}, 30000);
test('Absturz: nur aus einem Tief ohne Ende, danach fällt die Stärke über Monate deutlich', () => {
  let faelle = 0; const lauf = (w: Welt, tief: string) => { const s = stark(w, 'v0', 82); s.phase = { kraft: -5, seit: w.datum, bis: tief }; w.datum = plusTage(w.datum, 184); absturzwoche(w); return s; };
  expect(zaehle(40, w => !!lauf(w, '2027-12-01').absturz)).toBe(0);
  const n = zaehle(60, w => {
    const s = lauf(w, '9999-12-31'); if (!s.absturz) return false; const st = staerke(s); if (faelle++ > 2) return true;
    for (let i = 0; i < 17; i++) { w.datum = plusTage(w.datum, 30); absturzwoche(w); verfalle(w, s); } expect(s.absturz.ende).toBe(true); expect(st - staerke(s)).toBeGreaterThanOrEqual(7); expect(st - staerke(s)).toBeLessThanOrEqual(19); expect(w.post.some(p => p.titel.includes('stürzt ab'))).toBe(true); expect(verfalle(w, s)).toBe(false); return true;
  }); expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(35);
});
test('Ehemalige übernehmen Ämter, werden Trainer und bewerben sich bei ihrem früheren Verein', () => {
  const w = testwelt(); weiter(w, 'tag'); const weg: Spieler[] = []; for (const v of ['v0', 'v1', 'v2', 'v3', 'v4', 'v5']) for (const s of kader(w, v).slice(0, 12)) { s.geb = '1990-01-01'; weg.push(s); }
  for (const s of weg) { verabschiede(w, s); delete w.spieler[s.id]; } expect(w.ehemalige!.length).toBeGreaterThan(15);
  let beworben = false; for (let i = 0; i < 60; i++) { w.datum = plusTage(w.datum, 30); nachkarriere(w); beworben ||= (['cotrainer', 'torwarttrainer', 'jugendleiter', 'sportdirektor'] as const).some(r => bewerber(w, r).some(b => b.frueher?.includes('bei uns'))); }
  const l = w.ehemalige!; expect(l.filter(e => amtVon(e)).length).toBeGreaterThan(4); expect(l.some(e => e.trainer && w.trainerfrei!.includes(e.name))).toBe(true); expect(beworben).toBe(true);
  // Ein früherer Spieler auf der Trainerbank steht mit diesem Amt in der Liste.
  const t = l.find(e => e.trainer)!; w.vereine.v9.trainer = t.name; w.trainerfrei = w.trainerfrei!.filter(n => n !== t.name); nachkarriere(w); expect(amtVon(t)).toMatchObject({ was: 'cheftrainer', verein: 'v9' }); expect(ansichten.kader(w, 'v9').ehemalige.some(e => e.name === t.name && e.was === 'Cheftrainer')).toBe(true);
});
test('Neue Angaben überstehen das Speichern, alte Spielstände laufen weiter und übernehmen Vereine aus einer neueren Kaderdatei', () => {
  const w = testwelt(), s = kader(w, 'v0')[0]; Object.assign(s, { jugendvereine: ['v3'], frueher: ['v4'], schwere: 1, karriereende: { am: '2027-06-30', grund: 'alter' }, absturz: { seit: '2026-07-01', bis: '2027-07-01', vorher: 80, tempo: 1, grund: 'form' } }); verabschiede(w, kader(w, 'v0')[1]);
  expect(entpackeWelt(JSON.parse(JSON.stringify(packeWelt(w))))).toEqual(JSON.parse(JSON.stringify(w)));
  const d = testdaten(), alt = testwelt('sportdirektor', 7, d); expect(ansichten.ehemalige(alt)).toEqual({ mein: [], amt: [], alle: [] }); d.spieler[0].jugend = ['v5']; d.spieler[0].frueher = ['v6']; const x = kader(alt, 'v0').find(y => y.name === d.spieler[0].name)!; x.frueher = ['v7']; uebernimmLaufbahn(alt, d); expect(x).toMatchObject({ jugendvereine: ['v5'], frueher: ['v6', 'v7'] }); expect(ansichten.spieler(alt, x.id).jugendvereine).toEqual(['Verein 5']);
});
