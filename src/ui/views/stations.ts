import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, pct, stationName, lineName, statusOf, progress, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityData, CityState, StationData } from '../../core/types';
import { stationBonuses, UPGRADES, upgradeCost, upgradeGate, upgradeName, hasAffordableUpgrade } from '../../game/upgrades';
import { stationPrice, type CityMetrics } from '../../game/economy';
import { RESEARCH_MAP } from '../../game/research';

export function renderStations(s: Store, metrics: CityMetrics): string {
  const { state, ui } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();

  const q = ui.stationQuery.trim().toLowerCase();
  const rows = city.stations
    .map(st => ({ st, status: statusOf(city, cs, st.id) }))
    .filter(({ st, status }) => {
      if (ui.stationFilter !== 'all' && status !== ui.stationFilter) return false;
      if (!q) return true;
      return stationName(st).toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const rank = { owned: 0, available: 1, locked: 2 } as const;
      return rank[a.status] - rank[b.status] || b.st.demand - a.st.demand;
    });

  const shown = rows.slice(0, 200);
  const table = `<table class="data stations-table">
    <thead><tr>
      <th>${esc(t('stations.name'))}</th>
      <th class="hide-xs">${esc(t('stations.lines'))}</th>
      <th class="right hide-xs">${esc(t('stations.demand'))}</th>
      <th class="right hide-xs">${esc(t('stations.price'))}</th>
      <th></th>
    </tr></thead>
    <tbody>${shown.map(({ st, status }) => {
      const price = stationPrice(city, cs, st, status);
      const act = status === 'owned'
        ? `<button class="btn sm secondary" data-action="select-station" data-id="${esc(st.id)}">${esc(t('common.details'))}</button>`
        : status === 'available'
          ? `<button class="btn sm" data-action="buy-station" data-id="${esc(st.id)}" ${state.money < price ? 'disabled' : ''}>${esc(t('common.buy'))} ${money(price)}</button>`
          : `<button class="btn sm secondary" data-action="buy-station" data-id="${esc(st.id)}" ${state.money < price ? 'disabled' : ''}>${esc(t('stations.buyConnection'))} ${money(price)}</button>`;
      return `<tr>
        <td><div class="name">${esc(stationName(st))}</div><div class="sub">${st.lat != null ? `${st.lat.toFixed(3)}, ${st.lon!.toFixed(3)}` : esc(t('map.noCoords'))}</div></td>
        <td class="hide-xs">${st.lines.length ? esc(city.lines.filter(l => st.lines.includes(l.id)).map(l => lineName(l)).join(' · ')) : '—'}</td>
        <td class="num hide-xs">${int(st.demand)}</td>
        <td class="num hide-xs">${status === 'owned' ? '—' : money(price)}</td>
        <td><div class="row-actions">${act}</div></td>
      </tr>`;
    }).join('')}</tbody></table>`;

  const owned = city.stations.filter(st => cs.owned[st.id]);

  return `
    <div class="page-head">
      <div><h1>${esc(t('stations.title'))}</h1><p>${esc(t('stations.subtitle'))}</p></div>
      <div class="page-actions"><span class="chip accent">${int(owned.length)} / ${int(city.stations.length)}</span></div>
    </div>

    <div class="toolbar">
      <div class="seg">
        ${(['all', 'owned', 'available', 'locked'] as const).map(f => `<button class="${ui.stationFilter === f ? 'active' : ''}" data-action="station-filter" data-filter="${f}">${esc(t('stations.filter' + f.charAt(0).toUpperCase() + f.slice(1)))}</button>`).join('')}
      </div>
      <div class="search-wrap grow">${icon('search', 16)}<input class="input" id="station-search" type="search" placeholder="${esc(t('stations.search'))}" value="${esc(ui.stationQuery)}"></div>
    </div>

    <div class="panel"><div class="panel-body flush"><div class="table-wrap">${table}</div></div></div>

    ${owned.length ? `<div class="mt24"><div class="page-head"><div><h1 style="font-size:19px">${esc(t('stations.upgrades'))}</h1><p class="muted small">${esc(lang === 'ru' ? 'Улучшения покупаются отдельно для каждой станции.' : 'Upgrades are purchased per station.')}</p></div></div>
      <div class="stack">${owned.slice(0, 6).map(st => renderStationUpgrades(city, cs, st, state.research, state.money)).join('')}</div></div>` : ''}
  `;
}

