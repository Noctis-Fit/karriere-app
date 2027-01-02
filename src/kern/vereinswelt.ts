/**
 * Langfristige Entwicklung der Vereine: Aufschwung und Abstieg, Investoren, Finanzkrisen mit Umbau und wechselnde Ziele.
 * Gerechnet wird einmal im Jahr beim Saisonwechsel, mit eigenem Zufall aus der Saat. Der Haushalt einer Liga bleibt dabei im Ganzen gleich:
 * Was ein Verein im Aufschwung gewinnt, verlieren die anderen. Nur Investoren bringen neues Geld.
 * Alle Wahrscheinlichkeiten sind gewählt, nicht gemessen. Investoren und ihre Namen sind erfunden.
 */
import { kader } from './aufstellung.ts';
import { buche } from './finanzen.ts';
import { stimme } from './fans.ts';
import { landVon } from './lebenslauf.ts';
import { niveau, selbst, zeigeGeld } from './markt.ts';
import { poste, wuerfel } from './medien.ts';
import type { Investor, Investorart, Liga, TabellenZeile, Verein, Vereinsweg, Vereinsziel, Welt, Weltereignis, Weltereignisart } from './typen.ts';
import { meineLiga, nachricht, vereinsName } from './welt.ts';
import { insolvenz } from './wirtschaft.ts';
import { streuwert, Zufall } from './zufall.ts';

const klemme = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mittel = (l: number[]) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const VERLAUF = 10, CHRONIK = 1000;
/** `eifer`: wie oft der Verein auf dem Markt zuschlägt, `jugend`: wie stark er junge Spieler vorzieht, `druck`: wie schnell er Trainer entlässt. 1 ist der Normalfall. */
export const ZIELE: Record<Vereinsziel, { name: string; text: string; eifer: number; jugend: number; druck: number }> = {
  titel: { name: 'Titel gewinnen', text: 'Der Verein kauft fertige Spieler und verlangt schnelle Erfolge.', eifer: 1.2, jugend: 0.7, druck: 1.35 },
  europa: { name: 'Europapokal', text: 'Der Verein will sich dauerhaft für den Europapokal qualifizieren.', eifer: 1.1, jugend: 1, druck: 1.15 },
  aufstieg: { name: 'Aufstieg', text: 'Der Verein will in die nächsthöhere Liga und investiert dafür.', eifer: 1.2, jugend: 0.8, druck: 1.25 },
  etablieren: { name: 'In der Liga etablieren', text: 'Der Verein will sicher in seiner Liga bleiben und langsam wachsen.', eifer: 1, jugend: 1, druck: 1 },
  klasse: { name: 'Klasse halten', text: 'Für den Verein zählt nur der Verbleib in der Liga.', eifer: 1.05, jugend: 0.9, druck: 1 },
  talente: { name: 'Talente entwickeln', text: 'Der Verein setzt auf junge Spieler und gibt Trainern Zeit.', eifer: 0.95, jugend: 2, druck: 0.7 },
  sanieren: { name: 'Finanzen sanieren', text: 'Der Verein muss sparen, verkauft Spieler mit hohen Gehältern und kauft kaum ein.', eifer: 0.35, jugend: 1.6, druck: 0.6 },
};
const NORMAL = { eifer: 1, jugend: 1, druck: 1 };
/** Wie das Ziel eines Vereins sein Handeln verändert. Über die Vereine des Nutzers entscheidet er selbst. */
export const haltung = (w: Welt, id: string) => { const z = id !== w.verein ? w.vereine[id]?.weg?.ziel : undefined; return z ? ZIELE[z] : NORMAL; };
export const INVESTOREN: Record<Investorart, string> = { goenner: 'Unternehmer aus der Region', fonds: 'Beteiligungsfonds', konzern: 'Konzern' };

const mitWeg = (w: Welt) => { const da = new Set(w.ligen.flatMap(l => l.art === 'u21' ? [] : l.vereine)); return Object.values(w.vereine).filter(v => v.weg && da.has(v.id)) as (Verein & { weg: Vereinsweg })[]; };

