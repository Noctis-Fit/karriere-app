/**
 * U21-Ligen wie die Premier League 2. Ihre Mannschaften sind Zweitvertretungen mit eigenem Kader, Transfers und Trainer.
 * Es gibt keinen Auf- und Abstieg, dafür eine Altersgrenze und Play-offs der besten 16. Hier steht auch, wohin Spieler gehen, die herausgewachsen sind.
 */
import { kader, mitKaderspeicher, wechsleImSpeicher } from './aufstellung.ts';
import { plusTage } from './datum.ts';
import { landVon } from './lebenslauf.ts';
import { ueblichesGehalt, vereinbare, vereinbarung } from './markt.ts';
import { GAST } from './pokal.ts';
import { saisonEnde, U21_SPIELE } from './regeln.ts';
import { siegerVon } from './relegation.ts';
import { paarungen } from './spielplan.ts';
import { sortiereSpiele, spieleDerLiga } from './spielbuch.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import type { Liga, Spiel, Spieler, Welt } from './typen.ts';
import { nachricht, vereinsName } from './welt.ts';
import { streuwert, Zufall } from './zufall.ts';
import { partner, verschiebe } from './zweite.ts';
import { vergiss } from './taktiken.ts';

/**
 * Jeder bestreitet gleich viele Spiele, die Hälfte davon daheim, aber nicht gegen jeden. Bei ungerader Zahl fehlt nach `spiele` Runden allen,
 * die schon frei hatten, ein Spiel. Sie treffen in einer Zusatzrunde auf Gegner, die sie noch nicht hatten.
 */
export function teilrunde(vereine: string[], spiele: number, z: Zufall): [string, string][][] {
  const n = vereine.length, einfach = paarungen(vereine, z).slice(0, n % 2 ? n : n - 1); if (einfach.length <= spiele) return paarungen(vereine, z);
  const r = einfach.slice(0, spiele); if (n % 2) {
    const frei = r.map(t => vereine.find(v => !t.some(p => p.includes(v)))!), da = new Set(r.flat().map(([a, b]) => a < b ? `${a}/${b}` : `${b}/${a}`));
    const suche = (l: string[]): [string, string][] | null => { if (!l.length) return []; const [a, ...rest] = l; for (const b of rest) if (!da.has(a < b ? `${a}/${b}` : `${b}/${a}`)) { const x = suche(rest.filter(v => v !== b)); if (x) return [[a, b], ...x]; } return null; };
    r.push(suche(frei) ?? []);
  }
  // Heimrecht: Ein Rundweg durch alle Paarungen verlässt jeden Verein so oft, wie er bei ihm ankommt.
  const offen = new Map(vereine.map(v => [v, [] as { a: string; b: string; weg?: boolean; heim?: string }[]])), kanten = r.map(t => t.map(([a, b]) => { const k: { a: string; b: string; weg?: boolean; heim?: string } = { a, b }; offen.get(a)!.push(k); offen.get(b)!.push(k); return k; }));
  for (const start of vereine) for (let v = start; ;) { const l = offen.get(v)!; while (l.length && l.at(-1)!.weg) l.pop(); const k = l.pop(); if (!k) break; k.weg = true; k.heim = v; v = k.a === v ? k.b : k.a; }
  return kanten.map(t => t.map(k => k.heim === k.a ? [k.a, k.b] : [k.b, k.a]));
}
export const u21Plan = (l: Liga, z: Zufall) => teilrunde(l.vereine, U21_SPIELE, z);

const ligaVon = (w: Welt, verein: string | null | undefined) => { const id = verein ? w.vereine[verein]?.liga : undefined; return id ? w.ligen.find(l => l.id === id) : undefined; };
export const istU21 = (w: Welt, verein: string | null | undefined) => !!verein && ligaVon(w, verein)?.art === 'u21';
/** In der U21 darf spielen, wer im Jahr des Saisonstarts höchstens 21 wird. */
export const zuAltFuerU21 = (w: Welt, s: Spieler) => +s.geb.slice(0, 4) < w.saison - 21;

