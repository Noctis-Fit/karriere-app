/**
 * Eine Spielszene in Echtzeit, in die man selbst eingreift: Ballphysik, Mitspieler, Abwehr und Torwart.
 * Unabhängig vom berechneten Spiel und ohne Grafik. Die eigene Mannschaft greift immer auf das Tor bei x = 52,5 an, z läuft quer, y nach oben (Meter).
 * Am Ball läuft die Zeit fast nicht weiter, bis Richtung, Stärke und Trefferpunkt feststehen. Danach rechnet die Szene mit normaler Geschwindigkeit.
 */
import type { Aussehen } from '../kern/typen.ts';
import type { Chancenergebnis, Szenenart } from '../kern/selbst.ts';
import { Zufall } from '../kern/zufall.ts';

/** Werte von 0 bis 1, `tempo` und `antritt` von 1 bis 100 */
export interface Kicker { id: string; name: string; nr?: number | null; pos: string; cm?: number | null; aussehen?: Aussehen; tempo: number; antritt: number; trick: number; pass: number; schuss: number; kopf: number; halten: number }
export type Chancenart = Szenenart;
/** Vorgaben aus einem laufenden Spiel */
export interface Vorgabe { am?: string; ziel?: string | null; seite?: 1 | -1; /** Wie oft die Szene zum Tor führen soll */ quote?: number }
export type Ausgang = 'tor' | 'gehalten' | 'geklaert' | 'verloren' | 'vorbei' | 'aus' | 'abseits' | 'vertan';
export type Phase = 'wahl' | 'treffen' | 'spiel' | 'aus';
export type Tat = { art: 'schuss' | 'pass' | 'kopfball' | 'graetsche' | 'faellt' | 'finte' | 'jubel'; /** Zeit des Ballkontakts oder Beginn */ t: number; bis: number; wucht: number } | { art: 'parade'; t: number; bis: number; wucht: number; seite: number; hoch: number; haelt: boolean };
export interface Mann { m: Kicker; team: 0 | 1; tw: boolean; x: number; z: number; vx: number; vz: number; blick: number; /** Gelaufener Weg für die Schrittphase */ weg: number; /** Laufziel */ zx: number; zz: number; eile: number; /** Bis dahin bleibt der Spieler stehen */ steht: number; tat: Tat | null; /** Steht in der Mauer */ mauer: boolean; /** Laufweg ohne Ball */ lx: number; lz: number }

