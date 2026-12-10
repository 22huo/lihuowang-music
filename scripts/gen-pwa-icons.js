/**
 * 生成 PWA 所需 192/512 图标（无依赖，手写 PNG）。运行：node scripts/gen-pwa-icons.js
 * 渐变底 + 白色「李」字标记（用像素点阵近似，避免依赖字体渲染）。
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
  }
  return (~c) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
// 5x7 点阵「李」字（上「木」下「子」）
const GLYPH = [
  '00100',
  '00100',
  '11111',
  '00100',
  '01110',
  '00100',
  '00100'
];
function makePNG(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const cell = size * 0.09;
  const gx = Math.floor(size / 2 - 2.5 * cell);
  const gy = Math.floor(size / 2 - 3.5 * cell);
  const glyphAt = (x, y) => {
    const col = Math.floor((x - gx) / cell), row = Math.floor((y - gy) / cell);
    if (col >= 0 && col < 5 && row >= 0 && row < 7) return GLYPH[row][col] === '1';
    return false;
  };
  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0;
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size);
      let r = Math.round(143 + (224 - 143) * t);
      let g = Math.round(184 + (181 - 184) * t);
      let b = Math.round(222 + (192 - 222) * t);
      if (glyphAt(x, y)) { r = 255; g = 255; b = 255; }
      const i = rowOff + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

const dir = path.join(__dirname, '..', 'music-app', 'icons');
fs.mkdirSync(dir, { recursive: true });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512]]) {
  fs.writeFileSync(path.join(dir, name), makePNG(size));
}
console.log('PWA 图标已生成：icon-192.png / icon-512.png');
