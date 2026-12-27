// Zeichnet die Hintergrundbilder der Oberfläche. Alles ist selbst gezeichnet, es stecken keine fremden Fotos, Wappen oder Pokale darin.
// Aufruf: node werkzeug/bilder.mjs <Pfad zu Chromium> [Name]
import fs from 'node:fs';
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.argv[2] }), s = await b.newPage(), nur = process.argv[3];

/** Läuft im Browser. */
function zeichne(name) {
  let saat = 11; const z = () => (saat = (saat * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + z() * (b - a);
  const flaeche = (B, H) => { const c = document.createElement('canvas'); c.width = B; c.height = H; return c; };
  const verlauf = (g, x1, y1, x2, y2, ...f) => { const l = g.createLinearGradient(x1, y1, x2, y2); f.forEach(([p, c]) => l.addColorStop(p, c)); return l; };
  const schein = (g, x, y, r, f, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${f},${a})`); l.addColorStop(0.25, `rgba(${f},${a * 0.38})`); l.addColorStop(1, `rgba(${f},0)`); g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  /** Wolken aus mehreren Lagen weichem Rauschen */
  const wolken = (g, B, H, hoehe, f, a) => { g.save(); g.globalCompositeOperation = 'screen'; for (const [n, st] of [[7, 1], [15, 0.55], [34, 0.3], [80, 0.14]]) { const k = flaeche(n, Math.ceil(n * 0.7)), q = k.getContext('2d'); for (let x = 0; x < k.width; x++) for (let y = 0; y < k.height; y++) { q.fillStyle = `rgba(${f},${z() ** 2 * a * st})`; q.fillRect(x, y, 1, 1); } g.imageSmoothingQuality = 'high'; g.filter = `blur(${B / n / 3}px)`; g.drawImage(k, -20, -20, B + 40, hoehe + 40); } g.restore(); };
  const korn = (g, B, H, st) => { const d = g.getImageData(0, 0, B, H); for (let i = 0; i < d.data.length; i += 4) { const n = (z() - 0.5) * st; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); };

  /** Stadion bei Nacht. `oben(x)`: Dachkante, `unten(x)`: Rand des Spielfelds */
  function stadion(g, B, H, oben, unten, f = '214,222,235', warm = 0) {
    const pfad = () => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= B; x += 8) g.lineTo(x, oben(x)); g.lineTo(B, H); g.closePath(); };
    pfad(); g.fillStyle = '#0a0b0d'; g.fill();
    // Ränge mit Zuschauern
    for (let i = 0; i < B * 11; i++) { const x = z() * B, t = z(), o = oben(x) + H * 0.045, u = unten(x), reihe = Math.floor(t * 44) / 44; if (reihe > 0.44 && reihe < 0.5) continue; const y = o + (u - o) * reihe + zw(-1, 1), h = zw(18, 78) * (1.15 - t * 0.55); g.fillStyle = z() < warm ? `rgb(${h * 1.6},${h * 1.3},${h * 0.7})` : `rgb(${h},${h * 1.02},${h * 1.08})`; g.fillRect(x, y, zw(1, 2.6), zw(1, 2.8)); }
    // Dach und Umlauf
    g.lineWidth = H * 0.02; g.strokeStyle = '#15171b'; g.beginPath(); for (let x = 0; x <= B; x += 8) g.lineTo(x, oben(x)); g.stroke();
    g.lineWidth = H * 0.006; g.strokeStyle = `rgba(${f},.25)`; g.beginPath(); for (let x = 0; x <= B; x += 8) g.lineTo(x, oben(x) + (unten(x) - oben(x)) * 0.5 + H * 0.022); g.stroke();
    for (let x = 14; x < B; x += B / 26) { g.strokeStyle = '#1b1e23'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, oben(x)); g.lineTo(x + (B / 2 - x) * 0.03, oben(x) - H * 0.035); g.stroke(); }
    // Flutlicht unter der Dachkante
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let x = 6; x < B; x += zw(9, 24)) { const y = oben(x) + H * 0.03, k = zw(0.45, 1); schein(g, x, y, H * 0.045 * k, f, 0.95 * k); if (z() < 0.2) schein(g, x, y, H * 0.17, f, 0.32); }
    g.restore();
  }
  /** Mann im Mantel, von hinten. (x, y) ist die Mitte des Kopfes, m der Maßstab. */
  function figur(g, x, y, m) {
    g.save(); g.translate(x, y); g.scale(m, m);
    const mantel = new Path2D('M-31 86 C-44 97 -78 107 -116 117 C-152 126 -172 144 -178 184 C-186 240 -196 320 -200 420 L-202 760 L206 760 L204 420 C200 320 190 240 182 184 C176 144 156 126 120 117 C82 107 46 97 33 86 C14 96 -14 96 -31 86 Z');
    const kopf = new Path2D('M-46 8 C-52 -34 -38 -69 0 -72 C40 -71 54 -36 48 8 C49 12 53 9 54 17 C54 30 50 41 44 40 C41 52 38 62 37 70 L39 100 L-36 100 L-35 70 C-37 62 -40 52 -42 40 C-49 41 -53 30 -52 17 C-51 9 -47 12 -46 8 Z');
    const kragen = new Path2D('M-44 74 C-52 84 -62 98 -66 112 C-40 126 -18 131 1 131 C22 131 46 126 69 112 C64 97 55 84 47 73 C30 88 -26 89 -44 74 Z');
    g.fillStyle = '#08090b'; g.fill(kopf); g.fill(mantel);
    const rand = (p, innen) => { g.save(); g.clip(p); innen(); g.restore(); };
    const kante = (d, breite, weich, farbe) => { g.filter = `blur(${weich * m}px)`; g.lineWidth = breite; g.strokeStyle = farbe; g.lineCap = 'round'; g.stroke(new Path2D(d)); g.filter = 'none'; };
    // Haut im Nacken und an den Ohren nur als Ahnung
    rand(kopf, () => { g.fillStyle = verlauf(g, -55, 0, 55, 0, [0, '#3a3c41'], [0.16, '#17181b'], [0.5, '#0d0e10'], [0.8, '#191a1e'], [1, '#54575e']); g.fillRect(-60, -80, 120, 190);
      const haar = new Path2D('M-60 -80 H62 V20 C52 14 47 22 44 40 C36 56 20 60 2 60 C-18 60 -34 55 -41 38 C-44 22 -50 14 -60 20 Z'); g.fillStyle = '#08090b'; g.fill(haar);
      g.save(); g.clip(haar); for (let i = 0; i < 620; i++) { const hx = zw(-52, 54), hy = zw(-76, 52), h = 14 + 46 * Math.abs(hx / 52) ** 3 + zw(0, 13); g.strokeStyle = `rgba(${h * 1.4},${h * 1.42},${h * 1.5},.6)`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + hx * 0.06, hy + 7, hx * 0.98, hy + zw(9, 18)); g.stroke(); } g.restore();
      kante('M-46 8 C-52 -34 -38 -69 0 -72', 5, 2.4, 'rgba(190,198,212,.22)'); kante('M0 -72 C40 -71 54 -36 48 8', 6, 3, 'rgba(225,232,244,.5)'); kante('M54 17 C54 30 50 41 44 40', 3, 1, 'rgba(225,232,244,.8)'); });
    // Feine Haare lösen den Umriss auf
    for (let i = 0; i < 420; i++) { const w = Math.PI * zw(1, 2), hx = 1 + Math.cos(w) * 47, hy = -20 + Math.sin(w) * 51; g.strokeStyle = z() < 0.5 ? '#0b0c0e' : 'rgba(120,126,138,.4)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(w) * zw(0, 3) + 1.5, hy + Math.sin(w) * zw(0, 3) + 1); g.stroke(); }
    rand(mantel, () => { g.fillStyle = verlauf(g, 0, 90, 0, 480, [0, '#17191d'], [0.35, '#0d0e11'], [1, '#060708']); g.fillRect(-210, 80, 420, 700);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(200,206,220,${zw(0, 0.05)})`; g.fillRect(zw(-204, 206), 90 + z() ** 1.4 * 560, zw(0.6, 1.6), zw(1, 4)); }
      kante('M-116 117 C-152 126 -172 144 -178 184 C-186 240 -196 320 -200 420', 9, 5, 'rgba(178,187,204,.5)'); kante('M120 117 C156 126 176 144 182 184 C190 240 200 320 204 420', 11, 5, 'rgba(214,222,238,.75)'); kante('M67 106 C86 111 100 113 120 117', 5, 2, 'rgba(225,232,244,.7)'); kante('M-64 106 C-84 111 -98 113 -116 117', 4, 2, 'rgba(180,188,204,.5)');
      kante('M1 131 C2 240 1 420 3 760', 1.6, 0.8, 'rgba(0,0,0,.95)'); kante('M4 133 C5 240 4 420 6 760', 1, 0.8, 'rgba(160,168,184,.16)');
      kante('M-124 168 C-134 230 -140 330 -138 520', 7, 5, 'rgba(0,0,0,.8)'); kante('M128 168 C138 230 144 330 142 520', 7, 5, 'rgba(0,0,0,.8)'); kante('M-60 210 C-40 290 -52 380 -44 470', 8, 9, 'rgba(120,128,144,.12)'); kante('M66 200 C46 300 60 380 50 480', 8, 9, 'rgba(120,128,144,.14)'); });
    g.fillStyle = verlauf(g, 0, 74, 0, 132, [0, '#22242a'], [1, '#0c0d10']); g.fill(kragen);
    rand(kragen, () => { kante('M-44 74 C-52 84 -62 98 -66 112', 4, 1.4, 'rgba(190,198,214,.55)'); kante('M47 73 C55 84 64 97 69 112', 5, 1.4, 'rgba(230,236,248,.9)'); }); kante('M-66 113 C-40 127 -18 132 1 132 C22 132 46 127 69 113', 2, 1, 'rgba(0,0,0,.9)');
    g.restore();
  }
  const BILD = {
    held: [1600, 900, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, 0, H, [0, '#0b0c0f'], [0.42, '#2a2d34'], [0.6, '#15171a'], [1, '#050607']); g.fillRect(0, 0, B, H);
      wolken(g, B, H, H * 0.56, '150,158,176', 0.42); g.fillStyle = verlauf(g, 0, 0, 0, H * 0.5, [0, 'rgba(5,6,7,.75)'], [1, 'rgba(5,6,7,0)']); g.fillRect(0, 0, B, H * 0.5);
      // Stadt hinter dem Stadion
      g.fillStyle = verlauf(g, 0, 250, 0, 430, [0, '#17191d'], [1, '#24272d']); for (const [x, b, h] of [[620, 90, 95], [700, 130, 150], [745, 40, 178], [840, 110, 88], [470, 70, 60], [940, 90, 70]]) g.fillRect(x, H * 0.46 - h, b, h + 80);
      const mitte = B * 0.56, o = x => H * 0.445 + 62 * (1 - ((x - mitte) / (B * 0.56)) ** 2) - 34 * Math.max(0, (x - B * 0.7) / (B * 0.3)), u = x => H * 0.74 + 46 * (1 - ((x - mitte) / (B * 0.5)) ** 2) * 0.6;
      stadion(g, B, H, o, u);
      g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= B; x += 8) g.lineTo(x, u(x)); g.lineTo(B, H); g.closePath(); g.fillStyle = verlauf(g, 0, H * 0.72, 0, H, [0, '#24272b'], [0.3, '#121417'], [1, '#050607']); g.fill();
      g.strokeStyle = 'rgba(220,226,236,.22)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= B; x += 8) g.lineTo(x, u(x) + 16); g.stroke(); g.beginPath(); g.ellipse(560, H * 0.9, 230, 34, 0, 0, 7); g.stroke();
      g.save(); g.globalCompositeOperation = 'lighter'; schein(g, 1500, H * 0.36, 330, '205,214,232', 0.55); schein(g, 1130, H * 0.42, 250, '205,214,232', 0.4); g.restore();
      figur(g, 1265, 205, 1.5);
      g.fillStyle = verlauf(g, 0, 0, B, 0, [0, 'rgba(5,6,7,.5)'], [0.5, 'rgba(5,6,7,0)']); g.fillRect(0, 0, B, H); g.fillStyle = verlauf(g, 0, H * 0.55, 0, H, [0, 'rgba(5,6,7,0)'], [1, '#050607']); g.fillRect(0, H * 0.55, B, H * 0.45); korn(g, B, H, 9);
    }],
    // Verwaltungsgebäude bei Nacht
    direktor: [640, 560, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, 0, H, [0, '#1a1c20'], [1, '#0c0d0f']); g.fillRect(0, 0, B, H); wolken(g, B, H, H * 0.6, '120,126,140', 0.3);
      const fx = 250, y = (x, t) => { const k = (x - fx) / (B - fx); return (210 - 190 * k) * (1 - t) + (400 + 90 * k) * t; };
      g.beginPath(); g.moveTo(fx, y(fx, 0)); g.lineTo(B, y(B, 0)); g.lineTo(B, y(B, 1)); g.lineTo(fx, y(fx, 1)); g.closePath(); g.fillStyle = verlauf(g, fx, 0, B, 0, [0, '#15171b'], [1, '#2b2f36']); g.fill(); g.save(); g.clip();
      for (let i = 0; i < 11; i++) for (let r = 0; r < 4; r++) { const a = fx + (B - fx) * (i / 11) ** 1.25, e = fx + (B - fx) * ((i + 1) / 11) ** 1.25 - 3; const h = z(), f = h > 0.72 ? `rgba(214,184,120,${zw(0.1, 0.3)})` : `rgba(150,162,184,${zw(0.03, 0.17)})`; g.fillStyle = f; g.beginPath(); g.moveTo(a, y(a, r / 4 + 0.02)); g.lineTo(e, y(e, r / 4 + 0.02)); g.lineTo(e, y(e, r / 4 + 0.225)); g.lineTo(a, y(a, r / 4 + 0.225)); g.fill(); }
      g.restore();
      g.fillStyle = '#23262c'; g.beginPath(); g.moveTo(fx - 70, y(fx, 0) + 16); g.lineTo(B, -26); g.lineTo(B, 18); g.lineTo(fx - 70, y(fx, 0) + 30); g.fill(); g.strokeStyle = 'rgba(205,212,226,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx - 70, y(fx, 0) + 30); g.lineTo(B, 18); g.stroke();
      g.fillStyle = verlauf(g, 0, 400, 0, H, [0, '#17191d'], [1, '#090a0c']); g.beginPath(); g.moveTo(0, 412); g.lineTo(fx, 400); g.lineTo(B, 490); g.lineTo(B, H); g.lineTo(0, H); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter'; g.filter = 'blur(14px)'; g.fillStyle = 'rgba(200,180,130,.10)'; g.beginPath(); g.moveTo(fx + 60, 420); g.lineTo(B, 494); g.lineTo(B, H); g.lineTo(fx + 40, 470); g.fill(); g.restore(); korn(g, B, H, 9);
    }],
    // Taktiktafel mit Kreidelinien
    trainer: [640, 560, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, B, H, [0, '#131418'], [1, '#1b1d21']); g.fillRect(0, 0, B, H); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(210,216,230,${zw(0, 0.02)})`; g.beginPath(); g.ellipse(zw(150, B), zw(0, H), zw(40, 150), zw(6, 26), -0.5, 0, 7); g.fill(); }
      g.save(); g.transform(1, 0.1, -0.06, 1, 0, -20); g.strokeStyle = 'rgba(214,220,232,.42)'; g.lineWidth = 2.6; g.lineCap = 'round';
      const l = d => { g.stroke(new Path2D(d)); g.save(); g.globalAlpha = 0.3; g.translate(1.6, 1.2); g.stroke(new Path2D(d)); g.restore(); };
      l('M250 90H612V470H250Z M431 90V470 M612 180H536V380H612 M612 235H584V325H612 M250 180H326V380H250 M481 280A50 50 0 1 1 381 280A50 50 0 1 1 481 280'); g.strokeStyle = 'rgba(214,220,232,.6)';
      const kreuz = (x, y) => l(`M${x - 9} ${y - 9}l18 18M${x + 9} ${y - 9}l-18 18`), kreis = (x, y) => l(`M${x + 11} ${y}A11 11 0 1 1 ${x - 11} ${y}A11 11 0 1 1 ${x + 11} ${y}`); kreuz(350, 150); kreuz(300, 290); kreuz(362, 410); kreuz(520, 420); kreis(470, 170); kreis(520, 280); kreis(400, 350);
      g.strokeStyle = 'rgba(201,164,92,.85)'; g.lineWidth = 3; l('M480 165C520 140 560 160 575 205M575 205l-15-8M575 205l3-17'); g.setLineDash([9, 9]); g.stroke(new Path2D('M410 344C450 310 480 300 508 286')); g.restore();
      g.fillStyle = verlauf(g, 0, 0, B, 0, [0, '#101114'], [0.35, 'rgba(16,17,20,.4)'], [0.7, 'rgba(16,17,20,0)']); g.fillRect(0, 0, B, H); korn(g, B, H, 9);
    }],
    // Bilder zu den Schlagzeilen
    stadion: [640, 400, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, 0, H, [0, '#0a1322'], [0.5, '#2a3a55'], [1, '#0a0c10']); g.fillRect(0, 0, B, H); wolken(g, B, H, H * 0.5, '120,146,190', 0.4);
      const o = x => H * 0.3 + 34 * (1 - ((x - B / 2) / (B / 2)) ** 2), u = x => H * 0.66 + 12 * (1 - ((x - B / 2) / (B / 2)) ** 2); stadion(g, B, H, o, u, '222,232,250', 0.25);
      g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= B; x += 8) g.lineTo(x, u(x)); g.lineTo(B, H); g.closePath(); g.save(); g.clip(); for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#1c4a31' : '#235638'; g.beginPath(); g.moveTo(B / 2 + (i - 7) * 52, H * 0.6); g.lineTo(B / 2 + (i - 6) * 52, H * 0.6); g.lineTo(B / 2 + (i - 6) * 130, H); g.lineTo(B / 2 + (i - 7) * 130, H); g.fill(); }
      g.strokeStyle = 'rgba(235,240,240,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, H * 0.84); g.lineTo(B, H * 0.84); g.stroke(); g.beginPath(); g.ellipse(B / 2, H * 0.84, 96, 27, 0, 0, 7); g.stroke(); g.fillStyle = verlauf(g, 0, H * 0.6, 0, H, [0, 'rgba(255,255,255,.12)'], [1, 'rgba(0,0,0,.6)']); g.fillRect(0, 0, B, H); g.restore(); korn(g, B, H, 8);
    }],
    ball: [640, 400, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, 0, H, [0, '#0b0d11'], [0.62, '#20252c'], [0.63, '#1d4a31'], [1, '#0b1a12']); g.fillRect(0, 0, B, H); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) schein(g, zw(0, B), zw(30, 210), zw(14, 46), z() < 0.4 ? '226,190,116' : '206,218,240', zw(0.15, 0.5)); g.restore();
      for (let i = 0; i < 2600; i++) { const y = zw(H * 0.63, H), k = (y / H - 0.6) * 2.6, h = zw(30, 78); g.strokeStyle = `rgba(${h * 0.5},${h * 1.25},${h * 0.75},.5)`; g.lineWidth = k; const x = z() * B; g.beginPath(); g.moveTo(x, y); g.lineTo(x + zw(-3, 3), y - 12 * k); g.stroke(); }
      const x = 392, y = 236, r = 96; g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.ellipse(x, y + r * 0.97, r * 0.95, 17, 0, 0, 7); g.fill(); g.filter = 'none';
      g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#e9ebee'; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      // Fünfecke eines Ikosaeders auf die Kugel gelegt
      const p = (1 + 5 ** 0.5) / 2, ecken = [[0, 1, p], [0, -1, p], [0, 1, -p], [0, -1, -p], [1, p, 0], [-1, p, 0], [1, -p, 0], [-1, -p, 0], [p, 0, 1], [-p, 0, 1], [p, 0, -1], [-p, 0, -1]].map(v => { const n = Math.hypot(...v); let [a, b, c] = v.map(q => q / n); const dreh = (a, b, w) => [a * Math.cos(w) - b * Math.sin(w), a * Math.sin(w) + b * Math.cos(w)];[a, c] = dreh(a, c, 0.42);[b, c] = dreh(b, c, 0.36); return [a, b, c]; });
      const kreuzp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = v => { const n = Math.hypot(...v); return v.map(q => q / n); }, ort = v => [x + v[0] * r, y + v[1] * r];
      for (const e of ecken) { const nb = ecken.filter(q => q !== e && Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]) < 1.2), t1 = norm(nb[0].map((q, i) => q - e[i])), t2 = kreuzp(e, t1), w = q => Math.atan2(q.reduce((s, c, i) => s + c * t2[i], 0), q.reduce((s, c, i) => s + c * t1[i], 0)); nb.sort((a, b) => w(a) - w(b));
        const f = nb.map(q => norm(e.map((c, i) => c * 0.64 + q[i] * 0.36))); if (e[2] > -0.35) { g.beginPath(); f.forEach((q, i) => { if (q[2] > -0.1) (i ? g.lineTo : g.moveTo).call(g, ...ort(q)); }); g.closePath(); g.fillStyle = '#17191d'; g.fill(); }
        g.strokeStyle = '#6d7178'; g.lineWidth = 2; nb.forEach((q, i) => { const m = norm(e.map((c, k) => c * 0.36 + q[k] * 0.64)); if (f[i][2] > 0 && m[2] > 0) { g.beginPath(); g.moveTo(...ort(f[i])); g.lineTo(...ort(m)); g.stroke(); } }); }
      const l = g.createRadialGradient(x - 34, y - 44, 6, x, y, r * 1.08); l.addColorStop(0, 'rgba(255,255,255,.25)'); l.addColorStop(0.45, 'rgba(0,0,0,.1)'); l.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); korn(g, B, H, 8);
    }],
    // Schlichter Pokal ohne Vorbild
    pokal: [640, 400, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, 0, H, [0, '#0a0c10'], [0.7, '#1c2027'], [1, '#08090b']); g.fillRect(0, 0, B, H); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) schein(g, zw(0, B), zw(20, 250), zw(10, 42), z() < 0.6 ? '226,190,116' : '206,218,240', zw(0.1, 0.45)); schein(g, 320, 170, 260, '226,190,116', 0.35); g.restore();
      const gold = verlauf(g, 235, 0, 405, 0, [0, '#4b3513'], [0.18, '#c99f51'], [0.34, '#fff0c4'], [0.48, '#d2a857'], [0.72, '#7f5c25'], [0.88, '#dcb66b'], [1, '#4b3513']);
      g.lineWidth = 13; g.strokeStyle = gold; g.stroke(new Path2D('M246 100C176 92 176 178 268 200M394 100C464 92 464 178 372 200'));
      g.fillStyle = gold; g.fill(new Path2D('M236 66H404C404 160 384 214 336 236V276C340 296 366 300 374 318H266C274 300 300 296 304 276V236C256 214 236 160 236 66Z')); g.fillStyle = '#fbe6b0'; g.beginPath(); g.ellipse(320, 66, 84, 10, 0, 0, 7); g.fill(); g.fillStyle = '#4d3816'; g.beginPath(); g.ellipse(320, 67, 74, 6.5, 0, 0, 7); g.fill();
      g.fillStyle = verlauf(g, 250, 0, 390, 0, [0, '#0c0d10'], [0.4, '#33363d'], [1, '#0a0b0d']); g.fillRect(250, 318, 140, 48); g.fillStyle = 'rgba(226,190,116,.9)'; g.fillRect(292, 334, 56, 12); korn(g, B, H, 8);
    }],
    // Mikrofone einer Pressekonferenz
    presse: [640, 400, (g, B, H) => {
      g.fillStyle = verlauf(g, 0, 0, 0, H, [0, '#121419'], [1, '#08090b']); g.fillRect(0, 0, B, H); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(201,164,92,.10)'; g.fillRect(30 + i * 104 + (j % 2) * 40, 26 + j * 62, 62, 26); }
      g.save(); g.globalCompositeOperation = 'lighter'; schein(g, 110, 60, 260, '206,218,240', 0.4); schein(g, 560, 40, 220, '226,190,116', 0.3); g.restore();
      for (const [x, y, w, k] of [[200, 178, 0.28, 1], [330, 150, -0.04, 1.15], [462, 184, -0.3, 1]]) { g.save(); g.translate(x, y); g.rotate(w); g.scale(k, k); g.fillStyle = verlauf(g, -14, 0, 14, 0, [0, '#0a0b0d'], [0.4, '#50545c'], [1, '#0d0e11']); g.beginPath(); g.moveTo(-13, 40); g.lineTo(13, 40); g.lineTo(9, 260); g.lineTo(-9, 260); g.fill(); g.fillStyle = verlauf(g, -34, 0, 34, 0, [0, '#1a1c20'], [0.35, '#8b909a'], [0.6, '#3a3d44'], [1, '#0d0e10']); g.beginPath(); g.roundRect(-31, -42, 62, 84, 30); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.6; for (let i = -80; i < 90; i += 6) { g.beginPath(); g.moveTo(-40, i); g.lineTo(40, i + 34); g.moveTo(40, i); g.lineTo(-40, i + 34); g.stroke(); } g.restore(); g.fillStyle = '#c9a45c'; g.fillRect(-32, 8, 64, 9); g.restore(); }
      g.fillStyle = verlauf(g, 0, 320, 0, H, [0, '#23262c'], [1, '#0b0c0e']); g.fillRect(0, 338, B, 62); g.fillStyle = 'rgba(201,164,92,.7)'; g.fillRect(0, 338, B, 2); korn(g, B, H, 8);
    }],
  };
  const [B, H, male] = BILD[name], c = flaeche(B, H); male(c.getContext('2d', { willReadFrequently: true }), B, H); return c.toDataURL('image/webp', 0.74);
}
for (const n of ['held', 'direktor', 'trainer', 'stadion', 'ball', 'pokal', 'presse']) if (!nur || nur === n) { const d = Buffer.from((await s.evaluate(zeichne, n)).split(',')[1], 'base64'); fs.writeFileSync(`src/ui/bilder/${n}.webp`, d); console.log(n, d.length); }
await b.close();
