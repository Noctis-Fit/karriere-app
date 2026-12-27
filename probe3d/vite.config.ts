import { defineConfig } from 'vite';
// Eigener Bau für die Probe, damit nichts davon in die Online-App gelangt.
export default defineConfig({ root: import.meta.dirname, base: './', build: { target: 'es2022', outDir: '../dist-probe3d', emptyOutDir: true, assetsInlineLimit: 9e6, chunkSizeWarningLimit: 9000 } });
