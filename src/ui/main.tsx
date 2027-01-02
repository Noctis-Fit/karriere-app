import { createRoot } from 'react-dom/client';
import { beobachteLauf } from './absturz.ts';
import { ladeSprache } from '../sprache/index.ts';
import { App } from './App.tsx';
import { kern } from './kern.ts';
import './stil.css';
import './netz.css';
import './handy.css';
import './spielgeld.css';
beobachteLauf(() => { void kern.sichereJetzt().catch(() => {}); });
void ladeSprache().then(() => createRoot(document.getElementById('app')!).render(<App />));
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http') && !(globalThis as any).VORSCHAU) navigator.serviceWorker.register('sw.js').catch(() => {});
// Ohne diese Bitte darf der Browser Spielstände löschen, wenn das Gerät voll wird.
void navigator.storage?.persist?.().catch(() => {});
