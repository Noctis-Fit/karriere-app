/** Lesende Sichten auf die Fußballgeschichte der Karriere */
import { ELFPLAETZE } from './kern/ehrungen.ts';
import { ehrungenVon, ligaIn, pokalschluessel, saisonsVon, spielertitel, summe } from './kern/geschichte.ts';
import { INTERIM } from './kern/karriere.ts';
import { saisonName } from './kern/regeln.ts';
import type { Bestwert, Ergebnis, Geschichte, Welt } from './kern/typen.ts';
import { meineLiga } from './kern/welt.ts';

const LEER: Geschichte = { seit: 0, saisons: [], ewig: {}, vereine: {}, leute: {}, wettbewerbe: {}, vereinsrekorde: {}, welt: { tore: [], spiele: [], vorlagen: [], titel: [] }, transfers: [], sensationen: [], derbys: {}, trainer: {}, laufbahnen: {}, ruhm: [] };
const akte = (w: Welt) => w.geschichte ?? LEER;
const verein = (w: Welt, id: string) => { const v = w.vereine[id]; return v ? { id, name: v.name, kurz: v.kurz, farbe: v.farbe } : { id: '', name: id, kurz: '–', farbe: '#5b6470' }; };
/** `seite`: Wohin ein Tipp auf den Namen führt. Von manchen früheren Spielern ist nur noch der Name bekannt. */
const person = (w: Welt, id: string) => { const g = akte(w), s = w.spieler[id], l = g.leute[id]; return { id, name: s?.name ?? l?.[0] ?? 'Unbekannt', nat: s?.nat ?? l?.[1] ?? '', pos: s?.pos ?? l?.[2] ?? null, seite: s ? 'spieler' as const : g.laufbahnen[id] ? 'legende' as const : null }; };
const wettbewerbsname = (w: Welt, id: string) => id.startsWith('pokal/') ? id.slice(6) : w.ligen.find(l => l.id === id)?.name ?? id;
const erg = (w: Welt, e?: Ergebnis) => e ? { saison: saisonName(e[0]), h: verein(w, e[1]), a: verein(w, e[2]), erg: [e[3], e[4]] as [number, number] } : null;
const zeilen = (w: Welt, l: Bestwert[], n = 10) => l.slice(0, n).map((x, i) => ({ rang: l.findIndex(y => y[1] === x[1]) + 1, key: `${x[0]}/${x[3] ?? i}`, p: person(w, x[0]), wert: x[1], v: verein(w, x[2]), saison: x[3] === undefined ? null : saisonName(x[3]) }));
const rekord = (w: Welt, x?: [number, string, number, number?]) => x ? { saison: saisonName(x[0]), v: verein(w, x[1]), wert: x[2], spiele: x[3] ?? null } : null;
/** Alle Wettbewerbe, für die es Einträge gibt oder die gerade laufen */
function wettbewerbe(w: Welt, mitPokal: boolean) {
  const pokale = mitPokal ? [...new Set([...akte(w).saisons.flatMap(s => s.pokale.map(p => p[0])), ...(w.pokale ?? []).map(p => p.name)])] : [];
  return [...w.ligen.map(l => ({ id: l.id, name: l.name, land: l.land })), ...pokale.map(p => ({ id: pokalschluessel(p), name: p, land: 'Pokale' }))];
}
/** Titel und Ehrungen zusammengefasst: „3× Meister der Bundesliga“ mit den Saisons */
const ORDEN: Record<string, string> = { spieler: 'Spieler der Saison', talent: 'Talent der Saison', jaeger: 'Torschützenkönig', elf: 'Elf der Saison', ballon: 'Ballon d’Or', weltfussballer: 'Weltfußballer', welttalent: 'Bestes Talent der Welt' };
function buendle(l: { saison: number; name: string }[]) {
  const m = new Map<string, number[]>(); for (const x of l) m.set(x.name, [...(m.get(x.name) ?? []), x.saison]); return [...m].map(([name, s]) => ({ name, anzahl: s.length, saisons: s.sort((a, b) => a - b).map(saisonName).join(', ') })).sort((a, b) => b.anzahl - a.anzahl || a.name.localeCompare(b.name, 'de'));
}
const titelname = (w: Welt, id: string) => id.startsWith('pokal/') ? id.slice(6) : `Meister ${wettbewerbsname(w, id)}`;
const ordenname = (w: Welt, was: string, liga?: string) => `${ORDEN[was]}${liga ? ` ${wettbewerbsname(w, liga)}` : ''}`;

