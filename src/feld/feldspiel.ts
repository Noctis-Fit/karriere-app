/**
 * Das Spielfeld in Echtzeit: 22 Spieler und ein Ball, die sich nach physikalischen Grenzen bewegen und laufend selbst entscheiden.
 *
 * Aufgabenteilung: Der Spielkern (src/kern/spiel.ts) legt je Spielzug fest, was herauskommt, also wer trifft, wer den Zweikampf gewinnt und wer den Ball verliert.
 * Davon hängen Ergebnis, Noten, Statistik und Spielstand ab, und daran ändert sich hier nichts. Wie es dazu kommt, entsteht hier: Laufwege, Zeitpunkt, Art und
 * Weg jedes Passes, Pressing, Deckung, Zweikampf, Schussbahn und Parade. In Ballstafetten wählt der Ballführende seine Anspielstationen auch selbst.
 * Ohne Darstellung und ohne Speicher, gleiche Eingabe ergibt gleiche Szene.
 */
import type { Spielbild } from '../ansichten.ts';
import { streuwert, Zufall } from '../kern/zufall.ts';
import { bahn, ballschritt, BREITE, flachtempo, flugball, grenze, LAENGE, rollzeit, TORBREITE, TORHOEHE, weit, type Ball, type Ort, laenge } from './ball.ts';
import { bewege, druckabstand, hoechsttempo, kontakte, laufzeit, neuerLaeufer, winkel, type Laeufer } from './laeufer.ts';
import { abseitslinie, fuehrtempo, ordne, zurStrecke, type Lage } from './mannschaft.ts';
import { bestePass, flugdauer, planePass, type Passplan } from './pass.ts';
import { haltAbstand, stelleAuf, type Ruhe, type Standard } from './standards.ts';

export const HZ = 30;
const DT = 1 / HZ;
type Zug = Spielbild['zug'][0];
/** Finten am Ball, von einfach bis schwer. Wer was zeigt, hängt von Dribbling, Beweglichkeit und Spielstil ab. */
export type Trick = 'taeuschung' | 'uebersteiger' | 'zieher' | 'roulette';
export type Tat = { t: number; art: 'schuss' | 'pass' | 'kopfball' | 'einwurf'; id: string; wucht: number; /** Pass mit der Innenseite, dem Außenrist oder als langer Schlag */ fuss?: 'innen' | 'aussen' | 'spann' } | { t: number; art: 'parade'; id: string; bis: number; seite: number; hoch: number; haelt: boolean } | { t: number; art: 'trick'; id: string; typ: Trick; bis: number } | { t: number; art: 'graetsche' | 'faellt'; id: string; bis: number } | { t: number; art: 'jubel'; id: string; team: 0 | 1 } | { t: number; art: 'liegt' | 'gelb' | 'rot'; id: string; bis: number }
  | { t: number; art: 'annahme'; id: string; /** Höhe des Balls */ hoch: number } | { t: number; art: 'rempler'; id: string; /** Seite, von der der Stoß kam, aus Sicht des Spielers */ seite: number; wucht: number };
/** Werte je Spieler und Bild: x, y, Blick, Tempo, Winkel zwischen Blick und Laufrichtung, Beschleunigung nach vorn und zur Seite, geduckt */
export const WERTE = 8;
export interface Szene { bilder: number; /** Ab dieser Sekunde liegt das Ergebnis des Spielzugs offen */ sichtbar: number; /** Vor diesen Bildern hat die Regie umgeschnitten */ schnitte: number[]; spuren: Map<string, { team: 0 | 1; werte: number[]; ab: number }>; ball: number[]; taten: Tat[]; texte: { t: number; bis: number; text: string; var: boolean }[]; linie: { t: number; bis: number; x: number } | null }

const EINBLENDUNG: Partial<Record<Zug['art'], string>> = { ecke: 'Ecke', freistoss: 'Freistoß', indirekt: 'Indirekter Freistoß', ball: 'Schiedsrichterball', elfmeter: 'Elfmeter' };
const RUHE = new Set<string>(['ecke', 'einwurf', 'freistoss', 'indirekt', 'abstoss', 'ball', 'elfmeter']);
const feld = (x: number, y: number): Ort => ({ x: x * LAENGE, y: y * BREITE });

export class Feldspiel implements Lage {
  leute: Laeufer[] = []; ball: Ball = { x: LAENGE / 2, y: BREITE / 2, h: 0, vx: 0, vy: 0, vh: 0, drall: 0 }; am: Laeufer | null = null; an: Laeufer | null = null; besitz: 0 | 1 = 0; uhr = 0; seitWechsel = 20;
  vorgaben!: Lage['vorgaben']; pressing: [number, number] = [0, 0]; ausrichtung: [number, number] = [0, 0]; z = new Zufall(1); linie: [number, number] = [0, 0]; jaeger: [string | null, string | null] = [null, null]; stand: [number, number] = [0, 0];
  standard: Standard | null = null; /** Der Ball ist aus dem Spiel, alle gehen nur noch */ tot = false; /** Ball in den Händen von */ hand: Laeufer | null = null; jubel: { held: Laeufer; ecke: Ort } | null = null;
  /** Zählwerke für Tests und Messungen */ zaehler = { paesse: 0, direkt: 0, flach: 0, chip: 0, lang: 0, selbst: 0, durch: 0, sicher: 0, umweg: 0, warten: 0, notfall: 0, rempler: 0, /** Abweichung der Pässe je Meter, je Mannschaft aufsummiert */ streuung: [0, 0], zuspiele: [0, 0], laeufe: {} as Record<string, number> };
  /** Wird nach jedem gezeigten Bild aufgerufen, für Tests und Messungen */ beobachter: ((f: Feldspiel) => void) | null = null;
  private nr = -1; private anstoss = false; private s!: Szene; private stumm = false; private gehalten = false; private naechsteBeruehrung = 0; private naechsteFinte = 0; private weg: Float32Array | null = null; private wegSeit = 0; private bewacht: { keeper: Laeufer; von: number; bis: number; start: Ort; ziel: Ort; blick: number; ende: number; los?: boolean } | null = null; private takt = 0; private schiessen = false; private rand = 0;

  /** Spielt den Spielzug durch, der zu diesem Stand geführt hat. Wechsel oder Taktik ohne neuen Spielzug ergeben null. */
  spiele(b: Spielbild): { szene: Szene; schnitt: boolean } | null {
    const erste = this.nr < 0, gleich = !erste && b.schritt === this.nr, schnitt = erste || b.raffer || (!gleich && b.schritt !== this.nr + 1); this.uebernimm(b, erste); if (gleich) return null;
    this.nr = b.schritt; this.z = new Zufall(streuwert(`${b.id}/feld/${b.schritt}`)); this.s = { bilder: 0, sichtbar: 0, schnitte: [], spuren: new Map(), ball: [], taten: [], texte: [], linie: null };
    if (schnitt) { this.springe(b); this.laufe(0.4); } else { if (this.anstoss && !this.schiessen) this.stelleAnstoss(b); this.zuege(b); for (const f of this.leute) f.geht = !b.teams[f.team].elf.some(m => m.id === f.id); this.halte(b); }
    return { szene: this.s, schnitt };
  }
  private uebernimm(b: Spielbild, erste: boolean) {
    const da = new Set<string>(); this.vorgaben = [b.teams[0].vorgaben, b.teams[1].vorgaben]; this.pressing = [b.teams[0].pressing, b.teams[1].pressing]; this.ausrichtung = [b.teams[0].ausrichtung, b.teams[1].ausrichtung]; this.stand = [b.tore[0] - b.tore[1], b.tore[1] - b.tore[0]]; this.schiessen = !!b.elfer?.serie.flat().length;
    for (const t of [0, 1] as const) for (const m of b.teams[t].elf) { da.add(m.id); const f = this.leute.find(q => q.id === m.id); if (f) { f.m = m; f.geht = false; } else { const q = neuerLaeufer(m, t, { x: LAENGE / 2 + (t ? 3 : -3) - this.leute.length % 3, y: -1 }); q.blick = Math.PI / 2; q.puste = 1; this.leute.push(q); } }
    // Wer in diesem Spielzug noch vorkommt und danach fehlt, etwa nach einer Roten Karte, geht erst am Ende der Szene.
    for (const f of this.leute) if (!da.has(f.id) && (b.raffer || !b.zug.some(q => q.von === f.id || q.an === f.id || q.gegner === f.id))) f.geht = true; if (erste || b.raffer) this.leute = this.leute.filter(f => !f.geht);
  }
  private wer(id: string | null | undefined) { return id ? this.leute.find(f => f.id === id && !f.geht) ?? null : null; }
  private gegner(f: Laeufer) { return this.leute.filter(g => g.team !== f.team && !g.geht); }
  private tw(t: 0 | 1) { return this.leute.find(f => f.team === t && f.m.pos === 'TW' && !f.geht) ?? null; }

