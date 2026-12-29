/** Das Handy: Startbildschirm mit allen Apps. Eine neue App braucht nur eine Zeile in `APPS` und ihre Seite in App.tsx. */
import type { ReactNode } from 'react';
import type { Ansichten } from '../ansichten.ts';
import { Netzlogo } from './Netzteile.tsx';
import { useAnsicht, useApp, zeige, zeigeMitTag, type Seite } from './teile.tsx';

type Kopf = ReturnType<Ansichten['kopf']>;
type Netze = ReturnType<Ansichten['netze']>;
/** `Logo`: SVG, das ein Quadrat ganz ausfüllt, die Ecken rundet das Handy. `neu`: Zahl am Symbol. `unten`: steht in der Leiste am unteren Rand */
export interface App { id: string; name: string; Logo: () => ReactNode; seite: Seite; neu?: (k: Kopf, n: Netze) => number; unten?: boolean }

const MailLogo = () => <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#d3ab60" /><rect x="12" y="18" width="40" height="28" rx="4" fill="#171206" /><path d="m14 21 18 14 18-14" fill="none" stroke="#f4dfb0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const WhatsupLogo = () => <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#3f7a2c" /><path d="M14 14h36a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H33L21 54V44h-7a5 5 0 0 1-5-5V19a5 5 0 0 1 5-5Z" fill="#fff" /><path d="M26.500 24.500a5.700 5.700 0 1 1 8 5.200c-1.700.8-2.500 1.700-2.500 3.300" fill="none" stroke="#3f7a2c" strokeWidth="3.800" strokeLinecap="round" /><circle cx="32" cy="38.300" r="2.400" fill="#3f7a2c" /></svg>;
const netz = (id: 'gewitter' | 'boom' | 'trak', name: string): App => ({ id, name, Logo: () => <Netzlogo n={id} />, seite: { art: 'netz', id }, neu: (_, n) => n.find(x => x.id === id)?.neu ?? 0 });
export const APPS: App[] = [
  { id: 'mail', name: 'Mail', Logo: MailLogo, seite: { art: 'post' }, neu: k => k.ungelesen, unten: true },
  { id: 'whatsup', name: 'What’s up', Logo: WhatsupLogo, seite: { art: 'messenger' }, neu: k => k.chats, unten: true },
  netz('gewitter', 'geWITTER'), netz('boom', 'SinsterBoom'), netz('trak', 'Tik Trak'),
];
function Symbol({ a, k, n }: { a: App; k: Kopf; n: Netze }) {
  const { gehe } = useApp(), neu = a.neu?.(k, n) ?? 0;
  return <button className="appsymbol" aria-label={neu ? `${a.name}, ${neu} neu` : a.name} onClick={() => gehe(a.seite)}><i><a.Logo /></i><span>{a.name}</span>{neu > 0 && <em>{neu > 99 ? '99+' : neu}</em>}</button>;
}
export function Handy() {
  const k = useAnsicht('kopf'), n = useAnsicht('netze'), post = useAnsicht('post'), m = useAnsicht('messenger'), { gehe } = useApp(); if (!k || !n || !post || !m) return null;
  const neues = [...m.chats.filter(c => c.neu).slice(0, 1).map(c => ({ id: c.id, app: 'What’s up', titel: c.name, text: c.letzte, wann: c.wann, seite: { art: 'messenger', id: c.id } as Seite })), ...post.filter(p => !p.gelesen).slice(0, 2).map(p => ({ id: String(p.id), app: 'Mail', titel: p.von ?? 'Geschäftsstelle', text: p.titel, wann: p.datum === k.datum ? 'Heute' : zeige(p.datum), seite: { art: 'post', id: p.id } as Seite }))];
  return <><h1 className="nurvorlesen">Handy</h1><div className="handy"><p className="handydatum"><b>{zeigeMitTag(k.datum)}</b><small>{k.nutzer}</small></p>
    {neues.length > 0 && <ul className="mitteilungen" aria-label="Neue Nachrichten">{neues.map(x => <li key={x.id}><button onClick={() => gehe(x.seite)}><small>{x.app}<span>{x.wann}</span></small><b>{x.titel}</b><span className="kurz">{x.text}</span></button></li>)}</ul>}
    <div className="appraster">{APPS.filter(a => !a.unten).map(a => <Symbol key={a.id} a={a} k={k} n={n} />)}</div>
    <div className="appraster dock">{APPS.filter(a => a.unten).map(a => <Symbol key={a.id} a={a} k={k} n={n} />)}</div></div></>;
}
/** Alle Apps in einer Reihe, für Home */
export function Handyleiste() { const k = useAnsicht('kopf'), n = useAnsicht('netze'); return k && n && <section className="handyleiste" aria-label="Handy">{APPS.map(a => <Symbol key={a.id} a={a} k={k} n={n} />)}</section>; }
