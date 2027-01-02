/**
 * Analyse vor dem Spiel: Die Partie wird mit den voraussichtlichen Aufstellungen und Taktiken mehrmals zur Probe durchgerechnet. Daraus folgen
 * Aussichten, Gefahren und Vorschläge. Gerechnet wird auf einer kleinen Kopie, die Spielwelt und das echte Ergebnis bleiben unberührt.
 */
import type { Hebel } from './analyse.ts';
import { bereiteVor, einsatzbereit, kader, mitKaderspeicher } from './aufstellung.ts';
import { tageZwischen } from './datum.ts';
import { FORMATIONEN, formationsname } from './formationen.ts';
import { fertigeMaenner, neuePartie, schritt, type Partie } from './spiel.ts';
import { eignung, gegenmittel, type Taktikwerte } from './taktikwirkung.ts';
import { ideenname, vorgabenVon } from './taktiken.ts';
import { vorDemSpiel } from './tag.ts';
import { matchplan } from './trainertaktik.ts';
import type { Pos, Spiel, Stufe, Verein, Welt } from './typen.ts';

export const PROBEN = 60;
/** Ab diesem Abstand der erwarteten Tore gilt eine Mannschaft als klar stärker. */
const KLAR = 0.45;
export interface Taktikvorschlag { titel: string; text: string; hebel?: Hebel; /** Einzelanweisung „defensiver“ für diesen Spieler */ anweisung?: string }
export interface Seitenwert { links: number; mitte: number; rechts: number }

/** Kleine Welt mit Kopien der beiden Vereine und ihrer Spieler. Läuft das Spiel schon, gelten Aufstellung und Taktik von dort. */
function probewelt(w: Welt, s: Spiel, p?: Partie | null): Welt {
  const vereine = { ...w.vereine }, spieler: Welt['spieler'] = {}, tage = Math.max(0, tageZwischen(w.datum, s.datum));
  for (const id of [s.h, s.a]) { vereine[id] = { ...w.vereine[id], taktik: structuredClone(w.vereine[id].taktik) }; for (const x of kader(w, id)) {
    // Bis zum Spieltag erholen sich die Spieler, Verletzte und Nationalspieler kommen vielleicht zurück.
    const da = spieler[x.id] = { ...x, fit: Math.max(x.fit, Math.min(99, x.fit + tage * 4)) }; if (da.verletzt && da.verletzt.bis <= s.datum) da.verletzt = null;
    const turnier = da.abgestellt && w.turniere?.find(t => t.id === da.abgestellt); if (turnier && turnier.ende < s.datum) delete da.abgestellt;
  } }
  const k: Welt = { ...w, vereine, spieler };
  if (p) for (const t of p.teams) { const v = vereine[t.verein] as Verein, elf = FORMATIONEN[t.formation].map((_, i) => t.elf.find(m => m.platz === i)?.id ?? null); Object.assign(v.taktik, { formation: t.formation, ausrichtung: t.ausrichtung, pressing: t.pressing, stil: t.stil, vorgaben: { ...t.vorgaben }, anweisungen: { ...t.anweisungen }, rollen: { ...t.rollen }, elf, bank: [...t.bank], auto: false }); }
  else vorDemSpiel(k, s);
  for (const id of [s.h, s.a]) if (vereine[id].taktik.elf.some(x => !x)) bereiteVor(k, vereine[id]);
  return k;
}

/** Wahrscheinlichkeit für Sieg, Unentschieden und Niederlage nach 90 Minuten, aus den erwarteten Toren beider Teams */
export function aussichten(ich: number, er: number): [number, number, number] {
  const p = (l: number) => { const r = [Math.exp(-l)]; for (let i = 1; i < 12; i++) r.push(r[i - 1] * l / i); return r; }, a = p(ich), b = p(er), r: [number, number, number] = [0, 0, 0];
  a.forEach((x, i) => b.forEach((y, j) => { r[i > j ? 0 : i === j ? 1 : 2] += x * y; })); const n = r[0] + r[1] + r[2]; return r.map(x => x / n) as [number, number, number];
}

