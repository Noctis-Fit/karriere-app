/**
 * Scouting: Fremde Spieler kennt der Verein nur ungefähr. Beobachtungen machen das Bild genauer.
 * Gespeichert wird je Spieler nur ein Kenntnisstand von 0 bis 100. Die angezeigte Spanne enthält immer den wahren Wert.
 */
import { exscout } from './ehemalige.ts';
import { kader, mitKaderspeicher } from './aufstellung.ts';
import { alter, plusTage, zeige } from './datum.ts';
import { buche } from './finanzen.ts';
import { abloesefrei, forderung, hindernis, marktwert, niveau, zeigeGeld } from './markt.ts';
import { rohwert, GEWICHTE, staerke } from './staerke.ts';
import { einfluss } from './stab.ts';
import { stilVon } from './stile.ts';
import { ATTRIBUTE, type Auftrag, type Pos, type Scout, type Spiel, type Spieler, type Welt } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { partner } from './zweite.ts';
import { streuwert, Zufall } from './zufall.ts';

export const SUCHWOCHEN = 4, VEREINSWOCHEN = 3, MAX_LISTE = 30;
const GENUG = 90;
const grenze = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Was man auch ohne eigene Beobachtung über einen Spieler weiß. */
function bekannt(w: Welt, s: Spieler): number {
  const l = w.ligen.find(x => x.id === w.vereine[s.verein!]?.liga), eigene = meineLiga(w);
  const k = !s.verein ? 40 : !l ? 20 : l.id === eigene.id ? 45 : l.land === eigene.land ? 36 : l.stufe === 1 ? 28 : 22;
  return Math.max(k, (staerke(s) - 70) * 4) + Math.min(15, (s.stat.min + (s.pokal?.min ?? 0)) / 180);
}
export function kenntnis(w: Welt, s: Spieler): number { if (w.ich?.id === s.id) return 100;
  if (w.verein && s.verein && (s.verein === w.verein || partner(w, w.verein) === s.verein)) return 100;
  return Math.min(100, Math.max(bekannt(w, s), w.scouting?.kenntnis[s.id] ?? 0));
}
/** Schätzung als Mitte und Abweichung. Der Fehler ist je Spieler und Merkmal fest, damit die Anzeige nicht springt. */
export function schaetze(w: Welt, s: Spieler, wahr: number, merkmal: string, k = kenntnis(w, s), breite = 9, rest = 0) {
  const u = Math.round(rest + Math.max(0, 1 - k / GENUG) * breite), t = (((streuwert(`${w.saat}/${s.id}/${merkmal}`) >>> 8) % 2001) / 1000 - 1) * 0.8;
  return { wert: grenze(Math.round(Math.round(wahr) + t * u), 1, 99), u };
}
export const schaetzeStaerke = (w: Welt, s: Spieler, k = kenntnis(w, s)) => schaetze(w, s, staerke(s), 'st', k);
/** Mögliche Entwicklung. Sie bleibt auch bei bester Kenntnis unsicher. null: ausgereift oder zu wenig bekannt. */
export function schaetzePotenzial(w: Welt, s: Spieler, k = kenntnis(w, s)): [number, number] | null {
  if (alter(s.geb, w.datum) >= (s.pos === 'TW' ? 30 : 27) || k < 40) return null;
  const st = schaetzeStaerke(w, s, k), p = schaetze(w, s, Math.max(s.pot, staerke(s)), 'pot', k, 12, 4);
  return [Math.max(st.wert - st.u, p.wert - p.u), Math.min(99, p.wert + p.u)];
}
const spanne = (x: { wert: number; u: number }) => x.u ? `${x.wert - x.u} bis ${x.wert + x.u}` : `${x.wert}`;
export const staerkeText = (w: Welt, s: Spieler) => spanne(schaetzeStaerke(w, s));

