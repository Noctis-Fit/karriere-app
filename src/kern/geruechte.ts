/**
 * Gerüchte über Spieler, Trainer und den Nutzer. Jedes Haus liegt unterschiedlich oft richtig (medienhaeuser.ts).
 * Richtige Gerüchte beruhen auf Tatsachen der Spielwelt, falsche sind erfunden. Beides klärt sich nach einigen Tagen öffentlich.
 * Gerüchte ändern nichts an der Spielwelt. Inhaltlich geht es nur um Wechsel, Verträge und sportliche Lage.
 */
import { kader } from './aufstellung.ts';
import { plusTage, tageZwischen, zeige } from './datum.ts';
import { einigung, marktwert, niveau, offen, vereinbarung, zeigeGeld } from './markt.ts';
import { faellig, fans, frage, interessent, poste, ruhe, wuerfel } from './medien.ts';
import { waehleReporter } from './schier.ts';
import { mitarbeiter } from './schierteam.ts';
import { REPORTERECHO, REPORTERTON } from './schiertexte.ts';
import { HAEUSER, HAUSLISTE, landVon, sprecher } from './medienhaeuser.ts';
import { AUSGANG, GERUECHTE, HAUSECHO, HAUSTON, NUTZERECHO } from './meldungstexte.ts';
import { geschuetzt } from './schutz.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import type { Geruecht, Geruechteart, Haus, Spieler, Welt } from './typen.ts';
import { meineLiga, vereinsName } from './welt.ts';
import type { Zufall } from './zufall.ts';

const KLAERUNG: Record<Geruechteart, [number, number]> = { einigung: [4, 12], interesse: [6, 16], wunsch: [8, 20], unruhe: [5, 14], trainer: [8, 18], nutzer: [6, 14] };
const MERKE = 40, REAKTION: Record<Geruechteart, string> = { einigung: 'geruecht', interesse: 'geruecht', wunsch: 'wunsch', unruhe: 'interview', trainer: 'debatte', nutzer: 'gut' };
type Fall = Pick<Geruecht, 'art' | 'spieler' | 'verein' | 'ziel' | 'trainer'>;
const fuelle = (w: Welt, t: string, g: Fall, x = '') => t.replace(/\{s\}/g, w.spieler[g.spieler!]?.name ?? '').replace(/\{v\}/g, g.verein ? vereinsName(w, g.verein) : '').replace(/\{z\}/g, g.ziel ? vereinsName(w, g.ziel) : '').replace(/\{t\}/g, g.trainer ?? '').replace(/\{n\}/g, w.nutzer).replace(/\{x\}/g, x);

/** Veröffentlicht ein Gerücht und merkt es sich bis zur Klärung. */
export function streue(w: Welt, z: Zufall, haus: Haus, wahr: boolean, f: Fall, von?: string): Geruecht {
  const m = w.medien!, s = f.spieler ? w.spieler[f.spieler] : undefined, id = m.nr++, l = m.geruechte ??= [], eigen = !!w.verein && (f.verein === w.verein || f.ziel === w.verein), heim = meineLiga(w).land;
  // Der Beitrag gehört zu dem Verein, der dem Nutzer näher liegt. Daran hängt auch das Konto mit Länderkürzel.
  const bezug = [f.verein, f.ziel].find(v => v && v === w.verein) ?? [f.verein, f.ziel].find(v => v && landVon(w, v) === heim) ?? f.verein ?? f.ziel!;
  const b = poste(w, z, { thema: 'geruecht', art: 'presse', haus, ...(von && { name: von }), verein: bezug, s, gross: !!s && marktwert(s, w.datum) >= 60e6, text: fuelle(w, z.aus(von ? REPORTERTON[f.art] : HAUSTON[haus]?.[f.art] ?? GERUECHTE[f.art]), f), mixThema: REAKTION[f.art], mix: f.art === 'nutzer' ? [] : eigen && f.verein === w.verein && f.ziel ? ['fan', 'fan', 'gegner'] : ['fan', 'fan'], wucht: haus === 'bambizimo' ? 2 : 1.2, extra: { geruecht: id } });
  const echo = (texte: readonly string[], name: string) => b.kommentare.push({ name, art: 'fan', text: z.aus(texte) });
  if (f.art === 'nutzer') { echo(NUTZERECHO.slice(0, 2), `kurvenkind_${z.zahl(10, 99)}`); echo(NUTZERECHO.slice(2), `dauerkarte_${z.zahl(10, 99)}`); }
  const hall = von ? REPORTERECHO : HAUSECHO[haus]; if (hall && z.chance(0.6)) echo(hall, `newsticker_${z.zahl(10, 99)}`);
  const g: Geruecht = { id, ...f, haus, ...(von && { von }), datum: w.datum, klar: plusTage(w.datum, z.zahl(...KLAERUNG[f.art])), wahr, beitrag: b.id }; l.unshift(g);
  if (l.length > MERKE) m.geruechte = l.filter((x, i) => !x.ausgang || i < MERKE); return g;
}

