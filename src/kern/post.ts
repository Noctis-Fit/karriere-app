/**
 * Postfach: Spieler und Mitarbeiter melden sich passend zur Lage im Verein.
 * Manche Nachrichten lassen sich beantworten. Die Antwort verändert die Zufriedenheit des Spielers.
 */
import { einsatzbereit, kader } from './aufstellung.ts';
import { formationsname } from './formationen.ts';
import { antworteVorstand } from './karriere.ts';
import { zielwunsch } from './aemter.ts';
import { zielzuschlag } from './vereinswelt.ts';
import { ueberrede } from './lebenslauf.ts';
import { leiteWeiter, nachAntwort } from './messenger.ts';
import { lerneMannschaft } from './scouting.ts';
import { stabmonat } from './stab.ts';
import { binIch, istCheftrainer, istJugendtrainer, unterChef } from './trainerteam.ts';
import { alter, plusTage, tageZwischen, zeige } from './datum.ts';
import { niveau, selbst, trainerwuensche, vereinbarung, zeigeGeld } from './markt.ts';
import { charakter } from './charakter.ts';
import { loese, vertrauen } from './kabine.ts';
import { kraefte, type Team } from './spiel.ts';
import { staerke } from './staerke.ts';
import { ligatabelle } from './tabelle.ts';
import { spieleAm, spieleVonVerein } from './spielbuch.ts';
import type { Antwort, Spieler, Welt } from './typen.ts';
import { meineLiga, nachricht } from './welt.ts';
import { antworteTrainervertrag, duellhinweis } from './trainerwelt.ts';
import type { Zufall } from './zufall.ts';
import { antworteErmittlung } from './wettskandal.ts';
import { ideenname, TAKTIKEN, vorgabenVon } from './taktiken.ts';

const grenze = (x: number) => Math.max(0, Math.min(100, x));
export const stimme = (s: Spieler, d: number) => { s.zufrieden = grenze(s.zufrieden + d); };
const spielerPost = (w: Welt, s: Spieler, titel: string, text: string, antworten?: Antwort[]) => {
  nachricht(w, titel, text, false, s.name); Object.assign(w.post[0], { spieler: s.id }, antworten && { antworten }); s.gemeldet = w.datum; leiteWeiter(w, s, w.post[0]);
};
const lange = (w: Welt, s: Spieler, tage: number) => !s.gemeldet || tageZwischen(s.gemeldet, w.datum) >= tage;
/** Einsätze und Minuten in allen Wettbewerben */
const gesamt = (s: Spieler) => ({ sp: s.stat.sp + (s.pokal?.sp ?? 0), min: s.stat.min + (s.pokal?.min ?? 0) });
/** Anteil der möglichen Minuten in dieser Saison und bisherige Ligaspiele des Vereins. */
function einsatz(w: Welt, s: Spieler) { const n = spieleVonVerein(w, s.verein!).filter(x => x.erg).length; return { n, anteil: n ? Math.max(gesamt(s).min / (n * 90), gesamt(s).sp / n * 0.5) : 0 }; }

