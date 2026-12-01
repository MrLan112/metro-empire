import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, pct, progress, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityData, CityState } from '../../core/types';
import { TRAINS, TRAIN_MAP } from '../../game/trains';
import { pluralCount } from '../../core/format';

export function renderTrains(s: Store): string {
  const { state } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();

  const catalog = TRAINS.map(model => {
    const unlocked = !model.unlock || (state.research[model.unlock] > 0);
    const cost = Math.round(model.cost * (0.75 + city.costIndex * 0.25));
    return `<div class="card ${unlocked ? '' : 'locked'}">
      <div class="topline">${icon('train', 20)}<div class="grow"><h3>${esc(model.name[lang])}</h3><div class="sub">${esc(model.maker[lang])} · ${model.year} · ${esc(t('trains.generation'))} ${model.generation}</div></div></div>
      <div class="stack" style="gap:5px">
        <div class="stat-row"><span>${esc(t('trains.capacity'))}</span><b>${int(model.capacity)}</b></div>
        <div class="stat-row"><span>${esc(t('trains.speed'))}</span><b>${int(model.speed)} ${esc(t('common.kmh'))}</b></div>
        <div class="stat-row"><span>${esc(t('trains.comfort'))}</span><b>${model.comfort}/10</b></div>
        <div class="stat-row"><span>${esc(t('trains.reliability'))}</span><b>${model.reliability}/10</b></div>
        <div class="stat-row"><span>${esc(t('trains.maintenance'))}</span><b>${int(model.maintenance)}</b></div>
      </div>
      <div class="card-foot">
        <span class="price">${money(cost)}</span>
        ${unlocked
          ? `<button class="btn sm" data-action="buy-train" data-model="${model.id}" ${state.money < cost ? 'disabled' : ''}>${esc(t('trains.buy'))}</button>`
          : `<span class="chip warn">${icon('lock', 12)} ${esc(t('trains.needResearch'))}</span>`}
      </div>
    </div>`;
  }).join('');

  const fleet = cs.trains.length ? `<div class="table-wrap"><table class="data">
    <thead><tr><th>${esc(t('trains.model'))}</th><th>${esc(t('trains.condition'))}</th><th>${esc(t('lines.title'))}</th><th></th></tr></thead>
    <tbody>${cs.trains.map(tr => {
      const model = TRAIN_MAP.get(tr.modelId);
      const line = cs.lines.find(l => l.id === tr.lineId);
      const repairCost = model ? Math.round(model.cost * (100 - tr.condition) / 100 * 0.22) : 0;
      return `<tr>
        <td><div class="name">${esc(model ? model.name[lang] : tr.modelId)}</div><div class="sub">${esc(model?.maker[lang] || '')}</div></td>
        <td style="min-width:120px">${progress(tr.condition, tr.condition < 50 ? 'warn' : '')}<div class="small muted mt8">${pct(tr.condition)}</div></td>
        <td>${line ? `<span class="chip accent">${esc(line.name)}</span>` : `<span class="chip">${esc(t('trains.unassigned'))}</span>`}</td>
        <td><div class="row-actions">
          <select class="input" style="height:32px;width:auto;min-width:140px" data-assign-select data-train="${esc(tr.id)}">
            <option value="">${esc(t('trains.unassigned'))}</option>
            ${cs.lines.map(l => `<option value="${esc(l.id)}" ${tr.lineId === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
          </select>
          <button class="btn sm secondary" data-action="repair-train" data-id="${esc(tr.id)}" ${tr.condition >= 99.5 ? 'disabled' : ''}>${money(repairCost)}</button>
        </div></td>
      </tr>`;
    }).join('')}</tbody></table></div>` : `<div class="empty"><strong>${esc(t('trains.noTrains'))}</strong></div>`;

  return `
    <div class="page-head"><div><h1>${esc(t('trains.title'))}</h1><p>${esc(t('trains.subtitle'))}</p></div>
      <div class="page-actions"><span class="chip accent">${esc(pluralCount(cs.trains.length, getLang(), ['поезд', 'поезда', 'поездов'], ['train', 'trains']))}</span></div></div>
    <div class="grid side">
      <div class="stack">
        <section class="panel"><div class="panel-head"><h2>${esc(t('trains.fleet'))}</h2><span class="hint">${esc(t('trains.idleCost'))}</span></div><div class="panel-body flush">${fleet}</div></section>
        <div class="page-head" style="margin:8px 0 0"><div><h1 style="font-size:18px">${esc(t('trains.catalog'))}</h1></div></div>
        <div class="card-grid">${catalog}</div>
      </div>
      <div class="stack">
        <section class="panel"><div class="panel-head"><h2>${esc(t('research.incomeHint'))}</h2></div><div class="panel-body">
          <dl class="kv">
            <dt>${esc(t('common.trains'))}</dt><dd>${int(cs.trains.length)}</dd>
            <dt>${esc(t('lines.title'))}</dt><dd>${int(cs.lines.length)}</dd>
            <dt>${esc(t('common.researchPoints'))}</dt><dd>${int(state.researchPoints)}</dd>
          </dl>
          <a class="btn secondary block mt12" href="#/research" data-action="go" data-route="research">${icon('flask', 16)} ${esc(t('overview.openResearch'))}</a>
        </div></section>
      </div>
    </div>`;
}