  /** Nach übersprungenen Phasen: alle dorthin stellen, wo sie bei diesem Ball stehen würden, und kurz einlaufen lassen. */
  private springe(b: Spielbild) {
    const o = feld(b.ball.x, b.ball.y); this.ruecksetzen(); this.anstoss = b.halter === null && !this.schiessen && !b.elfer || b.pause; this.besitz = b.besitz; this.seitWechsel = 20; this.hand = null;
    if (this.anstoss || !b.schritt) return this.stelleAnstoss(b);
    const von = this.wer(b.halter); this.am = von; Object.assign(this.ball, { x: grenze(o.x, 1, LAENGE - 1), y: grenze(o.y, 1, BREITE - 1), h: 0, vx: 0, vy: 0, vh: 0, drall: 0 }); this.linie = [0, 0];
    if (b.ruhe && RUHE.has(b.ruhe) && von) return this.baueStandard(b.ruhe as Ruhe, o, von);
    if (von) { const v = von.team ? -1 : 1; von.x = this.ball.x - v * 0.6; von.y = this.ball.y; von.blick = von.team ? Math.PI : 0; } for (let i = 0; i < 6; i++) { this.linie = [0, 0]; ordne(this); for (const f of this.leute) if (f !== von) { f.lauf = null; f.x = f.ziel.x; f.y = f.ziel.y; f.vx = f.vy = 0; f.blick = Math.atan2(this.ball.y - f.y, this.ball.x - f.x); } }
    this.still(1);
  }
  private ruecksetzen() { this.standard = null; this.tot = false; this.jubel = null; this.an = null; this.bewacht = null; for (const f of this.leute) { f.lauf = null; f.tausch = null; f.gebunden = 0; f.deckt = null; f.ax = f.ay = 0; } }
  private stelleAnstoss(b: Spielbild) {
    this.ruecksetzen(); this.hand = null; this.anstoss = false; this.seitWechsel = 20; const q = b.zug[0], von = this.wer(q?.von) ?? this.leute.find(f => f.team === b.besitz && f.m.pos === 'ST' && !f.geht) ?? this.leute.find(f => f.team === b.besitz)!; this.besitz = von.team; this.am = von;
    Object.assign(this.ball, { x: LAENGE / 2, y: BREITE / 2, h: 0, vx: 0, vy: 0, vh: 0, drall: 0 }); this.standard = stelleAuf('anstoss', this.ball, von, this.leute, false); const v = von.team ? -1 : 1, orte = this.standard.plaetze; orte.set(von, { x: LAENGE / 2 - v * 0.55, y: BREITE / 2 });
    for (const [f, o] of orte) { f.x = o.x; f.y = o.y; f.vx = f.vy = 0; f.blick = f.team ? Math.PI : 0; f.ziel = { ...o }; } this.schneide(); this.ordneNeu();
  }
  /** Ab hier zeigt die Ansicht ein neues Bild. */
  private schneide() { if (!this.stumm && this.s.schnitte.at(-1) !== this.s.bilder) this.s.schnitte.push(this.s.bilder); }
  /** Rechnet weiter, ohne aufzuzeichnen, zum Beispiel während alle zur Ecke traben. */
  private still(sek: number) { const vor = this.stumm; this.schneide(); this.stumm = true; this.laufe(sek); this.stumm = vor; }
  private laufe(sek: number) { for (let i = Math.round(sek * HZ); i > 0; i--) this.tick(); }
  private get t() { return this.s.bilder / HZ; }
  private tat(x: Tat) { if (!this.stumm) this.s.taten.push(x); }
  private text(text: string, sek: number, v = false) { if (!this.stumm) this.s.texte.push({ t: this.t, bis: this.t + sek, text, var: v }); }

  // ------------------------------------------------------------------ Ein Augenblick
  private ordneNeu() {
    // Auf einen neuen Ball oder einen Ballverlust reagiert nicht jeder sofort: Wer Situationen schlecht liest, läuft noch kurz seinen alten Weg.
    const frisch = Math.min(this.uhr - this.wegSeit, this.seitWechsel), alt = frisch < 0.7 && !this.standard ? this.leute.map(f => ({ f, ziel: f.ziel, eile: f.eile })) : []; ordne(this);
    for (const { f, ziel, eile } of alt) if (f !== this.am && f !== this.an && f.lauf?.art !== 'auftrag' && f.m.pos !== 'TW' && frisch < 0.1 + (1 - f.m.koennen.antizipation) * 0.55) { f.ziel = ziel; f.eile = eile; }
    const q = this.standard; if (q) for (const f of this.leute) { const o = q.plaetze.get(f); if (o) { f.ziel = { x: o.x, y: o.y }; f.eile = grenze(weit(f, o) / 9, 0.25, 0.9); f.schau = this.ball; f.lauf = null; } haltAbstand(q, f); }
    if (this.jubel) for (const f of this.leute) { const { held, ecke } = this.jubel; if (f === held) { f.ziel = ecke; f.eile = 0.72; f.schau = null; } else if (f.team === held.team && f.m.pos !== 'TW') { const w = f.m.y * 6.3 + f.m.x * 3; f.ziel = { x: held.x + Math.cos(w) * 1.5, y: held.y + Math.sin(w) * 1.5 }; f.eile = 0.75; f.schau = held; } else { f.eile = 0.2; f.schau = null; } }
    else if (this.tot) for (const f of this.leute) f.eile = Math.min(f.eile, 0.3);
    for (const f of this.leute) if (f.geht) { f.ziel = { x: f.x, y: -2.5 }; f.eile = 0.5; f.schau = null; f.lauf = null; }
    for (const f of this.leute) if (f.lauf && f.lauf.art !== 'auftrag' && !this.stumm) { const l = f.lauf as typeof f.lauf & { gezaehlt?: true }; if (!l.gezaehlt) { l.gezaehlt = true; this.zaehler.laeufe[l.art] = (this.zaehler.laeufe[l.art] ?? 0) + 1; } }
  }
  private tick() {
    this.uhr += DT; this.seitWechsel += DT; if (this.takt++ % 6 === 0) this.ordneNeu(); const b = this.ball;
    if (this.an && this.weg) this.entgegen(this.an);
    for (const f of this.leute) bewege(f, DT, this.uhr); this.leute = this.leute.filter(f => !f.geht || f.y > -2);
    kontakte(this.leute, DT, (a, q) => a === this.am || q === this.am || !!this.standard, (a, q, w) => this.stoss(a, q, w)); this.parade();
    if (this.hand) { const f = this.hand, einwurf = this.standard?.art === 'einwurf'; if (!this.gehalten) { this.gehalten = true; this.lege(f.x, f.y, einwurf ? 2 : 1.05); } Object.assign(b, { x: f.x + Math.cos(f.blick) * (einwurf ? 0.1 : 0.35), y: f.y + Math.sin(f.blick) * (einwurf ? 0.1 : 0.35), h: einwurf ? 2 : 1.05, vx: f.vx, vy: f.vy, vh: 0, drall: 0 }); }
    else this.gehalten = false; if (!this.hand) for (let i = 0; i < 2; i++) { const vx = b.x, vy = b.y; ballschritt(b, DT / 2); this.tor(vx, vy); }
    // Am Fuß bleibt der Ball vor der Torlinie.
    if (this.am && !this.hand && !this.standard && !this.rand && b.h < 0.4) { if (b.x < 1 && b.vx < 0 || b.x > LAENGE - 1 && b.vx > 0) b.vx = 0; }
    // Ein Zuspiel, das knapp ins Aus rollen würde, verhungert kurz vor der Linie: Der Kern hat festgelegt, dass es ankommt.
    if (this.an && !this.am && !this.rand && b.h < 0.4 && (b.x < 1 || b.x > LAENGE - 1 || b.y < 1 || b.y > BREITE - 1)) { b.vx *= 0.82; b.vy *= 0.82; }
    const g = this.gleit, rest = Math.hypot(g.x, g.y, g.h), ab = rest > 0.02 ? Math.max(0, 1 - Math.max(0.14, 0.35 / rest)) : 0; g.x *= ab; g.y *= ab; g.h *= ab; if (this.stumm) return; const s = this.s; s.ball.push(b.x + g.x, b.y + g.y, Math.max(0, b.h + g.h));
    for (const f of this.leute) {
      let p = s.spuren.get(f.id); if (!p) s.spuren.set(f.id, p = { team: f.team, werte: [], ab: s.bilder }); while (p.werte.length < (s.bilder - p.ab) * WERTE) p.werte.push(NaN);
      const v = laenge(f.vx, f.vy), c = Math.cos(f.blick), q = Math.sin(f.blick); p.werte.push(f.x, f.y, f.blick, v, v > 0.4 ? winkel(Math.atan2(f.vy, f.vx) - f.blick) : 0, f.ax * c + f.ay * q, -f.ax * q + f.ay * c, f.stellt ? 1 : 0);
    }
    // Messwert: Ein Gegner lässt einen laufenden Ball an sich vorbei, den er haben könnte.
    if (this.an && b.h < 1.2 && !this.rand) for (const g of this.leute) if (g.team !== this.an.team && g !== this.an && weit(g, b) < 0.5) { this.zaehler.durch++; break; }
    s.bilder++; this.beobachter?.(this);
  }
  /** Netz, Pfosten und Latte halten den Ball auf. */
  private tor(vx: number, vy: number) {
    const b = this.ball, rechts = b.x > LAENGE / 2, tief = rechts ? b.x - LAENGE : -b.x, vor = rechts ? vx - LAENGE : -vx; if (tief <= 0) return; const quer = Math.abs(b.y - BREITE / 2), r = TORBREITE / 2;
    if (vor > 0 && Math.abs(vy - BREITE / 2) < r && quer >= r - 0.05 && tief < 2 && b.h < TORHOEHE) { b.vy *= -0.1; b.y = BREITE / 2 + Math.sign(b.y - BREITE / 2) * (r - 0.1); b.vx *= 0.5; }
    if (quer < r && b.h < TORHOEHE + 0.1 && tief > 1.75 && vor <= 1.751) { b.x = rechts ? LAENGE + 1.75 : -1.75; b.vx *= -0.07; b.vy *= 0.25; b.drall = 0; }
  }
  private stoss(a: Laeufer, q: Laeufer, wucht: number) {
    this.zaehler.rempler++; const schwach = a.m.koennen.kraft + (a === this.am ? 0.1 : 0) < q.m.koennen.kraft ? a : q, f = schwach, g = f === a ? q : a; if (this.uhr < f.gebunden) return; f.gebunden = this.uhr + grenze(wucht * 0.035, 0.1, 0.3); const w = Math.atan2(g.y - f.y, g.x - f.x) - f.blick; this.tat({ t: this.t, art: 'rempler', id: f.id, seite: Math.sin(w) >= 0 ? 1 : -1, wucht: grenze((wucht - 2) / 5, 0.2, 1) });
  }
  /** Ab dem Absprung bestimmt die Parade den Weg des Torwarts, danach bleibt er kurz liegen. */
  private parade() {
    const p = this.bewacht; if (!p || this.uhr < p.von) return; const f = p.keeper; if (!p.los) { p.los = true; p.start = { x: f.x, y: f.y }; } const u = Math.min(1, (this.uhr - p.von) / Math.max(0.05, p.bis - p.von)), e = u * (1.6 - 0.6 * u); f.x = p.start.x + (p.ziel.x - p.start.x) * e; f.y = p.start.y + (p.ziel.y - p.start.y) * e; f.vx = f.vy = f.ax = f.ay = 0; f.blick = winkel(f.blick + winkel(p.blick - f.blick) * 0.25); f.ziel = { x: f.x, y: f.y }; if (this.uhr > p.ende) this.bewacht = null;
  }

