/** Eigene Seite zum Ausprobieren der Chancen, siehe werkzeug/eingriffsprobe.mjs. Die App selbst bindet das nicht ein. */
import { createRoot } from 'react-dom/client';
import Chance3D from './Chance3D.tsx';
import './chance.css';
import type { Chancenteam } from './chancenszene.ts';

createRoot(document.getElementById('app')!).render(<Chance3D teams={(globalThis as unknown as { PROBE: [Chancenteam, Chancenteam] }).PROBE} />);
