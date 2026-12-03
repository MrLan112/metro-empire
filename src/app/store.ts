import type { CityData, CityIndex, CityState, GameState, OfflineReport } from '../core/types';
import { loadCity, loadIndex } from '../game/loader';
import { setLang, t, getLang } from '../i18n/i18n';
import { computeCity, type CityMetrics } from '../game/economy';
import { applyOffline, simulateTick } from '../game/tick';
import { ACHIEVEMENTS } from '../game/achievements';
import { saveGame } from '../storage/save';

export type Route =
  | 'onboarding' | 'overview' | 'map' | 'stations' | 'lines' | 'trains'
  | 'infrastructure' | 'research' | 'attractions' | 'empire' | 'statistics'
  | 'achievements' | 'settings';

export interface Toast { id: number; text: string; kind: 'ok' | 'err' | 'info' }

export interface UIState {
  route: Route;
  selectedStation: string | null;
  stationFilter: 'all' | 'owned' | 'available' | 'locked';
  stationQuery: string;
  researchCategory: string;
  lineDraft: { stations: string[]; name: string; color: string } | null;
  onboardingCity: string | null;
  onboardingPair: [string, string] | null;
  onboardingQuery: string;
  toasts: Toast[];
  offlineReport: OfflineReport | null;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  lastSaved: number | null;
  modal: { kind: string; data?: unknown } | null;
  moreOpen: boolean;
  empireQuery: string;
  busy: boolean;
  sheetOpen: boolean;
}

export interface Store {
  state: GameState;
  index: CityIndex;
  cities: Map<string, CityData>;
  ui: UIState;
  metrics: CityMetrics | null;
  listeners: Set<(force?: boolean) => void>;
}

let store: Store | null = null;

export function getStore(): Store {
  if (!store) throw new Error('Store not initialised');
  return store;
}

export function notify(force = false): void {
  store?.listeners.forEach(fn => fn(force));
}

export function subscribe(fn: (force?: boolean) => void): () => void {
  const s = getStore();
  s.listeners.add(fn);
  return () => s.listeners.delete(fn);
}

export function currentCity(): CityData | null {
  const s = getStore();
  if (!s.state.currentCity) return null;
  return s.cities.get(s.state.currentCity) || null;
}

export function currentCityState(): CityState | null {
  const s = getStore();
  if (!s.state.currentCity) return null;
  return s.state.cities[s.state.currentCity] || null;
}

export function recomputeMetrics(): CityMetrics | null {
  const s = getStore();
  const city = currentCity();
  const cs = currentCityState();
  if (!city || !cs) { s.metrics = null; return null; }
  s.metrics = computeCity(city, cs, s.state.research, new Date());
  return s.metrics;
}

export async function initStore(initial: GameState): Promise<Store> {
  const index = await loadIndex();
  const cities = new Map<string, CityData>();
  const wanted = new Set<string>();
  if (initial.currentCity) wanted.add(initial.currentCity);
  for (const [id, cs] of Object.entries(initial.cities)) if (cs.unlocked) wanted.add(id);
  await Promise.all([...wanted].map(async id => {
    try { cities.set(id, await loadCity(id)); } catch (e) { console.error(e); }
  }));
  store = {
    state: initial,
    index,
    cities,
    metrics: null,
    listeners: new Set(),
    ui: {
      route: initial.currentCity ? 'overview' : 'onboarding',
      selectedStation: null,
      stationFilter: 'all',
      stationQuery: '',
      researchCategory: 'rail',
      lineDraft: null,
      onboardingCity: null,
      onboardingPair: null,
      onboardingQuery: '',
      toasts: [],
      offlineReport: null,
      saveStatus: 'idle',
      lastSaved: initial.settings.lastSaveAt ?? initial.lastSeen ?? null,
      modal: null,
      moreOpen: false,
      empireQuery: '',
      busy: false,
      sheetOpen: false,
    },
  };
  setLang(initial.settings.language);
  if (initial.currentCity) {
    const report = applyOffline(initial, cities);
    if (report && report.awaySeconds > 120) store.ui.offlineReport = report;
  }
  recomputeMetrics();
  return store;
}

export async function ensureCity(id: string): Promise<CityData | null> {
  const s = getStore();
  if (s.cities.has(id)) return s.cities.get(id)!;
  try {
    const city = await loadCity(id);
    s.cities.set(id, city);
    return city;
  } catch (e) {
    console.error('load city failed', e);
    return null;
  }
}

export function toast(text: string, kind: Toast['kind'] = 'ok'): void {
  const s = getStore();
  const id = Date.now() + Math.random();
  s.ui.toasts.push({ id, text, kind });
  notify();
  setTimeout(() => {
    const st = getStore();
    st.ui.toasts = st.ui.toasts.filter(t => t.id !== id);
    notify();
  }, 4000);
}

export async function persist(): Promise<void> {
  const s = getStore();
  s.ui.saveStatus = 'saving';
  notify();
  s.state.settings.lastSaveAt = Date.now();
  const ok = await saveGame(s.state);
  s.ui.saveStatus = ok ? 'saved' : 'error';
  s.ui.lastSaved = ok ? Date.now() : s.ui.lastSaved;
  notify();
}

let saveTimer: number | undefined;
export function scheduleSave(delay = 2500): void {
  const s = getStore();
  if (!s.state.settings.autosave) return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { void persist(); }, delay);
}

let tickTimer: number | undefined;
export function startTicker(): void {
  window.clearInterval(tickTimer);
  tickTimer = window.setInterval(() => {
    const s = getStore();
    const city = currentCity();
    const cs = currentCityState();
    if (!city || !cs) return;
    const now = Date.now();
    const dt = Math.max(0, Math.min(12 * 3600, (now - s.state.lastTick) / 1000));
    if (dt < 1) return;
    s.state.lastTick = now;
    s.state.lastSeen = now;
    const result = simulateTick(s.state, city, cs, dt, now);
    s.metrics = result.metrics;
    if (result.achievements.length) {
      const lang = getLang();
      for (const id of result.achievements) {
        const def = ACHIEVEMENTS.find(a => a.id === id);
        toast(`${t('toast.achievement')}: ${def ? def.name[lang] : id}`, 'ok');
      }
    }
    if (result.newEvent) toast(t('toast.event'), 'info');
    notify();
  }, 1000);

  window.setInterval(() => {
    const s = getStore();
    if (s.state.settings.autosave && s.state.currentCity) void persist();
  }, 60_000);

  window.addEventListener('beforeunload', () => {
    const s = getStore();
    s.state.lastSeen = Date.now();
    void saveGame(s.state);
  });
}

export function setRoute(route: Route): void {
  const s = getStore();
  if (s.ui.route === route) return;
  s.ui.route = route;
  if (typeof history !== 'undefined' && location.hash !== `#/${route}`) {
    history.replaceState(null, '', `#/${route}`);
  }
  s.ui.moreOpen = false;
  s.ui.selectedStation = null;
  if (route !== 'map') s.ui.stationFilter = s.ui.stationFilter;
  notify();
  window.scrollTo({ top: 0, behavior: 'auto' });
}
