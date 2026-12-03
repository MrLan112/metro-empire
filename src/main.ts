import './styles/main.css';
import { initStore, getStore, subscribe, recomputeMetrics, startTicker, notify, persist, ensureCity, currentCityState } from './app/store';
import { handleAction } from './app/actions';
import { loadGame, createInitialState } from './storage/save';
import { renderShell, renderToasts, renderModal } from './ui/shell';
import { renderOnboarding } from './ui/views/onboarding';
import { renderOverview } from './ui/views/overview';
import { renderMap } from './ui/views/map';
import { renderStations } from './ui/views/stations';
import { renderLines } from './ui/views/lines';
import { renderTrains } from './ui/views/trains';
import { renderInfrastructure } from './ui/views/infrastructure';
import { renderResearch } from './ui/views/research';
import { renderAttractions } from './ui/views/attractions';
import { renderEmpire } from './ui/views/empire';
import { renderStatistics } from './ui/views/statistics';
import { renderAchievements } from './ui/views/achievements';
import { renderSettings } from './ui/views/settings';
import { renderTutorial } from './ui/tutorial';
import { initMapInteractions, consumeSuppressClick } from './ui/map-interactions';
import { t } from './i18n/i18n';
import { fmtInt, fmtMoney } from './core/format';
import type { CityMetrics } from './game/economy';

const root = document.getElementById('app')!;
let shellSignature = '';
let viewSignature = '';
let onboardingHtml = '';
let lastRenderAt = 0;
let renderQueued = false;
let queuedForce = false;
let lastTutorialSig = '';
let lastRenderedRoute = '';

interface ScrollSnapshot {
  y: number;
  items: { selector: string; index: number; top: number; left: number }[];
}

// The ticker re-renders the view while money changes. Capturing the scroll
// position before replacing the DOM and restoring it afterwards keeps long
// station, line and research lists from jumping back to the top.
const SCROLLERS = ['.table-wrap', '.station-scroll', '.check-list', '.cat-tabs', '.modal-body'];

function captureScroll(): ScrollSnapshot {
  const items: ScrollSnapshot['items'] = [];
  for (const selector of SCROLLERS) {
    document.querySelectorAll<HTMLElement>(selector).forEach((el, index) => {
      if (el.scrollTop > 0 || el.scrollLeft > 0) {
        items.push({ selector, index, top: el.scrollTop, left: el.scrollLeft });
      }
    });
  }
  return { y: window.scrollY || document.documentElement.scrollTop || 0, items };
}

function restoreScroll(snapshot: ScrollSnapshot): void {
  for (const item of snapshot.items) {
    const el = document.querySelectorAll<HTMLElement>(item.selector)[item.index];
    if (!el) continue;
    el.scrollTop = item.top;
    el.scrollLeft = item.left;
  }
  window.scrollTo(0, snapshot.y);
}

function metricsSignature(s: ReturnType<typeof getStore>): string {
  const m = s.metrics;
  if (!m) return 'none';
  return [
    Math.round(m.profit / 10), Math.round(m.passengers / 20), m.ownedStations, m.lines,
    Math.round(m.totalRevenue), Math.round(m.totalExpenses), Math.round(m.coverage),
    Math.round(m.satisfaction), Math.round(m.researchGain * 10),
  ].join(':');
}

function viewKey(s: ReturnType<typeof getStore>): string {
  const { state, ui } = s;
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  return [
    ui.route, state.settings.language, state.currentCity,
    ui.route === 'map' ? state.settings.mapMode + '|' + ui.selectedStation : '',
    ui.route === 'map' ? (ui.sheetOpen ? 'sheet' : '') : '',
    ui.route === 'stations' ? ui.stationFilter + '|' + ui.stationQuery + '|' + Math.round(state.money / 500) : '',
    ui.route === 'research' ? ui.researchCategory : '',
    ui.route === 'lines' ? JSON.stringify(ui.lineDraft?.stations || []) + '|' + Math.round(state.money / 500) : '',
    ui.route === 'empire' ? ui.empireQuery : '',
    cs ? Object.keys(cs.owned).length + '/' + cs.lines.length + '/' + cs.trains.length + '/' + Object.keys(cs.attractions).length + '/' + Object.keys(cs.infrastructure).length : '',
    state.tutorialStep, state.achievements.length,
    state.settings.tutorialCollapsed ? 'tc' : 'to',
    ui.moreOpen ? 'more' : '',
    s.index.cities.length,
  ].join('|');
}

