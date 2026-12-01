import fs from 'node:fs';
import path from 'node:path';

const RAW = 'data/raw';
const META = 'data/meta';
const OUT = 'data/cities';
const DATA_DATE = '2026-11-28';
const MERGE = { 'bangkok-mrt': 'bangkok', 'tokyo-toei': 'tokyo' };

const meta = JSON.parse(fs.readFileSync(path.join(META, 'systems.json'), 'utf8'));
const systemsCfg = meta.systems; // slug -> system metadata (qid, names, opened, coord)
const attractionsMeta = fs.existsSync(path.join(META, 'attractions.json'))
  ? JSON.parse(fs.readFileSync(path.join(META, 'attractions.json'), 'utf8'))
  : {};

const COST_INDEX = {
  Switzerland: 1.55, Norway: 1.5, Denmark: 1.45, Iceland: 1.4, Japan: 1.3, 'United Kingdom': 1.3,
  Ireland: 1.28, Netherlands: 1.22, Belgium: 1.2, Austria: 1.2, Finland: 1.2, Sweden: 1.18,
  Germany: 1.15, France: 1.12, Canada: 1.12, Australia: 1.15, 'United States': 1.1, Italy: 1.05,
  Spain: 1.0, Portugal: 0.92, Greece: 0.9, 'Czech Republic': 0.9, Poland: 0.82, Hungary: 0.8,
  Croatia: 0.8, Romania: 0.75, Bulgaria: 0.72, Turkey: 0.7, Russia: 0.7, Belarus: 0.62,
  Ukraine: 0.58, Kazakhstan: 0.62, Georgia: 0.6, Armenia: 0.6, Azerbaijan: 0.62, Uzbekistan: 0.55,
  Iran: 0.5, Egypt: 0.45, Algeria: 0.45, Morocco: 0.45, Mexico: 0.6, Brazil: 0.62, Argentina: 0.58,
  Chile: 0.68, Peru: 0.55, Colombia: 0.55, Panama: 0.65, Ecuador: 0.55, China: 0.78,
  'Hong Kong': 1.15, Singapore: 1.25, India: 0.4, Bangladesh: 0.35, Thailand: 0.5,
  Indonesia: 0.45, Vietnam: 0.4, Philippines: 0.45, Taiwan: 0.85, 'South Korea': 1.0,
  Malaysia: 0.55, 'Sri Lanka': 0.4, Pakistan: 0.35, Nigeria: 0.4, Ethiopia: 0.35,
  'South Africa': 0.5, Tunisia: 0.4, 'New Zealand': 1.2, Qatar: 1.4, 'United Arab Emirates': 1.4,
  Israel: 1.25, 'Saudi Arabia': 1.1,
};

const COUNTRY_RU = {
  Russia: 'Россия', Ukraine: 'Украина', Belarus: 'Беларусь', Kazakhstan: 'Казахстан',
  Georgia: 'Грузия', Armenia: 'Армения', Azerbaijan: 'Азербайджан', Uzbekistan: 'Узбекистан',
  'United Kingdom': 'Великобритания', France: 'Франция', Germany: 'Германия', Spain: 'Испания',
  Italy: 'Италия', Portugal: 'Португалия', Austria: 'Австрия', 'Czech Republic': 'Чехия',
  Poland: 'Польша', Hungary: 'Венгрия', Greece: 'Греция', Turkey: 'Турция', Netherlands: 'Нидерланды',
  Belgium: 'Бельгия', Sweden: 'Швеция', Finland: 'Финляндия', Norway: 'Норвегия',
  Denmark: 'Дания', Switzerland: 'Швейцария', Ireland: 'Ирландия', Croatia: 'Хорватия',
  Romania: 'Румыния', Bulgaria: 'Болгария', Serbia: 'Сербия', Slovakia: 'Словакия',
  'United States': 'США', Canada: 'Канада', Mexico: 'Мексика', Brazil: 'Бразилия',
  Argentina: 'Аргентина', Chile: 'Чили', Peru: 'Перу', Colombia: 'Колумбия', Panama: 'Панама',
  Ecuador: 'Эквадор', 'People\'s Republic of China': 'Китай', 'Hong Kong': 'Гонконг',
  Singapore: 'Сингапур', India: 'Индия', Bangladesh: 'Бангладеш', Thailand: 'Таиланд',
  Indonesia: 'Индонезия', Vietnam: 'Вьетнам', Philippines: 'Филиппины', Taiwan: 'Тайвань',
  'South Korea': 'Южная Корея', Japan: 'Япония', Malaysia: 'Малайзия', 'Sri Lanka': 'Шри-Ланка',
  Pakistan: 'Пакистан', Iran: 'Иран', Egypt: 'Египет', Algeria: 'Алжир', Morocco: 'Марокко',
  Tunisia: 'Тунис', Nigeria: 'Нигерия', Ethiopia: 'Эфиопия', 'South Africa': 'ЮАР',
  'New Zealand': 'Новая Зеландия', Qatar: 'Катар', 'United Arab Emirates': 'ОАЭ',
  Israel: 'Израиль', 'Saudi Arabia': 'Саудовская Аравия', Australia: 'Австралия',
};

