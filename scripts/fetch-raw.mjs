import fs from 'node:fs';
import path from 'node:path';

const systems = [
  ['moscow','Q5499'],['saint-petersburg','Q250225'],['london','Q20075'],['paris','Q50716'],
  ['berlin','Q68646'],['madrid','Q191987'],['barcelona','Q237189'],['rome','Q237480'],
  ['milan','Q735559'],['lisbon','Q746032'],['vienna','Q209400'],['prague','Q190271'],
  ['warsaw','Q320028'],['budapest','Q211044'],['kyiv','Q215871'],['minsk','Q232164'],
  ['istanbul','Q498172'],['athens','Q336488'],['stockholm','Q272926'],['helsinki','Q207287'],
  ['amsterdam','Q260870'],['brussels','Q506298'],['tokyo','Q962135'],['osaka','Q303026'],
  ['seoul','Q16950'],['busan','Q51972'],['beijing','Q235319'],['shanghai','Q462201'],
  ['guangzhou','Q660751'],['shenzhen','Q867680'],['hong-kong','Q14751'],['singapore','Q40176'],
  ['delhi','Q271195'],['mumbai','Q646414'],['bangkok','Q806501'],['bangkok-mrt','Q806485'],
  ['tashkent','Q491886'],['almaty','Q484433'],['novosibirsk','Q272558'],['yekaterinburg','Q750441'],
  ['kazan','Q494079'],['nizhny-novgorod','Q333696'],['samara','Q2106'],['new-york','Q7733'],
  ['chicago','Q820880'],['washington','Q171221'],['toronto','Q20379'],['montreal','Q392377'],
  ['mexico-city','Q735042'],['sao-paulo','Q483343'],['rio','Q1133623'],['buenos-aires','Q497044'],
  ['santiago','Q913314'],['lima','Q139738'],['medellin','Q654751'],['cairo','Q685381'],
  ['algiers','Q728045'],['tbilisi','Q37006'],['baku','Q213271'],['kharkiv','Q673320'],
  ['dnipro','Q219374'],['sofia','Q234707'],['bucharest','Q622884'],['hamburg','Q6445'],
  ['munich','Q164054'],['oslo','Q24492'],['lyon','Q1552'],['marseille','Q275267'],
  ['naples','Q747184'],['genoa','Q1163754'],['seville','Q309023'],['bilbao','Q325309'],
  ['valencia','Q511171'],['rotterdam','Q691704'],['nuremberg','Q697512'],['bengaluru','Q279343'],
  ['chennai','Q1639576'],['kolkata','Q1048849'],['hyderabad','Q646209'],['jaipur','Q6124135'],
  ['lucknow','Q6697779'],['ahmedabad','Q1895288'],['pune','Q3595697'],['kochi','Q3522910'],
  ['nagpur','Q6959014'],['nanjing','Q429366'],['tianjin','Q515817'],['xian','Q555733'],
  ['shenyang','Q646466'],['chengdu','Q1660063'],['wuhan','Q1660441'],['hangzhou','Q2419742'],
  ['chongqing','Q1190894'],['suzhou','Q914748'],['qingdao','Q2620251'],['zhengzhou','Q1002598'],
  ['kunming','Q1660425'],['dalian','Q1660254'],['harbin','Q2688234'],['hefei','Q2688118'],
  ['fuzhou','Q1022261'],['xiamen','Q10911453'],['nanning','Q10907375'],['wuxi','Q2620237'],
  ['ningbo','Q1000022'],['changsha','Q1054256'],['jinan','Q16259331'],['kaohsiung','Q700041'],
  ['los-angeles','Q1339558'],['atlanta','Q6714497'],['philadelphia','Q11158637'],['miami','Q1926608'],
  ['panama','Q3295198'],['quito','Q3333791'],['jakarta','Q3333785'],['hanoi','Q1934701'],
  ['ho-chi-minh','Q2198304'],['dhaka','Q5268740'],['casablanca','Q501481'],['thessaloniki','Q1326567'],
  ['bratislava','Q12041084'],['zagreb','Q4183746'],['belgrade','Q1277337'],['porto-alegre','Q1418233'],
  ['recife','Q1808272'],['fortaleza','Q1847969'],['salvador','Q306253'],['brasilia','Q691322'],
];

const OUT = path.resolve('data/raw');
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

function q(system) {
  return `SELECT ?station ?ru ?en ?line ?lineRu ?lineEn ?color ?num ?coord ?adj WHERE {
  ?station wdt:P16 wd:${system} .
  OPTIONAL { ?station rdfs:label ?ru FILTER(lang(?ru)="ru") }
  OPTIONAL { ?station rdfs:label ?en FILTER(lang(?en)="en") }
  OPTIONAL { ?station wdt:P81 ?line .
    OPTIONAL { ?line rdfs:label ?lineRu FILTER(lang(?lineRu)="ru") }
    OPTIONAL { ?line rdfs:label ?lineEn FILTER(lang(?lineEn)="en") }
    OPTIONAL { ?line wdt:P465 ?color }
    OPTIONAL { ?line wdt:P1671 ?num }
  }
  OPTIONAL { ?station wdt:P625 ?coord }
  OPTIONAL { ?station wdt:P197 ?adj }
}`;
}

async function fetchSystem(id) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q(id)), {
        headers: { 'User-Agent': 'MetroEmpire/1.0 (https://github.com/MrLan112/metro-empire; data import)' },
        signal: AbortSignal.timeout(90000),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      console.error('retry', id, e.message);
      await sleep(3000 * (attempt + 1));
    }
  }
  return null;
}

const seen = new Set();
const queue = [];
for (const [slug, id] of systems) {
  if (seen.has(id)) continue;
  seen.add(id);
  queue.push([slug, id]);
}
console.log('systems to fetch', queue.length);
let done = 0;
const results = {};
async function worker() {
  while (queue.length) {
    const [slug, id] = queue.shift();
    const file = path.join(OUT, `${slug}.json`);
    if (fs.existsSync(file)) { results[slug] = JSON.parse(fs.readFileSync(file, 'utf8')); done++; continue; }
    const json = await fetchSystem(id);
    if (json) {
      fs.writeFileSync(file, JSON.stringify(json));
      results[slug] = json;
    } else {
      console.error('FAILED', slug, id);
    }
    done++;
    if (done % 10 === 0) console.log('fetched', done);
    await sleep(400);
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log('done', done);
