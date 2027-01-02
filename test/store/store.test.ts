/** Nur mit `npx vitest run --mode store`: spielt die Store-Fassung eine Saison lang und sucht in allem, was dabei entsteht, nach echten Namen. */
import fs from 'node:fs';
import { expect, test } from 'vitest';
import { ansichten } from '../../src/ansichten.ts';
import { berechneKomplett } from '../../src/kern/spiel.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../../src/kern/tag.ts';
import type { Startdaten } from '../../src/kern/typen.ts';
import { neueWelt } from '../../src/kern/welt.ts';
import { macheUebersetzer } from '../../src/sprache/uebersetzer.ts';
import en from '../../src/sprache/texte/en.json';

const daten: Startdaten = JSON.parse(fs.readFileSync('werkzeug/store/kader.json', 'utf8'));
const ECHT = /Bundesliga|Premier League|LaLiga|Serie A|Ligue 1|DFB|KNVB|ÖFB|FA Cup|Copa del Rey|Coppa Italia|Coupe de France|Champions League|Europa League|Conference League|Youth League|Ballon d|FIFA|UEFA-|Gold Cup|Copa América|Supercopa|Supercoppa|Trophée|Cruijff|Beckenbauer|Wembley|Red Bull|Schalke|Dortmund|Bayern|Casino|Glücksspiel|Wettbüro|Wettschein|WETT-/;
const sammle = (x: unknown, t: Set<string>) => { if (typeof x === 'string') { if (x.length > 3) t.add(x); } else if (x && typeof x === 'object') for (const v of Object.values(x)) sammle(v, t); };
test.each(['trainer', 'sportdirektor'] as const)('Eine Saison als %s ohne echte Namen', modus => {
  const w = neueWelt(daten, { id: 't', name: 'T', nutzer: 'Kim Muster', modus, verein: 'x-de1-9', saat: 5, laender: ['GER', 'ENG', 'ESP'], unten: true }), s = w.saison, t = new Set<string>(); let n = 0;
  const sieh = () => { sammle({ ...w, spieler: null }, t); for (const a of ['zentrale', 'handy', 'finanzen', 'medien', 'trainerwelt', 'geschichte'] as const) { const f = (ansichten as unknown as Record<string, ((w: unknown) => unknown) | undefined>)[a]; if (f) try { sammle(f(w), t); } catch { /* braucht weitere Angaben */ } } };
  sieh(); while (w.saison === s) { const m = eigenesSpielHeute(w); if (m) { const p = berechneKomplett(w, m); if (n % 8 === 0) sammle(p, t); if (!vorDemSpiel) return; vorDemSpiel(w, m); uebernimm(w, m, p); spieleDesTages(w); } weiter(w, 'spiel'); if (++n % 10 === 0) sieh(); }
  sieh(); expect(w.datum).toBe('2027-07-01'); expect(t.size).toBeGreaterThan(5000); expect([...t].filter(x => ECHT.test(x)).slice(0, 10)).toEqual([]);
}, 120_000);
test('Neue Pokalnamen sind übersetzt', () => {
  const ue = macheUebersetzer('en', en as Record<string, string>) as unknown as ((x: string) => string) | { text: (x: string) => string }, f = typeof ue === 'function' ? ue : ue.text;
  for (const x of ['Deutscher Pokal', 'Englischer Pokal', 'Europäischer Superpokal', 'Afrikameisterschaft']) expect(f(x)).not.toBe(x);
});
