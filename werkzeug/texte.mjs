// Sammelt alle sichtbaren deutschen Texte aus dem Quelltext und zeigt, was in den Sprachdateien noch fehlt.
//   node werkzeug/texte.mjs                 Anzahl fehlender Texte je Sprache
//   node werkzeug/texte.mjs --fehlend en    fehlende Texte einer Sprache
// Platzhalter stehen als {0}, {1}. Kleine Fallunterscheidungen im Text ("Tor"/"Tore") werden ausgeschrieben.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { macheUebersetzer, SATZ } from '../src/sprache/uebersetzer.ts';

const LESBAR = new Set(['placeholder', 'aria-label', 'title', 'alt', 'titel', 'name', 'text', 'label', 'unter', 'gruss', 'hinweis']);
const dateien = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? dateien(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []);
/** JSX kürzt Umbrüche samt Einrückung. Hier genauso, sonst passt der Schlüssel nicht. */
const jsxText = t => t.split('\n').map((z, i, a) => (i ? z.trimStart() : z).replace(i < a.length - 1 ? /\s+$/ : /$^/, '')).filter(Boolean).join(' ');

/** Mögliche Wortlaute eines Ausdrucks. null steht für einen Platzhalter. */
function teile(n) {
  while (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n)) n = n.expression;
  if (ts.isStringLiteralLike(n)) return [[n.text]];
  if (ts.isTemplateExpression(n)) return n.templateSpans.reduce((a, s) => kreuz(kreuz(a, teile(s.expression)), [[s.literal.text]]), [[n.head.text]]);
  if (ts.isConditionalExpression(n)) return [...teile(n.whenTrue), ...teile(n.whenFalse)];
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return [[''], ...teile(n.right)];
  return [[null]];
}
const kreuz = (a, b) => a.length * b.length > 24 ? a.map(x => [...x, null]) : a.flatMap(x => b.map(y => [...x, ...y]));
const schluessel = t => { let n = 0, letzter = false, s = ''; for (const x of t) { if (x === null) { if (!letzter) s += `{${n++}}`; letzter = true; } else if (x) { s += x; letzter = false; } } return s.trim(); };
const istText = (s, sicher) => { const r = s.replace(/\{\d+\}/g, ''); return /\p{L}{2}/u.test(r) && !/^(https?:|\.\/|#|data:|M\d)|sans-serif|(?:vec3|reflectedLight|translate|hsl|sepia|grayscale|brightness|prefers-)\b/.test(r) && (sicher || / /.test(r.trim()) ? !/^[a-z-]+( [a-z-]+)*$/.test(r) || sicher : /^\p{Lu}[\p{L}-]+[.!?:…]?$/u.test(r.trim()) || /[äöüß]/.test(r)); };

export function sammle(wurzel) {
  const aus = new Map();
  for (const f of dateien(wurzel)) {
    if (/[/\\]sprache[/\\]/.test(f)) continue;
    const q = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const merke = (v, sicher) => { for (const t of v) { const s = schluessel(t); if (istText(s, sicher) && !aus.has(s)) aus.set(s, f.slice(wurzel.length + 1)); } };
    const lauf = (n, sicher = false) => {
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
      if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
        let zug = [[]], inhalt = false; const ende = () => { if (inhalt) merke(zug, true); zug = [[]]; inhalt = false; };
        for (const k of n.children) {
          if (ts.isJsxText(k)) { const t = jsxText(k.text); if (t) { zug = zug.map(z => [...z, t]); inhalt ||= /\p{L}/u.test(t); } }
          else if (ts.isJsxExpression(k)) { if (!k.expression) continue; const enthaelt = x => ts.isJsxElement(x) || ts.isJsxSelfClosingElement(x) || ts.isJsxFragment(x) || !!ts.forEachChild(x, enthaelt); if (enthaelt(k.expression)) ende(); else { const w = teile(k.expression); inhalt ||= w.some(x => x.some(y => y && /\p{L}/u.test(y))); zug = kreuz(zug, w); } lauf(k.expression); }
          else { ende(); lauf(k); }
        }
        ende(); if (ts.isJsxElement(n)) lauf(n.openingElement); return;
      }
      if (ts.isJsxAttribute(n)) { const a = n.name.getText(); if (!LESBAR.has(a)) { if (n.initializer && ts.isJsxExpression(n.initializer) && n.initializer.expression && !['className', 'style', 'key', 'd', 'viewBox'].includes(a)) lauf(n.initializer.expression); return; } if (n.initializer) { const e = ts.isJsxExpression(n.initializer) ? n.initializer.expression : n.initializer; if (e) { merke(teile(e), true); lauf(e); } } return; }
      if (ts.isTemplateExpression(n)) { merke(teile(n), false); for (const s of n.templateSpans) lauf(s.expression); return; }
      if (ts.isStringLiteralLike(n)) { if (!(ts.isPropertyAssignment(n.parent) && n.parent.name === n) && !(ts.isBinaryExpression(n.parent) && /^[!=]==$/.test(n.parent.operatorToken.getText()))) merke([[n.text]], false); return; }
      ts.forEachChild(n, k => lauf(k));
    };
    lauf(q);
  }
  return aus;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hier = join(dirname(fileURLToPath(import.meta.url)), '..'), alle = sammle(join(hier, 'src')), fuer = process.argv[process.argv.indexOf('--fehlend') + 1];
  const ordner = join(hier, 'src/sprache/texte');
  if (existsSync(ordner)) for (const f of readdirSync(ordner).filter(x => x.endsWith('.json'))) {
    const s = f.slice(0, -5), w = JSON.parse(readFileSync(join(ordner, f), 'utf8')), ue = macheUebersetzer(s, w), fehlt = [...alle].filter(([t]) => !(t in w) && t.replace(/\{(\d+)\}/g, 'Wort$1wort').split(SATZ).map(x => x.replace(/Wort(\d+)wort/g, '{$1}')).some(x => /\p{L}{2}/u.test(x.replace(/\{\d+\}/g, '')) && ue(x) === x));
    if (process.argv.includes('--fehlend')) { if (s === fuer) for (const [t, d] of fehlt) console.log(`${d}\t${t}`); } else console.log(`${s}: ${alle.size - fehlt.length} von ${alle.size} Texten übersetzt, ${fehlt.length} fehlen`);
  }
}