/** Einschätzung für den eigenen Verein, erst ab guter Kenntnis. */
export function gutachten(w: Welt, s: Spieler, n = niveau(w, w.verein)): string | null {
  const k = kenntnis(w, s); if (!w.verein || k < 60 || s.verein === w.verein) return null;
  const st = schaetzeStaerke(w, s, k).wert, p = schaetzePotenzial(w, s, k), rolle = st >= n + 2 ? 'Er würde uns sofort verstärken.' : st >= n - 3 ? 'Er wäre bei uns ein Kandidat für die Startelf.' : p && (p[0] + p[1]) / 2 >= n ? 'Er ist ein Talent für die Zukunft.' : st >= n - 8 ? 'Er wäre eine Ergänzung für den Kader.' : 'Er ist für uns zu schwach.';
  const f = forderung(w, s, w.verein), eigen = ATTRIBUTE.map((name, i) => ({ name, i, x: s.attr[i] })).filter(a => (s.pos === 'TW') === a.i >= 23), wichtig = new Set(GEWICHTE[s.pos].map(([i]) => i));
  const gut = [...eigen].sort((a, b) => b.x - a.x).slice(0, 3), schwach = eigen.filter(a => wichtig.has(a.i) && !gut.includes(a)).sort((a, b) => a.x - b.x)[0];
  return `${rolle} Seine Stärken: ${gut.map(a => a.name).join(', ')}.${schwach && schwach.x < rohwert(s.attr, s.pos) - 4 ? ` Schwäche: ${schwach.name}.` : ''}${f.absage ? ` ${f.absage}` : ''}`;
}

/* ---------- Scouts ---------- */
const stellen = (n: number) => n >= 80 ? 5 : n >= 74 ? 4 : n >= 68 ? 3 : 2;
export const maxScouts = (w: Welt) => stellen(w.vereine[w.verein].niveau) + 2;
function neuerScout(w: Welt, z: Zufall, n: number): Scout {
  const laender = [...new Set(w.ligen.map(l => l.land))], land = z.chance(0.4) ? meineLiga(w).land : z.aus(laender), alle = Object.values(w.spieler).filter(s => s.name.includes(' ')), heim = alle.filter(s => s.nat === land), l = heim.length > 30 ? heim : alle;
  const urteil = Math.round(grenze(n - 12 + z.normal() * 12, 25, 95)), talent = Math.round(grenze(n - 12 + z.normal() * 14, 25, 95));
  return { id: w.zaehler++, name: `${z.aus(l).name.split(' ')[0]} ${z.aus(l).name.split(' ').at(-1)}`, land, urteil, talent, gehalt: Math.round((25_000 + ((urteil + talent) / 2) ** 2 * 18) / 5000) * 5000 };
}
const eigenerZufall = (w: Welt, wofuer: string) => new Zufall(streuwert(`${w.saat}/${w.datum}/${w.verein}/${wofuer}`));
/** Richtet die Abteilung ein, auch in älteren Spielständen und nach einem Vereinswechsel. Eigenes Wissen bleibt erhalten. */
export function ergaenzeScouting(w: Welt) {
  const alt = w.scouting; if (alt && alt.verein === w.verein) return;
  const z = eigenerZufall(w, 'scouts'), wissen = alt?.kenntnis ?? {}; if (alt?.verein) for (const s of kader(w, alt.verein)) wissen[s.id] = 80;
  const n = w.verein ? w.vereine[w.verein].niveau : 0, scouts = w.verein ? Array.from({ length: stellen(n) }, () => neuerScout(w, z, n)) : [];
  w.scouting = { verein: w.verein, scouts, bewerber: w.verein ? Array.from({ length: 4 }, () => neuerScout(w, z, n)) : [], grundgehalt: scouts.reduce((a, s) => a + s.gehalt, 0), kenntnis: wissen, liste: (alt?.liste ?? []).filter(i => w.spieler[i]?.verein !== w.verein), berichte: [] };
}
function abteilung(w: Welt) { ergaenzeScouting(w); if (!w.verein) throw new Error('Du bist zurzeit ohne Verein.'); return w.scouting!; }
function scout(w: Welt, id: number) { const s = abteilung(w).scouts.find(x => x.id === id); if (!s) throw new Error('Dieser Scout arbeitet nicht bei uns.'); return s; }

