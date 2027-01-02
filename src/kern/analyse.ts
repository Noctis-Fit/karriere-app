/**
 * Spielanalyse: schreibt mit, was der Spielkern berechnet, und wertet es aus. Sie beobachtet nur, am Verlauf eines Spiels ändert sie nichts.
 * Spieler sammeln dabei auch Notenpunkte für Pässe, Zweikämpfe und Vorbereitung. Die Noten wirken nach dem Spiel auf die Form (tag.ts).
 * Heatmaps, Passnetz und Laufwege entstehen nur bei Spielen des Nutzers und werden kompakt am Spiel abgelegt.
 */
import { FORMATIONEN } from './formationen.ts';
import { spielweise } from './rollen.ts';
import { minute, type Mann, type Partie, type Zug } from './spiel.ts';
import type { Analysemann, Pos, Spielanalyse, Stufe, Vorgaben, Welt } from './typen.ts';

/** Werte je Spieler. xa und xg stehen in Tausendstel. */
export const WERTE = ['paesse', 'angekommen', 'vorbereitet', 'xa', 'schuesse', 'aufsTor', 'xg', 'tore', 'vorlagen', 'dribblings', 'gelungen', 'zweikaempfe', 'gewonnen', 'balleroberungen', 'ballverluste', 'fouls', 'gefoult', 'paraden'] as const;
export type Wert = (typeof WERTE)[number];
const NR = Object.fromEntries(WERTE.map((x, i) => [x, i])) as Record<Wert, number>;
export const AUSGANG = ['tor', 'gehalten', 'vorbei', 'geblockt', 'pfosten'] as const;
/** Wie ein Abschluss entstanden ist */
export const ENTSTEHUNG = ['Kombination', 'Konter', 'Flanke', 'Distanzschuss', 'Standard', 'Elfmeter', 'Direkter Freistoß', 'Steilpass'] as const;
/** Raster der Heatmap: Felder in der Länge und in der Breite */
export const RASTER = [12, 8] as const;
/** Ein Ballkontakt zählt so viel wie so viele Schritte ohne Ball. */
const KONTAKT = 4;

interface Spur { team: 0 | 1; w: number[]; heat: number[]; /** Summe x, Summe y, Anzahl */ mit: [number, number, number]; ohne: [number, number, number] }
/** Laufende Mitschrift eines Spiels, wird mit der Partie gespeichert */
export interface Mitschrift {
  leute: Record<string, Spur>; netz: Record<string, number>; schuesse: [number, string, 0 | 1, string, number, number, number, number, number, number, string | null][];
  laeufe: [string, 0 | 1, number, number, number, number, 0 | 1][]; verluste: [[number, number], [number, number]]; /** Letzter Ballverlust in der eigenen Hälfte */ offen: { team: 0 | 1; schritt: number } | null; /** Taktik beim Anpfiff */ anfang?: Spielanalyse['anfang'];
}
export const beginne = (): Mitschrift => ({ leute: {}, netz: {}, schuesse: [], laeufe: [], verluste: [[0, 0], [0, 0]], offen: null });

interface Vorher { x: number; y: number; halter: string | null; geber: string | null; konter: boolean; standard: boolean; steil: boolean; besitz: 0 | 1; ereignisse: number }
/** Nach einer Pause stößt das andere Team an (siehe `rechne` in spiel.ts). */
const vorBesitz = (p: Partie): 0 | 1 => p.pause ? (p.besitz ? 0 : 1) : p.besitz;
/** Merkt sich die Lage vor einem Schritt. Im Elfmeterschießen wird nicht mitgeschrieben. */
export const vorSchritt = (p: Partie): Vorher | null => p.elfer ? null : { x: p.pause ? 0.5 : p.ballX, y: p.pause ? 0.5 : p.ballY, halter: p.pause ? null : p.halter, geber: p.pause ? null : p.vorher, konter: p.konter, standard: p.ruhe === 'ecke' || p.ruhe === 'freistoss' || p.ruhe === 'indirekt', steil: p.frei === 2, besitz: vorBesitz(p), ereignisse: p.ereignisse.length };

