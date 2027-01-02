import 'fake-indexeddb/auto';
import { describe, expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader, mitKaderspeicher } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { entlasse, nimmAn, INTERIM } from '../src/kern/karriere.ts';
import { hindernis, vereinbarung } from '../src/kern/markt.ts';
import { auftragAus, moeglich } from '../src/kern/selbst.ts';
import { berechneKomplett, neuePartie, schritt } from '../src/kern/spiel.ts';
import { folgeVerein, holeMitspieler, kuendigeEndeAn, lehneAngebotAb, nimmAngebotAn, prognose, schwaechstes, setzeTraining, spielerkarrierewoche, spielermonat, sprich, trainingswert, verhandle, type Spielerwahl } from '../src/kern/spielerkarriere.ts';
import { staerke } from '../src/kern/staerke.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import { coacht, istCheftrainer, istSpieler, meinSpieler } from '../src/kern/trainerteam.ts';
import type { Pos, Startdaten, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Sitzung } from '../src/sitzung.ts';
import { Ablage } from '../src/speicher/ablage.ts';
import { testdaten } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const wahl = (o: Partial<Extract<Spielerwahl, { art: 'neu' }>> = {}): Spielerwahl => ({ art: 'neu', name: 'Max Muster', pos: 'ST', nat: 'GER', alter: 19, cm: 184, talent: 'gross', ...o });
const spieler = (ich: Spielerwahl = wahl(), verein = 'v5', saat = 3, d: Startdaten = testdaten()) => neueWelt(d, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', amt: 'spieler', ich, verein, saat });
const vereint = (ich: Spielerwahl = wahl(), verein = 'v5', saat = 3) => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus: 'sportdirektor', vereint: true, ich, verein, saat });
function tag(w: Welt) { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); }
function bis(w: Welt, datum: string, jeden?: (w: Welt) => void) { while (w.datum < datum) { mitKaderspeicher(() => tag(w)); if (w.verein && w.vorstand) w.vorstand.vertrauen = Math.max(w.vorstand.vertrauen, 60); /* sonst entscheidet der Zufallsverlauf über eine Entlassung */ jeden?.(w); } }

const ALLE = ['kopf', 'zentrale', 'kader', 'taktik', 'liga', 'kalender', 'spielplan', 'post', 'transfers', 'finanzen', 'fans', 'scouting', 'personal', 'karriere', 'medien', 'archiv', 'datenlage', 'meinspieler'] as const;
const zeigeAlle = (w: Welt, nur: readonly (typeof ALLE)[number][] = ALLE) => { for (const n of nur) expect(() => JSON.stringify((ansichten[n] as (w: Welt) => unknown)(w)), n).not.toThrow(); if (w.ich) expect(() => ansichten.spieler(w, w.ich!.id)).not.toThrow(); };

describe('Beginn', () => {
  test('Ein neuer Spieler steht zusätzlich im Kader, der Trainer bleibt im Amt', () => {
    const ohne = neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: 'v5', saat: 3 }), w = spieler(), s = meinSpieler(w)!;
    expect(istSpieler(w)).toBe(true); expect(coacht(w)).toBe(false); expect(istCheftrainer(w)).toBe(false); expect(w.nutzer).toBe('Max Muster'); expect(w.vereine.v5.trainer).not.toBe(w.nutzer); expect(s.verein).toBe('v5');
    expect(kader(w, 'v5')).toHaveLength(kader(ohne, 'v5').length + 1); expect(new Set(kader(w, 'v5').map(x => x.nr)).size).toBe(kader(w, 'v5').length); expect(s.pot).toBeGreaterThan(staerke(s)); expect(w.start).toBe('spieler'); zeigeAlle(w);
  });
  test('Alle Positionen und Talente ergeben passende Stärken', () => {
    for (const pos of ['TW', 'IV', 'RV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'] as Pos[]) { const pot = (['solide', 'gross', 'ausnahme'] as const).map(talent => { const s = meinSpieler(spieler(wahl({ pos, talent })))!; expect(s.pos).toBe(pos); expect(s.attr.every(a => a >= 1 && a <= 99)).toBe(true); return s.pot; }); expect(pot[0]).toBeLessThan(pot[1]); expect(pot[1]).toBeLessThan(pot[2]); }
  });
  test('Einen vorhandenen Spieler übernehmen legt niemanden doppelt an, Minderjährige sind ausgeschlossen', () => {
    const d = testdaten(), da = d.spieler.filter(s => s.verein === 'v5'), alt = da.find(s => s.geb! < '2003')!, w = spieler({ art: 'echt', name: alt.name }, 'v5', 3, d); expect(meinSpieler(w)!.name).toBe(alt.name); expect(Object.values(w.spieler).filter(s => s.name === alt.name)).toHaveLength(1);
    const e = testdaten(), jung = e.spieler.find(s => s.verein === 'v5')!; jung.geb = '2009-05-05'; jung.gebStatus = undefined; expect(() => spieler({ art: 'echt', name: jung.name }, 'v5', 3, e)).toThrow(/unter 18/); expect(() => spieler(wahl({ name: da[0].name }))).toThrow(/gibt es in dieser Fußballwelt schon/); expect(() => spieler(wahl({ alter: 12 }))).toThrow();
  });
});

