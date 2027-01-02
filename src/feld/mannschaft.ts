/**
 * Verhalten ohne Ball. Mehrmals in der Sekunde ordnet sich jede Mannschaft neu: Die verteidigende verschiebt als Block, presst, deckt und sichert ab,
 * die andere bietet sich an, läuft in die Tiefe, hinterläuft und besetzt den Strafraum. Die taktischen Vorgaben verändern Höhe, Breite, Abstände und Mut.
 * Gerechnet wird aus Sicht der jeweiligen Mannschaft: x = 0 ist das eigene Tor, x = 105 das gegnerische.
 */
import type { Zufall } from '../kern/zufall.ts';
import type { Spielbild } from '../ansichten.ts';
import { BREITE, grenze, LAENGE, weit, type Ball, type Ort, laenge } from './ball.ts';
import { hoechsttempo, laufzeit, type Laeufer } from './laeufer.ts';

type Seite = 0 | 1;
export type Vorgaben = Spielbild['teams'][0]['vorgaben'];
export interface Lage {
  leute: Laeufer[]; ball: Ball; /** Ballführender und Empfänger eines laufenden Passes */ am: Laeufer | null; an: Laeufer | null; besitz: Seite; uhr: number; /** Sekunden seit dem letzten Ballgewinn */ seitWechsel: number;
  vorgaben: [Vorgaben, Vorgaben]; pressing: [number, number]; ausrichtung: [number, number]; z: Zufall; /** Höhe der letzten Linie je Mannschaft, aus eigener Sicht */ linie: [number, number]; /** Wer den Ball jagt, damit die Zuständigkeit nicht ständig wechselt */ jaeger: [string | null, string | null];
  /** Spielstand aus Sicht beider Mannschaften */ stand: [number, number];
}
/** Spiegelt einen Ort in die Sicht der Mannschaft und zurück. */
export const sicht = (t: Seite, o: Ort): Ort => t ? { x: LAENGE - o.x, y: BREITE - o.y } : { x: o.x, y: o.y };
const TOR: Ort = { x: 0, y: BREITE / 2 };
const richtung = (a: Ort, b: Ort) => { const d = weit(a, b) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; }, misch = (a: Ort, b: Ort, t: number): Ort => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** Abstand eines Punkts von der Strecke zwischen a und b, dazu, wo auf der Strecke er liegt (0 bis 1) */
export function zurStrecke(p: Ort, a: Ort, b: Ort): [number, number] { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, u = grenze(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1); return [laenge(a.x + dx * u - p.x, a.y + dy * u - p.y), u]; }
/** Wie weit vorn ein Platz in seiner Formation liegt: 0 letzte Linie, 1 vorderste Spitze */
function reihen(l: Laeufer[]) { let a = 1, b = 0; for (const f of l) if (f.m.pos !== 'TW') { a = Math.min(a, f.m.x); b = Math.max(b, f.m.x); } return (x: number) => b - a < 0.05 ? 0.5 : grenze((x - a) / (b - a), 0, 1); }
const feldspieler = (s: Lage, t: Seite) => s.leute.filter(f => f.team === t && !f.geht && f.m.pos !== 'TW');
/** Höhe des vorletzten Verteidigers aus Sicht der angreifenden Mannschaft: bis hier ist man nicht im Abseits. */
export function abseitslinie(s: Lage, angreifer: Seite): number { let a = 0, b = 0; for (const f of s.leute) if (f.team !== angreifer && !f.geht) { const x = angreifer ? LAENGE - f.x : f.x; if (x > a) { b = a; a = x; } else if (x > b) b = x; } return Math.max(LAENGE / 2, b, sicht(angreifer, s.ball).x); }
const setze = (f: Laeufer, t: Seite, o: Ort, eile: number, schau: Ort | null) => { const q = sicht(t, { x: grenze(o.x, 0.8, LAENGE - 0.8), y: grenze(o.y, 0.8, BREITE - 0.8) }); if (weit(q, f.ziel) > 0.35) f.ziel = q; f.eile = eile; f.schau = schau; f.durch = 0; };
/** Wie dringend ein Weg ist. Kurze Wege geht man, erst bei großem Abstand wird gelaufen. */
const gang = (d: number, drang: number) => grenze(0.16 + d / 17 * drang, 0.18, drang > 1.2 ? 0.95 : 0.78);