/** Einmal pro Woche: Stimmung anpassen und höchstens zwei Spieler sich melden lassen. */
export function spielerwoche(w: Welt, z: Zufall) {
  if (!w.verein) return;
  if (w.datum.slice(5, 7) === '06' || w.datum.slice(5, 7) === '07') return; // Sommerpause
  const k = kader(w, w.verein), reihe = [...k].sort((a, b) => staerke(b) - staerke(a)); let briefe = unterChef(w) && !w.interim ? 2 : 0; // Mit Sorgen gehen Spieler zum Cheftrainer.
  for (const s of k) {
    if (binIch(w, s.id)) continue; // Der Nutzer schreibt sich nicht selbst.
    const { n, anteil } = einsatz(w, s), rang = s.pos === 'TW' ? (k.some(x => x.pos === 'TW' && staerke(x) > staerke(s)) ? 99 : 0) : reihe.indexOf(s) + (alter(s.geb, w.datum) < 19 ? 6 : 0), soll = rang < 11 ? 0.65 : rang < 16 ? 0.35 : rang < 22 ? 0.12 : 0;
    s.zufrieden += (70 - s.zufrieden) * 0.02;
    if (n >= 4 && !s.verletzt) stimme(s, anteil < soll * 0.6 ? -2.2 * (1 + (charakter(w, s).ehrgeiz - 50) / 125) * (1 - (vertrauen(w, s.id) - 50) / 200) : anteil >= soll ? 0.8 : -0.5);
    if (s.versprochen && s.versprochen.bis <= w.datum) {
      const gehalten = gesamt(s).sp - s.versprochen.sp >= 3; delete s.versprochen; stimme(s, gehalten ? 14 : -22);
      if (!gehalten) spielerPost(w, s, 'Du hast dein Wort nicht gehalten', 'Du hattest mir mehr Einsätze versprochen. Darauf habe ich mich verlassen. So kann es nicht weitergehen.', AUSREDE);
      continue;
    }
    if (briefe >= 2 || !lange(w, s, 70) || vereinbarung(w, s.id) || s.verletzt || s.versprochen || s.karriereende) continue;
    if (s.zufrieden < 48 && n >= 5 && anteil < soll * 0.6 && z.chance(0.5)) {
      briefe++; spielerPost(w, s, 'Ich möchte mehr spielen', `Ich stehe bei ${gesamt(s).sp} ${gesamt(s).sp === 1 ? 'Einsatz' : 'Einsätzen'} in ${n} Spielen. Das reicht mir nicht. Wie planst du mit mir?`, SPIELZEIT);
    } else if (s.stat.sp >= 5 && s.form > 6 && z.chance(0.12)) {
      briefe++; spielerPost(w, s, 'Es läuft gerade richtig gut', `Danke für das Vertrauen. Ich fühle mich in Form und will das am Wochenende wieder zeigen.`); stimme(s, 2);
    } else if (selbst(w, w.verein) && !s.leiheVon && staerke(s) >= niveau(w, w.verein) - 2 && tageZwischen(w.datum, s.vertragBis) < 330 && z.chance(0.1)) {
      briefe++; spielerPost(w, s, 'Wie geht es mit meinem Vertrag weiter?', `Mein Vertrag endet am ${zeige(s.vertragBis)}. Ich würde gern wissen, ob ihr mit mir plant.`, VERTRAG);
    }
  }
}
const SPIELZEIT: Antwort[] = [
  { text: 'Du bekommst deine Einsätze.', art: 'versprechen' }, { text: 'Zeig dich im Training, dann spielst du.', art: 'abwarten' }, { text: 'Du darfst dir einen neuen Verein suchen.', art: 'gehen' },
];
const AUSREDE: Antwort[] = [{ text: 'Du hast recht, das war mein Fehler.', art: 'entschuldigen' }, { text: 'Entscheidungen treffe ich.', art: 'hart' }, { text: 'Dann trennen sich unsere Wege.', art: 'gehen' }];
const VERTRAG: Antwort[] = [{ text: 'Wir wollen mit dir verlängern.', art: 'plan' }, { text: 'Das entscheiden wir später.', art: 'abwarten' }, { text: 'Wir planen ohne dich.', art: 'gehen' }];

export function beantwortePost(w: Welt, id: number, nr: number): string { const p = w.post.find(x => x.id === id), t = beantworte(w, id, nr); if (p) nachAntwort(w, p, nr, t); return t; }
function beantworte(w: Welt, id: number, nr: number): string {
  const p = w.post.find(x => x.id === id), a = p?.antworten?.[nr], s = p?.spieler ? w.spieler[p.spieler] : null;
  if (!p || !a) throw new Error('Diese Antwort gibt es nicht.'); if (p.beantwortet !== undefined) throw new Error('Diese Nachricht ist schon beantwortet.');
  if (a.art === 'verlaengern' || a.art === 'auslaufen') { p.beantwortet = nr; p.gelesen = true; return antworteVorstand(w, a.art, p.gehalt!); }
  if (a.art === 'gestehen' || a.art === 'leugnen' || a.art === 'schweigen') { p.beantwortet = nr; p.gelesen = true; return antworteErmittlung(w, a.art); }
  if (a.art === 'trainerbleibt' || a.art === 'trainergeht') { p.beantwortet = nr; p.gelesen = true; return antworteTrainervertrag(w, a.art, p.titel); }
  if (!s || s.verein !== w.verein) { p.beantwortet = nr; p.gelesen = true; return 'Der Spieler ist nicht mehr im Verein.'; }
  p.beantwortet = nr; p.gelesen = true;
  if (a.art === 'schlichten' || a.art === 'ermahnen' || a.art === 'laufenlassen') { const b = p.spieler2 ? w.spieler[p.spieler2] : null; return !b || b.verein !== w.verein ? 'Die Sache hat sich erledigt.' : loese(w, s, b, a.art); }
  switch (a.art) {
    case 'versprechen': stimme(s, 16); s.versprochen = { bis: plusTage(w.datum, 56), sp: gesamt(s).sp }; return `${s.name} vertraut dir und erwartet in den nächsten acht Wochen mindestens drei Einsätze.`;
    case 'abschied': stimme(s, 10); return `${s.name} freut sich auf die letzten Spiele.`;
    case 'weitermachen': return ueberrede(w, s);
    case 'plan': stimme(s, 8); return `${s.name} freut sich auf die Gespräche.`;
    case 'entschuldigen': stimme(s, 9); return `${s.name} nimmt die Entschuldigung an.`;
    case 'hart': stimme(s, -8); return `${s.name} ist enttäuscht.`;
    case 'gehen': stimme(s, 4); s.liste = true; return `${s.name} steht jetzt auf der Transferliste.`;
    default: stimme(s, staerke(s) > niveau(w, w.verein) ? -5 : 2); return `${s.name} hat deine Antwort gelesen.`;
  }
}