const CITY_NAME_FIX = {
  'Greater London': ['Лондон', 'London'],
  'Community of Madrid': ['Мадрид', 'Madrid'],
  'Stockholm County': ['Стокгольм', 'Stockholm'],
  'Istanbul Province': ['Стамбул', 'Istanbul'],
  'Brussels-Capital Region': ['Брюссель', 'Brussels'],
  'East Attica Regional Unit': ['Афины', 'Athens'],
  'Stolichna Municipality': ['София', 'Sofia'],
  Biscay: ['Бильбао', 'Bilbao'],
  'Ernakulam district': ['Кочи', 'Kochi'],
  'Kolkata Metropolitan Area': ['Калькутта', 'Kolkata'],
  'Pune Metropolitan Region': ['Пуна', 'Pune'],
  'Thessaloniki Municipality': ['Салоники', 'Thessaloniki'],
  'Miami-Dade County': ['Майами', 'Miami'],
  'Los Angeles': ['Лос-Анджелес', 'Los Angeles'],
  'New York City': ['Нью-Йорк', 'New York City'],
  'Washington, D.C.': ['Вашингтон', 'Washington, D.C.'],
  'Mexico City': ['Мехико', 'Mexico City'],
  'São Paulo': ['Сан-Паулу', 'São Paulo'],
  'Rio de Janeiro': ['Рио-де-Жанейро', 'Rio de Janeiro'],
  'Buenos Aires': ['Буэнос-Айрес', 'Buenos Aires'],
  'Santiago': ['Сантьяго', 'Santiago'],
  'Lima': ['Лима', 'Lima'],
  'Medellín': ['Медельин', 'Medellín'],
  'Panama City': ['Панама', 'Panama City'],
  'Quito': ['Кито', 'Quito'],
  'Ho Chi Minh City': ['Хошимин', 'Ho Chi Minh City'],
  'Hanoi': ['Ханой', 'Hanoi'],
  'Dhaka': ['Дакка', 'Dhaka'],
  'Kaohsiung': ['Гаосюн', 'Kaohsiung'],
  'Bangkok': ['Бангкок', 'Bangkok'],
  'Jakarta': ['Джакарта', 'Jakarta'],
  'Kuala Lumpur': ['Куала-Лумпур', 'Kuala Lumpur'],
  'Tashkent': ['Ташкент', 'Tashkent'],
  'Almaty': ['Алматы', 'Almaty'],
  'Novosibirsk': ['Новосибирск', 'Novosibirsk'],
  'Yekaterinburg': ['Екатеринбург', 'Yekaterinburg'],
  'Nizhny Novgorod': ['Нижний Новгород', 'Nizhny Novgorod'],
  'Samara': ['Самара', 'Samara'],
  'Kazan': ['Казань', 'Kazan'],
  'Kharkiv': ['Харьков', 'Kharkiv'],
  'Dnipro': ['Днепр', 'Dnipro'],
  'Omsk': ['Омск', 'Omsk'],
  'Tbilisi': ['Тбилиси', 'Tbilisi'],
  'Baku': ['Баку', 'Baku'],
  'Yerevan': ['Ереван', 'Yerevan'],
  'Algiers': ['Алжир', 'Algiers'],
  'Cairo': ['Каир', 'Cairo'],
  'Thessaloniki': ['Салоники', 'Thessaloniki'],
  'Palma': ['Пальма', 'Palma'],
  'Valencia': ['Валенсия', 'Valencia'],
  'Seville': ['Севилья', 'Seville'],
  'Bilbao': ['Бильбао', 'Bilbao'],
  'Naples': ['Неаполь', 'Naples'],
  'Genoa': ['Генуя', 'Genoa'],
  'Marseille': ['Марсель', 'Marseille'],
  'Lyon': ['Лион', 'Lyon'],
  'Nuremberg': ['Нюрнберг', 'Nuremberg'],
  'Munich': ['Мюнхен', 'Munich'],
  'Hamburg': ['Гамбург', 'Hamburg'],
  'Rotterdam': ['Роттердам', 'Rotterdam'],
  'Brussels': ['Брюссель', 'Brussels'],
  'Amsterdam': ['Амстердам', 'Amsterdam'],
  'Oslo Municipality': ['Осло', 'Oslo'],
  'Helsinki': ['Хельсинки', 'Helsinki'],
  'Copenhagen': ['Копенгаген', 'Copenhagen'],
  'Vienna': ['Вена', 'Vienna'],
  'Prague': ['Прага', 'Prague'],
  'Warsaw': ['Варшава', 'Warsaw'],
  'Budapest': ['Будапешт', 'Budapest'],
  'Bucharest': ['Бухарест', 'Bucharest'],
  'Belgrade': ['Белград', 'Belgrade'],
  'Zagreb': ['Загреб', 'Zagreb'],
  'Bratislava': ['Братислава', 'Bratislava'],
  'Sofia': ['София', 'Sofia'],
  'Athens': ['Афины', 'Athens'],
  'Lisbon': ['Лиссабон', 'Lisbon'],
  'Porto': ['Порту', 'Porto'],
  'Barcelona': ['Барселона', 'Barcelona'],
  'Madrid': ['Мадрид', 'Madrid'],
  'Rome': ['Рим', 'Rome'],
  'Milan': ['Милан', 'Milan'],
  'Berlin': ['Берлин', 'Berlin'],
  'Paris': ['Париж', 'Paris'],
  'London': ['Лондон', 'London'],
  'Moscow': ['Москва', 'Moscow'],
  'Saint Petersburg': ['Санкт-Петербург', 'Saint Petersburg'],
  'Kyiv': ['Киев', 'Kyiv'],
  'Minsk': ['Минск', 'Minsk'],
  'Istanbul': ['Стамбул', 'Istanbul'],
  'Tokyo': ['Токио', 'Tokyo'],
  'Osaka': ['Осака', 'Osaka'],
  'Seoul': ['Сеул', 'Seoul'],
  'Busan': ['Пусан', 'Busan'],
  'Beijing': ['Пекин', 'Beijing'],
  'Shanghai': ['Шанхай', 'Shanghai'],
  'Guangzhou': ['Гуанчжоу', 'Guangzhou'],
  'Shenzhen': ['Шэньчжэнь', 'Shenzhen'],
  'Hong Kong': ['Гонконг', 'Hong Kong'],
  'Singapore': ['Сингапур', 'Singapore'],
  'Delhi': ['Дели', 'Delhi'],
  'Mumbai': ['Мумбаи', 'Mumbai'],
  'Navi Mumbai': ['Нави Мумбаи', 'Navi Mumbai'],
  'Chennai': ['Ченнаи', 'Chennai'],
  'Bengaluru': ['Бенгалуру', 'Bengaluru'],
  'Hyderabad': ['Хайдарабад', 'Hyderabad'],
  'Jaipur': ['Джайпур', 'Jaipur'],
  'Lucknow': ['Лакхнау', 'Lucknow'],
  'Ahmedabad': ['Ахмадабад', 'Ahmedabad'],
  'Nagpur': ['Нагпур', 'Nagpur'],
  'Nanjing': ['Нанкин', 'Nanjing'],
  'Tianjin': ['Тяньцзинь', 'Tianjin'],
  'Xi\'an': ['Сиань', 'Xi\'an'],
  'Shenyang': ['Шэньян', 'Shenyang'],
  'Chengdu': ['Чэнду', 'Chengdu'],
  'Wuhan': ['Ухань', 'Wuhan'],
  'Hangzhou': ['Ханчжоу', 'Hangzhou'],
  'Chongqing': ['Чунцин', 'Chongqing'],
  'Suzhou': ['Сучжоу', 'Suzhou'],
  'Qingdao': ['Циндао', 'Qingdao'],
  'Zhengzhou': ['Чжэнчжоу', 'Zhengzhou'],
  'Kunming': ['Куньмин', 'Kunming'],
  'Dalian': ['Далянь', 'Dalian'],
  'Harbin': ['Харбин', 'Harbin'],
  'Hefei': ['Хэфэй', 'Hefei'],
  'Fuzhou': ['Фучжоу', 'Fuzhou'],
  'Xiamen': ['Сямэнь', 'Xiamen'],
  'Nanning': ['Наньнин', 'Nanning'],
  'Wuxi': ['Уси', 'Wuxi'],
  'Ningbo': ['Нинбо', 'Ningbo'],
  'Changsha': ['Чанша', 'Changsha'],
  'Jinan': ['Цзинань', 'Jinan'],
  'New York': ['Нью-Йорк', 'New York City'],
  'Chicago': ['Чикаго', 'Chicago'],
  'Washington': ['Вашингтон', 'Washington, D.C.'],
  'Boston': ['Бостон', 'Boston'],
  'Toronto': ['Торонто', 'Toronto'],
  'Montreal': ['Монреаль', 'Montreal'],
  'Atlanta': ['Атланта', 'Atlanta'],
  'Philadelphia': ['Филадельфия', 'Philadelphia'],
  'Miami': ['Майами', 'Miami'],
  'Los Angeles': ['Лос-Анджелес', 'Los Angeles'],
  'Mexico': ['Мехико', 'Mexico City'],
  'São Paulo': ['Сан-Паулу', 'São Paulo'],
  'Rio': ['Рио-де-Жанейро', 'Rio de Janeiro'],
  'Brasília': ['Бразилиа', 'Brasília'],
  'Salvador': ['Салвадор', 'Salvador'],
  'Recife': ['Ресифи', 'Recife'],
  'Fortaleza': ['Форталеза', 'Fortaleza'],
  'Porto Alegre': ['Порту-Алегри', 'Porto Alegre'],
  'Santiago de Chile': ['Сантьяго', 'Santiago'],
  'Algiers': ['Алжир', 'Algiers'],
  'Casablanca': ['Касабланка', 'Casablanca'],
  'Thessaloniki': ['Салоники', 'Thessaloniki'],
  'Bratislava': ['Братислава', 'Bratislava'],
  'Zagreb': ['Загреб', 'Zagreb'],
  'Belgrade': ['Белград', 'Belgrade'],
  'Tunis': ['Тунис', 'Tunis'],
  'Lagos': ['Лагос', 'Lagos'],
  'Addis Ababa': ['Аддис-Абеба', 'Addis Ababa'],
  'Sydney': ['Сидней', 'Sydney'],
  'Melbourne': ['Мельбурн', 'Melbourne'],
};

