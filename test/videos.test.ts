import 'fake-indexeddb/auto';
import { beforeEach, expect, test, vi } from 'vitest';
import { handle } from '../src/kern/netz.ts';
import { netzansichten } from '../src/netzansichten.ts';
import { entferneVideo, legeVideo, loescheVideos, MAX_BYTES, MAX_JE_KARRIERE, raeumeVideos, videodatei, videoinfo } from '../src/speicher/videos.ts';
import { testwelt } from './hilfe.ts';

const datei = (n = 1000) => new Blob([new Uint8Array(n)], { type: 'video/mp4' }), info = { bild: 'data:image/jpeg;base64,AA', quer: false };
let platz = '', nr = 0; beforeEach(() => { platz = `trainer-${++nr}`; });
test('ein Video liegt getrennt ab, kommt zurück und lässt sich entfernen', async () => {
  const id = await legeVideo(platz, datei(1234), info); expect(await videoinfo(id)).toMatchObject({ platz, groesse: 1234, ...info }); expect(await videodatei(id)).toBeTruthy(); await entferneVideo(id); expect(await videoinfo(id)).toBeNull(); expect(await videodatei(id)).toBeNull();
});
test('zu große Dateien und ein volles Gerät werden abgelehnt, Spielstände behalten ihren Platz', async () => {
  await expect(legeVideo(platz, { size: MAX_BYTES + 1 } as Blob, info)).rejects.toThrow('zu groß');
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ quota: 300e6, usage: 150e6 }) } }); await expect(legeVideo(platz, datei(), info)).rejects.toThrow('zu wenig Platz'); vi.unstubAllGlobals();
});
test('nur die neuesten Videos behalten ihre Datei, ältere ihr Standbild', async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); const ids: string[] = []; for (let i = 0; i < MAX_JE_KARRIERE + 2; i++) { vi.setSystemTime(1e12 + i * 1000); ids.push(await legeVideo(platz, datei(), info)); } vi.useRealTimers();
  expect(await videodatei(ids[0])).toBeNull(); expect(await videoinfo(ids[0])).toMatchObject({ groesse: 0, bild: info.bild }); expect(await videodatei(ids[2])).toBeTruthy(); expect(await videodatei(ids.at(-1)!)).toBeTruthy();
});
test('Aufräumen trifft nur verwaiste Videos dieser Karriere, frische bleiben', async () => {
  const a = await legeVideo(platz, datei(), info), b = await legeVideo(platz, datei(), info), c = await legeVideo('anderer', datei(), info); await raeumeVideos(platz, [a]); expect(await videoinfo(b)).toBeTruthy(); await raeumeVideos(platz, [a], Date.now() + 3600_000); expect(await videoinfo(b)).toBeNull(); expect(await videoinfo(a)).toBeTruthy(); await loescheVideos(platz); expect(await videoinfo(a)).toBeNull(); expect(await videoinfo(c)).toBeTruthy();
});
test('ein Beitrag merkt sich nur die Nummer und den Ausschnitt', () => {
  const video = { id: 'vabc123-xyz', von: 3, dauer: 20 };
  for (const [netz, form] of [['zappelfilm', 'video'], ['linsensalat', 'foto'], ['linsensalat', 'story'], ['meckerecke', 'foto']] as const) { const w = testwelt(); handle(w, { art: 'poste', b: { netz, form, thema: 'frei', ton: 'sachlich', text: 'Hallo', video } }); const b = w.medien!.beitraege.find(b => b.art === 'ich')!; expect(b.video).toEqual(video); expect(b.klang).toBeUndefined(); expect(JSON.stringify(b).length).toBeLessThan(2500); expect(netzansichten.netzprofil(w, netz, 'ich')[form === 'story' ? 'archiv' : 'beitraege'][0].video).toEqual(video); }
  const nein = (o: object) => expect(() => handle(testwelt(), { art: 'poste', b: { netz: 'zappelfilm', form: 'video', thema: 'frei', ton: 'sachlich', text: 'x', video, ...o } })).toThrow('Dieses Video'); nein({ video: { ...video, dauer: 61 } }); nein({ video: { ...video, id: '../x' } }); nein({ video: { ...video, von: NaN } }); nein({ netz: 'linsensalat', form: 'karussell', motive: ['jubel', 'training'] });
});
