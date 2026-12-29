/**
 * Der Nutzer als Nationaltrainer. Das Amt gibt es nur ohne Verein: Wer einen Verein übernimmt, legt es nieder.
 * Der Nationaltrainer nominiert den Kader, stellt auf und spielt die Turnierspiele live. Der Verband misst ihn an der Weltrangliste.
 */
import { besteElf } from './aufstellung.ts';
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { abstellGrund, ABREISE, kandidaten, KADER, landeswelt, landname, niveauVon, planeRunden, werte } from './turnier.ts';
import { ausgaben, gesperrt, WETTKAMPF } from './turnierdaten.ts';
import type { Partie } from './spiel.ts';
import type { Laenderspiel, Turnier, Welt } from './typen.ts';
import { nachricht } from './welt.ts';
import { gibLandFrei, landIstFrei, uebergibLand } from './trainerwelt.ts';
import { streuwert, Zufall } from './zufall.ts';
import { gesperrt as amtRuht } from './trainerteam.ts';

const BERATER = 'Dein Berater', VERBAND = 'Verband', STELLEN = 8, SPERRE = 700;
const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const landesstaerke = (w: Welt, land: string) => niveauVon(w.nationen![land].punkte);
const lohn = (n: number) => Math.max(40_000, Math.round(180_000 * Math.exp((n - 62) * 0.12) / 10_000) * 10_000);
/** Nominierung oder Turnier laufen gerade. In dieser Zeit wechselt kein Verband den Trainer. */
export const beschaeftigt = (w: Welt, land: string) => (w.turniere ?? []).some(t => t.phase !== 'fertig' && Object.keys(t.kader).length && t.gruppen.flat().includes(land) && !t.raus.includes(land));
export const turnierVon = (w: Welt, land = w.nationaltrainer?.land) => (w.turniere ?? []).filter(t => land && t.phase !== 'fertig' && t.gruppen.flat().includes(land) && !t.raus.includes(land)).sort((a, b) => a.beginn.localeCompare(b.beginn))[0] ?? null;
/** Das Turnier, für das der eigene Kader schon benannt ist */
export const eigenesTurnier = (w: Welt) => { const t = turnierVon(w); return t && t.kader[w.nationaltrainer!.land] ? t : null; };
export const darfNominieren = (w: Welt) => { const t = eigenesTurnier(w); return !!t && t.phase === 'gruppen' && w.datum < plusTage(t.beginn, -ABREISE); };
export const eigenesLaenderspiel = (w: Welt): Laenderspiel | null => { const l = w.nationaltrainer?.land; return l && eigenesTurnier(w)?.spiele.find(s => !s.erg && s.datum <= w.datum && (s.h === l || s.a === l)) || null; };