function cleanCityName(label) {
  if (!label) return undefined;
  if (CITY_NAME_FIX[label]) return CITY_NAME_FIX[label];
  let s = label
    .replace(/^Community of /, '')
    .replace(/^Greater /, '')
    .replace(/^Metropolitan City of /, '')
    .replace(/^City of /, '')
    .replace(/^Municipality of /, '')
    .replace(/ Province$/, '')
    .replace(/ Regional Unit$/, '')
    .replace(/ County$/, '')
    .replace(/ Municipality$/, '')
    .replace(/ Metropolitan Region$/, '')
    .replace(/ Metropolitan Area$/, '')
    .replace(/ Capital Region$/, '')
    .replace(/ Prefecture$/, '')
    .replace(/ District$/, '');
  return s;
}

function parsePoint(v) {
  const m = String(v || '').match(/Point\(([-\d.]+) ([-\d.]+)\)/);
  return m ? { lon: +m[1], lat: +m[2] } : undefined;
}
function hex(c) { return c ? '#' + String(c).replace('#', '').toUpperCase() : undefined; }
function haversine(a, b) {
  const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
  const la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// group raw slugs by city
const groups = new Map();
for (const slug of Object.keys(systemsCfg)) {
  if (!fs.existsSync(path.join(RAW, slug + '.json'))) continue;
  const citySlug = MERGE[slug] || slug;
  if (!groups.has(citySlug)) groups.set(citySlug, []);
  groups.get(citySlug).push(slug);
}

fs.mkdirSync(OUT, { recursive: true });
const index = [];
const report = { generatedAt: new Date().toISOString(), dataDate: DATA_DATE, cities: [], warnings: [] };

for (const [citySlug, slugs] of groups) {
  const stationMap = new Map();
  const lineMap = new Map();
  let sysInfo;
  for (const slug of slugs) {
    sysInfo = sysInfo || meta.systems[slug];
    const j = JSON.parse(fs.readFileSync(path.join(RAW, slug + '.json'), 'utf8'));
    for (const r of j.results.bindings) {
      const sid = r.station.value.split('/').pop();
      let s = stationMap.get(sid);
      if (!s) {
        s = { id: sid, nameRu: undefined, nameEn: undefined, coord: undefined, lines: new Set(), adj: new Set() };
        stationMap.set(sid, s);
      }
      if (r.ru && !s.nameRu) s.nameRu = r.ru.value;
      if (r.en && !s.nameEn) s.nameEn = r.en.value;
      if (r.coord && !s.coord) s.coord = parsePoint(r.coord.value);
      if (r.line) {
        const lid = r.line.value.split('/').pop();
        s.lines.add(lid);
        if (!lineMap.has(lid)) lineMap.set(lid, { id: lid, nameRu: undefined, nameEn: undefined, color: undefined, number: undefined, stations: new Set() });
        const l = lineMap.get(lid);
        l.stations.add(sid);
        if (r.lineRu && !l.nameRu) l.nameRu = r.lineRu.value;
        if (r.lineEn && !l.nameEn) l.nameEn = r.lineEn.value;
        if (r.color && !l.color) l.color = hex(r.color.value);
        if (r.num && !l.number) l.number = r.num.value;
      }
      if (r.adj) s.adj.add(r.adj.value.split('/').pop());
    }
  }

  // drop stations without any name
  for (const [id, s] of stationMap) {
    if (!s.nameRu && !s.nameEn) stationMap.delete(id);
    else {
      s.nameRu = s.nameRu || s.nameEn;
      s.nameEn = s.nameEn || s.nameRu;
    }
  }
  for (const l of lineMap.values()) for (const id of [...l.stations]) if (!stationMap.has(id)) l.stations.delete(id);

  const cityMeta = meta.cities[sysInfo?.city] || {};
  const countryMeta = meta.countries[sysInfo?.country] || {};
  const countryEn = countryMeta.nameEn || 'Unknown';
  const countryRu = COUNTRY_RU[countryEn] || countryMeta.nameRu || countryEn;
  const fixed = CITY_NAME_FIX[cityMeta.nameEn] || CITY_NAME_FIX[cleanCityName(cityMeta.nameEn)];
  const nameEn = fixed ? fixed[1] : (cleanCityName(cityMeta.nameEn) || sysInfo?.nameEn || citySlug);
  const nameRu = fixed ? fixed[0] : (cleanCityName(cityMeta.nameRu) || nameEn);
  const center = cityMeta.coord || sysInfo?.coord || [...stationMap.values()].find(s => s.coord)?.coord || { lat: 0, lon: 0 };
  const population = cityMeta.population || 1_000_000;
  const costIndex = COST_INDEX[countryEn] || 1;

  // lines metadata
  const lines = [];
  const usedColors = new Set();
  const fallbackColors = ['#C2542C', '#0E6B5B', '#2F5D8A', '#8A6A2F', '#6A4C93', '#A23B5A', '#4C7A3F', '#3F6E75'];
  let colorIdx = 0;
  for (const l of lineMap.values()) {
    if (l.stations.size < 2) continue;
    let color = l.color;
    if (!color) { color = fallbackColors[colorIdx++ % fallbackColors.length]; }
    usedColors.add(color);
    lines.push({
      id: l.id, nameRu: l.nameRu || l.nameEn || `Линия ${l.number || ''}`.trim(),
      nameEn: l.nameEn || l.nameRu || `Line ${l.number || ''}`.trim(),
      color, number: l.number, colorVerified: !!l.color, stationIds: [...l.stations],
    });
  }
  lines.sort((a, b) => (parseInt(a.number) || 99) - (parseInt(b.number) || 99) || a.nameEn.localeCompare(b.nameEn));

  // adjacency graph (real railway neighbours)
  const connSet = new Set();
  for (const s of stationMap.values()) {
    for (const n of s.adj) {
      if (!stationMap.has(n) || n === s.id) continue;
      const key = [s.id, n].sort().join('|');
      connSet.add(key);
    }
  }
  const connections = [];
  for (const key of connSet) {
    const [a, b] = key.split('|');
    const A = stationMap.get(a), B = stationMap.get(b);
    const shared = [...A.lines].some(x => B.lines.has(x));
    if (!shared && (A.lines.size === 0 || B.lines.size === 0)) continue;
    if (!shared && !A.coord) continue;
    connections.push([a, b]);
  }
  const connMap = new Map();
  for (const [a, b] of connections) {
    if (!connMap.has(a)) connMap.set(a, new Set());
    if (!connMap.has(b)) connMap.set(b, new Set());
    connMap.get(a).add(b); connMap.get(b).add(a);
  }

  // ordered line segments via graph traversal
  function components(nodes, adj) {
    const seen = new Set(), comps = [];
    for (const n of nodes) {
      if (seen.has(n)) continue;
      const stack = [n], comp = [];
      seen.add(n);
      while (stack.length) {
        const c = stack.pop(); comp.push(c);
        for (const x of adj.get(c) || []) if (nodes.has(x) && !seen.has(x)) { seen.add(x); stack.push(x); }
      }
      comps.push(comp);
    }
    return comps;
  }
  function bfsFar(start, nodes, adj) {
    const dist = new Map([[start, 0]]), prev = new Map();
    const q = [start];
    while (q.length) {
      const c = q.shift();
      for (const x of adj.get(c) || []) {
        if (!nodes.has(x) || dist.has(x)) continue;
        dist.set(x, dist.get(c) + 1); prev.set(x, c); q.push(x);
      }
    }
    let far = start, best = -1;
    for (const [k, v] of dist) if (v > best) { best = v; far = k; }
    return { far, prev, dist };
  }
  function pathBetween(a, b, prev) {
    const p = [b];
    while (p[p.length - 1] !== a) {
      const x = prev.get(p[p.length - 1]);
      if (!x) break;
      p.push(x);
    }
    return p.reverse();
  }

  const lineSegments = new Map();
  for (const line of lines) {
    const nodes = new Set(line.stationIds);
    const comps = components(nodes, connMap).filter(c => c.length > 1);
    const segs = [];
    for (const comp of comps) {
      const nodeSet = new Set(comp);
      const edges = comp.reduce((n, c) => n + [...(connMap.get(c) || [])].filter(x => nodeSet.has(x)).length, 0) / 2;
      // cycle
      const degs = comp.map(c => [...(connMap.get(c) || [])].filter(x => nodeSet.has(x)).length);
      if (comp.length >= 4 && edges === comp.length && degs.every(d => d === 2)) {
        const start = comp[0], order = [start];
        let prev = null, cur = start;
        for (let i = 0; i < comp.length - 1; i++) {
          const next = [...(connMap.get(cur) || [])].find(x => nodeSet.has(x) && x !== prev);
          if (!next) break;
          order.push(next); prev = cur; cur = next;
        }
        order.push(start);
        segs.push(order);
        continue;
      }
      const a = bfsFar(comp[0], nodeSet, connMap).far;
      const r = bfsFar(a, nodeSet, connMap);
      const path = pathBetween(a, r.far, r.prev);
      if (path.length > 1) segs.push(path);
      // leftover chains attached to trunk
      const inPath = new Set(path);
      const leftover = comp.filter(x => !inPath.has(x));
      if (leftover.length) {
        const lset = new Set(leftover);
        for (const c of components(lset, connMap)) {
          if (c.length < 2) continue;
          const la = bfsFar(c[0], lset, connMap).far;
          const lr = bfsFar(la, lset, connMap);
          const lp = pathBetween(la, lr.far, lr.prev);
          if (lp.length > 1) segs.push(lp);
        }
      }
    }
    lineSegments.set(line.id, segs);
  }

  // transfers by proximity (distinct station nodes)
  const stationsArr = [...stationMap.values()].filter(s => s.coord);
  const transferMap = new Map();
  for (let i = 0; i < stationsArr.length; i++) {
    const a = stationsArr[i];
    for (let j = i + 1; j < stationsArr.length; j++) {
      const b = stationsArr[j];
      if (a.lines.size && b.lines.size && [...a.lines].some(l => b.lines.has(l))) continue;
      if (haversine(a.coord, b.coord) <= 0.45) {
        if (!transferMap.has(a.id)) transferMap.set(a.id, new Set());
        if (!transferMap.has(b.id)) transferMap.set(b.id, new Set());
        transferMap.get(a.id).add(b.id); transferMap.get(b.id).add(a.id);
      }
    }
  }

  // attractions
  const attrList = (attractionsMeta[sysInfo?.city] || []).slice(0, 12).map((a, i) => {
    let nearest = null, best = 99;
    for (const s of stationsArr) {
      const d = haversine(a, s.coord);
      if (d < best) { best = d; nearest = s.id; }
    }
    return {
      id: a.id, nameRu: a.nameRu, nameEn: a.nameEn, lat: a.lat, lon: a.lon,
      category: a.category, sitelinks: a.sitelinks,
      nearestStation: best <= 2.5 ? nearest : null, distanceKm: +best.toFixed(2),
      baseRating: +(1 + Math.log10(a.sitelinks + 1) * 1.6).toFixed(2),
      price: Math.round((18000 + a.sitelinks * 3200) * costIndex),
      maintenance: Math.round((350 + a.sitelinks * 45) * costIndex),
    };
  });

  // station demand
  const cityCenter = center;
  const maxPop = Math.min(population / 1e6, 20);
  const popFactor = Math.min(900, maxPop * 42);
  const stations = [...stationMap.values()].map(s => {
    const lineCount = s.lines.size;
    const transfers = transferMap.get(s.id)?.size || 0;
    let attrBoost = 0;
    if (s.coord) {
      for (const a of attrList) {
        const d = haversine(s.coord, { lat: a.lat, lon: a.lon });
        if (d <= 1.6) attrBoost += 26 * Math.log2(2 + a.sitelinks) * (1 - d / 1.8);
      }
    }
    const dist = s.coord ? haversine(s.coord, cityCenter) : 8;
    const centrality = Math.max(0, 1 - Math.min(dist, 22) / 22);
    const demand = Math.round(130 + popFactor + lineCount * 62 + transfers * 84 + attrBoost + centrality * 240);
    const price = Math.round((4200 + demand * 11) * costIndex);
    return {
      id: s.id, nameRu: s.nameRu, nameEn: s.nameEn,
      lat: s.coord ? +s.coord.lat.toFixed(6) : null,
      lon: s.coord ? +s.coord.lon.toFixed(6) : null,
      lines: [...s.lines].filter(l => lines.some(x => x.id === l)),
      connections: [...(connMap.get(s.id) || [])],
      transfers: [...(transferMap.get(s.id) || [])],
      demand, price,
      attractionIds: attrList.filter(a => a.nearestStation === s.id).map(a => a.id),
    };
  });
  stations.sort((a, b) => b.demand - a.demand);

  const coordCount = stations.filter(s => s.lat != null).length;
  const adjCount = stations.filter(s => s.connections.length).length;
  const coordRatio = coordCount / Math.max(1, stations.length);
  const adjRatio = adjCount / Math.max(1, stations.length);
  const missing = [];
  if (coordRatio < 1) missing.push('coordinates');
  if (adjRatio < 1) missing.push('adjacency');
  if (lines.some(l => !l.colorVerified)) missing.push('line-colors');
  const completeness = coordRatio >= 0.95 && adjRatio >= 0.85 && stations.length >= 8
    ? 'verified' : coordRatio >= 0.7 && stations.length >= 6 ? 'partial' : 'incomplete';

  if (stations.length < 6 || lines.length === 0) {
    report.warnings.push({ city: citySlug, stations: stations.length, lines: lines.length, reason: 'insufficient data, skipped' });
    continue;
  }

  const city = {
    id: citySlug,
    nameRu, nameEn,
    countryRu, countryEn,
    countryId: sysInfo?.country,
    cityQid: sysInfo?.city,
    population,
    costIndex,
    center: { lat: +cityCenter.lat.toFixed(5), lon: +cityCenter.lon.toFixed(5) },
    opened: sysInfo?.opened || null,
    status: 'operational',
    completeness,
    missing,
    source: {
      dataset: 'Wikidata',
      url: 'https://www.wikidata.org/',
      license: 'CC0 1.0',
      collected: DATA_DATE,
      note: 'Stations, coordinates, line membership and adjacent-station links imported from Wikidata statements (P16, P625, P81, P197, P465).',
    },
    stats: { stations: stations.length, lines: lines.length, coordCoverage: +(coordRatio * 100).toFixed(1), adjacencyCoverage: +(adjRatio * 100).toFixed(1) },
    lines: lines.map(l => ({ ...l, segments: lineSegments.get(l.id) || [] })),
    stations,
    attractions: attrList,
  };
  fs.writeFileSync(path.join(OUT, citySlug + '.json'), JSON.stringify(city));
  index.push({
    id: citySlug, nameRu, nameEn, countryRu, countryEn, population,
    stations: stations.length, lines: lines.length, opened: city.opened,
    completeness, center: city.center, attractions: attrList.length,
    costIndex,
    unlockCost: Math.round(180000 * Math.pow(Math.max(population, 250000) / 1e6, 0.75) * costIndex),
  });
  report.cities.push({ id: citySlug, stations: stations.length, lines: lines.length, connections: connections.length, coordCoverage: city.stats.coordCoverage, adjacencyCoverage: city.stats.adjacencyCoverage, completeness });
  console.log(citySlug, stations.length, 'stations', lines.length, 'lines', connections.length, 'links', completeness);
}

index.sort((a, b) => b.population - a.population);
fs.writeFileSync('data/index.json', JSON.stringify({ version: 1, generated: DATA_DATE, attribution: 'Data derived from Wikidata (CC0 1.0). Station coordinates and adjacency from OpenStreetMap-linked Wikidata statements.', cities: index }, null, 1));
fs.mkdirSync('data/validation', { recursive: true });
fs.writeFileSync('data/validation/report.json', JSON.stringify(report, null, 1));
console.log('CITIES', index.length, 'skipped', report.warnings.length);
