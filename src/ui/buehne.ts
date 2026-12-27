/**
 * Bewegungsablauf der 2D-Ansicht. Der Spielkern sagt, wer was mit welchem Erfolg versucht. Hier entsteht daraus eine flüssige Szene:
 * Alle Spieler laufen ständig mit eigenem Tempo und eigener Beschleunigung, der Ball fliegt zwischen ihnen. Am Ergebnis ändert sich nichts.
 * Einheiten: Meter (105 mal 68, aus Sicht des Heimteams) und Sekunden bei einfachem Tempo.
 */
import type { Spielbild } from '../ansichten.ts';
import { streuwert, Zufall } from '../kern/zufall.ts';

export const LAENGE = 105, BREITE = 68;
export interface Ort { x: number; y: number }
type Mann = Spielbild['teams'][0]['elf'][0];
export interface Figur extends Ort { id: string; team: 0 | 1; m: Mann; vx: number; vy: number; phase: number; geht: boolean }
interface Abschnitt {
  art: 'fuehrt' | 'flug' | 'ruht' | 'jubel'; dauer: number; von?: string; zu?: string; ort: Ort; hoch: number;
  /** Gegenspieler im Duell und ob der Ballführende es gewinnt */
  gegner?: string; ok?: boolean; schuss?: boolean; fest?: boolean;
}
/** Wie lange ein Spielzug zu sehen ist und ab wann sein Ergebnis feststeht. Vorher darf die Anzeige nichts verraten. */
export function zeiten(b: Pick<Spielbild, 'zug'>): { dauer: number; sichtbar: number } {
  const s = b.zug.find(z => z.ausgang), foul = b.zug.at(-1)?.art === 'foul';
  if (s?.ausgang === 'tor') return { dauer: 5.2, sichtbar: 3.2 };
  if (s) return { dauer: b.zug.at(-1)!.art === 'ecke' ? 3.9 : 3.4, sichtbar: 2.9 };
  return foul ? { dauer: 2.4, sichtbar: 0.7 } : { dauer: 2.6, sichtbar: 0 };
}
/** Bis zu diesem Abstand hat ein Spieler den Ball am Fuß. */
const FUSS = 5;
const grenze = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), weit = (a: Ort, b: Ort) => Math.hypot(a.x - b.x, a.y - b.y);
export const hoechsttempo = (m: Pick<Mann, 'tempo'>) => 13 + (m.tempo - 45) * 0.26;
const antritt = (m: Pick<Mann, 'antritt'>) => 34 + (m.antritt - 45) * 1.1;

export class Buehne {
  figuren = new Map<string, Figur>(); ball = { x: LAENGE / 2, y: BREITE / 2, h: 0 }; besitzer: string | null = null; besitz: 0 | 1 = 0;
  /** Laufender Pass oder Schuss, für die Spur hinter dem Ball */
  flug: { von: Ort; schuss: boolean } | null = null; jubel: 0 | 1 | null = null;
  private plan: Abschnitt[] = []; private seit = 0; private uhr = 0; private start: Ort = { x: 0, y: 0 }; private fokus: Ort = { x: LAENGE / 2, y: BREITE / 2 };
  private schrittNr = -1; private laeufe = new Map<string, Ort>(); private anstoss = false;

  /** true, solange noch etwas vom aktuellen Spielzug zu sehen ist. */
  get laeuft() { return this.plan.length > 0; }

