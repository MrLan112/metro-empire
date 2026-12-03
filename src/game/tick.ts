import type { CityData, CityState, GameState, OfflineReport } from '../core/types';
import { computeCity, type CityMetrics } from './economy';
import { achievementContext, ACHIEVEMENTS } from './achievements';
import { EVENTS, type EventDef } from './events';
import { transitPayout } from './transit';
import { uid } from '../core/format';

export interface TickResult {
  metrics: CityMetrics;
  achievements: string[];
  newEvent: EventDef | null;
}

let lastAchievementCheck = 0;

export function simulateTick(
  state: GameState,
  city: CityData,
  cs: CityState,
  dtSeconds: number,
  now = Date.now(),
): TickResult {
  const metrics = computeCity(city, cs, state.research, new Date(now));
  const hours = dtSeconds / 3600;
  const income = metrics.totalRevenue * hours;
  const expenses = metrics.totalExpenses * hours;
  // Line ticket revenue is paid when a train reaches a station. Everything
  // else stays continuous, so the hourly rate is unchanged while the wallet
  // moves in visible train-sized chunks. The active revenue modifier is applied
  // to the deferred part too, otherwise a temporary boost would be lost.
  const revenueModifier = cs.modifiers.until > now ? cs.modifiers.revenue : 1;
  const lineRevenue = metrics.lineMetrics.reduce((sum, line) => sum + line.revenue, 0) * revenueModifier;
  const transit = transitPayout(cs, metrics, now - dtSeconds * 1000, now);
  state.money += (metrics.totalRevenue - lineRevenue) * hours + transit.amount * revenueModifier - expenses;
  state.researchPoints += metrics.researchGain * hours;

  cs.stats.revenue = metrics.totalRevenue;
  cs.stats.expenses = metrics.totalExpenses;
  cs.stats.passengers = metrics.passengers;
  cs.stats.tourists = metrics.tourists;
  cs.stats.satisfaction = metrics.satisfaction;
  cs.stats.reputation = metrics.reputation;
  cs.stats.efficiency = metrics.efficiency;

  cs.totals.revenue += income;
  cs.totals.expenses += expenses;
  cs.totals.passengers += metrics.passengers * hours;
  cs.totals.tourists += metrics.tourists * hours;

  state.global.revenue += income;
  state.global.expenses += expenses;
  state.global.passengers += metrics.passengers * hours;
  state.global.playSeconds += dtSeconds;
  state.global.bestSatisfaction = Math.max(state.global.bestSatisfaction || 0, metrics.satisfaction);
  state.global.bestEfficiency = Math.max(state.global.bestEfficiency || 0, metrics.efficiency);

  // condition wear
  for (const [id, st] of Object.entries(cs.owned)) {
    if (st.condition > 0) st.condition = Math.max(0, st.condition - 0.00012 * dtSeconds);
  }
  for (const t of cs.trains) {
    if (t.condition > 0) t.condition = Math.max(0, t.condition - 0.00022 * dtSeconds);
  }

  // reset expired modifiers
  if (cs.modifiers.until && now > cs.modifiers.until) {
    cs.modifiers = { demand: 1, cost: 1, revenue: 1, satisfaction: 0, until: 0 };
  }

  // expire ignored events
  const expired = cs.events.filter(e => !e.resolved && now > e.expiresAt);
  if (expired.length) {
    for (const ev of expired) {
      cs.modifiers.demand *= 0.97;
      cs.modifiers.until = Math.max(cs.modifiers.until, now + 6 * 3600 * 1000);
    }
    cs.events = cs.events.filter(e => !expired.includes(e));
  }

  // new event
  let newEvent: EventDef | null = null;
  if (now - cs.lastEventAt > 5 * 60 * 1000 && cs.events.length < 2 && Math.random() < 0.42) {
    const def = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    cs.events.push({
      id: uid('ev'), type: def.id, cityId: city.id, titleKey: def.id,
      createdAt: now, expiresAt: now + 10 * 60 * 1000,
      choices: def.choices.map(c => c.id), resolved: false,
    });
    cs.lastEventAt = now;
    newEvent = def;
  }

  // history every minute
  const lastPoint = cs.history[cs.history.length - 1];
  if (!lastPoint || now - lastPoint.t >= 60_000) {
    cs.history.push({
      t: now, revenue: metrics.totalRevenue, expenses: metrics.totalExpenses,
      passengers: metrics.passengers, satisfaction: metrics.satisfaction, money: state.money,
    });
    if (cs.history.length > 1440) cs.history.shift();
    const gl = state.global.history[state.global.history.length - 1];
    if (!gl || now - gl.t >= 60_000) {
      state.global.history.push({
        t: now, revenue: metrics.totalRevenue, expenses: metrics.totalExpenses,
        passengers: metrics.passengers, satisfaction: metrics.satisfaction, money: state.money,
      });
      if (state.global.history.length > 1440) state.global.history.shift();
    }
  }

  // achievements
  const achievements: string[] = [];
  if (now - lastAchievementCheck > 10_000) {
    lastAchievementCheck = now;
    const ctx = achievementContext(state, new Map([[city.id, city]]));
    for (const a of ACHIEVEMENTS) {
      if (!state.achievements.includes(a.id) && a.check(ctx)) {
        state.achievements.push(a.id);
        achievements.push(a.id);
      }
    }
  }

  return { metrics, achievements, newEvent };
}

export function applyOffline(
  state: GameState,
  cities: Map<string, CityData>,
  now = Date.now(),
): OfflineReport | null {
  const away = Math.max(0, (now - state.lastSeen) / 1000);
  if (away < 60) {
    state.lastSeen = now;
    state.lastTick = now;
    return null;
  }
  const capped = away > 12 * 3600;
  const applied = Math.min(away, 12 * 3600);
  const hours = applied / 3600;
  let income = 0, expenses = 0, passengers = 0, research = 0;
  for (const [id, cs] of Object.entries(state.cities)) {
    if (!cs.unlocked) continue;
    const city = cities.get(id);
    if (!city) continue;
    const m = computeCity(city, cs, state.research, new Date(now), false);
    const inc = m.totalRevenue * hours * 0.55;
    const exp = m.totalExpenses * hours * 0.65;
    income += inc; expenses += exp; passengers += m.passengers * hours * 0.55;
    research += m.researchGain * hours * 0.45;
    cs.totals.revenue += inc; cs.totals.expenses += exp;
    cs.totals.passengers += m.passengers * hours * 0.42;
    state.global.revenue += inc; state.global.expenses += exp; state.global.passengers += m.passengers * hours * 0.42;
    state.global.bestSatisfaction = Math.max(state.global.bestSatisfaction || 0, m.satisfaction);
  }
  const net = income - expenses;
  state.money += net;
  state.researchPoints += research;
  state.lastSeen = now;
  state.lastTick = now;
  return {
    awaySeconds: away,
    appliedSeconds: applied,
    income, expenses, passengers, research, capped,
  };
}

export function cityMetrics(state: GameState, city: CityData, cs: CityState, now = Date.now()): CityMetrics {
  return computeCity(city, cs, state.research, new Date(now));
}
