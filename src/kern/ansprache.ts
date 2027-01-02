/** Töne und Reaktionen der Ansprachen in Worten, ohne weitere Abhängigkeiten, damit auch die Oberfläche sie nutzen kann */
import type { Reaktion, Ton } from './typen.ts';

export const TOENE: Record<Ton, { name: string; text: string; satz: string; einzeln: string }> = {
  motivieren: { name: 'Motivieren', text: 'Mut machen und an die eigene Stärke erinnern', satz: 'Wir können heute jeden schlagen. Geht raus und zeigt es!', einzeln: 'Ich weiß, was in dir steckt. Heute ist dein Tag.' },
  beruhigen: { name: 'Beruhigen', text: 'Druck nehmen und Ordnung geben', satz: 'Ruhig bleiben. Haltet euch an den Plan, dann kommt der Rest von selbst.', einzeln: 'Atme durch. Mach die einfachen Dinge, mehr brauche ich nicht.' },
  fordern: { name: 'Fordern', text: 'Mehr Einsatz und Konzentration verlangen', satz: 'Ich will mehr sehen. Jeder Zweikampf, jeder Meter, bis zum Schluss.', einzeln: 'Von dir erwarte ich mehr. Übernimm Verantwortung.' },
  kritisieren: { name: 'Kritisieren', text: 'Fehler deutlich und laut ansprechen', satz: 'So geht das nicht. Das ist nicht das, was wir besprochen haben!', einzeln: 'Das reicht nicht. So kann ich dich nicht auf dem Platz lassen.' },
  loben: { name: 'Loben', text: 'Gutes hervorheben und Vertrauen zeigen', satz: 'Das ist richtig stark. Genau so weitermachen!', einzeln: 'Sehr gut bisher. Bleib genau so.' },
};
export const REAKTIONEN: Record<Reaktion, string> = { zuendet: 'brennt', gut: 'nimmt es gut auf', nichts: 'zeigt keine Regung', verunsichert: 'wirkt verunsichert', sauer: 'ist sauer' };
