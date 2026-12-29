/**
 * Die Kabine: Ansprachen vor dem Anpfiff und zur Halbzeit, Vertrauen in den Trainer, Kapitän und Konflikte.
 * Wer selbst aufstellt, kann reden, muss aber nicht. Ohne Ansprache ändert sich nichts. Eine treffende Ansprache bringt je Spieler
 * meist ein bis zwei Stärkepunkte für eine Halbzeit, eine unpassende kostet ebenso viel. Alle Zahlen sind gewählt und im Spiel gemessen (test/kabine.test.ts).
 * Während des Spiels wird nur die Partie gesichert. Deshalb steht dort alles, und erst `nachDerKabine` überträgt die Folgen in die Spielwelt.
 */
import { kader, kaderstaerke } from './aufstellung.ts';
import { charakter } from './charakter.ts';
import { kabineVon, paar, wellenlaenge } from './chemie.ts';
import { tageZwischen } from './datum.ts';
import { geschuetzt } from './schutz.ts';
import { erneuereKraefte, type Partie } from './spiel.ts';
import { coacht } from './trainerteam.ts';
import type { Ansprache, Antwort, Reaktion, Spieler, Ton, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const TOENE: Record<Ton, { name: string; text: string; satz: string; einzeln: string }> = {
  motivieren: { name: 'Motivieren', text: 'Mut machen und an die eigene Stärke erinnern', satz: 'Wir können heute jeden schlagen. Geht raus und zeigt es!', einzeln: 'Ich weiß, was in dir steckt. Heute ist dein Tag.' },
  beruhigen: { name: 'Beruhigen', text: 'Druck nehmen und Ordnung geben', satz: 'Ruhig bleiben. Haltet euch an den Plan, dann kommt der Rest von selbst.', einzeln: 'Atme durch. Mach die einfachen Dinge, mehr brauche ich nicht.' },
  fordern: { name: 'Fordern', text: 'Mehr Einsatz und Konzentration verlangen', satz: 'Ich will mehr sehen. Jeder Zweikampf, jeder Meter, bis zum Schluss.', einzeln: 'Von dir erwarte ich mehr. Übernimm Verantwortung.' },
  kritisieren: { name: 'Kritisieren', text: 'Fehler deutlich und laut ansprechen', satz: 'So geht das nicht. Das ist nicht das, was wir besprochen haben!', einzeln: 'Das reicht nicht. So kann ich dich nicht auf dem Platz lassen.' },
  loben: { name: 'Loben', text: 'Gutes hervorheben und Vertrauen zeigen', satz: 'Das ist richtig stark. Genau so weitermachen!', einzeln: 'Sehr gut bisher. Bleib genau so.' },
};
export const REAKTIONEN: Record<Reaktion, string> = { zuendet: 'brennt', gut: 'nimmt es gut auf', nichts: 'zeigt keine Regung', verunsichert: 'wirkt verunsichert', sauer: 'ist sauer' };
export type Lage = 'aussenseiter' | 'offen' | 'favorit' | 'schwach' | 'pech' | 'zaeh' | 'ordentlich' | 'vorn' | 'deutlich';
/** Was der Ton in dieser Lage beim Durchschnittsspieler auslöst */
const PASST: Record<Lage, Record<Ton, number>> = {
  aussenseiter: { motivieren: 0.9, beruhigen: 0.5, fordern: -0.2, kritisieren: -1, loben: 0.2 }, offen: { motivieren: 0.7, beruhigen: 0.1, fordern: 0.3, kritisieren: -0.7, loben: 0.1 }, favorit: { motivieren: 0.2, beruhigen: -0.2, fordern: 0.7, kritisieren: -0.2, loben: -0.3 },
  schwach: { motivieren: 0.3, beruhigen: -0.1, fordern: 0.8, kritisieren: 0.5, loben: -0.9 }, pech: { motivieren: 0.8, beruhigen: 0.5, fordern: 0.1, kritisieren: -0.8, loben: 0.3 }, zaeh: { motivieren: 0.3, beruhigen: -0.2, fordern: 0.8, kritisieren: 0.1, loben: -0.5 },
  ordentlich: { motivieren: 0.6, beruhigen: 0.2, fordern: 0.3, kritisieren: -0.7, loben: 0.4 }, vorn: { motivieren: 0.1, beruhigen: 0.6, fordern: 0.4, kritisieren: -0.7, loben: 0.5 }, deutlich: { motivieren: -0.2, beruhigen: 0.2, fordern: 0.7, kritisieren: -0.4, loben: 0.2 },
};
const HINWEIS: Record<Lage, string> = {
  aussenseiter: 'Der Gegner ist stärker besetzt. Einige gehen mit Respekt in das Spiel.', offen: 'Beide Mannschaften sind etwa gleich stark. Es kommt auf Kleinigkeiten an.', favorit: 'Alle erwarten einen Sieg. Mancher nimmt das Spiel vielleicht zu leicht.',
  schwach: 'Wir liegen zurück, und der Gegner ist besser. Da muss mehr kommen.', pech: 'Wir liegen zurück, haben aber die besseren Chancen. Die Köpfe hängen.', zaeh: 'Es steht unentschieden, aber von uns kommt zu wenig.', ordentlich: 'Es steht unentschieden, und wir machen es ordentlich.', vorn: 'Wir führen knapp. Einige werden nervös.', deutlich: 'Wir führen deutlich. Jetzt droht der Schlendrian.',
};
/** Faktor von der Bewertung zu Stärkepunkten, Grenze je Ansprache und Höchstzahl der Einzelgespräche je Zeitpunkt */
const HEBEL = 1.3, GRENZE = 2.5, EINZELN = 2;

/** Wann gerade geredet werden kann: vor dem Anpfiff oder in der Halbzeitpause eines Vereinsspiels, das der Nutzer selbst betreut */
export const redezeit = (w: Welt, p: Partie): 'vor' | 'pause' | null => w.nebenwelt || !coacht(w) || p.fertig || !p.teams.some(t => t.verein === w.verein) ? null : p.schritt === 0 ? 'vor' : p.pause && p.schritt === p.ende1 ? 'pause' : null;
export function lage(w: Welt, p: Partie): Lage {
  const i = p.teams[0].verein === w.verein ? 0 : 1, er = 1 - i, d = kaderstaerke(w, w.verein, 50) - kaderstaerke(w, p.teams[er].verein, 50) + (p.neutral ? 0 : i ? -1 : 1);
  if (!p.schritt) return d < -2.5 ? 'aussenseiter' : d > 2.5 ? 'favorit' : 'offen';
  const tore = p.tore[i] - p.tore[er], xg = p.werte[i].xg - p.werte[er].xg; return tore >= 2 ? 'deutlich' : tore === 1 ? 'vorn' : tore < 0 ? (xg > 0.15 ? 'pech' : 'schwach') : xg < (d > 2.5 ? 0.25 : d < -2.5 ? -0.5 : -0.1) ? 'zaeh' : 'ordentlich';
}
export const vertrauen = (w: Welt, id: string) => w.kabine?.verein === w.verein ? w.kabine.vertrauen[id] ?? 50 : 50;
/** Der gewählte Kapitän, sonst der stärkste Anführer der Elf. Echte junge Spieler schlägt niemand vor. */
export function kapitaen(w: Welt, elf: (string | null)[]): string | null {
  const k = w.kabine?.verein === w.verein ? w.kabine.kapitaen : undefined; if (k && elf.includes(k)) return k;
  return elf.flatMap(id => id && w.spieler[id] && !geschuetzt(w, w.spieler[id]) ? [w.spieler[id]] : []).sort((a, b) => charakter(w, b).fuehrung - charakter(w, a).fuehrung)[0]?.id ?? null;
}
export function setzeKapitaen(w: Welt, id: string) { if (!coacht(w)) throw new Error('Den Kapitän bestimmt der Trainer.'); if (w.spieler[id]?.verein !== w.verein) throw new Error('Dieser Spieler gehört nicht zum Kader.'); kabineVon(w).kapitaen = id; }

/** Was ein Ton bei diesem Spieler auslöst, ohne Zufall. `note` ist seine Leistung in diesem Spiel, vor dem Anpfiff seine Form. */
function anklang(w: Welt, s: Spieler, ton: Ton, l: Lage, gut: number, einzeln: boolean): number {
  const c = charakter(w, s), x = (n: number) => (n - 50) / 50; let r = PASST[l][ton];
  if (ton === 'motivieren') r += x(c.teamgeist) * 0.5 + x(c.ehrgeiz) * 0.3; if (ton === 'beruhigen') r += x(c.temperament) * 0.4 - x(c.nerven) * 0.7;
  if (ton === 'fordern') r += x(c.ehrgeiz) * 0.8 + x(c.nerven) * 0.3; if (ton === 'kritisieren') r += x(c.nerven) * 0.9 + x(c.ehrgeiz) * 0.4; if (ton === 'loben') r += x(c.treue) * 0.2 - x(c.nerven) * 0.6;
  // Im Gespräch unter vier Augen zählt die eigene Leistung stärker als die Lage der Mannschaft.
  const eigen = klemme(gut, -1, 1) * (einzeln ? 0.9 : 0.4); r = (einzeln ? r * 0.7 : r) + (ton === 'loben' ? eigen : ton === 'kritisieren' || ton === 'fordern' ? -eigen : 0);
  return r + x(vertrauen(w, s.id)) * 0.5;
}
/** Hält eine Ansprache an alle oder an einen Spieler. Dieselbe Wahl hat im selben Spiel immer dieselbe Wirkung. */
export function halteAnsprache(w: Welt, p: Partie, ton: Ton, wer?: string): Ansprache {
  const wann = redezeit(w, p); if (!wann) throw new Error('Eine Ansprache geht nur vor dem Anpfiff und in der Halbzeitpause.'); if (!TOENE[ton]) throw new Error('Diese Ansprache gibt es nicht.');
  const t = p.teams.find(t => t.verein === w.verein)!, da = (p.ansprachen ??= []).filter(a => a.wann === wann), k = kabineVon(w);
  if (!wer && da.some(a => !a.wer)) throw new Error('Du hast schon zur Mannschaft gesprochen.');
  if (wer) { if (!t.elf.some(m => m.id === wer)) throw new Error('Dieser Spieler steht nicht auf dem Platz.'); if (da.some(a => a.wer === wer)) throw new Error('Mit diesem Spieler hast du gerade gesprochen.'); if (da.filter(a => a.wer).length >= EINZELN) throw new Error('Für mehr Einzelgespräche reicht die Zeit nicht.'); if (ton === 'kritisieren' && geschuetzt(w, w.spieler[wer])) throw new Error('Diesen jungen Spieler baust du lieber auf.'); }
  const l = lage(w, p), alle = !wer, kap = kapitaen(w, t.elf.map(m => m.id)), hilft = alle && kap ? (charakter(w, w.spieler[kap]).fuehrung - 50) / 50 * 0.2 : 0;
  // Wer immer dasselbe sagt, erreicht irgendwann niemanden mehr.
  const oft = alle ? Math.max(0, k.reden.filter(r => !r.wer).slice(0, 6).filter(r => r.ton === ton).length - 1) * 0.15 + (p.ansprachen.some(a => !a.wer && a.ton === ton) ? 0.15 : 0) : 0;
  const a: Ansprache = { wann, ton, ...(wer && { wer }), stand: [...p.tore] as [number, number], wirkung: {}, reaktion: {} };
  for (const id of wer ? [wer] : [...t.elf.map(m => m.id), ...t.bank]) {
    const s = w.spieler[id], m = t.elf.find(m => m.id === id), jung = geschuetzt(w, s), z = new Zufall(streuwert(`${w.saat}/${p.id}/${wann}/${ton}/${id}${wer ? '/einzeln' : ''}`));
    let x = anklang(w, s, ton, l, wann === 'vor' ? s.form / 8 : ((m?.note ?? 6.5) - 6.5) / 0.9, !!wer) + z.normal() * 0.3 * (0.6 + charakter(w, s).temperament / 125) + hilft - oft; if (jung) x = Math.max(-0.2, x);
    a.reaktion[id] = x >= 1 ? 'zuendet' : x >= 0.3 ? 'gut' : x > -0.3 ? 'nichts' : charakter(w, s).temperament > 55 ? 'sauer' : 'verunsichert';
    a.wirkung[id] = Math.round(klemme(x * HEBEL, -GRENZE, GRENZE) * 10) / 10; const laune = t.laune ??= {}; laune[id] = klemme((laune[id] ?? 0) + a.wirkung[id], -3, 3);
  }
  p.ansprachen.push(a); erneuereKraefte(w, t); return a;
}
/** Hinweis des Co-Trainers zur Lage. Er nennt, was er sieht, nicht welcher Ton der richtige ist. */
export function kabinenlage(w: Welt, p: Partie) { const l = lage(w, p), t = p.teams.find(t => t.verein === w.verein)!, elf = t.elf.map(m => ({ s: w.spieler[m.id], note: m.note })).filter(x => !geschuetzt(w, x.s));
  const unruhig = elf.filter(x => charakter(w, x.s).nerven < 38).length, heiss = elf.filter(x => charakter(w, x.s).temperament > 65).length;
  return { lage: l, text: [HINWEIS[l], unruhig >= 3 ? `${unruhig} Spieler wirken nervös.` : null, heiss >= 3 ? `${heiss} Spieler sind sehr aufgedreht.` : null].filter(Boolean).join(' ') }; }

/** Nach dem Abpfiff: Vertrauen und Zufriedenheit folgen den Reaktionen, dazu ein Eintrag für den Verlauf. */
export function nachDerKabine(w: Welt, p: Partie) {
  if (!p.ansprachen?.length) return; const k = kabineVon(w), i = p.teams[0].verein === w.verein ? 0 : 1, d = p.tore[i] - p.tore[1 - i], gegner = w.vereine[p.teams[1 - i].verein].name;
  const SCHRITT: Record<Reaktion, [number, number]> = { zuendet: [2.5, 1], gut: [1.2, 0.3], nichts: [0, 0], verunsichert: [-1.5, -0.5], sauer: [-3, -1.5] };
  for (const a of p.ansprachen) {
    for (const [id, r] of Object.entries(a.reaktion)) { const s = w.spieler[id]; if (!s || s.verein !== w.verein) continue; const [v, z] = SCHRITT[r], n = a.wer ? 1.6 : 1; k.vertrauen[id] = Math.round(klemme(vertrauen(w, id) + v * n + (d > 0 && v > 0 ? 0.3 : 0), 0, 100) * 10) / 10; s.zufrieden = klemme(s.zufrieden + z * n, 0, 100); }
    const l = Object.values(a.reaktion); k.reden.unshift({ datum: w.datum, gegner, wann: a.wann, ton: a.ton, ...(a.wer && { wer: a.wer }), gut: l.filter(r => r === 'gut' || r === 'zuendet').length, schlecht: l.filter(r => r === 'sauer' || r === 'verunsichert').length, erg: [p.tore[i], p.tore[1 - i]] });
  }
  if (k.reden.length > 40) k.reden.length = 40;
}

const STREIT: Antwort[] = [{ text: 'Ich setze mich mit beiden zusammen.', art: 'schlichten' }, { text: 'Beide bekommen eine klare Ansage.', art: 'ermahnen' }, { text: 'Das klären sie unter sich.', art: 'laufenlassen' }];
const stimme = (s: Spieler, d: number) => { s.zufrieden = klemme(s.zufrieden + d, 0, 100); };
const traue = (w: Welt, id: string, d: number) => { kabineVon(w).vertrauen[id] = Math.round(klemme(vertrauen(w, id) + d, 0, 100) * 10) / 10; };
const entfremde = (w: Welt, a: string, b: string, n: number) => { const k = kabineVon(w), q = paar(a, b); k.paare[q] = Math.round(Math.max(0, (k.paare[q] ?? 0) - n) * 10) / 10; };
/** Einmal pro Woche: Vertrauen pendelt langsam zur Mitte, und selten geraten zwei Spieler im Training sportlich aneinander. */
export function kabinenwoche(w: Welt, z: Zufall) {
  if (!w.verein) return; const k = kabineVon(w), da = kader(w, w.verein);
  for (const id of Object.keys(k.vertrauen)) { if (w.spieler[id]?.verein !== w.verein) { delete k.vertrauen[id]; continue; } k.vertrauen[id] = Math.round((k.vertrauen[id] + (50 - k.vertrauen[id]) * 0.02) * 10) / 10; }
  for (const q of Object.keys(k.paare)) if (q.split('/').some(id => w.spieler[id]?.verein !== w.verein)) delete k.paare[q];
  if (k.kapitaen && w.spieler[k.kapitaen]?.verein !== w.verein) delete k.kapitaen;
  // Bleibt ein Konflikt eine Woche ohne Antwort, klären ihn die Spieler unter sich.
  for (const p of w.post) if (p.antworten === undefined ? false : p.antworten[0]?.art === 'schlichten' && p.beantwortet === undefined && tageZwischen(p.datum, w.datum) >= 7) { p.beantwortet = 2; const [a, b] = [p.spieler, p.spieler2].map(id => id ? w.spieler[id] : undefined); if (a && b) loese(w, a, b, 'laufenlassen'); }
  if (!coacht(w)) return; const monat = w.datum.slice(5, 7); if (monat === '06' || monat === '07' || (k.streit && tageZwischen(k.streit, w.datum) < 49)) return;
  const heiss = da.filter(s => !geschuetzt(w, s) && !s.verletzt && !s.abgestellt && charakter(w, s).temperament > 56), l: [Spieler, Spieler][] = []; for (let i = 0; i < heiss.length; i++) for (let j = i + 1; j < heiss.length; j++) if (wellenlaenge(w, heiss[i], heiss[j]) < -0.3) l.push([heiss[i], heiss[j]]);
  const mies = da.length ? Math.max(0, 65 - da.reduce((s, x) => s + x.zufrieden, 0) / da.length) : 0; if (!l.length || !z.chance(Math.min(0.12, 0.02 + l.length * 0.006 + mies * 0.004))) return;
  const [a, b] = z.aus(l); k.streit = w.datum; nachricht(w, `Unruhe im Training: ${a.name} und ${b.name}`, `${a.name} und ${b.name} sind nach einem harten Zweikampf im Abschlussspiel aneinandergeraten. Seitdem gehen sie sich aus dem Weg. Wie willst du damit umgehen?`, true, 'Co-Trainer'); Object.assign(w.post[0], { spieler: a.id, spieler2: b.id, antworten: STREIT });
}
/** Folgen der Antwort auf einen Konflikt. Ob das Gespräch gelingt, hängt am Vertrauen in den Trainer und am Kapitän. */
export function loese(w: Welt, a: Spieler, b: Spieler, art: 'schlichten' | 'ermahnen' | 'laufenlassen'): string {
  if (art === 'ermahnen') { for (const s of [a, b]) { stimme(s, -3); traue(w, s.id, charakter(w, s).ehrgeiz > 55 ? -1 : -4); } for (const s of kader(w, w.verein)) if (s !== a && s !== b && charakter(w, s).teamgeist > 55) traue(w, s.id, 1); return `${a.name} und ${b.name} geben sich die Hand, begeistert sind sie nicht. Einige Mitspieler finden die klare Linie gut.`; }
  if (art === 'laufenlassen') { stimme(a, -2); stimme(b, -2); entfremde(w, a.id, b.id, 8); return `${a.name} und ${b.name} gehen sich weiter aus dem Weg. Ihr Zusammenspiel leidet.`; }
  const kap = kapitaen(w, w.vereine[w.verein].taktik.elf), k = kap && kap !== a.id && kap !== b.id ? charakter(w, w.spieler[kap]).fuehrung : 50, z = new Zufall(streuwert(`${w.saat}/${w.datum}/${paar(a.id, b.id)}/schlichten`));
  if (z.chance(klemme(0.62 + (vertrauen(w, a.id) + vertrauen(w, b.id) - 100) / 200 + (k - 50) / 200, 0.25, 0.92))) { for (const s of [a, b]) { stimme(s, 2); traue(w, s.id, 5); } return `${a.name} und ${b.name} haben sich ausgesprochen. Die Sache ist erledigt.`; }
  for (const s of [a, b]) traue(w, s.id, -2); entfremde(w, a.id, b.id, 4); return `Das Gespräch hat wenig gebracht. ${a.name} und ${b.name} bleiben auf Abstand.`;
}
