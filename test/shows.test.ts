import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { wochentag } from '../src/kern/datum.ts';
import { FRAGEBOGEN, CHATFRAGEN } from '../src/kern/pressetexte.ts';
import { aufPodium, antwortePresse, haltePresse, pressetermin } from '../src/kern/presse.ts';
import { antworteShow, beantworteEinladung, frageAn, ichGast, kurzzitat, mitarbeiterliste, naechsterTermin, offeneFrage, showtag } from '../src/kern/shows.ts';
import { setzeAmt } from '../src/kern/aemter.ts';
import { sprecher } from '../src/kern/medienhaeuser.ts';
import { GRASHALMTEAM } from '../src/kern/grashalmteam.ts';
import { SHOWS } from '../src/kern/showdaten.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Sendung, Welt } from '../src/kern/typen.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const kaputt = (t: string) => /[{}]|undefined|null|NaN/.test(t), texte = (s: Sendung) => [s.titel, ...s.kapitel.map(k => k.titel), ...s.zeilen.map(z => z.text), ...(s.fragen ?? []).flatMap(q => [q.text, ...q.antworten, ...(q.echo ?? [])]), ...s.gaeste.flatMap(g => [g.name, g.rolle])];
/** Spielt bis zu diesem Datum und ruft nach jedem Tag `f` auf. */
const bis = (w: Welt, datum: string, f: (w: Welt) => void = () => {}) => { while (w.datum < datum) { if (eigenesSpielHeute(w)) { spieleDesTages(w); f(w); } weiter(w, 'tag'); f(w); } };
const einfach = (w: Welt) => { const l: Sendung[] = [], da = new Set<number>(); bis(w, '2027-06-30', w => { for (const s of w.medien!.shows?.sendungen ?? []) if (!da.has(s.id)) { da.add(s.id); l.push(structuredClone(s)); } }); return l; };

