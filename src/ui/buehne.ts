/**
 * Bewegungsablauf der 2D-Ansicht. Der Spielkern sagt, wer was mit welchem Erfolg versucht. Hier entsteht daraus eine flüssige Szene:
 * Alle Spieler laufen ständig mit eigenem Tempo und eigener Beschleunigung, der Ball fliegt zwischen ihnen. Am Ergebnis ändert sich nichts.
 * Einheiten: Meter (105 mal 68, aus Sicht des Heimteams) und Sekunden bei einfachem Tempo.
 */
import type { Spielbild } from '../ansichten.ts';
import { streuwert, Zufall } from '../kern/zufall.ts';

export const LAENGE = 105, BREITE = 68;
/** So viel langsamer läuft dieselbe Szene in 3D, damit die Spieler in echtem Tempo laufen. */
export const DEHNUNG = 2.5;
export interface Ort { x: number; y: number }
type Mann = Spielbild['teams'][0]['elf'][0];
export interface Figur extends Ort { id: string; team: 0 | 1; m: Mann; vx: number; vy: number; phase: number; geht: boolean }
interface Abschnitt {
  art: 'fuehrt' | 'flug' | 'ruht' | 'jubel' | 'steht'; dauer: number; von?: string; zu?: string; ort: Ort; hoch: number;
  /** Gegenspieler im Duell und ob der Ballführende es gewinnt */
  gegner?: string; ok?: boolean; schuss?: boolean; fest?: boolean;
  /** Einblendung, Karte, Abseitslinie und behandelte Spieler */ text?: string; ton?: Ton; karte?: 'gelb' | 'rot'; linie?: boolean; liegt?: string[];
  /** Wer in diesem Abschnitt grätscht und ab welchem Anteil der Zeit */ rutscht?: string; ab?: number; /** Art des Balls: Kopfball, langer Schlag, geblockter Schuss */ kopf?: boolean; spann?: boolean; block?: boolean;
  /** Abstand in Metern, den Gegner bis zur Ausführung halten müssen */ frei?: number; /** Team, das den ruhenden Ball ausführt */ fuer?: 0 | 1;
}
type Ton = 'normal' | 'var';
/** Zusätzliche Sekunden für alles, was das Spiel unterbricht. */
const PAUSE: Partial<Record<Spielbild['zug'][0]['art'], number>> = { ecke: 1.5, einwurf: 0.7, freistoss: 1.25, indirekt: 1.25, abstoss: 0.8, ball: 1, elfmeter: 1.7, abseits: 1.2, gelb: 1.2, rot: 1.6, behandlung: 2, var: 3 };
const EINBLENDUNG: Partial<Record<Spielbild['zug'][0]['art'], string>> = { ecke: 'Ecke', freistoss: 'Freistoß', indirekt: 'Indirekter Freistoß', ball: 'Schiedsrichterball', elfmeter: 'Elfmeter' };
/** Mindestabstand der Gegner nach den Spielregeln: 9,15 m bei Ecken und Freistößen, 2 m beim Einwurf. Beim Abstoß bleiben sie außerhalb des Strafraums. */
export const ABSTAND: Partial<Record<Spielbild['zug'][0]['art'], number>> = { ecke: 9.15, freistoss: 9.15, indirekt: 9.15, einwurf: 2, abstoss: 17 };
/** Sichtbare Dauer eines kurzen Passes, einer entscheidenden Aktion und einer Klärung */
const KURZ = 0.55, AKTION = 2.1, KLAERUNG = 0.8;
/** So lange rutscht ein Spieler nach einer Grätsche und steht wieder auf. */
const RUTSCHT = 0.46;
/** In den Strafraum ist der Weg des Gefoulten länger. */
const foulzeit = (x: number) => x < 0.16 || x > 0.84 ? 1.4 : 0.8;
/** So lange gleitet die Ansicht beim Überspringen ruhiger Phasen. */
const GLEITEN = 0.9;
/** Wie lange ein Spielzug zu sehen ist und ab wann sein Ergebnis feststeht. Vorher darf die Anzeige nichts verraten. */
export function zeiten(b: Pick<Spielbild, 'zug'> & { raffer?: boolean }): { dauer: number; sichtbar: number } {
  if (b.raffer) return { dauer: GLEITEN, sichtbar: GLEITEN * 0.6 };
  let t = 0, sichtbar = 0, spiel = false; const schuss = b.zug.find(z => z.ausgang);
  for (const q of b.zug) {
    const pause = PAUSE[q.art];
    if (pause) { t += pause; if (q.art === 'var' || q.art === 'gelb' || q.art === 'rot' || q.art === 'abseits' || q.art === 'elfmeter') sichtbar = t - 0.4; }
    else if (q.ausgang) { t += q.elfmeter ? 1.2 : spiel ? 0.75 : 1.5; sichtbar = t; t += q.ausgang === 'tor' ? (q.zurueck ? 1.2 : q.elfmeter ? 1.7 : 2.3) : 0.5; }
    else if (q.art === 'foul') t += foulzeit(q.x); else if (q.art === 'klaerung') t += KLAERUNG; else if (q.kurz) t += KURZ; else if (!spiel) { t += AKTION; spiel = true; }
  }
  if (schuss?.ausgang === 'tor') sichtbar += 0.3; return { dauer: t || 0.6, sichtbar };
}
/** Bis zu diesem Abstand hat ein Spieler den Ball am Fuß. */
const FUSS = 5;
const grenze = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), weit = (a: Ort, b: Ort) => Math.hypot(a.x - b.x, a.y - b.y);
export const hoechsttempo = (m: Pick<Mann, 'tempo'>) => 13 + (m.tempo - 45) * 0.26;
const antritt = (m: Pick<Mann, 'antritt'>) => 34 + (m.antritt - 45) * 1.1;

