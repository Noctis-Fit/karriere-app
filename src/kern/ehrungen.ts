/**
 * Auszeichnungen und Ruhmeshalle: Spieler, Trainer und Talent der Saison je Liga, Elf der Saison, Ballon d’Or, Weltfußballer und Hall of Fame.
 * Bewertet werden nur Leistungen aus dem Spiel: Noten, Tabellenplatz, Titel, Stärke der Liga. Alle Gewichte sind gewählt, nicht gemessen.
 * Gebrochene Rekorde, Wahlen und Aufnahmen stehen auch in der gemeinsamen Chronik. Überraschungsmeister trägt dort schon vereinswelt.ts ein.
 * Ehrungen wirken: Geehrte Spieler sind zufriedener, der Ruf des Nutzers und das Vertrauen des Vorstands steigen, die Medien berichten.
 */
import { alter } from './datum.ts';
import { ehrungenVon, grosserTitel, ligaIn, spielertitel, summe, type Jahr, type Rekordbruch } from './geschichte.ts';
import { zeigeGeld } from './markt.ts';
import { fans, laune, poste, vertrauen, wuerfel } from './medien.ts';
import { saisonName } from './regeln.ts';
import { staerke } from './staerke.ts';
import type { Geschichte, Geschichtssaison, Pos, Spieler, TabellenZeile, Welt } from './typen.ts';
import { trageEin } from './vereinswelt.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';

const ELFLIGEN = 12, JUNG = 21, klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mittel = (l: number[]) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
/** Plätze der Elf der Saison im 4-3-3 und wer dort spielen darf */
export const ELFPLAETZE: Pos[][] = [['TW'], ['RV'], ['IV'], ['IV'], ['LV'], ['DM', 'ZM'], ['ZM', 'OM', 'DM'], ['OM', 'ZM'], ['RA', 'LA'], ['ST'], ['LA', 'RA']];
const jung = (w: Welt, s: Spieler) => alter(s.geb, `${w.saison}-07-01`) <= JUNG;
/** Noten hängen an Toren. Abwehrspieler und Torhüter bekommen deshalb einen Ausgleich, sonst gewännen nur Stürmer. */
const AUSGLEICH: Record<Pos, number> = { TW: 0.2, RV: 0.12, IV: 0.18, LV: 0.12, DM: 0.14, ZM: 0.1, OM: 0.03, RA: 0.02, LA: 0.02, ST: -0.12 };