export function vorbericht(w: Welt, s: Spiel, partie?: Partie | null) {
  const mein: 0 | 1 = s.h === w.verein ? 0 : 1, er = (1 - mein) as 0 | 1, k = probewelt(w, s, partie), v = k.vereine[k.verein], g = k.vereine[mein ? s.h : s.a];
  const xg = [0, 0], seiten = [{ links: 0, mitte: 0, rechts: 0 }, { links: 0, mitte: 0, rechts: 0 }], arten = [0, 0], leute = new Map<string, number>(); const gefahr = { tiefe: 0, flanken: 0, standards: 0 };
  mitKaderspeicher(() => {
    for (let i = 0; i < PROBEN; i++) {
      const p = neuePartie(k, { ...s, id: `${s.id}/probe${i}` }); while (schritt(k, p) && !p.ende3 && !p.elfer);
      for (const [, , t, , , , x, , art, seite] of p.analyse!.schuesse) {
        const n = x / 1000 / PROBEN; xg[t] += n; if (art >= 4 && art <= 6) { if (t === er) gefahr.standards += n; continue; }
        seiten[t][(['links', 'mitte', 'rechts'] as const)[seite]] += n; arten[t] += n; if (t === er) { if (art === 1 || art === 7) gefahr.tiefe += n; if (art === 2) gefahr.flanken += n; }
      }
      const t = p.teams[er]; for (const m of [...t.elf, ...fertigeMaenner(t)]) leute.set(m.id, (leute.get(m.id) ?? 0) + ((m.xg ?? 0) + (m.xa ?? 0)) / PROBEN);
    }
  });
  const pl = FORMATIONEN[v.taktik.formation], elf = v.taktik.elf.flatMap((id, i) => id ? [{ s: k.spieler[id], pos: pl[i].pos, fit: k.spieler[id].fit }] : []);
  const spieler = (id: string) => { const x = k.spieler[id]; return { id, name: x.name, pos: x.pos, tore: x.stat.tore, vor: x.stat.vor }; };
  const ausfaelle = (id: string) => kader(k, id).filter(x => !einsatzbereit(x)).sort((a, b) => b.gehalt - a.gehalt).slice(0, 5).map(x => ({ id: x.id, name: x.name, grund: x.verletzt ? 'verletzt' : x.sperre ? 'gesperrt' : 'bei der Nationalmannschaft' }));
  return {
    id: s.id, mein, proben: PROBEN, xg: [xg[mein], xg[er]] as [number, number], chancen: aussichten(xg[mein], xg[er]),
    gegner: { id: g.id, name: g.name, formation: formationsname(g.taktik.formation), idee: ideenname(g.taktik.stil), trainer: g.trainer, /** Wie sich der Gegner auf uns einstellt */ plan: matchplan(w, w.vereine[g.id], s)?.text ?? null, ausfaelle: ausfaelle(g.id) },
    /** Woher die Chancen kommen, jeweils aus Sicht der angreifenden Mannschaft */ angriff: seiten[mein], angriffGegner: seiten[er], gefahr,
    gefaehrlich: [...leute].filter(([id]) => k.spieler[id]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, x]) => ({ ...spieler(id), beteiligung: x })),
    muede: elf.filter(x => x.fit < 75).sort((a, b) => a.fit - b.fit).slice(0, 4).map(x => ({ id: x.s.id, name: x.s.name, fit: Math.round(x.fit) })),
    vorschlaege: vorschlaege(v, elf, xg[mein] - xg[er], seiten[er], arten[er], { ...vorgabenVon(g.taktik), pressing: g.taktik.pressing }),
  };
}
export type Vorbericht = ReturnType<typeof vorbericht>;

/**
 * Höchstens zwei Vorschläge. Welche Vorgabe in welcher Lage hilft, ist mit je 700 Spielen gemessen (test/vorbericht.test.ts prüft es nach):
 * Außenseiter fahren tief stehend besser, Favoriten mit schnellem Umschalten oder mehr Risiko, bei gleich starken Teams lohnt Pressing mit ausdauernden Spielern.
 */
