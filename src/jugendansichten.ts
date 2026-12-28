/** Lesende Sichten auf U19, U17 und Youth League. */
import { alter } from './kern/datum.ts';
import { formDer, hochGrund, jahr, jugendverein, mannschaft, teamFuer, ziele } from './kern/jugend.ts';
import { ligaName, stand, teamName, YL, type JSpiel, type JStand } from './kern/jugendliga.ts';
import { jugendspieleHeute } from './kern/jugendspiel.ts';
import { arbeitVon, istCoTrainer, istJugendtrainer, unterChef } from './kern/trainerteam.ts';
import { verstaerkung } from './kern/youthleague.ts';
import { saisonName } from './kern/regeln.ts';
import { staerke } from './kern/staerke.ts';
import type { Jugendliga, Pos, Welt } from './kern/typen.ts';

const REIHE: Pos[] = ['TW', 'RV', 'IV', 'LV', 'DM', 'ZM', 'OM', 'RA', 'LA', 'ST'], nachPos = (a: { pos: Pos; staerke?: number | null }, b: { pos: Pos; staerke?: number | null }) => REIHE.indexOf(a.pos) - REIHE.indexOf(b.pos) || (b.staerke ?? 0) - (a.staerke ?? 0);
export const team = (w: Welt, t: string) => { const v = w.vereine[t]; return v ? { id: t, name: v.name, kurz: v.kurz, farbe: v.farbe } : { id: '', name: teamName(w, t), kurz: teamName(w, t).replace(/[^\p{L} ]/gu, '').split(' ').filter(Boolean).map(x => x[0]).join('').slice(0, 3).toUpperCase(), farbe: '#5b6470' }; };
const spielzeile = (w: Welt, liga: string, s: JSpiel) => ({ id: `${liga}/${s.id}`, datum: s.datum, runde: s.runde, h: team(w, s.h), a: team(w, s.a), erg: s.erg, elfer: s.elfer ?? null, tore: w.jugend!.spiele[`${liga}/${s.id}`]?.tore ?? null, eigenes: s.h === w.jugend!.verein || s.a === w.jugend!.verein, bericht: !!w.jugend!.spiele[`${liga}/${s.id}`]?.bericht, /** Kann jetzt live angesehen werden */ heute: !s.erg && s.datum === w.datum && jugendspieleHeute(w).some(x => x.id === `${liga}/${s.id}`) });
const alleSpiele = (s: JStand) => [...s.gruppen.flatMap(g => g.spiele), ...s.ko.flatMap(k => k.spiele)];
const tabellenplaetze = (w: Welt, g: JStand['gruppen'][0]) => g.tabelle.map((z, i) => ({ ...z, platz: i + 1, v: team(w, z.verein), ich: z.verein === w.jugend!.verein }));

