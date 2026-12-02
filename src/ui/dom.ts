import { escapeHtml, fmtInt, fmtMoney, fmtNum, fmtPct } from '../core/format';
import { getLang, t } from '../i18n/i18n';
import type { CityData, CityState, HistoryPoint, LineData, StationData } from '../core/types';
import { networkContext, stationStatus } from '../game/network';
import { icon } from './icons';

export const esc = escapeHtml;

export function money(n: number, compact = false): string {
  return fmtMoney(n, getLang(), compact);
}
export function num(n: number): string {
  return fmtNum(n, getLang());
}
export function int(n: number): string {
  return fmtInt(n, getLang());
}
export function pct(n: number, d = 0): string {
  return fmtPct(n, d);
}

export function stationName(s: StationData): string {
  return getLang() === 'ru' ? s.nameRu : s.nameEn;
}
export function lineName(l: LineData): string {
  return getLang() === 'ru' ? l.nameRu : l.nameEn;
}
export function attrName(a: { nameRu: string; nameEn: string }): string {
  return getLang() === 'ru' ? a.nameRu : a.nameEn;
}
export function cityName(c: { nameRu: string; nameEn: string }): string {
  return getLang() === 'ru' ? c.nameRu : c.nameEn;
}
export function countryName(c: { countryRu: string; countryEn: string }): string {
  return getLang() === 'ru' ? c.countryRu : c.countryEn;
}

export function statusOf(city: CityData, cs: CityState, id: string): 'owned' | 'available' | 'locked' {
  const s = city.stations.find(x => x.id === id);
  if (!s) return 'locked';
  return stationStatus(networkContext(city, cs), s);
}

export function statusChip(status: 'owned' | 'available' | 'locked'): string {
  const cls = status === 'owned' ? 'accent' : status === 'available' ? 'signal' : '';
  return `<span class="chip ${cls}">${t(`common.${status}`)}</span>`;
}

export function lineChips(city: CityData, ids: string[]): string {
  const lines = ids.map(id => city.lines.find(l => l.id === id)).filter(Boolean) as LineData[];
  return lines.slice(0, 6).map(l =>
    `<span class="line-chip"><i style="background:${esc(l.color)}"></i>${esc(lineName(l))}</span>`,
  ).join('');
}

export function panel(title: string, body: string, actions = '', flush = false, hint = ''): string {
  return `<section class="panel">
    <div class="panel-head"><h2>${esc(title)}</h2>${hint ? `<span class="hint">${esc(hint)}</span>` : ''}<span class="grow"></span>${actions}</div>
    <div class="panel-body${flush ? ' flush' : ''}">${body}</div>
  </section>`;
}

export function metric(label: string, value: string, detail = '', live = ''): string {
  return `<div class="metric"><div class="k">${esc(label)}</div><div class="v" ${live ? `data-live="${live}"` : ''}>${value}</div>${detail ? `<div class="d">${detail}</div>` : ''}</div>`;
}

export function empty(title: string, text: string, action = ''): string {
  return `<div class="empty"><strong>${esc(title)}</strong>${esc(text)}${action ? `<div class="mt12">${action}</div>` : ''}</div>`;
}

export function progress(value: number, cls = ''): string {
  return `<div class="progress ${cls}"><span style="width:${Math.max(0, Math.min(100, value))}%"></span></div>`;
}

export function btn(label: string, action: string, data: Record<string, string> = {}, cls = 'btn', ico = '', disabled = false): string {
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<button class="${cls}" data-action="${esc(action)}" ${attrs} ${disabled ? 'disabled' : ''}>${ico ? icon(ico, 17) : ''}${esc(label)}</button>`;
}

export function sparkline(points: HistoryPoint[], key: 'revenue' | 'expenses' | 'passengers' | 'satisfaction', color = 'var(--accent)'): string {
  if (points.length < 2) return '';
  const vals = points.map(p => p[key]);
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = max - min || 1;
  const w = 300, h = 60;
  const step = w / (vals.length - 1);
  const d = vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(h - ((v - min) / span) * (h - 6) - 3).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}

export function barChart(points: HistoryPoint[], key: 'revenue' | 'expenses', color = 'var(--accent)'): string {
  if (!points.length) return '';
  const vals = points.slice(-40).map(p => p[key]);
  const max = Math.max(...vals, 1);
  const w = 300, h = 64, bw = w / vals.length;
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true">${vals.map((v, i) =>
    `<rect x="${(i * bw + 1).toFixed(1)}" y="${(h - (v / max) * (h - 4)).toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${((v / max) * (h - 4)).toFixed(1)}" fill="${color}" opacity="0.75"/>`,
  ).join('')}</svg>`;
}

export function iconForCategory(cat: string): string {
  const map: Record<string, string> = {
    museum: 'landmark', monument: 'landmark', park: 'leaf', stadium: 'stadium',
    shopping: 'shop', square: 'pin', culture: 'landmark', architecture: 'building', attraction: 'star',
  };
  return map[cat] || 'landmark';
}

export function dataRows(rows: [string, string][]): string {
  return `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
}