export function ordne(s: Lage) { verteidige(s, (1 - s.besitz) as Seite); greifeAn(s, s.besitz); }

/** Ordnung gegen den Ball */
function verteidige(s: Lage, t: Seite) {
  const l = feldspieler(s, t), gegner = feldspieler(s, (1 - t) as Seite), v = s.vorgaben[t], press = s.pressing[t], aus = s.ausrichtung[t], ball = sicht(t, s.ball), wer = s.am ?? s.an; if (!l.length) return;
  const reihe = reihen(l), ort = new Map<Laeufer, Ort>(); for (const f of s.leute) ort.set(f, sicht(t, f));
  const fuehrung = s.stand[t] > 0 && press < 1 ? 1 : 0, drang = s.seitWechsel < 5 ? 1.5 : 1;
  // Steht der Ballführende frei und schaut nach vorn, droht der Ball in den Rücken: Die Abwehr lässt sich fallen. Unter Druck rückt sie auf.
  let nah = 99; if (wer) for (const f of l) nah = Math.min(nah, weit(f, wer)); const offen = !!s.am && nah > 4.5;
  let linie = 0.62 * ball.x - 3 + v.linie * 5.5 + press * 2.5 + aus * 3.2 - fuehrung * 2.5 + (s.stand[t] < 0 ? 1.2 : 0) - (offen && ball.x < 78 ? 2.5 : 0) + (nah < 2.5 && ball.x > 35 ? 1.5 : 0);
  linie = Math.min(grenze(linie, 9, v.linie > 0 ? 50 : v.linie < 0 ? 31 : 42), Math.max(5, ball.x - 3));
  const alt = s.linie[t] || linie, hoehe = s.linie[t] = alt + grenze(linie - alt, -1.5, 0.95);
  // Abstand zwischen erster und letzter Linie. Beim Pressing rückt alles zusammen nach vorn, im tiefen Block alles nach hinten.
  const tiefe = (v.linie < 0 && press < 1 ? 24 : 29) - Math.max(0, press) * 1 - (ball.x < 30 ? 5 : 0), jagt = press > 0 ? LAENGE : press < 0 ? 50 + v.linie * 4 : 70 + v.linie * 5, breit = 43 + v.breite * 3.5 - (ball.x < 28 ? 4 : 0), mitte = BREITE / 2 + (ball.y - BREITE / 2) * 0.6;
  for (const f of l) {
    const q = f.m, r = reihe(f.tausch?.x ?? q.x); let x = hoehe + r * tiefe + (r > 0.25 ? q.lauf.x * 12 : 0) + (r > 0.55 && q.lauf.hinten < 0.85 ? 5 : 0);
    if (press > 0 && ball.x > 62) x += r * Math.min(18, ball.x - hoehe - tiefe); // Hohes Pressing: Die vorderen Reihen schieben bis an den gegnerischen Strafraum nach.
    if (r > 0.2 && r < 0.8) x = Math.max(hoehe + 5, Math.min(x, ball.x - 1.5)); f.platz = { x: grenze(x, 3, 96), y: grenze(mitte + ((f.tausch?.y ?? q.y) - 0.5) * breit, 2.5, BREITE - 2.5) };
  }
  const frei = new Set(l), fertig = (f: Laeufer, o: Ort, eile: number) => { frei.delete(f); setze(f, t, o, eile, s.ball); }; for (const f of l) f.stellt = false;
  const gebunden = l.filter(f => f.lauf?.art === 'auftrag'); for (const f of gebunden) { frei.delete(f); setze(f, t, sicht(t, f.lauf!.ort), 1, s.ball); }

  // Der Erste stellt den Ballführenden, der Zweite sichert schräg dahinter.
  const ziel = wer && s.an ? sicht(t, s.an.ziel) : ball, zielfeld = sicht(t, ziel), sofort = s.seitWechsel < (v.gegenpressing > 0 ? 5.5 : 2.5) && v.gegenpressing >= 0 && ball.x > 30, darf = ball.x < jagt || sofort || ball.x < 38;
  const weg = (f: Laeufer) => laufzeit(f, zielfeld.x, zielfeld.y) + (f.id === s.jaeger[t] ? -0.45 : 0) + (reihe(f.m.x) < 0.12 && ball.x > hoehe + 9 ? 0.7 : 0) + (ort.get(f)!.x > ziel.x + 1 ? 0.5 : 0) - f.m.koennen.einsatz * 0.15;
  const jagd = [...frei].sort((a, b) => weg(a) - weg(b)), erster = jagd[0]; s.jaeger[t] = erster?.id ?? null;
  if (erster && wer) {
    const zumTor = richtung(ziel, TOR), lenkt = (ziel.y < BREITE / 2 ? -1 : 1) * 0.5, kurz = ort.get(erster)!, d = weit(kurz, ziel);
    // Er läuft im Bogen an, lenkt nach außen und bleibt auf Armlänge vor dem Mann, statt an ihm vorbeizustürmen.
    const lang = darf ? (press > 0 || sofort && v.gegenpressing > 0 ? 1.35 : press < 0 ? 2.6 : 1.9) + (ball.x < 22 ? -0.2 : 0) + (1 - erster.m.koennen.zweikampf) * 0.5 : 8.5;
    const o = { x: ziel.x + zumTor.x * lang, y: ziel.y + zumTor.y * lang - lenkt * Math.min(1.4, d * 0.12) * (d > 3 ? 1 : 0.3) }; erster.stellt = d < 6.5;
    fertig(erster, darf ? o : misch(erster.platz, o, 0.6), darf ? (d > 7 ? (press > 0 || sofort ? 1 : 0.9) : d > 3 ? 0.78 : 0.6) : gang(weit(kurz, o), 1));
    // Gegenpressing: In den ersten Sekunden nach dem Ballverlust stürzen sich die Nächsten von mehreren Seiten auf den Ball.
    if (s.seitWechsel < 5 && v.gegenpressing > 0 && ball.x > 30) for (const [i, f] of jagd.slice(1, 4).entries()) { const e = ort.get(f)!, a = weit(e, ziel), w = Math.atan2(e.y - ziel.y, e.x - ziel.x); if (a < 20 && reihe(f.m.x) > 0.12) fertig(f, { x: ziel.x + Math.cos(w) * (2.6 + i * 1.2), y: ziel.y + Math.sin(w) * (2.6 + i * 1.2) }, a > 6 ? 1 : 0.7); }
    const zweiter = jagd.slice(1, 5).filter(f => frei.has(f)).sort((a, b) => weit(ort.get(a)!, ziel) - weit(ort.get(b)!, ziel))[0];
    if (zweiter && darf) {
      const doppelt = ball.x < 30 || press > 0 || sofort && v.gegenpressing > 0, h = { x: ziel.x + zumTor.x * (doppelt ? 4.2 : 6.5), y: ziel.y + zumTor.y * (doppelt ? 4.2 : 6.5) + (BREITE / 2 - ziel.y) * 0.05 };
      if (weit(ort.get(zweiter)!, h) < 13) fertig(zweiter, reihe(zweiter.m.x) < 0.12 ? { x: Math.min(h.x, hoehe + 4), y: h.y } : misch(h, zweiter.platz, doppelt ? 0.15 : 0.45), gang(weit(ort.get(zweiter)!, h), 1.35));
    }
  }
  // Gegenpressing: Sofort nach dem Ballverlust gehen die Nächsten drauf. Wer zurückfallen soll, sprintet hinter den Ball.
  const hetze = s.seitWechsel < 5 && v.gegenpressing > 0 ? 2 : press > 0 && ball.x > 52 ? 1 : 0;
  // Gefährliche Gegner werden übergeben: Zuständig ist, wessen Raum sie betreten. Bei Manndeckung bleibt man länger dran.
  const mann = v.deckung, gefahr = gegner.filter(g => g !== wer).map(g => { const o = ort.get(g)!, vx = t ? -g.vx : g.vx, vy = t ? -g.vy : g.vy; return { g, o: { x: o.x + vx * 0.45, y: o.y + vy * 0.45 }, vx }; }).filter(q => q.o.x < hoehe + tiefe + 4 || weit(q.o, ball) < 20).sort((a, b) => a.o.x + weit(a.o, ball) * 0.25 - b.o.x - weit(b.o, ball) * 0.25);
  let eng = hetze;
  for (const q of gefahr) {
    let best: Laeufer | null = null, preis = 99; const reich = (mann ? 17 : 10.5) + (hetze && weit(q.o, ball) < 20 ? 5 : 0);
    for (const f of frei) { const p = weit(f.platz, q.o) + weit(ort.get(f)!, q.o) * 0.45 - (f.deckt === q.g.id ? (mann ? 8 : 2.5) : 0) + (ort.get(f)!.x > q.o.x + 2 ? 3 : 0); if (p < preis) { preis = p; best = f; } }
    if (!best || weit(best.platz, q.o) > reich) continue; const f = best, hinten = reihe(f.m.x) < 0.12, da = weit(q.o, ball), dicht = eng > 0 && da < 24; if (dicht) eng--; f.deckt = q.g.id;
    // Zwischen Gegner und Tor, je näher am Ball oder am Tor desto enger, und ein Stück in den Passweg hinein.
    const k = f.m.koennen, lücke = grenze(0.9 + da * 0.07 + (q.o.x > 30 ? 0.8 : 0) - mann * 0.7 - (dicht ? 1.5 : 0) + (1 - k.stellung) * 1.1, 0.8, 4.5), zt = richtung(q.o, TOR), zb = richtung(q.o, ball), o = { x: q.o.x + zt.x * lücke + zb.x * lücke * 0.45 * k.antizipation, y: q.o.y + zt.y * lücke + zb.y * lücke * 0.45 * k.antizipation };
    const bindung = grenze((mann ? 1.25 : 1.1) - weit(f.platz, q.o) / reich * (mann ? 0.5 : 0.75) + (dicht ? 0.3 : 0), 0.15, 0.96), p = misch(f.platz, o, bindung);
    if (hinten) {
      // Die Kette hält ihre Höhe. Heraus rückt ein Innenverteidiger nur, wenn sein Gegner gerade angespielt wird oder nah am Ball zwischen den Linien steht.
      const raus = s.an === q.g || da < 12 && q.o.x > hoehe + 2 && q.o.x < hoehe + 13 && ball.x < 62, lauf = q.vx < -3.5 && q.o.x < hoehe + 3; p.x = lauf && !v.abseitsfalle ? Math.min(hoehe, q.o.x - 1) : raus ? Math.min(p.x, hoehe + 11) : grenze(p.x, hoehe - 1.2, hoehe + 1.2);
    }
    const d = weit(ort.get(f)!, p); fertig(f, p, grenze(gang(d, drang * 1.25) + (da < 18 && d > 2 ? 0.14 : 0), 0.18, 1)); f.stellt = da < 9 && d < 2.5;
  }
  // Wer niemanden deckt, stellt Passwege hinter sich zu und schließt die Lücke, die ein herausrückender Nebenmann lässt.
  const draussen = l.filter(f => reihe(f.m.x) < 0.12 && !frei.has(f) && ort.get(f)!.x > hoehe + 4);
  for (const f of [...frei]) {
    f.deckt = null; const p = { ...f.platz }, r = reihe(f.m.x); if (r < 0.12) for (const a of draussen) p.y += (a.platz.y - p.y) * (Math.abs(a.platz.y - p.y) < 22 ? 0.3 : 0.1);
    else for (const q of gefahr) if (q.o.x < p.x && q.o.x > hoehe - 2) { const [d, u] = zurStrecke(p, ball, q.o); if (d < 6 && u > 0.15 && u < 0.9) { const h = { x: ball.x + (q.o.x - ball.x) * u, y: ball.y + (q.o.y - ball.y) * u }; Object.assign(p, misch(p, h, 0.55 * f.m.koennen.antizipation)); break; } }
    const o = ort.get(f)!, d = weit(o, p), zurueck = o.x > p.x + 6 ? 0.25 : 0; fertig(f, p, grenze(gang(d, drang) + zurueck * (0.5 + f.m.lauf.hinten * 0.5), 0.18, 1));
  }
  torwart(s, t, ball);
}