  // ------------------------------------------------------------------ Am Ball
  /** Kleiner Rest zwischen gezeigtem und gerechnetem Ball, wenn ihn jemand aufnimmt. Er verschwindet in wenigen Bildern, damit nichts springt. */
  private gleit = { x: 0, y: 0, h: 0 };
  private lege(x: number, y: number, h = 0) { const b = this.ball, g = this.gleit; if (!this.stumm) { g.x += b.x - x; g.y += b.y - y; g.h += b.h - h; } b.x = x; b.y = y; b.h = h; }
  private geschossen(von: Laeufer, art: 'schuss' | 'pass' | 'kopfball' | 'einwurf', fuss: 'innen' | 'aussen' | 'spann', wucht: number) { this.tat({ t: this.t, art, id: von.id, wucht, fuss }); this.am = null; this.hand = null; this.standard = null; this.tot = false; this.wegSeit = this.uhr; this.weg = bahn(this.ball, 5); this.naechsteBeruehrung = this.uhr + 0.3; von.lauf = null; von.durch = 0; }
  /** Der Empfänger läuft dorthin, wo er den Ball zuerst erreicht. */
  private entgegen(f: Laeufer) {
    const w = this.weg!, t0 = this.uhr - this.wegSeit; let ziel: Ort | null = null, luft = 0; if (this.takt % 3 && f.lauf?.art === 'auftrag') return;
    for (let i = Math.max(0, Math.floor(t0 / 0.1)); i < w.length / 3; i++) { const h = w[i * 3 + 2], o = { x: w[i * 3], y: w[i * 3 + 1] }; if (h > 1.5 || o.x < 0.3 || o.x > LAENGE - 0.3 || o.y < 0.3 || o.y > BREITE - 0.3) continue; const r = (i + 1) * 0.1 - t0 - laufzeit(f, o.x, o.y, 0.35) * 1.06; if (r >= 0.1) { ziel = o; luft = r; break; } }
    ziel ??= { x: grenze(this.ball.x + this.ball.vx * 0.4, 0.3, LAENGE - 0.3), y: grenze(this.ball.y + this.ball.vy * 0.4, 0.3, BREITE - 0.3) }; f.ziel = ziel; f.eile = 1; f.schau = this.ball; f.durch = weit(f, ziel) > 4 ? 2 : luft ? 0.6 : 3; f.lauf = { art: 'auftrag', ort: ziel, bis: this.uhr + 9 };
  }
  private anBall(f: Laeufer, hoehe = 1.7) { const d = weit(f, this.ball), b = this.ball; return b.h < hoehe && (d < 0.6 || d < 1.15 && (b.x - f.x) * (b.vx - f.vx) + (b.y - f.y) * (b.vy - f.vy) > 0); }
  /** Erster Kontakt: Technik, Tempo und Höhe des Balls und der Gegner im Nacken entscheiden, wie weit er vom Fuß springt. */
  private nimmAn(f: Laeufer) {
    const b = this.ball, v = laenge(b.vx, b.vy), d = druckabstand(f, this.leute), k = f.m.koennen, schwer = grenze((v - 6) / 18, 0, 1) * 0.55 + (b.h > 0.5 ? 0.35 : 0) + (d < 2.5 ? 0.3 * (1 - k.ruhe) : 0), fehler = Math.max(0, schwer * (1.15 - k.technik)) * (0.5 + this.z.next());
    this.tat({ t: this.t, art: 'annahme', id: f.id, hoch: b.h }); if (this.besitz !== f.team) { this.besitz = f.team; this.seitWechsel = 0; for (const q of this.leute) { q.lauf = null; q.tausch = null; } } f.lauf = null; f.durch = 0; this.am = f; this.an = null; this.weg = null; this.takt = 0;
    if (f.m.pos === 'TW' && b.h > 0.6) { this.hand = f; return; }
    // Mit dem ersten Kontakt geht der Ball weg vom nächsten Gegner.
    const g = this.gegner(f).reduce((a, q) => weit(q, f) < weit(a, f) ? q : a), vorn = f.team ? Math.PI : 0, los = weit(g, f) < 5 ? Math.atan2(f.y - g.y, f.x - g.x) : vorn, w = vorn + winkel(los - vorn) * 0.7, sprung = Math.min(0.5 + fehler * 3.4, Math.max(0.5, d * 0.7)); b.drall = 0; b.vh = b.h > 0.5 ? -0.5 : 0; b.vx = f.vx * 0.55 + Math.cos(w) * sprung * 1.5; b.vy = f.vy * 0.55 + Math.sin(w) * sprung * 1.5; this.naechsteBeruehrung = this.uhr + 0.3 + fehler * 0.35;
  }
  /** Ball führen: Der Ball wird in Abständen angetippt und rollt dazwischen frei, der Spieler läuft ihm nach. Ohne Ziel bleibt er am Fuß. */
  private fuehre(f: Laeufer, ziel: Ort | null, eile: number, eng = false) {
    const b = this.ball, d = weit(f, b); f.durch = 0; f.stellt = false; if (this.hand === f) { f.ziel = ziel ?? { x: f.x, y: f.y }; f.eile = 0.4; f.schau = null; return; }
    if (!ziel || weit(f, ziel) < 0.9) {
      const g = this.gegner(f).reduce((a, q) => weit(q, f) < weit(a, f) ? q : a), nah = weit(g, f), vorn = { x: f.x + (f.team ? -10 : 10), y: f.y + (BREITE / 2 - f.y) * 0.15 }; if (d < 0.8 && laenge(b.vx, b.vy) > 0.5) { b.vx = f.vx * 0.6; b.vy = f.vy * 0.6; }
      // Abschirmen: Körper zwischen Gegner und Ball
      const weg = nah < 2.2 ? { x: f.x + (f.x - g.x) / nah * 3, y: f.y + (f.y - g.y) / nah * 3 } : vorn, w = Math.atan2(weg.y - f.y, weg.x - f.x); f.schau = weg; f.ziel = { x: b.x - Math.cos(w) * 0.4, y: b.y - Math.sin(w) * 0.4 }; f.eile = d > 1.2 ? 0.8 : 0.3; return;
    }
    let dx = (ziel.x - f.x), dy = (ziel.y - f.y); const n = laenge(dx, dy) || 1; dx /= n; dy /= n;
    if (!eng) for (const g of this.gegner(f)) { const e = weit(g, f); if (e < 4.5 && (g.x - f.x) * dx + (g.y - f.y) * dy > 0) { const s = (g.x - f.x) * dy - (g.y - f.y) * dx >= 0 ? 1 : -1, k = (4.5 - e) / 4.5 * 1.1; dx += -dy * s * k * -1; dy += dx * s * k * -1; } }
    const l = laenge(dx, dy) || 1; dx /= l; dy /= l; const v = laenge(f.vx, f.vy), voll = fuehrtempo(f) * eile, k = f.m.koennen.dribbling;
    if (d < 0.95 && b.h < 0.45 && this.uhr >= this.naechsteBeruehrung) { const kehre = Math.max(0, f.vx * dx + f.vy * dy), tempo = Math.min(voll, kehre + 2.2), takt = 0.3 + (1 - k) * 0.16 + (eile > 0.85 && !eng ? 0.16 : 0); b.h = b.vh = b.drall = 0; b.vx = dx * (tempo * 1.06 + 0.9); b.vy = dy * (tempo * 1.06 + 0.9); this.naechsteBeruehrung = this.uhr + takt; }
    f.ziel = { x: b.x + b.vx * 0.22 - dx * 0.15, y: b.y + b.vy * 0.22 - dy * 0.15 }; f.eile = d > 1.6 ? 1 : voll / hoechsttempo(f.m) * (d > 1 ? 1.15 : 1); f.durch = Math.min(voll, v + 2); f.schau = { x: f.x + dx * 6, y: f.y + dy * 6 };
  }
  /** Finte vor einem Gegner. Gute Dribbler zeigen mehr und schwerere. */
  private finte(f: Laeufer, duell: boolean) {
    const m = f.m.trick, k = m * (0.65 + 0.55 * this.z.next()), typ: Trick = k > 0.82 ? 'roulette' : k > 0.42 ? 'uebersteiger' : k > 0.28 ? 'zieher' : 'taeuschung', dauer = typ === 'uebersteiger' ? 0.5 * (m > 0.75 ? 2 : 1) : typ === 'roulette' ? 0.85 : 0.6; if (!duell && !this.z.chance(m * 0.6)) { this.naechsteFinte = this.uhr + 1.2; return 0; }
    this.tat({ t: this.t, art: 'trick', id: f.id, typ, bis: this.t + dauer }); this.naechsteFinte = this.uhr + dauer + (m > 0.7 ? 1.6 : 4); return dauer;
  }
  /** Lücke suchen, in die man andribbeln kann: weg vom Druck, möglichst nach vorn */
  private freierWeg(f: Laeufer): { ort: Ort; platz: number } {
    const vorn = f.team ? Math.PI : 0, g = this.gegner(f); let best = { ort: { x: f.x, y: f.y }, platz: 0 }, gut = -99; for (let i = -4; i <= 4; i++) { const w = vorn + i * 0.5, o = { x: f.x + Math.cos(w) * 6, y: f.y + Math.sin(w) * 6 }; if (o.x < 3 || o.x > LAENGE - 3 || o.y < 3 || o.y > BREITE - 3) continue; let p = 9; for (const q of g) p = Math.min(p, weit(q, o), zurStrecke(q, f, o)[0] + 1.5); const n = Math.min(p, 7) - Math.abs(i) * 0.55; if (n > gut) { gut = n; best = { ort: o, platz: p }; } } return best;
  }

  // ------------------------------------------------------------------ Regie: aus Spielzügen werden Szenen
  /** Wartet, bis `fertig` wahr ist. Der Rückgabewert sagt, ob es rechtzeitig geklappt hat. */
  private bis(fertig: () => boolean, hoechstens: number, dabei?: () => void) { for (let i = Math.round(hoechstens * HZ); i > 0; i--) { if (fertig()) return true; dabei?.(); this.tick(); } return fertig(); }

