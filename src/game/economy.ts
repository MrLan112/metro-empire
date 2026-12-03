import type { CityData, CityState, GameState, LineData, StationData } from '../core/types';
import { stationBonuses } from './upgrades';
import { researchBonuses, type ResearchBonuses } from './research';
import { infraBonuses } from './infrastructure';
import { TRAIN_MAP } from './trains';
import { CONNECTION_FEE, missingPurchaseOrder, networkContext, realLineProgress, stationStatus, type StationStatus } from './network';

/**
 * The economy runs on a compressed clock: one real second advances ECONOMY_SPEED
 * game seconds, so money moves at a playable pace while passenger flows stay tied
 * to the real station data. Every money value (revenue, expenses, profit) is
 * multiplied once at the end of computeCity, which keeps margins, payback periods
 * and upgrade ROI exactly as designed.
 * RESEARCH_SPEED is deliberately lower: the research tree is a long-term goal,
 * not something to max out in one sitting.
 */
export const ECONOMY_SPEED = 180;
export const RESEARCH_SPEED = 12;

export interface StationMetric {
  id: string;
  demand: number;
  capacity: number;
  served: number;
  revenue: number;
  expense: number;
  satisfaction: number;
  onLine: boolean;
}

export interface LineMetric {
  id: string;
  name: string;
  color: string;
  stations: number;
  trains: number;
  demand: number;
  capacity: number;
  served: number;
  revenue: number;
  satisfaction: number;
  active: boolean;
}

export interface CityMetrics {
  ownedStations: number;
  totalStations: number;
  lines: number;
  trains: number;
  demand: number;
  served: number;
  capacity: number;
  passengers: number;
  tourists: number;
  ticketRevenue: number;
  commercialRevenue: number;
  attractionRevenue: number;
  totalRevenue: number;
  stationExpenses: number;
  trainExpenses: number;
  infraExpenses: number;
  attractionExpenses: number;
  totalExpenses: number;
  profit: number;
  satisfaction: number;
  reputation: number;
  efficiency: number;
  coverage: number;
  researchGain: number;
  stationMetrics: Map<string, StationMetric>;
  lineMetrics: LineMetric[];
}

export function timeFactor(date = new Date()): number {
  const h = date.getHours();
  const wd = date.getDay();
  let f = 1;
  if (h >= 7 && h < 10) f = 1.32;
  else if (h >= 17 && h < 20) f = 1.3;
  else if (h >= 10 && h < 17) f = 1.05;
  else if (h >= 20 && h < 23) f = 0.92;
  else f = 0.58;
  if (wd === 0 || wd === 6) f *= 0.9;
  return f;
}