function budgetLeft(): boolean {
  const now = performance.now();
  if (now - lastRenderAt < 900) return false;
  return true;
}

function scheduleRender(force = false): void {
  queuedForce = queuedForce || force;
  if (renderQueued) return;
  renderQueued = true;
  const run = (): void => {
    if (!renderQueued) return;
    renderQueued = false;
    const f = queuedForce;
    queuedForce = false;
    render(f);
  };
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    window.setTimeout(run, 140);
    return;
  }
  requestAnimationFrame(run);
  // Background tabs throttle animation frames to a halt; keep the UI honest anyway.
  window.setTimeout(run, 420);
}

function updateTutorial(s: ReturnType<typeof getStore>, force = false): void {
  const el = document.getElementById('tutorial-root');
  if (!el) return;
  const sig = `${s.state.tutorialStep}|${s.state.settings.tutorialCollapsed ? 1 : 0}|${s.state.settings.language}|${s.state.currentCity ? 1 : 0}`;
  if (sig === lastTutorialSig && !force) return;
  lastTutorialSig = sig;
  el.innerHTML = renderTutorial(s);
}

function render(force = false): void {
  const s = getStore();
  const { state, ui } = s;
  updateTutorial(s, force);

  if (ui.route === 'onboarding' || !state.currentCity) {
    const selected = ui.onboardingCity ? s.cities.get(ui.onboardingCity) || null : null;
    const html = renderOnboarding(s.index.cities, ui.onboardingQuery, selected, ui.onboardingPair);
    if (html !== onboardingHtml || force) {
      onboardingHtml = html;
      root.innerHTML = html;
      bindOnboarding();
    }
    shellSignature = '';
    lastRenderedRoute = ui.route;
    return;
  }

  if (!s.cities.has(state.currentCity)) {
    void ensureCity(state.currentCity).then(() => { recomputeMetrics(); notify(); });
    if (!root.querySelector('.shell')) {
      root.innerHTML = `<div class="empty"><strong>${t('app.loading')}</strong></div>`;
    }
    return;
  }

  const cityData = s.cities.get(state.currentCity)!;
  const metric = s.metrics || recomputeMetrics();
  if (!metric) return;

  const sig = `${viewKey(s)}|${metricsSignature(s)}|${ui.modal ? ui.modal.kind : ''}|${ui.toasts.length}|${ui.saveStatus}|${ui.offlineReport ? 'off' : ''}`;
  const active = document.activeElement as HTMLElement | null;
  const typing = !!active && (active.tagName === 'INPUT' || active.tagName === 'SELECT' || active.tagName === 'TEXTAREA');
  const isMap = ui.route === 'map';

  if (!force) {
    if (typing && !isMap) { updateLive(s); return; }
    if (sig === viewSignature) { updateLive(s); return; }
    if (!budgetLeft()) {
      window.setTimeout(() => scheduleRender(), 220);
      return;
    }
  }

  lastRenderAt = performance.now();
  const routeChanged = ui.route !== lastRenderedRoute;
  const scroll = routeChanged ? null : captureScroll();
  const content = routeContent(s, metric);
  viewSignature = sig;
  const shell = renderShell(s, content);
  const newShellSig = `${ui.route}|${state.settings.language}|${state.currentCity}|${ui.moreOpen}`;
  if (newShellSig !== shellSignature || force) {
    shellSignature = newShellSig;
    root.innerHTML = shell;
  } else {
    const view = document.getElementById('view');
    if (view) view.innerHTML = content;
  }
  const toasts = document.getElementById('toasts');
  if (toasts) toasts.innerHTML = renderToasts(s);
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.innerHTML = renderModal(s);
  if (scroll) restoreScroll(scroll);
  lastRenderedRoute = ui.route;
  updateLive(s);
  if (isMap) initMapInteractions();
  bindViewInputs();
}