export const TORLINIE = 52.5, PFOSTEN = 3.66, LATTE = 2.44, RADIUS = 0.112;
/** Wer einspringt, wenn die gesuchte Position fehlt: der Offensivste */
const VORN = ['ST', 'LA', 'RA', 'OM', 'LM', 'RM', 'ZM', 'DM', 'LV', 'RV', 'IV', 'TW'], H = 1 / 120, ANLAUF = 0.3, SPRUNG = 0.28, REIHE = 1 / 30;
const klemme = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x)), weich = (a: number, b: number, x: number) => { const t = klemme(0, 1, (x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const drehung = (d: number) => d - Math.round(d / 2 / Math.PI) * 2 * Math.PI;

/** Flugzustand: Ort, Geschwindigkeit und Effet. Positives Effet zieht den Ball in Flugrichtung gesehen nach +z, wenn er nach +x fliegt. */
export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; effet: number }
/** Rechnet den freien Ball einen Zeitschritt weiter: Schwerkraft, Luftwiderstand, Effet, Aufspringen und Rollen. */
export function fliege(b: Ball, d: number) {
  const v = Math.hypot(b.vx, b.vy, b.vz), luft = 0.011 * v, vx = b.vx, vz = b.vz; b.vx += (-luft * vx - b.effet * vz) * d; b.vz += (-luft * vz + b.effet * vx) * d; b.vy += (-9.81 - luft * b.vy) * d; b.effet *= 1 - 0.25 * d;
  b.x += b.vx * d; b.y += b.vy * d; b.z += b.vz * d;
  if (b.y < RADIUS) { b.y = RADIUS; if (b.vy < -0.9) { b.vy *= -0.58; b.vx *= 0.86; b.vz *= 0.86; b.effet *= 0.5; } else { b.vy = 0; const w = Math.hypot(b.vx, b.vz), n = Math.max(0, w - 1.7 * d); if (w > 0) { b.vx *= n / w; b.vz *= n / w; } b.effet *= 1 - 1.5 * d; } }
}

type Platz = [pos: string, x: number, z: number, laufX: number, laufZ: number];
interface Vorlage { titel: string; hinweis: string; ball: Platz; an: Platz[]; ab: [number, number][]; /** Ruhender Ball */ ruht?: boolean; nah?: boolean }
export const VORLAGEN: Record<Chancenart, Vorlage> = {
  steil: { titel: 'Lücke in der Abwehr', hinweis: 'Spiel den Pass in den Lauf', ball: ['OM ZM DM', 22, 3, 0, 0], an: [['ST', 32, -3, 46, -4], ['LA LM LV', 30, -20, 45, -13], ['RA RM RV', 29, 21, 44, 14], ['ZM DM OM', 16, -7, 26, -6]], ab: [[35, -7.5], [35.5, 2], [34, 12], [34.5, -17], [27, -1], [25, 9]] },
  allein: { titel: 'Allein vor dem Tor', hinweis: 'Schieß oder leg quer', ball: ['ST', 36, -4, 0, 0], an: [['LA LM OM', 32, -15, 44, -9], ['OM ZM', 29, 7, 43, 5]], ab: [[33.2, -6.5], [33.5, 1.8], [31, 11], [32, -11.5]], nah: true },
  flanke: { titel: 'Frei am Flügel', hinweis: 'Triff den Ball tief für eine Flanke', ball: ['RA LA RM LM', 42, 25, 0, 0], an: [['ST', 41, 4, 47, 1.5], ['LA RA OM', 40, -9, 46.5, -5.5], ['OM ZM', 34, 7, 41.5, 5], ['RV LV ZM', 32, 21, 37, 20]], ab: [[45.5, 20.5], [44.5, 6], [44.8, -1], [44, -9], [38, 11], [36, 2]] },
  distanz: { titel: 'Platz zum Abziehen', hinweis: 'Schieß aus der Distanz oder such den Mitspieler', ball: ['ZM DM OM', 29, 6, 0, 0], an: [['ST', 39, -2, 44, -2], ['OM LA', 32, -9, 39, -9], ['RA RM', 36, 19, 42, 15]], ab: [[34.5, 3], [41, 2], [41, -4], [40, -12], [40, 14], [33.5, -6]] },
  freistoss: { titel: 'Freistoß', hinweis: 'Über die Mauer oder um sie herum', ball: ['*', 30, 6, 0, 0], an: [['ST', 41, -5, 47, -3], ['IV', 41, 9, 47, 5], ['IV', 40.5, -9, 46.5, -6]], ab: [[42.3, -4], [42.3, 8.5], [42, -8.5], [42, 3]], ruht: true, nah: true },
  elfmeter: { titel: 'Elfmeter', hinweis: 'Such dir eine Ecke aus', ball: ['*', 41.5, 0, 0, 0], an: [['ST', 34.5, -8, 40, -5], ['OM', 33.5, 5, 39, 4], ['LA', 34, 11, 40, 8]], ab: [[35, -5], [34.6, 7.5], [34.2, 1.5], [35, -11]], ruht: true, nah: true },
  konter: { titel: 'Konter', hinweis: 'Schick deine Stürmer oder lauf selbst', ball: ['OM ZM DM', 6, 2, 0, 0], an: [['ST', 17, -8, 38, -6], ['RA RM LA', 14, 15, 37, 12], ['LA LM', 10, -20, 32, -17]], ab: [[25, -4], [26, 7], [3, -2], [4, 9], [22, -15]] },
  rueckraum: { titel: 'An der Grundlinie', hinweis: 'Leg zurück oder bring den Ball vors Tor', ball: ['LA RA LM RM', 47, 14, 0, 0], an: [['ST', 45.5, 2, 49, 1.2], ['OM ZM', 36, 4, 41.5, 4], ['RA LA', 43, -9, 48, -5]], ab: [[48, 10], [47.8, 4], [47.5, -2.5], [41.5, -1], [43, 9]] },
};
/** Rufname für kurze Anzeigen. Ein angehängtes Junior ist kein Nachname. */
export const rufname = (n: string) => { const l = n.split(' '); return l.length > 1 && /^(j[uú]nior|jr\.?)$/i.test(l.at(-1)!) ? l.at(-2)! : l.at(-1)!; };
export const GRUND: Record<Ausgang, string> = { tor: '', gehalten: 'Der Torwart war am Ball', geklaert: 'Die Abwehr war mit dem Kopf zuerst da', verloren: 'Ein Gegner war am Ball', vorbei: 'Der Schuss ging am Tor vorbei', aus: 'Der Ball hat das Feld verlassen', abseits: 'Dein Mitspieler stand beim Abspiel zu weit vorn', vertan: 'Die Abwehr steht wieder' };
export const TEXT: Record<Ausgang, string> = { tor: 'Tor!', gehalten: 'Gehalten!', geklaert: 'Geklärt', verloren: 'Ball verloren', vorbei: 'Vorbei', aus: 'Im Aus', abseits: 'Abseits', vertan: 'Chance vertan' };

/** Trefferquoten eines geübten Fingers bei Schwere -1, -0,5, 0, 0,5 und 1, gemessen mit dem Testspieler aus test/chance.test.ts (je 150 Szenen) */
const QUOTEN: Record<Chancenart, number[]> = { steil: [0.61, 0.59, 0.48, 0.34, 0.16], allein: [0.87, 0.82, 0.72, 0.58, 0.45], flanke: [0.52, 0.47, 0.33, 0.15, 0.1], distanz: [0.59, 0.5, 0.41, 0.34, 0.26], freistoss: [0.15, 0.13, 0.09, 0.06, 0.05], elfmeter: [0.95, 0.91, 0.79, 0.59, 0.52], konter: [0.39, 0.3, 0.21, 0.14, 0.12], rueckraum: [0.74, 0.63, 0.55, 0.41, 0.36] };
/** Schwere, bei der die Szene etwa so oft zum Tor führt wie gewünscht */
export const schwereFuer = (art: Chancenart, quote: number) => { const l = QUOTEN[art]; let i = l.findIndex(q => q <= quote); if (i < 0) return 1.15; if (!i) return -1; return (i - 1 + (l[i - 1] - quote) / (l[i - 1] - l[i])) / 2 - 1; };

export class Chance {
  leute: Mann[] = []; ball: Ball = { x: 0, y: RADIUS, z: 0, vx: 0, vy: 0, vz: 0, effet: 0 }; phase: Phase = 'wahl'; /** Eigener Spieler am Ball oder vor dem Kopfball */ am: Mann; ausgang: Ausgang | null = null; pfosten = false; linie: number | null = null;
  /** Der Ball kommt hoch: Es folgt ein Kopfball */ kopf = false; /** Spielzeit in Sekunden */ zeit = 0; kontakte = 0; schuetze: Mann | null = null; vorlage: Mann | null = null; endet = 0; readonly z: Zufall; readonly v: Vorlage; readonly seite: 1 | -1; /** 0 ist normal, darüber sind Torwart und Abwehr wacher, darunter schläfriger */ readonly schwere: number; /** Letzter Abschluss, solange die eigene Mannschaft den Ball nicht wieder hat */ versuch: { f: Mann; kopf: boolean } | null = null;
  private haelt = true; private rest = 0; private bahn: number[] = []; private bahnzeit = 0; private abschuss = 0; private geprueft = new Set<Mann>(); private abseits = new Set<Mann>(); private letzter: Mann | null = null; private plan: { f: Mann; t: number } | null = null; private lauf: { x: number; z: number; bis: number } | null = null;
  private stoss: { t: number; winkel: number; kraft: number; tx: number; ty: number } | null = null; private wahl = { winkel: 0, kraft: 0 }; private torwart: { t: number; haelt: boolean; faengt: boolean; quer: number } | null = null; private imNetz = false; private freiSeit = 0; private ruht: boolean; private jaeger: Mann[] = [];
  constructor(readonly art: Chancenart, readonly teams: [Kicker[], Kicker[]], saat: number, vor: Vorgabe = {}) {
    const z = this.z = new Zufall(saat), v = this.v = VORLAGEN[art], s = this.seite = vor.seite ?? (z.chance(0.5) ? 1 : -1), frei = [teams[0].filter(k => k.pos !== 'TW'), teams[1].filter(k => k.pos !== 'TW')], um = () => v.ruht ? 0 : (z.next() - 0.5) * 2.4; this.ruht = !!v.ruht; this.schwere = vor.quote === undefined ? 0 : schwereFuer(art, vor.quote); if (vor.am && frei[0].length && !frei[0].some(k => k.id === vor.am)) vor = { ...vor, am: undefined };
    const nimm = (team: 0 | 1, pos: string, id?: string | null): Kicker | undefined => { const l = frei[team]; if (!l.length) return; const fest = id ? l.findIndex(k => k.id === id) : -1, i = fest >= 0 ? fest : pos === '*' ? l.indexOf([...l].sort((a, b) => b.schuss - a.schuss)[0]) : pos.split(' ').map(p => l.findIndex(k => k.pos === p)).find(k => k >= 0) ?? l.reduce((n, k, j) => VORN.indexOf(k.pos) < VORN.indexOf(l[n].pos) ? j : n, 0); return l.splice(i, 1)[0]; };
    const stelle = (m: Kicker, team: 0 | 1, x: number, q: number, lx = x, lz = q): Mann => { const f: Mann = { m, team, tw: m.pos === 'TW', x, z: q, vx: 0, vz: 0, blick: team ? -Math.PI / 2 : Math.PI / 2, weg: z.next() * 3, zx: x, zz: q, eile: 0.8, steht: 0, tat: null, mauer: false, lx, lz }; this.leute.push(f); return f; };
    // Vom Flügel kommen die Rollen links und rechts je nach Seite.
    const pos = (p: string) => s > 0 ? p : p.replace(/\b([LR])(?=[AMV]\b)/g, x => x === 'L' ? 'R' : 'L');
    const [bp, bx, bz] = v.ball; const ziel = frei[0].findIndex(k => k.id === vor.ziel && k.id !== vor.am), fuer = ziel >= 0 ? frei[0].splice(ziel, 1)[0] : null; this.am = stelle(nimm(0, pos(bp), vor.am) ?? fuer ?? teams[0][0], 0, bx + um(), bz * s + (art === 'elfmeter' ? 0 : um())); const b = this.ball; b.x = this.am.x + (v.ruht ? 0.6 : 0.5); b.z = this.am.z;
    v.an.forEach(([p, x, q, lx, lz], i) => { const m = !i && fuer && fuer !== this.am.m ? fuer : nimm(0, pos(p)); if (m) stelle(m, 0, x + um(), q * s + um(), lx, lz * s); });
    const ab = frei[1].sort((a, c) => 'IV RV LV DM ZM'.indexOf(c.pos) >= 0 && 'IV RV LV DM ZM'.indexOf(a.pos) < 0 ? 1 : 'IV RV LV DM ZM'.indexOf(a.pos) - 'IV RV LV DM ZM'.indexOf(c.pos)); for (const [x, q] of v.ab) if (ab.length) stelle(ab.shift()!, 1, x + um(), q * s + um());
    if (art === 'freistoss') { const w = Math.atan2(PFOSTEN * 0.45 * Math.sign(b.z || 1) - b.z, TORLINIE - b.x); for (let i = 0; i < 4 && ab.length; i++) { const f = stelle(ab.shift()!, 1, b.x + Math.cos(w) * 9.15 - Math.sin(w) * (i - 1.5) * 0.62, b.z + Math.sin(w) * 9.15 + Math.cos(w) * (i - 1.5) * 0.62); f.mauer = true; } }
    const tw = teams[1].find(k => k.pos === 'TW') ?? teams[1][0]; stelle(tw, 1, 51, 0).tw = true; const t = this.leute.at(-1)!; [t.x, t.z] = this.torwartort(); for (const f of this.leute) f.blick = Math.atan2(b.x - f.x, b.z - f.z); this.am.blick = this.nachTor(); this.am.vx = v.ruht ? 0 : 3; if (v.ruht) this.am.x -= 0.4; this.ordne();
  }
  get torhueter() { return this.leute.find(f => f.tw)!; }
  /** Vorletzter Verteidiger, der Ball oder die Mittellinie: Wer beim Abspiel davor steht, ist im Abseits. */
  abseitslinie() { return Math.max(0, this.ball.x, this.leute.filter(f => f.team).map(f => f.x).sort((a, b) => b - a)[1] ?? 0); }
  private nachTor() { return Math.atan2(TORLINIE - this.am.x, -this.am.z); }
  private torwartort(): [number, number] { const b = this.ball; if (this.art === 'elfmeter' && !this.kontakte) return [TORLINIE - 0.25, 0]; const dx = b.x - TORLINIE, dz = b.z, w = Math.hypot(dx, dz) || 1, raus = klemme(0.7, 5.5, w > 32 ? 4.5 : w > 21 ? 2.4 : 5.8 - Math.abs(w - 13) * 0.42); return [Math.min(TORLINIE - 0.4, TORLINIE + dx / w * raus), klemme(-4.2, 4.2, dz / w * raus)]; }
  /** Steht ein Mitspieler gerade im Abseits? */
  imAbseits(f: Mann) { return !f.team && f !== this.am && f.x > this.abseitslinie() + 0.1; }
  /** Verteilt Laufwege und Gegenspieler neu, sobald ein eigener Spieler am Ball ist. */
  private ordne() {
    if (this.kontakte) for (const f of this.leute) if (!f.team && f !== this.am) { const vorn = Math.min(48.5, Math.max(f.x + 3, this.am.x + 6 + this.z.next() * 6)); f.lx = vorn; f.lz = klemme(-24, 24, f.z * (vorn > 38 ? 0.6 : 0.88) + (this.z.next() - 0.5) * 3); if (Math.abs(f.lz - this.am.z) < 5 && Math.abs(f.lx - this.am.x) < 7) f.lz += f.z > this.am.z ? 5 : -5; }
  }

  /** Richtung (0 ist genau nach +x, positiv nach +z) und Stärke 0 bis 1 */
  ziele(winkel: number, kraft: number) { if (this.phase !== 'wahl' || this.ausgang) return; this.wahl = { winkel, kraft: klemme(0.05, 1, kraft) }; this.phase = 'treffen'; }
  zurueck() { if (this.phase === 'treffen') this.phase = 'wahl'; }
  /** Der Wert, der über den gewählten Stoß entscheidet */
  koennen(winkel = this.wahl.winkel, kraft = this.wahl.kraft) { return this.kopf ? this.am.m.kopf : this.istSchuss(winkel, kraft) ? this.am.m.schuss : this.am.m.pass; }
  private istSchuss(w: number, kraft: number) { const b = this.ball, d = TORLINIE - b.x, q = b.z + Math.tan(w) * d; return kraft > 0.45 && Math.cos(w) > 0.2 && d < 42 && Math.abs(q) < PFOSTEN + 3; }
  /** Trefferpunkt am Ball von -1 bis 1, aus Sicht des Schützen: rechts getroffen dreht nach links, tief getroffen steigt der Ball. */
  triff(tx: number, ty: number) {
    if (this.phase !== 'treffen') return; const { winkel, kraft } = this.wahl, q = this.koennen(), f = this.am, eng = this.druck(); const streu = (1 - q) * 0.16 + 0.02 + eng * 0.05;
    this.stoss = { t: this.kopf ? SPRUNG : ANLAUF, winkel: winkel + this.z.normal() * ((1 - q) * 0.045 + 0.006 + eng * 0.012), kraft, tx: klemme(-1, 1, tx + this.z.normal() * streu), ty: klemme(-1, 1, ty + this.z.normal() * streu) };
    f.tat = { art: this.kopf ? 'kopfball' : this.istSchuss(winkel, kraft) || kraft > 0.6 ? 'schuss' : 'pass', t: this.zeit + this.stoss.t, bis: this.zeit + this.stoss.t + 0.5, wucht: 0.6 + 0.4 * kraft }; this.phase = 'spiel'; this.lauf = null;
  }
  /** Gegner in der Nähe, 0 bis 1 */
  /** Ergebnis für das laufende Spiel */
  get ergebnis(): Chancenergebnis {
    const a = this.ausgang, v = this.versuch, id = (f: Mann | null | undefined) => f && !f.team ? f.m.id : null, kopf = !!v?.kopf; if (a === 'tor') { const s = id(this.schuetze), w = id(this.vorlage); return { ausgang: 'tor', schuetze: s, vorlage: w === s ? null : w, kopf }; }
    if (a === 'abseits') return { ausgang: 'abseits', schuetze: id(this.leute.find(f => this.abseits.has(f))), vorlage: null, kopf: false }; if (!v) return { ausgang: 'verloren', schuetze: id(this.letzter ?? this.am), vorlage: null, kopf: false };
    return { ausgang: this.pfosten ? 'pfosten' : a === 'gehalten' ? 'gehalten' : a === 'vorbei' || a === 'aus' && !this.abgefaelscht ? 'vorbei' : 'geblockt', schuetze: v.f.m.id, vorlage: id(this.vorlage) === v.f.m.id ? null : id(this.vorlage), kopf };
  }
  private abgefaelscht = false;
  private druck() { return klemme(0, 1, 1.6 - Math.min(...this.leute.filter(f => f.team && !f.tw).map(f => Math.hypot(f.x - this.am.x, f.z - this.am.z)), 9) * 0.6); }
  /** Mit dem Ball am Fuß zu einem Punkt laufen, höchstens neun Meter weit */
  fuehre(x: number, z: number) { if (this.phase !== 'wahl' || this.kopf || this.ruht || this.ausgang) return false; const f = this.am, dx = x - f.x, dz = z - f.z, w = Math.hypot(dx, dz), n = Math.min(9, w) / (w || 1); if (w < 0.8) return false; this.lauf = { x: klemme(-50, 51.8, f.x + dx * n), z: klemme(-33.4, 33.4, f.z + dz * n), bis: this.zeit + 2.2 }; this.geprueft.clear(); this.phase = 'spiel'; return true; }

  /** Rechnet `dt` Sekunden Echtzeit weiter. */
  rechne(dt: number) { const f = this.phase === 'treffen' || this.phase === 'wahl' && (this.kopf || this.ruht) ? 0 : this.phase === 'wahl' ? 0.045 : 1; this.rest += Math.min(0.1, dt) * f; while (this.rest >= H) { this.rest -= H; this.schritt(); } }
  private ende(a: Ausgang) { if (this.ausgang) return; if (this.paraden && (a === 'verloren' || a === 'aus' || a === 'vorbei')) a = 'gehalten'; this.ausgang = a; this.phase = 'aus'; this.endet = this.zeit; this.lauf = null; if (a === 'tor') this.schuetze ??= this.letzter; if (a === 'tor') for (const f of this.leute) if (!f.team) f.tat = { art: 'jubel', t: this.zeit + this.z.next() * 0.35, bis: 1e9, wucht: 1 }; }

  private schritt() {
    this.zeit += H; const b = this.ball, t = this.zeit; for (const f of this.leute) if (f.tat && t > f.tat.bis) f.tat = null;
    if (this.stoss && (this.stoss.t -= H) <= 0) this.schlage();
    this.lenke(); for (const f of this.leute) this.bewege(f);
    if (this.haelt) {
      const f = this.am; if (!this.ruht) { const tippen = this.lauf ? 0.25 * (1 - 0.6 * f.m.trick) * (0.5 + 0.5 * Math.sin(f.weg * 3.2)) : 0, a = 0.52 + tippen, e = 1 - Math.exp(-H * 16); b.vx = f.vx; b.vz = f.vz; b.x += (f.x + Math.sin(f.blick) * a - b.x) * e + f.vx * H; b.z += (f.z + Math.cos(f.blick) * a - b.z) * e + f.vz * H; b.y += (RADIUS - b.y) * e; }
      if (this.lauf) { this.zweikampf(); const l = this.lauf; if (l && (Math.hypot(l.x - f.x, l.z - f.z) < 0.5 || t > l.bis)) { this.lauf = null; if (b.x > TORLINIE || Math.abs(b.z) > 34) this.ende('aus'); else this.nehme(f, true); } } return;
    }
    const vorX = b.x; if (this.imNetz) this.netz(); else { fliege(b, H); this.rahmen(); }
    if (!this.imNetz && vorX < TORLINIE + RADIUS && b.x >= TORLINIE + RADIUS && Math.abs(b.z) < PFOSTEN && b.y < LATTE) { this.imNetz = true; if (!this.ausgang) this.ende('tor'); }
    if (this.ausgang) return;
    if (b.x > TORLINIE + RADIUS) return this.ende(this.istNah() ? 'vorbei' : 'aus'); if (Math.abs(b.z) > 34 + RADIUS || b.x < -TORLINIE) return this.ende('aus');
    if (this.torwart && t >= this.torwart.t) this.halte(); if (this.ausgang || this.haelt) return;
    const p = this.plan; if (p && t >= p.t - SPRUNG && !this.stoss) { this.plan = null; const q = this.anBahn(p.t); if (q && Math.hypot(q[0] - p.f.x, q[2] - p.f.z) < 2.3) { if (this.abseits.has(p.f)) return this.pfeife(p.f); this.am = p.f; this.kopf = true; this.phase = 'wahl'; this.kontakte++; p.f.zx = q[0]; p.f.zz = q[2]; return; } }
    if (!this.stoss) this.beruehre(); if (!this.haelt && !this.stoss && t - this.freiSeit > 8) this.ende('vertan');
  }
  private istNah() { return this.schuetze !== null && Math.abs(this.ball.z) < 14; }
  private pfeife(f: Mann) { this.linie = this.linie ?? f.x; this.ende('abseits'); }

  /** Der Fuß oder der Kopf trifft den Ball. */
  private schlage() {
    const s = this.stoss!, b = this.ball, f = this.am; this.stoss = null;
    if (this.kopf) { const g = this.leute.filter(q => q.team && !q.tw && q.steht < this.zeit).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0], d = g ? Math.hypot(g.x - b.x, g.z - b.z) : 9; if (d < 1.2 && this.z.chance(klemme(0.06, 0.5, 0.2 + (g.m.kopf - f.m.kopf) * 0.6 + ((g.m.cm ?? 181) - (f.m.cm ?? 181)) * 0.01))) { g.tat = { art: 'kopfball', t: this.zeit, bis: this.zeit + 0.5, wucht: 1 }; this.kopf = false; b.vx = -9 - this.z.next() * 6; b.vz = (this.z.next() - 0.5) * 14; b.vy = 4; b.effet = 0; this.frei(g); this.ende('geklaert'); return; } }
    const hebt = s.ty < 0 ? -s.ty : 0, steigung = this.kopf ? 0.1 - 0.24 * s.ty + 0.32 * hebt : 0.035 + 0.62 * hebt ** 1.15 - (s.ty > 0 ? 0.03 * s.ty : 0), v = this.kopf ? 7 + 12 * s.kraft : (8 + 24 * s.kraft * (0.9 + 0.1 * f.m.schuss)) * (1 - 0.16 * hebt - 0.08 * Math.abs(s.tx)), w = s.winkel;
    b.vx = Math.cos(w) * Math.cos(steigung) * v; b.vz = Math.sin(w) * Math.cos(steigung) * v; b.vy = Math.sin(steigung) * v; b.effet = this.kopf ? 0 : -s.tx * 0.3; const war = this.kopf; this.kopf = false; this.ruht = false;
    // Abseits zählt im Augenblick des Abspiels.
    this.linie = this.abseitslinie(); this.abseits.clear(); for (const q of this.leute) if (!q.team && q !== f && q.x > this.linie + 0.1) this.abseits.add(q);
    this.schuetze = war || this.istSchuss(s.winkel, s.kraft) ? f : null; this.versuch = this.schuetze ? { f, kopf: war } : null; this.abgefaelscht = false; if (!war) this.kontakte++; this.vorlage = this.letzter !== f ? this.letzter : this.vorlage; this.letzter = f; this.frei(f); if (war) for (const g of this.leute) if (g.team && !g.tw && Math.hypot(g.x - b.x, g.z - b.z) < 1.4) this.geprueft.add(g);
  }
  /** Der Ball ist frei: Bahn vorausberechnen, und jeder entscheidet, wohin er läuft. */
  private frei(von: Mann | null) {
    this.haelt = false; this.freiSeit = this.zeit; this.abschuss = this.zeit; this.geprueft.clear(); if (von) this.geprueft.add(von); this.neueBahn();
  }
  private neueBahn() { const q = { ...this.ball }; this.bahn = []; this.bahnzeit = this.zeit; for (let i = 0; i < 480; i++) { if (i % 4 === 0) this.bahn.push(q.x, q.y, q.z); fliege(q, H); } this.plane(); }
  private anBahn(t: number): [number, number, number] | null { const i = Math.round((t - this.bahnzeit) / REIHE); return i < 0 || i * 3 >= this.bahn.length ? null : [this.bahn[i * 3], this.bahn[i * 3 + 1], this.bahn[i * 3 + 2]]; }
  static readonly spitze = (f: Mann) => 5.4 + f.m.tempo * 0.036;
  private weite(f: Mann, t: number, dx: number, dz: number) { if (t <= 0) return 0; const w = Math.hypot(dx, dz) || 1, vm = Chance.spitze(f), a = 4 + f.m.antritt * 0.045, v0 = klemme(-2, vm, (f.vx * dx + f.vz * dz) / w), ta = (vm - v0) / a; return t < ta ? v0 * t + a * t * t / 2 : v0 * ta + a * ta * ta / 2 + vm * (t - ta); }
  /** Frühester Punkt der Bahn, den der Spieler erreicht: Sekunden ab jetzt und Ort */
  private treffpunkt(f: Mann, reaktion: number, hoch: number): { t: number; x: number; y: number; z: number } | null { const l = this.bahn; for (let i = 0; i * 3 < l.length; i++) { const x = l[i * 3], y = l[i * 3 + 1], z = l[i * 3 + 2]; if (x > TORLINIE - 0.3 || Math.abs(z) > 33.8) return null; if (y > hoch) continue; const dx = x - f.x, dz = z - f.z, t = i * REIHE; if (Math.hypot(dx, dz) - 0.45 <= this.weite(f, t - reaktion, dx, dz)) return { t, x, y, z }; } return null; }
  private plane() {
    const b = this.ball, feld = this.leute.filter(f => !f.tw && f.steht < this.zeit + 0.3); this.plan = null; this.jaeger = []; this.torwart = null; this.planeTorwart(); const ziel = new Map<Mann, { t: number; x: number; y: number; z: number }>();
    for (const f of feld) if (!this.geprueft.has(f) || Math.hypot(b.vx, b.vz) < 9) { const vorn = !f.team && b.x > 30, p = this.treffpunkt(f, f.team ? 0.3 - 0.14 * this.schwere : 0.16, f.team || vorn ? 2.3 : 1.15); if (p) ziel.set(f, p); }
    const reihe = (team: 0 | 1) => [...ziel].filter(([f]) => f.team === team).sort((p, q) => p[1].t - q[1].t); const an = this.schuetze && this.torwart ? [] : reihe(0).slice(0, 1), ab = reihe(1).slice(0, 2);
    for (const [f, p] of [...an, ...ab]) { this.jaeger.push(f); f.zx = p.x; f.zz = p.z; f.eile = 1; } if (an[0] && an[0][1].y > 1.2 && an[0][1].t > SPRUNG) this.plan = { f: an[0][0], t: this.zeit + an[0][1].t };
  }
  private planeTorwart() {
    const k = this.torhueter, l = this.bahn, b = this.ball; if (k.steht > this.zeit) return; let quer = 0, hoch = 0, T = -1, tor = false;
    for (let i = 1; i * 3 < l.length; i++) { const x0 = l[i * 3 - 3], x1 = l[i * 3]; if (T < 0 && x0 < k.x - 0.35 && x1 >= k.x - 0.35) { const u = (k.x - 0.35 - x0) / (x1 - x0); T = (i - 1 + u) * REIHE; quer = l[i * 3 - 1] + (l[i * 3 + 2] - l[i * 3 - 1]) * u - k.z; hoch = l[i * 3 - 2] + (l[i * 3 + 1] - l[i * 3 - 2]) * u; } if (x0 < TORLINIE && x1 >= TORLINIE) { tor = Math.abs(l[i * 3 + 2]) < PFOSTEN + 0.7 && l[i * 3 + 1] < LATTE + 0.5; break; } }
    if (T < 0 || !tor || T > 3) return; const v = Math.hypot(b.vx, b.vz), g = k.m.halten, // Beim Elfmeter muss er sich vorher für eine Seite entscheiden.
      geraten = this.art === 'elfmeter' && this.kontakte <= 1 && Math.abs(quer) > 0.8, reaktion = geraten ? (this.z.chance(0.5) ? 0.02 : 0.45) : 0.27 - 0.1 * g + Math.min(0.06, Math.abs(b.effet) * 0.2), rest = T - reaktion;
    // Je mehr Zeit bleibt, desto weiter kommt er: erst der Sprung, bei langen Bällen noch Schritte davor.
    const reicht = 0.65 + klemme(0, 2.25, rest * (4.9 + g)) + Math.max(0, rest - 0.6) * 2.4 + 0.8 * this.schwere, eff = Math.hypot(quer, Math.max(0, hoch - 1.5) * 0.9), luft = reicht - eff, chance = hoch > 2.75 ? 0 : weich(-0.2, 0.75, luft) * Math.min(0.96, 0.74 + 0.2 * g + 0.15 * this.schwere) * (1 - klemme(0, 0.3, (v - 22) * 0.03)), haelt = this.z.chance(chance);
    this.torwart = { t: this.zeit + T, haelt, faengt: haelt && v < 20 && luft > 0.45, quer }; const ab = Math.max(0.02, Math.min(reaktion, T - 0.08), T - 0.62), weit = Math.abs(quer) > 0.8;
    k.tat = { art: 'parade', t: this.zeit + ab, bis: this.zeit + T, wucht: 1, seite: weit ? Math.sign(quer) : 0, hoch, haelt: haelt && v < 20 && luft > 0.45 }; k.zx = k.x; const w = Math.max(0, T - ab) * 8; k.zz = k.z + klemme(-w, w, weit ? Math.sign(quer) * Math.max(0, Math.min(haelt ? 9 : reicht * 0.9, Math.abs(quer)) - 1.7) : quer * (haelt ? 1 : 0.6));
  }
  private halte() {
    const k = this.torhueter, w = this.torwart!, b = this.ball; this.torwart = null; k.steht = this.zeit + (Math.abs(w.quer) > 0.8 ? 1.9 : 0.5); if (!w.haelt) return;
    if (w.faengt) { b.vx = b.vy = b.vz = 0; this.ende('gehalten'); return; }
    const s = Math.sign(w.quer) || (this.z.chance(0.5) ? 1 : -1), v = Math.hypot(b.vx, b.vz); b.vx = -(0.12 + this.z.next() * 0.25) * v; b.vz = s * (0.2 + this.z.next() * 0.35) * v; b.vy = 1 + this.z.next() * 3; b.effet = 0; this.schuetze = null; this.abseits.clear(); this.frei(k); this.plan = null; this.paraden++; if (this.art === 'elfmeter') this.ende('gehalten'); // Ein Elfmeter ist ein einzelner Schuss.
  }
  /** Abgewehrte Schüsse in dieser Szene */ paraden = 0;
  /** Pfosten und Latte werfen den Ball zurück. */
  private rahmen() {
    const b = this.ball, r = 0.06 + RADIUS; let traf = false; if (Math.abs(b.x - TORLINIE) > r) return;
    for (const p of [-PFOSTEN, PFOSTEN]) if (b.y < LATTE + 0.05) { const dx = b.x - TORLINIE, dz = b.z - p, d = Math.hypot(dx, dz); if (d < r && d > 0) { const nx = dx / d, nz = dz / d, n = b.vx * nx + b.vz * nz; if (n < 0) { b.vx -= 1.6 * n * nx; b.vz -= 1.6 * n * nz; b.x = TORLINIE + nx * r; b.z = p + nz * r; traf = true; } } }
    if (Math.abs(b.z) < PFOSTEN) { const dx = b.x - TORLINIE, dy = b.y - LATTE, d = Math.hypot(dx, dy); if (d < r && d > 0) { const nx = dx / d, ny = dy / d, n = b.vx * nx + b.vy * ny; if (n < 0) { b.vx -= 1.6 * n * nx; b.vy -= 1.6 * n * ny; b.x = TORLINIE + nx * r; b.y = LATTE + ny * r; traf = true; } } }
    if (traf) { this.pfosten = true; b.effet = 0; this.torwart = null; if (!this.ausgang) { this.schuetze = null; this.geprueft.clear(); this.neueBahn(); this.plan = null; } }
  }
  private netz() { const b = this.ball; fliege(b, H); const tief = TORLINIE + 0.95 + 0.95 * (1 - b.y / LATTE); if (b.x > tief) { b.x = tief; b.vx *= -0.12; b.vz *= 0.5; b.vy *= 0.6; } if (Math.abs(b.z) > PFOSTEN - 0.16) { b.z = Math.sign(b.z) * (PFOSTEN - 0.16); b.vz *= -0.15; } if (b.y > LATTE - 0.2) { b.y = LATTE - 0.2; b.vy = Math.min(0, b.vy); } if (b.x < TORLINIE + 0.3) { b.x = TORLINIE + 0.3; b.vx = Math.abs(b.vx) * 0.2; } }
  /** Wer kommt an den freien Ball? */
  private beruehre() {
    if (this.art === 'elfmeter' && this.leute.some(f => Math.hypot(f.x - this.ball.x, f.z - this.ball.z) < 0.9 && !this.geprueft.has(f) && !(f.tw && this.torwart))) return this.ende('vorbei');
    const b = this.ball, v = Math.hypot(b.vx, b.vz), nah = this.leute.map(f => ({ f, d: Math.hypot(f.x - b.x, f.z - b.z) })).filter(q => q.d < 1.4).sort((p, q) => p.d - q.d);
    for (const { f, d } of nah) {
      if (f.steht > this.zeit || this.geprueft.has(f) && this.zeit - this.abschuss < 0.45) continue;
      if (f.tw) { if (!this.torwart && d < 1.3 && b.y < 2.7 && f.x > TORLINIE - 16.5) { if (v < 24) { b.vx = b.vy = b.vz = 0; f.tat = { art: 'parade', t: this.zeit - 0.3, bis: this.zeit, wucht: 1, seite: 0, hoch: b.y, haelt: true }; return this.ende('gehalten'); } } continue; }
      if (f.team) {
        const schnell = v > 15, hoch = f.mauer ? 2.35 : b.y > 1.3 ? 2.25 : 2.05; if (b.y > hoch || d > (schnell ? 0.42 : 0.85) || this.geprueft.has(f)) continue; this.geprueft.add(f);
        if (b.y > 1.4 && !f.mauer && !this.z.chance(0.6)) continue;
        if (b.y > 1.4) { f.tat = { art: 'kopfball', t: this.zeit, bis: this.zeit + 0.5, wucht: 1 }; b.vx = -(4 + this.z.next() * 8); b.vz += (this.z.next() - 0.5) * 9; b.vy = 3; b.effet = 0; this.frei(f); return this.ende('geklaert'); }
        if (schnell) { if (this.z.chance(0.2 - 0.18 * this.schwere)) continue; b.vx *= -0.12 - this.z.next() * 0.3; b.vz = b.vz * 0.3 + (this.z.next() - 0.5) * 9; b.vy = this.z.next() * 3.5; b.effet = 0; this.abgefaelscht = true; this.schuetze = null; this.abseits.clear(); this.frei(f); this.plan = null; return; }
        this.am = f; b.vx = b.vz = 0; return this.ende('verloren');
      }
      if (this.plan || b.y > 1.25 || d > 0.9 || this.schuetze && this.torwart) continue; if (this.abseits.has(f)) return this.pfeife(f);
      // Ein scharfer Pass springt dem Empfänger leichter vom Fuß.
      if (v > 17 && !this.geprueft.has(f) && this.z.chance((v - 17) * 0.06 * (1.2 - f.m.pass))) { b.vx *= 0.35; b.vz = b.vz * 0.35 + (this.z.next() - 0.5) * 5; b.vy = 1.5; this.schuetze = null; this.frei(f); return; } return this.nehme(f, false);
    }
  }
  /** Ein eigener Spieler hat den Ball: Die nächste Entscheidung steht an. */
  private nehme(f: Mann, eigener: boolean) { if (!eigener) { this.vorlage = this.letzter !== f ? this.letzter : this.vorlage; } this.am = f; this.haelt = true; this.kopf = false; this.plan = null; this.torwart = null; this.schuetze = null; this.versuch = null; this.linie = null; this.jaeger = []; if (++this.kontakte > 12) return this.ende('vertan'); this.phase = 'wahl'; this.ordne(); }
  private zweikampf() {
    const f = this.am; for (const g of this.leute) { if (!g.team || g.steht > this.zeit || this.geprueft.has(g)) continue; const d = Math.hypot(g.x - this.ball.x, g.z - this.ball.z); if (g.tw ? d > 1.5 : d > 0.95) continue; this.geprueft.add(g); const p = g.tw ? 0.3 + 0.35 * f.m.trick : 0.28 + 0.52 * f.m.trick;
      if (this.z.chance(p)) { g.steht = this.zeit + 0.9; g.tat = { art: 'graetsche', t: this.zeit - 0.1, bis: this.zeit + 0.9, wucht: 1 }; f.tat = { art: 'finte', t: this.zeit - 0.05, bis: this.zeit + 0.5, wucht: 1 }; }
      else { if (g.tw) { this.ball.vx = this.ball.vz = 0; this.haelt = false; g.tat = { art: 'parade', t: this.zeit - 0.3, bis: this.zeit, wucht: 1, seite: 0, hoch: 0.2, haelt: true }; return this.ende('gehalten'); } this.am = g; f.tat = { art: 'faellt', t: this.zeit, bis: this.zeit + 1.6, wucht: 1 }; f.steht = this.zeit + 1.6; return this.ende('verloren'); } }
  }

  /** Legt die Laufziele aller Spieler fest. */
  private lenke() {
    const b = this.ball, linie = this.abseitslinie() - 0.5, frei = !this.haelt, still = this.ruht;
    for (const f of this.leute) {
      if (f.tw) { if (f.tat?.art !== 'parade' && !this.ausgang) { [f.zx, f.zz] = this.torwartort(); f.eile = 0.75; const lose = frei && Math.hypot(b.vx, b.vz) < 11 && b.x > 40 && Math.hypot(f.x - b.x, f.z - b.z) < 7; if (lose) { f.zx = b.x + b.vx * 0.3; f.zz = b.z + b.vz * 0.3; f.eile = 1; } } continue; }
      if (this.ausgang) { if (this.ausgang === 'tor' && !f.team && this.schuetze && f !== this.schuetze) { f.zx = this.schuetze.x - 1.4 * Math.sin(f.weg); f.zz = this.schuetze.z + 1.6 * (f.z > this.schuetze.z ? 1 : -1); f.eile = 0.7; } else { f.zx = f.x + f.vx * 0.2; f.zz = f.z + f.vz * 0.2; f.eile = 0.3; } continue; }
      if (f === this.am && (this.haelt || this.kopf || this.stoss)) { if (this.lauf) { f.zx = this.lauf.x; f.zz = this.lauf.z; f.eile = 0.88; } else if (this.stoss && !this.kopf) { f.zx = b.x - Math.cos(this.stoss.winkel) * 0.45; f.zz = b.z - Math.sin(this.stoss.winkel) * 0.45; f.eile = 0.45; } else if (!this.kopf) { f.zx = f.x + Math.sin(this.nachTor()) * 2; f.zz = f.z + Math.cos(this.nachTor()) * 2; f.eile = still ? 0 : 0.3; } continue; }
      if (still && !this.stoss || f.mauer && this.zeit - this.abschuss < 0.6) { f.eile = 0; continue; } if (frei && this.jaeger.includes(f)) continue;
      if (!f.team) { f.zx = frei ? f.lx : Math.min(f.lx, Math.max(f.x - 1, linie)); f.zz = f.lz; f.eile = this.lauf || frei ? 0.92 : 0.8; }
    }
    if (still && !this.stoss || this.ausgang) return;
    // Die Abwehr: Der Nächste stellt den Ballführenden, die anderen decken torseitig, wer übrig bleibt, sichert die Mitte.
    const ab = this.leute.filter(f => f.team && !f.tw && !(frei && this.jaeger.includes(f)) && !f.mauer), an = this.leute.filter(f => !f.team && f !== (this.haelt ? this.am : null)).sort((p, q) => q.x - p.x), offen = new Set(ab), decke = (f: Mann, x: number, z: number, e: number) => { f.zx = x; f.zz = z; f.eile = e; offen.delete(f); }, naechster = (x: number, z: number) => [...offen].sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
    if (this.haelt) { const g = naechster(b.x + 1.5, b.z * 0.95), w = Math.atan2(-b.z, TORLINIE - b.x); if (g) { const a = this.lauf ? 0.2 : 1.7; decke(g, b.x + Math.cos(w) * a + this.am.vx * 0.25, b.z + Math.sin(w) * a + this.am.vz * 0.25, this.lauf ? 1 : 0.7); } }
    for (const f of an) { const g = naechster(f.x + 1, f.z * 0.95); if (!g || Math.hypot(g.x - f.x, g.z - f.z) > 16) continue; const w = Math.atan2(-f.z, TORLINIE - f.x), zumBall = Math.atan2(b.z - f.z, b.x - f.x), eng = (f.x > 36 ? 1.1 : 1.9) - 0.4 * this.schwere; decke(g, Math.min(50, f.x + Math.cos(w) * eng + Math.cos(zumBall) * 0.5), f.z + Math.sin(w) * eng + Math.sin(zumBall) * 0.7, 0.82); }
    for (const g of [...offen]) decke(g, Math.min(47, Math.max(g.x, b.x + 7)), g.z * 0.6 + b.z * 0.15, 0.7);
  }
  private bewege(f: Mann) {
    const steht = f.steht > this.zeit, parade = f.tat?.art === 'parade' && !steht && this.zeit < f.tat.bis; if (parade) { const t = f.tat!, u = Math.max(H, t.bis - this.zeit); if (this.zeit >= t.t) { f.z += (f.zz - f.z) * Math.min(1, H / u); f.x += (f.zx - f.x) * Math.min(1, H / u); } f.vx = f.vz = 0; return; }
    const dx = f.zx - f.x, dz = f.zz - f.z, w = Math.hypot(dx, dz), vm = Chance.spitze(f) * f.eile * (f.tw ? 0.75 : 1), a = 4 + f.m.antritt * 0.045, soll = steht ? 0 : Math.min(vm, Math.sqrt(2 * a * Math.max(0, w - 0.08))), sx = w > 0.01 ? dx / w * soll : 0, sz = w > 0.01 ? dz / w * soll : 0, ex = sx - f.vx, ez = sz - f.vz, e = Math.hypot(ex, ez), n = Math.min(1, a * (steht ? 0.8 : 1.5) * H / (e || 1)); f.vx += ex * n; f.vz += ez * n; f.x += f.vx * H; f.z += f.vz * H; const v = Math.hypot(f.vx, f.vz); f.weg += v * H;
    // Beim Kopfball und beim Schuss steht der Spieler genau richtig, sonst schaut er in Laufrichtung oder zum Ball.
    if (this.kopf && f === this.am && this.stoss) { const e2 = Math.min(1, H / Math.max(H, this.stoss.t)), q = this.anBahn(this.zeit + this.stoss.t); if (q) { f.x -= f.vx * H; f.z -= f.vz * H; f.x += (q[0] - 0.12 - f.x) * e2; f.z += (q[2] - f.z) * e2; } }
    const zielblick = this.stoss && f === this.am ? Math.PI / 2 - this.stoss.winkel : v > 1.6 && !f.tw ? Math.atan2(f.vx, f.vz) : f === this.am && this.haelt && !f.team ? this.nachTor() : Math.atan2(this.ball.x - f.x, this.ball.z - f.z); f.blick += drehung(zielblick - f.blick) * (1 - Math.exp(-H * (this.stoss && f === this.am ? 14 : 8)));
  }
}
