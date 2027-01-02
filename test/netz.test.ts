import { expect, test, vi } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { kader } from '../src/kern/aufstellung.ts';
import { plusTage } from '../src/kern/datum.ts';
import { ergaenzeMedien, medientag, postsperre } from '../src/kern/medien.ts';
import { handle, netztag, netzwoche, type NeuerBeitrag } from '../src/kern/netz.ts';
import { konto, lege, NETZNAMEN, netzVon } from '../src/kern/netzbasis.ts';
import { ALLTAG, FOTOTEXTE, FILMTEXTE } from '../src/kern/netztexte.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import type { Beitrag, Welt } from '../src/kern/typen.ts';
import { wuerfel } from '../src/kern/medien.ts';
import { testwelt } from './hilfe.ts';

vi.setConfig({ testTimeout: 60000 });
const spiele = (w: Welt, n: number) => { while (n--) { weiter(w, 'spiel'); if (eigenesSpielHeute(w)) spieleDesTages(w); } };
const n = (w: Welt) => w.medien!.netz!, morgen = (w: Welt) => { w.datum = plusTage(w.datum, 1); medientag(w); netztag(w); };
const poste = (w: Welt, b: Partial<NeuerBeitrag> = {}) => { handle(w, { art: 'poste', b: { netz: 'linsensalat', form: 'foto', thema: 'fans', ton: 'sachlich', motive: ['kurve'], ...b } }); return w.medien!.beitraege.find(x => x.art === 'ich')!; };
const fremder = (w: Welt) => kader(w, 'v3')[4];
const spielerpost = (w: Welt, id: string, text = 'Hallo'): Beitrag => lege(w, wuerfel(w, text), { netz: 'linsensalat', name: w.spieler[id].name, art: 'spieler', spieler: id, verein: w.spieler[id].verein!, text, motive: ['portrait'], laune: 'gut', likes: 100 });

