import { Fragment, jsx as j, jsxs as js } from 'react/jsx-runtime';
import { uebersetzeProps } from './jsx.ts';
export { Fragment };
export const jsx: typeof j = (art, p, k) => j(art, uebersetzeProps(art, p as never), k);
export const jsxs: typeof js = (art, p, k) => js(art, uebersetzeProps(art, p as never), k);
