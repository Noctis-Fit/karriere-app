import 'fake-indexeddb/auto';
import { describe, expect, test, vi } from 'vitest';
import { ansichten, spielbild } from '../src/ansichten.ts';
import { amtshindernis, bieteAmt } from '../src/kern/aemter.ts';
import { plusTage } from '../src/kern/datum.ts';
import { besteElf, kader, mitKaderspeicher } from '../src/kern/aufstellung.ts';
import { ergaenzeJugend, kaderFuer } from '../src/kern/jugend.ts';
import { eigeneJugendspiele, YL } from '../src/kern/jugendliga.ts';
import { verstaerkung } from '../src/kern/youthleague.ts';
import { berechneJugendspiel, betreutesSpielHeute, jugendlage, jugendspieleHeute, jugendwelt, werteJugendspiel } from '../src/kern/jugendspiel.ts';
import { entlasse, INTERIM, karrierewoche, nimmAn, saisonurteil, tritZurueck } from '../src/kern/karriere.ts';
import { berechneKomplett, neuePartie, schritt } from '../src/kern/spiel.ts';
import { ergaenzeStab, amtRang } from '../src/kern/stab.ts';
import { staerke } from '../src/kern/staerke.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import { beendeInterim, beratungsspiel, betreue, empfehle, foerdere, MAX_RAT, rate, schlageVor, setzeSchwerpunkt, trainierte, trainingsmonat } from '../src/kern/trainerarbeit.ts';
import { arbeitVon, coacht, istCheftrainer, unterChef } from '../src/kern/trainerteam.ts';
import type { Amt, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { Sitzung } from '../src/sitzung.ts';
import { Ablage } from '../src/speicher/ablage.ts';
import { echteDaten, testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
type Traineramt = 'trainer' | 'cotrainer' | 'jugendtrainer';
const welt = (amt: Traineramt, verein = 'v5', saat = 3) => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', amt, verein, saat });
/** Erledigt alles Eigene des Tages und geht einen Tag weiter. */
function tag(w: Welt) {
  const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); }
  const j = betreutesSpielHeute(w); if (j) werteJugendspiel(w, j, berechneJugendspiel(jugendwelt(w, j.alter, j))); weiter(w, 'tag');
}
const bis = (w: Welt, f: () => boolean, n = 120) => { for (let i = 0; i < n && !f(); i++) tag(w); expect(f()).toBe(true); };
/** Entlässt den Cheftrainer des eigenen Vereins über die Tabelle: Der Verein steht weit unter seinen Möglichkeiten. */
function chefWeg(w: Welt) {
  for (const s of w.spiele) if (!s.erg && s.tag <= 12 && s.liga === 'de1') { const e: [number, number] = s.h === w.verein ? [0, 3] : s.a === w.verein ? [3, 0] : [1, 1]; s.erg = e; }
  w.datum = '2026-11-02'; for (let i = 0; i < 400 && w.vereine[w.verein].trainer !== INTERIM; i++) karrierewoche(w, new Zufall(i)); expect(w.vereine[w.verein].trainer).toBe(INTERIM);
}

