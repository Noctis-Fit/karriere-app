import { describe, expect, it } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { nimmAn, tritZurueck } from '../src/kern/karriere.ts';
import { bewirbVerband, eigenesLaenderspiel, eigenesTurnier, erwarteteRunden, tauscheNominierten, uebernimmLand, verbandswoche } from '../src/kern/nationaltrainer.ts';
import { elferstand, neuePartie, schritt } from '../src/kern/spiel.ts';
import { landeswelt, werte } from '../src/kern/turnier.ts';
import { weiter } from '../src/kern/tag.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { neueWelt } from '../src/kern/welt.ts';
import type { Modus, Welt } from '../src/kern/typen.ts';
import { Sitzung } from '../src/sitzung.ts';
import { nationendaten } from './hilfe.ts';

/** Speicher ohne Datenbank */
const ablage = () => { const m = new Map<string, { meta: any; text: string }>(); let d: unknown = nationendaten(); return { uebersicht: async () => [...m.values()].map(x => x.meta), daten: async () => d, setzeDaten: async (x: unknown) => { d = x; }, lade: async (p: string) => ({ text: m.get(p)!.text, beschaedigt: false }), speichere: async (meta: any, text: string) => { m.set(meta.platz, { meta, text }); }, loesche: async (p: string) => { m.delete(p); } }; };
const frei = (modus: Modus = 'trainer') => { const w = neueWelt(nationendaten(), { id: 't', name: 'T', nutzer: 'Ich', modus, verein: 'v0', saat: 7 }); tritZurueck(w); return w; };
const nimm = (w: Welt, land: string) => { w.verband = { stellen: [], angebote: [{ id: 999, land, jahre: 2, gehalt: 1e6, frist: '2099-01-01' }] }; uebernimmLand(w, 999); };

