import en from '../data/strings/en.js';

const TABLES = { en };
const lang = 'en';

// t('title.build', { build: 'abc123' }) -> "build abc123"
export function t(key, params) {
  let s = TABLES[lang][key] ?? key;
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ''));
  return s;
}
