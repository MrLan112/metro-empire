import fs from 'node:fs';
import path from 'node:path';

const dir = 'data/raw';
for (const f of fs.readdirSync(dir)) {
  const slug = f.replace('.json', '');
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const rows = j.results?.bindings || [];
  const stations = new Map();
  for (const r of rows) {
    const id = r.station.value.split('/').pop();
    if (!stations.has(id)) stations.set(id, { coord: false, adj: new Set(), lines: new Set() });
    const s = stations.get(id);
    if (r.coord) s.coord = true;
    if (r.adj) s.adj.add(r.adj.value.split('/').pop());
    if (r.line) s.lines.add(r.line.value.split('/').pop());
  }
  const n = stations.size;
  const coords = [...stations.values()].filter(s => s.coord).length;
  const adj = [...stations.values()].filter(s => s.adj.size).length;
  const lines = new Set();
  for (const s of stations.values()) for (const l of s.lines) lines.add(l);
  console.log([slug.padEnd(18), String(n).padStart(4), 'coord', String(coords).padStart(4), 'adj', String(adj).padStart(4), 'lines', lines.size].join(' '));
}