// ---------- Stellen und Angebote ----------
const erfolg = (w: Welt, land: string) => klemme(0.65 - (landesstaerke(w, land) - 2 - w.ruf!) * 0.08, 0.03, 0.95);
const frueher = (w: Welt, land: string) => w.laufbahn!.some(l => l.land === land && l.bis && tageZwischen(l.bis, w.datum) < SPERRE);
export const verbandschance = (w: Welt, land: string) => { const q = erfolg(w, land); return q > 0.6 ? 'gut' as const : q > 0.25 ? 'offen' as const : 'gering' as const; };
/** Hält einige Stellen offen, die zum Ruf passen. Wer keinen Verein hat, findet immer eine Auswahl. */
export function oeffneVerbaende(w: Welt, z: Zufall) {
  if (!w.nationen || w.verein || w.nationaltrainer) return; const v = w.verband ??= { stellen: [], angebote: [] };
  v.stellen = v.stellen.filter(s => s.bis > w.datum && !beschaeftigt(w, s.land)); const drin = new Set(v.stellen.map(s => s.land));
  const l = Object.keys(w.nationen).filter(x => !drin.has(x) && !frueher(w, x) && !beschaeftigt(w, x) && !gesperrt(x, +w.datum.slice(0, 4))).map(x => ({ x, a: landesstaerke(w, x) - w.ruf! })).filter(x => x.a > -26 && x.a < 7);
  while (v.stellen.length < STELLEN && l.length) { const y = z.gewichtet(l, x => Math.exp(-(((x.a + 5) / 8) ** 2)) * (landIstFrei(w, x.x) ? 25 : 1)); l.splice(l.indexOf(y), 1); const bis = plusTage(w.datum, z.zahl(35, 90)); gibLandFrei(w, y.x, bis); v.stellen.push({ land: y.x, bis }); }
}
function biete(w: Welt, land: string, z: Zufall, warum: string) {
  const a = { id: w.zaehler++, land, jahre: z.zahl(2, 3), gehalt: lohn(landesstaerke(w, land)), frist: plusTage(w.datum, 14) }; w.verband!.angebote.push(a);
  nachricht(w, `${landname(w, land)} sucht einen Nationaltrainer`, `${warum} Der Verband bietet dir das Amt des Nationaltrainers für ${a.jahre} Jahre an. Das Angebot gilt bis ${zeige(a.frist)}. Du findest es unter „Karriere“.`, true, BERATER);
}
/** Einmal pro Woche: Antworten auf Bewerbungen, neue Stellen und Angebote. */
export function verbandswoche(w: Welt, z: Zufall) {
  if (!w.nationen) return; if (w.verein || w.nationaltrainer) { delete w.verband; if (w.nationaltrainer) vertragspruefung(w); return; }
  oeffneVerbaende(w, z); const v = w.verband!; v.angebote = v.angebote.filter(a => a.frist > w.datum && !beschaeftigt(w, a.land));
  for (const s of v.stellen) if (s.antwortAm && s.antwortAm <= w.datum) {
    delete s.antwortAm; s.abgelehnt = true; if (v.angebote.some(a => a.land === s.land)) continue;
    if (z.chance(erfolg(w, s.land))) biete(w, s.land, z, 'Deine Bewerbung war erfolgreich.'); else nachricht(w, `Absage: ${landname(w, s.land)}`, 'Der Verband hat sich für einen anderen Trainer entschieden.', false, BERATER);
  }
  const offen = v.stellen.filter(s => !s.abgelehnt && !s.antwortAm && !v.angebote.some(a => a.land === s.land) && erfolg(w, s.land) > 0.45);
  if (offen.length && v.angebote.length < 2 && z.chance(0.12)) biete(w, z.aus(offen).land, z, 'Ein Verband hat sich bei mir gemeldet.');
}
export function bewirbVerband(w: Welt, land: string) {
  if (amtRuht(w)) throw new Error('Während deiner Sperre stellt dich kein Verband ein.');
  const s = w.verband?.stellen.find(x => x.land === land); if (w.verein) throw new Error('Nationaltrainer kannst du nur ohne Verein werden.'); if (!s) throw new Error('Diese Stelle ist nicht mehr frei.');
  if (s.antwortAm) throw new Error('Du hast dich dort schon beworben.'); if (s.abgelehnt) throw new Error('Dieser Verband hat sich schon entschieden.'); s.antwortAm = plusTage(w.datum, 3); if (s.bis < plusTage(w.datum, 12)) s.bis = plusTage(w.datum, 12);
}
export function lehneVerbandAb(w: Welt, id: number) { const v = w.verband, a = v?.angebote.find(x => x.id === id); if (!v || !a) return; v.angebote = v.angebote.filter(x => x !== a); const s = v.stellen.find(x => x.land === a.land); if (s) s.abgelehnt = true; }
export function uebernimmLand(w: Welt, id: number) {
  if (amtRuht(w)) throw new Error('Während deiner Sperre stellt dich kein Verband ein.');
  const a = w.verband?.angebote.find(x => x.id === id); if (w.verein) throw new Error('Nationaltrainer kannst du nur ohne Verein werden.'); if (!a || a.frist < w.datum || w.nationaltrainer || beschaeftigt(w, a.land)) throw new Error('Dieses Angebot gilt nicht mehr.');
  const jahr = +w.datum.slice(0, 4) + a.jahre; w.nationaltrainer = { land: a.land, seit: w.datum, bis: `${jahr}-07-31`, gehalt: a.gehalt, vertrauen: 60, s: 0, u: 0, n: 0, taktik: { formation: '4-2-3-1', ausrichtung: 0, pressing: 0, elf: Array(11).fill(null), bank: [], anweisungen: {}, auto: false } };
  uebergibLand(w, a.land); delete w.verband; w.jobs = []; w.laufbahn!.push({ verein: '', land: a.land, von: w.datum }); if (w.berater) w.berater.auftrag = 'ruhig';
  const t = naechstes(w); nachricht(w, `Willkommen als Nationaltrainer von ${landname(w, a.land)}`, `Dein Vertrag läuft bis ${zeige(w.nationaltrainer.bis)}. ${t ? `Unser Ziel ist: ${t.name}, ab ${zeige(t.beginn)}. ` : ''}Zwei Wochen vor einem Turnier benennst du den Kader. Bis dahin kannst du die Zeit weiterlaufen lassen.`, false, VERBAND);
}
/** Nächstes Turnier, an dem das Land teilnehmen kann. `sicher`: Es ist ausgelost und das Land dabei. */
export function naechstes(w: Welt): { name: string; beginn: string; ort: string; sicher: boolean } | null {
  const n = w.nationaltrainer; if (!n) return null; const t = turnierVon(w); if (t) return { name: t.name, beginn: t.beginn, ort: t.ort, sicher: true };
  const jahr = +w.datum.slice(0, 4), k = w.nationen![n.land].konf, a = [0, 1, 2, 3, 4].flatMap(i => ausgaben(jahr + i)).filter(a => a.beginn > w.datum && !w.turniere!.some(t => t.id === `${a.art}${a.jahr}`) && (a.art === 'wm' || WETTKAMPF[a.art].konf === k)).sort((x, y) => x.beginn.localeCompare(y.beginn))[0];
  return a ? { name: `${WETTKAMPF[a.art].name} ${a.jahr}`, beginn: a.beginn, ort: a.ort, sicher: a.gastgeber.includes(n.land) && a.art !== 'em' } : null;
}
/** Beendet das Amt. Aufgerufen bei Rücktritt, Entlassung und beim Wechsel zu einem Verein. */
export function legeNieder(w: Welt, grund: string) { if (!w.nationaltrainer) return; const l = w.laufbahn!.at(-1)!; l.bis = w.datum; l.grund = grund; const land = w.nationaltrainer.land; delete w.nationaltrainer; gibLandFrei(w, land, plusTage(w.datum, 35)); }
export function tritAlsNationaltrainerZurueck(w: Welt) { const n = w.nationaltrainer; if (!n) throw new Error('Du bist kein Nationaltrainer.'); legeNieder(w, 'Zurückgetreten'); w.ruf = w.ruf! - 0.5; nachricht(w, 'Dein Rücktritt', `Du bist nicht mehr Nationaltrainer von ${landname(w, n.land)}. Ich suche jetzt eine neue Aufgabe für dich.`, false, BERATER); }
function entlasse(w: Welt, grund: string) { const n = w.nationaltrainer!; legeNieder(w, 'Entlassen'); w.ruf = w.ruf! - 1.5; nachricht(w, `${landname(w, n.land)} trennt sich von dir`, `${grund} Wir danken dir für deine Arbeit.`, true, VERBAND); }
function vertragspruefung(w: Welt) {
  const n = w.nationaltrainer!; if (n.bis >= w.datum || eigenesTurnier(w)) return;
  if (n.vertrauen < 45) { const land = n.land; legeNieder(w, 'Vertrag ausgelaufen'); nachricht(w, 'Dein Vertrag ist ausgelaufen', `Der Verband ${landname(w, land)} verlängert nicht mit dir. Ich suche jetzt eine neue Aufgabe für dich.`, true, BERATER); return; }
  n.bis = `${+w.datum.slice(0, 4) + 2}-07-31`; n.gehalt = Math.round(n.gehalt * 1.1 / 10_000) * 10_000; nachricht(w, 'Der Verband verlängert deinen Vertrag', `Wir sind mit dir zufrieden. Dein neuer Vertrag läuft bis ${zeige(n.bis)}. Wenn du etwas anderes vorhast, kannst du jederzeit zurücktreten.`, true, VERBAND);
}

