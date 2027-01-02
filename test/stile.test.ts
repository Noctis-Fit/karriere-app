import { expect, test, vi } from 'vitest';
import { bereiteVor } from '../src/kern/aufstellung.ts';
import { neuePartie, passePartieAn, schritt } from '../src/kern/spiel.ts';
import { rohwert, staerke } from '../src/kern/staerke.ts';
import { PROFIL, stilId, STILE, stileFuer, verschiebe } from '../src/kern/stile.ts';
import { ATTRIBUTE, type Attribut, type Pos, type Spieler, type Welt } from '../src/kern/typen.ts';
import { attributeFuer, neueWelt, uebernimmStile } from '../src/kern/welt.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { ohneTrainer, echteDaten, testdaten, testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 120000 });
const POS: Pos[] = ['TW', 'RV', 'IV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'];
/** Lässt v8 gegen v9 spielen und zählt, was der Spieler auf `pos` macht. */
function beobachte(pos: Pos, vor: (s: Spieler) => void, n = 1000) {
  const w = testwelt(); w.vereine.v8.taktik.formation = '4-3-3'; for (const v of ['v8', 'v9']) { w.vereine[v].taktik.pressing = 0; bereiteVor(w, w.vereine[v]); } // Pressing der Trainer soll den Vergleich nicht stören
  const s = w.vereine.v8.taktik.elf.map(i => w.spieler[i!]).find(x => x.pos === pos)!; s.stil = stilId(s); vor(s);
  const r = { tore: 0, vorlagen: 0, dribblings: 0, gewonnen: 0, mitte: 0, mitteGewonnen: 0, steil: 0, flanken: 0, paesse: 0, kurz: 0, kopf: 0, gegen: 0 };
  for (let i = 0; i < n; i++) {
    const p = ohneTrainer(neuePartie(w, { id: `b${i}`, liga: 'de1', tag: 1, datum: '2026-08-28', h: 'v8', a: 'v9', erg: null })); // Reagierende Trainer würden den Unterschied zum Teil ausgleichen
    do { const zone = p.zone; schritt(w, p); for (const z of p.zug) {
      if (z.von === s.id) { if (z.art === 'dribbling') { r.dribblings++; if (z.ok) r.gewonnen++; if (zone === 1) { r.mitte++; if (z.ok) r.mitteGewonnen++; } } if (z.art === 'flanke') r.flanken++; if (z.art === 'steil') r.paesse++; if (z.kurz) r.kurz++; if (z.art === 'kopfball' && z.ausgang === 'tor') r.kopf++; }
      if (z.an === s.id && z.art === 'steil' && z.ok) r.steil++;
    } } while (!p.fertig);
    r.gegen += p.tore[1]; for (const e of p.ereignisse) if (e.art === 'tor') { if (e.spieler === s.id) r.tore++; if (e.vorlage === s.id) r.vorlagen++; }
  }
  return r;
}
const plus = (x: number, ...n: Attribut[]) => (s: Spieler) => { for (const a of n) { const i = ATTRIBUTE.indexOf(a); s.attr[i] = Math.max(5, Math.min(99, s.attr[i] + x)); } };
const alsStil = (id: string) => (s: Spieler) => { s.attr = verschiebe(s.attr, s.pos, STILE[id].attr); s.stil = id; };