export const geschichtsansichten = {
  /** Eine abgeschlossene Saison: Meister, Pokalsieger und Ehrungen einer Liga */
  geschichtssaison(w: Welt, q: { saison?: number; liga?: string } = {}) {
    const g = akte(w), s = g.saisons.find(x => x.saison === q.saison) ?? g.saisons.at(-1), liga = q.liga && w.ligen.some(l => l.id === q.liga) ? q.liga : meineLiga(w).id; if (!s) return { leer: true as const, beginn: saisonName(w.saison) };
    const e = s.ehrungen?.[liga], i = g.saisons.indexOf(s), t = w.archiv.find(a => a.saison === s.saison)?.tabellen[liga], elf = (l?: string[]) => l?.map((id, n) => ({ ...person(w, id), platz: ELFPLAETZE[n][0] })) ?? [];
    return { leer: false as const, saison: s.saison, name: saisonName(s.saison), vor: g.saisons[i - 1]?.saison ?? null, nach: g.saisons[i + 1]?.saison ?? null, liga, ligaName: wettbewerbsname(w, liga), ligen: wettbewerbe(w, false),
      meister: s.meister[liga] ? { v: verein(w, s.meister[liga][0]), trainer: s.meister[liga][1] ?? null, punkte: t?.find(z => z.verein === s.meister[liga][0])?.punkte ?? null } : null,
      ehrungen: e ? { spieler: e.s ? person(w, e.s) : null, talent: e.n ? person(w, e.n) : null, trainer: e.t ?? null, jaeger: e.j ? { ...person(w, e.j[0]), tore: e.j[1] } : null } : null, elf: elf(s.elf?.[liga]), mannschaft: (s.mannschaft?.[liga] ?? []).map(id => person(w, id)),
      laender: w.ligen.filter(l => l.stufe === 1 && l.art !== 'u21' && s.meister[l.id]).map(l => ({ id: l.id, land: l.land, liga: l.name, v: verein(w, s.meister[l.id][0]) })), pokale: s.pokale.map(p => ({ name: p[0], v: verein(w, p[1]), trainer: p[2] ?? null })),
      ballon: (s.ballon ?? []).map(x => ({ p: person(w, x[0]), punkte: x[1], v: verein(w, x[2]) })), weltfussballer: (s.weltfussballer ?? []).map(x => ({ p: person(w, x[0]), punkte: x[1], v: verein(w, x[2]) })), welttalent: s.welttalent ? person(w, s.welttalent) : null, welttrainer: s.welttrainer ?? null,
      wahlOffen: g.wahl?.saison === s.saison && !s.weltfussballer, ueberraschung: (s.ueberraschung ?? []).map(x => ({ liga: wettbewerbsname(w, x[0]), v: verein(w, x[1]), rang: x[2] })) };
  },
  /** Ewige Tabelle und Titelträger einer Liga oder eines Pokals */
  ewigeTabelle(w: Welt, q: { liga?: string } = {}) {
    const g = akte(w), alle = wettbewerbe(w, true), id = q.liga && alle.some(x => x.id === q.liga) ? q.liga : meineLiga(w).id, pokal = id.startsWith('pokal/'), jetzt = new Set(w.ligen.find(l => l.id === id)?.vereine);
    const sieger = [...g.saisons].reverse().flatMap(s => { const x = pokal ? s.pokale.find(p => p[0] === id.slice(6)) : s.meister[id], v = pokal ? x?.[1] : x?.[0], t = pokal ? (x as string[] | undefined)?.[2] : x?.[1]; return v ? [{ saison: saisonName(s.saison), v: verein(w, v), trainer: t ?? null }] : []; }), zahl = new Map<string, number>(); for (const x of sieger) zahl.set(x.v.id, (zahl.get(x.v.id) ?? 0) + 1);
    return { id, name: wettbewerbsname(w, id), pokal, ligen: alle, saisons: g.saisons.length, tabelle: Object.entries(g.ewig[id] ?? {}).sort(([, a], [, b]) => b[7] - a[7] || (b[5] - b[6]) - (a[5] - a[6]) || b[5] - a[5]).map(([v, e], i) => ({ platz: i + 1, v: verein(w, v), ich: v === w.verein, da: jetzt.has(v), saisons: e[0], sp: e[1], s: e[2], u: e[3], n: e[4], tore: e[5], gegen: e[6], punkte: e[7], meister: e[8], bester: e[9] })),
      sieger, rekordsieger: [...zahl].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([v, n]) => ({ v: verein(w, v), n })) };
  },
  /** Rekorde der ganzen Fußballwelt (`welt`) oder eines Wettbewerbs */
  rekorde(w: Welt, q: { liga?: string } = {}) {
    const g = akte(w), alle = wettbewerbe(w, true), id = q.liga ?? 'welt', r = g.wettbewerbe[id], trainer = Object.entries(g.trainer).filter(([, a]) => !a.mehrere).map(([name, a]) => ({ name, ...summe(a), titel: a.titel.length, verein: verein(w, a.st.at(-1)?.verein ?? ''), imAmt: a.st.some(t => !t.bis) }));
    const welt = id === 'welt' ? { tore: zeilen(w, g.welt.tore), spiele: zeilen(w, g.welt.spiele), vorlagen: zeilen(w, g.welt.vorlagen), titel: zeilen(w, g.welt.titel), trainerSiege: [...trainer].sort((a, b) => b.s - a.s).slice(0, 10), trainerTitel: trainer.filter(t => t.titel).sort((a, b) => b.titel - a.titel || b.s - a.s).slice(0, 10),
      transfers: g.transfers.slice(0, 15).map(t => ({ p: person(w, t[0]), abloese: t[1], nach: verein(w, t[2]), saison: saisonName(t[3]), von: verein(w, t[4]) })), sensationen: g.sensationen.slice(0, 15).map(x => ({ ...erg(w, x[2])!, wo: wettbewerbsname(w, x[1]), elfer: x[3] ?? null })) } : null;
    return { id, name: id === 'welt' ? 'Alle Wettbewerbe' : wettbewerbsname(w, id), ligen: alle, saisons: g.saisons.length, spaeter: g.saisons.length && g.seit > g.saisons[0].saison ? saisonName(g.seit) : null, welt,
      hier: r ? { sieg: erg(w, r.sieg), torreich: erg(w, r.torreich), punkte: rekord(w, r.punkte), wenigste: rekord(w, r.wenigste), angriff: rekord(w, r.angriff), abwehr: rekord(w, r.abwehr), serie: rekord(w, r.serie), jaeger: zeilen(w, r.jaeger), tore: zeilen(w, r.tore), spiele: zeilen(w, r.spiele), vorlagen: zeilen(w, r.vorlagen) } : null };
  },
  /** Alle Gewinner der weltweiten Wahlen */
  wahlen(w: Welt) {
    const g = akte(w), erste = (l?: [string, number, string][]) => l?.[0] ? { p: person(w, l[0][0]), v: verein(w, l[0][2]) } : null, meine = w.ligen.find(l => l.id === meineLiga(w).id)!;
    return { liga: meine.name, wahl: g.wahl && !g.saisons.find(s => s.saison === g.wahl!.saison)?.ballon ? { saison: saisonName(g.wahl.saison), spieler: g.wahl.spieler.filter(x => w.spieler[x[0]]).slice(0, 10).map(x => ({ p: person(w, x[0]), v: verein(w, x[2]) })).sort((a, b) => a.p.name.localeCompare(b.p.name, 'de')) } : null,
      saisons: [...g.saisons].reverse().filter(s => s.ehrungen).map(s => ({ saison: s.saison, name: saisonName(s.saison), ballon: erste(s.ballon), weltfussballer: erste(s.weltfussballer), talent: s.welttalent ? person(w, s.welttalent) : null, trainer: s.welttrainer ?? null, liga: ((e = s.ehrungen?.[meine.id]) => e ? { spieler: e.s ? person(w, e.s) : null, trainer: e.t ?? null } : null)() })) };
  },
  ruhmeshalle(w: Welt) { const g = akte(w); return [...g.ruhm].reverse().map(r => ({ art: r.art, id: r.id, name: r.art === 'spieler' ? person(w, r.id).name : r.id, nat: r.art === 'spieler' ? person(w, r.id).nat : '', saison: saisonName(r.saison), grund: r.grund, offen: r.art === 'trainer' ? !!g.trainer[r.id] : !!g.laufbahnen[r.id], ich: r.id === w.nutzer })); },
  derbys(w: Welt) {
    const g = akte(w), land = meineLiga(w).land, landVon = (id: string) => w.ligen.find(l => l.id === w.vereine[id]?.liga)?.land;
    return Object.entries(g.derbys).filter(([k]) => k.split('/').every(v => w.vereine[v])).map(([k, d]) => { const [a, b] = k.split('/'); return { id: k, a: verein(w, a), b: verein(w, b), spiele: d.b[0], siegeA: d.b[1], unentschieden: d.b[2], siegeB: d.b[3], toreA: d.b[4], toreB: d.b[5], hoch: erg(w, d.hoch), letzte: d.letzte.map(e => erg(w, e)!), mein: a === w.verein || b === w.verein, hier: landVon(a) === land }; }).sort((x, y) => +y.mein - +x.mein || +y.hier - +x.hier || y.spiele - x.spiele || x.a.name.localeCompare(y.a.name, 'de'));
  },
  vereinschronik(w: Welt, id: string) {
    const g = akte(w), r = g.vereinsrekorde[id], v = w.vereine[id], titel = [...g.saisons].flatMap(s => [...Object.entries(s.meister).filter(([, m]) => m[0] === id).map(([l]) => ({ saison: s.saison, name: titelname(w, l) })), ...s.pokale.filter(p => p[1] === id).map(p => ({ saison: s.saison, name: p[0] }))]);
    const transfer = (x?: Bestwert) => x ? { p: person(w, x[0]), summe: x[1], v: verein(w, x[2]), saison: saisonName(x[3]!) } : null;
    return { verein: verein(w, id), seit: g.saisons[0] ? saisonName(g.saisons[0].saison) : null, trainerJetzt: v.trainer, titel: buendle(titel), saisons: saisonsVon(g, id).map(s => ({ saison: saisonName(s.saison), liga: wettbewerbsname(w, s.liga), platz: s.platz, punkte: s.punkte, titel: titel.filter(t => t.saison === s.saison).map(t => t.name) })),
      sieg: erg(w, r?.sieg), pleite: erg(w, r?.pleite), kauf: transfer(r?.kauf), verkauf: transfer(r?.verkauf), tore: zeilen(w, r?.tore ?? [], 5), spiele: zeilen(w, r?.spiele ?? [], 5),
      trainer: Object.entries(g.trainer).flatMap(([name, a]) => a.st.filter(t => t.verein === id).map(t => ({ name, ...t }))).sort((a, b) => b.von.localeCompare(a.von)).slice(0, 20),
      derbys: geschichtsansichten.derbys(w).filter(d => d.a.id === id || d.b.id === id) };
  },
  /** Titel und Auszeichnungen eines aktiven Spielers */
  ehren(w: Welt, id: string) {
    const g = akte(w), s = w.spieler[id]; if (!s) return null; return { titel: buendle(spielertitel(g, s.hist).map(([saison, t]) => ({ saison, name: titelname(w, t) }))), orden: buendle(ehrungenVon(g, id).map(e => ({ saison: e.saison, name: ordenname(w, e.was, e.liga) }))) };
  },
  /** Laufbahn eines Spielers, der aufgehört hat */
  legende(w: Welt, id: string) {
    const g = akte(w), l = g.laufbahnen[id], r = g.ruhm.find(x => x.art === 'spieler' && x.id === id); if (!l) return null;
    return { ...person(w, id), ruf: l.ruf, ende: l.ende, ruhm: r ? { saison: saisonName(r.saison), grund: r.grund } : null, spiele: l.st.reduce((a, x) => a + x[3], 0), tore: l.st.reduce((a, x) => a + x[4], 0), vorlagen: l.st.reduce((a, x) => a + x[5], 0), stationen: [...l.st].reverse().map(x => ({ zeit: x[0] === x[1] ? saisonName(x[0]) : `${saisonName(x[0])} bis ${saisonName(x[1])}`, v: verein(w, x[2]), liga: ((y = ligaIn(g, x[2], x[1])) => y ? wettbewerbsname(w, y) : '')(), sp: x[3], tore: x[4], vor: x[5] })),
      titel: buendle(l.titel.map(([saison, t]) => ({ saison, name: titelname(w, t) }))), orden: buendle(l.ehrungen.map(([saison, t]) => { const i = t.indexOf('/'); return { saison, name: i < 0 ? ordenname(w, t) : ordenname(w, t.slice(0, i), t.slice(i + 1)) }; })), danach: w.ehemalige?.find(e => e.id === id)?.stationen.length ?? 0 };
  },
  /** Bilanz eines Trainers, Teil seiner Akte (traineransichten.ts) */
  trainerbilanz(w: Welt, name: string) {
    const g = akte(w), a = g.trainer[name]; if (!a || name === INTERIM) return null; const b = summe(a), r = g.ruhm.find(x => x.art === 'trainer' && x.id === name);
    return { name, ...b, mehrere: !!a.mehrere, ruhm: r ? { saison: saisonName(r.saison), grund: r.grund } : null, stationen: [...a.st].reverse().map(t => ({ ...t, v: verein(w, t.verein) })), titel: buendle(a.titel.map(([saison, t]) => ({ saison, name: titelname(w, t) }))), orden: buendle(g.saisons.flatMap(s => [...(s.welttrainer === name ? [{ saison: s.saison, name: 'Welttrainer' }] : []), ...Object.entries(s.ehrungen ?? {}).filter(([, e]) => e.t === name).map(([l]) => ({ saison: s.saison, name: `Trainer der Saison ${wettbewerbsname(w, l)}` }))])) };
  },
};