/** Ziel, das zur Lage passt: Kaderstärke im Vergleich zur Liga, Tradition, Investor und Umbau. */
function passendesZiel(v: Verein, weg: Omit<Vereinsweg, 'ziel' | 'zielSeit'>, l: Liga, rang: number): Vereinsziel {
  const n = l.vereine.length, q = rang / Math.max(1, n - 1), frisch = !!weg.investor; if (weg.umbau) return 'sanieren';
  if (l.stufe === 1) { if (rang < 2 || (frisch && q < 0.3)) return 'titel'; if (q < 0.32 || (frisch && q < 0.6)) return 'europa'; }
  else if (q < 0.25 || (frisch && q < 0.7) || (weg.tradition > v.niveau + 4 && q < 0.6)) return 'aufstieg';
  if (q > 0.78) return 'klasse';
  // Manche Vereine leben schon immer von der Ausbildung. Das hängt fest am Verein.
  return Math.abs(streuwert(`${v.id}/ausbildung`)) % 5 === 0 ? 'talente' : 'etablieren';
}
const rangliste = (w: Welt, l: Liga) => { const n = new Map(l.vereine.map(id => [id, niveau(w, id)])); return [...l.vereine].sort((a, b) => n.get(b)! - n.get(a)!); };

/** Legt die Entwicklung an, auch in Spielständen aus früheren Versionen und für Vereine, die neu dazukommen. */
export function ergaenzeVereinswelt(w: Welt) {
  w.chronik ??= [];
  for (const l of w.ligen) {
    if (l.art === 'u21' || l.vereine.every(id => w.vereine[id].weg || w.vereine[id].hauptverein)) continue;
    rangliste(w, l).forEach((id, i) => { const v = w.vereine[id]; if (v.weg || v.hauptverein) return; const x = { tradition: v.niveau, schwung: 0, verlauf: [] }; v.weg = { ...x, ziel: passendesZiel(v, x, l, i), zielSeit: w.saison }; });
  }
}

/** Trägt ein Ereignis in die gemeinsame Chronik ein. Wird sie zu lang, fallen zuerst alte Einträge mit geringem Gewicht weg. */
export function trageEin(w: Welt, art: Weltereignisart, verein: string, text: string, gewicht: 1 | 2 | 3 = 1): Weltereignis {
  const e: Weltereignis = { id: w.zaehler++, datum: w.datum, saison: w.saison, art, verein, text, gewicht }; (w.chronik ??= []).unshift(e);
  if (w.chronik.length > CHRONIK) for (const g of [1, 2, 3]) { const i = w.chronik.map(x => x.gewicht).lastIndexOf(g as 1 | 2 | 3); if (i >= 0) { w.chronik.splice(i, 1); break; } }
  return e;
}
/** Wie viel Beachtung ein Verein findet */
const gewicht = (v: Verein, mehr = 0) => { const n = Math.max(v.niveau, v.weg?.tradition ?? 0) + mehr; return n >= 78 ? 3 : n >= 66 ? 2 : 1; };