export class Buehne {
  figuren = new Map<string, Figur>(); ball = { x: LAENGE / 2, y: BREITE / 2, h: 0 }; besitzer: string | null = null; besitz: 0 | 1 = 0;
  /** Laufender Pass oder Schuss, für die Spur hinter dem Ball */
  flug: { von: Ort; schuss: boolean; dauer: number; kopf: boolean; spann: boolean; block: boolean } | null = null;
  /** Spieler, die gerade grätschen, mit Laufzeit und Richtung */ rutschen = new Map<string, { seit: number; x: number; y: number }>(); /** Bereich um den ruhenden Ball, aus dem Gegner heraus müssen */ sperre: { ort: Ort; r: number; team: 0 | 1 } | null = null; jubel: 0 | 1 | null = null;
  /** Einblendung über dem Feld, gezeigte Karte, Abseitslinie und Spieler, die behandelt werden */
  meldung: { text: string; ton: Ton } | null = null; karte: { id: string; farbe: 'gelb' | 'rot' } | null = null; linie: number | null = null; liegt: string[] = [];
  private plan: Abschnitt[] = []; private seit = 0; private uhr = 0; private start: Ort = { x: 0, y: 0 }; private fokus: Ort = { x: LAENGE / 2, y: BREITE / 2 };
  private schrittNr = -1; private laeufe = new Map<string, Ort>(); /** Verteidiger, die gleich grätschen, und wohin sie dafür anlaufen */ private anlauf = new Map<string, Ort>(); private letzterBesitz: 0 | 1 = 0; private seitWechsel = 9; private anstoss = false;
  /** Ruhender Ball bis zur Ausführung, Seite eines Elfmeters (1 rechts, -1 links), Mauer beim Freistoß, Elfmeterschießen */
  private fest: Ort | null = null; private ecke = false; private vorgaben: [Spielbild['teams'][0]['vorgaben'], Spielbild['teams'][0]['vorgaben']] | null = null; private pressing = [0, 0]; private ausrichtung = [0, 0]; private strafe = 0; private schuetze: string | null = null; private mauer: { ids: string[]; ort: Ort; quer: Ort } | null = null; private schiessen = false; private wege: Map<string, Ort> | null = null;
  private gleit: { seit: number; ball: [Ort, Ort]; ziele: Map<string, [Ort, Ort]> } | null = null;

  /** true, solange noch etwas vom aktuellen Spielzug zu sehen ist. */
  get laeuft() { return this.plan.length > 0 || !!this.gleit; }

  setze(b: Spielbild) {
    const erste = this.schrittNr < 0; if (this.gleit) this.beendeGleiten(); this.schiessen = !!b.elfer?.serie.flat().length;
    const da = new Set<string>(); this.vorgaben = [b.teams[0].vorgaben, b.teams[1].vorgaben]; this.pressing = b.teams.map(t => t.pressing); this.ausrichtung = b.teams.map(t => t.ausrichtung);
    b.teams.forEach((t, i) => t.elf.forEach(m => {
      da.add(m.id); const f = this.figuren.get(m.id); if (f) { f.m = m; f.geht = false; return; }
      const g: Figur = { id: m.id, team: i as 0 | 1, m, x: LAENGE / 2 + (i ? 4 : -4), y: -1.5, vx: 0, vy: 0, phase: (streuwert(m.id) >>> 0) % 628 / 100, geht: false };
      if (erste) Object.assign(g, this.grundort(g, b.schritt === 0 ? { x: LAENGE / 2, y: BREITE / 2 } : { x: b.ball.x * LAENGE, y: b.ball.y * BREITE }, null));
      this.figuren.set(m.id, g); // Eingewechselte laufen von der Seitenlinie ein.
    }));
    for (const f of this.figuren.values()) if (!da.has(f.id)) f.geht = true;
    if (b.schritt === this.schrittNr) return; // nur Wechsel oder Taktik
    const sprung = !erste && b.schritt !== this.schrittNr + 1; this.schrittNr = b.schritt;
    if (erste || sprung || b.raffer) { this.springe(b, erste); return; }
    // Was vom letzten Zug noch offen ist, wird übersprungen. Der Ball bleibt, wo er ist.
    const letzter = this.plan.filter(a => a.zu || a.von).at(-1); if (letzter) this.besitzer = letzter.zu ?? letzter.von ?? null;
    if (this.anstoss && !this.schiessen) { this.ball = { x: LAENGE / 2, y: BREITE / 2, h: 0 }; this.besitzer = null; this.anstoss = false; }
    this.plane(b);
  }