// ---- Play-offs ----
const RUNDEN = ['Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'], TERMINE = ['04-24', '05-01', '05-08', '05-17'], kennung = (l: Liga) => `rel-${l.id}`;
const runde = (w: Welt, l: Liga, i: number) => spieleDerLiga(w.spiele, kennung(l)).filter(s => s.paar?.startsWith(`p${i}-`));
/** Setzt die nächste Runde an, sobald die vorige gespielt ist: der Beste gegen den Sechzehnten und so weiter, Heimrecht hat der besser Platzierte. */
export function planeU21(w: Welt) {
  const heute = w.datum.slice(5); if (heute < '03-20' || heute > '06-20') return;
  for (const l of w.ligen) {
    if (l.art !== 'u21') continue; const i = RUNDEN.findIndex((_, n) => !runde(w, l, n).length); if (i < 0) continue;
    const vor = i ? runde(w, l, i - 1) : spieleDerLiga(w.spiele, l.id); if (vor.some(s => !s.erg)) continue;
    const reihe = ligatabelle(l, w.spiele).map(z => z.verein), da = i ? vor.map(s => siegerVon([s], 1)!).sort((a, b) => reihe.indexOf(a) - reihe.indexOf(b)) : reihe.slice(0, 16), zahl = 16 / 2 ** i; if (da.length < zahl) continue;
    const plan = `${w.saison + 1}-${TERMINE[i]}`, datum = plan > w.datum ? plan : plusTage(w.datum, 4);
    for (let k = 0; k < zahl / 2; k++) {
      const h = da[k], a = da[zahl - 1 - k]; w.spiele.push({ id: `${kennung(l)}-${w.saison}-${i}-${k}`, liga: kennung(l), paar: `p${i}-${k}`, tag: 2, runde: `Play-offs, ${RUNDEN[i]}`, datum, h, a, erg: null });
      if (h === w.verein || a === w.verein) nachricht(w, `Play-offs: ${RUNDEN[i]}`, `Es geht ${h === w.verein ? 'daheim ' : 'auswärts '}gegen ${vereinsName(w, h === w.verein ? a : h)}. Wer verliert, ist ausgeschieden.`, true, 'Vorstand');
    }
    sortiereSpiele(w);
  }
}
/** Meister ist, wer das Finale der Play-offs gewinnt. */
export function u21Meister(w: Welt, l: Liga): string | null { const f = l.art === 'u21' ? runde(w, l, 3) as Spiel[] : []; return f.length ? siegerVon(f, 1) : null; }

// ---- Wohin nach der Jugend? ----
/** Vermittelt Spieler an einen passenden Verein im selben Land, sonst in ein anderes. Bevorzugt werden Vereine, bei denen sie eine Rolle spielen können. */
export function vermittler(w: Welt) {
  const je = new Map<string, { id: string; n: number }[]>(), alle: { id: string; n: number }[] = [];
  for (const l of w.ligen) if (l.art !== 'u21') for (const id of l.vereine) { const x = { id, n: w.vereine[id].niveau }, g = je.get(l.land); alle.push(x); if (g) g.push(x); else je.set(l.land, [x]); }
  const suche = (s: Spieler, land: string, nicht: string): string | null => {
    const st = staerke(s), z = new Zufall(streuwert(`${w.saat}/${w.saison}/wohin/${s.id}`)), wert = (x: { id: string; n: number }) => Math.abs(x.n - st - 5) + kader(w, x.id).length * 0.4 - (kader(w, x.id).filter(k => k.pos === s.pos).length < 2 ? 3 : 0) + z.next() * 4;
    for (const l of [je.get(land) ?? [], alle]) {
      const passend = l.filter(x => x.id !== nicht && x.id !== w.verein && w.vereine[x.id].hauptverein !== nicht && w.vereine[x.id].liga !== GAST && x.n >= st - 3 && x.n <= st + 16 && kader(w, x.id).length < 29); if (!passend.length) continue;
      const wahl = passend.length > 40 ? Array.from({ length: 40 }, () => z.aus(passend)) : passend, ziel = wahl.map(x => [x.id, wert(x)] as const).sort((a, b) => a[1] - b[1])[0][0];
      return ziel;
    }
    return null;
  };
  const vermittle = (s: Spieler, land: string, nicht: string): string | null => {
    const ziel = suche(s, land, nicht); if (!ziel) return null; const z = new Zufall(streuwert(`${w.saat}/${w.saison}/vertrag/${s.id}`));
    raeume(w, s); wechsleImSpeicher(s, ziel); s.nr = 30; const nr = new Set(kader(w, ziel).filter(x => x !== s).map(x => x.nr)); while (nr.has(s.nr)) s.nr++;
    s.gehalt = ueblichesGehalt(s); s.vertragBis = saisonEnde(w.saison + 1 + z.zahl(0, 1)); s.liste = false; delete s.versprochen; delete s.klausel; delete s.weiter; delete s.wunsch; s.ausbildung ??= nicht; return ziel;
  };
  return { suche, vermittle };
}
/** So viele Spieler behält eine U21 mindestens, wenn sie ihre Besten verleiht. */
const KERN = 18;
/**
 * Am 1. Juli: Wer der U21 entwachsen ist, für die erste Mannschaft aber noch nicht reicht, wird für eine Saison an einen Verein im selben Land verliehen.
 * Ohne diesen Schritt sammelten große Vereine über die Jahre U21-Teams auf dem Niveau der dritten Liga an. Die Grenze ist geschätzt.
 */