  private zuege(b: Spielbild) {
    const zug = b.zug.map(q => ({ ...q })); this.vorlaufen(zug, 0);
    for (let i = 0; i < zug.length; i++) {
      const q = zug[i], von = this.wer(q.von), ort = feld(q.x, q.y); if (!von && q.art !== 'var') continue; this.vorlaufen(zug, i);
      if (RUHE.has(q.art)) { if (von) this.ruhe(q.art as Ruhe, ort, von); continue; }
      if (q.art === 'gelb' || q.art === 'rot') { this.pfiff(); this.text(q.text ?? (q.art === 'gelb' ? 'Gelbe Karte' : 'Rote Karte'), 2.8); this.tat({ t: this.t, art: q.art, id: q.von, bis: this.t + 2.8 }); this.s.sichtbar = this.t + 0.8; von!.ziel = { x: von!.x, y: von!.y }; this.laufe(2.9); continue; }
      if (q.art === 'abseits') { this.pfiff(); this.s.sichtbar = this.t; if (!q.text) this.s.linie = { t: this.t, bis: this.t + 2.4, x: this.rand ? ort.x : von!.team ? LAENGE - this.abseitsX : this.abseitsX }; this.text(q.text ?? 'Abseits', 2.4); this.laufe(2.6); continue; }
      if (q.art === 'behandlung') { this.pfiff(); this.text(q.text ?? 'Verletzung', 4); const l = [q.von, q.gegner].map(x => this.wer(x)).filter(Boolean) as Laeufer[]; for (const f of l) { f.gebunden = this.uhr + 4.3; this.tat({ t: this.t, art: 'liegt', id: f.id, bis: this.t + 4 }); } this.laufe(4.4); continue; }
      if (q.art === 'var') { this.tot = true; this.text(`VAR prüft: ${q.grund}`, 3, true); this.laufe(3); this.s.sichtbar = this.t; this.text(q.text ?? '', 2.2, true); this.laufe(2.2); continue; }
      if (q.art === 'klaerung') { this.klaere(von!, q, ort, zug[i - 1]?.art === 'flanke' || zug[i - 1]?.art === 'lang'); continue; }
      if (q.art === 'schuss' || q.art === 'kopfball') { this.schiesse(von!, q, zug[i + 1], b); continue; }
      if (!this.hole(von!)) continue;
      if (q.art === 'foul') this.foul(von!, this.wer(q.gegner), ort, !!q.graetsche); else if (q.art === 'dribbling') this.dribbling(von!, this.wer(q.gegner), ort, q); else this.pass(von!, zug, i, ort);
    }
  }
  /** Wer in den nächsten Zügen angespielt wird, macht sich schon auf den Weg, statt erst beim Pass loszulaufen. */
  private vorlaufen(zug: Zug[], i: number) {
    for (const q of zug.slice(i, i + 3)) { if (q.kurz || !['pass', 'steil', 'flanke', 'lang'].includes(q.art) || q.aus) continue; const f = this.wer(q.ok ? q.an : q.an ?? q.gegner); if (!f || f === this.am || f === this.an || f.lauf?.art === 'auftrag' || f.m.pos === 'TW') continue; let o = feld(q.x, q.y); const steil = q.art === 'steil' || q.ok && q.x === undefined; if (steil) { const v = f.team ? -1 : 1; o = { x: o.x - v * 9, y: o.y }; } f.lauf = { art: 'auftrag', ort: this.freiBei(f, o, q.art === 'flanke' ? 1.5 : 5), bis: this.uhr + 12, wartet: q.art !== 'pass' || q.ok }; }
  }
  /** Freie Stelle in der Nähe eines Orts */
  private freiBei(f: Laeufer, o: Ort, r: number): Ort { let best = o, gut = -99; const g = this.gegner(f); for (let i = 0; i < 9; i++) { const c = i ? { x: grenze(o.x + Math.cos(i * 0.785) * r, 2, LAENGE - 2), y: grenze(o.y + Math.sin(i * 0.785) * r, 2, BREITE - 2) } : o; let p = 7; for (const q of g) p = Math.min(p, weit(q, c)); const n = p - weit(c, f) * 0.06 - (i ? r * 0.15 : 0); if (n > gut) { gut = n; best = c; } } return best; }
  /** Bringt den Ball zu `von`, falls er ihn noch nicht hat: freien Ball holen oder vom Mitspieler bekommen. */
  private hole(von: Laeufer): boolean {
    if (this.am === von) return true; if (this.am && this.am.team === von.team && !this.standard) { for (let n = 0; n < 3 && weit(this.am, von) > 36; n++) if (!this.umweg(this.am, von, von)) break; if ((this.am as Laeufer) === von) return true; this.spiele1(this.am, von, planePass(this, this.am, von)); }
    else if (this.standard) { this.standard.von = von; this.am = von; von.x = this.ball.x - (von.team ? -0.6 : 0.6); von.y = this.ball.y; return true; }
    this.am = null; this.an = von; if (!this.weg) { this.weg = bahn(this.ball, 5); this.wegSeit = this.uhr; } const ok = this.bis(() => this.anBall(von), 10); this.nimmAn(von); if (!ok) { this.zaehler.notfall++; this.lege(von.x + (von.team ? -0.5 : 0.5), von.y); } return true;
  }
  /** Tritt den Ball wie geplant, mit der Streuung, die Technik, Druck und Körperstellung mit sich bringen. */
  private spiele1(von: Laeufer, an: Laeufer, p: Passplan, art: 'pass' | 'kopfball' | 'einwurf' = 'pass', hoehe = 0.1) {
    const b = this.ball, k = von.m.koennen, d = weit(b, p.ort), druck = druckabstand(von, this.leute), dreh = Math.abs(winkel(Math.atan2(p.ort.y - b.y, p.ort.x - b.x) - von.blick)), streu = (0.008 + (1 - k.pass) * 0.075 + (druck < 2 ? (1 - k.ruhe) * 0.04 : 0) + (dreh > 1.2 ? 0.025 : 0)) * d, q = { x: grenze(p.ort.x + this.z.normal() * streu, 1, LAENGE - 1), y: grenze(p.ort.y + this.z.normal() * streu, 1, BREITE - 1) };
    if (art === 'einwurf') { b.h = 2; Object.assign(b, flugball(b, q, 0.4, 0.45 + d / 22)); } else if (p.art === 'flach') { const w = Math.atan2(q.y - b.y, q.x - b.x), v = p.tempo * (1 + this.z.normal() * 0.05 * (1.2 - k.pass)); b.h = b.vh = 0; b.drall = 0; b.vx = Math.cos(w) * v; b.vy = Math.sin(w) * v; } else Object.assign(b, flugball(b, q, hoehe, p.zeit, p.art === 'lang' ? (this.z.next() - 0.5) * 0.22 : 0));
    this.zaehler.streuung[von.team] += weit(q, p.ort) / d; this.zaehler.zuspiele[von.team]++; this.an = an; this.zaehler[p.art]++; this.zaehler.paesse++; this.zaehler.sicher += p.sicher; this.geschossen(von, art, p.art !== 'flach' && p.art !== 'chip' ? 'spann' : von.m.kombi > 0.68 && this.z.chance(0.25) ? 'aussen' : 'innen', grenze(d / 30, 0.45, 1)); if (an.lauf) an.lauf.wartet = false; this.entgegen(an);
  }

