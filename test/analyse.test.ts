import { expect, test, vi } from 'vitest';
import { analysiereSpiel, RASTER, schwaechen, WERTE, type Wert } from '../src/kern/analyse.ts';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { aendereTaktik, berechneKomplett, neuePartie, passePartieAn, schritt, type Partie } from '../src/kern/spiel.ts';
import { eigenesSpielHeute, einsatzminuten, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Spiel, Spielanalyse, Welt } from '../src/kern/typen.ts';
import { ansichten } from '../src/ansichten.ts';
import { ohneTrainer, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const paar = (i: number, h = 'v0', a = 'v1'): Spiel => ({ id: `x${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h, a, erg: null });
const summe = (a: Spielanalyse, t: 0 | 1, k: Wert) => a.leute.reduce((n, m) => n + (m.team === t ? m.w[WERTE.indexOf(k)] : 0), 0);
const fertig = (w: Welt, p: Partie) => analysiereSpiel(w, p, einsatzminuten(w, p))!;

test('die Werte der Spieler ergeben zusammen die Werte der Mannschaft', () => {
  const w = testwelt(); for (const v of ['v0', 'v1']) bereiteVor(w, w.vereine[v]);
  for (let i = 0; i < 150; i++) {
    const p = berechneKomplett(w, paar(i)), a = fertig(w, p);
    for (const t of [0, 1] as const) {
      const x = p.werte[t], tore = p.ereignisse.filter(e => e.art === 'tor' && e.team === t);
      expect([summe(a, t, 'paesse'), summe(a, t, 'angekommen'), summe(a, t, 'schuesse'), summe(a, t, 'aufsTor'), summe(a, t, 'tore'), summe(a, t, 'vorlagen'), summe(a, t, 'fouls')]).toEqual([x.paesse, x.angekommen, x.schuesse, x.aufsTor, p.tore[t], tore.filter(e => e.vorlage).length, x.fouls]);
      expect(Math.abs(summe(a, t, 'xg') / 1000 - x.xg)).toBeLessThan(0.03); expect(a.schuesse.filter(s => s[2] === t).length).toBe(x.schuesse); expect(summe(a, t, 'xa')).toBeLessThanOrEqual(summe(a, t, 'xg'));
    }
    for (const m of a.leute) { expect(m.heat.length).toBe(RASTER[0] * RASTER[1]); for (const n of [...m.mit, ...m.ohne]) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(100); } }
    for (const s of a.schuesse) { expect(s[3]).toBeGreaterThanOrEqual(0); expect(s[4]).toBeGreaterThan(60); }
    for (const [x, y] of a.netz) expect(a.leute[x].team).toBe(a.leute[y].team);
  }
});
test('Heatmap und Laufwege passen zur Position, auch beim Gastteam', () => {
  const w = testwelt(); for (const v of ['v0', 'v1']) bereiteVor(w, w.vereine[v]); const p1 = ohneTrainer(neuePartie(w, paar(1))); while (schritt(w, p1)); const a = fertig(w, p1);
  for (const t of [0, 1] as const) {
    const l = a.leute.filter(m => m.team === t && !m.ein), x = (pos: string) => l.find(m => m.pos === pos)!; expect(x('TW').mit[0]).toBeLessThan(15); expect(x('ST').mit[0]).toBeGreaterThan(x('IV').mit[0] + 15);
    const links = l.filter(m => m.pos === 'LV'), rechts = l.filter(m => m.pos === 'RV'); expect(links[0].mit[1]).toBeLessThan(35); expect(rechts[0].mit[1]).toBeGreaterThan(65); // Ein Stürmer, der sich fallen lässt, steht bei eigenem Ballbesitz tiefer.
    for (const m of l) if (m.pos !== 'TW' && m.pos !== 'ST') expect(m.mit[0]).toBeGreaterThan(m.ohne[0]);
  }
});
test('die Mitschrift ändert am Spiel nichts und übersteht das Speichern mitten im Spiel', () => {
  const w = testwelt(), fremd = testwelt(); fremd.verein = ''; w.nebenwelt = fremd.nebenwelt = true; /* Die Chemie gilt nur beim eigenen Verein und würde den Vergleich stören. */ const a = neuePartie(w, paar(3)); for (let i = 0; i < 120; i++) schritt(w, a);
  const b: Partie = JSON.parse(JSON.stringify(a)); while (schritt(w, a)); while (schritt(w, b)); expect(fertig(w, b)).toEqual(fertig(w, a));
  const c = berechneKomplett(fremd, paar(3)); expect(c.analyse).toBeUndefined(); expect(c.tore).toEqual(a.tore); expect(c.teams[0].elf.map(m => m.note)).toEqual(a.teams[0].elf.map(m => m.note));
  // Ein Spiel, das vor dem Update begonnen wurde, läuft ohne Analyse zu Ende.
  const alt = neuePartie(w, paar(4)); for (let i = 0; i < 50; i++) schritt(w, alt); delete alt.analyse; passePartieAn(w, alt); while (schritt(w, alt)); expect(analysiereSpiel(w, alt, new Map())).toBeUndefined();
});
test('nach dem Spiel steht die Analyse im Bericht, ist klein und nennt die endgültigen Noten', () => {
  const w = testwelt('trainer'); let groesste = 0;
  for (let i = 0; i < 6; i++) {
    while (!eigenesSpielHeute(w)) weiter(w, 'spiel'); const s = eigenesSpielHeute(w)!; vorDemSpiel(w, s); uebernimm(w, s, berechneKomplett(w, s)); spieleDesTages(w);
    groesste = Math.max(groesste, JSON.stringify(s.analyse).length); const d = ansichten.bericht(w, s.id); expect(d.analyse!.mein).toBe(s.h === w.verein ? 0 : 1); expect(d.analyse!.schwaechen.length).toBe(2);
    for (const m of s.analyse!.leute) { expect(m.min).toBeGreaterThan(0); expect(m.note).toBeGreaterThanOrEqual(3); expect(m.note).toBeLessThanOrEqual(10); }
    expect(w.spiele.filter(x => x.erg && x.analyse).length).toBe(i + 1); // nur eigene Spiele
  }
  console.log('Analyse je Spiel in Zeichen', groesste, 'Ticker', JSON.stringify(w.spiele.find(s => s.analyse)!.ereignisse).length); expect(groesste).toBeLessThan(13000);
  const st = Object.values(w.spieler).filter(s => s.verein === w.verein && s.stat.sp).map(s => s.stat); expect(st.reduce((n, x) => n + (x.xg ?? 0), 0)).toBeGreaterThan(2); expect(st.reduce((n, x) => n + (x.xa ?? 0), 0)).toBeGreaterThan(1);
});
test('die vorgeschlagenen Vorgaben helfen wirklich gegen die gefundene Schwäche', () => {
  const w = testwelt(); w.trainer = {}; w.verein = 'v8'; for (const v of ['v8', 'v9']) { const t = w.vereine[v].taktik; delete t.stil; delete t.vorgaben; t.pressing = 0; t.ausrichtung = 0; bereiteVor(w, w.vereine[v]); }
  type S = Spielanalyse['schuesse'][0]; const n = 500, spiel = (s: S) => ![4, 5, 6].includes(s[8]), arten: Record<string, (s: S, a: Spielanalyse) => boolean> = { tiefe: s => s[8] === 1 || s[8] === 7, flanken: s => s[8] === 2, aussen: s => spiel(s) && s[9] !== 1, mitte: s => spiel(s) && s[9] === 1, spaet: (s, a) => s[0] > a.ende[1] - 45 };
  /** xG des Gegners je Entstehung, eigenes xG und Passquote je Spiel */
  const messe = (vor: Parameters<typeof aendereTaktik>[3]) => { const r: Record<string, number> = { eigen: 0, quote: 0, verlust: 0, fouls: 0 }; for (let i = 0; i < n; i++) { const p = neuePartie(w, paar(i, 'v8', 'v9')); aendereTaktik(w, p, 0, vor); while (schritt(w, p)); const a = fertig(w, p); for (const s of a.schuesse) if (s[2]) { for (const k in arten) r[k] = (r[k] ?? 0) + (arten[k](s, a) ? s[6] / 1000 / n : 0); } else r.eigen += s[6] / 1000 / n; r.quote += summe(a, 0, 'angekommen') / summe(a, 0, 'paesse') / n; r.verlust += a.verluste[0][1] / 1000 / n; r.fouls += summe(a, 0, 'fouls') / n; } return r; };
  const basis = messe({}), linie = messe({ vorgaben: { linie: -1 } }), hinten = messe({ ausrichtung: -1 }), vorn = messe({ ausrichtung: 1 }), pressing = messe({ pressing: -1 }), kurz = messe({ vorgaben: { passweg: -1 } }), sanft = messe({ vorgaben: { haerte: -1 } });
  for (const k of ['tiefe', 'mitte']) expect(linie[k], k).toBeLessThan(basis[k]); for (const k of ['aussen', 'verlust', 'flanken']) expect(hinten[k], k).toBeLessThan(basis[k]);
  expect(vorn.eigen).toBeGreaterThan(basis.eigen); expect(pressing.spaet).toBeLessThan(basis.spaet); expect(kurz.quote).toBeGreaterThan(basis.quote); expect(sanft.fouls).toBeLessThan(basis.fouls);
}, 180000);
test('Schwächenanalyse: häufig genug, um zu helfen, aber nicht bei jedem Spiel alles schlecht', () => {
  const w = testwelt(), zahl: Record<string, number> = {}; let ohne = 0; for (const v of ['v5', 'v8']) bereiteVor(w, w.vereine[v]); w.verein = 'v5';
  for (let i = 0; i < 400; i++) { const l = schwaechen(fertig(w, berechneKomplett(w, paar(i, 'v5', 'v8'))), 0); if (!l.length) ohne++; expect(l.length).toBeLessThanOrEqual(4); for (const b of l) { const k = b.titel.replace(/ von .*/, ''); zahl[k] = (zahl[k] ?? 0) + 1; expect(b.text).not.toMatch(/NaN|undefined/); } }
  console.log('Funde in 400 Spielen', { ohne, ...zahl }); expect(ohne).toBeGreaterThan(20); expect(ohne).toBeLessThan(240); expect(Object.keys(zahl).length).toBeGreaterThan(6); for (const n of Object.values(zahl)) expect(n).toBeLessThan(280);
});