  setze(b: Spielbild) {
    const erste = this.schrittNr < 0;
    const da = new Set<string>();
    b.teams.forEach((t, i) => t.elf.forEach(m => {
      da.add(m.id); const f = this.figuren.get(m.id); if (f) { f.m = m; f.geht = false; return; }
      const g: Figur = { id: m.id, team: i as 0 | 1, m, x: LAENGE / 2 + (i ? 4 : -4), y: -1.5, vx: 0, vy: 0, phase: (streuwert(m.id) >>> 0) % 628 / 100, geht: false };
      if (erste) Object.assign(g, this.grundort(g, b.schritt === 0 ? { x: LAENGE / 2, y: BREITE / 2 } : { x: b.ball.x * LAENGE, y: b.ball.y * BREITE }, null));
      this.figuren.set(m.id, g); // Eingewechselte laufen von der Seitenlinie ein.
    }));
    for (const f of this.figuren.values()) if (!da.has(f.id)) f.geht = true;
    if (b.schritt === this.schrittNr) return; // nur Wechsel oder Taktik
    const sprung = !erste && b.schritt !== this.schrittNr + 1; this.schrittNr = b.schritt;
    if (erste || sprung) { this.plan = []; this.besitzer = b.halter; this.besitz = b.besitz; this.ball = { x: b.ball.x * LAENGE, y: b.ball.y * BREITE, h: 0 }; this.jubel = null; this.flug = null; this.anstoss = b.halter === null; return; }
    // Was vom letzten Zug noch offen ist, wird übersprungen. Der Ball bleibt, wo er ist.
    const letzter = this.plan.filter(a => a.zu || a.von).at(-1); if (letzter) this.besitzer = letzter.zu ?? letzter.von ?? null;
    if (this.anstoss) { this.ball = { x: LAENGE / 2, y: BREITE / 2, h: 0 }; this.besitzer = null; this.anstoss = false; }
    this.plane(b);
  }