  private pass(von: Laeufer, zug: Zug[], i: number, ort: Ort) {
    const q = zug[i], folgt = zug[i + 1], v = this.vorgaben[von.team], k = von.m.koennen, kopf = q.art === 'flanke' && folgt?.art === 'kopfball' && folgt.von === q.an, kette = !!q.kurz && !!folgt?.kurz && folgt.art === 'pass' && !this.standard; let an = this.wer(q.an), ruhend = this.standard;
    // Geflankt wird erst, wenn die Mannschaft weit genug vorn ist.
    if (q.art === 'flanke') for (let n = 0; n < 3 && (von.team ? LAENGE - this.ball.x : this.ball.x) < 66; n++) { const u = this.umweg(von, an ?? von, { x: von.team ? 23 : LAENGE - 23, y: this.ball.y < BREITE / 2 ? 9 : BREITE - 9 }); if (!u) break; von = u; ruhend = null; }
    if (q.aus) return this.insAus(von, ort); if (!q.ok && q.gegner) return this.fehlpass(von, an, this.wer(q.gegner) ?? this.gegner(von).reduce((a, c) => weit(c, ort) < weit(a, ort) ? c : a), q, ort, folgt); if (!an) return;
    if (ruhend) return this.fuehreAus(von, an, q, ort, ruhend, kopf, folgt);
    if (q.art === 'flanke') return this.flanke(von, an, ort, kopf, folgt);
    // Steht der Empfänger zu weit weg, geht es über eine Zwischenstation, statt den Ball blind über das halbe Feld zu schlagen.
    for (let n = 0; n < 3 && q.art !== 'lang' && weit(this.ball, q.kurz ? an : ort) > 38; n++) { const u = this.umweg(von, an, q.kurz ? an : ort); if (!u) break; von = u; }
    // Überlegen, den Ball bewegen und abspielen, sobald der Pass sicher genug ist. Mit der Zeit steigt die Bereitschaft zum Risiko.
    const beginn = this.uhr, ziel = q.kurz ? undefined : ort, steil = q.art === 'steil', ruhig = (von.m.pos === 'TW' ? 0.5 : 0.22) + Math.max(0, -v.tempo) * 0.55 + (v.tempo > 0 ? 0 : 0.15) + this.z.next() * 0.4 * (1 - v.tempo * 0.4); let plan: Passplan | null = null, denkt = 0, lauf: Ort | null = null, mutig = 0;
    if (!q.kurz && an.lauf?.art !== 'auftrag') an.lauf = { art: 'auftrag', ort: steil ? { x: ort.x - (an.team ? -9 : 9), y: ort.y } : this.freiBei(an, ort, 5), bis: this.uhr + 9, wartet: true };
    const los = () => plan !== null && this.am === von && weit(von, this.ball) < 1.05;
    this.bis(los, 7, () => {
      const wartet = this.uhr - beginn, druck = druckabstand(von, this.leute); this.fuehre(von, lauf, druck < 3 ? 0.8 : 0.5);
      if (druck < 2.6 && this.uhr > this.naechsteFinte && lauf) this.finte(von, false); if (this.uhr < denkt) return; denkt = this.uhr + 0.12 + (1 - k.entscheidung) * 0.1;
      const eilig = druck < 2.4 ? 0.55 * (0.6 + 0.4 * k.ruhe) : 1, soll = Math.max(0, 0.76 - v.risiko * 0.08 - mutig - Math.max(0, wartet - 0.6) * 0.3);
      if (kette && wartet > ruhig * eilig) { const w = bestePass(this, von, druck, an!.id, folgt!.an); if (w && w.plan.sicher > soll) { if (w.plan.an !== an) { this.zaehler.selbst++; an = w.plan.an; folgt!.von = an.id; } plan = w.plan; return; } }
      else { const p = planePass(this, von, an!, { ziel, steil, lang: q.art === 'lang' }), nahe = !ziel || weit(p.ort, ziel) < 13 || wartet > 3.2; if (p.sicher > soll && nahe && (wartet > ruhig * eilig || steil && p.sicher > 0.85)) { plan = p; return; } }
      // Noch kein Weg frei: in den Raum dribbeln, den Ball halten oder abschirmen.
      const w = this.freierWeg(von); lauf = von.m.pos === 'TW' ? null : druck < 2 && w.platz < 2 ? null : druck > 7 && v.tempo < 0 ? null : w.ort; if (druck < 1.8) mutig += 0.05;
    });
    if (!plan) { this.zaehler.warten++; plan = planePass(this, von, an, { ziel }); if (plan.sicher < 0.35 && weit(von, plan.ort) > 9) plan = { ...plan, art: 'chip', zeit: 0.65 + weit(von, plan.ort) / 28 }; if (weit(von, this.ball) > 1.2) this.lege(von.x + Math.cos(von.blick) * 0.5, von.y + Math.sin(von.blick) * 0.5); }
    this.drehe(von, plan.ort); const jetzt = kette || q.kurz ? planePass(this, von, an) : planePass(this, von, an, { ziel, steil, lang: q.art === 'lang' }); if (jetzt.sicher > plan.sicher - 0.1) plan = jetzt; if (steil) this.abseitsX = abseitslinie(this, von.team); this.spiele1(von, an, plan); this.empfange(an, zug, i);
  }
  /** Kurzer Pass zu einem Mitspieler, der dem eigentlichen Ziel näher ist */
  private umweg(von: Laeufer, an: Laeufer, ort: Ort): Laeufer | null {
    let p: Passplan | null = null; const d0 = weit(this.ball, ort), b0 = this.uhr, ruht = !!this.standard; this.bis(() => !!p && weit(von, this.ball) < 1.05, 2.5, () => {
      if (ruht) { von.ziel = { x: this.ball.x, y: this.ball.y }; von.eile = 0.5; } else this.fuehre(von, this.freierWeg(von).ort, 0.8); if (this.takt % 4 || this.uhr - b0 < 0.35) return; let gut = -9; for (const f of this.leute) { if (f.team !== von.team || f === von || f === an || f.geht || f.m.pos === 'TW') continue; const e = weit(f, ort), d = weit(f, this.ball); if (e > d0 - 5 || d > 32 || d < 5) continue; const q = planePass(this, von, f), n = q.sicher * 1.5 - Math.abs(e - d0 / 2) * 0.02; if (q.sicher > 0.75 - (this.uhr - b0) * 0.2 && n > gut) { gut = n; p = q; } }
    }); const q = p as Passplan | null; if (!q) return null; this.drehe(von, q.ort); this.spiele1(von, q.an, q); this.bis(() => this.anBall(q.an), 10); this.nimmAn(q.an); this.zaehler.umweg++; return q.an;
  }
  private abseitsX = 0;
  /** Ausholen und den Körper zum Ziel drehen */
  private drehe(f: Laeufer, ort: Ort) { const w = Math.atan2(ort.y - f.y, ort.x - f.x); this.bis(() => Math.abs(winkel(w - f.blick)) < 1.15 && weit(f, this.ball) < 1.05 || this.am !== f, 0.45, () => { const b = this.ball; f.schau = ort; f.ziel = { x: b.x + b.vx * 0.15 - Math.cos(w) * 0.35, y: b.y + b.vy * 0.15 - Math.sin(w) * 0.35 }; f.eile = 0.5; if (weit(f, b) < 0.8) { b.vx *= 0.93; b.vy *= 0.93; } }); }
  /** Wartet auf die Ankunft. Ist der nächste Pass offen, spielt ein guter Techniker direkt weiter. */
  private empfange(an: Laeufer, zug: Zug[], i: number): void {
    const da = this.bis(() => this.anBall(an), 10), folgt = zug[i + 1], n = folgt && this.wer(folgt.an); if (!da) { this.zaehler.notfall++; this.lege(an.x + 0.4, an.y); }
    if (da && folgt?.kurz && folgt.ok && n && n !== an && folgt.von === an.id && this.ball.h < 0.5 && an.m.pos !== 'TW') { const k = an.m.koennen, v = this.vorgaben[an.team], d = druckabstand(an, this.leute), p = planePass(this, an, n); if (p.sicher > 0.82 && p.art === 'flach' && this.z.chance(grenze(k.technik * 0.55 + v.tempo * 0.15 + (d < 3 ? 0.2 : 0) - 0.12, 0.02, 0.8))) { this.zaehler.direkt++; this.am = an; this.besitz = an.team; this.spiele1(an, n, p); zug.splice(i + 1, 1); return this.empfange(n, zug, i); } }
    if (folgt?.art === 'schuss' && folgt.von === an.id && da && zug[i].art !== 'dribbling' && this.z.chance(0.35 + an.m.koennen.technik * 0.3)) { this.am = an; this.an = null; this.direkt = true; return; }
    this.nimmAn(an);
  }
  private direkt = false;