  /** Übernimmt einen Spielstand ohne Spielzug. Nach übersprungenen Phasen gleiten alle ruhig an ihren neuen Platz, statt hin und her zu laufen. */
  private springe(b: Spielbild, sofort: boolean) {
    const ball = { x: b.ball.x * LAENGE, y: b.ball.y * BREITE }; this.plan = []; this.laeufe.clear(); this.jubel = null; this.flug = null; this.mauer = null; this.leere(); this.anstoss = b.halter === null && !this.schiessen;
    if (this.anstoss) { ball.x = LAENGE / 2; ball.y = BREITE / 2; }
    this.besitzer = b.halter; this.besitz = b.besitz; this.fest = b.ruhe ? { ...ball } : null; this.rutschen.clear(); this.ecke = b.ruhe === 'ecke'; const r = b.ruhe && ABSTAND[b.ruhe]; this.sperre = r ? { ort: { ...ball }, r, team: b.besitz } : null; this.strafe = this.schiessen ? 1 : b.ruhe === 'elfmeter' ? (ball.x > LAENGE / 2 ? 1 : -1) : 0; this.schuetze = this.strafe ? b.halter : null;
    if (sofort) { this.ball = { ...ball, h: 0 }; return; }
    const ziele = new Map<string, [Ort, Ort]>();
    for (const f of [...this.figuren.values()]) {
      if (f.geht) { this.figuren.delete(f.id); continue; } const eigen = f.team ? -1 : 1;
      ziele.set(f.id, [{ x: f.x, y: f.y }, this.gesperrt(f, this.sonderplatz(f) ?? (f.id === this.besitzer ? { x: grenze(ball.x - eigen * 1.7, 0.5, LAENGE - 0.5), y: grenze(ball.y, 0.5, BREITE - 0.5) } : this.grundort(f, ball, this.anstoss ? null : this.besitz)))]);
    }
    this.fokus = { ...ball }; this.gleit = { seit: 0, ball: [{ x: this.ball.x, y: this.ball.y }, ball], ziele };
  }
  private beendeGleiten() { const g = this.gleit!; for (const [id, [, z]] of g.ziele) { const f = this.figuren.get(id); if (f) { f.x = z.x; f.y = z.y; f.vx = f.vy = 0; } } this.ball = { ...g.ball[1], h: 0 }; this.gleit = null; }
  /** Hält Gegner auf Abstand zum ruhenden Ball. Ihr Ziel rückt auf den Rand des gesperrten Bereichs, in Richtung des eigenen Tors. */
  private gesperrt(f: Figur, ziel: Ort): Ort {
    const s = this.sperre; if (!s || f.team === s.team || f.geht) return ziel; const r = s.r + 0.8;
    // Wer noch im Kreis steht, geht auf dem kürzesten Weg hinaus. Wer außen steht, läuft um den Kreis herum statt hindurch.
    const fx = f.x - s.ort.x, fy = f.y - s.ort.y, fd = Math.hypot(fx, fy), zx = ziel.x - f.x, zy = ziel.y - f.y, zl = zx * zx + zy * zy, u = zl ? grenze(-(fx * zx + fy * zy) / zl, 0, 1) : 0, nx = fx + zx * u, ny = fy + zy * u;
    if (fd < s.r && fd > 0.5) ziel = { x: s.ort.x + fx / fd * (r - 0.1), y: s.ort.y + fy / fd * (r - 0.1) };
    else if (u > 0 && u < 1 && Math.hypot(nx, ny) < s.r) { const seite = fx * zy - fy * zx > 0 ? 1 : -1, w = Math.atan2(fy, fx) + seite * 0.5, weg = Math.max(r + 0.3, Math.min(fd, r + 3)); return { x: s.ort.x + Math.cos(w) * weg, y: s.ort.y + Math.sin(w) * weg }; }
    const dx = ziel.x - s.ort.x, dy = ziel.y - s.ort.y, d = Math.hypot(dx, dy); if (d >= r) return ziel;
    let ex = dx / (d || 1), ey = dy / (d || 1); const passt = (x: number, y: number) => s.ort.x + x * r > 0.5 && s.ort.x + x * r < LAENGE - 0.5 && s.ort.y + y * r > 0.5 && s.ort.y + y * r < BREITE - 0.5;
    // Neben der Eckfahne liegt der Rand teils außerhalb des Felds, dann geht es ins Feld hinein.
    if (d < 0.5 || !passt(ex, ey)) { const zx = LAENGE / 2 - s.ort.x, zy = BREITE / 2 - s.ort.y, w = Math.atan2(zy, zx), a = Math.atan2(ey, ex); let v = a - w; v -= Math.round(v / 2 / Math.PI) * 2 * Math.PI; for (let k = 1; k >= -0.01; k -= 0.1) { ex = Math.cos(w + v * k); ey = Math.sin(w + v * k); if (passt(ex, ey)) break; } }
    return { x: s.ort.x + ex * r, y: s.ort.y + ey * r };
  }
  /** Aufstellung bei Ecken: Angreifer und Verteidiger im Strafraum, je Team bleiben zwei Mann zur Absicherung hinten oder vorn. */
  private eckenplatz(f: Figur): Ort | null {
    const s = this.sperre; if (!this.ecke || !s || f.m.pos === 'TW' || f.id === this.besitzer || this.plan[0]?.zu === f.id && this.plan[0].art === 'ruht') return null;
    const rechts = s.ort.x > LAENGE / 2, tor = rechts ? LAENGE : 0, v = rechts ? -1 : 1, oben = s.ort.y < BREITE / 2 ? 1 : -1, an = f.team === s.team;
    const l = [...this.figuren.values()].filter(g => g.team === f.team && !g.geht && g.m.pos !== 'TW' && g.id !== this.besitzer).sort((x, y) => an ? (y.m.cm ?? 180) + y.m.x * 12 - (x.m.cm ?? 180) - x.m.x * 12 : x.m.x - y.m.x), i = l.indexOf(f);
    // Entfernung von der Torlinie und seitlicher Abstand zur Tormitte, positiv ist der lange Pfosten.
    const A = [[6, -3], [7, 2], [9, 6], [10, -1], [12, 3], [18, -6], [21, 5], [44, -9], [47, 9]], V = [[4.5, -4], [5, 0.5], [5.5, 5], [8, -2], [8.5, 2.5], [10.5, 5.5], [13, -4], [17, 2], [36, 0]], o = (an ? A : V)[i]; if (!o) return null;
    return { x: tor + v * (o[0] + Math.sin(this.uhr * 1.7 + f.phase) * 0.7), y: BREITE / 2 + oben * o[1] + Math.cos(this.uhr * 1.4 + f.phase) * 0.8 };
  }
  private leere() { this.meldung = null; this.karte = null; this.linie = null; this.liegt = []; }
  /** Plätze bei Elfmetern und in der Mauer. Null, wenn der Spieler seiner normalen Aufgabe folgt. */
  private sonderplatz(f: Figur): Ort | null {
    const s = this.strafe, tor = s > 0 ? LAENGE : 0;
    if (s) {
      const schuetze = this.figuren.get(this.schuetze ?? ''), punkt = tor - s * 11, a = this.plan[0];
      if (f === schuetze) return { x: punkt - s * (a?.schuss ? 1.2 : 3.4), y: BREITE / 2 };
      if (f.m.pos === 'TW' && schuetze && f.team !== schuetze.team) return { x: tor - s * 0.8, y: a?.schuss ? grenze(a.ort.y, BREITE * 0.44, BREITE * 0.56) : BREITE / 2 + Math.sin(this.uhr * 4) * 0.7 };
      if (this.schiessen) { const n = [...this.figuren.values()].filter(g => g.team === f.team).indexOf(f); return { x: LAENGE / 2 - 3 + (n % 2) * 3, y: BREITE / 2 + (f.team ? 1 : -1) * (4 + n * 1.7) }; }
      const g = this.grundort(f, { x: punkt, y: BREITE / 2 }, this.besitz); return { x: s > 0 ? Math.min(g.x, LAENGE - 18.5) : Math.max(g.x, 18.5), y: g.y };
    }
    const m = this.mauer, i = m ? m.ids.indexOf(f.id) : -1; return m && i >= 0 ? { x: m.ort.x + m.quer.x * (i - 1.5) * 2.4, y: m.ort.y + m.quer.y * (i - 1.5) * 2.4 } : null;
  }

