import type { CityState, GameState } from '../core/types';
import { getLang, t } from '../i18n/i18n';
import { esc, money, num } from './dom';
import { icon } from './icons';
import type { Route, Store } from '../app/store';
import { fmtDate, fmtDuration, fmtMoney } from '../core/format';

interface NavItem { route: Route; icon: string; key: string; badge?: string }

export const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: 'network',
    items: [
      { route: 'overview', icon: 'overview', key: 'nav.overview' },
      { route: 'map', icon: 'map', key: 'nav.map' },
      { route: 'stations', icon: 'pin', key: 'nav.stations' },
      { route: 'lines', icon: 'route', key: 'nav.lines' },
    ],
  },
  {
    label: 'operations',
    items: [
      { route: 'trains', icon: 'train', key: 'nav.trains' },
      { route: 'infrastructure', icon: 'wrench', key: 'nav.infrastructure' },
      { route: 'research', icon: 'flask', key: 'nav.research' },
      { route: 'attractions', icon: 'landmark', key: 'nav.attractions' },
    ],
  },
  {
    label: 'empire',
    items: [
      { route: 'empire', icon: 'globe', key: 'nav.empire' },
      { route: 'statistics', icon: 'chart', key: 'nav.statistics' },
      { route: 'achievements', icon: 'trophy', key: 'nav.achievements' },
      { route: 'settings', icon: 'settings', key: 'nav.settings' },
    ],
  },
];

const GROUP_LABEL: Record<string, { ru: string; en: string }> = {
  network: { ru: 'Сеть', en: 'Network' },
  operations: { ru: 'Управление', en: 'Operations' },
  empire: { ru: 'Империя', en: 'Empire' },
};

export function navLabel(key: string): string {
  return esc(t(key));
}

