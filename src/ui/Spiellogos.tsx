/** Eigene Logos der beiden Spielgeld-Apps. Quadratisch, ohne Rundung, damit das Handy sie selbst beschneiden kann. */
import { useId } from 'react';
import { CASINO, WETTAPP } from '../kern/marken.ts';
/** Wett-App: Der Ball prallt vom Pfosten ins Tor */
export function WettLogo() {
  const g = useId(); return <svg viewBox="0 0 64 64" role="img" aria-label={WETTAPP}><defs><linearGradient id={g} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f6f78" /><stop offset="1" stopColor="#062d3c" /></linearGradient></defs><rect width="64" height="64" fill={`url(#${g})`} /><rect y="51" width="64" height="13" fill="#2f8449" />
    <path d="M24 16v35M33 16v35M42 16v35M51 16v35M16 24h48M16 33h48M16 42h48" stroke="#ffffff38" strokeWidth="1.5" /><path d="M13.5 55V13.5H64" fill="none" stroke="#fff" strokeWidth="6" /><path d="M4 32l5 2M5 42l5-1M7 23l4 4" stroke="#c6f24e" strokeWidth="2.6" strokeLinecap="round" /><circle cx="31" cy="36" r="11.5" fill="#c6f24e" stroke="#0a3b46" strokeWidth="2.2" /><path d="m31 30 5.7 4.1-2.2 6.7h-7l-2.2-6.7Z" fill="#0a3b46" /><path d="M31 30v-5M36.7 34.1l5-1.6M34.5 40.8l3 4.2M27.5 40.8l-3 4.2M25.3 34.1l-5-1.6" stroke="#0a3b46" strokeWidth="1.8" /></svg>;
}
/** Casino: Kopf eines goldenen Dackels mit Fliege */
export function CasinoLogo() {
  const g = useId(); return <svg viewBox="0 0 64 64" role="img" aria-label={CASINO}><defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4b1470" /><stop offset="1" stopColor="#8d1c5c" /></linearGradient></defs><rect width="64" height="64" fill={`url(#${g})`} />
    <path d="M15 64c-1-14 2-22 6-28l17 3c0 9 2 17 5 25Z" fill="#c98a2b" /><path d="M14 27c0-10 8-16 17-16 7 0 11 4 14 9l12 6c4 2 5 5 4 8-1 4-5 5-10 5H33c-11 0-19-4-19-12Z" fill="#e9b04a" /><path d="M41 39c6 1 14 0 19-3-2 3-5 4-9 4Z" fill="#c98a2b" /><path d="M22 13c-9 0-15 8-15 19 0 9 3 15 8 15 6 0 11-8 12-18 1-8 0-16-5-16Z" fill="#9c5f1a" /><ellipse cx="58.5" cy="28.5" rx="4" ry="3.2" fill="#23102f" /><circle cx="39" cy="22" r="2.8" fill="#23102f" /><circle cx="40" cy="21" r=".9" fill="#fff" /><path d="M36 17c2-1.5 4-1.5 5.5-.5" stroke="#9c5f1a" strokeWidth="1.8" fill="none" strokeLinecap="round" /><path d="m29 52-11-6v13l11-5 12 6V46Z" fill="#7fe0c3" /><circle cx="29.5" cy="52.5" r="3.2" fill="#2c9c7c" /></svg>;
}