// ---------- Kader ----------
const vorschlag = (w: Welt, t: Turnier) => { const n = w.nationaltrainer!, k = landeswelt(w, t, [n.land]); Object.assign(n.taktik, besteElf(Object.values(k.spieler), n.taktik.formation)); };
export function trainerNominierung(w: Welt, t: Turnier) {
  const n = w.nationaltrainer; if (!n || !t.kader[n.land]) return; vorschlag(w, t);
  nachricht(w, `${t.name}: Benenne deinen Kader`, `Deine Co-Trainer schlagen ${t.kader[n.land].length} Spieler vor. Unter „Team“ kannst du sie bis zum ${zeige(plusTage(t.beginn, -ABREISE))} austauschen. Danach steht der Kader fest.`, true, VERBAND);
}
/** Tauscht vor der Abreise einen Nominierten gegen einen anderen Spieler des Landes. */
export function tauscheNominierten(w: Welt, raus: string, rein: string) {
  const n = w.nationaltrainer, t = eigenesTurnier(w); if (!n || !t || !darfNominieren(w)) throw new Error('Der Kader steht schon fest.');
  const k = t.kader[n.land], i = k.findIndex(x => x.name === raus), neu = kandidaten(w, t, n.land).find(x => x.name === rein); if (i < 0 || !neu) throw new Error('Dieser Spieler steht nicht zur Auswahl.');
  if (k[i].pos === 'TW' && neu.pos !== 'TW' && k.filter(x => x.pos === 'TW').length <= 2) throw new Error('Mindestens zwei Torhüter müssen dabei sein.'); const g = abstellGrund(w, t, neu); if (g) throw new Error(g);
  k[i] = neu; vorschlag(w, t);
}
export { KADER };

