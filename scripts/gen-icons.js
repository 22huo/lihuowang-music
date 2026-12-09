/**
 * 无依赖生成 Tauri/Capacitor 所需图标（纯色渐变圆角方块 + 音符标记）。
 * 手写 PNG（zlib 压缩）+ 简易 ICO（内嵌 PNG）。运行：node scripts/gen-icons.js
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
function makePNG(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size);
      const r = Math.round(143 + (224 - 143) * t);
      const g = Math.round(184 + (181 - 184) * t);
      const b = Math.round(222 + (192 - 222) * t);
      const dx = x - size / 2, dy = y - size / 2;
      const inCircle = dx * dx + dy * dy < (size * 0.34) ** 2;
      const i = row + 1 + x * 4;
      raw[i] = inCircle ? 255 : r;
      raw[i + 1] = inCircle ? 255 : g;
      raw[i + 2] = inCircle ? 255 : b;
      raw[i + 3] = 255;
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
function makeICO(png) {
  const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  const dir = Buffer.alloc(16);
  dir[0] = 128; dir[1] = 128; dir[2] = 0; dir[3] = 0;
  dir.writeUInt16LE(1, 4); dir.writeUInt16LE(32, 6);
  dir.writeUInt32LE(png.length, 8); dir.writeUInt32LE(22, 12);
  return Buffer.concat([header, dir, png]);
}

const tauriIcons = path.join(__dirname, '..', 'src-tauri', 'icons');
fs.mkdirSync(tauriIcons, { recursive: true });
const png128 = makePNG(128);
fs.writeFileSync(path.join(tauriIcons, 'icon.png'), makePNG(512));
fs.writeFileSync(path.join(tauriIcons, 'icon.ico'), makeICO(png128));
fs.writeFileSync(path.join(tauriIcons, '32x32.png'), makePNG(32));

const capRes = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
if (fs.existsSync(capRes)) {
  for (const [d, s] of [['mipmap-mdpi', 48], ['mipmap-hdpi', 72], ['mipmap-xhdpi', 96], ['mipmap-xxhdpi', 144], ['mipmap-xxxhdpi', 192]]) {
    const dir = path.join(capRes, d); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), makePNG(s));
  }
}
console.log('图标已生成');
