/** Lesende Sichten auf die Trainerwelt: Rangliste, Trainermarkt, Nationaltrainer, Rivalen und die Akte eines Trainers */
import { geschichtsansichten } from './geschichtsansichten.ts';
import { INTERIM } from './kern/karriere.ts';
import { landVon } from './kern/lebenslauf.ts';
import { niveau } from './kern/markt.ts';
import { landesstaerke } from './kern/nationaltrainer.ts';
import { GAST } from './kern/pokal.ts';
import { istCheftrainer } from './kern/trainerteam.ts';
import { RIVAL, rufVon, traineralter, vertragsende } from './kern/trainerwelt.ts';
import { landname } from './kern/turnier.ts';
import type { Trainerwechsel, Welt } from './kern/typen.ts';
import { meineLiga } from './kern/welt.ts';

const verein = (w: Welt, id?: string) => id && w.vereine[id] ? { id, name: w.vereine[id].name } : null;
/** Wo ein Trainer gerade arbeitet */
function stelle(w: Welt, name: string) {
  if (name === w.nutzer) return { verein: istCheftrainer(w) ? verein(w, w.verein) : null, land: w.nationaltrainer?.land ?? null };
  return { verein: verein(w, Object.values(w.vereine).find(v => v.trainer === name && v.liga !== GAST)?.id), land: Object.entries(w.trainerwelt?.national ?? {}).find(([, x]) => x.trainer === name)?.[0] ?? null };
}
const person = (w: Welt, name: string) => { const p = w.trainer?.[name], ich = name === w.nutzer; return { name, ich, ruf: Math.round(rufVon(w, name)), nat: ich ? null : p?.nat ?? null, alter: ich || !p ? null : traineralter(w, name) }; };
const TEXT: Record<Trainerwechsel['art'], string> = { neu: 'übernimmt', entlassen: 'entlassen bei', zurueck: 'tritt zurück bei', auslauf: 'Vertrag endet bei', abgeworben: 'verlässt', ruhestand: 'beendet die Laufbahn', verband: 'wird Nationaltrainer', verbandsende: 'nicht mehr Nationaltrainer' };

