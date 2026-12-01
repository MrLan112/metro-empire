import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, num, pct, progress, empty, sparkline, barChart, lineName } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityMetrics } from '../../game/economy';

export function renderStatistics(s: Store, metrics: CityMetrics): string {
  const { state } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();
  const h = cs.history;

  const lineRows = metrics.lineMetrics.map(l => {
    const load = l.capacity ? (l.served / l.capacity) * 100 : 0;
    return `<tr>
      <td><div class="row"><span class="line-badge" style="background:${esc(l.color)};height:18px"></span><span class="name">${esc(l.name)}</span></div></td>
      <td class="num">${int(l.stations)}</td>
      <td class="num">${int(l.trains)}</td>
      <td class="num">${int(l.served)}</td>
      <td class="num">${int(l.capacity)}</td>
      <td class="num">${pct(load)}</td>
      <td class="num">${money(l.revenue)}</td>
      <td class="num">${pct(l.satisfaction)}</td>
    </tr>`;
  }).join('');

  return `
    <div class="page-head"><div><h1>${esc(t('stats.title'))}</h1><p>${esc(t('stats.subtitle'))}</p></div></div>
    <div class="metric-grid">
      <div class="metric"><div class="k">${esc(t('stats.revenue'))}</div><div class="v">${money(metrics.totalRevenue)}</div><div class="d">${esc(t('common.perHour'))}</div></div>
      <div class="metric"><div class="k">${esc(t('stats.expenses'))}</div><div class="v">${money(metrics.totalExpenses)}</div><div class="d">${esc(t('common.perHour'))}</div></div>
      <div class="metric"><div class="k">${esc(t('common.profit'))}</div><div class="v ${metrics.profit >= 0 ? 'text-ok' : 'text-danger'}">${money(metrics.profit)}</div><div class="d">${esc(t('common.perHour'))}</div></div>
      <div class="metric"><div class="k">${esc(t('stats.passengers'))}</div><div class="v">${int(metrics.passengers)}</div><div class="d">${esc(t('common.perHour'))}</div></div>
    </div>

    <div class="grid two">
      <section class="panel">
        <div class="panel-head"><h2>${esc(t('stats.history'))} · ${esc(t('stats.revenue'))}</h2><span class="hint">${esc(t('stats.expenses'))}</span></div>
        <div class="panel-body">${h.length > 1 ? `<div style="color:var(--accent)">${sparkline(h, 'revenue', 'var(--accent)')}</div><div style="color:var(--signal)">${sparkline(h, 'expenses', 'var(--signal)')}</div><div class="row small muted mt8" style="justify-content:space-between"><span>${esc(t('common.revenue'))}</span><span>${int(h.length)} ${esc(t('common.min'))}</span></div>` : `<p class="muted small">${esc(t('stats.noHistory'))}</p>`}</div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>${esc(t('stats.history'))} · ${esc(t('stats.passengers'))}</h2></div>
        <div class="panel-body">${h.length > 1 ? barChart(h, 'revenue', 'var(--accent)') : `<p class="muted small">${esc(t('stats.noHistory'))}</p>`}
          <dl class="kv mt16">
            <dt>${esc(t('common.satisfaction'))}</dt><dd>${pct(metrics.satisfaction)}</dd>
            <dt>${esc(t('common.reputation'))}</dt><dd>${pct(metrics.reputation)}</dd>
            <dt>${esc(t('common.efficiency'))}</dt><dd>${pct(metrics.efficiency)}</dd>
            <dt>${esc(t('common.coverage'))}</dt><dd>${pct(metrics.coverage)}</dd>
          </dl>
        </div>
      </section>
    </div>

    <section class="panel mt16">
      <div class="panel-head"><h2>${esc(t('stats.byLine'))}</h2></div>
      <div class="panel-body flush"><div class="table-wrap"><table class="data">
        <thead><tr><th>${esc(t('stats.line'))}</th><th class="right">${esc(t('lines.stationsCount'))}</th><th class="right">${esc(t('common.trains'))}</th><th class="right">${esc(t('stats.ridership'))}</th><th class="right">${esc(t('stats.capacity'))}</th><th class="right">${esc(t('stats.load'))}</th><th class="right">${esc(t('common.income'))}</th><th class="right">${esc(t('common.satisfaction'))}</th></tr></thead>
        <tbody>${lineRows || `<tr><td colspan="8"><p class="muted small">${esc(t('overview.noLines'))}</p></td></tr>`}</tbody>
      </table></div></div>
    </section>

    <section class="panel mt16">
      <div class="panel-head"><h2>${esc(t('stats.totals'))}</h2></div>
      <div class="panel-body">
        <div class="grid three">
          <dl class="kv"><dt>${esc(t('common.revenue'))}</dt><dd>${money(cs.totals.revenue)}</dd><dt>${esc(t('common.expenses'))}</dt><dd>${money(cs.totals.expenses)}</dd><dt>${esc(t('common.passengers'))}</dt><dd>${num(cs.totals.passengers)}</dd></dl>
          <dl class="kv"><dt>${esc(t('common.stations'))}</dt><dd>${int(metrics.ownedStations)} / ${int(metrics.totalStations)}</dd><dt>${esc(t('common.lines'))}</dt><dd>${int(metrics.lines)}</dd><dt>${esc(t('common.trains'))}</dt><dd>${int(cs.trains.length)}</dd></dl>
          <dl class="kv"><dt>${esc(t('common.attractions'))}</dt><dd>${int(Object.keys(cs.attractions).length)}</dd><dt>${esc(t('common.researchPoints'))}</dt><dd>${int(state.researchPoints)}</dd><dt>${esc(t('empire.rating'))}</dt><dd>${int(Math.round(metrics.ownedStations * 12 + metrics.lines * 40 + cs.trains.length * 25))}</dd></dl>
        </div>
      </div>
    </section>`;
}
