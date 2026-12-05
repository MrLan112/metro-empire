import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, empty, progress } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import { RESEARCH, RESEARCH_CATEGORIES, RESEARCH_MAP, effectText, researchCost, hasAffordableResearch } from '../../game/research';
import { TRAIN_MAP } from '../../game/trains';

export function renderResearch(s: Store): string {
  const { state, ui } = s;
  const lang = getLang();
  const cat = ui.researchCategory;
  const active = RESEARCH_CATEGORIES.find(c => c.id === cat) || RESEARCH_CATEGORIES[0];
  const items = RESEARCH.filter(r => r.category === active.id);
  const catLevels = items.reduce((n, r) => n + (state.research[r.id] || 0), 0);
  const catMax = items.reduce((n, r) => n + r.maxLevel, 0);
  const totalLevels = Object.values(state.research).reduce((a, b) => a + b, 0);
  const canMaxAll = hasAffordableResearch(state.research, state.researchPoints);
  const canMaxCategory = hasAffordableResearch(state.research, state.researchPoints, items);

  const list = items.map(def => {
    const lvl = state.research[def.id] || 0;
    const maxed = lvl >= def.maxLevel;
    const cost = researchCost(def, lvl);
    const unlockNames = (def.unlocks || []).map(id => TRAIN_MAP.get(id)).filter(Boolean).map(tr => tr!.name[lang]);
    return `<div class="research-item">
      <div>
        <h4>${esc(def.name[lang])}</h4>
        <div class="effect">${esc(effectText(def, lang))}</div>
        <div class="lvl mt8">${esc(t('common.level'))} ${lvl} / ${def.maxLevel}${unlockNames.length ? ` · ${esc(t('research.unlockTrain'))}: ${esc(unlockNames.join(', '))}` : ''}</div>
        <div class="mt8">${progress((lvl / def.maxLevel) * 100)}</div>
      </div>
      <div class="buy">
        ${maxed ? `<span class="chip ok">${esc(t('research.maxLevel'))}</span>` : `<div class="buy-actions">
          <button class="btn sm ${state.researchPoints >= cost ? '' : 'secondary'}" data-action="buy-research" data-id="${def.id}" ${state.researchPoints < cost ? 'disabled' : ''}>${int(cost)} ${esc(t('common.points'))}</button>
          <button class="btn sm ghost" data-action="max-research" data-id="${def.id}" title="${esc(t('max.hint'))}" ${state.researchPoints < cost ? 'disabled' : ''}>${esc(t('max.short'))}</button>
        </div>`}
      </div>
    </div>`;
  }).join('');

  const tabs = RESEARCH_CATEGORIES.map(c => {
    const lvl = RESEARCH.filter(r => r.category === c.id).reduce((n, r) => n + ((state.research[r.id] || 0) > 0 ? 1 : 0), 0);
    return `<button class="${c.id === active.id ? 'active' : ''}" data-action="research-cat" data-id="${c.id}">${esc(c.name[lang])} ${lvl > 0 ? `<span class="mono" style="opacity:.7">${lvl}/8</span>` : ''}</button>`;
  }).join('');

  return `
    <div class="page-head"><div><h1>${esc(t('research.title'))}</h1><p>${esc(t('research.subtitle'))}</p></div>
      <div class="page-actions"><button class="btn sm" data-action="max-research" title="${esc(t('max.hint'))}" ${canMaxAll ? '' : 'disabled'}>${icon('bolt', 15)} ${esc(t('max.all'))}</button><span class="chip accent">${icon('flask', 13)} ${int(state.researchPoints)} ${esc(t('common.points'))}</span><span class="chip">${int(totalLevels)} ${esc(t('common.level'))}</span></div></div>
    <div class="grid side">
      <div class="stack">
        <div class="cat-tabs">${tabs}</div>
        <section class="panel">
          <div class="panel-head"><div class="row">${icon(active.icon, 18)}<h2>${esc(active.name[lang])}</h2></div><div class="row" style="gap:8px"><span class="hint">${int(catLevels)} / ${int(catMax)}</span><button class="btn sm secondary" data-action="max-research" data-category="${active.id}" title="${esc(t('max.category'))}" ${canMaxCategory ? '' : 'disabled'}>${esc(t('max.short'))}</button></div></div>
          <div class="panel-body" style="padding-top:6px">${list}</div>
        </section>
      </div>
      <div class="stack">
        <section class="panel"><div class="panel-head"><h2>${esc(t('research.progress'))}</h2></div><div class="panel-body">
          <div class="row" style="justify-content:space-between"><span class="small">${esc(active.name[lang])}</span><span class="mono small">${((catLevels / catMax) * 100).toFixed(0)}%</span></div>
          <div class="mt8">${progress((catLevels / catMax) * 100)}</div>
          <p class="small muted mt12">${esc(t('research.incomeHint'))}</p>
        </div></section>
        <section class="panel"><div class="panel-head"><h2>${esc(t('research.all'))}</h2></div><div class="panel-body">
          <dl class="kv">${RESEARCH_CATEGORIES.map(c => {
            const ls = RESEARCH.filter(r => r.category === c.id).reduce((n, r) => n + (state.research[r.id] || 0), 0);
            const mx = RESEARCH.filter(r => r.category === c.id).reduce((n, r) => n + r.maxLevel, 0);
            return `<dt>${esc(c.name[lang])}</dt><dd>${ls}/${mx}</dd>`;
          }).join('')}</dl>
        </div></section>
      </div>
    </div>`;
}
