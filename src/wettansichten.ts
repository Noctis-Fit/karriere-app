/** Lesende Sichten auf das private Konto, die Wett-App und das Casino */
import { offeneRunde, SPIELE, type Gruppe } from './kern/casino/index.ts';
import { naechsteZiehung } from './kern/casino/lotto.ts';
import { plusTage } from './kern/datum.ts';
import { GAST, pokalLiga } from './kern/pokal.ts';
import { monatsgeld, privatVon, verlust } from './kern/privat.ts';
import type { Spiel, Welt, Wettart } from './kern/typen.ts';
import { auszahlungswert, finde, hoechstgewinn, jugendwettbewerbe, quoten, reihen, vereinsspiele, VORLAUF, wettspiele, type Wettspiel } from './kern/wetten.ts';
import { schwere, wettsperre } from './kern/wettskandal.ts';

const punkt = (w: Welt, s: Wettspiel, id: string) => s.art === 'land' ? null : { kurz: w.vereine[id]?.kurz ?? '–', farbe: w.vereine[id]?.farbe ?? '#5b6470' };
const eigen = (w: Welt, s: Wettspiel) => s.h === w.verein || s.a === w.verein || (!!w.nationaltrainer && (s.h === w.nationaltrainer.land || s.a === w.nationaltrainer.land));
const zeile = (w: Welt, s: Wettspiel) => ({ art: s.art, liga: s.liga, id: s.id, datum: s.datum, runde: s.runde, h: s.hName, a: s.aName, hw: punkt(w, s, s.h), aw: punkt(w, s, s.a), eigen: eigen(w, s), quoten: quoten(w, s, ['sieger'])[0].quoten });
const konto = (w: Welt) => { const p = privatVon(w); return { konto: p.konto, limit: p.limit ?? null, verlust: verlust(p), monat: p.monat, sperre: wettsperre(w) }; };
/** Namen aller Wettbewerbe, in denen Vereine spielen */
const ligen = (w: Welt) => [...w.ligen.map(l => ({ id: l.id, name: l.name, land: l.land })), ...(w.pokale ?? []).map(p => ({ id: pokalLiga(p.id), name: p.name, land: p.art === 'europa' ? 'Europapokale' : p.art === 'super' ? 'Superpokale' : p.land ?? 'Pokale' }))];
const wettbewerb = (w: Welt, art: Wettart, id: string) => (art === 'verein' ? ligen(w).find(l => l.id === id)?.name ?? (id.startsWith('rel-') ? 'Entscheidungsspiele' : 'Fußball') : art === 'land' ? w.turniere?.find(t => t.id === id)?.name : jugendwettbewerbe(w).find(l => l.id === id)?.name) ?? 'Fußball';