function routeContent(s: ReturnType<typeof getStore>, m: CityMetrics): string {
  const { ui } = s;
  switch (ui.route) {
    case 'overview': return renderOverview(s, m);
    case 'map': return renderMap(s, m);
    case 'stations': return renderStations(s, m);
    case 'lines': return renderLines(s, m);
    case 'trains': return renderTrains(s);
    case 'infrastructure': return renderInfrastructure(s);
    case 'research': return renderResearch(s);
    case 'attractions': return renderAttractions(s);
    case 'empire': return renderEmpire(s);
    case 'statistics': return renderStatistics(s, m);
    case 'achievements': return renderAchievements(s);
    case 'settings': return renderSettings(s);
    default: return renderOverview(s, m);
  }
}

function updateLive(s: ReturnType<typeof getStore>): void {
  const lang = s.state.settings.language;
  const moneyEl = document.querySelector('[data-live="money"] span');
  if (moneyEl) moneyEl.textContent = fmtMoney(s.state.money, lang, true);
  const rpEl = document.querySelector('[data-live="research"] span');
  if (rpEl) rpEl.textContent = fmtInt(s.state.researchPoints, lang);
  const status = document.querySelector('[data-live="save"]');
  if (status) {
    const dot = status.querySelector('.dot');
    if (dot) dot.className = `dot ${s.ui.saveStatus === 'saving' ? 'saving' : s.ui.saveStatus === 'error' ? 'error' : ''}`;
    const label = status.querySelector('span:last-child');
    if (label) label.textContent = t(s.ui.saveStatus === 'saving' ? 'common.saving' : s.ui.saveStatus === 'error' ? 'common.saveError' : 'common.saved');
  }
  const profit = document.querySelector('[data-live="profit"]');
  if (profit && s.metrics) {
    profit.textContent = fmtInt(Math.round(s.metrics.profit), lang);
  }
  const pax = document.querySelector('[data-live="passengers"]');
  if (pax && s.metrics) pax.textContent = fmtInt(Math.round(s.metrics.passengers), lang);
  const cov = document.querySelector('[data-live="coverage"]');
  if (cov && s.metrics) cov.textContent = `${Math.round(s.metrics.coverage)}%`;
  const lines = document.querySelector('[data-live="lines"]');
  if (lines && s.metrics) lines.textContent = String(s.metrics.lines);
}

function bindOnboarding(): void {
  const search = document.getElementById('city-search') as HTMLInputElement | null;
  if (!search || search.dataset.bound) return;
  search.dataset.bound = '1';
  search.addEventListener('input', () => {
    const s = getStore();
    s.ui.onboardingQuery = search.value;
    const selected = s.ui.onboardingCity ? s.cities.get(s.ui.onboardingCity) || null : null;
    onboardingHtml = renderOnboarding(s.index.cities, s.ui.onboardingQuery, selected, s.ui.onboardingPair);
    root.innerHTML = onboardingHtml;
    bindOnboarding();
    const el = document.getElementById('city-search') as HTMLInputElement | null;
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
}

function bindViewInputs(): void {
  const stationSearch = document.getElementById('station-search') as HTMLInputElement | null;
  if (stationSearch && !stationSearch.dataset.bound) {
    stationSearch.dataset.bound = '1';
    let timer: number | undefined;
    stationSearch.addEventListener('input', () => {
      const s = getStore();
      s.ui.stationQuery = stationSearch.value;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const val = stationSearch.value;
        viewSignature = '';
        scheduleRender(true);
        const el = document.getElementById('station-search') as HTMLInputElement | null;
        if (el) { el.focus(); el.setSelectionRange(val.length, val.length); }
      }, 260);
    });
  }
  const empireSearch = document.getElementById('empire-search') as HTMLInputElement | null;
  if (empireSearch && !empireSearch.dataset.bound) {
    empireSearch.dataset.bound = '1';
    let timer: number | undefined;
    empireSearch.addEventListener('input', () => {
      const s = getStore();
      s.ui.empireQuery = empireSearch.value;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const val = empireSearch.value;
        viewSignature = '';
        scheduleRender(true);
        const el = document.getElementById('empire-search') as HTMLInputElement | null;
        if (el) { el.focus(); el.setSelectionRange(val.length, val.length); }
      }, 260);
    });
  }
  document.querySelectorAll<HTMLInputElement>('[data-fare-input]').forEach(fare => {
    if (fare.dataset.bound) return;
    fare.dataset.bound = '1';
    fare.addEventListener('input', () => {
      const val = document.querySelector('[data-fare-value]');
      if (val) val.textContent = parseFloat(fare.value).toFixed(1);
      const cs = currentCityState();
      if (cs) cs.fare = parseFloat(fare.value);
    });
    fare.addEventListener('change', () => {
      const s = getStore();
      const cs = currentCityState();
      if (cs) { cs.fare = parseFloat(fare.value); recomputeMetrics(); viewSignature = ''; scheduleRender(true); }
    });
  });
  document.querySelectorAll<HTMLSelectElement>('[data-assign-select]').forEach(sel => {
    if (sel.dataset.bound) return;
    sel.dataset.bound = '1';
    sel.addEventListener('change', () => {
      const tmp = document.createElement('div');
      tmp.dataset.train = sel.dataset.train || '';
      tmp.dataset.line = sel.value || '';
      void handleAction('assign-train', tmp);
    });
  });
}

