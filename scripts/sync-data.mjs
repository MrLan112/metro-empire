import fs from 'node:fs';
import path from 'node:path';

const src = 'data';
const dest = path.join('public', 'data');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
fs.copyFileSync(path.join(src, 'index.json'), path.join(dest, 'index.json'));
copyDir(path.join(src, 'cities'), path.join(dest, 'cities'));
const index = JSON.parse(fs.readFileSync(path.join(src, 'index.json'), 'utf8'));
console.log(`data synced: ${index.cities.length} cities to public/data`);