/* ---------- Investoren ---------- */
const VORN = ['Nordstern', 'Meridian', 'Helios', 'Aurelia', 'Kronos', 'Silberbach', 'Vanguardia', 'Atlas', 'Orion', 'Falkenberg', 'Marbella', 'Solaris'], HINTEN: Record<Exclude<Investorart, 'goenner'>, string[]> = { fonds: ['Capital', 'Partners', 'Sports Invest', 'Equity'], konzern: ['Holding', 'Gruppe', 'Industries', 'Energie'] };
/** Selten: In Deutschland begrenzt die 50+1-Regel den Einfluss, dort steigen seltener Geldgeber ein. */
const einstiegschance = (w: Welt, v: Verein) => 0.011 * (landVon(w, v.id) === 'GER' ? 0.45 : 1) * (v.weg!.umbau ? 2 : 1) * (v.weg!.tradition > v.niveau + 3 ? 1.6 : 1);
function steigeEin(w: Welt, v: Verein, z: Zufall) {
  const l = w.ligen.find(x => x.id === v.liga)!, oben = w.ligen.filter(x => x.land === l.land && x.stufe === l.stufe - 1), art: Investorart = v.niveau < 62 ? 'goenner' : z.chance(0.6) ? 'fonds' : 'konzern';
  // Ziel ist ein Haushalt, wie ihn gute Vereine der nächsthöheren Liga haben, in der ersten Liga der von Spitzenvereinen.
  const reihe = (oben.length ? oben.flatMap(x => x.vereine) : l.vereine).filter(id => !w.vereine[id].hauptverein).map(id => w.vereine[id].einnahmen).sort((a, b) => b - a), soll = reihe[Math.floor(reihe.length * (oben.length ? 0.45 : 0.12))] ?? v.einnahmen;
  const i: Investor = { name: art === 'goenner' ? namen(w, v, z) : `${z.aus(VORN)} ${z.aus(HINTEN[art])}`, art, seit: w.saison, kraft: Math.round(Math.max(v.einnahmen * 1.4, Math.min(soll, v.einnahmen * 6)) * (0.8 + z.next() * 0.5)), geduld: z.zahl(3, 6) };
  v.weg!.investor = i; v.niveau += 1; const x = v.finanzen!, geld = Math.round(i.kraft * 0.3); buche(v, 'sponsoren', geld); buche(v, 'sponsoren', geld * 0.6, 'ruecklage');
  if (x.schulden) { x.schulden = 0; delete x.kredit; } delete x.notlage; if (v.weg!.umbau) delete v.weg!.umbau;
  melde(w, z, trageEin(w, 'investor', v.id, `${i.name} (${INVESTOREN[art]}) steigt bei ${v.name} ein und will den Verein in ${i.geduld} Jahren deutlich nach vorn bringen.`, gewicht(v, 5)), 'Ein Investor steigt ein', `Es fließen sofort ${zeigeGeld(geld)} in das Transferbudget und ${zeigeGeld(geld * 0.6)} in die Rücklage. Dafür steigen die Erwartungen an dich.`);
}
/** Erfundener Name eines Geldgebers */
export const geldgeber = (w: Welt, v: Verein, z: Zufall, art: Investorart) => art === 'goenner' ? namen(w, v, z) : `${z.aus(VORN)} ${z.aus(HINTEN[art])}`;
/** Neu kombinierter Name, den kein Spieler trägt */
const namen = (w: Welt, v: Verein, z: Zufall) => { const land = landVon(w, v.id), l = Object.values(w.spieler).filter(s => s.nat === land && s.name.includes(' ') && s.herkunft.staerke === 'erzeugt'), p = l.length > 40 ? l : Object.values(w.spieler).filter(s => s.name.includes(' ')); const belegt = new Set(Object.values(w.spieler).map(s => s.name)); let n = ''; for (let i = 0; i < 30 && (!n || belegt.has(n)); i++) n = `${z.aus(p).name.split(' ')[0]} ${z.aus(p).name.split(' ').at(-1)}`; return n; };
function steigeAus(w: Welt, v: Verein, z: Zufall, enttaeuscht: boolean) {
  const i = v.weg!.investor!; delete v.weg!.investor; const rest = enttaeuscht ? 0.6 + z.next() * 0.2 : 0.85 + z.next() * 0.1; v.einnahmen = Math.round(v.einnahmen * rest); v.lohnrahmen = Math.round(v.lohnrahmen * Math.sqrt(rest)); v.weg!.schwung = klemme(v.weg!.schwung - (enttaeuscht ? 0.6 : 0.2), -1, 1);
  melde(w, z, trageEin(w, 'ausstieg', v.id, `${i.name} zieht sich nach ${w.saison - i.seit} Jahren bei ${v.name} zurück. ${enttaeuscht ? 'Die erhofften Erfolge blieben aus, jetzt fehlt viel Geld.' : 'Der Verein steht auf eigenen Beinen, muss aber kürzertreten.'}`, gewicht(v)), 'Der Investor zieht sich zurück', 'Einnahmen und Gehaltsrahmen sinken.');
  // Laufende Verträge sind auf das alte Geld ausgelegt. Wer überraschend verlassen wird, gerät oft in Not.
  if (enttaeuscht && z.chance(0.5)) krise(w, v, z, `Nach dem Rückzug von ${i.name} kann ${v.name} die Gehälter kaum noch bezahlen.`);
}