/**
 * Notenpunkte je Aktion. Sie gleichen sich im Mittel aus: Was ein durchschnittlicher Spieler einer Position je Schritt sammelt, wird in ALLTAG
 * wieder abgezogen. So bleibt der Notenschnitt, an dem Form und Entwicklung geeicht sind, unverändert.
 */
const PUNKTE = { pass: 0.004, fehlpass: -0.03, xa: 0.7, dribbling: 0.05, dribblingWeg: -0.04, abwehr: 0.05, abwehrWeg: -0.04, eroberung: 0.02, foul: -0.03 };
const ALLTAG: Record<Pos, number> = { TW: 0.00026, IV: 0.00055, RV: 0.0003, LV: 0.00033, DM: 0.00039, ZM: 0.00039, OM: 0.0004, RA: 0.00025, LA: 0.00026, ST: 0.00025 };

const PASS = new Set<Zug['art']>(['pass', 'steil', 'lang', 'flanke']), prozent = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 100);
const feld = (x: number, y: number) => Math.min(RASTER[0] - 1, Math.max(0, Math.floor(x * RASTER[0]))) * RASTER[1] + Math.min(RASTER[1] - 1, Math.max(0, Math.floor(y * RASTER[1])));

/** Spieler auf dem Feld oder schon ausgewechselt */
function im(p: Partie, i: 0 | 1, id: string): Mann | undefined {
  const t = p.teams[i] as Partie['teams'][0] & { fertige?: Mann[] }; for (const m of t.elf) if (m.id === id) return m;
  if (t.fertige) for (const m of t.fertige) if (m.id === id) return m;
}
const torVon = (p: Partie, vor: Vorher, q: Zug) => q.ausgang === 'tor' ? p.ereignisse.slice(vor.ereignisse).find(e => e.art === 'tor' && e.spieler === q.von) : undefined;
/** Wer den Abschluss vorbereitet hat. Elfmeter und direkte Freistöße haben keinen Vorbereiter. */
const vorbereiter = (p: Partie, vor: Vorher, q: Zug, geber: string | null, nehmer: string | null) => torVon(p, vor, q)?.vorlage ?? (!q.elfmeter && !q.freistoss && nehmer === q.von && geber !== q.von ? geber : null);
const foulZurueck = (p: Partie) => p.zug.some(q => q.art === 'var' && q.text === 'Kein Elfmeter'), kopfverletzung = (p: Partie) => p.zug.some(q => q.art === 'behandlung' && q.text === 'Kopfverletzung');

/** Noten, xG und xA aus dem letzten Schritt. Läuft in jedem ausführlich berechneten Spiel und bleibt deshalb schlank. */
export function bewerte(p: Partie, vor: Vorher) {
  // Der Abzug kommt gesammelt alle zehn Schritte, das spart Rechenzeit.
  if (p.schritt % 10 === 0) for (const t of p.teams) { const pl = FORMATIONEN[t.formation]; for (const m of t.elf) m.note -= ALLTAG[pl[m.platz].pos] * 10; }
  let geber = vor.geber, nehmer = vor.halter;
  for (const q of p.zug) {
    const pass = PASS.has(q.art), dribbling = q.art === 'dribbling', g = (1 - q.team) as 0 | 1;
    if (pass) { punkte(p, q.team, q.von, q.ok ? PUNKTE.pass : PUNKTE.fehlpass); if (q.ok) { geber = q.von; nehmer = q.an ?? null; } }
    else if (dribbling) { punkte(p, q.team, q.von, q.ok ? PUNKTE.dribbling : PUNKTE.dribblingWeg); punkte(p, g, q.gegner, q.ok ? PUNKTE.abwehrWeg : PUNKTE.abwehr); }
    else if (q.art === 'foul') { if (!foulZurueck(p)) punkte(p, g, q.gegner, PUNKTE.foul); }
    else if (q.ausgang && !q.zurueck) {
      const xg = q.xg ?? 0, m = im(p, q.team, q.von), v = vorbereiter(p, vor, q, geber, nehmer), k = v && im(p, q.team, v);
      if (m) m.xg = (m.xg ?? 0) + xg; if (k) { k.xa = (k.xa ?? 0) + xg; if (q.ausgang !== 'tor') k.note += PUNKTE.xa * xg; }
    }
    if ((pass || dribbling) && !q.ok && q.gegner && !q.aus && !kopfverletzung(p)) punkte(p, g, q.gegner, PUNKTE.eroberung);
  }
}
function punkte(p: Partie, t: 0 | 1, id: string | undefined, n: number) { const m = id && (im(p, t, id) ?? im(p, (1 - t) as 0 | 1, id)); if (m) m.note += n; }

