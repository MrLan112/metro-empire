import type { CityData, CityState, LineData, StationData } from '../core/types';

export type StationStatus = 'owned' | 'available' | 'locked';

/** Extra charge for a station that has no real link to the owned network yet. */
export const CONNECTION_FEE = 0.6;

export interface NetworkContext {
  owned: Set<string>;
  linesByStation: Map<string, string[]>;
  ownedLines: Set<string>;
}

const contextCache = new WeakMap<CityState, { key: string; ctx: NetworkContext }>();

/**
 * Buying or connecting a station changes only the number of owned stations, so
 * the owned count is enough to keep this cache fresh without walking the graph
 * on every render.
 */
export function networkContext(city: CityData, cs: CityState): NetworkContext {
  const key = `${city.id}:${Object.keys(cs.owned).length}`;
  const hit = contextCache.get(cs);
  if (hit && hit.key === key) return hit.ctx;

  const owned = new Set(Object.keys(cs.owned));
  const linesByStation = new Map<string, string[]>();
  const ownedLines = new Set<string>();
  for (const line of city.lines) {
    let lineOwned = false;
    for (const id of line.stationIds) {
      const list = linesByStation.get(id);
      if (list) list.push(line.id);
      else linesByStation.set(id, [line.id]);
      if (owned.has(id)) lineOwned = true;
    }
    if (lineOwned) ownedLines.add(line.id);
  }

  const ctx: NetworkContext = { owned, linesByStation, ownedLines };
  contextCache.set(cs, { key, ctx });
  return ctx;
}

export function stationStatus(ctx: NetworkContext, station: StationData): StationStatus {
  if (ctx.owned.has(station.id)) return 'owned';
  if (station.connections.some(id => ctx.owned.has(id))) return 'available';
  if ((station.transfers || []).some(id => ctx.owned.has(id))) return 'available';
  const lines = ctx.linesByStation.get(station.id) || [];
  if (lines.some(id => ctx.ownedLines.has(id))) return 'available';
  return 'locked';
}

function distance(a: StationData, b: StationData): number {
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return Number.POSITIVE_INFINITY;
  const dy = (a.lat - b.lat) * 111;
  const dx = (a.lon - b.lon) * 111 * Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
  return Math.hypot(dx, dy);
}

/**
 * Data order (stationIds) is not always a route order. Use the longest real
 * segment when available, then attach the remaining stations by nearest
 * neighbour so the drawn line does not jump across the city.
 */
export function realLineOrder(city: CityData, line: LineData): string[] {
  const byId = new Map(city.stations.map(s => [s.id, s]));
  const ids = [...new Set(line.stationIds)].filter(id => byId.has(id));
  if (ids.length < 2) return ids;

  const valid = new Set(ids);
  const segments = (line.segments || [])
    .map(seg => [...new Set(seg)].filter(id => valid.has(id)))
    .filter(seg => seg.length >= 2)
    .sort((a, b) => b.length - a.length);

  const order: string[] = segments.length ? [...segments[0]] : [ids[0]];
  const remaining = ids.filter(id => !order.includes(id));
  while (remaining.length) {
    const last = byId.get(order[order.length - 1])!;
    const first = byId.get(order[0])!;
    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    let prepend = false;
    for (let i = 0; i < remaining.length; i++) {
      const st = byId.get(remaining[i])!;
      const dEnd = distance(last, st);
      if (dEnd < bestDist) { bestDist = dEnd; bestIdx = i; prepend = false; }
      const dStart = distance(first, st);
      if (dStart < bestDist) { bestDist = dStart; bestIdx = i; prepend = true; }
    }
    const id = remaining.splice(bestIdx, 1)[0];
    if (prepend) order.unshift(id);
    else order.push(id);
  }
  return order;
}

export interface RealLineProgress {
  line: LineData;
  order: string[];
  ownedIds: string[];
  missingIds: string[];
}

export function realLineProgress(city: CityData, cs: CityState, line: LineData): RealLineProgress {
  const order = realLineOrder(city, line);
  const ownedIds = order.filter(id => !!cs.owned[id]);
  const missingIds = order.filter(id => !cs.owned[id]);
  return { line, order, ownedIds, missingIds };
}