export function renderShell(s: Store, content: string): string {
  const { state, ui } = s;
  const cityState = state.currentCity ? state.cities[state.currentCity] : null;
  const city = state.currentCity ? s.cities.get(state.currentCity) : null;
  const lang = getLang();
  const moneyVal = fmtMoney(state.money, lang, true);
  const rp = num(state.researchPoints);

  const navItem = (item: NavItem): string => {
    const active = ui.route === item.route;
    return `<a class="nav-item ${active ? 'active' : ''}" href="#/${item.route}" data-action="go" data-route="${item.route}">
      ${icon(item.icon, 18)}<span>${esc(t(item.key))}</span>
      ${item.badge ? `<span class="badge">${esc(item.badge)}</span>` : ''}
    </a>`;
  };

  const sidebar = `<aside class="sidebar">
    <div class="brand">
      <div class="brand-mark">ME</div>
      <div><span class="brand-name">${esc(t('app.name'))}</span><span class="brand-sub">${esc(t('app.tagline'))}</span></div>
    </div>
    <nav class="nav">
      ${NAV.map(g => `<div class="nav-group"><div class="nav-label">${esc(GROUP_LABEL[g.label]?.[lang] || g.label)}</div>${g.items.map(navItem).join('')}</div>`).join('')}
    </nav>
    <div class="sidebar-foot"><span>v1.0.0</span><span>${esc(t('common.dataQuality'))}</span></div>
  </aside>`;

  const topbar = `<header class="topbar">
    <button class="city-switch" data-action="go" data-route="empire">
      <span class="flag"></span>
      <span class="grow">
        <small>${esc(lang === 'ru' ? 'Город' : 'City')}</small>
        <span class="city-name">${esc(city ? (lang === 'ru' ? city.nameRu : city.nameEn) : '—')}</span>
      </span>
      ${icon('chevron', 14)}
    </button>
    <div class="top-stats">
      <div class="top-stat" data-live="money">${icon('coins', 15)} <span>${moneyVal}</span></div>
      <div class="top-stat" data-live="research">${icon('flask', 15)} <span>${rp}</span></div>
      <div class="top-stat hide-xs" data-live="date">${esc(fmtDate(Date.now(), lang))}</div>
      <div class="save-status" data-live="save"><span class="dot"></span><span>${esc(t('common.saved'))}</span></div>
      <button class="icon-btn" data-action="save-now" title="${esc(t('common.save'))}" aria-label="${esc(t('common.save'))}">${icon('save', 18)}</button>
    </div>
  </header>`;

  const mobileNav = `<nav class="mobile-nav" aria-label="${esc(t('nav.menu'))}">
    ${[
      { route: 'overview', icon: 'overview', key: 'nav.overview' },
      { route: 'map', icon: 'map', key: 'nav.map' },
      { route: 'stations', icon: 'pin', key: 'nav.stations' },
      { route: 'research', icon: 'flask', key: 'nav.research' },
    ].map(i => `<button class="${ui.route === i.route ? 'active' : ''}" data-action="go" data-route="${i.route}">${icon(i.icon, 21)}<span>${esc(t(i.key))}</span></button>`).join('')}
    <button class="${['lines','trains','infrastructure','attractions','empire','statistics','achievements','settings'].includes(ui.route) ? 'active' : ''}" data-action="open-more">${icon('more', 21)}<span>${esc(t('nav.more'))}</span></button>
  </nav>`;

  const moreItems = NAV.flatMap(g => g.items).filter(i => !['overview', 'map', 'stations', 'research'].includes(i.route));
  const more = `<div class="mobile-more ${ui.moreOpen ? 'open' : ''}">
    <div class="panel-head"><h2>${esc(t('nav.menu'))}</h2><button class="icon-btn" data-action="open-more" aria-label="${esc(t('common.close'))}">${icon('close', 18)}</button></div>
    <div style="padding:6px 0">${moreItems.map(i => `<a class="nav-item" href="#/${i.route}" data-action="go" data-route="${i.route}">${icon(i.icon, 18)}<span>${esc(t(i.key))}</span></a>`).join('')}</div>
  </div>`;

  return `<div class="shell">${sidebar}<div class="main-col">${topbar}<main class="view" id="view">${content}</main></div></div>${mobileNav}${more}<div id="modal-root"></div><div class="toasts" id="toasts"></div>`;
}

export function renderModal(s: Store): string {
  const { ui, state } = s;
  if (ui.offlineReport) {
    const r = ui.offlineReport;
    const lang = getLang();
    return `<div class="overlay"><div class="modal">
      <div class="modal-head"><h2>${esc(t('offline.title'))}</h2><button class="icon-btn" data-action="close-offline">${icon('close', 18)}</button></div>
      <div class="modal-body">
        <dl class="kv">
          <dt>${esc(t('offline.away'))}</dt><dd>${esc(fmtDuration(r.awaySeconds, getLang()))}</dd>
          <dt>${esc(t('offline.income'))}</dt><dd class="text-ok">+${money(r.income)}</dd>
          <dt>${esc(t('offline.expenses'))}</dt><dd class="text-danger">−${money(r.expenses)}</dd>
          <dt>${esc(t('offline.net'))}</dt><dd>${money(r.income - r.expenses)}</dd>
          <dt>${esc(t('offline.passengers'))}</dt><dd>${num(r.passengers)}</dd>
          <dt>${esc(t('offline.research'))}</dt><dd>${num(r.research)}</dd>
        </dl>
        ${r.capped ? `<p class="chip warn mt12">${esc(t('offline.capped'))}</p>` : ''}
      </div>
      <div class="modal-foot"><button class="btn" data-action="close-offline">${esc(t('offline.continue'))}</button></div>
    </div></div>`;
  }
  if (!ui.modal) return '';
  return '';
}

export function renderToasts(s: Store): string {
  return s.ui.toasts.map(t => `<div class="toast ${t.kind === 'err' ? 'err' : t.kind === 'ok' ? 'ok' : ''}">${esc(t.text)}</div>`).join('');
}