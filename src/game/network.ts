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
 * neighbour so the drawn line does not jump across the city. Duplicate records
 * of the same physical station (same name on one line) are collapsed: they
 * would otherwise make a route visit one station twice and let the player buy
 * a station they already own.
 */
export function realLineOrder(city: CityData, line: LineData, owned?: Set<string>): string[] {
  const byId = new Map(city.stations.map(s => [s.id, s]));
  const ids = [...new Set(line.stationIds)].filter(id => byId.has(id));
  if (ids.length < 2) return ids;

  const valid = new Set(ids);
  const segments = (line.segments || [])
    .map(seg => [...new Set(seg)].filter(id => valid.has(id)))
    .filter(seg => seg.length >= 2)
    .sort((a, b) => b.length - a.length);

  const order: string[] = segments.length ? [...segments[0]] : [ids[0]];

  const stationKey = (id: string): string => {
    const st = byId.get(id)!;
    const name = st.nameRu || st.nameEn || id;
    return name.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s*\([^)]*\)\s*$/, '');
  };

  // Same name alone is not enough: some lines have genuinely different
  // stations that share a street name (Chicago's Blue Line has two "Western"
  // stops). Duplicate records of one physical station sit within a few hundred
  // metres, so cluster by name and proximity before collapsing them.
  const DUP_RADIUS_KM = 0.6;
  const nameGroups = new Map<string, string[]>();
  for (const id of ids) {
    const key = stationKey(id);
    const list = nameGroups.get(key) || [];
    list.push(id);
    nameGroups.set(key, list);
  }
  const dupKey = new Map<string, string>();
  for (const [name, list] of nameGroups) {
    const clusters: string[][] = [];
    for (const id of list) {
      const st = byId.get(id)!;
      let cluster = clusters.find(group => distance(byId.get(group[0])!, st) <= DUP_RADIUS_KM);
      if (!cluster) { cluster = []; clusters.push(cluster); }
      cluster.push(id);
    }
    clusters.forEach((cluster, index) => {
      for (const id of cluster) dupKey.set(id, `${name}#${index}`);
    });
  }

  // Duplicate records of the same physical station must not enter the route a
  // second time: their position would be meaningless and the player would be
  // asked to buy a station they already own.
  const routedKeys = new Set(order.map(id => dupKey.get(id)!));
  const remaining = ids.filter(id => !order.includes(id) && !routedKeys.has(dupKey.get(id)!));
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

  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const key = dupKey.get(id)!;
    const list = groups.get(key) || [];
    list.push(id);
    groups.set(key, list);
  }
  const representative = new Map<string, string>();
  for (const [key, list] of groups) {
    const ownedMember = owned ? list.find(id => owned.has(id)) : undefined;
    representative.set(key, ownedMember || list.find(id => order.includes(id)) || list[0]);
  }
  const used = new Set<string>();
  const result: string[] = [];
  for (const id of order) {
    const key = dupKey.get(id)!;
    if (used.has(key)) continue;
    used.add(key);
    result.push(representative.get(key)!);
  }
  return result;
}

export interface RealLineProgress {
  line: LineData;
  order: string[];
  ownedIds: string[];
  missingIds: string[];
}

export function realLineProgress(city: CityData, cs: CityState, line: LineData): RealLineProgress {
  const order = realLineOrder(city, line, new Set(Object.keys(cs.owned)));
  const ownedIds = order.filter(id => !!cs.owned[id]);
  const missingIds = order.filter(id => !cs.owned[id]);
  return { line, order, ownedIds, missingIds };
}

/**
 * Owned stations that touch each other along the real route. A player can open
 * a line from such a run even before every station on the real line is bought,
 * so the network grows in usable pieces instead of one huge purchase.
 */
export function realOwnedRuns(city: CityData, cs: CityState, line: LineData): string[][] {
  const runs: string[][] = [];
  let current: string[] = [];
  for (const id of realLineOrder(city, line, new Set(Object.keys(cs.owned)))) {
    if (cs.owned[id]) {
      current.push(id);
    } else if (current.length) {
      runs.push(current);
      current = [];
    }
  }
  if (current.length) runs.push(current);
  return runs;
}

/**
 * Pick the run to show as the player's line. With no preference the longest
 * run wins; when the line is already open only runs that still share stations
 * with it are considered, so buying a separate island never teleports the
 * existing route to another part of the city.
 */
export function pickOwnedRun(runs: string[][], prefer: string[] = []): string[] | null {
  const preferred = new Set(prefer);
  let best: string[] | null = null;
  let bestScore = -1;
  for (const run of runs) {
    if (run.length < 2) continue;
    const overlap = run.filter(id => preferred.has(id)).length;
    if (preferred.size && overlap === 0) continue;
    const score = overlap * 1000 + run.length;
    if (score > bestScore) {
      bestScore = score;
      best = run;
    }
  }
  return best;
}

/**
 * Missing stations ordered from the already owned part outwards. This makes
 * partial purchases contiguous: each bought station extends the same segment
 * instead of opening a disconnected island elsewhere on the line.
 */
export function missingPurchaseOrder(city: CityData, cs: CityState, line: LineData, anchor: string[] = []): string[] {
  const order = realLineOrder(city, line, new Set(Object.keys(cs.owned)));
  const owned = new Set(Object.keys(cs.owned));
  const missing = order.filter(id => !owned.has(id));
  if (!missing.length) return [];
  const anchorSet = new Set(anchor.filter(id => owned.has(id)));
  const anchorPoints = anchorSet.size ? anchorSet : owned;
  const ownedIndexes = order
    .map((id, index) => anchorPoints.has(id) ? index : -1)
    .filter(index => index >= 0);
  if (!ownedIndexes.length) return missing;

  const picked = new Set<string>();
  const result: string[] = [];
  while (result.length < missing.length) {
    let bestIndex = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let i = 0; i < order.length; i++) {
      const id = order[i];
      if (owned.has(id) || picked.has(id)) continue;
      const distanceToOwned = Math.min(...ownedIndexes.map(index => Math.abs(i - index)));
      if (distanceToOwned < bestDistance) {
        bestDistance = distanceToOwned;
        bestIndex = i;
      }
    }
    if (bestIndex < 0) break;
    const id = order[bestIndex];
    picked.add(id);
    result.push(id);
  }
  return result;
}