describe('Alltag', () => {
  test('Training verbessert vor allem das gewählte Ziel und geht nicht über die Möglichkeiten hinaus', () => {
    const w = spieler(), s = meinSpieler(w)!; setzeTraining(w, 'schuss', 'normal'); const vor = trainingswert(s, 'schuss'), rest = trainingswert(s, 'defensive'); for (let i = 0; i < 12; i++) spielermonat(w); expect(trainingswert(s, 'schuss') - vor).toBeGreaterThan(trainingswert(s, 'defensive') - rest + 0.3);
    s.pot = staerke(s); const n = staerke(s); for (let i = 0; i < 12; i++) spielermonat(w); expect(staerke(s)).toBeLessThanOrEqual(n + 0.5); expect(() => setzeTraining(w, 'reflexe', 'normal')).toThrow();
  });
  test('Das Vertrauen des Trainers entscheidet mit über die Aufstellung', () => {
    const plaetze = (n: number) => { const w = spieler(); w.ich!.trainer = n; return ({ startelf: 2, bank: 1, tribuene: 0, ausfall: 0 })[prognose(w)!]; }; expect(plaetze(5)).toBe(0); expect(plaetze(60)).toBeGreaterThanOrEqual(1); expect(plaetze(100)).toBeGreaterThanOrEqual(plaetze(60));
    const w = spieler(), s = meinSpieler(w)!; s.verletzt = { bis: '2026-12-01', art: 'Test' } as never; expect(prognose(w)).toBe('ausfall');
  });
  test('Gespräche wirken und lassen sich nicht beliebig wiederholen', () => {
    const w = spieler(); expect(sprich(w, 'rat').ok).toBe(true); expect(w.ich!.training.ziel).toBe(schwaechstes(meinSpieler(w)!)); expect(() => sprich(w, 'rat')).toThrow(); expect(() => sprich(w, 'einsatz')).toThrow(/ersten Spiele/);
    const v = w.ich!.trainer; sprich(w, 'wechsel'); expect(w.ich!.wunsch).toBe('wechsel'); expect(w.ich!.trainer).toBeLessThan(v); sprich(w, 'bleiben'); expect(w.ich!.wunsch).toBeUndefined();
  });
  test('Eine Saison: Einsätze, Noten, Ziele und Gehalt laufen mit', () => {
    const w = spieler(wahl({ alter: 22, talent: 'ausnahme' })), id = w.ich!.id; expect(w.ich!.ziele.length).toBeGreaterThan(0); bis(w, '2027-06-20'); const s = meinSpieler(w)!, sp = s.stat.sp + (s.pokal?.sp ?? 0); expect(sp).toBeGreaterThan(3); expect(w.ich!.spiele).toHaveLength(12); expect(w.ich!.verdient).toBeGreaterThan(0); zeigeAlle(w);
    bis(w, '2027-07-05'); expect(w.post.some(p => p.titel === 'Deine Saison in Zahlen')).toBe(true); expect(w.ich!.id).toBe(id); expect(w.amt).toBe('spieler'); if (w.verein) expect(w.ich!.ziele.length).toBeGreaterThan(0); zeigeAlle(JSON.parse(JSON.stringify(w)) as Welt);
  });
});