/** Der Torwart steht auf der Linie zwischen Ball und Tormitte, bei eigenem Ballbesitz rückt er auf und bietet sich an. */
function torwart(s: Lage, t: Seite, ball: Ort) {
  const f = s.leute.find(q => q.team === t && q.m.pos === 'TW' && !q.geht); if (!f || f === s.am || f.lauf) return; const k = f.m.koennen, mit = f.m.lauf.x, d = weit(ball, TOR), r = richtung(TOR, ball);
  const vor = d < 24 ? grenze(0.8 + d * 0.13, 1, 3.4) : grenze(3 + (d - 24) * 0.17 + mit * 60 + s.vorgaben[t].linie * 2.5, 2.5, s.besitz === t ? 24 : 17); setze(f, t, { x: Math.max(0.6, r.x * vor), y: BREITE / 2 + r.y * vor * (d < 24 ? 1 : 0.6) }, d < 30 ? 0.62 + k.stellung * 0.2 : 0.4, s.ball); f.stellt = d < 30;
}

/** Ordnung mit dem Ball */
function greifeAn(s: Lage, t: Seite) {
  const l = feldspieler(s, t), gegner = feldspieler(s, (1 - t) as Seite), v = s.vorgaben[t], aus = s.ausrichtung[t], ball = sicht(t, s.ball), wer = s.am ?? s.an; if (!l.length) return; const reihe = reihen(l), linie = abseitslinie(s, t);
  const ort = new Map<Laeufer, Ort>(); for (const f of s.leute) ort.set(f, sicht(t, f)); const gegen = gegner.map(g => ort.get(g)!);
  const konter = s.seitWechsel < 7 && v.umschalten >= 0 && ball.x > 18 && gegen.filter(g => g.x > ball.x + 2).length < (v.umschalten > 0 ? 9 : 6), aufbau = ball.x < 36 && !konter;
  const hinten = grenze(ball.x - 19 + v.linie * 3 + aus * 4 - (s.stand[t] > 0 ? 2.5 : 0), aufbau ? 9 : 17, 53), vorn = Math.min(linie - 0.6, Math.max(hinten + (aufbau ? 40 : 30), ball.x + (konter ? 26 : 15) + v.risiko * 2 + aus * 5 - (s.stand[t] > 0 ? 2 : s.stand[t] < 0 ? -2 : 0))), breit = 65 + v.breite * 7;
  s.linie[t] = hinten; const seite = ball.y < BREITE / 2 ? -1 : 1, nahSeite = (y: number) => Math.sign(y - BREITE / 2) === seite, druck = wer ? Math.min(...gegner.map(g => weit(g, wer))) : 9;
  // Innenverteidiger fächern auf, ein Sechser kippt ab oder bietet sich davor an.
  for (const f of l) {
    const q = f.m, r = reihe(f.tausch?.x ?? q.x), qy = f.tausch?.y ?? q.y; let x = hinten + r * (vorn - hinten) + q.lauf.x * 62 * (r < 0.12 && !'LV RV'.includes(q.pos) ? 0.5 : 1), y = BREITE / 2 + (qy - 0.5) * breit * (aufbau && q.pos === 'IV' ? 1.3 : 1) + (ball.y - BREITE / 2) * 0.2 + q.lauf.innen * BREITE * Math.sign(0.5 - qy);
    if (('LV RV').includes(q.pos) && ball.x > 48) x += (nahSeite(y) ? 9 : 2) * (1 + v.fokus * 0.35) * (q.lauf.tiefe > 0.7 ? 1 : 0.3) + aus * 5; // Außenverteidiger schieben auf der Ballseite an, der andere sichert.
    if (q.pos === 'DM' && ball.x > 30) x = Math.min(x, ball.x - 5);
    // Überladen: Wer durch die Mitte oder eng spielt, zieht Mittelfeldspieler auf die Ballseite und sucht Überzahl.
    if (r > 0.35 && r < 0.9 && !('LA RA').includes(q.pos)) y += (ball.y - y) * (0.16 + Math.max(0, -v.breite) * 0.14 + Math.max(0, -v.fokus) * 0.06);
    f.platz = { x: grenze(x, 5, Math.max(20, vorn)), y: grenze(y, 2.5, BREITE - 2.5) };
  }
  const imStrafraum = ball.x > 80 && Math.abs(ball.y - BREITE / 2) > 13; let pfosten = 0;
  for (const f of l) {
    if (f === s.am) continue; const o = ort.get(f)!, q = f.m, k = q.koennen, r = reihe(f.tausch?.x ?? q.x); f.stellt = false;
    if (f.lauf && (s.uhr > f.lauf.bis || f.lauf.art !== 'auftrag' && f.lauf.art !== 'strafraum' && weit(f, f.lauf.ort) < 1.5)) f.lauf = null; if (f.tausch && s.uhr > f.tausch.bis) f.tausch = null;
    if (f === s.an) continue;
    if (s.uhr > f.denkt && !f.lauf) { f.denkt = s.uhr + 0.7 + s.z.next() * 0.8; if (wer) entscheideLauf(s, t, f, { o, ball, linie, r, druck, konter, gegen, wer, ort }); }
    if (f.lauf) { const a = f.lauf, z = sicht(t, a.ort); if (a.wartet) { z.x = Math.min(z.x, linie - 0.4); if (o.x < z.x - 7) z.y = o.y + (z.y - o.y) * 0.5; } setze(f, t, z, a.wartet && o.x > linie - 2.5 ? 0.5 : a.art === 'fallen' ? 0.55 : a.art === 'auftrag' && weit(o, z) < 6 ? 0.6 : konter || a.art !== 'auftrag' ? 1 : 0.85, s.ball); if (a.art === 'tiefe' && !a.wartet) f.schau = null; continue; }
    if (imStrafraum && r > 0.55 && (q.pos === 'ST' || q.pos === 'OM' || q.lauf.box > 0.75 && !nahSeite(f.platz.y)) && pfosten < 4) {
      // Flanke droht: erster Pfosten, zweiter Pfosten, Rückraum, versetzt statt auf einer Linie.
      const p = [{ x: 99, y: BREITE / 2 + seite * 4 }, { x: 98, y: BREITE / 2 - seite * 5 }, { x: 92.5, y: BREITE / 2 }, { x: 87, y: BREITE / 2 + seite * 7 }][pfosten++]; p.x = Math.min(p.x, linie - 0.5); setze(f, t, p, grenze(weit(o, p) / 9, 0.3, 0.95), s.ball); continue;
    }
    // Anbieten: Um den Grundplatz herum den Ort suchen, an dem man frei steht und der Passweg offen ist.
    const nah = weit(o, ball), spiel = nah < 34 ? 1 : 0.4, radius = 3 + 4.5 * k.antizipation * spiel; let p = f.platz, wert = -99; const z = s.am ? ball : wer ? sicht(t, wer.ziel) : ball;
    for (let i = 0; i < 9; i++) {
      const w = i * 0.785 + f.m.y * 3, c = i ? { x: f.platz.x + Math.cos(w) * radius, y: f.platz.y + Math.sin(w) * radius } : f.platz; if (c.y < 2 || c.y > BREITE - 2 || c.x > linie - 0.3 && c.x > ball.x) continue;
      let raum = 12, gasse = 6; for (const g of gegen) { raum = Math.min(raum, weit(g, c)); const [d, u] = zurStrecke(g, z, c); if (u > 0.08) gasse = Math.min(gasse, d); } let eng = 0; for (const h of l) if (h !== f) eng = Math.max(eng, 9 - weit(h.platz, c)); const d = weit(c, z);
      const w1 = Math.min(raum, 7) * 0.5 + Math.min(gasse, 3.5) * 1.1 * spiel - eng * 0.55 - (i ? radius * 0.14 : 0) - weit(c, o) * 0.07 - (d < 7 ? (7 - d) * 0.6 : 0) + (c.x - f.platz.x) * 0.05 * (1 + v.risiko); if (w1 > wert) { wert = w1; p = c; }
    }
    const d = weit(o, p), eilig = (konter && r > 0.4 ? 1.6 : s.seitWechsel < 6 && v.umschalten < 0 ? 0.6 : 1) * (nah < 25 ? 1.15 : 0.9) + v.tempo * 0.1; if (konter && r > 0.6) setze(f, t, { x: Math.min(linie - 0.4, Math.max(p.x, ball.x + 16)), y: p.y }, 0.97, s.ball); else setze(f, t, p, gang(d, eilig), s.ball);
  }
  torwart(s, t, ball);
}

