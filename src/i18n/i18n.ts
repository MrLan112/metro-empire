import type { Lang } from '../core/types';
import { DICTS } from './dict';

let current: Lang = 'ru';

export function setLang(lang: Lang): void {
  current = lang;
  document.documentElement.lang = lang;
}

export function getLang(): Lang {
  return current;
}

export function t(key: string, params?: Record<string, string | number>): string {
  let s = DICTS[current][key] ?? DICTS.en[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
  }
  return s;
}

export function loc(ru: string | undefined, en: string | undefined): string {
  if (current === 'ru') return ru || en || '';
  return en || ru || '';
}

export function categoryName(category: string): string {
  return t(`category.${category}`);
}

export function completenessName(c: string): string {
  return t(`completeness.${c}`);
}
