import { expect, test, vi } from 'vitest';
import { bereiteVor, kader } from '../src/kern/aufstellung.ts';
import { ansichten, spielbild } from '../src/ansichten.ts';
import { charakter, charaktertyp } from '../src/kern/charakter.ts';
import { chemiebonus, eingewoehnung, gesamtwert, kabineVon, paar, paare, zaehleGemeinsam } from '../src/kern/chemie.ts';
import { plusTage } from '../src/kern/datum.ts';
import { halteAnsprache, kabinenwoche, kapitaen, nachDerKabine, redezeit, setzeKapitaen, TOENE, vertrauen } from '../src/kern/kabine.ts';
import { beantwortePost } from '../src/kern/post.ts';
import { neuePartie, passePartieAn, schritt, type Partie } from '../src/kern/spiel.ts';
import type { Spiel, Ton, Welt } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 120000 });
const TON = Object.keys(TOENE) as Ton[];
const spiel = (w: Welt, i = 0, datum = w.datum): Spiel => ({ id: `k${i}`, liga: 'de1', tag: 1, datum, h: w.verein, a: Object.keys(w.vereine).find(x => x !== w.verein && w.vereine[x].liga === w.vereine[w.verein].liga)!, erg: null });
function welt() { const w = testwelt('trainer'); const s = spiel(w); for (const v of [s.h, s.a]) bereiteVor(w, w.vereine[v]); return w; }
const elf = (w: Welt, p: Partie) => p.teams.find(t => t.verein === w.verein)!;
const mittel = (a: { wirkung: Record<string, number> }, ids: string[]) => ids.reduce((s, id) => s + a.wirkung[id], 0) / ids.length;
/** Spielt n Spiele. `waehle` bestimmt je Zeitpunkt den Ton, null heißt schweigen. */
function serie(n: number, waehle: (w: Welt, p: Partie) => Ton | null) {
  const w = welt(); let punkte = 0, wirkung = 0, reden = 0;
  for (let i = 0; i < n; i++) { const p = neuePartie(w, spiel(w, i)); do { if (redezeit(w, p)) { const t = waehle(w, p); if (t) { wirkung += mittel(halteAnsprache(w, p, t), elf(w, p).elf.map(m => m.id)); reden++; } } } while (schritt(w, p)); punkte += p.tore[0] > p.tore[1] ? 3 : +(p.tore[0] === p.tore[1]); }
  return { punkte: punkte / n, wirkung: reden ? wirkung / reden : 0 };
}
/** Probiert alle Töne auf einer Kopie und nimmt den besten oder schlechtesten */
const nach = (v: 1 | -1) => (w: Welt, p: Partie) => TON.map(t => { const q = JSON.parse(JSON.stringify(p)) as Partie; return [t, mittel(halteAnsprache(w, q, t), elf(w, q).elf.map(m => m.id)) * v] as const; }).sort((a, b) => b[1] - a[1])[0][0];

test('die Wirkung im Spiel: gut gewählt hilft, schlecht gewählt schadet, beides im Rahmen', () => {
  const n = 1200, z = new Zufall(5), ohne = serie(n, () => null), gut = serie(n, nach(1)), schlecht = serie(n, nach(-1)), blind = serie(n, () => z.aus(TON)); console.log({ ohne, gut, schlecht, blind });
  expect(gut.punkte).toBeGreaterThan(ohne.punkte + 0.03); expect(gut.punkte).toBeLessThan(ohne.punkte + 0.4); expect(schlecht.punkte).toBeLessThan(ohne.punkte - 0.03); expect(Math.abs(blind.wirkung)).toBeLessThan(0.35);
});
