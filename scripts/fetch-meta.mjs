import fs from 'node:fs';
import path from 'node:path';

const rawDir = 'data/raw';
const slugs = fs.readdirSync(rawDir).filter(f => f.endsWith('.json')).map(f => f.replace('.json',''));
const systemsRaw = JSON.parse(fs.readFileSync(
  fs.existsSync('systems.json') ? 'systems.json' : 'data/meta/systems.json', 'utf8'));
const systems = systemsRaw.systems
  ? Object.fromEntries(Object.entries(systemsRaw.systems).map(([slug, v]) => [slug, v.qid]))
  : systemsRaw; // slug -> qid

const H = { 'User-Agent': 'MetroEmpire/1.0 (data import; https://github.com/MrLan112/metro-empire)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function wbEntities(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 45) {
    const chunk = ids.slice(i, i + 45);
    const url = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims|sitelinks&languages=ru|en&ids=' + chunk.join('|');
    for (let a = 0; a < 3; a++) {
      try {
        const r = await fetch(url, { headers: H, signal: AbortSignal.timeout(60000) });
        const j = await r.json();
        Object.assign(out, j.entities || {});
        break;
      } catch (e) { await sleep(2000); }
    }
    await sleep(250);
  }
  return out;
}

function claimIds(e, p) {
  return (e.claims?.[p] || []).map(c => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
}
function claimTime(e, p) {
  const v = e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value?.time;
  return v ? v.slice(1, 5) : undefined;
}
function claimCoord(e, p) {
  const v = e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;
  return v && typeof v.latitude === 'number' ? { lat: v.latitude, lon: v.longitude } : undefined;
}
function claimNum(e, p) {
  const v = e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value?.amount;
  return v ? Number(v) : undefined;
}
// Population has many historical statements. Pick the statement with the latest
// point in time (P585), falling back to the largest value.
function claimPopulation(e) {
  const claims = e.claims?.P1082 || [];
  let best;
  let bestYear = -1;
  let maxVal;
  for (const c of claims) {
    const amount = Number(c.mainsnak?.datavalue?.value?.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    maxVal = Math.max(maxVal ?? 0, amount);
    const time = c.qualifiers?.P585?.[0]?.datavalue?.value?.time;
    const year = time ? Number(time.slice(1, 5)) : 0;
    if (year > bestYear) { bestYear = year; best = amount; }
  }
  return best ?? maxVal;
}

const sysEnt = await wbEntities([...new Set(Object.values(systems))]);
const cityIds = new Set(), countryIds = new Set();
const sysMeta = {};
for (const [slug, qid] of Object.entries(systems)) {
  const e = sysEnt[qid];
  if (!e) continue;
  const city = claimIds(e, 'P131')[0];
  const country = claimIds(e, 'P17')[0];
  if (city) cityIds.add(city);
  if (country) countryIds.add(country);
  sysMeta[slug] = {
    qid, city, country,
    nameRu: e.labels?.ru?.value || e.labels?.en?.value,
    nameEn: e.labels?.en?.value || e.labels?.ru?.value,
    opened: claimTime(e, 'P571'),
    coord: claimCoord(e, 'P625'),
  };
}
const cityEnt = await wbEntities([...cityIds, ...countryIds]);
const meta = { systems: sysMeta, cities: {}, countries: {} };
for (const id of cityIds) {
  const e = cityEnt[id];
  if (!e) continue;
  meta.cities[id] = {
    nameRu: e.labels?.ru?.value || e.labels?.en?.value,
    nameEn: e.labels?.en?.value || e.labels?.ru?.value,
    population: claimPopulation(e),
    coord: claimCoord(e, 'P625'),
  };
}
for (const id of countryIds) {
  const e = cityEnt[id];
  if (!e) continue;
  meta.countries[id] = {
    nameRu: e.labels?.ru?.value || e.labels?.en?.value,
    nameEn: e.labels?.en?.value || e.labels?.ru?.value,
  };
}
fs.mkdirSync('data/meta', { recursive: true });
fs.writeFileSync('data/meta/systems.json', JSON.stringify(meta, null, 1));
console.log('systems', Object.keys(sysMeta).length, 'cities', Object.keys(meta.cities).length, 'countries', Object.keys(meta.countries).length);

// attractions
const attrCache = 'data/meta/attractions.json';
const attractions = fs.existsSync(attrCache) ? JSON.parse(fs.readFileSync(attrCache,'utf8')) : {};
const typeMap = {
  Q570116: 'attraction', Q33506: 'museum', Q4989906: 'monument', Q5003624: 'monument',
  Q22698: 'park', Q22706: 'park', Q483110: 'stadium', Q11315: 'shopping', Q174782: 'square',
  Q11635: 'culture', Q176483: 'culture', Q16970: 'architecture', Q2977: 'architecture',
  Q12518: 'architecture', Q23413: 'architecture', Q16560: 'architecture', Q32815: 'architecture',
  Q44539: 'architecture', Q12280: 'architecture', Q153562: 'attraction', Q43501: 'attraction',
  Q194195: 'attraction', Q464980: 'culture', Q1329623: 'shopping', Q483453: 'monument',
  Q548104: 'monument', Q160742: 'architecture', Q44613: 'architecture', Q1497375: 'architecture',
  Q16748867: 'architecture', Q1007870: 'architecture', Q5773747: 'architecture', Q1187818: 'architecture',
  Q1243306: 'culture', Q41253: 'culture', Q24354: 'culture', Q1076486: 'stadium', Q483110: 'stadium'
};
const typeIds = Object.keys(typeMap).map(t => 'wd:' + t).join(' ');
const cityList = Object.entries(meta.cities).filter(([,c]) => c.coord && c.nameEn);
console.log('cities for attractions', cityList.length);
let ci = 0;
async function oneCity([id, c]) {
  if (attractions[id]) return;
  const q = `SELECT ?place ?ru ?en ?coord ?sitelinks ?type WHERE {
    ?place wdt:P131 wd:${id} .
    ?place wdt:P625 ?coord .
    ?place wikibase:sitelinks ?sitelinks .
    ?place wdt:P31 ?type .
    VALUES ?type { ${typeIds} }
    OPTIONAL { ?place rdfs:label ?ru FILTER(lang(?ru)="ru") }
    OPTIONAL { ?place rdfs:label ?en FILTER(lang(?en)="en") }
  } ORDER BY DESC(?sitelinks) LIMIT 60`;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: H, signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const seen = new Set();
      const list = [];
      for (const b of j.results.bindings) {
        const pid = b.place.value.split('/').pop();
        if (seen.has(pid)) continue;
        const m = b.coord.value.match(/Point\(([-\d.]+) ([-\d.]+)\)/);
        if (!m) continue;
        const lon = +m[1], lat = +m[2];
        const dist = Math.hypot((lat - c.coord.lat) * 111, (lon - c.coord.lon) * 111 * Math.cos(c.coord.lat * Math.PI / 180));
        if (dist > 30) continue;
        seen.add(pid);
        const typeQ = b.type.value.split('/').pop();
        list.push({
          id: pid, nameRu: b.ru?.value || b.en?.value, nameEn: b.en?.value || b.ru?.value,
          lat: +lat.toFixed(5), lon: +lon.toFixed(5), sitelinks: +b.sitelinks.value,
          category: typeMap[typeQ] || 'attraction', dist: +dist.toFixed(1),
        });
      }
      attractions[id] = list.slice(0, 14);
      ci++;
      if (ci % 10 === 0) { fs.writeFileSync(attrCache, JSON.stringify(attractions)); console.log('attractions', ci); }
      return;
    } catch (e) {
      await sleep(2500);
    }
  }
  attractions[id] = [];
}
const queue = cityList.slice();
async function worker() {
  while (queue.length) {
    const item = queue.shift();
    await oneCity(item);
    await sleep(200);
  }
}
await Promise.all([worker(), worker(), worker()]);
fs.writeFileSync(attrCache, JSON.stringify(attractions));
console.log('attractions done', Object.keys(attractions).length);
