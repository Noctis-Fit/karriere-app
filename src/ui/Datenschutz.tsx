import { DATENSCHUTZ } from '../../werkzeug/store/datenschutztext.ts';
import { sprache } from '../sprache/index.ts';
import { Fenster } from './teile.tsx';
/** Datenschutzerklärung der Store-Fassung, auf Deutsch und für alle anderen Sprachen auf Englisch */
export function Datenschutz({ zu }: { zu: () => void }) {
  const s = sprache() === 'de' ? 'de' : 'en', d = DATENSCHUTZ[s];
  return <Fenster titel="Datenschutz" zu={zu}><div lang={s} translate="no">{d.text.map(([t, l]) => <section key={t}><h3>{t}</h3>{l.map(x => <p key={x}>{x}</p>)}</section>)}</div></Fenster>;
}
