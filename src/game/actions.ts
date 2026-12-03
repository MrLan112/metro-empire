import type { CityData, CityState, GameState, PlayerLine, StationData } from '../core/types';
import { uid } from '../core/format';
import { RESEARCH_MAP, researchCost } from './research';
import { UPGRADE_MAP, upgradeCost, upgradeGate } from './upgrades';
import { TRAIN_MAP } from './trains';
import { INFRA_MAP, infraCost } from './infrastructure';
import { EVENTS, EVENT_MAP, applyEventChoice } from './events';
import { createCityState } from '../storage/save';
import { realLineMissingCost, stationPurchaseCost } from './economy';
import { networkContext, realLineProgress, stationStatus } from './network';

export interface ActionResult {
  ok: boolean;
  key: string;
  params?: Record<string, string | number>;
  data?: unknown;
}

const ok = (key: string, params?: Record<string, string | number>, data?: unknown): ActionResult => ({ ok: true, key, params, data });
const fail = (key: string, params?: Record<string, string | number>): ActionResult => ({ ok: false, key, params });

export function ensureCityState(state: GameState, cityId: string): CityState {
  if (!state.cities[cityId]) state.cities[cityId] = createCityState();
  return state.cities[cityId];
}

export function startGame(state: GameState, cityId: string, pair: [string, string]): ActionResult {
  const cs = ensureCityState(state, cityId);
  cs.unlocked = true;
  cs.foundedAt = Date.now();
  for (const id of pair) {
    cs.owned[id] = { upgrades: {}, condition: 100, boughtAt: Date.now() };
  }
  state.currentCity = cityId;
  state.tutorialStep = 0;
  state.settings.tutorialCollapsed = false;
  state.lastTick = Date.now();
  state.lastSeen = Date.now();
  return ok('toast.purchased');
}

export function buyStation(state: GameState, city: CityData, cs: CityState, station: StationData): ActionResult {
  if (cs.owned[station.id]) return fail('error.alreadyOwned');
  const status = stationStatus(networkContext(city, cs), station);
  const price = stationPurchaseCost(state, city, cs, station, status);
  if (state.money < price) return fail('common.notEnoughMoney');
  state.money -= price;
  cs.owned[station.id] = { upgrades: {}, condition: 100, boughtAt: Date.now() };
  cs.totals.expenses += 0;
  state.log.push({ t: Date.now(), key: 'log.buyStation', params: { name: station.nameRu } });
  if (state.tutorialStep === 0) { state.tutorialStep = 1; state.settings.tutorialCollapsed = false; }
  return ok(status === 'locked' ? 'stations.boughtConnected' : 'stations.bought', { name: station.nameRu });
}

export function ownedPath(city: CityData, cs: CityState, a: string, b: string): string[] | null {
  if (!cs.owned[a] || !cs.owned[b]) return null;
  const byId = new Map(city.stations.map(s => [s.id, s]));
  const prev = new Map<string, string>();
  const q = [a];
  const seen = new Set([a]);
  while (q.length) {
    const cur = q.shift()!;
    if (cur === b) {
      const path = [b];
      while (path[path.length - 1] !== a) {
        const p = prev.get(path[path.length - 1]);
        if (!p) return null;
        path.push(p);
      }
      return path.reverse();
    }
    for (const n of byId.get(cur)?.connections || []) {
      if (!cs.owned[n] || seen.has(n)) continue;
      seen.add(n); prev.set(n, cur); q.push(n);
    }
  }
  return null;
}

export function createLine(
  state: GameState, city: CityData, cs: CityState,
  selected: string[], name: string, color: string,
): ActionResult {
  const uniq = [...new Set(selected)].filter(id => cs.owned[id]);
  if (uniq.length < 2) return fail('lines.needTwo');
  let best: { a: string; b: string; path: string[] } | null = null;
  for (let i = 0; i < uniq.length; i++) {
    for (let j = i + 1; j < uniq.length; j++) {
      const p = ownedPath(city, cs, uniq[i], uniq[j]);
      if (p && (!best || p.length > best.path.length)) best = { a: uniq[i], b: uniq[j], path: p };
    }
  }
  if (!best) return fail('lines.invalidPath');
  if (!uniq.every(id => best!.path.includes(id))) return fail('lines.invalidPath');
  const sig = best.path.join('>');
  if (cs.lines.some(l => l.stationIds.join('>') === sig || l.stationIds.join('>') === [...best!.path].reverse().join('>'))) {
    return fail('error.lineExists');
  }
  const line: PlayerLine = {
    id: uid('line'),
    name: name.trim() || (state.settings.language === 'ru' ? `Линия ${cs.lines.length + 1}` : `Line ${cs.lines.length + 1}`),
    color,
    stationIds: best.path,
    trainIds: [],
    fare: 1,
    active: true,
    created: Date.now(),
  };
  cs.lines.push(line);
  if (state.tutorialStep === 1) { state.tutorialStep = 2; state.settings.tutorialCollapsed = false; }
  return ok('lines.created', { name: line.name }, line);
}

function sameStationSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every(id => set.has(id));
}

/**
 * A real line becomes a player route only when every one of its stations is
 * owned. The route order comes from the real line data, not from manual
 * station picking, so a complete line always produces a usable route.
 */
export function createRealLine(state: GameState, city: CityData, cs: CityState, realLineId: string): ActionResult {
  const real = city.lines.find(l => l.id === realLineId);
  if (!real) return fail('error.invalidAction');
  if (cs.lines.some(l => l.realLineId === realLineId)) return fail('error.lineExists');
  const progress = realLineProgress(city, cs, real);
  if (progress.order.length < 2) return fail('lines.noStationsData');
  if (progress.missingIds.length) return fail('lines.needStations', { count: progress.missingIds.length });
  if (cs.lines.some(l => sameStationSet(l.stationIds, progress.order))) return fail('error.lineExists');

  const name = state.settings.language === 'ru' ? real.nameRu : real.nameEn;
  const line: PlayerLine = {
    id: uid('line'),
    name: name || (state.settings.language === 'ru' ? `Линия ${cs.lines.length + 1}` : `Line ${cs.lines.length + 1}`),
    color: real.color || '#0E6B5B',
    stationIds: progress.order,
    trainIds: [],
    fare: 1,
    active: true,
    created: Date.now(),
    realLineId,
  };
  cs.lines.push(line);
  if (state.tutorialStep === 1) { state.tutorialStep = 2; state.settings.tutorialCollapsed = false; }
  return ok('lines.created', { name: line.name }, line);
}

/** Buy every still-missing station on a real line in one action. */
export function buyRealLineStations(state: GameState, city: CityData, cs: CityState, realLineId: string): ActionResult {
  const real = city.lines.find(l => l.id === realLineId);
  if (!real) return fail('error.invalidAction');
  const progress = realLineProgress(city, cs, real);
  if (!progress.missingIds.length) return fail('lines.allOwned');
  const total = realLineMissingCost(state, city, cs, real);
  if (state.money < total) return fail('common.notEnoughMoney');

  const byId = new Map(city.stations.map(s => [s.id, s]));
  let bought = 0;
  for (const id of progress.missingIds) {
    const station = byId.get(id);
    if (!station) continue;
    const status = stationStatus(networkContext(city, cs), station);
    const price = stationPurchaseCost(state, city, cs, station, status);
    if (state.money < price) break;
    state.money -= price;
    cs.owned[id] = { upgrades: {}, condition: 100, boughtAt: Date.now() };
    state.log.push({ t: Date.now(), key: 'log.buyStation', params: { name: station.nameRu } });
    bought++;
  }
  if (!bought) return fail('common.notEnoughMoney');
  if (state.tutorialStep === 0) { state.tutorialStep = 1; state.settings.tutorialCollapsed = false; }
  return ok('lines.boughtMissing', { count: bought });
}

/**
 * Finish and open every real line the player can currently afford. Complete
 * lines are opened first, then the cheapest unfinished lines are bought one by
 * one. This is the city-wide "collect everything" action; it never spends more
 * than the wallet and never invents stations.
 */
export function collectAllRealLines(state: GameState, city: CityData, cs: CityState): ActionResult {
  const rows = city.lines.map(line => {
    const progress = realLineProgress(city, cs, line);
    const created = cs.lines.some(l => l.realLineId === line.id || sameStationSet(l.stationIds, progress.order));
    return { line, order: progress.order, created, cost: progress.missingIds.length ? realLineMissingCost(state, city, cs, line) : 0 };
  }).filter(r => r.order.length >= 2 && !r.created)
    .sort((a, b) => a.cost - b.cost || a.order.length - b.order.length);

  let bought = 0;
  let created = 0;
  for (const row of rows) {
    const progress = realLineProgress(city, cs, row.line);
    if (!progress.missingIds.length) {
      const res = createRealLine(state, city, cs, row.line.id);
      if (res.ok) created++;
      continue;
    }
    const cost = realLineMissingCost(state, city, cs, row.line);
    if (state.money < cost) continue;
    const res = buyRealLineStations(state, city, cs, row.line.id);
    if (!res.ok) continue;
    bought += Number(res.params?.count || 0);
    const after = createRealLine(state, city, cs, row.line.id);
    if (after.ok) created++;
  }

  if (!bought && !created) return fail('lines.nothingToCollect');
  return ok('lines.collectedAll', { bought, created });
}

