// A screen keeps its own words, in all three languages, beside its own code.
import { ui } from './text.js';

/** `const w = words({ en: {...}, hi: {...}, ta: {...} })`, then `w('key', { n: 3 })`. */
export const words = (table) => (key, vars) => {
  const s = table[ui()]?.[key] ?? table.en[key] ?? key;
  return typeof s === 'string' && vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
};
/** A value that is written in the three languages: `{ en, hi, ta }`. */
export const said = (v) => (v && typeof v === 'object' && 'en' in v ? v[ui()] ?? v.en : v);