  private plane(b: Spielbild) {
    const z = new Zufall(streuwert(`${b.id}/${b.schritt}`)), plan: Abschnitt[] = [], { dauer } = zeiten(b), m = (x: number, y: number): Ort => ({ x: x * LAENGE, y: y * BREITE });
    this.jubel = null; this.laeufe.clear(); this.mauer = null; this.leere(); this.rutschen.clear(); this.anlauf.clear(); const ruht = this.fest; this.strafe = this.schiessen ? 1 : b.zug[0]?.elfmeter ? (b.zug[0].x > 0.5 ? 1 : -1) : 0; this.schuetze = this.strafe ? b.zug[0]?.von ?? null : null;
    if (b.zug[0] && b.zug[0].art !== 'behandlung') this.besitz = b.zug[0].team;
    let wo: Ort = { x: this.ball.x, y: this.ball.y };
    for (const [i, q] of b.zug.entries()) {
      const ort = m(q.x, q.y), vor = q.team ? -1 : 1, davor = b.zug[i - 1], ausRuhe = i === 0 && !!ruht, pause = PAUSE[q.art]; if (!this.figuren.has(q.von)) continue;
      // Liegt der Ball nicht beim Ausführenden, wandert er zuerst dorthin (Anstoß, Einwurf, Freistoß).
      if (i === 0 && this.besitzer !== q.von && !pause) { const f = this.figuren.get(q.von)!; plan.push({ art: 'flug', dauer: 0.3, zu: q.von, ort: { x: (wo.x + f.x) / 2, y: (wo.y + f.y) / 2 }, hoch: 0 }); }
      if (q.art === 'foul') { if (q.graetsche && q.gegner) this.anlauf.set(q.gegner, wo); plan.push({ art: 'fuehrt', dauer: foulzeit(q.x), fest: true, von: q.von, ort, hoch: 0, gegner: q.gegner, ...(q.graetsche && { rutscht: q.gegner, ab: 0.72 }) }); wo = ort; continue; }
      if (q.art === 'gelb' || q.art === 'rot') { plan.push({ art: 'steht', dauer: pause!, fest: true, von: q.von, ort: wo, hoch: 0, karte: q.art, text: q.text ?? (q.art === 'gelb' ? 'Gelbe Karte' : 'Rote Karte') }); continue; }
      if (q.art === 'abseits') { plan.push({ art: 'steht', dauer: pause!, fest: true, ort, hoch: 0, linie: !q.text, text: q.text ?? 'Abseits', frei: ABSTAND.indirekt, fuer: (1 - q.team) as 0 | 1 }); continue; }
      if (q.art === 'behandlung') { plan.push({ art: 'steht', dauer: pause!, fest: true, ort, hoch: 0, liegt: [q.von, ...(q.gegner ? [q.gegner] : [])], text: q.text ?? 'Verletzung' }); continue; }
      if (q.art === 'var') { plan.push({ art: 'steht', dauer: pause! * 0.6, fest: true, ort: wo, hoch: 0, ton: 'var', text: `VAR prüft: ${q.grund}` }, { art: 'steht', dauer: pause! * 0.4, fest: true, ort: wo, hoch: 0, ton: 'var', text: q.text }); continue; }
      if (pause) { plan.push({ art: 'ruht', dauer: pause, fest: true, zu: q.von, ort: m(grenze(q.x, 0.005, 0.995), grenze(q.y, 0.007, 0.993)), hoch: 0, text: EINBLENDUNG[q.art], frei: ABSTAND[q.art] }); wo = ort; continue; }
      if (q.graetsche && q.gegner && q.art !== 'pass') this.anlauf.set(q.gegner, wo);
      if (q.art === 'schuss' || q.art === 'kopfball') {
        if (q.ausgang === 'geblockt') {
          const g = q.gegner ? this.figuren.get(q.gegner) : undefined, d = Math.max(1, weit(wo, ort)), tor = { x: q.team ? 0 : LAENGE, y: BREITE / 2 }, e = Math.max(1, weit(wo, tor)), stelle = g ? { x: wo.x + (tor.x - wo.x) / e * Math.min(e - 1, Math.max(2.5, d)), y: wo.y + (tor.y - wo.y) / e * Math.min(e - 1, Math.max(2.5, d)) } : ort;
          if (g) this.laeufe.set(g.id, stelle); if (ausRuhe) plan.push({ art: 'ruht', dauer: 0.7, zu: q.von, ort: wo, hoch: 0 }); else if (q.art === 'schuss') plan.push({ art: 'fuehrt', dauer: davor ? 0.3 : 0.7, von: q.von, ort: wo, hoch: 0 });
          plan.push({ art: 'flug', dauer: 0.2, fest: true, von: q.von, ort: stelle, hoch: 0.4, schuss: true, block: true, kopf: q.art === 'kopfball', ...(q.graetsche && { rutscht: q.gegner, ab: 0 }) });
          if (!b.zug[i + 1]) plan.push({ art: 'flug', dauer: 0.5, fest: true, zu: b.halter ?? undefined, ort: m(b.ball.x, b.ball.y), hoch: 0.6 }); wo = stelle; continue;
        }
        const tor = q.ausgang === 'tor', pfosten = q.ausgang === 'pfosten', rechts = q.x > 0.5, keeper = q.ausgang === 'gehalten' ? [...this.figuren.values()].find(f => f.team !== q.team && f.m.pos === 'TW' && !f.geht) : undefined;
        if (q.elfmeter || (ausRuhe && q.art === 'schuss')) plan.push({ art: 'ruht', dauer: 0.7, von: undefined, zu: q.von, ort: wo, hoch: 0 });
        else if (q.art === 'schuss') plan.push({ art: 'fuehrt', dauer: davor && !davor.kurz ? 0.22 : 0.7, von: q.von, ort: davor && !davor.kurz ? m(davor.x, davor.y) : { x: grenze(wo.x + vor * 3, 4, LAENGE - 4), y: wo.y }, hoch: 0 });
        plan.push({ art: 'flug', dauer: q.freistoss ? 0.55 : q.elfmeter ? 0.42 : grenze(weit(wo, ort) / 52, 0.22, 0.5), fest: true, von: q.von, zu: keeper?.id, ort: keeper ? ort : pfosten ? { x: rechts ? LAENGE - 0.2 : 0.2, y: ort.y } : { x: rechts ? LAENGE + (tor ? 1.4 : 3) : tor ? -1.4 : -3, y: ort.y }, hoch: q.freistoss ? 3 : q.ausgang === 'vorbei' ? 2.2 : 0.8, schuss: true, kopf: q.art === 'kopfball' });
        if (tor && q.zurueck && b.zug[i + 1]?.art === 'abseits') plan.push({ art: 'steht', dauer: 1.2, fest: true, ort, hoch: 0 });
        else if (tor) plan.push({ art: 'jubel', dauer: q.zurueck ? 1.2 : q.elfmeter ? 1.7 : 2.3, fest: true, von: q.von, ort: { x: rechts ? LAENGE - 6 : 6, y: ort.y < BREITE / 2 ? 4 : BREITE - 4 }, hoch: 0 });
        else if (pfosten) plan.push({ art: 'flug', dauer: 0.5, fest: true, zu: b.ruhe ? undefined : b.halter ?? undefined, ort: b.ruhe ? { x: rechts ? LAENGE + 3 : -3, y: ort.y + (ort.y < BREITE / 2 ? -5 : 5) } : m(b.ball.x, b.ball.y), hoch: 0.6, text: 'Pfosten' });
        else plan.push({ art: 'ruht', dauer: 0.5, fest: true, von: keeper?.id, ort: keeper ? ort : { x: rechts ? LAENGE + 3 : -3, y: ort.y }, hoch: 0 });
        continue;
      }
      if (q.art === 'dribbling') {
        const ziel = q.aus ? { x: ort.x, y: grenze(ort.y, BREITE * 0.07, BREITE * 0.93) } : ort; plan.push({ art: 'fuehrt', dauer: 1.5, von: q.von, ort: ziel, hoch: 0, gegner: q.gegner, ok: q.ok, ...(q.graetsche && { rutscht: q.gegner, ab: q.ok ? 0.5 : 0.8 }) });
        if (q.aus) plan.push({ art: 'flug', dauer: 0.3, von: q.von, ort: { x: ort.x + vor * 2, y: ort.y < BREITE / 2 ? -0.6 : BREITE + 0.6 }, hoch: 0 });
        else if (!q.ok && q.gegner) plan.push({ art: 'flug', dauer: 0.18, von: q.von, zu: q.gegner, ort, hoch: 0 }, { art: 'fuehrt', dauer: 0.4, von: q.gegner, ort: { x: ort.x - vor * 5, y: ort.y }, hoch: 0 });
        wo = ort; continue;
      }
      // Ein Verteidiger klärt mit dem Kopf oder einem langen Schlag, dabei ändert sich der Ballbesitz oft nicht.
      if (q.art === 'klaerung') {
        plan.push({ art: 'flug', dauer: q.an ? 0.7 : 0.5, fest: true, von: q.von, zu: q.an, ort: q.an ? ort : { x: ort.x > LAENGE / 2 ? LAENGE + 2.5 : -2.5, y: ort.y }, hoch: q.an ? 3 : 1.4, kopf: davor?.art === 'flanke' || davor?.art === 'lang', spann: true });
        if (q.an) this.laeufe.set(q.an, ort); wo = ort; continue;
      }
      // Kurze Pässe gehen dorthin, wo der Mitspieler gerade wirklich steht, ein Stück in seinen Lauf.
      if (q.kurz && q.an) {
        const an = this.figuren.get(q.an), z2 = an ? { x: grenze(an.x * 0.55 + ort.x * 0.45 + vor, 2, LAENGE - 2), y: grenze(an.y * 0.55 + ort.y * 0.45, 2, BREITE - 2) } : ort, lang = weit(wo, z2);
        plan.push(ausRuhe ? { art: 'ruht', dauer: 0.4, zu: q.von, ort: wo, hoch: 0 } : { art: 'fuehrt', dauer: 0.2, von: q.von, ort: { x: grenze(wo.x + vor * 1.5, 3, LAENGE - 3), y: wo.y }, hoch: 0 }, { art: 'flug', dauer: grenze(lang / 45, 0.26, 0.6), fest: true, von: q.von, zu: q.an, ort: z2, hoch: lang > 30 ? 3 : 0 });
        if (!b.zug[i + 1]) plan.push({ art: 'fuehrt', dauer: 0.2, von: q.an, ort: { x: z2.x + vor, y: z2.y }, hoch: 0 }); wo = z2; continue;
      }
      const aussen = ausRuhe ? wo : q.art === 'flanke' && wo.y > 3 && wo.y < BREITE - 3 ? { x: grenze(wo.x + vor * 7, 6, LAENGE - 6), y: wo.y < BREITE / 2 ? Math.min(wo.y, 8) : Math.max(wo.y, BREITE - 8) } : { x: grenze(wo.x + vor * 4, 4, LAENGE - 4), y: wo.y + (z.next() - 0.5) * 6 };
      plan.push(ausRuhe ? { art: 'ruht', dauer: 0.5, zu: q.von, ort: wo, hoch: 0 } : { art: 'fuehrt', dauer: 0.5, von: q.von, ort: aussen, hoch: 0 });
      if (q.aus) { plan.push({ art: 'flug', dauer: 0.55, fest: true, von: q.von, ort: { x: ort.x, y: ort.y < BREITE / 2 ? -0.6 : BREITE + 0.6 }, hoch: 0.8, ...(q.graetsche && { rutscht: q.gegner, ab: 0.5 }) }); if (q.an) this.laeufe.set(q.an, ort); if (q.gegner) this.laeufe.set(q.gegner, ort); wo = ort; continue; }
      const zu = q.ok ? q.an : q.gegner, lang = weit(aussen, ort);
      plan.push({ art: 'flug', dauer: q.art === 'flanke' ? 0.75 : q.art === 'lang' ? 0.9 : grenze(lang / 48, 0.3, 0.8), fest: true, von: q.von, zu, ort, hoch: q.art === 'flanke' ? 5 : q.art === 'lang' ? 7 : lang > 32 ? 3 : q.art === 'steil' ? 0.6 : 0, spann: q.art === 'flanke' || q.art === 'lang', ...(q.graetsche && { rutscht: q.gegner, ab: 0.45 }) });
      if (q.an) this.laeufe.set(q.an, ort); if (!q.ok && q.gegner) this.laeufe.set(q.gegner, ort);
      if (b.zug[i + 1]?.art === 'behandlung') { this.laeufe.set(q.an!, ort); wo = ort; continue; }
      if (zu && !b.zug[i + 1]) plan.push({ art: 'fuehrt', dauer: 0.35, von: zu, ort: { x: grenze(ort.x + (q.ok ? vor : -vor) * 3, 3, LAENGE - 3), y: ort.y }, hoch: 0 });
      wo = ort;
    }
    // Die Führphasen füllen die Zeit, die nach Pässen und Schüssen übrig bleibt.
    const fest = plan.reduce((s, a) => s + (a.fest ? a.dauer : 0), 0), frei = plan.reduce((s, a) => s + (a.fest ? 0 : a.dauer), 0), k = frei ? Math.max(0.25, dauer - fest) / frei : 1;
    for (const a of plan) if (!a.fest) a.dauer *= k;
    if (b.zug.some(q => q.ausgang === 'tor' && !q.zurueck) || b.pause) this.anstoss = !this.schiessen;
    this.plan = plan; this.seit = 0; this.beginne();
  }
  private beginne() {
    const a = this.plan[0]; this.flug = null; if (!a) return; this.leere(); this.jubel = null;
    if (a.text) this.meldung = { text: a.text, ton: a.ton ?? 'normal' }; if (a.karte) this.karte = { id: a.von!, farbe: a.karte }; if (a.linie) this.linie = this.ball.x; if (a.liegt) this.liegt = a.liegt;
    if (a.art === 'fuehrt' || a.art === 'flug') { this.fest = null; this.sperre = null; this.ecke = false; if (a.art === 'flug' && !a.schuss) this.mauer = null; }
    // Im Elfmeterschießen gehen alle ruhig an ihren Platz, der nächste Schütze vom Mittelkreis zum Punkt.
    this.wege = this.schiessen && a.text === 'Elfmeter' ? new Map([...this.figuren.values()].map(f => [f.id, { x: f.x, y: f.y }])) : null;
    if (a.frei) this.sperre = { ort: { ...a.ort }, r: a.frei, team: a.fuer ?? this.figuren.get(a.zu ?? '')?.team ?? this.besitz };
    if (a.art === 'ruht' && a.zu) { this.fest = { ...a.ort }; if (a.text) this.ecke = a.text === 'Ecke'; if (a.text === 'Freistoß') this.stelleMauer(a.ort); if (a.text === 'Elfmeter') { this.strafe = a.ort.x > LAENGE / 2 ? 1 : -1; this.schuetze = a.zu; } } this.start = { x: this.ball.x, y: this.ball.y };
    if (a.art === 'flug') { const f = a.zu ? this.figuren.get(a.zu) : undefined; a.dauer = Math.max(a.dauer, weit(this.start, f ?? a.ort) / 80); this.flug = { von: this.start, schuss: !!a.schuss, dauer: a.dauer, kopf: !!a.kopf, spann: !!a.spann, block: !!a.block }; this.besitzer = null; } else if (a.art === 'fuehrt') this.besitzer = a.von!; else if (a.art === 'jubel') { this.jubel = this.figuren.get(a.von!)?.team ?? null; this.besitzer = null; }
  }
  /** Vor direkten Freistößen in Tornähe stellen sich vier Verteidiger in die Mauer. */
  private stelleMauer(o: Ort) {
    const s = this.besitz ? -1 : 1, tor = { x: s > 0 ? LAENGE : 0, y: BREITE / 2 }, d = weit(o, tor); if (d > 34 || Math.abs(o.y - tor.y) > 20) return;
    const e = { x: (tor.x - o.x) / d, y: (tor.y - o.y) / d }, ort = { x: o.x + e.x * 9.15, y: o.y + e.y * 9.15 };
    this.mauer = { ort, quer: { x: -e.y, y: e.x }, ids: [...this.figuren.values()].filter(f => f.team !== this.besitz && !f.geht && f.m.pos !== 'TW').sort((x, y) => weit(x, ort) - weit(y, ort)).slice(0, 4).map(f => f.id) };
  }
  private beende() {
    const a = this.plan.shift()!; this.seit = Math.min(0.1, this.seit - a.dauer); // Der Rest des Bildes zählt schon zum nächsten Abschnitt, sonst hinkt die Szene nach.
    if (a.zu) { this.besitzer = a.zu; const f = this.figuren.get(a.zu); if (f) this.besitz = f.team; }
    this.beginne();
  }