describe('Jugendspiele live', () => {
  test('Die Zeit hält auf Wunsch vor dem Jugendspiel, danach stehen Ergebnis, Bericht und Statistik fest', () => {
    const w = welt('trainer'); for (let i = 0; i < 40 && !jugendspieleHeute(w).length; i++) { if (weiter(w, 'jugend') === 'spiel' && eigenesSpielHeute(w)) tag(w); } const s = jugendspieleHeute(w)[0]; expect(s).toBeTruthy(); expect(betreutesSpielHeute(w)).toBeNull();
    const klein = jugendwelt(w, s.alter, s), zahl = w.zaehler, p = berechneJugendspiel(klein); expect(w.zaehler).toBe(zahl); expect(Object.keys(klein.vereine).sort()).toEqual([s.h, s.a].sort()); expect(spielbild(klein, p).darf).toBe(false); expect(spielbild(klein, p).reportage).toBeNull();
    werteJugendspiel(w, s, p); const x = w.jugend!.spiele[s.id]; expect(x.e).toEqual(p.tore); expect(() => werteJugendspiel(w, s, p)).toThrow('bereits'); expect(jugendspieleHeute(w).some(y => y.id === s.id)).toBe(false);
    expect(eigeneJugendspiele(w).find(y => y.id === s.id)).toBeTruthy(); const b = ansichten.bericht(w, s.id); expect(b.erg).toEqual(p.tore); expect(b.ereignisse.length).toBeGreaterThan(5); expect(b.werte).toBeTruthy(); expect(w.jugend!.kader.filter(y => y.team === s.alter && y.stat.sp).length).toBeGreaterThanOrEqual(8);
    const d = ansichten.jugend(w, { alter: s.alter })!; expect([...d.letzte, ...d.naechste].find(y => y.id === s.id)).toMatchObject({ erg: p.tore, bericht: true }); const e = structuredClone(x.e); for (let i = 0; i < 5; i++) tag(w); expect(w.jugend!.spiele[s.id].e).toEqual(e);
  });
  test('Zweimal aufgebaut ergibt dieselben Mannschaften, damit ein Spiel nach dem Laden weiterläuft', () => {
    const w = welt('jugendtrainer'); bis(w, () => !!betreutesSpielHeute(w)); const s = betreutesSpielHeute(w)!, a = jugendwelt(w, s.alter, s), b = jugendwelt(structuredClone(w), s.alter, s); expect(b.spieler).toEqual(a.spieler); expect(b.vereine).toEqual(a.vereine);
  });
  test('Live gespielte Jugendspiele bringen ähnlich viele Tore wie die übrigen', () => {
    const w = welt('jugendtrainer'); bis(w, () => !!betreutesSpielHeute(w)); const s = betreutesSpielHeute(w)!, n = 60; let t = 0; for (let i = 0; i < n; i++) { const p = berechneJugendspiel(jugendwelt({ ...w, saat: i }, s.alter, { ...s, id: `${s.id}${i}` })); t += p.tore[0] + p.tore[1]; } expect(t / n).toBeGreaterThan(2.3); expect(t / n).toBeLessThan(4.6);
  });
});

describe('Jugendtrainer', () => {
  test('Er stellt seine Mannschaft auf, die Profis laufen nebenher unter dem Cheftrainer', () => {
    const w = welt('jugendtrainer'), v = w.vereine.v5; expect(v.trainer).toBe('Trainer 5'); expect(v.taktik.auto).toBe(true); expect(w.stab!.personen.jugendtrainer).toBeUndefined(); expect(coacht(w)).toBe(false); expect(w.post.some(p => p.text.includes('U19'))).toBe(true);
    bis(w, () => w.spiele.some(s => s.erg && (s.h === 'v5' || s.a === 'v5'))); expect(eigenesSpielHeute(w)).toBeNull(); bis(w, () => !!betreutesSpielHeute(w)); expect(weiter(w, 'tag')).toBe('spiel');
    const s = betreutesSpielHeute(w)!, klein = jugendwelt(w, 'U19', s); expect(s.alter).toBe('U19'); expect(spielbild(klein, neuePartie(klein, klein.spiele[0])).darf).toBe(true); expect(klein.vereine.v5.taktik).toBe(w.jugend!.taktik);
    const k = ansichten.kopf(w); expect(k.spielHeute?.id).toBe(s.id); expect(k.arbeit).toBe('jugendtrainer'); expect(k.betreut).toBe('U19'); const t = ansichten.taktik(klein); expect(t.darf).toBe(true); expect(t.plaetze.every(p => p.spieler)).toBe(true); expect(ansichten.kalender(w).termine.some(x => x.spiel?.id === s.id)).toBe(true);
  });
  test('Vertrauen folgt den Ergebnissen, über die Profis urteilt niemand', () => {
    const lauf = (sieg: boolean) => { const w = welt('jugendtrainer'); let n = 0; while (n < 12) { const j = betreutesSpielHeute(w); if (j) { n++; const p = berechneJugendspiel(jugendwelt(w, j.alter, j)), i = j.h === w.jugend!.verein ? 0 : 1; p.tore = (sieg === (i === 0) ? [2, 0] : [0, 2]) as [number, number]; werteJugendspiel(w, j, p); } weiter(w, 'tag'); if (!w.verein) break; } return w; };
    const gut = lauf(true), schlecht = lauf(false); expect(gut.vorstand!.vertrauen).toBeGreaterThan(70); expect(schlecht.verein ? schlecht.vorstand!.vertrauen : 0).toBeLessThan(40); expect(jugendlage(gut, 'U19')!.platz).toBe(1); expect(gut.vorstand!.frist).toBeUndefined();
  });
  test('Talente empfiehlt er, der Cheftrainer entscheidet und lässt nach einer Absage sechs Wochen Zeit', () => {
    const w = welt('jugendtrainer'), l = w.jugend!.kader.filter(s => s.team === 'U19').sort((a, b) => staerke(b) - staerke(a)), stark = l[0], schwach = l.at(-1)!; stark.attr = stark.attr.map(() => 78); stark.pot = 85; schwach.attr = schwach.attr.map(() => 30); schwach.pot = 45;
    const nein = empfehle(w, schwach.id); expect(nein.ja).toBe(false); expect(nein.text).toContain('Trainer 5'); expect(() => empfehle(w, schwach.id)).toThrow('erst ab'); const vor = w.vorstand!.vertrauen, ja = empfehle(w, stark.id); expect(ja.ja).toBe(true); expect(w.spieler[stark.id].verein).toBe('v5'); expect(arbeitVon(w).aufgerueckt).toBe(1); expect(w.vorstand!.vertrauen).toBeGreaterThan(vor); expect(() => empfehle(welt('trainer'), 'x')).toThrow('selbst');
  });
  test('Zwischen U19 und U17 wechselt er nur zu Beginn und im Juli', () => {
    const w = welt('jugendtrainer'); betreue(w, 'U17'); expect(arbeitVon(w).team).toBe('U17'); bis(w, () => betreutesSpielHeute(w)?.alter === 'U17'); while (w.datum < '2026-09-10') tag(w); expect(() => betreue(w, 'U19')).toThrow('Juli');
  });
  test('Eine ganze Saison endet mit einem Urteil und geht weiter', () => {
    const w = welt('jugendtrainer'); w.vorstand!.vertrauen = 90; while (w.datum < '2027-07-03') { w.vorstand!.vertrauen = 90; tag(w); } expect(w.verein).toBe('v5'); expect(w.post.some(p => p.titel.startsWith('Deine Saison mit der U19') && /Platz \d+, erwartet/.test(p.text))).toBe(true); expect(arbeitVon(w).aufgerueckt).toBe(0); bis(w, () => !!betreutesSpielHeute(w));
  });
});