  private flanke(von: Laeufer, an: Laeufer, ort: Ort, kopf: boolean, folgt?: Zug) {
    const v = von.team ? -1 : 1, seite = this.ball.y < BREITE / 2 ? -1 : 1, x0 = von.team ? LAENGE - this.ball.x : this.ball.x, aussen = Math.abs(this.ball.y - BREITE / 2) > 15, ecke = { x: grenze(this.ball.x + v * (x0 < 88 ? 9 : 1.5), 4, LAENGE - 4), y: aussen ? BREITE / 2 + seite * grenze(Math.abs(this.ball.y - BREITE / 2), 18, 29) : this.ball.y }; an.lauf = { art: 'auftrag', ort: { x: ort.x - v * 7, y: ort.y + (ort.y - BREITE / 2) * 0.2 }, bis: this.uhr + 9 };
    this.bis(() => weit(von, ecke) < 2 && weit(von, this.ball) < 1 && laufzeit(an, ort.x, ort.y) < 1.9, 3.6, () => this.fuehre(von, ecke, 0.95)); this.drehe(von, ort); const s = (1 - von.m.koennen.flanke) * 2.2; ort = { x: grenze(ort.x + this.z.normal() * s, 2, LAENGE - 2), y: grenze(ort.y + this.z.normal() * s, 4, BREITE - 4) };
    const d = weit(this.ball, ort), zeit = Math.max(flugdauer(d), laufzeit(an, ort.x, ort.y, 0.3) * 0.96); Object.assign(this.ball, flugball(this.ball, ort, kopf ? 2.15 : 0.35, grenze(zeit, 0.7, 2.6), -seite * v * 0.16)); this.an = null; this.zaehler.lang++; this.zaehler.paesse++; this.geschossen(von, 'pass', 'spann', 1); this.anlaufen(an, ort, grenze(zeit, 0.7, 2.6), kopf, folgt);
  }
  /** Der Angespielte kommt zugleich mit dem Ball an. Köpft oder schießt er sofort, geht es ohne Annahme weiter. */
  private anlaufen(an: Laeufer, ort: Ort, zeit: number, kopf: boolean, folgt?: Zug) {
    const ende = this.uhr + zeit, sofort = folgt && (folgt.art === 'kopfball' || folgt.art === 'schuss') && folgt.von === an.id; this.besitz = an.team;
    this.bis(() => this.uhr >= ende - DT, zeit + 0.1, () => { const r = ende - this.uhr, d = weit(an, ort); an.lauf = { art: 'auftrag', ort, bis: ende + 1 }; an.ziel = { ...ort }; an.eile = grenze(d / Math.max(0.15, r) / hoechsttempo(an.m) * 1.1, 0.25, 1); an.schau = this.ball; an.durch = 2.5; });
    if (sofort) { this.am = an; this.direkt = true; an.lauf = null; if (!kopf) this.ball.h = Math.min(this.ball.h, 0.5); return; } this.an = an; this.weg = bahn(this.ball, 4); this.wegSeit = this.uhr; this.bis(() => this.anBall(an, 2.2), 3); this.nimmAn(an);
  }
  /** Der Pass kommt nicht an: Ein Gegner liest ihn und läuft hinein, oder der Ball gerät zu ungenau. */
  private fehlpass(von: Laeufer, an: Laeufer | null, g: Laeufer, q: Zug, ort: Ort, folgt?: Zug) {
    const hoch = q.art === 'flanke' || q.art === 'lang', steht = !!this.standard, gewollt = an && !hoch ? an : ort; if (steht) this.laufe(0.7);
    else if (q.art === 'flanke') { const v = von.team ? -1 : 1, e = { x: grenze(this.ball.x + v * 6, 4, LAENGE - 4), y: this.ball.y }; this.bis(() => weit(von, e) < 2, 2.2, () => this.fuehre(von, e, 0.9)); }
    else { const b0 = this.uhr, k = von.m.koennen; this.bis(() => this.uhr - b0 > 0.7 + (1 - k.entscheidung) * 0.5 && weit(von, this.ball) < 1, 1.8, () => { this.fuehre(von, this.freierWeg(von).ort, 0.55); g.lauf = { art: 'auftrag', ort: { x: (this.ball.x + gewollt.x) / 2, y: (this.ball.y + gewollt.y) / 2 }, bis: this.uhr + 1 }; }); }
    if (weit(von, this.ball) > 1.3) this.lege(von.x + 0.4, von.y, this.ball.h); this.hand = null;
    if (hoch) {
      const tw = g.m.pos === 'TW', o = tw ? { x: g.team ? LAENGE - 4.5 : 4.5, y: grenze(ort.y, 29, 39) } : q.art === 'flanke' ? ort : { x: (ort.x + g.x) / 2, y: (ort.y + g.y) / 2 }, d = weit(this.ball, o), zeit = Math.max(flugdauer(d), laufzeit(g, o.x, o.y, 0.3)); if (!steht) this.drehe(von, o); Object.assign(this.ball, flugball(this.ball, o, tw ? 2.2 : folgt ? 2.1 : 2, Math.min(3.2, zeit), 0.05)); this.geschossen(von, 'pass', 'spann', 1); this.zaehler.lang++; this.zaehler.paesse++;
      const ende = this.uhr + Math.min(3.2, zeit); this.bis(() => this.uhr >= ende - DT, 3.4, () => { const r = Math.max(0.15, ende - this.uhr); for (const f of [g, an]) if (f) { const neben = f === g ? o : { x: o.x + (f.team ? 0.7 : -0.7), y: o.y + 0.5 }; f.lauf = { art: 'auftrag', ort: neben, bis: ende }; f.ziel = neben; f.eile = grenze(weit(f, neben) / r / hoechsttempo(f.m) * 1.1, 0.2, 1); f.schau = this.ball; f.durch = 1.5; } });
      if (an) { an.lauf = null; if (!tw) this.tat({ t: this.t + 0.02, art: 'kopfball', id: an.id, wucht: 0.5 }); } if (tw) { this.tat({ t: this.t - 0.4, art: 'parade', id: g.id, bis: this.t, seite: 0, hoch: 1, haelt: true }); this.nimmAn(g); this.hand = g; return; }
      if (folgt?.art === 'klaerung') { this.am = null; return; } // köpft gleich weiter
      this.tat({ t: this.t, art: 'kopfball', id: g.id, wucht: 0.7 }); const vg = g.team ? -1 : 1; Object.assign(this.ball, flugball(this.ball, { x: grenze(g.x + vg * 6, 1, LAENGE - 1), y: grenze(g.y + (this.z.next() - 0.5) * 6, 1, BREITE - 1) }, 0.1, 0.75)); this.an = g; this.weg = bahn(this.ball, 4); this.wegSeit = this.uhr; this.bis(() => this.ball.h < 1 && this.anBall(g), 3.5); this.nimmAn(g); return;
    }
    // Die Stelle auf dem Passweg, die der Gegner zuerst erreicht. Dorthin gerät der Ball, etwas zu weich gespielt.
    const ziel = an ? { x: an.x + an.vx * 0.5, y: an.y + an.vy * 0.5 } : ort; let stelle = ziel, schnell = 99; const d = weit(this.ball, ziel); for (let u = 0.4; u <= 1.001; u += 0.1) { const o = { x: this.ball.x + (ziel.x - this.ball.x) * u, y: this.ball.y + (ziel.y - this.ball.y) * u }, t = laufzeit(g, o.x, o.y, 0.4) - u * d / 30; if (t < schnell) { schnell = t; stelle = o; } }
    if (schnell > 1.4) stelle = { x: stelle.x + (g.x - stelle.x) * 0.5, y: stelle.y + (g.y - stelle.y) * 0.5 }; const e = Math.max(2.5, weit(this.ball, stelle)), rest = laufzeit(g, stelle.x, stelle.y, 0.3); let an1 = 9; while (an1 > 1.5 && rollzeit(flachtempo(e, an1), e) < rest) an1 -= 0.5; if (!steht) this.drehe(von, stelle); const v0 = flachtempo(e, an1), w = Math.atan2(stelle.y - this.ball.y, stelle.x - this.ball.x);
    this.ball.h = this.ball.vh = this.ball.drall = 0; this.ball.vx = Math.cos(w) * v0; this.ball.vy = Math.sin(w) * v0; this.zaehler.paesse++; this.zaehler.flach++; this.geschossen(von, 'pass', 'innen', 0.6); this.an = g; if (an) { an.lauf = { art: 'auftrag', ort: ziel, bis: this.uhr + 0.9 }; } this.entgegen(g); if (q.graetsche) this.graetsche(g, 0.35); this.bis(() => this.anBall(g), 5); this.nimmAn(g);
  }
  private graetsche(g: Laeufer, in_ = 0) { const t = this.t + in_; this.tat({ t, art: 'graetsche', id: g.id, bis: t + 1.05 }); g.gebunden = Math.max(g.gebunden, this.uhr + in_ + 0.95); }
  private insAus(von: Laeufer, ort: Ort) {
    if (this.standard) this.laufe(0.6); else { const b0 = this.uhr; this.bis(() => this.uhr - b0 > 0.7, 1.2, () => this.fuehre(von, this.freierWeg(von).ort, 0.5)); } const o = { x: this.ball.x + grenze(ort.x - this.ball.x, -26, 26), y: ort.y < BREITE / 2 ? -1.5 : BREITE + 1.5 }, d = weit(this.ball, o); this.drehe(von, o); if (d > 28) Object.assign(this.ball, flugball(this.ball, o, 0.5, flugdauer(d))); else { const w = Math.atan2(o.y - this.ball.y, o.x - this.ball.x), v = flachtempo(d, 5); this.ball.vx = Math.cos(w) * v; this.ball.vy = Math.sin(w) * v; }
    this.geschossen(von, 'pass', d > 28 ? 'spann' : 'innen', 0.8); this.an = null; this.rand = 1; this.bis(() => this.ball.y < -0.3 || this.ball.y > BREITE + 0.3 || this.ball.x < -0.3 || this.ball.x > LAENGE + 0.3, 4); this.rand = 0; this.tot = true; this.laufe(0.5);
  }
  private klaere(von: Laeufer, q: Zug, ort: Ort, hoch: boolean) {
    if (this.am !== von && !(hoch && weit(von, this.ball) < 2.5)) this.hole(von); const b = this.ball, an = this.wer(q.an), seite = ort.x > LAENGE / 2 ? LAENGE + 3 : -3; this.am = von; this.hand = null; if (weit(von, b) > 1.4) this.lege(von.x + 0.4, von.y, b.h);
    const z = an ? ort : { x: seite, y: ort.y }, d = weit(b, z), zeit = an ? Math.max(0.7 + d / 30, laufzeit(an, z.x, z.y, 0.4)) : 0.5 + d / 24; Object.assign(b, flugball(b, z, an ? 0.2 : 1, Math.min(zeit, 2.8))); this.geschossen(von, hoch ? 'kopfball' : 'pass', 'spann', 0.9); if (an) { this.an = an; this.besitz = an.team; this.entgegen(an); this.bis(() => this.ball.h < 1.3 && this.anBall(an), 5); this.nimmAn(an); } else { this.an = null; this.rand = 1; this.bis(() => b.x < -0.4 || b.x > LAENGE + 0.4, 3); this.rand = 0; this.tot = true; this.laufe(0.5); }
  }