export function computeCity(
  city: CityData,
  cs: CityState,
  research: Record<string, number>,
  date = new Date(),
  includeTime = true,
): CityMetrics {
  const rb: ResearchBonuses = researchBonuses(research);
  const ib = infraBonuses(cs.infrastructure);
  const stationMap = new Map(city.stations.map(s => [s.id, s]));
  const tFactor = includeTime ? timeFactor(date) : 1;
  const eventDemand = cs.modifiers.until > Date.now() ? cs.modifiers.demand : 1;
  const fare = cs.fare;

  const stationMetrics = new Map<string, StationMetric>();
  const servedByStation = new Map<string, number>();
  const lineMetrics: LineMetric[] = [];

  const ownedStations = city.stations.filter(s => cs.owned[s.id]);
  const attractionByStation = new Map<string, number>();
  let attractionRevenue = 0;
  let attractionExpenses = 0;
  for (const a of city.attractions) {
    const st = cs.attractions[a.id];
    if (!st) continue;
    const lvl = st.level;
    attractionRevenue += (80 + a.baseRating * 125) * lvl * (1 + rb.attractionRevenue);
    attractionExpenses += a.maintenance * (1 + (lvl - 1) * 0.25);
    if (a.nearestStation) {
      const boost = 30 * lvl * Math.log2(2 + a.sitelinks);
      attractionByStation.set(a.nearestStation, (attractionByStation.get(a.nearestStation) || 0) + boost);
    }
  }

  // base station metrics
  const baseDemand = new Map<string, number>();
  for (const s of ownedStations) {
    const st = cs.owned[s.id];
    const b = stationBonuses(st.upgrades);
    const attr = attractionByStation.get(s.id) || 0;
    let d = (s.demand + attr) * b.demand * (1 + rb.demand) * tFactor * eventDemand;
    d *= 1.3 - 0.3 * fare;
    baseDemand.set(s.id, Math.max(20, d));
    stationMetrics.set(s.id, {
      id: s.id, demand: d, capacity: 0, served: 0, revenue: 0, expense: 0,
      satisfaction: 60, onLine: false,
    });
  }

  const onLine = new Set<string>();
  for (const line of cs.lines) {
    const valid = line.stationIds.filter(id => cs.owned[id] && stationMap.has(id));
    if (valid.length < 2 || !line.active) {
      lineMetrics.push({
        id: line.id, name: line.name, color: line.color, stations: valid.length,
        trains: line.trainIds.length, demand: 0, capacity: 0, served: 0, revenue: 0,
        satisfaction: 0, active: false,
      });
      continue;
    }
    const trains = line.trainIds.map(id => cs.trains.find(t => t.id === id)).filter(Boolean);
    let capacity = 0;
    let comfortSum = 0;
    for (const t of trains) {
      const model = TRAIN_MAP.get(t!.modelId);
      if (!model) continue;
      const cond = 0.65 + 0.35 * (t!.condition / 100);
      capacity += model.capacity * 1.15 * (model.speed / 100) * cond
        * (1 + rb.frequency + (ib.frequency - 1) + (ib.speed - 1) * 0.5)
        * ib.capacity * (1 + rb.capacity);
      comfortSum += model.comfort;
    }
    const demand = valid.reduce((n, id) => n + (baseDemand.get(id) || 0), 0);
    const served = Math.min(demand, capacity);
    const ratio = demand > 0 ? served / demand : 0;
    const comfort = trains.length ? comfortSum / trains.length : 0;
    const sat = Math.min(100, 45 + comfort * 3.2 + rb.satisfaction + ib.satisfaction + (1 - Math.abs(1 - ratio)) * 10 - Math.max(0, fare - 1) * 12);
    const revenue = served * fare * (1 + rb.ticket) * 1.5;
    for (const id of valid) {
      const m = stationMetrics.get(id)!;
      const share = (baseDemand.get(id) || 0) / Math.max(1, demand);
      m.onLine = true;
      m.served += served * share;
      m.capacity += capacity * share;
      m.revenue += revenue * share;
      m.satisfaction = sat;
      onLine.add(id);
    }
    lineMetrics.push({
      id: line.id, name: line.name, color: line.color, stations: valid.length,
      trains: trains.length, demand, capacity, served, revenue, satisfaction: sat, active: true,
    });
  }

  let demand = 0, served = 0, capacity = 0, ticketRevenue = 0, commercialRevenue = 0;
  let stationExpenses = 0, trainExpenses = 0;
  let satisfactionSum = 0, satisfactionWeight = 0;
  for (const s of ownedStations) {
    const st = cs.owned[s.id];
    const m = stationMetrics.get(s.id)!;
    const b = stationBonuses(st.upgrades);
    const upgradeLevels = Object.values(st.upgrades).reduce((a, v) => a + v, 0);
    if (!onLine.has(s.id)) {
      // walk-in traffic only, no line service
      const walk = Math.min(m.demand * 0.14, 280);
      m.served = walk;
      m.capacity = 320;
      m.revenue = walk * fare * 0.55;
      m.satisfaction = 40;
    }
    demand += m.demand;
    served += m.served;
    capacity += m.capacity;
    ticketRevenue += m.revenue;
    const commercial = (24 + s.demand * 0.04 + upgradeLevels * 5) * b.revenue * (1 + rb.commercial) * 0.85;
    commercialRevenue += commercial;
    m.expense = (30 + s.demand * 0.0095 + upgradeLevels * 5.2) * city.costIndex * b.expense * (1 - rb.expense) * (cs.modifiers.until > Date.now() ? cs.modifiers.cost : 1);
    stationExpenses += m.expense;
    satisfactionSum += m.satisfaction * Math.max(1, m.served);
    satisfactionWeight += Math.max(1, m.served);
  }
  for (const t of cs.trains) {
    const model = TRAIN_MAP.get(t.modelId);
    if (!model) continue;
    trainExpenses += model.maintenance * (t.lineId ? 1 : 0.35) * city.costIndex * (1 - rb.expense) * (0.6 + 0.4 * t.condition / 100);
  }
  let infraExpenses = 0;
  for (const [id, lvl] of Object.entries(cs.infrastructure)) {
    if (lvl > 0) infraExpenses += lvl * 24 * city.costIndex;
  }
  infraExpenses *= ib.expense * (1 - rb.expense);

  const totalRevenue = (ticketRevenue + commercialRevenue + attractionRevenue) * (cs.modifiers.until > Date.now() ? cs.modifiers.revenue : 1);
  const totalExpenses = stationExpenses + trainExpenses + infraExpenses + attractionExpenses;
  const satisfaction = satisfactionWeight ? Math.max(0, Math.min(100, satisfactionSum / satisfactionWeight)) : 0;
  const reputation = Math.max(0, Math.min(100, 32 + satisfaction * 0.45 + Object.keys(cs.attractions).length * 2.5 + rb.reputation * 2));
  const researchGain = (10 + served / 8 + ownedStations.length * 2) * (1 + rb.researchGain);

  // Apply the economy clock once, at the boundary: the per-hour money values
  // shown in the UI are exactly what the ticker adds to the wallet.
  const S = ECONOMY_SPEED;
  for (const m of stationMetrics.values()) {
    m.revenue *= S;
    m.expense *= S;
  }
  for (const lm of lineMetrics) {
    lm.revenue *= S;
  }

  return {
    ownedStations: ownedStations.length,
    totalStations: city.stations.length,
    lines: cs.lines.filter(l => l.active && l.stationIds.length >= 2).length,
    trains: cs.trains.length,
    demand, served, capacity,
    passengers: served,
    tourists: attractionRevenue > 0 ? served * 0.08 : 0,
    ticketRevenue: ticketRevenue * S,
    commercialRevenue: commercialRevenue * S,
    attractionRevenue: attractionRevenue * S,
    totalRevenue: totalRevenue * S,
    stationExpenses: stationExpenses * S,
    trainExpenses: trainExpenses * S,
    infraExpenses: infraExpenses * S,
    attractionExpenses: attractionExpenses * S,
    totalExpenses: totalExpenses * S,
    profit: (totalRevenue - totalExpenses) * S,
    satisfaction, reputation,
    efficiency: demand > 0 ? Math.min(100, (served / demand) * 100) : 0,
    coverage: city.stations.length ? (ownedStations.length / city.stations.length) * 100 : 0,
    researchGain: researchGain * RESEARCH_SPEED,
    stationMetrics,
    lineMetrics,
  };
}

