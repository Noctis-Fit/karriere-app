import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
// Bilder stecken im Skript, damit die App ohne Internet und als einzelne Vorschaudatei vollständig ist.
// Relative Pfade, damit die App unter jeder Adresse läuft (GitHub Pages liegt in einem Unterordner).
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022', assetsInlineLimit: 200_000 }, publicDir: 'public', test: { include: ['test/**/*.test.ts'] } });