export type Bestellung = Pick<Auftrag, 'art' | 'ziel' | 'suche'>;
export function beauftrage(w: Welt, id: number, b: Bestellung) {
  const c = scout(w, id), andere = abteilung(w).scouts.find(x => x.id !== id && x.auftrag && x.auftrag.art === b.art && b.ziel && x.auftrag.ziel === b.ziel);
  if (andere) throw new Error(`${andere.name} hat diesen Auftrag schon.`);
  if (b.art === 'spieler') { const s = w.spieler[b.ziel ?? '']; if (!s) throw new Error('Diesen Spieler gibt es nicht mehr.'); if (kenntnis(w, s) >= GENUG) throw new Error(`Über ${s.name} wissen wir schon alles.`); }
  else if (b.art === 'verein') { const v = w.vereine[b.ziel ?? '']; if (!v) throw new Error('Diesen Verein gibt es nicht.'); if (v.id === w.verein || partner(w, w.verein) === v.id) throw new Error('Den eigenen Verein müssen wir nicht beobachten.'); }
  else if (!b.suche) throw new Error('Bitte angeben, wonach gesucht wird.');
  c.auftrag = { art: b.art, ...(b.ziel && { ziel: b.ziel }), ...(b.suche && { suche: b.suche }), seit: w.datum, wochen: 0, funde: [] };
}
export function brichAb(w: Welt, id: number) { delete scout(w, id).auftrag; }
export function beobachte(w: Welt, id: string, an: boolean) {
  ergaenzeScouting(w); const a = w.scouting!; a.liste = a.liste.filter(i => i !== id && w.spieler[i]); if (!an) return;
  if (!w.spieler[id] || w.spieler[id].verein === w.verein) throw new Error('Dieser Spieler lässt sich nicht beobachten.');
  if (a.liste.length >= MAX_LISTE) throw new Error(`Auf der Beobachtungsliste ist nur Platz für ${MAX_LISTE} Spieler.`); a.liste.push(id);
}
export function stelleEin(w: Welt, id: number) {
  const a = abteilung(w), b = a.bewerber.find(x => x.id === id); if (!b) throw new Error('Diese Bewerbung gibt es nicht mehr.');
  if (a.scouts.length >= maxScouts(w)) throw new Error(`Der Verein beschäftigt höchstens ${maxScouts(w)} Scouts.`); if (w.vereine[w.verein].konto < b.gehalt) throw new Error('Das Budget reicht für dieses Gehalt nicht.');
  a.bewerber = a.bewerber.filter(x => x !== b); a.scouts.push(b);
}
export const abfindungScout = (c: Scout) => Math.round(c.gehalt / 2);
export function entlasse(w: Welt, id: number) {
  const c = scout(w, id), a = abteilung(w), v = w.vereine[w.verein]; if (a.scouts.length < 2) throw new Error('Ein Scout muss bleiben.');
  if (v.konto < abfindungScout(c)) throw new Error('Das Budget reicht für die Abfindung nicht.'); buche(v, 'gehaelter', -abfindungScout(c)); a.scouts = a.scouts.filter(x => x !== c);
}

/* ---------- Selbst zum Spiel fahren ---------- */
/** Nächstes Spiel eines Vereins, das der Nutzer besuchen kann: nicht heute, innerhalb von drei Wochen und nicht am Tag eines eigenen Spiels. */
export function besuchbar(w: Welt, verein: string): Spiel | null {
  if (verein === w.verein) return null; const eigene = new Set(w.spiele.filter(s => s.h === w.verein || s.a === w.verein).map(s => s.datum)), bis = plusTage(w.datum, 21);
  return w.spiele.find(s => !s.erg && (s.h === verein || s.a === verein) && s.datum > w.datum && s.datum <= bis && !eigene.has(s.datum)) ?? null;
}
export function plane(w: Welt, verein: string | null) {
  ergaenzeScouting(w); if (!verein) { delete w.scouting!.reise; return; }
  const s = besuchbar(w, verein); if (!s) throw new Error('In den nächsten drei Wochen gibt es kein Spiel, das du besuchen kannst.'); w.scouting!.reise = s.id;
}
const lerne = (w: Welt, s: Spieler, plus: number) => { w.scouting!.kenntnis[s.id] = Math.round(Math.min(100, kenntnis(w, s) + plus) * 10) / 10; };
/** Nach einem besuchten Spiel kennt der Nutzer alle eingesetzten Spieler besser. */
export function nachBesuch(w: Welt, spiel: Spiel, eingesetzt: string[]) {
  if (!w.scouting || w.scouting.reise !== spiel.id) return; delete w.scouting.reise;
  const l = eingesetzt.map(i => w.spieler[i]).filter(s => s && s.verein !== w.verein); for (const s of l) lerne(w, s, 22);
  const auf = l.filter(s => alter(s.geb, w.datum) <= 23).sort((a, b) => b.pot - a.pot)[0];
  nachricht(w, `Dein Spielbesuch: ${vereinsName(w, spiel.h)} gegen ${vereinsName(w, spiel.a)}`, `Du hast das ${spiel.erg![0]}:${spiel.erg![1]} im Stadion gesehen und kennst jetzt ${l.length} Spieler besser.${auf ? ` Aufgefallen ist dir ${auf.name} (${auf.pos}, ${alter(auf.geb, w.datum)}).` : ''}`, false, 'Dein Notizbuch'); if (auf) w.post[0].spieler = auf.id;
}

