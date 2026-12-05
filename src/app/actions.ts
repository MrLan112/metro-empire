import type { CityData, CityState, GameState, StationData } from '../core/types';
import { getStore, notify, persist, scheduleSave, toast, ensureCity, currentCity, currentCityState, recomputeMetrics, setRoute } from '../app/store';
import {
  assignTrain, bestStartPair, buyAttraction, buyRealLineStations, buyResearch, buyStation, buyTrain, buyUpgrade,
  collectAllRealLines, createLine, createRealLine, deleteLine, ensureCityState, maxAttraction, maxInfrastructure,
  maxResearch, maxUpgradeStation, repairStation, repairTrain, resolveEvent, setFare,
  startGame, toggleLine, unlockCity, upgradeAttraction, upgradeInfrastructure, type ActionResult,
} from '../game/actions';
import { t } from '../i18n/i18n';
import { downloadSave, parseImport, deleteSave as wipeSave, createInitialState } from '../storage/save';
import { setLang } from '../i18n/i18n';
import { clearLayoutCache } from '../maps/layout';

function afterAction(result: ActionResult): void {
  if (result.ok) {
    toast(t(result.key, result.params), 'ok');
  } else {
    toast(t(result.key, result.params), 'err');
  }
  recomputeMetrics();
  scheduleSave(1200);
  notify(true);
}