test('jede Position hat mindestens drei Stile, die Stärke bleibt bei jedem Stil gleich', () => {
  for (const pos of POS) { expect(stileFuer(pos).length).toBeGreaterThanOrEqual(3); for (const id of stileFuer(pos)) for (const st of [60, 75, 90]) expect(Math.abs(rohwert(attributeFuer(st, pos, 25, new Zufall(st), id), pos) - st)).toBeLessThan(0.6); }
  for (const l of Object.values(PROFIL)) for (const a of l) expect(ATTRIBUTE).toContain(a);
});
test('ohne hinterlegten Stil wird meist der Stil erkannt, mit dem der Spieler erzeugt wurde', () => {
  let gut = 0, n = 0; for (const pos of POS) for (const id of stileFuer(pos)) for (let i = 0; i < 40; i++) { n++; gut += +(stilId({ pos, attr: attributeFuer(74, pos, 25, new Zufall(i * 77 + n), id) } as Spieler) === id); }
  console.log('Stil erkannt', gut / n); expect(gut / n).toBeGreaterThan(0.6);
});
test('Tempo: mehr Läufe hinter die Abwehr und mehr Tore', () => { const n = beobachte('ST', () => {}), s = beobachte('ST', plus(18, 'Geschwindigkeit', 'Beschleunigung')); expect(s.steil).toBeGreaterThan(n.steil * 1.3); expect(s.tore).toBeGreaterThan(n.tore); });
test('Schuss: mehr Tore', () => { const n = beobachte('ST', () => {}), s = beobachte('ST', plus(18, 'Abschluss', 'Nervenstärke')), w = beobachte('ST', plus(-18, 'Abschluss', 'Nervenstärke')); expect(s.tore).toBeGreaterThan(n.tore * 1.15); expect(w.tore).toBeLessThan(n.tore * 0.85); });
test('Passen: mehr Steilpässe und Vorlagen', () => { const n = beobachte('ZM', plus(-12, 'Passspiel', 'Übersicht')), s = beobachte('ZM', plus(12, 'Passspiel', 'Übersicht')); expect(s.paesse).toBeGreaterThan(n.paesse * 1.3); expect(s.vorlagen).toBeGreaterThan(n.vorlagen * 1.1); });
test('Dribbling: öfter und erfolgreicher am Gegenspieler vorbei', () => { const n = beobachte('RA', plus(-12, 'Dribbling', 'Ballkontrolle', 'Beweglichkeit'), 3000), s = beobachte('RA', plus(12, 'Dribbling', 'Ballkontrolle', 'Beweglichkeit'), 3000); console.log('Dribbling Mitte', s.mitteGewonnen / s.mitte, n.mitteGewonnen / n.mitte, s.mitte, n.mitte); expect(s.gewonnen).toBeGreaterThan(n.gewonnen * 1.5); expect(s.mitteGewonnen / s.mitte).toBeGreaterThan(n.mitteGewonnen / n.mitte + 0.03); });
test('Spielmacher sind öfter am Ball und spielen mehr kurze Pässe', () => { const n = beobachte('ZM', alsStil('boxtobox'), 150), s = beobachte('ZM', alsStil('regisseur'), 150); console.log('Kurzpässe', s.kurz / 150, n.kurz / 150); expect(s.kurz).toBeGreaterThan(n.kurz * 1.15); });
test('Kopfball: mehr Kopfballtore', () => { const n = beobachte('ST', plus(-12, 'Kopfball', 'Sprungkraft')), s = beobachte('ST', plus(12, 'Kopfball', 'Sprungkraft')); expect(s.kopf).toBeGreaterThan(n.kopf * 1.5); });
test('Defensive: ein stärkerer Innenverteidiger verhindert Gegentore', () => { const n = beobachte('IV', plus(-15, 'Zweikampf', 'Stellungsspiel', 'Kopfball'), 5000), s = beobachte('IV', plus(15, 'Zweikampf', 'Stellungsspiel', 'Kopfball'), 5000); expect(s.gegen).toBeLessThan(n.gegen * 0.95); }, 180000);
test('Torwart: bessere Reflexe verhindern Gegentore', () => { const n = beobachte('TW', plus(-12, 'Reflexe', 'TW-Stellungsspiel'), 3000), s = beobachte('TW', plus(12, 'Reflexe', 'TW-Stellungsspiel'), 3000); expect(s.gegen).toBeLessThan(n.gegen * 0.85); });
test('Stile spielen sichtbar anders: Flügelspieler flankt, Inverser schießt, Dribbler sucht das Duell', () => {
  const f = beobachte('RA', alsStil('fluegel')), i = beobachte('RA', alsStil('invers')), d = beobachte('RA', alsStil('dribbler'));
  expect(f.flanken).toBeGreaterThan(i.flanken * 2.5); expect(i.tore).toBeGreaterThan(f.tore * 1.3); expect(d.dribblings).toBeGreaterThan(i.dribblings * 1.2);
});
test('neue Kaderdatei: Stile kommen genau einmal in laufende Karrieren, die Stärke bleibt', () => {
  const d = testdaten(), w: Welt = testwelt('trainer', 7, d), id = Object.keys(w.spieler).find(i => w.spieler[i].pos === 'ST')!, vorher = staerke(w.spieler[id]);
  const neu = structuredClone(d); Object.assign(neu.spieler.find(s => s.name === w.spieler[id].name)!, { stil: 'zielspieler', profil: { schuss: 5 } });
  expect(uebernimmStile(w, neu)).toBe(1); expect(w.spieler[id].stil).toBe('zielspieler'); expect(Math.abs(staerke(w.spieler[id]) - vorher)).toBeLessThanOrEqual(1); const a = [...w.spieler[id].attr];
  expect(uebernimmStile(w, neu)).toBe(0); expect(w.spieler[id].attr).toEqual(a);
});
test('ein laufendes Spiel aus der vorigen App-Version lässt sich zu Ende spielen', () => {
  const w = testwelt(), p: any = neuePartie(w, w.spiele[0]); for (let i = 0; i < 50; i++) schritt(w, p);
  for (const t of p.teams) { delete t.k.m; t.k.tw = 80; } delete p.zug; delete p.frei; delete p.vorher; passePartieAn(w, p); while (schritt(w, p)); expect(p.fertig).toBe(true); expect(Number.isFinite(p.werte[0].xg)).toBe(true);
});
const d = echteDaten();
test.skipIf(!d)('echte Kader: jeder hinterlegte Stil ist bekannt', () => {
  const w = neueWelt(d!, { id: 't', name: 't', nutzer: 'I', modus: 'trainer', verein: 'koeln', saat: 1 }), mit = d!.spieler.filter(s => s.stil); expect(mit.length).toBeGreaterThan(250); for (const s of mit) { expect(STILE[s.stil!]).toBeTruthy(); for (const k of Object.keys(s.profil ?? {})) expect(PROFIL[k]).toBeTruthy(); }
  expect(Object.values(w.spieler).filter(s => s.stil).length).toBe(mit.length);
});