  private plane(b: Spielbild) {
    const z = new Zufall(streuwert(`${b.id}/${b.schritt}`)), plan: Abschnitt[] = [], { dauer } = zeiten(b), m = (x: number, y: number): Ort => ({ x: x * LAENGE, y: y * BREITE });
    this.jubel = null; this.laeufe.clear();
    if (b.zug[0]) this.besitz = b.zug[0].team;
    let wo: Ort = { x: this.ball.x, y: this.ball.y };
    for (const [i, q] of b.zug.entries()) {
      const ort = m(q.x, q.y), vor = q.team ? -1 : 1, davor = b.zug[i - 1]; if (!this.figuren.has(q.von)) continue;
      // Liegt der Ball nicht beim Ausführenden, wandert er zuerst dorthin (Anstoß, Einwurf, Freistoß).
      if (i === 0 && this.besitzer !== q.von) { const f = this.figuren.get(q.von)!; plan.push({ art: 'flug', dauer: 0.3, zu: q.von, ort: { x: (wo.x + f.x) / 2, y: (wo.y + f.y) / 2 }, hoch: 0 }); }
      if (q.art === 'foul') { plan.push({ art: 'fuehrt', dauer: 0.7, fest: true, von: q.von, ort: wo, hoch: 0, gegner: q.gegner }, { art: 'ruht', dauer: 0.9, von: q.von, ort: wo, hoch: 0 }); continue; }
      if (q.art === 'ecke') { plan.push({ art: 'ruht', dauer: 0.5, fest: true, zu: q.von, ort: m(grenze(q.x, 0.005, 0.995), grenze(q.y, 0.01, 0.99)), hoch: 0 }); continue; }
      if (q.art === 'schuss' || q.art === 'kopfball') {
        const tor = q.ausgang === 'tor', keeper = q.ausgang === 'gehalten' ? [...this.figuren.values()].find(f => f.team !== q.team && f.m.pos === 'TW' && !f.geht) : undefined;
        if (q.art === 'schuss') plan.push({ art: 'fuehrt', dauer: davor ? 0.22 : 0.7, von: q.von, ort: davor ? m(davor.x, davor.y) : { x: grenze(wo.x + vor * 4, 4, LAENGE - 4), y: wo.y }, hoch: 0 });
        plan.push({ art: 'flug', dauer: 0.42, fest: true, von: q.von, zu: keeper?.id, ort: keeper ? ort : { x: q.team ? (tor ? -1.4 : -3) : LAENGE + (tor ? 1.4 : 3), y: ort.y }, hoch: q.ausgang === 'vorbei' ? 2.2 : 0.8, schuss: true });
        if (tor) plan.push({ art: 'jubel', dauer: 2, fest: true, von: q.von, ort: { x: q.team ? 6 : LAENGE - 6, y: ort.y < BREITE / 2 ? 4 : BREITE - 4 }, hoch: 0 });
        else plan.push({ art: 'ruht', dauer: 0.4, fest: true, von: keeper?.id, ort, hoch: 0 });
        continue;
      }
      if (q.art === 'dribbling') {
        plan.push({ art: 'fuehrt', dauer: 1.5, von: q.von, ort, hoch: 0, gegner: q.gegner, ok: q.ok });
        if (!q.ok && q.gegner) plan.push({ art: 'flug', dauer: 0.18, von: q.von, zu: q.gegner, ort, hoch: 0 }, { art: 'fuehrt', dauer: 0.4, von: q.gegner, ort: { x: ort.x - vor * 5, y: ort.y }, hoch: 0 });
        wo = ort; continue;
      }
      // Kurze Ballstafette unter Nachbarn, bevor der entscheidende Pass kommt.
      if (i === 0 && b.zug.length < 3 && q.art === 'pass' && z.chance(0.65)) {
        const f = this.figuren.get(q.von)!, nah = [...this.figuren.values()].filter(x => x.team === q.team && !x.geht && x.id !== q.von && x.id !== q.an && x.m.pos !== 'TW' && weit(x, f) < 32).sort((x, y) => weit(x, f) - weit(y, f)).slice(0, 3);
        if (nah.length) { const n = z.aus(nah), vorne = { x: f.x + vor * 5, y: f.y + (z.next() - 0.5) * 8 }; plan.push({ art: 'fuehrt', dauer: 0.3, von: q.von, ort: vorne, hoch: 0 }, { art: 'flug', dauer: 0.34, fest: true, von: q.von, zu: n.id, ort: { x: n.x + vor * 3, y: n.y }, hoch: 0 }, { art: 'fuehrt', dauer: 0.22, von: n.id, ort: { x: n.x + vor * 5, y: n.y }, hoch: 0 }, { art: 'flug', dauer: 0.32, fest: true, von: n.id, zu: q.von, ort: vorne, hoch: 0 }); wo = vorne; }
      }
      const ecke = i === 0 && (wo.y < 2 || wo.y > BREITE - 2), aussen = ecke ? wo : q.art === 'flanke' && wo.y > 3 && wo.y < BREITE - 3 ? { x: grenze(wo.x + vor * 7, 6, LAENGE - 6), y: wo.y < BREITE / 2 ? Math.min(wo.y, 8) : Math.max(wo.y, BREITE - 8) } : { x: grenze(wo.x + vor * 4, 4, LAENGE - 4), y: wo.y + (z.next() - 0.5) * 6 };
      plan.push({ art: 'fuehrt', dauer: 0.5, von: q.von, ort: aussen, hoch: 0 });
      const zu = q.ok ? q.an : q.gegner, lang = weit(aussen, ort);
      plan.push({ art: 'flug', dauer: q.art === 'flanke' ? 0.75 : q.art === 'lang' ? 0.9 : grenze(lang / 48, 0.3, 0.75), fest: true, von: q.von, zu, ort, hoch: q.art === 'flanke' ? 5 : q.art === 'lang' ? 7 : q.art === 'steil' ? 0.6 : 0 });
      if (q.an) this.laeufe.set(q.an, ort); if (!q.ok && q.gegner) this.laeufe.set(q.gegner, ort);
      if (zu && !b.zug[i + 1]) plan.push({ art: 'fuehrt', dauer: 0.35, von: zu, ort: { x: grenze(ort.x + (q.ok ? vor : -vor) * 3, 3, LAENGE - 3), y: ort.y }, hoch: 0 });
      wo = ort;
    }
    // Die Führphasen füllen die Zeit, die nach Pässen und Schüssen übrig bleibt.
    const fest = plan.reduce((s, a) => s + (a.fest ? a.dauer : 0), 0), frei = plan.reduce((s, a) => s + (a.fest ? 0 : a.dauer), 0), k = frei ? Math.max(0.25, dauer - fest) / frei : 1;
    for (const a of plan) if (!a.fest) a.dauer *= k;
    if (b.zug.some(q => q.ausgang === 'tor') || b.pause) this.anstoss = true;
    this.plan = plan; this.seit = 0; this.beginne();
  }
  private beginne() {
    const a = this.plan[0]; this.flug = null; if (!a) return; this.start = { x: this.ball.x, y: this.ball.y };
    if (a.art === 'flug') { this.flug = { von: this.start, schuss: !!a.schuss }; this.besitzer = null; } else if (a.art === 'fuehrt') this.besitzer = a.von!; else if (a.art === 'jubel') { this.jubel = this.figuren.get(a.von!)?.team ?? null; this.besitzer = null; }
  }
  private beende() {
    const a = this.plan.shift()!; this.seit = 0;
    if (a.zu) { this.besitzer = a.zu; const f = this.figuren.get(a.zu); if (f) this.besitz = f.team; }
    this.beginne();
  }

