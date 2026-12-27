import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
// Relative Pfade, damit die App unter jeder Adresse läuft (GitHub Pages liegt in einem Unterordner).
export default defineConfig({ base: './', plugins: [react()], build: { target: 'es2022' }, publicDir: 'public', test: { include: ['test/**/*.test.ts'] } });