/* ---------- Auswahl ---------- */
/** Vereine der eigenen Liga mit der Zahl der Plätze, die sie unter ihren Möglichkeiten stehen */
function lagen(w: Welt) { const l = meineLiga(w), t = ligatabelle(l, w.spiele); if (t[0].sp < 6) return []; const n = new Map(l.vereine.map(id => [id, niveau(w, id)])), rang = [...l.vereine].sort((a, b) => n.get(b)! - n.get(a)!); return t.map((x, i) => ({ id: x.verein, zuTief: i - rang.indexOf(x.verein) })).filter(x => !!sprecher(w, x.id)); }
/** Bekannte Spieler aus der eigenen Liga und die besten aus allen Ligen, ohne den eigenen Verein */
function bekannte(w: Welt, z: Zufall): Spieler | null {
  const liga = meineLiga(w).id, nah = z.chance(0.6), n = nah ? 0 : 82, l = Object.values(w.spieler).filter(s => s.verein && s.verein !== w.verein && !s.leiheVon && !s.leiheAn && !vereinbarung(w, s.id) && (nah ? w.vereine[s.verein].liga === liga : w.vereine[s.verein].liga !== 'gast' && staerke(s) >= n));
  if (!l.length) return nah ? null : bekannte(w, z); const oben = l.map(s => [s, staerke(s)] as const).sort((a, b) => b[1] - a[1]).slice(0, 90); return z.aus(oben)[0];
}
/** Ein wichtiger Spieler aus dem Bereich eines Reporters */
function ausVereinen(w: Welt, z: Zufall, nur: string[]): Spieler | null { const l = nur.filter(v => v !== w.verein && w.vereine[v]).flatMap(v => kader(w, v).filter(s => !s.leiheVon && !vereinbarung(w, s.id)).map(s => [s, staerke(s)] as const).sort((a, b) => b[1] - a[1]).slice(0, 14)); return l.length ? z.aus(l)[0] : null; }
/** Sucht einen passenden Fall: eine Tatsache, wenn die Meldung stimmen soll, sonst eine Erfindung. */
function suche(w: Welt, z: Zufall, art: Geruechteart, wahr: boolean, nur?: string[]): Fall | null {
  const nah = (...l: (string | null | undefined)[]) => !nur || l.some(v => !!v && nur.includes(v));
  // Wer gerade erst Thema war, bekommt eine Pause.
  const m = w.medien!, belegt = new Set([...(m.geruechte ?? []).filter(g => !g.ausgang || tageZwischen(g.datum, w.datum) < 45).map(g => g.spieler), ...m.beitraege.slice(0, 60).filter(b => b.art !== 'spieler' && b.verein !== w.verein).map(b => b.spieler)]), frei = (id?: string) => !!id && !!w.spieler[id] && !belegt.has(id) && !geschuetzt(w, w.spieler[id]), k = w.verein ? kader(w, w.verein).filter(s => !s.leiheVon && !vereinbarung(w, s.id) && frei(s.id)) : [];
  switch (art) {
    case 'einigung': {
      if (!wahr) { const s = nur ? ausVereinen(w, z, nur) : bekannte(w, z), ziel = s && frei(s.id) && interessent(w, z, s); return ziel && ziel !== w.verein ? { art, spieler: s.id, verein: s.verein!, ziel } : null; }
      const l = offen(w).filter(x => x.von && x.von !== w.verein && x.nach !== w.verein && nah(x.von, x.nach) && !x.leihe && tageZwischen(x.vereinbart, w.datum) <= 21 && frei(x.spieler)); if (!l.length) return null;
      const x = z.gewichtet(l, x => 1.25 ** Math.max(0, staerke(w.spieler[x.spieler]) - 60) * (landVon(w, x.nach) === meineLiga(w).land || landVon(w, x.von!) === meineLiga(w).land ? 6 : 1)); return { art, spieler: x.spieler, verein: x.von!, ziel: x.nach };
    }
    case 'interesse': {
      if (wahr) { const l = w.angebote.filter(a => frei(a.spieler) && w.spieler[a.spieler].verein === w.verein); if (!l.length) return null; const a = z.aus(l); return { art, spieler: a.spieler, verein: w.verein, ziel: a.von }; }
      const l = k.filter(s => !w.angebote.some(a => a.spieler === s.id)).sort((a, b) => staerke(b) - staerke(a)).slice(0, 14); if (!l.length) return null; const s = z.aus(l), ziel = interessent(w, z, s); return ziel ? { art, spieler: s.id, verein: w.verein, ziel } : null;
    }
    case 'wunsch': {
      if (!w.verein) return null; const echt = [...w.wuensche, ...Object.keys(w.gespraeche).map(x => x.split('/').at(-1)!)].filter(id => w.spieler[id]?.verein && w.spieler[id].verein !== w.verein);
      if (wahr) { const l = echt.filter(id => frei(id) && !vereinbarung(w, id)); if (!l.length) return null; const id = z.aus(l); return { art, spieler: id, verein: w.spieler[id].verein!, ziel: w.verein }; }
      const n = niveau(w, w.verein), l = Object.values(w.spieler).filter(s => s.verein && s.verein !== w.verein && !s.leiheVon && !s.leiheAn && w.vereine[s.verein].liga !== 'gast' && !echt.includes(s.id) && frei(s.id) && !vereinbarung(w, s.id) && Math.abs(staerke(s) - n - 1) < 3); if (!l.length) return null; const s = z.gewichtet(l, s => landVon(w, s.verein!) === meineLiga(w).land ? 4 : 1); return { art, spieler: s.id, verein: s.verein!, ziel: w.verein };
    }
    case 'unruhe': {
      const liga = meineLiga(w).id, l = Object.values(w.spieler).filter(s => s.verein && (nur ? nah(s.verein) : w.vereine[s.verein].liga === liga) && !s.leiheAn && (wahr ? s.zufrieden < 45 : s.zufrieden >= 60) && !vereinbarung(w, s.id)).sort((a, b) => staerke(b) - staerke(a)).slice(0, 80).filter(s => frei(s.id)); if (!l.length) return null;
      const s = z.gewichtet(l, s => s.verein === w.verein ? 3 : 1); return { art, spieler: s.id, verein: s.verein! };
    }
    case 'trainer': { if (ruhe(w)) return null; const l = lagen(w).filter(x => nah(x.id) && (wahr ? x.zuTief >= 5 : x.zuTief <= 2)); if (!l.length) return null; const x = z.aus(l); return m.geruechte?.some(g => g.art === 'trainer' && g.verein === x.id && tageZwischen(g.datum, w.datum) < 60) ? null : { art, verein: x.id, trainer: w.vereine[x.id].trainer }; }
    case 'nutzer': {
      if (wahr) return w.jobs?.length ? { art, ziel: z.aus(w.jobs).verein, ...(w.verein && { verein: w.verein }) } : null; if (!w.verein || w.jobs?.length) return null;
      const n = niveau(w, w.verein), l = w.ligen.flatMap(x => x.vereine).filter(id => id !== w.verein && !w.vereine[id].hauptverein && Math.abs(niveau(w, id) - n - 1) < 5); return l.length ? { art, ziel: z.aus(l), verein: w.verein } : null;
    }
  }
}
/** Mindestabstand in Tagen, damit der eigene Verein nicht ständig Thema ist */
const PAUSE: Record<Geruechteart, number> = { einigung: 2, interesse: 12, wunsch: 14, unruhe: 12, trainer: 16, nutzer: 50 };
export function geruechtetag(w: Welt) {
  const z = wuerfel(w, 'geruechte'); klaere(w, z); const monat = w.datum.slice(5, 7); if (!z.chance(['12', '01', '05', '06', '07', '08'].includes(monat) ? 0.42 : 0.24)) return;
  // Bei Schier Sports meldet meistens ein Reporter. Wer einen Verein begleitet, bleibt bei seinem Verein.
  const haus = z.gewichtet(HAUSLISTE, h => HAEUSER[h].gewicht), m = haus === 'schier' && z.chance(0.85) ? waehleReporter(w, z) : undefined, nur = m?.vereine && !m.vereine.includes(w.verein) ? [...m.vereine] : undefined, wahr = z.chance(m?.quote ?? HAEUSER[haus].quote), arten: Geruechteart[] = nur ? ['einigung', 'einigung', 'unruhe', 'trainer'] : haus === 'bambizimo' ? ['einigung', 'einigung', 'einigung', 'interesse', 'wunsch', 'nutzer', 'unruhe'] : ['einigung', 'einigung', 'interesse', 'interesse', 'wunsch', 'wunsch', 'unruhe', 'unruhe', 'trainer', 'nutzer'];
  while (arten.length) {
    const art = arten.splice(z.zahl(0, arten.length - 1), 1)[0], letztes = w.medien!.geruechte?.find(g => g.art === art); if (letztes && tageZwischen(letztes.datum, w.datum) < PAUSE[art]) continue;
    const f = suche(w, z, art, wahr, nur); if (!f) continue; const g = streue(w, z, haus, wahr, f, m?.name);
    if (g.verein === w.verein && w.verein && art === 'interesse' && z.chance(0.45)) frage(w, z, 'geruecht', `${vereinsName(w, g.ziel!)} soll ${w.spieler[g.spieler!].name} wollen. Was ist dran?`, { spieler: g.spieler });
    if (g.verein === w.verein && w.verein && !wahr && art !== 'nutzer' && faellig(w, 'geruechteaerger', 21)) fans(w.medien!, -0.5); return;
  }
}