  /** Grundposition: Formation, verschoben mit dem Ball, dazu Eigenheiten des Spielstils. */
  private grundort(f: Figur, ball: Ort, besitz: 0 | 1 | null): Ort {
    const q = f.m, bx = f.team ? 1 - ball.x / LAENGE : ball.x / LAENGE, by = f.team ? 1 - ball.y / BREITE : ball.y / BREITE; let x: number, y: number;
    if (q.pos === 'TW') { x = 0.025 + bx * (0.07 + q.lauf.x * 2); y = 0.5 + (by - 0.5) * 0.16; }
    else if (besitz === null) { x = Math.min(0.47, q.x * 0.6 + 0.02); y = q.y; }
    else {
      const am = besitz === f.team, v = this.vorgaben?.[f.team], hinten = q.x < 0.36, tief = am && bx > 0.32 ? Math.max(0, Math.sin(this.uhr * 1.5 + f.phase)) * 0.05 * q.lauf.tiefe * q.x : 0;
      x = grenze(q.x * 0.72 + bx * 0.46 - 0.12 + (am ? 0.07 + q.lauf.x + tief : -0.05 + (this.pressing[f.team] ?? 0) * (0.02 + q.x * 0.05)) + (v ? v.linie * (hinten ? 0.055 : am ? 0.015 : 0.03) + (am && !hinten ? v.umschalten * 0.012 + v.risiko * 0.012 : 0) : 0) + (this.ausrichtung[f.team] ?? 0) * (hinten ? 0.012 : 0.03), 0.06, 0.95);
      y = 0.5 + (q.y - 0.5) * (am ? 0.93 + (v?.breite ?? 0) * 0.09 : 0.74 + (v?.breite ?? 0) * 0.05) + (by - 0.5) * 0.22 + (am ? q.lauf.innen * Math.sign(0.5 - q.y) : 0);
      x += Math.sin(this.uhr * 0.9 + f.phase * 3) * 0.012; y += Math.cos(this.uhr * 0.75 + f.phase * 5) * 0.022;
    }
    return { x: (f.team ? 1 - x : x) * LAENGE, y: grenze(f.team ? 1 - y : y, 0.03, 0.97) * BREITE };
  }