export const traineransichten = {
  trainerwelt(w: Welt, nur: 'alle' | 'land' = 'alle') {
    const land = meineLiga(w).land, t = w.trainerwelt, hier = (id: string) => nur === 'alle' || landVon(w, id) === land, wo = new Map<string, { verein: { id: string; name: string } | null; land: string | null }>();
    for (const v of Object.values(w.vereine)) if (v.trainer && v.trainer !== INTERIM && v.liga !== GAST && !v.hauptverein && w.trainer?.[v.trainer] && hier(v.id)) wo.set(v.trainer, { verein: verein(w, v.id), land: null });
    if (nur === 'alle') { for (const [l, x] of Object.entries(t?.national ?? {})) if (x.trainer) wo.set(x.trainer, { verein: null, land: l }); for (const n of w.trainerfrei ?? []) if (!wo.has(n) && w.trainer?.[n]) wo.set(n, { verein: null, land: null }); }
    // Der Nutzer steht in der Liste, sobald er selbst Cheftrainer oder Nationaltrainer ist.
    if (w.nationaltrainer || istCheftrainer(w) && (!w.verein || hier(w.verein))) wo.set(w.nutzer, stelle(w, w.nutzer));
    const alle = [...wo].map(([name, x]) => ({ ...person(w, name), ...x, landname: x.land && landname(w, x.land) })).sort((a, b) => b.ruf - a.ruf || a.name.localeCompare(b.name, 'de')).map((x, i) => ({ ...x, rang: i + 1 }));
    const g = w.geschichte, wechsel = (t?.wechsel ?? []).filter(x => x.art !== 'abgeworben' && (nur === 'alle' || (x.verein ? hier(x.verein) : x.land === land))).slice(0, 40);
    return { land, nutzer: w.nutzer, trainer: istCheftrainer(w), liste: alle.filter(x => x.rang <= 30 || x.ich),
      wechsel: wechsel.map((x, i) => ({ key: `${x.datum}/${x.trainer}/${i}`, datum: x.datum, trainer: x.trainer, akte: !!w.trainer?.[x.trainer] || !!g?.trainer[x.trainer], text: TEXT[x.art], verein: x.art === 'ruhestand' ? null : verein(w, x.verein), land: x.land && landname(w, x.land), woher: verein(w, x.woher)?.name ?? null, grund: x.grund ?? null })),
      offen: (w.stellen ?? []).filter(s => s.amt === 'trainer' && hier(s.verein)).map(s => ({ ...verein(w, s.verein)!, seit: s.seit, n: niveau(w, s.verein), liga: w.ligen.find(l => l.id === w.vereine[s.verein].liga)?.name ?? '' })).sort((a, b) => b.n - a.n).slice(0, 12),
      national: Object.keys(w.nationen ?? {}).map(l => ({ l, n: landesstaerke(w, l) })).sort((a, b) => b.n - a.n).slice(0, 40).map(({ l }) => { const ich = w.nationaltrainer?.land === l, name = ich ? w.nutzer : t?.national[l]?.trainer, s = ich ? w.nationaltrainer! : name ? w.trainer?.[name]?.nation?.at(-1) : undefined; return { id: l, land: landname(w, l), trainer: name ?? null, ich, seit: ich || !name ? null : t!.national[l].seit, bilanz: s ? [s.s, s.u, s.n] as const : null }; }),
      rivalen: [...(t?.rivalen ?? [])].filter(r => r.hitze >= 20 || r.a === w.nutzer || r.b === w.nutzer).sort((a, b) => +(b.a === w.nutzer || b.b === w.nutzer) - +(a.a === w.nutzer || a.b === w.nutzer) || b.hitze - a.hitze).slice(0, 15).map(r => ({ a: r.a, b: r.b, ich: r.a === w.nutzer || r.b === w.nutzer, grund: r.grund, scharf: r.hitze >= RIVAL, bilanz: [r.s, r.u, r.n] as const })),
      duelle: Object.entries(t?.duelle ?? {}).sort((a, b) => b[1][0] - a[1][0]).slice(0, 15).map(([name, [sp, s, u, n]]) => ({ name, sp, s, u, n })) };
  },
  /** Alles über einen Trainer. Ohne Bilanz im Spiel bleiben die Zahlen leer. */
  trainerakte(w: Welt, name: string) {
    const b = geschichtsansichten.trainerbilanz(w, name), p = name === w.nutzer ? undefined : w.trainer?.[name]; if (!b && !p || name === INTERIM) return null; const wo = stelle(w, name), t = w.trainerwelt;
    return { bilanz: b, ...person(w, name), ...wo, landname: wo.land && landname(w, wo.land), natGeschaetzt: !!p?.natGeschaetzt, erfunden: !!p?.erfunden, vertrag: wo.verein ? vertragsende(p) : null, frei: p?.frei ?? null, herkunft: p?.nat ? w.nationen?.[p.nat]?.name ?? null : null,
      nation: [...(p?.nation ?? [])].reverse().map(s => ({ ...s, name: landname(w, s.land) })), wechsel: (t?.wechsel ?? []).filter(x => x.trainer === name && x.grund).slice(0, 5).map(x => ({ datum: x.datum, verein: verein(w, x.verein)?.name ?? '', grund: x.grund! })),
      rivalen: (t?.rivalen ?? []).filter(r => (r.a === name || r.b === name) && r.hitze >= RIVAL).sort((a, b) => b.hitze - a.hitze).map(r => ({ name: r.a === name ? r.b : r.a, grund: r.grund, bilanz: r.a === name ? [r.s, r.u, r.n] as const : [r.n, r.u, r.s] as const })), duell: t?.duelle[name] ?? null };
  },
};