export function renderStationUpgrades(city: CityData, cs: CityState, st: StationData, research: Record<string, number>, balance: number): string {
  const lang = getLang();
  const own = cs.owned[st.id];
  if (!own) return '';
  const b = stationBonuses(own.upgrades);
  const m = Object.values(own.upgrades).reduce((a, v) => a + v, 0);
  const canMax = hasAffordableUpgrade(own.upgrades, research, city.costIndex, balance);
  const lines = `<div class="panel-head"><div class="row"><span class="chip accent">${esc(t('common.owned'))}</span><h2>${esc(stationName(st))}</h2></div><span class="hint">${int(m)} ${esc(t('stations.levelShort'))} · ${esc(t('stations.condition'))} ${pct(own.condition)}</span></div>`;
  const tools = `<div class="panel-tools">
    <button class="btn sm" data-action="max-upgrade" data-station="${esc(st.id)}" title="${esc(t('max.hint'))}" ${canMax ? '' : 'disabled'}>${icon('bolt', 15)} ${esc(t('max.upgrade'))}</button>
  </div>`;
  const rows = UPGRADES.map(def => {
    const lvl = own.upgrades[def.id] || 0;
    const maxed = lvl >= def.maxLevel;
    const gate = upgradeGate(def, lvl, research);
    const cost = upgradeCost(def, lvl, city.costIndex);
    const disabled = maxed || !!gate || balance < cost;
    const gateText = gate ? `${t('stations.gate')}: ${RESEARCH_MAP.get(gate.research) ? (lang === 'ru' ? RESEARCH_MAP.get(gate.research)!.name.ru : RESEARCH_MAP.get(gate.research)!.name.en) : gate.research}` : '';
    return `<tr>
      <td><div class="row" style="gap:7px">${icon(def.icon, 16)}<span class="name">${esc(upgradeName(def, lang))}</span></div><div class="sub">${esc(def.desc[lang])}</div></td>
      <td class="num">${lvl} / ${def.maxLevel}</td>
      <td class="num">${maxed ? '—' : money(cost)}</td>
      <td class="right">${maxed ? `<span class="chip ok">${esc(t('common.max'))}</span>` : gate ? `<span class="chip warn">${esc(gateText)}</span>` : `<div class="row" style="gap:4px;justify-content:flex-end;flex-wrap:wrap"><button class="btn sm secondary" data-action="buy-upgrade" data-station="${esc(st.id)}" data-upgrade="${def.id}" ${disabled ? 'disabled' : ''}>+1</button><button class="btn sm ghost" data-action="max-upgrade" data-station="${esc(st.id)}" data-upgrade="${def.id}" title="${esc(t('max.hint'))}" ${disabled ? 'disabled' : ''}>${esc(t('max.short'))}</button></div>`}</td>
    </tr>`;
  }).join('');
  return `<section class="panel">${lines}${tools}
    <div class="panel-body flush"><div class="table-wrap"><table class="data compact"><tbody>${rows}</tbody></table></div></div>
    <div class="panel-foot"><div class="row wrap small muted">
      <span>${esc(t('common.passengers'))}: ${(b.capacity * 100 - 100).toFixed(0)}%</span>
      <span>${esc(t('common.satisfaction'))}: +${b.satisfaction.toFixed(1)}</span>
      <span>${esc(t('common.income'))}: +${((b.revenue - 1) * 100).toFixed(1)}%</span>
      <span>${esc(t('common.expenses'))}: ${((b.expense - 1) * 100).toFixed(1)}%</span>
    </div></div>
  </section>`;
}

