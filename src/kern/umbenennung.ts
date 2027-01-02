/**
 * Umstellung älterer Spielstände auf die Namen, die Medien, Netzwerke und erfundene Personen seit Version 4 tragen.
 * Die früheren Namen stehen hier nur als Prüfsumme. Ersetzt wird in Beiträgen, Post, Spielberichten und Chronik, nicht bei Spielern und Vereinen.
 */
import { streuwert } from './zufall.ts';

const summe = (t: string) => `${(streuwert(t) >>> 0).toString(36)}.${(streuwert('~' + t) >>> 0).toString(36)}`;
/** Namen, wie sie in Texten und als Absender vorkommen */
const NAMEN: Record<string, string> = {
  '1dgd30h.105o85x': 'Ulf Zaunpfahl',
  '1g2sjwc.4o0doo': 'Theo Türspalt',
  '1ag91bf.1fae2jj': 'Gero Gummistiefel',
  'wtydrl.239kr1': 'Ole Ohrwurm',
  '1w2szir.1t9xs13': 'Resi Radieschen',
  '107epnn.2c6yxz': 'Timo Topflappen',
  '1e9a3qo.23c2jw': 'Jonte Querlatte',
  '2t4y0.d3arpo': 'Piet Pudelmütze',
  'ndnk7v.1babrm7': 'Bruno Paukenschlag',
  '1fcr2t4.hgsx64': 'Egon Senfglas',
  '1pcz55y.131cxo2': 'Sören Scherenschnitt',
  'znbxdf.i78npr': 'Nils Nieselregen',
  'dgqpb2.1ufk71u': 'Holger Hoppla',
  '161wt4p.umayxx': 'Kuno Keksdose',
  'hzevx1.1gsory1': 'Gustav Gugelhupf',
  'tewxol.9nq7u1': 'Hubert Hitzkopf',
  'gxpv4n.hyn7mr': 'Anton Abakus',
  'h2d949.12wv81p': 'Frieda Fernrohr',
  'elhzt9.qe6bqp': 'Veit Vesperbrot',
  'fwevon.18ywdvv': 'Kasimir Konfetti',
  'tyzn2f.flcag3': 'Konrad Koffer',
  'pni236.1jzooke': 'Meckerecke',
  '1bq16du.1w9q3ba': 'Linsensalat',
  '1six4v.1uewi57': 'Zappelfilm',
  '1790luq.1hapo8e': 'Grashalm Sport',
  'iz4ue4.1cm1h94': 'Stollenfunk',
  '3n6am4.d5p8mo': 'Wechselbude',
  '1rlgb2e.1qkban6': 'Krawallkanal',
  'ebzkyr.1t85t5r': 'Kreidestrich',
  '1nax5lj.fmi97': 'Sofakonferenz',
  'f18zek.15917o0': 'Knut Krawumm',
  '1kr18y0.1nm7goc': 'Sonntagsgrätsche',
  'j056yl.1bulpqp': 'Henrik Tannert',
  '14ldw2f.qnpkuj': 'Floskelfrosch',
  'st0p4t.qechgx': 'Türspalt',
  '355agr.104g93r': 'Konrad Koffer',
  '1lv2xat.c7ggox': 'Hubert',
  '50mxmo.16ulz5o': 'Piet',
  '1lveorh.3wszi1': 'Jonte',
  '1xjuz7p.1prxrht': 'Sofakonferenz',
  '121cqnw.m4vw4w': 'Koffer gepackt',
  '1cgqyxo.1ggxssw': 'Koffer zu',
  '1mf1wcc.mw2ghc': 'KOFFER GEPACKT',
};
/** Interne Kennungen, allein stehend oder als Teil eines Pfads wie `netz/p/Name` */
const KENNUNGEN: Record<string, string> = {
  '1xx9j9r.1omdvir': 'grashalm',
  'e8wddv.qlsr9b': 'kreidestrich',
  'i14uv0.174sk6w': 'stollenfunk',
  '43p0rg.1bct2xc': 'wechselbude',
  '14uk7hi.2ovr2a': 'krawall',
  'k6izkr.1qxinqv': 'koffer',
  '1ifuxzm.c9gq3i': 'meckerecke',
  '1jdjwdm.zw7se': 'linsensalat',
  'oa1787.12chk8r': 'zappelfilm',
  '1rhdffs.2sya18': 'graetsche',
  '1xjuz7p.1prxrht': 'sofa',
};
const WORT = /[\p{L}\d'’-]+/gu;
/** Liefert eine Funktion, die Texte umstellt. `echte`: Namen aus der Spielwelt, die zufällig gleich lauten und bleiben müssen */
export function umbenenner(echte: ReadonlySet<string>) {
  const gemerkt = new Map<string, string>();
  const finde = (t: string) => { let n = gemerkt.get(t); if (n === undefined) gemerkt.set(t, n = NAMEN[summe(t)] ?? ''); return n; };
  const kennung = (t: string) => /^[a-z\d]+$/.test(t) ? KENNUNGEN[summe(t)] ?? t : t;
  const text = (t: string) => {
    const w = [...t.matchAll(WORT)].map(m => [m.index, m.index + m[0].length] as const); let aus = '', ab = 0;
    for (let i = 0; i < w.length; i++) for (let n = Math.min(3, w.length - i); n; n--) {
      const [von, bis] = [w[i][0], w[i + n - 1][1]], alt = t.slice(von, bis), neu = finde(alt);
      if (!neu || echte.has(alt) || (n === 1 && i > 0 && echte.has(t.slice(w[i - 1][0], bis)))) continue;
      // Das Länderkürzel hing früher mit einem Punkt am Namen.
      const land = /^\.([a-z]{2})(?![\p{L}\d])/u.exec(t.slice(bis)); aus += t.slice(ab, von) + neu + (land ? ` ${land[1].toUpperCase()}` : ''); ab = bis + (land ? 3 : 0); i += n - 1 + (land ? 1 : 0); break;
    }
    return ab ? aus + t.slice(ab) : t;
  };
  const wort = (t: string) => t.includes(' ') && !t.includes('/') ? text(t) : text(t.split('/').map(kennung).join('/'));
  /** Stellt alle Texte und Schlüssel eines Werts um. Objekte und Listen bleiben dieselben. */
  const geh = (x: any): any => {
    if (typeof x === 'string') return wort(x); if (!x || typeof x !== 'object') return x;
    if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) if (typeof x[i] === 'string' || typeof x[i] === 'object') x[i] = geh(x[i]); return x; }
    for (const k of Object.keys(x)) { const n = wort(k), v = geh(x[k]); if (n !== k) delete x[k]; x[n] = v; } return x;
  };
  return geh;
}
/** Teile der Spielwelt, in denen die Namen vorkommen */
const TEILE = ['medien', 'post', 'spiele', 'chronik'] as const;
const echteNamen = (w: any) => new Set<string>([...Object.values(w.spieler ?? {}).map((s: any) => s.name), ...Object.values(w.vereine ?? {}).map((v: any) => v.trainer), ...Object.keys(w.trainer ?? {}), w.nutzer]);
export function benenneUm(w: any) { const geh = umbenenner(echteNamen(w)); for (const t of TEILE) if (w[t]) w[t] = geh(w[t]); }
/** Dasselbe für ein laufendes Spiel, das neben der Welt gespeichert ist */
export const benennePartieUm = (w: any, p: any) => p && umbenenner(echteNamen(w))(p);