describe('Co-Trainer', () => {
  test('Der Cheftrainer stellt auf, ein angenommener Vorschlag steht am Spieltag in der Startelf', () => {
    const w = welt('cotrainer'), v = w.vereine.v5; w.vorstand!.vertrauen = 95; expect(v.trainer).toBe('Trainer 5'); expect(unterChef(w)).toBe(true); expect(w.stab!.personen.cotrainer).toBeUndefined(); expect(() => schlageVor(w, 'formation', '4-4-2')).toThrow('Woche');
    bis(w, () => !!beratungsspiel(w)); const wahl = ansichten.arbeit(w)!.beratung!.spieler.filter(s => s.pos !== 'TW').sort((a, b) => b.staerke - a.staerke)[0], r = schlageVor(w, 'spieler', wahl.id); expect(r.ja).toBe(true);
    bis(w, () => !!eigenesSpielHeute(w)); const s = eigenesSpielHeute(w)!; w.spieler[wahl.id].verletzt = null; w.spieler[wahl.id].sperre = 0; w.spieler[wahl.id].fit = 100; vorDemSpiel(w, s); expect(v.taktik.elf).toContain(wahl.id); expect(new Set(v.taktik.elf).size).toBe(11); expect(v.taktik.bank.some(id => v.taktik.elf.includes(id))).toBe(false);
    const p = berechneKomplett(w, s), vor = w.vorstand!.vertrauen; uebernimm(w, s, p); expect(w.vorstand!.vertrauen).not.toBe(vor); expect(arbeitVon(w).vorschlaege).toBeUndefined();
  });
  test('Ohne Vertrauen lehnt der Cheftrainer ab, mehr als zwei Vorschläge hört er nicht', () => {
    const w = welt('cotrainer'); w.vorstand!.vertrauen = 5; bis(w, () => !!beratungsspiel(w)); w.vorstand!.vertrauen = 5; const s = ansichten.arbeit(w)!.beratung!.spieler; expect(schlageVor(w, 'spieler', s.at(-1)!.id).ja).toBe(false); schlageVor(w, 'formation', ansichten.arbeit(w)!.beratung!.formationen[0]); expect(() => schlageVor(w, 'spieler', s[0].id)).toThrow('genug');
  });
  test('Im Spiel gibt er höchstens drei Ratschläge', () => {
    const w = welt('cotrainer'); bis(w, () => !!eigenesSpielHeute(w)); const s = eigenesSpielHeute(w)!; vorDemSpiel(w, s); const p = neuePartie(w, s), i = s.h === 'v5' ? 0 : 1; expect(spielbild(w, p)).toMatchObject({ darf: false, rat: MAX_RAT }); expect(() => rate(w, p, i, { ausrichtung: 1 })).toThrow('noch nicht begonnen');
    while (p.schritt < p.ende1 + 20 && schritt(w, p)); w.vorstand!.vertrauen = 100; p.tore = i ? [2, 0] : [0, 2]; expect(rate(w, p, i, { ausrichtung: 1 }).ja).toBe(true); w.vorstand!.vertrauen = 0; const n = rate(w, p, i, { formation: '4-4-2' }); expect(n.ja).toBe(false); expect(n.text).toContain('Trainer 5'); rate(w, p, i, { ausrichtung: 0 }); expect(() => rate(w, p, i, { ausrichtung: 1 })).toThrow('genug');
  });
  test('Muss der Cheftrainer gehen, springt der Co-Trainer ein und bekommt nach guten Spielen den Posten', () => {
    const w = welt('cotrainer'); chefWeg(w); expect(w.interim).toBeTruthy(); expect(coacht(w)).toBe(true); expect(istCheftrainer(w)).toBe(false); expect(w.vereine.v5.taktik.auto).toBe(false); expect(w.post.some(p => p.titel.includes('Interimstrainer'))).toBe(true); expect(ansichten.taktik(w).darf).toBe(true);
    w.vorstand!.vertrauen = 90; const st = w.stellen!.find(s => s.verein === 'v5' && s.amt === 'trainer')!; w.datum = st.bis; for (let i = 0; i < 20 && !w.jobs!.some(j => j.verein === 'v5'); i++) karrierewoche(w, new Zufall(i)); const j = w.jobs!.find(x => x.verein === 'v5' && x.amt === 'trainer')!; expect(j).toBeTruthy(); expect(w.vereine.v5.trainer).toBe(INTERIM);
    nimmAn(w, j.id); expect(istCheftrainer(w)).toBe(true); expect(w.vereine.v5.trainer).toBe('Ich'); expect(w.interim).toBeUndefined(); expect(w.vereine.v5.taktik.auto).toBe(false); expect(w.stellen!.some(s => s.verein === 'v5' && s.amt === 'trainer')).toBe(false); for (let i = 0; i < 10; i++) tag(w);
  });
  test('Überzeugt er nicht, kommt ein neuer Cheftrainer und er arbeitet als Co-Trainer weiter', () => {
    const w = welt('cotrainer'); chefWeg(w); for (let i = 0; i < 60 && w.interim; i++) { w.vorstand!.vertrauen = 50; tag(w); } expect(w.interim).toBeUndefined(); expect(w.verein).toBe('v5'); expect(w.vereine.v5.trainer).not.toBe(INTERIM); expect(w.vereine.v5.trainer).not.toBe('Ich'); expect(w.vereine.v5.taktik.auto).toBe(true); expect(coacht(w)).toBe(false);
  });
});