export function empireTotals(state: GameState, cities: Map<string, CityData>): {
  stations: number; lines: number; trains: number; cities: number; attractions: number;
  researchLevels: number; revenue: number; passengers: number; money: number;
} {
  let stations = 0, lines = 0, trains = 0, citiesN = 0, attractions = 0;
  for (const [id, cs] of Object.entries(state.cities)) {
    if (!cs.unlocked) continue;
    citiesN++;
    stations += Object.keys(cs.owned).length;
    lines += cs.lines.length;
    trains += cs.trains.length;
    attractions += Object.keys(cs.attractions).length;
  }
  const researchLevels = Object.values(state.research).reduce((a, b) => a + b, 0);
  return {
    stations, lines, trains, cities: citiesN, attractions, researchLevels,
    revenue: state.global.revenue, passengers: state.global.passengers, money: state.money,
  };
}

export function stationPurchasePrice(city: CityData, cs: CityState, station: StationData): number {
  const owned = Object.keys(cs.owned).length;
  return Math.round(station.price * (1 + owned / 70));
}

/**
 * Locked stations can still be bought: the extra connection fee pays for a new
 * tunnel into the network, so a city with incomplete real-link data never
 * becomes a dead end.
 */
export function stationPrice(city: CityData, cs: CityState, station: StationData, status?: StationStatus): number {
  const st = status || stationStatus(networkContext(city, cs), station);
  const base = stationPurchasePrice(city, cs, station);
  return st === 'locked' ? Math.round(base * (1 + CONNECTION_FEE)) : base;
}

export function stationPurchaseCost(state: GameState, city: CityData, cs: CityState, station: StationData, status?: StationStatus): number {
  const rb = researchBonuses(state.research);
  return Math.round(stationPrice(city, cs, station, status) * (1 - rb.buildCost));
}

/**
 * Exact cost of finishing a real line. It simulates the purchases in order:
 * buying the first station on an untouched line makes the rest of that line
 * available, so only the first one carries the connection surcharge.
 */
export function realLineMissingCost(state: GameState, city: CityData, cs: CityState, line: LineData): number {
  const progress = realLineProgress(city, cs, line);
  if (!progress.missingIds.length) return 0;
  const byId = new Map(city.stations.map(s => [s.id, s]));
  const owned = new Set(Object.keys(cs.owned));
  const rb = researchBonuses(state.research);
  let ownedCount = owned.size;
  let lineOwned = progress.ownedIds.length > 0;
  let total = 0;

  const playerLine = cs.lines.find(l => l.realLineId === line.id);
  for (const id of missingPurchaseOrder(city, cs, line, playerLine?.stationIds || [])) {
    const station = byId.get(id);
    if (!station) continue;
    const connected = station.connections.some(cid => owned.has(cid)) || (station.transfers || []).some(cid => owned.has(cid));
    const status: StationStatus = lineOwned || connected ? 'available' : 'locked';
    const base = Math.round(station.price * (1 + ownedCount / 70));
    const price = status === 'locked' ? Math.round(base * (1 + CONNECTION_FEE)) : base;
    total += Math.round(price * (1 - rb.buildCost));
    owned.add(id);
    ownedCount++;
    lineOwned = true;
  }
  return total;
}

/** Price of the next station that would actually extend the owned part. */
export function realLineNextStation(
  state: GameState, city: CityData, cs: CityState, line: LineData,
): { id: string; cost: number } | null {
  const playerLine = cs.lines.find(l => l.realLineId === line.id);
  const nextId = missingPurchaseOrder(city, cs, line, playerLine?.stationIds || [])[0];
  if (!nextId) return null;
  const station = city.stations.find(s => s.id === nextId);
  if (!station) return null;
  const status = stationStatus(networkContext(city, cs), station);
  return { id: nextId, cost: stationPurchaseCost(state, city, cs, station, status) };
}

export function availableStations(city: CityData, cs: CityState): StationData[] {
  const ctx = networkContext(city, cs);
  return city.stations
    .filter(s => stationStatus(ctx, s) === 'available')
    .sort((a, b) => b.demand - a.demand);
}
