import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT = 'public/icons';
fs.mkdirSync(OUT, { recursive: true });

// Minimal PNG encoder (RGBA, no compression filter beyond zlib).
function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size, pixel) {
  const raw = Buffer.alloc(size * size * 4 + size);
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x, y);
      raw[o++] = r; raw[o++] = g; raw[o++] = b; raw[o++] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function insideRoundRect(x, y, size, pad, radius) {
  const x0 = pad, y0 = pad, x1 = size - pad, y1 = size - pad;
  if (x < x0 || y < y0 || x > x1 || y > y1) return false;
  const r = radius;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x;
  const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.01 || (x >= x0 + r && x <= x1 - r) || (y >= y0 + r && y <= y1 - r) ? true : false;
}

function pixelFn(size) {
  const pad = Math.round(size * 0.06);
  const radius = Math.round(size * 0.22);
  const lineY1 = size * 0.36, lineY2 = size * 0.64;
  const lineThick = Math.max(2, size * 0.055);
  return (x, y) => {
    const bg = insideRoundRect(x + 0.5, y + 0.5, size, pad, radius);
    if (!bg) return [0, 0, 0, 0];
    // dark ink background
    let col = [23, 25, 28, 255];
    // accent diagonal route with two dots
    const lx0 = size * 0.24, lx1 = size * 0.76;
    if (x > lx0 && x < lx1) {
      const t = (x - lx0) / (lx1 - lx0);
      const y0 = lineY2 - (lineY2 - lineY1) * t;
      if (Math.abs(y - y0) < lineThick / 2) col = [14, 107, 91, 255];
    }
    for (const [cx, cy] of [[lx0, lineY2], [lx1, lineY1]]) {
      if (Math.hypot(x - cx, y - cy) < size * 0.085) col = [233, 231, 222, 255];
    }
    return col;
  };
}

for (const size of [192, 512]) {
  fs.writeFileSync(path.join(OUT, `icon-${size}.png`), png(size, pixelFn(size)));
}
fs.writeFileSync(path.join(OUT, 'apple-touch-icon.png'), png(180, pixelFn(180)));
fs.writeFileSync(path.join(OUT, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect x="30" y="30" width="452" height="452" rx="112" fill="#17191C"/><path d="M123 328 L389 184" stroke="#0E6B5B" stroke-width="28" stroke-linecap="round"/><circle cx="123" cy="328" r="44" fill="#E9E7DE"/><circle cx="389" cy="184" r="44" fill="#E9E7DE"/></svg>`);
console.log('icons written');