  private dribbling(von: Laeufer, g: Laeufer | null, ort: Ort, q: Zug) {
    const ziel = { x: grenze(ort.x, 2, LAENGE - 2), y: grenze(ort.y, q.aus ? 2 : 4, BREITE - (q.aus ? 2 : 4)) }, beginn = this.uhr, kommt = () => { if (g && weit(g, von) > 1.6) { const e = Math.atan2(BREITE / 2 - von.y, (von.team ? 0 : LAENGE) - von.x), o = { x: von.x + Math.cos(e) * 2.3, y: von.y + Math.sin(e) * 2.3 }; g.lauf = { art: 'auftrag', ort: weit(g, von) < 4 ? { x: o.x + von.vx * 0.3, y: o.y + von.vy * 0.3 } : { x: o.x + von.vx * 0.8, y: o.y + von.vy * 0.8 }, bis: this.uhr + 0.5 }; g.stellt = weit(g, von) < 5; } };
    this.bis(() => g ? weit(von, g) < 2.5 && this.uhr - beginn > 0.5 && weit(von, this.ball) < 1.1 : weit(von, ziel) < 2, 3.4, () => { kommt(); this.fuehre(von, ziel, 0.8, !g || weit(von, g) < 5); });
    if (g && q.ok) {
      // Vorbei: Finte, der Verteidiger verlagert sein Gewicht zur falschen Seite, dann der Antritt am Gegner vorbei.
      const quer = Math.atan2(g.y - von.y, g.x - von.x), d = this.finte(von, true); const s = Math.sin(Math.atan2(ziel.y - von.y, ziel.x - von.x) - quer) >= 0 ? 1 : -1; g.lauf = null; this.bis(() => false, Math.min(0.7, d * 0.75), () => this.fuehre(von, { x: von.x + Math.cos(quer) * 3, y: von.y + Math.sin(quer) * 3 }, 0.3, true));
      if (q.graetsche) this.graetsche(g); else g.gebunden = this.uhr + 0.38 + (1 - g.m.koennen.zweikampf) * 0.25; g.ziel = { x: g.x + Math.sin(quer) * s * 1.2, y: g.y - Math.cos(quer) * s * 1.2 };
      const vorbei = { x: von.x + Math.cos(quer + s * 0.75) * 4.5, y: von.y + Math.sin(quer + s * 0.75) * 4.5 }; this.naechsteBeruehrung = 0; this.bis(() => weit(von, vorbei) < 1.6, 1.1, () => this.fuehre(von, vorbei, 1, true)); this.bis(() => weit(von, ziel) < 1.8, 3, () => this.fuehre(von, ziel, 1, weit(von, ziel) < 4)); return;
    }
    if (q.ok) { this.bis(() => weit(von, ziel) < 1.8, 2.5, () => this.fuehre(von, ziel, 0.95)); return; }
    const b = this.ball; if (q.aus) { const o = { x: b.x + (von.team ? -2.5 : 2.5), y: ort.y < BREITE / 2 ? -1.2 : BREITE + 1.2 }; this.bis(() => Math.abs(von.y - o.y) < 5, 2.5, () => this.fuehre(von, { x: o.x, y: grenze(o.y, 3, BREITE - 3) }, 0.9)); if (g && q.graetsche && weit(g, von) < 4) this.graetsche(g); const w = Math.atan2(o.y - b.y, o.x - b.x), v = flachtempo(weit(b, o), 4); b.vx = Math.cos(w) * v; b.vy = Math.sin(w) * v; this.am = null; this.an = null; this.rand = 1; this.bis(() => b.y < -0.3 || b.y > BREITE + 0.3, 3); this.rand = 0; this.tot = true; this.laufe(0.5); return; }
    if (!g) return; this.bis(() => weit(g, b) < 1.25, 1.6, () => { g.lauf = { art: 'auftrag', ort: { x: b.x + b.vx * 0.15, y: b.y + b.vy * 0.15 }, bis: this.uhr + 0.3 }; this.fuehre(von, ziel, 0.6, true); });
    // Der Verteidiger spitzelt den Ball weg und holt ihn sich.
    if (q.graetsche) this.graetsche(g); else this.tat({ t: this.t, art: 'pass', id: g.id, wucht: 0.4, fuss: 'innen' }); this.finte(von, false); const w = Math.atan2(g.y - von.y, g.x - von.x) + (this.z.next() - 0.5) * 1.2, v = q.graetsche ? 4.5 : 3.2; b.vx = Math.cos(w) * v; b.vy = Math.sin(w) * v; von.gebunden = this.uhr + 0.45; this.am = null; this.an = g; this.weg = bahn(b, 3); this.wegSeit = this.uhr; this.bis(() => this.anBall(g) && this.uhr > g.gebunden - 0.1, 3.5); this.nimmAn(g);
  }
  private foul(von: Laeufer, g: Laeufer | null, ort: Ort, rutscht: boolean) {
    const nah = weit(von, ort) < 14 ? ort : { x: von.x + (ort.x - von.x) * 14 / weit(von, ort), y: von.y + (ort.y - von.y) * 14 / weit(von, ort) }, drin = ort.x < 16.5 || ort.x > LAENGE - 16.5, ziel = drin ? ort : nah; this.bis(() => weit(von, ziel) < 1.6 && (!g || weit(g, von) < 2.2), drin ? 4.5 : 2.8, () => { this.fuehre(von, weit(von, ziel) < 1.5 ? null : ziel, 0.9, true); if (g) g.lauf = { art: 'auftrag', ort: { x: von.x + von.vx * 0.35, y: von.y + von.vy * 0.35 }, bis: this.uhr + 0.4 }; });
    if (g && rutscht && weit(g, von) < 5) this.graetsche(g); this.laufe(0.15); this.tat({ t: this.t, art: 'faellt', id: von.id, bis: this.t + 1.9 }); von.gebunden = this.uhr + 1.9; this.ball.vx *= 0.5; this.ball.vy *= 0.5; this.am = null; this.an = null; this.pfiff(); if (g) g.lauf = null; this.laufe(1.5);
  }
  private pfiff() { this.tot = true; this.an = null; for (const f of this.leute) f.lauf = null; }

  // ------------------------------------------------------------------ Abschluss
  private schiesse(von: Laeufer, q: Zug, folgt: Zug | undefined, b: Spielbild) {
    const links = (q.x < 0.5), tor = { x: links ? 0 : LAENGE, y: BREITE / 2 }, v = links ? -1 : 1, kopf = q.art === 'kopfball', ball = this.ball, ab = q.ab ? feld(q.ab[0], q.ab[1]) : null, k = von.m.koennen; let direkt = this.direkt; this.direkt = false;
    if (this.am !== von && !direkt) this.hole(von); if (kopf && !direkt) { direkt = true; this.lege(ball.x, ball.y, 2); }
    if (this.standard) { this.bis(() => false, 0.9, () => { von.lauf = { art: 'auftrag', ort: { x: von.x, y: von.y }, bis: this.uhr + 1 }; von.ziel = { x: von.x, y: von.y }; }); this.bis(() => weit(von, ball) < 0.75, 1.5, () => { von.lauf = { art: 'auftrag', ort: ball, bis: this.uhr + 1 }; von.ziel = { x: ball.x, y: ball.y }; von.eile = 0.75; von.durch = 4; }); }
    else if (!direkt) { if (ab) this.bis(() => (weit(ball, ab) < 1.6 || (ball.x - ab.x) * v > 0 && Math.abs(ball.x - tor.x) < 7) && weit(von, ball) < 1, 4, () => this.fuehre(von, ab, 0.95)); if (weit(von, ball) > 1.1) this.bis(() => weit(von, ball) < 0.9, 3, () => { ball.vx *= 0.96; ball.vy *= 0.96; von.lauf = { art: 'auftrag', ort: { x: ball.x, y: ball.y }, bis: this.uhr + 0.3 }; von.ziel = { x: ball.x, y: ball.y }; von.eile = 1; von.durch = 0; von.schau = ball; }); this.drehe(von, { x: tor.x, y: tor.y }); }
    if (weit(von, ball) > 1.5) this.lege(von.x + v * 0.4, von.y, ball.h); this.hand = null;
    const er = (1 - von.team) as 0 | 1, tw = this.tw(er), g = this.wer(q.gegner), gegen = this.gegner(von).filter(f => f !== tw), frei = (y: number, h: number) => { let d = 9; for (const f of gegen) { const [e, u] = zurStrecke(f, ball, { x: tor.x, y }); if (u > 0.02 && u < 0.98 && h < 2.2) d = Math.min(d, e); } return d; };
    const weitweg = weit(ball, tor), tempo = (kopf ? 12 + 5 * k.kopf : q.elfmeter ? 22 + 4 * k.schuss : q.freistoss ? 21 + 4 * k.schuss : Math.min(20 + 11 * k.schuss, 15 + weitweg * 0.8)), yk = tw ? tw.y : BREITE / 2;
    if (q.ausgang === 'geblockt') {
      const w = Math.atan2(tor.y - ball.y, tor.x - ball.x), nah = g && Math.abs(winkel(Math.atan2(g.y - ball.y, g.x - ball.x) - w)) < 0.9 && weit(g, ball) < 9 ? g : gegen.filter(f => Math.abs(winkel(Math.atan2(f.y - ball.y, f.x - ball.x) - w)) < 0.8).sort((a, c) => weit(a, ball) - weit(c, ball))[0] ?? g, z = nah ? { x: nah.x, y: nah.y } : { x: ball.x + Math.cos(w) * 3, y: ball.y + Math.sin(w) * 3 }, d = Math.max(0.6, weit(ball, z)), t = d / (tempo * 0.9); Object.assign(ball, flugball(ball, z, 0.5, t)); this.geschossen(von, kopf ? 'kopfball' : 'schuss', 'spann', 1); if (nah) { if (q.graetsche) this.graetsche(nah); else nah.gebunden = this.uhr + 0.3; } this.laufe(Math.max(DT, t - DT));
      const w2 = w + Math.PI + (this.z.next() - 0.5) * 2; if (folgt?.art === 'ecke') { Object.assign(ball, flugball(ball, { x: tor.x + v * 2, y: ball.y < BREITE / 2 ? 20 : 48 }, 0.4, 1)); this.rand = 1; this.bis(() => ball.x < -0.3 || ball.x > LAENGE + 0.3, 3); this.rand = 0; this.tot = true; this.laufe(0.4); return; } ball.vx = Math.cos(w2) * 6; ball.vy = Math.sin(w2) * 6; ball.vh = 2.5; this.freierBall(b); return;
    }
    // Wohin der Ball geht: Bei einem Treffer weg vom Torwart und an den Verteidigern vorbei, bei einer Parade in seine Reichweite.
    const vorbei = q.ausgang === 'vorbei', pfosten = q.ausgang === 'pfosten', treffer = q.ausgang === 'tor', haelt = q.ausgang === 'gehalten'; let y = q.y * BREITE, h = 0.2 + this.z.next() * 1.5;
    if (treffer || haelt) { let gut = -99; for (let i = 0; i < 9; i++) { const c = BREITE / 2 + (i / 8 - 0.5) * (TORBREITE - 0.7), hc = Math.min([0.25, 1.1, 1.9][i % 3], 0.3 + Math.abs(tor.x - ball.x) * 0.22), fern = Math.abs(c - yk), n = Math.min(frei(c, hc), 1.2) * 2 + (treffer ? Math.min(fern, 3.2) * 1.4 : -Math.abs(fern - 1.7) * 1.3) + this.z.next() * 0.9 - (treffer ? Math.abs(c - ball.y) / Math.max(1, Math.abs(tor.x - ball.x)) * 0.7 : 0); if (n > gut) { gut = n; y = c; h = hc; } } } else if (pfosten) { y = BREITE / 2 + Math.sign(q.y - 0.5) * (TORBREITE / 2 + 0.03); h = 0.4 + this.z.next() * 1.4; } else { h = this.z.chance(0.45) ? 2.7 + this.z.next() * 1.6 : 0.3 + this.z.next() * 1.4; if (h > 2.6) y = BREITE / 2 + (y - BREITE / 2) * 0.6; }
    if (q.freistoss) h = Math.max(h, 1.3); const ziel = { x: haelt ? (tw && Math.abs(tw.x - tor.x) > 3.8 ? tw.x + v * 3 : tor.x - v * 0.7) : treffer ? tor.x + v * 0.3 : tor.x, y }, d = weit(ball, ziel), t = grenze(d / tempo * (1 + d * 0.009) * (q.freistoss ? 1.12 : 1), 0.16, 2), drall = kopf ? 0 : (q.freistoss ? 0.35 : 0.14) * (y > ball.y ? 1 : -1) * v * (0.5 + k.technik) * Math.min(1, d / 14); Object.assign(ball, flugball(ball, ziel, h, t, drall)); this.an = null; this.geschossen(von, kopf ? 'kopfball' : 'schuss', 'spann', 1);
    const an = this.uhr + t; if (!treffer && !haelt) this.rand = 1;
    if (tw) {
      // Der Torwart reagiert je nach Reflexen und springt so ab, dass er zum Ball kommt oder zu spät ist.
      const reaktion = 0.16 + (1 - tw.m.koennen.halten) * 0.14, von1 = Math.max(this.uhr + Math.min(reaktion, t * 0.5), an - 0.6), quer = y - tw.y, hecht = Math.abs(quer) > 0.85, reich = haelt ? Math.max(0, Math.abs(quer) - (hecht ? 1.05 : 0.1)) : Math.min(vorbei && Math.abs(quer) > 4 ? 0.6 : 1.9, Math.abs(quer) * 0.55), zx = haelt ? ziel.x + (tw.x - ziel.x) * 0.12 : tw.x, blick = links ? 0 : Math.PI, ta = this.t + von1 - this.uhr, ti = this.t + t;
      this.tat({ t: ta, art: 'parade', id: tw.id, bis: Math.max(ti, ta + 0.12), seite: hecht ? Math.sign(quer) * (links ? 1 : -1) * -1 : 0, hoch: h, haelt: haelt && folgt?.art !== 'ecke' && !this.prallt(b, tw) }); this.bewacht = { keeper: tw, von: von1, bis: Math.max(an, von1 + 0.12), start: { x: tw.x, y: tw.y }, ziel: { x: zx, y: tw.y + Math.sign(quer) * (haelt ? reich : Math.min(reich, 6 * Math.max(0.12, an - von1))) }, blick, ende: an + (hecht ? 2.4 : 0.5) }; tw.gebunden = this.bewacht.ende;
    }
    this.laufe(t);
    if (treffer) { this.s.sichtbar = this.t + 0.25; this.rand = 1; this.laufe(0.45); this.rand = 0; if (q.zurueck) { this.tot = true; this.laufe(0.7); return; } this.feiere(von, v, y); this.anstoss = !this.schiessen; return; }
    this.s.sichtbar = Math.max(this.s.sichtbar, this.t);
    if (haelt && tw) { if (folgt?.art === 'ecke') { ball.vx = v * 5; ball.vy = Math.sign(y - BREITE / 2 || 1) * 7; ball.vh = 2; this.rand = 1; this.bis(() => ball.x < -0.4 || ball.x > LAENGE + 0.4, 2); this.rand = 0; this.tot = true; this.laufe(0.6); } else if (this.prallt(b, tw)) { ball.vx = -v * 5; ball.vy = Math.sign(y - BREITE / 2 || 1) * 5; ball.vh = 1.5; this.freierBall(b); } else { this.am = tw; this.besitz = er; this.seitWechsel = 0; this.hand = tw; this.laufe(1); } return; }
    if (pfosten) { ball.vx *= -0.45; ball.vy = (ball.vy - Math.sign(y - BREITE / 2) * 2) * 0.6; ball.vh = Math.abs(ball.vh) * 0.3 + 0.8; this.text('Pfosten', 1.2); if (b.ruhe) { ball.vx = v * 4; this.laufe(1.2); this.rand = 0; this.tot = true; } else { this.rand = 0; this.freierBall(b); } return; }
    this.laufe(1.1); this.rand = 0; this.tot = true;
  }
  /** Der Torwart wehrt nur ab, wenn danach ein anderer am Ball ist. */
  private prallt(b: Spielbild, tw: Laeufer) { return !b.ruhe && !!b.halter && b.halter !== tw.id; }
  private freierBall(b: Spielbild) { const f = this.wer(b.halter); if (!f) return this.laufe(0.8); this.am = null; this.an = f; this.besitz = f.team; this.weg = bahn(this.ball, 5); this.wegSeit = this.uhr; this.entgegen(f); this.bis(() => this.anBall(f), 5); this.nimmAn(f); }
  private feiere(held: Laeufer, v: number, y: number) { this.tat({ t: this.t, art: 'jubel', id: held.id, team: held.team }); this.am = null; if (this.schiessen) { this.tot = true; this.laufe(2); return; } this.jubel = { held, ecke: { x: v > 0 ? LAENGE - 5 : 5, y: y < BREITE / 2 ? 5 : BREITE - 5 } }; this.ordneNeu(); this.laufe(5); this.jubel = null; this.tot = true; }