function verleiheTalente(w: Welt, id: string, land: string, suche: ReturnType<typeof vermittler>['suche']) {
  const k = kader(w, id).sort((a, b) => staerke(b) - staerke(a)), grenze = w.vereine[id].niveau - 1; let da = k.length, tw = k.filter(s => s.pos === 'TW').length;
  for (const s of k) {
    if (staerke(s) <= grenze || da <= KERN) break; if (s.leiheVon || s.karriereende || vereinbarung(w, s.id) || s.vertragBis < saisonEnde(w.saison) || (s.pos === 'TW' && tw <= 2)) continue;
    const ziel = suche(s, land, partner(w, id) ?? id); if (!ziel || landVon(w, ziel) !== land) continue;
    vereinbare(w, s, ziel, { abloese: 0, gehalt: s.gehalt, handgeld: 0, jahre: 1, leihe: true }); da--; if (s.pos === 'TW') tw--;
  }
}
function raeume(w: Welt, s: Spieler) { const t = s.verein && w.vereine[s.verein]?.taktik; if (!t) return; t.elf = t.elf.map(i => i === s.id ? null : i); t.bank = t.bank.filter(i => i !== s.id); vergiss(t, s.id); }
/** Am 1. Juli: Wer für die U21 zu alt ist, rückt in die erste Mannschaft auf, wenn er dort mithalten kann. Alle anderen wechseln den Verein. */
export function altersgrenze(w: Welt) {
  if (!w.ligen.some(l => l.art === 'u21')) return;
  mitKaderspeicher(() => {
    const { suche, vermittle } = vermittler(w), hoch: string[] = [], weg: string[] = [];
    for (const l of w.ligen) if (l.art === 'u21') for (const id of l.vereine) for (const s of [...kader(w, id)]) {
      if (!zuAltFuerU21(w, s)) continue; const erste = partner(w, id), mein = id === w.verein || erste === w.verein, k = erste ? kader(w, erste) : [], stark = k.map(staerke).sort((a, b) => b - a);
      if (erste && k.length < 34 && (staerke(s) >= (stark[Math.min(21, stark.length - 1)] ?? 0) || k.length < 20)) { verschiebe(w, s); if (mein) hoch.push(s.name); continue; }
      const ziel = vermittle(s, l.land, erste ?? id); if (mein) weg.push(`${s.name} (${ziel ? vereinsName(w, ziel) : 'ohne Verein'})`); if (!ziel) { raeume(w, s); wechsleImSpeicher(s, null); s.nr = 0; s.vertragBis = plusTage(w.datum, -1); }
    }
    // Danach die Besten verleihen. In seinem eigenen Verein entscheidet der Nutzer selbst.
    for (const l of w.ligen) if (l.art === 'u21') for (const id of l.vereine) if (id !== w.verein && partner(w, id) !== w.verein) verleiheTalente(w, id, l.land, suche);
    if (hoch.length || weg.length) nachricht(w, 'Zu alt für die U21', `${hoch.length ? `In die erste Mannschaft rücken auf: ${hoch.join(', ')}. ` : ''}${weg.length ? `Den Verein verlassen: ${weg.join(', ')}.` : ''}`.trim(), false, 'Jugendleiter');
  });
}