export function deleteLine(cs: CityState, lineId: string): ActionResult {
  const line = cs.lines.find(l => l.id === lineId);
  if (!line) return fail('error.invalidAction');
  for (const t of cs.trains) if (t.lineId === lineId) t.lineId = null;
  cs.lines = cs.lines.filter(l => l.id !== lineId);
  return ok('lines.deleted');
}

export function toggleLine(cs: CityState, lineId: string): ActionResult {
  const line = cs.lines.find(l => l.id === lineId);
  if (!line) return fail('error.invalidAction');
  line.active = !line.active;
  return ok(line.active ? 'lines.start' : 'lines.stop');
}

export function setFare(state: GameState, cs: CityState, fare: number): ActionResult {
  cs.fare = Math.max(0.5, Math.min(2, Math.round(fare * 10) / 10));
  return ok('common.saved');
}

export function buyTrain(state: GameState, city: CityData, cs: CityState, modelId: string): ActionResult {
  const model = TRAIN_MAP.get(modelId);
  if (!model) return fail('error.invalidAction');
  if (model.unlock && !(state.research[model.unlock] > 0)) return fail('trains.needResearch');
  const cost = Math.round(model.cost * (0.75 + city.costIndex * 0.25));
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  cs.trains.push({ id: uid('train'), modelId, lineId: null, condition: 100 });
  if (state.tutorialStep === 2) { state.tutorialStep = 3; state.settings.tutorialCollapsed = false; }
  return ok('trains.bought');
}

export function assignTrain(state: GameState, cs: CityState, trainId: string, lineId: string | null): ActionResult {
  const train = cs.trains.find(t => t.id === trainId);
  if (!train) return fail('error.invalidAction');
  if (lineId) {
    const line = cs.lines.find(l => l.id === lineId);
    if (!line) return fail('error.invalidAction');
    if (train.lineId) {
      const old = cs.lines.find(l => l.id === train.lineId);
      if (old) old.trainIds = old.trainIds.filter(id => id !== trainId);
    }
    train.lineId = lineId;
    if (!line.trainIds.includes(trainId)) line.trainIds.push(trainId);
    if (state.tutorialStep === 3) { state.tutorialStep = 4; state.settings.tutorialCollapsed = false; }
    return ok('trains.assigned');
  }
  if (train.lineId) {
    const old = cs.lines.find(l => l.id === train.lineId);
    if (old) old.trainIds = old.trainIds.filter(id => id !== trainId);
  }
  train.lineId = null;
  return ok('trains.unassignedDone');
}

export function buyUpgrade(state: GameState, city: CityData, cs: CityState, stationId: string, upgradeId: string): ActionResult {
  const st = cs.owned[stationId];
  const def = UPGRADE_MAP.get(upgradeId);
  if (!st || !def) return fail('error.invalidAction');
  const lvl = st.upgrades[upgradeId] || 0;
  if (lvl >= def.maxLevel) return fail('stations.maxLevel');
  const gate = upgradeGate(def, lvl, state.research);
  if (gate) return fail('stations.gate');
  const cost = upgradeCost(def, lvl, city.costIndex);
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  st.upgrades[upgradeId] = lvl + 1;
  if (state.tutorialStep === 4) { state.tutorialStep = 5; state.settings.tutorialCollapsed = false; }
  return ok('toast.upgraded');
}

export function repairStation(state: GameState, city: CityData, cs: CityState, station: StationData): ActionResult {
  const st = cs.owned[station.id];
  if (!st) return fail('error.invalidAction');
  const cost = Math.round(station.price * (100 - st.condition) / 100 * 0.45 * city.costIndex);
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  st.condition = 100;
  return ok('stations.repaired');
}

export function repairTrain(state: GameState, city: CityData, cs: CityState, trainId: string): ActionResult {
  const t = cs.trains.find(x => x.id === trainId);
  if (!t) return fail('error.invalidAction');
  const model = TRAIN_MAP.get(t.modelId);
  if (!model) return fail('error.invalidAction');
  const cost = Math.round(model.cost * (100 - t.condition) / 100 * 0.22);
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  t.condition = 100;
  return ok('trains.repaired');
}

