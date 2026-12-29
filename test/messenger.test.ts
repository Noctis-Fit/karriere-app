import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { alter, plusTage } from '../src/kern/datum.ts';
import { ergaenzeMessenger, FERN, kontakte, messenger, messengertag, messengerwoche, NAH, personen, schreibeDir } from '../src/kern/messenger.ts';
import { ANLAESSE } from '../src/kern/messengertexte.ts';
import { beantwortePost, spielerwoche } from '../src/kern/post.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Welt } from '../src/kern/typen.ts';
import { Zufall } from '../src/kern/zufall.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 90000 });
const wochen = (w: Welt, n: number, je?: () => void) => { while (n--) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); je?.(); } };
const morgen = (w: Welt) => { w.datum = plusTage(w.datum, 1); messengertag(w); };
/** Ein erwachsener Spieler, zu dem das Verhältnis gut ist */
const freund = (w: Welt) => { const s = kader(w, w.verein).find(s => alter(s.geb, w.datum) >= 22)!; w.messenger!.naehe[`s/${s.id}`] = 80; return s; };

test('neue Karriere: jemand begrüßt den Nutzer, sonst steht noch niemand nahe', () => {
  const w = testwelt(), d = ansichten.messenger(w); expect(d.chats.length).toBe(1); expect(d.chats[0].neu).toBe(true); expect(kontakte(w).length).toBe(1); expect(ansichten.kopf(w).chats).toBe(1);
  const c = ansichten.messengerchat(w, d.chats[0].id)!; expect(c.schnell.length).toBe(2); messenger(w, { art: 'antworte', id: c.id, nr: 0 }); expect(() => messenger(w, { art: 'antworte', id: c.id, nr: 0 })).toThrow('nicht mehr'); expect(ansichten.messengerchat(w, c.id)!.wartet).toBe(true);
  morgen(w); expect(ansichten.messengerchat(w, c.id)!.zeilen.at(-1)).toMatchObject({ ich: false, text: 'Gern. Auf gute Zusammenarbeit!' });
});
test('eine Saison in beiden Modi: genug, aber nicht zu viele Nachrichten, vollständige Texte, gleiches Ergebnis bei gleichem Start', () => {
  for (const modus of ['trainer', 'sportdirektor'] as const) {
    const lauf = () => { const w = testwelt(modus, 3), alle = new Set<string>(); let nah = 0; wochen(w, 44, () => { nah = Math.max(nah, kontakte(w).length); for (const c of w.messenger!.chats) { for (const z of c.zeilen) if (!z.ich) alle.add(`${z.datum}|${c.id}|${z.text}`); if (c.neu) { const k = ansichten.messengerchat(w, c.id)!; if (k.schnell.length && k.erreichbar) messenger(w, { art: 'antworte', id: c.id, nr: 0 }); else messenger(w, { art: 'gelesen', id: c.id }); } } }); return { w, nah, alle: [...alle] }; };
    const a = lauf(); expect(a.alle.length, modus).toBeGreaterThan(35); expect(a.alle.length, modus).toBeLessThan(200); expect(a.nah).toBeGreaterThan(4); expect(a.nah).toBeLessThan(26);
    expect(a.alle.filter(t => /[{}]|undefined|null|NaN/.test(t))).toEqual([]); expect(lauf().alle).toEqual(a.alle); for (const c of a.w.messenger!.chats) expect(() => ansichten.messengerchat(a.w, c.id)).not.toThrow();
  }
});
test('Minderjährige sind weder Kontakt noch Thema', () => {
  const w = testwelt(), k = kader(w, w.verein); for (const s of k) { s.geb = `${+w.datum.slice(0, 4) - 17}-12-31`; s.zufrieden = 20; w.messenger!.naehe[`s/${s.id}`] = 95; }
  expect(personen(w).some(p => p.spieler)).toBe(false); const c = w.messenger!.chats[0]; w.messenger!.naehe[c.id] = 95; for (let i = 0; i < 80; i++) { morgen(w); w.messenger!.naehe[c.id] = 95; delete c.neu; }
  const texte = w.messenger!.chats.flatMap(c => c.zeilen.map(z => z.text)).join(' '); expect(k.some(s => texte.includes(s.name))).toBe(false); expect(schreibeDir(w, `s/${k[0].id}`, 'x')).toBe(false);
});
test('fragen: die Auskunft stimmt, Lob wirkt nur alle zwei Wochen', () => {
  const w = testwelt(), s = freund(w), id = `s/${s.id}`, traurig = kader(w, w.verein).find(x => x !== s && alter(x.geb, w.datum) > 22)!; s.zufrieden = 60; traurig.zufrieden = 5;
  messenger(w, { art: 'schreibe', id, frage: 'stimmung', text: 'Eigener Text' }); expect(() => messenger(w, { art: 'schreibe', id, frage: 'lob' })).toThrow('Warte'); morgen(w); const z = () => ansichten.messengerchat(w, id)!.zeilen; expect(z().at(-2)).toMatchObject({ ich: true, text: 'Eigener Text', gelesen: true }); expect(z().some(x => x.text.includes(traurig.name))).toBe(true);
  messenger(w, { art: 'schreibe', id, frage: 'lob' }); morgen(w); const danach = s.zufrieden; expect(danach).toBe(62); delete w.messenger!.chats[0].anlass; messenger(w, { art: 'schreibe', id, frage: 'lob' }); morgen(w); expect(s.zufrieden).toBe(danach); expect(() => messenger(w, { art: 'schreibe', id, frage: 'rueckhalt' })).toThrow('passt hier nicht');
});
test('Anliegen eines vertrauten Spielers kommen in den Messenger statt in die Mail, Antworten wirken gleich', () => {
  const w = testwelt(), s = freund(w); wochen(w, 0); w.messenger!.naehe[`s/${s.id}`] = 90; s.form = 9; s.stat.sp = 8; w.datum = '2026-10-05';
  for (let i = 0; i < 60 && !w.post.some(p => p.spieler === s.id); i++) spielerwoche(w, new Zufall(i)); const p = w.post.find(p => p.spieler === s.id)!; expect(p.chat).toBe(true); expect(ansichten.post(w).some(x => x.id === p.id)).toBe(false); expect(w.messenger!.chats[0]).toMatchObject({ id: `s/${s.id}`, neu: true });
  p.antworten = [{ text: 'Du bekommst deine Einsätze.', art: 'versprechen' }, { text: 'Nein.', art: 'hart' }]; w.messenger!.chats[0].zeilen.at(-1)!.post = p.id; expect(ansichten.messengerchat(w, `s/${s.id}`)!.post!.antworten.length).toBe(2);
  expect(beantwortePost(w, p.id, 0)).toContain('drei Einsätze'); expect(s.versprochen).toBeTruthy(); const c = ansichten.messengerchat(w, `s/${s.id}`)!; expect(c.post).toBeNull(); expect(c.zeilen.at(-1)).toMatchObject({ ich: true, text: 'Du bekommst deine Einsätze.' }); expect(c.hinweis).toContain('drei Einsätze'); expect(w.messenger!.naehe[`s/${s.id}`]).toBe(94);
});
test('wer den Verein verlässt, bleibt bei gutem Verhältnis in Verbindung, sonst nicht', () => {
  const w = testwelt(), s = freund(w), t = kader(w, w.verein).find(x => x !== s && alter(x.geb, w.datum) >= 22)!; w.messenger!.naehe[`s/${t.id}`] = 40; s.verein = t.verein = 'v3'; schreibeDir(w, `s/${s.id}`, 'Mach es gut!'); messengerwoche(w);
  expect(kontakte(w).find(k => k.spieler === s)?.ex).toBe(true); expect(kontakte(w).some(k => k.spieler === t)).toBe(false); for (let i = 0; i < 120; i++) messengerwoche(w); expect(w.messenger!.naehe[`s/${s.id}`]).toBeUndefined(); expect(ansichten.messengerchat(w, `s/${s.id}`)).toMatchObject({ erreichbar: false }); expect(FERN).toBeLessThan(NAH);
});
test('ältere Spielstände ohne Messenger und Karrieren ohne Verein', () => {
  const w = testwelt(); wochen(w, 14); delete w.messenger; ergaenzeMessenger(w); expect(w.messenger!.verein).toBe(w.verein); expect(kontakte(w).length).toBeGreaterThan(2); expect(ansichten.messenger(w).personen.length).toBeGreaterThan(10);
  const s = freund(w); w.verein = ''; morgen(w); messengerwoche(w); expect(kontakte(w).map(k => k.spieler)).toContain(s); expect(kontakte(w).every(k => k.ex)).toBe(true); expect(() => ansichten.messenger(w)).not.toThrow();
});
test('jeder Anlass hat Texte und mindestens eine Antwort', () => { for (const [n, a] of Object.entries(ANLAESSE)) { expect(a.texte.length, n).toBeGreaterThan(0); expect(a.antworten.length, n).toBeGreaterThan(0); } });
