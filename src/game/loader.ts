import type { CityData, CityIndex, CityIndexEntry } from '../core/types';

const DATA_BASE = new URL('data/', document.baseURI).href;
let indexPromise: Promise<CityIndex> | null = null;
const cityCache = new Map<string, CityData>();

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return await res.json() as T;
}

export function loadIndex(): Promise<CityIndex> {
  if (!indexPromise) indexPromise = fetchJson<CityIndex>(`${DATA_BASE}index.json`);
  return indexPromise;
}

export async function loadCity(id: string): Promise<CityData> {
  const cached = cityCache.get(id);
  if (cached) return cached;
  const city = await fetchJson<CityData>(`${DATA_BASE}cities/${id}.json`);
  cityCache.set(id, city);
  return city;
}

export function getCachedCity(id: string): CityData | undefined {
  return cityCache.get(id);
}

export async function loadCities(ids: string[]): Promise<Map<string, CityData>> {
  const out = new Map<string, CityData>();
  await Promise.all(ids.map(async id => {
    try { out.set(id, await loadCity(id)); } catch (e) { console.error('city load failed', id, e); }
  }));
  return out;
}

export function cityIndexEntry(index: CityIndex, id: string): CityIndexEntry | undefined {
  return index.cities.find(c => c.id === id);
}
