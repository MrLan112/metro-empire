import { getLang, t } from '../../i18n/i18n';
import { esc, int, progress } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import { ACHIEVEMENTS } from '../../game/achievements';

export function renderAchievements(s: Store): string {
  const { state } = s;
  const lang = getLang();
  const unlocked = new Set(state.achievements);
  const done = ACHIEVEMENTS.filter(a => unlocked.has(a.id)).length;

  const grid = ACHIEVEMENTS.map(a => {
    const has = unlocked.has(a.id);
    return `<div class="achievement ${has ? '' : 'locked'}">
      <div class="ico">${icon(a.icon, 18)}</div>
      <div class="grow"><h4>${esc(a.name[lang])}</h4><p>${esc(a.desc[lang])}</p></div>
      ${has ? `<span class="chip ok">${icon('check', 12)}</span>` : ''}
    </div>`;
  }).join('');

  return `
    <div class="page-head"><div><h1>${esc(t('ach.title'))}</h1><p>${esc(t('ach.subtitle'))}</p></div>
      <div class="page-actions"><span class="chip accent">${int(done)} / ${int(ACHIEVEMENTS.length)}</span></div></div>
    <div class="panel mb16"><div class="panel-body">
      <div class="row" style="justify-content:space-between"><span class="small">${esc(t('ach.progress'))}</span><span class="mono small">${((done / ACHIEVEMENTS.length) * 100).toFixed(0)}%</span></div>
      <div class="mt8">${progress((done / ACHIEVEMENTS.length) * 100)}</div>
    </div></div>
    <div class="grid three" style="gap:10px">${grid}</div>`;
}
