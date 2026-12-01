import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, num, pct, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import { empireTotals } from '../../game/economy';
import { pluralCount } from '../../core/format';

export function renderEmpire(s: Store): string {
  const { state, index, ui } = s;
  const lang = getLang();
  const totals = empireTotals(state, s.cities);
  const q = ui.empireQuery.trim().toLowerCase();
  const rows = index.cities
    .filter(c => !q || c.nameRu.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q) || c.countryRu.toLowerCase().includes(q) || c.countryEn.toLowerCase().includes(q))
    .slice(0, 120);

  let bestId = '';
  let bestScore = -1;
  for (const [id, cs] of Object.entries(state.cities)) {
    if (!cs.unlocked) continue;
    const score = cs.stats.revenue - cs.stats.expenses;
    if (score > bestScore) { bestScore = score; bestId = id; }
  }
  const bestEntry = index.cities.find(c => c.id === bestId);

  const cards = rows.map(c => {
    const cs = state.cities[c.id];
    const unlocked = cs?.unlocked;
    const current = state.currentCity === c.id;
    return `<div class="card ${unlocked ? '' : ''}">
      <div class="topline">${icon(current ? 'target' : 'globe', 19)}<div class="grow"><h3>${esc(lang === 'ru' ? c.nameRu : c.nameEn)}</h3>
        <div class="sub">${esc(lang === 'ru' ? c.countryRu : c.countryEn)} · ${esc(t('completeness.' + c.completeness))}</div></div>
        ${current ? `<span class="chip accent">${esc(t('empire.current'))}</span>` : ''}</div>
      <div class="stack" style="gap:4px">
        <div class="stat-row"><span>${esc(t('common.stations'))}</span><b>${int(c.stations)}</b></div>
        <div class="stat-row"><span>${esc(t('common.lines'))}</span><b>${int(c.lines)}</b></div>
        <div class="stat-row"><span>${esc(t('common.population'))}</span><b>${num(c.population)}</b></div>
        <div class="stat-row"><span>${esc(t('onboarding.opened'))}</span><b>${c.opened || '—'}</b></div>
        ${unlocked ? `<div class="stat-row"><span>${esc(t('empire.yourNetwork'))}</span><b>${int(Object.keys(cs.owned).length)} / ${int(c.stations)}</b></div>` : ''}
      </div>
      <div class="card-foot">
        ${unlocked
          ? (current
            ? `<span class="chip ok">${esc(t('empire.current'))}</span>`
            : `<button class="btn sm secondary" data-action="switch-city" data-id="${esc(c.id)}">${esc(t('empire.switch'))}</button>`)
          : `<span class="price">${money(c.unlockCost)}</span><button class="btn sm" data-action="unlock-city" data-id="${esc(c.id)}" ${state.money < c.unlockCost ? 'disabled' : ''}>${esc(t('empire.openCity'))}</button>`}
      </div>
    </div>`;
  }).join('');

  const rating = Math.round(totals.stations * 12 + totals.lines * 40 + totals.trains * 25 + totals.cities * 240 + totals.researchLevels * 6 + totals.attractions * 55);

  return `
    <div class="page-head"><div><h1>${esc(t('empire.title'))}</h1><p>${esc(t('empire.subtitle'))}</p></div></div>
    <div class="metric-grid">
      <div class="metric"><div class="k">${esc(t('empire.rating'))}</div><div class="v">${int(rating)}</div><div class="d">${esc(t('common.total'))}</div></div>
      <div class="metric"><div class="k">${esc(t('empire.totalStations'))}</div><div class="v">${int(totals.stations)}</div><div class="d">${esc(pluralCount(totals.cities, lang, ['город', 'города', 'городов'], ['city', 'cities']))}</div></div>
      <div class="metric"><div class="k">${esc(t('empire.totalLines'))}</div><div class="v">${int(totals.lines)}</div><div class="d">${esc(pluralCount(totals.trains, lang, ['поезд', 'поезда', 'поездов'], ['train', 'trains']))}</div></div>
      <div class="metric"><div class="k">${esc(t('empire.bestCity'))}</div><div class="v" style="font-size:19px">${esc(bestEntry ? (lang === 'ru' ? bestEntry.nameRu : bestEntry.nameEn) : '—')}</div><div class="d">${bestEntry ? money(bestScore) + '/' + esc(t('common.hour')) : ''}</div></div>
    </div>
    <div class="toolbar"><div class="search-wrap grow">${icon('search', 16)}<input class="input" id="empire-search" type="search" placeholder="${esc(t('onboarding.searchCity'))}" value="${esc(ui.empireQuery)}"></div></div>
    <div class="card-grid">${cards}</div>`;
}
