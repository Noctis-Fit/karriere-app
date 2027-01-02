import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader, mitKaderspeicher } from '../src/kern/aufstellung.ts';
import { alter, plusTage } from '../src/kern/datum.ts';
import { kontakte, messenger, messengertag, personen } from '../src/kern/messenger.ts';
import { ANLAESSE } from '../src/kern/messengertexte.ts';
import { berechneKomplett } from '../src/kern/spiel.ts';
import { prognose } from '../src/kern/spielerkarriere.ts';
import { spieleAm } from '../src/kern/spielbuch.ts';
import { eigenesSpielHeute, spieleDesTages, uebernimm, vorDemSpiel, weiter } from '../src/kern/tag.ts';
import type { Welt } from '../src/kern/typen.ts';
import { neueWelt } from '../src/kern/welt.ts';
import { testdaten } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const ich = { art: 'neu', name: 'Max Muster', pos: 'ST', nat: 'GER', alter: 22, cm: 184, talent: 'ausnahme' } as const;
const neu = (vereint = false, saat = 3) => neueWelt(testdaten(), { id: 't', name: 'T', nutzer: 'Ich', verein: 'v5', saat, ich, ...(vereint ? { modus: 'sportdirektor', vereint } : { modus: 'trainer', amt: 'spieler' }) });
const tag = (w: Welt) => mitKaderspeicher(() => { const m = eigenesSpielHeute(w); if (m) { vorDemSpiel(w, m); uebernimm(w, m, berechneKomplett(w, m)); spieleDesTages(w); } weiter(w, 'tag'); });
const trainer = (w: Welt) => personen(w).find(k => k.id.startsWith('t/'))!;
const texte = (l: (keyof typeof ANLAESSE)[]) => l.flatMap(a => ANLAESSE[a].texte as string[]).map(t => new RegExp(`^${t.replace(/[.?!]/g, '\\$&').replace(/\{\w+\}/g, '.+')}$`));

test('Mitspieler und Trainer sind Kontakte, der eigene Spieler nie', () => {
  for (const v of [false, true]) { const w = neu(v), l = personen(w); expect(l.some(k => k.id === `s/${w.ich!.id}`)).toBe(false); expect(l.filter(k => k.spieler).length).toBeGreaterThan(10); expect(l.find(k => k.spieler)!.was).toMatch(v ? /^Spieler/ : /^Mitspieler/); expect(l.some(k => k.id.startsWith('t/'))).toBe(!v); }
  const w = neu(); w.ich!.trainer = 55; expect(trainer(w)).toMatchObject({ naehe: 55, was: 'Dein Trainer' }); expect(kontakte(w).some(k => k.id.startsWith('t/'))).toBe(true); w.ich!.trainer = 20; expect(kontakte(w).some(k => k.id.startsWith('t/'))).toBe(false);
});
test('Der Trainer sagt, wie er den Spieler sieht, Antworten wirken auf sein Vertrauen', () => {
  const w = neu(), id = trainer(w).id; w.ich!.trainer = 80; expect(ansichten.messengerchat(w, id)!.fragen.map(f => f.id)).toEqual(['trainersicht', 'stimmung']); messenger(w, { art: 'schreibe', id, frage: 'trainersicht' }); w.datum = plusTage(w.datum, 1); messengertag(w); expect(ansichten.messengerchat(w, id)!.zeilen.at(-1)!.text).toContain('Ich halte viel von dir');
  const c = w.messenger!.chats.find(c => c.id === id)!; c.anlass = 'trainerelf'; const vor = w.ich!.trainer; messenger(w, { art: 'antworte', id, nr: 1 }); expect(w.ich!.trainer).toBeLessThan(vor);
  const s = kader(w, 'v5').find(s => s.id !== w.ich!.id && alter(s.geb, w.datum) > 22)!; w.messenger!.naehe[`s/${s.id}`] = 80; const f = ansichten.messengerchat(w, `s/${s.id}`)!.fragen; expect(f.find(x => x.id === 'lob')!.text).toContain('Mit dir spiele ich gern'); expect(f.some(x => x.id === 'rueckhalt')).toBe(false);
});
test('Eine Saison als Fußballer: Nachrichten passen zur Rolle, Zusagen zur Startelf stimmen', () => {
  const w = neu(false, 5), alle = new Set<string>(), chef = texte(['tor', 'sieg', 'niederlage', 'vorspiel', 'verletzt', 'zurueck', 'geburtstag', 'angebot', 'tipp', 'form', 'alltag', 'bitte', 'exrueck', 'gutelage', 'schlechtelage', 'arztgut', 'formtipp', 'luecke']); let zusagen = 0;
  while (w.datum < '2027-06-25') {
    tag(w); for (const c of w.messenger!.chats) { for (const z of c.zeilen) if (!z.ich) alle.add(`${z.datum}|${c.id}|${z.text}`); if (c.neu && c.anlass === 'trainerelf' && c.zeilen.at(-1)!.datum === w.datum) { zusagen++; const m = spieleAm(w, plusTage(w.datum, 1)).find(s => s.h === w.verein || s.a === w.verein)!; expect(prognose(w, m)).toBe('startelf'); }
      if (c.neu) { const k = ansichten.messengerchat(w, c.id)!; messenger(w, k.schnell.length && k.erreichbar ? { art: 'antworte', id: c.id, nr: 0 } : { art: 'gelesen', id: c.id }); } }
  }
  const l = [...alle].map(x => x.split('|')); expect(zusagen).toBeGreaterThan(0);
  expect(l.length).toBeGreaterThan(30); expect(l.length).toBeLessThan(200); expect(l.filter(x => /[{}]|undefined|null|NaN/.test(x[2]))).toEqual([]); expect(l.filter(x => chef.some(r => r.test(x[2])))).toEqual([]); expect(l.some(x => x[1].startsWith('t/'))).toBe(true); expect(l.some(x => x[1].startsWith('s/'))).toBe(true); expect(l.some(x => x[1] === `s/${w.ich?.id}`)).toBe(false);
});
