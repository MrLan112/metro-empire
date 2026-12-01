import type { CityData } from '../core/types';

export interface Pt { x: number; y: number }

const cache = new Map<string, Map<string, Pt>>();

function mercator(lat: number, lon: number): Pt {
  const x = lon;
  const y = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (180 / Math.PI);
  return { x, y };
}

export function layoutCity(city: CityData, mode: 'schematic' | 'geo'): Map<string, Pt> {
  const key = `${city.id}:${mode}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const raw = new Map<string, Pt>();
  const pts: { id: string; lat: number; lon: number }[] = [];
  for (const s of city.stations) {
    if (s.lat == null || s.lon == null) continue;
    pts.push({ id: s.id, lat: s.lat, lon: s.lon });
  }
  if (!pts.length) {
    const empty = new Map<string, Pt>();
    cache.set(key, empty);
    return empty;
  }
  const lat0 = pts.reduce((a, p) => a + p.lat, 0) / pts.length;
  for (const p of pts) {
    const m = mercator(p.lat, p.lon);
    raw.set(p.id, { x: m.x * Math.cos((lat0 * Math.PI) / 180), y: -m.y });
  }

  if (mode === 'schematic') {
    const adj = new Map<string, string[]>();
    const byId = new Map(city.stations.map(s => [s.id, s]));
    for (const s of city.stations) {
      if (!raw.has(s.id)) continue;
      for (const c of s.connections) {
        if (!raw.has(c) || !byId.has(c)) continue;
        if (!adj.has(s.id)) adj.set(s.id, []);
        adj.get(s.id)!.push(c);
      }
    }
    const edges = new Set<string>();
    for (const [a, list] of adj) for (const b of list) {
      const k = a < b ? `${a}|${b}` : `${b}|${a}`;
      edges.add(k);
    }
    const step = Math.PI / 4;
    for (let iter = 0; iter < 42; iter++) {
      for (const k of edges) {
        const [a, b] = k.split('|');
        const pa = raw.get(a), pb = raw.get(b);
        if (!pa || !pb) continue;
        const dx = pb.x - pa.x, dy = pb.y - pa.y;
        const len = Math.hypot(dx, dy);
        if (len < 1e-6) continue;
        const ang = Math.round(Math.atan2(dy, dx) / step) * step;
        const tx = Math.cos(ang) * len, ty = Math.sin(ang) * len;
        const cx = (tx - dx) * 0.055, cy = (ty - dy) * 0.055;
        pa.x += cx * 0.5; pa.y += cy * 0.5;
        pb.x -= cx * 0.5; pb.y -= cy * 0.5;
      }
    }
  }

  // fit into 60..940 / 55..645, preserve aspect for geo
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of raw.values()) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const W = 880, H = 590;
  const spanX = maxX - minX || 1, spanY = maxY - minY || 1;
  const scale = Math.min(W / spanX, H / spanY);
  // The schematic view is a diagram, not a survey: let it use the full canvas.
  const scaleX = mode === 'schematic' ? W / spanX : scale;
  const scaleY = mode === 'schematic' ? H / spanY : scale;
  const offX = 60 + (W - spanX * scaleX) / 2;
  const offY = 55 + (H - spanY * scaleY) / 2;
  const out = new Map<string, Pt>();
  for (const [id, p] of raw) {
    out.set(id, { x: offX + (p.x - minX) * scaleX, y: offY + (p.y - minY) * scaleY });
  }
  cache.set(key, out);
  return out;
}

export function clearLayoutCache(): void {
  cache.clear();
}