/** Schreibt die Züge des letzten Schritts mit, nur bei Spielen des Nutzers. */
export function erfasse(p: Partie, a: Mitschrift, vor: Vorher) {
  // Nur wenige Spieler sind an einem Schritt beteiligt. Suchen ist deshalb schneller als ein Verzeichnis aller Spieler.
  const teamVon = (id: string): 0 | 1 | undefined => im(p, 0, id) ? 0 : im(p, 1, id) ? 1 : undefined, mannVon = (id: string) => im(p, 0, id) ?? im(p, 1, id);
  const spur = (id: string): Spur => a.leute[id] ??= { team: teamVon(id)!, w: WERTE.map(() => 0), heat: Array(RASTER[0] * RASTER[1]).fill(0), mit: [0, 0, 0], ohne: [0, 0, 0] };
  const zaehle = (id: string | undefined, k: Wert, n = 1) => { if (id && (a.leute[id] || mannVon(id))) spur(id).w[NR[k]] += n; };
  /** Ort aus Sicht des Teams, für das der Spieler antritt */
  const sicht = (t: 0 | 1, x: number, y: number): [number, number] => t ? [1 - x, 1 - y] : [x, y];
  const kontakt = (id: string | undefined, x: number, y: number) => { if (!id || !(a.leute[id] || mannVon(id))) return; const s = spur(id); s.heat[feld(...sicht(s.team, x, y))] += KONTAKT; };
  orte(p, a, vor, spur);

  let x = vor.x, y = vor.y, geber = vor.geber, nehmer = vor.halter; /** Letzte Aktion vor dem Abschluss */ let davor: Zug | null = null;
  const zurueckgenommen = foulZurueck(p), kopf = kopfverletzung(p);
  p.zug.forEach((q, i) => {
    const von: [number, number] = [x, y];
    if (PASS.has(q.art)) {
      zaehle(q.von, 'paesse'); kontakt(q.von, ...von);
      if (q.ok) {
        zaehle(q.von, 'angekommen'); kontakt(q.an, q.x, q.y); geber = q.von; nehmer = q.an ?? null;
        if (q.an && q.an !== q.von) { const k = [q.von, q.an].sort().join('>'); a.netz[k] = (a.netz[k] ?? 0) + 1; }
      }
      if (q.art === 'steil' && q.an) { const s = spur(q.an), o = platz(p, q.team, q.an, ...von); if (o) lauf(a, q.an, 0, o, sicht(s.team, q.x, q.y), q.ok && p.zug[i + 1]?.art !== 'abseits'); }
    } else if (q.art === 'dribbling') {
      zaehle(q.von, 'dribblings'); zaehle(q.von, 'zweikaempfe'); zaehle(q.gegner, 'zweikaempfe'); kontakt(q.von, ...von); kontakt(q.von, q.x, q.y);
      if (q.ok) { zaehle(q.von, 'gelungen'); zaehle(q.von, 'gewonnen'); } else zaehle(q.gegner, 'gewonnen');
      lauf(a, q.von, 1, sicht(q.team, ...von), sicht(q.team, q.x, q.y), q.ok);
    } else if (q.art === 'foul' && !zurueckgenommen) { zaehle(q.von, 'gefoult'); zaehle(q.gegner, 'fouls'); }
    else if (q.art === 'klaerung') kontakt(q.von, ...von);
    else if (q.ausgang && !q.zurueck) abschluss(q, q.ab ?? von);
    if ((PASS.has(q.art) || q.art === 'dribbling') && !q.ok && !kopf) {
      if (q.gegner && !q.aus) zaehle(q.gegner, 'balleroberungen');
      if (p.besitz !== q.team) { zaehle(q.von, 'ballverluste'); if (sicht(q.team, ...von)[0] < 0.5) { a.verluste[q.team][0]++; a.offen = { team: q.team, schritt: p.schritt }; } }
    }
    if (PASS.has(q.art) || q.art === 'dribbling') davor = q; x = q.x; y = q.y;
  });
  if (a.offen && (a.offen.team === p.besitz || p.schritt - a.offen.schritt > 3)) a.offen = null;

  function abschluss(q: Zug, [sx, sy]: [number, number]) {
    const xg = q.xg ?? 0, tor = q.ausgang === 'tor', e = torVon(p, vor, q);
    const vorarbeit = vorbereiter(p, vor, q, geber, nehmer), xt = Math.round(xg * 1000);
    if (vorarbeit) { zaehle(vorarbeit, 'vorbereitet'); zaehle(vorarbeit, 'xa', xt); }
    zaehle(q.von, 'schuesse'); zaehle(q.von, 'xg', xt); kontakt(q.von, sx, sy); if (tor || q.ausgang === 'gehalten') zaehle(q.von, 'aufsTor'); if (tor) zaehle(q.von, 'tore'); if (e?.vorlage) zaehle(e.vorlage, 'vorlagen');
    const t = p.teams[1 - q.team], tw = t.elf.find(m => FORMATIONEN[t.formation][m.platz].pos === 'TW'); if (q.ausgang === 'gehalten') zaehle(tw?.id, 'paraden');
    // Vor einem Distanzschuss gab es in diesem Schritt nur kurze Pässe oder gar keine Aktion.
    const art = q.elfmeter ? 5 : q.freistoss ? 6 : vor.standard ? 4 : vor.konter ? 1 : q.art === 'kopfball' ? 2 : !davor || davor.kurz ? 3 : vor.steil ? 7 : 0;
    // Die Seite richtet sich danach, von wo die letzte Aktion kam, nicht nach dem Schussort.
    const [ox, oy] = sicht(q.team, sx, sy), vonY = davor && !davor.kurz && p.zug.indexOf(davor) > 0 ? sicht(q.team, 0, p.zug[p.zug.indexOf(davor) - 1].y)[1] : davor && !davor.kurz ? sicht(q.team, 0, vor.y)[1] : oy;
    a.schuesse.push([p.schritt, minute(p), q.team, q.von, prozent(ox), prozent(oy), xt, AUSGANG.indexOf(q.ausgang!), art, vonY < 0.32 ? 0 : vonY > 0.68 ? 2 : 1, vorarbeit]);
    if (a.offen && a.offen.team !== q.team) { a.verluste[a.offen.team][1] += xt; a.offen = null; }
  }
}
const lauf = (a: Mitschrift, id: string, art: 0 | 1, [x1, y1]: [number, number], [x2, y2]: [number, number], ok: boolean) => { if (Math.hypot((x2 - x1) * 105, (y2 - y1) * 68) > 4) a.laeufe.push([id, art, prozent(x1), prozent(y1), prozent(x2), prozent(y2), ok ? 1 : 0]); };