/** Ehrungen aller Männerligen am Saisonende */
export function ehre(w: Welt, g: Geschichte, s: Geschichtssaison, tabellen: Record<string, TabellenZeile[]>, jahr: Jahr, stark: Map<string, number>, brueche: Rekordbruch[]) {
  const ligen = w.ligen.filter(l => l.art !== 'u21' && tabellen[l.id]?.[0]?.sp), platz = new Map<string, number>(), spiele = new Map<string, number>(), schnitt = new Map<string, number>();
  for (const l of ligen) { const t = tabellen[l.id]; t.forEach((z, i) => platz.set(z.verein, i / Math.max(1, t.length - 1))); spiele.set(l.id, Math.max(...t.map(z => z.sp))); schnitt.set(l.id, mittel(l.vereine.map(v => stark.get(v) ?? 50))); }
  const feld = new Map<string, { s: Spieler; p: number; sp: number; tore: number; verein: string }[]>(ligen.map(l => [l.id, []]));
  for (const [id, e] of jahr) for (const h of e) {
    const l = ligaIn(g, h.verein, s.saison), f = l && feld.get(l); if (!f || !h.sp) continue; const x = w.spieler[id], da = f.find(y => y.s === x);
    const p = h.note / h.sp + AUSGLEICH[x.pos] + (1 - platz.get(h.verein)!) * 0.35 + (staerke(x) - schnitt.get(l)!) * 0.012; if (da) { da.p = (da.p * da.sp + p * h.sp) / (da.sp + h.sp); da.sp += h.sp; da.tore += h.tore; da.verein = h.verein; } else f.push({ s: x, p, sp: h.sp, tore: h.tore, verein: h.verein });
  }
  s.ehrungen = {}; s.elf = {}; s.mannschaft = {}; s.ueberraschung = [];
  const grosse = new Set([...ligen].filter(l => l.stufe === 1).sort((a, b) => schnitt.get(b.id)! - schnitt.get(a.id)!).slice(0, ELFLIGEN).map(l => l.id)).add(meineLiga(w).id);
  for (const l of ligen) {
    const t = tabellen[l.id], alle = feld.get(l.id)!, f = alle.filter(x => x.sp >= spiele.get(l.id)! * 0.5).sort((a, b) => b.p - a.p), j = alle.reduce<typeof alle[number] | null>((a, x) => x.tore > (a?.tore ?? 0) ? x : a, null), n = f.find(x => jung(w, x.s) && x.sp >= spiele.get(l.id)! * 0.6);
    const erwartet = [...l.vereine].sort((a, b) => stark.get(b)! - stark.get(a)!), tr = t.map((z, i) => ({ z, i, name: trainerSeitWinter(w, g, z.verein) })).filter(x => x.name).map(x => ({ name: x.name!, p: (erwartet.indexOf(x.z.verein) - x.i) / t.length + (x.i === 0 ? 0.42 : 0) + x.z.punkte / Math.max(1, x.z.sp) * 0.2 })).sort((a, b) => b.p - a.p)[0];
    s.ehrungen[l.id] = { ...(f[0] && { s: f[0].s.id }), ...(tr && { t: tr.name }), ...(n && { n: n.s.id }), ...(j && { j: [j.s.id, j.tore] }) };
    const m = s.meister[l.id]?.[0], rang = m ? erwartet.indexOf(m) + 1 : 0; if (m && l.stufe === 1 && rang >= 4) s.ueberraschung.push([l.id, m, rang]);
    if (!grosse.has(l.id)) continue; const weg = new Set<Spieler>(), elf = ELFPLAETZE.flatMap(p => { const x = f.find(y => p.includes(y.s.pos) && !weg.has(y.s)); if (!x) return []; weg.add(x.s); return [x.s.id]; }); if (elf.length === 11) s.elf[l.id] = elf;
    if (m) { const k = alle.filter(x => x.verein === m).sort((a, b) => b.sp - a.sp), tw = k.find(x => x.s.pos === 'TW'), r = [...(tw ? [tw] : []), ...k.filter(x => x.s.pos !== 'TW').slice(0, 10)]; if (r.length === 11) s.mannschaft[l.id] = r.map(x => x.s.id); }
  }
  melde(w, g, s, brueche);
}
/** Trainer des Vereins, wenn er spätestens seit dem Winter im Amt ist */
function trainerSeitWinter(w: Welt, g: Geschichte, verein: string) { const n = w.vereine[verein].trainer, a = g.trainer[n]; return a && !a.mehrere && a.st.some(t => !t.bis && t.verein === verein && t.von < `${w.saison + 1}-01-15`) ? n : null; }

