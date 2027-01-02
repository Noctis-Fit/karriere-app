import 'react';
/** `translate="no"` gilt auch für Text in SVG, React führt es dort nicht auf. */
declare module 'react' { interface SVGAttributes<T> { translate?: 'yes' | 'no' } }