describe('Beide Ämter', () => {
  test.each(['cotrainer', 'jugendtrainer'] as const)('Training wirkt beim %s: Schwerpunkt verschiebt, Einzeltraining hebt', amt => {
    const w = welt(amt), l = trainierte(w).filter(s => s.pos !== 'TW' && s.geb > '2001').sort((a, b) => (b.pot - staerke(b)) - (a.pot - staerke(a))), s = l[0]; expect(l.length).toBeGreaterThan(3); s.pot = Math.max(s.pot, staerke(s) + 12); const summe = (a: number, b: number) => trainierte(w).reduce((n, x) => n + x.attr.slice(a, b).reduce((p, q) => p + q, 0), 0), t = summe(0, 8), k = summe(8, 14), vor = s.attr[14];
    setzeSchwerpunkt(w, 'technik'); foerdere(w, s.id, 'kopf'); for (let i = 0; i < 6; i++) trainingsmonat(w); expect(summe(0, 8)).toBeGreaterThan(t); expect(summe(8, 14)).toBeLessThan(k); expect(s.attr[14]).toBeGreaterThan(vor); expect(() => foerdere(w, s.id, 'tor')).toThrow('passt nicht');
    for (const x of l.slice(1, 3)) foerdere(w, x.id, 'technik'); expect(() => foerdere(w, l[3].id, 'technik')).toThrow('höchstens'); foerdere(w, s.id, null); expect(arbeitVon(w).foerdern.length).toBe(2); expect(ansichten.arbeit(w)!.spieler.filter(x => x.bereich).length).toBe(2);
  });
  test('Aufstieg vom Jugendtrainer über den Co-Trainer zum Cheftrainer', () => {
    const w = welt('jugendtrainer'), alt = w.vereine.v5.trainer; expect(amtRang('jugendtrainer')).toBe(-2); expect(amtshindernis(w, 'trainer')).toContain('Co-Trainer'); w.laufbahn![0].von = '2025-01-01'; w.vorstand!.vertrauen = 80; expect(amtshindernis(w, 'cotrainer')).toBeNull();
    const auf = (a: Amt) => { bieteAmt(w, a, 1e5, ''); nimmAn(w, w.jobs!.find(j => j.amt === a)!.id); }; auf('cotrainer'); expect(w.vereine.v5.trainer).toBe(alt); expect(w.stab!.personen.cotrainer).toBeUndefined(); expect(w.stab!.personen.jugendtrainer).toBeTruthy(); w.laufbahn!.at(-1)!.von = '2025-01-01'; w.vorstand!.vertrauen = 80;
    w.datum = '2026-12-01'; expect(amtshindernis(w, 'trainer')).toContain('ab Mai'); w.datum = '2027-05-10'; expect(amtshindernis(w, 'trainer')).toBeNull(); auf('trainer'); expect(w.vereine.v5.trainer).toBe('Ich'); expect(w.vereine.v5.taktik.auto).toBe(false); expect(w.stab!.personen.cotrainer).toBeTruthy(); expect(w.trainerfrei).toContain(alt);
  });
  test.each(['cotrainer', 'jugendtrainer'] as const)('Rücktritt und Entlassung als %s lassen den Cheftrainer im Amt', amt => {
    const w = welt(amt); tritZurueck(w); expect(w.verein).toBe(''); expect(w.vereine.v5.trainer).toBe('Trainer 5'); expect(w.vereine.v5.taktik.auto).toBe(true); for (let i = 0; i < 40; i++) tag(w); ansichten.karriere(w); ansichten.kopf(w); expect(ansichten.arbeit(w)).toBeNull();
    const x = welt(amt); entlasse(x, 'Test'); expect(x.verein).toBe(''); expect(x.vereine.v5.trainer).toBe('Trainer 5');
  });
  test('Alte Spielstände bekommen einen U19-Trainer, sonst ändert sich niemand', () => {
    const w = welt('trainer'), p = w.stab!.personen, vorher = structuredClone(p); delete p.jugendtrainer; delete (w as Partial<Welt>).amt; ergaenzeStab(w); expect(p.jugendtrainer).toBeTruthy(); expect({ ...p, jugendtrainer: null }).toEqual({ ...vorher, jugendtrainer: null }); expect(istCheftrainer(w)).toBe(true);
  });
  test('Alle Ansichten lassen sich in beiden Ämtern öffnen', () => {
    for (const amt of ['cotrainer', 'jugendtrainer'] as const) { const w = welt(amt); for (let i = 0; i < 50; i++) tag(w); for (const n of ['kopf', 'zentrale', 'kader', 'kalender', 'spielplan', 'post', 'transfers', 'finanzen', 'scouting', 'personal', 'karriere', 'medien', 'arbeit', 'jugend'] as const) expect((ansichten[n] as any)(w), n).toBeTruthy(); saisonurteil(w, 9, false, 0); beendeInterim(w); }
  });
});

