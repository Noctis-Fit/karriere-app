/**
 * Pokertisch mit fünf Gegnern: Texas Hold'em und Omaha ohne Limit. Zu Beginn jeder Hand haben alle gleich viel vor sich, deshalb braucht es
 * keine Nebenpötte. Die Gegner sind erfunden und kennen nur ihre eigenen Karten. Sie schätzen ihre Aussichten mit zufälligen Verläufen.
 */
import type { Zufall } from '../zufall.ts';
import { bestes, blatt, BLATT, mische } from './karten.ts';
import { cent, fehler, type Casinospiel, type Runde, type Tisch } from './spiel.ts';

/** So viele große Blinds bringt jeder an den Tisch */
export const STACK = 100;
const NAMEN = ['Karten-Kalle', 'Bluff-Britta', 'Onkel Ass', 'Tante Trumpf', 'Pokerface Paul', 'Chip-Charly', 'Lady Flush', 'Der Zauderer', 'Rita River', 'All-in Alfons'], PROBEN = 48;
/** `mut`: Neigung zu Erhöhungen und Bluffs, `eng`: verlangt bessere Karten */
interface Sitz { name: string; karten: number[]; rest: number; runde: number; gesamt: number; raus: boolean; mut: number; eng: number; tat: string }
interface Pokertisch extends Tisch { bb: number; stapel: number[]; offen: number[]; sitze: Sitz[]; knopf: number; an: number; hoch: number; schritt: number; phase: number; dran: number[]; erhoeht: number }
const topf = (t: Pokertisch) => cent(t.sitze.reduce((n, s) => n + s.gesamt, 0));
const zahle = (t: Pokertisch, s: Sitz, n: number) => { n = cent(Math.min(n, s.rest)); s.rest = cent(s.rest - n); s.runde = cent(s.runde + n); s.gesamt = cent(s.gesamt + n); return n; };
/** Anteil der zufälligen Verläufe, in denen die Hand gegen `gegner` andere gewinnt */
export function aussicht(z: Zufall, hand: number[], offen: number[], gegner: number, omaha: boolean, proben = PROBEN) {
  const weg = new Set([...hand, ...offen]), rest = Array.from({ length: 52 }, (_, i) => i).filter(k => !weg.has(k)), n = hand.length; let g = 0;
  for (let i = 0; i < proben; i++) {
    const brauche = 5 - offen.length + gegner * n; for (let j = 0; j < brauche; j++) { const k = z.zahl(j, rest.length - 1), x = rest[j]; rest[j] = rest[k]; rest[k] = x; }
    let p = 0; const tisch = [...offen]; while (tisch.length < 5) tisch.push(rest[p++]); const ich = bestes(hand, tisch, omaha).rang; let teil = 1;
    for (let j = 0; j < gegner; j++) { const r = bestes(rest.slice(p, p += n), tisch, omaha).rang; if (r > ich) { teil = 0; break; } if (r === ich) teil /= 2; } g += teil;
  } return g / proben;
}
function gegnerzug(z: Zufall, t: Pokertisch, s: Sitz, omaha: boolean) {
  const lebend = t.sitze.filter(x => !x.raus).length - 1, soll = cent(t.hoch - s.runde), pot = topf(t), a = aussicht(z, s.karten, t.offen, lebend, omaha), fair = 1 / (lebend + 1), gut = a / fair;
  // Wer viel zahlen soll, glaubt dem Gegner bessere Karten.
  const preis = soll / (pot + soll), druck = Math.min(0.14, soll / (t.bb * STACK) * 0.35) + (soll > t.bb ? 0.03 : 0), bluff = z.chance(s.mut * 0.09), stark = gut > 1.55 + s.eng * 0.25 && a > 0.36 || bluff && soll <= pot * 0.4;
  if (stark && t.erhoeht < 3 && s.rest > soll && z.chance(0.45 + s.mut * 0.4)) { const ziel = t.hoch + Math.max(t.schritt, Math.round(pot * (0.45 + z.next() * 0.4) / t.bb) * t.bb); return erhoehe(t, s, a > 0.75 && z.chance(0.2) ? s.runde + s.rest : ziel); }
  if (!soll) { s.tat = 'schiebt'; return; } if (a - druck - s.eng * 0.03 > preis || (soll <= t.bb && a > fair * 0.75)) { zahle(t, s, soll); s.tat = s.rest ? 'geht mit' : 'All-in'; return; } s.raus = true; s.tat = 'steigt aus';
}
function erhoehe(t: Pokertisch, s: Sitz, auf: number) { const alt = t.hoch, ziel = Math.min(cent(auf), s.runde + s.rest); zahle(t, s, ziel - s.runde); t.schritt = Math.max(t.schritt, cent(ziel - alt)); t.hoch = Math.max(alt, ziel); t.erhoeht++; s.tat = s.rest ? `${alt ? 'erhöht auf' : 'setzt'} ${ziel.toLocaleString('de')}` : 'All-in'; const i = t.sitze.indexOf(s); t.dran = reihe(t, i + 1).filter(x => x !== i); }
/** Wer der Reihe nach noch handeln kann */
const reihe = (t: Pokertisch, ab: number) => t.sitze.map((_, i) => (ab + i) % t.sitze.length).filter(i => !t.sitze[i].raus && t.sitze[i].rest > 0);
const sicht = (t: Pokertisch, omaha: boolean, ende?: { gewinner: number[]; blaetter: (string | null)[]; zeigen: boolean; rake: number; text: string }) => {
  const ich = t.sitze[0], soll = cent(Math.min(ich.rest, t.hoch - ich.runde)), min = cent(Math.min(t.hoch + t.schritt, ich.runde + ich.rest));
  return { offen: t.offen, topf: topf(t), knopf: t.knopf, phase: ['Vor dem Flop', 'Flop', 'Turn', 'River'][t.phase], bb: t.bb, blatt: t.offen.length ? BLATT[blatt(bestes(ich.karten, t.offen, omaha).rang)] : null,
    sitze: t.sitze.map((s, i) => ({ name: i ? s.name : 'Du', rest: s.rest, runde: s.runde, raus: s.raus, tat: s.tat, karten: !i || (ende?.zeigen && !s.raus) ? s.karten : s.karten.map(() => null), gewinnt: !!ende?.gewinner.includes(i), blatt: ende?.blaetter[i] ?? null })),
    kann: ende ? null : { mitgehen: soll, min, max: cent(ich.runde + ich.rest), erhoehen: ich.rest > soll && t.erhoeht < 4 }, text: ende?.text ?? null, rake: ende?.rake ?? 0 };
};
function ende(z: Zufall, t: Pokertisch, einsatz: number, omaha: boolean): Runde {
  const lebend = t.sitze.map((_, i) => i).filter(i => !t.sitze[i].raus), zeigen = lebend.length > 1; if (zeigen) while (t.offen.length < 5) t.offen.push(t.stapel.pop()!);
  // Was niemand mitgeht, bekommt der Höchstbietende zurück und zählt nicht zum Topf.
  const g = t.sitze.map(s => s.gesamt).sort((a, b) => b - a), zuviel = cent(g[0] - g[1]), viel = t.sitze.findIndex(s => s.gesamt === g[0]), ganz = cent(topf(t) - zuviel);
  const r = lebend.map(i => zeigen ? bestes(t.sitze[i].karten, t.offen, omaha).rang : 0), hoch = Math.max(...r), gewinner = lebend.filter((_, i) => r[i] === hoch), rake = t.offen.length ? cent(Math.min(ganz * 0.04, t.bb * 3)) : 0, teil = cent((ganz - rake) / gewinner.length);
  const blaetter = t.sitze.map((_, i) => { const x = lebend.indexOf(i); return zeigen && x >= 0 ? BLATT[blatt(r[x])] : null; }), gewinn = (gewinner.includes(0) ? teil : 0) + (zuviel > 0 && viel === 0 ? zuviel : 0);
  const text = gewinner.includes(0) ? gewinner.length > 1 ? 'Der Topf wird geteilt.' : zeigen ? `Du gewinnst mit: ${blaetter[0]}.` : 'Alle anderen steigen aus. Der Topf gehört dir.' : `${gewinner.map(i => t.sitze[i].name).join(' und ')} ${gewinner.length > 1 ? 'teilen sich den Topf' : 'gewinnt'}${zeigen ? ` mit: ${blaetter[gewinner[0]]}` : ''}.`;
  return { einsatz, gewinn: cent(gewinn), sicht: { ...sicht(t, omaha, { gewinner, blaetter, zeigen, rake, text }), topf: ganz } };
}
/** Spielt weiter, bis der Nutzer an der Reihe ist oder die Hand endet. */
function laufe(z: Zufall, t: Pokertisch, einsatz: number, omaha: boolean): Runde {
  for (;;) {
    if (t.sitze.filter(s => !s.raus).length === 1) return ende(z, t, einsatz, omaha);
    // Steigt der Nutzer aus, muss er den Rest nicht abwarten.
    if (!t.dran.length) {
      if (t.phase === 3 || t.sitze.filter(s => !s.raus && s.rest > 0).length < 2) return ende(z, t, einsatz, omaha);
      t.phase++; for (let i = t.phase === 1 ? 3 : 1; i--;) t.offen.push(t.stapel.pop()!); for (const s of t.sitze) { s.runde = 0; if (!s.raus) s.tat = s.rest ? '' : 'All-in'; } t.hoch = 0; t.schritt = t.bb; t.erhoeht = 0; t.dran = reihe(t, t.knopf + 1); continue;
    }
    const i = t.dran[0], s = t.sitze[i]; if (s.raus || !s.rest) { t.dran.shift(); continue; } if (!i) return { tisch: t, einsatz, gewinn: 0, sicht: sicht(t, omaha) };
    t.dran.shift(); gegnerzug(z, t, s, omaha);
  }
}
const poker = (omaha: boolean): Casinospiel => ({
  /** `einsatz` ist der große Blind */
  start(z, bb, wahl) {
    const stapel = mische(z), namen = [...NAMEN], n = 6, knopf = Math.abs(Math.trunc(Number((wahl as { hand?: number } | undefined)?.hand) || 0)) % n;
    const sitze = Array.from({ length: n }, (_, i): Sitz => ({ name: i ? namen.splice(z.zahl(0, namen.length - 1), 1)[0] : 'Du', karten: stapel.splice(-(omaha ? 4 : 2)), rest: bb * STACK, runde: 0, gesamt: 0, raus: false, mut: z.next(), eng: z.next(), tat: '' }));
    const t: Pokertisch = { bb, stapel, offen: [], sitze, knopf, an: 0, hoch: bb, schritt: bb, phase: 0, dran: [], erhoeht: 0 }; zahle(t, sitze[(knopf + 1) % n], cent(bb / 2)); zahle(t, sitze[(knopf + 2) % n], bb); sitze[(knopf + 1) % n].tat = 'Small Blind'; sitze[(knopf + 2) % n].tat = 'Big Blind'; t.dran = reihe(t, knopf + 3);
    const r = laufe(z, t, 0, omaha); return { ...r, einsatz: sitze[0].gesamt };
  },
  zug(z, t0, was, wahl) {
    const t = t0 as Pokertisch, s = t.sitze[0], vorher = s.gesamt; if (t.dran[0] !== 0) fehler();
    if (was === 'passen') { t.dran.shift(); s.raus = true; s.tat = 'steigt aus'; }
    else if (was === 'mitgehen') { t.dran.shift(); const n = zahle(t, s, t.hoch - s.runde); s.tat = !n ? 'schiebt' : s.rest ? 'geht mit' : 'All-in'; }
    else if (was === 'erhoehen') { const k = sicht(t, omaha).kann!, auf = cent(Number(wahl)); if (!k.erhoehen || !Number.isFinite(auf) || auf < k.min || auf > k.max) fehler('So hoch kannst du nicht setzen.'); t.dran.shift(); erhoehe(t, s, auf); } else fehler();
    const r = laufe(z, t, 0, omaha); return { ...r, einsatz: cent(s.gesamt - vorher) };
  },
  sicht: t => sicht(t as Pokertisch, omaha),
});
export const holdem = poker(false), omaha = poker(true);