// ---------- Spiele und Vertrauen ----------
/** Welt für Aufstellung und Live-Spiel des Nationaltrainers. Die Taktik ist dieselbe wie im Spielstand. */
export function teamwelt(w: Welt, s?: Laenderspiel | null): Welt | null { const t = eigenesTurnier(w), n = w.nationaltrainer; return t && n ? landeswelt(w, t, s ? [s.h, s.a] : [n.land], s ?? undefined) : null; }
/** Wertet das live gespielte oder sofort berechnete eigene Länderspiel. */
export function schliesseLaenderspielAb(w: Welt, s: Laenderspiel, klein: Welt, p: Partie) { const t = w.turniere!.find(t => t.spiele.includes(s))!; werte(w, t, s, klein, p); planeRunden(w, t); }
/** Vor der Fortschreibung der Weltrangliste: Ergebnis gemessen an der Stärke des Gegners */
export function nachLaenderspiel(w: Welt, s: Laenderspiel) {
  const n = w.nationaltrainer; if (!n || (s.h !== n.land && s.a !== n.land)) return; const heim = s.h === n.land, g = heim ? s.a : s.h, d = (s.erg![0] - s.erg![1]) * (heim ? 1 : -1), e = d || (s.elfer ? (s.elfer[0] - s.elfer[1]) * (heim ? 1 : -1) : 0);
  const erwartet = 1 / (1 + 10 ** ((w.nationen![g].punkte - w.nationen![n.land].punkte) / 600)); n.vertrauen = klemme(n.vertrauen + ((e > 0 ? 1 : e === 0 ? 0.5 : 0) - erwartet) * 16, 0, 100); if (d > 0) n.s++; else if (d) n.n++; else n.u++;
}
/** So viele Runden nach der Gruppe erwartet der Verband, gemessen am Rang im Teilnehmerfeld */
export function erwarteteRunden(w: Welt, t: Turnier, land: string) {
  const f = t.gruppen.flat().sort((a, b) => w.nationen![b].punkte - w.nationen![a].punkte), rang = f.indexOf(land) + 1, r = WETTKAMPF[t.art].format.runden.filter(r => r.name !== 'Spiel um Platz 3').map(r => r.spiele.length * 2); return r.filter(plaetze => rang <= plaetze).length;
}
const ZIEL = (w: Welt, t: Turnier, land: string) => { const n = erwarteteRunden(w, t, land), r = WETTKAMPF[t.art].format.runden.filter(r => r.name !== 'Spiel um Platz 3').map(r => r.name); return n ? r[n - 1] : null; };
export const turnierziel = (w: Welt) => { const n = w.nationaltrainer, t = turnierVon(w); return n && t ? ZIEL(w, t, n.land) ?? 'Achtungserfolge in der Gruppe' : null; };
/** `wann` ist leer nach dem Turniersieg. */
export function nachTurnier(w: Welt, t: Turnier, wann: string | null) {
  const n = w.nationaltrainer!, soll = erwarteteRunden(w, t, n.land), runden = WETTKAMPF[t.art].format.runden.filter(r => r.name !== 'Spiel um Platz 3'), ist = runden.filter(r => t.spiele.some(s => s.runde === r.name && (s.h === n.land || s.a === n.land))).length + (wann ? 0 : 1), d = ist - soll;
  n.vertrauen = klemme(n.vertrauen + d * 9, 0, 100); w.ruf = w.ruf! + klemme(d * 0.8, -2, 2.5) + (wann ? 0 : 3);
  if (!wann) { n.vertrauen = Math.max(90, n.vertrauen); nachricht(w, `Du gewinnst: ${t.name}!`, `${landname(w, n.land)} feiert dich und deine Mannschaft. Diesen Titel vergisst niemand.`, true, VERBAND); return; }
  if (n.vertrauen < 30 && d < 0) return entlasse(w, `Das Aus ${wann} bei: ${t.name} war zu wenig. Erwartet hatten wir: ${ZIEL(w, t, n.land)}.`);
  nachricht(w, `${t.name}: Unser Turnier ist zu Ende`, `Das Aus kam ${wann}. ${d > 0 ? 'Damit haben wir mehr erreicht als erwartet.' : d < 0 ? 'Wir hatten uns mehr erhofft.' : 'Das entspricht unseren Erwartungen.'}`, true, VERBAND);
}
/** Nach der Auslosung: Ist das eigene Land nicht dabei, leidet das Vertrauen. */
export function verpasst(w: Welt, t: Turnier) {
  const n = w.nationaltrainer; if (!n) return; if (t.gruppen.flat().includes(n.land)) { const g = t.gruppen.find(g => g.includes(n.land))!; nachricht(w, `Qualifiziert: ${t.name}`, `Unsere Gegner in der Gruppe sind ${g.filter(x => x !== n.land).map(x => landname(w, x)).join(', ')}. Das Turnier beginnt am ${zeige(t.beginn)}.`, true, VERBAND); return; }
  const k = WETTKAMPF[t.art].konf, eigene = w.nationen![n.land].konf; if (k ? k !== eigene : tageZwischen(n.seit, t.beginn) < 300) return;
  const feld = t.gruppen.flat().filter(l => w.nationen![l].konf === eigene), schwaecher = feld.filter(l => w.nationen![l].punkte < w.nationen![n.land].punkte).length; n.vertrauen = klemme(n.vertrauen - Math.min(25, 3 + schwaecher * 4), 0, 100);
  if (n.vertrauen < 25) return entlasse(w, `Wir haben die Qualifikation verpasst: ${t.name}.`); nachricht(w, `Nicht qualifiziert: ${t.name}`, 'Wir sind bei diesem Turnier nicht dabei. Jetzt müssen wir nach vorn schauen.', true, VERBAND);
}
export const verbandssaat = (w: Welt) => new Zufall(streuwert(`${w.saat}/${w.datum}/verband`));