describe('Verein wechseln', () => {
  const sammle = (w: Welt) => { for (let i = 0; i < 40 && !w.ich!.angebote.some(a => a.art !== 'verlaengerung'); i++) { w.datum = plusTage(w.datum, 7); spielerkarrierewoche(w); } return w.ich!.angebote.find(a => a.art !== 'verlaengerung')!; };
  test('Angebot annehmen: Der Nutzer geht zum Termin mit, der alte Verein bleibt spielfähig', () => {
    const w = spieler(wahl({ alter: 23 })), s = meinSpieler(w)!; w.ich!.wunsch = 'wechsel'; const a = sammle(w); expect(a).toBeTruthy(); const alt = verhandle(w, a.id); expect(alt.text).toBeTruthy(); const jetzt = w.ich!.angebote.find(x => x.id === a.id) ?? sammle(w); expect(() => verhandle(w, a.id)).toThrow();
    nimmAngebotAn(w, jetzt.id); expect(vereinbarung(w, s.id)?.nach).toBe(jetzt.verein); expect(w.ich!.angebote).toHaveLength(0); expect(w.verein).toBe('v5'); zeigeAlle(w);
    bis(w, '2027-07-03'); expect(s.verein).toBe(jetzt.verein); expect(w.verein).toBe(jetzt.verein); expect(w.amt).toBe('spieler'); expect(w.ich!.verein).toBe(jetzt.verein); expect(w.laufbahn!.length).toBe(2); expect(w.vereine.v5.trainer).toBeTruthy(); zeigeAlle(w);
  });
  test('Ablehnen merkt sich der Verein, niemand verkauft den Nutzer ohne ihn', () => {
    const w = spieler(), s = meinSpieler(w)!; w.ich!.wunsch = 'wechsel'; const a = sammle(w); lehneAngebotAb(w, a.id); expect(w.ich!.abgesagt![a.verein]).toBe(w.datum); expect(() => nimmAngebotAn(w, a.id)).toThrow(/gilt nicht mehr/);
    for (const v of ['v0', 'v9']) expect(hindernis(w, s, v)).toBeTruthy();
  });
  test('Ohne Verein: Die Welt läuft weiter und es kommen Angebote', () => {
    const w = spieler(wahl({ alter: 25 })), s = meinSpieler(w)!; s.vertragBis = '2027-06-30'; bis(w, '2027-07-02', w => { for (const a of [...w.ich!.angebote]) lehneAngebotAb(w, a.id); }); expect(s.verein).toBeNull(); expect(w.verein).toBe(''); expect(meinSpieler(w)).toBe(s); zeigeAlle(w, ['kopf', 'post', 'medien', 'archiv', 'karriere', 'meinspieler']);
    bis(w, '2027-09-20', w => { const a = w.ich!.angebote[0]; if (a && !w.verein && !vereinbarung(w, s.id)) nimmAngebotAn(w, a.id); }); expect(w.verein || vereinbarung(w, s.id)?.nach).toBeTruthy(); if (w.verein) zeigeAlle(w);
  });
  test('Karriereende nur auf eigenen Wunsch, danach geht es als Trainer weiter', () => {
    const w = spieler(wahl({ alter: 30 })), s = meinSpieler(w)!; kuendigeEndeAn(w, true); kuendigeEndeAn(w, false); expect(s.karriereende).toBeUndefined(); kuendigeEndeAn(w, true); bis(w, '2027-07-05'); expect(w.ich).toBeUndefined(); expect(istSpieler(w)).toBe(false); expect(w.jobs!.length).toBeGreaterThan(0); zeigeAlle(w, ['kopf', 'post', 'karriere']);
    nimmAn(w, w.jobs![0].id); expect(w.verein).toBeTruthy(); expect(w.amt).not.toBe('spieler'); zeigeAlle(w, ALLE.slice(0, -1));
  });
});

