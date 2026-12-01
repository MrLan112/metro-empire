import type { Lang } from './types';

export const LOCALE: Record<Lang, string> = { ru: 'ru-RU', en: 'en-GB' };

export function fmtInt(n: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 0 }).format(Math.round(n));
}

export function fmtMoney(n: number, lang: Lang, compact = false): string {
  const abs = Math.abs(n);
  if (compact && abs >= 1_000_000) {
    const v = new Intl.NumberFormat(LOCALE[lang], { notation: 'compact', maximumFractionDigits: 1 }).format(n);
    return `${n < 0 ? '−' : ''}₡ ${v}`;
  }
  return `${n < 0 ? '−' : ''}₡ ${fmtInt(abs, lang)}`;
}

export function fmtNum(n: number, lang: Lang): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) {
    return new Intl.NumberFormat(LOCALE[lang], { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  }
  return fmtInt(n, lang);
}

export function fmtPct(n: number, digits = 0): string {
  return `${n.toFixed(digits)}%`;
}

export function fmtDelta(n: number, lang: Lang): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}${fmtInt(Math.abs(n), lang)}`;
}

export function fmtDate(ts: number, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(ts));
}

export function fmtClock(ts: number, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
}

export function fmtDuration(seconds: number, lang: Lang): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return lang === 'ru' ? `${h} ч ${m} мин` : `${h} h ${m} min`;
  return lang === 'ru' ? `${m} мин` : `${m} min`;
}

export function fmtDistance(km: number, lang: Lang): string {
  if (km < 1) return `${Math.round(km * 1000)} ${lang === 'ru' ? 'м' : 'm'}`;
  return `${km.toFixed(1)} ${lang === 'ru' ? 'км' : 'km'}`;
}

/** Russian needs three plural forms; English only two. */
export function pluralCount(n: number, lang: Lang, ru: [string, string, string], en: [string, string]): string {
  const value = fmtInt(n, lang);
  if (lang === 'en') return `${value} ${n === 1 ? en[0] : en[1]}`;
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  const word = abs > 10 && abs < 20 ? ru[2] : last === 1 ? ru[0] : last >= 2 && last <= 4 ? ru[1] : ru[2];
  return `${value} ${word}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] as string));
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
