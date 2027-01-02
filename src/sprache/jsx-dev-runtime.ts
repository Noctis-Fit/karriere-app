import { Fragment, jsxDEV as j } from 'react/jsx-dev-runtime';
import { uebersetzeProps } from './jsx.ts';
export { Fragment };
export const jsxDEV: typeof j = (art, p, ...rest) => j(art, uebersetzeProps(art, p as never), ...rest);