/* ---------- Finanzkrise und Umbau ---------- */
/** Der Verein baut um: niedrigerer Gehaltsrahmen, Spieler mit hohen Gehältern kommen auf die Transferliste, die Gläubiger verzichten auf einen Teil. */
export function krise(w: Welt, v: Verein, z: Zufall, grund: string) {
  const weg = v.weg!, x = v.finanzen!, dauer = z.zahl(2, 3); weg.umbau = { seit: w.saison, bis: w.saison + dauer - 1 }; weg.schwung = Math.min(weg.schwung, -0.3); v.konto = Math.min(v.konto, Math.round(v.einnahmen * 0.05)); v.lohnrahmen = Math.round(v.lohnrahmen * (v.id === w.verein ? 0.92 : 0.84)); x.ruecklage = Math.round(x.ruecklage * 0.5); x.schulden = Math.round(x.schulden * 0.6); if (x.schulden) x.kredit = x.schulden; else delete x.kredit;
  // Im Verein des Nutzers entscheidet er selbst, wen er verkauft, außer er ist Trainer.
  if (!selbst(w, v.id)) for (const s of kader(w, v.id).filter(s => !s.leiheVon).sort((a, b) => b.gehalt - a.gehalt).slice(0, v.id === w.verein ? 3 : 5)) s.liste = true;
  melde(w, z, trageEin(w, 'krise', v.id, `${grund} Der Verein muss sich bis ${w.saison + dauer} neu aufstellen und Spieler verkaufen.`, gewicht(v)), 'Wir müssen sparen', `${grund} Der Gehaltsrahmen sinkt, das Transferbudget ist gekürzt. Dafür erwarten wir in dieser Zeit weniger von dir.`);
}
const FEHLER = ['Eine hohe Steuernachzahlung trifft {v} unvorbereitet.', 'Der Hauptsponsor von {v} ist insolvent.', '{v} hat sich mit teuren Verträgen übernommen.', 'Ein geplatztes Bauprojekt reißt ein großes Loch in die Kasse von {v}.'];

/** Nachricht im eigenen Verein, Hinweis in der eigenen Liga und ein Beitrag der Medien bei bekannten Vereinen */
function melde(w: Welt, z: Zufall, e: Weltereignis, titel: string, folge: string) {
  stimme(w, e.verein, { investor: landVon(w, e.verein) === 'GER' ? -9 : 4, ausstieg: -5, krise: -9, saniert: 6, sensation: 6 }[e.art as string] ?? 0);
  const eigen = e.verein === w.verein, liga = w.vereine[e.verein].liga === meineLiga(w).id;
  if (eigen) nachricht(w, titel, `${e.text} ${folge}`, true, 'Vorstand'); else if (liga) nachricht(w, `${vereinsName(w, e.verein)}: ${titel}`, e.text, false, 'Liga');
  if (w.medien && (eigen || liga || (e.gewicht === 3 && z.chance(0.5)))) poste(w, wuerfel(w, `welt/${e.id}`), { thema: 'investor', art: 'presse', verein: e.verein, text: e.text, mixThema: { investor: 'investor', ausstieg: 'schlecht', krise: 'schlecht', absturz: 'schlecht' }[e.art as string] ?? 'gut', mix: ['fan', 'fan', 'talk'], wucht: 1.5 });
}

/** Ist der Verein im Umbau oder von einem Investor getragen, ändert sich die Erwartung an den Nutzer. Positiv heißt leichter. */
export function zielzuschlag(w: Welt) { const g = w.vereine[w.verein]?.weg; return !g ? 0 : g.umbau ? 2 : g.investor ? -2 : 0; }

/**
 * Einmal im Jahr, nach Auf- und Abstieg und bevor die neue Saison beginnt. `tabellen` sind die Abschlusstabellen der alten Saison,
 * `saison` ist ihr Jahr. Vereine, die besser abschneiden als erwartet, gewinnen Schwung, Geld und Ansehen, enttäuschende verlieren sie.
 */
