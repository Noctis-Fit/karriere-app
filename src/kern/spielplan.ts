import { plusTage, wochentag } from './datum.ts';
import type { Zufall } from './zufall.ts';

/** Doppelrunde nach dem Kreisverfahren: jeder gegen jeden, einmal daheim und einmal auswärts. Bei ungerader Zahl hat je Spieltag ein Verein frei. */
export function paarungen(vereine: string[], z: Zufall): [string, string][][] {
  const v = [...vereine];
  for (let i = v.length - 1; i > 0; i--) { const j = z.zahl(0, i); [v[i], v[j]] = [v[j], v[i]]; }
  if (v.length % 2) v.push('');
  const n = v.length, fest = v[n - 1], kreis = v.slice(0, n - 1), hin: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const tag: [string, string][] = [r % 2 ? [fest, kreis[r]] : [kreis[r], fest]];
    for (let i = 1; i < n / 2; i++) {
      const a = kreis[(r + i) % (n - 1)], b = kreis[(r - i + n - 1) % (n - 1)];
      tag.push(i % 2 ? [b, a] : [a, b]);
    }
    hin.push(tag.filter(([h, a]) => h && a));
  }
  return [...hin, ...hin.map(t => t.map(([h, a]) => [a, h] as [string, string]))];
}

/** Winterpause von und bis (Monat und Tag). In kalten Ländern ruht der Ball länger, dafür wird bis Mitte Juni gespielt. */
export type Winter = [string, string];
/** Samstage ab `ab` (Monat und Tag, sonst Ende August) bis Ende Mai ohne Länderspiel- und Winterpause, bei Bedarf ergänzt um Mittwoche. */
export function spieltermine(saison: number, anzahl: number, ab = '08-22', winter: Winter = ['12-22', '01-08'], bis = '05-24'): string[] {
  let d = `${saison}-${ab}`; while (wochentag(d) !== 6) d = plusTage(d, 1);
  const ende = `${saison + 1}-${bis}`, frei: [string, string][] = [
    [`${saison}-09-03`, `${saison}-09-09`], [`${saison}-10-07`, `${saison}-10-13`], [`${saison}-11-11`, `${saison}-11-17`],
    [`${saison}-${winter[0]}`, `${saison + 1}-${winter[1]}`], [`${saison + 1}-03-23`, `${saison + 1}-03-29`]];
  const pause = (x: string) => frei.some(([a, b]) => x >= a && x <= b);
  const samstage: string[] = [], mittwoche: string[] = [];
  for (; d <= ende; d = plusTage(d, 7)) { if (!pause(d)) samstage.push(d); const m = plusTage(d, 4); if (!pause(m) && m < plusTage(ende, -30)) mittwoche.push(m); }
  // Kleine Ligen verteilen ihre Spieltage über die ganze Saison, statt schon im März fertig zu sein.
  if (anzahl <= samstage.length) return Array.from({ length: anzahl }, (_, i) => samstage[anzahl === 1 ? 0 : Math.round(i * (samstage.length - 1) / (anzahl - 1))]);
  const fehlt = anzahl - samstage.length;
  if (fehlt > mittwoche.length) throw new Error('Zu viele Spieltage für eine Saison');
  const extra = Array.from({ length: fehlt }, (_, i) => mittwoche[Math.floor((i + 0.5) * mittwoche.length / fehlt)]);
  return [...samstage, ...extra].sort();
}