  /** Grundposition: Formation, verschoben mit dem Ball, dazu Eigenheiten des Spielstils. */
  private grundort(f: Figur, ball: Ort, besitz: 0 | 1 | null): Ort {
    const q = f.m, bx = f.team ? 1 - ball.x / LAENGE : ball.x / LAENGE, by = f.team ? 1 - ball.y / BREITE : ball.y / BREITE; let x: number, y: number;
    if (q.pos === 'TW') { x = 0.025 + bx * (0.07 + q.lauf.x * 2); y = 0.5 + (by - 0.5) * 0.16; }
    else if (besitz === null) { x = Math.min(0.47, q.x * 0.6 + 0.02); y = q.y; }
    else {
      const am = besitz === f.team, tief = am && bx > 0.32 ? Math.max(0, Math.sin(this.uhr * 1.5 + f.phase)) * 0.05 * q.lauf.tiefe * q.x : 0;
      x = grenze(q.x * 0.72 + bx * 0.46 - 0.12 + (am ? 0.07 + q.lauf.x + tief : -0.05), 0.06, 0.95);
      y = 0.5 + (q.y - 0.5) * (am ? 0.94 : 0.74) + (by - 0.5) * 0.22 + (am ? q.lauf.innen * Math.sign(0.5 - q.y) : 0);
      x += Math.sin(this.uhr * 0.9 + f.phase * 3) * 0.012; y += Math.cos(this.uhr * 0.75 + f.phase * 5) * 0.022;
    }
    return { x: (f.team ? 1 - x : x) * LAENGE, y: grenze(f.team ? 1 - y : y, 0.03, 0.97) * BREITE };
  }

