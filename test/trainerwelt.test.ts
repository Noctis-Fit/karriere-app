import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { beantwortePost } from '../src/kern/post.ts';
import { INTERIM, karrierewoche, macheFrei } from '../src/kern/karriere.ts';
import { profil, setzeTrainer } from '../src/kern/stab.ts';
import { weiter } from '../src/kern/tag.ts';
import { abgang, amtsantritt, duell, duellhinweis, ergaenzeTrainerwelt, findeNachfolger, laendertrainer, nationalbilanz, pflegeMarkt, RIVAL, rivalitaet, rufVon, schuere, traineralter, trainersaison, trainervertrag, uebergibLand, uebernimmNationaltrainer, uebernimmTrainerdaten, verbaendewoche, type Lage } from '../src/kern/trainerwelt.ts';
import type { Laenderspiel, Modus, Spiel, Startdaten, Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { liesZeilen, schreibeZeilen } from '../src/speicher/packen.ts';
import { nationendaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const lage = (x: Partial<Lage> = {}): Lage => ({ verein: 'v5', zuTief: 0, druck: 1, sommer: false, selbst: false, ...x });
/** Anteil der Wochen, in denen es zur Trennung kommt */
const quote = (w: Welt, l: Lage, n = 4000) => { const z = new Zufall(3); let k = 0; for (let i = 0; i < n; i++) { const p = profil(w, w.vereine[l.verein].trainer); p.vertrag = w.saison + 2; if (abgang(w, z, l)) k++; } return k / n; };
const landwelt = (modus: Modus = 'sportdirektor', d: Startdaten = nationendaten()) => neueWelt(d, { id: 't', name: 'T', nutzer: 'Ich', modus, verein: 'v0', saat: 7 });
const andere = (w: Welt) => Object.values(w.vereine).filter(v => v.id !== w.verein && v.trainer !== INTERIM);

test('Alte Spielstände bekommen Ruf, Vertrag und Nationaltrainer nachträglich, ein zweiter Aufruf ändert nichts', () => {
  const w = landwelt(); delete w.trainerwelt; for (const p of Object.values(w.trainer!)) { delete p.ruf; delete p.vertrag; delete p.seit; delete p.nat; } ergaenzeTrainerwelt(w);
  for (const v of andere(w)) { const p = w.trainer![v.trainer]; expect(p.ruf).toBeGreaterThan(34); expect(p.vertrag).toBeGreaterThanOrEqual(w.saison); expect(p.nat).toBeTruthy(); }
  for (const l of Object.keys(w.nationen!)) expect(laendertrainer(w, l)!.profil.erfunden).toBe(true); const vorher = JSON.stringify(w); ergaenzeTrainerwelt(w); expect(JSON.stringify(w)).toBe(vorher);
});
test('Die Trainerwelt übersteht Speichern und Laden', async () => { const w = landwelt(); schuere(w, 'Ich', w.vereine.v3.trainer, 40, 'Test'); const zeilen = [...schreibeZeilen({ welt: w, partie: null })], neu = (await liesZeilen((async function* () { yield* zeilen; })())).welt; expect(neu.trainerwelt).toEqual(JSON.parse(JSON.stringify(w.trainerwelt))); expect(neu.trainer).toEqual(JSON.parse(JSON.stringify(w.trainer))); });
test('Echte Angaben ersetzen Schätzungen, erfundene Trainer bleiben unberührt', () => {
  const w = landwelt(), [a, b] = [w.vereine.v3.trainer, w.vereine.v4.trainer]; profil(w, b).erfunden = true; const land = Object.keys(w.nationen!), leer = w.trainerwelt!; leer.national = {}; expect(traineralter(w, a).geschaetzt).toBe(true);
  const d = { ...nationendaten(), trainerdaten: { abruf: '2026-12-28', leute: { [a]: { geb: '1970-09-01', nat: 'NED' }, [b]: { geb: '1970-09-01' } }, nationaltrainer: { [land[0]]: 'Echte Person', [land[1]]: a } } } as Startdaten;
  uebernimmTrainerdaten(w, d); uebernimmNationaltrainer(w, d); expect(traineralter(w, a)).toEqual({ jahre: 55, geschaetzt: false }); expect(profil(w, a).nat).toBe('NED'); expect(profil(w, b).geb).not.toBe('1970-09-01');
  expect(laendertrainer(w, land[0])!.name).toBe('Echte Person'); expect(laendertrainer(w, land[0])!.profil.erfunden).toBeUndefined();
  // Wer schon einen Verein hat, bekommt kein zweites Amt. Ohne Namen in den Daten ist die Stelle frei statt erfunden besetzt.
  expect(laendertrainer(w, land[1])).toBeNull(); expect(laendertrainer(w, land[2])).toBeNull();
});
test('Je schlechter die Lage, desto eher die Trennung. Der Sportdirektor entscheidet selbst.', () => {
  const w = testwelt(), gut = quote(w, lage()), mitte = quote(w, lage({ zuTief: 5 })), tief = quote(w, lage({ zuTief: 10 })); expect(gut).toBe(0); expect(mitte).toBeGreaterThan(0); expect(tief).toBeGreaterThan(mitte * 1.6); expect(quote(w, lage({ zuTief: 10, druck: 2 }))).toBeGreaterThan(tief * 1.6); expect(quote(w, lage({ zuTief: 12, selbst: true }))).toBe(0);
});
test('Alte Trainer hören im Sommer auf und kehren nicht auf den Markt zurück', () => {
  const w = testwelt(), v = w.vereine.v5, name = v.trainer, z = new Zufall(1); profil(w, name).geb = '1950-01-01'; profil(w, name).vertrag = w.saison + 2; let a = null; for (let i = 0; i < 200 && a?.art !== 'ruhestand'; i++) a = abgang(w, z, lage({ sommer: true })); expect(a!.art).toBe('ruhestand');
  macheFrei(w, 'v5', 'trainer', 21, 'ruhestand'); expect(v.trainer).toBe(INTERIM); expect(w.trainerfrei).not.toContain(name); expect(w.stellen!.some(s => s.verein === 'v5')).toBe(true);
});
test('Wer lange ohne Verein ist, verlässt den Markt', () => { const w = testwelt(), name = w.vereine.v5.trainer; macheFrei(w, 'v5', 'trainer'); expect(w.trainerfrei).toContain(name); profil(w, name).geb = '1980'; pflegeMarkt(w); expect(w.trainerfrei).toContain(name); profil(w, name).frei = '2020-01-01'; pflegeMarkt(w); expect(w.trainerfrei).not.toContain(name); });
test('Der Sportdirektor entscheidet im März über den Vertrag seines Trainers', () => {
  for (const [i, art] of [[0, 'bleibt'], [1, 'geht']] as const) {
    const w = testwelt('sportdirektor'), name = w.vereine[w.verein].trainer, p = profil(w, name); w.datum = '2027-03-08'; p.vertrag = w.saison; p.ruf = 50; trainervertrag(w, new Zufall(2)); const n = w.post[0]; expect(n.titel).toContain(name); expect(n.antworten).toHaveLength(2); trainervertrag(w, new Zufall(2)); expect(w.post[0]).toBe(n);
    beantwortePost(w, n.id, i); if (art === 'bleibt') { expect(p.vertrag).toBe(w.saison + 2); expect(p.geht).toBeUndefined(); } else expect(abgang(w, new Zufall(1), lage({ verein: w.verein, sommer: true, selbst: true }))).toEqual({ art: 'auslauf' });
  }
});
test('Nachfolger passen zum Ansehen des Vereins, Heimat zählt mehr als Fremde', () => {
  const w = testwelt(), v = w.vereine.v2, n = v.niveau; w.trainerfrei = ['Passt Genau', 'Viel Zuklein', 'Aus Ferne']; for (const [name, ruf, nat] of [['Passt Genau', n - 1, 'GER'], ['Viel Zuklein', n - 25, 'GER'], ['Aus Ferne', n - 1, 'JPN']] as const) Object.assign(profil(w, name), { ruf, nat, koennen: 70 });
  const zahl: Record<string, number> = {}; for (let i = 0; i < 300; i++) { const x = findeNachfolger(w, new Zufall(i), v, w.datum, []); if (x) zahl[x.name] = (zahl[x.name] ?? 0) + 1; } expect(zahl['Passt Genau']).toBeGreaterThan((zahl['Aus Ferne'] ?? 0) * 1.5); expect(zahl['Viel Zuklein'] ?? 0).toBeLessThan(5);
});
test('Die Saison verändert den Ruf: Überraschungsteam gewinnt, Enttäuschung verliert', () => {
  const w = testwelt(), l = w.ligen[0], ids = [...l.vereine].sort((a, b) => w.vereine[b].niveau - w.vereine[a].niveau).filter(id => id !== w.verein), oben = ids[0], unten = ids.at(-1)!, [a, b] = [w.vereine[oben].trainer, w.vereine[unten].trainer], [x, y] = [rufVon(w, a), rufVon(w, b)];
  const ordnung = [unten, ...ids.filter(i => i !== oben && i !== unten), oben]; trainersaison(w, { [l.id]: ordnung.map((verein, i) => ({ verein, sp: 34, s: 0, u: 0, n: 0, tore: 0, gegen: 0, punkte: 80 - i })) }); expect(rufVon(w, b)).toBeGreaterThan(y + 2); expect(rufVon(w, a)).toBeLessThan(x - 2);
});
test('Nationalteams: Bilanz, Abschied nach Misserfolg, Neubesetzung und das Amt des Nutzers', () => {
  const w = landwelt(), [a, b] = Object.keys(w.nationen!), alt = laendertrainer(w, a)!.name; nationalbilanz(w, { h: a, a: b, erg: [2, 0] } as Laenderspiel); expect(laendertrainer(w, a)!.profil.nation![0]).toMatchObject({ sp: 1, s: 1 }); expect(laendertrainer(w, b)!.profil.nation![0]).toMatchObject({ sp: 1, n: 1 });
  uebergibLand(w, a); w.nationaltrainer = { land: a } as Welt['nationaltrainer']; expect(laendertrainer(w, a)).toBeNull(); expect(w.trainer![alt].nation![0].bis).toBe(w.datum); verbaendewoche(w); expect(w.trainerwelt!.national[a]).toBeUndefined();
  delete w.nationaltrainer; w.turniere = []; w.trainerwelt!.national[a] = { seit: w.datum, bis: w.datum }; for (let i = 0; i < 12 && !laendertrainer(w, a); i++) { w.datum = `2026-${String(9 + Math.floor(i / 4)).padStart(2, '0')}-0${1 + i % 4 * 2}`; verbaendewoche(w); } expect(laendertrainer(w, a)).not.toBeNull();
});
test('Rivalität mit dem Nutzer: entsteht nach seiner Entlassung, zählt im direkten Duell und steht im Vorbericht', () => {
  const w = testwelt('trainer'), v = w.vereine.v3, g = v.trainer; w.laufbahn!.push({ verein: 'v3', von: '2026-01-01', bis: w.datum, grund: 'Entlassen' } as Welt['laufbahn'] extends (infer T)[] | undefined ? T : never); amtsantritt(w, v, g); w.laufbahn!.pop(); expect(rivalitaet(w, 'Ich', g) ?? rivalitaet(w, w.nutzer, g)).not.toBeNull();
  const s = { id: 'x', h: w.verein, a: 'v3', liga: v.liga, datum: w.datum } as Spiel, [ruf, vertrauen] = [w.ruf!, w.vorstand!.vertrauen]; duell(w, s, 1); expect(w.trainerwelt!.duelle[g]).toEqual([1, 1, 0, 0]); expect(w.ruf).toBeGreaterThan(ruf); expect(w.vorstand!.vertrauen).toBeGreaterThan(vertrauen); expect(duellhinweis(w, 'v3')).toContain(g);
  const r = w.trainerwelt!.rivalen[0], sieg = r.a === w.nutzer ? r.s : r.n; expect(sieg).toBe(1); schuere(w, 'A B', INTERIM, 90, 'nie'); expect(w.trainerwelt!.rivalen).toHaveLength(1); expect(RIVAL).toBeLessThanOrEqual(35);
});
test('Ein halbes Jahr ohne doppelte Ämter: Jeder Trainer hat höchstens eine Stelle', () => {
  const w = landwelt(); for (const v of andere(w).slice(0, 4)) macheFrei(w, v.id, 'trainer', 7); for (let i = 0; i < 60; i++) { weiter(w, 'tag'); if (w.datum.endsWith('5')) karrierewoche(w, new Zufall(i)); }
  const namen = [...Object.values(w.vereine).map(v => v.trainer).filter(n => n && n !== INTERIM), ...Object.values(w.trainerwelt!.national).flatMap(x => x.trainer ?? [])]; expect(new Set(namen).size).toBe(namen.length); for (const n of w.trainerfrei!) expect(namen).not.toContain(n);
});
test('Ansichten zeigen Rangliste, Wechsel, Nationaltrainer und die Akte, auch ohne Bilanz', () => {
  const w = landwelt('trainer'), alt = w.vereine.v4.trainer; macheFrei(w, 'v4', 'trainer', 21, 'zurueck', 'Es passte nicht.'); setzeTrainer(w, w.vereine.v4, 'Neuer Mann'); const d = ansichten.trainerwelt(w); expect(d.liste.some(x => x.ich)).toBe(true); expect(d.liste.map(x => x.ruf)).toEqual(d.liste.map(x => x.ruf).sort((a, b) => b - a));
  expect(d.wechsel.map(x => x.trainer)).toEqual(expect.arrayContaining([alt, 'Neuer Mann'])); expect(d.national.length).toBeGreaterThan(3); expect(ansichten.trainerwelt(w, 'land').liste.length).toBeGreaterThan(0); const a = ansichten.trainerakte(w, alt)!; expect(a.verein).toBeNull(); expect(a.wechsel[0].grund).toBe('Es passte nicht.'); expect(a.alter!.jahre).toBeGreaterThan(30);
  expect(ansichten.trainerakte(w, INTERIM)).toBeNull(); expect(ansichten.trainerakte(w, 'Niemand Bekannt')).toBeNull(); expect(ansichten.fussballwelt(w).chronik).toBeDefined(); expect(ansichten.fussballwelt(w, 'land').chronik).toBeDefined();
});