/* ---------- Klärung ---------- */
/** Prüft offene Gerüchte an der Spielwelt. Tatsachen gehen vor: Auch eine Erfindung kann sich nachträglich bewahrheiten. */
export function klaere(w: Welt, z: Zufall) {
  for (const g of [...w.medien!.geruechte ?? []].reverse()) {
    if (g.ausgang) continue; const s = g.spieler ? w.spieler[g.spieler] : undefined, x = g.spieler && ['einigung', 'interesse', 'wunsch'].includes(g.art) ? w.wechsel.find(x => x.spieler === g.spieler && x.vereinbart >= plusTage(g.datum, -30)) : undefined;
    if (g.spieler && !s) { schliesse(w, g, g.wahr); continue; } // Karriere beendet
    const eingetroffen = !!x && x.nach === g.ziel, anders = !!x && !eingetroffen, weg = g.art === 'trainer' && w.vereine[g.verein!].trainer !== g.trainer, geboten = g.art === 'interesse' && w.angebote.some(a => a.spieler === g.spieler && a.von === g.ziel), angefragt = g.art === 'nutzer' && !!w.jobs?.some(j => j.verein === g.ziel), gesucht = g.art === 'wunsch' && (w.wuensche.includes(g.spieler!) || !!einigung(w, g.spieler!));
    const faelligkeit = w.datum >= g.klar; if (!faelligkeit && !(anders && !g.wahr) && !(weg && !g.wahr)) continue;
    const wahr = g.wahr || eingetroffen || weg || geboten || angefragt || gesucht; schliesse(w, g, wahr); if (g.verein === undefined && g.ziel === undefined) continue;
    // Ein anderer Wechsel ist schon Nachricht genug.
    if (anders && !wahr) continue;
    const text = fuelle(w, z.aus(AUSGANG[`${g.art}.${wahr ? 'wahr' : 'falsch'}`]), g, x ? `${x.leihe ? 'auf Leihbasis' : x.abloese ? `für ${zeigeGeld(x.abloese)}` : 'ablösefrei'} zum ${zeige(x.termin)}` : ''), erste = w.medien!.beitraege.find(b => b.id === g.beitrag), extra = erste && { zitat: { id: erste.id, name: erste.name, text: erste.text } }, gemeinsam = { thema: 'klaerung', text, extra, mixThema: wahr ? 'geruechtwahr' : 'geruechtfalsch', mix: ['fan', 'fan'] as const };
    const o = { ...gemeinsam, mix: [...gemeinsam.mix] }, presse = () => poste(w, z, { ...o, art: 'presse', haus: g.haus, ...(g.von && { name: g.von }), verein: g.verein ?? g.ziel, s });
    if (g.art === 'einigung' && wahr) { if (x) poste(w, z, { ...o, art: 'verein', verein: g.ziel, s, wucht: 1.5 }); }
    else if (g.art === 'unruhe' || (!wahr && (g.art === 'einigung' || g.art === 'wunsch'))) { if (s!.verein) poste(w, z, { ...o, art: 'spieler', s, verein: s!.verein }); }
    else if (g.art === 'trainer' && !wahr) poste(w, z, { ...o, art: 'trainer', name: `${g.trainer}, Trainer ${vereinsName(w, g.verein!)}`, verein: g.verein });
    else if (!wahr) poste(w, z, { ...o, art: 'verein', verein: g.ziel, s }); else presse();
  }
}
function schliesse(w: Welt, g: Geruecht, wahr: boolean) {
  const m = w.medien!, alle = m.quoten ??= {}; for (const wer of g.von && mitarbeiter(g.von) ? [g.haus, g.von] : [g.haus]) (alle[wer] ??= [0, 0])[wahr ? 0 : 1]++; g.ausgang = wahr ? 'wahr' : 'falsch'; for (const b of m.beitraege) if (b.geruecht === g.id) b.ausgang = g.ausgang;
}
