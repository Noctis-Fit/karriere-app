import { createRoot } from 'react-dom/client';
import { beobachteLauf } from './absturz.ts';
import { App } from './App.tsx';
import { kern } from './kern.ts';
import './stil.css';
import './netz.css';
beobachteLauf(() => { void kern.sichereJetzt().catch(() => {}); });
createRoot(document.getElementById('app')!).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http') && !(globalThis as any).VORSCHAU) navigator.serviceWorker.register('sw.js').catch(() => {});