const name = (w: Welt, g: Geschichte, id: string) => w.spieler[id]?.name ?? g.leute[id]?.[0] ?? 'Unbekannt';
/** Postfach, Netzwerke und Folgen. Gemeldet wird, was die eigene Liga, den eigenen Verein oder die ganze Fußballwelt betrifft. */
function melde(w: Welt, g: Geschichte, s: Geschichtssaison, brueche: Rekordbruch[]) {
  const l = meineLiga(w), e = s.ehrungen?.[l.id], mein = (id?: string) => !!id && !!w.verein && w.spieler[id]?.verein === w.verein, trainer = w.verein ? w.vereine[w.verein].trainer : '';
  if (e?.s && w.spieler[e.s]?.verein) trageEin(w, 'auszeichnung', w.spieler[e.s].verein!, `${name(w, g, e.s)} ist Spieler der Saison in der ${l.name}.${e.t ? ` Trainer der Saison ist ${e.t}.` : ''}`, 2);
  if (e && w.verein) {
    const zeilen = [e.s && `Spieler der Saison: ${name(w, g, e.s)}.`, e.t && `Trainer der Saison: ${e.t}.`, e.n && `Bestes Talent: ${name(w, g, e.n)}.`, e.j && `Torschützenkönig: ${name(w, g, e.j[0])} mit ${e.j[1]} Toren.`].filter(Boolean), elf = (s.elf?.[l.id] ?? []).filter(mein);
    if (zeilen.length) nachricht(w, `Die Auszeichnungen der ${l.name}`, `${zeilen.join(' ')}${elf.length ? ` In der Elf der Saison ${elf.length > 1 ? 'stehen' : 'steht'} von uns: ${elf.map(id => name(w, g, id)).join(', ')}.` : ''}`, mein(e.s) || mein(e.n) || mein(e.j?.[0]) || e.t === trainer);
    for (const id of elf) laune(w.spieler[id], 3); for (const id of new Set([e.s, e.n, e.j?.[0]])) if (mein(id)) laune(w.spieler[id!], 7);
    if (e.t === trainer) { if (trainer === w.nutzer) { w.ruf = (w.ruf ?? 60) + 1.2; vertrauen(w, 6); } if (w.medien) fans(w.medien, 4); }
    if (w.medien && e.s) { const x = w.spieler[e.s]; if (x?.verein) poste(w, wuerfel(w, 'ehrung/liga'), { thema: 'interview', art: 'presse', verein: x.verein, s: x, text: `${x.name} (${vereinsName(w, x.verein)}) ist Spieler der Saison in der ${l.name}.${e.t ? ` Zum Trainer der Saison wurde ${e.t} gewählt.` : ''}`, mixThema: 'gut', mix: ['fan', 'fan', 'spieler'] }); }
  }
  for (const b of brueche) {
    const liga = b.liga && w.ligen.find(x => x.id === b.liga), nah = b.verein === w.verein || b.liga === l.id;
    const wer = b.spieler ? name(w, g, b.spieler) : '', v = vereinsName(w, b.verein), text = b.art === 'punkte' ? `Rekord in der ${(liga as { name: string }).name}: ${v} holt ${b.wert} Punkte. Die alte Bestmarke lag bei ${b.alt}.` : b.art === 'jaeger' ? `${b.wert} Tore in einer Saison: ${wer} (${v}) stellt in der ${(liga as { name: string }).name} einen neuen Rekord auf. Bisher waren es ${b.alt}.`
      : b.art === 'transfer' ? `Nie war ein Spieler teurer: ${v} zahlt ${zeigeGeld(b.wert)} für ${wer}. Der alte Rekord lag bei ${zeigeGeld(b.alt)}.` : `${wer} ist jetzt mit ${b.wert} Toren der erfolgreichste Torschütze seit ${g.saisons[0].saison}.`;
    if (w.vereine[b.verein] && (!liga || nah || liga.stufe === 1)) trageEin(w, 'rekord', b.verein, text, liga ? 2 : 3); if (!w.medien || (liga && !nah)) continue;
    poste(w, wuerfel(w, `rekord/${b.art}/${b.liga ?? ''}`), { thema: 'interview', art: 'presse', verein: b.verein, ...(b.spieler && w.spieler[b.spieler] && { s: w.spieler[b.spieler] }), gross: !liga, text, mixThema: 'gut', mix: ['fan', 'fan', 'presse'] });
    if (b.verein === w.verein) nachricht(w, 'Ein Rekord für die Geschichte', text, false, 'Geschäftsstelle');
  }
}

