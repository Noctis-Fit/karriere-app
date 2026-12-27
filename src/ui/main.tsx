import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './stil.css';
import './netz.css';
createRoot(document.getElementById('app')!).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http') && !(globalThis as any).VORSCHAU) navigator.serviceWorker.register('sw.js').catch(() => {});