describe('Sitzung', () => {
  const neu = async (amt: Traineramt, name: string) => { const ablage = await Ablage.oeffne(name), s = new Sitzung(ablage, () => 5); await s.ladeDaten(JSON.stringify(testdaten())); await s.neu({ platz: 'trainer-1', verein: 'v4', nutzer: 'Ich', amt }); return { s, ablage }; };
  test('Jugendtrainer: live spielen, mitten im Spiel sichern, neu laden, wechseln und abschließen', async () => {
    const { s, ablage } = await neu('jugendtrainer', 'jt'); for (let i = 0; i < 20 && !(await s.zeige('kopf')).spielHeute; i++) await s.weiter('spiel'); let b = await s.liveStart(); expect(b.darf).toBe(true); b = await s.liveSchritt(60); await s.schliesse();
    const t = new Sitzung(ablage, () => 5), l = await t.lade('trainer-1'); expect(l.live).toBe(true); const c = await t.liveStart(); expect(c.tore).toEqual(b.tore); expect(c.teams).toEqual(b.teams); const ich = c.teams[c.mein]; const d = await t.liveWechsel(ich.elf[5].id, ich.bank.find(x => x.pos !== 'TW')!.id); expect(d.teams[d.mein].elf.some(m => m.id === ich.elf[5].id)).toBe(false);
    let e = d; while (!e.fertig) e = await t.liveSchritt(1000); const id = await t.liveAbschluss(), r = await t.zeige('bericht', id); expect(r.erg).toEqual(e.tore); expect(r.ereignisse.some(x => x.art === 'wechsel')).toBe(true); expect(r.andere).toEqual([]); const vorher = await t.zeige('taktik'); await t.taktik({ formation: vorher.formation === '4-4-2' ? '4-3-3' : '4-4-2' }); expect((await t.zeige('taktik')).formation).not.toBe(vorher.formation);
    await expect(t.jugendHoch('x')).rejects.toThrow('Cheftrainer'); await expect(t.wunsch('x', true)).rejects.toThrow('Cheftrainer'); await t.schwerpunkt('kopf'); const et = await t.simuliere(plusTage((await t.zeige('kopf')).datum, 30), { spiele: true, nachrichten: false }); expect(['ziel', null]).toContain(et.halt);
  });
  test('Cheftrainer sieht der U19 zu, eingreifen darf er nicht', async () => {
    const { s } = await neu('trainer', 'zu'); let k = await s.zeige('kopf'); for (let i = 0; i < 60 && !k.jugendHeute.length; i++) { if (k.spielHeute) await s.sofort(); await s.weiter('jugend'); k = await s.zeige('kopf'); } const id = k.jugendHeute[0].id, b = await s.liveStart(id); expect(b.id).toBe(id); expect(b.darf).toBe(false); expect(b.rat).toBeNull(); await expect(s.liveWechsel('a', 'b')).rejects.toThrow('entscheidet');
    await s.liveSzene(3); let e = b; while (!e.fertig) e = await s.liveSchritt(1000); expect(await s.liveAbschluss()).toBe(id); await expect(s.liveStart(id)).rejects.toThrow('nicht mehr offen');
  });
  test('Co-Trainer: Eingriffe sind Ratschläge, eine Ablehnung ändert nichts', async () => {
    const { s } = await neu('cotrainer', 'co'); while (!(await s.zeige('kopf')).spielHeute) await s.weiter('spiel'); await expect(s.taktik({ ausrichtung: 1 })).rejects.toThrow('Trainer'); let b = await s.liveStart(); expect(b.rat).toBe(3); b = await s.liveSchritt(3); const ich = b.teams[b.mein], raus = ich.elf[6], rein = ich.bank.at(-1)!;
    let abgelehnt = 0; for (let i = 0; i < 3; i++) { const vor = (await s.liveSchritt(0)).teams[b.mein]; try { await s.liveWechsel(raus.id, rein.id); break; } catch (e) { abgelehnt++; expect((e as Error).message).toContain('„'); const nach = await s.liveSchritt(0); expect(nach.teams[b.mein].elf.map(m => m.id)).toEqual(vor.elf.map(m => m.id)); expect(nach.rat).toBe(3 - abgelehnt); } await s.liveSchritt(1); }
    expect(abgelehnt).toBeGreaterThan(0);
  });
});