  /** Lässt die Szene um `dt` Sekunden weiterlaufen. */
  schritt(dt: number) { for (let r = Math.min(dt, 0.5); r > 1e-6; r -= 0.025) this.teilschritt(Math.min(r, 0.025)); }
  private teilschritt(dt: number) {
    this.uhr += dt; this.seit += dt; const a = this.plan[0] as Abschnitt | undefined, u = a ? Math.min(1, this.seit / a.dauer) : 1, folge = this.plan.find(x => x.art === 'flug' && x.zu);
    this.fokus.x += (this.ball.x - this.fokus.x) * Math.min(1, dt * 3.2); this.fokus.y += (this.ball.y - this.fokus.y) * Math.min(1, dt * 3.2);
    const alle = [...this.figuren.values()], da = alle.filter(f => !f.geht), steht = this.plan.length === 0 && this.besitzer === null;
    // Die zwei nächsten Verteidiger gehen auf den Ball, einer stellt, einer sichert.
    const jagd = da.filter(f => f.team !== this.besitz && f.m.pos !== 'TW').sort((x, y) => weit(x, this.ball) - weit(y, this.ball)); if (a?.gegner) { const i = jagd.findIndex(f => f.id === a.gegner); if (i > 0) jagd.unshift(...jagd.splice(i, 1)); }
    for (const f of alle) {
      let ziel = steht ? this.grundort(f, this.ball, null) : this.grundort(f, this.fokus, this.besitz), eile = 0.62; const eigen = f.team ? LAENGE : 0;
      if (f.geht) { ziel = { x: f.x, y: -4 }; eile = 0.7; if (f.y < -1.5) this.figuren.delete(f.id); }
      else if (a?.art === 'jubel') {
        const s = this.figuren.get(a.von!);
        if (f.id === a.von) { ziel = a.ort; eile = 0.8; } else if (s && f.team === s.team && f.m.pos !== 'TW') { ziel = { x: s.x + Math.cos(f.phase) * 4, y: s.y + Math.sin(f.phase) * 4 }; eile = 0.75; } else eile = 0.25;
      } else if (a?.art === 'fuehrt' && f.id === a.von) {
        const quer = a.gegner && a.ok !== undefined ? Math.sin(this.seit * 7) * 2.4 : 0; ziel = { x: a.ort.x, y: a.ort.y + quer }; eile = a.gegner ? 0.95 : 0.85;
        if (weit(f, this.ball) > FUSS) { ziel = { x: this.ball.x, y: this.ball.y }; eile = 1.2; } // erst den liegenden Ball holen
      } else if (a && a.zu === f.id) { ziel = a.ort; eile = 1.1; }
      else if (f.id !== this.besitzer && this.laeufe.has(f.id) && (folge?.zu === f.id || !folge)) { ziel = this.laeufe.get(f.id)!; eile = 1; }
      else if (f === jagd[0] && !steht) {
        const vorbei = a?.ok && u > 0.55; ziel = vorbei ? { x: f.x, y: f.y } : { x: this.ball.x + Math.sign(eigen - this.ball.x) * 1.6, y: this.ball.y }; eile = 0.95;
      } else if (f === jagd[1] && !steht) { ziel = { x: this.ball.x + Math.sign(eigen - this.ball.x) * 7, y: (this.ball.y * 2 + ziel.y) / 3 }; eile = 0.8; }
      else if (f.m.pos === 'TW') { if (a?.schuss && f.team !== this.besitz) { ziel = { x: Math.abs(eigen - 1.5), y: grenze(a.ort.y, BREITE * 0.43, BREITE * 0.57) }; eile = 1.2; } }
      else if (f.team !== this.besitz && Math.abs(this.fokus.x - eigen) < 42 && f.m.x < 0.55) {
        // In Tornähe deckt jeder Verteidiger den nächsten Angreifer, auf der Seite zum eigenen Tor.
        let n: Figur | null = null, d = 13; for (const g of da) if (g.team !== f.team) { const e = weit(g, ziel); if (e < d) { d = e; n = g; } }
        if (n) { ziel = { x: (ziel.x + (n.x + Math.sign(eigen - n.x) * 2) * 1.4) / 2.4, y: (ziel.y + n.y * 1.4) / 2.4 }; eile = 0.78; }
      }
      if (!f.geht) ziel = { x: grenze(ziel.x, 0.5, LAENGE - 0.5), y: grenze(ziel.y, 0.5, BREITE - 0.5) };
      const dx = ziel.x - f.x, dy = ziel.y - f.y, d = Math.hypot(dx, dy) || 1, v = Math.min(hoechsttempo(f.m) * eile, d * 4.5), ax = dx / d * v - f.vx, ay = dy / d * v - f.vy, al = Math.hypot(ax, ay) || 1, k = Math.min(1, antritt(f.m) * dt / al);
      f.vx += ax * k; f.vy += ay * k; f.x += f.vx * dt; f.y += f.vy * dt;
    }
    for (let i = 0; i < da.length; i++) for (let j = i + 1; j < da.length; j++) { const p = da[i], q = da[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.1; if (d < 2.6) { const s = (2.6 - d) * dt * 4 / d; p.x -= dx * s; p.y -= dy * s; q.x += dx * s; q.y += dy * s; } }

    if (a?.art === 'flug') {
      const f = a.zu ? this.figuren.get(a.zu) : undefined, e = 1 - (1 - u) ** 1.5, zx = f ? f.x : a.ort.x, zy = f ? f.y : a.ort.y;
      this.ball.x = this.start.x + (zx - this.start.x) * e; this.ball.y = this.start.y + (zy - this.start.y) * e; this.ball.h = a.hoch * 4 * u * (1 - u);
    } else {
      this.ball.h = 0; const vor = this.ball.x, f = this.besitzer ? this.figuren.get(this.besitzer) : undefined, n = f ? Math.hypot(f.vx, f.vy) : 0;
      if (a?.art === 'ruht' && !a.von) { this.ball.x = this.start.x + (a.ort.x - this.start.x) * u; this.ball.y = this.start.y + (a.ort.y - this.start.y) * u; } else if (f && weit(f, this.ball) < FUSS) this.ziehe({ x: f.x + (n > 1 ? f.vx / n : f.team ? -1 : 1) * 1.7, y: f.y + (n > 1 ? f.vy / n : 0) * 1.7 }, dt);
      if (vor >= 0 && vor <= LAENGE) this.ball.x = grenze(this.ball.x, 0.4, LAENGE - 0.4); // am Fuß bleibt der Ball im Feld
    }
    if (a && this.seit >= a.dauer) this.beende();
  }
  private ziehe(o: Ort, dt: number) { const k = 1 - Math.exp(-dt * 16); this.ball.x += (o.x - this.ball.x) * k; this.ball.y += (o.y - this.ball.y) * k; }
}
