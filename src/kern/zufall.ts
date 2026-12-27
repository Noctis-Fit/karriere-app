/** Wiederholbarer Zufall: gleicher Startwert ergibt immer dieselbe Folge. */
export class Zufall {
  s: number;
  constructor(s: number) { this.s = s | 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Ganzzahl von a bis b, beide eingeschlossen. */
  zahl(a: number, b: number) { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p: number) { return this.next() < p; }
  /** Näherungsweise normalverteilt, Mittel 0, Streuung 1. */
  normal() { return (this.next() + this.next() + this.next() + this.next() - 2) * 1.732; }
  aus<T>(l: readonly T[]): T { return l[Math.floor(this.next() * l.length)]; }
  gewichtet<T>(l: readonly T[], g: (x: T) => number): T {
    const w = new Array<number>(l.length); let summe = 0;
    for (let i = 0; i < l.length; i++) summe += w[i] = Math.max(0, g(l[i]));
    let r = this.next() * summe;
    for (let i = 0; i < l.length; i++) { r -= w[i]; if (r <= 0) return l[i]; }
    return l[l.length - 1];
  }
}
/** Fester Zahlenwert aus einem Text, zum Ableiten eigener Zufallsfolgen. */
export function streuwert(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h | 0;
}
