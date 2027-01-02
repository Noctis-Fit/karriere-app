import { expect, test } from 'vitest';
import { ansichten } from '../src/ansichten.ts';
import { ergaenzeMedien } from '../src/kern/medien.ts';
import { eigenesSpielHeute, spieleDesTages, weiter } from '../src/kern/tag.ts';
import { benennePartieUm } from '../src/kern/umbenennung.ts';
import { stelleUm, VERSION } from '../src/kern/version.ts';
import { testwelt } from './hilfe.ts';

/** Frühere Namen und Kennungen, verschlüsselt, damit sie nicht im Quelltext stehen */
const alt = (t: string) => Buffer.from(t, 'base64').toString();
const NETZ = alt('Z2V3aXR0ZXI=');
const BILD = alt('Ym9vbQ==');
const HAUS = alt('RGlja2Vy');
const HAUSID = alt('ZGlja2Vy');
const MARKT = alt('VHJhbnNmZXJyYW1zY2guZGU=');
const REPORTER = alt('TWFyaW8gQmFtYml6aW1v');
const EXPERTE = alt('RGlkaSBIw6RobmNoZW4=');
const SHOW = alt('YXRzaXNraSBieSBnYW1lcnNpcw==');
const SHOWID = alt('YXRzaXNraQ==');

const bis = (w: any, datum: string) => { while (w.datum < datum) { if (eigenesSpielHeute(w)) spieleDesTages(w); weiter(w, 'tag'); } };
test('Ältere Spielstände bekommen die neuen Namen und laufen weiter', () => {
  const w: any = testwelt('trainer', 11); bis(w, '2026-09-20'); const n = w.medien.netz, wert = n.ich.meckerecke, s: any = Object.values(w.spieler)[0], tag = w.datum;
  w.version = 3; n.ich = { [NETZ]: wert, [BILD]: n.ich.linsensalat, zappelfilm: n.ich.zappelfilm }; n.folgt = [`${BILD}/p/${HAUS}`, `${NETZ}/p/${MARKT}`, `${NETZ}/v/v0`]; s.name = `Gary ${HAUS}`;
  w.medien.zuletzt[`reporter/alltag/${EXPERTE}`] = tag; w.medien.beitraege[0] = { ...w.medien.beitraege[0], netz: NETZ, haus: HAUSID, art: 'presse', name: HAUS, text: `${REPORTER} meldet: ${s.name} fehlt. Wenn es im ${HAUS} steht, stimmt es. Ein Gewitter zieht auf, je dicker, desto besser.` };
  w.post[0] = { ...w.post[0], titel: `Du bist heute bei ${SHOW}`, von: MARKT.split('.')[0] }; stelleUm(w); expect(w.version).toBe(VERSION);
  expect(n.ich.meckerecke).toBe(wert); expect(Object.keys(n.ich).sort()).toEqual(['linsensalat', 'meckerecke', 'zappelfilm']); expect(n.folgt).toEqual(['linsensalat/p/Kreidestrich', 'meckerecke/p/Wechselbude DE', 'meckerecke/v/v0']);
  expect(w.medien.zuletzt['reporter/alltag/Hubert Hitzkopf']).toBe(tag); expect(w.medien.beitraege[0]).toMatchObject({ netz: 'meckerecke', haus: 'kreidestrich', name: 'Kreidestrich', text: `Konrad Koffer meldet: ${s.name} fehlt. Wenn es im Kreidestrich steht, stimmt es. Ein Gewitter zieht auf, je dicker, desto besser.` });
  expect(s.name).toBe(`Gary ${HAUS}`); expect(w.post[0]).toMatchObject({ titel: 'Du bist heute bei Sofakonferenz', von: 'Wechselbude' });
  expect(benennePartieUm(w, { ereignisse: [{ stimme: { name: EXPERTE, text: SHOWID } }] })).toEqual({ ereignisse: [{ stimme: { name: 'Hubert Hitzkopf', text: 'sofa' } }] }); expect(benennePartieUm(w, null)).toBeNull();
  ergaenzeMedien(w); bis(w, '2026-10-20'); expect(ansichten.netzprofil(w, 'meckerecke', 'p/Kreidestrich').beitraege.length).toBeGreaterThan(0);
});