/** Zwei Tage vor dem eigenen Spiel: Gegneranalyse des Co-Trainers und Hinweis der Physiotherapeuten. */
export function vorbericht(w: Welt) {
  const in2 = plusTage(w.datum, 2), s = spieleAm(w, in2).find(x => !x.erg && (x.h === w.verein || x.a === w.verein)); if (!s || istJugendtrainer(w)) return; lerneMannschaft(w, s.h === w.verein ? s.a : s.h);
  const g = w.vereine[s.h === w.verein ? s.a : s.h], t = g.taktik, elf = t.elf.flatMap((id, platz) => id && w.spieler[id] ? [{ id, platz, fit: 95, seit: 0, gelb: false, note: 6 }] : []);
  if (elf.length < 11) return;
  const k = kraefte(w, { formation: t.formation, elf, ausrichtung: 0, pressing: t.pressing, ki: true, stil: t.stil, vorgaben: vorgabenVon(t), rollen: {}, schuetzen: {}, anweisungen: {} } as unknown as Team), ab = k.abwehr, an = k.angriff, min = ab.indexOf(Math.min(...ab)), max = an.indexOf(Math.max(...an));
  const torjaeger = kader(w, g.id).sort((a, b) => b.stat.tore - a.stat.tore)[0];
  // Die rechte Abwehrseite des Gegners liegt auf unserer linken Angriffsseite.
  w.post = w.post.filter(p => !p.titel.startsWith('Analyse: ')); // nur die aktuelle Analyse behalten
  nachricht(w, `Analyse: ${g.name}`, `${g.name} spielt wohl im ${formationsname(t.formation)}. ${t.stil ? `Die Spielidee: ${ideenname(t.stil)}. ${TAKTIKEN[t.stil].text} ` : ''}Am anfälligsten ist die Abwehr ${['auf ihrer linken Seite, also über unsere rechte', 'in der Mitte', 'auf ihrer rechten Seite, also über unsere linke'][min]}. Am gefährlichsten sind sie ${['über links', 'durch die Mitte', 'über rechts'][max]}.${torjaeger?.stat.tore ? ` Bester Torschütze ist ${torjaeger.name} mit ${torjaeger.stat.tore} ${torjaeger.stat.tore === 1 ? 'Tor' : 'Toren'}.` : ''}`, false, w.modus === 'trainer' ? 'Co-Trainer' : 'Spielanalyst');
  const duell = duellhinweis(w, g.id); if (duell) nachricht(w, `Trainerduell mit ${g.trainer}`, duell, false, 'Medienabteilung');
  const muede = kader(w, w.verein).filter(x => einsatzbereit(x) && x.fit < 78 && w.vereine[w.verein].taktik.elf.includes(x.id));
  if (muede.length) nachricht(w, 'Belastung vor dem Spiel', `${muede.map(x => `${x.name} (${Math.round(x.fit)} %)`).join(', ')} ${muede.length === 1 ? 'ist' : 'sind'} noch nicht erholt. Eine Pause würde das Verletzungsrisiko senken.`, false, 'Physiotherapeut');
}