/** Der Spielanalyst lernt vor jedem Spiel den Gegner besser kennen. */
export function lerneMannschaft(w: Welt, verein: string) { if (w.scouting) for (const s of kader(w, verein)) lerne(w, s, 6 + einfluss(w, w.verein, 'analyst') * 5); }

/* ---------- Arbeit der Scouts ---------- */
const landVon = (w: Welt, verein: string | null) => { const v = verein ? w.vereine[verein] : null; return v ? v.land ?? w.ligen.find(l => l.id === v.liga)?.land : undefined; };
const tempo = (c: Scout, land?: string) => (12 + c.urteil * 0.14) * (land === c.land ? 1.3 : 1);
/** Montags: Alle Scouts arbeiten an ihren Aufträgen. Wer frei ist, kümmert sich um die Beobachtungsliste. */
export function scoutwoche(w: Welt) { mitKaderspeicher(() => {
  ergaenzeScouting(w); if (!w.verein) return; const a = w.scouting!, z = eigenerZufall(w, 'woche');
  a.liste = a.liste.filter(i => w.spieler[i] && w.spieler[i].verein !== w.verein); const vergeben = new Set(a.scouts.map(c => c.auftrag?.ziel));
  for (const c of a.scouts) {
    const o = c.auftrag;
    if (!o) { const s = a.liste.map(i => w.spieler[i]).filter(s => !vergeben.has(s.id) && kenntnis(w, s) < GENUG).sort((x, y) => kenntnis(w, x) - kenntnis(w, y))[0]; if (s) { vergeben.add(s.id); lerne(w, s, tempo(c, landVon(w, s.verein))); if (kenntnis(w, s) >= GENUG) spielerbericht(w, c, s); } continue; }
    o.wochen++;
    if (o.art === 'spieler') {
      const s = w.spieler[o.ziel!]; if (!s || s.verein === w.verein) { delete c.auftrag; continue; }
      lerne(w, s, tempo(c, landVon(w, s.verein))); if (kenntnis(w, s) >= GENUG) { spielerbericht(w, c, s); delete c.auftrag; }
    } else if (o.art === 'verein') {
      for (const s of kader(w, o.ziel!)) lerne(w, s, tempo(c, landVon(w, o.ziel!)) * 0.6);
      if (o.wochen >= VEREINSWOCHEN) { fertig(w, c, kader(w, o.ziel!).filter(s => !hindernis(w, s, w.verein)).sort((x, y) => punkte(w, y, 'sofort') - punkte(w, x, 'sofort')).slice(0, 5)); }
    } else {
      for (const s of finde(w, c, z)) { lerne(w, s, tempo(c, landVon(w, s.verein)) * 1.8); o.funde.push(s.id); }
      if (o.wochen >= SUCHWOCHEN) fertig(w, c, o.funde.map(i => w.spieler[i]).filter(s => s && s.verein !== w.verein).sort((x, y) => punkte(w, y, o.suche!.art) - punkte(w, x, o.suche!.art)));
    }
  }
  if (+w.datum.slice(8) <= 7) monat(w, z);
}); }
/** Rang eines Spielers für den eigenen Verein nach dem, was der Verein über ihn weiß. */
function punkte(w: Welt, s: Spieler, art: 'sofort' | 'talent') { const k = kenntnis(w, s), st = schaetzeStaerke(w, s, k).wert, p = schaetzePotenzial(w, s, k); return art === 'talent' && p ? (p[0] + p[1]) / 2 + st * 0.2 : st; }
/** Je Woche bis zu zwei neue Kandidaten. Gute Scouts greifen seltener daneben. */
function finde(w: Welt, c: Scout, z: Zufall): Spieler[] {
  const o = c.auftrag!, q = o.suche!, da = new Set(o.funde), n = niveau(w, w.verein), ziele = new Set(w.ligen.filter(l => !q.land || l.land === q.land).flatMap(l => l.vereine)), blick = q.art === 'talent' ? c.talent : c.urteil;
  return Object.values(w.spieler).filter(s => s.pos === q.pos && !da.has(s.id) && s.verein !== w.verein && (s.verein ? ziele.has(s.verein) : !q.land) && alter(s.geb, w.datum) <= q.alter && staerke(s) <= n + 8 && (!q.wert || abloesefrei(w, s) || marktwert(w, s) <= q.wert))
    .map(s => ({ s, x: (q.art === 'talent' ? s.pot + staerke(s) * 0.2 : staerke(s)) + z.normal() * (100 - blick) / 9 })).sort((a, b) => b.x - a.x).slice(0, 25).map(x => x.s).filter(s => !hindernis(w, s, w.verein) && !forderung(w, s, w.verein).absage).slice(0, 2);
}
function ablegen(w: Welt, c: Scout, art: Auftrag['art'], funde: string[], o?: Auftrag) {
  const a = w.scouting!; a.berichte.unshift({ id: w.zaehler++, datum: w.datum, scout: c.name, art, funde, ...(art !== 'suche' && { ziel: o?.ziel ?? funde[0] }), ...(o?.suche && { suche: o.suche }) }); a.berichte.length = Math.min(a.berichte.length, 25);
}
function spielerbericht(w: Welt, c: Scout, s: Spieler) {
  const p = schaetzePotenzial(w, s); ablegen(w, c, 'spieler', [s.id]);
  nachricht(w, `Scoutbericht: ${s.name}`, `${s.pos}, ${alter(s.geb, w.datum)} Jahre, ${s.verein ? vereinsName(w, s.verein) : 'vereinslos'}. Stärke ${staerkeText(w, s)}${p ? `, möglich sind ${p[0]} bis ${p[1]}` : ''}. Spielstil: ${stilVon(s).name}. ${gutachten(w, s) ?? ''} ${abloesefrei(w, s) ? 'Er ist ablösefrei zu haben.' : `Marktwert ${zeigeGeld(marktwert(w, s))}, Vertrag bis ${zeige(s.vertragBis)}.`}`, false, `Scout ${c.name}`); w.post[0].spieler = s.id;
}
function fertig(w: Welt, c: Scout, l: Spieler[]) {
  const o = c.auftrag!, titel = o.art === 'verein' ? `Bericht über ${vereinsName(w, o.ziel!)}` : `Suche beendet: ${o.suche!.pos}`, beste = l.slice(0, 3); delete c.auftrag; ablegen(w, c, o.art, l.map(s => s.id), o);
  nachricht(w, titel, beste.length ? `${o.art === 'verein' ? 'Interessant für uns' : 'Meine Empfehlungen'}: ${beste.map(s => `${s.name} (${s.pos}, ${alter(s.geb, w.datum)}, Stärke ${staerkeText(w, s)})`).join(', ')}. Die ganze Liste steht unter Scouting.` : o.art === 'verein' ? 'Ich habe die Mannschaft beobachtet. Verpflichten können wir dort zurzeit niemanden.' : 'Ich habe niemanden gefunden, der passt und zu uns wechseln würde. Vielleicht hilft eine größere Suche.', false, `Scout ${c.name}`); if (beste[0]) w.post[0].spieler = beste[0].id;
}
/** Einmal im Monat: Mehrkosten buchen, Wissen verblasst, neue Bewerber. */
function monat(w: Welt, z: Zufall) {
  const a = w.scouting!, v = w.vereine[w.verein], mehr = Math.round((a.scouts.reduce((n, c) => n + c.gehalt, 0) - a.grundgehalt) / 12); if (mehr) buche(v, 'betrieb', -mehr);
  for (const [i, k] of Object.entries(a.kenntnis)) if (!w.spieler[i] || k < 25) delete a.kenntnis[i]; else a.kenntnis[i] = Math.round((k - 2.5) * 10) / 10;
  for (const s of kader(w, w.verein)) a.kenntnis[s.id] = 95; // Eigene Spieler kennt man auch nach einem Verkauf noch.
  a.bewerber = Array.from({ length: 4 }, () => neuerScout(w, z, v.niveau));
  const ex = exscout(w); if (ex && !a.scouts.some(c => c.name === ex.name)) Object.assign(a.bewerber[3], { name: ex.name, land: ex.land, urteil: ex.koennen });
}
export type { Pos };
