/**
 * Baut aus dist-store/ das Xcode-Projekt in store/ios. Läuft ohne Mac, erst das Übersetzen braucht einen.
 * Aufruf im Ordner store: npm ci && node bereite.mjs (Node ab Version 24)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const cap = (...a) => execFileSync('npx', ['cap', ...a], { stdio: 'inherit' });
if (!fs.existsSync('../dist-store/index.html')) throw new Error('Zuerst die Store-Fassung bauen: npx vite build --mode store');
for (const o of ['www', 'ios']) fs.rmSync(o, { recursive: true, force: true });
fs.cpSync('../dist-store', 'www', { recursive: true }); fs.rmSync('www/sw.js');
cap('add', 'ios');
const APP = 'ios/App/App/', plist = APP + 'Info.plist', tausche = (t, s, n) => { if (!t.includes(s)) throw new Error(`Die Vorlage von Capacitor hat sich geändert: ${s}`); return t.replace(s, n); };
let t = fs.readFileSync(plist, 'utf8');
t = tausche(t, '<string>en</string>', '<string>de</string>');
// Ohne diese Texte beendet iOS die App, sobald jemand in der Auswahl eines Fotos oder Videos die Kamera öffnet.
t = tausche(t, '<key>LSRequiresIPhoneOS</key>', `<key>CFBundleLocalizations</key>
	<array>${['de', 'en', 'es', 'fr', 'it', 'pt', 'nl', 'pl', 'tr'].map(s => `<string>${s}</string>`).join('')}</array>
	<key>ITSAppUsesNonExemptEncryption</key>
	<false/>
	<key>NSCameraUsageDescription</key>
	<string>Nur wenn du für einen Beitrag im Spiel selbst ein Foto oder Video aufnimmst. Es bleibt auf deinem Gerät.</string>
	<key>NSMicrophoneUsageDescription</key>
	<string>Nur für den Ton, wenn du für einen Beitrag im Spiel selbst ein Video aufnimmst. Es bleibt auf deinem Gerät.</string>
	<key>LSRequiresIPhoneOS</key>`);
t = tausche(t, '<string>armv7</string>', '<string>arm64</string>');
fs.writeFileSync(plist, t);
fs.copyFileSync('symbol.png', APP + 'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
for (const n of ['', '-1', '-2']) fs.copyFileSync('start.png', `${APP}Assets.xcassets/Splash.imageset/splash-2732x2732${n}.png`);
console.log('Fertig: store/ios/App/App.xcodeproj');