test('Eigene Szenen: Der Nutzer spielt nur Szenen, an denen sein Spieler beteiligt ist', () => {
  const w = spieler(wahl({ talent: 'ausnahme', alter: 24 })); w.ich!.trainer = 100; const id = w.ich!.id; let n = 0, alle = 0, spiele = 0;
  for (const g of w.spiele.filter(s => s.h === 'v5' || s.a === 'v5').slice(0, 14)) { const mein = g.h === 'v5' ? 0 : 1 as 0 | 1; vorDemSpiel(w, g); if (!w.vereine.v5.taktik.elf.includes(id)) continue; spiele++; const p = neuePartie(w, g); let weiter = true; while (weiter) { const geht = moeglich(p, mein), konter = p.konter; weiter = schritt(w, p); if (!geht) continue; const a = auftragAus(p, mein, konter, undefined, id); if (a) { n++; expect([a.am, a.ziel]).toContain(id); } if (auftragAus(p, mein, konter, undefined)) alle++; } }
  console.log({ eigeneJeSpiel: n / spiele, alleJeSpiel: alle / spiele }); expect(spiele).toBeGreaterThan(9); expect(n / spiele).toBeGreaterThan(0.8); expect(n / spiele).toBeLessThan(6);
});

describe('Alles in einem', () => {
  test('Trainer, Sportdirektor und Spieler zugleich', () => {
    const w = vereint(wahl(), 'v5', 5), s = meinSpieler(w)!; expect(istSpieler(w)).toBe(false); expect(istCheftrainer(w)).toBe(true); expect(coacht(w)).toBe(true); expect(w.modus).toBe('sportdirektor'); expect(w.vereine.v5.trainer).toBe(w.nutzer); expect(hindernis(w, s, 'v0')).toBeTruthy(); zeigeAlle(w);
    expect(ansichten.kopf(w)).toMatchObject({ vereint: true, spieler: false, coacht: true, ich: s.id }); expect(ansichten.transfers(w).handelt).toBe(true); expect(ansichten.taktik(w)!.darf).toBe(true);
    bis(w, '2027-07-05'); expect(w.verein).toBe('v5'); expect(s.verein).toBe('v5'); expect(w.vereine.v5.trainer).toBe(w.nutzer); zeigeAlle(w);
  });
  test('Beim Vereinswechsel kommt der Spieler zum nächsten Termin nach', () => {
    const w = vereint(), s = meinSpieler(w)!; entlasse(w, 'Test'); expect(w.verein).toBe(''); expect(s.verein).toBe('v5'); expect(w.vereine.v5.trainer).not.toBe(w.nutzer); zeigeAlle(w, ['kopf', 'karriere', 'post', 'meinspieler']);
    for (let i = 0; i < 200 && !w.jobs?.length; i++) mitKaderspeicher(() => tag(w)); const j = w.jobs![0]; nimmAn(w, j.id); holeMitspieler(w); expect(w.vereint).toBe(true); expect(istCheftrainer(w)).toBe(true); expect(w.vereine[j.verein].trainer).toBe(w.nutzer);
    if (j.verein !== 'v5') { expect(vereinbarung(w, s.id)?.nach ?? s.verein).toBe(j.verein); bis(w, plusTage(w.datum, 190)); if (w.verein === j.verein) expect(s.verein).toBe(j.verein); } zeigeAlle(w, w.verein ? ALLE : ['kopf', 'karriere']);
  });
  test('Nach dem Karriereende als Spieler bleibt das Amt', () => { const w = vereint(wahl({ alter: 29 }), 'v5', 4); kuendigeEndeAn(w, true); bis(w, '2027-07-05'); expect(w.ich).toBeUndefined(); expect(w.vereint).toBe(true); expect(w.verein).toBe('v5'); expect(istCheftrainer(w)).toBe(true); zeigeAlle(w, ALLE.slice(0, -1)); });
});