export async function handleAction(action: string, el: HTMLElement): Promise<void> {
  const s = getStore();
  const city = currentCity();
  const cs = currentCityState();
  const d = (k: string): string => el.dataset[k] || '';

  switch (action) {
    case 'go': {
      setRoute(d('route') as never);
      if (s.ui.modal) { s.ui.modal = null; notify(); }
      if (s.ui.moreOpen) { s.ui.moreOpen = false; notify(); }
      if (s.state.tutorialStep < 5 && !s.state.settings.tutorialCollapsed) {
        s.state.settings.tutorialCollapsed = true;
        scheduleSave(800);
        notify();
      }
      break;
    }
    case 'toggle-sheet': {
      s.ui.sheetOpen = !s.ui.sheetOpen;
      notify();
      break;
    }
    case 'open-more': {
      s.ui.moreOpen = !s.ui.moreOpen;
      notify();
      break;
    }
    case 'onboard-city': {
      const id = d('city');
      s.ui.onboardingCity = id;
      s.ui.onboardingPair = null;
      await ensureCity(id);
      notify();
      break;
    }
    case 'onboard-back': {
      s.ui.onboardingCity = null;
      s.ui.onboardingPair = null;
      notify();
      break;
    }
    case 'onboard-pair': {
      s.ui.onboardingPair = [d('a'), d('b')];
      notify();
      break;
    }
    case 'onboarding-start': {
      if (!s.ui.onboardingCity || !s.ui.onboardingPair) return;
      const cityData = await ensureCity(s.ui.onboardingCity);
      if (!cityData) return;
      startGame(s.state, cityData.id, s.ui.onboardingPair);
      setRoute('overview');
      clearLayoutCache();
      recomputeMetrics();
      await persist();
      notify();
      break;
    }
    case 'select-station': {
      // Opens the station card on the map, so "Details" in the station list
      // always leads somewhere visible.
      if (s.ui.route !== 'map') setRoute('map');
      s.ui.selectedStation = d('id');
      s.ui.sheetOpen = true;
      notify(true);
      break;
    }
    case 'close-station': {
      s.ui.selectedStation = null;
      s.ui.sheetOpen = false;
      notify();
      break;
    }
    case 'buy-station': {
      if (!city || !cs) return;
      const st = city.stations.find(x => x.id === d('id'));
      if (!st) return;
      afterAction(buyStation(s.state, city, cs, st));
      break;
    }
    case 'buy-upgrade': {
      if (!city || !cs) return;
      afterAction(buyUpgrade(s.state, city, cs, d('station'), d('upgrade')));
      break;
    }
    case 'max-upgrade': {
      if (!city || !cs) return;
      afterAction(maxUpgradeStation(s.state, city, cs, d('station'), d('upgrade') || undefined));
      break;
    }
    case 'repair-station': {
      if (!city || !cs) return;
      const st = city.stations.find(x => x.id === d('id'));
      if (!st) return;
      afterAction(repairStation(s.state, city, cs, st));
      break;
    }
    case 'repair-train': {
      if (!city || !cs) return;
      afterAction(repairTrain(s.state, city, cs, d('id')));
      break;
    }
    case 'buy-train': {
      if (!city || !cs) return;
      afterAction(buyTrain(s.state, city, cs, d('model')));
      break;
    }
    case 'assign-train': {
      if (!cs) return;
      afterAction(assignTrain(s.state, cs, d('train'), d('line') || null));
      break;
    }
    case 'toggle-line': {
      if (!cs) return;
      afterAction(toggleLine(cs, d('id')));
      break;
    }
    case 'delete-line': {
      if (!cs) return;
      afterAction(deleteLine(cs, d('id')));
      break;
    }
    case 'fare': {
      if (!cs) return;
      setFare(s.state, cs, parseFloat(d('value')));
      recomputeMetrics();
      notify();
      break;
    }
    case 'buy-research': {
      afterAction(buyResearch(s.state, d('id')));
      break;
    }
    case 'max-research': {
      afterAction(maxResearch(s.state, d('id') || undefined, d('category') || undefined));
      break;
    }
    case 'research-cat': {
      s.ui.researchCategory = d('id');
      notify();
      break;
    }
    case 'buy-infra': {
      if (!city || !cs) return;
      afterAction(upgradeInfrastructure(s.state, city, cs, d('id')));
      break;
    }
    case 'max-infra': {
      if (!city || !cs) return;
      afterAction(maxInfrastructure(s.state, city, cs, d('id') || undefined));
      break;
    }
    case 'buy-attraction': {
      if (!city || !cs) return;
      afterAction(buyAttraction(s.state, city, cs, d('id')));
      break;
    }
    case 'upgrade-attraction': {
      if (!city || !cs) return;
      afterAction(upgradeAttraction(s.state, city, cs, d('id')));
      break;
    }
    case 'max-attraction': {
      if (!city || !cs) return;
      afterAction(maxAttraction(s.state, city, cs, d('id') || undefined));
      break;
    }
    case 'unlock-city': {
      const target = await ensureCity(d('id'));
      if (!target) return;
      afterAction(unlockCity(s.state, target));
      clearLayoutCache();
      break;
    }
    case 'switch-city': {
      const target = await ensureCity(d('id'));
      if (!target) return;
      if (s.state.cities[target.id]?.unlocked) {
        s.state.currentCity = target.id;
        clearLayoutCache();
        recomputeMetrics();
        scheduleSave(600);
        notify();
      }
      break;
    }
    case 'resolve-event': {
      if (!cs) return;
      afterAction(resolveEvent(s.state, cs, d('event'), d('choice')));
      break;
    }
    case 'open-modal': {
      s.ui.modal = { kind: d('kind') };
      s.ui.moreOpen = false;
      notify();
      break;
    }
    case 'close-modal': {
      s.ui.modal = null;
      notify();
      break;
    }
    case 'line-draft': {
      const id = d('id');
      if (!s.ui.lineDraft) s.ui.lineDraft = { stations: [], name: '', color: '#0E6B5B' };
      const list = s.ui.lineDraft.stations;
      s.ui.lineDraft.stations = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
      notify();
      break;
    }
    case 'line-draft-reset': {
      s.ui.lineDraft = { stations: [], name: '', color: '#0E6B5B' };
      notify();
      break;
    }
    case 'create-line': {
      if (!city || !cs) return;
      const draft = s.ui.lineDraft;
      if (!draft) return;
      const nameInput = document.querySelector<HTMLInputElement>('#line-name');
      const colorInput = document.querySelector<HTMLInputElement>('[data-line-color].active');
      const res = createLine(s.state, city, cs, draft.stations, nameInput?.value || '', colorInput?.dataset.lineColor || draft.color);
      if (res.ok) s.ui.lineDraft = { stations: [], name: '', color: '#0E6B5B' };
      afterAction(res);
      if (res.ok) window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    }
    case 'create-real-line': {
      if (!city || !cs) return;
      const res = createRealLine(s.state, city, cs, d('id'));
      afterAction(res);
      if (res.ok) window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    }
    case 'buy-real-line-stations': {
      if (!city || !cs) return;
      afterAction(buyRealLineStations(s.state, city, cs, d('id')));
      break;
    }
    case 'collect-real-lines': {
      if (!city || !cs) return;
      const res = collectAllRealLines(s.state, city, cs);
      afterAction(res);
      if (res.ok) window.scrollTo({ top: 0, behavior: 'auto' });
      break;
    }
    case 'save-now': {
      await persist();
      toast(t('settings.saveOk'), 'ok');
      break;
    }
    case 'export-save': {
      downloadSave(s.state);
      toast(t('settings.exported'), 'ok');
      break;
    }
    case 'import-save': {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const imported = await parseImport(file);
          if (!confirm(t('settings.confirmImport'))) return;
          const st = getStore();
          Object.assign(st.state, imported);
          st.state.lastSeen = Date.now();
          st.state.lastTick = Date.now();
          for (const id of Object.keys(st.state.cities)) await ensureCity(id);
          if (st.state.currentCity) await ensureCity(st.state.currentCity);
          setLang(st.state.settings.language);
          st.ui.route = st.state.currentCity ? 'overview' : 'onboarding';
          clearLayoutCache();
          recomputeMetrics();
          await persist();
          toast(t('settings.importOk'), 'ok');
          notify();
        } catch {
          toast(t('settings.importError'), 'err');
        }
      };
      input.click();
      break;
    }
    case 'reset-game': {
      if (!confirm(t('settings.resetConfirm'))) return;
      await wipeSave();
      const fresh = createInitialState(s.state.settings.language);
      Object.assign(s.state, fresh);
      s.ui.route = 'onboarding';
      s.ui.onboardingCity = null;
      s.ui.onboardingPair = null;
      clearLayoutCache();
      recomputeMetrics();
      await persist();
      toast(t('settings.resetDone'), 'ok');
      notify();
      break;
    }
    case 'set-lang': {
      const lang = d('lang') === 'en' ? 'en' : 'ru';
      s.state.settings.language = lang;
      setLang(lang);
      scheduleSave(500);
      toast(t('toast.languageChanged'), 'ok');
      notify();
      break;
    }
    case 'toggle-autosave': {
      s.state.settings.autosave = !s.state.settings.autosave;
      scheduleSave(500);
      notify();
      break;
    }
    case 'map-mode': {
      s.state.settings.mapMode = d('mode') === 'geo' ? 'geo' : 'schematic';
      scheduleSave(500);
      notify();
      break;
    }
    case 'station-filter': {
      s.ui.stationFilter = d('filter') as never;
      notify();
      break;
    }
    case 'dismiss-tutorial': {
      s.state.tutorialStep = 99;
      scheduleSave(500);
      notify();
      break;
    }
    case 'tutorial-collapse': {
      s.state.settings.tutorialCollapsed = true;
      scheduleSave(500);
      notify();
      break;
    }
    case 'tutorial-expand': {
      s.state.settings.tutorialCollapsed = false;
      scheduleSave(500);
      notify();
      break;
    }
    case 'tutorial-next': {
      s.state.tutorialStep = Math.min(6, (s.state.tutorialStep || 0) + 1);
      s.state.settings.tutorialCollapsed = false;
      if (s.state.tutorialStep >= 5) toast(t('tut.finished'), 'ok');
      scheduleSave(500);
      notify();
      break;
    }
    case 'tutorial-skip': {
      s.state.tutorialStep = 99;
      s.state.settings.tutorialCollapsed = true;
      scheduleSave(500);
      toast(t('tut.skipped'), 'info');
      notify();
      break;
    }
    case 'tutorial-restart': {
      s.state.tutorialStep = 0;
      s.state.settings.tutorialCollapsed = false;
      s.ui.modal = null;
      setRoute('overview');
      scheduleSave(500);
      toast(t('tut.restarted'), 'ok');
      notify();
      break;
    }
    case 'close-offline': {
      s.ui.offlineReport = null;
      notify();
      break;
    }
    default:
      console.warn('unknown action', action);
  }
}

export function tubeStation(sel: string | null): StationData | null {
  const city = currentCity();
  if (!city || !sel) return null;
  return city.stations.find(s => s.id === sel) || null;
}

export function startPairFor(city: CityData): [string, string] | null {
  return bestStartPair(city);
}