/* ---------- Ballon d’Or und Weltfußballer ---------- */
/** Gewicht der Titel bei den weltweiten Wahlen. Ein nationaler Titel zählt umso mehr, je stärker die Liga ist. */
const TITEL: Record<string, number> = { 'pokal/Champions League': 0.34, 'pokal/Europa League': 0.12, 'pokal/Conference League': 0.05 };
const TURNIER: Partial<Record<string, number>> = { wm: 0.42, em: 0.28, copa: 0.22, afrika: 0.14, asien: 0.08, gold: 0.06 };
/** Am Saisonende: Anwärter für die Wahlen im Oktober und Dezember */
export function stelleWahlAuf(w: Welt, g: Geschichte, s: Geschichtssaison, tabellen: Record<string, TabellenZeile[]>, jahr: Jahr, stark: Map<string, number>) {
  const niveau = new Map(w.ligen.filter(l => l.art !== 'u21').map(l => [l.id, mittel(l.vereine.map(v => stark.get(v) ?? 50))])), top = Math.max(...w.ligen.filter(l => l.stufe === 1).map(l => niveau.get(l.id) ?? 0)), titelwert = (id: string, liga: string | null) => TITEL[id] ?? (grosserTitel(w, id) ? klemme(0.2 - (top - (niveau.get(liga ?? '') ?? 0)) * 0.02, 0.02, 0.2) * (id.startsWith('pokal/') ? 0.4 : 1) : 0);
  const l: { s: Spieler; p: number; v: string }[] = [];
  for (const [id, e] of jahr) {
    const x = w.spieler[id], h = e.at(-1)!, liga = ligaIn(g, h.verein, s.saison); if (!liga || !niveau.has(liga) || staerke(x) < top - 6) continue;
    const z = e.reduce((a, y) => ({ sp: a.sp + y.sp + (y.pokal?.sp ?? 0), note: a.note + y.note + (y.pokal?.note ?? 0), tore: a.tore + y.tore + (y.pokal?.tore ?? 0) }), { sp: 0, note: 0, tore: 0 }); const t = tabellen[liga]; if (z.sp < Math.min(25, t[0].sp * 0.75)) continue;
    const platz = t.findIndex(y => y.verein === h.verein) / Math.max(1, t.length - 1);
    l.push({ s: x, v: h.verein, p: z.note / z.sp + AUSGLEICH[x.pos] * 0.8 + (niveau.get(liga)! - top) * 0.045 + (staerke(x) - 85) * 0.03 + (1 - platz) * 0.12 + spielertitel(g, e).reduce((a, [, y]) => a + titelwert(y, liga), 0) });
  }
  l.sort((a, b) => b.p - a.p); const rund = (n: number) => Math.round(n * 1000) / 1000;
  const trainer = Object.entries(g.trainer).flatMap(([n, a]) => { const st = a.st.find(t => !t.bis); if (!st || a.mehrere || !trainerSeitWinter(w, g, st.verein)) return []; const liga = ligaIn(g, st.verein, s.saison), t = liga && tabellen[liga]; if (!t || !niveau.has(liga)) return []; const i = t.findIndex(z => z.verein === st.verein), rang = [...t].sort((x, y) => stark.get(y.verein)! - stark.get(x.verein)!).findIndex(z => z.verein === st.verein);
    return [[n, rund((rang - i) / t.length * 0.5 + (niveau.get(liga)! - top) * 0.03 + t[i].punkte / Math.max(1, t[i].sp) * 0.15 + a.titel.filter(y => y[0] === s.saison).reduce((x, y) => x + titelwert(y[1], liga), 0))] as [string, number]]; }).sort((a, b) => b[1] - a[1]).slice(0, 10);
  g.wahl = { saison: s.saison, spieler: l.slice(0, 30).map(x => [x.s.id, rund(x.p), x.v]), talente: l.filter(x => jung(w, x.s)).slice(0, 10).map(x => [x.s.id, rund(x.p)]), trainer };
  // Reicht die Stärke der Welt nicht für junge Anwärter, bleiben die besten Talente der Ligen.
  if (!g.wahl.talente.length) g.wahl.talente = Object.entries(s.ehrungen ?? {}).flatMap(([liga, e]) => e.n ? [[e.n, rund(staerke(w.spieler[e.n]) / 100 + (niveau.get(liga) ?? 0) / 100)] as [string, number]] : []).sort((a, b) => b[1] - a[1]).slice(0, 10);
}
/** Ein großes Turnier, das seit der vorigen Wahl zu Ende ging, zählt bei der Wahl mit. */
function turnierbonus(w: Welt, seit: string) {
  const r = new Map<string, number>(); for (const t of w.turniere ?? []) if (t.phase === 'fertig' && t.sieger && t.ende > seit && t.ende <= w.datum) for (const [land, k] of Object.entries(t.kader)) for (const n of k) if (n.id && n.sp) r.set(n.id, (r.get(n.id) ?? 0) + (TURNIER[t.art] ?? 0) * (land === t.sieger ? 1 : land === t.zweiter ? 0.35 : 0) + n.tore * 0.02 * ((TURNIER[t.art] ?? 0) > 0.2 ? 1 : 0.4)); return r;
}
/** Verteilt Stimmen: Der Erste bekommt die meisten Punkte, der Abstand folgt der Bewertung. */
const stimmen = (l: { id: string; p: number; v: string }[]) => { const x = l.sort((a, b) => b.p - a.p).slice(0, 10), e = x.map(y => Math.exp((y.p - x[0].p) * 3.5)); return x.map((y, i): [string, number, string] => [y.id, Math.round(e[i] / e.reduce((a, b) => a + b, 0) * 2400), y.v]); };
const TAGE = { ballon: '-10-26', welt: '-12-15' };
export function waehle(w: Welt, g: Geschichte) {
  const o = g.wahl, tag = w.datum.slice(4), s = o && g.saisons.find(x => x.saison === o.saison); if (!o || !s || !o.spieler.length || (tag !== TAGE.ballon && tag !== TAGE.welt) || +w.datum.slice(0, 4) !== o.saison + 1) return;
  const aktiv = o.spieler.filter(x => w.spieler[x[0]]), bonus = turnierbonus(w, `${o.saison}${TAGE.ballon}`); if (!aktiv.length) return;
  if (tag === TAGE.ballon && !s.ballon) {
    s.ballon = stimmen(aktiv.map(([id, p, v]) => ({ id, v, p: p + (bonus.get(id) ?? 0) }))); const t = o.talente.find(x => w.spieler[x[0]]); if (t) s.welttalent = t[0];
    verkuende(w, g, s, 'Ballon d’Or', s.ballon, t ? ` Bestes Talent der Welt ist ${name(w, g, t[0])}.` : ''); if (t && w.verein && w.spieler[t[0]].verein === w.verein) laune(w.spieler[t[0]], 5);
  } else if (tag === TAGE.welt && !s.weltfussballer) {
    // Trainer und Kapitäne schauen stärker auf das laufende Halbjahr und auf den Namen.
    const jetzt = (x: Spieler) => x.stat.sp + (x.pokal?.sp ?? 0) >= 8 ? ((x.stat.note + (x.pokal?.note ?? 0)) / (x.stat.sp + (x.pokal?.sp ?? 0)) - 7) * 0.7 : -0.2;
    s.weltfussballer = stimmen(aktiv.map(([id, p, v]) => ({ id, v: w.spieler[id].verein ?? v, p: p * 0.8 + (bonus.get(id) ?? 0) * 0.8 + jetzt(w.spieler[id]) + (staerke(w.spieler[id]) - 85) * 0.02 }))); const t = o.trainer[0]?.[0]; if (t) s.welttrainer = t;
    verkuende(w, g, s, 'Weltfußballer', s.weltfussballer, t ? ` Welttrainer ist ${t}.` : '');
    if (t && w.verein && w.vereine[w.verein].trainer === t) { if (t === w.nutzer) { w.ruf = (w.ruf ?? 60) + 2.5; vertrauen(w, 8); nachricht(w, 'Du bist Welttrainer des Jahres', `Trainer und Kapitäne aus aller Welt haben dich für die Saison ${saisonName(s.saison)} zum besten Trainer gewählt. Wir sind stolz auf dich.`, true, 'Vorstand'); } if (w.medien) fans(w.medien, 5); }
  }
}
function verkuende(w: Welt, g: Geschichte, s: Geschichtssaison, was: string, l: [string, number, string][], dazu: string) {
  const x = w.spieler[l[0][0]], v = x.verein ?? l[0][2], podest = l.slice(1, 3).map(y => name(w, g, y[0])), meine = l.map((y, i) => ({ s: w.spieler[y[0]], i })).filter(y => w.verein && y.s?.verein === w.verein), oft = g.saisons.filter(y => (was === 'Weltfußballer' ? y.weltfussballer : y.ballon)?.[0][0] === x.id).length;
  const text = was === 'Weltfußballer' ? `${x.name} (${vereinsName(w, v)}) ist Weltfußballer des Jahres` : `${x.name} (${vereinsName(w, v)}) gewinnt den Ballon d’Or`;
  if (w.vereine[v]) trageEin(w, 'auszeichnung', v, `${text}.${dazu}`, 3);
  if (w.medien) poste(w, wuerfel(w, `wahl/${was}`), { thema: 'interview', art: 'presse', verein: v, s: x, gross: true, wucht: 3, text: `${text}${oft > 1 ? `, schon zum ${oft}. Mal` : ''}.${podest.length === 2 ? ` Dahinter folgen ${podest.join(' und ')}.` : ''}${dazu}`, mixThema: 'gut', mix: ['fan', 'fan', 'gegner', 'spieler'] });
  for (const m of meine) laune(m.s, m.i === 0 ? 12 : 4);
  if (meine.length) { nachricht(w, meine[0].i === 0 ? `${meine[0].s.name}: ${was}` : `Unsere Spieler bei der Wahl: ${was}`, `${text}. Von uns ${meine.length > 1 ? 'landen' : 'landet'} ${meine.map(m => `${m.s.name} auf Platz ${m.i + 1}`).join(', ')}.${dazu}`, meine[0].i === 0, 'Geschäftsstelle'); w.post[0].spieler = meine[0].s.id; }
}

