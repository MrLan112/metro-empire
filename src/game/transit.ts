import type { CityState, PlayerLine } from '../core/types';
import type { CityMetrics } from './economy';

/**
 * One real second is not one game second, but the transit animation is a real
 * clock: a train reaches the next station every TRANSIT_ARRIVAL_MS. The same
 * clock drives both the animation and the payout, so money appears exactly when
 * a train arrives instead of dripping in on every ticker frame.
 */
export const TRANSIT_ARRIVAL_MS = 5000;

export interface TrainTransit {
  offsetMs: number;
  cycleMs: number;
  oneWayMs: number;
  stations: number;
}

function anchor(line: PlayerLine, cs: CityState): number {
  return line.created || cs.foundedAt || 0;
}

/**
 * Trains on one line are evenly spaced across the full there-and-back cycle.
 * The arrival rate stays the same no matter how the trains are offset.
 */
export function lineTransit(line: PlayerLine, stationCount: number, trainCount: number, cs: CityState): TrainTransit[] {
  const stations = Math.max(2, stationCount);
  const trains = Math.max(1, trainCount);
  const oneWayMs = (stations - 1) * TRANSIT_ARRIVAL_MS;
  const cycleMs = oneWayMs * 2;
  const start = anchor(line, cs);
  const out: TrainTransit[] = [];
  for (let i = 0; i < trains; i++) {
    out.push({
      offsetMs: (start + (i * cycleMs) / trains) % cycleMs,
      cycleMs,
      oneWayMs,
      stations,
    });
  }
  return out;
}

export function phaseAt(transit: TrainTransit, nowMs: number): number {
  const raw = (nowMs - transit.offsetMs) % transit.cycleMs;
  return raw < 0 ? raw + transit.cycleMs : raw;
}

/** Number of station arrivals for one line between two real timestamps. */
export function lineArrivals(line: PlayerLine, stationCount: number, trainCount: number, cs: CityState, fromMs: number, toMs: number): number {
  if (toMs <= fromMs || trainCount <= 0 || stationCount < 2) return 0;
  let total = 0;
  for (const transit of lineTransit(line, stationCount, trainCount, cs)) {
    total += Math.floor((toMs - transit.offsetMs) / TRANSIT_ARRIVAL_MS)
      - Math.floor((fromMs - transit.offsetMs) / TRANSIT_ARRIVAL_MS);
  }
  return Math.max(0, total);
}

/**
 * Only line ticket revenue is paid on arrival. Walk-in station revenue,
 * commercial income and tourism stay continuous, so the hourly profit shown in
 * the UI remains the same while the wallet receives line money in train-sized
 * chunks.
 */
export function transitPayout(
  cs: CityState,
  metrics: CityMetrics,
  fromMs: number,
  toMs: number,
): { amount: number; arrivals: number } {
  let amount = 0;
  let arrivals = 0;
  for (const lm of metrics.lineMetrics) {
    if (!lm.active || lm.trains < 1 || lm.stations < 2 || lm.revenue <= 0) continue;
    const line = cs.lines.find(l => l.id === lm.id);
    if (!line) continue;
    const trains = Math.max(1, lm.trains);
    const count = lineArrivals(line, lm.stations, trains, cs, fromMs, toMs);
    if (!count) continue;
    const arrivalsPerHour = (3_600_000 / TRANSIT_ARRIVAL_MS) * trains;
    amount += (lm.revenue / arrivalsPerHour) * count;
    arrivals += count;
  }
  return { amount, arrivals };
}