  // ------------------------------------------------------------------ Ruhende Bälle
  /** Der Ball ruht: Die Ansicht schneidet um, sobald alle stehen. */
  private ruhe(art: Ruhe, ort: Ort, von: Laeufer) { const text = EINBLENDUNG[art as Zug['art']]; this.laufe(0.3); this.baueStandard(art, ort, von); if (text) this.text(text, 1.6); if (art === 'elfmeter') this.s.sichtbar = this.t; this.laufe(art === 'einwurf' || art === 'abstoss' || art === 'ball' ? 0.5 : 1.3); }
  private baueStandard(art: Ruhe, ort: Ort, von: Laeufer) {
    this.ruecksetzen(); this.hand = null; if (this.besitz !== von.team) this.seitWechsel = 20; this.besitz = von.team; this.am = von; const o = { x: grenze(ort.x, 0.3, LAENGE - 0.3), y: grenze(ort.y, 0.3, BREITE - 0.3) }; if (art === 'einwurf') o.y = ort.y < BREITE / 2 ? -0.1 : BREITE + 0.1; if (art === 'abstoss') { o.x = von.team ? LAENGE - 5.5 : 5.5; o.y = BREITE / 2 + (o.y < BREITE / 2 ? -5 : 5); } if (art === 'elfmeter') { o.x = ort.x > LAENGE / 2 ? LAENGE - 11 : 11; o.y = BREITE / 2; }
    Object.assign(this.ball, { ...o, h: 0, vx: 0, vy: 0, vh: 0, drall: 0 }); const w = Math.atan2(BREITE / 2 - o.y, (von.team ? 0 : LAENGE) - o.x), zurueck = art === 'einwurf' ? 0 : art === 'elfmeter' ? 3.2 : art === 'ball' || art === 'indirekt' ? 1 : 2.4; von.x = o.x - Math.cos(w) * zurueck; von.y = o.y - Math.sin(w) * zurueck; von.blick = w; von.vx = von.vy = 0; von.ziel = { x: von.x, y: von.y }; if (art === 'einwurf') { von.y = o.y; this.hand = von; }
    this.standard = stelleAuf(art, this.ball, von, this.leute, this.schiessen); this.tot = false; const weitWeg = Math.max(0, ...[...this.standard.plaetze].map(([f, p]) => weit(f, p))); if (weitWeg > 22 || this.schiessen) for (const [f, p] of this.standard.plaetze) if (weit(f, p) > 14) { const d = weit(f, p), u = this.schiessen ? 1 : 1 - 10 / d; f.x += (p.x - f.x) * u; f.y += (p.y - f.y) * u; f.vx = f.vy = 0; } this.still(art === 'einwurf' || art === 'ball' ? 2.5 : 4.5);
  }
  private fuehreAus(von: Laeufer, an: Laeufer, q: Zug, ort: Ort, st: Standard, kopf: boolean, folgt?: Zug) {
    const b = this.ball; if (st.art === 'einwurf') { const o = this.freiBei(an, { x: grenze(b.x + (ort.x - b.x) * 0.7, 3, LAENGE - 3), y: b.y < BREITE / 2 ? 8 : BREITE - 8 }, 3); an.lauf = { art: 'auftrag', ort: weit(an, o) < 16 ? o : { x: (an.x + o.x) / 2, y: (an.y + o.y) / 2 }, bis: this.uhr + 4 }; this.bis(() => weit(an, b) < 17 && this.uhr > 0, 1.6, () => { von.schau = an; }); this.laufe(0.5); this.spiele1(von, an, { an, ort: { x: an.x + an.vx * 0.5, y: an.y + an.vy * 0.5 }, art: 'flach', zeit: 1, tempo: 9, sicher: 1 }, 'einwurf'); this.bis(() => this.anBall(an), 5); return this.nimmAn(an); }
    const ziel = q.kurz ? { x: an.x, y: an.y } : ort, w = Math.atan2(ziel.y - b.y, ziel.x - b.x), stelle = { x: b.x - Math.cos(w) * Math.max(0.6, weit(von, b) * 0.9), y: b.y - Math.sin(w) * Math.max(0.6, weit(von, b) * 0.9) }; if (!q.kurz && st.art !== 'ecke') an.lauf = { art: 'auftrag', ort: this.freiBei(an, ort, 4), bis: this.uhr + 9, wartet: true };
    this.bis(() => false, q.kurz ? 0.35 : 0.6, () => { von.ziel = stelle; von.eile = 0.25; von.schau = ziel; }); this.bis(() => weit(von, b) < 0.65, 1.4, () => { von.ziel = { x: b.x, y: b.y }; von.eile = 0.7; von.schau = ziel; von.durch = 3; });
    const d = weit(b, ort); if (q.art === 'flanke') { const zeit = grenze(Math.max(flugdauer(d), laufzeit(an, ort.x, ort.y, 0.3)), 0.8, 2.6); Object.assign(b, flugball(b, ort, kopf ? 2.15 : 0.5, zeit, (b.y < BREITE / 2 ? -1 : 1) * (von.team ? -1 : 1) * 0.2)); this.an = null; this.zaehler.paesse++; this.zaehler.lang++; this.geschossen(von, 'pass', 'spann', 1); return this.anlaufen(an, ort, zeit, kopf, folgt); }
    this.spiele1(von, an, planePass(this, von, an, { ziel: q.kurz ? undefined : ort, lang: q.art === 'lang' })); this.bis(() => this.anBall(an), 10); this.nimmAn(an);
  }
  /** Ende des Spielzugs: Der Ball muss bei dem sein, der im nächsten Zug dran ist. */
  private halte(b: Spielbild) {
    const f = this.wer(b.halter); if (b.pause) this.anstoss = true; if (!f || b.ruhe || this.anstoss || this.standard || this.tot) return void (this.s.bilder || this.laufe(0.6)); if (this.am !== f) { if (this.am && this.am.team !== f.team) { this.am = null; this.ball.vx = this.ball.vy = 0; } this.hole(f); }
    this.bis(() => false, 0.2, () => this.fuehre(f, this.hand === f ? null : this.freierWeg(f).ort, 0.5));
  }
}