describe('Sitzung', () => {
  const offen = async (name: string) => { const ablage = await Ablage.oeffne(name), s = new Sitzung(ablage, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); return { ablage, s }; }, welt = (s: Sitzung) => (s as unknown as { w: Welt }).w;
  test('Fünfzehn Plätze, Speichern, Laden, Sichern und Übertragen', async () => {
    const { ablage, s } = await offen('ich-1'); expect((await s.start()).plaetze).toHaveLength(15); expect((await s.uebernehmbar('v5')).length).toBeGreaterThan(5);
    await s.neu({ platz: 'spieler-1', verein: 'v5', nutzer: '', ich: wahl() }); await s.ichTraining('schuss', 'hart'); await s.ichVerhalten('offensiver'); await s.sichereJetzt(); const zwei = new Sitzung(ablage); await zwei.lade('spieler-1'); expect(welt(zwei).ich).toEqual(welt(s).ich); expect(welt(zwei).ich!.training).toEqual({ ziel: 'schuss', last: 'hart' });
    const datei = await s.exportiere('spieler-1'); await expect(s.importiere('trainer-1', datei.inhalt)).rejects.toThrow(/Fußballer/); await s.importiere('spieler-2', datei.inhalt); const l = await s.start(); expect(l.plaetze.find(p => p.platz === 'spieler-2')!.stand).toMatchObject({ name: 'Max Muster', amt: 'Spieler' }); const lage = await s.pruefeDatei(datei.inhalt); expect(lage.hier?.platz).toBe('spieler-1'); expect(lage.kopf.modus).toBe('spieler');
    await expect(s.neu({ platz: 'spieler-3', verein: 'v5', nutzer: '' })).rejects.toThrow(); await expect(s.beobachte('s1', true)).rejects.toThrow(); await expect(s.ruecktritt()).rejects.toThrow();
  });
  test('Live-Spiel als Fußballer: nur eigene Szenen, eigene Spielweise, Ergebnis zählt', async () => {
    const { s } = await offen('ich-2'); await s.neu({ platz: 'spieler-1', verein: 'v5', nutzer: '', ich: wahl({ alter: 24, talent: 'ausnahme' }) }); let szenen = 0;
    for (let g = 0; g < 4; g++) { welt(s).ich!.trainer = 100; let b = null; for (let i = 0; i < 40 && !b; i++) { b = await s.liveStart().catch(() => null); if (!b) await s.weiter('spiel'); } expect(b!.eigen).toMatchObject({ id: welt(s).ich!.id, wo: 'feld' }); let n = b!.anzahl; expect((await s.liveVerhalten('defensiver', n)).eigen!.verhalten).toBe('defensiver');
      for (;;) { const l = await s.liveSzene(4, n, true), x = l.at(-1)!; n = x.anzahl; if (x.chance) { szenen++; expect([x.chance.am, x.chance.ziel]).toContain(welt(s).ich!.id); const vor = x.tore[x.mein], y = await s.liveChance(x.chance.elfer ? null : { ausgang: 'tor', schuetze: x.chance.am, vorlage: null, kopf: false }, n); n = y.anzahl; if (!x.chance.elfer) expect(y.tore[y.mein]).toBe(vor + 1); } if (x.fertig) break; } await s.liveAbschluss(); expect(welt(s).ich!.spiele[0].rolle).toBe('startelf'); }
    expect(szenen).toBeGreaterThan(0);
  });
  test('Alles in einem über die Sitzung, ein alter Stand ohne die neuen Felder läuft weiter', async () => {
    const { s } = await offen('ich-3'); await s.neu({ platz: 'alles-1', verein: 'v5', nutzer: '', ich: wahl() }); expect(welt(s).vereint).toBe(true); const w = welt(s), id = w.ich!.id; await expect(s.vertragAufloesen(id)).rejects.toThrow();
    await s.neu({ platz: 'trainer-1', verein: 'v5', nutzer: 'Alt' }); expect(welt(s).ich).toBeUndefined(); expect(ansichten.kopf(welt(s))).toMatchObject({ spieler: false, vereint: false, ich: null, angebote: 0 }); expect(ansichten.meinspieler(welt(s))).toBeNull();
  });
  test('Wer den Trainer verliert, beginnt beim neuen mit einem halben Neuanfang', () => { const w = spieler(); w.ich!.trainer = 90; w.vereine.v5.trainer = INTERIM; spielerkarrierewoche(w); expect(w.ich!.trainer).toBeLessThan(75); folgeVerein(w); expect(w.verein).toBe('v5'); });
});
