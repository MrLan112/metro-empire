import fs from 'node:fs';
const q = `SELECT ?station ?ru ?en ?line ?lineRu ?lineEn ?color ?num ?coord ?adj WHERE {
  ?station wdt:P16 wd:Q247782 .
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
const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { 'User-Agent': 'MetroEmpire/1.0' } });
const j = await r.json();
fs.writeFileSync('data/raw/tokyo-toei.json', JSON.stringify(j));
console.log('rows', j.results.bindings.length);