/** Wo ein Spieler ungefähr steht, wenn der Ball bei x, y ist. Dieselbe Verschiebung wie in der 2D-Ansicht (buehne.ts), aus Sicht des eigenen Teams. */
function platz(p: Partie, t: 0 | 1, id: string, x: number, y: number): [number, number] | null {
  const team = p.teams[t], m = team.elf.find(m => m.id === id); return m ? stand(p, t, m, t ? 1 - x : x, t ? 1 - y : y, true) : null;
}
function stand(p: Partie, t: 0 | 1, m: Mann, bx: number, by: number, am: boolean): [number, number] {
  const team = p.teams[t], q = FORMATIONEN[team.formation][m.platz], k = team.k.m[m.id], st = k ? spielweise(k) : null, lx = st?.x ?? 0;
  if (q.pos === 'TW') return [0.025 + bx * (0.07 + lx * 2), 0.5 + (by - 0.5) * 0.16];
  const v = team.vorgaben, hinten = q.x < 0.36, anw = team.anweisungen[m.id], schub = lx + (anw === 'offensiver' ? 0.06 : anw === 'defensiver' ? -0.06 : 0);
  return [Math.min(0.95, Math.max(0.06, q.x * 0.72 + bx * 0.46 - 0.12 + (am ? 0.07 + schub + (bx > 0.32 ? 0.016 * (st?.tiefe ?? 1) * q.x : 0) : -0.05 + team.pressing * (0.02 + q.x * 0.05)) + v.linie * (hinten ? 0.055 : am ? 0.015 : 0.03) + team.ausrichtung * (hinten ? 0.012 : 0.03))),
    Math.min(0.97, Math.max(0.03, 0.5 + (q.y - 0.5) * (am ? 0.93 + v.breite * 0.09 : 0.74 + v.breite * 0.05) + (by - 0.5) * 0.22 + (am ? (st?.innen ?? 0) * Math.sign(0.5 - q.y) : 0)))];
}
/** Standorte aller Spieler in diesem Schritt, gemessen am mittleren Ort des Balls */
function orte(p: Partie, a: Mitschrift, vor: Vorher, spur: (id: string) => Spur) {
  const l = [vor, ...p.zug.filter(q => !q.ausgang)], ballX = l.reduce((n, q) => n + q.x, 0) / l.length, ballY = l.reduce((n, q) => n + q.y, 0) / l.length;
  for (const t of [0, 1] as const) {
    const bx = t ? 1 - ballX : ballX, by = t ? 1 - ballY : ballY, am = vor.besitz === t;
    for (const m of p.teams[t].elf) { const s = spur(m.id), [x, y] = stand(p, t, m, bx, by, am), l = am ? s.mit : s.ohne; s.heat[feld(x, y)]++; l[0] += x; l[1] += y; l[2]++; a.leute[m.id] = s; }
  }
}

