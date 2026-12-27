import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { plusTage } from '../src/kern/datum.ts';
import { bewirb, eigenerVertrag, ergaenzeKarriere, INTERIM, karrierewoche, nachSpiel, nimmAn, saisonurteil, tritZurueck } from '../src/kern/karriere.ts';
import { beantwortePost } from '../src/kern/post.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Modus, Spiel, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testdaten } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const welt = (modus: Modus = 'trainer', verein = 'v5', saat = 3) => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus, verein, saat });
function tag(w: Welt) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); }
/** Trägt Niederlagen (oder Siege) in die nächsten eigenen Ligaspiele ein. */
function serie(w: Welt, n: number, sieg = false) {
  for (const s of w.spiele.filter(s => s.liga === 'de1' && !s.erg && (s.h === w.verein || s.a === w.verein)).slice(0, n)) {
    if (!w.verein) return; w.datum = s.datum; s.erg = (s.h === w.verein) === sieg ? [3, 0] : [0, 3]; nachSpiel(w, s as Spiel);
  }
}

test('Niederlagen führen zu Vorwarnung, Bewährung und Entlassung, aber nicht in der Schonfrist', () => {
  const w = welt(); w.wuensche = ['s1']; serie(w, 7); expect(w.verein).toBe('v5'); expect(w.post.some(p => p.titel === 'Krisengespräch')).toBe(false);
  serie(w, 1); expect(w.post.some(p => p.titel === 'Krisengespräch')).toBe(true); expect(w.vorstand!.frist).toBeTruthy(); serie(w, 4);
  expect(w.verein).toBe(''); expect(w.vereine.v5.trainer).toBe(INTERIM); expect(w.vereine.v5.taktik.auto).toBe(true); expect(w.wuensche).toEqual([]); expect(w.laufbahn!.at(-1)!.grund).toBe('Entlassen'); expect(ansichten.kopf(w).verein.name).toBe('Ohne Verein');
});
test('Wer die Bewährung besteht, bleibt im Amt', () => { const w = welt(); serie(w, 8); expect(w.vorstand!.frist).toBeTruthy(); serie(w, 3, true); expect(w.verein).toBe('v5'); expect(w.vorstand!.frist).toBeUndefined(); expect(w.vorstand!.vertrauen).toBeGreaterThanOrEqual(45); });
test.each(['trainer', 'sportdirektor'] as const)('Ohne Verein läuft die Welt weiter, der Berater findet einen neuen Verein (%s)', modus => {
  const w = welt(modus); for (let i = 0; i < 70; i++) tag(w); tritZurueck(w); const alt = w.datum; expect(w.verein).toBe('');
  for (let i = 0; i < 400 && !w.jobs!.length; i++) { tag(w); expect(w.verein).toBe(''); ansichten.karriere(w); ansichten.kopf(w); ansichten.liga(w, {}); ansichten.archiv(w); }
  expect(w.jobs!.length).toBeGreaterThan(0); expect(w.datum > alt).toBe(true); const j = w.jobs![0]; expect(j.verein).not.toBe('v5');
  nimmAn(w, j.id); expect(w.verein).toBe(j.verein); expect(w.jobs).toEqual([]); expect(w.laufbahn!.length).toBe(2); expect(w.vereine[j.verein].trainer === 'Ich').toBe(modus === 'trainer'); expect(w.vereine[j.verein].taktik.auto).toBe(modus !== 'trainer');
  expect(w.vertrag!.bis > plusTage(w.datum, 300)).toBe(true); expect(Object.values(w.vereine).filter(v => v.trainer === 'Ich').length).toBe(modus === 'trainer' ? 1 : 0); ansichten.zentrale(w); ansichten.taktik(w); ansichten.transfers(w); for (let i = 0; i < 30; i++) tag(w);
});
test('Saisonwechsel ohne Verein gelingt', () => { const w = welt(); for (let i = 0; i < 20; i++) tag(w); tritZurueck(w); w.stellen = []; while (w.saison === 2026) { w.jobs = []; tag(w); } expect(w.verein).toBe(''); expect(ansichten.archiv(w)[0]).toMatchObject({ verein: null, platz: null }); });
test('Bewerbungen werden beantwortet und sind nur einmal möglich', () => {
  const w = welt(); w.stellen = [{ verein: 'v9', amt: 'trainer', seit: w.datum, bis: plusTage(w.datum, 21) }]; expect(() => bewirb(w, 'v1')).toThrow('nicht mehr frei'); bewirb(w, 'v9'); expect(() => bewirb(w, 'v9')).toThrow('schon beworben');
  for (let i = 0; i < 12; i++) tag(w); expect(w.jobs!.some(j => j.verein === 'v9') || w.post.some(p => p.titel.startsWith('Absage von'))).toBe(true);
});
test('Eigener Vertrag: Verlängerung im März, sonst Abschied zum Saisonende', () => {
  const w = welt(); w.vertrag!.bis = '2027-06-30'; while (w.datum < '2027-03-02') { w.vorstand!.vertrauen = 70; tag(w); }
  const p = w.post.find(p => p.antworten?.[0].art === 'verlaengern')!; expect(p).toBeTruthy(); const alt = JSON.stringify(w); beantwortePost(w, p.id, 0); expect(w.vertrag!.bis).toBe('2029-06-30');
  const x: Welt = JSON.parse(alt), y: Welt = JSON.parse(alt); y.datum = '2027-06-01'; eigenerVertrag(y); expect(y.post[0].titel).toBe('Deine Antwort fehlt noch'); beantwortePost(x, p.id, 1); x.datum = '2027-07-01'; saisonurteil(x, 5, false, 0); expect(x.verein).toBe(''); expect(x.laufbahn!.at(-1)!.grund).toBe('Vertrag ausgelaufen');
});
test('Andere Vereine entlassen Trainer, wenn sie weit unter ihren Möglichkeiten stehen, und besetzen neu', () => {
  const w = welt(), z = new Zufall(4), schlecht = ['v0', 'v1', 'v2']; for (const s of w.spiele) if (s.liga === 'de1' && s.datum < '2026-12-31') s.erg = schlecht.includes(s.h) ? [0, 3] : schlecht.includes(s.a) ? [3, 0] : [1, 1];
  const weg = new Set<string>(); w.datum = '2027-01-04'; for (let i = 0; i < 18; i++) { karrierewoche(w, z); for (const s of w.stellen!) weg.add(s.verein); w.datum = plusTage(w.datum, 7); }
  expect(schlecht.some(v => weg.has(v))).toBe(true); const jetzt = Object.values(w.vereine).map(v => v.trainer).filter(t => t !== INTERIM); expect(new Set(jetzt).size).toBe(jetzt.length); expect(w.vereine.v5.trainer).toBe('Ich');
  for (const v of weg) if (!w.stellen!.some(s => s.verein === v)) expect(w.vereine[v].trainer).not.toBe(INTERIM);
});
test('Ältere Spielstände bekommen die Laufbahn nachträglich', () => { const w = welt(); for (const k of ['laufbahn', 'ruf', 'vorstand', 'vertrag', 'berater', 'jobs', 'stellen', 'trainerfrei'] as const) delete w[k]; ergaenzeKarriere(w); expect(ansichten.karriere(w).vertrauen).toBe(60); tag(w); });