/** Saisonziel des Vorstands: erwarteter Platz nach Kaderstärke, mit etwas Spielraum. */
export function saisonziel(w: Welt) { const l = meineLiga(w).vereine, r = [...l].sort((a, b) => niveau(w, b) - niveau(w, a)).indexOf(w.verein) + 1; return Math.min(l.length, r === 1 ? 1 : r + 2); }
export function vorstandsziel(w: Welt, mindestens = 1) {
  if (!w.verein) return; w.ziel = Math.max(mindestens, Math.min(meineLiga(w).vereine.length, saisonziel(w) + zielwunsch(w) + zielzuschlag(w))); const { vereine: { length: l }, stufe, land } = meineLiga(w), abstieg = w.ligen.some(x => x.land === land && x.stufe === stufe + 1);
  nachricht(w, 'Unser Ziel für die Saison', w.ziel === 1 ? 'Wir erwarten die Meisterschaft.' : w.ziel <= 3 && stufe > 1 && !w.vereine[w.verein].hauptverein ? `Wir wollen aufsteigen. Dafür erwarten wir mindestens Platz ${w.ziel}.` : w.ziel >= l - 2 ? abstieg ? 'Wir wollen die Klasse sicher halten. Alles darüber hinaus ist ein Erfolg.' : 'Wir wollen uns weiterentwickeln und möglichst viele Punkte holen.' : `Wir erwarten mindestens Platz ${w.ziel}.`, false, 'Vorstand');
}
/** Am Monatsersten: Vorstand, Jugendleiter, Scouts und Trainer. */
export function monatspost(w: Welt, z: Zufall) {
  if (!w.verein) return; stabmonat(w, z);
  const m = w.datum.slice(5, 7), v = w.vereine[w.verein], l = meineLiga(w), k = kader(w, v.id);
  if (['11', '02', '04'].includes(m) && (!unterChef(w) || w.interim)) {
    const t = ligatabelle(l, w.spiele), platz = t.findIndex(x => x.verein === v.id) + 1;
    if (t[0].sp > 3 && w.ziel) nachricht(w, platz <= w.ziel ? 'Der Vorstand ist zufrieden' : platz <= w.ziel + 3 ? 'Der Vorstand erwartet mehr' : 'Der Vorstand ist unzufrieden', `Wir stehen auf Platz ${platz}, das Ziel ist ${w.ziel === 1 ? 'die Meisterschaft' : `Platz ${w.ziel}`}. ${platz <= w.ziel ? 'Weiter so.' : platz <= w.ziel + 3 ? 'Wir sind noch in Reichweite, brauchen jetzt aber Ergebnisse.' : 'So erreichen wir unser Ziel nicht. Wir erwarten eine schnelle Wende.'}`, platz > w.ziel + 3, 'Vorstand');
  }
  const jung = k.filter(s => alter(s.geb, w.datum) <= 20 && s.pot - staerke(s) >= 9).sort((a, b) => b.pot - a.pot)[0];
  if (['09', '12', '03'].includes(m) && jung) { nachricht(w, `${jung.name} macht Fortschritte`, `${jung.name} (${jung.pos}, ${alter(jung.geb, w.datum)}) gehört zu unseren größten Talenten. Regelmäßige Einsätze würden die Entwicklung beschleunigen.`, false, 'Jugendleiter'); w.post[0].spieler = jung.id; }
  if (w.modus === 'sportdirektor' && !w.vereint && ['11', '05'].includes(m)) {
    const b = trainerwuensche(w)[0];
    if (b) { nachricht(w, `Ich brauche Verstärkung: ${b.pos}`, `Auf dieser Position sind wir zu dünn besetzt. Passen würden ${b.spieler.map(s => `${s.name} (Stärke ${staerke(s)})`).join(', ')}. Das Budget liegt bei ${zeigeGeld(v.konto)}.`, false, `Trainer ${v.trainer}`); w.post[0].spieler = b.spieler[0].id; }
  }
  if (istCheftrainer(w) && !w.vereint && ['10', '05'].includes(m)) nachricht(w, 'Welche Spieler wünschst du dir?', 'Wir bereiten die nächsten Transfers vor. Merke bis zu drei Wunschspieler vor, dann versuche ich, sie zu holen.', false, 'Sportdirektor');
  const leihe = Object.values(w.spieler).filter(s => s.leiheVon === v.id && s.verein);
  if (leihe.length && z.chance(0.5)) { const s = z.aus(leihe); nachricht(w, `Leihspieler ${s.name}`, `${s.name} kommt bei ${w.vereine[s.verein!].name} auf ${s.stat.sp} Einsätze und ${s.stat.tore} Tore.`, false, 'Chefscout'); w.post[0].spieler = s.id; }
}