export const jugendansichten = {
  /** Nachwuchs eines Vereins. Beim eigenen Verein mit Werten und den Möglichkeiten zum Hochziehen. */
  jugend(w: Welt, p: { verein?: string; alter?: 'U19' | 'U17' } = {}) {
    const j = w.jugend, id = jugendverein(w, p.verein ?? w.verein), a = p.alter ?? 'U19'; if (!j || !id) return null; const eigener = id === j.verein, z = ziele(w);
    const spieler = eigener ? j.kader.filter(s => s.team === a).map(s => { const st = staerke(s), hoch = Math.max(st, Math.round(s.pot)); return { id: s.id, name: s.name, pos: s.pos, nat: s.nat, alter: alter(s.geb, w.datum), etwa: s.herkunft.geb === 'geschätzt', echt: s.herkunft.staerke !== 'erzeugt', staerke: st, pot: [Math.max(st, hoch - 4), Math.min(97, hoch + 4)] as [number, number], sp: s.stat.sp, tore: s.stat.tore, vor: s.stat.vor, note: s.stat.sp ? s.stat.note / s.stat.sp : null, profi: !s.schluessel,
      hoch: z.map(v => ({ verein: v, name: v === w.verein && z.length > 1 ? 'erste Mannschaft' : z.length > 1 ? 'zweite Mannschaft' : 'Mannschaft', grund: hochGrund(w, s.id, v) })), team: a === 'U17' ? 'U19' as const : teamFuer(w.saison, jahr(s)) === 'U17' ? 'U17' as const : null, letztesJahr: a === 'U19' && jahr(s) < w.saison - 17 }; })
      : mannschaft(w, id, a).map(t => ({ id: t.schluessel, name: t.name, pos: t.pos, nat: t.nat, alter: alter(t.geb, w.datum), etwa: !!t.etwa, echt: t.echt, staerke: null, pot: null, sp: 0, tore: 0, vor: 0, note: null, profi: false, hoch: [], team: null, letztesJahr: false }));
    const ligen = [...j.ligen.filter(l => l.alter === a && l.st[id] !== undefined).map(l => ({ id: l.id, name: ligaName(l), s: stand(w, l) })), ...(a === 'U19' && j.yl?.st[id] !== undefined ? [{ id: YL, name: 'UEFA Youth League', s: stand(w, YL) }] : [])];
    const spiele = ligen.flatMap(l => alleSpiele(l.s).filter(s => s.h === id || s.a === id).map(s => ({ ...spielzeile(w, l.id, s), wettbewerb: l.name }))).sort((x, y) => x.datum.localeCompare(y.datum));
    return { verein: team(w, id), eigener, /** Dürfen in der Youth League aushelfen */ verstaerkung: eigener && a === 'U19' && j.yl?.verstaerkt && j.yl.st[id] !== undefined ? verstaerkung(w, id).map(s => ({ id: s.id, name: s.name, pos: s.pos, staerke: staerke(s), von: s.verein === id ? 'erste Mannschaft' : 'zweite Mannschaft' })) : [], /** Als Co-Trainer oder Jugendtrainer empfiehlt der Nutzer nur */ empfiehlt: unterChef(w) && !w.interim, tauscht: !istCoTrainer(w) || !!w.interim, betreut: eigener && istJugendtrainer(w) && arbeitVon(w).team === a, alter: a, saison: saisonName(w.saison), stand: j.stand ?? null, spieler: spieler.sort(nachPos), echte: spieler.filter(s => s.echt).length,
      ligen: ligen.map(l => { const g = l.s.gruppen.filter(g => g.tabelle.some(t => t.verein === id)).at(-1); return { id: l.id, name: l.name, gruppe: g?.name ?? '', platz: g && g.tabelle.some(t => t.sp) ? g.tabelle.findIndex(t => t.verein === id) + 1 : null, von: g?.tabelle.length ?? 0 }; }),
      letzte: spiele.filter(s => s.erg).slice(-5).reverse(), naechste: spiele.filter(s => !s.erg).slice(0, 3) };
  },
  /** Ein Jugendwettbewerb mit Gruppen, Tabellen, Spieltagen und Endrunde */
  jugendliga(w: Welt, p: { id?: string; gruppe?: number; tag?: number } = {}) {
    const j = w.jugend; if (!j) return null; const land = w.ligen.find(l => l.id === w.vereine[w.verein]?.liga)?.land, eigene = j.ligen.find(l => l.alter === 'U19' && l.st[j.verein] !== undefined) ?? j.ligen.find(l => l.land === land) ?? j.ligen[0];
    const id = p.id || eigene?.id || YL, l: Jugendliga | undefined = j.ligen.find(x => x.id === id), liste = [...(j.yl ? [{ id: YL, name: 'UEFA Youth League', land: 'Europapokale' }] : []), ...j.ligen.map(x => ({ id: x.id, name: x.alter === 'U17' && !ligaName(x).includes('17') ? `${ligaName(x)} (U17)` : ligaName(x), land: x.land }))]; if (id === YL ? !j.yl : !l) return null;
    const s = stand(w, l ?? YL), runden = s.ko.map(k => k.name), heim = s.gruppen.map((g, i) => g.tabelle.some(t => t.verein === j.verein) ? i : -1).filter(i => i >= 0).at(-1), nr = Math.min(p.gruppe ?? (s.ko.length && id === YL ? s.gruppen.length + s.ko.length - 1 : heim ?? Math.max(0, s.gruppen.findIndex(g => g.oben))), s.gruppen.length + runden.length - 1), g = s.gruppen[nr], ko = s.ko[nr - s.gruppen.length];
    const tage = g ? Math.max(0, ...g.spiele.map(x => x.tag)) : 0, offen = g?.spiele.filter(x => !x.erg).map(x => x.tag), tag = g ? Math.min(tage, Math.max(1, p.tag ?? (offen?.length ? Math.min(...offen) - (g.spiele.some(x => x.erg) ? 1 : 0) : tage))) : 0;
    return { id, name: l ? ligaName(l) : 'UEFA Youth League', ligen: liste, saison: saisonName(w.saison), vereinfacht: l ? !formDer(l).belegt : false, regional: !!l?.regional, teile: [...s.gruppen.map(x => x.name || 'Tabelle'), ...runden], teil: nr, meister: s.meister ? team(w, s.meister) : null,
      tabelle: g ? tabellenplaetze(w, g) : null, tag, tage, spiele: (g ? g.spiele.filter(x => x.tag === tag) : ko?.spiele ?? []).map(x => spielzeile(w, id, x)),
      fremde: l ? l.gruppen.flat().some(t => t.startsWith('~')) : j.yl!.meister.some(t => t.startsWith('~')), titel: [...j.titel].reverse().flatMap(t => t.meister[id] ? [{ saison: saisonName(t.saison), v: team(w, t.meister[id]) }] : []).slice(0, 10) };
  },
};
export type Jugendansichten = typeof jugendansichten;
