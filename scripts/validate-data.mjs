import fs from 'node:fs';
import path from 'node:path';

const dir = 'data/cities';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
const index = JSON.parse(fs.readFileSync('data/index.json', 'utf8'));
let errors = 0, warnings = 0;
const report = { checked: 0, errors: [], warnings: [], totals: {} };
let stationTotal = 0, lineTotal = 0, coordTotal = 0, connTotal = 0, attrTotal = 0;

const indexIds = new Set(index.cities.map(c => c.id));

for (const f of files) {
  const city = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  report.checked++;
  const id = f.replace('.json', '');
  if (!indexIds.has(id)) { report.errors.push({ city: id, error: 'missing from index' }); errors++; }
  const stationIds = new Set();
  for (const s of city.stations) {
    if (stationIds.has(s.id)) { report.errors.push({ city: id, error: `duplicate station ${s.id}` }); errors++; }
    stationIds.add(s.id);
    if (!s.nameRu && !s.nameEn) { report.errors.push({ city: id, error: `station ${s.id} has no name` }); errors++; }
    if (s.lat == null || s.lon == null) { report.warnings.push({ city: id, station: s.id, warning: 'no coordinates' }); warnings++; }
    else if (Math.abs(s.lat) > 90 || Math.abs(s.lon) > 180) { report.errors.push({ city: id, station: s.id, error: 'coordinate out of range' }); errors++; }
    if (!Array.isArray(s.connections)) { report.errors.push({ city: id, station: s.id, error: 'connections not array' }); errors++; }
    if (!Number.isFinite(s.demand) || s.demand < 0) { report.errors.push({ city: id, station: s.id, error: 'invalid demand' }); errors++; }
    if (!Number.isFinite(s.price) || s.price <= 0) { report.errors.push({ city: id, station: s.id, error: 'invalid price' }); errors++; }
    for (const c of s.connections) if (!stationIds.has(c) && !city.stations.some(x => x.id === c)) { report.errors.push({ city: id, station: s.id, error: `connection to missing station ${c}` }); errors++; }
    if (s.lat != null) coordTotal++;
    stationTotal++;
    connTotal += s.connections.length / 2;
  }
  for (const l of city.lines) {
    if (!/^#[0-9A-Fa-f]{6}$/.test(l.color)) { report.errors.push({ city: id, line: l.id, error: 'invalid colour ' + l.color }); errors++; }
    if (l.stationIds.length < 2) { report.warnings.push({ city: id, line: l.id, warning: 'line with <2 stations' }); warnings++; }
    for (const sid of l.stationIds) if (!city.stations.some(s => s.id === sid)) { report.errors.push({ city: id, line: l.id, error: `station ${sid} missing` }); errors++; }
    lineTotal++;
  }
  for (const a of city.attractions) attrTotal++;
  if (!city.source?.license) { report.errors.push({ city: id, error: 'missing licence' }); errors++; }
}

report.totals = {
  cities: report.checked, stations: stationTotal, lines: lineTotal,
  coordinates: coordTotal, coordinateCoverage: +((coordTotal / stationTotal) * 100).toFixed(1),
  connections: Math.round(connTotal), attractions: attrTotal,
};
fs.mkdirSync('data/validation', { recursive: true });
fs.writeFileSync('data/validation/check.json', JSON.stringify(report, null, 1));
console.log(`checked ${report.checked} cities: ${errors} errors, ${warnings} warnings`);
console.log(JSON.stringify(report.totals));
if (errors) process.exit(1);