test('eine Saison füllt alle drei Netzwerke, Texte sind vollständig, gleicher Startwert ergibt dasselbe', () => {
  const lauf = () => { const w = testwelt('sportdirektor', 3), alle = new Map<number, string>(); for (let i = 0; i < 44; i++) { weiter(w, 'woche'); if (eigenesSpielHeute(w)) spieleDesTages(w); for (const b of w.medien!.beitraege) alle.set(b.id, `${netzVon(b)}|${b.form ?? 'text'}|${b.name}: ${b.text} ${b.kommentare.map(k => k.text).join(' ')}`); } return { w, alle: [...alle.values()] }; };
  const a = lauf(); for (const x of NETZNAMEN) { expect(a.alle.filter(t => t.startsWith(x)).length, x).toBeGreaterThan(30); expect(() => JSON.stringify(ansichten.netz(a.w, x))).not.toThrow(); expect(ansichten.netz(a.w, x).trends.length).toBeGreaterThan(0); }
  expect(a.alle.some(t => t.includes('|story|')) && a.alle.some(t => t.includes('|karussell|'))).toBe(true); expect(a.alle.filter(t => /[{}]|undefined|null|NaN/.test(t))).toEqual([]);
  expect(a.w.medien!.beitraege.filter(b => netzVon(b) === 'linsensalat').length).toBeLessThanOrEqual(90); expect(a.w.medien!.beitraege.filter(b => netzVon(b) === 'zappelfilm').length).toBeLessThanOrEqual(50); expect(lauf().alle).toEqual(a.alle);
});
test('je Netzwerk ein eigener Beitrag am Tag, passende Formate, Reichweite wächst', () => {
  const w = testwelt(), vorher = n(w).ich.linsensalat, b = poste(w); expect(b).toMatchObject({ netz: 'linsensalat', form: 'foto', motive: ['kurve'] }); expect(n(w).ich.linsensalat).toBeGreaterThan(vorher); expect(() => poste(w)).toThrow('Heute hast du schon'); expect(postsperre(w, 'zappelfilm')).toBeNull();
  const v = poste(w, { netz: 'zappelfilm', form: 'video', motive: ['trick'], klang: 2 }); expect(v).toMatchObject({ netz: 'zappelfilm', klang: 2 }); expect(() => poste(w, { netz: 'meckerecke', form: 'story' })).toThrow('Format'); expect(() => poste(w, { netz: 'meckerecke', form: 'text', text: 'x'.repeat(281) })).toThrow('280');
  const heute = ansichten.netz(w, 'linsensalat').folgeIch.find(x => x.id === b.id)!.likes; w.datum = plusTage(w.datum, 5); expect(ansichten.netz(w, 'linsensalat').folgeIch.find(x => x.id === b.id)!.likes).toBeGreaterThan(heute * 1.5);
  w.datum = plusTage(w.datum, 1); expect(() => poste(w, { form: 'karussell', motive: ['kurve'] })).toThrow('mindestens zwei'); expect(() => poste(w, { motive: ['pokal'] })).toThrow('Bild'); expect(() => poste(w, { foto: 'javascript:alert(1)' })).toThrow('Foto');
});
test('eigene Fotos werden begrenzt gespeichert, der Beitrag bleibt', () => {
  const w = testwelt(); for (let i = 0; i < 12; i++) { poste(w, { foto: 'data:image/jpeg;base64,AAAA', motive: [] }); w.datum = plusTage(w.datum, 1); }
  const l = w.medien!.beitraege.filter(b => b.art === 'ich'); expect(l.length).toBe(12); expect(l.filter(b => b.foto).length).toBe(10); expect(l.every(b => b.motive?.length)).toBe(true);
});
test('Gefällt mir, Merken, Teilen, Folgen, Stummschalten und Anheften', () => {
  const w = testwelt(), b = w.medien!.beitraege.find(x => x.netz === 'linsensalat' && x.art !== 'ich' && x.form !== 'story')!, z = () => ansichten.netz(w, 'linsensalat').fuerDich.find(x => x.id === b.id);
  const vor = z()!; handle(w, { art: 'mag', id: b.id }); expect(z()).toMatchObject({ mag: true, likes: vor.likes + 1 }); handle(w, { art: 'mag', id: b.id }); expect(z()!.mag).toBe(false); handle(w, { art: 'merke', id: b.id }); handle(w, { art: 'teile', id: b.id });
  const p = ansichten.netzprofil(w, 'linsensalat', 'ich'); expect(p.gemerkt.map(x => x.id)).toEqual([b.id]); expect(p.geteilt.map(x => x.id)).toEqual([b.id]); handle(w, { art: 'folge', netz: 'linsensalat', konto: 's/' + fremder(w).id }); expect(ansichten.netzprofil(w, 'linsensalat', 's/' + fremder(w).id).folge).toBe(true); expect(ansichten.netzprofil(w, 'zappelfilm', 's/' + fremder(w).id).folge).toBe(false);
  handle(w, { art: 'stumm', konto: vor.konto.id }); expect(z()).toBeUndefined(); const m = poste(w); handle(w, { art: 'hefte', id: m.id }); expect(ansichten.netzprofil(w, 'linsensalat', 'ich').beitraege[0]).toMatchObject({ id: m.id, angeheftet: true }); expect(() => handle(w, { art: 'teile', id: m.id })).toThrow('Eigene'); expect(() => handle(w, { art: 'hefte', id: b.id })).toThrow('nicht dein');
});
test('Kommentare: Antwort steht unter dem Kommentar, Spieler reagieren, Wirkung nutzt sich ab', () => {
  const w = testwelt(), s = kader(w, w.verein)[4], b = spielerpost(w, s.id); s.zufrieden = 60; expect(handle(w, { art: 'kommentiere', id: b.id, wie: 'lob' })).toContain('freut sich'); expect(s.zufrieden).toBe(62); expect(b.kommentare.at(-2)!.art).toBe('ich'); expect(b.kommentare.at(-1)).toMatchObject({ art: 'spieler', auf: 'Ich' });
  handle(w, { art: 'kommentiere', id: b.id, wie: 'lob' }); expect(s.zufrieden).toBe(62); const erster = b.kommentare[0]; handle(w, { art: 'kommentiere', id: b.id, wie: 'dank', auf: 0, text: 'Mein Text' }); expect(b.kommentare[1]).toMatchObject({ art: 'ich', text: 'Mein Text', auf: erster.name }); expect(() => handle(w, { art: 'kommentiere', id: b.id, wie: 'lob' })).toThrow('Drei Kommentare');
});
test('Umfragen folgen der Lage, die Stimmen ergeben 100 Prozent, abstimmen geht einmal', () => {
  const w = testwelt(); spiele(w, 4); const beste = kader(w, w.verein).sort((a, b) => b.form - a.form)[0]; beste.form = 10; for (const art of ['spieler', 'position', 'ziel'] as const) { const b = poste(w, { netz: 'meckerecke', form: 'text', thema: 'frei', umfrage: { art } }); expect(b.umfrage!.stimmen.reduce((a, x) => a + x, 0)).toBe(100); if (art === 'spieler') expect(b.umfrage!.optionen[0]).toBe(beste.name); morgen(w); }
  const b = poste(w, { netz: 'meckerecke', form: 'text', thema: 'frei', umfrage: { frage: 'Heimtrikot?', optionen: ['Rot', 'Blau', ' '] } }); expect(b.umfrage!.optionen).toEqual(['Rot', 'Blau']); handle(w, { art: 'stimme', id: b.id, nr: 1 }); expect(() => handle(w, { art: 'stimme', id: b.id, nr: 0 })).toThrow('schon'); morgen(w); expect(() => poste(w, { netz: 'meckerecke', form: 'text', thema: 'frei', umfrage: { optionen: ['Eins'] } })).toThrow('zwei bis vier');
});
test('ein fehlerhafter Beitrag verbraucht weder den Tag noch hat er eine Wirkung', () => {
  const w = testwelt(), st = w.medien!.stimmung, zahl = w.medien!.beitraege.length; expect(() => poste(w, { umfrage: { optionen: ['Eins'] } })).toThrow(); expect(() => poste(w, { zitat: 99999 })).toThrow('gelöscht'); expect(postsperre(w, 'linsensalat')).toBeNull(); expect(w.medien!.stimmung).toBe(st); expect(w.medien!.beitraege.length).toBe(zahl);
});
test('bearbeiten nur kurz, gelöschte Provokationen fallen auf', () => {
  const w = testwelt(), b = poste(w, { ton: 'provokant' }), glaube = w.medien!.glaube; handle(w, { art: 'bearbeite', id: b.id, text: 'Neu #Test' }); expect(b).toMatchObject({ text: 'Neu #Test', bearbeitet: true }); expect(b.tags).toContain('#Test'); expect(handle(w, { art: 'loesche', id: b.id })).toContain('Bildschirmfotos'); expect(w.medien!.glaube).toBeLessThan(glaube); expect(w.medien!.beitraege).not.toContain(b);
  morgen(w); const c = poste(w); w.datum = plusTage(w.datum, 3); expect(() => handle(w, { art: 'bearbeite', id: c.id, text: 'x' })).toThrow('nächsten Tag'); expect(handle(w, { art: 'loesche', id: c.id })).toBe('Beitrag gelöscht.');
});
test('Zitat und Duett behalten einen Auszug, auch wenn das Original verschwindet', () => {
  const w = testwelt(), o = w.medien!.beitraege.find(b => b.netz === 'zappelfilm')!, b = poste(w, { netz: 'zappelfilm', form: 'video', motive: ['tanz'], zitat: o.id, duett: true }); expect(b).toMatchObject({ duett: true, zitat: { id: o.id, text: o.text } }); w.medien!.beitraege = w.medien!.beitraege.filter(x => x !== o); expect(ansichten.netz(w, 'zappelfilm').folgeIch[0].zitat!.text).toBe(o.text);
});
test('Storys verschwinden nach einem Tag, Highlights bleiben', () => {
  const w = testwelt(), b = poste(w, { form: 'story' }); expect(ansichten.netz(w, 'linsensalat').storys[0].konto.id).toBe('ich'); handle(w, { art: 'highlight', id: b.id }); for (let i = 0; i < 20; i++) morgen(w); expect(ansichten.netz(w, 'linsensalat').storys.some(s => s.konto.id === 'ich')).toBe(false); expect(ansichten.netzprofil(w, 'linsensalat', 'ich').highlights.map(x => x.id)).toEqual([b.id]);
});
test('Direktnachrichten: Antwort am nächsten Tag, sie verrät die Lage des Spielers', () => {
  const w = testwelt(), s = fremder(w), t = 's/' + s.id; s.zufrieden = 30; handle(w, { art: 'schreibe', netz: 'linsensalat', konto: t, absicht: 'interesse' }); expect(() => handle(w, { art: 'schreibe', netz: 'linsensalat', konto: t, absicht: 'interesse' })).toThrow('Warte'); s.vertragBis = '2030-06-30'; morgen(w);
  const c = ansichten.netzpost(w, 'linsensalat').chats.find(c => c.id === t)!; expect(c.neu).toBe(true); expect(c.zeilen.at(-1)!.text).toMatch(/Verein/); expect(() => handle(w, { art: 'schreibe', netz: 'linsensalat', konto: t, absicht: 'mut' })).toThrow('passt hier nicht'); handle(w, { art: 'gelesen', netz: 'linsensalat', chat: t }); expect(ansichten.netz(w, 'linsensalat').neueChats).toBe(0);
  const e = kader(w, w.verein)[3]; e.zufrieden = 50; handle(w, { art: 'schreibe', netz: 'zappelfilm', konto: 's/' + e.id, absicht: 'lob' }); morgen(w); expect(e.zufrieden).toBe(52.5);
});
test('Livestream einmal pro Woche, Werbung bringt dem Verein Geld', () => {
  const w = testwelt(), v = w.vereine[w.verein], konto = v.konto; expect(() => handle(w, { art: 'live', antworten: [0] })).toThrow('alle Fragen'); expect(handle(w, { art: 'live', antworten: [0, 0, 0, 0] })).toBeTruthy(); expect(() => handle(w, { art: 'live', antworten: [0, 0, 0, 0] })).toThrow('einmal pro Woche');
  n(w).koop = { netz: 'linsensalat', firma: 'Nordkante', ware: 'Regenjacken', text: 'Anzeige: Test', summe: 5000, frist: plusTage(w.datum, 3) }; handle(w, { art: 'koop', ja: true }); expect(v.konto).toBe(konto + 5000); expect(w.medien!.beitraege[0].werbung).toBe('Nordkante'); expect(() => handle(w, { art: 'koop', ja: true })).toThrow('nicht mehr');
});
test('ein „Gefällt mir“ für fremde Spieler kann Gerüchte auslösen, aber höchstens einmal im Monat', () => {
  const w = testwelt(), s = fremder(w); let treffer = 0; for (let i = 0; i < 40; i++) if (handle(w, { art: 'mag', id: spielerpost(w, s.id, `Text ${i}`).id })) treffer++; expect(treffer).toBe(1); expect(w.medien!.beitraege.some(b => b.text.includes('gefällt ein Beitrag'))).toBe(true);
});
test('ältere Spielstände, Vereinswechsel und Zeit ohne Verein', () => {
  const w = testwelt(); delete w.medien!.netz; w.medien!.beitraege = w.medien!.beitraege.filter(b => !b.netz); ergaenzeMedien(w); expect(ansichten.netz(w, 'zappelfilm').fuerDich.length).toBeGreaterThan(2); const ich = n(w).ich.linsensalat;
  w.verein = 'v4'; ergaenzeMedien(w); expect(n(w).vereinId).toBe('v4'); expect(n(w).ich.linsensalat).toBe(ich); w.verein = ''; w.letzteLiga = 'de1'; weiter(w, 'woche'); netzwoche(w); for (const x of NETZNAMEN) expect(ansichten.netz(w, x).dabei).toBe(false); expect(() => poste(w)).toThrow('Ohne Verein'); expect(ansichten.livestream(w).bereit).toBe(false);
});
test('gelöschte Spieler hinterlassen keine Fehler, Suche findet Konten und Schlagwörter', () => {
  const w = testwelt(), s = kader(w, w.verein)[2], b = spielerpost(w, s.id, 'Abschied'); handle(w, { art: 'schreibe', netz: 'linsensalat', konto: 's/' + s.id, absicht: 'lob' }); delete w.spieler[s.id]; expect(konto(w, 's/' + s.id)).toBeNull(); expect(ansichten.netz(w, 'linsensalat').fuerDich.find(x => x.id === b.id)!.konto.name).toBe('Gelöschtes Konto'); morgen(w); expect(ansichten.netzpost(w, 'linsensalat').chats.length).toBe(1);
  expect(ansichten.netzsuche(w, 'linsensalat', 'Verein 3').konten[0].name).toBe('Verein 3'); expect(ansichten.netzsuche(w, 'linsensalat', '#Verein0').beitraege.length).toBeGreaterThan(0);
});
test('Texte nutzen nur bekannte Platzhalter', () => { for (const t of [...Object.values(FOTOTEXTE), ...Object.values(FILMTEXTE)].flat()) expect(t.replace(/\{[svt]\}/g, '')).not.toMatch(/[{}]/); for (const a of ALLTAG) expect(a.netz === 'meckerecke' || !!a.motiv).toBe(true); });