export const wettansichten = {
  /** Start der Wett-App: Konto, alle Wettbewerbe mit offenen Spielen, Empfehlungen */
  wettstart(w: Welt) {
    const spiele = vereinsspiele(w), n = new Map<string, number>(); for (const s of spiele) n.set(s.liga, (n.get(s.liga) ?? 0) + 1);
    const bekannt = ligen(w).filter(l => l.id !== GAST), rest = [...n.keys()].filter(id => !bekannt.some(l => l.id === id)).map(id => ({ id, name: `Entscheidungsspiele${id.startsWith('rel-') ? ` (${wettbewerb(w, 'verein', id.replace(/^rel-/, ''))})` : ''}`.replace(' (Fußball)', ''), land: 'Pokale' }));
    const wettbewerbe = [...[...bekannt, ...rest].map(l => ({ art: 'verein' as Wettart, ...l, n: n.get(l.id) ?? 0 })), ...jugendwettbewerbe(w).map(l => ({ art: 'jugend' as Wettart, ...l, n: wettspiele(w, 'jugend', l.id).length })), ...(w.turniere ?? []).map(t => ({ art: 'land' as Wettart, id: t.id, name: t.name, land: 'Nationalturniere', n: wettspiele(w, 'land', t.id).length }))].filter(l => l.n);
    const kraft = (s: Spiel) => (w.vereine[s.h]?.niveau ?? 0) + (w.vereine[s.a]?.niveau ?? 0) - Math.abs((w.vereine[s.h]?.niveau ?? 0) - (w.vereine[s.a]?.niveau ?? 0)) * 0.6, finden = (s: Spiel) => finde(w, 'verein', s.liga, s.id, s.datum)!;
    const top = [...spiele].sort((a, b) => kraft(b) - kraft(a)).slice(0, 8).sort((a, b) => a.datum.localeCompare(b.datum)).map(finden), laender = (w.turniere ?? []).flatMap(t => wettspiele(w, 'land', t.id)).slice(0, 4);
    return { ...konto(w), datum: w.datum, bis: plusTage(w.datum, VORLAUF - 1), /** Trainern und Funktionären sind Wetten verboten. */ verboten: !!(w.verein || w.nationaltrainer), gesamt: wettbewerbe.reduce((a, l) => a + l.n, 0), wettbewerbe, top: [...laender, ...top].map(s => ({ ...zeile(w, s), wettbewerb: wettbewerb(w, s.art, s.liga) })), offen: privatVon(w).scheine.filter(s => s.stand === 'offen').length };
  },
  wettspiele(w: Welt, art: Wettart, liga: string) { return { name: wettbewerb(w, art, liga), spiele: wettspiele(w, art, liga).map(s => zeile(w, s)) }; },
  /** Alle Märkte eines Spiels */
  wettspiel(w: Welt, art: Wettart, liga: string, id: string) {
    const s = finde(w, art, liga, id); if (!s || s.erg) return null; const warnung = Math.max(...[['1'], ['2']].map(([x]) => schwere(w, { art, liga, markt: 'sieger', wahl: x }, s) ?? -1));
    return { ...zeile(w, s), wettbewerb: wettbewerb(w, art, liga), maerkte: quoten(w, s), warnung: warnung >= 2 ? 'eigene' as const : warnung === 1 ? 'wettbewerb' as const : null };
  },
  wettscheine(w: Welt) {
    return privatVon(w).scheine.map(s => ({ id: s.id, datum: s.datum, einsatz: s.einsatz, stand: s.stand, auszahlung: s.auszahlung ?? null, richtige: s.richtige, reihen: reihen(s.tipps.length, s.richtige), quote: s.richtige === s.tipps.length ? s.tipps.reduce((q, t) => q * (t.aus === 'storno' ? 1 : t.quote), 1) : null, moeglich: hoechstgewinn(s.einsatz, s.tipps.map(t => t.aus === 'nein' ? 0 : t.aus === 'storno' ? 1 : t.quote), s.richtige), sofort: wettsperre(w) ? null : auszahlungswert(w, s), tipps: s.tipps.map(t => ({ ...t, wettbewerb: wettbewerb(w, t.art, t.liga) })) }));
  },
  casino(w: Welt) {
    const p = privatVon(w); return { ...konto(w), datum: w.datum, offen: offeneRunde(w), spiele: Object.entries(SPIELE).map(([id, { spiel: _, ...s }]) => ({ id, ...s })) as { id: string; name: string; gruppe: Gruppe; motto: string; min: number; max: number }[],
      bilanz: Object.entries(p.bilanz).map(([id, [n, ein, aus, best]]) => ({ id, name: SPIELE[id]?.name ?? id, n, ein, aus, best })).sort((a, b) => b.n - a.n), lotto: { scheine: p.lotto, ziehungen: p.ziehungen, jackpot: p.jackpot, naechste: naechsteZiehung(w.datum) } };
  },
  /** Privates Konto, für beide Apps gleich */
  privatkonto(w: Welt) { const p = privatVon(w), m = monatsgeld(w); return { ...konto(w), gehalt: m, buch: p.buch, akte: p.akte }; },
};
