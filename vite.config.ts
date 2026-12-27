import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
/** Trägt nachgeladene Teile wie die 3D-Ansicht in die Startseite ein. Der Service Worker legt alles ab, was dort steht, so läuft auch 3D ohne Internet. */
const nachladbares = (): Plugin => ({ name: 'nachladbares', transformIndexHtml: { order: 'post', handler: (html, ctx) => html.replace('</head>', Object.values(ctx.bundle ?? {}).filter(c => c.type === 'chunk' && !c.isEntry).map(c => `<link rel="prefetch" href="./${c.fileName}">`).join('') + '</head>') } });
// Bilder stecken im Skript, damit die App ohne Internet und als einzelne Vorschaudatei vollständig ist.
// Relative Pfade, damit die App unter jeder Adresse läuft (GitHub Pages liegt in einem Unterordner).
// Mit `--mode vorschau` landet alles in einem einzigen Skript, siehe werkzeug/vorschau.mjs.
export default defineConfig(({ mode }) => ({ base: './', plugins: [react(), nachladbares()], build: { target: 'es2022', assetsInlineLimit: 200_000, chunkSizeWarningLimit: 6000, ...(mode === 'vorschau' && { outDir: 'dist-vorschau', rollupOptions: { output: { inlineDynamicImports: true } } }) }, publicDir: 'public', test: { include: ['test/**/*.test.ts'] } }));