export function vereinsjahr(w: Welt, tabellen: Record<string, TabellenZeile[]>, saison: number, ligaVorher: Map<string, string>) {
  ergaenzeVereinswelt(w); const z = new Zufall(streuwert(`${w.saat}/${saison}/vereinswelt`)), alle = mitWeg(w), ligen = new Map(w.ligen.map(l => [l.id, l])), stark = new Map(alle.map(v => [v.id, niveau(w, v.id)])), vorher = mittel(alle.map(v => v.niveau));
  for (const [id, t] of Object.entries(tabellen)) {
    const l = ligen.get(id); if (!l || l.art === 'u21') continue; const dabei = t.filter(x => w.vereine[x.verein]?.weg), rang = dabei.map(x => x.verein).sort((a, b) => stark.get(b)! - stark.get(a)!);
    const plus = new Map<string, number>(), n = Math.max(1, dabei.length - 1);
    dabei.forEach(({ verein }, i) => {
      const v = w.vereine[verein], weg = v.weg!, jetzt = ligen.get(v.liga)!, ueber = (rang.indexOf(verein) - i) / n, wechsel = l.stufe - jetzt.stufe;
      weg.verlauf = [...weg.verlauf, [saison, id, t.findIndex(x => x.verein === verein) + 1] as [number, string, number]].slice(-VERLAUF);
      weg.schwung = klemme(weg.schwung * 0.55 + ueber * 0.6 + (0.5 - i / n) * 0.15 + wechsel * 0.15 + z.normal() * 0.22, -1, 1);
      // Große Namen ziehen auch in schlechten Jahren Zuschauer und Sponsoren an und kommen deshalb leichter zurück.
      plus.set(verein, weg.schwung * 0.045 + 0.03 * Math.tanh((weg.tradition - stark.get(verein)!) / 7));
      auffaellig(w, z, v, t.findIndex(x => x.verein === verein), rang.indexOf(verein), l, ligen);
    });
    const schnitt = mittel([...plus.values()]);
    for (const [v, p] of plus) { const x = w.vereine[v], f = 1 + p - schnitt; x.einnahmen = Math.round(x.einnahmen * f); x.lohnrahmen = Math.round(x.lohnrahmen * f); }
  }
  for (const v of alle) {
    const weg = v.weg, x = v.finanzen!, i = weg.investor, mein = v.id === w.verein; v.niveau += (stark.get(v.id)! - v.niveau) * 0.12 + weg.schwung * 0.35; weg.tradition += (v.niveau - weg.tradition) * 0.03;
    if (i) {
      if (v.einnahmen < i.kraft) { const f = (i.kraft / v.einnahmen) ** 0.35; v.einnahmen = Math.round(v.einnahmen * f); v.lohnrahmen = Math.round(v.lohnrahmen * f); } buche(v, 'sponsoren', i.kraft * 0.1);
      const jahre = w.saison - i.seit, hoeher = weg.verlauf.length > 1 && ligen.get(weg.verlauf.at(-Math.min(jahre + 1, weg.verlauf.length))![1])!.stufe > ligen.get(v.liga)!.stufe, enttaeuscht = jahre >= i.geduld && !hoeher && weg.schwung < 0.25;
      if (z.chance(enttaeuscht ? 0.35 : jahre >= 2 ? 0.035 : 0)) steigeAus(w, v, z, enttaeuscht);
    }
    if (weg.umbau && weg.umbau.bis < w.saison) { delete weg.umbau; weg.schwung = Math.max(weg.schwung, 0.25); melde(w, z, trageEin(w, 'saniert', v.id, `${v.name} hat die Sanierung abgeschlossen und kann wieder nach vorn schauen.`, gewicht(v, -4)), 'Die Sanierung ist geschafft', 'Ab jetzt planen wir wieder mit normalen Mitteln.'); }
    else if (!weg.umbau && !weg.investor) {
      if (x.schulden > v.einnahmen * 0.45) krise(w, v, z, `Die Schulden von ${v.name} sind auf ${zeigeGeld(x.schulden)} gestiegen.`);
      // Ohne eigenes Zutun trifft es den Verein des Nutzers nicht.
      else if (!mein && z.chance(0.009 * (weg.schwung < -0.4 ? 2 : 1))) { x.schulden += Math.round(v.einnahmen * 0.35); v.einnahmen = Math.round(v.einnahmen * 0.92); z.chance(v.niveau >= 72 ? 0.06 : 0.25) ? insolvenz(w, v) : krise(w, v, z, z.aus(FEHLER).replace('{v}', v.name)); }
    }
    // Den eigenen Verein führt vielleicht der Nutzer als Präsident, dann sucht er Investoren selbst.
    if (!weg.investor && !(mein && w.amt === 'praesident') && z.chance(einstiegschance(w, v))) steigeEin(w, v, z);
  }
  // Der Rang der Vereine ist ein Vergleich. Im Mittel bleibt er gleich, sonst würden Talente und Ansprüche mit den Jahren überall wachsen oder schrumpfen.
  const versatz = vorher - mittel(alle.map(v => v.niveau)); for (const v of alle) v.niveau = Math.round((v.niveau + versatz) * 100) / 100;
  for (const l of w.ligen) if (l.art !== 'u21') rangliste(w, l).forEach((id, i) => { const v = w.vereine[id]; if (v.weg) pruefeZiel(w, v, l, i, ligaVorher.get(id) !== v.liga); });
}
/** Ziele gelten mindestens drei Jahre, außer die Liga, der Geldgeber oder die Finanzen haben sich verändert. */
function pruefeZiel(w: Welt, v: Verein, l: Liga, rang: number, neueLiga: boolean) {
  const g = v.weg!, neu = passendesZiel(v, g, l, rang); if (neu === g.ziel) return; const muss = neueLiga || neu === 'sanieren' || g.ziel === 'sanieren' || g.investor?.seit === w.saison; if (!muss && w.saison - g.zielSeit < 3) return;
  g.ziel = neu; g.zielSeit = w.saison; if (!muss && gewicht(v) >= 2) trageEin(w, 'ziel', v.id, `${v.name} gibt ein neues Ziel aus: ${ZIELE[neu].name}.`, 1);
}
/** Besondere Wege: zwei Aufstiege oder Abstiege in Folge, die Rückkehr eines großen Namens und eine Platzierung, mit der niemand gerechnet hat. */
function auffaellig(w: Welt, z: Zufall, v: Verein, platz: number, erwartet: number, l: Liga, ligen: Map<string, Liga>) {
  const h = v.weg!.verlauf.map(x => ligen.get(x[1])?.stufe ?? 9), jetzt = ligen.get(v.liga)!, davor = h.at(-2), stufe = l.stufe; let e: Weltereignis | null = null;
  if (jetzt.stufe < stufe && davor !== undefined && stufe < davor) e = trageEin(w, 'durchmarsch', v.id, `${v.name} steigt zum zweiten Mal in Folge auf und spielt jetzt in der ${jetzt.name}.`, gewicht(v, 8));
  else if (jetzt.stufe > stufe && davor !== undefined && stufe > davor) e = trageEin(w, 'absturz', v.id, `${v.name} steigt zum zweiten Mal in Folge ab und spielt jetzt in der ${jetzt.name}.`, gewicht(v, 6));
  else if (jetzt.stufe === 1 && stufe > 1 && h.length >= 3 && h.slice(-3).every(s => s > 1) && v.weg!.tradition > v.niveau + 1) e = trageEin(w, 'rueckkehr', v.id, `${v.name} ist nach Jahren zurück in der ${jetzt.name}.`, gewicht(v, 4));
  else if (stufe === 1 && platz < 4 && erwartet - platz >= Math.max(5, l.vereine.length * 0.35)) e = trageEin(w, 'sensation', v.id, platz ? `${v.name} überrascht alle und beendet die Saison in der ${l.name} auf Platz ${platz + 1}.` : `${v.name} ist sensationell Meister der ${l.name}.`, gewicht(v, platz ? 4 : 12));
  if (e) melde(w, z, e, { durchmarsch: 'Zweiter Aufstieg in Folge', absturz: 'Zweiter Abstieg in Folge', rueckkehr: 'Zurück in der ersten Liga', sensation: 'Eine Sensation' }[e.art as string]!, '');
}
export const lage = (v: Verein) => { const g = v.weg, x = v.finanzen; return !g ? null : g.umbau ? 'Im Umbau nach einer Finanzkrise' : x?.notlage || (x && x.schulden > v.einnahmen * 0.3) ? 'Hohe Schulden' : g.schwung > 0.45 ? 'Im Aufschwung' : g.schwung < -0.45 ? 'Im Abwärtstrend' : 'Stabil'; };
