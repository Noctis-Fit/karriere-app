import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { beilagen, storefassung } from './werkzeug/store/fassung.ts';
/** Trägt nachgeladene Teile wie die 3D-Ansicht in die Startseite ein. Der Service Worker legt alles ab, was dort steht, so läuft auch 3D ohne Internet. */
const nachladbares = (): Plugin => ({ name: 'nachladbares', transformIndexHtml: { order: 'post', handler: (html, ctx) => html.replace('</head>', Object.values(ctx.bundle ?? {}).filter(c => c.type === 'chunk' && !c.isEntry).map(c => `<link rel="prefetch" href="./${c.fileName}">`).join('') + '</head>') } });
// Bilder stecken im Skript, damit die App ohne Internet und als einzelne Vorschaudatei vollständig ist.
// Relative Pfade, damit die App unter jeder Adresse läuft (GitHub Pages liegt in einem Unterordner).
// `@sprache` übersetzt Texte beim Anzeigen, siehe src/sprache/jsx.ts.
// Mit `--mode vorschau` landet alles in einem einzigen Skript, siehe werkzeug/vorschau.mjs.
// Mit `--mode store` entsteht die Fassung für den App Store in dist-store/, siehe werkzeug/store/fassung.ts.
// Der Zeitpunkt des Bauens steht im Fehlerprotokoll, damit klar ist, mit welcher Fassung ein Fehler auftrat.
export default defineConfig(({ mode }) => ({ base: './', define: { 'import.meta.env.VITE_STAND': JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')) }, plugins: [...(mode === 'store' ? [storefassung(), beilagen()] : []), react({ jsxImportSource: '@sprache' }), nachladbares()], ...(mode === 'store' && { worker: { plugins: () => [storefassung()] } }), resolve: { alias: { '@sprache': fileURLToPath(new URL('./src/sprache', import.meta.url)) } }, build: { target: 'es2022', assetsInlineLimit: 200_000, chunkSizeWarningLimit: 6000, ...(mode === 'store' && { outDir: 'dist-store' }), ...(mode === 'vorschau' && { outDir: 'dist-vorschau', rollupOptions: { output: { inlineDynamicImports: true } } }) }, publicDir: 'public', test: { include: mode === 'store' ? ['test/store/*.test.ts'] : ['test/*.test.ts'] } }));