/** Kürzt die Mitschrift für den Spielstand. `noten` sind die endgültigen Noten nach dem Spiel, vorher gilt die laufende Note. */
export function analysiereSpiel(w: Welt, p: Partie, minuten: Map<string, number>, noten?: Map<string, number>): Spielanalyse | undefined {
  const a = p.analyse; if (!a) return;
  const leute: Analysemann[] = [], nr = new Map<string, number>(), mitte = ([x, y, n]: [number, number, number], sonst: [number, number]): [number, number] => n ? [prozent(x / n), prozent(y / n)] : sonst;
  for (const i of [0, 1] as const) {
    const t = p.teams[i] as Partie['teams'][0] & { fertige?: Mann[] }, pl = FORMATIONEN[t.formation];
    for (const m of [...t.elf, ...t.fertige ?? []].sort((a, b) => +!!a.seit - +!!b.seit || a.platz - b.platz)) {
      const s = a.leute[m.id], x = w.spieler[m.id]; if (!s || !x) continue; const hoch = Math.max(1, ...s.heat), mit = mitte(s.mit, [prozent(pl[m.platz].x), prozent(pl[m.platz].y)]);
      nr.set(m.id, leute.length); leute.push({ id: m.id, name: x.name, nr: x.nr, pos: pl[m.platz].pos, team: i, min: minuten.get(m.id) ?? 0, ...(m.seit && { ein: true as const }), note: Math.round((noten?.get(m.id) ?? Math.max(3, Math.min(10, m.note))) * 10) / 10, fit: Math.round(m.fit), w: s.w, heat: s.heat.map(n => Math.ceil(n / hoch * 35).toString(36)).join(''), mit, ohne: mitte(s.ohne, mit) });
    }
  }
  const n = (id: string | null) => id ? nr.get(id) ?? -1 : -1;
  return {
    leute, ende: [Math.min(p.ende1, p.schritt), p.spielende ?? p.schritt], schuesse: a.schuesse.map(([s, min, t, wer, x, y, xg, aus, art, seite, v]) => [s, min, t, n(wer), x, y, xg, aus, art, seite, n(v)]),
    netz: Object.entries(a.netz).map(([k, z]) => { const [x, y] = k.split('>'); return [n(x), n(y), z] as [number, number, number]; }).filter(([x, y]) => x >= 0 && y >= 0), laeufe: a.laeufe.flatMap(([id, ...r]) => nr.has(id) ? [[n(id), ...r] as Spielanalyse['laeufe'][0]] : []), verluste: a.verluste, ...(a.anfang && { anfang: a.anfang }),
    taktik: p.teams.map(t => ({ formation: t.formation, ausrichtung: t.ausrichtung, pressing: t.pressing, ...(t.stil && { stil: t.stil }), vorgaben: { ...t.vorgaben } })),
  };
}

