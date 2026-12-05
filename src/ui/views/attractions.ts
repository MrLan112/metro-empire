import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, pct, empty, attrName, stationName, iconForCategory, progress } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityData, CityState } from '../../core/types';
import { ATTRACTION_MAX_LEVEL, attractionBuyCost, attractionUpgradeCost, hasAffordableAttractionUpgrade } from '../../game/attractions';

export function renderAttractions(s: Store): string {
  const { state } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();

  if (!city.attractions.length) {
    return `<div class="page-head"><div><h1>${esc(t('attractions.title'))}</h1><p>${esc(t('attractions.subtitle'))}</p></div></div>
    <div class="panel"><div class="panel-body">${empty(t('attractions.noAttractions'), '', '')}</div></div>`;
  }

  const groups = new Map<string, typeof city.attractions>();
  for (const a of city.attractions) {
    if (!groups.has(a.category)) groups.set(a.category, []);
    groups.get(a.category)!.push(a);
  }
  const canMaxAll = hasAffordableAttractionUpgrade(cs.attractions, city.attractions, state.money);

  const card = (a: (typeof city.attractions)[number]): string => {
    const own = cs.attractions[a.id];
    const cost = attractionBuyCost(a, city.costIndex);
    const nextCost = attractionUpgradeCost(a, own?.level ?? 1);
    const maxed = !!own && own.level >= ATTRACTION_MAX_LEVEL;
    const near = a.nearestStation ? city.stations.find(st => st.id === a.nearestStation) : null;
    const income = (55 + a.baseRating * 95) * (own?.level || 1);
    return `<div class="card">
      <div class="topline">${icon(iconForCategory(a.category), 19)}<div class="grow"><h3>${esc(attrName(a))}</h3>
        <div class="sub">${esc(t('attractions.category'))}: ${esc(t('category.' + a.category))} · ${a.distanceKm.toFixed(1)} ${esc(t('common.km'))}</div></div>
        ${own ? `<span class="chip accent">${esc(t('common.owned'))}</span>` : ''}</div>
      <div class="stack" style="gap:5px">
        <div class="stat-row"><span>${esc(t('attractions.rating'))}</span><b>${a.baseRating.toFixed(1)}</b></div>
        <div class="stat-row"><span>${esc(t('attractions.income'))}</span><b>${money(own ? income : (55 + a.baseRating * 95))}</b></div>
        <div class="stat-row"><span>${esc(t('attractions.maintenance'))}</span><b>${int(a.maintenance)}</b></div>
        <div class="stat-row"><span>${esc(t('attractions.nearest'))}</span><b class="small" style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(near ? stationName(near) : '—')}</b></div>
      </div>
      ${own ? `<div class="small muted">${esc(t('attractions.level'))}: ${own.level} / ${ATTRACTION_MAX_LEVEL}</div><div>${progress(own.level * 10)}</div>` : ''}
      <div class="card-foot">
        ${own
          ? (maxed ? `<span class="chip ok">${esc(t('common.max'))}</span>` : `<div class="card-actions"><button class="btn sm" data-action="upgrade-attraction" data-id="${esc(a.id)}" ${state.money < nextCost ? 'disabled' : ''}>${esc(t('attractions.upgrade'))} ${money(nextCost)}</button><button class="btn sm ghost" data-action="max-attraction" data-id="${esc(a.id)}" title="${esc(t('max.hint'))}" ${state.money < nextCost ? 'disabled' : ''}>${esc(t('max.short'))}</button></div>`)
          : `<span class="price">${money(cost)}</span><button class="btn sm" data-action="buy-attraction" data-id="${esc(a.id)}" ${state.money < cost ? 'disabled' : ''}>${esc(t('attractions.buy'))}</button>`}
      </div>
    </div>`;
  };

  const sections = [...groups.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([cat, list]) => `<div class="page-head" style="margin:8px 0 10px"><div><h1 style="font-size:17px">${esc(t('category.' + cat))}</h1></div><span class="chip">${int(list.length)}</span></div><div class="card-grid">${list.map(card).join('')}</div>`)
    .join('');

  const ownedCount = Object.keys(cs.attractions).length;

  return `
    <div class="page-head"><div><h1>${esc(t('attractions.title'))}</h1><p>${esc(t('attractions.subtitle'))} · ${esc(lang === 'ru' ? city.nameRu : city.nameEn)}</p></div>
      <div class="page-actions"><button class="btn sm" data-action="max-attraction" title="${esc(t('max.hint'))}" ${canMaxAll ? '' : 'disabled'}>${icon('bolt', 15)} ${esc(t('max.all'))}</button><span class="chip accent">${int(ownedCount)} / ${int(city.attractions.length)}</span></div></div>
    <div class="panel mb16"><div class="panel-body"><p class="small muted">${esc(t('attractions.bonusHint'))}</p></div></div>
    ${sections}`;
}