/** Entscheidet, ob ein Spieler ohne Ball gerade einen Laufweg startet. */
function entscheideLauf(s: Lage, t: Seite, f: Laeufer, q: { o: Ort; ball: Ort; linie: number; r: number; druck: number; konter: boolean; gegen: Ort[]; wer: Laeufer; ort: Map<Laeufer, Ort> }) {
  const { o, ball, linie, r } = q, v = s.vorgaben[t], m = f.m, z = s.z, k = m.koennen, los = (art: 'tiefe' | 'hinterlaufen' | 'fallen', x: number, y: number, dauer: number, wartet = false) => { f.lauf = { art, ort: sicht(t, { x: grenze(x, 3, LAENGE - 4), y: grenze(y, 2.2, BREITE - 2.2) }), bis: s.uhr + dauer, wartet }; };
  const w = q.ort.get(q.wer)!, seite = Math.sign(o.y - BREITE / 2) || 1;
  // Hinterlaufen: Der Außenverteidiger überholt den Mitspieler am Ball außen.
  if ('LV RV'.includes(m.pos) && ball.x > 46 && ball.x < 90 && Math.sign(w.y - BREITE / 2) === seite && Math.abs(w.y - BREITE / 2) > 12 && o.x < w.x + 1 && w.x - o.x < 22 && m.lauf.innen < 0.1 && q.wer.m.pos !== m.pos && f.puste > 0.45 && z.chance(0.3 * m.lauf.tiefe * (1 + v.fokus * 0.4 + v.breite * 0.2 + s.ausrichtung[t] * 0.3))) return los('hinterlaufen', w.x + 13, BREITE / 2 + seite * 31, 3.4);
  const vorne = r > 0.5 || m.lauf.tiefe > 1.4 && r > 0.3; if (!vorne || w.x < 15) return;
  // Tiefenlauf in die größte Lücke der letzten Linie. Ohne Blickkontakt zum Ballführenden oder bei Druck auf ihn lohnt er sich nicht.
  if (linie - o.x < 14 && linie < 96 && q.druck > 2.2 - k.entscheidung * 0.5 && f.puste > 0.35 && z.chance((q.konter ? 0.55 : 0.15) * m.lauf.tiefe * (1 + v.risiko * 0.35 + v.passweg * 0.2 + Math.max(0, v.umschalten) * 0.15))) {
    const kette = q.gegen.filter(g => g.x > linie - 5).map(g => g.y).sort((a, b) => a - b), ganz = [4, ...kette, BREITE - 4]; let y = o.y, best = -99; for (let i = 1; i < ganz.length; i++) { const c = (ganz[i] + ganz[i - 1]) / 2, g = (ganz[i] - ganz[i - 1]) * 0.6 - Math.abs(c - o.y) * 0.8; if (g > best) { best = g; y = c; } }
    return los('tiefe', linie + 11, y + (BREITE / 2 - y) * 0.12, 2.4, true);
  }
  // Fallenlassen: Findet die Mannschaft keinen Weg nach vorn, kommt der Stürmer zwischen die Linien entgegen und zieht seinen Gegenspieler mit.
  if ((m.pos === 'ST' || m.pos === 'OM') && ball.x > 28 && ball.x < 74 && o.x > ball.x + 9 && z.chance((0.09 + (m.lauf.x < -0.03 ? 0.3 : 0) + (m.lauf.tiefe < 0.8 ? 0.14 : 0)) * (1 - Math.max(0, v.umschalten) * 0.4))) return los('fallen', Math.max(ball.x + 9, linie - 13), ball.y + (o.y - ball.y) * 0.45, 2.6);
  // Positionswechsel zwischen Angriff und Mittelfeld, damit die Zuordnung des Gegners nicht stimmt.
  if (!f.tausch && ball.x > 42 && z.chance(0.045 * (1 + k.entscheidung) * (m.lauf.innen < -0.05 || m.lauf.tiefe > 1.4 ? 1.8 : 1))) { const p = s.leute.find(g => g !== f && g.team === t && !g.tausch && g !== q.wer && g.m.pos !== m.pos && ['ST', 'OM', 'LA', 'RA', 'ZM'].includes(g.m.pos) && weit(g, f) < 19 && g.m.x > 0.45); if (p) { const bis = s.uhr + 9 + z.next() * 6; f.tausch = { x: p.m.x, y: p.m.y, bis }; p.tausch = { x: m.x, y: m.y, bis }; } }
}
/** Tempo, mit dem ein Spieler den Ball führen kann. Gute Techniker verlieren kaum Tempo. */
export const fuehrtempo = (f: Laeufer) => hoechsttempo(f.m) * (0.68 + 0.2 * f.m.koennen.dribbling);
