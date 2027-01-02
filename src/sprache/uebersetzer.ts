/**
 * Übersetzt fertige deutsche Texte. Schlüssel ist der deutsche Wortlaut, Platzhalter stehen als {0}, {1}.
 * So bleiben Spielkern und Spielstände deutsch, und ein Wechsel der Sprache gilt auch für alte Nachrichten.
 * Ohne passenden Eintrag bleibt der Text deutsch.
 */
export type Sprache = 'de' | 'en' | 'es' | 'fr' | 'it' | 'pt' | 'nl' | 'pl' | 'tr';
type Muster = { suche: RegExp; ziel: string; zahl: boolean; zaehlt: boolean; nummern: number[]; gewicht: number };

/** Ein klein geschriebenes Wort ab vier Buchstaben, das kein Name ist, oder ein kurzes, das in Namen nicht vorkommt. */
const PROSA = /(?<![\p{L}\d'’.-])(?:\p{Ll}{4,}|(?:aus|mit|bei|für|ist|ein|nur)(?!\p{L}))/u;
const WORT = /\p{L}{2,}/gu;
/** Satzgrenze, aber nicht nach Abkürzungen und Ordnungszahlen wie "1. FC", "St. Pauli" oder "Mio. Euro". */
export const SATZ = /(?<=(?:\p{L}{3}| (?:du|um|ab|an|zu|so)|\d{4}|\d-\d|U\d\d|xG|(?:von|Platz|zu) \d+|[)%€“"′])[.!?]|[!?]“|\.“)(?<!\b(?:Mio|Tsd|bzw|usw|Nov|Dez|Okt)\.)\s+(?=[\p{Lu}„«(\d])/u;
const KUERZEL: Record<Sprache, string> = { de: 'de-DE', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', it: 'it-IT', pt: 'pt-PT', nl: 'nl-NL', pl: 'pl-PL', tr: 'tr-TR' };
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const TAGE: Record<string, number> = { Mo: 1, Di: 2, Mi: 3, Do: 4, Fr: 5, Sa: 6, So: 7, Montag: 1, Dienstag: 2, Mittwoch: 3, Donnerstag: 4, Freitag: 5, Samstag: 6, Sonntag: 7 };
/** Pokale heißen im Spiel nach ihrem Land, zum Beispiel "Belgischer Pokal". */
const POKALLAND: Record<string, string> = { Albanischer: 'AL', Armenischer: 'AM', Aserbaidschanischer: 'AZ', Belarussischer: 'BY', Belgischer: 'BE', Bosnischer: 'BA', Bulgarischer: 'BG', Dänischer: 'DK', Estnischer: 'EE', Färöischer: 'FO', Finnischer: 'FI', Georgischer: 'GE', Griechischer: 'GR', Isländischer: 'IS', Israelischer: 'IL', Kasachischer: 'KZ', Kosovarischer: 'XK', Kroatischer: 'HR', Lettischer: 'LV', Litauischer: 'LT', Maltesischer: 'MT', Moldauischer: 'MD', Montenegrinischer: 'ME', Nordmazedonischer: 'MK', Norwegischer: 'NO', Polnischer: 'PL', Russischer: 'RU', Saudischer: 'SA', Schwedischer: 'SE', Schweizer: 'CH', Serbischer: 'RS', Slowakischer: 'SK', Slowenischer: 'SI', Tschechischer: 'CZ', Türkischer: 'TR', Ukrainischer: 'UA', Zyprischer: 'CY' };
const SUPERPOKAL: Record<Sprache, [string, string]> = { de: ['Pokal', 'Superpokal'], en: ['Cup', 'Super Cup'], es: ['Copa', 'Supercopa'], fr: ['Coupe', 'Supercoupe'], it: ['Coppa', 'Supercoppa'], pt: ['Taça', 'Supertaça'], nl: ['Beker', 'Supercup'], pl: ['Puchar', 'Superpuchar'], tr: ['Kupa', 'Süper Kupa'] };

/** `[0:rok/lata/lat]` wählt die Form nach der Zahl in {0}: genau 1, dann 2 bis 4 am Ende (ohne 12 bis 14), sonst die dritte. Polnisch braucht das. */
const form = (wert: string, formen: string) => {
  const [eins, wenige, viele] = formen.split('/'), t = /\d[\d.]*(,\d+)?$/.exec(wert)?.[0] ?? ''; if (!t) return viele; if (t.includes(',')) return wenige;
  const n = Number(t.replace(/\./g, '')); return n === 1 ? eins : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? wenige : viele;
};

function laender(nach: string): Map<string, string> {
  const aus = new Map<string, string>();
  try {
    const de = new Intl.DisplayNames('de', { type: 'region', fallback: 'none' }), ziel = new Intl.DisplayNames(nach, { type: 'region', fallback: 'none' });
    for (let i = 65; i < 91; i++) for (let j = 65; j < 91; j++) { const c = String.fromCharCode(i, j), a = de.of(c), b = ziel.of(c); if (a && b && !aus.has(a)) aus.set(a, b); }
  } catch { /* Sehr alte Browser kennen keine Ländernamen, sie bleiben dann deutsch. */ }
  return aus;
}

export function macheUebersetzer(sprache: Sprache, woerter: Record<string, string>) {
  const ort = KUERZEL[sprache], fest = laender(ort), muster = new Map<string, Muster[]>(), gemerkt = new Map<string, string>();
  const datum = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(ort, { timeZone: 'UTC', ...o });
  const voll = datum({ day: 'numeric', month: 'long', year: 'numeric' }), ohneJahr = datum({ day: 'numeric', month: 'long' }), monatJahr = datum({ month: 'long', year: 'numeric' }), monat = datum({ month: 'long' }), kurz = datum(sprache === 'en' ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'numeric', year: 'numeric' }), tagKurz = datum({ weekday: 'short' }), tagLang = datum({ weekday: 'long' });
  for (const [de, neu] of Object.entries(woerter)) {
    const teile = de.split(/\{\d+\}/); if (teile.length === 1) { fest.set(de, neu); continue; }
    const wort = [...teile.join(' ').matchAll(WORT)].map(m => m[0]).sort((a, b) => b.length - a.length)[0]; if (!wort) continue;
    // Gesucht wird über das längste Wort. Es muss im Text als ganzes Wort stehen, sonst passt das Muster ohnehin nicht.
    const m: Muster = { suche: new RegExp(`^${teile.map((t, i) => (i ? /^\. (Spieltag|Minute|Runde|Gelbe|Platz|Stufe|Saison)/.test(t) ? '(\\d+)' : '([\\s\\S]+?)' : '') + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')}$`, 'u'), ziel: neu, zahl: /^(bis )?\{0\} (Mio|Mrd|Tsd)?\.? ?€$/.test(de), zaehlt: /^\{0\} \p{Lu}\p{L}+$/u.test(de), nummern: [...de.matchAll(/\{(\d+)\}/g)].map(x => +x[1]), gewicht: teile.join('').length };
    muster.get(wort)?.push(m) ?? muster.set(wort, [m]);
  }
  for (const l of muster.values()) l.sort((a, b) => b.gewicht - a.gewicht);

  const zahl = (t: string) => { // "1.234" und "12,5" sind deutsche Schreibweisen
    if (!/^[+−-]?\d{1,3}(\.\d{3})+(,\d+)?$|^[+−-]?\d+,\d+$/.test(t)) return null;
    const n = Number(t.replace(/\./g, '').replace(',', '.').replace('−', '-')), v = /^[+−]/.exec(t)?.[0] ?? '';
    return v + new Intl.NumberFormat(ort, { minimumFractionDigits: t.split(',')[1]?.length ?? 0, maximumFractionDigits: 20, useGrouping: 'always' as never }).format(v ? Math.abs(n) : n);
  };
  const daten = (t: string) => t
    .replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d)/g, (g, d, m, j) => +m <= 12 && +d <= 31 ? kurz.format(Date.UTC(+j, +m - 1, +d)) : g)
    .replace(new RegExp(`(?:(\\d{1,2})\\. )?(?<!\\p{L})(${MONATE.join('|')})(?!\\p{L})(?: (\\d{4}))?`, 'gu'), (g, d, m, j) => { if (!d && !j && g !== t) return g; /* August und Mai sind auch Vornamen und Nachnamen. */ const z = Date.UTC(j ? +j : 2024, MONATE.indexOf(m), d ? +d : 1); return (d ? j ? voll : ohneJahr : j ? monatJahr : monat).format(z); });
  const wochentag = (w: string) => (w.length === 2 ? tagKurz : tagLang).format(Date.UTC(2024, 0, TAGE[w])); // Der 1. Januar 2024 war ein Montag.

  /** null heißt: nicht übersetzt. `rest` erlaubt das Zerlegen in Teile. */
  function suche(t: string, tiefe: number): string | null {
    const da = fest.get(t); if (da !== undefined) return da;
    if (tiefe > 6 || !/\p{L}{2}|\d/u.test(t)) return null;
    const z = zahl(t); if (z) return z;
    const wt = /^(Mo|Di|Mi|Do|Fr|Sa|So|\p{Lu}\p{Ll}+tag|Mittwoch)(?=,? \d|$)/u.exec(t); if (wt && TAGE[wt[1]]) return wochentag(wt[1]) + daten(t.slice(wt[1].length));
    const pokal = /^(\p{L}+) (Pokal|Superpokal|Cup)$/u.exec(t); if (pokal && POKALLAND[pokal[1]]) { const c = POKALLAND[pokal[1]]; return `${SUPERPOKAL[sprache][pokal[2] === 'Superpokal' ? 1 : 0]} (${new Intl.DisplayNames(ort, { type: 'region' }).of(c)})`; }
    const flagge = /^[^\p{L}\d(]+/u.exec(t)?.[0] ?? '', land = flagge && fest.get(t.slice(flagge.length)); if (land) return flagge + land;
    const saetze = t.split(/\n+/).length > 1 ? null : t.split(SATZ);
    const m = passe(t, tiefe, !saetze || saetze.length > 1); if (m !== null) return m;
    if (t.includes('\n')) return teileweise(t.split(/(\n+)/), tiefe, true);
    if (saetze!.length > 1) { const r = teileweise(saetze!.flatMap((s, i) => i ? [' ', s] : [s]), tiefe, true); if (r !== null) return r; }
    // Satzzeichen und Flaggen am Rand gehören nicht zum Schlüssel.
    const rand = /^([^\p{L}\d(]*)([\s\S]*?)([.,:;!?\s…›]*)$/u.exec(t)!; if (rand[2] && rand[2] !== t) { const r = suche(rand[2], tiefe + 1); if (r !== null) return rand[1] + r + rand[3]; }
    const klammer = /^([^(]+) \(([^()]+)\)$/.exec(t); if (klammer) { const r = teileweise([klammer[1], ' (', klammer[2], ')'], tiefe); if (r !== null) return r; }
    for (const trenner of [/( · )/, /( ?\/ )/, /(: )/, /(, )/, /( und )/]) { const teile = t.split(trenner); if (teile.length < 2) continue; const r = teileweise(teile, tiefe); if (r !== null) return r; }
    const ende = /^(\D*\p{L}) ([+−-]?\d.*)$/u.exec(t); if (ende) { const r = teileweise([ende[1], ' ', ende[2]], tiefe); if (r !== null) return r; }
    const d = daten(t); return d === t ? null : d;
  }
  // Halb übersetzte Sätze liest niemand gern. Unübersetzt bleiben dürfen in einer Aufzählung deshalb nur Namen, ganze Sätze dagegen schon, wenn das meiste übersetzt ist.
  const teileweise = (teile: string[], tiefe: number, saetze = false) => { let neu = false, halb = false, offen = 0, fertig = 0; const r = teile.map((x, i) => { if (i % 2 || !x) return x === ' und ' ? ` ${UND[sprache]} ` : x; const y = suche(x, tiefe + 1); if (y !== null) { neu = true; fertig += x.length; } else if (PROSA.test(x)) { if (!saetze) halb = true; offen += x.length; } return y ?? x; }); return neu && !halb && fertig >= offen ? r.join('') : null; };
  function passe(t: string, tiefe: number, mehrere: boolean): string | null {
    let bestes: Muster | null = null, fund: RegExpExecArray | null = null;
    for (const w of new Set([...t.matchAll(WORT)].map(x => x[0]))) for (const m of muster.get(w) ?? []) {
      if (bestes && m.gewicht <= bestes.gewicht) break;
      const f = m.suche.exec(t); if (!f || (m.zahl && /\p{L}/u.test(f[1])) || (m.zaehlt && !/\d/.test(f[1])) || (mehrere && f.slice(1).some(x => SATZ.test(x) || x.includes('\n')))) continue;
      bestes = m; fund = f; break;
    }
    if (!bestes || !fund) return null;
    const werte: string[] = []; let halb = false; bestes.nummern.forEach((n, i) => { const x = fund![i + 1]; const y = suche(x, tiefe + 1); if (y === null && bestes!.gewicht < 20 && (PROSA.test(x) || /^\p{Ll}{3}/u.test(x))) halb = true; werte[n] = y ?? x; });
    if (halb) return null;
    const roh = (n: string) => fund![bestes!.nummern.indexOf(+n) + 1] ?? '';
    return bestes.ziel.replace(/\{(\d+)\}|\[(\d+):([^\]]+)\]/g, (_, n, k, formen) => n !== undefined ? werte[+n] : form(roh(k), formen));
  }
  /** Übersetzt einen sichtbaren Text. Leerraum am Rand bleibt stehen. */
  return (roh: string): string => {
    let r = gemerkt.get(roh); if (r !== undefined) return r;
    const t = roh.trim(); if (!t) return roh;
    const neu = suche(t, 0); r = neu === null ? roh : roh.slice(0, roh.length - roh.trimStart().length) + neu + roh.slice(roh.trimEnd().length);
    if (gemerkt.size > 6000) gemerkt.clear(); gemerkt.set(roh, r); return r;
  };
}
const UND: Record<Sprache, string> = { de: 'und', en: 'and', es: 'y', fr: 'et', it: 'e', pt: 'e', nl: 'en', pl: 'i', tr: 've' };
