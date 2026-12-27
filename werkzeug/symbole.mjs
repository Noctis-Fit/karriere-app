// Erzeugt die App-Symbole. Aufruf: node werkzeug/symbole.mjs <Pfad zu Chromium>
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.argv[2] }), s = await b.newPage();
for (const n of [180, 512]) {
  await s.setViewportSize({ width: n, height: n });
  await s.setContent(`<body style="margin:0"><svg width="${n}" height="${n}" viewBox="0 0 100 100" style="display:block"><rect width="100" height="100" fill="#1f4a31"/><path d="M0 0h20v100H0zM40 0h20v100H40zM80 0h20v100H80z" fill="#245739"/><g fill="none" stroke="#eef3ea" stroke-width="3.2"><path d="M0 50h100"/><circle cx="50" cy="50" r="24"/></g><circle cx="50" cy="50" r="9" fill="#f2c945"/></svg>`);
  await s.screenshot({ path: `public/icon-${n}.png` });
}
await b.close();