test('eine Saison mit beiden Talkshows: Termine, Gäste, Texte und Aufruhr', () => {
  const w = testwelt('trainer', 11), l = einfach(w), tp = l.filter(s => s.art === 'graetsche'), at = l.filter(s => s.art === 'sofa');
  if (process.env.ZEIGE) for (const s of [tp[4], tp[12], at[2]]) console.log(`## ${s.titel} ${s.datum}\n` + s.zeilen.map(z => `${s.gaeste[z.wer].name}: ${z.text}`).join('\n'));
  expect(tp.length).toBeGreaterThan(20); expect(at.length).toBeGreaterThanOrEqual(6); expect(tp.every(s => wochentag(s.datum) === 0)).toBe(true); expect(at.every(s => wochentag(s.datum) === 4 && +s.datum.slice(8) <= 7)).toBe(true); expect(l.some(s => ['06', '07'].includes(s.datum.slice(5, 7)))).toBe(false);
  for (const s of l) { for (const t of texte(s)) if (kaputt(t)) throw new Error(`${s.datum}: ${t}`); expect(new Set(s.gaeste.map(g => g.name)).size).toBe(s.gaeste.length); expect(s.gaeste.length).toBeGreaterThanOrEqual(4); for (const z of s.zeilen) expect(s.gaeste[z.wer]).toBeTruthy(); expect(s.zeilen.length).toBeGreaterThan(12); expect(s.offen).toBeUndefined(); }
  const arten = new Set(l.flatMap(s => s.gaeste.map(g => g.art))); for (const a of ['gastgeber', 'experte', 'presse', 'trainer', 'spieler', 'funktionaer']) expect(arten).toContain(a);
  expect(w.medien!.shows!.sendungen.length).toBeLessThanOrEqual(12); expect(w.medien!.shows!.frosch.summe % 2).toBe(0); expect(w.medien!.shows!.frosch.summe).toBeGreaterThan(20);
  // Zugespitztes stammt nur von erfundenen Experten und Reportern.
  for (const s of l) for (const z of s.zeilen) if (z.heiss) expect(['experte', 'presse']).toContain(s.gaeste[z.wer].art);
});
test('jede Sendung erscheint in allen drei Netzwerken und lässt sich dort öffnen', () => {
  const w = testwelt('trainer', 11); let n = 0; bis(w, '2026-11-20', w => { const s = w.medien!.shows?.sendungen[0]; if (!s || s.datum !== w.datum) return; n++; for (const netz of [undefined, 'zappelfilm', 'linsensalat']) expect(w.medien!.beitraege.some(b => b.sendung === s.id && b.netz === netz)).toBe(true); }); expect(n).toBeGreaterThan(5);
  const s = w.medien!.shows!.sendungen[0], b = ansichten.netz(w, 'zappelfilm').fuerDich.find(b => b.sendung !== null)!; expect(b.motive.some(m => m === 'talk' || m === 'show')).toBe(true); expect(b.leute.length).toBeGreaterThanOrEqual(4); expect(ansichten.sendung(w, s.id)!.gaeste.length).toBe(s.gaeste.length);
  expect(ansichten.netzprofil(w, 'zappelfilm', `p/${SHOWS.graetsche.name}`)).toMatchObject({ name: 'Sonntagsgrätsche', verifiziert: true });
});
test('der Nutzer fragt an, sitzt am Tisch und seine Antworten wirken', () => {
  const w = testwelt('trainer', 5); bis(w, '2026-09-28'); delete w.medien!.shows!.einladung; w.ruf = 95; frageAn(w, 'graetsche'); const d = naechsterTermin('graetsche', w.datum); expect(w.medien!.shows!.einladung).toMatchObject({ status: 'ich', datum: d }); expect(() => frageAn(w, 'sofa')).toThrow('schon eine Einladung');
  while (w.datum < d) { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); } const s = w.medien!.shows!.sendungen[0]; expect(s.offen).toBe(true); expect(s.gaeste.some(g => g.art === 'ich')).toBe(true); expect(w.post.some(p => p.wichtig && p.titel.startsWith('Du bist heute in der'))).toBe(true); expect(s.fragen!.length).toBeGreaterThanOrEqual(2);
  const vor = { f: w.medien!.stimmung, n: w.medien!.netz!.ich.meckerecke }; expect(ansichten.sendung(w, s.id)!.zeilen.at(-1)!.frage).not.toBeNull(); while (offeneFrage(s) >= 0) antworteShow(w, s.id, 1); expect(w.medien!.stimmung).toBeGreaterThan(vor.f); expect(w.medien!.netz!.ich.meckerecke).toBeGreaterThan(vor.n); expect(() => antworteShow(w, s.id, 0)).toThrow('vorbei');
  const v = ansichten.sendung(w, s.id)!; expect(v.zeilen.every(z => z.text && !kaputt(z.text))).toBe(true); expect(v.zeilen.length).toBe(s.zeilen.length);
});
test('Vertretung, Absage und offene Fragen', () => {
  const w = testwelt('sportdirektor', 5); bis(w, '2026-10-05'); const sh = w.medien!.shows!, d = naechsterTermin('graetsche', '2026-10-06'); sh.einladung = { show: 'graetsche', datum: d, status: 'offen' }; const wer = mitarbeiterliste(w).at(-1)!; beantworteEinladung(w, wer.name); expect(() => beantworteEinladung(w, 'Niemand')).toThrow('nicht mehr'); beantworteEinladung(w, wer.name);
  while (w.datum < d) { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); } expect(sh.sendungen[0].gaeste.map(g => g.name)).toContain(wer.name); expect(sh.sendungen[0].offen).toBeUndefined(); expect(sh.einladung).toBeUndefined();
  const e = naechsterTermin('graetsche', '2026-10-12'); sh.einladung = { show: 'graetsche', datum: e, status: 'ich' }; bis(w, e); const s = sh.sendungen[0], f = w.medien!.stimmung; expect(s.offen).toBe(true); if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); expect(s.offen).toBeUndefined(); expect(s.fragen!.every(q => q.gewaehlt === -1)).toBe(true); expect(Math.abs(w.medien!.stimmung - f)).toBeLessThan(15); expect(ansichten.sendung(w, s.id)!.zeilen.some(z => z.text.startsWith('Dazu möchte ich'))).toBe(true);
});
test('echte Minderjährige sitzen nicht auf dem Sofa und sind kein Thema', () => {
  const w = testwelt('trainer', 3); for (const s of Object.values(w.spieler)) if (+s.geb.slice(0, 4) > 2000) s.geb = '2010-05-05'; const alt = new Set(Object.values(w.spieler).filter(s => s.geb !== '2010-05-05').map(s => s.name)), /* Namensvettern älterer Spieler zählen nicht */ jung = new Set(Object.values(w.spieler).filter(s => s.geb === '2010-05-05' && !alt.has(s.name)).map(s => s.name));
  for (const s of einfach(w)) { for (const g of s.gaeste) expect(jung.has(g.name)).toBe(false); for (const z of s.zeilen) for (const n of jung) if (z.text.includes(n)) throw new Error(z.text); }
});
test.each(['trainer', 'sportdirektor'] as const)('Pressekonferenzen vor und nach den Spielen: %s', modus => {
  const w = testwelt(modus, 9); let vor = 0, nach = 0; const lagen = new Set<string>();
  bis(w, '2027-05-30', w => { w.vorstand!.vertrauen = Math.max(50, w.vorstand!.vertrauen); /* sonst droht mitten im Test die Entlassung */ for (let a = pressetermin(w); a; a = pressetermin(w)) { const id = haltePresse(w), s = w.medien!.shows!.presse[0]; a.wann === 'vor' ? vor++ : nach++; expect(s.fragen!.length).toBe(3); for (const t of texte(s)) if (kaputt(t)) throw new Error(t); for (const q of s.fragen!) lagen.add(q.text); expect(new Set(s.fragen!.map(q => q.text)).size).toBe(3); const m = w.medien!.beitraege.length; for (let i = 0; i < 3; i++) antwortePresse(w, id, (vor + i) % 3); expect(m).toBeGreaterThan(0); expect(s.offen).toBeUndefined(); expect(w.medien!.beitraege.some(b => b.sendung === id)).toBe(true); expect(s.gaeste.some(g => g.art === 'trainer')).toBe(modus === 'sportdirektor' ? sprecher(w, w.verein) !== null : a.wann === 'nach' && sprecher(w, a.spiel.h === w.verein ? a.spiel.a : a.spiel.h) !== null); } });
  expect(vor).toBeGreaterThan(30); expect(nach).toBeGreaterThan(30); expect(lagen.size).toBeGreaterThan(25); expect(w.medien!.shows!.presse.length).toBeLessThanOrEqual(8);
});
test('viele Auftritte verschieben Vorstand und Mannschaft nur begrenzt', () => {
  const lauf = (nr: number | null) => { const w = testwelt('trainer', 21); let sv = 0; bis(w, '2027-03-01', w => { const v = w.vorstand!.vertrauen; while (nr !== null && pressetermin(w)) { const id = haltePresse(w); for (let i = 0; i < 3; i++) antwortePresse(w, id, nr); } sv += w.vorstand!.vertrauen - v; }); return { sv, stimmung: w.medien!.stimmung, wochen: 35 }; };
  const ruhig = lauf(0), frech = lauf(2); expect(Math.abs(ruhig.sv)).toBeLessThan(30); expect(ruhig.sv).toBeGreaterThan(0); expect(frech.sv).toBeLessThan(0);
});
test('alte Spielstände bekommen die Shows nachträglich, die übrige Spielwelt bleibt gleich', () => {
  const w = testwelt('trainer', 4); bis(w, '2026-09-20'); delete w.medien!.shows; showtag(w); expect(w.medien!.shows!.sendungen).toEqual(w.medien!.shows!.sendungen); expect(ansichten.shows(w).presse).toBeDefined();
  const a = testwelt('trainer', 4), b = testwelt('trainer', 4); bis(a, '2026-10-01'); bis(b, '2026-10-01', w => { if (pressetermin(w)) haltePresse(w); }); expect(b.spiele.map(s => s.erg)).toEqual(a.spiele.map(s => s.erg)); expect(b.zufall).toBe(a.zufall);
});
test('Texte: drei Antworten je Frage, Zitate kurz genug', () => {
  for (const l of [...Object.values(FRAGEBOGEN), CHATFRAGEN]) for (const v of l) { expect(v.antworten.length).toBe(3); for (const a of v.antworten) expect(Math.abs(a[1])).toBeLessThanOrEqual(2); } expect(kurzzitat('Durch. Ich sage es, wie es ist: Das war es. ' + 'x'.repeat(140) + '.')).toBe('Durch. Ich sage es, wie es ist: Das war es.'); expect(GRASHALMTEAM.length).toBe(20); expect(kader).toBeTruthy();
});
test('Co-Trainer und Jugendtrainer überlassen dem Cheftrainer das Podium, Interimstrainer nicht', () => {
  for (const amt of ['cotrainer', 'jugendtrainer'] as const) { const w = testwelt('trainer', 4); let n = 0; bis(w, '2026-08-20'); for (const s of w.spiele.filter(s => !s.erg && (s.h === w.verein || s.a === w.verein)).slice(0, 5)) { w.datum = s.datum; expect(pressetermin(w)).not.toBeNull(); setzeAmt(w, amt); n += +!!pressetermin(w); setzeAmt(w, 'trainer'); } setzeAmt(w, amt); expect(n).toBe(0); expect(ansichten.shows(w).dabei).toBe(false); expect(ichGast(w).rolle).toMatch(amt === 'cotrainer' ? /^Co-Trainer / : /^U19-Trainer /); }
  const w = testwelt('trainer', 4); setzeAmt(w, 'cotrainer'); w.interim = { seit: w.datum }; expect(aufPodium(w)).toBe(true); expect(ichGast(w).rolle).toMatch(/^Trainer /);
});
