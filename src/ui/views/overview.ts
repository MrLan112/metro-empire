import { getLang, t } from '../../i18n/i18n';
import { esc, money, num, int, pct, stationName, progress, empty } from '../dom';
import { pluralCount } from '../../core/format';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityMetrics } from '../../game/economy';
import { EVENTS as EVENT_LIST } from '../../game/events';

export function renderOverview(s: Store, metrics: CityMetrics): string {
  const { state, ui, cities } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');

  const profitHour = metrics.profit;
  const maxLineServed = Math.max(...metrics.lineMetrics.map(l => l.served), 1);

  const tutorialStep = state.tutorialStep;
  const tutorialText = tutorialStep === 0 ? t('overview.tutorial1') : tutorialStep === 1 ? t('overview.tutorial2') : tutorialStep === 2 ? t('overview.tutorial3') : tutorialStep === 3 ? t('overview.tutorial4') : '';
  const showTutorial = tutorialStep < 4 && tutorialStep < 99;

  const events = cs.events.filter(e => !e.resolved);
  const eventBlock = events.length
    ? `<div class="stack">${events.map(e => {
        const def = EVENT_LIST.find(d => d.id === e.type);
        return `<div class="panel" style="border-color:var(--warn)">
          <div class="panel-body">
            <div class="row"><span class="chip warn">${icon(def?.icon || 'alert', 13)} ${esc(t('events.active'))}</span></div>
            <h3 class="mt8" style="font-size:15px">${esc(getLang() === 'ru' ? def?.title.ru || '' : def?.title.en || '')}</h3>
            <p class="small muted mt8">${esc(getLang() === 'ru' ? def?.desc.ru || '' : def?.desc.en || '')}</p>
            <div class="row wrap mt12">${(def?.choices || []).map(c => `<button class="btn sm secondary" data-action="resolve-event" data-event="${esc(e.id)}" data-choice="${esc(c.id)}">${esc(getLang() === 'ru' ? c.label.ru : c.label.en)}</button>`).join('')}</div>
          </div>
        </div>`;
      }).join('')}</div>`
    : `<div class="panel"><div class="panel-body"><p class="muted small">${esc(t('overview.noEvents'))}</p></div></div>`;

  const incomeTotal = Math.max(1, metrics.ticketRevenue + metrics.commercialRevenue + metrics.attractionRevenue);
  const expenseTotal = Math.max(1, metrics.stationExpenses + metrics.trainExpenses + metrics.infraExpenses + metrics.attractionExpenses);
  const breakdown = (rows: { label: string; value: number }[], total: number, signal = false): string =>
    `<div class="breakdown">${rows.map(r => `<div class="breakdown-row"><span>${esc(r.label)}</span><span class="mono">${money(r.value)}</span><div class="bar ${signal ? 'signal' : ''}"><span style="width:${Math.min(100, (r.value / total) * 100).toFixed(1)}%"></span></div></div>`).join('')}</div>`;

  return `
    <div class="page-head">
      <div><h1>${esc(t('overview.title'))}</h1><p>${esc(t('overview.subtitle'))} · ${esc(getLang() === 'ru' ? city.nameRu : city.nameEn)}</p></div>
      <div class="page-actions">
        <button class="btn" data-action="go" data-route="stations">${icon('pin', 17)} ${esc(t('overview.buyStation'))}</button>
        <button class="btn secondary" data-action="go" data-route="lines">${icon('route', 17)} ${esc(t('overview.buildLine'))}</button>
      </div>
    </div>

    <div class="metric-grid">
      <div class="metric"><div class="k">${esc(t('overview.hourlyProfit'))}</div><div class="v" data-live="profit">${money(profitHour)}</div><div class="d"><span class="${profitHour >= 0 ? 'up' : 'down'}">${profitHour >= 0 ? '+' : ''}${money(profitHour)}</span><span>${esc(t('common.perHour'))}</span></div></div>
      <div class="metric"><div class="k">${esc(t('overview.dailyPassengers'))}</div><div class="v" data-live="passengers">${int(metrics.passengers)}</div><div class="d">${esc(t('common.people'))} ${esc(t('common.perHour'))} · ${pct(metrics.efficiency)} ${esc(t('common.efficiency')).toLowerCase()}</div></div>
      <div class="metric"><div class="k">${esc(t('overview.networkCoverage'))}</div><div class="v" data-live="coverage">${pct(metrics.coverage)}</div><div class="d">${int(metrics.ownedStations)} / ${int(metrics.totalStations)} ${esc(t('common.stations')).toLowerCase()}</div></div>
      <div class="metric"><div class="k">${esc(t('overview.activeLines'))}</div><div class="v" data-live="lines">${int(metrics.lines)}</div><div class="d">${esc(pluralCount(metrics.trains, getLang(), ['поезд', 'поезда', 'поездов'], ['train', 'trains']))} · ${pct(metrics.satisfaction)} ${esc(t('common.satisfaction')).toLowerCase()}</div></div>
    </div>

    ${showTutorial ? `<div class="tutorial mb16">
      <span>${icon('target', 20)}</span>
      <div class="grow"><h3>${esc(t('overview.tutorial'))}</h3><p>${esc(tutorialText)}</p></div>
      <button class="icon-btn close" data-action="dismiss-tutorial" aria-label="${esc(t('tutorial.skip'))}">${icon('close', 16)}</button>
    </div>` : ''}

    <div class="grid side">
      <div class="stack">
        <div class="grid two">
          <section class="panel">
            <div class="panel-head"><h2>${esc(t('overview.incomeBreakdown'))}</h2><span class="hint">${money(incomeTotal)}/ч</span></div>
            <div class="panel-body">${breakdown([
              { label: t('overview.tickets'), value: metrics.ticketRevenue },
              { label: t('overview.commercial'), value: metrics.commercialRevenue },
              { label: t('overview.tourism'), value: metrics.attractionRevenue },
            ], incomeTotal)}</div>
          </section>
          <section class="panel">
            <div class="panel-head"><h2>${esc(t('overview.expenseBreakdown'))}</h2><span class="hint">${money(expenseTotal)}/ч</span></div>
            <div class="panel-body">${breakdown([
              { label: t('overview.staff'), value: metrics.stationExpenses },
              { label: t('overview.fleet'), value: metrics.trainExpenses },
              { label: t('overview.infra'), value: metrics.infraExpenses },
              { label: t('overview.landmarks'), value: metrics.attractionExpenses },
            ], expenseTotal, true)}</div>
          </section>
        </div>

        <section class="panel">
          <div class="panel-head"><h2>${esc(t('overview.lineStatus'))}</h2><button class="btn sm ghost" data-action="go" data-route="lines">${esc(t('common.details'))} ${icon('chevron', 14)}</button></div>
          <div class="panel-body flush">
            ${metrics.lineMetrics.length ? metrics.lineMetrics.map(l => `
              <div style="padding:12px 16px;border-bottom:1px solid var(--line)">
                <div class="row">
                  <span class="line-badge" style="background:${esc(l.color)};height:26px"></span>
                  <div class="grow"><b style="font-size:14px;font-weight:500">${esc(l.name)}</b><div class="small muted">${int(l.stations)} ${esc(t('lines.stationsCount'))} · ${int(l.trains)} ${esc(t('common.trains')).toLowerCase()}</div></div>
                  <div class="right small mono">${int(l.served)}/${int(l.demand)}<div class="muted" style="font-size:10px">${esc(t('common.people'))}/${esc(t('common.hour'))}</div></div>
                </div>
                <div class="mt8">${progress(l.demand ? (l.served / l.demand) * 100 : 0, l.demand && l.served / l.demand < 0.7 ? 'warn' : '')}</div>
                ${l.trains === 0 ? `<p class="small text-warn mt8">${esc(t('lines.needTrain'))}</p>` : ''}
              </div>`).join('') : `<div class="empty"><strong>${esc(t('overview.noLines'))}</strong></div>`}
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>${esc(t('overview.stationList'))}</h2><button class="btn sm ghost" data-action="go" data-route="stations">${esc(t('common.details'))} ${icon('chevron', 14)}</button></div>
          <div class="panel-body flush">
            ${Object.keys(cs.owned).length ? `<table class="data compact"><tbody>${city.stations.filter(st => cs.owned[st.id]).slice(0, 8).map(st => {
              const m = metrics.stationMetrics.get(st.id);
              return `<tr data-action="select-station" data-id="${esc(st.id)}" style="cursor:pointer"><td class="name">${esc(stationName(st))}</td><td class="sub">${st.lines.length ? esc(city.lines.filter(l => st.lines.includes(l.id)).map(l => getLang() === 'ru' ? l.nameRu : l.nameEn).join(', ')) : '—'}</td><td class="num">${int(m?.served || 0)} ${esc(t('common.people'))}</td></tr>`;
            }).join('')}</tbody></table>` : `<div class="empty"><strong>${esc(t('overview.noStations'))}</strong></div>`}
          </div>
        </section>
      </div>

      <div class="stack">
        <section class="panel">
          <div class="panel-head"><h2>${esc(t('overview.quickActions'))}</h2></div>
          <div class="panel-body"><div class="quick-actions">
            <button class="quick-action" data-action="go" data-route="stations">${icon('pin', 20)}<span>${esc(t('overview.buyStation'))}<small>${int(metrics.totalStations - metrics.ownedStations)} ${esc(t('common.available')).toLowerCase()}</small></span></button>
            <button class="quick-action" data-action="go" data-route="lines">${icon('route', 20)}<span>${esc(t('overview.buildLine'))}<small>${int(cs.lines.length)} ${esc(t('common.lines')).toLowerCase()}</small></span></button>
            <button class="quick-action" data-action="go" data-route="research">${icon('flask', 20)}<span>${esc(t('overview.openResearch'))}<small>${num(state.researchPoints)} ${esc(t('common.points'))}</small></span></button>
            <button class="quick-action" data-action="go" data-route="attractions">${icon('landmark', 20)}<span>${esc(t('nav.attractions'))}<small>${int(Object.keys(cs.attractions).length)} ${esc(t('common.owned')).toLowerCase()}</small></span></button>
          </div></div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>${esc(t('overview.events'))}</h2></div>
          <div class="panel-body">${eventBlock.replace(/^<div class="stack">|<\/div>$/g, '')}</div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>${esc(t('common.attractions'))}</h2><button class="btn sm ghost" data-action="go" data-route="attractions">${icon('chevron', 14)}</button></div>
          <div class="panel-body">
            <dl class="kv">
              <dt>${esc(t('common.reputation'))}</dt><dd>${pct(metrics.reputation)}</dd>
              <dt>${esc(t('common.satisfaction'))}</dt><dd>${pct(metrics.satisfaction)}</dd>
              <dt>${esc(t('attractions.tourismBonus'))}</dt><dd>${money(metrics.attractionRevenue)}</dd>
              <dt>${esc(t('common.population'))}</dt><dd>${num(city.population)}</dd>
            </dl>
          </div>
        </section>
      </div>
    </div>`;
}