export function buyResearch(state: GameState, defId: string): ActionResult {
  const def = RESEARCH_MAP.get(defId);
  if (!def) return fail('error.invalidAction');
  const lvl = state.research[defId] || 0;
  if (lvl >= def.maxLevel) return fail('research.maxLevel');
  const cost = researchCost(def, lvl);
  if (state.researchPoints < cost) return fail('research.needPoints');
  state.researchPoints -= cost;
  state.research[defId] = lvl + 1;
  if (state.tutorialStep === 4) { state.tutorialStep = 5; state.settings.tutorialCollapsed = false; }
  return ok('research.bought', { name: def.name.ru });
}

export function upgradeInfrastructure(state: GameState, city: CityData, cs: CityState, id: string): ActionResult {
  const def = INFRA_MAP.get(id);
  if (!def) return fail('error.invalidAction');
  const lvl = cs.infrastructure[id] || 0;
  if (lvl >= def.maxLevel) return fail('infra.maxLevel');
  const cost = infraCost(def, lvl, city.costIndex);
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  cs.infrastructure[id] = lvl + 1;
  return ok('infra.bought');
}

export function buyAttraction(state: GameState, city: CityData, cs: CityState, id: string): ActionResult {
  const attr = city.attractions.find(a => a.id === id);
  if (!attr) return fail('error.invalidAction');
  if (cs.attractions[id]) return fail('error.invalidAction');
  const cost = Math.round(attr.price * (0.8 + city.costIndex * 0.2));
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  cs.attractions[id] = { level: 1, boughtAt: Date.now() };
  return ok('attractions.bought');
}

export function upgradeAttraction(state: GameState, city: CityData, cs: CityState, id: string): ActionResult {
  const attr = city.attractions.find(a => a.id === id);
  const st = cs.attractions[id];
  if (!attr || !st) return fail('error.invalidAction');
  if (st.level >= 10) return fail('common.max');
  const cost = Math.round(attr.price * (0.55 + st.level * 0.35));
  if (state.money < cost) return fail('common.notEnoughMoney');
  state.money -= cost;
  st.level++;
  return ok('attractions.upgraded');
}

export function unlockCity(state: GameState, city: CityData): ActionResult {
  const cs = ensureCityState(state, city.id);
  if (cs.unlocked) {
    state.currentCity = city.id;
    return ok('empire.switch');
  }
  const cost = Math.round(180000 * Math.pow(Math.max(city.population, 250000) / 1e6, 0.75) * city.costIndex);
  if (state.money < cost) return fail('empire.noMoney');
  state.money -= cost;
  cs.unlocked = true;
  cs.foundedAt = Date.now();
  const edge = bestStartPair(city);
  if (edge) {
    for (const id of edge) cs.owned[id] = { upgrades: {}, condition: 100, boughtAt: Date.now() };
  }
  state.currentCity = city.id;
  return ok('empire.unlocked', { name: city.nameRu }, { pair: edge });
}

export function bestStartPair(city: CityData): [string, string] | null {
  const byId = new Map(city.stations.map(s => [s.id, s]));
  let best: { pair: [string, string]; score: number } | null = null;
  for (const s of city.stations) {
    if (s.lat == null) continue;
    for (const c of s.connections) {
      const o = byId.get(c);
      if (!o || o.lat == null || s.id > o.id) continue;
      const score = s.demand + o.demand + (s.lines.length > 1 ? 300 : 0) + (o.lines.length > 1 ? 300 : 0);
      if (!best || score > best.score) best = { pair: [s.id, o.id], score };
    }
  }
  return best?.pair || null;
}

export function resolveEvent(state: GameState, cs: CityState, eventId: string, choiceId: string): ActionResult {
  const ev = cs.events.find(e => e.id === eventId);
  if (!ev || ev.resolved) return fail('events.expired');
  const def = EVENT_MAP.get(ev.type);
  if (!def) return fail('error.invalidAction');
  const choice = def.choices.find(c => c.id === choiceId);
  if (!choice) return fail('error.invalidAction');
  applyEventChoice(state, cs, def, choice);
  ev.resolved = true;
  ev.chosen = choiceId;
  cs.events = cs.events.filter(e => e.id !== eventId);
  return ok('events.resolved');
}

export { EVENTS };