async function boot(): Promise<void> {
  let state = await loadGame();
  if (!state) state = createInitialState('ru');
  await initStore(state);
  const hashRoute = location.hash.replace('#/', '');
  const ROUTES = ['overview', 'map', 'stations', 'lines', 'trains', 'infrastructure', 'research', 'attractions', 'empire', 'statistics', 'achievements', 'settings'];
  if (hashRoute && ROUTES.includes(hashRoute) && getStore().state.currentCity) {
    getStore().ui.route = hashRoute as never;
  }
  subscribe((force) => scheduleRender(force));
  render(true);
  startTicker();
  setTimeout(() => { if (getStore().state.currentCity) void persist(); }, 8000);
}

root.innerHTML = `<div class="empty"><strong>${t('app.loading')}</strong></div>`;
void boot().catch(err => {
  console.error(err);
  root.innerHTML = `<div class="empty"><strong>${t('app.error')}</strong><p class="mt8">${String(err)}</p></div>`;
});

document.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  const actionEl = target.closest('[data-action]') as HTMLElement | null;
  if (!actionEl) return;
  const action = actionEl.dataset.action || '';
  if (action === 'line-color') {
    e.preventDefault();
    document.querySelectorAll('[data-line-color]').forEach(x => x.classList.remove('active'));
    actionEl.classList.add('active');
    const s = getStore();
    if (!s.ui.lineDraft) s.ui.lineDraft = { stations: [], name: '', color: '#0E6B5B' };
    s.ui.lineDraft.color = actionEl.dataset.lineColor || '#0E6B5B';
    return;
  }
  if (action === 'line-draft' || action === 'map-zoom' || action === 'map-reset') return;
  if (consumeSuppressClick()) return;
  e.preventDefault();
  await handleAction(action, actionEl);
});

document.addEventListener('change', (e) => {
  const target = e.target as HTMLElement;
  if (target.matches('input[type=checkbox][data-action="line-draft"]')) {
    const box = target as HTMLInputElement;
    const s = getStore();
    if (!s.ui.lineDraft) s.ui.lineDraft = { stations: [], name: '', color: '#0E6B5B' };
    const id = box.dataset.id || '';
    if (box.checked) {
      if (!s.ui.lineDraft.stations.includes(id)) s.ui.lineDraft.stations.push(id);
    } else {
      s.ui.lineDraft.stations = s.ui.lineDraft.stations.filter(x => x !== id);
    }
    box.closest('.field')?.querySelectorAll('[data-draft-count]').forEach(l => {
      l.textContent = `${t('lines.selectStations')} · ${s.ui.lineDraft!.stations.length}`;
    });
  }
});

window.addEventListener('hashchange', () => {
  const route = location.hash.replace('#/', '') || 'onboarding';
  const s = getStore();
  if (route !== s.ui.route) {
    s.ui.route = route as never;
    s.ui.selectedStation = null;
    viewSignature = '';
    notify();
  }
});
