import { describe, expect, it } from 'vitest';
import { macheUebersetzer } from '../src/sprache/uebersetzer.ts';
import { uebersetzeProps } from '../src/sprache/jsx.ts';
import { setzeSprache, SPRACHEN, ue } from '../src/sprache/index.ts';
import en from '../src/sprache/texte/en.json';
import es from '../src/sprache/texte/es.json';
import fr from '../src/sprache/texte/fr.json';
import it_ from '../src/sprache/texte/it.json';

const ALLE: Record<string, Record<string, string>> = { en, es, fr, it: it_ };
const platz = (t: string) => [...t.matchAll(/\{(\d+)\}/g)].map(m => m[1]).sort().join();

describe('Wörterbücher', () => {
  it('kennen alle dieselben Texte', () => { for (const w of Object.values(ALLE)) expect(Object.keys(w).sort()).toEqual(Object.keys(en).sort()); });
  it('verlieren keinen Namen und keine Zahl', () => {
    for (const [s, w] of Object.entries(ALLE)) for (const [de, t] of Object.entries(w)) { expect(t.trim(), `${s}: ${de}`).not.toBe(''); expect(platz(t), `${s}: ${de}`).toBe(platz(de)); }
  });
});

describe('Übersetzer', () => {
  const u = macheUebersetzer('en', en);
  it('setzt Werte ein und zerlegt mehrere Sätze', () => {
    expect(u('Dein Transferbudget beträgt nur 3,5 Mio. €.')).toBe('Your transfer budget is only €3.5m.');
    expect(u('Wir stehen auf Platz 7, das Ziel ist Platz 3. Weiter so.')).toBe('We are in position 7, the target is position 3. Keep it up.');
    expect(u('Die Hauptrunde')).toBe('Die Hauptrunde');
  });
  it('ordnet Ordnungszahlen, Datum und Geld richtig zu', () => {
    expect(u('Heute, So, 23. August 2026, 1. Spieltag')).toBe('Today, Sun, 23 August 2026, matchday 1');
    expect(u('Ablöse 12,5 Mio. €')).toMatch(/ €12\.5m$/);
  });
  it('übersetzt den Ticker mit langen Namen', () => {
    expect(u('Tor! Max Beispiel (1. FC Köln) köpft nach einer Flanke ein. Neuer Stand 1:0.')).toBe('Goal! Max Beispiel (1. FC Köln) heads in from a cross. New score 1:0.');
  });
  it('mischt keine Sprachen in einem Satz und hält Namen mit Monaten aus', () => {
    for (const t of ['Ich gegen den Ball, Runde 214.', 'August Beispiel', 'Max Mai']) expect(u(t)).toBe(t);
  });
  it('lässt Namen und Unbekanntes stehen', () => {
    for (const t of ['1. FC Köln', 'FC Bayern München', 'Ein Satz, den niemand übersetzt hat.', '', ' ', '4-3-3', 'Borussia Mönchengladbach']) expect(u(t)).toBe(t);
  });
  it('hält Namen mit Zählwörtern aus und erkennt Länder hinter Flaggen', () => {
    expect(u('Test Spieler')).toBe('Test Spieler'); expect(u('12 Spieler')).toBe('12 players');
    expect(u('🇧🇦 Bosnien und Herzegowina')).toBe('🇧🇦 Bosnia and Herzegovina');
  });
  it('übersetzt einen Spieler mit Verein, ohne die Namen anzufassen', () => {
    expect(u('Max Beispiel hat sich bereits mit 1. FC Köln geeinigt.')).toBe('Max Beispiel has already agreed terms with 1. FC Köln.');
  });
  it('kommt mit jedem Text in jeder Sprache zurecht', () => {
    for (const [s, w] of Object.entries(ALLE)) { const f = macheUebersetzer(s as 'en', w); for (const de of Object.keys(w)) expect(f(de.replace(/\{(\d+)\}/g, (_, n) => `X${n}`)), `${s}: ${de}`).not.toMatch(/\{\d+\}|undefined/); }
  });
});

describe('Anzeige', () => {
  it('behandelt Textstücke als einen Text und behält die Plätze', async () => {
    (globalThis as { document?: unknown }).document ??= { documentElement: { lang: 'de' } };
    await setzeSprache('en', false);
    const k = uebersetzeProps('p', { children: [7, ' Tore', null, { type: 'b' }] }).children as unknown[];
    expect(k).toHaveLength(4); expect(k[0]).toBe(ue('7 Tore')); expect(k[1]).toBeNull();
    expect(uebersetzeProps('p', { translate: 'no', children: 'Einstellungen' }).children).toBe('Einstellungen');
    expect(uebersetzeProps('p', { children: 'Einstellungen' }).children).toBe('Settings');
    await setzeSprache('de', false);
    expect(ue('Einstellungen')).toBe('Einstellungen');
  });
  it('bietet jede Sprache mit Wörterbuch an', () => expect(SPRACHEN.map(s => s.id)).toEqual(['de', ...Object.keys(ALLE)]));
});