export type Hebel = { feld: keyof Vorgaben | 'pressing' | 'ausrichtung'; wert: Stufe };
/** Ein Fund der Schwächenanalyse. `hebel` ist eine Vorgabe, die im Spielkern genau dagegen wirkt (taktikwirkung.ts). */
export interface Befund { titel: string; text: string; rat: string; hebel?: Hebel; schwere: number }
const komma = (x: number, n = 1) => x.toFixed(n).replace('.', ',');
/** Schwächen eines Teams aus den Zahlen des Spiels, die deutlichsten zuerst. Jeder Fund nennt die Zahlen, auf denen er beruht. */
export function schwaechen(a: Spielanalyse, team: 0 | 1): Befund[] {
  const l: Befund[] = [], g = 1 - team, t = a.taktik[team], v = t.vorgaben, xg = (f: (s: Spielanalyse['schuesse'][0]) => boolean, seite = g) => a.schuesse.reduce((n, s) => n + (s[2] === seite && f(s) ? s[6] / 1000 : 0), 0);
  const ich = a.leute.filter(m => m.team === team), summe = (k: Wert) => ich.reduce((n, m) => n + m.w[NR[k]], 0), runter = (x: Stufe) => Math.max(-1, x - 1) as Stufe, hoch = (x: Stufe) => Math.min(1, x + 1) as Stufe;
  const fund = (schwere: number, titel: string, text: string, rat: string, feld?: Hebel['feld'], wert?: Stufe) => { const jetzt = feld && (feld === 'pressing' || feld === 'ausrichtung' ? t[feld] : v[feld]); l.push({ schwere, titel, text, rat, ...(feld && wert !== undefined && jetzt !== wert && { hebel: { feld, wert } }) }); };
  const spiel = xg(s => s[8] !== 5 && s[8] !== 6 && s[8] !== 4), alle = xg(() => true);

  // Unsere linke Seite ist aus Sicht des Gegners die rechte.
  const seiten = [2, 1, 0].map(c => xg(s => s[8] !== 5 && s[8] !== 6 && s[8] !== 4 && s[9] === c)), c = seiten.indexOf(Math.max(...seiten));
  if (seiten[c] >= 0.55 && seiten[c] / spiel >= 0.5) fund(seiten[c], ['Die linke Seite war offen', 'Das Zentrum war offen', 'Die rechte Seite war offen'][c], `Von ${komma(spiel)} xG des Gegners aus dem Spiel entstanden ${komma(seiten[c])} ${['über die linke Abwehrseite', 'durch die Mitte', 'über die rechte Abwehrseite'][c]}.`, c === 1 ? 'Eine tiefere Abwehrlinie hält die Mitte dichter.' : 'Eine defensivere Ausrichtung sichert die Außen ab, kostet aber etwas Torgefahr.', ...(c === 1 ? ['linie', runter(v.linie)] : ['ausrichtung', runter(t.ausrichtung)]) as [Hebel['feld'], Stufe]);
  const tiefe = xg(s => s[8] === 1 || s[8] === 7); if (tiefe >= 0.45 && tiefe / alle >= 0.3) fund(tiefe * 1.1, 'Anfällig hinter der Abwehr', `Konter und Steilpässe brachten dem Gegner ${komma(tiefe)} xG.`, v.linie < 0 ? 'Die Abwehr steht schon tief. Schnellere Verteidiger oder weniger Pressing nehmen dem Gegner den Raum.' : 'Eine tiefere Abwehrlinie lässt weniger Raum für Steilpässe.', 'linie', runter(v.linie));
  const [zahl, danach] = a.verluste[team]; if (danach >= 400) fund(danach / 1000 * 1.2, 'Teure Ballverluste', `${zahl} Ballverluste in der eigenen Hälfte, unmittelbar danach ${komma(danach / 1000)} xG für den Gegner.`, 'Eine defensivere Ausrichtung lässt nach Ballverlusten mehr Spieler hinter dem Ball.', 'ausrichtung', runter(t.ausrichtung));
  const flanken = xg(s => s[8] === 2); if (flanken >= 0.45 && flanken / alle >= 0.3) fund(flanken, 'Flanken nicht verteidigt', `Nach Flanken kam der Gegner auf ${komma(flanken)} xG.`, 'Eine defensivere Ausrichtung sichert die Außen ab, kostet aber Torgefahr. Kopfballstarke Innenverteidiger helfen im Strafraum.', 'ausrichtung', runter(t.ausrichtung)); // Eine tiefere Linie allein hilft nicht: Der Gegner antwortet mit mehr Flügelspiel.
  const standard = xg(s => s[8] === 4 || s[8] === 6); if (standard >= 0.45) fund(standard, 'Schwach bei Standards', `Ecken und Freistöße brachten dem Gegner ${komma(standard)} xG. Eigene Fouls: ${summe('fouls')}.`, 'Vorsichtigere Zweikämpfe geben dem Gegner weniger Freistöße.', 'haerte', runter(v.haerte));
  if (a.ende[1] - a.ende[0] > 90) {
    // Letzte Viertelstunde: 45 Schritte vor dem Ende des Spiels
    const spaet = xg(s => s[0] > a.ende[1] - 45), muede = ich.filter(m => m.fit < 60 && m.min >= 80); if (spaet >= 0.4 && spaet / alle >= 0.3) fund(spaet * 1.1, 'Am Ende nachgelassen', `In der letzten Viertelstunde kam der Gegner auf ${komma(spaet)} xG.${muede.length ? ` Müde waren vor allem ${muede.sort((a, b) => a.fit - b.fit).slice(0, 3).map(m => m.name).join(', ')}.` : ''}`, 'Früher wechseln und weniger pressen spart Kraft.', 'pressing', runter(t.pressing));
  }
  const vorn = xg(() => true, team), schuesse = summe('schuesse'), tore = summe('tore');
  if (vorn < 0.8 && a.ende[1] > 200) fund(0.9 - vorn / 2, 'Zu wenig Torgefahr', `Nur ${schuesse} ${schuesse === 1 ? 'Schuss' : 'Schüsse'} und ${komma(vorn)} xG.`, 'Eine offensivere Ausrichtung bringt mehr Spieler nach vorn, öffnet aber hinten Räume.', 'ausrichtung', hoch(t.ausrichtung));
  if (vorn - tore >= 1.2) { const m = [...ich].sort((x, y) => (y.w[NR.xg] / 1000 - y.w[NR.tore]) - (x.w[NR.xg] / 1000 - x.w[NR.tore]))[0]; fund((vorn - tore) * 0.6, 'Chancen vergeben', `${tore} ${tore === 1 ? 'Tor' : 'Tore'} aus ${komma(vorn)} xG. Am meisten liegen ließ ${m.name} mit ${komma(m.w[NR.xg] / 1000)} xG und ${m.w[NR.tore]} ${m.w[NR.tore] === 1 ? 'Tor' : 'Toren'}.`, 'Das ist oft Pech und gleicht sich über mehrere Spiele aus. Hält es an, lohnt ein Blick auf den Abschluss der Stürmer.'); }
  const quote = summe('angekommen') / (summe('paesse') || 1); if (quote < 0.895 && summe('paesse') > 150) fund(0.5 + (0.895 - quote) * 6, 'Ungenaues Passspiel', `Nur ${Math.round(quote * 100)} % der Pässe kamen an.`, 'Kürzere Pässe sind sicherer.', 'passweg', runter(v.passweg));
  const tief = ich.filter(m => m.min >= 45 && m.note <= 5.6).sort((x, y) => x.note - y.note)[0]; if (tief) { const z = tief.w[NR.zweikaempfe], b = tief.w[NR.ballverluste]; fund(0.35 + (5.6 - tief.note) * 0.4, `Schwacher Tag von ${tief.name}`, `Note ${komma(tief.note)}, ${tief.w[NR.gewonnen]} von ${z} Zweikämpfen gewonnen, ${b} ${b === 1 ? 'Ballverlust' : 'Ballverluste'}.`, 'Ein einzelnes schlechtes Spiel sagt wenig. Bleibt es dabei, hilft eine Pause.'); }
  return l.sort((x, y) => y.schwere - x.schwere).slice(0, 4);
}