function vorschlaege(v: Verein, elf: { s: Welt['spieler'][string]; pos: Pos; fit: number }[], abstand: number, seite: Seitenwert, spiel: number, er: Taktikwerte): Taktikvorschlag[] {
  const t = v.taktik, vg = vorgabenVon(t), l: Taktikvorschlag[] = [], hoch = (x: Stufe) => Math.min(1, x + 1) as Stufe, runter = (x: Stufe) => Math.max(-1, x - 1) as Stufe, frisch = elf.reduce((n, x) => n + x.fit, 0) / elf.length;
  const tief: Taktikvorschlag | null = vg.linie > -1 ? { titel: 'Tiefer stehen', text: 'Weniger Raum hinter der Abwehr nimmt dem Gegner seine besten Chancen. Nach vorn geht dann etwas weniger.', hebel: { feld: 'linie', wert: runter(vg.linie) } } : t.ausrichtung > -1 ? { titel: 'Vorsichtiger ausrichten', text: 'Mehr Spieler bleiben hinter dem Ball.', hebel: { feld: 'ausrichtung', wert: runter(t.ausrichtung) } } : null;
  if (abstand <= -KLAR) { if (tief) l.push({ ...tief, titel: `Gegen einen stärkeren Gegner: ${tief.titel.toLowerCase()}` }); }
  else if (abstand >= KLAR) {
    if (vg.umschalten < 1 && eignung(elf, 'umschalten+') > -0.3) l.push({ titel: 'Als Favorit schnell umschalten', text: 'Nach Ballgewinnen sofort nach vorn, bevor sich der Gegner ordnet.', hebel: { feld: 'umschalten', wert: hoch(vg.umschalten) } });
    else if (t.ausrichtung < 1) l.push({ titel: 'Als Favorit offensiver spielen', text: 'Mehr Spieler vorn bringen mehr Chancen, hinten entstehen dafür Räume.', hebel: { feld: 'ausrichtung', wert: hoch(t.ausrichtung) } });
  } else if (t.pressing > 0) { /* Hoch pressen und tief stehen passt nicht zusammen. */ }
  else if (t.pressing < 1 && frisch >= 85 && eignung(elf, 'pressing+') > 0) l.push({ titel: 'Im engen Spiel mehr pressen', text: 'Deine Spieler haben die Ausdauer dafür. Es kostet Kraft, gerade in der Schlussphase.', hebel: { feld: 'pressing', wert: hoch(t.pressing) } });
  else if (tief) l.push({ ...tief, titel: `Im engen Spiel: ${tief.titel.toLowerCase()}` });
  const antwort = gegenmittel({ ...vg, pressing: t.pressing }, er), felder = Object.entries(antwort?.neu ?? {}) as [Hebel['feld'], Stufe][];
  if (antwort && felder.length === 1 && l[0]?.hebel?.feld !== felder[0][0]) l.push({ titel: `Zum Gegner passen: ${antwort.text}`, text: 'Die beiden Spielweisen treffen dann günstiger aufeinander.', hebel: { feld: felder[0][0], wert: felder[0][1] } });
  // Die rechte Angriffsseite des Gegners trifft auf unseren linken Außenverteidiger.
  const [wo, wert, pos] = seite.rechts > seite.links ? ['links', seite.rechts, 'LV'] as const : ['rechts', seite.links, 'RV'] as const, av = elf.find(x => x.pos === pos);
  if (l.length < 2 && av && wert / (spiel || 1) >= 0.32 && !t.anweisungen[av.s.id]) l.push({ titel: `${av.s.name} absichern lassen`, text: `Der Gegner kommt am ehesten über unsere ${wo === 'links' ? 'linke' : 'rechte'} Seite. Bleibt der Außenverteidiger hinten, wird es dort enger.`, anweisung: av.s.id });
  return l;
}
