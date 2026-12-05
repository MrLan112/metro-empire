import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, progress, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import { INFRASTRUCTURE, infraCost, totalInfraLevels, hasAffordableInfrastructure } from '../../game/infrastructure';
import type { CityData, CityState } from '../../core/types';

export function renderInfrastructure(s: Store): string {
  const { state } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();
  const total = totalInfraLevels(cs.infrastructure);
  const canMaxAll = hasAffordableInfrastructure(cs.infrastructure, city.costIndex, state.money);

  const rows = INFRASTRUCTURE.map(def => {
    const lvl = cs.infrastructure[def.id] || 0;
    const cost = infraCost(def, lvl, city.costIndex);
    const maxed = lvl >= def.maxLevel;
    const pctv = (lvl / def.maxLevel) * 100;
    return `<div class="card">
      <div class="topline">${icon(def.icon, 19)}<div class="grow"><h3>${esc(def.name[lang])}</h3><div class="sub">${esc(def.desc[lang])}</div></div></div>
      <div>
        <div class="row" style="justify-content:space-between"><span class="small muted">${esc(t('infra.level'))}</span><span class="mono small">${lvl} / ${def.maxLevel}</span></div>
        <div class="mt8">${progress(pctv)}</div>
        <div class="small muted mt8">${esc(t('infra.effect'))}: +${(def.perLevel * 100).toFixed(1)}% ${esc(effectLabel(def.effect))}</div>
      </div>
      <div class="card-foot">
        <span class="price">${maxed ? '—' : money(cost)}</span>
        ${maxed ? `<span class="chip ok">${esc(t('infra.maxLevel'))}</span>` : `<div class="card-actions"><button class="btn sm" data-action="buy-infra" data-id="${def.id}" ${state.money < cost ? 'disabled' : ''}>${esc(t('infra.upgrade'))}</button><button class="btn sm ghost" data-action="max-infra" data-id="${def.id}" title="${esc(t('max.hint'))}" ${state.money < cost ? 'disabled' : ''}>${esc(t('max.short'))}</button></div>`}
      </div>
    </div>`;
  }).join('');

  return `
    <div class="page-head"><div><h1>${esc(t('infra.title'))}</h1><p>${esc(t('infra.subtitle'))} · ${esc(lang === 'ru' ? city.nameRu : city.nameEn)}</p></div>
      <div class="page-actions"><button class="btn sm" data-action="max-infra" title="${esc(t('max.hint'))}" ${canMaxAll ? '' : 'disabled'}>${icon('bolt', 15)} ${esc(t('max.all'))}</button><span class="chip accent">${esc(t('infra.summary'))}: ${int(total)}</span></div></div>
    <div class="card-grid">${rows}</div>`;
}

function effectLabel(effect: string): string {
  const map: Record<string, string> = {
    capacity: getLang() === 'ru' ? 'пропускной способности' : 'capacity',
    speed: getLang() === 'ru' ? 'скорости' : 'speed',
    frequency: getLang() === 'ru' ? 'частоте' : 'frequency',
    reliability: getLang() === 'ru' ? 'надёжности' : 'reliability',
    safety: getLang() === 'ru' ? 'безопасности' : 'safety',
    satisfaction: getLang() === 'ru' ? 'удовлетворённости' : 'satisfaction',
    expense: getLang() === 'ru' ? 'снижению расходов' : 'cost reduction',
  };
  return map[effect] || effect;
}