describe('Nationaltrainer', () => {
  it('bekommt Stellen nur ohne Verein, Bewerbungen werden beantwortet', () => {
    const w = neueWelt(nationendaten(), { id: 't', name: 'T', nutzer: 'Ich', modus: 'trainer', verein: 'v0', saat: 7 }); verbandswoche(w, new Zufall(1)); expect(w.verband).toBeUndefined(); expect(() => bewirbVerband(w, 'BRA')).toThrow('ohne Verein');
    tritZurueck(w); expect(w.verband!.stellen).toHaveLength(8); const aktiv = w.turniere![0]; for (const s of w.verband!.stellen) expect(aktiv.raus.includes(s.land) || !aktiv.gruppen.flat().includes(s.land)).toBe(true);
    for (const s of w.verband!.stellen) bewirbVerband(w, s.land); expect(() => bewirbVerband(w, w.verband!.stellen[0].land)).toThrow('schon beworben'); w.datum = '2026-07-08'; verbandswoche(w, new Zufall(3));
    expect(w.verband!.angebote.length).toBeGreaterThan(0); expect(ansichten.karriere(w).verband!.angebote.length).toBe(w.verband!.angebote.length); const a = w.verband!.angebote[0]; uebernimmLand(w, a.id); expect(w.nationaltrainer!.land).toBe(a.land); expect(w.verband).toBeUndefined(); expect(ansichten.karriere(w).nation!.land).toBe(a.land); expect(ansichten.kopf(w).amt).toBe('Nationaltrainer');
  });
  it('legt das Amt nieder, wenn ein Verein übernommen wird', () => {
    const w = frei('sportdirektor'); nimm(w, 'NGA'); w.jobs = [{ id: 5, verein: 'v3', jahre: 2, gehalt: 1e6, frist: '2099-01-01' }]; nimmAn(w, 5);
    expect(w.nationaltrainer).toBeUndefined(); expect(w.verein).toBe('v3'); expect(w.laufbahn!.map(l => l.land ?? l.verein)).toEqual(['v0', 'NGA', 'v3']); expect(w.laufbahn![1].grund).toContain('Verein'); expect(ansichten.karriere(w).laufbahn[1].amtsname).toBe('Nationaltrainer');
  });
  it('benennt den Kader, spielt live, übersteht das Laden und schließt das Turnier ab', async () => {
    const speicher = ablage(), s = new Sitzung(speicher as any, () => 7); await s.neu({ platz: 'trainer-1', verein: 'v0', nutzer: 'Ich' }); const w = () => (s as any).w as Welt;
    await s.ruecktritt(); w().turniere = []; nimm(w(), 'USA'); w().datum = '2027-01-10'; w().spiele = w().spiele.filter(x => x.erg);
    let halt = 0; while (!eigenesTurnier(w()) && halt++ < 40) await s.weiter('spiel'); const t = eigenesTurnier(w())!; expect(t.id).toBe('gold2027'); expect(w().datum).toBe('2027-06-03');
    const d = await s.zeige('nationalteam'); expect(d!.darf).toBe(true); const raus = d!.kader.find(x => x.pos === 'ST')!;
    await expect(s.nominiere(raus.name, 'Gibt es nicht')).rejects.toThrow('nicht zur Auswahl'); const neu = w().nationen!.USA.extern.find(e => e.name !== raus.name && !d!.kader.some(k => k.name === e.name)); if (neu) { await s.nominiere(raus.name, neu.name); expect(t.kader.USA.some(x => x.name === neu.name)).toBe(true); }
    const a = await s.zeige('taktik'); expect(a.darf).toBe(true); expect(a.plaetze.every(p => p.spieler)).toBe(true); await s.taktik({ formation: '4-3-3', pressing: 1 }); expect(w().nationaltrainer!.taktik.formation).toBe('4-3-3'); await s.setzeEin({ ort: 'elf', nr: 9 }, a.bank.find(x => x.pos !== 'TW')!.id);
    while (!eigenesLaenderspiel(w())) await s.weiter('spiel'); expect(w().datum >= '2027-06-17').toBe(true); expect(() => tauscheNominierten(w(), raus.name, raus.name)).toThrow('steht schon fest'); expect((await s.zeige('kopf')).spielHeute).not.toBeNull();
    const b = await s.liveStart(); expect(b.darf).toBe(true); expect(b.teams[b.mein].name).toBe('Land USA'); await s.liveSchritt(40); const raus2 = b.teams[b.mein].elf[10].id, rein = b.teams[b.mein].bank.find(x => x.pos !== 'TW')!.id; await s.liveWechsel(raus2, rein);
    await s.lade('trainer-1'); const c = await s.liveStart(); expect(c.schritt).toBe(40); expect(c.teams[c.mein].elf.some(x => x.id === rein)).toBe(true); const szene = await s.liveSzene(3, c.anzahl); expect(szene.at(-1)!.schritt).toBeGreaterThan(40); expect(szene.at(-1)!.teams[c.mein].name).toBe('Land USA'); const id = await s.sofort(); expect((await s.zeige('bericht', id)).ereignisse.length).toBeGreaterThan(1); expect(w().nationaltrainer!.s + w().nationaltrainer!.u + w().nationaltrainer!.n).toBe(1);
    for (let i = 0; i < 60 && w().datum < '2027-07-15'; i++) if (eigenesLaenderspiel(w())) await s.sofort(); else await s.weiter('woche');
    const e = w().turniere!.find(x => x.id === 'gold2027')!; expect(e.phase).toBe('fertig'); expect(e.spiele.filter(x => x.h === 'USA' || x.a === 'USA').every(x => x.werte)).toBe(true); expect(w().post.some(p => /Unser Turnier ist zu Ende|Du gewinnst|trennt sich/.test(p.titel))).toBe(true);
  }, 30000);
  it('übernimmt den Ausgang eines gespielten Elfmeterschießens', () => {
    let gesehen = 0;
    for (let i = 0; i < 80 && gesehen < 4; i++) {
      const w = frei(), t = w.turniere![0], s = t.spiele.find(x => x.paar && !x.erg)!; s.id += `-${i}`; const klein = landeswelt(w, t, [s.h, s.a], s), p = neuePartie(klein, s); while (schritt(klein, p));
      werte(w, t, s, klein, p); const stand = elferstand(p); if (!stand) { expect(s.elfer).toBeUndefined(); continue; } gesehen++; expect(s.elfer).toEqual(stand); expect(s.verlaengert).toBe(true); expect(s.erg).toEqual(p.tore);
    }
    expect(gesehen).toBeGreaterThan(0);
  }, 30000);
  it('erwartet von Favoriten mehr als von Außenseitern', () => { const w = frei(), t = w.turniere![0]; expect(erwarteteRunden(w, t, 'ESP')).toBeGreaterThanOrEqual(3); expect(erwarteteRunden(w, t, 'HAI')).toBeLessThan(2); });
  it('lässt die Zeit auch ohne Turnier weiterlaufen', () => { const w = frei(); nimm(w, 'ISL' in w.nationen! ? 'ISL' : 'ROU'); for (let i = 0; i < 12; i++) weiter(w, 'woche'); expect(w.nationaltrainer).toBeDefined(); expect(w.verein).toBe(''); });
});