const d = echteDaten();
test.runIf(d)('Echte Daten: Jugendspiel eines Spitzenvereins mit echten Gegnern, ohne Spuren im Spielstand', () => {
  const v = d!.vereine.find(x => x.name.includes('Dortmund'))!, w = neueWelt(d!, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', amt: 'jugendtrainer', verein: v.id, saat: 4, laender: ['GER'] }); while (!betreutesSpielHeute(w)) weiter(w, 'tag');
  const zahl = Object.keys(w.spieler).length, s = betreutesSpielHeute(w)!, klein = jugendwelt(w, s.alter, s), p = berechneJugendspiel(klein); expect(Object.values(klein.spieler).length).toBeGreaterThanOrEqual(32); werteJugendspiel(w, s, p); expect(Object.keys(w.spieler).length).toBe(zahl); expect(jugendlage(w, 'U19')!.von).toBeGreaterThan(5); weiter(w, 'tag');
});
test.runIf(d)('Youth League: U19, zweite Mannschaft und Profis ohne Startplatz, höchstens drei Ältere, nach drei Europapokalspielen ist Schluss', () => {
  const v = d!.vereine.find(x => x.name === 'Borussia Dortmund')!, w = neueWelt(d!, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', amt: 'jugendtrainer', verein: v.id, saat: 4, laender: ['GER'] }), l = verstaerkung(w, v.id), jahr = (s: { geb: string }) => +s.geb.slice(0, 4); expect(l.length).toBeGreaterThan(0);
  expect(l.every(s => jahr(s) >= 2007)).toBe(true); expect(l.filter(s => jahr(s) === 2007).length).toBeLessThanOrEqual(3); const elf = besteElf(kader(w, v.id), w.vereine[v.id].taktik.formation).elf; expect(l.some(s => elf.includes(s.id))).toBe(false); l[0].europa = 3; expect(verstaerkung(w, v.id)).not.toContain(l[0]); delete l[0].europa;
  const s = eigeneJugendspiele(w).find(x => x.liga === YL)!; w.datum = s.datum; const klein = jugendwelt(w, 'U19', s), ids = kader(klein, v.id).map(x => x.id), wer = verstaerkung(w, v.id)[0]; expect(ids).toContain(wer.id); expect(kader(jugendwelt(w, 'U19'), v.id).some(x => x.id === wer.id)).toBe(false); expect(kaderFuer(w, 'U19', true).length).toBeGreaterThan(kaderFuer(w, 'U19').length);
  const sp = wer.stat.sp, p = berechneJugendspiel(klein), dabei = p.teams[s.h === v.id ? 0 : 1].elf.find(m => w.spieler[m.id]); werteJugendspiel(w, s, p); expect(wer.stat.sp).toBe(sp); if (dabei) expect(w.spieler[dabei.id].fit).toBeLessThan(90);
  // Ein Spielstand ohne die Regel übernimmt sie vor dem ersten Spieltag, später erst zur nächsten Saison.
  const x = neueWelt(d!, { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: v.id, saat: 4, laender: ['GER'] }), y = structuredClone(x.jugend!.yl!), st = y.st[v.id]; delete x.jugend!.yl!.verstaerkt; x.jugend!.yl!.st[v.id] = 1; x.datum = '2026-11-01'; ergaenzeJugend(x); expect(x.jugend!.yl!.st[v.id]).toBe(1); x.datum = '2026-08-01'; ergaenzeJugend(x); expect(Math.abs(x.jugend!.yl!.st[v.id] - st)).toBeLessThan(1); expect(x.jugend!.yl!.meister).toEqual(y.meister);
});
test('Zwischenspeicher für Kader: ein Jugendspiel mitten in einer langen Simulation liest nur seine eigene Spielwelt', () => {
  const w = testwelt('trainer'); ergaenzeJugend(w); const s = eigeneJugendspiele(w)[0], v = w.verein, ids = (x: typeof w) => kader(x, v).map(p => p.id).sort(); w.datum = s.datum; const profis = ids(w), klein = jugendwelt(w, s.alter, s), jugend = ids(klein); expect(jugend).not.toEqual(profis);
  mitKaderspeicher(() => { expect(ids(w)).toEqual(profis); expect(ids(klein)).toEqual(jugend); const p = berechneJugendspiel(klein); expect(p.teams.every(t => t.elf.length >= 7)).toBe(true); werteJugendspiel(w, s, p); expect(ids(w)).toEqual(profis); });
});
