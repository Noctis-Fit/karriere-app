// Erzeugt die App-Symbole aus dem Logo. Aufruf: node werkzeug/symbole.mjs <Pfad zu Chromium>
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.argv[2] }), s = await b.newPage(), logo = fs.readFileSync('src/ui/bilder/logo.svg', 'utf8');
for (const n of [180, 512]) {
  await s.setViewportSize({ width: n, height: n });
  await s.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#2a2b30,#0a0b0d 70%)}svg{height:74vh}</style>${logo}`);
  await s.screenshot({ path: `public/symbol-${n}.png` });
}
await b.close();