/* ---------- Ruhmeshalle ---------- */
const RUHM_SPIELER = 12, RUHM_TRAINER = 14;
/** Ein Titel zählt umso mehr, je stärker die erste Liga des Landes ist. Für die stärkste Liga gilt der volle Wert. */
function titelwerte(w: Welt): (id: string) => number {
  const n = new Map(w.ligen.filter(l => l.stufe === 1 && l.art !== 'u21').map(l => [l.land, { id: l.id, n: mittel(l.vereine.map(v => w.vereine[v].niveau)) }])), top = Math.max(...[...n.values()].map(x => x.n)), kraft = (land?: string) => land && n.has(land) ? klemme(1 - (top - n.get(land)!.n) * 0.05, 0.05, 1) : 0;
  return id => id === 'pokal/Champions League' ? 2.5 : id === 'pokal/Europa League' ? 1.2 : id === 'pokal/Conference League' ? 0.5 : !grosserTitel(w, id) ? 0 : id.startsWith('pokal/') ? 0.4 * kraft(w.pokale?.find(p => `pokal/${p.name}` === id)?.land) : 1.2 * kraft(w.ligen.find(l => l.id === id)!.land);
}
const gross = (t: string) => t[0].toUpperCase() + t.slice(1);
const zahl = (n: number, eins: string, mehr: string) => n === 1 ? `ein${eins}` : `${n} ${mehr}`;
/** Spieler kommen nach dem Karriereende hinein, Trainer schon im Amt. `s`: Spieler, der gerade aufhört, sonst werden die Trainer geprüft. */
export function ruhmeshalle(w: Welt, g: Geschichte, s: Spieler | null) {
  const titelpunkte = titelwerte(w);
  if (s) {
    const x = g.laufbahnen[s.id]; if (!x || g.ruhm.some(r => r.id === s.id)) return; const e = ehrungenVon(g, s.id), n = (was: string) => e.filter(y => y.was === was).length, sp = x.st.reduce((a, y) => a + y[3], 0), tore = x.st.reduce((a, y) => a + y[4], 0), titel = x.titel.filter(t => grosserTitel(w, t[1])).length, cl = x.titel.filter(t => t[1] === 'pokal/Champions League').length;
    const p = Math.max(0, x.ruf - 84) * 1.6 + x.titel.reduce((a, t) => a + titelpunkte(t[1]), 0) + n('ballon') * 6 + n('weltfussballer') * 5 + n('spieler') * (x.ruf >= 82 ? 1.5 : 0.3) + n('elf') * 0.6 + (g.welt.tore.findIndex(y => y[0] === s.id) + 1 || 99) ** -1 * 5 + (sp >= 400 ? 2 : 0); if (p < RUHM_SPIELER) return;
    const teile = [n('ballon') && zahl(n('ballon'), ' Ballon d’Or', 'Ballons d’Or'), n('weltfussballer') && `${n('weltfussballer')}× Weltfußballer`, cl && `${cl}× Champions League`, titel - cl > 0 && zahl(titel - cl, `${cl ? ' weiterer' : ''} großer Titel`, `${cl ? 'weitere ' : ''}große Titel`)].filter(Boolean), grund = teile.length ? gross(teile.join(', ')) : `Einer der besten Spieler seiner Zeit, beste Stärke ${x.ruf}`;
    g.ruhm.push({ art: 'spieler', id: s.id, saison: g.saisons.at(-1)?.saison ?? w.saison, grund: `${grund}. ${sp} Spiele${tore ? ` und ${zahl(tore, ' Tor', 'Tore')}` : ''} seit ${g.saisons[0]?.saison ?? w.saison}.` }); feiere(w, g, s.name, s.verein ?? x.st.at(-1)?.[2] ?? null, grund, x.st.some(y => y[2] === w.verein)); return;
  }
  for (const [n, a] of Object.entries(g.trainer)) {
    if (a.mehrere || !a.titel.length || g.ruhm.some(r => r.id === n)) continue; const welt = g.saisons.filter(x => x.welttrainer === n).length, b = summe(a), p = a.titel.reduce((x, t) => x + titelpunkte(t[1]), 0) + welt * 3 + b.sp / 150; if (p < RUHM_TRAINER || b.sp < 150) continue;
    const titel = a.titel.filter(t => grosserTitel(w, t[1])).length, grund = `${titel} große Titel${welt ? `, ${welt}× Welttrainer` : ''}`; g.ruhm.push({ art: 'trainer', id: n, saison: g.saisons.at(-1)?.saison ?? w.saison, grund: `${grund}. ${b.s} Siege in ${b.sp} Spielen.` }); const wo = a.st.at(-1)?.verein ?? null; feiere(w, g, n, wo, grund, wo === w.verein);
    if (n === w.nutzer) { w.ruf = (w.ruf ?? 60) + 2; nachricht(w, 'Du bist in der Hall of Fame', `Mit ${titel} großen Titeln gehörst du jetzt zu den Legenden dieses Sports.`, true, 'Geschäftsstelle'); }
  }
}
function feiere(w: Welt, g: Geschichte, wer: string, verein: string | null, grund: string, mein: boolean) {
  if (verein && w.vereine[verein]) trageEin(w, 'ruhm', verein, `${wer} kommt in die Hall of Fame. ${grund}.`, 3);
  if (w.medien && verein && w.vereine[verein]) poste(w, wuerfel(w, `ruhm/${g.ruhm.length}`), { thema: 'interview', art: 'presse', verein, gross: true, text: `Aufnahme in die Hall of Fame: ${wer}. ${grund}.`, mixThema: 'gut', mix: ['fan', 'fan', 'presse'] });
  if (mein && wer !== w.nutzer) { nachricht(w, `${wer} kommt in die Hall of Fame`, `${grund}. Unser Verein ist ein Teil dieser Geschichte.`, false, 'Geschäftsstelle'); if (w.medien) fans(w.medien, 2); }
}
