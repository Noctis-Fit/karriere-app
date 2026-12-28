/** Farben beider Teams. Sind sie sich zu ähnlich, spielt das Gastteam in Weiß oder Schwarz. */
export function trikots(h: string, a: string): [string, string] {
  const z = (f: string) => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)), d = (p: string, q: string) => Math.hypot(...z(p).map((x, i) => x - z(q)[i]));
  return [h, d(h, a) > 150 ? a : d(h, '#f4f4f0') > 150 ? '#f4f4f0' : '#1b1b1f'];
}
