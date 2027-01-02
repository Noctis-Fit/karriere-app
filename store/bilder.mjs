// Erzeugt App-Symbol und Startbild der Store-Fassung aus dem Logo. Aufruf: node store/bilder.mjs <Pfad zu Chromium>
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.argv[2] }), s = await b.newPage(), logo = fs.readFileSync('src/ui/bilder/logo.svg', 'utf8');
for (const [name, n, hoehe, grund] of [['symbol', 1024, 74, 'radial-gradient(circle at 50% 35%,#2a2b30,#0a0b0d 70%)'], ['start', 2732, 14, '#060708']]) {
  await s.setViewportSize({ width: n, height: n }); await s.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:${grund}}svg{height:${hoehe}vh}</style>${logo}`); await s.screenshot({ path: `store/${name}.png` });
}
await b.close();