  /** Lässt die Szene um `dt` Sekunden weiterlaufen. */
  schritt(dt: number) { for (let r = Math.min(dt, 0.5); r > 1e-6; r -= 0.025) this.teilschritt(Math.min(r, 0.025)); }
  private teilschritt(dt: number) {
    this.uhr += dt;
    if (this.gleit) {
      const g = this.gleit; g.seit += dt; const t = Math.min(1, g.seit / GLEITEN / 0.95), e = t * t * (3 - 2 * t), misch = ([p, q]: [Ort, Ort]) => ({ x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e });
      for (const [id, w] of g.ziele) { const f = this.figuren.get(id); if (f) Object.assign(f, misch(w)); } this.ball = { ...misch(g.ball), h: 0 }; if (t >= 1) this.beendeGleiten(); return;
    }
    this.seit += dt; const a = this.plan[0] as Abschnitt | undefined, u = a ? Math.min(1, this.seit / a.dauer) : 1, folge = this.plan.find(x => x.art === 'flug' && x.zu);
    this.fokus.x += (this.ball.x - this.fokus.x) * Math.min(1, dt * 3.2); this.fokus.y += (this.ball.y - this.fokus.y) * Math.min(1, dt * 3.2);
    const alle = [...this.figuren.values()], da = alle.filter(f => !f.geht), steht = this.plan.length === 0 && this.besitzer === null;
    // Die zwei nächsten Verteidiger gehen auf den Ball, einer stellt, einer sichert.
    const jagd = da.filter(f => f.team !== this.besitz && f.m.pos !== 'TW').sort((x, y) => weit(x, this.ball) - weit(y, this.ball)); if (a?.gegner) { const i = jagd.findIndex(f => f.id === a.gegner); if (i > 0) jagd.unshift(...jagd.splice(i, 1)); }
    if (a?.rutscht && !this.rutschen.has(a.rutscht) && u >= (a.ab ?? 0)) { const f = this.figuren.get(a.rutscht); if (f && weit(f, this.ball) < 9) { const d = weit(f, this.ball) || 1; this.rutschen.set(f.id, { seit: 0, x: (this.ball.x - f.x) / d, y: (this.ball.y - f.y) / d }); } }
    for (const [id, x] of this.rutschen) { x.seit += dt; if (x.seit > RUTSCHT) this.rutschen.delete(id); }
    const druck = this.pressing[1 - this.besitz] + (this.vorgaben?.[1 - this.besitz].gegenpressing ?? 0) * (this.seitWechsel < 2.5 ? 1 : 0); if (this.besitz !== this.letzterBesitz) { this.letzterBesitz = this.besitz; this.seitWechsel = 0; } else this.seitWechsel += dt;
    for (const f of alle) {
      let ziel = steht ? this.grundort(f, this.ball, null) : this.grundort(f, this.fokus, this.besitz), eile = 0.62; const eigen = f.team ? LAENGE : 0, sonder = f.geht ? null : this.sonderplatz(f), eck = f.geht ? null : this.eckenplatz(f);
      const weg = this.wege?.get(f.id); if (weg && sonder) { const e = Math.min(1, u * 1.1), k = e * e * (3 - 2 * e); f.x = weg.x + (sonder.x - weg.x) * k; f.y = weg.y + (sonder.y - weg.y) * k; f.vx = f.vy = 0; continue; }
      const rut = this.rutschen.get(f.id); if (rut) { const n = Math.max(0, 1 - rut.seit / RUTSCHT * 1.5) * 13; f.vx = rut.x * n; f.vy = rut.y * n; f.x = grenze(f.x + f.vx * dt, 0.5, LAENGE - 0.5); f.y = grenze(f.y + f.vy * dt, 0.5, BREITE - 0.5); continue; }
      if (this.liegt.includes(f.id)) { f.vx *= 0.8; f.vy *= 0.8; continue; }
      if (f.geht) { ziel = { x: f.x, y: -4 }; eile = 0.7; if (f.y < -1.5) this.figuren.delete(f.id); }
      else if (sonder && a?.art !== 'jubel') { ziel = sonder; eile = this.strafe && f.id === this.schuetze ? 1.4 : f.m.pos === 'TW' ? 1.1 : 0.9; }
      else if (eck && a?.art !== 'steht') { ziel = eck; eile = 1; }
      else if (a?.art === 'steht') eile = 0.22;
      else if (a?.art === 'jubel') {
        const s = this.figuren.get(a.von!);
        if (f.id === a.von) { ziel = a.ort; eile = 0.8; } else if (s && f.team === s.team && f.m.pos !== 'TW') { ziel = { x: s.x + Math.cos(f.phase) * 4, y: s.y + Math.sin(f.phase) * 4 }; eile = 0.75; } else eile = 0.25;
      } else if (a?.art === 'fuehrt' && f.id === a.von) {
        const quer = a.gegner && a.ok !== undefined ? Math.sin(this.seit * 7) * (1.2 + 2.2 * (f.m.trick ?? 0.5)) : 0; ziel = { x: a.ort.x, y: a.ort.y + quer }; eile = a.gegner ? 0.95 : 0.85;
        if (weit(f, this.ball) > FUSS) { ziel = { x: this.ball.x, y: this.ball.y }; eile = 1.2; } // erst den liegenden Ball holen
      } else if (a && a.zu === f.id) { ziel = a.ort; eile = a.art === 'ruht' ? 1.35 : 1.1; }
      else if (!a && this.fest && f.id === this.besitzer) ziel = this.fest;
      else if (this.anlauf.has(f.id) && !steht && a && a.gegner !== f.id) { const o = weit(this.anlauf.get(f.id)!, this.ball) < 12 ? this.ball : this.anlauf.get(f.id)!; ziel = { x: o.x + Math.sign(eigen - o.x) * 2.5, y: o.y }; eile = 1.05; }
      else if (f.id !== this.besitzer && this.laeufe.has(f.id) && (folge?.zu === f.id || !folge)) { ziel = this.laeufe.get(f.id)!; eile = 1; }
      else if (f === jagd[0] && !steht) {
        const vorbei = a?.ok && u > 0.55, weg = a?.gegner === f.id || druck >= 0 ? 1.6 : 5; ziel = vorbei ? { x: f.x, y: f.y } : { x: this.ball.x + Math.sign(eigen - this.ball.x) * weg, y: this.ball.y }; eile = a?.gegner === f.id && a.ok === undefined ? 1.4 : 0.95;
      } else if (f === jagd[1] && !steht) { ziel = druck < 0 ? ziel : { x: this.ball.x + Math.sign(eigen - this.ball.x) * (druck > 0 ? 4 : 7), y: (this.ball.y * 2 + ziel.y) / 3 }; eile = druck > 0 ? 0.95 : 0.8; }
      else if (f === jagd[2] && druck > 0 && !steht) { ziel = { x: this.ball.x + Math.sign(eigen - this.ball.x) * 9, y: (this.ball.y + ziel.y) / 2 }; eile = 0.9; }
      else if (f.m.pos === 'TW') { if (a?.schuss && f.team !== this.besitz) { ziel = { x: Math.abs(eigen - 1.5), y: grenze(a.ort.y, BREITE * 0.43, BREITE * 0.57) }; eile = 1.2; } }
      else if (f.team !== this.besitz && Math.abs(this.fokus.x - eigen) < 42 && f.m.x < 0.55) {
        // In Tornähe deckt jeder Verteidiger den nächsten Angreifer, auf der Seite zum eigenen Tor.
        let n: Figur | null = null, d = 13; for (const g of da) if (g.team !== f.team) { const e = weit(g, ziel); if (e < d) { d = e; n = g; } }
        if (n) { ziel = { x: (ziel.x + (n.x + Math.sign(eigen - n.x) * 2) * 1.4) / 2.4, y: (ziel.y + n.y * 1.4) / 2.4 }; eile = 0.78; }
      }
      if (!f.geht && this.sperre) { const z2 = this.gesperrt(f, ziel); if (z2 !== ziel) { ziel = z2; eile = weit(f, this.sperre.ort) < this.sperre.r ? 1.5 : Math.max(eile, 1); } else if (f.team !== this.sperre.team && weit(f, this.sperre.ort) < this.sperre.r) eile = 1.5; }
      if (!f.geht) ziel = { x: grenze(ziel.x, 0.5, LAENGE - 0.5), y: grenze(ziel.y, 0.5, BREITE - 0.5) };
      const dx = ziel.x - f.x, dy = ziel.y - f.y, d = Math.hypot(dx, dy) || 1, v = Math.min(hoechsttempo(f.m) * eile, d * 4.5), ax = dx / d * v - f.vx, ay = dy / d * v - f.vy, al = Math.hypot(ax, ay) || 1, k = Math.min(1, antritt(f.m) * dt / al);
      f.vx += ax * k; f.vy += ay * k; f.x += f.vx * dt; f.y += f.vy * dt;
    }
    for (let i = 0; i < da.length; i++) for (let j = i + 1; j < da.length; j++) { const p = da[i], q = da[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.1; if (d < 2.6) { const s = (2.6 - d) * dt * 4 / d; p.x -= dx * s; p.y -= dy * s; q.x += dx * s; q.y += dy * s; } }
    for (const f of da) { f.x = grenze(f.x, -2, LAENGE + 2); f.y = grenze(f.y, -2, BREITE + 2); }

    if (a?.art === 'flug') {
      const f = a.zu ? this.figuren.get(a.zu) : undefined, e = 1 - (1 - u) ** 1.5, zx = f ? f.x : a.ort.x, zy = f ? f.y : a.ort.y;
      this.ball.x = this.start.x + (zx - this.start.x) * e; this.ball.y = this.start.y + (zy - this.start.y) * e; this.ball.h = a.hoch * 4 * u * (1 - u);
    } else {
      this.ball.h = 0; const vor = this.ball.x, f = this.besitzer ? this.figuren.get(this.besitzer) : undefined, n = f ? Math.hypot(f.vx, f.vy) : 0;
      if (a?.art === 'steht') { /* Der Ball ist tot. */ } else if (a?.art === 'ruht' && !a.von) { this.ball.x = this.start.x + (a.ort.x - this.start.x) * u; this.ball.y = this.start.y + (a.ort.y - this.start.y) * u; } else if (this.fest && !a) { this.ball.x = this.fest.x; this.ball.y = this.fest.y; } else if (f && weit(f, this.ball) < FUSS) this.ziehe({ x: f.x + (n > 1 ? f.vx / n : f.team ? -1 : 1) * 1.7, y: f.y + (n > 1 ? f.vy / n : 0) * 1.7 }, dt);
      if (vor >= 0 && vor <= LAENGE) this.ball.x = grenze(this.ball.x, 0.4, LAENGE - 0.4); // am Fuß bleibt der Ball im Feld
    }
    if (a && this.seit >= a.dauer) this.beende();
  }
  private ziehe(o: Ort, dt: number) { const k = 1 - Math.exp(-dt * 16); this.ball.x += (o.x - this.ball.x) * k; this.ball.y += (o.y - this.ball.y) * k; }
}
